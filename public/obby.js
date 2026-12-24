// 🧗 OBBY: ten courses over lava, with lasers that turn. Fetched when somebody opens it (mode_obby in packs.js).
// All ten stand in one map and only the one you are on is shown. A stage: its group, the boxes you can stand on, its lasers and its finish.
(() => {
  const NAMES = ['HOPSCOTCH', 'S-CURVE', 'TINY TILES', 'LASER LANES', 'CLOCKWORK', 'DOUBLE GAP', 'RIVAL RINGS', 'NEEDLE BRIDGE', 'SPIN TOWER', 'FINAL MIX'];
  const START = { x: 0, z: 46 }, BEAM = .42;            // where every stage begins; how near a beam is too near
  const obby = window.PVP_OBBY = { stages: [], at: 0, clock: 0, since: 0, best: Number(localStorage.getItem('pvp_obby_best') || 0) };
  let safeUntil = 0;                                    // (just put back: nothing counts for a moment)

  planOwnMap('obby', () => {
    const G = MAP_GROUPS.obby;
    G._glowBuilt = true;                                // no halos: those of all ten stages would hang over the one you are on
    G._skyColor = 0xa9dcf7;
    _ap('obby', { fog: [80, 230], zen: 0x2f8fe0, sun: _SUN, cloud: _CL(9), fx: ['embers'], gusty: .1, snd: { rumble: .1, wind: .06, windF: 500, ev: [] } });
    setMapBounds('obby', 96, 112);
    // a block's face: light in the middle, a bright rim, a thin dark line round it, so you see where it ends while you are in the air
    const face = paintedTexture(128, 128, g => { g.fillStyle = '#7d7d86'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffffff'; g.fillRect(3, 3, 122, 122); g.fillStyle = '#d9dbe2'; g.beginPath(); g.roundRect(13, 13, 102, 102, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(20, 18, 88, 30, 9); g.fill(); });
    const flag = paintedTexture(256, 64, g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#20242c' : '#ffffff'; g.fillRect(x * 16, y * 16, 16, 16); } });
    const paint = color => new THREE.MeshLambertMaterial({ color, map: face }), glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
    const white = paint(0xffffff), green = paint(0x4fdc7c), red = glow(0xff3333, .82), core = glow(0xffffff, .9), post = new THREE.MeshLambertMaterial({ color: 0xf4f6fa });
    const checks = new THREE.MeshLambertMaterial({ map: flag, side: THREE.DoubleSide }), beacon = new THREE.MeshBasicMaterial({ color: 0x7dffa8, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const HUES = [0x45b8f5, 0xff8fb8, 0xffb53d, 0x9a86ff, 0x2fd0c4, 0xff7a5c, 0x7cc84a, 0xe07bff, 0xffd23f, 0x5c8cff];      // (every stage its own colour)
    // the lava, to the horizon, crawling
    const lava = DECOR.texture(256, DECOR.paint.molten, 5), floor = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshBasicMaterial({ map: lava }));
    lava.repeat.set(52, 52);
    floor.onBeforeRender = () => { const t = performance.now() / 1000; lava.offset.set(Math.sin(t * .11) * .35, t * .022 % 1); };
    floor.rotation.x = -Math.PI / 2; floor.position.y = -.04;
    G.add(floor);
    // black rock: some that sticks out of the lava beside the course, and a rim of mountains far off
    const rock = DECOR.seeded(20261), rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), 96), put = new THREE.Object3D(), tone = new THREE.Color();
    for (let i = 0; i < rocks.count; i++) {
      const far = i >= 40, a = i * 2.4, r = far ? 150 + rock() * 45 : 0, w = far ? 16 + rock() * 20 : 1.5 + rock() * 4;
      put.position.set(far ? Math.cos(a) * r : (i % 2 ? 1 : -1) * (28 + rock() * 34), -w * .2, far ? Math.sin(a) * r : -75 + i * 3.6 + rock() * 5);
      put.rotation.set(rock() * 3, rock() * 6, rock() * 3); put.scale.set(w, w * (far ? .6 + rock() * .9 : .5 + rock() * .8), w * (.7 + rock() * .5)); put.updateMatrix();
      rocks.setMatrixAt(i, put.matrix); rocks.setColorAt(i, tone.setHex(far ? 0x6a4a52 : 0x4a3a3c).multiplyScalar(.75 + rock() * .5));
    }
    G.add(rocks);
    G.userData.relight = () => { mapAmbient.intensity = .95; mapSkyFill.intensity = .95; mapSkyFill.color.setHex(0xffffff); mapSkyFill.groundColor.setHex(0xff9a5c); sun.intensity = 1.5; sun.color.setHex(0xfff3dc); };

    obby.stages = NAMES.map((name, level) => {
      const stage = { name: `${level + 1}/10 ${name}`, group: new THREE.Group(), colliders: [], tops: [], lasers: [], finish: null }, hard = level / 9;
      const bold = paint(HUES[level]), pale = paint(new THREE.Color(HUES[level]).lerp(new THREE.Color(0xffffff), .5));
      stage.group.visible = level === 0;
      G.add(stage.group);
      const box = (x, y, z, w, h, d, mat) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
        stage.group.add(m); m.updateMatrixWorld(true);
        stage.colliders.push(new THREE.Box3().setFromObject(m));
        stage.tops.push({ x, z, w, d, y: y + h / 2 });
      };
      const laser = (x, y, z, r, count, speed, turn) => {
        const group = new THREE.Group();
        group.position.set(x, y, z); group.rotation.y = turn;
        for (let i = 0; i < count; i++) for (const [thick, mat] of [[.16, red], [.04, core]]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(r * 2, thick, thick), mat);
          beam.rotation.y = i * Math.PI / count; group.add(beam);
        }
        group.add(new THREE.Mesh(new THREE.SphereGeometry(.35, 12, 8), red));
        stage.group.add(group);
        stage.lasers.push({ group, y, r, count, speed, turn });
      };
      // The same course every time: the numbers come out of the level's own dice.
      let dice = 0x0bb72026 + level * 9973 >>> 0;
      const rnd = () => (dice = dice * 1664525 + 1013904223 >>> 0) / 4294967296;
      const steps = 8 + level, side = 5.5 + hard * 5.5;
      let x = START.x, z = START.z, y = .2;
      box(x, y, z, 12, .4, 8, green);
      for (let i = 1; i <= steps; i++) {
        const last = { x, z }, dz = 6.8 + hard * 2 + rnd() * 1.8;
        x = Math.max(-17, Math.min(17, Math.sin(i * 1.35 + level) * side + (rnd() - .5) * (3 + hard * 5)));
        z = Math.min(z - 5.8, 46 - i / steps * 88 - rnd() * dz * .25);
        y = Math.min(7.8, y + .16 + rnd() * (.26 + hard * .18));
        const small = hard > .45 && i > 2;
        const w = Math.max(2.4, 5.2 - hard * 2.1 - rnd() * (small ? .8 : .35)), d = Math.max(2.4, 5.2 - hard * 2 - rnd() * (small ? .9 : .35));
        box(x, y, z, w, .36, d, (i + level) % 3 === 0 ? pale : (i + level) % 2 ? bold : white);
        // A laser every few platforms: between two of them and above the landing, never on it.
        if (i > 2 && i < steps - 1 && (i + level) % 3 === 0) {
          const lx = (last.x + x) / 2 + (rnd() - .5) * 3, ly = Math.max(1.7, y + .85 + rnd() * .8), speed = (rnd() < .5 ? -1 : 1) * (.75 + hard * .75 + rnd() * .45);
          laser(lx, ly, (last.z + z) / 2, 5.2 + hard * 3.3, hard > .55 ? 3 : 2, speed, rnd() * Math.PI * 2);
        }
      }
      y = Math.max(.8, y + .2);
      box(0, y, -48, 6.5, .35, 4.5, green);
      const show = (geo, mat, px, py) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, y + py, -49.6); stage.group.add(m); };      // the finish: a gate with a chequered banner, and a light you see from the start
      for (const side of [-1, 1]) show(new THREE.CylinderGeometry(.12, .12, 4.4, 10), post, side * 3, 2.3);
      show(new THREE.PlaneGeometry(6, 1.1), checks, 0, 3.9); show(new THREE.CylinderGeometry(2.6, 2.6, 60, 20, 1, true), beacon, 0, 30);
      stage.finish = { x: 0, y: y + .35, z: -48, r: 6.5 * .55 };
      return stage;
    });
  });

  function goTo(index) {
    obby.at = index;
    obby.stages.forEach((s, i) => { s.group.visible = i === index; });
    MAP_COLLIDERS.obby.length = wallColliders.length = 0;
    MAP_COLLIDERS.obby.push(...obby.stages[index].colliders); wallColliders.push(...obby.stages[index].colliders);
    backToStart();
  }
  function backToStart() {
    camera.position.set(START.x, .4 + PLAYER_EYE_HEIGHT, START.z); faceToward(0, -30);
    playerYVel = 0; slamState = null; window._climbing = window._climbArmed = false;
    safeUntil = performance.now() + 900;
    activeSlot = 'melee'; equipActiveSlot();
    socket.emit('resetSelf', { x: camera.position.x, z: camera.position.z, mode: currentModeId() });
  }
  function fall(wash) {
    flashScreen(wash, 180);
    showAnnouncement('RESPAWN', obby.stages[obby.at].name, '#ff8888', 850);
    backToStart();
  }
  const minutes = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function next() {
    playSoundEvent('radar_ping', { volume: .6, pitch: 1.3 });
    if (obby.at + 1 < obby.stages.length) { goTo(obby.at + 1); showAnnouncement('NEXT OBBY', obby.stages[obby.at].name, '#88ff99', 1400); return; }
    const took = obby.clock - obby.since, record = !obby.best || took < obby.best;
    if (record) { obby.best = took; try { localStorage.setItem('pvp_obby_best', took.toFixed(1)); } catch (e) {} }
    showAnnouncement('OBBY COMPLETE', record ? `All ten in ${minutes(took)}: your best time` : `All ten in ${minutes(took)} · best ${minutes(obby.best)}`, '#88ff99', 1800);
    obby.since = obby.clock;
    goTo(0);
  }
  const onATop = feet => obby.stages[obby.at].tops.some(s => Math.abs(feet - s.y) <= .28 && Math.abs(camera.position.x - s.x) <= s.w / 2 + PLAYER_RADIUS + .18 && Math.abs(camera.position.z - s.z) <= s.d / 2 + PLAYER_RADIUS + .18);
  // Is (dx, dz) from the middle of a laser within reach of one of its beams?
  function inBeam(l, dx, dz) {
    for (let i = 0; i < l.count; i++) {
      const a = l.group.rotation.y + i * Math.PI / l.count, along = dx * Math.cos(a) - dz * Math.sin(a), off = dx * Math.sin(a) + dz * Math.cos(a);
      if (Math.hypot(Math.max(0, Math.abs(along) - l.r), off) <= BEAM) return true;
    }
    return false;
  }

  MODE_RULES.obby = {
    practice: true, noFight: true,
    enter: () => goTo(0),
    init() { obby.clock = obby.since = 0; },
    start() {                                           // (the countdown held you at the height of the floor)
      backToStart(); grantSpawnShield(0);
      showAnnouncement('OBBY', '10 stages · double jump · mind the lava and the lasers', '#88ff99', 2800);
    },
    tick(dt) {
      if (isDead) return;
      obby.clock += dt;
      if (!obby.at && Math.hypot(camera.position.x - START.x, camera.position.z - START.z) < .05) obby.since = obby.clock;      // (your time starts with your first step)
      const stage = obby.stages[obby.at], p = camera.position, f = stage.finish, now = performance.now();
      for (const l of stage.lasers) l.group.rotation.y = l.turn + obby.clock * l.speed;
      if (now < safeUntil) return;
      if (Math.hypot(p.x - f.x, p.z - f.z) <= f.r && p.y >= f.y - .75) { next(); return; }
      if (stage.lasers.some(l => Math.abs(p.y - l.y) < .95 && inBeam(l, p.x - l.group.position.x, p.z - l.group.position.z))) {
        playSoundEvent('laser', { volume: .35, pitch: 1.7, minGap: 120 });
        fall('rgba(255,0,0,0.32)'); return;
      }
      if (p.y <= PLAYER_EYE_HEIGHT + .2 && !onATop(p.y - PLAYER_EYE_HEIGHT)) fall('rgba(255,40,40,0.24)');
    },
    back: () => ({ ms: 1000, place: backToStart }),
    bar: () => [`STAGE ${obby.at + 1}/${obby.stages.length}`, 'OBBY', NAMES[obby.at]],
  };
})();
