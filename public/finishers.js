// 🎬 FINISHERS: what happens to the body of somebody who is taken out.
//
// Fetched with the skins (packs.js 'skins'); until then a body simply falls (triggerFinisher and ragdollDeath in game.js). The names, the
// player's choice and the shop's list stay with the page; Andy's 48 moves are in finisher-packs.js, the Clockwork Requiem's in clockwork-requiem.js.
//
//   FINISHER_MOVES.name(mesh, id, color, killerId, style)   one move. It owns the body (_ownBody) and moves it by _finisherDrive
//   SKIN_ENDS.kind                                          the end that comes with a skin's hit look (HIT_STYLES), whatever finisher was picked

// ── What a move is made of ──
const _ease = t => 1 - (1 - t) * (1 - t);
const _often = (perSecond, dt) => Math.random() < perSecond * dt;          // so many times a second, whatever the screen's speed
const _fromKiller = (mesh, killerId) => {                                   // flat, away from whoever did it: where a thing stands that is to be seen behind the body
  const killer = killerId === myId ? camera.position : remoteMeshes[killerId]?.position;
  const away = killer ? new THREE.Vector3(mesh.position.x - killer.x, 0, mesh.position.z - killer.z) : new THREE.Vector3(0, 0, 1);
  return away.lengthSq() < .01 ? away.set(0, 0, -1) : away.normalize();
};
function _spawnFinisherRing(pos, color, radius = 1.9) {
  PVP_SPECKS.add('ring', { at: pos.clone().setY(pos.y + .08), turn: _FLAT, size: .28, grow: 1 + radius, color, alpha: .8, life: .52 });
}
function _finisherBurst(pos, color, n = 18, colors = null) {
  for (let i = 0; i < n; i++) _spawnFinisherSpark(pos, colors ? colors[i % colors.length] : color, { size: .06, life: 560 + Math.random() * 400,
    vel: new THREE.Vector3((Math.random() - .5) * 8, 2 + Math.random() * 6, (Math.random() - .5) * 8) });
}
const _finisherMats = {};
function _finisherMat(key, color, opacity = 1) {
  const m = _finisherMats[key] || (_finisherMats[key] = new THREE.MeshLambertMaterial({ color }));
  m.opacity = opacity; m.transparent = opacity < 1; return m;
}
function _finisherSwap(mesh, mat) {                    // the whole body in one material (frozen, a balloon, a ghost); put back at the end
  const kept = mesh._finisherMats = mesh._finisherMats || [], had = new Set(kept.map(e => e[0]));
  mesh.traverse(o => { if (o.isMesh && o.material && !had.has(o)) { kept.push([o, o.material]); o.material = mat; } });
}
const _bodyNow = mesh => ({ p: mesh.position.clone(), r: mesh.rotation.clone(), s: mesh.scale.clone(), order: mesh.rotation.order });
function _finisherEnd(mesh, st, hide, id) {
  mesh.rotation.order = st.order; mesh.position.copy(st.p); mesh.rotation.copy(st.r); mesh.scale.copy(st.s);
  if (mesh._finisherMats) { for (const [o, m] of mesh._finisherMats) o.material = m; mesh._finisherMats = null; }
  mesh._finisher = null;
  if (hide && (!players[id] || players[id].dead !== false)) mesh.visible = false;        // still dead: now it can go
}
// Runs `step(t 0..1, dt, start)` on the body for `ms`, then puts it back and hides it. `done` is for a move that was seen to its end (a burst);
// `away` for whatever a move put in the scene: it is called once, however the move ends (its end, the body alive again, another move that takes over).
const _finishing = new Map();          // body -> the move that has it
function _finisherDrive(mesh, id, ms, step, done, away) {
  _finishing.get(mesh)?.away?.();
  _finishing.set(mesh, { id, ms, step, done, away, token: mesh._finisher, epoch: matchEpoch, born: performance.now(), st: _bodyNow(mesh) });
}
// Something in the scene for `ms`, drawn by draw(t 0..1, seconds, dt) in every frame, for what lies over a body that is not ours to move. It goes at the end, or with the match.
const _shown = new Set();
function _inScene(ms, draw, thing) {
  if (thing) scene.add(thing);
  draw(0, 0, 0);
  _shown.add({ ms, draw, thing, epoch: matchEpoch, born: performance.now() });
}
function updateFinishers(dt) {
  const now = performance.now();
  for (const show of _shown) {
    const age = now - show.born;
    let over = age >= show.ms || show.epoch !== matchEpoch;
    try { if (!over) show.draw(age / show.ms, age / 1000, dt); }
    catch (e) { over = true; console.warn('[finisher]', e); }
    if (!over) continue;
    _shown.delete(show);
    if (show.thing) { scene.remove(show.thing); disposeBody(show.thing); }
  }
  for (const [mesh, move] of _finishing) {
    const t = Math.min(1, (now - move.born) / move.ms), alive = players[move.id]?.dead === false, mine = mesh._finisher === move.token, old = move.epoch !== matchEpoch;
    let over = !mine || alive || old || t >= 1;
    try { if (mine && !alive && !old) { move.step(t, dt, move.st); if (over) move.done?.(move.st); } }
    catch (e) { over = true; console.warn('[finisher]', e); }
    if (!over) continue;
    _finishing.delete(mesh);
    if (mine) _finisherEnd(mesh, move.st, !alive, move.id);
    move.away?.();
  }
}
eachFrame('finishers', updateFinishers, 'characters');
// The body belongs to a finisher now, and the ragdoll keeps off it. 'busy': one is at it already. false: there is nobody to see it on.
function _ownBody(mesh, id) {
  if (!mesh || !mesh.visible) return false;
  if (mesh._finisher && performance.now() < mesh._finisher.until) return 'busy';
  mesh._finisher = { id, until: performance.now() + 4200 };
  return true;
}
const _sayFinisher = (title, id, color) => pushFeedLine(title, players[id]?.name || 'Enemy', '#' + color.toString(16).padStart(6, '0'));

// ── The end a skin gives its kill ──
const SKIN_ENDS = {
  hack: { move: 'glitch', color: 0x39ff6a, title: 'HACKED' },
  error: { move: 'glitch', color: 0xff2a3d, title: 'X!@&!@', style: 'error' },
  gold: { move: 'gold', color: 0xffd24a, title: 'GILDED' },
  void: { move: 'void', color: 0xe8f0ff, title: 'ERASED' },
  frost: { move: 'glass', color: 0x9fe8ff, title: 'SHATTERED' },
  shatter: { move: 'glass', color: 0x9fe8ff, title: 'SHATTERED', first: at => _spawnFinisherRing(at, 0x4aa8ff, 2.6) },      // the Shatterpoint: a blue shockwave, then the glass breaks
  pixel: { move: 'hologram', color: 0x2bf0ff, title: 'GLITCHED OUT' },
  web: { move: 'web', color: 0xff2a2a, title: 'WEBBED' },
  card: { move: 'ace', color: 0xff3a48, title: 'THE ACE OF SPADES' },
  thorn: { move: 'thorn', color: 0x8aff5a, title: 'FED TO THE GARDEN' },
  origami: { move: 'origami', color: 0xbcd8ff, title: 'FOLDED' },
  glitchcube: { move: 'glitchcube', color: 0xa04bff, title: 'REALITY NOT FOUND' },
  angler: { move: 'angler', color: 0x4af0d8, title: 'SWALLOWED' },
};
// false = this look has none, or there is nobody to play it on (then the finisher the player picked, or the ragdoll, runs as always)
function _playSkinFinisher(kind, targetId, killerId = null) {
  const E = SKIN_ENDS[kind], mesh = remoteMeshes[targetId], mine = E && _ownBody(mesh, E.move);
  if (!mine || mine === 'busy') return !!mine;
  E.first?.(mesh.position.clone().setY(mesh.position.y + 1.05));
  FINISHER_MOVES[E.move](mesh, targetId, E.color, killerId, E.style);
  _sayFinisher(E.title, targetId, E.color);
  return true;
}

