// ── Water ──────────────────────────────────────────────────────────────────────────────────────────
// What a balloon full of it does when it bursts. White most of all: spray, some hundred pictures with a hundred little drops each; under it, for the first moment, clear
// water that is torn to pieces; single drops, quick as they are; and all of it comes down like a shower and lies there as a puddle that mirrors the sky, until it has dried.
// The clear water is some four thousand lumps that fly like thrown water does. They are drawn into a small picture first, where neighbours run into each other; what comes
// out is a skin with a thickness, and that bends and mirrors the world behind it. (Phones and slow computers: no bending, the same shape.)
//   PVP_WATER.burst(at, size, floor, what)   size 1: some ten metres across. floor: the height of the ground under it. what: 'melon', juice and nothing but juice (melon.js); without it water, and the
//                                       rags of the balloon that flew there, in its colour. False: not here (yet)
//   PVP_WATER.round(r, own)             a balloon to throw, for whoever makes the rounds (game/bullets.js)
//   PVP_WATER.balloon() .rubber(color)  its shape, one metre round, and its paint: the launcher in looks-skins.js is built with them. COLORS, mine: which one is in front now
//   PVP_WATER.tick(dt)   PVP_WATER.clear()   PVP_WATER.ready()
window.PVP_WATER = (() => {
  'use strict';
  const MOST = 4, LIFE = 1.9, WET = 10, P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), slots = [], corner = new THREE.Vector2(), wide = { value: new THREE.Vector2(1, 1) };
  let n = 11; const dice = () => (n = n * 16807 % 2147483647) / 2147483647;
  // Clouds to read off instead of reckoning them out for every dot of the screen: r and g one size of them, b and a three sizes on top of each other. It repeats every 16 metres.
  const NOISE = `uniform sampler2D mist;vec2 two(vec2 p){return texture2D(mist,p*.0625).rg;}float cloud(vec2 p){return texture2D(mist,p*.0625).r;}float clouds(vec2 p){return texture2D(mist,p*.0625).b;}`;
  function clouds() {
    const N = 256, out = new Uint8Array(N * N * 4), smooth = f => f * f * (3 - 2 * f), sheet = cells => { const dots = Float32Array.from({ length: cells * cells }, dice), at = (x, y) => dots[y % cells * cells + x % cells], big = N / cells; return (x, y) => { const u = x / big, v = y / big, i = u | 0, j = v | 0, f = smooth(u - i), g = smooth(v - j); return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g; }; };
    const [a, b, ...c] = [16, 16, 16, 32, 64, 16, 32, 64].map(sheet); for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++) for (const v of [a(x, y), b(x, y), c[0](x, y) * .55 + c[1](x, y) * .3 + c[2](x, y) * .15, c[3](x, y) * .55 + c[4](x, y) * .3 + c[5](x, y) * .15]) out[k++] = v * 255;
    const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  }

  // ── The lumps. a: what it belongs to (0 the wall, 1 the first bulge, 2 the column), which way, how far along it, when it sets out. b: how tall its finger is, two dice, how far from the middle of its finger
  function lumps() {
    const a = [], b = [], F = 34, one = (...x) => { a.push(...x.slice(0, 4)); b.push(...x.slice(4)); };
    for (let f = 0; f < F; f++) { const mid = (f + .9 * (dice() - .5)) / F, tall = .55 + .55 * dice() ** 1.2, K = 58 + 30 * dice() | 0;
      for (let i = 0; i < K; i++) { const s = (i + dice()) / K, off = dice() * 2 - 1; one(0, mid + off * .55 / F * (1 - .8 * s ** .8), s, .02 * dice(), tall, dice(), dice(), Math.abs(off)); } }
    for (let i = 0; i < 1300; i++) { const s = .86 * dice() ** .75; one(3, dice(), s, .02 * dice(), .8, dice(), dice(), dice()); }                // (the skin between the fingers)
    for (let i = 0; i < 260; i++) one(1, dice(), dice(), .01 * dice(), 1, dice(), dice(), dice());
    for (let i = 0; i < 300; i++) { const s = i < 30 ? .94 + .06 * dice() : dice(); one(2, dice(), s, .04 + .06 * (1 - s), 1, dice(), dice(), dice()); }
    for (let i = 0; i < 260; i++) one(4, (i + dice()) / 260, dice(), .02 * dice(), 1, dice(), dice(), dice());                                         // (and what runs out over the ground)
    return many([-1, -1, 1, -1, 1, 1, -1, 1], { a, b });
  }
  // One small square, drawn once for every four numbers of the lists; in no order, so that a slow computer can draw the first half of them.
  function many(quad, lists) {
    const g = new THREE.InstancedBufferGeometry(), n = g.all = lists.a.length / 4, order = Array.from({ length: n }, (_, i) => i); for (let i = n; i-- > 1;) { const k = dice() * (i + 1) | 0; [order[i], order[k]] = [order[k], order[i]]; }
    g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute(quad.flatMap((v, i) => i % 2 ? [v, 0] : [v]), 3));
    for (const [name, list] of Object.entries(lists)) g.setAttribute(name, new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => list[order[i >> 2] * 4 + i % 4]), 4)); g.instanceCount = n; return g;
  }
  // Thrown and slowed down by the air: k says how much. G: three times as heavy as in the world, or water as high as a house looks like slow motion.
  const FLY = `const float G=30.;vec3 way(vec3 v,float k,float t){float e=(1.-exp(-k*t))/k;return vec3(v.x*e,(v.y+G/k)*e-G*t/k,v.z*e);}
    vec3 pace(vec3 v,float k,float t){float e=exp(-k*t);return vec3(v.x*e,(v.y+G/k)*e-G/k,v.z*e);}`;
  const FIELD_V = `attribute vec4 a,b;uniform vec3 at,lean;uniform vec4 now;uniform float ground,z0,much;varying vec2 q;varying vec3 give;${FLY}
    void main(){float t=max(now.x-a.w,0.),s=a.z,k=2.3,big,w=1.,white,ph=b.x*97.,own=fract(ph*.37);float turn=(a.y+now.z)*6.2832;vec3 o=vec3(cos(turn),0.,sin(turn)),side=vec3(-o.z,0.,o.x),v,from=o*.45,more=vec3(0.);bool flat_=false;
      if(a.x<.5){v=o*(5.4+9.6*s)*(.7+.55*own);v.y=(5.+24.*s)*b.x;
        if(now.w>.5){float up=own*2.-1.1;v=(o*sqrt(max(1.-up*up,.05))+vec3(0.,up,0.))*(4.+19.*s);}
        float torn=smoothstep(.06,.4,t+.16*b.y)*smoothstep(.0,.4,s),bead=.5+.5*sin(s*(48.+40.*own)+ph*3.+2.5*sin(s*17.+ph));
        big=mix(.34,.15,s)*mix(1.,.3,smoothstep(.08,.6,t));big*=mix(1.,.1+1.2*bead*bead*(.5+b.z),torn);w=mix(1.,.8,b.w*torn);white=.12+.5*b.y+.4*s*b.z+.5*exp(-t*9.);
        more=(side*(sin(s*7.+ph)*.6+sin(s*15.+ph*1.7)*.3+(b.z-.5)*.9)+o*(sin(s*9.+ph*2.3)*.5+(b.y-.5)*.9)+vec3(0.,sin(s*12.+ph*1.3)*.4+(b.w-.5)*.8,0.))*(.25+s)*min(t*2.2,1.6);}
      else if(a.x<1.5){float up=.15+.85*b.y;if(now.w>.5)up=up*2.-1.15;v=(o*sqrt(max(1.-up*up,.05))+vec3(0.,up,0.))*(12.+14.*s);k=5.5;big=(.3+.34*b.z)*(1.-smoothstep(.05,.3,t+.07*b.w));white=.15+.55*b.z;}
      else if(a.x<2.5){v=o*1.4*(1.-.6*s)*b.y;from=o*.42*sqrt(b.y)*(1.-.65*s);v.y=(8.+27.*s)*(now.w>.5?.45:1.);k=2.;float bead=.5+.5*sin(s*37.+4.);big=mix(.38,.22,s)*mix(1.,.34,smoothstep(.25,.8,t+.2*b.z))*mix(1.,.15+1.1*bead,smoothstep(.2,.6,t)*smoothstep(.15,.6,s));white=.2+.6*b.z;
        more=vec3(sin(s*6.+now.z*20.)+(b.z-.5)*1.6,0.,cos(s*5.+now.z*33.)+(b.w-.5)*1.6)*(.2+s*s)*t*.8;}
      else if(a.x<3.5){v=o*(5.2+8.6*s)*(.8+.4*b.z);v.y=(4.5+22.*s)*(.72+.13*sin(turn*5.+3.)+.15*b.y);if(now.w>.5)v*=0.;float torn=smoothstep(.05,.42,t+.1*b.y);big=mix(.38,.07,torn);w=mix(.8,.55,torn);white=.1+.55*b.z+.5*exp(-t*9.);more=(side*(sin(turn*9.+s*8.)+(b.z-.5)*2.)+vec3(0.,sin(turn*13.+s*5.),0.))*.45*s*min(t*2.,1.4);if(now.w>.5)big=0.;}
      else{v=o*(13.+9.*b.y);k=3.2;big=(.2+.12*b.z)*(1.-smoothstep(.06,.3,t+.08*b.w));w=.5;white=.1+.4*b.z;flat_=true;if(now.w>.5)big=0.;}
      v+=lean*(.35+.65*s);vec3 p=at+(from*min(1.,t*20.)+more+way(v,k,t))*now.y,go=pace(v,k,t)*now.y;
      if(flat_){p.y=ground+(.03+.12*b.y*exp(-t*8.))*now.y;go.y=0.;}big*=now.y*smoothstep(0.,.03,t);if(!flat_)big*=smoothstep(ground-.12*now.y,ground+.1*now.y,p.y);
      vec4 e=viewMatrix*vec4(p,1.);vec3 g=(viewMatrix*vec4(go,0.)).xyz;float fast=length(g.xy);vec2 d=fast>.01?g.xy/fast:vec2(0.,1.);float longer=1.+min(fast*.018/max(big,.04),1.1);
      q=position.xy;give=vec3(w,w*exp(clamp(-.6*(-e.z-z0),-7.,7.)),w*white);e.xy+=d*q.y*big*longer+vec2(d.y,-d.x)*q.x*big;
      gl_Position=now.x<a.w||big<.012||e.z>-.12||fract(b.y*57.31)>much?vec4(2.,2.,2.,1.):projectionMatrix*e;}`;
  const FIELD_F = `varying vec2 q;varying vec3 give;void main(){float r=1.-dot(q,q);if(r<0.)discard;gl_FragColor=vec4(give*r*r,1.);}`;

  // ── The skin over them
  // What is thrown: what it swallows of the light that goes through it, its foam in the shade and in the sun, and what colour it leaves on the ground (and how strongly); how much of it there is, of all the lumps and drops
  const LIQUIDS = { water: { swallows: [.5, .15, .07], shade: [.55, .74, .87], foam: [1, 1, 1], stain: [0, 0, 0, 0], much: 1 }, melon: { swallows: [.02, .62, .5], shade: [.98, .42, .46], foam: [1, .84, .82], stain: [1, .5, .5, .34], much: .36 } };
  const LIGHT = `uniform sampler2D seen;uniform vec2 wide;uniform float lens,day;uniform vec3 sky,earth,sun,upward;
    vec3 mirror(vec3 v,vec3 n){float up=dot(reflect(v,n),upward);return mix(earth,mix(sky,vec3(1.),.35*smoothstep(.3,1.,up)),smoothstep(-.35,.3,up));}
    float glint(vec3 n,float sharp){return pow(max(dot(n,normalize(sun+vec3(0.,0.,1.))),0.),sharp);}`;
  const SKIN_V = `uniform vec3 mid;uniform float reach;void main(){vec4 e=viewMatrix*vec4(mid,1.);gl_Position=-e.z<reach*1.15?vec4(position.xy,0.,1.):projectionMatrix*vec4(e.xy+position.xy*reach*1.12,e.z+reach*.0,1.);}`;
  const SKIN_F = `uniform sampler2D field;uniform vec3 swallows,shadeOf,foamOf;uniform mat4 projectionMatrix;uniform vec4 now;uniform vec2 heart,texel;uniform float z0,over;${LIGHT}${NOISE}
    const float T0=.36;float high(vec2 at){return log(1.+2.6*max(texture2D(field,at).r-T0*.75,0.));}
    void main(){vec2 at=gl_FragCoord.xy/wide;vec4 f=texture2D(field,at);if(f.r<T0*.5)discard;float hole=smoothstep(.03,.3,now.x);{float far=max(z0-log(max(f.g/f.r,1e-5))/.6,.15),mm=2.*far/(projectionMatrix[1][1]*wide.y);vec2 w=(at-heart)*wide*mm/now.y;float lace=clouds(w*2.6+vec2(3.,-now.x*3.))*.6+cloud(w*11.+vec2(5.,-now.x*9.))*.4;f.rgb*=mix(1.,smoothstep(.3,.62,lace),hole*exp(-f.r*.1));}float soft=max(fwidth(f.r)*.7,.03),there=smoothstep(T0-soft,T0+soft,f.r)*mix(.35,1.,smoothstep(T0,T0*6.,f.r));if(there<.02)discard;      // (thin at its edges: thrown water has no hard ones)
      float z=max(z0-log(max(f.g/f.r,1e-5))/.6,.15),m=2.*z/(projectionMatrix[1][1]*wide.y);vec2 px=texel*1.5,step_=px*wide*m*2.;
      vec2 slope=vec2(high(at+vec2(px.x,0.))-high(at-vec2(px.x,0.)),high(at+vec2(0.,px.y))-high(at-vec2(0.,px.y)))/step_*.34*now.y;
      vec2 here=(at-heart)*wide*m/now.y;float t=now.x;vec2 fine=two(here*5.5+vec2(0.,-t*7.))-.5,finer=two(here*15.+vec2(9.,-t*13.))-.5;
      vec3 n=normalize(vec3(-slope-fine*.42-finer*.16,1.)),v=normalize(vec3((at*2.-1.)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.));
      float thick=min(log(1.+f.r)*.55,1.6),F=.03+.97*pow(1.-n.z,3.2),white=clamp(f.b/f.r,0.,1.);
      vec3 back=mirror(v,n),c;float solid=1.;
      if(lens>.5){vec2 off=-n.xy*(.22+.34*thick)*now.y/(m*wide);off*=min(1.,.16/max(length(off),1e-4));c=texture2D(seen,clamp(at+off,.003,.997)).rgb*exp(-thick*swallows);c=mix(c,back,F);}
      else{c=mix(mix(earth,sky,.6)*exp(-swallows),back,.35+.65*F);solid=clamp(.42+.2*thick+F,0.,.96);}
      c+=(glint(n,110.)*1.5+glint(n,16.)*.2)*day;
      float grain=clouds(here*7.+vec2(0.,-t*9.))*.6+cloud(here*26.+vec2(0.,-t*20.))*.4;white=smoothstep(.34,.66,grain+(white-.5)*.85);c=mix(c,mix(shadeOf,foamOf,clamp(.5+.5*n.y+.6*(grain-.4),0.,1.))*(.35+.65*day),white*.9);solid=mix(solid,1.,white);
      gl_FragColor=vec4(c,there*solid*over);float e=-z;gl_FragDepthEXT=clamp((projectionMatrix[2][2]*e+projectionMatrix[3][2])/z*.5+.5,0.,1.);}`;


  // ── Spray: most of what one sees of thrown water, and white. Pictures of some hundred little drops each, that spread as they fly; every drop in them has a life of its own, so that they thin out and do not fade.
  // a: 0 it flies, 1 it is the little crown where a drop comes down; which way, how far out, how high. b: how big, when, how long, a dice
  function spray() {
    const a = [], b = [], span = (from, to) => from + (to - from) * dice();
    for (let i = 0; i < 330; i++) { const k = i % 10; a.push(0, dice(), ...(k < 5 ? [span(4, 13), span(13, 30)] : k < 7 ? [span(0, 2.4), span(17, 37)] : k < 9 ? [span(9, 21), span(3, 12)] : [span(3, 10), span(23, 35)])); b.push(k < 7 ? span(.3, .74) : span(.24, .55), k < 5 ? span(.02, .16) : k < 7 ? span(.04, .16) : .05 * dice(), k < 7 ? span(.75, 1.3) : k < 9 ? span(.35, .75) : span(1, 1.5), dice()); }
    for (let i = 0; i < 170; i++) { a.push(1, dice(), 6.4 * Math.sqrt(dice()), 0); b.push(span(.09, .26), span(.62, 1.6), .2, dice()); }
    return many([-1, -1, 1, -1, 1, 1, -1, 1], { a, b });
  }
  // Four of them on one sheet, flying upwards. Red: how much of a drop is there. Green: how long it lasts. Blue: the haze between them.
  function sprayPicture() {
    const N = 512, H = N / 2, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); const bell = () => (dice() + dice() + dice() - 1.5) / 1.5;
    for (let k = 0; k < 4; k++) { g.save(); g.beginPath(); g.rect(k % 2 * H, (k >> 1) * H, H, H); g.clip(); g.translate(k % 2 * H + H / 2, (k >> 1) * H + H / 2);
      const f = g.createRadialGradient(0, H * .1, 0, 0, H * .1, H * .46); f.addColorStop(0, 'rgb(0,0,150)'); f.addColorStop(.5, 'rgb(0,0,66)'); f.addColorStop(1, 'rgb(0,0,0)'); g.fillStyle = f; g.fillRect(-H / 2, -H / 2, H, H);
      const drop = (x, y, r) => { if (Math.abs(x) + r > H * .485 || Math.abs(y) + r > H * .485) return; g.fillStyle = `rgb(255,${40 + 215 * dice() | 0},0)`; g.beginPath(); g.ellipse(x, y, r * .8, r * (1 + .7 * dice()), 0, 0, 7); g.fill(); };
      for (let i = 0; i < 9; i++) { let x = bell() * H * .2, y = H * (.12 + .3 * dice()), way = bell() * .5; for (let j = 0, n = 16 + 14 * dice(); j < n; j++) { x += way * 6 + bell() * 5; y -= 5 + 5 * dice(); way += bell() * .16; drop(x, y, (1 - j / n) ** .6 * (2 + 2.6 * dice()) + .5); } }      // strings of drops
      for (let i = 0; i < 230; i++) drop(bell() * H * .42, bell() * H * .42, .5 + 1.7 * dice() ** 2.5); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  }
  const SPRAY_V = `attribute vec4 a,b;uniform vec3 at,lean;uniform vec4 now;uniform float ground,much;varying vec2 on;varying float age,keep,pale;${FLY}
    void main(){float t=now.x-b.y,turn=(a.y+now.z)*6.2832,cell=floor(fract(b.w*7.31)*4.),big=b.x*now.y;vec3 o=vec3(cos(turn),0.,sin(turn));vec2 q=position.xy;vec4 e;keep=1.;pale=fract(b.w*13.7);age=clamp(t/b.z,0.,1.);
      if(a.x<.5){float k=2.2+1.4*b.w;vec3 v=o*a.z+vec3(0.,a.w,0.);if(now.w>.5){float up=b.w*2.-1.1;v=(o*sqrt(max(1.-up*up,.05))+vec3(0.,up,0.))*length(vec2(a.z,a.w))*.75;}v+=lean*.7;
        vec3 p=at+(o*.3+way(v,k,max(t,0.)))*now.y,g=(viewMatrix*vec4(pace(v,k,max(t,0.)),0.)).xyz;big*=.3+1.15*smoothstep(0.,.4,t);keep=smoothstep(ground-.35*big,ground+.4*big,p.y);
        e=viewMatrix*vec4(p,1.);float fast=length(g.xy);vec2 d=fast>.5?g.xy/fast:vec2(0.,1.);e.xy+=d*q.y*big*(1.+min(fast*.035,.8))+vec2(d.y,-d.x)*q.x*big;}
      else{e=viewMatrix*vec4(at.x+o.x*a.z*now.y,ground+.01,at.z+o.z*a.z*now.y,1.);e.xyz+=vec3(q.x*big*(.45+.7*age),0.,0.)+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*(q.y*.5+.5)*big*2.2*sin(.4+age*2.4);}
      on=(q*.5+.5+vec2(mod(cell,2.),floor(cell*.5)))*.5;gl_Position=t<0.||age>=1.||keep<.02||e.z>-.2||fract(b.w*31.7)>much?vec4(2.,2.,2.,1.):projectionMatrix*e;}`;
  const SPRAY_F = `uniform sampler2D drops;uniform vec3 shadeOf,foamOf;uniform float day,over;varying vec2 on;varying float age,keep,pale;
    void main(){vec4 s=texture2D(drops,on);float life=s.g/max(s.r,.03),a=(s.r*smoothstep(age*1.1-.12,age*1.1+.04,life)*1.25+s.b*.5*(1.-age)*(1.-age))*keep;if(a<.012)discard;
      gl_FragColor=vec4(mix(shadeOf+.05,foamOf,min(1.,smoothstep(.05,.7,s.r)*(.45+.55*pale)+.1))*(.35+.65*day),min(a,.95)*(.55+.4*pale)*over);}`;

  // ── Single drops, thrown further than the rest: small and quick, most of them white with speed. a: which way, how far out, how high, when. b: how big, three dice
  function beads() { const a = [], b = []; for (let i = 0; i < 1100; i++) { a.push(dice(), 3 + 19 * dice(), 8 + 26 * dice(), .1 * dice() ** 2); b.push(i % 14 ? .008 + .02 * dice() ** 1.6 : .03 + .03 * dice(), dice(), dice(), dice()); } return many([-1, -1, 1, -1, 1, 1, -1, 1], { a, b }); }
  const BEAD_V = `attribute vec4 a,b;uniform vec3 at,lean;uniform vec4 now;uniform float ground,much;varying vec2 q;varying float glass,near_;${FLY}
    void main(){float t=now.x-a.w,turn=(a.x+now.z)*6.2832,k=1.5+1.8*b.y;vec3 o=vec3(cos(turn),0.,sin(turn)),v=o*a.y;v.y=a.z;if(now.w>.5){v.y=(b.w*2.-1.1)*a.z*.8;}v+=lean;
      vec3 p=at+o*.4*now.y+way(v,k,max(t,0.))*now.y,g=(viewMatrix*vec4(pace(v,k,max(t,0.))*now.y,0.)).xyz;vec4 e=viewMatrix*vec4(p,1.);float fast=length(g.xy);vec2 d=fast>.01?g.xy/fast:vec2(0.,1.);
      float far=-e.z,px=far*2./(projectionMatrix[1][1]*720.),big=max(b.x*now.y*smoothstep(0.,.08,t),px*.62);glass=max(smoothstep(.028,.045,b.x),.35*b.z);near_=smoothstep(.6,5.,far);big=min(big,far*.0075);q=position.xy;e.xy+=d*q.y*(big+min(fast*.011,big*5.))+vec2(d.y,-d.x)*q.x*big;
      gl_Position=t<0.||p.y<ground+.02||far<.15||fract(b.y*31.7)>much?vec4(2.,2.,2.,1.):projectionMatrix*e;}`;
  const BEAD_F = `uniform vec4 now;uniform vec3 foamOf;varying vec2 q;varying float glass,near_;${LIGHT}
    void main(){float r=dot(q,q);if(r>1.)discard;vec3 n=vec3(q,sqrt(1.-r));vec2 at=gl_FragCoord.xy/wide;vec3 back=mirror(vec3(0.,0.,-1.),n),c=lens>.5?texture2D(seen,clamp(at-n.xy*vec2(.05,.085),.003,.997)).rgb:mix(earth,sky,.6-.5*n.y);
      c=mix(c,back,(.05+.95*pow(1.-n.z,2.4))*.85)+glint(n,40.)*1.7*day;c=mix(foamOf*(.35+.65*day),c*mix(vec3(1.),foamOf,.6),glass*.75);gl_FragColor=vec4(c,(.35+.5*near_)*smoothstep(1.,.5,r));}`;

  // ── The puddle: wet ground, dark; and where the water stands on it, a mirror with rings running over it from every drop that falls in
  const POOL_V = `uniform vec3 at;uniform float reach,ground;varying vec3 p;varying vec2 q;void main(){q=position.xy;p=vec3(at.x+q.x*reach,ground+.03,at.z+q.y*reach);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  const RINGS = 9;
  const POOL_F = `uniform vec4 now,stain;uniform vec3 foamOf;uniform vec3 falls[${RINGS}];uniform mat4 projectionMatrix;uniform float reach;varying vec3 p;varying vec2 q;${LIGHT.replace("uniform vec2 wide;", "uniform vec2 wide;uniform vec3 at;")}${NOISE}
    void main(){float t=now.x,far=length(q);if(far>1.)discard;vec2 here=q*reach/now.y,mine=here+now.z*37.;float grown=1.-exp(-t*3.6),blot=clouds(mine*.46)*1.35+cloud(mine*1.7)*.18;
      float wet=grown*1.02+(blot-.78)*.95-far*1.28-smoothstep(4.5,${WET.toFixed(1)},t)*1.5;if(wet<=0.)discard;float damp=smoothstep(0.,.1,wet),film=smoothstep(.07,.3,wet);
      vec2 slope=vec2(0.);if(t<4.2)for(int i=0;i<${RINGS};i++){float s=t-falls[i].z;vec2 d=here-falls[i].xy;float l=length(d),out_=s*1.5;if(s>0.&&s<1.7)slope+=d/max(l,.02)*sin((l-out_)*17.)*exp(-pow((l-out_)*3.4,2.))*(1.-s/1.7)*.5;}
      float stir=exp(-t*1.5);slope+=(two(here*2.6+t*1.6)-.5)*(.34*stir+.02);
      vec3 v=normalize(p-cameraPosition),n=normalize(vec3(slope.x,1.,slope.y)*vec3(film,1.,film)),r=reflect(v,n);r.y=abs(r.y)+.01;float F=.04+.96*pow(1.-max(dot(-v,n),0.),4.);
      vec3 back=mix(sky,vec3(1.),.2*smoothstep(.3,1.,r.y));if(lens>.5){vec4 to=projectionMatrix*viewMatrix*vec4(p+r*26.,1.);vec2 uv=to.xy/to.w*.5+.5;vec2 in_=smoothstep(0.,.08,uv)*smoothstep(1.,.92,uv);if(to.w>0.)back=mix(back,texture2D(seen,clamp(uv,.003,.997)).rgb,in_.x*in_.y);}
      vec3 s=normalize((vec4(sun,0.)*viewMatrix).xyz);float spark_=0.,spark=pow(max(dot(r,s),0.),160.)*2.*day,foam=stir*smoothstep(.5,.78,clouds(here*3.6+t*.7))*.5;
      float mirror_=film*min(F*1.25+.06,.94),dark=damp*.42;float dyed=stain.a*max(film,damp*.6);dark*=1.-min(1.,stain.a*1.6);vec3 c=back*mirror_+spark*film+stain.rgb*(.3+.7*day)*dyed*(1.-mirror_);float a=1.-(1.-dark)*(1.-mirror_)*(1.-dyed);c=mix(c,foamOf*(.35+.65*day),foam);a=mix(a,1.,foam);gl_FragColor=vec4(c,a);}`;

  // ── One splash: its pictures, all with the same numbers
  let shape = null, mist = null, drops = null, field = null, seen = null, empty = null, epoch = 0, late = 0, copied = '';      // late: how long a picture takes here, smoothed
  function slot() {
    shape ||= { lumps: lumps(), beads: beads(), spray: spray(), flat: many([-1, -1, 1, -1, 1, 1, -1, 1], { a: [0, 0, 0, 0] }) }; empty ||= new THREE.DataTexture(new Uint8Array(4), 1, 1); mist ||= clouds(); drops ||= sprayPicture();
    field ||= new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    const u = { at: { value: P(0, 0, 0) }, now: { value: new THREE.Vector4(0, 1, 0, 0) }, lean: { value: P(0, 0, 0) }, ground: { value: 0 }, z0: { value: 10 }, mid: { value: P(0, 0, 0) }, reach: { value: 9 }, over: { value: 1 },
      mist: { value: mist }, drops: { value: drops }, field: { value: field.texture }, seen: { value: empty }, wide, texel: { value: new THREE.Vector2(1, 1) }, heart: { value: new THREE.Vector2(.5, .5) }, lens: { value: 0 }, day: { value: 1 },
      sky: { value: new THREE.Color(.62, .8, .95) }, earth: { value: new THREE.Color(.2, .24, .27) }, sun: { value: P(.3, .8, .5) }, upward: { value: P(0, 1, 0) }, swallows: { value: P(0, 0, 0) }, shadeOf: { value: P(0, 0, 0) }, foamOf: { value: P(1, 1, 1) }, stain: { value: new THREE.Vector4() }, much: { value: 1 }, falls: { value: Array.from({ length: RINGS }, () => P(0, 0, 99)) } };
    const paint = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, extensions: { derivatives: true, fragDepth: true }, ...more });
    const put = (g, m, order, reach) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = order; o.visible = false; o.userData.noSmooth = true; scene.add(o); return o; };
    const lens = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    const s = { u, t: 99, wall: new THREE.Scene(), pool: put(shape.flat, paint(POOL_V, POOL_F, { ...lens, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 }), 2), skin: put(shape.flat, paint(SKIN_V, SKIN_F), 5), spray: put(shape.spray, paint(SPRAY_V, SPRAY_F), 6), beads: put(shape.beads, paint(BEAD_V, BEAD_F), 7) };
    const f = new THREE.Mesh(shape.lumps, paint(FIELD_V, FIELD_F, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false })); f.frustumCulled = false; s.wall.add(f);
    s.pool.onBeforeRender = (r, _, cam) => { light(u, r, cam); copy(u, r, 'under' + epoch + cam.id); };
    s.skin.onBeforeRender = (r, _, cam) => { light(u, r, cam); draw(s, r, cam); copy(u, r, 'over' + epoch + cam.id); };
    return s;
  }
  // What is on the screen so far, as a picture to bend and to mirror: at most two of them for one frame, one under the puddles and one over them. Not on phones and slow computers, and not where the game itself is drawn into a picture.
  const weak = () => isTouchUI() || late > .024;
  function copy(u, r, which) {
    if (weak() || r.getRenderTarget()) { u.lens.value = 0; return; } const { x, y } = wide.value;
    if (seen?.image.width !== x || seen.image.height !== y) { seen?.dispose(); seen = new THREE.FramebufferTexture(x, y); seen.minFilter = seen.magFilter = THREE.LinearFilter; }
    if (copied !== which) { r.copyFramebufferToTexture(corner, seen); copied = which; } u.seen.value = seen; u.lens.value = 1;
  }
  const V = P(0, 0, 0), C = new THREE.Color(), OLD = new THREE.Color();
  function light(u, r, cam) {
    const to = r.getRenderTarget(); to ? wide.value.set(to.width, to.height) : r.getDrawingBufferSize(wide.value);
    u.upward.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); u.sun.value.set(.35, .8, .3).normalize().transformDirection(cam.matrixWorldInverse);
    const sky = scene.background?.isColor ? C.copy(scene.background).convertLinearToSRGB() : C.setRGB(.6, .78, .95), bright = Math.max(sky.r, sky.g, sky.b); u.sky.value.setRGB(sky.r * .8 + .2 * bright, sky.g * .85 + .15 * bright, sky.b); u.day.value = Math.min(1, .22 + bright * .95); u.earth.value.setRGB(.2, .23, .26).multiplyScalar(.35 + .65 * u.day.value);
  }
  function draw(s, r, cam) {
    const u = s.u, less = weak() ? 3 : 2, w = Math.ceil(wide.value.x / less), h = Math.ceil(wide.value.y / less); if (field.width !== w || field.height !== h) field.setSize(w, h); u.texel.value.set(1 / w, 1 / h);
    V.copy(u.mid.value).applyMatrix4(cam.matrixWorldInverse); u.z0.value = Math.max(1, -V.z); V.applyMatrix4(cam.projectionMatrix); u.heart.value.set(V.x * .5 + .5, V.y * .5 + .5);
    const was = r.getRenderTarget(), alpha = r.getClearAlpha(), shadows = r.shadowMap.autoUpdate, clear = r.autoClear; r.getClearColor(OLD); r.shadowMap.autoUpdate = false; r.autoClear = true; r.setClearColor(0, 0); r.setRenderTarget(field); r.clear(); r.render(s.wall, cam);
    r.setRenderTarget(was); r.setClearColor(OLD, alpha); r.shadowMap.autoUpdate = shadows; r.autoClear = clear;
  }

  // ── The balloons ──
  const COLORS = [0xff3d7f, 0xffb81c, 0x37d15b, 0x8a4dff, 0xff6a1f, 0x14c7e0], flying = []; let mine = 0;      // mine: the colour of the one that is in my launcher now
  // A balloon full of water, one metre round: heavy at the bottom (-Y), its knot at the top. The rubber shines, and light comes through where it is thin.
  let form = null; const balloon = () => form ||= (() => {
    const line = [[0, -.5], [.17, -.485], [.33, -.415], [.45, -.29], [.5, -.12], [.485, .05], [.41, .21], [.29, .335], [.165, .425], [.075, .485], [.04, .52], [.05, .545], [.062, .56], [.05, .578], [.032, .59], [.06, .625], [.1, .655], [.085, .66], [.03, .63], [0, .625]];
    const curve = new THREE.SplineCurve(line.slice(0, 11).map(p => new THREE.Vector2(...p))).getPoints(26), g = new THREE.LatheGeometry([...curve, ...line.slice(11).map(p => new THREE.Vector2(...p))], 30); g.computeVertexNormals(); return g; })();
  function rubber(color) {
    return new THREE.ShaderMaterial({ uniforms: { color: { value: new THREE.Color(color).convertLinearToSRGB() }, day: { value: 1 }, wobble: { value: new THREE.Vector3() } }, toneMapped: false,
      vertexShader: `uniform vec3 wobble;varying vec3 n,v,p;void main(){p=position;float low=smoothstep(.55,-.5,position.y);vec3 at=position;at.x*=1.+wobble.x*low+wobble.z*.5*sin(position.y*9.)*low;at.z*=1.+wobble.x*low-wobble.z*.5*sin(position.y*9.)*low;at.y*=1.-wobble.x*.9;at.x+=wobble.y*low*low*.3;
        n=normalize(normalMatrix*normal);vec4 e=modelViewMatrix*vec4(at,1.);v=e.xyz;gl_Position=projectionMatrix*e;}`,
      fragmentShader: `uniform vec3 color;uniform float day;varying vec3 n,v,p;void main(){vec3 N=normalize(n),V=normalize(-v);float edge=1.-max(dot(N,V),0.),up=N.y*.5+.5,neck=smoothstep(.36,.5,p.y);
        vec3 deep=color*color*.62,c=mix(deep,color,smoothstep(.05,.95,up*.75+.35*edge));c=mix(c,mix(color,vec3(1.),.38),pow(edge,2.2)*.75*(1.-neck));      // (light runs through it to the rim)
        c+=color*.35*pow(max(dot(N,normalize(vec3(-.25,-.8,.5))),0.),2.5)*(1.-neck);c=mix(c,deep*.9,neck*.55);                                                  // the light that came in at the top comes out at the bottom
        vec3 h=normalize(normalize(vec3(.35,.85,.45))+V);float s=pow(max(dot(N,h),0.),150.)*1.1+pow(max(dot(N,h),0.),22.)*.2;vec2 w=N.xy-vec2(-.42,.5);s+=smoothstep(.17,.12,max(abs(w.x)*1.1,abs(w.y)))*.55*(1.-neck);       // a window in it
        gl_FragColor=vec4((c+s)*(.3+.7*day),1.);}` });
  }
  // One in the air: heavy end first, its knot behind it, shaking like a pudding and losing drops. r: how big the round is for whoever is hit by it (this one is only seen).
  function round(r, own) {
    ready();
    const g = new THREE.Group(), color = COLORS[own ? mine : Math.random() * COLORS.length | 0], body = new THREE.Mesh(balloon(), rubber(color)); if (own) mine = (mine + 1) % COLORS.length;
    body.scale.setScalar(Math.max(r * 2.9, .42)); body.rotation.x = Math.PI; body.userData.noSmooth = true; g.add(body); g._alignToDir = true; flying.push({ g, body, color, at: P(0, 0, 0), dir: P(0, 0, 0), t: 0, gone: 0, drop: 0 }); if (flying.length > 40) flying.shift(); return g;
  }
  function fly(dt) {
    for (let i = flying.length; i--;) { const b = flying[i], p = b.g.position; if (!b.g.parent) { b.gone += dt; if (b.gone > .5) flying.splice(i, 1); continue; }
      b.t += dt; if (b.t > dt * 1.5) { b.dir.copy(p).sub(b.at); if (b.dir.lengthSq() > 1e-6) b.dir.normalize(); } b.at.copy(p); const shake = .1 + .22 * Math.exp(-b.t * 3), U = b.body.material.uniforms; U.wobble.value.set(Math.sin(b.t * 31) * shake * .8, Math.sin(b.t * 22 + 1) * shake, Math.sin(b.t * 41) * shake * .7); U.day.value = day(); b.body.rotation.z = .3 * Math.sin(b.t * 9);
      if ((b.drop -= dt) < 0 && p.distanceTo(camera.position) < 60) { b.drop = .016; PVP_SPECKS.add('bead', { at: P(p.x + rnd(-.1, .1), p.y - .1, p.z + rnd(-.1, .1)), v: P(b.dir.x * 5 + rnd(-.8, .8), rnd(-.4, 1), b.dir.z * 5 + rnd(-.8, .8)), size: rnd(.014, .034), color: 0xcfeeff, alpha: .85, life: rnd(.35, .7), hold: .7, fall: 13 }); } }
  }
  const day = () => { const s = scene.background?.isColor ? C.copy(scene.background).convertLinearToSRGB() : C.setRGB(.6, .78, .95); return Math.min(1, .3 + Math.max(s.r, s.g, s.b) * .85); };

  // ── It bursts
  function burst(at, size = 1, floor = -1000, what = 'water') {
    if (window.PVP_BATTLE_SIM?.lowEffects) return false; const L = LIQUIDS[what], plain = what === 'water', was = plain && flying.filter(b => b.at.distanceToSquared(at) < 16).sort((a, b) => a.at.distanceToSquared(at) - b.at.distanceToSquared(at))[0], color = was?.color ?? COLORS[Math.random() * COLORS.length | 0], dir = was?.dir; if (was) flying.splice(flying.indexOf(was), 1); const low = at.y - floor < 2.2 * size, add = PVP_SPECKS.add;
    let s = slots.find(x => x.t > WET) || (slots.length < MOST ? slots[slots.push(slot()) - 1] : slots.reduce((a, b) => b.t > a.t ? b : a)); const u = s.u, from = P(at.x, low ? floor + .12 : at.y, at.z); u.swallows.value.set(...L.swallows); u.shadeOf.value.set(...L.shade); u.foamOf.value.set(...L.foam); u.stain.value.set(...L.stain); u.much.value = L.much;
    for (const k of ['lumps', 'spray', 'beads']) shape[k].instanceCount = Math.ceil(shape[k].all * (weak() ? .5 : 1));
    s.t = s.warm = 0; s.low = low; u.at.value.copy(from); u.now.value.set(0, size, Math.random(), low ? 0 : 1); u.ground.value = floor > -900 ? floor : at.y - 60; u.lean.value.set(0, 0, 0); if (dir?.lengthSq() > .1) u.lean.value.set(dir.x, 0, dir.z).multiplyScalar(2.4);
    u.mid.value.copy(from).setY(from.y + (low ? 3.2 : 0) * size); u.reach.value = 9 * size; u.falls.value.forEach((f, i) => { const a = rnd(0, 6.28), far = Math.sqrt(Math.random()) * 4.4; f.set(Math.cos(a) * far, Math.sin(a) * far, i < 2 ? .1 * i : rnd(.5, 1.7)); });
    for (const k of ['skin', 'spray', 'beads']) s[k].visible = true; s.pool.visible = low;
    if (!plain) return true;
    // the rubber: torn to rags that whip away; and spray that hangs in the air
    for (let i = 0; i < 11; i++) { const a = rnd(0, 6.28), v = rnd(4, 13) * size; add('chip', { at: P(at.x, Math.max(at.y, floor + .3), at.z), v: P(Math.cos(a) * v, rnd(4, 13), Math.sin(a) * v), size: [rnd(.06, .16) * size, .012, rnd(.05, .12) * size], color, life: rnd(1.4, 2.6), hold: .85, fall: 17, spin: rnd(8, 18), floor: floor + .03 }); }
    if (at.distanceTo(camera.position) < 80) for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), v = rnd(2, 9) * size, high = i % 3 ? rnd(2, 8) : rnd(7, 15); add('puff', { at: P(from.x + Math.cos(a) * .5 * size, from.y + rnd(.1, 1.2) * size, from.z + Math.sin(a) * .5 * size), v: P(Math.cos(a) * v, high * size, Math.sin(a) * v), size: rnd(.4, .8) * size, grow: 2.6, life: rnd(.35, .8), color: 0xeaf6fd, alpha: .2, fall: 14 }); }
    return true;
  }
  function tick(dt) {
    epoch++; late += (Math.min(dt, .1) - late) * .05; fly(dt);
    for (const s of slots) { if (s.warm && !--s.warm) for (const k of KINDS) s[k].visible = false; if (s.t > WET) continue; s.t += dt; s.u.now.value.x = s.t; s.u.over.value = 1 - Math.min(1, Math.max(0, (s.t - LIFE + .3) / .3)); s.skin.visible = s.t < 1.5; s.spray.visible = s.beads.visible = s.t < LIFE; s.pool.visible = s.low && s.t < WET; }
  }
  const KINDS = ['pool', 'skin', 'spray', 'beads'], clear = () => { for (const s of slots) { s.t = 99; for (const k of KINDS) s[k].visible = false; } };
  // Made, and known to the graphics card, or the first splash of a match would hold up the picture: one is let off where nobody is, for three pictures.
  function ready() { if (slots.length) return; const s = slot(); slots.push(s); s.u.at.value.set(0, -900, 0); s.u.mid.value.set(0, -900, 0); s.u.ground.value = -901; s.u.now.value.set(.3, .01, 0, 0); s.warm = 3; for (const k of KINDS) s[k].visible = true; }
  return { burst, round, tick, clear, ready, slots, balloon, rubber, day, COLORS, get mine() { return mine; } };
})();

