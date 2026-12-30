// ── The other way round ────────────────────────────────────────────────────────────────────────────
// What the Anti-Matter Rifle does. Where antimatter is, the world is its own negative: black is white, blue is orange, shadows shine. It bursts open, and then it falls in on itself, for matter and
// antimatter take each other away and leave nothing but light. (The rifle is looks-skins.js; the Antimatter Bomb, which is a hundred times as much of it, is antimatter.js.)
//   PVP_NEGATIVE.round(r)                   the round, for whoever makes the rounds (game/bullets.js)
//   PVP_NEGATIVE.flies(b, from, to)         it has come so far: the thin line behind it, white hot for a moment, with rings that open round it one after the other
//   PVP_NEGATIVE.hit(at, size, normal)      a ball of negative, black in the middle, its end in a flash, and two needles of light that fly apart. normal: of the wall, if it is one: out of that there is a bite then,
//                                           round as with a spoon
//   PVP_NEGATIVE.dress(material, front)     paint for the rifle: itself, or its negative, as far as front.value reaches from the magazine outwards. known(gun): tells every corner where on the gun it is
//   PVP_NEGATIVE.tick(dt)   .clear()   .ready()   .count
window.PVP_NEGATIVE = (() => {
  'use strict';
  const P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0], TAU = 6.2832, UP = P(0, 1, 0), Z = P(0, 0, 1), V = P(0, 0, 0), W = P(0, 0, 0), M = new THREE.Matrix4();
  const FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2), VIOLET = 0xb79cff;
  // Paint that turns round whatever is behind it: 1 - what was there. The graphics card does that by itself while it paints, there is no copy of the screen, so it costs phones nothing either.
  const TURNS = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, SHINES = { blending: THREE.AdditiveBlending };
  const paint = (uniforms, vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, ...more });
  const put = (shape, look, order) => { const o = new THREE.Mesh(shape, look); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = order; o.visible = false; o.userData.noSmooth = true; o.name = 'negative'; scene.add(o); return o; };
  const num = value => ({ value }), vec = () => ({ value: P(0, 0, 0) });

  // ── A few of each, used again and again. `t`: how old one is, in seconds; it is free when it is older than `life`
  const kinds = [];
  function pool(most, make, draw, kind = {}) {
    const all = []; kinds.push(Object.assign(kind, { all, draw }));
    return life => { let o = all.find(x => x.t >= x.life); if (!o) o = all.length < most ? all[all.push(make()) - 1] : all.reduce((a, b) => b.t / b.life > a.t / a.life ? b : a); o.t = 0; o.life = life; o.after = null; return o; };
  }

  // ── The ball. Of what stands behind it one sees the negative; its edge is a thin light, and its middle is black, for that is what light is when it is turned round. (The black lies behind a body that
  // stands in it, so the body stays white; on a wall it lies on the wall. It leaves the ground out.)
  const BALL_V = `uniform float now,rough;varying vec3 n,v;void main(){vec3 p=position;p*=1.+rough*sin(p.x*7.+now*33.)*sin(p.y*6.-now*29.)*sin(p.z*8.+now*25.);n=normalize(normalMatrix*normal);vec4 e=modelViewMatrix*vec4(p,1.);v=normalize(-e.xyz);gl_Position=projectionMatrix*e;}`;
  let round_ = null; const sphere = () => round_ ||= new THREE.SphereGeometry(1, 48, 32);
  const balls = {}, ball_ = pool(10, () => {
    const u = { now: num(0), rough: num(.03), bright: num(1), tint: { value: new THREE.Color(.80, .72, 1) } };
    return { u, turn: put(sphere(), paint(u, BALL_V, 'varying vec3 n,v;void main(){gl_FragColor=vec4(vec3(smoothstep(0.,.10,abs(dot(normalize(n),normalize(v))))),1.);}', { ...TURNS, side: THREE.FrontSide }), 8),
      rim: put(sphere(), paint(u, BALL_V, 'uniform float bright;uniform vec3 tint;varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4((tint*pow(f,2.6)*.75+vec3(pow(f,9.))*1.2)*bright,1.);}', { ...SHINES, side: THREE.FrontSide }), 10),
      hole: put(new THREE.PlaneGeometry(2, 2), paint(Object.assign(u, { floor: num(-1000), deep: num(1) }), 'varying vec2 q;varying float y;void main(){q=position.xy;vec4 w=modelMatrix*vec4(position,1.);y=w.y;gl_Position=projectionMatrix*viewMatrix*w;}', 'uniform float floor,deep;varying vec2 q;varying float y;void main(){float a=(1.-smoothstep(.12,.96,length(q)))*deep*smoothstep(floor+.03,floor+.75,y);gl_FragColor=vec4(0.,0.,0.,a);}', { blending: THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 9) };
  }, o => {
    const { open, hold, size } = o, t = o.t, fall = o.life - open - hold, u = t < open ? 1 - (1 - t / open) ** 3 : t < open + hold ? 1 + .035 * Math.sin((t - open) * 60) : Math.max(.001, 1 - ((t - open - hold) / fall) ** 2.4);
    o.u.now.value = t; o.u.rough.value = .025 + (t > open + hold ? .10 * (1 - u) : 0); o.u.bright.value = t < open ? 1.6 : 1 + 1.4 * (1 - u); for (const m of [o.turn, o.rim]) { m.visible = t < o.life; m.position.copy(o.at); m.scale.setScalar(size * u); } o.now = size * u;
    const { hole } = o; hole.visible = t < o.life; o.u.deep.value = Math.min(1, t / .06) * .97; if (o.normal) { hole.quaternion.setFromUnitVectors(Z, o.normal); hole.position.copy(o.at).addScaledVector(o.normal, .015); hole.scale.setScalar(size * u); } else { V.copy(o.at).sub(camera.position).normalize(); hole.quaternion.copy(camera.quaternion); hole.position.copy(o.at).addScaledVector(V, Math.min(.65, size * u * .4)); hole.scale.setScalar(size * u * .98); }
  }, balls);
  function ball(at, size, { open = .05, hold = .07, fall = .13, after = null, normal = null, floor = -1000 } = {}) { const o = ball_(open + hold + fall); Object.assign(o, { at: at.clone(), size, open, hold, after, normal: normal?.clone(), struck: false, last: false }); o.u.floor.value = floor; return o; }

  // ── Two needles of light, out of one point, exactly away from each other: what is left when a particle and its opposite meet
  const needles_ = pool(6, () => { const u = { at: vec(), way: vec(), far: num(1), thick: num(.1), over: num(1) };
    return { u, mesh: put(new THREE.PlaneGeometry(2, 2, 24, 1), paint(u, `uniform vec3 at,way;uniform float far,thick;varying vec2 q;void main(){q=position.xy;vec3 p=at+way*q.x*far,side=normalize(cross(way,p-cameraPosition));float r=max(thick,distance(p,cameraPosition)*.004);gl_Position=projectionMatrix*viewMatrix*vec4(p+side*q.y*r,1.);}`,
      `uniform float over;varying vec2 q;void main(){float x=abs(q.x),y=abs(q.y),w=(1.-x)*(1.-x)*.9+.1,core=exp(-pow(y/(w*.16),2.)),halo=exp(-pow(y/(w*.55),2.));float a=(1.-smoothstep(.75,1.,x))*over;gl_FragColor=vec4((vec3(1.)*core*1.5+vec3(.62,.45,1.)*halo*.75)*a,1.);}`, SHINES), 11) }; },
  o => { const u = o.t / o.life; o.mesh.visible = u < 1; o.u.far.value = o.long * (1 - (1 - Math.min(1, u * 3.2)) ** 3); o.u.thick.value = o.thick * (1 - u) ** 1.3; o.u.over.value = 1 - u ** 3; });
  function needles(at, way, long, thick, life = .24) { const o = needles_(life); o.long = long; o.thick = thick; o.u.at.value.copy(at); o.u.way.value.copy(way).normalize(); }

  // ── The bite. A flat thing on the wall, and in it one looks into half a ball, as deep as it is wide, with the sun and its own shadow in it; its edge glows and cools down
  const bite_ = pool(8, () => { const u = { age: num(0), here: { value: new THREE.Matrix4() }, sunny: vec(), stone: { value: new THREE.Color(.42, .39, .36) }, day: num(1), own: num(0) };
    return { u, mesh: put(new THREE.PlaneGeometry(3, 3), paint(u, `uniform mat4 here;varying vec3 p,e;void main(){p=position;e=(here*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      `uniform float age,day,own;uniform vec3 sunny,stone;varying vec3 p,e;float dice(vec3 q){return fract(sin(dot(floor(q),vec3(12.7,71.3,37.9)))*43758.5);}
      void main(){float r=length(p.xy),hot=exp(-age*1.5),warm=exp(-age*.55);vec3 violet=vec3(.62,.42,1.),c;float a=1.;if(e.z<0.)discard;
        if(r<1.){vec3 d=normalize(p-e);float b=dot(p,d),t=-b+sqrt(max(b*b-(r*r-1.),0.));vec3 x=p+d*t;float deep=clamp(-x.z,0.,1.),lit=0.;if(sunny.z>.04){vec2 o=x.xy+sunny.xy*(-x.z/sunny.z);lit=smoothstep(1.03,.95,length(o))*max(dot(-x,sunny),0.);}
          float grain=dice(x*13.+own)*.5+dice(x*29.+own)*.5;c=stone*(.26+.42*(1.-deep)*(1.-deep)+.95*lit)*(.80+.4*grain)*day;float shine=pow(max(dot(reflect(d,-x),sunny),0.),24.)*lit;c+=vec3(.5)*shine*day;
          float edge=pow(1.-deep,2.2);c+=mix(violet,vec3(1.),hot)*(edge*2.2*hot+edge*edge*.9*warm)+violet*.30*hot;}
        else{float g=exp(-(r-1.)*9.)*hot+exp(-(r-1.)*40.)*warm;c=mix(violet,vec3(1.),hot*.6)*g*smoothstep(1.5,1.2,r);a=0.;}
        gl_FragColor=vec4(c,a);}`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 1) }; },
  o => { const { mesh, u } = o; if (o.normal && o.t > o.look) { o.look = o.t + .3; if (!wallFor(o.at, o.normal, .1)) o.t = Math.max(o.t, o.life - .1); } mesh.visible = o.t < o.life; u.age.value = o.t;      // (the wall may be gone by now: glass, bricks)
    const s = o.size * Math.min(1, (o.life - o.t) / .5) * Math.min(1, .2 + o.t * 14); mesh.scale.setScalar(Math.max(.001, s)); mesh.updateMatrixWorld(true); u.here.value.copy(mesh.matrixWorld).invert(); });
  // Is there wall enough round this place? (Near an edge it is a smaller bite, or none.)
  function wallFor(at, normal, size) {
    const a = P(normal.y, normal.z, normal.x).cross(normal).normalize(), b = a.clone().cross(normal), solid = (x, y) => { V.copy(at).addScaledVector(a, x).addScaledVector(b, y);
      if (normal.y > .7) return Math.abs(getGroundEyeY(V.x, V.z, V.y + PLAYER_EYE_HEIGHT + .1) - PLAYER_EYE_HEIGHT - at.y) < .08; return !openLine(V.x + normal.x * .4, V.y + normal.y * .4, V.z + normal.z * .4, V.x - normal.x * .5, V.y - normal.y * .5, V.z - normal.z * .5); };
    for (let k = 0; k < 3; k++, size *= .55) { let all = true; for (let i = 0; i < 8 && all; i++) all = solid(Math.cos(i * .7854) * size * 1.02, Math.sin(i * .7854) * size * 1.02); if (all) return size; } return 0;
  }
  function bite(at, normal, size) {
    size = wallFor(at, normal, size); if (!size) return; const o = bite_(7), { mesh, u } = o; Object.assign(o, { size, at: at.clone(), normal: normal.clone(), look: .3 }); mesh.position.copy(at).addScaledVector(normal, .012); mesh.quaternion.setFromUnitVectors(Z, normal); u.own.value = Math.random() * 90;
    u.sunny.value.copy(sun.position).sub(sun.target.position).normalize().applyQuaternion(mesh.quaternion.clone().invert()); u.day.value = Math.max(.3, Math.min(1, sun.intensity * .42 + mapAmbient.intensity * .5 + mapSkyFill.intensity * .4));
  }

  // ── The line, and its rings
  const RINGS = 14, line_ = pool(8, () => { const u = { from: vec(), to: vec(), now: num(0), wide: num(.04), gap: num(2) };
    const strip = new THREE.PlaneGeometry(1, 2, 24, 1); strip.translate(.5, 0, 0); const LINE = part => `uniform vec3 from,to;uniform float wide,now;varying vec2 q;void main(){vec3 p=mix(from,to,position.x),w=normalize(to-from),side=normalize(cross(w,p-cameraPosition));float d=distance(p,cameraPosition),r=min(max(wide,d*.0022),d*.016)*${part};q=vec2(position.x*distance(from,to),position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p+side*position.y*r,1.);}`;
    const rings = new THREE.InstancedBufferGeometry(); { const p = new THREE.PlaneGeometry(2, 2); rings.setIndex(p.index); rings.setAttribute('position', p.attributes.position); rings.setAttribute('nr', new THREE.InstancedBufferAttribute(Float32Array.from({ length: RINGS }, (_, i) => i), 1)); rings.instanceCount = RINGS; }
    return { u, parts: [put(strip, paint(u, LINE('1.'), 'varying vec2 q;void main(){gl_FragColor=vec4(vec3(smoothstep(1.,.72,abs(q.y))),1.);}', TURNS), 8),
      put(strip, paint(u, LINE('2.2'), 'uniform float now;varying vec2 q;void main(){float hot=exp(-now*26.),y=abs(q.y);gl_FragColor=vec4((vec3(1.)*exp(-y*y*26.)*1.7+vec3(.62,.45,1.)*exp(-y*y*5.)*.7)*hot,1.);}', SHINES), 10),
      put(rings, paint(u, `attribute float nr;uniform vec3 from,to;uniform float now,gap;varying vec2 q;varying float open;void main(){float L=distance(from,to),at=1.1+nr*gap,t=(now-at*.0045)/.34;vec3 w=(to-from)/L,a=normalize(cross(w,vec3(.02,1.,.013))),b=cross(w,a);open=clamp(t,0.,1.);q=position.xy*1.06;
        float r=(.05+min(.46,.07+at*.055)*(1.-pow(1.-open,3.)));gl_Position=t<=0.||t>=1.||at>L-.3?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(from+w*at+(a*q.x+b*q.y)*r,1.);}`,
        'varying vec2 q;varying float open;void main(){float r=length(q),band=.20*(1.-open)+.012;gl_FragColor=vec4(vec3(smoothstep(1.,.965,r)*smoothstep(1.-band-.035,1.-band,r)),1.);}', TURNS), 8)] }; },
  o => { const t = o.t; o.u.now.value = t; o.u.wide.value = .045 * Math.max(0, 1 - t / .42) ** 1.2; o.parts[0].visible = t < .42; o.parts[1].visible = t < .2; o.parts[2].visible = t < o.life; });
  const RIGHT = P(0, 0, 0);
  function flies(b, from, to) {
    if (b._line === undefined) { b._line = null; if (window.PVP_BATTLE_SIM?.lowEffects || !b.isOwn && !b.mesh.visible) return; const o = b._line = line_(.62), f = o.u.from.value.copy(from);
      if (b.isOwn && f.distanceTo(camera.position) < .35 || b.isOwn && isADS) { camera.getWorldDirection(V); RIGHT.set(1, 0, 0).applyQuaternion(camera.quaternion); f.copy(camera.position).addScaledVector(V, .8).addScaledVector(RIGHT, .05); W.set(0, 1, 0).applyQuaternion(camera.quaternion); f.addScaledVector(W, -.11); }      // (down the scope there is no gun to be seen: it comes from under the lens)
      o.u.gap.value = 1.5; o.born = b; }
    const o = b._line; if (o && o.born === b) { o.u.to.value.copy(to); const L = o.u.from.value.distanceTo(to); o.u.gap.value = Math.max(1.5, (L - 1.6) / RINGS); }
  }
  function round(r) { const g = new THREE.Group(); g._negative = true; g._flies = flies; g._alignToDir = false; return g; }

  // ── What is left when it has fallen in: light
  function flash(at, size, floor, normal = null) {
    const add = PVP_SPECKS.add, ground = at; if (normal) { V.copy(camera.position).sub(at); const d = V.length(), c = Math.max(.2, V.normalize().dot(normal)), near = Math.min(d * .65, 1.8 * size * Math.sqrt(Math.max(0, 1 - c * c)) / c + .1); at = at.clone().addScaledVector(V, near); size *= (d - near) / d; }
    add('puff', { at, size: .9 * size, life: .10, color: 0xffffff, glow: true, hold: .7 }); add('puff', { at, size: 1.7 * size, grow: 1.35, life: .2, color: VIOLET, alpha: .75, glow: true, hold: .2 });
    if (ground.y - floor < 2.6 * size) add('lit', { at: P(ground.x, floor + .05, ground.z), turn: FLAT, size: 3.4 * size, life: .3, color: 0xd6c8ff, alpha: .8, glow: true });
    add('ring', { at, turn: camera.quaternion.clone(), size: .35 * size, grow: 6, life: .26, color: 0xefe8ff, alpha: .95, glow: true });
  }
  function sparks(at, floor, n, fast, size) { PVP_SPARKS.ready(); for (let i = 0; i < n; i++) { V.randomDirection(); PVP_SPARKS.add({ at, v: V.clone().multiplyScalar(rnd(.35, 1) * fast), life: rnd(.16, .42), tail: .055, thick: .016 * size, drag: 5.5, fall: 4, floor, hot: 0xffffff, cold: one([0xb79cff, 0x8f6bff, 0xe4dcff]), pop: i % 4 ? 0 : rnd(.06, .14) * size }); } }
  // Everything small round it is drawn in
  function drawnIn(at, size, secs, n) { for (let i = 0; i < n; i++) { V.randomDirection().multiplyScalar(size * rnd(1.1, 2)); PVP_SPECKS.add('chip', { at: at.clone().add(V), v: V.clone().multiplyScalar(-1 / secs), size: [.018, .018, rnd(.05, .12)], color: one([0xffffff, 0xd9ccff, 0x9a80e0]), life: secs, hold: .95, streak: .03 }); } }
  const few = at => (isTouchUI() ? .6 : 1) * (at.distanceTo(camera.position) > 70 ? .4 : 1), floorAt = at => { const y = getGroundEyeY(at.x, at.z, at.y + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT; return y > -1000 ? y : -1000; };

  function hit(at, size = 1, normal = null) {
    if (window.PVP_BATTLE_SIM?.lowEffects || !normal && balls.all.some(b => b.last && b.t < b.life && b.at.distanceTo(at) < 2.4)) return; const n = few(at), mid = at.clone(); playSoundEvent('anti_hit', { position: mid, volume: normal ? .85 : 1, minGap: 50 });
    drawnIn(mid, 1.1 * size, .2, Math.round(14 * n));
    const o = ball(mid, (normal ? 1.2 : 1.05) * size, { normal, floor: normal ? -1000 : floorAt(mid), after() { const floor = floorAt(mid), way = V.randomDirection().clone(); if (normal) { way.projectOnPlane(normal); if (way.lengthSq() < .01) way.set(normal.y, normal.z, normal.x); } const from = normal ? mid.clone().addScaledVector(normal, .06) : mid; flash(from, 1.15 * size, floor, normal); needles(from, way, 5 * size, .17 * size); sparks(from, floor, Math.round(22 * n), 18 * size, 1.2 * size); if (normal) bite(mid, normal, .42 * size); } }); o.struck = !normal;
  }

  // ── Whoever it takes out. Turned round, held, drawn into a point, gone: matter and antimatter, and only light is left
  const HOLD = .30, LAST = .20;
  function end(mesh, id) {
    const at = mesh.position.clone(), high = 1.05 * (mesh._bodyScale || 1), mid = P(at.x, at.y + high, at.z), size = 1.9 * (mesh._bodyScale || 1), n = few(mid), floor = floorAt(mid), secs = .07 + HOLD + LAST; playSoundEvent('anti_end', { position: mid, volume: 1.25, minGap: 60 });
    for (const b of balls.all) if (b.struck && b.t < b.life && b.at.distanceTo(mid) < 1.8 * size) { b.after = null; b.t = b.life; balls.draw(b); }
    const o = ball(mid, size, { open: .07, hold: HOLD, fall: LAST, floor }); o.last = true; let next = 0;
    _finisherDrive(mesh, id, secs * 1000, (t, dt, st) => {
      const age = t * secs, u = Math.max(0, (age - .07 - HOLD) / LAST), s = Math.max(.012, 1 - u ** 1.7), up = .22 * Math.min(1, age / (.07 + HOLD)) ** 2, shake = .012 * (1 + 2 * u); if ((next -= dt) < 0) { next = .03; drawnIn(mid, size * .8, .2, Math.round(5 * n)); }
      mesh.scale.set(st.s.x * s, st.s.y * s * (1 + .5 * u * (1 - u)), st.s.z * s); mesh.position.set(st.p.x + rnd(-1, 1) * shake, st.p.y + up * s + high * (1 - s), st.p.z + rnd(-1, 1) * shake); mesh.rotation.y = st.r.y + 2.6 * u * u; o.at.copy(mid).setY(mid.y + up * (1 - u));
    }, () => { flash(mid, 2.3, floor, UP); needles(mid, V.set(rnd(-1, 1), rnd(-.25, .45), rnd(-1, 1)).clone(), 11, .30, .42); sparks(mid, floor, Math.round(54 * n), 30, 1.7); if (mid.distanceTo(camera.position) < 40) flashScreen('rgba(236,228,255,.20)', 150);
      for (let i = 0; i < 26 * n; i++) { V.randomDirection(); PVP_SPECKS.add('bead', { at: mid.clone().addScaledVector(V, .3), v: V.clone().multiplyScalar(rnd(.6, 2.6)), size: rnd(.012, .03), color: one([0xffffff, 0xd9ccff, 0xb79cff]), life: rnd(.7, 1.5), hold: .2, fall: -.35, glow: true }); }
      PVP_SPECKS.add('ring', { at: P(mid.x, floor + .07, mid.z), turn: FLAT, size: .5, grow: 9, life: .42, color: 0xe9e0ff, alpha: .85, glow: true }); }, () => { if (o.t < o.life) o.t = o.life; });
  }

  // ── The rifle's paint. Every corner of it knows where on the gun it is (`spot`), and what lies nearer to the magazine than `front` metres is seen turned round, with a bright seam between the two.
  // side: 0 only what is still itself, 1 only what is turned round (the writing on it is another one then)
  function dress(m, front, side = -1) {
    m.onBeforeCompile = s => { s.uniforms.front = front; s.vertexShader = 'attribute vec3 spot;varying vec3 vSpot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSpot=spot;');
      s.fragmentShader = 'uniform float front;varying vec3 vSpot;\n' + s.fragmentShader.replace(/}\s*$/, `float far_=length(vSpot-vec3(0.,-.06,-.06))+.010*sin(vSpot.x*190.+vSpot.z*120.)*sin(vSpot.y*230.-vSpot.z*70.),as_=smoothstep(front-.004,front+.004,far_);${side === 0 ? 'if(as_<.5)discard;' : side === 1 ? 'if(as_>.5)discard;' : ''}
        vec3 was_=gl_FragColor.rgb,turned_=1.-pow(clamp(was_,0.,1.),vec3(.62));turned_=mix(vec3(dot(turned_,vec3(.3,.59,.11))),turned_,1.45);gl_FragColor.rgb=mix(turned_,was_,as_)+vec3(.86,.78,1.)*exp(-pow((far_-front)/.007,2.))*step(front,1.);}`); };
    m.customProgramCacheKey = () => 'negative' + side; return m;
  }
  function known(gun) {
    gun.updateMatrixWorld(true); const home = gun.matrixWorld.clone().invert(), had = new Set();
    gun.traverse(o => { if (!o.isMesh) return; if (had.has(o.geometry)) o.geometry = o.geometry.clone(); had.add(o.geometry); M.multiplyMatrices(home, o.matrixWorld); const p = o.geometry.attributes.position, out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) V.fromBufferAttribute(p, i).applyMatrix4(M).toArray(out, i * 3); o.geometry.setAttribute('spot', new THREE.BufferAttribute(out, 3)); });
  }

  function tick(dt) { for (const { all, draw } of kinds) for (const o of all) { if (o.t >= o.life) continue; o.t += dt; const over = o.t >= o.life; if (over) o.t = o.life; draw(o); if (over && o.after) { const { after } = o; o.after = null; after(); } } }
  const clear = () => { for (const { all, draw } of kinds) for (const o of all) { o.after = null; o.t = o.life; draw(o); } };
  // Made, and known to the graphics card, before the first shot: one of each is let off where nobody is
  let warm = false;
  function ready() { if (warm) return; warm = true; const at = P(0, -900, 0), l = line_(.05), b = bite_(.05); l.u.from.value.copy(at); l.u.to.value.set(0, -900, 5); b.size = .01; b.normal = null; b.mesh.position.copy(at); ball(at, .01, { open: .02, hold: .01, fall: .02 }); needles(at, Z, .01, .01, .05); }

  // The end that comes with the skin's hit look (finishers.js), and that look itself (game/bullets.js)
  HIT_STYLES.antimatter = { hits(at, onTarget, normal, b) { if (b?._line?.born === b) b._line.u.to.value.copy(at); hit(at, onTarget ? 1.1 : 1, onTarget ? null : normal); }, glow: '#b79cff', fill: '#ffffff', hit: 0xffffff, miss: 0xd9ccff, screen: 'rgba(214,200,255,0.12)', num: '#ffffff', numShadow: '0 0 9px #7d4dff, 0 0 3px #1a0838, -1px -1px 0 #1a0838, 1px 1px 0 #1a0838', scramble: '0123456789' };
  whenLooks('skins', () => { FINISHER_MOVES.antimatter = end; SKIN_ENDS.antimatter = { move: 'antimatter', color: 0xcdb8ff, title: 'ANNIHILATED' }; });
  return { round, flies, hit, ball, bite, needles, dress, known, tick, clear, ready, get count() { return kinds.reduce((n, k) => n + k.all.filter(o => o.t < o.life).length, 0); } };
})();