// ── The seven classic ones ──
// launch, spin and collapse move the body; shatter and confetti burst it; lightning and raincloud let it fall.
const CLASSIC_SOUND = { launch: ['air_launch', .9], spin: ['spin_revup', .9], shatter: ['freeze_shatter', .9], confetti: ['confetti_blast', .9], lightning: ['emp_zap', .95], collapse: ['blackhole_collapse', .85], raincloud: ['air_drop', .75] };
const _PARTY_BITS = [0xff4477, 0xffdd55, 0x55ddff, 0x88ff66];
function _pickFinisher(weaponId) {
  const id = String(weaponId || ''), kind = projectileKind(weaponId, WEAPONS.find(w => w.id === weaponId)), classic = FINISHERS.filter(f => !f.extra);
  const fits = kind === 'ice' || FROST_WEAPONS.has(id) ? 'shatter'
    : kind === 'energy' || kind === 'energy_beam' || ELECTRIC_WEAPONS.has(id) ? 'lightning'
    : /black|void|gravity|event_horizon|magnetar|quantum/.test(id) ? 'collapse'
    : /confetti|paintball|sticker|firework/.test(id) ? 'confetti'
    : /melee|knife|katana|sabre|axe|blade|chainsaw|fists|bat|sledge|hammer/.test(id) ? 'spin' : '';
  return classic.find(f => f.id === fits) || classic[Math.floor(Math.random() * classic.length)];
}
function _moveBody(mesh, ms, step) {                    // step(t, dt) for as long as the body is there to see
  _inScene(ms, (t, age, dt) => { if (mesh.visible) step(t, dt); });
}
function _playClassicFinisher(mesh, targetId, fin, pos) {
  const { id } = fin, color = fin.color || 0xffffff, party = id === 'confetti';
  _spawnFinisherRing(pos.clone().setY(mesh.position.y), color, id === 'collapse' ? 2.8 : 1.9);
  for (let i = 0; i < (party ? 24 : 12); i++) _spawnFinisherSpark(pos, party ? _PARTY_BITS[i % 4] : color, { size: id === 'shatter' ? .045 : .06, life: 520 + Math.random() * 360,
    vel: new THREE.Vector3((Math.random() - .5) * 7, 2 + Math.random() * 6, (Math.random() - .5) * 7) });
  if (id === 'launch') {
    const start = mesh.position.clone(), side = new THREE.Vector3(Math.random() < .5 ? -1 : 1, 0, (Math.random() - .5) * .8).normalize().multiplyScalar(3 + Math.random() * 2);
    _moveBody(mesh, 720, (t, dt) => {
      mesh.position.copy(start).addScaledVector(side, t); mesh.position.y += Math.sin(t * Math.PI) * 2.4 + t * .5;
      mesh.rotation.x += 12 * dt; mesh.rotation.z += 14.4 * dt;
    });
  } else if (id === 'spin') _moveBody(mesh, 560, (t, dt) => { mesh.rotation.y += 27 * (1 - t) * dt; mesh.rotation.z += 9.6 * (1 - t) * dt; });
  else if (id === 'collapse') {
    const size = mesh.scale.clone();
    _moveBody(mesh, 620, (t, dt) => { mesh.scale.copy(size).multiplyScalar(1 - t * .72); mesh.rotation.y += 16.8 * dt; });
    if (!mesh._finisher) setTimeout(() => mesh.scale.copy(size), 640);
  } else if (id === 'shatter') flashScreen('rgba(160,230,255,0.16)', 180);
  else if (party) spawnSplatBombFX(pos.clone().setY(mesh.position.y + .2));
  else if (id === 'lightning') for (let i = 0; i < 3; i++) {
    const from = pos.clone().add(new THREE.Vector3((Math.random() - .5) * 1.2, 1.4 + Math.random() * .8, (Math.random() - .5) * 1.2)), to = pos.clone().add(new THREE.Vector3((Math.random() - .5) * .35, 0, (Math.random() - .5) * .35));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, from.distanceTo(to), 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85 }));
    beam.position.copy(from).add(to).multiplyScalar(.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    _inScene(140, () => {}, beam);
  } else if (id === 'raincloud') _rainOn(mesh, pos);
  const [sound, volume] = CLASSIC_SOUND[id];
  playSoundEvent(sound, { position: pos, volume, minGap: 80 });
}
// A small dark cloud over the body, and it rains stones, doughnuts, ice and tomatoes; each that lands nudges it.
function _rainOn(mesh, pos) {
  const cloud = new THREE.Group(), grey = new THREE.MeshLambertMaterial({ color: 0x5f6875, transparent: true, opacity: .92 });
  [[0, 0, 0], [-.28, .02, .04], [.28, .03, .02], [-.10, .12, -.06], [.14, .11, -.05]].forEach(([x, y, z], i) => gpMesh(cloud, new THREE.SphereGeometry(.24 - i * .015, 10, 8), grey, x, y, z));
  cloud.position.copy(pos).setY(pos.y + 1.65);
  const RAIN = [[0x777777, .16], [0xffdd55, .13], [0x55ddff, .12], [0xff6655, .14]], falls = 21.6, landing = [];
  const drop = cloud.position.y - .18 - mesh.position.y - .35;
  _inScene(1350, (t, age, dt) => {
    if (!(cloud.visible = mesh.visible)) return;
    cloud.position.x = pos.x + Math.sin(t * Math.PI * 5) * .18; cloud.position.z = pos.z + Math.cos(t * Math.PI * 4) * .12;
    if (_often(33, dt)) {
      const [color, size] = RAIN[Math.floor(Math.random() * RAIN.length)], speed = 1.2 + Math.random() * 1.8, takes = (Math.sqrt(speed * speed + 2 * falls * drop) - speed) / falls;
      const at = cloud.position.clone().add(new THREE.Vector3((Math.random() - .5) * .9, -.18, (Math.random() - .5) * .9));
      PVP_SPECKS.add('chip', { at, v: { x: 0, y: -speed, z: 0 }, fall: falls, size, color, life: takes, hold: 1, spin: (Math.random() - .5) * 20 });
      landing.push({ when: age + takes, at: at.setY(at.y - drop), color });
    }
    while (landing[0]?.when <= age) {
      const { at, color } = landing.shift();
      _spawnFinisherSpark(at, color, { size: .035, life: 260, vel: new THREE.Vector3((Math.random() - .5) * 2, 1.2, (Math.random() - .5) * 2) });
      mesh.rotation.z += .05;
    }
  }, cloud);
}
// The finisher somebody picked, on a body. Returns false if there is nothing to play it on.
function playChosenFinisher(targetId, id, killerId) {
  const mesh = remoteMeshes[targetId], fin = FINISHERS.find(f => f.id === id), mine = fin && _ownBody(mesh, id);
  if (!mine || mine === 'busy') return !!mine;
  const color = fin.color || 0xffffff, pos = mesh.position.clone().setY(mesh.position.y + 1.05);
  if (fin.extra) {
    _spawnFinisherRing(mesh.position, color, 1.9);
    FINISHER_MOVES[id](mesh, targetId, color, killerId);
  } else {
    const st = _bodyNow(mesh), token = mesh._finisher, standing = mesh.rotation.x;
    const giveBack = ms => setTimeout(() => { if (mesh._finisher === token) _finisherEnd(mesh, st, true, targetId); }, ms);
    _playClassicFinisher(mesh, targetId, fin, pos);
    if (id === 'shatter' || id === 'confetti') giveBack(160);
    else if (id === 'lightning' || id === 'raincloud') {
      _inScene(320, t => { if (mesh._finisher === token) mesh.rotation.x = standing - Math.PI / 2 * t * t; });
      giveBack(1500);
    } else giveBack(1000);                                                  // launch, spin, collapse: they are over by then
  }
  _sayFinisher(fin.title, targetId, color);
  return true;
}

// ── Who is finished how ──
// The skins that leave something over a body that falls by itself: the ragdoll has it all the same.
const OVER_THE_BODY = { hungry_garden: id => playHungryGardenFinisher(id), porcelain: id => playPorcelainFinisher(id), bloodstorm: id => playBloodstormFinisher(id), megalodon: (id, killerId) => playMegalodonLunge(id, killerId) };
let _lastFinisher = { id: null, t: 0 };
function finishBody(targetId, weaponId, killerId, skinId) {
  const mine = killerId === myId, look = skinId ? skinLookById(skinId) : mine ? _modelSkinLook[weaponId] : null;
  if (OVER_THE_BODY[look?.finisher]?.(targetId, killerId)) { if (mine) ragdollDeath(targetId, weaponId); return; }
  const kind = mine ? _hitKind(weaponId) : _hitKindOfSkin(skinId);
  if (kind && _playSkinFinisher(kind, targetId, killerId)) return;                  // killed with a skin that has a hit look (yours, or the id the server passed on for somebody else's): its own end, whatever finisher was picked
  const chosen = finisherChoiceOf(killerId);                   // the finisher its killer picked, if they picked one
  if (chosen && playChosenFinisher(targetId, chosen, killerId)) return;
  if (weaponId === 'knife_instakill') { const mesh = remoteMeshes[targetId], own = _ownBody(mesh, 'backstab'); if (own === true) { FINISHER_MOVES.backstab(mesh, targetId, 0xff5a4a, killerId); _sayFinisher('STABBED IN THE BACK', targetId, 0xff5a4a); } if (own) return; }
  if (!mine) return;                                            // someone else's kill with no finisher chosen: nothing of ours to play
  if (ragdollDeath(targetId, weaponId)) return;
  const now = performance.now(), mesh = remoteMeshes[targetId];
  if (_lastFinisher.id === targetId && now - _lastFinisher.t < 1400) return;
  _lastFinisher = { id: targetId, t: now };
  if (!mesh || !mesh.visible) return;
  const fin = _pickFinisher(weaponId || currentEquippedId());
  _playClassicFinisher(mesh, targetId, fin, mesh.position.clone().setY(mesh.position.y + 1.05));
  _sayFinisher(fin.title, targetId, fin.color);
}

// A dummy in front of you, finished the way you picked, so you can see it (🎭 SKINS → FINISHER → PREVIEW).
function previewFinisher(id) {
  if (!gameStarted) return false;
  const key = 'finisher_preview';
  removeBody(key);
  const fwd = new THREE.Vector3(-Math.sin(euler.y), 0, -Math.cos(euler.y));
  const x = camera.position.x + fwd.x * 5.5, z = camera.position.z + fwd.z * 5.5;
  const y = typeof botGroundYAt === 'function' ? botGroundYAt(x, z, camera.position.y - 1.65, 1.2, 4) : camera.position.y - 1.65;
  const mesh = makePlayerMesh('Dummy', true, 'enemy', 'default', {});
  mesh.position.set(x, y, z); mesh.rotation.y = euler.y; mesh.visible = true; scene.add(mesh);
  remoteMeshes[key] = mesh; players[key] = { id: key, name: 'Dummy', isBot: true, dead: true, team: 'enemy' };
  playChosenFinisher(key, id, myId);
  setTimeout(() => { if (remoteMeshes[key] === mesh) { scene.remove(mesh); try { disposeBody(mesh); } catch (e) {} delete remoteMeshes[key]; delete players[key]; } }, 5200);
  return true;
}

