// ── What an explosion looks like ─────────────────────────────────────────────────────────────────
// A white flash, a ball of burning gas that rolls up, cools and turns into black smoke, sparks, bits with smoke behind them, dust along the ground, and a
// burnt place that stays a while. The ball is a simulated one: 36 pictures of it (blast-frames.webp, tools/make-blast.py), several of them inside each other,
// all explosions together in one draw. Everything else are specks (specks.js). Only looks: what it does is in spawnExplosion (game/grenades.js).
// A skin with a burst of its own (BOOM_THEMES) has the same gas in its colours: fire, core (where it is hottest), smoke. mushroom: it climbs, and pulls a stem up
// behind it. splash: it is water.
//   PVP_BLAST.burst(at, size, floor, skin)   size 1: a grenade, some seven metres across. floor: the height of the ground under it. False: the pictures are not here (yet)
//   PVP_BLAST.nuke(x, z, ground)             the Tactical Nuke's cloud, forty metres high. ground(x, z): how high the land is there
//   PVP_BLAST.tick(dt)   PVP_BLAST.clear()
window.PVP_BLAST = (() => {
  'use strict';
  const PLENTY = 64, MOST = PLENTY + 420, FRAMES = 36, live = [], trails = [], later = [], P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0];
  const FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2), sky = P(0, 0, 0);
  let picture = null, here = false, mesh = null, leaf = null, look = null, dye = null, epoch = 0, first = 3;      // first: drawn empty a few times, so that the graphics card has met it before the first bang
  function fetchPicture() {
    if (picture || typeof Image !== 'function') return;
    picture = new THREE.TextureLoader().load('blast-frames.webp', () => { here = true; if (typeof renderer !== 'undefined') { make(); renderer.initTexture?.(picture); } }, undefined, () => { picture = null; });
    picture.generateMipmaps = false; picture.minFilter = THREE.LinearFilter;
  }
  // place: where its middle is and how wide it is. look: which picture (with a fraction: a mix of two), how it is turned, whether it is seen in a mirror (sign), how high the ground is
  // (it thins out towards it, or it would end there in a straight line). dye: three colours of a skin, each in one number, and whether it has any (2: water, which is nowhere dark; 3: only the smoke is painted).
  const MOVES = `attribute vec4 place,look,dye;varying vec2 a,b,at01;varying float mixed,above,own;varying vec3 fire,core,soot;
    vec3 colour(float n){return vec3(floor(n/65536.),mod(floor(n/256.),256.),mod(n,256.))/255.;}
    vec2 cell(float n,vec2 q){n=min(n,35.);return (vec2(mod(n,6.),5.-floor(n/6.))+q)/6.;}
    void main(){own=dye.w;fire=colour(dye.x);core=colour(dye.y);soot=colour(dye.z);vec2 q=vec2(look.z<0.?1.-uv.x:uv.x,uv.y);at01=q-.5;float now=floor(look.x);mixed=look.x-now;q=mix(vec2(.004),vec2(.996),q);a=cell(now,q);b=cell(now+1.,q);
      vec3 to=cameraPosition-place.xyz;float far=length(to);vec3 ahead=to/max(far,.01),side=normalize(cross(vec3(0.,1.,0.),ahead)+vec3(1e-4,0.,0.)),up=cross(ahead,side);
      float s=sin(look.y),c=cos(look.y),near=min(place.w*.34,far*.5);vec2 p=mat2(c,s,-s,c)*(uv-.5)*place.w*(1.-near/max(far,.01));      // (a little towards you, and that much smaller: the ground and the wall do not cut it in two)
      vec3 at=place.xyz+ahead*near+side*p.x+up*p.y;above=(at.y-look.w)/place.w;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`;
  // The pictures are orange and grey. How hot it is there can be read from how bright it is, and smoke is what has no colour: with that it is painted again.
  const LOOK = `uniform sampler2D blast;varying vec2 a,b,at01;varying float mixed,above,own;varying vec3 fire,core,soot;
    vec3 dyed(vec3 c,float d){vec3 k=c/max(d,.03);float hot=(k.r+k.g+k.b)/3.,burns=max(smoothstep(.22,.6,(k.r-k.b)/max(k.r,.02)),smoothstep(.58,.74,hot)),x=smoothstep(0.,1.,hot);
      return mix(soot*(own>2.5?.35+hot*1.6:own>1.5?.6+hot:hot*2.4),own>2.5?k:x<.5?mix(own>1.5?fire*.62:fire*fire*.3,fire,x*2.):mix(fire,core,x*2.-1.),burns)*d;}
    void main(){float there=smoothstep(-.02,.13,above);vec2 half_=vec2(.5,1.),right=vec2(.5,0.);vec3 c=mix(texture2D(blast,a*half_).rgb,texture2D(blast,b*half_).rgb,mixed);float d=mix(texture2D(blast,a*half_+right).g,texture2D(blast,b*half_+right).g,mixed);
      there*=1.-smoothstep(.36,.5,length(at01)+.1*(1.-d));if(max(d,c.r)*there<.012)discard;      // (round, not square: the picture ends there)
     if(own>.5)c=dyed(c,d);gl_FragColor=vec4(c*there*1.08,d*there);}`;
  function make() {
    if (mesh) return;
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
    [leaf, look, dye] = ['place', 'look', 'dye'].map(name => { const list = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); list.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, list); return list; }); g.instanceCount = 0;
    mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { blast: { value: picture } }, vertexShader: MOVES, fragmentShader: LOOK, transparent: true, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));      // light of its own, and as much of what is behind it as it does not cover
    mesh.name = 'blasts'; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = 3; mesh.userData.noSmooth = true; scene.add(mesh);
  }
  // wait: when it begins. drag: how fast it comes to rest. fall: what it weighs. turn: how far it may be turned (a column of them would look knitted). path(ball, age): it goes its own way.
  // Ordinary explosions have PLENTY of balls between them, the others are for the nuke: neither takes them from the other
  const ball = (at, v, size, life, floor, dyes, { wait = 0, drag = 1.6, fall = 0, turn = .45, path = null } = {}) => { const same = live.filter(b => !b.path === !path); if (same.length >= (path ? MOST - PLENTY : PLENTY)) live.splice(live.indexOf(same[0]), 1); live.push({ x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, size, life, floor, dyes, drag, fall, path, age: -wait, turn: rnd(-turn, turn), mirror: Math.random() < .5 ? -1 : 1 }); return live[live.length - 1]; };
  const round = (a, out, up) => P(Math.cos(a) * out, up, Math.sin(a) * out);
  const PLAIN = { dyes: [0, 0, 0, 0], flash: 0xfff6dc, glow: 0xff7a24, lit: 0xff9a4a, sparks: [0xffe2a0, 0xffb04a, 0xff7a28], ember: 0xffa040, smoke: 0x2f2a26 };
  const isFire = c => { const { h, s } = new THREE.Color(c).getHSL({}, THREE.SRGBColorSpace); return h > .04 && h < .095 && s > .75; };      // (an orange one: no paint is as good as the pictures themselves)
  const inColours = s => isFire(s.fire) ? PLAIN : ({ dyes: [s.fire, s.core, s.smoke, 1], flash: s.core, glow: s.fire, lit: s.fire, sparks: [s.core, s.fire, s.ring], ember: s.fire, smoke: s.smoke });

  function burst(at, size = 1, floor = -1000, skin = null) {
    if (!here || window.PVP_BATTLE_SIM?.lowEffects) return false;
    make(); if (skin?.splash) return water(at, size, floor);
    const far = at.distanceTo(camera.position), low = at.y - floor < 2.2 * size, add = PVP_SPECKS.add, from = P(at.x, Math.max(at.y, floor + .9 * size), at.z), has = skin?.fire === undefined ? PLAIN : inColours(skin);
    if (skin?.mushroom) mushroom(from, size, floor, has.dyes);
    else {
      ball(from, P(0, .9, 0), 7.4 * size, 1.7, floor, has.dyes);
      for (let i = 0, n = far < 70 ? 3 : 1; i < n; i++) { const a = i * 2.1 + Math.random(), r = 1.25 * size; ball(P(from.x + Math.cos(a) * r, from.y + (i * .5 + rnd(-.2, .1)) * size, from.z + Math.sin(a) * r), P(Math.cos(a) * 1.1, rnd(.9, 1.8), Math.sin(a) * 1.1), (4.9 - i * .5 + rnd(-.2, .2)) * size, rnd(1.1, 1.8), floor, has.dyes, { wait: rnd(.02, .09) }); }
    }
    // the flash: a frame or two of white, then the light of the fire on everything near it
    add('puff', { at: from, size: 2.6 * size, grow: 1.4, life: .08, color: has.flash, glow: true, hold: .5 }); add('puff', { at: from, size: 4.6 * size, grow: 1.2, life: .38, color: has.glow, alpha: .5, glow: true });
    if (low) { add('lit', { at: P(at.x, floor + .05, at.z), turn: FLAT, size: 5.6 * size, life: .5, color: has.lit, alpha: .85, glow: true });
      const mark = P(at.x, floor + .035, at.z), sugar = skin?.bit === 'sprinkle', turn = FLAT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(P(0, 0, 1), rnd(0, 6.28)));      // (soot, or what is left of a donut; once the light is gone)
      later.push([.3, () => add(sugar ? 'splat' : 'burnt', { at: mark, turn, size: rnd(1.7, 2.1) * size, life: 14, color: sugar ? skin.ring : 0xffffff, alpha: .92, hold: .7 })]); }
    if (far > 90) return true;                                // (nobody sees the rest from there, and a hundred fighters throw a lot)
    for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), e = rnd(low ? .08 : -.7, 1.35), v = rnd(9, 22) * size; add('chip', { at: from, v: P(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v), size: [.035, .035, .16], streak: .028, color: one(has.sparks), life: rnd(.35, .95), fall: 15, glow: true }); }
    for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), v = rnd(4, 11) * size, big = rnd(.05, .17) * size; add('chip', { at: from, v: P(Math.cos(a) * v, rnd(4, 12), Math.sin(a) * v), size: [big, big * rnd(.5, 1), big * rnd(.6, 1.2)], color: one([0x1a1714, 0x35302a, 0x57504a]), life: rnd(1.2, 2.4), hold: .85, fall: 20, spin: rnd(5, 14), floor: floor + big * .4 }); }
    for (let i = 0; i < (far < 45 ? 5 : 0); i++) { const a = rnd(0, 6.28), v = rnd(6, 12) * size; trails.push({ at: from.clone(), v: P(Math.cos(a) * v, rnd(6, 12), Math.sin(a) * v), left: rnd(.45, .8), next: 0, size, floor, has }); }
    if (low) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + rnd(-.2, .2), v = rnd(7, 12) * size; add('puff', { at: P(at.x + Math.cos(a) * size, floor + .25, at.z + Math.sin(a) * size), v: P(Math.cos(a) * v, rnd(.2, 1), Math.sin(a) * v), size: rnd(.3, .5) * size, grow: 3.4, life: rnd(.4, .75), color: 0x9a8f82, alpha: .34 }); }
    return true;
  }
  // It climbs some ten metres, rolls outwards as it slows down, and a stem stands under it.
  function mushroom(from, size, floor, dyes) {
    const how = wait => ({ wait, drag: 1.05 });
    ball(from, P(0, .5, 0), 5.6 * size, 1.5, floor, dyes);
    for (let i = 0; i < 9; i++) ball(P(from.x + rnd(-.15, .15), from.y, from.z + rnd(-.15, .15)), P(0, (i + .8) * 1.08 * size, 0), rnd(2.4, 3) * size, 2.7, floor, dyes, { ...how(.08 + i * .03), turn: 3.14 });
    for (let i = 0; i < 7; i++) ball(from, round(i * .8976 + .3, 4.4 * size, rnd(10.4, 11) * size), 4.4 * size, rnd(2.6, 2.9), floor, dyes, how(.1));
    ball(from, P(0, 12 * size, 0), 7 * size, 3, floor, dyes, how(.08));
  }
  // The same rolling gas, thin and white, is spray. A column stands up in it and falls back, drops fly in long arcs, and the ground is wet for a while.
  function water(at, size, floor) {
    const from = P(at.x, Math.max(at.y, floor + .7 * size), at.z), dyes = [0x86c9f2, 0xffffff, 0xd3ecf9, 2], add = PVP_SPECKS.add, ground = P(at.x, floor + .05, at.z), low = at.y - floor < 2.2 * size;
    ball(from, P(0, 1.6, 0), 6.6 * size, 1.15, floor, dyes, { fall: 3 });
    for (let i = 0; i < 5; i++) ball(P(from.x + rnd(-.2, .2), from.y, from.z + rnd(-.2, .2)), P(rnd(-.4, .4), (4 + i * 2.6) * size, rnd(-.4, .4)), (3.5 - i * .35) * size * rnd(.85, 1.15), rnd(.9, 1.15), floor, dyes, { wait: i * .03, drag: .5, fall: 14, turn: 3.14 });
    for (let i = 0, n = at.distanceTo(camera.position) < 90 ? 54 : 0; i < n; i++) add('puff', { at: from, v: round(rnd(0, 6.28), rnd(2, 10) * size, rnd(5, 13) * size), size: rnd(.05, .13) * size, color: one([0xffffff, 0xd8f1ff, 0xa9dcf8]), life: rnd(.7, 1.25), hold: .75, fall: 22 });
    if (low) { add('ring', { at: ground, turn: FLAT, size: 1.2 * size, grow: 5, life: .7, color: 0xd8f1ff, alpha: .6 }); add('lit', { at: ground, turn: FLAT, size: 3.6 * size, life: 7, color: 0x173244, alpha: .5, hold: .6 }); }
    return true;
  }
  // ── The big one ──
  // Eleven seconds. A white ball, then a ring that rolls over on itself climbs thirty-five metres and pulls a stem up behind it, and dust runs out along the ground. Every ball keeps its place
  // in that and goes through the pictures at its own time: the rim cools first, the inside stays hot. What is smoke has the light of the sky from above and the fire's from below.
  const LASTS = 11, WHEN = [[0, 3], [.7, 7], [2, 11.5], [4, 16], [6.5, 20], [8.6, 24.5], [LASTS, 35.5]], SUN = P(.42, .82, .39);
  const picked = t => { let i = 1; while (i < WHEN.length - 1 && WHEN[i][0] < t) i++; const [t0, a] = WHEN[i - 1], [t1, b] = WHEN[i]; return a + (b - a) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); };
  const between = (dark, light, k) => { let n = 0; for (const s of [16, 8, 0]) { const a = dark >> s & 255, b = light >> s & 255; n += Math.round(a + (b - a) * Math.min(1, Math.max(0, k))) << s; } return n; };
  function nuke(x, z, ground) {
    if (!here || window.PVP_BATTLE_SIM?.lowEffects) return false;
    make();
    const y = ground(x, z), add = PVP_SPECKS.add, few = isTouchUI() ? .55 : 1, count = n => Math.round(n * few), right = P(1, 0, 0), wide = few < 1 ? 1.2 : 1;
    const grown = t => 1 - (1 - Math.min(1, t / 4.5)) ** 3, roll = t => 5.4 * (1 - Math.exp(-t * .34)), wobble = (q, t) => { q.x += Math.sin(t * 1.1 + q.ph) * .5; q.y += Math.sin(t * 1.3 + q.ph * 2) * .4; q.z += Math.cos(t * .9 + q.ph * 3) * .5; };
    const lit = (q, nx, ny, nz, low, high) => { q.dyes[2] = between(low, high, .5 + .62 * (nx * SUN.x + ny * SUN.y + nz * SUN.z)); };
    const put = (n, size, floor, path) => { for (let i = 0; i < n; i++) { const q = ball(P(x, y, z), sky, 1, LASTS, floor, [0, 0, 0, 3], { turn: 3.14, path: (b, t) => { path(b, t, i, (i + .5) / n); wobble(b, t); } }); q.ph = rnd(0, 6.28); q.big = rnd(.86, 1.16) * size * wide; q.first = q.turn; } };
    // the ring that rolls: up the middle, out over the top, down the rim. Its balls turn with it, as far as you see it from the side
    put(count(58), 13, -1000, (q, t, i) => { const g = grown(t), a = i * 2.39996, turn = q.ph - roll(t), tube = 2 + 5 * g, out = 3 + 9.5 * g, r = out + Math.cos(turn) * tube, up = Math.sin(turn), c = Math.cos(a), s = Math.sin(a);
      q.x = x + c * r; q.y = y + 5 + 30 * g + up * tube * .8; q.z = z + s * r; q.size = q.big * (.42 + .58 * g); q.shown = picked(t) + 1.2 * Math.cos(turn) + (q.ph - 3.14) * .5; q.turn = q.first - roll(t) * (c * right.x + s * right.z);
      lit(q, c * Math.cos(turn), up, s * Math.cos(turn), 0x4a3024, 0xd6c8b6); });
    // its crown
    put(count(16), 14.5, -1000, (q, t, i, k) => { const g = grown(t), a = i * 2.39996, r = Math.sqrt(k) * (3 + 9.5 * g) * .8; q.x = x + Math.cos(a) * r; q.y = y + 5 + 30 * g + (2 + 5 * g) * (1.02 - k * .5); q.z = z + Math.sin(a) * r; q.size = q.big * (.42 + .58 * g); q.shown = picked(t) + 1.6;
      lit(q, Math.cos(a) * .4, .9, Math.sin(a) * .4, 0x5a4234, 0xded2c2); });
    // the stem: it goes on climbing into the ring
    put(count(30), 8.6, y, (q, t, i, k) => { const g = grown(t), h = (k + t * .085) % 1, flare = 1 + (1 - h) ** 4 * 1.7 + h ** 5 * 1.2, a = i * 2.39996 + t * .45, r = (.9 + 1.7 * g) * flare; q.x = x + Math.cos(a) * r; q.y = y + h * (4 + 30 * g); q.z = z + Math.sin(a) * r;
      q.size = q.big * (.5 + .5 * g) * (.85 + .3 * h) * Math.min(1, h * 9, (1 - h) * 9); q.shown = picked(t) - 1.4 + (1 - h) * 2.4; lit(q, Math.cos(a), .1, Math.sin(a), 0x46301f, 0xb9a78f); });
    // the dust that runs out along the ground
    put(count(34), 9.5, y, (q, t, i, k) => { const a = i * 2.39996, r = 3 + (15 + q.ph * 2.1) * (1 - Math.exp(-t * 1.15)); q.x = x + Math.cos(a) * r; q.z = z + Math.sin(a) * r; q.floor = ground(q.x, q.z); q.y = q.floor + 1.6 + q.ph * .35; q.size = q.big * (.35 + .65 * (1 - Math.exp(-t * 1.6)));
      q.shown = Math.min(35.5, Math.max(picked(t), 13 + t * 2.1) + (q.ph - 3.14) * .5); lit(q, Math.cos(a) * .8, .45, Math.sin(a) * .8, 0x5d5040, 0xc6b79e); });
    // the white rings of the photographs: the wave squeezes the water out of the damp air. A wide one round the cap, a small one round the stem; they widen, and thin away long before the smoke does
    const vapour = [0xdfe8ef, 0xffffff, 0xf6f9fb, 2];
    for (const [n, size, from, gone, high, r0, wide_] of [[48, 7.4, .7, 8, .9, 7, 22], [26, 5.4, 1.3, 6.8, .4, 4, 11.5]]) put(few < 1 ? Math.round(n * .7) : n, size, -1000, (q, t, i, k) => { const g = grown(t), on = Math.max(0, t - from), a = k * 6.2832, r = r0 + wide_ * (1 - Math.exp(-on * .62));
      if (on >= gone - from) q.age = LASTS; q.dyes = vapour; q.x = x + Math.cos(a) * r; q.y = y + 5 + 30 * g * high + Math.sin(a * 3 + q.ph * .2) * .35; q.z = z + Math.sin(a) * r; q.size = on ? q.big * (.35 + .65 * Math.min(1, on * .9)) : 0; q.shown = 20 + 15.4 * (on / (gone - from)) ** 1.5; q.turn = q.first + on * .35; });
    // the first second: a ball that is only light
    for (let i = 0; i < 4; i++) ball(P(x + rnd(-2, 2), y + 6 + i * 1.5, z + rnd(-2, 2)), P(rnd(-3, 3), 9, rnd(-3, 3)), 30 - i * 3, 1.5, y, PLAIN.dyes, { wait: i * .03 });
    const at = P(x, y + 9, z); add('puff', { at, size: 46, grow: 1.5, life: .5, color: 0xfff4d8, glow: true, hold: .35 }); add('puff', { at, size: 40, grow: 1.7, life: 3.6, color: 0xff7a24, alpha: .42, glow: true });
    for (let i = 0; i < 70; i++) { const a = rnd(0, 6.28), e = rnd(.1, 1.3), v = rnd(24, 62); add('chip', { at: P(x, y + 3, z), v: P(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v), size: [.09, .09, .5], streak: .03, color: one(PLAIN.sparks), life: rnd(.8, 2.2), fall: 17, glow: true }); }
    // the wave: a dome of pressed air, light on the land, and later the land is black
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16, 0, 6.2832, 0, 1.7), new THREE.ShaderMaterial({ uniforms: { seen: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying float rim;void main(){vec4 p=modelViewMatrix*vec4(position,1.);rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float seen;varying float rim;void main(){gl_FragColor=vec4(vec3(1.,.96,.9),pow(rim,3.5)*seen);}' }));
    dome.position.set(x, y, z); dome.renderOrder = 4; playFor(1300, p => { dome.scale.setScalar(5 + 125 * p); dome.material.uniforms.seen.value = .75 * (1 - p) ** 1.5; }, dome);
    const shine = carpet(x, z, 60, 'lit', 0xff9a4a, true), soot = carpet(x, z, 24, 'burnt'); playFor(3200, p => { shine.material.opacity = (1 - p) ** 1.6; }, shine); playFor(30000, (p, t) => { soot.material.opacity = .94 * Math.min(1, t * 1.4) * Math.min(1, (1 - p) * 5); }, soot);
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.2832 + rnd(-.05, .05); for (const [v, size] of [[rnd(46, 54), 1.5], [rnd(30, 40), 1.9]]) { const gx = x + Math.cos(a) * 4, gz = z + Math.sin(a) * 4; add('puff', { at: P(gx, ground(gx, gz) + .8, gz), v: P(Math.cos(a) * v, rnd(.4, 2), Math.sin(a) * v), size, grow: 4.2, life: rnd(.9, 1.4), color: 0xb7a98f, alpha: .34 }); } }
    // then ash comes down round you, some of it still burning
    let next = .9; playFor(LASTS * 1000, (p, t) => { right.set(1, 0, 0).applyQuaternion(camera.quaternion); const me = camera.position; if (Math.hypot(me.x - x, me.z - z) > 130) return;
      while (t > next) { next += .035; const hot = Math.random() < .3; add('puff', { at: P(me.x + rnd(-16, 16), me.y + rnd(3, 9), me.z + rnd(-16, 16)), v: P(rnd(.2, 1.4), rnd(-2.2, -1.1), rnd(-.5, .8)), size: hot ? rnd(.02, .045) : rnd(.03, .07), life: rnd(2.2, 3.6), color: hot ? 0xff8a30 : 0x4d4741, glow: hot, alpha: .85, hold: .6 }); } });
    return true;
  }
  // One of the specks' pictures laid over the land, up and down the hills.
  function carpet(x, z, r, shape, color = 0xffffff, glow = false) {
    const hill = MAP_TERRAIN[activeMapName], n = hill ? 28 : 1, g = new THREE.PlaneGeometry(2 * r, 2 * r, n, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, hill ? hill(x + p.getX(i), z - p.getY(i)) + .22 : .06);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: PVP_SPECKS.pictureOf(shape), color, opacity: 0, transparent: true, depthWrite: false, toneMapped: false, fog: !glow, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.raycast = () => {}; return m;
  }
  function tick(dt) {
    if (epoch !== matchEpoch) { epoch = matchEpoch; clear(); }                                   // another match
    for (let i = trails.length - 1; i >= 0; i--) {             // the larger bits burn, and leave smoke on their way
      const t = trails[i]; if ((t.left -= dt) <= 0) { trails.splice(i, 1); continue; }
      t.v.y -= 20 * dt; t.at.addScaledVector(t.v, dt); if (t.at.y < t.floor) { trails.splice(i, 1); continue; }
      if ((t.next -= dt) > 0) continue; t.next = .018;
      PVP_SPECKS.add('puff', { at: t.at, size: .13 * t.size, life: .14, color: t.has.ember, glow: true }); PVP_SPECKS.add('puff', { at: t.at, v: P(0, .5, 0), size: .15 * t.size, grow: 3, life: rnd(.45, .8), color: t.has.smoke, alpha: .34 });
    }
    for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
    if (!mesh) return;
    for (let i = live.length - 1; i >= 0; i--) { const b = live[i]; b.age += dt; if (b.age >= b.life) { live.splice(i, 1); continue; } if (b.path) b.path(b, Math.max(0, b.age)); else if (b.age > 0) { const slow = Math.exp(-b.drag * b.age); b.vy -= b.fall * dt; b.x += b.vx * slow * dt; b.y += (b.vy * slow + .55) * dt; b.z += b.vz * slow * dt; } }
    camera.getWorldPosition(sky); for (const b of live) b.far = (b.x - sky.x) ** 2 + (b.y - sky.y) ** 2 + (b.z - sky.z) ** 2; live.sort((p, q) => q.far - p.far);      // what is behind first
    let n = 0; for (const b of live) { if (b.age < 0) continue; const t = b.age / b.life; leaf.setXYZW(n, b.x, b.y, b.z, b.path ? b.size : b.size * (1 + .16 * t)); dye.setXYZW(n, ...b.dyes); look.setXYZW(n++, Math.min(35, b.path ? b.shown : 36 * (1 - (1 - t) ** 1.35)), b.turn, b.mirror, b.floor); }
    mesh.geometry.instanceCount = n; mesh.visible = n > 0 || first-- > 0; if (n) leaf.needsUpdate = look.needsUpdate = dye.needsUpdate = true;
  }
  function clear() { live.length = trails.length = later.length = 0; }
  if (typeof Image === 'function') setTimeout(() => (window.requestIdleCallback || (go => go()))(fetchPicture), 1800);      // (after the first screen, and long before the first grenade)
  return { burst, nuke, tick, clear, get ready() { return here; }, get count() { return live.length; } };
})();
