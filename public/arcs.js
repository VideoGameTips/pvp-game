// ── Lightning, and air that is pushed away ───────────────────────────────────────────────────
// A bolt is a jagged line with a white core and a glow in its colour that forks and jumps to another way twenty-five times a second. A shell is a ball of pressed air:
// you see its rim, not a disc. The graphics card bends and fades them by itself; all bolts together are one draw, all shells another.
//   PVP_ARCS.bolt(from, to, { color, life, thick, jag, wait })                  jag: how far it strays, as a share of its length
//   PVP_ARCS.beam(from, to, { color, life, thick, plain })                      a steady band of light that thins out as it fades: what a bolt leaves behind. plain: no white in it
//   PVP_ARCS.star(at, n, reach, { color, life, thick, jag, off })               n bolts in all directions. off: a direction they stay away from (a wall's inside)
//   PVP_ARCS.fan(at, dir, n, reach, wide, how)                                  n bolts forwards
//   PVP_ARCS.shell(at, r, { color, life, always })                              from nothing to r metres. always: also where hundreds fight and effects are left out
//   PVP_ARCS.zap(at, size, color, off, { gas, bolts, reach })                   something electric goes off: a glint, bolts, sparks, a little burning gas
//   PVP_ARCS.tick(dt)   .clear()   .count
window.PVP_ARCS = (() => {
  'use strict';
  const MOST = 360, BENDS = 13, SHELLS = 24, seen = { now: { value: 0 } }, rnd = (a, b) => a + Math.random() * (b - a), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const bolts = { next: 0, most: MOST, names: ['from', 'to', 'look'] }, shells = { next: 0, most: SHELLS, names: ['at', 'look'] };
  let until = 0;
  const HASH = 'uniform float now;varying vec3 tint;vec3 colour(float n){return vec3(floor(n/65536.),mod(floor(n/256.),256.),mod(n,256.))/255.;}float h(float n){return fract(sin(n)*43758.5453);}';
  const BOLT = `attribute vec4 from,to,look;varying float across,along,light,calm,white,flow;${HASH}
    vec2 stray(float i,float beat){return vec2(h(i*12.98+look.w+beat*3.17),h(i*78.23+look.w*1.7+beat*5.31))-.5;}
    vec3 way(float k,vec3 a,vec3 b,float len,float beat){float u=k/${BENDS}.,open=min(u*3.,1.);vec2 o=(stray(k,beat)+stray(floor(k*.34)+91.,beat)*2.1)*look.z*len*open*(1.-calm);return mix(from.xyz,to.xyz,u)+a*o.x+b*o.y;}
    void main(){across=position.y;along=position.x;tint=colour(look.x);light=0.;calm=step(look.y,0.);white=1.-calm*look.z;float age=now-from.w,x=age/to.w;if(age<0.||x>=1.||to.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 d=to.xyz-from.xyz;float len=max(length(d),1e-4);vec3 ax=d/len,a=normalize(cross(ax,abs(ax.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),b=cross(ax,a);float beat=floor(now*25.+look.w),k=position.x*${BENDS}.;
      vec3 p=way(k,a,b,len,beat),n=way(k+1.,a,b,len,beat)-p,see=cameraPosition-p;float far=length(see);vec3 side=normalize(cross(n,see)+vec3(1e-6,0.,0.));
      float strike=h(beat*1.3+look.w*3.);light=mix(pow(1.-x,.7)*(.45+.55*strike)*smoothstep(0.,.04,x+.03),pow(1.-x,1.5)*smoothstep(.3,2.2,far),calm);p+=side*position.y*max(mix(look.y*(1.-.75*along),-look.y*(1.-.6*x),calm),far*.0016);flow=dot(p,ax);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const BOLT_PAINT = 'uniform float now;varying vec3 tint;varying float across,along,light,calm,white,flow;void main(){float y=abs(across),core=1.-smoothstep(.07,mix(.24,.34,calm),y),glow=pow(1.-y,2.6);float a=(core*mix(1.,.8,calm)+glow*.6)*light*(1.+calm*white*(.16*sin(flow*11.-now*70.)+.1*sin(flow*27.-now*113.)));if(a<.01)discard;gl_FragColor=vec4(mix(tint,vec3(1.),core*.85*white)*a*1.25,a*mix(.75,.42,white));}';
  const SHELL = `attribute vec4 at,look;varying vec3 n,p;varying float x,near;${HASH}
    void main(){float age=now-at.w;x=age/look.y;tint=colour(look.z);if(age<0.||x>=1.||look.y<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}float r=look.x*(1.-pow(1.-x,2.6))+.02;n=position;p=at.xyz+position*r;near=smoothstep(.55,1.25,distance(cameraPosition,at.xyz)/r);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const SHELL_PAINT = `varying vec3 n,p,tint;varying float x,near;uniform float now;
    float cell(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);}
    float cloud(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(cell(i),cell(i+vec3(1,0,0)),f.x),mix(cell(i+vec3(0,1,0)),cell(i+vec3(1,1,0)),f.x),f.y),mix(mix(cell(i+vec3(0,0,1)),cell(i+vec3(1,0,1)),f.x),mix(cell(i+vec3(0,1,1)),cell(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){vec3 v=normalize(cameraPosition-p);float rim=pow(1.-abs(dot(normalize(n),v)),3.2),c=cloud(n*3.4+now*1.7)*.65+cloud(n*8.-now*2.3)*.35,torn=smoothstep(.3,.78,c);
      float a=(rim*1.5*(.55+.75*torn)+torn*.07)*pow(1.-x,1.25)*(.1+.9*near);if(a<.008)discard;gl_FragColor=vec4(mix(tint,vec3(1.),rim*rim*.75)*a,a*.3);}`;
  function make() {
    if (bolts.mesh) return;
    const strip = [], sides = []; for (let i = 0; i <= BENDS; i++) { strip.push(i / BENDS, -1, 0, i / BENDS, 1, 0); if (i) { const a = i * 2 - 2; sides.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const ball = new THREE.SphereGeometry(1, 40, 26);
    for (const [kind, shape, moves, paint] of [[bolts, [new THREE.Float32BufferAttribute(strip, 3), sides], BOLT, BOLT_PAINT], [shells, [ball.attributes.position, ball.index], SHELL, SHELL_PAINT]]) {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', shape[0]); g.setIndex(shape[1]); g.instanceCount = kind.most;
      kind.lists = kind.names.map(name => { const list = new THREE.InstancedBufferAttribute(new Float32Array(kind.most * 4), 4); list.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, list); return list; });
      const m = kind.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: seen, vertexShader: moves, fragmentShader: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
      m.name = kind === bolts ? 'bolts' : 'shells'; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 5; m.userData.noSmooth = true; m.visible = false; scene.add(m);
    }
  }
  const quiet = () => !!window.PVP_BATTLE_SIM?.lowEffects;
  function put(kind, life, ...rows) {
    make(); const i = kind.next++ % kind.most;
    rows.forEach((row, r) => { kind.lists[r].setXYZW(i, ...row); kind.lists[r].needsUpdate = true; });
    until = Math.max(until, seen.now.value + life + .05); kind.mesh.visible = true;
  }
  function bolt(from, to, { color = 0x9fd4ff, life = .16, thick = .035, jag = .16, wait = 0 } = {}) { if (!quiet()) put(bolts, life + wait, [from.x, from.y, from.z, seen.now.value + wait], [to.x, to.y, to.z, life], [color, thick, jag, Math.random() * 40]); }
  function beam(from, to, { color = 0x9fd4ff, life = .5, thick = .2, plain = false } = {}) { if (!quiet()) put(bolts, life, [from.x, from.y, from.z, seen.now.value], [to.x, to.y, to.z, life], [color, -thick, plain ? 1 : 0, 0]); }
  // With a fork or two on the way, thinner than itself
  function forked(from, to, how = {}) {
    bolt(from, to, how); const d = to.clone().sub(from), long = d.length();
    for (let i = 0; i < 2; i++) if (Math.random() < .62) { const at = from.clone().addScaledVector(d, rnd(.25, .7)), out = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(long * .34).addScaledVector(d, .22); bolt(at, at.clone().add(out), { ...how, thick: (how.thick || .035) * .6, life: (how.life || .16) * .8 }); }
  }
  const anyway = off => { const v = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); if (off) { const into = v.dot(off); if (into > -.06) v.addScaledVector(off, -into - rnd(.04, .3)); } return v.normalize(); };      // (along the wall, and a little out of it)
  function star(at, n, reach, { off = null, ...how } = {}) { if (quiet()) return; for (let i = 0; i < n; i++) forked(at, at.clone().addScaledVector(anyway(off), reach * rnd(.5, 1.15)), { ...how, wait: i % 3 * .018 }); }
  function fan(at, dir, n, reach, wide = .5, how = {}) { if (quiet()) return; for (let i = 0; i < n; i++) forked(at, at.clone().addScaledVector(dir.clone().add(V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(wide)).normalize(), reach * rnd(.45, 1.1)), how); }
  function shell(at, r, { color = 0x9fd4ff, life = .4, always = false } = {}) { if (always || !quiet()) put(shells, life, [at.x, at.y, at.z, seen.now.value], [r, life, color, 0]); }
  const pale = c => { const k = new THREE.Color(c).lerp(new THREE.Color(0xffffff), .72); return k.getHex(); }, misty = c => new THREE.Color(c).lerp(new THREE.Color(0xffffff), .35).getHex();
  function zap(at, size, color = 0x9fd4ff, off = null, { gas = true, bolts: n = 4, reach = 1 } = {}) {
    if (quiet()) return; const add = PVP_SPECKS.add, away = off ? off.clone().multiplyScalar(-1) : V(0, .4, 0);
    add('glint', { at, size: size * .95, life: .09, color: pale(color), glow: true, hold: .4 }); add('puff', { at, size: size * .62, grow: 1.5, life: .2, color, alpha: .62, glow: true });
    star(at, n, size * reach, { off, color, thick: .018 + size * .03, life: rnd(.13, .24), jag: .2 });
    if (gas) PVP_BLAST.gas(at.clone().addScaledVector(away, size * .12), away.clone().multiplyScalar(rnd(.5, 1.3)), size * rnd(1.0, 1.3), rnd(.18, .28), -1000, [color, pale(color), misty(color), 2], { rise: .3 });      // (it goes out as pale mist: electricity leaves no soot)
    for (let i = 0; i < 3; i++) { const v = anyway(off).multiplyScalar(rnd(3, 8)).addScaledVector(away, rnd(.5, 2.5)); PVP_SPARKS.add({ at, v, life: rnd(.16, .4), tail: .05, thick: .014, drag: 4, fall: 9, hot: 0xffffff, cold: color, pop: Math.random() < .3 ? .09 : 0 }); }
  }
  function tick(dt) { if (!until) return; seen.now.value += dt; if (seen.now.value > until) clear(); }
  function clear() { until = seen.now.value = 0; for (const kind of [bolts, shells]) { kind.next = 0; if (kind.mesh) { kind.mesh.visible = false; for (const list of kind.lists) { list.array.fill(0); list.needsUpdate = true; } } } }
  eachFrame('arcs', tick, 'specks');
  const alive = (kind, born, life) => kind.lists ? Array.from({ length: kind.most }, (_, i) => seen.now.value < kind.lists[born[0]].getW(i) + kind.lists[life[0]].getComponent(i, life[1]) && kind.lists[life[0]].getComponent(i, life[1]) > 0).filter(Boolean).length : 0;
  return { bolt, beam, star, fan, shell, zap, tick, clear, get count() { return { bolts: alive(bolts, [0], [1, 3]), shells: alive(shells, [0], [1, 1]) }; } };
})();