// ── The ten that can be picked ──
const FINISHER_MOVES = {
  // The end of a backstab (startBackstab, game/strikes.js), for whoever watches: with the knife in it the body stands on its toes, chest out and head back; then the knife is gone, and it goes down on its face
  backstab(mesh, id, c, killerId) {
    const away = _fromKiller(mesh, killerId), IN = .42, FALL = .36, LIES = 1.2, all = IN + FALL + LIES, turn = Math.atan2(away.x, away.z), R = mesh._rig; let down = false; if (remoteMeshes[killerId]?._rig) remoteMeshes[killerId]._rig.stab = STAB_ARM.secs; if (killerId !== myId) playSoundEvent('melee_impact', { material: 'blade', position: mesh.position, volume: .8, minGap: 40 }); const arms = [R?.armL, R?.armR].filter(Boolean).map(o => [o, o.rotation.x, o.rotation.z]), head = R?.head, nod = head?.rotation.x || 0;
    _finisherDrive(mesh, id, all * 1000, (t, dt, st) => {
      const s = t * all, up = Math.min(1, s / .09), f = Math.max(0, Math.min(1, (s - IN) / FALL)), lean = -.27 * up * (1 - f) + (Math.PI / 2 - .04) * f * f, shake = s < IN ? .010 * Math.sin(s * 90) * (1 - s / IN) : 0;
      mesh.rotation.set(lean + shake, turn, 0, 'YXZ'); mesh.position.copy(st.p).addScaledVector(away, .10 * up + .16 * f); mesh.position.y = st.p.y + .07 * up * (1 - f) + .15 * f * f + (s > IN + FALL ? .05 * Math.max(0, Math.sin((s - IN - FALL) * 20)) * Math.exp(-(s - IN - FALL) * 14) : 0);
      for (const [i, [o, x, z]] of arms.entries()) { o.rotation.x = x + 1.05 * up * (1 - f) - 1.9 * f; o.rotation.z = z + (i ? -1 : 1) * .60 * up * (1 - f); }
      if (head) head.rotation.x = nod - .45 * up * (1 - f);
      if (f >= 1 && !down) { down = true; playSoundEvent('melee_impact', { material: 'generic', position: mesh.position, volume: .55, minGap: 60 }); }
    }, null, () => { for (const [o, x, z] of arms) { o.rotation.x = x; o.rotation.z = z; } if (head) head.rotation.x = nod; });
  },
  moonwalk(mesh, id, c) {
    const fwd = new THREE.Vector3(Math.sin(mesh.rotation.y), 0, Math.cos(mesh.rotation.y));
    _finisherDrive(mesh, id, 2100, (t, dt, st) => {
      mesh.position.copy(st.p).addScaledVector(fwd, -6.5 * _ease(Math.min(1, t / 0.9)));
      mesh.position.y = st.p.y + Math.abs(Math.sin(t * Math.PI * 7)) * 0.1;
      mesh.rotation.x = st.r.x + (t < 0.82 ? -0.12 : -0.12 - (t - 0.82) / 0.18 * (Math.PI / 2 - 0.12));
      if (_often(21, dt)) _spawnFinisherSpark(mesh.position.clone().setY(st.p.y + 0.1), c, { size: 0.045, life: 380, vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 1 + Math.random(), (Math.random() - 0.5) * 1.5) });
    });
  },
  backflip(mesh, id, c) {
    const fwd = new THREE.Vector3(Math.sin(mesh.rotation.y), 0, Math.cos(mesh.rotation.y));
    mesh.rotation.order = 'YXZ';
    _finisherDrive(mesh, id, 1400, (t, dt, st) => {
      mesh.position.copy(st.p).addScaledVector(fwd, -1.8 * t); mesh.position.y = st.p.y + Math.sin(Math.min(1, t * 1.05) * Math.PI) * 2.6;
      mesh.rotation.x = st.r.x - t * Math.PI * 4;
    }, st => _finisherBurst(st.p.clone().setY(st.p.y + 0.3), c, 8));
  },
  helicopter(mesh, id, c) {
    _finisherDrive(mesh, id, 1900, (t, dt, st) => {
      const up = t < 0.65 ? 3.4 * _ease(t / 0.65) : 3.4 * (1 - Math.pow((t - 0.65) / 0.35, 2));
      mesh.position.y = st.p.y + up; mesh.rotation.y += 26 * dt * (0.4 + Math.min(1, t * 3)); mesh.rotation.z = 0.32 * Math.min(1, t * 4);
      if (_often(24, dt)) _spawnFinisherRing(mesh.position.clone(), c, 1.2);
    }, st => _spawnFinisherRing(st.p.clone(), c, 2.4));
  },
  balloon(mesh, id, c) {
    _finisherSwap(mesh, _finisherMat('balloon', 0xff6f9a));
    const drift = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
    _finisherDrive(mesh, id, 2800, (t, dt, st) => {
      const grow = 1 + 0.9 * _ease(Math.min(1, t / 0.18));
      mesh.scale.set(st.s.x * grow, st.s.y * grow, st.s.z * grow);
      mesh.position.copy(st.p).addScaledVector(drift, 3.5 * t); mesh.position.y = st.p.y + 15 * Math.pow(t, 1.35);
      mesh.rotation.y += 1.2 * dt; mesh.rotation.z = Math.sin(t * 9) * 0.12;
    }, st => _finisherBurst(mesh.position.clone().setY(mesh.position.y + 1.2), c, 28, [0xff4477, 0xffdd55, 0x55ddff, 0x88ff66]));
  },
  freeze(mesh, id, c) {
    _finisherSwap(mesh, _finisherMat('ice', 0x8fdcff, 0.9));
    flashScreen('rgba(160,230,255,0.14)', 160);
    mesh.rotation.order = 'YXZ';
    _finisherDrive(mesh, id, 1100, (t, dt, st) => {
      const shiver = t < 0.4 ? 0.03 * Math.sin(t * 120) : 0; mesh.position.x = st.p.x + shiver; mesh.position.z = st.p.z - shiver;   // it shivers, then topples over stiff as a statue
      mesh.rotation.x = st.r.x - (t < 0.4 ? 0 : Math.pow((t - 0.4) / 0.6, 2) * 1.3);
      if (_often(15, dt)) _spawnFinisherSpark(mesh.position.clone().setY(st.p.y + 1 + Math.random()), c, { size: 0.04, life: 420, vel: new THREE.Vector3((Math.random() - 0.5), 0.6, (Math.random() - 0.5)) });
    }, st => { _finisherBurst(st.p.clone().setY(st.p.y + 1), c, 30); _spawnFinisherRing(st.p.clone(), c, 2.2); playSoundEvent('freeze_shatter', { position: st.p, volume: 0.9, minGap: 80 }); });
  },
  tumbleweed(mesh, id, c) {
    const fwd = new THREE.Vector3(Math.sin(mesh.rotation.y), 0, Math.cos(mesh.rotation.y)), sign = Math.random() < 0.5 ? 1 : -1, dir = fwd.clone().multiplyScalar(sign);
    mesh.rotation.order = 'YXZ';
    _finisherDrive(mesh, id, 1900, (t, dt, st) => {
      mesh.position.copy(st.p).addScaledVector(dir, 8 * _ease(t)); mesh.position.y = st.p.y + 0.5 + Math.abs(Math.sin(t * Math.PI * 5)) * 0.4 * (1 - t * 0.5);
      mesh.rotation.x = st.r.x + t * Math.PI * 9 * sign;
      const k = 1 - 0.35 * t; mesh.scale.set(st.s.x * k, st.s.y * k, st.s.z * k);
      if (_often(18, dt)) _spawnFinisherSpark(mesh.position.clone().setY(st.p.y + 0.1), c, { size: 0.05, life: 450, vel: new THREE.Vector3((Math.random() - 0.5), 1.2, (Math.random() - 0.5)) });
    });
  },
  rocket(mesh, id, c) {
    playSoundEvent('air_launch', { position: mesh.position, volume: 0.9, minGap: 80 });
    _finisherDrive(mesh, id, 1500, (t, dt, st) => {
      mesh.position.y = st.p.y + 32 * Math.pow(t, 2.2); mesh.rotation.y += 9 * dt;
      for (let i = 0; i < 2; i++) if (_often(60, dt)) _spawnFinisherSpark(mesh.position.clone(), i ? 0xffdd55 : c, { size: 0.09, life: 520, vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, -3 - Math.random() * 3, (Math.random() - 0.5) * 1.5) });
    }, st => { const top = mesh.position.clone(); _finisherBurst(top, c, 40, [0xff4477, 0xffdd55, 0x55ddff, 0x88ff66, 0xffffff]); _spawnFinisherRing(top, 0xffdd55, 4); playSoundEvent('confetti_blast', { position: top, volume: 0.9, minGap: 80 }); });
  },
  ghost(mesh, id, c) {
    const mat = _finisherMat('ghost', 0xe9f2ff, 0.62);
    _finisherSwap(mesh, mat);
    _finisherDrive(mesh, id, 2300, (t, dt, st) => {
      mat.opacity = 0.62 * (1 - t * t);
      mesh.position.y = st.p.y + 3.4 * _ease(t); mesh.position.x = st.p.x + Math.sin(t * 11) * 0.22;
      mesh.rotation.y += 1.6 * dt; mesh.rotation.z = Math.sin(t * 8) * 0.12;
      if (_often(18, dt)) _spawnFinisherSpark(mesh.position.clone().setY(mesh.position.y + 0.8), c, { size: 0.05, life: 600, opacity: 0.6, vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.8, (Math.random() - 0.5) * 0.8) });
    });
  },
  sink(mesh, id, c) {
    _spawnFinisherRing(mesh.position.clone(), c, 2.2);
    _finisherBurst(mesh.position.clone().setY(mesh.position.y + 0.1), c, 10);
    _finisherDrive(mesh, id, 1300, (t, dt, st) => {
      mesh.position.y = st.p.y - 2.5 * Math.pow(t, 1.6); mesh.rotation.y += 5 * dt * (1 - t * 0.4);
      if (_often(24, dt)) _spawnFinisherSpark(st.p.clone().setY(st.p.y + 0.05), c, { size: 0.05, life: 400, vel: new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.4, (Math.random() - 0.5) * 2.4) });
    });
  },
  disco(mesh, id, c) {
    const cols = [0xff44ff, 0x44ffff, 0xffff44, 0x66ff66, 0xff6644];
    let next = 0;
    _finisherDrive(mesh, id, 2200, (t, dt, st) => {
      const dance = t < 0.86;
      mesh.position.y = st.p.y + (dance ? Math.abs(Math.sin(t * Math.PI * 9)) * 0.28 : 0);
      mesh.rotation.y = st.r.y + (dance ? Math.sin(t * Math.PI * 9) * 0.9 : 0);
      mesh.rotation.z = dance ? Math.sin(t * Math.PI * 4.5) * 0.16 : 0;
      mesh.rotation.x = dance ? 0 : -((t - 0.86) / 0.14) * (Math.PI / 2);
      if (t >= next) { next = t + 0.06; _spawnFinisherRing(mesh.position.clone().setY(st.p.y), cols[Math.floor(t * 40) % cols.length], 1.4); }
    }, st => _finisherBurst(st.p.clone().setY(st.p.y + 0.3), c, 20, cols));
  },
};

