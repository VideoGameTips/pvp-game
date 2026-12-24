// 🎬 THE REPLAY FROM SIX CAMERAS (from the list of your last matches, "watch"): every kill was recorded for three seconds, and here it is
// played again, seen from above, from both sides, from behind and through the eyes of both. Fetched when somebody presses "watch" (packs.js).

Object.assign(THEATER, {
  replay: null,
  startedAt: 0,
  durationMs: 4000,    // slow-mo: 3 s of action stretched to 4 s
  ghosts: {},          // id -> { mesh } temporary actor meshes
  ghostGroup: null,
  cams: [],            // 6 THREE.PerspectiveCamera
  labels: ['TOP', 'FIRST PERSON', 'LEFT', 'RIGHT', 'THIRD PERSON', 'OPPONENT'],
});
function buildTheaterCams() {
  if (THEATER.cams.length) return;
  for (let i = 0; i < 6; i++) {
    const c = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    THEATER.cams.push(c);
  }
}
function openKillTheater(index) {
  const replay = killLog[index];
  if (!replay) return;
  if (replay.mapId && !MAP_GROUPS[replay.mapId] && ARCHIVED_MAP_IDS.has(replay.mapId)) {   // a kill on one of the old maps (without it: the plain stage)
    needMap(replay.mapId).catch(() => { replay.mapId = null; }).then(() => openKillTheater(index)); return;
  }
  buildTheaterCams();
  THEATER.active = true; document.body.classList.add('theater');         // (health, ammo and the crosshair are away: match.css)
  THEATER.replay = replay;
  THEATER.startedAt = performance.now();
  // Play at 1.5× the real event speed. Frames were sampled every ~100 ms, so the
  // real clip length is frames*100 ms; divide by 1.5 to compress the playback.
  THEATER.durationMs = Math.max(700, (replay.frames.length * 100) / 1.5);
  // The 6-cam theater renders to the WebGL canvas (low z-index). Any full-screen
  // menu (e.g. #mode-screen, ~93% opaque black) would cover it, so hide them
  // while the theater is open and restore them on close.
  THEATER._hidden = [];
  for (const sel of ['mode-screen', 'shop-screen', 'loadout-screen', 'login-screen', 'overlay']) {
    const el = document.getElementById(sel);
    if (el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none') {
      THEATER._hidden.push([el, el.style.display]);
      el.style.display = 'none';
    }
  }
  // Build ghost actor meshes for every entity in the replay
  THEATER.ghostGroup = new THREE.Group();
  scene.add(THEATER.ghostGroup);
  THEATER.ghosts = {};
  // Show the ACTUAL map the kill happened on. Maps are persistent groups toggled
  // by activateMap(); we record the kill's map in the replay (mapId) and switch
  // to it here, restoring the previous map on close. Old replays without a mapId
  // (or an unknown map) fall back to a generic lit stage so they're still visible.
  THEATER._prevMap = activeMapName;
  THEATER._prevBg = scene.background;
  const realMap = replay.mapId && MAP_GROUPS[replay.mapId] ? replay.mapId : null;
  THEATER.stageGround = THEATER.stageGrid = THEATER.stageLight = null;
  if (realMap) {
    activateMap(realMap);
    const sky = MAP_GROUPS[realMap]._skyColor;
    scene.background = new THREE.Color(sky != null ? sky : 0x87ceeb);
  } else {
    // Fallback generic stage: a big lit ground plane + bright light follow the action.
    const stageGround = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshLambertMaterial({ color: 0x2a3340 }));
    stageGround.rotation.x = -Math.PI / 2;
    THEATER.ghostGroup.add(stageGround);
    THEATER.stageGround = stageGround;
    const stageGrid = new THREE.GridHelper(200, 80, 0x4a5a6a, 0x33414f);
    THEATER.ghostGroup.add(stageGrid);
    THEATER.stageGrid = stageGrid;
    const stageLight = new THREE.PointLight(0xffffff, 1.1, 0, 1.2);
    THEATER.ghostGroup.add(stageLight);
    THEATER.stageLight = stageLight;
    scene.background = new THREE.Color(0x10141c);
  }
  THEATER._lastT = performance.now();
  const f0 = replay.frames[0];
  for (const id of Object.keys(f0.entities)) {
    const isKiller = id === replay.killerId;
    const isVictim = id === replay.victimId;
    // A replay keeps no skins, only names: you wear yours, a name of the cast wears its own, anybody else stays plain.
    const name = isKiller ? (id === replay.killerId && replay.killer ? replay.killer : (id === myId ? (currentUser?.username || 'You') : 'Killer'))
               : isVictim ? (replay.victim || 'Victim') : 'Player';
    const team = isKiller ? 'ally' : 'enemy';
    const body = makePlayerMesh(name, false, team, id === myId || isKiller ? resolveSkinId(mySkin) : lookOfName(name));
    if (body._rig) {
      PVP_PEOPLE.outline(body, isKiller ? 'ally' : isVictim ? 'enemy' : null);
      body._rig.holdsGun = isKiller; // killer keeps the weapon arm raised
    }
    if (isKiller) armRemoteMesh(body, [...WEAPONS, ...MELEE_ITEMS, ...SUPPORT_ITEMS].find(w => w.name === replay.weapon)?.id || 'ak20');   // what it was done with (a recording keeps its name)
    THEATER.ghostGroup.add(body);
    THEATER.ghosts[id] = { mesh: body, isKiller, isVictim };
  }
  // Bullet/muzzle-flash FX layer for the replay.
  THEATER.fxGroup = new THREE.Group();
  THEATER.ghostGroup.add(THEATER.fxGroup);
  THEATER.tracers = [];
  THEATER.fireTimer = 0;
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffdd66, transparent: true, opacity: 0 }));
  THEATER.fxGroup.add(flash);
  THEATER.muzzleFlash = flash;
  // Overlay frame with 6 labeled panes + close button
  let ov = document.getElementById('theater-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'theater-overlay';
    document.body.appendChild(ov);
  }
  ov.style.display = 'block';
  ov.innerHTML = `<header><b data-no-i18n>${I18N.t('{who} · {weapon}', { who: escHtml(replay.victim), weapon: escHtml(I18N.t(replay.weapon)) })}</b>
      <button type="button" class="hud-btn" id="theater-rec">${PVP_ICON('film')}<span>SAVE CLIP</span></button><button type="button" class="hud-btn" id="theater-close">${PVP_ICON('close')}<span>CLOSE</span></button></header>
    ${THEATER.labels.map((l, i) => `<span class="pane" style="left:${i % 2 * 50}%;top:${Math.floor(i / 2) * 33.33}%">${l}</span>`).join('')}`;
  document.getElementById('theater-close').addEventListener('click', closeKillTheater);
  document.getElementById('theater-rec').addEventListener('click', recordTheaterClip);
  // The theater drives its OWN render loop. The main game loop() only runs after
  // a match has started, but the kill log is opened from the cold menu/lobby —
  // so without this the viewports never get drawn (pure black). theaterTick()
  // owns rendering while active; loop() defers to it (see loop()).
  requestAnimationFrame(theaterTick);
}
function theaterTick() {
  if (!THEATER.active) return;
  renderTheater();
  requestAnimationFrame(theaterTick);
}

