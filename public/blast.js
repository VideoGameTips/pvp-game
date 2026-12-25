// ── What an explosion looks like ─────────────────────────────────────────────────────────────────
// A white flash, a ball of burning gas that rolls up, cools and turns into black smoke, sparks, bits with smoke behind them, dust along the ground, and a
// burnt place that stays a while. The ball is a simulated one: 36 pictures of it (blast-frames.webp, tools/make-blast.py), several of them inside each other,
// all explosions together in one draw. Everything else are specks (specks.js). Only looks: what it does is in spawnExplosion (game/grenades.js), who draws
// here unless a skin has a burst of its own (BOOM_THEMES).
//   PVP_BLAST.burst(at, size, floor)   size 1: a grenade, some seven metres across. floor: the height of the ground under it. False: the pictures are not here (yet)
//   PVP_BLAST.tick(dt)   PVP_BLAST.clear()
window.PVP_BLAST = (() => {
  'use strict';
  const MOST = 64, FRAMES = 36, live = [], trails = [], P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0];
  const FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2), sky = P(0, 0, 0);
  let picture = null, here = false, mesh = null, leaf = null, look = null, epoch = 0, first = 3;      // first: drawn empty a few times, so that the graphics card has met it before the first bang
  function fetchPicture() {
    if (picture || typeof Image !== 'function') return;
    picture = new THREE.TextureLoader().load('blast-frames.webp', () => { here = true; if (typeof renderer !== 'undefined') { make(); renderer.initTexture?.(picture); } }, undefined, () => { picture = null; });
    picture.generateMipmaps = false; picture.minFilter = THREE.LinearFilter;
  }
  // place: where its middle is and how wide it is. look: which picture (with a fraction: a mix of two), how it is turned, whether it is seen in a mirror (sign), how high the ground is
  // (it thins out towards it, or it would end there in a straight line).
  const MOVES = `attribute vec4 place,look;varying vec2 a,b;varying float mixed,above;
    vec2 cell(float n,vec2 q){n=min(n,35.);return (vec2(mod(n,6.),5.-floor(n/6.))+q)/6.;}
    void main(){vec2 q=vec2(look.z<0.?1.-uv.x:uv.x,uv.y);float now=floor(look.x);mixed=look.x-now;q=mix(vec2(.004),vec2(.996),q);a=cell(now,q);b=cell(now+1.,q);
      vec3 to=cameraPosition-place.xyz;float far=length(to);vec3 ahead=to/max(far,.01),side=normalize(cross(vec3(0.,1.,0.),ahead)+vec3(1e-4,0.,0.)),up=cross(ahead,side);
      float s=sin(look.y),c=cos(look.y),near=min(place.w*.34,far*.5);vec2 p=mat2(c,s,-s,c)*(uv-.5)*place.w*(1.-near/max(far,.01));      // (a little towards you, and that much smaller: the ground and the wall do not cut it in two)
      vec3 at=place.xyz+ahead*near+side*p.x+up*p.y;above=(at.y-look.w)/place.w;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`;
  const LOOK = `uniform sampler2D blast;varying vec2 a,b;varying float mixed,above;
    void main(){float there=smoothstep(-.02,.13,above);vec2 half_=vec2(.5,1.),right=vec2(.5,0.);vec3 c=mix(texture2D(blast,a*half_).rgb,texture2D(blast,b*half_).rgb,mixed);float d=mix(texture2D(blast,a*half_+right).g,texture2D(blast,b*half_+right).g,mixed);
      if(max(d,c.r)*there<.012)discard;gl_FragColor=vec4(c*there*1.08,d*there);}`;
  function make() {
    if (mesh) return;
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1); g.index = quad.index; g.setAttribute('position', quad.attributes.position); g.setAttribute('uv', quad.attributes.uv);
    leaf = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); look = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); for (const list of [leaf, look]) list.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('place', leaf); g.setAttribute('look', look); g.instanceCount = 0;
    mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { blast: { value: picture } }, vertexShader: MOVES, fragmentShader: LOOK, transparent: true, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));      // light of its own, and as much of what is behind it as it does not cover
    mesh.name = 'blasts'; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = 3; mesh.userData.noSmooth = true; scene.add(mesh);
  }
  const ball = (at, v, size, life, floor, wait = 0) => { if (live.length >= MOST) live.shift(); live.push({ x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, size, life, floor, age: -wait, turn: rnd(-.45, .45), mirror: Math.random() < .5 ? -1 : 1 }); };

  function burst(at, size = 1, floor = -1000) {
    if (!here || window.PVP_BATTLE_SIM?.lowEffects) return false;
    make();
    const far = at.distanceTo(camera.position), low = at.y - floor < 2.2 * size, add = PVP_SPECKS.add, from = P(at.x, Math.max(at.y, floor + .9 * size), at.z);
    ball(from, P(0, .9, 0), 7.4 * size, 1.7, floor);
    for (let i = 0, n = far < 70 ? 3 : 1; i < n; i++) { const a = i * 2.1 + Math.random(), r = 1.25 * size; ball(P(from.x + Math.cos(a) * r, from.y + rnd(-.1, .8) * size, from.z + Math.sin(a) * r), P(Math.cos(a) * 1.1, rnd(.9, 1.8), Math.sin(a) * 1.1), rnd(3.6, 5) * size, rnd(1.1, 1.8), floor, rnd(.02, .09)); }
    // the flash: a frame or two of white, then the light of the fire on everything near it
    add('puff', { at: from, size: 2.6 * size, grow: 1.4, life: .08, color: 0xfff6dc, glow: true, hold: .5 }); add('puff', { at: from, size: 4.6 * size, grow: 1.2, life: .38, color: 0xff7a24, alpha: .5, glow: true });
    if (low) { add('lit', { at: P(at.x, floor + .05, at.z), turn: FLAT, size: 5.6 * size, life: .5, color: 0xff9a4a, alpha: .85, glow: true }); add('burnt', { at: P(at.x, floor + .035, at.z), turn: FLAT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(P(0, 0, 1), rnd(0, 6.28))), size: rnd(1.7, 2.1) * size, life: 14, color: 0xffffff, alpha: .92, hold: .7 }); }
    if (far > 90) return true;                                // (nobody sees the rest from there, and a hundred fighters throw a lot)
    for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), e = rnd(low ? .08 : -.7, 1.35), v = rnd(9, 22) * size; add('chip', { at: from, v: P(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v), size: [.035, .035, .16], streak: .028, color: one([0xffe2a0, 0xffb04a, 0xff7a28]), life: rnd(.35, .95), fall: 15, glow: true }); }
    for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28), v = rnd(4, 11) * size, big = rnd(.05, .17) * size; add('chip', { at: from, v: P(Math.cos(a) * v, rnd(4, 12), Math.sin(a) * v), size: [big, big * rnd(.5, 1), big * rnd(.6, 1.2)], color: one([0x1a1714, 0x35302a, 0x57504a]), life: rnd(.7, 1.2), hold: .9, fall: 20, spin: rnd(5, 14) }); }
    for (let i = 0; i < (far < 45 ? 5 : 0); i++) { const a = rnd(0, 6.28), v = rnd(6, 12) * size; trails.push({ at: from.clone(), v: P(Math.cos(a) * v, rnd(6, 12), Math.sin(a) * v), left: rnd(.45, .8), next: 0, size, floor }); }
    if (low) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + rnd(-.2, .2), v = rnd(7, 12) * size; add('puff', { at: P(at.x + Math.cos(a) * size, floor + .25, at.z + Math.sin(a) * size), v: P(Math.cos(a) * v, rnd(.2, 1), Math.sin(a) * v), size: rnd(.3, .5) * size, grow: 3.4, life: rnd(.4, .75), color: 0x9a8f82, alpha: .34 }); }
    return true;
  }
  function tick(dt) {
    if (epoch !== matchEpoch) { epoch = matchEpoch; clear(); }                                   // another match
    for (let i = trails.length - 1; i >= 0; i--) {             // the larger bits burn, and leave smoke on their way
      const t = trails[i]; if ((t.left -= dt) <= 0) { trails.splice(i, 1); continue; }
      t.v.y -= 20 * dt; t.at.addScaledVector(t.v, dt); if (t.at.y < t.floor) { trails.splice(i, 1); continue; }
      if ((t.next -= dt) > 0) continue; t.next = .018;
      PVP_SPECKS.add('puff', { at: t.at, size: .13 * t.size, life: .14, color: 0xffa040, glow: true }); PVP_SPECKS.add('puff', { at: t.at, v: P(0, .5, 0), size: .15 * t.size, grow: 3, life: rnd(.45, .8), color: 0x2f2a26, alpha: .34 });
    }
    if (!mesh) return;
    for (let i = live.length - 1; i >= 0; i--) { const b = live[i]; b.age += dt; if (b.age >= b.life) { live.splice(i, 1); continue; } if (b.age > 0) { const slow = Math.exp(-1.6 * b.age); b.x += b.vx * slow * dt; b.y += (b.vy * slow + .55) * dt; b.z += b.vz * slow * dt; } }
    camera.getWorldPosition(sky); for (const b of live) b.far = (b.x - sky.x) ** 2 + (b.y - sky.y) ** 2 + (b.z - sky.z) ** 2; live.sort((p, q) => q.far - p.far);      // what is behind first
    let n = 0; for (const b of live) { if (b.age < 0) continue; const t = b.age / b.life; leaf.setXYZW(n, b.x, b.y, b.z, b.size * (1 + .16 * t)); look.setXYZW(n++, Math.min(35, 36 * (1 - (1 - t) ** 1.35)), b.turn, b.mirror, b.floor); }
    mesh.geometry.instanceCount = n; mesh.visible = n > 0 || first-- > 0; if (n) leaf.needsUpdate = look.needsUpdate = true;
  }
  function clear() { live.length = trails.length = 0; }
  if (typeof Image === 'function') setTimeout(() => (window.requestIdleCallback || (go => go()))(fetchPicture), 1800);      // (after the first screen, and long before the first grenade)
  return { burst, tick, clear, get ready() { return here; }, get count() { return live.length; } };
})();