// ── The ends of the skins ──

// 🦑 The kill: a gigantic spectral anglerfish rises out of the dark behind the body, opens its jaws, and swallows the silhouette whole.
function _anglerFish() {
  const root = new THREE.Group(), parts = [];
  const fill = gpLight(0x2ad8c8, 0, { side: THREE.DoubleSide, toneMapped: false });
  const wire = new THREE.LineBasicMaterial({ color: 0x9ffff0, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const add = (geo, parent, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const m = gpMesh(parent, geo, fill, x, y, z, rx, ry, rz); m.scale.set(sx, sy, sz);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), wire)); parts.push(m); return m;
  };
  const body = add(new THREE.SphereGeometry(1, 9, 7), root, 0, 0, -0.4, 1.25, 1.1, 1.9);
  add(new THREE.ConeGeometry(0.9, 2.2, 5), root, 0, 0.1, -2.8, 0.8, 0.8, 1, -Math.PI / 2);                          // the tail narrows behind
  add(new THREE.ConeGeometry(0.7, 1.5, 4), root, 0, 0.1, -4.2, 0.2, 1.6, 1, -Math.PI / 2);                          // and the tail fin stands up
  for (const sd of [-1, 1]) {
    add(new THREE.ConeGeometry(0.45, 1.5, 4), root, sd * 1.2, -0.4, -0.2, 0.25, 1, 1, 0, 0, sd * -1.2);             // pectoral fins
    add(new THREE.SphereGeometry(0.30, 7, 5), root, sd * 0.95, 0.5, 1.1);                                              // the eyes
  }
  for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.12, 0.8, 4), root, 0, 1.15, -0.6 - i * 0.55);             // spines along the back
  const jawU = new THREE.Group(), jawL = new THREE.Group(); jawU.position.set(0, 0.25, 0.7); jawL.position.set(0, -0.3, 0.7); root.add(jawU, jawL);
  add(new THREE.BoxGeometry(2.0, 0.34, 1.9), jawU, 0, 0.1, 0.95); add(new THREE.BoxGeometry(2.2, 0.40, 1.9), jawL, 0, -0.1, 0.95);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.30;
    add(new THREE.ConeGeometry(0.11, 0.62, 4), jawU, x, -0.30, 1.75 - Math.abs(i - 3) * 0.12, 1, 1, 1, Math.PI);
    add(new THREE.ConeGeometry(0.11, 0.70, 4), jawL, x, 0.34, 1.80 - Math.abs(i - 3) * 0.12);
  }
  const stalk = new THREE.Group(); stalk.position.set(0, 1.0, 1.3); root.add(stalk);
  add(new THREE.CylinderGeometry(0.05, 0.08, 1.7, 5), stalk, 0, 0.8, 0.4, 1, 1, 1, 0.7);
  const bulbFill = gpLight(0xfff2a0, 0, { toneMapped: false });
  const bulb = gpMesh(stalk, new THREE.IcosahedronGeometry(0.34, 1), bulbFill, 0, 1.55, 1.2);
  const halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), gpLight(0x4af0d8, 0, { toneMapped: false })); halo.position.copy(bulb.position); stalk.add(halo);
  return { root, jawU, jawL, fill, wire, bulbFill, halo, stalk, dispose() { root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); fill.dispose(); wire.dispose(); bulbFill.dispose(); halo.material.dispose(); } };
}
FINISHER_MOVES.angler = function (mesh, targetId, c, killerId) {
  const sil = _finisherMat('angler', 0x010305); sil.color.setHex(0x010305);
  _finisherSwap(mesh, sil);
  const away = _fromKiller(mesh, killerId), fish = _anglerFish(), SIZE = 1.45;
  fish.root.scale.setScalar(SIZE);
  const center = mesh.position.clone().setY(mesh.position.y + 1.0), start = center.clone().addScaledVector(away, 7.5).setY(center.y + 0.8);
  fish.root.position.copy(start);
  fish.root.lookAt(center.x, center.y + 0.2, center.z);                               // its mouth (+z) faces the body
  scene.add(fish.root);
  playSoundEvent('emp_zap', { position: center, volume: 0.6, minGap: 100 });
  let snapped = false;
  const cleanup = () => { scene.remove(fish.root); fish.dispose(); };
  const toward = away.clone().multiplyScalar(-1);
  _finisherDrive(mesh, targetId, 2000, (t, dt, st) => {
    const now = performance.now(), fadeIn = Math.min(1, t / 0.14), fadeOut = t > 0.82 ? 1 - (t - 0.82) / 0.18 : 1, a = fadeIn * fadeOut;
    fish.fill.opacity = 0.30 * a; fish.wire.opacity = 0.9 * a; fish.bulbFill.opacity = a; fish.halo.material.opacity = 0.35 * a * (0.7 + 0.3 * Math.sin(now * 0.02));
    // it glides in, mouth wide, and the jaws shut on the body
    const glide = t < 0.30 ? 0 : _ease(Math.min(1, (t - 0.30) / 0.32));
    fish.root.position.copy(start).addScaledVector(toward, 7.5 * glide * 0.98 + (t > 0.62 ? (t - 0.62) * 5 : 0)).y += Math.sin(now * 0.004) * 0.12;
    const open = t < 0.30 ? smoothstep01(t / 0.30) * 0.7 : t < 0.60 ? 0.7 : Math.max(0, 0.7 * (1 - (t - 0.60) / 0.07));
    fish.jawU.rotation.x = -open; fish.jawL.rotation.x = open * 0.9;
    fish.stalk.rotation.x = Math.sin(now * 0.006) * 0.12;
    // the body is dark and still, drawn toward the mouth, and goes in as the jaws close
    mesh.position.copy(st.p); mesh.rotation.y = st.r.y; mesh.scale.copy(st.s);
    if (t > 0.30 && t < 0.62) { const k = (t - 0.30) / 0.32; mesh.position.addScaledVector(away, 0.9 * k); mesh.position.y = st.p.y + 0.15 * k; }
    if (t >= 0.60) { const k = Math.min(1, (t - 0.60) / 0.12); mesh.scale.copy(st.s).multiplyScalar(Math.max(0.001, 1 - k)); mesh.position.lerp(fish.root.position.clone().addScaledVector(toward, 1.0).setY(fish.root.position.y - 0.2), k); }
    if (t >= 0.62 && !snapped) {
      snapped = true;
      playSoundEvent('melee_heavy', { position: center, volume: 0.9, pitch: 0.5, minGap: 60 });
      _finisherBurst(center, 0x4af0d8, 30, [0x4af0d8, 0xe8fff8, 0x2ad8c8]); _spawnFinisherRing(st.p.clone(), 0x4af0d8, 2.4);
    }
  }, st => _spawnFinisherRing(st.p.clone(), 0x2ad8c8, 1.6), cleanup);
};

function bloodstormArc(points, width) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  for (const [size, color, bright] of [[1,0x180610,false],[.32,0xff2146,true]]) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 2, width * size, 4, false),
      new THREE.MeshBasicMaterial({ color, transparent:true, depthWrite:false,
        blending:bright ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.userData.eqFx = true;
    g.add(m);
  }
  g.children[0].renderOrder = 1;
  g.children[1].renderOrder = 2;
  g.userData.eqFx = true;
  return g;
}
function bloodstormArcOpacity(arc, amount) {
  arc.children[0].material.opacity = amount * .54;
  arc.children[1].material.opacity = amount;
}

