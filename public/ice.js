// ── What cold looks like ─────────────────────────────────────────────────────────────────────────
// Ice is crystals here: cut shapes that light goes through. What stands behind them is seen bent, paler and a little blue; the cut faces catch the sky and the sun, and inside are clouds of small
// bubbles and white veins. (On phones it is not bent, only seen through.) Cold air is the gas of blast.js, white and heavy: it falls and runs out along the ground.
// Only looks: what cold does to somebody is in game/cold.js.
//   PVP_ICE.ball(r, color)                       a ball of ice in flight, r metres to its longest points
//   PVP_ICE.flies(mesh, from, to, r, floor)      what it leaves behind on its way
//   PVP_ICE.burst(at, r, { floor, normal, lasts })   it goes off: crystals shoot out of the ground (or the wall), frost runs over it and stays for `lasts` ms
//   PVP_ICE.chips(at, n, big, away)              pieces that fly
//   PVP_ICE.strike(at, normal, big), .mark(at, normal)   an icicle meets something: chips and a breath of cold; the frost it leaves on a wall
//   PVP_ICE.on(mesh, much)                       ice on a body, 0 to 1: on the legs, then on arms and chest; 1: a block round all of it
//   PVP_ICE.crack(mesh, at, much)                the block is hit, or is about to go
//   PVP_ICE.off(mesh, wild)                      it breaks into pieces (wild: thrown far)
//   PVP_ICE.me(much), .meCracks(much), .meFree() the ice round your own eyes
//   PVP_ICE.ready()                              everything is made and known to the graphics card
//   PVP_ICE.tick(dt)   PVP_ICE.clear()
window.PVP_ICE = (() => {
  'use strict';
  const P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0], UP = P(0, 1, 0), FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2);
  const add = (...a) => PVP_SPECKS.add(...a), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = P(0, 0, 0), S = P(1, 1, 1), low = () => !!window.PVP_BATTLE_SIM?.lowEffects;

  // ── the paint ──
  const seen = { value: null }, wide = { value: new THREE.Vector2(1, 1) }, lens = { value: 0 }, day = { value: P(1, 1, 1) }, shine = { value: P(.4, .8, .4) }, corner = new THREE.Vector2();
  let copy = null, copied = -1;
  // What is drawn so far, once for each picture: the ice shows it bent.
  function look(r) {
    const n = r.info.render.frame; if (copied === n) return; copied = n;
    const strong = sun.intensity * .42 + mapAmbient.intensity * .5 + mapSkyFill.intensity * .4, light = Math.max(.34, Math.min(1, strong)); day.value.set(light, light, light); shine.value.copy(sun.position).normalize();
    if (isTouchUI() || r.getRenderTarget()) { lens.value = 0; return; }
    r.getDrawingBufferSize(wide.value); if (copy?.image.width !== wide.value.x || copy.image.height !== wide.value.y) { copy?.dispose(); seen.value = copy = new THREE.FramebufferTexture(wide.value.x, wide.value.y); copy.minFilter = copy.magFilter = THREE.LinearFilter; }
    r.copyFramebufferToTexture(corner, copy); lens.value = 1;
  }
  const NOISE = 'float some(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec4 h=i.x+vec4(0.,1.,0.,1.)+57.*(i.y+vec4(0.,0.,1.,1.))+113.*i.z;vec4 u=fract(sin(h)*43758.5453),v=fract(sin(h+113.)*43758.5453),w=mix(u,v,f.z);return mix(mix(w.x,w.y,f.x),mix(w.z,w.w,f.x),f.y);}';
  const BREAKS = 'float breaks(vec3 q){vec3 i=floor(q),f=fract(q);float a=9.,b=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(float(x),float(y),float(z)),h=i+g;vec3 r=fract(sin(vec3(dot(h,vec3(127.1,311.7,74.7)),dot(h,vec3(269.5,183.3,246.1)),dot(h,vec3(113.5,271.9,124.6))))*43758.5453);float d=length(g+r-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}';      // 0 where two pieces meet
  // root: the point its crystal grows from, when: at what `grow` it begins (below 0: it climbs straight up with it). glow: light of its own. crack: 0 whole, 1 about to go.
  function paint({ many = false, glow = 0, bent = .052, milk = .07 } = {}) {
    return new THREE.ShaderMaterial({ uniforms: { seen, wide, lens, day, shine, bent: { value: bent }, milk: { value: milk }, grow: { value: 1 }, crack: { value: 0 }, glow: { value: glow }, left: { value: 1 } }, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false, defines: many ? { MANY: 1 } : { GROWS: 1 },
      vertexShader: `${many ? 'attribute float own;' : 'attribute vec3 root;attribute float when;'}attribute vec3 rim3;uniform float grow;varying vec3 at,n,to,cut;varying float each;
        void main(){vec3 p=position;mat4 m=modelMatrix;each=0.;
        #ifdef MANY
          m=modelMatrix*instanceMatrix;each=own;
        #else
          p=mix(root,position,when<0.?grow:smoothstep(when,when+.3,grow));
        #endif
        cut=rim3;at=p;vec4 w=m*vec4(p,1.);n=mat3(m)*normal;to=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `uniform sampler2D seen;uniform vec2 wide;uniform vec3 day,shine;uniform float lens,crack,glow,left,bent,milk;varying vec3 at,n,to,cut;varying float each;${NOISE}${many || glow ? '' : BREAKS}
        void main(){vec3 q=at+each*7.3,see=normalize(to),N=normalize(n);if(dot(N,see)<0.)N=-N;
          vec3 rough=vec3(some(q*7.),some(q*7.+19.),some(q*7.+41.))-.5;N=normalize(N+rough*.34);float face=max(dot(N,see),0.),rim=pow(1.-face,3.4);
          float cloud=smoothstep(.5,.86,some(q*2.6)*.62+some(q*9.)*.38),broke=0.;
          ${many || glow ? '' : 'if(crack>0.||lens>.5)broke=(1.-smoothstep(.006,.03+.05*crack,breaks(q*vec3(1.5,1.1,1.5)+27.)))*(.2+.8*crack);if(crack>.3)broke+=(1.-smoothstep(.01,.03+.05*crack,breaks(q*3.4+60.)))*crack*.8;'}
          vec3 near=cut/max(fwidth(cut),vec3(1e-5));vec3 wide3=fwidth(cut);float edge=(1.-smoothstep(.3,2.,min(near.x,min(near.y,near.z))))*(1.-smoothstep(.012,.05,max(wide3.x,max(wide3.y,wide3.z))));
          float white=clamp(milk+.42*cloud+.95*broke+.5*rim+.42*edge,0.,1.);vec3 snow=day*vec3(.86,.955,1.);
          vec3 c;float thick=1.;
          if(lens>.5){vec2 here=gl_FragCoord.xy/wide,bend=-(viewMatrix*vec4(N,0.)).xy*bent*(1.+rim);c=vec3(texture2D(seen,here+bend*.93).r,texture2D(seen,here+bend).g,texture2D(seen,here+bend*1.08).b)*vec3(.60,.86,1.)+vec3(0.,.02,.05)*day;c=mix(c,snow,white*.86);}
          else{c=mix(day*vec3(.50,.80,.98),snow,white);thick=.42+.58*white;}
          vec3 half_=normalize(see+shine);float lit=max(dot(N,half_),0.),glint=pow(lit,110.)*1.1+pow(lit,12.)*.10;
          c+=day*(glint+rim*vec3(.10,.17,.22));c=mix(c,vec3(.74,.94,1.),glow*(.35+.65*face));gl_FragColor=vec4(min(c,vec3(1.)),clamp(thick+glint,0.,1.)*left);}` });
  }
  const seeing = r => look(r);

  // ── the shapes ──
  // A crystal from `foot` along `way`: six uneven sides, a slanted point. Into: lists of corners, one side after the other (each side flat).
  function crystal(into, foot, way, long, thick, { sides = 6, tip = .3, when = 0, climbs = false, blunt = 0 } = {}) {
    const dir = way.clone().normalize(), a = P(1, 0, 0); if (Math.abs(dir.x) > .9) a.set(0, 0, 1); a.cross(dir).normalize(); const b = dir.clone().cross(a), turn = rnd(0, 6.28), ring = [];
    for (let i = 0; i < sides; i++) { const t = turn + (i + rnd(-.16, .16)) / sides * 6.2832; ring.push([Math.cos(t), Math.sin(t), rnd(.8, 1.16)]); }
    const on = (i, up, wide_) => { const [c, s, k] = ring[i % sides]; return foot.clone().addScaledVector(dir, up * long).addScaledVector(a, c * k * thick * wide_).addScaledVector(b, s * k * thick * wide_); };
    const top = foot.clone().addScaledVector(dir, long).addScaledVector(a, rnd(-.3, .3) * thick).addScaledVector(b, rnd(-.3, .3) * thick), neck = ring.map(() => 1 - tip * rnd(.75, 1.2));
    const EDGES = { low: [1, 1, 0, 0, 1, 0, 0, 1, 1], high: [1, 0, 1, 0, 1, 1, 0, 0, 1], tip: [1, 0, 0, 0, 1, 0, 0, 0, 1] };      // (each corner knows which sides of its triangle are cut edges: the diagonal of a face is none)
    const put = (kind, ...corners) => { into.rim.push(...EDGES[kind]); for (const c of corners) { into.at.push(c.x, c.y, c.z); into.root.push(...(climbs ? [c.x, foot.y, c.z] : [foot.x, foot.y, foot.z])); into.when.push(climbs ? -1 : when); } };
    for (let i = 0; i < sides; i++) { const j = i + 1, n0 = neck[i], n1 = neck[j % sides], a0 = on(i, 0, .8), a1 = on(j, 0, .8), b0 = on(i, n0, 1), b1 = on(j, n1, 1);
      put('low', a0, a1, b1); put('high', a0, b1, b0); if (blunt) { const c0 = on(i, 1, blunt), c1 = on(j, 1, blunt); put('low', b0, b1, c1); put('high', b0, c1, c0); put('tip', c0, c1, top); } else put('tip', b0, b1, top); }
  }
  function shape(fill) { const into = { at: [], root: [], when: [], rim: [] }; fill(into); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(into.at, 3)); g.setAttribute('root', new THREE.Float32BufferAttribute(into.root, 3)); g.setAttribute('when', new THREE.Float32BufferAttribute(into.when, 1)); g.setAttribute('rim3', new THREE.Float32BufferAttribute(into.rim, 3)); g.computeVertexNormals(); return g; }
  const kept = new Map(), once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };      // (each shape and each paint is made once and kept)
  const lean = (a, tilt) => P(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt));

  // A block round somebody 1.8 m tall who faces +Z and holds a gun out in front: one thick crystal, others leaning on it all round.
  const block = n => once('block' + n, () => shape(into => {
    crystal(into, P(0, -.04, .04), P(rnd(-.03, .03), 1, .02), 2.18, .6, { sides: 7, tip: .2, climbs: true, blunt: .5 });
    crystal(into, P(.05, 1.12, .3), P(rnd(-.1, .1), .04, 1), .86, .24, { tip: .45, when: .62 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + rnd(-.25, .25), tall = i % 3 === 0 ? rnd(1.25, 1.65) : rnd(.45, 1); crystal(into, P(Math.cos(a) * .44, -.05, Math.sin(a) * .44), lean(a, rnd(.14, .5)), tall, .12 + tall * .11, { tip: rnd(.28, .5), when: rnd(0, .3) }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + rnd(-.4, .4), y = rnd(.85, 1.75); crystal(into, P(Math.cos(a) * .4, y, Math.sin(a) * .4), lean(a, rnd(.5, 1.15)), rnd(.32, .6), rnd(.09, .16), { sides: 5, tip: .5, when: .35 + y * .2 }); }
  }));
  // What sits on a leg, an arm or a chest that is getting cold: a handful of small crystals
  const crust = (kind, [r, y0, y1, n, big]) => once('crust ' + kind, () => shape(into => { for (let i = 0; i < n; i++) { const a = i * 2.4 + rnd(-.3, .3), y = y0 + (y1 - y0) * (i + .5) / n; crystal(into, P(Math.cos(a) * r, y, Math.sin(a) * r), lean(a, rnd(.7, 1.5)), rnd(.7, 1.3) * big, rnd(.34, .5) * big, { sides: 5, tip: .55, when: (i / n) * .6 }); } }));
  // A ball: crystals in all directions out of one middle
  const star = () => once('star', () => shape(into => { for (let i = 0; i < 22; i++) { const y = 1 - 2 * (i + .5) / 22, a = i * 2.39996, out = Math.sqrt(1 - y * y); crystal(into, P(0, 0, 0), P(Math.cos(a) * out, y, Math.sin(a) * out), i % 3 ? rnd(.55, .78) : rnd(.86, 1), i % 3 ? .19 : .14, { sides: 5, tip: .55 }); } }));

  // ── many at a time: the crystals that stand in the ground, and the pieces ──
  const crowds = {};
  function crowd(kind) {
    if (crowds[kind]) return crowds[kind];
    const most = kind === 'spike' ? 260 : 460, g = shape(into => kind === 'spike' ? crystal(into, P(0, 0, 0), UP, 1, .15, { tip: .34 }) : crystal(into, P(0, -.5, 0), UP, 1, .3, { sides: 4, tip: .5 })), own = new THREE.InstancedBufferAttribute(new Float32Array(most), 1);
    g.setAttribute('own', own); const mesh = new THREE.InstancedMesh(g, paint({ many: true }), most); mesh.count = 0; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.noSmooth = true; mesh.renderOrder = 2; mesh.name = 'ice'; mesh.onBeforeRender = seeing; scene.add(mesh);
    return crowds[kind] = { mesh, own, most, live: [] };
  }
  const put = (kind, x) => { const { live, most } = crowd(kind); if (live.length >= most) live.shift(); live.push(Object.assign({ age: 0, own: Math.random() * 10 }, x)); return x; };

  // ── frost on the ground: ferns of ice that grew outwards ──
  function ferns(size) {
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), m = size / 2, fog = x.createRadialGradient(m, m, 0, m, m, m); for (const [r, a] of [[0, .93], [.42, .84], [.66, .58], [.84, .2], [1, 0]]) fog.addColorStop(r, `rgba(236,248,255,${a})`); x.fillStyle = fog; x.fillRect(0, 0, size, size); x.lineCap = 'round';
    const needle = (px, py, a, long, thick, o) => { x.lineWidth = thick; x.strokeStyle = `rgba(255,255,255,${o})`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * long, py + Math.sin(a) * long); x.stroke(); };
    // (blown outwards: streaks from the middle, and at the rim feathers of needles)
    for (let i = 0; i < 620; i++) { const a = rnd(0, 6.2832), r0 = m * Math.sqrt(Math.random()) * .74, long = m * rnd(.08, .24), px = m + Math.cos(a) * r0, py = m + Math.sin(a) * r0, way = a + rnd(-.22, .22), thick = size * rnd(.0008, .0026); needle(px, py, way, long, thick, rnd(.16, .6));
      if (i % 3) continue; for (let k = 0; k < 7; k++) { const u = rnd(.25, 1), side = Math.random() < .5 ? -1 : 1; needle(px + Math.cos(way) * long * u, py + Math.sin(way) * long * u, way + side * rnd(.6, 1.15), long * rnd(.14, .34) * (1.2 - u * .6), thick * .7, rnd(.25, .7)); } }
    for (let i = 0; i < 1500; i++) { const a = rnd(0, 6.28), r = m * Math.sqrt(Math.random()) * .97, b = size * rnd(.0006, .0026); x.fillStyle = `rgba(255,255,255,${rnd(.15, .8)})`; x.fillRect(m + Math.cos(a) * r, m + Math.sin(a) * r, b, b); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const rime = () => once('rime', () => ferns(isTouchUI() ? 512 : 1024));
  PVP_SPECKS.more({ rime: { shape: () => new THREE.PlaneGeometry(2, 2), flat: true, look: () => ferns(256) } });
  const tint = (...c) => c.reduce((n, v) => n << 8 | Math.round(255 * v * Math.min(1, day.value.x + .06)), 0), grey = () => tint(1, 1, 1);      // (what is white by day is not white by night)
  // The ground round a place at height y: how high it is at x, z (null: none there, or on another storey), and whether a wall stands between. What is near is looked up once.
  function landRound(at, r, y) {
    const near = wallColliders.filter(b => b.max.x > at.x - r && b.min.x < at.x + r && b.max.z > at.z - r && b.min.z < at.z + r && b.max.y > y - 2), steps = near.filter(b => b.max.y < y + .6 && _standable(b)), walls = near.filter(b => b.max.y > y + 1 && b.min.y < y + .9), T = MAP_TERRAIN[activeMapName], line = new THREE.Ray(P(at.x, y + .9, at.z), P(0, 0, 0)), hit = P(0, 0, 0);
    return {
      height(x, z) { let h = y > -.6 && floorExistsAt(x, z) ? 0 : -1000; if (T) h = Math.max(h, T(x, z)); const ramp = rampFloorAt(x, z, y); if (ramp) h = Math.max(h, ramp.y); for (const b of steps) if (b.max.y > h && x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z) h = b.max.y; return Math.abs(h - y) < .5 + (T ? .7 : .3) * Math.hypot(x - at.x, z - at.z) ? h : null; },
      open(x, z) { const far = line.direction.set(x - at.x, 0, z - at.z).length(); if (far < .3) return true; line.direction.divideScalar(far); return !walls.some(b => line.intersectBox(b, hit) && hit.distanceTo(line.origin) < far); },
    };
  }
  function frost(at, y, r, lasts, land) {
    const n = isTouchUI() ? 10 : 16, wide = r * 1.1, g = new THREE.PlaneGeometry(2 * wide, 2 * wide, n, n).rotateX(-Math.PI / 2), p = g.attributes.position, there = new Float32Array(p.count), up = MAP_TERRAIN[activeMapName] ? .2 : .05;
    for (let i = 0; i < p.count; i++) { const x = at.x + p.getX(i), z = at.z + p.getZ(i), h = land.height(x, z); there[i] = h !== null && land.open(x, z) ? 1 : 0; p.setY(i, (h ?? y) - y + up); }
    g.setAttribute('there', new THREE.BufferAttribute(there, 1));
    const grow = { value: 0 }, m = new THREE.MeshBasicMaterial({ map: rime(), color: grey(), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }), mesh = new THREE.Mesh(g, m); mesh.position.set(at.x, y, at.z); mesh.name = 'frost-on-the-ground'; mesh.raycast = () => {};
    m.onBeforeCompile = s => { s.uniforms.uGrow = grow; s.vertexShader = 'attribute float there;varying float vThere;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvThere = there;'); s.fragmentShader = 'uniform float uGrow;varying float vThere;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 fromMiddle = vMapUv - .5; float way = atan(fromMiddle.y, fromMiddle.x), edge = uGrow * (1. + .10 * sin(way * 7.) + .07 * sin(way * 17. + 2.)); diffuseColor.a *= (1. - smoothstep(edge - .16, edge, length(fromMiddle) * 2.)) * smoothstep(.4, .85, vThere);`); };
    m.customProgramCacheKey = () => 'frost-on-the-ground';
    playFor(lasts + 900, (p, t) => { grow.value = 1.25 * (1 - (1 - Math.min(1, t / .38)) ** 2); m.opacity = 1 - Math.max(0, (t * 1000 - lasts) / 900); }, mesh);
  }

  // ── it goes off ──
  const heightAt = (x, z, y) => { const g = getGroundEyeY(x, z, y + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT; return g > -1000 ? g : null; };
  function burst(at, r, { floor = -1000, normal = null, lasts = 3000 } = {}) {
    if (low()) return;
    const far = at.distanceTo(camera.position), high = at.y - floor, onGround = floor > -1000 && high < r * .85, land = onGround && far < 120 ? landRound(at, r * 1.15, floor) : null, k = r / 5, few = isTouchUI() ? .55 : 1, dim = Math.max(.5, day.value.x), pale = c => { const f = v => Math.round(v * dim); return f(c >> 16) << 16 | f(c >> 8 & 255) << 8 | f(c & 255); };
    PVP_BLAST.cold(at, k, floor, onGround, [pale(0x9fd6f5), pale(0xffffff), pale(0xdaf0fb), 2], few);
    add('puff', { at, size: r * .62, grow: 1.5, life: .1, color: 0xf2fcff, glow: true, hold: .5 }); add('puff', { at, size: r * .95, grow: 1.25, life: .42, color: 0x6fc8ff, alpha: .55, glow: true });
    if (onGround) { const ground = P(at.x, floor + .05, at.z), run = Math.sqrt(Math.max(.2, 1 - (high / r) ** 2)) * r; add('lit', { at: ground, turn: FLAT, size: run * .85, life: .55, color: 0x7fd2ff, alpha: .8, glow: true }); add('ring', { at: ground, turn: FLAT, size: run * .16, grow: 5.4, life: .42, color: 0xdff6ff, alpha: .75, glow: true }); if (land) frost(at, floor, run, lasts, land); }
    if (far > 110) return;
    // the crystals: a crown that stands where the ground was thrown up, the tallest a little way out, all leaning away from the middle
    const spikes = (n, foot, axis, reach, tall, height) => { const a0 = P(1, 0, 0); if (Math.abs(axis.x) > .9) a0.set(0, 0, 1); a0.cross(axis).normalize(); const b0 = axis.clone().cross(a0);
      for (let i = 0; i < n; i++) { const a = i * 2.39996 + rnd(-.2, .2), d = Math.sqrt((i + .6) / n) * reach, side = a0.clone().multiplyScalar(Math.cos(a)).addScaledVector(b0, Math.sin(a)), foot_ = foot.clone().addScaledVector(side, d); if (height) { const y = land.height(foot_.x, foot_.z); if (y === null || !land.open(foot_.x, foot_.z)) continue; foot_.y = y; }
        if (foot_.distanceTo(camera.position) < 1.9 && height) continue;      // (not in your own eyes)
        const u = d / reach, crown = .26 + .92 * Math.exp(-(((u - .82) / .27) ** 2)), long = tall * crown * rnd(.65, 1.2) * (i % 4 ? .66 : 1), dir = axis.clone().addScaledVector(side, .25 + u * rnd(.55, .95)).normalize();
        put('spike', { at: foot_.addScaledVector(dir, -.12 * long), turn: new THREE.Quaternion().setFromUnitVectors(UP, dir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, rnd(0, 6.28))), long: long * 1.12, thick: long * rnd(.8, 1.25) + .12, wait: .02 + u * .13 + rnd(0, .04), life: lasts / 1000 + rnd(-.35, .25), y: foot.y }); } };
    const near = far < 45 ? 1 : .5; if (onGround) spikes(Math.round((14 + 22 * k) * few * near), P(at.x, floor, at.z), UP, r * .78, 1.75 * k, true); else if (normal) spikes(Math.round((9 + 9 * k) * few * near), at.clone().addScaledVector(normal, -.28), normal, Math.min(1.5, r * .32), .95 * Math.sqrt(k), false);
    chips(at, Math.round((16 + 20 * k) * few * near), .8 + .5 * k, null, floor);
    if (far < 60) for (let i = 0, n = Math.round(44 * few * Math.min(1.3, k)); i < n; i++) { const a = rnd(0, 6.28), d = r * Math.sqrt(Math.random()); add('gem', { at: P(at.x + Math.cos(a) * d, at.y + rnd(-.3, 1.6) * k, at.z + Math.sin(a) * d), v: P(rnd(-.4, .4), rnd(-.7, .5), rnd(-.4, .4)), size: rnd(.008, .024), life: rnd(1, 2.8), hold: .3, color: one([0xffffff, 0xd6f3ff, 0xaee4ff]), glow: true, spin: 6 }); }
  }
  // Pieces of ice, thrown about (away: more to that side); they fall, jump once or twice, lie there and melt.
  function chips(at, n, big = 1, away = null, floor = null) {
    if (low()) return; const ground = floor ?? heightAt(at.x, at.z, at.y) ?? -1000;
    for (let i = 0; i < n; i++) { const v = P(rnd(-1, 1), rnd(-.15, 1.1), rnd(-1, 1)).normalize().multiplyScalar(rnd(2.4, 7.5) * Math.sqrt(big)); if (away) v.addScaledVector(away, rnd(1, 4)); const size = rnd(.05, .17) * big; put('bit', { at: at.clone().addScaledVector(v, .02), v, turn: new THREE.Quaternion().random(), axis: P(0, 0, 0).randomDirection(), spin: rnd(4, 16), long: size * rnd(1, 2.1), thick: size, life: rnd(1.3, 2.7), y: ground }); }
  }
  // Ice meets something: chips, a breath of cold, frost where it struck
  function strike(at, normal = null, big = 1) {
    chips(at, Math.round(5 + 5 * big), .55 * big, normal); add('puff', { at, size: .16 * big, grow: 3.2, life: .34, color: 0xe6f7ff, alpha: .6 }); add('puff', { at, size: .2 * big, grow: 1.5, life: .12, color: 0xaee6ff, glow: true });
    for (let i = 0; i < 7; i++) add('gem', { at, v: P(rnd(-1.6, 1.6), rnd(-.2, 1.8), rnd(-1.6, 1.6)), size: rnd(.008, .02), life: rnd(.4, .9), fall: 2, color: 0xe2f7ff, glow: true, spin: 9 });
    if (normal) mark(at, normal, big);
  }
  const mark = (at, normal, big = .55) => add('rime', { at: at.clone().addScaledVector(normal, .015), turn: new THREE.Quaternion().setFromUnitVectors(P(0, 0, 1), normal), size: rnd(.24, .36) * big, life: 9, hold: .7, color: grey() });

  // ── the ball ──
  let halo = null;
  function ball(r, color = 0x9fe4ff) {
    if (!warm) setTimeout(ready, 60); halo ||= PVP_SPECKS.pictureOf('puff'); const g = new THREE.Group(), core = new THREE.Mesh(star(), once('cold light', () => paint({ glow: .22, milk: .2 }))), soft = (c, size, o) => { const s = new THREE.Sprite(once('halo ' + c + o, () => new THREE.SpriteMaterial({ map: halo, color: c, opacity: o, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))); s.scale.setScalar(size); return s; };
    core.scale.setScalar(r); core.onBeforeRender = seeing; core.renderOrder = 2; g.add(core, soft(color, Math.min(2.4, r * 6), .34), soft(0xffffff, r * 1.5, .5)); g._spin = { x: 1.3, y: 2.1, z: .7 }; g._iceBall = r; g.name = 'ice-ball'; return g;
  }
  const way = P(0, 0, 0);
  function flies(mesh, from, to, r, floor = -1000) {
    if (low()) return; const far = way.subVectors(to, from).length(), dim = grey(), cold = tint(.76, .9, 1); mesh._gone = (mesh._gone || 0) + far; const step = Math.max(.16, r * .75), seen_ = to.distanceTo(camera.position) < 90;
    if (!seen_) return;
    while (mesh._gone > step) { mesh._gone -= step; const at = P(0, 0, 0).lerpVectors(to, from, far ? Math.min(1, mesh._gone / far) : 0); if (at.distanceToSquared(camera.position) < 7) continue;      // (not in your own eyes)
      add('puff', { at: P(at.x + rnd(-.3, .3) * r, at.y + rnd(-.3, .3) * r, at.z + rnd(-.3, .3) * r), v: P(rnd(-.25, .25), rnd(-.95, -.3), rnd(-.25, .25)), size: r * rnd(.5, .85), grow: 3, life: rnd(.7, 1.25), color: cold, alpha: .13, floor: floor + r * .4 });
      if (Math.random() < .7) add('gem', { at: P(at.x + rnd(-1, 1) * r, at.y + rnd(-1, 1) * r, at.z + rnd(-1, 1) * r), v: P(rnd(-.7, .7), rnd(-1.4, .1), rnd(-.7, .7)), size: rnd(.01, .022) * (1 + r), life: rnd(.5, 1.3), hold: .3, color: 0xdcf6ff, glow: true, spin: 7 });
      if (r > .2 && at.y - floor < 2.6) { mesh._frost = (mesh._frost || 0) + 1; if (mesh._frost % 3 === 0) add('rime', { at: P(at.x + rnd(-.3, .3), floor + .03, at.z + rnd(-.3, .3)), turn: FLAT.clone().multiply(Q.setFromAxisAngle(P(0, 0, 1), rnd(0, 6.28))), size: r * rnd(1.7, 2.5), life: 3.2, hold: .5, color: dim, alpha: .8 }); } }
    if (far > 0 && floor > -1000 && to.y - floor < 3.5) add('lit', { at: P(to.x, floor + .05, to.z), turn: FLAT, size: r * 5, life: .05, color: 0x4fb4f0, alpha: .16, glow: true, hold: 1 });
  }

  // ── on somebody ──
  // (each part: [how far from its middle, from which height to which, how many crystals, how large], and from how much ice on it has some, and how much more until it is full)
  const bodies = new Set(), PARTS = [['legL', [.13, -.7, -.12, 13, .27], 0, .36], ['legR', [.13, -.7, -.12, 13, .27], 0, .36], ['armL', [.1, -.52, -.08, 8, .17], .4, .3], ['armR', [.1, -.52, -.08, 8, .17], .4, .3], ['torso', [.24, .04, .52, 13, .25], .55, .35]];
  const icy = () => once('block paint', () => paint({ bent: .02, milk: .15 }));
  function on(mesh, much) {
    if (!mesh || low()) return; let I = mesh._ice; if (!I) { if (!(much > 0)) return; I = mesh._ice = { mesh, much: 0, want: 0, parts: null, block: null, next: 0 }; bodies.add(I); }
    if (much >= 1 && !I.block) {
      const b = I.block = new THREE.Mesh(block(Math.random() * 3 | 0), paint({ bent: .02, milk: .15 })), k = mesh._bodyScale || 1; b.material.uniforms.grow.value = 0; b.scale.setScalar(k); b.onBeforeRender = seeing; b.renderOrder = 2; b.raycast = () => {}; b.name = 'ice-block'; b.userData.noSmooth = true; mesh.add(b); I.born = performance.now(); I.pose = mesh.rotation.y;
      const at = mesh.getWorldPosition(P(0, 0, 0)); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; add('puff', { at: P(at.x + Math.cos(a) * .5, at.y + rnd(.1, 1.7), at.z + Math.sin(a) * .5), v: P(Math.cos(a) * rnd(.6, 1.6), rnd(-.5, .3), Math.sin(a) * rnd(.6, 1.6)), size: rnd(.22, .4), grow: 2.6, life: rnd(.5, .95), color: grey(), alpha: .42 }); }
      add('puff', { at: P(at.x, at.y + 1, at.z), size: 1.15, grow: 1.3, life: .16, color: 0xc9f0ff, glow: true });
    }
    I.want = much;
  }
  function crust_(I, much) {                             // the small ones, on the parts that move
    const rig = I.mesh._rig; if (!rig) return; if (!I.parts) { I.parts = []; for (const [name, size, from, span] of PARTS) { const part = rig[name]; if (!part?.add) continue; const m = new THREE.Mesh(crust(name, size), paint({ milk: .22 })); m.onBeforeRender = seeing; m.renderOrder = 2; m.raycast = () => {}; m.name = 'ice-crust'; m.userData.noSmooth = true; part.add(m); I.parts.push([m, from, span]); } }
    for (const [m, from, span] of I.parts) { m.visible = much > from; m.material.uniforms.grow.value = Math.min(1, (much - from) / span); }
  }
  function noCrust(I) { for (const [m] of I.parts || []) { m.parent?.remove(m); m.material.dispose(); } I.parts = null; }
  function crack(mesh, at, much = .25) { const I = mesh?._ice; if (!I?.block) return; const u = I.block.material.uniforms.crack; u.value = Math.min(1, u.value + much); if (at) chips(at, 7, .7); }
  function off(mesh, wild = 0) {
    const I = mesh?._ice; if (!I) return; bodies.delete(I); mesh._ice = null;
    noCrust(I); if (!I.block) return;
    I.block.parent?.remove(I.block); I.block.material.dispose(); if (low()) return;
    const at = mesh.getWorldPosition(P(0, 0, 0)), k = mesh._bodyScale || 1, ground = heightAt(at.x, at.z, at.y) ?? at.y, n = isTouchUI() ? 20 : 38;
    for (let i = 0; i < n; i++) { const a = i * 2.39996, y = (i + .5) / n * 2 * k, out = rnd(.25, .55) * k, size = rnd(.12, .34) * k; put('bit', { at: P(at.x + Math.cos(a) * out, at.y + y, at.z + Math.sin(a) * out), v: P(Math.cos(a) * rnd(1.2, 3.4) * (1 + wild), rnd(.4, 3.4) * (1 + wild * .5), Math.sin(a) * rnd(1.2, 3.4) * (1 + wild)), turn: new THREE.Quaternion().random(), axis: P(0, 0, 0).randomDirection(), spin: rnd(2, 9), long: size * rnd(1.1, 2.1), thick: size, life: rnd(1.6, 3.1), y: ground }); }
    for (let i = 0; i < 12; i++) { const a = rnd(0, 6.28); add('puff', { at: P(at.x + Math.cos(a) * .3, at.y + rnd(.2, 1.8) * k, at.z + Math.sin(a) * .3), v: P(Math.cos(a) * rnd(.5, 2), rnd(-.4, .5), Math.sin(a) * rnd(.5, 2)), size: rnd(.25, .45) * k, grow: 2.8, life: rnd(.5, 1), color: grey(), alpha: .4 }); }
    for (let i = 0; i < 24; i++) add('gem', { at: P(at.x + rnd(-.5, .5), at.y + rnd(.2, 1.9) * k, at.z + rnd(-.5, .5)), v: P(rnd(-2, 2), rnd(-.3, 2.2), rnd(-2, 2)), size: rnd(.01, .026), life: rnd(.6, 1.6), fall: 2.5, color: 0xe6f9ff, glow: true, spin: 9 });
  }

  // ── round your own eyes ──
  let mine = null;
  function me(much) {
    if (!mine) { if (!(much > 0) || low()) return; const g = new THREE.Group(), m = paint(); m.depthTest = false; m.uniforms.grow.value = 0; g.name = 'ice-round-me';
      const up = Math.tan(camera.fov * Math.PI / 360) * .5, side = up * camera.aspect, geometry = shape(into => { const n = 26; for (let i = 0; i < n; i++) { const a = (i + rnd(-.3, .3)) / n * 6.2832, c = Math.cos(a), s = Math.sin(a), k = 1.12 / Math.max(Math.abs(c), Math.abs(s)), foot = P(c * k * side, s * k * up, rnd(-.03, .03)), in_ = P(-c * side, -s * up, rnd(-.1, .1)).normalize(), long = up * (i % 3 ? rnd(.28, .46) : rnd(.55, .82)) * (s < -.4 ? 1.25 : 1);
        crystal(into, foot, in_.addScaledVector(P(-s, c, 0), rnd(-.5, .5)), long, long * rnd(.2, .3), { tip: .5, when: rnd(0, .6) }); } });
      const ice = new THREE.Mesh(geometry, m); ice.position.z = -.5; ice.frustumCulled = false; ice.renderOrder = 60; ice.onBeforeRender = seeing; ice.raycast = () => {}; g.add(ice); camera.add(g); mine = { g, ice, m, born: performance.now() }; }
    mine.want = much;
  }
  const meCracks = much => { if (mine) mine.m.uniforms.crack.value = Math.max(mine.m.uniforms.crack.value, much); };
  function meFree() {
    if (!mine) return; mine.g.removeFromParent(); mine.ice.geometry.dispose(); mine.m.dispose(); mine = null; if (low()) return;
    const ahead = P(0, 0, -1).applyQuaternion(camera.quaternion), right = P(1, 0, 0).applyQuaternion(camera.quaternion), up = P(0, 1, 0).applyQuaternion(camera.quaternion), ground = heightAt(camera.position.x, camera.position.z, camera.position.y - 1.6) ?? -1000;
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28, at = camera.position.clone().addScaledVector(ahead, 1.15).addScaledVector(right, Math.cos(a) * 1.05).addScaledVector(up, Math.sin(a) * .62), size = rnd(.04, .1); put('bit', { at, v: ahead.clone().multiplyScalar(rnd(1, 3.4)).addScaledVector(right, Math.cos(a) * rnd(1, 3)).addScaledVector(up, Math.sin(a) * rnd(.6, 2) + .8), turn: new THREE.Quaternion().random(), axis: P(0, 0, 0).randomDirection(), spin: rnd(4, 12), long: size * 1.8, thick: size, life: rnd(.8, 1.5), y: ground }); }
  }

  let epoch = 0;
  function tick(dt) {
    if (epoch !== matchEpoch) { epoch = matchEpoch; clear(); }
    const now = performance.now();
    for (const I of [...bodies]) {
      const { mesh } = I; if (!mesh.parent || !mesh.visible || mesh._ragdoll) { if (mesh.parent) off(mesh, .9); else { bodies.delete(I); mesh._ice = null; I.block?.material.dispose(); noCrust(I); } continue; }
      if (I.block) { const u = I.block.material.uniforms; u.grow.value = Math.min(1, (now - I.born) / 240); noCrust(I); continue; }
      I.much += (I.want - I.much) * Math.min(1, dt * (I.want > I.much ? 14 : 5)); if (I.want <= 0 && I.much < .06) { off(mesh); continue; } crust_(I, I.much);
      if (now > I.next && mesh.position.distanceToSquared(camera.position) < 2500) { I.next = now + 130; add('puff', { at: P(mesh.position.x + rnd(-.25, .25), mesh.position.y + rnd(.2, 1.3), mesh.position.z + rnd(-.25, .25)), v: P(rnd(-.2, .2), rnd(-.8, -.3), rnd(-.2, .2)), size: rnd(.12, .22), grow: 2.8, life: rnd(.6, 1), color: grey(), alpha: .3 }); }
    }
    if (mine) { mine.m.uniforms.grow.value = Math.min(mine.want, (now - mine.born) / 280); }
    const spikes = crowds.spike, bits = crowds.bit;
    if (spikes) { let n = 0; for (const s of spikes.live) { s.age += dt; if (s.age > s.life) { chips(V.copy(s.at).addScaledVector(P(0, 1, 0).applyQuaternion(s.turn), s.long * .4).clone(), 3, .5 + s.long * .22, null, s.y); continue; }
      const t = Math.max(0, s.age - s.wait), up = t < .1 ? t / .1 * 1.12 : 1 + .12 * Math.exp(-(t - .1) * 16) * Math.cos((t - .1) * 34), end = Math.min(1, (s.life - s.age) / .25), k = Math.max(.001, up * (.55 + .45 * end)); if (t <= 0) { spikes.live[n++] = s; continue; }
      spikes.live[n++] = s; s.matrix = M.compose(s.at, s.turn, S.set(s.thick, s.long * k, s.thick)).clone(); } spikes.live.length = n; draw(spikes, spikes.live.filter(s => s.matrix)); }
    if (bits) { let n = 0; for (const b of bits.live) { b.age += dt; if (b.age > b.life) continue; b.v.y -= 15 * dt; b.at.addScaledVector(b.v, dt); const rest = b.y + b.thick * .22; if (b.at.y < rest && b.v.y < 0) { b.at.y = rest; b.v.y *= -.28; b.v.x *= .55; b.v.z *= .55; b.spin *= .35; if (Math.abs(b.v.y) < .5) b.v.y = 0; }
      b.turn.premultiply(Q.setFromAxisAngle(b.axis, b.spin * dt)); const melt = Math.min(1, (b.life - b.age) / .6); b.matrix = M.compose(b.at, b.turn, S.set(b.thick * melt, b.long * melt, b.thick * melt)).clone(); bits.live[n++] = b; } bits.live.length = n; draw(bits, bits.live); }
  }
  function draw({ mesh, own }, list) { list.forEach((x, i) => { mesh.setMatrixAt(i, x.matrix); own.array[i] = x.own; }); mesh.count = list.length; if (list.length) mesh.instanceMatrix.needsUpdate = own.needsUpdate = true; }
  function clear() { for (const I of [...bodies]) { bodies.delete(I); I.mesh._ice = null; I.block?.parent?.remove(I.block); I.block?.material.dispose(); noCrust(I); } if (mine) { mine.g.removeFromParent(); mine.ice.geometry.dispose(); mine.m.dispose(); mine = null; } for (const k in crowds) { crowds[k].live.length = 0; crowds[k].mesh.count = 0; } }
  // The graphics card meets the paints before the first ball goes off (or that would stop the picture): when you hold such a weapon, or while somebody else's first ball is on its way.
  let warm = false;
  function ready() { if (warm) return; warm = true; for (const kind of ['spike', 'bit']) crowd(kind); const g = new THREE.Group(); g.add(new THREE.Mesh(block(0), icy()), ball(.3)); renderer.compile(g, camera, scene); rime(); }
  eachFrame('ice', dt => tick(dt), 'specks');
  return { ball, flies, burst, chips, strike, mark, on, crack, off, me, meCracks, meFree, tick, clear, ready, get count() { return Object.values(crowds).reduce((n, k) => n + k.live.length, 0); }, get bodies() { return bodies.size; } };
})();
