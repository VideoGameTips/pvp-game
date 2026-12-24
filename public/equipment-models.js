// The utilities drawn by hand: each is a small object of its own in the hand. SUPPORT_BUILDERS in game.js asks for them by id.
(function () {
  'use strict';

  const SUPPORTS = Object.create(null);
  const PI = Math.PI;

  const dark = new THREE.MeshLambertMaterial({ color: 0x151619 });
  const black = new THREE.MeshLambertMaterial({ color: 0x050607 });
  const rubber = new THREE.MeshLambertMaterial({ color: 0x202226 });
  const steel = new THREE.MeshPhongMaterial({ color: 0x707881, shininess: 85, specular: 0xdde6ee });
  const brightSteel = new THREE.MeshPhongMaterial({ color: 0xb9c1c8, shininess: 115, specular: 0xffffff });
  const copper = new THREE.MeshPhongMaterial({ color: 0x9b4f2c, shininess: 65, specular: 0xffaa66 });
  const white = new THREE.MeshLambertMaterial({ color: 0xe8ebed });
  const red = new THREE.MeshLambertMaterial({ color: 0xb72c25 });
  const yellow = new THREE.MeshLambertMaterial({ color: 0xe4bd32 });

  const lambert = color => new THREE.MeshLambertMaterial({ color });
  const glow = color => new THREE.MeshBasicMaterial({ color });
  const glass = (color, opacity = 0.55) => new THREE.MeshPhongMaterial({
    color, shininess: 120, specular: 0xffffff, transparent: true, opacity,
  });

  function place(mesh, pos, rot) {
    mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function box(g, mat, size, pos, rot) {
    const mesh = place(new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), mat), pos, rot);
    g.add(mesh);
    return mesh;
  }

  function cyl(g, mat, radii, length, pos, rot = [PI / 2, 0, 0], segments = 12) {
    const r1 = Array.isArray(radii) ? radii[0] : radii;
    const r2 = Array.isArray(radii) ? radii[1] : radii;
    const mesh = place(new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, length, segments), mat), pos, rot);
    g.add(mesh);
    return mesh;
  }

  function cone(g, mat, radius, length, pos, rot = [-PI / 2, 0, 0], segments = 10) {
    const mesh = place(new THREE.Mesh(new THREE.ConeGeometry(radius, length, segments), mat), pos, rot);
    g.add(mesh);
    return mesh;
  }

  function sphere(g, mat, radius, pos, scale = [1, 1, 1], segments = 10) {
    const mesh = place(new THREE.Mesh(new THREE.SphereGeometry(radius, segments, Math.max(6, segments - 2)), mat), pos);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    g.add(mesh);
    return mesh;
  }

  function torus(g, mat, radius, tube, pos, rot = [0, 0, 0], arc = PI * 2) {
    const mesh = place(new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 7, 20, arc), mat), pos, rot);
    g.add(mesh);
    return mesh;
  }

  function triangle(g, mat, radius, length, pos, rot = [-PI / 2, 0, 0]) {
    return cone(g, mat, radius, length, pos, rot, 3);
  }

  function defineSupport(id, build) {
    SUPPORTS[id] = function () {
      const g = new THREE.Group();
      build(g);
      g.position.set(0.12, -0.11, -0.20);
      return g;
    };
  }

  // Flashbang: vented aluminum body, black base, spoon lever, split ring, and
  // a yellow warning band.
  defineSupport('flashbang_basic', g => {
    cyl(g,lambert(0xbfc4c7),0.040,0.12,[0,0,0],undefined,14);
    cyl(g,dark,0.042,0.018,[0,0,0.065]);
    cyl(g,dark,0.032,0.020,[0,0,-0.068]);
    for(let i=0;i<8;i++) {
      const a=i*PI/4;
      cyl(g,black,0.005,0.018,[0.030*Math.cos(a),0.030*Math.sin(a),-0.052],[PI/2,0,0],6);
    }
    box(g,steel,[0.020,0.020,0.095],[0.040,0.025,-0.005],[0.20,0,0.12]);
    torus(g,steel,0.025,0.004,[0.055,0.055,-0.050],[0,PI/2,0]);
    torus(g,yellow,0.042,0.006,[0,0,0.020],[PI/2,0,0]);
  });

  // Proximity Mine: low armored disc, rotating sensor eye, four fold-out feet,
  // status lamps, and a raised pressure ring.
  defineSupport('proximity_mine', g => {
    cyl(g,dark,[0.075,0.060],0.035,[0,0,0],[PI/2,0,0],16);
    torus(g,red,0.060,0.007,[0,0,-0.020],[0,0,0]);
    sphere(g,glow(0xff4444),0.018,[0,0.020,-0.025],[1,0.65,0.55]);
    for(let i=0;i<4;i++) {
      const a=i*PI/2;
      box(g,steel,[0.018,0.012,0.090],[Math.cos(a)*0.075,Math.sin(a)*0.075,0.010],[0,0,a]);
      sphere(g,dark,0.010,[Math.cos(a)*0.115,Math.sin(a)*0.115,0.010]);
    }
    for(let i=0;i<3;i++) sphere(g,glow(i===0?0x55ff66:0xffcc33),0.006,[-0.018+i*0.018,-0.030,-0.024]);
  });

  // Dynamite Bundle: six distinct paper-wrapped sticks, steel timer, braided
  // fuse, binding straps, and a glowing fuse tip.
  defineSupport('dynamite', g => {
    const paper=lambert(0xb9342d);
    [[-0.028,-0.025],[0,-0.025],[0.028,-0.025],[-0.014,0.018],[0.014,0.018],[0,0.052]].forEach(([x,y])=>{
      cyl(g,paper,0.014,0.13,[x,y,0]);
      cyl(g,lambert(0xd9b18b),0.013,0.008,[x,y,-0.069]);
    });
    for(const z of [-0.040,0.040]) box(g,dark,[0.095,0.018,0.020],[0,0.010,z]);
    box(g,steel,[0.055,0.040,0.045],[0,0.060,0.010]);
    sphere(g,glow(0xff3322),0.007,[0.018,0.082,-0.015]);
    torus(g,lambert(0x6d4a2a),0.050,0.004,[0.035,0.075,-0.035],[0,PI/2,0],PI*1.3);
    sphere(g,glow(0xffaa22),0.008,[0.055,0.095,-0.070]);
  });

  // Mini Drone Strike: rugged controller with dual thumb sticks, luminous
  // tactical screen, folding antenna, and a tiny delta drone docked on top.
  defineSupport('drone_strike', g => {
    box(g,lambert(0x39444e),[0.13,0.070,0.075],[0,0,0]);
    box(g,glow(0x6bdeff),[0.080,0.006,0.045],[0,0.038,-0.010]);
    for(const x of [-0.045,0.045]) {
      cyl(g,dark,0.012,0.025,[x,0.050,0.035],[0,0,0]);
      sphere(g,rubber,0.012,[x,0.065,0.035]);
    }
    box(g,dark,[0.045,0.055,0.045],[-0.075,-0.030,0.015],[0,0,-0.25]);
    box(g,dark,[0.045,0.055,0.045],[0.075,-0.030,0.015],[0,0,0.25]);
    cyl(g,steel,0.004,0.12,[0.060,0.090,0.030],[0.25,0,0]);
    triangle(g,lambert(0x24292e),0.055,0.090,[0,0.085,-0.035],[0,0,PI/2]);
    for(const x of [-0.040,0.040]) sphere(g,glow(0xff5544),0.005,[x,0.086,-0.050]);
  });

  // Healing Pulse: medical emitter with a suspended green core, four petal
  // vanes, dosage ring, and unmistakable cross plate.
  defineSupport('healing_pulse', g => {
    sphere(g,glass(0x77ffaa,0.42),0.060,[0,0,0]);
    sphere(g,glow(0x42e582),0.025,[0,0,0]);
    for(let i=0;i<4;i++) {
      const a=i*PI/2;
      box(g,white,[0.045,0.018,0.075],[Math.cos(a)*0.055,Math.sin(a)*0.055,0],[0,0,a]);
      sphere(g,glow(0x77ffaa),0.008,[Math.cos(a)*0.085,Math.sin(a)*0.085,0]);
    }
    for(const rot of [[0,0,0],[PI/2,0,0],[0,PI/2,0]]) torus(g,lambert(0x42a870),0.065,0.005,[0,0,0],rot);
    box(g,white,[0.050,0.010,0.018],[0,0.070,-0.010]);
    box(g,red,[0.018,0.012,0.050],[0,0.070,-0.010]);
  });

  // Teleport Beacon: three folding legs hold a bright crystal over a concentric
  // pad, with an antenna and directional chevrons.
  defineSupport('teleport_beacon', g => {
    cyl(g,lambert(0x374254),[0.070,0.055],0.025,[0,-0.030,0],[0,0,0],16);
    torus(g,glow(0x55d9ff),0.060,0.005,[0,-0.015,0],[PI/2,0,0]);
    for(let i=0;i<3;i++) {
      const a=-PI/2+i*2*PI/3;
      box(g,steel,[0.012,0.075,0.012],[Math.cos(a)*0.055,-0.060,Math.sin(a)*0.055],[0,0,a]);
      triangle(g,glow(0x55d9ff),0.012,0.040,[Math.cos(a)*0.075,-0.020,Math.sin(a)*0.075],[0,0,a]);
    }
    triangle(g,glass(0x77e8ff,0.62),0.040,0.13,[0,0.055,0],[0,0,0]);
    sphere(g,glow(0x88eeff),0.015,[0,0.060,0]);
    cyl(g,steel,0.004,0.10,[0.050,0.070,0],[0,0,0]);
    sphere(g,glow(0xffcc44),0.006,[0.050,0.122,0]);
  });

  // Cloak: a compact belt projector unfurls a translucent faceted mantle around
  // a dark control buckle and twin field emitters.
  defineSupport('cloak', g => {
    box(g,dark,[0.085,0.050,0.060],[0,-0.015,0.020]);
    box(g,steel,[0.045,0.032,0.070],[0,0.025,0.020]);
    sphere(g,glow(0x8b9cff),0.010,[0,0.043,-0.018],[1,1,0.5]);
    for(const x of [-0.055,0.055]) {
      cyl(g,lambert(0x4c536b),0.016,0.070,[x,0,0.020]);
      torus(g,glow(0x8b9cff),0.020,0.003,[x,0,0.020],[0,PI/2,0]);
    }
    const mantle=new THREE.Mesh(
      new THREE.ConeGeometry(0.13,0.16,8,1,true),
      new THREE.MeshPhongMaterial({color:0x7788aa,transparent:true,opacity:0.22,side:THREE.DoubleSide}),
    );
    mantle.position.set(0,0.030,0.025); mantle.rotation.x=PI; g.add(mantle);
    for(let i=0;i<5;i++) box(g,glow(0x6177ff),[0.004,0.06,0.004],[-0.06+i*0.03,0.03,0.02]);
  });

  // Berserker Serum: armored injector with twin red ampoules, pressure gauge,
  // thumb plunger, and a guarded needle.
  defineSupport('berserker_serum', g => {
    for(const x of [-0.022,0.022]) {
      cyl(g,glass(0xff4d42,0.52),0.016,0.13,[x,0,0]);
      cyl(g,glow(0xd91f24),0.008,0.10,[x,0,0.010]);
    }
    box(g,dark,[0.075,0.060,0.050],[0,0,0.055]);
    box(g,steel,[0.075,0.040,0.040],[0,0,-0.075]);
    cyl(g,brightSteel,0.004,0.070,[0,0,-0.130]);
    cone(g,brightSteel,0.007,0.035,[0,0,-0.183]);
    cyl(g,steel,0.020,0.035,[0,0,0.120]);
    box(g,red,[0.060,0.010,0.030],[0,0,0.145]);
    cyl(g,white,0.020,0.010,[0.048,0.020,0.020],[0,0,PI/2]);
    box(g,dark,[0.004,0.014,0.004],[0.054,0.022,0.020],[0,0,0.65]);
  });

  // Taser Grenade: insulated sphere, six electrode studs, copper equator coil,
  // pull ring, and a pulsing blue charge window.
  defineSupport('taser_grenade', g => {
    sphere(g,lambert(0x28455a),0.058,[0,0,0],undefined,12);
    for(let i=0;i<6;i++) {
      const a=i*PI/3;
      cyl(g,steel,0.007,0.030,[0.058*Math.cos(a),0.058*Math.sin(a),0],[0,0,a]);
      sphere(g,glow(0x77ddff),0.009,[0.075*Math.cos(a),0.075*Math.sin(a),0]);
    }
    torus(g,copper,0.060,0.006,[0,0,0],[PI/2,0,0]);
    sphere(g,glow(0x66ccff),0.020,[0,0,-0.052],[1,1,0.4]);
    box(g,dark,[0.030,0.030,0.045],[0,0.065,0]);
    torus(g,steel,0.025,0.004,[0.020,0.095,0],[0,PI/2,0]);
  });

  // Ink Bomb: reinforced glass bottle of sloshing black ink, cork pressure cap,
  // splash fins, pull tab, and a dripping nozzle.
  defineSupport('ink_bomb', g => {
    sphere(g,glass(0x34415a,0.52),0.060,[0,0.005,0],[1,1.1,1],14);
    sphere(g,glow(0x080910),0.048,[0,-0.005,0],[1,0.9,1]);
    for(let i=0;i<5;i++) {
      const a=i*2*PI/5;
      triangle(g,lambert(0x11131a),0.025,0.080,[0.055*Math.cos(a),0.055*Math.sin(a),0],[0,0,a]);
    }
    cyl(g,lambert(0x6b4a2d),[0.020,0.028],0.045,[0,0.075,0],[0,0,0]);
    box(g,steel,[0.040,0.008,0.060],[0.025,0.105,0],[0,0,0.25]);
    torus(g,steel,0.022,0.004,[0.050,0.125,0],[0,PI/2,0]);
    sphere(g,glow(0x080910),0.009,[0,-0.072,0.015],[0.8,1.5,0.8]);
  });

  // Distraction Siren: red flared horn, rotating beacon, speaker grille, crank,
  // rubber feet, and carry handle.
  defineSupport('siren', g => {
    box(g,lambert(0x3a3c40),[0.10,0.065,0.075],[0,-0.020,0.020]);
    cyl(g,red,[0.070,0.025],0.11,[0,0.025,-0.075]);
    torus(g,dark,0.070,0.008,[0,0.025,-0.132],[PI/2,0,0]);
    for(let i=0;i<7;i++) {
      const a=i*2*PI/7;
      box(g,dark,[0.006,0.040,0.060],[0.030*Math.cos(a),0.025+0.030*Math.sin(a),-0.136],[0,0,a]);
    }
    cyl(g,glass(0xff3333,0.55),0.035,0.050,[0,0.065,0.045],[0,0,0]);
    sphere(g,glow(0xff2222),0.025,[0,0.090,0.045]);
    torus(g,dark,0.060,0.009,[0,0.075,0.065],[0,PI/2,0],PI);
    cyl(g,steel,0.008,0.070,[0.075,-0.005,0.020],[0,0,PI/2]);
    sphere(g,rubber,0.015,[0.115,-0.005,0.020]);
  });

  // Caltrops: a leather pouch spills three four-point steel caltrops, each with
  // a distinct orientation and sharpened tips.
  defineSupport('caltrops', g => {
    box(g,lambert(0x5a3b25),[0.10,0.045,0.085],[0,-0.035,0.035],[0.25,0,0]);
    torus(g,lambert(0x332116),0.045,0.006,[0,0.005,0.065],[0,PI/2,0],PI);
    const centers=[[-0.055,0.025,-0.025],[0.020,0.030,-0.045],[0.065,0.010,0.025]];
    centers.forEach((c,index)=>{
      for(let i=0;i<4;i++) {
        const a=i*PI/2+index*0.35;
        const spike=cone(g,brightSteel,0.012,0.080,[c[0]+Math.cos(a)*0.025,c[1]+Math.sin(a)*0.025,c[2]],[0,0,a]);
        spike.rotation.y=a;
      }
      sphere(g,steel,0.016,c);
    });
  });

  // Nano Swarm: a transparent hive capsule containing many bright motes,
  // surrounded by a rotor ring and medical docking clips.
  defineSupport('nano_swarm', g => {
    cyl(g,glass(0x77ffdd,0.34),0.050,0.13,[0,0,0],undefined,16);
    for(let i=0;i<18;i++) {
      const a=i*2.399;
      const r=0.010+(i%4)*0.009;
      sphere(g,glow(i%3?0x66ffcc:0xffffff),0.004,[r*Math.cos(a),r*Math.sin(a),-0.045+(i%7)*0.015],undefined,6);
    }
    torus(g,lambert(0x2a6a5a),0.068,0.007,[0,0,0],[0.35,0.20,0]);
    for(const z of [-0.070,0.070]) cyl(g,steel,0.035,0.018,[0,0,z]);
    for(const x of [-0.055,0.055]) box(g,white,[0.020,0.050,0.025],[x,0,0]);
    box(g,red,[0.050,0.010,0.014],[0,0.054,0]);
    box(g,red,[0.014,0.012,0.050],[0,0.054,0]);
  });

  // Warp Beacon: stacked gyroscope rings, black central aperture, four anchor
  // pylons, and an upward focusing crystal.
  defineSupport('warp_beacon', g => {
    cyl(g,lambert(0x302047),[0.075,0.060],0.028,[0,-0.035,0],[0,0,0],18);
    sphere(g,glow(0x050008),0.035,[0,0.015,0]);
    for(const rot of [[0,0,0],[PI/2,0,0],[0,PI/2,0]]) torus(g,glow(0xa56aff),0.062,0.006,[0,0.015,0],rot);
    for(let i=0;i<4;i++) {
      const a=i*PI/2;
      box(g,steel,[0.018,0.095,0.018],[Math.cos(a)*0.075,-0.050,Math.sin(a)*0.075],[0,0,a]);
      sphere(g,glow(0xa56aff),0.008,[Math.cos(a)*0.075,0.005,Math.sin(a)*0.075]);
    }
    triangle(g,glass(0xbc8aff,0.58),0.030,0.10,[0,0.100,0],[0,0,0]);
    sphere(g,glow(0xd5b4ff),0.009,[0,0.150,0]);
  });

  // Stasis Mine: clock-face pressure plate, twelve luminous hour markers,
  // crossed hands, rewind coil, and four magnetic feet.
  defineSupport('stasis_mine', g => {
    cyl(g,lambert(0x293a50),[0.078,0.066],0.030,[0,0,0],[PI/2,0,0],18);
    cyl(g,glass(0xaaddff,0.38),0.060,0.010,[0,0,-0.022],[PI/2,0,0],18);
    for(let i=0;i<12;i++) {
      const a=i*PI/6;
      sphere(g,glow(0x77ddff),0.004,[0.050*Math.cos(a),0.050*Math.sin(a),-0.030]);
    }
    box(g,glow(0xffffff),[0.006,0.004,0.045],[0.013,0.010,-0.034],[0,0,-0.55]);
    box(g,glow(0x66ccff),[0.006,0.004,0.035],[-0.010,0.014,-0.035],[0,0,0.80]);
    torus(g,copper,0.070,0.006,[0,0,0.018],[0.20,0.10,0]);
    for(let i=0;i<4;i++) {
      const a=i*PI/2;
      box(g,dark,[0.022,0.020,0.055],[Math.cos(a)*0.078,Math.sin(a)*0.078,0.020],[0,0,a]);
    }
  });

  // Specter Drone: stealth delta wing, recessed violet core, folding winglets,
  // sensor eye, and two silent ducted fans.
  defineSupport('specter_drone', g => {
    triangle(g,lambert(0x25263a),0.095,0.14,[0,0,0],[0,0,PI/2]);
    box(g,lambert(0x30314a),[0.18,0.018,0.060],[0,0,0.025]);
    for(const x of [-0.060,0.060]) {
      torus(g,dark,0.030,0.006,[x,0.010,0.020],[PI/2,0,0]);
      sphere(g,glow(0x8e66ff),0.014,[x,0.010,0.020],[1,0.4,1]);
      triangle(g,lambert(0x3b3d5c),0.030,0.090,[x,0,0.075],[0,0,x>0?-0.55:0.55]);
    }
    sphere(g,glow(0xaa77ff),0.016,[0,0.020,-0.045],[1,0.7,0.5]);
    box(g,glass(0x7788aa,0.24),[0.15,0.006,0.10],[0,0.016,0.015]);
    for(const x of [-0.085,0.085]) sphere(g,glow(0x55ccff),0.005,[x,0,-0.010]);
  });

  // Quantum Barrier: hexagonal field projector, transparent shield shard,
  // gyroscope core, anchor clamps, and a charge meter.
  defineSupport('quantum_barrier', g => {
    cyl(g,lambert(0x334c5e),[0.070,0.055],0.035,[0,-0.035,0],[0,0,0],6);
    sphere(g,glass(0xaaddff,0.38),0.050,[0,0.010,0]);
    for(const rot of [[0,0,0],[PI/2,0,0],[0,PI/2,0]]) torus(g,glow(0x88ddff),0.052,0.004,[0,0.010,0],rot);
    for(let i=0;i<6;i++) {
      const a=i*PI/3;
      box(g,steel,[0.015,0.060,0.022],[Math.cos(a)*0.065,-0.040,Math.sin(a)*0.065],[0,0,a]);
      sphere(g,glow(0x66ccff),0.006,[Math.cos(a)*0.070,0.002,Math.sin(a)*0.070]);
    }
    const shield=new THREE.Mesh(
      new THREE.CylinderGeometry(0.12,0.12,0.006,6),
      new THREE.MeshBasicMaterial({color:0x88ddff,transparent:true,opacity:0.20,side:THREE.DoubleSide}),
    );
    shield.rotation.x=PI/2; shield.position.set(0,0.065,-0.035); g.add(shield);
    for(let i=0;i<5;i++) box(g,glow(i<4?0x66ffbb:0x223344),[0.012,0.005,0.025],[-0.030+i*0.015,0.032,0.060]);
  });

  window.HandcraftedModels = Object.freeze({
    buildSupport(id) {
      if (!SUPPORTS[id]) throw new Error('No handcrafted support model for ' + id);
      return SUPPORTS[id]();
    },
  });
}());