const _porcelainFinishAt = new WeakMap();
function playPorcelainFinisher(targetId) {
  const target=remoteMeshes[targetId];
  if (!target || window.PVP_BATTLE_SIM?.lowEffects) return false;
  const start=performance.now();
  if (start-(_porcelainFinishAt.get(target)??-Infinity)<700) return true;
  if (!target.visible) return false;
  target.updateWorldMatrix(true,true);
  const center=target.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1.14,0));
  const toward=camera.getWorldPosition(new THREE.Vector3()).sub(center);
  toward.y*=.45;
  if(toward.lengthSq()<.001)toward.set(0,0,1);
  toward.normalize();
  const right=new THREE.Vector3(0,1,0).cross(toward), up=toward.clone().cross(right).normalize();
  if(right.lengthSq()<.001)return false;
  right.normalize();
  const trace=new THREE.Raycaster(undefined,toward.clone().negate(),0,2);
  const paths=[
    [[-.02,.14],[-.10,.22],[-.04,.28],[-.105,.36],[-.075,.49]],
    [[-.02,.14],[.092,.23],[.049,.31],[.117,.42]],
    [[-.02,.14],[.068,.06],[.019,-.02],[.124,-.11],[.083,-.23]],
    [[-.02,.14],[-.09,.042],[-.064,-.064],[-.126,-.14],[-.102,-.27]],
    [[-.064,-.064],[.019,-.02],[.068,.06],[.133,.088]],
  ].map(path=>path.map(([x,y])=>{
    trace.ray.origin.copy(center).addScaledVector(right,x).addScaledVector(up,y).add(toward);
    const hit=trace.intersectObject(target,true).find(({object})=>object.isMesh && object.visible && !object.userData.eqFx);
    return hit?.point.clone().addScaledVector(toward,.012);
  }));
  const strips=[];
  for(const path of paths) for(let i=1;i<path.length;i++)if(path[i-1]&&path[i])strips.push([path[i-1],path[i]]);
  if(!strips.length)return false;
  _porcelainFinishAt.set(target,start);
  const root=new THREE.Group();root.name='porcelain-fracture';
  const bands=[[.012,0x493222],[.0045,0xffe8ca]].map(([width,color],i)=>{
    const pos=[];
    for(const [a,b] of strips){
      const across=b.clone().sub(a).cross(toward).normalize().multiplyScalar(width);
      const lift=toward.clone().multiplyScalar(i*.002);
      const A=a.clone().add(lift), B=b.clone().add(lift);
      const p=A.clone().add(across), q=A.sub(across), r=B.clone().add(across), s=B.sub(across);
      pos.push(...p.toArray(),...q.toArray(),...r.toArray(),...r.toArray(),...q.toArray(),...s.toArray());
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
    m.renderOrder=6+i;root.add(m);return m;
  });
  const flakes=strips.slice(0,9).map(([point],i)=>{
    const m=new THREE.Mesh(new THREE.TetrahedronGeometry(.024+i%3*.006,0),
      new THREE.MeshBasicMaterial({color:i%3?0xffefdb:0xc69a51,transparent:true,depthWrite:false}));
    m.scale.set(1,.66,.48);m.visible=false;root.add(m);
    return {m,point,i};
  });
  _inScene(650,t=>{
    for(const [i,m] of bands.entries()){
      m.material.opacity=(i?.80:.70)*(1-_eqSm((t-.27)/.40));
      m.geometry.setDrawRange(0,6*Math.ceil(strips.length*_eqSm(t/.16)));
    }
    const drop=Math.max(0,t-.22);
    for(const {m,point,i} of flakes){
      m.visible=drop>0;
      m.position.copy(point).addScaledVector(toward,drop*.22).addScaledVector(right,Math.sin(i*2.4)*drop*.25);
      m.position.y-=drop*drop*.65;
      m.rotation.set(drop*(i%3+1),drop*i,-drop*2.4);
      m.material.opacity=1-_eqSm((t-.36)/.64);
    }
  },root);
  return true;
}
const _bloodstormFinisherAt = new WeakMap();
const _gardenFinisherAt = new WeakMap();
function playHungryGardenFinisher(targetId) {
  const target=remoteMeshes[targetId], born=performance.now();
  if (!target || !window.PVP_GARDEN_VINES || window.PVP_BATTLE_SIM?.lowEffects) return false;
  if (born-(_gardenFinisherAt.get(target) ?? -Infinity)<1100) return true;
  if (!target.visible) return false;
  _gardenFinisherAt.set(target,born);
  const fx=window.PVP_GARDEN_VINES(THREE,target.position);
  _inScene(1100,(t,age)=>fx.pose(age),fx.g);
  return true;
}
function playBloodstormFinisher(targetId) {
  const target=remoteMeshes[targetId];
  if (!target || window.PVP_BATTLE_SIM?.lowEffects) return false;
  const born=performance.now();
  if (born-(_bloodstormFinisherAt.get(target) ?? -Infinity)<750) return true;
  if (!target.visible) return false;
  _bloodstormFinisherAt.set(target,born);
  const fx=new THREE.Group(), facing=camera.getWorldQuaternion(new THREE.Quaternion());
  const behind=new THREE.Vector3(0,0,-.32).applyQuaternion(facing);
  fx.position.copy(target.position).add(new THREE.Vector3(0,1.03,0)).add(behind);
  fx.quaternion.copy(facing);
  const shards=[];
  for (const side of [-1,1]) {
    const crescent=new THREE.Group();fx.add(crescent);
    const points=Array.from({length:17},(_,i)=>{
      const u=i/16*2-1;
      return new THREE.Vector3(side*(u+(1-u*u)*.47)+(i%2)*.085,u*1.15,0);
    });
    for(let i=0;i<16;i+=2){
      const arc=bloodstormArc(points.slice(i,i+3),.037);crescent.add(arc);
      const drift=points[i+1].clone().normalize().multiplyScalar(.55+Math.random()*.7);
      drift.z=(Math.random()-.5)*.7;
      shards.push({arc,drift,spin:(Math.random()-.5)*3});
    }
    crescent.userData.side=side;
  }
  _inScene(640,(t,age)=>{
    const strike=_eqSm(age/.13), split=Math.max(0,age-.22);
    for(const crescent of fx.children) {
      crescent.position.x=crescent.userData.side*(1-strike)*.85;
      crescent.scale.setScalar(.76+strike*.24);
    }
    for(const {arc,drift,spin} of shards){
      arc.position.copy(drift).multiplyScalar(split*2);
      arc.rotation.z=spin*split;
      bloodstormArcOpacity(arc,Math.min(1,age/.06)*(1-split/.42));
    }
  },fx);
  return true;
}

