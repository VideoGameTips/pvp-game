// ── Burning sparks ───────────────────────────────────────────────────────────────────────────────
// Sparks with a tail, as fireworks have them: thrown out hard, stopped by the air, they hang there a moment, sink, and some crack when they go out. Where each of them is at any moment the
// graphics card reckons for itself, from where, when and how fast it set out: a thousand of them cost no more than ten, and they are two draws, however many there are.
//   PVP_SPARKS.add({ at, v, life, tail, thick, drag, fall, floor, hot, cold, pop, wait })
//     v       metres a second. The air stops it after about v / drag metres        fall   what it weighs, once it hangs          floor   how high the ground is: it does not go below
//     life    seconds until it goes out        tail   so many seconds of its way still glow behind it        thick  metres        wait   it sets out so much later
//     hot     its colour at the head           cold   at the end of its tail, and when it is old             pop    metres: it goes out with a flash that large
//   PVP_SPARKS.tick(dt)   .clear()   .ready()   .count
// And for PVP_SPECKS a shape: 'glint', what the eye makes of a light that is too strong for it: a core with long thin rays.
window.PVP_SPARKS = (() => {
  'use strict';
  const MOST = 2400, EACH = 16, BENDS = 7, numbers = new Float32Array(MOST * EACH), seen = { now: { value: 0 }, pixel: { value: .001 }, star: { value: null } };
  let buffer = null, tails = null, flashes = null, next = 0, until = 0;
  PVP_SPECKS.more({ glint: { shape: () => new THREE.PlaneGeometry(2, 2), faces: true, look: () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + ((i * 7) % 5) * .05, long = [126, 70, 98, 54, 84, 112, 62][i % 7], wide = [6, 9, 5, 10, 7, 5, 8][i % 7], ray = g.createLinearGradient(0, 0, long, 0); for (const [at, o] of [[0, .95], [.35, .5], [1, 0]]) ray.addColorStop(at, `rgba(255,255,255,${o})`); g.save(); g.rotate(a); g.fillStyle = ray; g.beginPath(); g.moveTo(0, -wide); g.lineTo(long, 0); g.lineTo(0, wide); g.fill(); g.restore(); }
    const core = g.createRadialGradient(0, 0, 0, 0, 0, 60); for (const [at, o] of [[0, 1], [.35, .85], [1, 0]]) core.addColorStop(at, `rgba(255,255,255,${o})`); g.fillStyle = core; g.fillRect(-128, -128, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; } } });

  // from: where, and when. vel: how fast, and its life. how: drag, fall, floor, tail. look: thick, pop, and its two colours, each in one number
  const SHARED = `attribute vec4 from,vel,how,look;uniform float now,pixel;varying vec3 tint;varying float light;varying vec2 q;
    vec3 colour(float n){return vec3(floor(n/65536.),mod(floor(n/256.),256.),mod(n,256.))/255.;}
    float dice(float n){return fract(sin(n)*43758.5453);}
    vec3 way(float t){float k=how.x,e=(1.-exp(-k*t))/k;vec3 p=from.xyz+vel.xyz*e;p.y=max(p.y-how.y/k*(t-e),how.z);return p;}`;
  const TAIL = `${SHARED}
    void main(){q=position.xy;float age=now-from.w,life=vel.w,head=min(age,life),end=max(0.,age-how.w);tint=vec3(0.);light=0.;if(age<=0.||end>=head){gl_Position=vec4(2.,2.,2.,1.);return;}
      float t=mix(end,head,position.x),old=age/life;vec3 p=way(t),d=way(t+.015)-way(max(0.,t-.015))+vec3(0.,-1e-5,0.),see=cameraPosition-p;float far=length(see);
      vec3 side=normalize(cross(d,see)+vec3(1e-7,0.,0.));p+=side*position.y*max(min(look.x,far*.011)*(.2+.8*position.x)*min(1.,.3+(1.-position.x)*5.),far*pixel);      // (pointed at the head; and one that flies past your eye is no beam)
      float seed=from.w*37.+vel.x*3.1+vel.z,flicker=mix(1.,.35+.65*dice(floor(now*34.)+seed),smoothstep(.45,.95,old)),heat=position.x*position.x*(1.-smoothstep(.3,1.05,old));
      tint=mix(mix(colour(look.w),colour(look.z),smoothstep(0.,.7,heat+.3*position.x)),vec3(1.,.98,.9),pow(position.x,6.)*(1.-smoothstep(.02,.4,old)));
      light=pow(position.x,1.1)*flicker*(.55+.45*dice(floor(t*50.)+seed*1.7))*(1.-smoothstep(life*.82,life+how.w,age));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const FLASH = `${SHARED}
    void main(){q=position.xy;float x=(now-from.w-vel.w)/.12;tint=vec3(0.);light=0.;if(x<=0.||x>=1.||look.y<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 p=way(vel.w);float a=6.283*dice(vel.x+from.w),s=sin(a),c=cos(a),big=max(look.y*(.55+.6*x),distance(cameraPosition,p)*pixel*3.);vec4 at=viewMatrix*vec4(p,1.);at.xy+=mat2(c,s,-s,c)*position.xy*big;at.z+=.15;
      tint=mix(vec3(1.,.97,.86),colour(look.z),.35+.5*x);light=pow(1.-x,.8);gl_Position=projectionMatrix*at;}`;
  // Light, and a little paint under it: against a bright sky light alone is not seen.
  const PAINT = { tail: 'varying vec3 tint;varying float light;varying vec2 q;void main(){float a=light*(1.-q.y*q.y);if(a<.01)discard;gl_FragColor=vec4(tint*a*1.12,a*.9);}',
    flash: 'uniform sampler2D star;varying vec3 tint;varying float light;varying vec2 q;void main(){float a=texture2D(star,q*.5+.5).a*light;if(a<.01)discard;gl_FragColor=vec4(tint*a*1.2,a*.75);}' };
  function make() {
    if (buffer) return; buffer = new THREE.InstancedInterleavedBuffer(numbers, EACH, 1); buffer.setUsage(THREE.DynamicDrawUsage); seen.star.value = PVP_SPECKS.pictureOf('glint');
    const mesh = (corners, sides, moves, paint) => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)); g.setIndex(sides); ['from', 'vel', 'how', 'look'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4))); g.instanceCount = MOST;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: seen, vertexShader: moves, fragmentShader: paint, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
      m.name = 'sparks'; m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 4; m.userData.noSmooth = true; m.visible = false; scene.add(m); return m;
    };
    const strip = [], sides = []; for (let i = 0; i <= BENDS; i++) { strip.push(i / BENDS, -1, 0, i / BENDS, 1, 0); if (i) { const a = i * 2 - 2; sides.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    tails = mesh(strip, sides, TAIL, PAINT.tail); flashes = mesh([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3], FLASH, PAINT.flash);
  }
  function add({ at, v, life = 1, tail = .2, thick = .03, drag = 3, fall = 6, floor = -1000, hot = 0xfff0b0, cold = 0xff8a1a, pop = 0, wait = 0 }) {
    if (window.PVP_BATTLE_SIM?.lowEffects) return; make(); const i = next++ % MOST; numbers.set([at.x, at.y, at.z, seen.now.value + wait, v.x, v.y, v.z, life, drag, fall, floor + .02, tail, thick, pop, hot, cold], i * EACH);
    buffer.needsUpdate = true;      // (all of it, every time: sent piece by piece, the card would keep those of the last bang, and show them once more with the next)
    until = Math.max(until, seen.now.value + wait + life + Math.max(tail, .13)); tails.visible = flashes.visible = true;
  }
  function tick(dt) {
    if (!until) return; seen.now.value += dt; seen.pixel.value = 1.1 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, renderer.domElement.height / renderer.getPixelRatio());
    if (seen.now.value > until) clear();                                      // (all are out: the clock begins again, or it would lose its small numbers)
  }
  function clear() { until = next = seen.now.value = 0; numbers.fill(0); if (buffer) { buffer.needsUpdate = true; tails.visible = flashes.visible = false; } }
  let warm = false;
  function ready() { if (warm) return; warm = true; make(); const g = new THREE.Group(); for (const m of [tails, flashes]) g.add(new THREE.Mesh(m.geometry, m.material)); renderer.compile(g, camera, scene); }
  eachFrame('sparks', tick, 'specks');
  return { add, tick, clear, ready, get count() { let n = 0; for (let i = 0; i < Math.min(next, MOST); i++) { const k = i * EACH; if (seen.now.value < numbers[k + 3] + numbers[k + 7] + numbers[k + 11]) n++; } return n; } };
})();
