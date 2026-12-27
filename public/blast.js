// ── What an explosion looks like ─────────────────────────────────────────────────────────────────
// A white flash, a ball of burning gas that rolls up, cools and turns into black smoke, sparks, bits with smoke behind them, dust along the ground, and a
// burnt place that stays a while. The ball is a simulated one: 36 pictures of it (blast-frames.webp, tools/make-blast.py), several of them inside each other,
// all explosions together in one draw. Everything else are specks (specks.js). Only looks: what it does is in spawnExplosion (game/grenades.js).
// A skin with a burst of its own (BOOM_THEMES) has the same gas in its colours: fire, core (where it is hottest), smoke. mushroom: it climbs, and pulls a stem up
// behind it. splash: it is water.
//   PVP_BLAST.burst(at, size, floor, skin)   size 1: a grenade, some seven metres across. floor: the height of the ground under it. False: the pictures are not here (yet)
//   PVP_BLAST.nuke(x, z, ground, look)       the Tactical Nuke: its light, its shock wave and its cloud, forty metres high. ground(x, z): how high the land is there. look: another colour and size (antimatter.js)
//   PVP_BLAST.front(t)                       how far out its shock wave is after t seconds. seenFrom(far): how strong its light is there. bows(material, how much): grass and trees that bow to it
//   PVP_BLAST.cold(at, size, floor, low, dyes, few)   cold air bursts out of something: the gas alone (ice.js). size 1: five metres round. low: near the ground
//   PVP_BLAST.gas(at, v, size, life, floor, dyes, how)        one small ball of it by itself (a firecracker's)
//   PVP_BLAST.tick(dt)   PVP_BLAST.clear()
window.PVP_BLAST = (() => {
  'use strict';
  const PLENTY = 280, MOST = PLENTY + 640, FRAMES = 36, live = [], trails = [], later = [], P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0];
  const FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2), sky = P(0, 0, 0);
  let picture = null, here = false, mesh = null, leaf = null, look = null, dye = null, epoch = 0, first = 3;      // first: drawn empty a few times, so that the graphics card has met it before the first bang
  function fetchPicture() {
    if (picture || typeof Image !== 'function') return;
    picture = new THREE.TextureLoader().load('blast-frames.webp', () => { here = true; if (typeof renderer !== 'undefined') { make(); renderer.initTexture?.(picture); } }, undefined, () => { picture = null; });
    picture.generateMipmaps = false; picture.minFilter = THREE.LinearFilter;
  }
  // place: where its middle is and how wide it is. look: which picture (with a fraction: a mix of two), how it is turned, whether it is seen in a mirror (sign), how high the ground is
  // (it thins out towards it, or it would end there in a straight line). dye: three colours of a skin, each in one number, and whether it has any (2: water, which is nowhere dark; 3: only the smoke is painted; 4: hotter than fire, white in the middle).
  const MOVES = `attribute vec4 place,look,dye;varying vec2 a,b,at01;varying float mixed,above,own,clear;varying vec3 fire,core,soot;
    vec3 colour(float n){return vec3(floor(n/65536.),mod(floor(n/256.),256.),mod(n,256.))/255.;}
    vec2 cell(float n,vec2 q){n=min(n,35.);return (vec2(mod(n,6.),5.-floor(n/6.))+q)/6.;}
    void main(){own=dye.w;fire=colour(dye.x);core=colour(dye.y);soot=colour(dye.z);vec2 q=vec2(look.z<0.?1.-uv.x:uv.x,uv.y);at01=q-.5;float now=floor(look.x);mixed=look.x-now;q=mix(vec2(.004),vec2(.996),q);a=cell(now,q);b=cell(now+1.,q);
      vec3 to=cameraPosition-place.xyz;float far=length(to);clear=place.w>40.?smoothstep(.25,.85,far/place.w):1.;      // (the largest nuke: whoever stands in a ball of it sees through that one)
      vec3 ahead=to/max(far,.01),side=normalize(cross(vec3(0.,1.,0.),ahead)+vec3(1e-4,0.,0.)),up=cross(ahead,side);
      float s=sin(look.y),c=cos(look.y),near=min(place.w*.34,far*.5);vec2 p=mat2(c,s,-s,c)*(uv-.5)*place.w*(1.-near/max(far,.01));      // (a little towards you, and that much smaller: the ground and the wall do not cut it in two)
      vec3 at=place.xyz+ahead*near+side*p.x+up*p.y;above=(at.y-look.w)/place.w;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`;
  // The pictures are orange and grey. How hot it is there can be read from how bright it is, and smoke is what has no colour: with that it is painted again.
  const LOOK = `uniform sampler2D blast;varying vec2 a,b,at01;varying float mixed,above,own,clear;varying vec3 fire,core,soot;
    vec3 dyed(vec3 c,float d){vec3 k=c/max(d,.03);float hot=(k.r+k.g+k.b)/3.,burns=max(smoothstep(.22,.6,(k.r-k.b)/max(k.r,.02)),smoothstep(.58,.74,hot)),x=smoothstep(0.,own>3.5?.56:1.,hot);bool plain=own>2.5&&own<3.5;
      return mix(soot*(own>2.5?.35+hot*1.6:own>1.5?.6+hot:hot*2.4),plain?k:x<.5?mix(own>1.5?fire*.62:fire*fire*.3,fire,x*2.):mix(fire,core,x*2.-1.),burns)*d;}
    void main(){float there=smoothstep(-.02,.13,above)*clear;vec2 half_=vec2(.5,1.),right=vec2(.5,0.);vec3 c=mix(texture2D(blast,a*half_).rgb,texture2D(blast,b*half_).rgb,mixed);float d=mix(texture2D(blast,a*half_+right).g,texture2D(blast,b*half_+right).g,mixed);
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
  const ball = (at, v, size, life, floor, dyes, { wait = 0, drag = 1.6, fall = 0, turn = .45, path = null, rise = .55 } = {}) => { const same = live.filter(b => !b.path === !path); if (same.length >= (path ? MOST - PLENTY : PLENTY)) live.splice(live.indexOf(same[0]), 1); live.push({ x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, size, life, floor, dyes, drag, fall, rise, path, age: -wait, turn: rnd(-turn, turn), mirror: Math.random() < .5 ? -1 : 1 }); return live[live.length - 1]; };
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
  // White and heavy: a ball that is gone at once (whoever is caught in it has to be seen), and mist that runs out over the ground, slows down and lies there a while.
  function cold(at, size, floor, low, dyes, few = 1) {
    if (!here || window.PVP_BATTLE_SIM?.lowEffects) return false; make(); const ground = low ? floor : -1000, wide = Math.sqrt(size), stays = size < .9 ? .7 : 1;
    ball(at, P(0, .8, 0), 5.4 * size, .5 * stays, ground, dyes, { rise: 0 });
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + Math.random(); ball(P(at.x + Math.cos(a) * 1.2 * size, at.y + rnd(-.3, .5) * size, at.z + Math.sin(a) * 1.2 * size), round(a, 5 * size, rnd(.4, 1.4)), rnd(3, 3.8) * size, rnd(.5, .75) * stays, ground, dyes, { wait: rnd(0, .04), rise: -.3 }); }
    for (let i = 0, n = Math.round((low ? 6 + 5 * size : 4) * few); i < n; i++) { const a = (i + rnd(-.3, .3)) / n * 6.28, big = rnd(1.6, 2.5) * wide;
      if (low) ball(P(at.x + Math.cos(a) * 1.3 * size, floor + .22 * big, at.z + Math.sin(a) * 1.3 * size), round(a, rnd(8, 12.5) * size, .1), big, rnd(1.3, 2.2) * stays, floor, dyes, { wait: rnd(0, .05), drag: 2.4, rise: -.08 });
      else ball(at, round(a, rnd(1, 3) * size, -.5), big * .8, rnd(.7, 1.2), ground, dyes, { rise: -1.4 }); }
    return true;
  }
  function gas(at, v, size, life, floor, dyes, how) { if (!here || window.PVP_BATTLE_SIM?.lowEffects) return false; make(); ball(at, v, size, life, floor, dyes, { drag: 1.2, turn: 3.14, ...how }); return true; }
  // ── The light and the shock wave of the big one ──
  // Pressed air runs out from it at forty metres a second (speed: another one's is faster). Whom it reaches is thrown over (nukeWave, game/fire-and-water.js); grass and trees bow to it and swing back.
  const front = (t, speed = 40) => 6 + speed * t, SEEN = 3.2, gust = { value: new THREE.Vector4() };      // gust: x, z, how far out, how hard
  // (hard below 0: they lean towards it, from `how far out` inwards.)
  // For things drawn many at a time that stand up out of the ground (material: used with instancing only). A metre above its foot it leans over `much` metres, two metres above it four times as far.
  function bows(material, much) {
    const had = Object.hasOwn(material, 'onBeforeCompile') ? material.onBeforeCompile : null, key = had ? material.customProgramCacheKey() : '';
    material.onBeforeCompile = (s, r) => {
      had?.call(material, s, r); s.uniforms.uGust = gust;
      s.vertexShader = 'uniform vec4 uGust;\n' + s.vertexShader.replace('#include <logdepthbuf_vertex>', `#include <logdepthbuf_vertex>
        #ifdef USE_INSTANCING
        if (uGust.w != 0.) { vec4 stands = instanceMatrix * vec4(transformed, 1.); vec2 off = instanceMatrix[3].xz - uGust.xy; float d = max(length(off), .1), past = uGust.z - d, tall = max(stands.y - instanceMatrix[3].y, 0.);
          vec2 lean = off / d * uGust.w * (uGust.w < 0. ? smoothstep(0., uGust.z, past) : past < 0. ? exp(past * .7) : exp(-past * .03) * cos(past * .06)) * min(tall * tall * ${much.toFixed(3)}, tall * .9);
          mvPosition.xyz += (viewMatrix * vec4(lean.x, -.4 * length(lean), lean.y, 0.)).xyz; gl_Position = projectionMatrix * mvPosition; }
        #endif`);
    };
    material.customProgramCacheKey = () => `bows ${much} ${key}`;
    return material;
  }
  // What you see of it is a skin of pressed air: like a lens it bends what is behind it, and it is white at the rim and along the ground, where the damp is squeezed out of it. (No lens on phones.)
  const NOISE = 'float some(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec4 h=i.x+vec4(0.,1.,0.,1.)+57.*(i.y+vec4(0.,0.,1.,1.))+113.*i.z;vec4 u=fract(sin(h)*43758.5453),v=fract(sin(h+113.)*43758.5453),w=mix(u,v,f.z);return mix(mix(w.x,w.y,f.x),mix(w.z,w.w,f.x),f.y);}';      // clouds, for a shader: 0 to 1
  const skin = () => new THREE.Mesh(new THREE.SphereGeometry(1, 72, 24, 0, 6.2832, 0, 1.75), new THREE.ShaderMaterial({ uniforms: { seen: { value: null }, wide: { value: new THREE.Vector2() }, lens: { value: 0 }, left: { value: 1 }, inside: { value: 0 }, time: { value: 0 }, foot: { value: 16 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
      vertexShader: 'varying vec3 n,p,way3;varying float high;void main(){vec4 at=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=at.xyz;way3=position;high=(modelMatrix*vec4(position,0.)).y;gl_Position=projectionMatrix*at;}',
      fragmentShader: `uniform sampler2D seen;uniform vec2 wide;uniform float lens,left,inside,time,foot;varying vec3 n,p,way3;varying float high;${NOISE}
        void main(){if(gl_FrontFacing==(inside>.5))discard;vec3 N=normalize(n);float rim=1.-abs(dot(N,normalize(p))),low=1.-smoothstep(0.,foot,abs(high)),damp=.6*some(way3*vec3(7.,11.,7.)+time)+.4*some(way3*vec3(19.,27.,19.)-time);
          float mist=clamp((pow(rim,4.)*1.3+low*low*(.3+.6*rim))*smoothstep(.2,.75,damp),0.,.92)*left;vec3 c=vec3(.96,.98,1.);
          if(lens>0.){vec2 way=N.xy/max(length(N.xy),.001);float bend=pow(rim,2.5)*(.75+.5*damp);c=mix(texture2D(seen,gl_FragCoord.xy/wide-way*bend*lens*left).rgb*(1.-.35*left*smoothstep(.3,.8,rim)*(1.-smoothstep(.8,1.,rim))),c,mist);mist=1.;}gl_FragColor=vec4(c,mist);}` }));
  let known = null;
  function brace() { if (!known) { known = skin(); renderer.compile(known, camera, scene); } }      // while the bomb is still falling: the graphics card is to know that paint before the bang (and keeps it, as `known` is never thrown away)
  function wave(x, y, z, speed, G = 1) {
    brace(); const dome = skin(), u = dome.material.uniforms, size = u.wide.value, corner = new THREE.Vector2(), eye = P(0, 0, 0); let copy = null;
    dome.position.set(x, y, z); dome.renderOrder = 4; dome.frustumCulled = false; dome.raycast = () => {}; dome.name = 'shock-wave'; u.foot.value = 16 * Math.max(1, G / 2.5);
    dome.onBeforeRender = (r, s, cam) => {
      u.inside.value = eye.setFromMatrixPosition(cam.matrixWorld).distanceTo(dome.position) < dome.scale.x ? 1 : 0; if (isTouchUI() || r.getRenderTarget()) { u.lens.value = 0; return; }
      r.getDrawingBufferSize(size); if (copy?.image.width !== size.x || copy.image.height !== size.y) { copy?.dispose(); u.seen.value = copy = new THREE.FramebufferTexture(size.x, size.y); copy.minFilter = copy.magFilter = THREE.LinearFilter; }
      r.copyFramebufferToTexture(corner, copy); u.lens.value = .085;
    };
    playFor(SEEN * 1000, (p, t) => { const r = front(t, speed); dome.scale.setScalar(r); dome.visible = r < dome.position.distanceTo(camera.position) + 16; u.left.value = 1 - p * p; u.time.value = t * 1.4; gust.value.set(x, z, r, 1 - p * p); }, dome).then(() => { copy?.dispose(); gust.value.w = 0; });
  }
  // The air that rushes past you behind it, with dust in it. dx, dz: which way it blows
  function gale(dx, dz, hard) {
    const me = camera.position, add = PVP_SPECKS.add;
    for (let i = 0, n = Math.round(44 * hard); i < n; i++) { const back = rnd(4, 15), wide = rnd(-8, 8), v = rnd(24, 46), at = P(me.x - dx * back - dz * wide, me.y + rnd(-1.5, 2.6), me.z - dz * back + dx * wide), to = P(dx * v, rnd(-.5, 2.5), dz * v), late = rnd(0, .55);
      later.push([late, i % 4 ? () => add('puff', { at, v: to, size: rnd(.25, .9), grow: 2.4, life: rnd(.35, .7), color: 0xc2b08e, alpha: .3 }) : () => add('chip', { at, v: to, size: [.03, .02, .05], color: one([0x3a3129, 0x6b5b48, 0x8a7a62]), life: .7, spin: 14 })]); }
  }
  const seenFrom = (far, size = 1) => Math.max(.25, Math.min(1, 1.25 - far / 400 / size));                            // how strong its light still is, so many metres away (size: of a nuke so many times as large)
  // For three seconds it is the only sun there is: everything is lit from over there and throws its shadow away from it; the sky, and what its light does not reach, look dark.
  // It is put on for each picture and taken off again right after it: so nothing of it can stay, and whoever else changes the light is not in its way.
  // how: colours, and what there is after t seconds: strong(t) 1: its light alone, 0: none of it; power(t): how bright its light is; dark(t): how much of the day is gone; lasts: seconds; size: as many times a nuke
  const fades = t => t < .6 ? 1 : Math.max(0, 1 - (t - .6) / 3) ** 1.5;
  function glare(x, y, z, { hot = 0xfff4de, fire = 0xff9348, night = 0x100c0c, strong = fades, power = () => 7.5, dark = strong, lasts = 3.6, size = 1 } = {}) {
    const born = performance.now(), run = matchEpoch, HOT = new THREE.Color(hot), FIRE = new THREE.Color(fire), NIGHT = new THREE.Color(night), from = P(0, 0, 0);
    scene.onBeforeRender = (r, s, cam) => {
      const t = (performance.now() - born) / 1000, near = run !== matchEpoch ? 0 : seenFrom(Math.hypot(cam.position.x - x, cam.position.z - z), size), k = near * strong(t), gone = near * dark(t), turned = Math.min(1, k * 3), sky = [scene.background?.isColor && scene.background, scene.fog?.color].filter(Boolean), dome = ATMO.dome?.visible ? ATMO.dome.material.color : null;
      if (!near || t > lasts) { delete scene.onBeforeRender; delete scene.onAfterRender; return; }
      const was = [sun.position.clone(), sun.color.clone(), sun.intensity, mapAmbient.intensity, mapSkyFill.intensity, sky.map(c => c.clone()), dome?.clone()], far = was[0].length();
      from.set(x, y + 20 * size, z).sub(P(0, 0, 0).setFromMatrixPosition(cam.matrixWorld)); from.y = Math.max(from.y, .32 * Math.hypot(from.x, from.z)); from.normalize().lerp(was[0].clone().normalize(), 1 - turned).normalize();
      sun.position.copy(from).multiplyScalar(far); sun.color.lerp(HOT.clone().lerp(FIRE, Math.min(1, t / 2)), turned); sun.intensity += (power(t) - sun.intensity) * Math.max(k, gone); mapAmbient.intensity *= 1 - .75 * gone; mapSkyFill.intensity *= 1 - .75 * gone; for (const c of sky) c.lerp(NIGHT, .84 * gone); dome?.multiplyScalar(1 - .84 * gone); sun.updateMatrixWorld();
      scene.onAfterRender = () => { sun.position.copy(was[0]); sun.color.copy(was[1]); [, , sun.intensity, mapAmbient.intensity, mapSkyFill.intensity] = was; sky.forEach((c, i) => c.copy(was[5][i])); dome?.copy(was[6]); sun.updateMatrixWorld(); };
    };
  }
  // ── The big one ──
  // Eleven seconds. A white ball, then a ring that rolls over on itself climbs thirty-five metres and pulls a stem up behind it, and dust runs out along the ground. Every ball keeps its place
  // in that and goes through the pictures at its own time: the rim cools first, the inside stays hot. What is smoke has the light of the sky from above and the fire's from below.
  const LASTS = 11, WHEN = [[0, 3], [.7, 7], [2, 11.5], [4, 16], [6.5, 20], [8.6, 24.5], [LASTS, 35.5]], SUN = P(.42, .82, .39);
  const picked = t => { let i = 1; while (i < WHEN.length - 1 && WHEN[i][0] < t) i++; const [t0, a] = WHEN[i - 1], [t1, b] = WHEN[i]; return a + (b - a) * Math.min(1, Math.max(0, (t - t0) / (t1 - t0))); };
  const between = (dark, light, k) => { let n = 0; for (const s of [16, 8, 0]) { const a = dark >> s & 255, b = light >> s & 255; n += Math.round(a + (b - a) * Math.min(1, Math.max(0, k))) << s; } return n; };
  // look: { size, slow, has, speed, light }: larger, so many times slower (what is large has to be), in other colours (has: like PLAIN), with a faster shock wave and another light
  function nuke(x, z, ground, { size: G = 1, slow = 1, has = PLAIN, speed = 40, light = { strong: t => fades(t / slow), lasts: 3.6 * slow, size: G } } = {}) {
    if (window.PVP_BATTLE_SIM?.lowEffects) return false;
    const y = ground(x, z), LIFE = LASTS * slow, hard = Math.sqrt(G); wave(x, y, z, speed, G); glare(x, y, z, light); if (!here) return false;
    make();
    const add = PVP_SPECKS.add, few = isTouchUI() ? .55 : 1, count = n => Math.round(n * few), right = P(1, 0, 0), wide = few < 1 ? 1.2 : 1;
    const grown = t => 1 - (1 - Math.min(1, t / 4.5)) ** 3, roll = t => 5.4 * (1 - Math.exp(-t * .34)), wobble = (q, t) => { q.x += Math.sin(t * 1.1 + q.ph) * .5; q.y += Math.sin(t * 1.3 + q.ph * 2) * .4; q.z += Math.cos(t * .9 + q.ph * 3) * .5; };
    const lit = (q, nx, ny, nz, low, high) => { if (has.soot) [low, high] = has.soot; q.dyes[2] = between(low, high, .5 + .62 * (nx * SUN.x + ny * SUN.y + nz * SUN.z)); };
    // (the paths are written for a nuke of size 1; runs: this one goes with the shock wave, at its speed)
    const put = (n, size, floor, path, runs = false) => { for (let i = 0; i < n; i++) { const q = ball(P(x, y, z), sky, 1, LIFE, floor, has === PLAIN ? [0, 0, 0, 3] : [...has.dyes], { turn: 3.14, path: (b, now) => { const t = runs ? now : now / slow; path(b, t, i, (i + .5) / n); wobble(b, t); if (G === 1) return;
      if (runs) { const k = Math.max(1, G * .7); b.y = b.floor + (b.y - b.floor) * k; b.size *= k; return; } b.x = x + (b.x - x) * G; b.z = z + (b.z - z) * G; const foot = b.floor > -1000 ? b.floor = ground(b.x, b.z) : y; b.y = foot + (b.y - y) * G; b.size *= G; } }); q.ph = rnd(0, 6.28); q.big = rnd(.86, 1.16) * size * wide; q.first = q.turn; } };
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
      if (on >= gone - from) q.age = LIFE; q.dyes = vapour; q.x = x + Math.cos(a) * r; q.y = y + 5 + 30 * g * high + Math.sin(a * 3 + q.ph * .2) * .35; q.z = z + Math.sin(a) * r; q.size = on ? q.big * (.35 + .65 * Math.min(1, on * .9)) : 0; q.shown = 20 + 15.4 * (on / (gone - from)) ** 1.5; q.turn = q.first + on * .35; });
    // what the shock wave tears off the ground, three rows of it one behind the other
    put(count(96), 7.6, y, (q, t, i, k) => { const a = k * 6.2832 + q.ph * .02, r = Math.max(2, front(t, speed) - 2 - (i % 3) * 3.2 * G); if (t > SEEN - .3) q.age = LIFE; q.x = x + Math.cos(a) * r; q.z = z + Math.sin(a) * r; q.floor = ground(q.x, q.z);
      q.size = q.big * Math.min(1.25, .3 + t * .8); q.y = q.floor + q.size * (.16 + .1 * (i % 3)); q.shown = Math.min(35.5, 21.5 + t * 4.4 + (q.ph - 3.14) * .3); q.turn = q.first - t * 1.6; lit(q, Math.cos(a) * .7, .55, Math.sin(a) * .7, 0x7a6b54, 0xe4d6bd); }, true);
    // pieces of the ground, burning, thrown far out
    for (let i = 0; i < 9; i++) { const a = i * .698 + rnd(-.25, .25), v = rnd(16, 38) * hard; trails.push({ at: P(x, y + 4 * G, z), v: P(Math.cos(a) * v, rnd(20, 38) * hard, Math.sin(a) * v), left: rnd(1.9, 3.2) * hard, next: 0, size: rnd(3, 5) * hard, floor: y, has }); }
    // the first second: a ball that is only light
    for (let i = 0; i < 4; i++) ball(P(x + rnd(-2, 2) * G, y + (6 + i * 1.5) * G, z + rnd(-2, 2) * G), P(rnd(-3, 3) * G, 9 * G, rnd(-3, 3) * G).divideScalar(slow), (30 - i * 3) * G, 1.5 * slow, y, has.dyes, { wait: i * .03 });
    const at = P(x, y + 9 * G, z); add('puff', { at, size: 46 * G, grow: 1.5, life: .5 * slow, color: has.flash, glow: true, hold: .35 }); add('puff', { at: P(x, y + 12 * G, z), size: 17 * G, grow: 1.9, life: 1.7 * slow, color: has.flash, glow: true, hold: .3 }); add('puff', { at, size: 40 * G, grow: 1.7, life: 3.6 * slow, color: has.glow, alpha: .42, glow: true });
    for (let i = 0; i < 70; i++) { const a = rnd(0, 6.28), e = rnd(.1, 1.3), v = rnd(24, 62) * hard; add('chip', { at: P(x, y + 3 * G, z), v: P(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v), size: [.09 * hard, .09 * hard, .5 * hard], streak: .03, color: one(has.sparks), life: rnd(.8, 2.2) * hard, fall: 17, glow: true }); }
    // light on the land, and later the land is black
    const shine = carpet(x, z, 60 * G, 'lit', has.lit, true), soot = carpet(x, z, 24 * G, 'burnt'); playFor(3200 * slow, p => { shine.material.opacity = (1 - p) ** 1.6; }, shine); playFor(30000, (p, t) => { soot.material.opacity = .94 * Math.min(1, t * 1.4) * Math.min(1, (1 - p) * 5); }, soot);
    if (G > 3 && camera.far < 2500) { const was = camera.far; camera.far = 2500; camera.updateProjectionMatrix(); playFor(LIFE * 1000, () => {}).then(() => { if (camera.far === 2500) { camera.far = was; camera.updateProjectionMatrix(); } }); }      // (a small map is not seen farther than two hundred metres)
    // then ash comes down round you, some of it still burning
    let next = .9; playFor(LIFE * 1000, (p, t) => { right.set(1, 0, 0).applyQuaternion(camera.quaternion); const me = camera.position; if (Math.hypot(me.x - x, me.z - z) > 130 * G) return;
      while (t > next) { next += .035; const hot = Math.random() < .3; add('puff', { at: P(me.x + rnd(-16, 16), me.y + rnd(3, 9), me.z + rnd(-16, 16)), v: P(rnd(.2, 1.4), rnd(-2.2, -1.1), rnd(-.5, .8)), size: hot ? rnd(.02, .045) : rnd(.03, .07), life: rnd(2.2, 3.6), color: hot ? has.ember : 0x4d4741, glow: hot, alpha: .85, hold: .6 }); } });
    return true;
  }
  // One of the specks' pictures (or one of your own) laid over the land, up and down the hills.
  function carpet(x, z, r, shape, color = 0xffffff, glow = false) {
    const hill = MAP_TERRAIN[activeMapName], n = hill ? Math.min(88, Math.max(28, Math.round(r / 3))) : 1, up = Math.max(1, r / 60), g = new THREE.PlaneGeometry(2 * r, 2 * r, n, n), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, hill ? hill(x + p.getX(i), z - p.getY(i)) + .22 * up : .06);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: shape.isTexture ? shape : PVP_SPECKS.pictureOf(shape), color, opacity: 0, transparent: true, depthWrite: false, toneMapped: false, fog: !glow, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.name = 'on-the-ground'; m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.raycast = () => {}; return m;
  }
  function tick(dt) {
    if (epoch !== matchEpoch) { epoch = matchEpoch; clear(); }                                   // another match
    for (let i = trails.length - 1; i >= 0; i--) {             // the larger bits burn, and leave smoke on their way
      const t = trails[i]; if ((t.left -= dt) <= 0) { trails.splice(i, 1); continue; }
      t.v.y -= 20 * dt; t.at.addScaledVector(t.v, dt); if (t.at.y < t.floor) { trails.splice(i, 1); continue; }
      if ((t.next -= dt) > 0) continue; t.next = .018 * Math.max(1, t.size * .5);
      PVP_SPECKS.add('puff', { at: t.at, size: .13 * t.size, life: .14, color: t.has.ember, glow: true }); PVP_SPECKS.add('puff', { at: t.at, v: P(0, .5, 0), size: .15 * t.size, grow: 3, life: rnd(.45, .8), color: t.has.smoke, alpha: .34 });
    }
    for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
    if (!mesh) return;
    for (let i = live.length - 1; i >= 0; i--) { const b = live[i]; b.age += dt; if (b.age >= b.life) { live.splice(i, 1); continue; } if (b.path) b.path(b, Math.max(0, b.age)); else if (b.age > 0) { const slow = Math.exp(-b.drag * b.age); b.vy -= b.fall * dt; b.x += b.vx * slow * dt; b.y += (b.vy * slow + b.rise) * dt; b.z += b.vz * slow * dt; } }
    camera.getWorldPosition(sky); for (const b of live) b.far = (b.x - sky.x) ** 2 + (b.y - sky.y) ** 2 + (b.z - sky.z) ** 2; live.sort((p, q) => q.far - p.far);      // what is behind first
    let n = 0; for (const b of live) { if (b.age < 0) continue; const t = b.age / b.life; leaf.setXYZW(n, b.x, b.y, b.z, b.path ? b.size : b.size * (1 + .16 * t)); dye.setXYZW(n, ...b.dyes); look.setXYZW(n++, Math.min(35, b.path ? b.shown : 36 * (1 - (1 - t) ** 1.35)), b.turn, b.mirror, b.floor); }
    mesh.geometry.instanceCount = n; mesh.visible = n > 0 || first-- > 0; if (n) leaf.needsUpdate = look.needsUpdate = dye.needsUpdate = true;
  }
  function clear() { live.length = trails.length = later.length = 0; }
  if (typeof Image === 'function') setTimeout(() => (window.requestIdleCallback || (go => go()))(fetchPicture), 1800);      // (after the first screen, and long before the first grenade)
  return { burst, nuke, cold, gas, brace, front, seenFrom, glare, gust: gust.value, carpet, bows, gale, tick, clear, NOISE, get ready() { return here; }, get count() { return live.length; } };
})();