// 🟥 The Hacker Pistol's kill: the body does not fall, it crashes. It turns into a black copy of itself that jitters, stretches and blinks, red ERROR labels flicker in the
// air round it, and after about a second and a quarter it is gone in a burst of 1s and 0s. Not one of the pickable finishers: it belongs to the skin (triggerFinisher).
const HACK_ERRORS = ['ERROR', 'FATAL', '0xDEAD', 'SEGFAULT', '404', 'NULL', 'ACCESS DENIED', 'KERNEL PANIC', 'ERR_09', 'FAILED', 'STACK OVERFLOW', 'CORRUPT'];
const X_ERRORS = ['X!@&!@', 'X!@&!@', 'ERR_0x00', 'NULL REF', '%@#!?', 'SEGFAULT', '!!!', 'UNDEFINED', '&&&&', 'X!@&!@'];
const _hackLabels = {};
function _hackLabel(text) {
  if (_hackLabels[text]) return _hackLabels[text];
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(28,0,0,0.82)'; x.fillRect(0, 0, 256, 64); x.strokeStyle = '#ff2a2a'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60);
  x.font = 'bold 34px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#18d8ff'; x.fillText(text, 130, 34); x.fillStyle = '#ff2a2a'; x.fillText(text, 127, 32);        // a hair of chromatic offset
  return _hackLabels[text] = new THREE.CanvasTexture(c);
}
FINISHER_MOVES.glitch = function (mesh, id, c, style = 'hack') {
  const err = style === 'error', alt = err ? 0x5a0010 : 0x00330f, labelSet = err ? X_ERRORS : HACK_ERRORS;     // X!@&!@ crashes in red, with its own name in the air round it
  const body = _finisherMat(err ? 'error' : 'hack', 0x050505); body.color.setHex(0x050505);
  _finisherSwap(mesh, body);
  playSoundEvent('emp_zap', { position: mesh.position, volume: 0.85, minGap: 80 });
  const labels = []; let nextLabel = 0, nextJump = 0, off = new THREE.Vector3(), stretch = new THREE.Vector3(1, 1, 1);
  _finisherDrive(mesh, id, 1250, (t, dt, st) => {
    const now = performance.now();
    if (now >= nextJump) {                                                   // the body hops to a new glitch every 50-90 ms
      nextJump = now + 50 + Math.random() * 40;
      off.set((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.3);
      stretch.set(1 + (Math.random() < 0.4 ? (Math.random() - 0.5) * 0.5 : 0), 1 + (Math.random() < 0.4 ? (Math.random() - 0.3) * 0.5 : 0), 1 + (Math.random() < 0.4 ? (Math.random() - 0.5) * 0.5 : 0));
      body.color.setHex(Math.random() < (err ? 0.3 : 0.18) ? alt : 0x050505);
    }
    mesh.position.copy(st.p).add(off);
    mesh.scale.set(st.s.x * stretch.x, st.s.y * stretch.y, st.s.z * stretch.z);
    mesh.rotation.y = st.r.y + (Math.random() - 0.5) * 0.25 * t;
    mesh.visible = !(t > 0.12 && Math.random() < 0.2);                       // it blinks out for a frame now and then
    if (now >= nextLabel && labels.length < 7) {                             // red ERROR labels in the air round it
      nextLabel = now + 70;
      const mat = new THREE.SpriteMaterial({ map: _hackLabel(labelSet[Math.floor(Math.random() * labelSet.length)]), transparent: true, depthWrite: false, depthTest: false });
      const sp = new THREE.Sprite(mat), w = 0.55 + Math.random() * 0.35; sp.scale.set(w, w / 4, 1);
      sp.position.set(st.p.x + (Math.random() - 0.5) * 1.6, st.p.y + 0.3 + Math.random() * 1.7, st.p.z + (Math.random() - 0.5) * 1.6); sp.renderOrder = 999; scene.add(sp);
      labels.push({ sp, mat, die: now + 260 + Math.random() * 260 });
    }
    for (let i = labels.length - 1; i >= 0; i--) { const l = labels[i]; if (now >= l.die) { scene.remove(l.sp); l.mat.dispose(); labels.splice(i, 1); } else l.sp.visible = Math.random() > 0.15; }
  }, st => {
    const at = st.p.clone().setY(st.p.y + 1.0);
    _hackDigits(at, err ? 34 : 26, 5, 3, 700, 0.3, style); _finisherBurst(at, 0xff2a2a, 14); _spawnFinisherRing(st.p.clone(), err ? 0xff2a3d : 0x39ff6a, 2.0);
    if (err && id !== myId) { try { flashScreen('rgba(255,30,60,0.14)', 140); } catch (e) {} }
  }, () => { for (const l of labels) { scene.remove(l.sp); l.mat.dispose(); } });
};
// 🪙 Midas: the body turns to gold where it stands, a statue, and glints; then it shatters into coins.
FINISHER_MOVES.gold = function (mesh, id, c) {
  const body = _finisherMat('gold', 0xffc83d); body.color.setHex(0xffc83d); body.emissive.setHex(0x3a2400);
  _finisherSwap(mesh, body);
  playSoundEvent('ammo_refill', { position: mesh.position, volume: 0.7, minGap: 80 });
  let nextGlint = 0;
  _finisherDrive(mesh, id, 1150, (t, dt, st) => {
    const now = performance.now();
    mesh.position.copy(st.p); mesh.scale.copy(st.s);
    const k = t < 0.18 ? t / 0.18 : 1;                                           // the gold floods in over a fifth of a second, a pulse as it sets
    body.color.setRGB(1, 0.58 + 0.08 * Math.sin(now * 0.02) * k, 0.05 + 0.2 * (1 - k));            // (linear: this is gold, 255 / 200 / 60, pale for the first instant)
    mesh.scale.multiplyScalar(1 + (t < 0.18 ? Math.sin(t / 0.18 * Math.PI) * 0.05 : 0));
    mesh.rotation.y = st.r.y; mesh.rotation.x = st.r.x; mesh.rotation.z = st.r.z + (t > 0.8 ? (Math.random() - 0.5) * 0.06 * (t - 0.8) / 0.2 : 0);       // a shiver before it goes
    if (now >= nextGlint) {                                                       // glints across the statue
      nextGlint = now + 60;
      _spawnFinisherSpark(st.p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.2 + Math.random() * 1.5, (Math.random() - 0.5) * 0.7)), 0xfff0b0, { size: 0.07, life: 320, vel: new THREE.Vector3(0, 0.6, 0) });
    }
  }, st => {
    const at = st.p.clone().setY(st.p.y + 1.0);
    _coinBurst(at, 36, 7.5, 5.5, 1500, 0.3); _finisherBurst(at, 0xffd24a, 22, [0xffd24a, 0xfff0b0, 0xffb000]); _spawnFinisherRing(st.p.clone(), 0xffd24a, 2.2);
    playSoundEvent('hitmarker', { position: at, volume: 0.9, minGap: 40 });
  });
};
// 🃏 HOUSE OF CARDS: a giant translucent ace of spades appears behind the body, hangs there as the body turns to a flat steel card, then flutters apart into a burst of little cards.
function _aceTexture() {
  if (_aceTexture.t !== undefined) return _aceTexture.t;
  let tex = null;
  try {
    const c = document.createElement('canvas'); c.width = 256; c.height = 368;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(14,14,22,0.78)'; x.fillRect(0, 0, 256, 368);
    x.strokeStyle = '#d0d6e0'; x.lineWidth = 12; x.strokeRect(8, 8, 240, 352);
    x.shadowColor = '#ff2a3a'; x.shadowBlur = 24; x.fillStyle = '#ff4a56'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold 190px serif'; x.fillText('♠', 128, 196);
    x.font = 'bold 60px serif'; x.fillText('A', 52, 62); x.fillText('♠', 52, 118);
    x.save(); x.translate(204, 306); x.rotate(Math.PI); x.fillText('A', 0, 0); x.fillText('♠', 0, 56); x.restore();
    tex = new THREE.CanvasTexture(c);
  } catch (e) { tex = null; }
  return (_aceTexture.t = tex);
}
FINISHER_MOVES.ace = function (mesh, id, c, killerId) {
  const body = _finisherMat('ace', 0x1c1c26); body.color.setHex(0x1c1c26); body.emissive.setHex(0x2a0508);
  _finisherSwap(mesh, body);
  playSoundEvent('hitmarker', { position: mesh.position, volume: 0.6, minGap: 80 });
  const away = _fromKiller(mesh, killerId), tex = _aceTexture();
  const ace = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.45), new THREE.MeshBasicMaterial(tex ? { map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide } : { color: 0x20202c, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  ace.position.set(mesh.position.x + away.x * 0.9, mesh.position.y + 1.2, mesh.position.z + away.z * 0.9);
  ace.lookAt(ace.position.x + away.x, ace.position.y, ace.position.z + away.z);
  scene.add(ace);
  const cleanup = () => { scene.remove(ace); ace.geometry.dispose(); ace.material.dispose(); };
  let burst = false;
  _finisherDrive(mesh, id, 1500, (t, dt, st) => {
    const now = performance.now();
    mesh.position.copy(st.p); mesh.rotation.y = st.r.y; mesh.scale.set(st.s.x, st.s.y, st.s.z * Math.max(0.12, 1 - Math.min(1, t / 0.4) * 0.88));     // flat as a card
    ace.material.opacity = t < 0.12 ? t / 0.12 * 0.6 : t < 0.7 ? 0.6 + 0.08 * Math.sin(now * 0.02) : Math.max(0, 0.6 * (1 - (t - 0.7) / 0.3));
    ace.scale.setScalar(0.85 + 0.15 * Math.min(1, t / 0.15) + (t > 0.7 ? (t - 0.7) * 0.6 : 0));
    if (t > 0.7 && !burst) {
      burst = true;
      const at = st.p.clone().setY(st.p.y + 1.0);
      _finisherBurst(at, 0xff2a3a, 30, [0xff2a3a, 0xf0f2f8, 0x15151c, 0xc4cad4]); _spawnFinisherRing(st.p.clone(), 0xff2a3a, 2.0);
      playSoundEvent('hitmarker', { position: at, volume: 0.8, minGap: 40 });
    }
  }, null, cleanup);
};
// 🕷️ WIDOWMAKER: a giant red spiderweb snaps into being behind the body, which goes dark and still, hangs there a moment, then the web shatters and takes it with it.
function _webThreads(R, spokes, rings) {                                    // where every thread of it lies, how long it is and how it is turned
  const threads = [], lay = (x0, y0, x1, y1) => threads.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: 0, long: Math.hypot(x1 - x0, y1 - y0) * 1.04, turn: Math.atan2(y1 - y0, x1 - x0) });
  const on = (spoke, r) => [Math.cos(spoke * Math.PI * 2 / spokes) * r, Math.sin(spoke * Math.PI * 2 / spokes) * r];
  for (let s = 0; s < spokes; s++) for (let r = 0; r < rings; r++) lay(...on(s, R * r / rings), ...on(s, R * (r + 1) / rings));
  for (let r = 1; r <= rings; r++) for (let s = 0; s < spokes; s++) { const rad = R * r / rings, sag = on(s + .5, rad * .92); lay(...on(s, rad), ...sag); lay(...sag, ...on(s + 1, rad)); }
  return threads;
}
FINISHER_MOVES.web = function (mesh, id, c, killerId) {
  const body = _finisherMat('web', 0x140406); body.color.setHex(0x140406); body.emissive.setHex(0x2a0000);
  _finisherSwap(mesh, body);
  playSoundEvent('emp_zap', { position: mesh.position, volume: 0.7, minGap: 80 });
  const away = _fromKiller(mesh, killerId), threads = _webThreads(1.75, 12, 6), glow = gpLight(0xff2a2a, 0, { side: THREE.DoubleSide });
  const web = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .03, .012), glow, threads.length), one = new THREE.Object3D();
  web.frustumCulled = false; web.renderOrder = 5;
  const lay = () => { threads.forEach((T, i) => { one.position.set(T.x, T.y, T.z); one.rotation.z = T.turn; one.scale.set(T.long, 1, 1); one.updateMatrix(); web.setMatrixAt(i, one.matrix); }); web.instanceMatrix.needsUpdate = true; };
  lay();
  web.position.copy(mesh.position).addScaledVector(away, .85).setY(mesh.position.y + 1);
  web.lookAt(web.position.x + away.x, web.position.y, web.position.z + away.z);
  scene.add(web);
  let brokeAt = 0;
  const cleanup = () => { scene.remove(web); web.geometry.dispose(); glow.dispose(); web.dispose(); };
  _finisherDrive(mesh, id, 1700, (t, dt, st) => {
    const now = performance.now();
    mesh.position.copy(st.p); mesh.rotation.y = st.r.y + Math.sin(now * 0.09) * 0.03 * (t < 0.55 ? 1 : 0); mesh.scale.copy(st.s);
    if (t < 0.55) {
      const grow = Math.min(1, t / 0.12);
      web.scale.setScalar(.3 + .7 * grow); glow.opacity = grow * (.85 + .15 * Math.sin(now * .03));
      return;
    }
    if (!brokeAt) {
      brokeAt = now;
      for (const T of threads) T.v = [T.x * 2.2 + (Math.random() - .5) * 2, T.y * 2.2 + 1 + Math.random() * 2, 1.5 + Math.random() * 3];
      playSoundEvent('freeze_shatter', { position: web.position, volume: 0.8, minGap: 60 });
      _finisherBurst(st.p.clone().setY(st.p.y + 1), 0xff2a2a, 26, [0xff2a2a, 0xff8a8a, 0x2a0000]); _spawnFinisherRing(st.p, 0xff2a2a, 2.0);
    }
    const k = Math.min(1, (now - brokeAt) / 520);
    threads.forEach((T, i) => { T.x += T.v[0] * dt; T.y += T.v[1] * dt; T.z += T.v[2] * dt; T.v[1] -= 6 * dt; T.turn += dt * (i % 2 ? 4 : -4); });       // every strand flies off, turning, and fades
    lay(); glow.opacity = 1 - k;
    mesh.visible = k < 0.25;                                                     // the body goes with the first of it
  }, null, cleanup);
};
// 👾 GLITCH.EXE: the body flickers into a cyan-and-magenta hologram, tears into blocky slices, shrinks away in steps like a low-res image, and bursts into pixels.
FINISHER_MOVES.hologram = function (mesh, id, c) {
  const body = new THREE.MeshBasicMaterial({ color: 0x2bf0ff, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  _finisherSwap(mesh, body);
  playSoundEvent('emp_zap', { position: mesh.position, volume: 0.8, minGap: 80 });
  let nextTear = 0, nextPix = 0, off = new THREE.Vector3();
  _finisherDrive(mesh, id, 1350, (t, dt, st) => {
    const now = performance.now();
    if (now >= nextTear) {                                                    // every 60-110 ms the picture tears: a new colour, a sideways slip
      nextTear = now + 60 + Math.random() * 50;
      body.color.setHex(Math.random() < 0.5 ? 0x2bf0ff : 0xff2bd6);
      off.set((Math.random() < 0.5 ? -1 : 1) * Math.random() * 0.28, 0, (Math.random() - 0.5) * 0.18);
    }
    const steps = t < 0.55 ? 1 : Math.max(0.04, 1 - Math.floor((t - 0.55) / 0.45 * 7) / 7);   // the last half shrinks in seven jumps, low-res
    mesh.position.copy(st.p).add(off);
    mesh.scale.set(st.s.x, st.s.y * steps, st.s.z);
    mesh.rotation.y = st.r.y;
    body.opacity = (0.55 + 0.25 * Math.sin(now * 0.05)) * (t > 0.85 ? (1 - t) / 0.15 : 1);
    mesh.visible = !(t > 0.1 && Math.random() < 0.22);                         // it drops out for a frame now and then
    if (now >= nextPix) {                                                      // blocks lifting off it
      nextPix = now + 35;
      _spawnFinisherSpark(st.p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.1 + Math.random() * 1.7 * steps, (Math.random() - 0.5) * 0.7)), Math.random() < 0.5 ? 0x2bf0ff : 0xff2bd6,
        { size: 0.06, life: 420, vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 1.2, (Math.random() - 0.5) * 0.8) });
    }
  }, st => {
    const at = st.p.clone().setY(st.p.y + 0.9);
    _finisherBurst(at, 0xff2bd6, 34, [0xff2bd6, 0x2bf0ff, 0xffffff]); _spawnFinisherRing(st.p.clone(), 0x2bf0ff, 2.0);
    playSoundEvent('hitmarker', { position: at, volume: 0.8, minGap: 40 });
  }, () => body.dispose());
};
// ⚫ Oblivion: the body is drawn into the middle of itself. It goes black, spins up, is stretched thin and pulled to a point at the chest while a black hole opens there (a
// black ball with a white ring round it, specks falling in), and then the hole itself shrinks and fades. No ragdoll.
FINISHER_MOVES.void = function (mesh, id) {
  const body = _finisherMat('void', 0x000000); body.color.setHex(0x000000);
  _finisherSwap(mesh, body);
  playSoundEvent('blackhole_collapse', { position: mesh.position, volume: 0.9, minGap: 80 });
  const centre = mesh.position.clone(); centre.y += 1.0;
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 1, depthWrite: false });
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), holeMat); hole.position.copy(centre); hole.scale.setScalar(0.01); scene.add(hole);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xeef4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 8, 48), ringMat); ring.position.copy(centre); ring.rotation.x = 1.15; scene.add(ring);
  const ring2Mat = new THREE.MeshBasicMaterial({ color: 0xbfd0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.014, 6, 48), ring2Mat); ring2.position.copy(centre); ring2.rotation.set(1.15, 0, 0.5); scene.add(ring2);
  let nextSpeck = 0;
  const cleanup = () => {
    scene.remove(hole, ring, ring2); hole.geometry.dispose(); holeMat.dispose(); ring.geometry.dispose(); ringMat.dispose(); ring2.geometry.dispose(); ring2Mat.dispose();
  };
  _finisherDrive(mesh, id, 1500, (t, dt, st) => {
    const now = performance.now();
    const pull = _ease(Math.min(1, t / 0.6));                              // 0..1: how far into the hole the body has gone
    const s = Math.max(0.02, 1 - pull);
    const stretch = 1 + 0.9 * Math.sin(Math.PI * Math.min(1, pull));       // pulled long on the way in, then to a point
    const sy = Math.max(0.02, st.s.y * s * stretch);
    mesh.scale.set(Math.max(0.02, st.s.x * Math.pow(s, 1.35)), sy, Math.max(0.02, st.s.z * Math.pow(s, 1.35)));
    mesh.position.set(st.p.x, st.p.y + Math.max(0, 1.0 * st.s.y - 1.0 * sy) * 0.9, st.p.z);   // the chest holds still: it is what everything falls toward
    mesh.rotation.y = st.r.y + pull * pull * 11;
    mesh.rotation.z = st.r.z + Math.sin(pull * 6) * 0.25 * (1 - pull);
    const open = _ease(Math.min(1, t / 0.4)), close = t > 0.7 ? Math.max(0, 1 - (t - 0.7) / 0.3) : 1;   // it opens fast, holds, then closes and fades
    hole.scale.setScalar(Math.max(0.01, 0.95 * open * close)); holeMat.opacity = t > 0.82 ? Math.max(0, 1 - (t - 0.82) / 0.18) : 1;
    ring.rotation.z += 8 * dt; ring2.rotation.z -= 5 * dt;
    ring.scale.setScalar(Math.max(0.01, (0.8 + 0.5 * open) * close)); ringMat.opacity = 0.9 * open * close;
    ring2.scale.setScalar(Math.max(0.01, (0.6 + 0.9 * open) * close)); ring2Mat.opacity = 0.5 * open * close;
    if (now >= nextSpeck && t < 0.75) {                                    // white specks fall into the middle
      nextSpeck = now + 28;
      const way = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.8, Math.random() - 0.5).normalize().multiplyScalar(1.2 + Math.random() * 0.9), life = .36 + Math.random() * .16;
      PVP_SPECKS.add('puff', { at: centre.clone().add(way), v: way.multiplyScalar(-1 / life), size: .035, life, hold: .8 });
    }
  }, st => _spawnFinisherRing(st.p.clone(), 0xeef4ff, 1.5), cleanup);
};
// ❄️ Frost: the body freezes where it stands, glassy and pale, shivering harder as the frost takes it, and shatters like glass: chunks of ice fly out and turn, a spray of shards, a ring.
function _iceChunks(pos, n) {                                                // big pieces of ice: they fly, land on the floor and skid
  const ice = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshPhongMaterial({ color: 0xbfeaff, emissive: 0x16486a, shininess: 200, specular: 0xffffff, transparent: true, opacity: .88 }), n);
  const one = new THREE.Object3D(), some = (least, more) => least + Math.random() * more, floor = pos.y - .96;
  const pieces = Array.from({ length: n }, () => ({ at: pos.clone().add(new THREE.Vector3(some(-.25, .5), some(-.45, .9), some(-.25, .5))), v: new THREE.Vector3(some(-3.25, 6.5), some(1.5, 4.5), some(-3.25, 6.5)),
    turn: new THREE.Vector3(some(0, 9), some(0, 9), some(0, 9)), size: new THREE.Vector3(some(.6, .8), some(.9, 1.4), some(.6, .8)).multiplyScalar(some(.05, .12)), life: some(1.1, .6) }));
  ice.frustumCulled = false;
  _inScene(1700, (t, age, dt) => {
    pieces.forEach(({ at, v, turn, size, life }, i) => {
      at.addScaledVector(v, dt); v.y -= 17 * dt; v.x *= 1 - .6 * dt; v.z *= 1 - .6 * dt;
      if (at.y < floor && v.y < 0) { at.y = floor; v.y *= -.3; v.x *= .7; v.z *= .7; }
      one.position.copy(at); one.rotation.set(turn.x * age, turn.y * age, turn.z * age); one.scale.copy(size).multiplyScalar(Math.max(.001, Math.min(1, (life - age) / (life * .3))));       // it melts away at the end
      one.updateMatrix(); ice.setMatrixAt(i, one.matrix);
    });
    ice.instanceMatrix.needsUpdate = true;
  }, ice);
}
FINISHER_MOVES.glass = function (mesh, id, c) {
  const ice = _finisherMat('glass', 0xbfeaff, 0.8); ice.color.setHex(0xbfeaff); ice.emissive.setHex(0x1a4a66);
  _finisherSwap(mesh, ice);
  playSoundEvent('hitmarker', { position: mesh.position, volume: 0.6, minGap: 60 });
  let nextGlint = 0;
  _finisherDrive(mesh, id, 1050, (t, dt, st) => {
    const now = performance.now();
    mesh.position.copy(st.p); mesh.scale.copy(st.s);
    const k = t < 0.16 ? t / 0.16 : 1;                                             // the frost sweeps over in a sixth of a second
    ice.color.setRGB(0.56 + 0.44 * (1 - k), 0.78 + 0.22 * (1 - k), 1); ice.opacity = 0.62 + 0.3 * k;
    const shake = t > 0.55 ? (t - 0.55) / 0.45 : 0;                                // and it shivers harder and harder, about to go
    mesh.position.x += (Math.random() - 0.5) * 0.05 * shake; mesh.position.z += (Math.random() - 0.5) * 0.05 * shake;
    mesh.rotation.y = st.r.y + (Math.random() - 0.5) * 0.12 * shake;
    if (now >= nextGlint) { nextGlint = now + 55; _spawnFinisherSpark(st.p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.2 + Math.random() * 1.5, (Math.random() - 0.5) * 0.7)), 0xe8fbff, { size: 0.05, life: 300, vel: new THREE.Vector3(0, 0.5, 0) }); }
  }, st => {
    const at = st.p.clone().setY(st.p.y + 1.0);
    _iceChunks(at, 16); _iceBurst(at, 60, 7, 4.5, 1500, 0.22); _finisherBurst(at, 0xcfefff, 26, [0xffffff, 0xbfeaff, 0x8fdcff]); _spawnFinisherRing(st.p.clone(), 0xbfeaff, 2.2);
    playSoundEvent('freeze_shatter', { position: at, volume: 1.0, minGap: 40 });
  });
};
function playMegalodonLunge(targetId,killerId) {
  const target=remoteMeshes[targetId];
  if(!target)return false;
  const born=performance.now();
  if(born<(target._megalodonUntil||0))return true;
  if(!target.visible)return false;
  target._megalodonUntil=born+900;
  const at=target.position.clone().add(new THREE.Vector3(0,1.05,0)),killer=players[killerId];
  const from=killerId===myId?camera.position:killer;
  const dir=from?new THREE.Vector3(at.x-from.x,0,at.z-from.z):new THREE.Vector3(0,0,-1);
  if(dir.lengthSq()<.001)dir.set(0,0,-1);dir.normalize();
  const root=new THREE.Group();root.name='megalodon-lunge';root.scale.setScalar(7.6);
  root.rotation.y=Math.atan2(-dir.x,-dir.z);
  const fill=new THREE.MeshBasicMaterial({color:0x25b9e7,transparent:true,opacity:.28,side:THREE.DoubleSide,
    depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const wire=new THREE.LineBasicMaterial({color:0x97faff,transparent:true,opacity:.85,depthWrite:false,toneMapped:false});
  root.add(buildFacetedSharkHull(fill));
  sharkFin(root,fill,[[.043,.045],[-.047,.045],[-.062,.145],[-.012,.103]],0,-.051);
  sharkFin(root,fill,[[.029,.104],[.005,.027],[-.047,.002],[.004,-.027],[.028,-.092],[-.027,-.030],[-.036,.016]],0,.229);
  for(const side of [-1,1])sharkFin(root,fill,[[.023,.015],[-.053,-.066],[-.087,-.021]],side*.050,-.067).rotateX(side*.78);
  for(const mesh of [...root.children])mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,17),wire));
  let crossed=false;
  _inScene(510,t=>{
    root.position.copy(at).addScaledVector(dir,(t-.48)*10);root.position.y+=.32*Math.sin(t*Math.PI);
    const alpha=Math.min(1,t*10,(1-t)*6);fill.opacity=.33*alpha;wire.opacity=.88*alpha;
    if(t>=.48&&!crossed){crossed=true;_finisherBurst(at,0x5fe9ff,8);}
  },root);
  return true;
}

