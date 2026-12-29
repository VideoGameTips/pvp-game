// 🎬 A KILL AGAIN, FROM SIX CAMERAS AT ONCE. Fetched when somebody opens one in the list of kills (lobby-windows.js).
// A replay keeps where everybody was ten times a second, never what they wore. It plays once, half as fast again as it happened, and stays on the last moment.
// It draws by itself: the list can be opened from the menu, where the game's own loop is not running (and while it is, that loop leaves the picture alone).
(() => {
  const VIEWS = ['TOP', 'FIRST PERSON', 'LEFT', 'RIGHT', 'THIRD PERSON', 'OPPONENT'], EYE = 1.6;
  const MENUS = ['mode-screen', 'shop-screen', 'loadout-screen', 'login-screen', 'overlay'];      // they lie over the picture: hidden meanwhile
  const cams = VIEWS.map(() => new THREE.PerspectiveCamera(60, 1, 0.1, 1000)), size = new THREE.Vector2();
  const bulletShape = new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), bulletPaint = new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), UP = new THREE.Vector3(0, 1, 0);
  const facing = e => new THREE.Vector3(-Math.sin(e.rotY || 0), 0, -Math.cos(e.rotY || 0));
  const feet = e => Math.max(0, (e.y || 1) - EYE);
  let show = null;             // what is playing: { replay, began, lasts, last, group, stage, people, bullets, flash, nextShot, before, sky, hidden }

  THEATER.open = index => {
    const replay = killLog[index];
    if (!replay?.frames?.length) return;
    if ((MAP_GROUPS[replay.mapId] || ARCHIVED_MAP_IDS.has(replay.mapId)) && !mapIsReady(replay.mapId)) {      // (when it does not come: the plain stage)
      needMap(replay.mapId).catch(() => { replay.mapId = null; }).then(() => THEATER.open(index)); return;
    }
    if (show) close();
    const now = performance.now(), group = new THREE.Group();
    show = { replay, began: now, last: now, lasts: Math.max(700, replay.frames.length * 100 / 1.5), group, stage: null, people: {}, bullets: [], flash: null, nextShot: 0, before: activeMapName, sky: scene.background, hidden: [] };
    for (const id of MENUS) {
      const el = document.getElementById(id);
      if (el && getComputedStyle(el).display !== 'none') { show.hidden.push([el, el.style.display]); el.style.display = 'none'; }
    }
    scene.add(group);
    if (MAP_GROUPS[replay.mapId]) {
      activateMap(replay.mapId);
      scene.background = new THREE.Color(MAP_GROUPS[replay.mapId]._skyColor ?? 0x87ceeb);
    } else {
      const stage = show.stage = new THREE.Group(), floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: 0x2a3340 }));
      const grid = new THREE.GridHelper(200, 80, 0x4a5a6a, 0x33414f), light = new THREE.PointLight(0xffffff, 1.1, 0, 1.2);
      floor.rotation.x = -Math.PI / 2; grid.position.y = 0.02; light.position.y = 12;
      stage.add(floor, grid, light); group.add(stage);
      scene.background = new THREE.Color(0x10141c);
    }
    for (const id of Object.keys(replay.frames[0].entities)) group.add((show.people[id] = person(replay, id)).body);
    show.flash = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffdd66, transparent: true, opacity: 0 }));
    group.add(show.flash);
    showFrame(replay);
    THEATER.active = true; document.body.classList.add('theater');       // (health, ammo and the crosshair are away: match.css)
    requestAnimationFrame(tick);
  };

  // You wear what you wear now, a name of the cast wears its own, anybody else stays plain.
  function person(replay, id) {
    const killer = id === replay.killerId, victim = id === replay.victimId;
    const name = killer ? replay.killer || (id === myId ? currentUser?.username || 'You' : 'Killer') : victim ? replay.victim || 'Victim' : players[id]?.name || 'Player';
    const body = makePlayerMesh(name, false, killer ? 'ally' : 'enemy', id === myId || killer ? resolveSkinId(mySkin) : lookOfName(name));
    if (body._rig) {
      PVP_PEOPLE.outline(body, killer ? 'ally' : victim ? 'enemy' : null);
      body._rig.holdsGun = killer;
    }
    if (killer) armRemoteMesh(body, [...WEAPONS, ...MELEE_ITEMS, ...SUPPORT_ITEMS].find(w => w.name === replay.weapon)?.id || 'ak20');
    return { body, killer, victim };
  }

  function showFrame(replay) {
    let over = document.getElementById('theater-overlay');
    if (!over) { over = document.createElement('div'); over.id = 'theater-overlay'; document.body.append(over); }
    over.style.display = 'block';
    over.innerHTML = `<header><b data-no-i18n>${I18N.t('{who} · {weapon}', { who: escHtml(replay.victim), weapon: escHtml(I18N.t(replay.weapon)) })}</b>
      <button type="button" class="hud-btn" id="theater-rec">${PVP_ICON('film')}<span>SAVE CLIP</span></button><button type="button" class="hud-btn" id="theater-close">${PVP_ICON('close')}<span>CLOSE</span></button></header>
    ${VIEWS.map((l, i) => `<span class="pane" style="left:${i % 2 * 50}%;top:${Math.floor(i / 2) * 33.33}%">${l}</span>`).join('')}`;
    document.getElementById('theater-close').addEventListener('click', close);
    document.getElementById('theater-rec').addEventListener('click', saveClip);
  }

  function close() {
    if (!show) return;
    const { group, people, before, sky, hidden } = show;
    THEATER.active = false; show = null; document.body.classList.remove('theater');
    scene.remove(group);
    for (const { body } of Object.values(people)) { group.remove(body); disposeBody(body); }
    group.traverse(o => { if (o.geometry && o.geometry !== bulletShape) { o.geometry.dispose(); o.material.dispose(); } });
    if (MAP_GROUPS[before]) activateMap(before);
    scene.background = sky;
    document.getElementById('theater-overlay').style.display = 'none';
    for (const [el, was] of hidden) el.style.display = was || 'flex';
  }

  function tick(now) {
    if (!show) return;
    const { replay, people } = show, at = (now - show.began) / show.lasts, frame = replay.frames[Math.max(0, Math.min(replay.frames.length - 1, Math.floor(at * replay.frames.length)))];
    const dt = Math.min(0.05, Math.max(0, (now - show.last) / 1000));
    show.last = now;
    for (const [id, e] of Object.entries(frame.entities)) {
      const body = people[id]?.body;
      if (!body) continue;
      body.position.set(e.x, feet(e), e.z); body.rotation.y = (e.rotY || 0) + Math.PI;       // (a body looks the other way than a camera)
      body._onWall = WALL_SIDES[e.wall] || null; animateCharacterMesh(body, dt, 0);
    }
    const killer = frame.entities[replay.killerId], victim = frame.entities[replay.victimId];
    if (killer && victim) shots(killer, victim, dt, at < 1);
    draw(killer, victim);
    requestAnimationFrame(tick);
  }

  function shots(killer, victim, dt, firing) {
    const { group, bullets, flash } = show;
    show.nextShot -= dt;
    if (firing && show.nextShot <= 0) {
      show.nextShot = 0.11;
      const from = facing(killer).multiplyScalar(0.7).add(new THREE.Vector3(killer.x, feet(killer) + 1.34, killer.z)), to = new THREE.Vector3(victim.x, feet(victim) + 1.2, victim.z);
      const mesh = new THREE.Mesh(bulletShape, bulletPaint);
      mesh.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize());
      group.add(mesh); bullets.push({ mesh, from, to, at: 0 });
      flash.position.copy(from); flash.material.opacity = 1;
    }
    flash.material.opacity = Math.max(0, flash.material.opacity - dt * 14);
    show.bullets = bullets.filter(b => {
      b.at += dt * 9;
      if (b.at >= 1) { group.remove(b.mesh); return false; }
      b.mesh.position.lerpVectors(b.from, b.to, b.at); return true;
    });
  }

  // A camera that would stand behind a wall comes in front of it.
  const ray = new THREE.Raycaster();
  function clearOfWalls(from, x, y, z) {
    const way = new THREE.Vector3(x, y, z).sub(from), far = way.length(), map = show.stage ? null : MAP_GROUPS[activeMapName];
    if (!map || !far) return new THREE.Vector3(x, y, z);
    ray.set(from, way.divideScalar(far)); ray.far = far;
    const hit = ray.intersectObject(map, true).find(h => h.object.visible && !h.object.material?.transparent);
    return from.clone().addScaledVector(way, hit ? Math.max(.6, hit.distance - .3) : far);
  }
  function draw(killer, victim) {
    // From above and from both sides: the one who is hit, square to the line of fire. The other one is in the picture too when they are near each other.
    const k = killer || victim || { x: 0, y: EYE, z: 0 }, v = victim || k, floor = Math.min(feet(k), feet(v));
    const apart = Math.hypot(k.x - v.x, k.z - v.z), share = apart < 12 ? .5 : 0, off = Math.max(5, apart * share);
    const middle = new THREE.Vector3(v.x + (k.x - v.x) * share, floor + 1.2, v.z + (k.z - v.z) * share);
    const across = apart > .5 ? new THREE.Vector3((v.z - k.z) / apart, 0, (k.x - v.x) / apart) : new THREE.Vector3(1, 0, 0);
    show.stage?.position.set(middle.x, 0, middle.z);
    const look = (i, x, y, z) => { cams[i].position.copy(clearOfWalls(middle, x, y, z)); cams[i].lookAt(middle); };
    cams[0].up.copy(across); look(0, middle.x, floor + Math.max(8, apart * share * 1.4), middle.z);
    look(2, middle.x + across.x * off, floor + 3, middle.z + across.z * off);
    look(3, middle.x - across.x * off, floor + 3, middle.z - across.z * off);
    for (const [i, who] of [[1, killer], [5, victim]]) if (who) { cams[i].position.set(who.x, who.y || EYE, who.z); cams[i].lookAt(cams[i].position.clone().add(facing(who))); }
    if (killer) {                                            // over the shoulder
      const f = facing(killer), eye = killer.y || EYE;
      cams[4].position.copy(clearOfWalls(new THREE.Vector3(killer.x, eye + .3, killer.z), killer.x - f.x * 3.2 - f.z * .7, eye + 1, killer.z - f.z * 3.2 + f.x * .7));
      if (Math.hypot(cams[4].position.x - killer.x, cams[4].position.z - killer.z) < 1.6) cams[4].position.y = eye + .8;      // (a wall right behind: over the head)
      cams[4].lookAt(killer.x + f.x * 6, eye, killer.z + f.z * 6);
    }
    renderer.getSize(size);                                  // (in the page's pixels: the renderer makes them the screen's)
    const w = size.x / 2, h = size.y / 3;
    const playing = Object.values(remoteMeshes).filter(m => m.visible);      // (in the middle of a match: the people of now are not in the picture)
    playing.forEach(m => { m.visible = false; });
    renderer.setScissorTest(true);
    cams.forEach((cam, i) => {
      const left = i % 2 * w, low = size.y - (Math.floor(i / 2) + 1) * h;
      renderer.setViewport(left, low, w, h); renderer.setScissor(left, low, w, h);
      for (const p of Object.values(show.people)) p.body.visible = !(i === 1 && p.killer || i === 5 && p.victim);      // nobody sees the inside of their own head
      cam.aspect = w / h; cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    });
    playing.forEach(m => { m.visible = true; });
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
  }

  // Five seconds of it as a film.
  function saveClip() {
    const button = document.getElementById('theater-rec'), label = button.querySelector('span');
    if (button.disabled) return;
    let film;
    try { film = new MediaRecorder(renderer.domElement.captureStream(30), { mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm' }); }
    catch (e) { alert('Your browser does not support canvas video capture.'); return; }
    const parts = [], name = `killcam_${(show.replay.victim || 'clip').replace(/\s+/g, '_')}_${Date.now()}.webm`;
    button.disabled = true; button.classList.add('rec'); label.textContent = 'RECORDING';
    show.began = performance.now();                          // (from the start)
    film.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    film.onstop = () => {
      const url = URL.createObjectURL(new Blob(parts, { type: 'video/webm' }));
      Object.assign(document.createElement('a'), { href: url, download: name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      button.disabled = false; button.classList.remove('rec'); label.textContent = 'SAVE CLIP';
    };
    film.start();
    setTimeout(() => { if (film.state !== 'inactive') film.stop(); }, 5000);
  }
})();
