// 🎬 FINISHER PACKS: the 48 moves of Andy's two sheets (names, rarity and price in finisher-catalog.js), their place in the
// 🎭 Skins finisher picker and their cards in the shop. Built on the finisher engine in game.js: a move owns the dead body
// (_finisherDrive), may add things to the scene, and everything it added goes when the body is handed back.
(() => {
  'use strict';
  const CAT = window.PVP_FINISHER_PACKS;
  if (!CAT || typeof FINISHERS === 'undefined' || typeof FINISHER_MOVES === 'undefined') return;
  const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp = t => Math.max(0, Math.min(1, t)), span = (T, a, b) => clamp((T - a) / (b - a));
  const out = t => 1 - (1 - t) * (1 - t), back = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2), pick = a => a[(Math.random() * a.length) | 0];
  const RAINBOW = [0xff4477, 0xffdd55, 0x55ddff, 0x88ff66, 0xcc66ff];
  const posing = new Map();                                           // bodies whose joints a move is driving (see animateCharacters below)

  // ── the stage a move plays on ──
  function stage(mesh, id, ms, build) {
    const base = mesh.position.clone(), yaw = mesh.rotation.y, token = mesh._finisher;
    const fwd = V(Math.sin(yaw), 0, Math.cos(yaw)), right = V(fwd.z, 0, -fwd.x);
    const things = [], bits = [], cues = [];
    const K = { mesh, base, yaw, fwd, right, T: 0 };
    K.at = (r = 0, u = 0, f = 0) => base.clone().addScaledVector(right, r).addScaledVector(fwd, f).setY(base.y + u);
    K.mat = (color, o = {}) => new (o.glow ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ color, transparent: o.opacity != null, opacity: o.opacity ?? 1, depthWrite: o.opacity == null || o.opacity >= .9, side: o.side ?? THREE.FrontSide });
    K.add = o => { scene.add(o); things.push(o); return o; };
    K.group = (pos = base) => { const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = yaw; return K.add(g); };
    K.part = (g, geo, color, x = 0, y = 0, z = 0, o = {}) => { const m = new THREE.Mesh(geo, K.mat(color, o)); m.position.set(x, y, z); g.add(m); return m; };
    K.mesh3 = (geo, color, pos, o) => { const m = new THREE.Mesh(geo, K.mat(color, o)); m.position.copy(pos); m.rotation.y = yaw; return K.add(m); };
    K.box = (w, h, d, color, pos, o) => K.mesh3(new THREE.BoxGeometry(w, h, d), color, pos, o);
    K.ball = (r, color, pos, o) => K.mesh3(new THREE.SphereGeometry(r, 14, 10), color, pos, o);
    K.rock = (r, color, pos, o) => K.mesh3(new THREE.IcosahedronGeometry(r, 0), color, pos, o);
    K.cyl = (a, b, h, color, pos, o, n = 16) => K.mesh3(new THREE.CylinderGeometry(a, b, h, n), color, pos, o);
    K.hoop = (R, tube, color, pos, o) => K.mesh3(new THREE.TorusGeometry(R, tube, 8, 40), color, pos, o);
    K.beam = (a, b, thick, color, o = { glow: true }) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.BoxGeometry(thick, thick, d.length() || .01), K.mat(color, o)); m.position.copy(a).addScaledVector(d, .5); m.lookAt(b); return K.add(m); };
    K.sprite = (px, py, draw, pos, wide) => {                          // a flat picture that always faces whoever is looking
      const c = document.createElement('canvas'); c.width = px; c.height = py; const g = c.getContext('2d');
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); s.position.copy(pos); s.scale.set(wide, wide * py / px, 1);
      s.userData.redraw = (...a) => { g.clearRect(0, 0, px, py); draw(g, px, py, ...a); tex.needsUpdate = true; }; s.userData.redraw();
      return K.add(s);
    };
    K.word = (text, color, pos, wide, o = {}) => K.sprite(512, 160, (g, w, h, t = text) => {
      if (o.back) { g.fillStyle = o.back; g.fillRect(8, 20, w - 16, h - 40); g.strokeStyle = o.edge || color; g.lineWidth = 10; g.strokeRect(12, 24, w - 24, h - 48); }
      g.font = `900 ${o.size || 82}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      if (!o.back) { g.strokeStyle = '#120a14'; g.lineWidth = 14; g.strokeText(t, w / 2, h / 2, w - 40); }
      g.fillStyle = color; g.fillText(t, w / 2, h / 2, w - 40);
    }, pos, wide);
    K.cue = (t, fn) => cues.push({ t, fn });
    K.sound = (name, volume = .9) => { try { playSoundEvent(name, { position: base, volume, minGap: 60 }); } catch (e) {} };
    K.ring = (color, r = 2, pos = base) => _spawnFinisherRing(pos.clone(), color, r);
    K.burst = (color, n = 16, pos = K.at(0, 1), colors) => _finisherBurst(pos, color, n, colors);
    // flying cubes: they fall, bounce once and shrink away
    K.bits = (pos, colors, n, o = {}) => {
      for (let i = 0; i < n; i++) {
        const s = (o.size || .12) * (.7 + Math.random() * .6), spread = o.spread ?? .35;
        const m = K.box(s, s, s, Array.isArray(colors) ? colors[i % colors.length] : colors, pos.clone().add(V((Math.random() - .5) * spread, (Math.random() - .5) * (o.tall ?? spread), (Math.random() - .5) * spread)), o.glow ? { glow: true } : undefined);
        const v = o.vel ? o.vel.clone().add(V((Math.random() - .5) * 1.4, (Math.random() - .5) * 1.4, (Math.random() - .5) * 1.4)) : V((Math.random() - .5) * (o.speed || 5), Math.random() * (o.up ?? 4.5), (Math.random() - .5) * (o.speed || 5));
        bits.push({ m, v, g: o.gravity ?? 11, life: (o.life || 1.3) * (.7 + Math.random() * .5), age: 0, spin: (Math.random() - .5) * 9 });
      }
    };
    K.paint = (color, opacity = 1, key = 'fp') => { const m = _finisherMat(key + color, color, opacity); m.color.setHex(color); _finisherSwap(mesh, m); return m; };   // (a move may have recoloured it last time)
    K.hide = () => mesh.scale.setScalar(.0001);
    K.size = (x, y = x, z = x) => mesh.scale.set(K.s.x * x, K.s.y * y, K.s.z * z);
    K.s = mesh.scale.clone();
    K.fall = (t, dir = -1) => { mesh.rotation.x = dir * Math.PI / 2 * t * t; mesh.position.y = base.y + .12 * t; };
    K.flat = t => { K.size(1 + .7 * t, 1 - .9 * t, 1 + .7 * t); };
    K.pose = fn => posing.set(mesh, fn);
    K.dance = (emote = 'shuffle', rate = 1) => K.pose(() => poseEmote(mesh, emote, K.T * rate));

    const frame = build(K);
    let done = false;
    const clear = () => {
      if (done) return; done = true;
      posing.delete(mesh); try { restoreEmotePose(mesh); } catch (e) {}
      if (K.head && mesh._rig?.head) mesh._rig.head.scale.copy(K.head);
      K.owned?.dispose();
      for (const o of things) { scene.remove(o); o.traverse(c => { if (c.geometry && !c.isSprite) c.geometry.dispose(); if (c.material) { c.material.map?.dispose(); c.material.dispose(); } }); }
      if (players[id] && players[id].dead === false) mesh.visible = true;
    };
    _finisherDrive(mesh, id, ms, (t, dt) => {
      K.T = t * ms / 1000;
      for (const c of cues) if (!c.ran && K.T >= c.t) { c.ran = true; c.fn(); }
      if (frame) frame(K.T, dt, t);
      for (const b of bits) {
        b.age += dt; b.v.y -= b.g * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += b.spin * dt; b.m.rotation.y += b.spin * .7 * dt;
        if (b.g > 0 && b.m.position.y < base.y + .06 && b.v.y < 0) { b.m.position.y = base.y + .06; b.v.y *= -.3; b.v.x *= .6; b.v.z *= .6; }
        b.m.scale.setScalar(Math.max(.001, 1 - Math.max(0, b.age / b.life - .5) * 2));
      }
    }, clear);
    mesh.rotation.order = 'YXZ';                                      // (after the engine has noted the order to put back)
    const watch = () => { if (done) return; if (mesh._finisher !== token) clear(); else requestAnimationFrame(watch); };
    requestAnimationFrame(watch);
  }
  const move = (id, ms, build) => { FINISHER_MOVES[id] = (mesh, targetId) => stage(mesh, targetId, ms, build); };

  // ── things several moves use ──
  const bolt = (K, top, foot, color, thick = .07) => { const parts = []; let a = top.clone(); for (let i = 1; i <= 6; i++) { const b = top.clone().lerp(foot, i / 6); if (i < 6) b.add(V((Math.random() - .5) * .9, (Math.random() - .5) * .3, (Math.random() - .5) * .9)); parts.push(K.beam(a, b, thick, color), K.beam(a, b, thick * .35, 0xffffff)); a = b; } return parts; };
  const flicker = (list, on) => list.forEach(m => { m.visible = on; });
  const disco = K => {                                                 // the mirror ball and the lit floor tiles
    const ball = K.rock(.42, 0xdfe8ff, K.at(0, 3.1), { glow: true }), tiles = [];
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) tiles.push(K.box(.66, .03, .66, pick(RAINBOW), K.at(x * .7, .02, z * .7), { glow: true, opacity: .75 }));
    return (T, dt) => { ball.rotation.y += 3 * dt; tiles.forEach((m, i) => m.material.color.setHex(RAINBOW[(i * 3 + Math.floor(T * 7)) % RAINBOW.length])); };
  };
  const slab = (K, w, h, d, color, pos) => { const g = K.group(pos); K.part(g, new THREE.BoxGeometry(w, h, d), color); for (let i = 0; i < 9; i++) K.part(g, new THREE.IcosahedronGeometry(.22 + Math.random() * .2, 0), color, (Math.random() - .5) * w, (Math.random() - .5) * h, (Math.random() - .5) * d); return g; };
  const figure = (K, pos, color, o) => { const g = K.group(pos); for (const [w, h, d, x, y] of [[.42, .42, .42, 0, 1.55], [.5, .62, .28, 0, 1.02], [.16, .62, .18, -.35, 1.02], [.16, .62, .18, .35, 1.02], [.2, .7, .22, -.13, .36], [.2, .7, .22, .13, .36]]) K.part(g, new THREE.BoxGeometry(w, h, d), color, x, y, 0, o); return g; };
  const meteor = (K, from, to, size, start, dur) => {
    const rock = K.rock(size, 0x6a3a22, from), glowBall = K.ball(size * 1.35, 0xff7a1a, from, { glow: true, opacity: .45 }); rock.visible = glowBall.visible = false; let hit = false;
    return (T, dt) => {
      const t = span(T, start, start + dur); if (T < start) return;
      rock.visible = glowBall.visible = t < 1; rock.position.lerpVectors(from, to, t * t); glowBall.position.copy(rock.position); rock.rotation.x += 7 * dt;
      if (t < 1) K.bits(rock.position, [0xffaa22, 0xff5511], 1, { size: size * .35, speed: 1, up: 1.5, gravity: 1, life: .45, glow: true });
      else if (!hit) { hit = true; K.burst(0xff8a22, 18, to, [0xffdd55, 0xff6a1a, 0x6a3a22]); K.ring(0xff7a22, 2 + size * 2, to); K.bits(to, [0x6a3a22, 0xff8a22], 8, { size: size * .4 }); K.sound('explosion', .5 + size * .4); }
    };
  };

  // ═══════════════ PACK 1 · EXECUTION PREMIUM ═══════════════
  move('fp1_rickroll', 3400, K => {
    const screen = K.sprite(256, 256, (g, w, h, beat = 0) => {          // a blocky singer on a pixel screen, bobbing
      g.fillStyle = '#2a1050'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) { g.fillStyle = `rgba(255,90,220,${((x * 7 + y * 3 + beat * 40) % 90) / 260})`; g.fillRect(x, y, 15, 15); }
      const bob = beat % 2 ? 8 : 0, sway = beat % 4 < 2 ? -10 : 10;
      const px = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x + sway, y + bob, a, b); };
      px('#c8701e', 80, 40, 96, 40); px('#f0c090', 88, 72, 80, 70); px('#222', 104, 96, 12, 12); px('#222', 140, 96, 12, 12); px('#7a2030', 112, 122, 32, 10);
      px('#2a2a34', 64, 146, 128, 96); px('#e8e8f0', 112, 146, 32, 96); px('#f0c090', beat % 2 ? 36 : 44, 170, 26, 26); px('#f0c090', beat % 2 ? 194 : 186, 150, 26, 26);
      g.strokeStyle = '#ff77dd'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    }, K.at(0, 2.2, -1.5), 2.6);
    const notes = [0, 1, 2, 3].map(i => K.word(i % 2 ? '♫' : '♪', '#ff9ae6', K.at(0, 1), 1.1, { size: 130 }));
    K.dance('shuffle', 1.2); let beat = -1;
    return T => {
      screen.position.y = K.base.y + 2.2 + (1 - back(span(T, 0, .4))) * 4;
      const b = Math.floor(T * 4); if (b !== beat) { beat = b; screen.userData.redraw(b); }
      notes.forEach((n, i) => { const t = (T * .6 + i * .25) % 1; n.position.copy(K.at(Math.sin(i * 2 + T * 2) * 1.3, .6 + t * 2.4, .4)); n.material.opacity = 1 - t; });
      K.mesh.position.x = K.base.x + Math.sin(T * 6) * .25; if (T > 2.9) K.fall(span(T, 2.9, 3.3));
    };
  });
  move('fp1_404', 2600, K => {
    const sign = K.sprite(384, 256, (g, w, h) => { g.fillStyle = 'rgba(12,24,60,.92)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#55bbff'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.font = '900 90px "Arial Black"'; g.textAlign = 'center'; g.fillText('⚠', w / 2, 100); g.font = '900 40px "Arial Black"'; g.fillText('404', w / 2, 165); g.fillText('Not Found', w / 2, 220); }, K.at(1.4, 1.7), 1.8);
    const mat = K.paint(0x8fd0ff, .85);
    return T => {
      sign.visible = T > .25; sign.scale.set(1.8 * back(span(T, .25, .6)), 1.2 * back(span(T, .25, .6)), 1);
      const gl = Math.random() < .45; K.mesh.position.x = K.base.x + (gl ? (Math.random() - .5) * .7 : 0);
      K.size(gl ? .4 + Math.random() * 1.4 : 1, gl ? .85 + Math.random() * .3 : 1, 1); mat.opacity = .85 * (1 - span(T, 1.5, 2.2));
      if (gl) K.bits(K.at((Math.random() - .5) * 1.2, Math.random() * 1.7), [0x55bbff, 0xff44cc, 0xffffff], 2, { size: .09, speed: 3, up: .5, gravity: 0, life: .35, glow: true });
      if (T > 2.2) K.hide();
    };
  });
  move('fp1_donut', 2800, K => {
    const g = K.group(K.at(0, 1.1)); g.visible = false;
    K.part(g, new THREE.TorusGeometry(.85, .4, 14, 30), 0xd99a50); K.part(g, new THREE.TorusGeometry(.85, .38, 14, 30, TAU), 0xff7ac0, 0, 0, .1);
    for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, r = .62 + Math.random() * .46; const s = K.part(g, new THREE.BoxGeometry(.16, .05, .05), pick([0xffffff, 0xffdd33, 0x55ddff, 0x77ff77]), Math.cos(a) * r, Math.sin(a) * r, .5, { glow: true }); s.rotation.z = Math.random() * 3; }
    const mat = K.paint(0xff9ad0);
    K.cue(.7, () => { g.visible = true; K.hide(); K.burst(0xff7ac0, 22, K.at(0, 1.1), [0xff7ac0, 0xffdd33, 0xffffff]); K.sound('confetti_blast'); });
    return (T, dt) => {
      if (T < .7) { const t = T / .7; K.size(1 + t * .9, 1 - t * .45, 1 + t * .9); K.mesh.rotation.y += 14 * t * dt; K.mesh.position.y = K.base.y + t * .6; }
      else { const t = span(T, .7, 1.2); g.scale.setScalar(Math.max(.01, back(t))); g.rotation.y = K.yaw + Math.sin(T * 3) * .5; g.rotation.z = T * 1.4; g.position.y = K.base.y + 1.3 + Math.sin(T * 5) * .12; if (T > 2.45) g.scale.setScalar(1 - span(T, 2.45, 2.8)); }
      mat.opacity = 1;
    };
  });
  move('fp1_ragequit', 2700, K => {
    const win = K.sprite(512, 300, (g, w, h) => { g.fillStyle = '#e9eef7'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f5fd0'; g.fillRect(0, 0, w, 62); g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.fillText('Game Error', 18, 43); g.fillStyle = '#d04030'; g.fillRect(w - 56, 10, 44, 42); g.fillStyle = '#fff'; g.fillText('✕', w - 46, 43);
      g.fillStyle = '#d82020'; g.beginPath(); g.arc(70, 140, 40, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 52px Arial'; g.fillText('✕', 49, 158); g.fillStyle = '#111'; g.font = '30px Arial'; g.fillText('Player has quit the game.', 130, 150);
      g.fillStyle = '#d5dbe8'; g.fillRect(190, 205, 130, 58); g.strokeStyle = '#1f5fd0'; g.lineWidth = 5; g.strokeRect(190, 205, 130, 58); g.fillStyle = '#111'; g.fillText('OK', 233, 245); g.strokeStyle = '#1f5fd0'; g.strokeRect(2, 2, w - 4, h - 4); }, K.at(0, 2.7), .01);
    const mat = K.paint(0xff5a4a);
    K.cue(1.9, () => { K.hide(); K.bits(K.at(0, 1), [0xff5a4a, 0x55bbff], 20, { speed: 7, glow: true }); K.sound('explosion', .5); });
    return T => { const o = back(span(T, .2, .55)); win.scale.set(2.5 * o, 1.46 * o, 1); win.visible = T < 2.5;
      if (T < 1.9) { const r = span(T, 0, 1.9); K.mesh.position.x = K.base.x + Math.sin(T * 90) * .12 * r; K.mesh.position.y = K.base.y + Math.abs(Math.sin(T * 17)) * .3 * r; K.mesh.rotation.z = Math.sin(T * 40) * .18 * r; mat.color.setHex(Math.floor(T * 10) % 2 ? 0xff2a1a : 0xff8a6a); } };
  });
  move('fp1_disintegrate', 2900, K => {
    let next = .25;
    return T => {
      const t = span(T, .25, 2.5); K.mesh.rotation.z = -.35 * out(span(T, 0, .6)); K.mesh.position.x = K.base.x + .35 * out(t);
      if (T > next && t < 1) { next = T + .05; K.bits(K.at(.2 + t * .3, 1.9 * (1 - t)), [0xffffff, 0xd8d0ff, 0xbfb8e8], 7, { size: .11, spread: .55, tall: .2, vel: K.right.clone().multiplyScalar(3.4).setY(.5), gravity: -.6, life: 1.1, glow: true }); }
      K.size(1, Math.max(.001, 1 - t), 1);
    };
  });
  move('fp1_skill', 2800, K => {
    const stamp = K.sprite(640, 220, (g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.rotate(-.08); g.strokeStyle = '#ff2020'; g.lineWidth = 16; g.strokeRect(-300, -82, 600, 164); g.fillStyle = 'rgba(60,0,0,.5)'; g.fillRect(-300, -82, 600, 164); g.fillStyle = '#ff2a2a'; g.font = '900 88px "Arial Black", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SKILL ISSUE', 0, 4, 560); g.restore(); }, K.at(0, 5), 3.4);
    K.cue(.75, () => { K.burst(0xff2a2a, 20, K.at(0, .3)); K.ring(0xff2a2a, 2.8); K.sound('slam_boom'); });
    return T => { const t = span(T, .45, .75); stamp.position.y = K.base.y + 5 - 3.9 * t * t; if (T < .45) K.mesh.rotation.z = Math.sin(T * 14) * .05; K.flat(span(T, .66, .8)); K.mesh.rotation.x = -.08 * span(T, 0, .4); if (T > 2.4) stamp.material.opacity = 1 - span(T, 2.4, 2.8); };
  });
  move('fp1_chicken', 3000, K => {
    const g = K.group(K.base); g.visible = false;
    const p = (w, h, d, c, x, y, z) => K.part(g, new THREE.BoxGeometry(w, h, d), c, x, y, z);
    p(.8, .62, .95, 0xffffff, 0, .72, 0); p(.46, .55, .42, 0xffffff, 0, 1.22, .42); p(.12, .2, .34, 0xe02828, 0, 1.58, .42); p(.22, .13, .24, 0xffb020, 0, 1.2, .73); p(.1, .14, .1, 0xe02828, 0, 1.03, .66); for (const x of [-.14, .14]) p(.08, .08, .04, 0x151515, x, 1.34, .64);
    const wings = [-1, 1].map(s => p(.1, .4, .6, 0xeef0f4, s * .46, .78, -.02)), legs = [-1, 1].map(s => p(.1, .42, .1, 0xffb020, s * .18, .24, .02)); p(.5, .34, .22, 0xffffff, 0, .98, -.52);
    K.cue(.35, () => { g.visible = true; K.hide(); K.burst(0xffffff, 26); K.sound('air_burst', .7); });
    let feather = .5;
    return T => { const run = Math.max(0, T - .75); g.position.copy(K.at(Math.sin(run * 5) * .5, Math.abs(Math.sin(T * 13)) * .22, run * run * 1.9)); g.rotation.y = K.yaw + Math.cos(run * 5) * .4;
      wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.abs(Math.sin(T * 22)) * 1.1; }); legs.forEach((l, i) => { l.rotation.x = Math.sin(T * 24 + i * 3.14) * .9; });
      if (T > feather) { feather = T + .12; K.bits(g.position.clone().setY(g.position.y + .8), 0xffffff, 2, { size: .08, speed: 2, up: 1.5, gravity: 2, life: .9 }); } if (T > 2.7) g.scale.setScalar(1 - span(T, 2.7, 3)); };
  });
  move('fp1_continued', 3000, K => {
    const arrow = K.sprite(720, 150, (g, w, h) => { g.fillStyle = '#0b0b0b'; g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(10, h / 2); g.lineTo(110, 12); g.lineTo(110, 36); g.lineTo(w - 12, 36); g.lineTo(w - 12, h - 36); g.lineTo(110, h - 36); g.lineTo(110, h - 12); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 54px Georgia'; g.textBaseline = 'middle'; g.fillText('To Be Continued...', 140, h / 2 + 3); g.fillRect(w - 52, 50, 10, 50); g.fillRect(w - 34, 50, 10, 50); }, K.at(4, .55, .9), 3);
    K.paint(0x9a9a9a);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, from = K.at(Math.cos(a) * 1.5, 1.1 + Math.sin(a) * 1.5, -.4), to = K.at(Math.cos(a) * 2.8, 1.1 + Math.sin(a) * 2.8, -.4); const m = K.beam(from, to, .035, 0xffffff); m.visible = false; K.cue(.5, () => { m.visible = true; }); }
    K.cue(.5, () => { K.sound('replay_thump'); flashScreen('rgba(255,255,255,0.12)', 90); });
    return T => { const t = out(span(T, 0, .5)); K.mesh.rotation.x = -.75 * t; K.mesh.rotation.z = .35 * t; K.mesh.position.y = K.base.y + .5 * t;   // ...and there it stops
      arrow.position.copy(K.at(4 - 3.7 * out(span(T, .8, 1.4)), .55, .9)); arrow.visible = T > .8; if (T > 2.75) K.hide(); };
  });
  move('fp1_trash', 2900, K => {
    const can = K.group(K.at(0, -1.6)); K.part(can, new THREE.CylinderGeometry(.74, .6, 1.2, 18, 1, true), 0x8d98a4, 0, .6, 0, { side: THREE.DoubleSide }); for (const y of [.15, .65, 1.17]) K.part(can, new THREE.TorusGeometry(.7, .04, 6, 22), 0x5f6874, 0, y, 0).rotation.x = Math.PI / 2;
    const lid = K.group(K.at(0, 4)); K.part(lid, new THREE.CylinderGeometry(.82, .82, .14, 18), 0x9aa6b2); K.part(lid, new THREE.TorusGeometry(.16, .05, 6, 14), 0x5f6874, 0, .14, 0);
    for (const [x, z] of [[1.15, .1], [-1.1, -.2], [.8, -.85]]) { const bag = K.ball(.42, 0x1c1c24, K.at(x, .34, z)); bag.scale.set(1, .85, 1); K.box(.12, .22, .12, 0x1c1c24, K.at(x, .74, z)); }
    K.cue(1.45, () => { K.hide(); K.sound('iron_jaws_clang'); K.burst(0xc8d0d8, 14, K.at(0, 1.3)); });
    return T => { can.position.y = K.base.y - 1.6 + 1.6 * back(span(T, 0, .45));
      if (T < 1.45) { const t = span(T, .5, 1.35); K.mesh.position.y = K.base.y + Math.sin(t * Math.PI) * 1.9; const s = 1 - span(T, .95, 1.4) * .75; K.size(s); K.mesh.rotation.y += .25; }
      lid.position.y = K.base.y + 4 - 2.7 * Math.pow(span(T, 1.1, 1.45), 2); lid.rotation.z = T > 1.5 ? Math.sin(T * 30) * .12 * (1 - span(T, 1.5, 2)) : .5 * (1 - span(T, 1.1, 1.45)); };
  });
  move('fp1_ascend', 3200, K => {
    const shaft = K.cyl(.9, .9, 14, 0xffe9a0, K.at(0, 7), { glow: true, opacity: .28 }), core = K.cyl(.35, .35, 14, 0xffffff, K.at(0, 7), { glow: true, opacity: .35 });
    const rings = [0, 1, 2].map(() => { const h = K.hoop(1.25, .035, 0xffd23a, K.at(0, .1), { glow: true }); h.rotation.x = Math.PI / 2; return h; });
    const mat = K.paint(0xfff3c0, .95); K.sound('heal');
    return (T, dt) => { const t = span(T, .5, 3); K.mesh.position.y = K.base.y + .4 * out(span(T, 0, .5)) + 7.5 * t * t; K.mesh.rotation.y += 1.4 * dt; K.mesh.rotation.x = -.18 * span(T, 0, .5);
      shaft.scale.x = shaft.scale.z = back(span(T, 0, .5)) * (1 - span(T, 2.8, 3.2)); core.scale.copy(shaft.scale);
      rings.forEach((h, i) => { const u = (T * .55 + i / 3) % 1; h.position.y = K.base.y + u * 4; h.material.opacity = 1; h.scale.setScalar(1 - u * .4); h.visible = T < 2.9; }); mat.opacity = .95 * (1 - span(T, 2.2, 3.1));
      if (Math.random() < .35) K.bits(K.at((Math.random() - .5) * 1.4, Math.random() * 2), 0xffe27a, 1, { size: .06, vel: V(0, 2.5, 0), gravity: 0, life: .9, glow: true }); };
  });
  move('fp1_blackhole', 3000, K => {
    const centre = K.at(0, 1.9, -1.8), hole = K.ball(.55, 0x050008, centre, { glow: true });
    const swirl = [.8, 1.15, 1.5].map((r, i) => K.hoop(r, .09 - i * .02, [0xd070ff, 0x8a3aff, 0x4a1a9a][i], centre, { glow: true, opacity: .85 }));
    const rocks = Array.from({ length: 10 }, (_, i) => K.rock(.1 + Math.random() * .14, 0x3a2a4a, centre));
    const start = K.base.clone(); K.sound('blackhole_activate'); K.cue(2.35, () => { K.sound('blackhole_collapse'); K.burst(0x9a4aff, 20, centre); });
    return (T, dt) => { const open = back(span(T, 0, .45)) * (1 - span(T, 2.4, 2.8)); hole.scale.setScalar(Math.max(.001, open)); swirl.forEach((h, i) => { h.scale.setScalar(Math.max(.001, open)); h.rotation.z += (5 - i) * dt; h.rotation.x = Math.sin(T * 2 + i) * .35; });
      const t = Math.pow(span(T, .45, 2.35), 2), a = t * 9; K.mesh.position.lerpVectors(start, centre.clone().setY(centre.y - .9), t); K.mesh.position.addScaledVector(K.right, Math.sin(a) * (1 - t) * 1.2); K.mesh.rotation.z += (1 + t * 14) * dt; K.mesh.rotation.x = -t * 1.4; K.size(1 - t * .96, 1 + Math.sin(t * Math.PI) * .6, 1 - t * .96);
      rocks.forEach((m, i) => { const u = (T * .5 + i / 10) % 1, r = 3 * (1 - u), b = i * 2.1 + T * 3; m.position.copy(centre).addScaledVector(K.right, Math.cos(b) * r).add(V(0, Math.sin(b) * r * .6, 0)); m.rotation.x += 4 * dt; m.visible = T < 2.4; }); };
  });
  move('fp1_uninstall', 3200, K => {
    const win = K.sprite(512, 220, (g, w, h, pct = 0) => { g.fillStyle = 'rgba(16,22,34,.94)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8fa6c8'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#fff'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText('⚙ Uninstalling Player...', w / 2, 62); g.fillStyle = '#1c2c22'; g.fillRect(40, 92, w - 80, 46); g.fillStyle = '#3ae060'; g.fillRect(44, 96, (w - 88) * pct / 100, 38); g.fillStyle = '#fff'; g.fillText(pct + '%', w / 2, 188); }, K.at(0, 2.75), 2.6);
    let shown = -1, next = 0; K.paint(0xd8fff0, .9);
    return T => { const t = span(T, .35, 2.5), pct = Math.round(t * 100); if (pct !== shown) { shown = pct; win.userData.redraw(pct); }
      K.size(1, Math.max(.001, 1 - t), 1); K.mesh.position.y = K.base.y + 1.78 * t;                  // gone from the feet up
      if (t > 0 && t < 1 && T > next) { next = T + .05; K.bits(K.at(0, 1.78 * t), [0x55ff88, 0xffffff], 5, { size: .09, spread: .6, tall: .1, vel: V(0, -.6, 0), gravity: 4, life: .7, glow: true }); }
      if (T > 2.55) K.hide(); if (T > 2.9) win.scale.set(2.6 * (1 - span(T, 2.9, 3.2)), 1.12 * (1 - span(T, 2.9, 3.2)), 1); };
  });
  move('fp1_nuke', 3500, K => {
    const fire = (r, c, y) => K.ball(r, c, K.at(0, y, -.6), { glow: true });
    const stem = K.cyl(.45, .85, 1, 0xff8a1a, K.at(0, .5, -.6), { glow: true }), caps = [fire(1.3, 0xff6a10, 0), fire(1, 0xffa522, 0), fire(.62, 0xffe070, 0)], skirt = K.hoop(1.35, .32, 0xff7a18, K.at(0, 0, -.6), { glow: true, opacity: .9 });
    skirt.rotation.x = Math.PI / 2; const flash = fire(.5, 0xffffff, .8); K.paint(0x0a0604);
    K.sound('nuke_siren', .35); K.cue(.35, () => { flashScreen('rgba(255,240,200,0.45)', 260); K.sound('explosion', 1); K.ring(0xffd070, 6); K.ring(0xff7a1a, 4); });
    return T => { const g = out(span(T, .35, 1.9)), fade = 1 - span(T, 2.8, 3.5), up = .6 + g * 3.4;
      flash.visible = T > .35 && T < .65; flash.scale.setScalar(1 + span(T, .35, .65) * 7);
      stem.visible = T > .35; stem.scale.set(g * fade + .01, up, g * fade + .01); stem.position.y = K.base.y + up / 2;
      caps.forEach((c, i) => { c.visible = T > .35; c.scale.set((.4 + g) * fade + .01, (.3 + g * .55) * fade + .01, (.4 + g) * fade + .01); c.position.y = K.base.y + up + i * .35 * g; });
      skirt.visible = T > .6; skirt.position.y = K.base.y + up * .78; skirt.scale.setScalar(g * fade + .01);
      K.mesh.rotation.x = -.5 * span(T, .35, .6); K.mesh.position.y = K.base.y + .8 * Math.sin(span(T, .35, 1.1) * Math.PI); if (T > 1.5) K.size(1 - span(T, 1.5, 2.2)); };
  });
  move('fp1_freeze', 2900, K => {
    const ice = K.rock(1.25, 0x9fe0ff, K.at(0, 1), { opacity: .45 }); ice.scale.set(.01, .01, .01);
    const cracks = [0, 1, 2, 3, 4].map(() => { const a = K.at((Math.random() - .5) * 1.5, .4 + Math.random() * 1.4, .95), m = K.beam(a, a.clone().add(V((Math.random() - .5) * .9, (Math.random() - .5) * .9, 0)), .025, 0xffffff); m.visible = false; return m; });
    K.paint(0x8fdcff); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, s = K.cyl(0, .13 + Math.random() * .1, .5 + Math.random() * .6, 0xcfefff, K.at(Math.cos(a) * 1.2, .25, Math.sin(a) * 1.2), { opacity: .8 }, 5); s.rotation.z = Math.cos(a) * .35; }
    K.sound('freeze_shatter', .5); cracks.forEach((m, i) => K.cue(1.3 + i * .18, () => { m.visible = true; }));
    K.cue(2.35, () => { ice.visible = false; flicker(cracks, false); K.hide(); K.bits(K.at(0, 1), [0x9fe0ff, 0xffffff, 0x5ac0f0], 34, { size: .2, speed: 7 }); K.sound('freeze_shatter', 1); });
    return T => { ice.scale.set(back(span(T, 0, .5)), back(span(T, 0, .5)) * 1.15, back(span(T, 0, .5))); ice.rotation.y = K.yaw + .4; if (T > 1.2 && T < 2.35) ice.position.x = K.base.x + Math.sin(T * 70) * .03; if (T < .5) K.mesh.rotation.z = .25 * out(T / .5); K.mesh.position.y = K.base.y + .15 * span(T, 0, .5); };
  });
  move('fp1_strike', 2400, K => {
    let bolts = [], next = .25; const mat = K.paint(0xdfeeff);
    return T => {
      if (T > next && T < 1.5) { next = T + .12; flicker(bolts, false); bolts = bolt(K, K.at((Math.random() - .5) * 2, 11, (Math.random() - .5) * 2), K.at(0, 1.1), 0x55aaff, .12).concat(bolt(K, K.at(0, .9), K.at((Math.random() - .5) * 4, .05, (Math.random() - .5) * 4), 0x55aaff, .04)); K.ring(0x77bbff, 2.2); K.sound('emp_zap', .8); flashScreen('rgba(170,210,255,0.14)', 60); }
      if (T >= 1.5) flicker(bolts, false);
      if (T > .25 && T < 1.5) { mat.color.setHex(Math.floor(T * 22) % 2 ? 0x101418 : 0xdfeeff); K.mesh.position.x = K.base.x + Math.sin(T * 120) * .08; K.mesh.position.y = K.base.y + .5; K.mesh.rotation.z = Math.sin(T * 47) * .5; }
      else if (T >= 1.5) { mat.color.setHex(0x1a1d22); K.fall(span(T, 1.5, 1.9)); if (Math.random() < .3) K.bits(K.at(0, .5, -.8), 0x555a62, 1, { size: .12, vel: V(0, 1.4, 0), gravity: -.4, life: .8 }); }
    };
  });
  move('fp1_meteor', 2600, K => {
    const fly = meteor(K, K.at(5, 11, -3), K.at(0, .8), 1.15, .15, .75);
    return (T, dt) => { fly(T, dt); if (T < .9) { K.mesh.rotation.x = -.25 * span(T, .3, .85); } else { K.flat(span(T, .9, .98)); } if (T > .9 && T < 2.6) { /* the rock stays on them */ } };
  });
  move('fp1_lasergrid', 2700, K => {
    const rails = [], posts = [];
    for (const y of [.25, .95, 1.65]) for (const s of [0, 1, 2, 3]) rails.push({ y, s, m: K.box(1, .035, .035, 0xff2030, K.base, { glow: true }) });
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) posts.push({ x, z, m: K.box(.05, 1.75, .05, 0xff5560, K.base, { glow: true }), dots: [.25, .95, 1.65].map(() => K.ball(.09, 0xffffff, K.base, { glow: true })) });
    K.sound('mine_arm'); K.cue(1.75, () => { K.hide(); flicker(rails.map(r => r.m), false); for (const y of [.3, .75, 1.2, 1.65]) K.bits(K.at(0, y), [0xff8a94, 0xffffff], 6, { size: .22, speed: 3.5, up: 2.5 }); K.sound('vampire_slash'); });
    return T => { const half = 1.9 - 1.5 * Math.pow(span(T, .3, 1.75), 2);
      rails.forEach(r => { const alongX = r.s % 2 === 0, side = r.s < 2 ? 1 : -1; r.m.scale.x = half * 2; r.m.rotation.y = K.yaw + (alongX ? 0 : Math.PI / 2); r.m.position.copy(alongX ? K.at(0, r.y, side * half) : K.at(side * half, r.y, 0)); });
      posts.forEach(p => { p.m.position.copy(K.at(p.x * half, .9, p.z * half)); p.dots.forEach((d, i) => d.position.copy(K.at(p.x * half, .25 + i * .7, p.z * half))); p.m.visible = T < 2.3; p.dots.forEach(d => { d.visible = T < 2.3; }); });
      if (T < 1.75) { K.mesh.position.x = K.base.x + Math.sin(T * 50) * .04 * span(T, .8, 1.7); K.mesh.rotation.y += .12 * span(T, .6, 1.7); } };
  });
  move('fp1_crush', 2800, K => {
    const lid = slab(K, 2.4, .7, 2.2, 0x4a4254, K.at(0, 5)), bed = slab(K, 2.6, .6, 2.4, 0x3a3444, K.at(0, -.8));
    const glowLine = [.9, 1.3].map(r => { const h = K.hoop(r, .05, 0xb060ff, K.at(0, .06), { glow: true }); h.rotation.x = Math.PI / 2; return h; });
    K.cue(1.15, () => { K.sound('slam_boom'); K.ring(0xa070ff, 3.4); K.burst(0x6a5a7a, 24, K.at(0, .7)); });
    return T => { const t = Math.pow(span(T, .35, 1.15), 3), apart = out(span(T, 2.2, 2.7));
      lid.position.y = K.base.y + 4.4 - 3.45 * t + apart * 1.2; bed.position.y = K.base.y - .8 + 1.15 * out(span(T, 0, .5));
      if (T < 1.15) { K.mesh.position.y = K.base.y + .55 * out(span(T, 0, .5)); K.mesh.rotation.z = Math.sin(T * 30) * .06; K.size(1 + t * .5, 1 - t * .82, 1 + t * .5); } else { K.size(1.7, .1, 1.7); K.mesh.position.y = K.base.y + .62; }
      glowLine.forEach((h, i) => h.scale.setScalar(1 + Math.sin(T * 8 + i) * .08)); if (T > 2.5) { lid.scale.setScalar(1 - span(T, 2.5, 2.8)); bed.scale.copy(lid.scale); K.hide(); } };
  });
  move('fp1_portal', 2600, K => {
    const at = K.at(1.9, 1.15), ring = K.hoop(1.1, .14, 0xcc55ff, at, { glow: true }), inner = K.hoop(.82, .06, 0xff9af0, at, { glow: true }), disc = K.mesh3(new THREE.CircleGeometry(1, 30), 0x1a0430, at, { glow: true, opacity: .8, side: THREE.DoubleSide });
    for (const m of [ring, inner, disc]) m.rotation.y = K.yaw + Math.PI / 2; K.sound('blink');
    K.cue(1.75, () => { K.hide(); K.burst(0xcc55ff, 18, at); });
    return (T, dt) => { const open = back(span(T, 0, .45)) * (1 - span(T, 1.95, 2.3)); for (const m of [ring, inner, disc]) m.scale.setScalar(Math.max(.001, open)); ring.rotation.z += 3 * dt; inner.rotation.z -= 5 * dt;
      if (T < 1.75) { const t = Math.pow(span(T, .55, 1.75), 2); K.mesh.position.lerpVectors(K.base, at.clone().setY(at.y - .8), t); K.mesh.rotation.z = -1.35 * t; K.size(1 - t * .7, 1 + t * .7, 1 - t * .7);
        if (t > 0 && Math.random() < .5) K.bits(K.mesh.position.clone().add(V(0, 1, 0)), [0xcc55ff, 0xff9af0], 2, { size: .09, vel: K.right.clone().multiplyScalar(3), gravity: 0, life: .35, glow: true }); } };
  });
  move('fp1_clones', 3200, K => {
    const clones = [-2.7, -1.35, 1.35, 2.7].map(x => { const g = figure(K, K.at(x, 0, -.1), 0x55c8ff, { glow: true, opacity: .55 }); g.scale.setScalar(.001); return g; });
    const cross = K.sprite(256, 256, (g, w, h) => { g.strokeStyle = '#ff2030'; g.lineWidth = 46; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 40); g.lineTo(216, 216); g.moveTo(216, 40); g.lineTo(40, 216); g.stroke(); }, K.at(0, 1.1, .6), 1.4); cross.visible = false;
    K.sound('shield_up', .7); K.cue(1.2, () => { cross.visible = true; K.sound('replay_thump'); }); K.cue(2.1, () => { cross.visible = false; K.hide(); K.bits(K.at(0, 1), [0xffffff, 0xff4050], 22, { speed: 5 }); K.sound('silent_kill'); });
    return T => { clones.forEach((g, i) => { const t = back(span(T, .1 + i * .15, .55 + i * .15)) * (1 - span(T, 2.7, 3.1)); g.scale.setScalar(Math.max(.001, t)); g.position.y = K.base.y + Math.sin(T * 5 + i) * .05; });
      const o = back(span(T, 1.2, 1.45)); cross.scale.set(1.4 * o + .01, 1.4 * o + .01, 1); if (T < 2.1) K.mesh.rotation.y += Math.sin(T * 9) * .04; };
  });
  move('fp1_rewind', 3000, K => {
    const ghosts = [1, 2, 3].map(i => figure(K, K.base, 0xbfe0ff, { glow: true, opacity: .42 - i * .09 }));
    const clock = K.sprite(256, 256, (g, w, h, a = 0) => { g.strokeStyle = '#bfe8ff'; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 108, 0, TAU); g.stroke(); g.fillStyle = '#bfe8ff'; for (const x of [70, 140]) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 58, 86); g.lineTo(x + 58, 170); g.closePath(); g.fill(); } g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); g.stroke(); }, K.at(1.5, 2.4), 1.1);
    K.paint(0xcfe4ff, .92); K.sound('replay_whoosh');
    const path = t => { const k = Math.max(0, t); return { x: -2.8 * Math.sin(clamp(k / 1.2) * Math.PI / 2) + (k > 1.2 ? 2.8 * clamp((k - 1.2) / .8) : 0), y: Math.abs(Math.sin(clamp(k / 2) * Math.PI * 2)) * 1.1 }; };
    let next = 2.2;
    return T => { const p = path(T); K.mesh.position.copy(K.at(p.x, p.y)); K.mesh.rotation.z = p.x * -.2; ghosts.forEach((g, i) => { const q = path(T - (i + 1) * .13); g.position.copy(K.at(q.x, q.y)); g.rotation.z = q.x * -.2; g.visible = T > (i + 1) * .13 && T < 2.5; });
      clock.userData.redraw(-T * 9); if (T > next && T < 2.8) { next = T + .06; K.bits(K.at(0, 1), [0xbfe8ff, 0xffffff], 5, { size: .11, spread: .8, tall: 1.4, vel: K.right.clone().multiplyScalar(-2.5), gravity: 0, life: .5, glow: true }); } K.size(1, 1 - span(T, 2.2, 2.75), 1); };
  });
  move('fp1_baguette', 2500, K => {
    const pivot = K.group(K.at(-2.5, 1.2)); const loaf = K.part(pivot, new THREE.CylinderGeometry(.3, .3, 2.7, 12), 0xd99a48, 1.5, 0, 0); loaf.rotation.z = Math.PI / 2;
    for (const x of [.2, 2.85]) K.part(pivot, new THREE.SphereGeometry(.3, 10, 8), 0xd99a48, x, 0, 0); for (let i = 0; i < 5; i++) { const cut = K.part(pivot, new THREE.BoxGeometry(.12, .06, .46), 0xf4d59a, .55 + i * .5, .29, 0); cut.rotation.y = .5; }
    K.cue(.78, () => { K.sound('melee_heavy'); K.burst(0xffd27a, 24, K.at(0, 1.2), [0xffd27a, 0xd99a48, 0xffffff]); K.bits(K.at(0, 1.2), [0xd99a48, 0xf4d59a], 12, { size: .13 }); });
    return (T, dt) => { const wind = span(T, 0, .55), swing = Math.pow(span(T, .55, .95), 2); pivot.rotation.y = K.yaw - 2 * out(wind) + 3.6 * swing; pivot.scale.setScalar(Math.max(.001, back(span(T, 0, .3)) * (1 - span(T, 1.4, 1.8))));
      const f = span(T, .78, 2.2); if (f > 0) { K.mesh.position.copy(K.at(7 * out(f), Math.sin(f * Math.PI) * 3, -1.5 * f)); K.mesh.rotation.z -= 14 * dt; K.mesh.rotation.x += 6 * dt; } };
  });
  move('fp1_danceoff', 3200, K => {
    const lights = disco(K); const notes = [0, 1, 2].map(i => K.word(i % 2 ? '♪' : '♫', '#ff9ae6', K.at(0, 1), 1, { size: 130 }));
    K.pose(() => { if (K.T < 1) poseEmote(K.mesh, 'shuffle', K.T * 1.5); else poseEmote(K.mesh, 'victory', K.T); });
    return (T, dt) => { lights(T, dt); notes.forEach((n, i) => { const t = (T * .7 + i / 3) % 1; n.position.copy(K.at((i - 1) * 1.5, .8 + t * 2.2, .5)); n.material.opacity = 1 - t; });
      if (T < 1) { K.mesh.rotation.y += Math.cos(T * 10) * .14; } else if (T < 2.7) { const t = span(T, 1, 1.35); K.mesh.rotation.z = Math.PI * out(t); K.mesh.position.y = K.base.y + 1.8 * out(t); K.mesh.rotation.y += 17 * dt; } else { const t = span(T, 2.7, 3.1); K.mesh.rotation.z = Math.PI + t * Math.PI / 2; K.mesh.position.y = K.base.y + 1.8 * (1 - t * t) + .2 * t; } };
  });
  move('fp1_hyperspace', 2600, K => {
    const lines = Array.from({ length: 34 }, () => { const x = (Math.random() - .5) * 4.5, y = .1 + Math.random() * 3, m = K.box(.035, .035, 1, pick([0x55bbff, 0xffffff, 0x2266ff]), K.base, { glow: true }); return { m, x, y, p: Math.random() }; });
    const star = K.ball(.1, 0xffffff, K.at(0, 1.4, -22), { glow: true }); star.visible = false;
    K.sound('replay_whoosh'); K.cue(1.55, () => { K.sound('air_launch'); flashScreen('rgba(120,180,255,0.18)', 140); }); K.cue(1.85, () => { K.hide(); star.visible = true; });
    return T => { const fast = span(T, .2, 1.6); lines.forEach(l => { const u = (l.p + T * (.6 + fast * 2.5)) % 1; l.m.position.copy(K.at(l.x, l.y, 5 - u * 12)); l.m.scale.z = .2 + fast * 2.6; l.m.visible = T < 2.2; });
      if (T < 1.55) { K.mesh.rotation.x = -1.2 * out(span(T, .1, .8)); K.mesh.position.y = K.base.y + .9 * out(span(T, .1, .8)); K.mesh.position.x = K.base.x + Math.sin(T * 60) * .03 * fast; }
      else if (T < 1.85) { const t = span(T, 1.55, 1.85); K.mesh.position.copy(K.at(0, .9, -22 * t * t)); K.size(1 - t * .7, 1 + t * 4, 1 - t * .7); }
      star.scale.setScalar(Math.max(.001, (1 - span(T, 1.85, 2.4)) * 7)); };
  });

  // ═══════════════ PACK 2 · TOTAL HUMILIATION ═══════════════
  move('fp2_anvil', 2600, K => {
    const g = K.group(K.at(0, 10)); const p = (w, h, d, x, y, c = 0x5a626c) => K.part(g, new THREE.BoxGeometry(w, h, d), c, x, y, 0);
    p(1.3, .3, 1, 0, .15); p(.75, .45, .6, 0, .5); p(1.8, .45, .85, .05, .95, 0x6d7682); p(1.8, .06, .85, .05, 1.2, 0x9aa4b0); const horn = K.part(g, new THREE.ConeGeometry(.26, .85, 12), 0x6d7682, 1.35, 1, 0); horn.rotation.z = -Math.PI / 2;
    K.cue(.8, () => { K.sound('iron_jaws_clang'); K.sound('slam_boom', .7); K.ring(0xffc866, 3); K.burst(0xffd070, 30, K.at(0, .2), [0xffd070, 0xff9a22, 0xffffff]); });
    return T => { const t = span(T, .35, .8); g.position.y = K.base.y + 10 - 9.75 * t * t; if (T > .8) g.rotation.z = Math.sin((T - .8) * 26) * .06 * (1 - span(T, .8, 1.4));
      if (T < .78) { K.mesh.rotation.x = -.3 * out(span(T, .3, .6)); } else { K.flat(1); K.mesh.rotation.x = 0; } if (T > 2.3) { g.scale.setScalar(1 - span(T, 2.3, 2.6)); K.hide(); } };
  });
  move('fp2_judgment', 3000, K => {
    const pillar = K.cyl(.45, .45, 16, 0x55aaff, K.at(0, 8), { glow: true, opacity: .75 }), core = K.cyl(.16, .16, 16, 0xffffff, K.at(0, 8), { glow: true });
    const runes = [1.1, 1.6, 2.1].map(r => { const h = K.hoop(r, .035, 0x77ccff, K.at(0, .05), { glow: true }); h.rotation.x = Math.PI / 2; return h; });
    const marks = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return K.box(.26, .02, .1, 0xbfe8ff, K.at(Math.cos(a) * 1.35, .05, Math.sin(a) * 1.35), { glow: true }); });
    let bolts = [], next = .7; K.paint(0xcfe8ff); K.sound('radar_ping'); K.cue(.7, () => { K.sound('emp_zap', 1); flashScreen('rgba(140,200,255,0.25)', 140); });
    return (T, dt) => { const on = T > .7 && T < 2.2; pillar.visible = core.visible = on; pillar.scale.x = pillar.scale.z = 1 + Math.sin(T * 50) * .2; runes.forEach((h, i) => { h.rotation.z += (i % 2 ? -2 : 2) * dt; h.scale.setScalar(Math.max(.001, back(span(T, i * .12, .45 + i * .12)) * (1 - span(T, 2.6, 3)))); }); marks.forEach(m => { m.visible = T > .3 && T < 2.6; });
      if (on && T > next) { next = T + .14; flicker(bolts, false); bolts = [0, 1, 2].flatMap(() => bolt(K, K.at(0, 1.2), K.at((Math.random() - .5) * 5, .05, (Math.random() - .5) * 5), 0x55aaff, .06)); }
      if (!on) flicker(bolts, false);
      if (T < 2.2) { K.mesh.position.y = K.base.y + 1.2 * out(span(T, .2, .9)); K.mesh.rotation.z = on ? Math.sin(T * 38) * .35 : 0; K.mesh.rotation.x = -.35 * span(T, .2, .9); }
      else { const t = span(T, 2.2, 2.5); K.mesh.position.y = K.base.y + 1.2 * (1 - t * t) + .12; K.mesh.rotation.x = -.35 - 1.2 * t; K.mesh.rotation.z = 0; } };
  });
  move('fp2_crate', 2800, K => {
    const crate = K.group(K.at(1.35, 7)); K.part(crate, new THREE.BoxGeometry(1.3, 1.3, 1.3), 0xc22a20); for (const y of [-.66, .66]) for (const z of [-.66, .66]) { K.part(crate, new THREE.BoxGeometry(1.42, .12, .12), 0x6a1410, 0, y, z); K.part(crate, new THREE.BoxGeometry(.12, .12, 1.42), 0x6a1410, z, y, 0); }
    for (let i = 0; i < 7; i++) K.part(crate, new THREE.BoxGeometry(.1, .16, .05), i % 2 ? 0x151515 : 0xffcc22, -.55 + i * .18, .45, .67);
    const spark = K.ball(.1, 0xffee55, K.at(1.35, 1.55), { glow: true }); spark.visible = false;
    K.cue(.6, () => { K.sound('wood_break'); K.ring(0xffaa44, 1.8, K.at(1.35, 0)); }); K.cue(1.5, () => { crate.visible = false; K.sound('explosion', 1); flashScreen('rgba(255,170,80,0.18)', 120); K.burst(0xff7a22, 34, K.at(1.2, .8), [0xffdd55, 0xff6a1a, 0xff2a10]); K.bits(K.at(1.35, .8), [0xc22a20, 0x6a1410, 0xffaa33], 22, { size: .22, speed: 9, up: 7 }); K.ring(0xff7a22, 4.5); });
    return (T, dt) => { const t = span(T, .15, .6); crate.position.y = K.base.y + 7 - 6.33 * t * t; if (T > .6 && T < 1.5) { const k = 1 + Math.abs(Math.sin(T * T * 14)) * .16; crate.scale.setScalar(k); spark.visible = Math.floor(T * 16) % 2 === 0; } else spark.visible = false;
      const f = span(T, 1.5, 2.6); if (f > 0) { K.mesh.position.copy(K.at(-6 * out(f), Math.sin(f * Math.PI) * 4 + .1, 0)); K.mesh.rotation.z += 11 * dt; K.mesh.rotation.x -= 4 * dt; } else if (T > .6) K.mesh.rotation.z = .12; };
  });
  move('fp2_uppercut', 2600, K => {
    const ghost = figure(K, K.at(-.9, 0, .7), 0xc090ff, { glow: true, opacity: .65 }); ghost.visible = false; ghost.rotation.y = K.yaw + 2.3;
    const arm = ghost.children[3]; K.cue(.35, () => { ghost.visible = true; K.sound('blink'); K.burst(0xb070ff, 16, K.at(-.9, 1, .7)); });
    K.cue(.85, () => { K.sound('melee_fist', 1); K.burst(0xffffff, 18, K.at(-.2, 1.3, .3), [0xffffff, 0xb070ff]); K.ring(0xb070ff, 2.4, K.at(0, 1.1)); }); K.cue(1.6, () => { ghost.visible = false; K.burst(0xb070ff, 14, ghost.position.clone().add(V(0, 1, 0))); });
    let next = .9;
    return (T, dt) => { const swing = span(T, .65, .9); arm.position.set(.35, 1.02 + swing * .75, swing * .35); arm.rotation.x = -swing * 2.6; ghost.position.y = K.base.y + swing * .35;
      const f = span(T, .85, 2.4); if (f > 0) { K.mesh.position.copy(K.at(4.2 * f, Math.sin(f * Math.PI * .85) * 5.5, -2.6 * f)); K.mesh.rotation.x -= 9 * dt; K.mesh.rotation.z -= 3 * dt;
        if (T > next && T < 2.3) { next = T + .06; K.bits(K.mesh.position.clone().add(V(0, .9, 0)), [0xb070ff, 0xffffff], 2, { size: .12, speed: .6, up: .4, gravity: 0, life: .5, glow: true }); } } };
  });
  move('fp2_bonk', 2900, K => {
    const pivot = K.group(K.at(2.6, .4)); const handle = K.part(pivot, new THREE.CylinderGeometry(.14, .14, 2.8, 10), 0x9a6a30, -1.4, 0, 0); handle.rotation.z = Math.PI / 2;
    const head = K.part(pivot, new THREE.CylinderGeometry(.7, .7, 1.4, 18), 0xd8342c, -2.75, 0, 0); for (const y of [-.72, .72]) K.part(pivot, new THREE.CylinderGeometry(.74, .74, .12, 18), 0xffc83a, -2.75, y, 0);
    const stars = Array.from({ length: 6 }, () => K.word('★', '#ffd83a', K.at(0, 1.5), .9, { size: 140 })); const eyes = K.word('@ @', '#ffffff', K.at(0, .9, .6), 1.3, { size: 100 });
    K.cue(.8, () => { K.sound('foundry_clang'); K.sound('melee_impact'); K.burst(0xffd23a, 26, K.at(0, 1.4)); });
    return T => { const wind = out(span(T, 0, .5)), swing = Math.pow(span(T, .55, .8), 2); pivot.rotation.z = -1.5 * wind + 1.2 * swing - (T > 1.1 ? 1.2 * out(span(T, 1.1, 1.5)) : 0); pivot.scale.setScalar(Math.max(.001, back(span(T, 0, .3)) * (1 - span(T, 1.4, 1.8))));
      const squash = span(T, .74, .86); if (T < 1.1) { K.size(1 + .5 * squash, 1 - .5 * squash, 1 + .5 * squash); } else { const t = span(T, 1.1, 1.4); K.size(1.5 - .5 * t, .5 + .5 * t, 1.5 - .5 * t); K.mesh.rotation.z = Math.sin(T * 5) * .22; if (T > 2.3) K.fall(span(T, 2.3, 2.8)); }
      stars.forEach((s, i) => { const a = T * 5 + i * TAU / 6; s.visible = T > .8; s.position.copy(K.at(Math.cos(a) * .95, (T < 1.1 ? 1.2 : 2.1) + Math.sin(a * 2) * .12 - span(T, 2.3, 2.8) * 1.5, Math.sin(a) * .95)); s.scale.set(.75, .24, 1); }); eyes.visible = T > .85 && T < 2.5; eyes.position.copy(K.at(0, T < 1.1 ? .75 : 1.5, .55)); };
  });
  move('fp2_comet', 2800, K => {
    const planet = K.ball(2.6, 0x2a6ad0, K.at(9, 15, -12), { glow: true, opacity: .85 }), land = K.rock(2.65, 0x3aa860, K.at(9, 15, -12), { glow: true, opacity: .35 }); planet.visible = land.visible = false;
    const end = K.at(6, 14, -8), head = K.ball(.6, 0xffd070, K.base, { glow: true, opacity: .75 }); head.visible = false;
    K.cue(.45, () => { K.sound('air_launch'); K.sound('explosion', .6); K.ring(0xffaa44, 3.5); K.bits(K.base.clone().setY(K.base.y + .1), [0x6a5a4a, 0xff8a22], 16, { size: .2 }); planet.visible = land.visible = true; }); K.cue(2.15, () => { K.burst(0xffffff, 40, end, [0xffffff, 0xffe27a, 0x9ad0ff]); K.sound('confetti_blast', .6); K.hide(); head.visible = false; });
    return (T, dt) => { if (T < .45) { K.size(1 + .25 * span(T, 0, .45), 1 - .3 * span(T, 0, .45), 1); return; } if (T >= 2.15) { planet.scale.setScalar(Math.max(.001, 1 - span(T, 2.4, 2.8))); land.scale.copy(planet.scale); return; }
      const t = Math.pow(span(T, .45, 2.15), 1.7); K.mesh.position.lerpVectors(K.base, end, t); K.mesh.rotation.z = -.4; K.mesh.rotation.x = -.5; K.size(1); head.visible = true; head.position.copy(K.mesh.position); head.scale.setScalar(.7 + Math.random() * .5);
      K.bits(K.mesh.position.clone(), [0xffdd55, 0xff7a1a, 0xff3a10], 3, { size: .3, spread: .3, vel: V(-2, -4.5, 2), gravity: 0, life: .55, glow: true }); land.rotation.y += dt; };
  });
  move('fp2_banish', 3000, K => {
    const circles = [1.2, 1.55, 1.9].map(r => { const h = K.hoop(r, .04, 0xaa55ff, K.at(0, .05), { glow: true }); h.rotation.x = Math.PI / 2; return h; });
    const top = K.hoop(1.1, .16, 0xd09aff, K.at(0, 4.3), { glow: true }); top.rotation.x = Math.PI / 2; const shaft = K.cyl(.95, 1.25, 4.3, 0x9a55ff, K.at(0, 2.15), { glow: true, opacity: .22 });
    const chains = [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]].map(([x, z]) => Array.from({ length: 9 }, (_, i) => { const l = K.hoop(.11, .028, 0xcfa8ff, K.base, { glow: true }); l.rotation.set(0, i % 2 ? Math.PI / 2 : 0, .6); return { l, x, z, k: i / 8 }; })).flat();
    K.paint(0xe0c8ff, .92); K.sound('blackhole_activate', .6); K.cue(2.35, () => { K.hide(); K.burst(0xaa55ff, 28, K.at(0, 4.1)); K.sound('blink'); });
    return (T, dt) => { const open = back(span(T, 0, .5)) * (1 - span(T, 2.5, 3)); circles.forEach((h, i) => { h.rotation.z += (i % 2 ? -1.6 : 1.6) * dt; h.scale.setScalar(Math.max(.001, open)); }); top.scale.setScalar(Math.max(.001, open)); shaft.scale.x = shaft.scale.z = Math.max(.001, open);
      const lift = Math.pow(span(T, 1.1, 2.35), 2); K.mesh.position.y = K.base.y + .25 * span(T, .4, 1) + 3.4 * lift; K.mesh.rotation.y += lift * 8 * dt; K.size(1 - lift * .5);
      chains.forEach(c => { const grab = span(T, .25, .8); c.l.visible = T < 2.35 && c.k <= grab; c.l.position.copy(K.at(c.x, .05)).lerp(K.mesh.position.clone().add(V(0, 1, 0)), c.k); }); };
  });
  move('fp2_card', 2500, K => {
    const card = K.sprite(360, 520, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d82a24'; g.fillRect(22, 22, w - 44, h - 44); g.save(); g.translate(w / 2, h / 2 + 20); g.rotate(.35); [['#2a6ad8', -80, -120], ['#f0c020', 8, -60], ['#2aa850', -90, 0], ['#d82a24', -2, 56]].forEach(([c, x, y]) => { g.fillStyle = '#fff'; g.fillRect(x - 7, y - 7, 100, 130); g.fillStyle = c; g.fillRect(x, y, 86, 116); }); g.restore(); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 12; g.font = '900 110px "Arial Black"'; g.strokeText('+4', 42, 140); g.fillText('+4', 42, 140); }, K.at(-8, 1.4), 1.8);
    K.cue(.7, () => { K.sound('slam_boom'); K.burst(0xff4444, 22, K.at(0, 1.2), [0xff4444, 0xffd23a, 0x44aaff, 0x55dd66]); });
    return (T, dt) => { const t = span(T, .3, .7), stay = out(span(T, .7, 1.1)); card.position.copy(K.at(-8 + 7.5 * t * t - stay * .5, 1.4 + Math.sin(T * 6) * .04)); card.material.rotation = (1 - t) * 6 - .12; if (T > 2.1) card.material.opacity = 1 - span(T, 2.1, 2.5);
      const f = span(T, .7, 1.9); if (f > 0) { K.mesh.position.copy(K.at(5.5 * out(f), Math.sin(f * Math.PI) * 2.2, 0)); K.mesh.rotation.z -= 10 * dt * (1 - f); if (f > .85) { K.mesh.rotation.z = -Math.PI / 2; K.mesh.position.y = K.base.y + .2; } } };
  });
  move('fp2_vending', 3100, K => {
    const g = K.group(K.at(0, 6)); const p = (w, h, d, c, x, y, z, o) => K.part(g, new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
    p(2.1, .5, 1.3, 0x6a2ac8, 0, .25, 0); p(2.1, .55, 1.3, 0x6a2ac8, 0, 2.55, 0); for (const x of [-.85, .85]) p(.4, 1.8, 1.3, 0x7a3ad8, x, 1.4, 0); p(1.3, 1.8, .12, 0x1a0a3a, 0, 1.4, -.6); p(1.3, 1.78, .05, 0xaee4ff, 0, 1.4, .66, { glow: true, opacity: .22 });
    p(.22, .22, .04, 0xffd23a, .86, 1.9, .68, { glow: true }); for (let i = 0; i < 6; i++) p(.09, .09, .04, RAINBOW[i % 5], .78 + (i % 2) * .16, 1.55 - Math.floor(i / 2) * .16, .68, { glow: true }); p(1, .22, .06, 0x10061f, 0, .26, .66);
    const title = K.word('PVP ARENA', '#ffffff', K.at(0, 2.58, .95), 1.7, { back: '#2a3ad0', edge: '#9ad0ff', size: 70 }); title.visible = false;
    const can = K.cyl(.14, .14, .4, 0xff3344, K.at(0, .3, .75)); can.visible = false; const coin = K.cyl(.2, .2, .05, 0xffd23a, K.at(.86, 3.8, .75), { glow: true }); coin.rotation.x = Math.PI / 2; coin.visible = false;
    K.cue(.55, () => { K.sound('slam_boom'); title.visible = true; K.ring(0x9a55ff, 2.8); }); K.cue(1.15, () => { coin.visible = true; K.sound('deflect_ping'); }); K.cue(1.7, () => { coin.visible = false; K.sound('iron_express_steam', .5); }); K.cue(2.15, () => { K.hide(); can.visible = true; K.sound('foundry_clang', .7); });
    return (T, dt) => { const t = span(T, .15, .55); g.position.y = K.base.y + 6 - 6 * t * t; coin.position.y = K.base.y + 3.8 - 1.9 * span(T, 1.15, 1.65); coin.rotation.z += 12 * dt;
      if (T > .55 && T < 2.15) { K.size(.82, .82, .7); K.mesh.position.y = K.base.y + .55 - .6 * span(T, 1.75, 2.15); K.mesh.rotation.z = Math.sin(T * 9) * .12; }
      const d = span(T, 2.15, 2.6); can.position.copy(K.at(0, .3 - .2 * d, .75 + 1.1 * out(d))); can.rotation.x = d * 8; if (T > 2.8) { g.scale.setScalar(1 - span(T, 2.8, 3.1)); title.visible = can.visible = false; } };
  });
  move('fp2_sharknado', 3200, K => {
    const spouts = Array.from({ length: 12 }, (_, i) => { const h = K.hoop(.45 + i * .17, .09, i % 2 ? 0x55ccff : 0xbfeaff, K.at(0, .2 + i * .34), { glow: true, opacity: .55 }); h.rotation.x = Math.PI / 2; return h; });
    const sharks = [0, 1, 2].map(i => { const g = K.group(K.base); const p = (geo, c, x, y, z, rx = 0) => { const m = K.part(g, geo, c, x, y, z); m.rotation.x = rx; return m; };
      p(new THREE.ConeGeometry(.3, 1, 8), 0x5a7288, 0, 0, .3, Math.PI / 2); p(new THREE.ConeGeometry(.3, .7, 8), 0x5a7288, 0, 0, -.5, -Math.PI / 2); p(new THREE.ConeGeometry(.16, .45, 4), 0x44596c, 0, .36, -.05); p(new THREE.ConeGeometry(.22, .45, 4), 0x44596c, 0, .06, -.9, -Math.PI / 2.4); p(new THREE.BoxGeometry(.3, .1, .35), 0xffffff, 0, -.18, .35); for (const x of [-.17, .17]) p(new THREE.BoxGeometry(.06, .06, .06), 0x0a0a0a, x, .09, .45); return g; });
    K.sound('replay_whoosh'); K.cue(1.5, () => K.sound('iron_jaws_clamp')); K.cue(2.3, () => { K.sound('iron_jaws_clamp'); K.hide(); K.bits(K.at(0, 3), [0x55ccff, 0xffffff], 24, { speed: 7, glow: true }); });
    return (T, dt) => { const open = out(span(T, 0, .6)) * (1 - span(T, 2.7, 3.2)); spouts.forEach((h, i) => { h.rotation.z += (9 - i * .4) * dt; h.position.copy(K.at(Math.sin(T * 5 + i * .5) * .22, .2 + i * .34, Math.cos(T * 5 + i * .5) * .22)); h.scale.setScalar(Math.max(.001, open)); });
      sharks.forEach((g, i) => { const a = T * 4.2 + i * TAU / 3, r = 2.4 - .9 * span(T, 1, 2.3); g.position.copy(K.at(Math.cos(a) * r, 1.2 + i * .7 + Math.sin(T * 3 + i) * .3, Math.sin(a) * r)); g.rotation.y = K.yaw - a; g.scale.setScalar(Math.max(.001, open)); });
      const t = span(T, .35, 2.3); K.mesh.position.copy(K.at(Math.sin(T * 7) * .6 * t, 3.2 * out(t), Math.cos(T * 7) * .6 * t)); K.mesh.rotation.y += 12 * dt; K.mesh.rotation.z = Math.sin(T * 5) * t; };
  });
  move('fp2_pixel', 2500, K => {
    const cubes = []; const mat = K.paint(0xaadcff);
    for (let y = 0; y < 7; y++) for (let x = -1; x <= 1; x++) { const m = K.box(.25, .25, .25, [0x88ccff, 0xffffff, 0x55aaee, 0xbfe4ff][(x + y + 8) % 4], K.at(x * .25, .13 + y * .26), { glow: true }); m.visible = false; cubes.push({ m, from: m.position.clone(), v: K.right.clone().multiplyScalar(x * 1.2 + Math.random() * 2.4).add(V(0, Math.random() * 2, 0)).addScaledVector(K.fwd, (Math.random() - .5) * 2), wait: (6 - y) * .09 + Math.random() * .2 }); }
    K.sound('blink', .6); K.cue(.75, () => { K.hide(); flicker(cubes.map(c => c.m), true); K.sound('air_burst', .7); });
    return T => { if (T < .75) { const q = Math.floor(T * 14) % 2; K.size(q ? 1.18 : .9, q ? .94 : 1.05, 1); mat.color.setHex(q ? 0xffffff : 0x77bbee); return; }
      cubes.forEach(c => { const t = Math.max(0, T - .95 - c.wait); c.m.position.copy(c.from).addScaledVector(c.v, t).add(V(0, -.8 * t * t, 0)); c.m.scale.setScalar(Math.max(.001, 1 - t * .85)); c.m.rotation.x = t * 3; }); };
  });
  move('fp2_soup', 3000, K => {
    const pot = K.group(K.at(0, -1.5)); K.part(pot, new THREE.CylinderGeometry(1.25, .95, 1.15, 22, 1, true), 0x23262c, 0, .75, 0, { side: THREE.DoubleSide }); const rim = K.part(pot, new THREE.TorusGeometry(1.27, .1, 8, 30), 0x3a3f48, 0, 1.33, 0); rim.rotation.x = Math.PI / 2; for (const s of [-1, 1]) K.part(pot, new THREE.TorusGeometry(.22, .06, 6, 14), 0x3a3f48, s * 1.4, 1.05, 0);
    const soup = K.part(pot, new THREE.CylinderGeometry(1.2, 1.2, .06, 22), 0xff8a1a, 0, 1.15, 0, { glow: true }); for (let i = 0; i < 9; i++) K.part(pot, new THREE.BoxGeometry(.16, .1, .16), i % 2 ? 0x3aa84a : 0xffd23a, (Math.random() - .5) * 1.7, 1.2, (Math.random() - .5) * 1.7);
    const flames = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return K.cyl(0, .22, .55, i % 2 ? 0xffaa22 : 0xff5a10, K.at(Math.cos(a) * .85, .25, Math.sin(a) * .85), { glow: true }, 6); });
    K.cue(1.05, () => { K.sound('thermite_ignite', .6); K.bits(K.at(0, 1.4), [0xff8a1a, 0xffb040], 18, { size: .15, speed: 4, up: 5, glow: true }); });
    let next = 1.1;
    return T => { pot.position.y = K.base.y - 1.5 + 1.5 * back(span(T, 0, .45)); flames.forEach((f, i) => { f.scale.y = .7 + Math.abs(Math.sin(T * 14 + i)) * .7; f.visible = T > .35 && T < 2.7; });
      if (T < 1.05) { const t = span(T, .35, 1.05); K.mesh.position.y = K.base.y + Math.sin(t * Math.PI * .75) * 2.6; K.mesh.rotation.x = -t * 1.2; } else { K.mesh.position.y = K.base.y + .55 - .75 * span(T, 1.6, 2.5) + Math.sin(T * 6) * .07; K.mesh.rotation.x = -.35; }
      soup.position.y = 1.15 + Math.sin(T * 9) * .025;
      if (T > next && T < 2.6) { next = T + .09; K.bits(K.at((Math.random() - .5) * 1.6, 1.35, (Math.random() - .5) * 1.6), Math.random() < .5 ? 0xffc060 : 0xe8e8e8, 1, { size: .13, vel: V(0, 1.2, 0), gravity: -.5, life: .8, glow: true }); }
      if (T > 2.65) { pot.scale.setScalar(1 - span(T, 2.65, 3)); K.hide(); } };
  });
  move('fp2_party', 3300, K => {
    const lights = disco(K), speakers = [-2.2, 2.2].map(x => { const g = K.group(K.at(x, 0, -.8)); K.part(g, new THREE.BoxGeometry(.95, 1.8, .7), 0x2a1450, 0, .9, 0); const cones = [[.55, .32], [1.35, .2]].map(([y, r]) => { const h = K.part(g, new THREE.TorusGeometry(r, .07, 8, 22), 0xff44cc, 0, y, .37, { glow: true }); K.part(g, new THREE.CircleGeometry(r * .6, 18), 0x44e0ff, 0, y, .365, { glow: true }); return h; }); return { g, cones }; });
    const shades = K.group(K.base); for (const x of [-.13, .13]) K.part(shades, new THREE.BoxGeometry(.2, .11, .05), 0x050505, x, 0, 0); K.part(shades, new THREE.BoxGeometry(.08, .035, .05), 0x050505, 0, .02, 0); for (const x of [-.18, .1]) K.part(shades, new THREE.BoxGeometry(.05, .03, .02), 0xffffff, x, .02, .035, { glow: true });
    K.dance('shuffle', 1.3); let beat = -1;
    return (T, dt) => { lights(T, dt); const b = Math.floor(T * 4); if (b !== beat) { beat = b; K.ring(RAINBOW[b % 5], 2.2); }
      speakers.forEach(s => s.cones.forEach(c => c.scale.setScalar(1 + Math.abs(Math.sin(T * 12.5)) * .22)));
      const hop = Math.abs(Math.sin(T * 7)) * .25; if (T < 2.85) { K.mesh.position.y = K.base.y + hop; K.mesh.rotation.y = K.yaw + Math.sin(T * 3.5) * .7; } else K.fall(span(T, 2.85, 3.25));
      shades.position.copy(K.at(0, 1.62 + (T < 2.85 ? hop : -1.3 * span(T, 2.85, 3.25)) + (1 - span(T, .15, .55)) * 2, .27)); shades.rotation.y = K.mesh.rotation.y; };
  });
  move('fp2_puppet', 3000, K => {
    const cross = K.group(K.at(0, 3.7)); K.part(cross, new THREE.BoxGeometry(2.2, .14, .2), 0x9a6a34); K.part(cross, new THREE.BoxGeometry(.2, .12, 1.1), 0x7a5026, 0, .08, 0);
    const ends = [[-1, 0, 1.1], [1, 0, 1.1], [-.25, .45, .3], [.25, .45, .3]]; let strings = ends.map(() => K.beam(K.base, K.base.clone().add(V(0, 1, 0)), .018, 0xe8e8e8));
    K.pose(() => { const r = K.mesh._rig; if (K.T > 2.35) return; poseEmote(K.mesh, 'wave', K.T); r.armL.rotation.set(0, 0, -1.3 - Math.sin(K.T * 8) * 1); r.armR.rotation.set(0, 0, 1.3 + Math.sin(K.T * 8 + 2) * 1); r.legL.rotation.set(-Math.max(0, Math.sin(K.T * 6)) * 1.3, 0, 0); r.legR.rotation.set(-Math.max(0, Math.sin(K.T * 6 + 3.1)) * 1.3, 0, 0); r.kneeL.rotation.x = Math.max(0, Math.sin(K.T * 6)) * 1.4; r.kneeR.rotation.x = Math.max(0, Math.sin(K.T * 6 + 3.1)) * 1.4; r.head.rotation.z = Math.sin(K.T * 5) * .4; });
    K.cue(2.35, () => { flicker(strings, false); posing.delete(K.mesh); restoreEmotePose(K.mesh); K.sound('vampire_slash', .7); });
    return T => { cross.position.y = K.base.y + 3.7 + (1 - out(span(T, 0, .45))) * 4; cross.rotation.z = Math.sin(T * 4.5) * .25; cross.position.x = K.base.x + Math.sin(T * 3) * .35;
      if (T < 2.35) { K.mesh.position.set(cross.position.x, K.base.y + .55 * span(T, .4, .9) + Math.abs(Math.sin(T * 5)) * .35 * span(T, .5, 1), K.mesh.position.z); K.mesh.rotation.z = cross.rotation.z * -.8;
        strings.forEach((s, i) => { const [x, z, h] = ends[i], a = K.at(0, 0).copy(cross.position).addScaledVector(K.right, x).addScaledVector(K.fwd, z * .6), b = K.mesh.position.clone().addScaledVector(K.right, x * (h > 1 ? .75 : .8)).add(V(0, h > .5 ? 1.2 : .35, 0)), d = b.clone().sub(a); s.position.copy(a).addScaledVector(d, .5); s.scale.z = d.length(); s.lookAt(b); s.visible = T > .4; }); }
      else { K.fall(span(T, 2.35, 2.75)); cross.position.y += span(T, 2.35, 3) * 4; } };
  });
  move('fp2_gacha', 3100, K => {
    const m = K.group(K.base); K.part(m, new THREE.CylinderGeometry(.9, 1.15, .75, 20), 0xe83a8a, 0, .38, 0); K.part(m, new THREE.BoxGeometry(.6, .5, .2), 0xffd23a, 0, .35, 1.05); K.part(m, new THREE.CylinderGeometry(.16, .16, .06, 14), 0x3a1420, 0, .35, 1.17).rotation.x = Math.PI / 2;
    const globe = K.part(m, new THREE.SphereGeometry(1.25, 24, 18), 0xd8f0ff, 0, 1.85, 0, { opacity: .22 }); K.part(m, new THREE.CylinderGeometry(.5, .6, .2, 18), 0xe83a8a, 0, 3.12, 0);
    const caps = Array.from({ length: 14 }, (_, i) => K.part(m, new THREE.SphereGeometry(.2, 10, 8), RAINBOW[i % 5], 0, 1.1, 0));
    const prize = K.ball(.34, 0xbfc6d0, K.at(0, .35, 1.4)); prize.visible = false; const tag = K.word('COMMON', '#dfe6f0', K.at(0, 1.25, 1.7), 1.5, { back: '#3a404c', size: 74 }); tag.visible = false;
    K.cue(.5, () => { K.sound('shield_up', .6); }); K.cue(2.2, () => { K.hide(); prize.visible = true; K.sound('deflect_ping'); }); K.cue(2.45, () => { tag.visible = true; });
    return (T, dt) => { m.scale.setScalar(Math.max(.001, back(span(T, 0, .45)) * (1 - span(T, 2.85, 3.1)))); const shake = span(T, .8, 2.2); m.rotation.z = Math.sin(T * 28) * .05 * shake * (T < 2.2 ? 1 : 0);
      caps.forEach((c, i) => { const a = i * 2.4 + T * (2 + shake * 7), r = .3 + (i % 4) * .2; c.position.set(Math.cos(a) * r, 1.15 + Math.abs(Math.sin(a * 1.7 + i)) * (.35 + shake * 1.2), Math.sin(a) * r); });
      if (T < 2.2) { K.size(1 - .45 * out(span(T, .15, .6))); K.mesh.position.y = K.base.y + 1.2 + Math.sin(T * 9) * .2 * shake; K.mesh.rotation.y += shake * 10 * dt; K.mesh.rotation.z = Math.sin(T * 6) * .5 * shake; }
      prize.position.copy(K.at(0, .35 + Math.abs(Math.sin(span(T, 2.2, 2.75) * Math.PI * 2)) * .4, 1.4 + .5 * span(T, 2.2, 2.75))); if (T > 2.85) prize.visible = tag.visible = false; };
  });
  move('fp2_vaporize', 2800, K => {
    const aim = K.at(0, 1.05), lasers = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU, high = i % 3 * 1.8 + .2; const m = K.beam(K.at(Math.cos(a) * 7, high, Math.sin(a) * 7), aim, .045, 0xff1a2a); m.visible = false; K.cue(.15 + i * .06, () => { m.visible = true; K.sound('deflect_ping', .3); }); return m; });
    const core = K.ball(.2, 0xffffff, aim, { glow: true }); const mat = K.paint(0xffd8d8);
    K.cue(1.75, () => { K.hide(); flashScreen('rgba(255,40,40,0.2)', 140); K.sound('explosion', .7); K.ring(0xff2233, 4); K.bits(aim, [0xff2233, 0xff8a8a, 0xffffff], 40, { size: .13, spread: 1, tall: 1.7, speed: 6, up: 4, gravity: 3, glow: true }); });
    let next = .6;
    return T => { lasers.forEach(m => { m.scale.x = m.scale.y = 1 + Math.sin(T * 60) * .4 + span(T, 1.2, 1.7) * 2; if (T > 1.75) m.visible = false; });
      core.scale.setScalar(T < 1.75 ? span(T, .4, 1.75) * 4 : Math.max(.001, (1 - span(T, 1.75, 2.2)) * 7));
      if (T < 1.75) { const t = span(T, .2, 1.5); mat.color.setRGB(1, Math.max(.05, 1 - t * 1.2), Math.max(.05, 1 - t * 1.2)); K.mesh.position.y = K.base.y + .5 * t; K.mesh.position.x = K.base.x + Math.sin(T * 80) * .06 * t; K.mesh.rotation.z = Math.sin(T * 33) * .12 * t; if (T > next) { next = T + .08; K.bits(aim, 0xff3a3a, 3, { size: .09, speed: 3, up: 2, gravity: 2, life: .5, glow: true }); } } };
  });
  move('fp2_statue', 3000, K => {
    const crystals = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * TAU + Math.random() * .2, r = .75 + (i % 3) * .35, h = .6 + Math.random() * (i % 4 === 0 ? 1.6 : .8); const c = K.cyl(0, .16 + h * .09, h, [0x9fe0ff, 0xcff2ff, 0x6ac4f0][i % 3], K.at(Math.cos(a) * r, h / 2, Math.sin(a) * r), { opacity: .78 }, 5); c.rotation.z = Math.cos(a) * .32; c.rotation.x = -Math.sin(a) * .32; return { c, h, wait: (i % 5) * .07 }; });
    K.paint(0xbfeaff, .96); K.sound('freeze_shatter', .7); K.cue(2.3, () => { K.sound('freeze_shatter', 1); K.hide(); K.bits(K.at(0, 1), [0xbfeaff, 0xffffff], 30, { size: .2, speed: 4, up: 2 }); });
    return T => { crystals.forEach(x => { const t = back(span(T, x.wait, x.wait + .4)) * (1 - span(T, 2.6, 3)); x.c.scale.set(1, Math.max(.001, t), 1); x.c.position.y = K.base.y + x.h * t / 2; });
      const t = out(span(T, 0, .5)); if (T < 2.3) { K.pose(() => poseEmote(K.mesh, 'victory', 0)); K.mesh.position.y = K.base.y + .12 * t; }
      if (Math.random() < .2) K.bits(K.at((Math.random() - .5) * 2, .5 + Math.random() * 1.8, (Math.random() - .5) * 2), 0xffffff, 1, { size: .05, vel: V(0, -.3, 0), gravity: 0, life: .6, glow: true }); };
  });
  move('fp2_book', 2700, K => {
    const book = K.group(K.base); const cover = (c) => { const g = new THREE.Group(); book.add(g); K.part(g, new THREE.BoxGeometry(1.7, .18, 2.2), c, .85, 0, 0); K.part(g, new THREE.BoxGeometry(1.55, .2, 2.06), 0xf2ead8, .8, .17, 0); return g; };
    const under = cover(0x1c2244); under.position.set(-.85, .1, 0); const lid = new THREE.Group(); book.add(lid); lid.position.set(-.85, .3, 0); K.part(lid, new THREE.BoxGeometry(1.7, .2, 2.2), 0x232a55, .85, .1, 0);
    for (const [w, d, z] of [[1.35, .08, -.9], [1.35, .08, .9], [.12, .5, 0], [.9, .1, -.12], [.7, .1, .1]]) K.part(lid, new THREE.BoxGeometry(w, .03, d), 0xffc83a, .85, .215, z, { glow: true });
    K.cue(1.25, () => { K.sound('slam_boom'); K.sound('wood_break', .6); K.burst(0xffd070, 30, K.at(0, .5), [0xffd070, 0xffffff, 0xffc83a]); K.ring(0xffc83a, 3.2); });
    return T => { book.position.y = K.base.y - .5 + .5 * back(span(T, 0, .4)); lid.rotation.z = T < 1 ? 2.3 * out(span(T, .15, .6)) : 2.3 - 2.3 * Math.pow(span(T, 1, 1.25), 2);
      if (T < 1.25) { K.fall(span(T, .35, .85)); K.mesh.position.y = K.base.y + .3 * span(T, .35, .85) + Math.sin(span(T, .35, .85) * Math.PI) * .6; } else K.hide();
      if (T > 2.3) book.scale.setScalar(1 - span(T, 2.3, 2.7)); };
  });
  move('fp2_ko', 3100, K => {
    const GLYPH = ['10001.01110', '10010.10001', '10100.10001', '11000.10001', '10100.10001', '10010.10001', '10001.01110'];     // K . O in squares
    const blocks = []; GLYPH.forEach((row, y) => [...row].forEach((c, x) => { if (c === '1') blocks.push({ m: K.box(.19, .19, .19, 0xff7a1a, K.at((x - 5) * .22, 3.6 - y * .22, -.7), { glow: true }), wait: .35 + x * .045 + Math.random() * .1 }); if (c === '.' && y > 4) blocks.push({ m: K.box(.19, .19, .19, 0xff7a1a, K.at((x - 5) * .22, 3.6 - y * .22, -.7), { glow: true }), wait: .7 }); }));
    blocks.forEach(b => { b.to = b.m.position.clone(); }); const count = K.word('1', '#ffffff', K.at(0, 1.25, .5), 1.3, { size: 130 }); count.visible = false; let shown = 0;
    K.cue(.3, () => K.sound('slam_boom', .7));
    return T => { K.fall(span(T, 0, .45)); blocks.forEach(b => { const t = back(span(T, b.wait, b.wait + .3)); b.m.visible = T > b.wait && T < 2.9; b.m.position.copy(b.to).add(V(0, (1 - t) * 2.5, 0)); b.m.material.color.setHex(Math.floor(T * 7) % 2 ? 0xff7a1a : 0xffd23a); });
      const n = Math.min(10, Math.floor((T - .8) / .19) + 1); if (n > 0 && n !== shown && T < 2.9) { shown = n; count.visible = true; count.userData.redraw(String(n)); K.sound('radar_ping', .4); } count.scale.set(1.3 * (1.35 - ((T - .8) % .19) * 1.6), .4 * (1.35 - ((T - .8) % .19) * 1.6), 1); if (T > 2.85) { count.visible = false; K.hide(); } };
  });
  move('fp2_meteors', 3200, K => {
    const falls = [[-2.4, -1.2, .35, .2], [2.1, -.6, .45, .5], [-1, 1.7, .3, .8], [1.4, 1.5, .4, 1.1], [-1.8, .3, .35, 1.4], [0, -.2, .8, 1.75]].map(([x, z, s, at]) => meteor(K, K.at(x + 4, 10, z - 3), K.at(x, s * .6, z), s, at, .55));
    return (T, dt) => { falls.forEach(f => f(T, dt)); if (T < 2.3) { K.mesh.rotation.z = Math.sin(T * 14) * .2; K.mesh.position.x = K.base.x + Math.sin(T * 9) * .35; K.mesh.position.y = K.base.y + Math.abs(Math.sin(T * 11)) * .3; } else { const f = span(T, 2.3, 3.0); K.mesh.position.copy(K.at(-1.5 * f, Math.sin(f * Math.PI) * 3.5, -3 * f)); K.mesh.rotation.x -= 10 * dt; } };
  });
  move('fp2_zoom', 2600, K => {
    const frame = K.sprite(384, 384, (g, w, h) => { g.strokeStyle = '#fff'; g.lineWidth = 14; for (const [x, y, dx, dy] of [[20, 20, 1, 1], [364, 20, -1, 1], [20, 364, 1, -1], [364, 364, -1, -1]]) { g.beginPath(); g.moveTo(x + dx * 80, y); g.lineTo(x, y); g.lineTo(x, y + dy * 80); g.stroke(); } }, K.at(0, 1.7, .9), 5);
    const bang = K.word('!!', '#ffffff', K.at(1.15, 2.5, .3), 1.5, { size: 150 }); bang.visible = false;
    const rays = Array.from({ length: 22 }, (_, i) => { const a = i / 22 * TAU; const m = K.beam(K.at(Math.cos(a) * 1.7, 1.7 + Math.sin(a) * 1.7, -.5), K.at(Math.cos(a) * 3.6, 1.7 + Math.sin(a) * 3.6, -.5), .04, 0xffffff); m.visible = false; return m; });
    K.paint(0xd8d8d8); [.55, .8, 1.05].forEach((at, i) => K.cue(at, () => { K.sound('hm_head', 1); frame.userData.step = i + 1; })); K.cue(1.05, () => { bang.visible = true; flicker(rays, true); flashScreen('rgba(255,255,255,0.2)', 100); }); K.cue(2.2, () => { K.hide(); bang.visible = frame.visible = false; flicker(rays, false); K.burst(0xffffff, 24, K.at(0, 1.6)); K.sound('replay_thump'); });
    return T => { const s = frame.userData.step || 0, size = [5, 3.6, 2.6, 1.8][s]; frame.scale.set(size, size, 1); const head = K.mesh._rig?.head; const grow = 1 + s * .45;
      K.pose(() => { if (!head) return; if (!K.head) K.head = head.scale.clone(); head.scale.copy(K.head).multiplyScalar(grow); }); if (T < 2.2) { K.mesh.rotation.x = -.28 * s / 3; K.mesh.rotation.z = .2 * s / 3 + (s === 3 ? Math.sin(T * 60) * .03 : 0); K.mesh.position.y = K.base.y + s * .07; } else if (head && K.head) head.scale.copy(K.head);
      bang.position.copy(K.at(1.15, 2.5 + Math.sin(T * 20) * .06, .3)); };
  });
  move('fp2_toss', 3000, K => {
    const left = K.at(-2.6, 1.4), right = K.at(2.6, 1.4);
    const gates = [left, right].map((p, i) => { const parts = [K.hoop(1.15, .15, i ? 0x9a55ff : 0xcc55ff, p, { glow: true }), K.hoop(.88, .05, 0xff9af0, p, { glow: true }), K.mesh3(new THREE.CircleGeometry(1.05, 30), 0x160428, p, { glow: true, opacity: .75, side: THREE.DoubleSide })]; parts.forEach(m => { m.rotation.y = K.yaw + Math.PI / 2; }); return parts; });
    K.sound('blink'); [.9, 1.35, 1.75, 2.1, 2.4].forEach(at => K.cue(at, () => { K.sound('blink', .6); K.burst(0xcc55ff, 8, right); })); K.cue(2.65, () => { K.hide(); K.burst(0x9a55ff, 22, right); });
    let next = .5;
    return (T, dt) => { const open = back(span(T, 0, .35)) * (1 - span(T, 2.7, 3)); gates.forEach((g, i) => { g.forEach(m => m.scale.setScalar(Math.max(.001, open))); g[0].rotation.z += (i ? -3 : 3) * dt; g[1].rotation.z -= (i ? -5 : 5) * dt; });
      if (T < 2.65) { const into = span(T, .35, .9), laps = T < .9 ? 0 : ((T - .9) / Math.max(.18, .45 - (T - .9) * .16)) % 1;
        if (T < .9) K.mesh.position.lerpVectors(K.base, right.clone().setY(right.y - .5), into * into); else K.mesh.position.lerpVectors(left, right, laps).setY(left.y - .5 + Math.sin(laps * Math.PI) * .4);
        K.mesh.rotation.z = -1.55 * span(T, .35, .8); K.mesh.rotation.x += 9 * dt * (T > .9 ? 1 : 0); if (T > next && T > .8) { next = T + .05; K.bits(K.mesh.position.clone().add(V(0, .5, 0)), [0xcc55ff, 0x9ad0ff], 2, { size: .1, vel: K.right.clone().multiplyScalar(-2), gravity: 0, life: .3, glow: true }); } } };
  });
  move('fp2_gold', 3300, K => {
    const plinth = K.group(K.at(0, -1)); K.part(plinth, new THREE.CylinderGeometry(1, 1.15, .22, 24), 0xd9a21a, 0, .11, 0); K.part(plinth, new THREE.CylinderGeometry(.75, .85, .35, 24), 0xffc82a, 0, .39, 0);
    const leaves = [-1, 1].flatMap(s => Array.from({ length: 9 }, (_, i) => { const a = -1.25 + i * .27, l = K.cyl(0, .12, .42, 0xffd84a, K.at(s * Math.cos(a) * 1.4, 1.5 + Math.sin(a) * 1.25, -.25), { glow: true }, 6); l.rotation.z = s * (a - .5); return { l, k: i }; }));
    const shaft = K.cyl(.3, 1.4, 6, 0xffe9a0, K.at(0, 3.4, -.1), { glow: true, opacity: .16 });
    const gold = K.owned = new THREE.MeshPhongMaterial({ color: 0xffc21e, emissive: 0x6a4600, specular: 0xfff2b0, shininess: 80, flatShading: true }); K.cue(.45, () => { _finisherSwap(K.mesh, gold); K.sound('heal'); K.burst(0xffd23a, 24); });
    K.cue(2.85, () => { K.burst(0xffd23a, 30, K.at(0, 1.4), [0xffd23a, 0xfff2b0, 0xd9a21a]); K.sound('confetti_blast', .5); });
    return T => { plinth.position.y = K.base.y - 1 + back(span(T, .4, 1)) ; K.mesh.position.y = K.base.y + .56 * out(span(T, .4, 1)); K.pose(() => poseEmote(K.mesh, 'victory', 0));
      leaves.forEach(x => x.l.scale.setScalar(Math.max(.001, back(span(T, .8 + x.k * .07, 1.1 + x.k * .07)) * (1 - span(T, 2.85, 3.2))))); shaft.visible = T > .5 && T < 2.9; if (Math.random() < .25) K.bits(K.at((Math.random() - .5) * 1.4, .5 + Math.random() * 1.9, .35), 0xffffff, 1, { size: .06, vel: V(0, .1, 0), gravity: 0, life: .35, glow: true });
      if (T > 2.9) { const k = 1 - span(T, 2.9, 3.2); K.size(k); plinth.scale.setScalar(Math.max(.001, k)); } };
  });
  move('fp2_erased', 3000, K => {
    const lines = Array.from({ length: 26 }, () => ({ m: K.box(1, .04, .04, pick([0xffffff, 0xd8d8d8, 0x8a8a8a]), K.base, { glow: true }), y: Math.random() * 2, p: Math.random() }));
    const eraser = K.box(2.2, .1, .9, 0xffffff, K.at(0, 2.1), { glow: true, opacity: .9 }); eraser.visible = false;
    const mat = K.paint(0xffffff); K.sound('replay_whoosh'); K.cue(.6, () => { eraser.visible = true; K.sound('emp_zap'); }); K.cue(2.35, () => { eraser.visible = false; K.hide(); flashScreen('rgba(255,255,255,0.3)', 160); K.sound('silent_kill'); });
    return T => { const t = span(T, .6, 2.35), heavy = span(T, 0, .6) + t; lines.forEach(l => { const jump = Math.sin(T * 40 + l.p * 20); l.m.position.copy(K.at(jump * .7 * heavy * .6, l.y * (1 - t * .6))); l.m.scale.x = .3 + Math.abs(Math.sin(T * 23 + l.p * 9)) * 2; l.m.visible = T < 2.45 && Math.sin(T * 31 + l.p * 40) > .1; });
      eraser.position.y = K.base.y + 2 * (1 - t) + .05; mat.color.setHex(Math.floor(T * 18) % 2 ? 0xffffff : 0x777777);
      if (T < 2.35) { K.size(1 + (Math.random() < .3 ? .5 : 0) * heavy * .5, Math.max(.001, 1 - t), 1); K.mesh.position.x = K.base.x + (Math.random() - .5) * .25 * heavy; } };
  });

  // joints a move drives are set after the game's own animation, so it does not stand the body up again
  const baseAnimate = animateCharacters;
  animateCharacters = function (dt) {
    const r = baseAnimate.apply(this, arguments);
    for (const [mesh, fn] of posing) if (mesh.visible) { try { fn(); } catch (e) { posing.delete(mesh); } }
    return r;
  };

  // ── on the list of finishers, owned with their pack ──
  const owns = id => { const pack = CAT.packOf(id); return !pack || ownsSkin(pack.id); };
  for (const pack of CAT.PACKS) for (const [id, name, rarity, title, color, desc] of pack.list) { FINISHERS.push({ id, name, title, color, desc, extra: true, pack: pack.id, rarity }); FINISHER_IDS.push(id); }
  try { const saved = localStorage.getItem('pvp_finisher'); if (CAT.ids.includes(saved)) myFinisher = saved; } catch (e) {}     // (the server checks it is owned)
  const baseSet = setMyFinisher;
  setMyFinisher = function (id) { if (!owns(id)) return; return baseSet.apply(this, arguments); };
  const baseChoice = finisherChoiceOf;
  finisherChoiceOf = function (killerId) { const v = baseChoice.apply(this, arguments); return v && killerId === myId && !owns(v) ? null : v; };
  const label = f => `${f.name} · ${f.rarity.toUpperCase()}${owns(f.id) ? '' : ' 🔒'}`;
  const baseSkins = openSkinsPanel;
  openSkinsPanel = function () {
    const r = baseSkins.apply(this, arguments), select = document.getElementById('finisher-select');
    if (select && !select.dataset.packs) {
      select.dataset.packs = '1';
      for (const pack of CAT.PACKS) {
        const group = document.createElement('optgroup'); group.label = pack.name + (ownsSkin(pack.id) ? '' : ' (locked)');
        for (const [id] of pack.list) { const o = select.querySelector(`option[value="${id}"]`); if (o) { o.textContent = label(FINISHERS.find(f => f.id === id)); group.appendChild(o); } }
        select.appendChild(group);
      }
      select.addEventListener('change', () => {
        const pack = CAT.packOf(select.value), desc = document.getElementById('finisher-desc');
        if (pack && desc && !owns(select.value)) desc.textContent = `${FINISHERS.find(f => f.id === select.value).desc} Locked: buy ${pack.name} in the shop (Bundles) to equip it. PREVIEW works.`;
      });
    }
    return r;
  };
  async function buyFinisherPack(packId) {
    const pack = CAT.PACKS.find(p => p.id === packId);
    if (!currentUser) { alert('Log in first.'); return false; }
    if (!pack || ownsSkin(pack.id)) return false;
    if ((currentUser.credits ?? 0) < pack.price) { alert(`Not enough donuts.\nThe pack costs ${money(pack.price)} · You have ${currentUser.credits ?? 0}`); return false; }
    if (!await uiConfirm(`Unlock ${pack.name} for ${money(pack.price)}?\n\n24 finishers to equip in Skins → Finisher.`)) return false;
    const r = await authRequest('/shop/finisher-pack', { username: currentUser.username, password: currentUser.password, packId });
    if (!r || r.error) { alert('❌ ' + (r?.error || 'shop error')); return false; }
    currentUser.skinInventory = r.skinInventory || currentUser.skinInventory; currentUser.credits = r.credits ?? currentUser.credits;
    updateUserInfoBar(); alert(`Unlocked ${pack.name}. Equip one in Skins → Finisher.`);
    return true;
  }
  const TINT = { rare: '#55b8ff', epic: '#c479ff', legendary: '#ffc83a' };
  const baseBundles = renderShopBundles;
  renderShopBundles = function (body) {
    const r = baseBundles.apply(this, arguments);
    for (const pack of [...CAT.PACKS].reverse()) {
      const card = document.createElement('div'); card.className = 'shop-bundle'; card.dataset.finisherPack = pack.id;
      const count = k => pack.list.filter(f => f[2] === k).length;
      card.innerHTML = `<h3>Finisher Pack: ${pack.name}</h3><p class="catalog-status">24 ELIMINATION EFFECTS · ${count('rare')} RARE · ${count('epic')} EPIC · ${count('legendary')} LEGENDARY</p>`
        + `<div class="bundle-contents">${pack.list.map(f => `<button type="button" data-finisher-try="${f[0]}" style="border-color:${TINT[f[2]]}" title="${f[5]}">${f[1]}</button>`).join('')}</div>`
        + `<p class="catalog-status">Tap one to preview it when you are in the game.</p>`
        + (ownsSkin(pack.id) ? '<div class="catalog-status">OWNED</div>' : `<button class="shop-buy-bundle">UNLOCK / ${catalogPrice(pack.price)}</button>`);
      card.querySelector('.shop-buy-bundle')?.addEventListener('click', async () => { if (await buyFinisherPack(pack.id)) renderShop(); });
      card.querySelectorAll('[data-finisher-try]').forEach(b => b.addEventListener('click', () => {
        if (!gameStarted) { alert('Previews play on a dummy in front of you once you are in the game.'); return; }
        const screen = document.getElementById('shop-screen'); if (screen) screen.style.display = 'none';
        previewFinisher(b.dataset.finisherTry);
      }));
      body.prepend(card);
    }
    return r;
  };
  window.PVP_FINISHER_SHOP = { buy: buyFinisherPack, owns };
})();
