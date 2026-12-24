// 🎬 A KILL AGAIN, FROM SIX CAMERAS AT ONCE. Fetched when somebody opens one in the list of kills (openKillTheater in game.js).
// A replay keeps where everybody was ten times a second, never what they wore. It plays once, half as fast again as it happened, and stays on the last moment.
// It draws by itself: the list can be opened from the menu, where the game's own loop is not running (and while it is, that loop leaves the picture alone).
(() => {
  const VIEWS = ['TOP', '1ST PERSON', 'LEFT', 'RIGHT', '3RD PERSON', 'OPPONENT'], EYE = 1.6;
  const MENUS = ['mode-screen', 'shop-screen', 'loadout-screen', 'login-screen', 'overlay'];      // they lie over the picture: hidden meanwhile
  const cams = VIEWS.map(() => new THREE.PerspectiveCamera(60, 1, 0.1, 1000)), size = new THREE.Vector2();
  const bulletShape = new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), bulletPaint = new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), UP = new THREE.Vector3(0, 1, 0);
  const facing = e => new THREE.Vector3(-Math.sin(e.rotY || 0), 0, -Math.cos(e.rotY || 0));
  const feet = e => Math.max(0, (e.y || 1) - EYE);
  let show = null;             // what is playing: { replay, began, lasts, last, group, stage, people, bullets, flash, nextShot, before, sky, hidden }

  THEATER.open = index => {
    const replay = killLog[index];
    if (!replay?.frames?.length) return;
    if (replay.mapId && !MAP_GROUPS[replay.mapId] && (ARCHIVED_MAP_IDS.has(replay.mapId) || MODE_MAPS.has(replay.mapId))) {   // on a map that is not here yet (without it: the plain stage)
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
    THEATER.active = true;
    requestAnimationFrame(tick);
  };

  // You wear what you wear now, a name of the cast wears its own, anybody else stays plain.
  function person(replay, id) {
    const killer = id === replay.killerId, victim = id === replay.victimId;
    const name = killer ? replay.killer || (id === myId ? currentUser?.username || 'You' : 'Killer') : victim ? replay.victim || 'Victim' : 'Player';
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
    THEATER.active = false; show = null;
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
      animateCharacterMesh(body, dt, 0);
    }
    const killer = frame.entities[replay.killerId], victim = frame.entities[replay.victimId];
    if (killer && victim) shots(killer, victim, dt, at < 1);
    const some = killer && victim ? [(killer.x + victim.x) / 2, (killer.z + victim.z) / 2] : [killer?.x || 0, killer?.z || 0];
    show.stage?.position.set(some[0], 0, some[1]);
    draw(killer, victim, new THREE.Vector3(some[0], 1.2, some[1]));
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

  function draw(killer, victim, middle) {
    const { x, z } = middle, put = (i, px, py, pz, at) => { cams[i].position.set(px, py, pz); cams[i].lookAt(at); };
    const eyes = (i, e) => put(i, e.x, (e.y || 1) + 0.6, e.z, facing(e).add(new THREE.Vector3(e.x, (e.y || 1) + 0.6, e.z)));
    put(0, x, 24, z, middle); put(2, x - 10, 3, z, middle); put(3, x + 10, 3, z, middle);
    if (killer) { const f = facing(killer); eyes(1, killer); put(4, killer.x - f.x * 4, (killer.y || 1) + 2.5, killer.z - f.z * 4, middle); }
    if (victim) eyes(5, victim);
    renderer.getSize(size);                                  // (in the page's pixels: the renderer makes them the screen's)
    const w = size.x / 2, h = size.y / 3;
    renderer.setScissorTest(true);
    cams.forEach((cam, i) => {
      const left = i % 2 * w, low = size.y - (Math.floor(i / 2) + 1) * h;
      renderer.setViewport(left, low, w, h); renderer.setScissor(left, low, w, h);
      for (const p of Object.values(show.people)) p.body.visible = !(i === 1 && p.killer || i === 5 && p.victim);      // nobody sees the inside of their own head
      cam.aspect = w / h; cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    });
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
