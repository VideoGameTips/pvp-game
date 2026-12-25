// ── The Antimatter Bomb ──────────────────────────────────────────────────────────────────────────────────────
// You put it down and walk away. What you hold then is its keypad: E (or a click, or the button on a phone) opens it, and X283K sets it off. For three seconds it falls in on itself: the day goes out, and dust,
// air, grass and people are dragged towards a black hole. Then nothing is left within 35 metres, whoever put it there neither; a pillar of light stands in the sky, a shock wave runs out to 110 metres, and
// northern lights burn over it for a quarter of a minute. Whom it kills, throws and hurts: BIG_BOMBS in game/fire-and-water.js, together with the Tactical Nuke. Here are the pad and what is seen.
//   PVP_ANTIMATTER.pad(), .close()     opens and closes the pad     .typed   how much of the code stands on it     .key(e)   true: the pad took that key
//   PVP_ANTIMATTER.collapse(o, secs)   the last seconds of it, at o.x, o.z
//   PVP_ANTIMATTER.boom(x, z, ground)  the explosion (false: this computer is not to draw any)
window.PVP_ANTIMATTER = (() => {
  'use strict';
  const CODE = 'X283K', KEYS = [...'1234567890AKXZ', '⌫'], ITEM = SUPPORT_ITEMS.find(s => s.id === 'antimatter_bomb');
  const P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0], { smoothstep: ease, clamp } = THREE.MathUtils, land = (x, z) => eyeOnLand(x, z) - PLAYER_EYE_HEIGHT;

  // ── The pad ──
  let el = null, typed = '', deaf = 0;                                       // deaf: until then it says yes or no, and takes no key
  function pad() {
    if (el) return;
    if (!myAntimatter()) { showAnnouncement('PUT THE BOMB DOWN FIRST', 'Then walk away and enter the code', '#ffcc66', 1600); return; }
    typed = ''; deaf = 0; el = document.createElement('section'); el.id = 'antimatter-pad';
    el.innerHTML = `<header><b>Antimatter Bomb</b><button data-key="Escape" aria-label="Close">×</button></header><output>${'<i></i>'.repeat(CODE.length)}</output><p></p><div>${KEYS.map(k => `<button data-key="${k}">${k}</button>`).join('')}</div><small>Code: ${CODE}</small>`;
    const touched = e => { const key = e.target.closest('[data-key]')?.dataset.key; e.stopPropagation(); if (key) { e.preventDefault(); press(key); } };
    el.addEventListener('touchstart', touched, { passive: false }); el.addEventListener('click', touched);
    document.body.appendChild(el); show(); playSoundEvent('pad_key', { volume: 1, minGap: 0 });
  }
  function close() { el?.remove(); el = null; typed = ''; }
  const show = () => el.querySelectorAll('i').forEach((box, i) => { box.textContent = typed[i] || ''; });
  function press(key) {
    if (!el) return; if (key === 'Escape') { close(); return; } if (performance.now() < deaf) return;
    typed = key === '⌫' ? typed.slice(0, -1) : typed + key; show(); playSoundEvent('pad_key', { volume: 1, minGap: 0 });
    if (typed.length < CODE.length) return;
    const pad_ = el, right = typed === CODE; deaf = performance.now() + 750; el.classList.add(right ? 'yes' : 'no'); playSoundEvent(right ? 'pad_yes' : 'pad_no', { volume: 1, minGap: 0 });
    if (right) letGo();
    setTimeout(() => { if (el !== pad_) return; if (right) close(); else { typed = ''; el.classList.remove('no'); show(); } }, 750);
  }
  // From here on it cannot be stopped. Everybody in the match is told.
  function letGo() {
    const d = myAntimatter(); if (!d) return;
    const { x, z } = d, delay = ITEM.nukeDelay;
    warnTacNuke(x, z, delay, ITEM.damage, myId, ITEM.id); socket.emit('tacNuke', { x, z, delay, weapon: ITEM.id });
  }
  // A key of the keyboard, before the game sees it. Walking goes on; letters and numbers are for the pad.
  function key(e) {
    if (!el || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return false;
    const c = /^[a-z0-9]$/i.test(e.key) ? e.key.toUpperCase() : /^(Digit|Numpad|Key)[A-Z0-9]$/.test(e.code) ? e.code.slice(-1) : { Backspace: '⌫', Escape: 'Escape' }[e.key];
    if (!c || !CODE.includes(c) && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) return false;
    e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) press(e.code === 'KeyE' ? 'Escape' : c); return true;
  }
  eachFrame('antimatter-pad', () => {
    if (!el) return;
    const d = myAntimatter(); if (isDead || activeSlot !== 'support' || heldItem() !== ITEM || !d && !el.classList.contains('yes') || !isTouchUI() && !pointerLocked) { close(); return; }
    if (!d) return;
    const far = Math.round(Math.hypot(camera.position.x - d.x, camera.position.z - d.z)), near = far <= ITEM.nukeRadius, say = I18N.t(near ? '{n} m away · TOO CLOSE' : '{n} m away · safe', { n: far }), line = el.querySelector('p');
    if (line.textContent !== say) line.textContent = say; el.classList.toggle('near', near);
  });

  // ── What it is painted with ──
  const paint = (uniforms, vertexShader, fragmentShader, more = {}) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, left: { value: 1 }, ...uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, ...more });
  const thing = (geometry, material, order = 5) => { const m = new THREE.Mesh(geometry, material); m.name = 'antimatter'; m.frustumCulled = false; m.renderOrder = order; m.raycast = () => {}; return m; };
  const FLAT = 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', { NOISE } = PVP_BLAST;
  const VIOLET = { dyes: [0x9b74ff, 0xffffff, 0x6b6180, 4], soot: [0x26222e, 0xc6c0d2], flash: 0xf3ecff, glow: 0x7d4dff, lit: 0xa98bff, sparks: [0xffffff, 0xcdb8ff, 0x8f6bff], ember: 0xb890ff, smoke: 0x37313f };

  // ── Three seconds ──
  // A hole in the light: black, with a burning rim, and everything behind it is seen bent round it (not on phones, there it is only dark round it). A disc of what falls in turns about it.
  const hole = () => thing(new THREE.PlaneGeometry(12, 12), paint({ seen: { value: null }, wide: { value: new THREE.Vector2() }, lens: { value: 0 }, over: { value: 0 } }, 'varying vec2 q;varying float high;uniform float over;void main(){q=position.xy;vec4 at=modelMatrix*vec4(position,1.);high=over+position.y*length(modelMatrix[1].xyz);gl_Position=projectionMatrix*viewMatrix*at;}',
    `uniform sampler2D seen;uniform vec2 wide;uniform float lens,left;varying vec2 q;varying float high;
     void main(){float r=length(q);vec2 way=q/max(r,.001);float rim=exp(-pow((r-1.1)/.075,2.))*1.5+exp(-pow((r-1.2)/.3,2.))*.35,black=1.-smoothstep(.98,1.03,r),off=pow(max(0.,1.-r/6.),2.);vec3 c;float a;
       if(lens>0.){float px=1./max(length(vec2(dFdx(q.x),dFdy(q.x))),1e-5),bend=1.9/max(r,.6)*off*smoothstep(.2,3.,high);c=texture2D(seen,(gl_FragCoord.xy-way*bend*px)/wide).rgb*(1.-.5*off*left);a=smoothstep(6.,5.6,r);}else{c=vec3(0.);a=.7*off*left;}
       c=mix(c,vec3(0.),black);a=max(a,black);c+=vec3(.83,.72,1.)*rim;a=max(a,min(1.,rim));gl_FragColor=vec4(c,a);}`, { blending: THREE.NormalBlending }), 6);
  const disc = () => thing(new THREE.RingGeometry(1.25, 5.2, 80, 1), paint({}, FLAT, `uniform float t,left;varying vec2 q;${NOISE}
     void main(){float r=length(q),a=atan(q.y,q.x)-t*7./r;float f=some(vec3(cos(a)*3.,sin(a)*3.,r*2.6))*.65+some(vec3(cos(a)*9.,sin(a)*9.,r*7.))*.35,out_=smoothstep(5.2,2.2,r)*smoothstep(1.25,1.5,r);
       gl_FragColor=vec4(mix(vec3(.45,.2,1.),vec3(.95,.93,1.),smoothstep(3.4,1.3,r))*pow(f,1.7)*3.4*out_*left,1.);}`), 7);
  function collapse(o, secs) {
    const y = land(o.x, o.z), at = P(o.x, y + 1, o.z), h = hole(), d = disc(), u = h.material.uniforms, corner = new THREE.Vector2(), ends = secs - .06, strong = t => ease(t, .1, 2.2) * (1 - ease(t, ends - .1, ends)); let copy = null, next = 0, spark = 0; inMatch(500, brace);
    playSoundEvent('antimatter_fall', { volume: 1, minGap: 0 }); d.rotation.set(-1.25, .22, 0);
    PVP_BLAST.glare(o.x, y, o.z, { hot: 0xb9a0ff, fire: 0x8a5cff, night: 0x04020a, strong, power: () => .5, dark: t => ease(t, 0, 2.2), lasts: secs });
    h.onBeforeRender = r => { if (isTouchUI() || r.getRenderTarget()) { u.lens.value = 0; return; } const size = u.wide.value; r.getDrawingBufferSize(size);
      if (copy?.image.width !== size.x || copy.image.height !== size.y) { copy?.dispose(); u.seen.value = copy = new THREE.FramebufferTexture(size.x, size.y); copy.minFilter = copy.magFilter = THREE.LinearFilter; } r.copyFramebufferToTexture(corner, copy); u.lens.value = 1; };
    playFor(secs * 1000, (p, t, dt) => {
      const k = strong(t), big = 4.4 * ease(t, .1, 2.1) * (1 - ease(t, ends - .4, ends)) * (1 + .035 * Math.sin(t * 31)), high = .5 + 10.5 * ease(t, .2, 1.9); at.y = y + high; u.over.value = high;
      h.position.copy(at); h.quaternion.copy(camera.quaternion); h.scale.setScalar(Math.max(.001, big)); d.position.copy(at); d.scale.setScalar(Math.max(.001, big)); d.material.uniforms.t.value = t * (1 + t); u.left.value = d.material.uniforms.left.value = k;
      if (t > .8) DEPLOYED.filter(b => b.item === ITEM && b.ownerId === o.ownerId).forEach(takeAway);      // (the bottle goes first)
      PVP_BLAST.gust.set(o.x, o.z, 62, -.9 * k); drag(o, k, dt); _slamShakeT = Math.max(_slamShakeT, .12); _slamShakeAmp = .0045 * k * clamp(1.3 - camera.position.distanceTo(at) / 90, .15, 1);
      for (next += dt * (30 + 90 * k) * (isTouchUI() ? .5 : 1); next > 1; next--) { const a = rnd(0, 6.283), r = rnd(9, 46), from = P(o.x + Math.cos(a) * r, 0, o.z + Math.sin(a) * r), life = rnd(.45, .85); from.y = land(from.x, from.z) + rnd(.1, 5); const v = P(at.x, at.y, at.z).sub(from).divideScalar(life);
        if (Math.random() < .55) PVP_SPECKS.add('chip', { at: from, v, size: [.05, .05, .3], streak: .022, color: one(VIOLET.sparks), life, glow: true, hold: .8 }); else PVP_SPECKS.add('puff', { at: from, v, size: rnd(.5, 1.3), grow: .25, life, color: 0x8d8170, alpha: .4, hold: .5 }); }
      if (t > .7 && t < ends - .3 && (spark -= dt) < 0) { spark = rnd(.09, .24); const a = rnd(0, 6.283), r = rnd(4, 17); bolt(at.clone(), P(o.x + Math.cos(a) * r, land(o.x + Math.cos(a) * r, o.z + Math.sin(a) * r), o.z + Math.sin(a) * r)); }
    }, h, d).then(() => { copy?.dispose(); if (PVP_BLAST.gust.w < 0) PVP_BLAST.gust.w = 0; });
  }
  // Towards it. Farther out you can still run away from it, close to it you cannot. (You move only yourself; the bots are moved wherever they are played.)
  function drag(o, k, dt) {
    const pull = (x, z) => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || 1, f = clamp(1 - d / 60, 0, 1); return f && d > 1 ? [dx / d, dz / d, f] : null; }, me = !isDead && !pilotedVehicle && pull(camera.position.x, camera.position.z);
    if (me) { const [x, z, f] = me, most = Math.max(Math.hypot(_extVel.x, _extVel.z), (2 + 13 * f * f) * k); _extVel.x += x * (10 + 50 * f) * k * dt; _extVel.z += z * (10 + 50 * f) * k * dt; const v = Math.hypot(_extVel.x, _extVel.z); if (v > most) { _extVel.x *= most / v; _extVel.z *= most / v; } }
    for (const bot of gameBots) { const b = !bot.dead && !bot._driving && pull(bot.x, bot.z); if (!b) continue; const v = (3 + 15 * b[2] ** 2) * k; bot.kbVX = b[0] * v; bot.kbVZ = b[1] * v; }
  }
  // A stroke of lightning, as thick as an arm. (The Volt Arc's, eight times as large: beams.js)
  function bolt(from, to) {
    const n = 5, path = Array.from({ length: n + 1 }, (_, i) => from.clone().lerp(to, i / n).add(i % n ? P(rnd(-1, 1), rnd(-.6, .6), rnd(-1, 1)) : P(0, 0, 0)).divideScalar(8));
    voltBolt([path], 110); const { beam } = _VOLT.bolts[_VOLT.bolts.length - 1]; beam.group.scale.setScalar(8); beam.glow.color.setHex(0x9a6bff);
    PVP_SPECKS.add('puff', { at: to, size: 1.3, life: .16, color: 0xcdb8ff, glow: true });
  }

  // ── Annihilation ──
  // Cracks in the ground that still glow, from the middle outwards. Drawn once.
  let cracks = null;
  const crackPicture = () => cracks ||= paintedTexture(512, 512, g => {
    g.lineCap = 'round'; const line = (x, y, a, long, wide) => { while (long > 0 && wide > .5) { const s = 9 + Math.random() * 12, nx = x + Math.cos(a) * s, ny = y + Math.sin(a) * s; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); for (const [ink, w] of [['rgba(122,60,255,.16)', wide * 5], ['rgba(140,84,255,.3)', wide * 2.4], [wide > 2 ? '#f1e8ff' : '#b78cff', wide]]) { g.strokeStyle = ink; g.lineWidth = w; g.stroke(); }
      if (Math.random() < .2) line(nx, ny, a + (Math.random() < .5 ? .8 : -.8), long * .45, wide * .6); x = nx; y = ny; long -= s; wide *= .955; a += (Math.random() - .5) * .75; } };
    for (let i = 0; i < 17; i++) line(256, 256, i / 17 * 6.283 + Math.random() * .3, 130 + Math.random() * 105, 5.5);
  });
  // what the explosion is made of (boom says what becomes of it)
  const theBall = () => thing(new THREE.SphereGeometry(1, 72, 48), paint({ gone: { value: 0 } }, 'varying vec3 n,p,w;uniform float t;void main(){w=position;vec4 a=modelViewMatrix*vec4(position*(1.+.014*sin(w.x*9.+t*8.)*sin(w.y*11.-t*6.)),1.);n=normalMatrix*normal;p=a.xyz;gl_Position=projectionMatrix*a;}',
      `uniform float t,gone;varying vec3 n,p,w;${NOISE}void main(){float f=.5*some(w*4.+t)+.3*some(w*10.-t*1.5)+.2*some(w*24.);if(f<gone)discard;float rim=1.-abs(dot(normalize(n),normalize(p))),edge=gone>.01?smoothstep(gone+.13,gone,f):0.;
       gl_FragColor=vec4(mix(mix(vec3(1.),vec3(.6,.42,1.),rim*rim)*(.86+.4*f),vec3(.5,.35,1.)*1.7,edge),1.);}`, { blending: THREE.NormalBlending }), 5);
  const aPillar = (color, tight) => thing(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, .5, 0), paint({ color: { value: color }, tight: { value: tight } }, 'varying vec3 n,p;varying vec2 at;void main(){vec4 a=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=a.xyz;at=uv;gl_Position=projectionMatrix*a;}',
        `uniform float t,left,tight;uniform vec3 color;varying vec3 n,p;varying vec2 at;${NOISE}void main(){float f=pow(abs(dot(normalize(n),normalize(p))),tight)*(.6+.65*some(vec3(at.x*16.,at.y*26.-t*9.,0.)))*(1.-smoothstep(.5,1.,at.y));gl_FragColor=vec4(color*f*left,1.);}`, { side: THREE.FrontSide }), 6);
  const theRing = () => thing(new THREE.RingGeometry(.3, 1, 128, 1), paint({}, FLAT, `uniform float t,left;varying vec2 q;${NOISE}void main(){float r=length(q),a=atan(q.y,q.x);float edge=smoothstep(.9,.985,r)*(1.-smoothstep(.985,1.,r)),veil=pow(r,6.)*.4*some(vec3(cos(a)*14.,sin(a)*14.,r*9.-t*6.));gl_FragColor=vec4((vec3(.95,.92,1.)*edge*1.5+vec3(.5,.35,1.)*veil)*left,1.);}`), 6);
  const aVeil = (g, own) => thing(g, paint({ own: { value: own } }, 'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `uniform float t,left,own;varying vec2 at;${NOISE}
        void main(){float ray=some(vec3(at.x*46.+sin(t*.5+at.x*9.)*1.6,t*.4,own));ray=ray*ray*1.7*(.4+.7*some(vec3(at.x*7.-t*.25,own,t*.2)));float a=smoothstep(0.,.05,at.y)*pow(1.-at.y,1.6)*ray*left*smoothstep(0.,.14,at.x)*(1.-smoothstep(.86,1.,at.x));
        gl_FragColor=vec4(mix(vec3(.3,1.,.6),vec3(.62,.3,1.),smoothstep(.03,.6,at.y))*a*1.25,1.);}`), 2);
  let known = null;                                                         // made soon after this file is here: the graphics card is to know their paint before the bang
  function brace() { if (known) return; known = new THREE.Group(); known.add(theBall(), aPillar([1, 1, 1], 2), theRing(), aVeil(new THREE.PlaneGeometry(1, 1), 0)); renderer.compile(known, camera, scene); crackPicture(); }
  setTimeout(() => (window.requestIdleCallback || (go => go()))(brace), 1200);
  function boom(x, z, ground) {
    if (window.PVP_BATTLE_SIM?.lowEffects) return false;
    const y = ground(x, z), R = ITEM.nukeRadius, add = PVP_SPECKS.add, few = isTouchUI() ? .5 : 1, burns = t => t < .8 ? 1 : Math.max(0, 1 - (t - .8) / 3.6) ** 1.5;
    // the same rolling cloud as the nuke's, half as large again and violet, its light, and evening for a quarter of a minute
    PVP_BLAST.nuke(x, z, ground, { size: 1.45, speed: BIG_BOMBS[ITEM.id].speed, has: VIOLET, light: { hot: 0xffffff, fire: 0x9a78ff, night: 0x0a0618, strong: burns, power: t => .3 + 9 * burns(t), dark: t => Math.max(burns(t), .66 * (1 - ease(t, 10, 15))), lasts: 15 } });
    // a ball of nothing but light, as large as what it takes away. It goes out in holes
    const ball = theBall();
    ball.position.set(x, y + 1, z); playFor(2300, (p, t) => { const u = ball.material.uniforms; u.t.value = t; u.gone.value = ease(t, .8, 2.1) * .95; ball.scale.setScalar(R * (1 - Math.exp(-t * 9)) * (1 + .05 * t)); }, ball);
    // a pillar of it up into the sky: a white one in a violet one
    for (const [wide, tight, color, much] of [[5.2, 2.2, [1, .97, 1], 1.25], [15, 3.4, [.55, .32, 1], .75]]) {
      const pillar = aPillar(color, tight);
      pillar.position.set(x, y, z); playFor(5200, (p, t) => { const u = pillar.material.uniforms, w = wide * ease(t, 0, .14) * (1 - .85 * ease(t, 1.4, 5.2)); u.t.value = t; u.left.value = much * (1 - ease(t, 2, 5.2)); pillar.scale.set(w, 420, w); }, pillar);
    }
    // a ring of light, flat, out to two hundred metres
    const ring = theRing();
    ring.rotation.set(-1.53, .03, 0); ring.position.set(x, y + 5, z); playFor(2300, (p, t) => { ring.scale.setScalar(10 + 88 * t); ring.material.uniforms.t.value = t; ring.material.uniforms.left.value = (1 - p) ** 1.4; }, ring);
    // what is left of the ground: it glows, and pieces of it float up as if nothing weighed anything any more
    const glow = PVP_BLAST.carpet(x, z, R, crackPicture(), 0xffffff, true); playFor(26000, (p, t) => { glow.material.opacity = ease(t, 1, 2) * (1 - ease(t, 9, 26)); }, glow);
    inMatch(1150, () => { for (let i = 0; i < 74 * few; i++) { const a = rnd(0, 6.283), r = R * Math.sqrt(Math.random()), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = rnd(.12, .75) * rnd(.6, 1); add('chip', { at: P(px, ground(px, pz) + .1, pz), v: P(rnd(-.4, .4), rnd(1, 5.5), rnd(-.4, .4)), size: [s, s * rnd(.5, 1), s * rnd(.6, 1.2)], color: one([0x3b3542, 0x565063, 0x2a2631]), life: rnd(4.5, 8), hold: .8, fall: -.5, spin: rnd(.4, 1.6) }); } });
    let next = 0; playFor(12000, (p, t, dt) => { if (t < 1.1) return; for (next += dt * 34 * few * (1 - p); next > 1; next--) { const a = rnd(0, 6.283), r = R * Math.sqrt(Math.random()), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; add('puff', { at: P(px, ground(px, pz) + .2, pz), v: P(rnd(-.3, .3), rnd(1.5, 5), rnd(-.3, .3)), size: rnd(.05, .16), life: rnd(2, 4.5), color: one(VIOLET.sparks), glow: true, hold: .5 }); } });
    // northern lights, on the side of the sky where it happened
    const sky = Object.assign(new THREE.Group(), { name: 'antimatter' }), to = Math.atan2(z - camera.position.z, x - camera.position.x), veils = [0, 1, 2].map(i => {
      const g = new THREE.PlaneGeometry(1, 1, 90, 1), v = g.attributes.position; for (let j = 0; j < v.count; j++) { const s = v.getX(j), a = to + s * 2.3 + (i - 1) * .2, r = 118 + i * 14 + 11 * Math.sin(s * 11 + i * 2); v.setXYZ(j, Math.cos(a) * r, 34 + i * 10 + 7 * Math.sin(s * 7 + i) + (v.getY(j) + .5) * (58 + 9 * Math.sin(s * 5 + i)), Math.sin(a) * r); }
      const m = aVeil(g, i * 7.3); sky.add(m); return m; });
    playFor(17500, (p, t) => { sky.position.copy(camera.position); for (const m of veils) { m.material.uniforms.t.value = t; m.material.uniforms.left.value = ease(t, 1.4, 4.2) * (1 - ease(t, 12, 17.5)); } }, sky);
    return true;
  }
  return { pad, close, key, collapse, boom, get typed() { return typed.length; } };
})();