// The kill: thorned vines burst out of the ground round the body, wind up it, and wither away with it
FINISHER_MOVES.thorn = function (mesh, id, c, killerId) {
  const body = _finisherMat('thorn', 0x1c3a14); body.color.setHex(0x1c3a14);
  _finisherSwap(mesh, body);
  playSoundEvent('wood_break', { position: mesh.position, volume: 0.6, minGap: 80 });
  const root = new THREE.Group(); root.position.copy(mesh.position); scene.add(root);
  const green = new THREE.MeshLambertMaterial({ color: 0x3a8a2a, transparent: true }), thornM = new THREE.MeshLambertMaterial({ color: 0xe8dfb0, transparent: true });
  const vines = [], thorns = [], one = new THREE.Matrix4(), size = new THREE.Vector3();
  for (let i = 0; i < 9; i++) {
    const a0 = i / 9 * Math.PI * 2, turns = 0.9 + (i % 3) * 0.25, h = 1.5 + (i % 4) * 0.18, pts = [];
    for (let k = 0; k <= 14; k++) { const s = k / 14, a = a0 + s * turns * Math.PI * 2, r = 0.42 + 0.14 * Math.sin(s * 6 + i); pts.push(new THREE.Vector3(Math.cos(a) * r * (1 - s * 0.35), s * h, Math.sin(a) * r * (1 - s * 0.35))); }
    const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, 30, 0.04, 6, false); root.add(new THREE.Mesh(geo, green));
    const delay = i * 0.025;
    for (let k = 1; k < 12; k++) thorns.push({ at: curve.getPoint(k / 12), turn: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(k * 2.4 + i), 0.15, Math.sin(k * 2.4 + i)).normalize()), when: k / 12, delay });
    vines.push({ geo, total: geo.index.count, delay });
  }
  const spikes = new THREE.InstancedMesh(new THREE.ConeGeometry(0.022, 0.13, 5), thornM, thorns.length); spikes.frustumCulled = false; root.add(spikes);
  const cleanup = () => { scene.remove(root); disposeBody(root); };
  let burst = false;
  _finisherDrive(mesh, id, 1850, (t, dt, st) => {
    mesh.position.copy(st.p); mesh.rotation.y = st.r.y; mesh.scale.copy(st.s);
    const grow = Math.min(1, t / 0.28), wither = t < 0.62 ? 0 : (t - 0.62) / 0.38;                      // up in a quarter of a second, still, then dry out and drop
    const reach = delay => Math.max(0, Math.min(1, (grow - delay) * 1.1));
    for (const v of vines) v.geo.setDrawRange(0, Math.floor(v.total * reach(v.delay) / 3) * 3);
    thorns.forEach((T, i) => spikes.setMatrixAt(i, one.compose(T.at, T.turn, size.setScalar(T.when <= reach(T.delay) ? 1 - wither * 0.6 : 0))));
    spikes.instanceMatrix.needsUpdate = true;
    green.color.setRGB(0.23 + wither * 0.30, 0.54 - wither * 0.22, 0.17 - wither * 0.05); green.opacity = 1 - Math.max(0, wither - 0.4) / 0.6; thornM.opacity = green.opacity;
    root.scale.y = 1 - wither * 0.25; root.position.y = st.p.y - wither * 0.15;
    if (!burst && t > 0.12) { burst = true; _finisherBurst(st.p.clone().setY(st.p.y + 0.3), 0x6ad03a, 22, [0x3a8a2a, 0x6ad03a, 0xe8dfb0]); _spawnFinisherRing(st.p.clone(), 0x4aff2a, 1.8); }
    mesh.visible = wither < 0.5 || ((now => Math.floor(now / 60) % 2)(performance.now()) === 0);   // the withering body flickers out with it
  }, null, cleanup);
};