// 🎬 Record the 6-cam theater canvas to a downloadable webm video (~5 s)
function recordTheaterClip() {
  const btn = document.getElementById('theater-rec');
  if (!btn || btn._recording) return;
  if (!renderer.domElement.captureStream) { alert('Your browser does not support canvas video capture.'); return; }
  btn._recording = true;
  const label = btn.querySelector('span'), ready = () => { btn._recording = false; btn.classList.remove('rec'); label.textContent = 'SAVE CLIP'; };
  btn.classList.add('rec'); label.textContent = 'RECORDING';
  const stream = renderer.domElement.captureStream(30);
  const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  const chunks = [];
  let rec;
  try { rec = new MediaRecorder(stream, { mimeType: mime }); }
  catch (e) { alert('Your browser does not support canvas video capture.'); ready(); return; }
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const r = THEATER.replay;
    a.href = url;
    a.download = `killcam_${r ? r.victim.replace(/\s+/g,'_') : 'clip'}_${Date.now()}.webm`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    ready();
  };
  rec.start();
  setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 5000); // 5-second clip
}
function closeKillTheater() {
  THEATER.active = false; document.body.classList.remove('theater');
  if (THEATER.ghostGroup) { scene.remove(THEATER.ghostGroup); THEATER.ghostGroup = null; }
  THEATER.ghosts = {};
  THEATER.stageGround = THEATER.stageGrid = THEATER.stageLight = null;
  THEATER.fxGroup = null; THEATER.tracers = null; THEATER.muzzleFlash = null;
  // Restore the map that was active before the theater swapped to the replay's map.
  if (THEATER._prevMap && MAP_GROUPS[THEATER._prevMap]) { activateMap(THEATER._prevMap); THEATER._prevMap = null; }
  if (THEATER._prevBg !== undefined) { scene.background = THEATER._prevBg; THEATER._prevBg = undefined; }
  const ov = document.getElementById('theater-overlay');
  if (ov) ov.style.display = 'none';
  // Restore any menu screens we hid when the theater opened.
  if (THEATER._hidden) {
    for (const [el, disp] of THEATER._hidden) { el.style.display = disp || 'flex'; }
    THEATER._hidden = null;
  }
}
// A camera that would stand behind a wall comes in front of it.
const _theaterRay = new THREE.Raycaster();
function clearOfWalls(from, x, y, z) {
  const way = new THREE.Vector3(x, y, z).sub(from), far = way.length(), map = MAP_GROUPS[activeMapName];
  if (!map || !far) return new THREE.Vector3(x, y, z);
  _theaterRay.set(from, way.divideScalar(far)); _theaterRay.far = far;
  const hit = _theaterRay.intersectObject(map, true).find(h => h.object.visible && !h.object.material?.transparent);
  return from.clone().addScaledVector(way, hit ? Math.max(.6, hit.distance - .3) : far);
}
function renderTheater() {
  const replay = THEATER.replay;
  if (!replay || !replay.frames.length) { closeKillTheater(); return; }
  const t = (performance.now() - THEATER.startedAt) / THEATER.durationMs;
  // Play ONCE (no loop): clamp progress to the last frame and freeze on the
  // kill moment when finished. `done` stops the gunfire FX after the kill.
  const done = t >= 1;
  const clampT = Math.min(0.99999, t);
  const i = Math.min(replay.frames.length - 1, Math.floor(clampT * replay.frames.length));
  const frame = replay.frames[i];
  // dt for the walk animation (clamped). theaterTick/loop both call us per frame.
  const nowMs = performance.now();
  const dt = Math.min(0.05, Math.max(0, (nowMs - (THEATER._lastT || nowMs)) / 1000));
  THEATER._lastT = nowMs;
  // Position ghosts. Models have their origin at the feet; recorded e.y is the
  // eye/upper-body height, so drop ~1.6 m to stand them on the ground.
  for (const [id, e] of Object.entries(frame.entities)) {
    const g = THEATER.ghosts[id];
    if (g) {
      g.mesh.position.set(e.x, Math.max(0, (e.y || 1) - 1.6), e.z);
      // +PI so the face (+Z side) points along forward, matching makePlayerMesh /
      // the remote-player convention. Without it killcam heads render backwards.
      g.mesh.rotation.y = (e.rotY || 0) + Math.PI;
      animateCharacterMesh(g.mesh, dt, 0); // walk-cycle from distance moved
    }
  }
  const killer = frame.entities[replay.killerId];
  const victim = frame.entities[replay.victimId];
  // ── Bullets + muzzle flash: fire tracers from the killer's gun at the victim ──
  if (THEATER.fxGroup && killer && victim) {
    const kFeet = Math.max(0, (killer.y || 1) - 1.6);
    const fwd = new THREE.Vector3(-Math.sin(killer.rotY || 0), 0, -Math.cos(killer.rotY || 0));
    const muzzle = new THREE.Vector3(killer.x + fwd.x * 0.7, kFeet + 1.34, killer.z + fwd.z * 0.7);
    const target = new THREE.Vector3(victim.x, Math.max(0, (victim.y || 1) - 1.6) + 1.2, victim.z);
    THEATER.fireTimer -= dt;
    if (!done && THEATER.fireTimer <= 0) {
      THEATER.fireTimer = 0.11; // cyclic fire while replaying
      // Tracer: a thin bright cylinder that flies muzzle -> victim chest.
      const dir = target.clone().sub(muzzle); const len = Math.max(0.4, dir.length());
      const geo = new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6);
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff0a0 });
      const tr = new THREE.Mesh(geo, mat);
      tr.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      tr.userData = { from: muzzle.clone(), to: target.clone(), t: 0, speed: 9 };
      THEATER.fxGroup.add(tr);
      THEATER.tracers.push(tr);
      // Muzzle flash blip
      if (THEATER.muzzleFlash) { THEATER.muzzleFlash.position.copy(muzzle); THEATER.muzzleFlash.material.opacity = 1; }
    }
    if (THEATER.muzzleFlash) THEATER.muzzleFlash.material.opacity = Math.max(0, THEATER.muzzleFlash.material.opacity - dt * 14);
    // Advance existing tracers along their path; remove on arrival.
    for (let k = THEATER.tracers.length - 1; k >= 0; k--) {
      const tr = THEATER.tracers[k], u = tr.userData;
      u.t += dt * u.speed;
      if (u.t >= 1) { THEATER.fxGroup.remove(tr); tr.geometry.dispose(); tr.material.dispose(); THEATER.tracers.splice(k, 1); continue; }
      tr.position.lerpVectors(u.from, u.to, u.t);
    }
  }
  // From above and from both sides: the one who is hit, and square to the line of fire. The other one is in the picture too when they are near each other.
  const cams = THEATER.cams, k = killer || victim || { x: 0, y: 1.6, z: 0 }, v = victim || k, floor = Math.max(0, Math.min(k.y, v.y) - 1.6);
  const apart = Math.hypot(k.x - v.x, k.z - v.z), near = apart < 12 ? .5 : 0, off = Math.max(5, apart * near);
  const center = new THREE.Vector3(v.x + (k.x - v.x) * near, floor + 1.2, v.z + (k.z - v.z) * near);
  const across = apart > .5 ? new THREE.Vector3((v.z - k.z) / apart, 0, (k.x - v.x) / apart) : new THREE.Vector3(1, 0, 0);
  if (THEATER.stageGround) THEATER.stageGround.position.set(center.x, 0, center.z);
  if (THEATER.stageGrid) THEATER.stageGrid.position.set(center.x, 0.02, center.z);
  if (THEATER.stageLight) THEATER.stageLight.position.set(center.x, 12, center.z);
  const look = (n, x, y, z, at) => { const from = clearOfWalls(at, x, y, z); cams[n].position.copy(from); cams[n].lookAt(at); };
  cams[0].up.copy(across); look(0, center.x, floor + Math.max(8, apart * near * 1.4), center.z, center);                                                  // TOP
  look(2, center.x + across.x * off, floor + 3, center.z + across.z * off, center);                                                              // LEFT
  look(3, center.x - across.x * off, floor + 3, center.z - across.z * off, center);                                                              // RIGHT
  const ahead = e => new THREE.Vector3(-Math.sin(e.rotY || 0), 0, -Math.cos(e.rotY || 0));
  for (const [n, who] of [[1, killer], [5, victim]]) if (who) { cams[n].position.set(who.x, who.y || 1.6, who.z); cams[n].lookAt(cams[n].position.clone().add(ahead(who))); }     // through their eyes
  if (killer) {                                                                                                                                  // THIRD PERSON: over the shoulder
    const f = ahead(killer), at = new THREE.Vector3(killer.x + f.x * 6, killer.y || 1.6, killer.z + f.z * 6);
    cams[4].position.copy(clearOfWalls(new THREE.Vector3(killer.x, (killer.y || 1.6) + .3, killer.z), killer.x - f.x * 3.2 - f.z * .7, (killer.y || 1.6) + 1, killer.z - f.z * 3.2 + f.x * .7)); if (cams[4].position.distanceTo(killer) < 1.6) cams[4].position.y += .9;      // (a wall right behind: over the head)
    cams[4].lookAt(at);
  }
  // Render the 6 viewports in a 2-col × 3-row grid
  const W = renderer.domElement.width, H = renderer.domElement.height;
  const cw = W / 2, ch = H / 3;
  renderer.setScissorTest(true);
  for (let k = 0; k < 6; k++) {
    const col = k % 2, rowFromTop = Math.floor(k / 2);
    const x = col * cw;
    const y = H - (rowFromTop + 1) * ch; // GL origin is bottom-left
    renderer.setViewport(x, y, cw, ch);
    renderer.setScissor(x, y, cw, ch);
    for (const id in THEATER.ghosts) { const G = THEATER.ghosts[id]; G.mesh.visible = !(k === 1 && G.isKiller || k === 5 && G.isVictim); }      // nobody sees the inside of their own head
    cams[k].aspect = cw / ch; cams[k].updateProjectionMatrix();
    renderer.render(scene, cams[k]);
  }
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, W, H);
}