// The kill: a flock of silver cranes spirals up round the body (which turns to pale paper), then scatters and takes it with it
FINISHER_MOVES.origami = function (mesh, id, c, killerId) {
  const paper = _finisherMat('origami', 0xeeeeea); paper.color.setHex(0xeeeeea);
  _finisherSwap(mesh, paper);
  playSoundEvent('wood_break', { position: mesh.position, volume: 0.35, minGap: 80 });
  const root = new THREE.Group(); root.position.copy(mesh.position); scene.add(root);
  const flock = [];
  for (let i = 0; i < 9; i++) { const cr = _orCrane(0.24); root.add(cr); flock.push({ cr, ph: i / 9 * Math.PI * 2, h: 0.25 + (i % 5) * 0.34, sp: 0.9 + (i % 3) * 0.18, v: null }); }
  const cleanup = () => { scene.remove(root); };
  const p = new THREE.Vector3(), nxt = new THREE.Vector3();
  _finisherDrive(mesh, id, 2150, (t, dt, st) => {
    const now = performance.now(); mesh.position.copy(st.p); mesh.rotation.y = st.r.y; mesh.scale.copy(st.s);
    for (const f of flock) {
      if (t < 0.62) {                                                     // the spiral: round the body, climbing
        const a = f.ph + t * 11 * f.sp, r = 0.95 - 0.2 * Math.sin(t * 3 + f.ph), y = f.h + t * 0.9;
        p.set(Math.cos(a) * r, y, Math.sin(a) * r); nxt.set(Math.cos(a + 0.2) * r, y + 0.03, Math.sin(a + 0.2) * r);
        f.cr.position.copy(p); f.cr.lookAt(f.cr.parent.localToWorld(p.clone().add(p.clone().sub(nxt))));      // (the crane's nose is -z: it faces away from where lookAt looks)
        f.cr.scale.setScalar(0.24 * Math.min(1, t / 0.08)); f.last = f.cr.position.clone(); f.tan = nxt.clone().sub(p).normalize();
      } else {                                                            // the scatter: every one flies off along its own line and shrinks
        if (!f.v) f.v = new THREE.Vector3(f.tan.x * 3 + Math.cos(f.ph) * 2.5, 1.5 + (f.ph % 2) * 2, f.tan.z * 3 + Math.sin(f.ph) * 2.5);
        f.cr.position.addScaledVector(f.v, dt); f.v.y += dt * 0.8; f.cr.scale.setScalar(Math.max(0.001, 0.24 * (1 - (t - 0.62) / 0.38)));
      }
      f.cr.userData.flap(0.55 * Math.sin(now * 0.016 + f.ph * 3));
    }
    if (t > 0.6) mesh.scale.copy(st.s).multiplyScalar(Math.max(0.02, 1 - (t - 0.6) / 0.3));           // the body folds away to nothing
  }, null, cleanup);
};

// The kill: the body glitches into holographic cubes, which jitter, break apart and wink out
FINISHER_MOVES.glitchcube = function (mesh, id, c) {
  const holo = new THREE.MeshBasicMaterial({ color: 0x8a5cff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  _finisherSwap(mesh, holo);
  playSoundEvent('emp_zap', { position: mesh.position, volume: 0.8, minGap: 80 });
  const root = new THREE.Group(); root.position.copy(mesh.position); scene.add(root);
  const light = gpLight(0xffffff, .85), blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), light, 46), one = new THREE.Object3D(), tint = new THREE.Color();
  blocks.frustumCulled = false; root.add(blocks);
  const cubes = Array.from({ length: 46 }, (_, i) => {
    blocks.setColorAt(i, tint.setHex([0xa04bff, 0x2bf0ff, 0xf4eaff][i % 3]));
    return { home: new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.1 + Math.random() * 1.7, (Math.random() - 0.5) * 0.5), v: new THREE.Vector3((Math.random() - 0.5) * 3.2, 0.6 + Math.random() * 2.6, (Math.random() - 0.5) * 3.2),
      s: 0.07 + Math.random() * 0.11, spin: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6) };
  });
  const cleanup = () => { scene.remove(root); disposeBody(root); holo.dispose(); };
  let tickAt = 0;
  _finisherDrive(mesh, id, 1700, (t, dt, st) => {
    const now = performance.now(); mesh.position.copy(st.p); mesh.rotation.y = st.r.y; mesh.scale.copy(st.s);
    if (now > tickAt) { tickAt = now + 55; holo.color.setHex(Math.random() < 0.5 ? 0x8a5cff : 0x2bf0ff); holo.opacity = 0.25 + Math.random() * 0.5; }
    mesh.visible = t < 0.38 ? (Math.random() > 0.18) : t < 0.55 ? (Math.random() > 0.55) : false;                    // it flickers, then is gone: the cubes are what is left
    const form = Math.max(0, Math.min(1, (t - 0.20) / 0.20)), blow = Math.max(0, (t - 0.55) / 0.45);
    const shake = 0.02 * (1 - blow);
    blocks.visible = form > 0 && blow < 1; light.opacity = 0.85 * (1 - blow);
    cubes.forEach((c, i) => {
      one.position.copy(c.home).addScaledVector(c.v, blow * blow * 1.2); one.position.x += (Math.random() - 0.5) * shake; one.position.y += (Math.random() - 0.5) * shake - blow * blow * 0.4;
      one.rotation.set(c.spin.x * blow, c.spin.y * blow, c.spin.z * blow); one.scale.setScalar(Math.max(0.001, c.s * form * (1 - blow * blow))); one.updateMatrix();
      blocks.setMatrixAt(i, one.matrix);
    });
    blocks.instanceMatrix.needsUpdate = true;
    root.position.set(st.p.x, st.p.y, st.p.z);
  }, null, cleanup);
};
