// ── ground surface textures: greyscale detail that the map's own ground colour is multiplied through ──────────────
var ATMO_TILE = { sand: 9, grass: 10, dirt: 8, mud: 8, snow: 12, asphalt: 8, concrete: 6, rock: 8, metal: 6, tile: 6, wood: 8 };
function _atmoTex(kind) {
  if (ATMO.tex[kind]) return ATMO.tex[kind];
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data, rnd = _thRng('tex:' + kind);
  const px = (fn) => {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const L = Math.max(0, Math.min(1, fn(i / N, j / N, i, j))), v = 255 * (0.58 + 0.42 * L), o = (j * N + i) * 4;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  };
  const grain = (i, j, s) => _anHash(i * 3 + 7 + (s || 0), j * 5 + 11);
  const stroke = (n, fn) => { for (let k = 0; k < n; k++) fn(rnd() * (N - 16) + 8, rnd() * (N - 16) + 8, k); };
  const line = (x0, y0, x1, y1, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  const crack = (a, w) => { let cx = rnd() * N, cy = rnd() * N, dir = rnd() * 6.28; x.strokeStyle = `rgba(0,0,0,${a})`; x.lineWidth = w; x.beginPath(); x.moveTo(cx, cy); for (let k = 0; k < 14; k++) { dir += (rnd() - 0.5) * 1.1; cx += Math.cos(dir) * 7; cy += Math.sin(dir) * 7; x.lineTo(cx, cy); } x.stroke(); };
  let post = null;
  switch (kind) {
    case 'sand':   // wind ripples, warped, over soft drifts and grain
      px((u, v, i, j) => { const w = _anTile(u, v, 3, 3, 1) * 1.7, r = 1 - Math.abs(Math.sin(6.2832 * (11 * u + 4 * v + w))); return 0.5 * Math.pow(r, 1.5) + 0.32 * _anTile(u, v, 2, 3, 2) + 0.18 * grain(i, j); });
      break;
    case 'grass':
      px((u, v, i, j) => 0.3 + 0.42 * _anTile(u, v, 4, 3, 3) + 0.14 * _anTile(u, v, 16, 1, 4) + 0.14 * grain(i >> 1, j >> 1));
      post = () => stroke(1100, (a, b, k) => { const l = 3 + rnd() * 4, an = -1.57 + (rnd() - 0.5) * 0.8; line(a, b, a + Math.cos(an) * l, b + Math.sin(an) * l, k % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.18)', 1); });
      break;
    case 'dirt': case 'mud':
      px((u, v, i, j) => 0.18 + 0.4 * _anTile(u, v, 5, 3, 5) + 0.22 * _anTile(u, v, 14, 2, 6) + 0.2 * grain(i, j, 3) + (kind === 'mud' && _anTile(u, v, 4, 2, 7) > 0.66 ? 0.25 : 0));
      post = () => stroke(kind === 'mud' ? 40 : 90, (a, b) => { const r = 1 + rnd() * 2.4; x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.ellipse(a + 1, b + 1, r, r * 0.8, 0, 0, 6.3); x.fill(); x.fillStyle = 'rgba(255,255,255,0.3)'; x.beginPath(); x.ellipse(a, b, r, r * 0.8, 0, 0, 6.3); x.fill(); });
      break;
    case 'snow':   // soft blotches, wind-scoured streaks, a few glints
      px((u, v, i, j) => 0.62 + 0.18 * _anTile(u, v, 3, 3, 8) + 0.12 * _anN(u * 3, v * 40, 3, 40, 9) + (grain(i, j, 5) > 0.985 ? 0.4 : 0));
      break;
    case 'asphalt':
      px((u, v, i, j) => 0.3 + 0.25 * grain(i, j, 7) + 0.3 * _anTile(u, v, 8, 3, 10) + 0.15 * _anTile(u, v, 3, 2, 11));
      post = () => { for (let k = 0; k < 9; k++) crack(0.5, 1); stroke(4, (a, b) => { x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(a, b, 30 + rnd() * 40, 20 + rnd() * 30); }); };
      break;
    case 'concrete':
      px((u, v, i, j) => 0.45 + 0.2 * grain(i, j, 9) + 0.3 * _anTile(u, v, 3, 3, 12));
      post = () => { x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 0, N, 2); x.fillRect(0, N / 2, N, 1); x.fillRect(0, 0, 2, N); x.fillRect(N / 2, 0, 1, N); stroke(6, (a, b) => { x.fillStyle = 'rgba(30,25,20,0.1)'; x.beginPath(); x.ellipse(a, b, 8 + rnd() * 20, 5 + rnd() * 12, rnd() * 3, 0, 6.3); x.fill(); }); crack(0.35, 1); };
      break;
    case 'rock':   // plates split by cracks
      px((u, v, i, j) => { const f = _anTile(u, v, 5, 3, 13), ridge = Math.abs(f * 2 - 1); return ridge < 0.05 ? 0.02 : 0.28 + 0.45 * _anTile(u, v, 3, 3, 14) + 0.25 * grain(i, j, 11); });
      break;
    case 'metal':  // brushed steel plates, seams, rivets
      px((u, v, i, j) => 0.52 + 0.3 * _anN(u * 2, v * 128, 2, 128, 15) + 0.12 * _anTile(u, v, 3, 2, 16) + 0.06 * grain(i, j));
      post = () => { x.fillStyle = 'rgba(0,0,0,0.6)'; for (let k = 0; k < 4; k++) { x.fillRect(k * N / 4, 0, 2, N); x.fillRect(0, k * N / 4, N, 2); } for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (const [ox, oy] of [[8, 8], [N / 4 - 8, 8], [8, N / 4 - 8], [N / 4 - 8, N / 4 - 8]]) { x.fillStyle = 'rgba(0,0,0,0.5)'; x.beginPath(); x.arc(a * N / 4 + ox + 1, b * N / 4 + oy + 1, 2.2, 0, 6.3); x.fill(); x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.arc(a * N / 4 + ox, b * N / 4 + oy, 1.8, 0, 6.3); x.fill(); } };
      break;
    case 'tile':
      px((u, v, i, j) => { const ti = Math.floor(u * 4), tj = Math.floor(v * 4), fu = u * 4 - ti, fv = v * 4 - tj; if (fu < 0.035 || fv < 0.035) return 0.04; return 0.6 + 0.3 * _anHash(ti + 3, tj + 9) + 0.12 * _anTile(u, v, 4, 2, 17) + (fu + fv < 0.5 ? 0.08 : 0); });
      break;
    case 'wood':   // deck planks with grain, seams and butt joints
      { const joint = []; for (let k = 0; k < 8; k++) joint.push(_anHash(k, 41)); px((u, v, i, j) => { const id = Math.floor(u * 8), fu = u * 8 - id; if (fu < 0.045) return 0.02; if (Math.abs(v - joint[id]) < 0.006 || Math.abs(v - ((joint[id] + 0.5) % 1)) < 0.006) return 0.05; return 0.45 + 0.35 * _anHash(id, 7) + 0.18 * _anN(u * 24, v * 4, 24, 4, 18); }); }
      post = () => stroke(34, (a, b) => { x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(Math.round(a / 32) * 32 + 14, b, 2, 2); });
      break;
    default: px(() => 0.6);
  }
  x.putImageData(img, 0, 0);
  if (post) post();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1);
  return (ATMO.tex[kind] = t);
}
// The ground mesh the layout built, made uneven and given its surface. Heights only ever go DOWN from the floor.
function _atmoGround(name, prof) {
  const g = MAP_GROUPS[name]; if (!g || g._atmoGround || !prof.ground) return;
  if (g.userData.authoredVolcano) return; // Its authored floor is molten, not generic rock terrain.
  const b = MAP_BOUNDS[name] || { halfX: 70, halfZ: 70 };
  let ground = null, gw = 0, gd = 0;
  for (const o of g.children) {
    // Flat shading converts PlaneGeometry to BufferGeometry before activation.
    if (!o.isMesh || !o.geometry || Math.abs(o.position.y) > 0.05 || Math.abs(o.rotation.x + Math.PI / 2) > 0.01) continue;
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, w = bb.max.x - bb.min.x, d = bb.max.y - bb.min.y;
    if (w >= b.halfX * 1.2 && w < 600 && w * d > gw * gd) { ground = o; gw = w; gd = d; }
  }
  if (!ground) return;
  g._atmoGround = true;
  const old = ground.material, kind = prof.ground;
  // Outskirts have a decorative foundation at -0.04 m; keep the living surface above it.
  const amp = Math.min(prof.amp ?? .1, MAP_BOT_BOUNDS[name] ? .03 : .18);
  const cell = amp > 0 ? 2.4 : 6, sx = Math.max(2, Math.min(110, Math.round(gw / cell))), sz = Math.max(2, Math.min(110, Math.round(gd / cell)));
  const geo = new THREE.PlaneGeometry(gw, gd, sx, sz), pos = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(pos.count * 3);
  const rnd = _thRng(name + ':ground'), ox = rnd() * 90, oz = rnd() * 90, tile = prof.tile || ATMO_TILE[kind] || 8;
  const mot = prof.mottle || [0.9, 0.9, 0.9];
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), wx = lx + ground.position.x, wz = -ly + ground.position.z;
    let h;
    if (kind === 'sand') { const r = 1 - Math.abs(2 * _anFbm(wx * 0.05 + ox, wz * 0.07 + oz, 3, 1) - 1); h = 0.62 * Math.pow(r, 1.3) + 0.38 * _anFbm(wx * 0.22 + ox, wz * 0.22 + oz, 2, 2); }
    else h = _anFbm(wx * 0.09 + ox, wz * 0.09 + oz, 3, 3);
    pos.setZ(i, -amp * (1 - h));
    const m = _anFbm(wx * 0.035 + oz, wz * 0.035 + ox, 3, 4), s = 0.9 + 0.2 * h + 0.06 * (_anHash(i, 5) - 0.5);
    col[i * 3] = s * (1 + (mot[0] - 1) * m); col[i * 3 + 1] = s * (1 + (mot[1] - 1) * m); col[i * 3 + 2] = s * (1 + (mot[2] - 1) * m);
    uv.setXY(i, (lx + gw / 2) / tile, (ly + gd / 2) / tile);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const surface = _atmoTex(kind);
  const mat = new THREE.MeshStandardMaterial({
    color: old.color ? old.color.clone().multiplyScalar(1.12) : 0xffffff,
    map: surface, bumpMap: surface, bumpScale: kind === 'grass' ? .065 : kind === 'rock' ? .10 : .035,
    roughness: kind === 'metal' ? .36 : kind === 'tile' ? .28 : kind === 'rock' ? .48 : kind === 'mud' ? .57 : .88,
    metalness: kind === 'metal' ? .65 : 0, envMapIntensity: .4,
    vertexColors: true, flatShading: false,
  });
  ground.geometry = geo; ground.material = mat; ground.receiveShadow = true;
  ground.userData.surfaceKind = kind;
  // The open maps extend their floor with separate strips; don't leave a bare ring around the finished terrain.
  for (const o of g.children) {
    if (o===ground || !o.isMesh || !o.geometry || Math.abs(o.position.y)>.05 || Math.abs(o.rotation.x+Math.PI/2)>.01) continue;
    o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox,w=bb.max.x-bb.min.x,d=bb.max.y-bb.min.y;
    if(w<8 || d<8 || Math.max(w,d)<60 || Math.max(w,d)>=600)continue;
    o.geometry=o.geometry.clone();const p=o.geometry.attributes.position,u=new Float32Array(p.count*2);
    for(let i=0;i<p.count;i++){u[i*2]=(p.getX(i)+o.position.x)/tile;u[i*2+1]=(p.getY(i)-o.position.z)/tile;}
    o.geometry.setAttribute('uv',new THREE.BufferAttribute(u,2));
    o.material=mat.clone();o.material.vertexColors=!!o.geometry.attributes.color;o.receiveShadow=true;o.userData.surfaceKind=kind;
  }
  _atmoSurfaceDetails(name, prof, ground, gw, gd, (x,z) => -amp * (1 - _anFbm(x * .09 + ox, z * .09 + oz, 3, 3)));
}

// Batched, non-colliding dressing: never changes the playable floor or hides a target.
function _atmoSurfaceDetails(name, prof, ground, width, depth, heightAt) {
  if (['blank','range','lobby13'].includes(name)) return;
  const group = MAP_GROUPS[name], rnd = _thRng(name + ':surface-detail');
  const boxes = (MAP_COLLIDERS[name] || []).filter(b => b.min.y < 3 && b.max.y > .08);
  const free = (x,z,r) => !boxes.some(b => x > b.min.x-r && x < b.max.x+r && z > b.min.z-r && z < b.max.z+r);
  const point = () => ({x: ground.position.x + (rnd()-.5)*(width-8), z: ground.position.z + (rnd()-.5)*(depth-8)});
  if (prof.ground === 'grass') {
    const positions = [], colors = [], c = new THREE.Color();
    for (let i=0;i<900;i++) {
      const p=point(); if(!free(p.x,p.z,.35))continue;
      for(let j=0;j<5;j++) {
        const a=rnd()*Math.PI*2, x=p.x+(rnd()-.5)*1.2, z=p.z+(rnd()-.5)*1.2;
        if(!free(x,z,.12))continue;
        const y=heightAt(x,z), h=.14+rnd()*.22, w=.025+rnd()*.025, dx=Math.cos(a)*w,dz=Math.sin(a)*w;
        positions.push(x-dx,y,z-dz,x+dx,y,z+dz,x+Math.sin(a)*h*.35,y+h,z+Math.cos(a)*h*.35);
        c.setHex([0x4d7135,0x6c8d40,0x879853,0x385c2a][Math.floor(rnd()*4)]);
        colors.push(c.r*.55,c.g*.55,c.b*.55,c.r*.65,c.g*.65,c.b*.65,c.r,c.g,c.b);
      }
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const grass=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}));
    grass.receiveShadow=true;grass.userData.surfaceDetail='grass';group.add(grass);
  }
  const wet = ['urban','warehouse','refinery','chernobyl','trenches','vietnam','forest','overgrowth','pearl_harbor','storm_pier','sewer','big_harbor','neon_tokyo'].includes(name);
  if (!wet) return;
  const ripple=surfTex('map-water-ripple',128,(ctx,s)=>{
    ctx.fillStyle='#808080';ctx.fillRect(0,0,s,s);
    for(let y=0;y<s;y++) {
      const v=Math.round(128+10*Math.sin(y*Math.PI/8)+5*Math.sin(y*Math.PI/16));
      ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(0,y,s,1);
    }
  });
  const water=new THREE.MeshStandardMaterial({color:0x3b4c49,bumpMap:ripple,bumpScale:.018,roughness:.19,metalness:.02,envMapIntensity:.65,side:THREE.DoubleSide});
  const rim=new THREE.MeshStandardMaterial({color:ground.material.color.clone().multiplyScalar(.68),roughness:.68,side:THREE.DoubleSide});
  let count=0;
  for(let i=0;i<160 && count<14;i++) {
    const p=point(), rx=1.1+rnd()*2.3,rz=.6+rnd()*1.5;
    if(!free(p.x,p.z,Math.max(rx,rz)+.3))continue;
    const v=MAP_VOID[name];
    if(v?.rects && !v.rects.some(r=>p.x-rx>=r.x0 && p.x+rx<=r.x1 && p.z-rz>=r.z0 && p.z+rz<=r.z1))continue;
    if(v && !v.rects && (Math.abs(p.x)+rx>v.halfX || Math.abs(p.z)+rz>v.halfZ))continue;
    const shape=new THREE.Shape();
    for(let k=0;k<24;k++) {
      const a=k/24*Math.PI*2,r=.8+rnd()*.2,x=Math.cos(a)*rx*r,z=Math.sin(a)*rz*r;
      if(k===0)shape.moveTo(x,z);else shape.lineTo(x,z);
    }
    shape.closePath();const geo=new THREE.ShapeGeometry(shape);
    for(const edge of [true,false]) {
      const m=new THREE.Mesh(geo,edge?rim:water);m.rotation.x=-Math.PI/2;m.position.set(p.x,edge?.003:.006,p.z);
      if(edge)m.scale.set(1.04,1.04,1);m.receiveShadow=true;m.userData.surfaceDetail=edge?'damp-edge':'puddle';group.add(m);
    }
    count++;
  }
}
// Small things on the ground, merged into one mesh, kept off every collider. Knee-high at most.
function _atmoClutter(name, prof) {
  const g = MAP_GROUPS[name], cl = prof.clutter; if (!g || g._atmoClutter || !cl) return; g._atmoClutter = true;
  const b = MAP_BOUNDS[name] || { halfX: 70, halfZ: 70 }, hz = b.halfZ || b.halfX, rnd = _thRng(name + ':clutter');
  const boxes = (MAP_COLLIDERS[name] || []).filter(bx => bx.min && bx.min.y < 1.6 && bx.max.y > 0.05);
  const free = (x, z, m) => { for (const bx of boxes) if (x > bx.min.x - m && x < bx.max.x + m && z > bx.min.z - m && z < bx.max.z + m) return false; return true; };
  const P = [], C = [];
  const put = (geo, x, y, z, ry, c, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.3, ry, (rnd() - 0.5) * 0.3)), new THREE.Vector3(sx, sy, sz));
    const g0 = geo.clone().applyMatrix4(m), gg = g0.index ? g0.toNonIndexed() : g0, p = gg.attributes.position, cc = new THREE.Color(c), v = 0.85 + rnd() * 0.3;
    for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(cc.r * v, cc.g * v, cc.b * v); }
    gg.dispose();
  };
  const G = { rock: new THREE.IcosahedronGeometry(1, 0), cone: new THREE.ConeGeometry(0.06, 1, 4), box: new THREE.BoxGeometry(1, 1, 1), drift: new THREE.IcosahedronGeometry(1, 0) };
  const make = {
    rock: (x, z, c) => { const r = 0.1 + rnd() * 0.2; put(G.rock, x, r * 0.3, z, rnd() * 6, c, r, r * 0.6, r * 0.85); },
    tuft: (x, z, c) => { for (let k = 0; k < 5; k++) { const a = rnd() * 6.28, h = 0.35 + rnd() * 0.5; put(G.cone, x + Math.cos(a) * 0.12, h / 2, z + Math.sin(a) * 0.12, 0, c, 1, h, 1); } },
    shrub: (x, z, c) => { const r = 0.3 + rnd() * 0.35; put(G.rock, x, r * 0.55, z, rnd() * 6, c, r, r * 0.75, r); },
    drift: (x, z, c) => { const r = 0.7 + rnd() * 1.4; put(G.drift, x, 0, z, rnd() * 6, c, r * 1.5, 0.16 + rnd() * 0.12, r); },
    rubble: (x, z, c) => { for (let k = 0; k < 3; k++) { const s = 0.12 + rnd() * 0.3; put(G.box, x + (rnd() - 0.5) * 0.7, s * 0.35, z + (rnd() - 0.5) * 0.7, rnd() * 6, c, s * (1 + rnd()), s * 0.7, s * (1 + rnd())); } },
    scrap: (x, z, c) => { const s = 0.3 + rnd() * 0.5; put(G.box, x, 0.03, z, rnd() * 6, c, s * 1.6, 0.05, s); },
  };
  const total = Math.round(cl.n * (isTouchLike() ? 0.6 : 1));
  for (let k = 0, tries = 0; k < total && tries < total * 4; tries++) {
    const x = (rnd() * 2 - 1) * (b.halfX - 1.6), z = (rnd() * 2 - 1) * (hz - 1.6);
    if (!free(x, z, 0.7)) continue;
    let r = rnd() * cl.parts.reduce((s, p) => s + p[2], 0), part = cl.parts[0];
    for (const p of cl.parts) { r -= p[2]; if (r <= 0) { part = p; break; } }
    const cols = Array.isArray(part[1]) ? part[1] : [part[1]];
    make[part[0]](x, z, cols[Math.floor(rnd() * cols.length)]); k++;
  }
  if (!P.length) return;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 3, specular: 0x101010 }));
  mesh.raycast = () => {}; mesh.userData.atmoClutter = true; g.add(mesh);
}
function isTouchLike() { return (navigator.maxTouchPoints > 0) || ('ontouchstart' in window); }
// Terrain past the walls, rising out of the haze. Heights are absolute; the arena's own floor is y = 0.
function _atmoFarGround(name, group, color, relief, shape) {
  const b = MAP_BOUNDS[name] || { halfX: 70, halfZ: 70 }, hx = b.halfX, hz = b.halfZ || b.halfX, SIZE = 800, SEG = 80;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG), pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const rnd = _thRng(name + ':far'), ox = rnd() * 100, oz = rnd() * 100, base = new THREE.Color(color);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = -pos.getY(i), d = Math.max(Math.abs(x) - hx, Math.abs(z) - hz), ramp = _anSm(8, 130, d);
    let h;
    if (shape === 'dune') { const r = 1 - Math.abs(2 * _anFbm(x * 0.012 + ox, z * 0.019 + oz, 3, 1) - 1); h = 0.7 * Math.pow(r, 1.3) + 0.3 * _anFbm(x * 0.006 + ox, z * 0.006 + oz, 3, 2); }
    else h = _anFbm(x * 0.0075 + ox, z * 0.0075 + oz, 4, 3);
    pos.setZ(i, -0.4 - (MAP_VOID[name] ? 70 : 0) + ramp * relief * h);
    const s = 0.78 + 0.34 * h * ramp + 0.12 * (_anFbm(x * 0.03 + oz, z * 0.03 + ox, 2, 4) - 0.5);
    col[i * 3] = base.r * s; col[i * 3 + 1] = base.g * s; col[i * 3 + 2] = base.b * s;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 2, specular: 0x0c0c0c }));
  m.rotation.x = -Math.PI / 2; m.raycast = () => {}; group.add(m); group._hasFarGround = true; return m;
}
// ── sky: a dome that shades horizon -> zenith, with the sun's glow in it; clouds drifting under it ───────────────────
function _anMerge(list) {   // [{geo, pos:[x,y,z], scl:[x,y,z], rot}] -> one BufferGeometry
  const P = [];
  for (const it of list) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...it.pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, it.rot || 0, 0)), new THREE.Vector3(...it.scl));
    const g0 = it.geo.clone().applyMatrix4(m), g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position; for (let i = 0; i < p.count; i++) P.push(p.getX(i), p.getY(i), p.getZ(i)); g.dispose();
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.computeVertexNormals(); return out;
}
function _atmoSky(name, prof) {
  if (!ATMO.dome) {
    const geo = new THREE.SphereGeometry(150, 40, 20);
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false }));
    m.renderOrder = -1000; m.frustumCulled = false; m.raycast = () => {}; scene.add(m); ATMO.dome = m;
  }
  const m = ATMO.dome, sky = MAP_GROUPS[name] && MAP_GROUPS[name]._skyColor;
  if (!prof.zen && prof.zen !== 0 || sky == null) { m.visible = false; return; }
  const H = new THREE.Color(sky), Z = new THREE.Color(prof.zen), S = prof.sun ? new THREE.Color(prof.sun[2]) : null;
  const sd = prof.sun ? new THREE.Vector3(Math.cos(prof.sun[1]) * Math.sin(prof.sun[0]), Math.sin(prof.sun[1]), -Math.cos(prof.sun[1]) * Math.cos(prof.sun[0])) : null;
  const pos = m.geometry.attributes.position, col = m.geometry.attributes.color, v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
    c.copy(H).lerp(Z, Math.pow(Math.max(0, v.y), 0.5));
    if (sd) { const s = Math.max(0, v.dot(sd)); const glow = Math.pow(s, 5) * 0.22 + Math.pow(s, 40) * 0.5 + Math.pow(s, 400) * 0.9; c.r += S.r * glow; c.g += S.g * glow; c.b += S.b * glow; }
    col.setXYZ(i, Math.min(1, c.r), Math.min(1, c.g), Math.min(1, c.b));
  }
  col.needsUpdate = true; m.userData.horizon = H; m.visible = true;
}
function _atmoClouds(name, prof) {
  if (ATMO.clouds) { scene.remove(ATMO.clouds.group); ATMO.clouds.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); ATMO.clouds.mat.dispose(); ATMO.clouds = null; }
  const spec = prof.cloud; if (!spec || !spec[0]) return;
  const n = Math.round(spec[0] * (isTouchLike() ? 0.7 : 1)), rnd = _thRng(name + ':clouds'), group = new THREE.Group(), blob = new THREE.IcosahedronGeometry(1, 0);
  const mat = new THREE.MeshLambertMaterial({ color: spec[1], emissive: new THREE.Color(spec[1]).multiplyScalar(0.42), flatShading: true, fog: false });
  const list = [];
  for (let i = 0; i < n; i++) {
    const parts = [], k = 4 + ((rnd() * 3) | 0), R = 7 + rnd() * 9;
    for (let j = 0; j < k; j++) { const r = R * (0.55 + rnd() * 0.6); parts.push({ geo: blob, pos: [(j - k / 2) * R * 0.9 + (rnd() - 0.5) * R * 0.4, (rnd() - 0.5) * R * 0.25, (rnd() - 0.5) * R * 0.8], scl: [r * 1.5, r * 0.5, r * 1.1], rot: rnd() * 3 }); }
    const mesh = new THREE.Mesh(_anMerge(parts), mat); mesh.raycast = () => {};
    mesh.position.set((rnd() * 2 - 1) * 150, 55 + rnd() * 45, (rnd() * 2 - 1) * 150); mesh.rotation.y = rnd() * 3; mesh.userData.sp = 0.7 + rnd() * 1.4;
    group.add(mesh); list.push(mesh);
  }
  scene.add(group); ATMO.clouds = { group, mat, list };
}

// ── weather in the air round the player ───────────────────────────────────────────────────────────────────────────
var ATMO_FX = {
  sand:     { n: 760, col: [0xe8cc92, 0xd6b676, 0xf2dcae], size: 0.11, ws: 7.5, vy: -0.05, turb: 1.5, gk: 2.4, h: 6.5, B: 28, op: 0.85, sheet: { n: 9, col: 0xe4c98e, op: 0.16, size: 24, ws: 5.5, y: [0.6, 4] } },
  dust:     { n: 240, col: [0xffffff, 0xe8e0d0], size: 0.06, ws: 0.3, vy: 0.0, turb: 0.55, gk: 0.4, h: 7, B: 20, op: 0.55 },
  dustgold: { n: 200, col: [0xffe2a8, 0xfff0c8], size: 0.07, ws: 0.2, vy: 0.03, turb: 0.5, gk: 0.2, h: 8, B: 20, op: 0.7, add: true, blink: 0.9 },
  snow:     { n: 950, col: [0xffffff], size: 0.11, ws: 2.4, vy: -1.5, turb: 0.9, gk: 3.2, h: 24, B: 26, op: 0.92, sheet: { n: 7, col: 0xf2f6fa, op: 0.14, size: 26, ws: 3, y: [0.5, 5] } },
  snowsoft: { n: 480, col: [0xffffff], size: 0.1, ws: 0.6, vy: -1.0, turb: 0.9, gk: 1.2, h: 22, B: 26, op: 0.9 },
  ash:      { n: 260, col: [0x3c3834, 0x6c645a, 0x8a8278], size: 0.12, ws: 2.4, vy: -0.55, turb: 1.1, gk: 1.3, h: 18, B: 26, op: 0.8 },
  embers:   { n: 170, col: [0xff7a1a, 0xffb040], size: 0.1, ws: 1.6, vy: 1.4, turb: 1.4, gk: 1.0, h: 18, B: 24, add: true, blink: 3.2, op: 1 },
  sparks:   { n: 130, col: [0xffd070, 0xff8a20], size: 0.07, ws: 0.9, vy: -1.4, turb: 1.8, gk: 0.4, h: 9, B: 22, add: true, blink: 9, op: 1 },
  leaves:   { n: 70, col: [0x7a9a3a, 0xb8923a, 0x9a5a28], size: 0.22, ws: 2.4, vy: -0.9, turb: 1.9, gk: 1.6, h: 14, B: 24, op: 1 },
  pollen:   { n: 130, col: [0xf4f0a0, 0xd8ff88], size: 0.09, ws: 0.3, vy: 0.05, turb: 0.9, gk: 0.3, h: 8, B: 20, add: true, blink: 1.3, op: 0.9 },
  rain:     { n: 700, line: true, col: [0xaac4dc], ws: 0, vy: -22, h: 22, B: 24, op: 0.38 },
  spray:    { n: 280, col: [0xffffff], size: 0.08, ws: 6, vy: 0.1, turb: 1.7, gk: 1.4, h: 5, B: 24, op: 0.5, sheet: { n: 6, col: 0xe8f0f6, op: 0.1, size: 22, ws: 4, y: [0.5, 3] } },
  mist:     { n: 70, col: [0xffffff], size: 1.1, ws: 0.5, vy: 0.02, turb: 0.4, gk: 0.5, h: 5, B: 22, op: 0.1, sheet: { n: 8, col: 0xd8e0e0, op: 0.12, size: 28, ws: 0.8, y: [0.4, 3.5] } },
  rad:      { n: 170, col: [0x7aff3a, 0xc8ff5a], size: 0.08, ws: 0.2, vy: 0.15, turb: 1.1, gk: 0.2, h: 8, B: 20, add: true, blink: 2.2, op: 0.9 },
  neon:     { n: 170, col: [0x00e5ff, 0xff2bd6], size: 0.09, ws: 0.3, vy: 0.35, turb: 0.8, gk: 0.1, h: 14, B: 22, add: true, blink: 1.6, op: 0.95 },
  confetti: { n: 130, col: [0xff4aa0, 0xf2c93a, 0x3a8fd0, 0xd8483a, 0x7aff7a], size: 0.14, ws: 0.8, vy: -0.7, turb: 1.4, gk: 0.5, h: 12, B: 22, op: 1 },
  glints:   { n: 130, col: [0xffffff, 0xbfe8ff], size: 0.08, ws: 0.15, vy: 0.05, turb: 0.6, gk: 0.1, h: 7, B: 20, add: true, blink: 3, op: 1 },
  stardust: { n: 170, col: [0xcfe8ff, 0xffffff], size: 0.07, ws: 0.1, vy: 0.02, turb: 0.4, gk: 0, h: 16, B: 22, add: true, blink: 1.2, op: 0.9 },
};
var _atmoSoftTex = null;
function _atmoSoft() {
  if (_atmoSoftTex) return _atmoSoftTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (_atmoSoftTex = new THREE.CanvasTexture(c));
}
function _atmoClearFx() {
  for (const f of ATMO.fx) { scene.remove(f.obj); f.obj.geometry.dispose(); f.obj.material.dispose(); if (f.sheets) { for (const s of f.sheets) { scene.remove(s); s.material.dispose(); } } }
  ATMO.fx = [];
}
function _atmoMakeFx(key) {
  const spec = ATMO_FX[key]; if (!spec) return null;
  const n = Math.round(spec.n * (isTouchLike() ? 0.5 : 1)), cx = camera.position.x, cz = camera.position.z, B = spec.B;
  const geo = new THREE.BufferGeometry(), ph = new Float32Array(n), sf = new Float32Array(n), cols = new Float32Array(n * 3), base = new Float32Array(n * 3);
  const palette = spec.col.map(h => new THREE.Color(h));
  for (let i = 0; i < n; i++) {
    ph[i] = Math.random() * 6.28; sf[i] = 0.6 + Math.random() * 0.8;
    const c = palette[i % palette.length], br = 0.75 + Math.random() * 0.25;
    base[i * 3] = cols[i * 3] = c.r * br; base[i * 3 + 1] = cols[i * 3 + 1] = c.g * br; base[i * 3 + 2] = cols[i * 3 + 2] = c.b * br;
  }
  const f = { key, spec, n, ph, sf, base, cols, obj: null, sheets: null, head: null };
  if (spec.line) {
    const pos = new Float32Array(n * 6); f.head = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { f.head[i * 3] = cx + (Math.random() * 2 - 1) * B; f.head[i * 3 + 1] = Math.random() * spec.h; f.head[i * 3 + 2] = cz + (Math.random() * 2 - 1) * B; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    f.obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: spec.col[0], transparent: true, opacity: spec.op, depthWrite: false }));
  } else {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = cx + (Math.random() * 2 - 1) * B; pos[i * 3 + 1] = 0.1 + spec.h * Math.pow(Math.random(), spec.hp || 1.4); pos[i * 3 + 2] = cz + (Math.random() * 2 - 1) * B; }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    f.obj = new THREE.Points(geo, new THREE.PointsMaterial({ size: spec.size, map: _atmoSoft(), vertexColors: true, transparent: true, opacity: spec.op, depthWrite: false, sizeAttenuation: true, blending: spec.add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  }
  f.obj.frustumCulled = false; f.obj.raycast = () => {}; scene.add(f.obj);
  if (spec.sheet) {
    f.sheets = [];
    for (let i = 0; i < Math.round(spec.sheet.n * (isTouchLike() ? 0.6 : 1)); i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _atmoSoft(), color: spec.sheet.col, transparent: true, opacity: spec.sheet.op, depthWrite: false }));
      s.position.set(cx + (Math.random() * 2 - 1) * 45, spec.sheet.y[0] + Math.random() * (spec.sheet.y[1] - spec.sheet.y[0]), cz + (Math.random() * 2 - 1) * 45);
      s.userData = { sz: spec.sheet.size * (0.7 + Math.random() * 0.6), ph: Math.random() * 6.28 }; s.scale.setScalar(s.userData.sz); s.raycast = () => {}; scene.add(s); f.sheets.push(s);
    }
  }
  return f;
}
// How high the roofs and blocks reach over each square metre of the map, so rain and snow stop there instead of falling into the rooms below.
let _roofs = null;
function _roofAt(x, z) {
  if (_roofs?.map !== ATMO.name) {
    const b = MAP_BOUNDS[ATMO.name] || { halfX: 60, halfZ: 60 }, hx = Math.min(200, Math.ceil(b.halfX)), hz = Math.min(200, Math.ceil(b.halfZ || b.halfX)), W = hx * 2, top = new Float32Array(W * hz * 2);
    for (const c of wallColliders) {
      if (c.max.y > 30) continue;                                   // (the unseen walls round a map go up for ever)
      for (let j = Math.max(0, Math.round(c.min.z + hz)); j < Math.min(hz * 2, Math.round(c.max.z + hz)); j++)
        for (let i = Math.max(0, Math.round(c.min.x + hx)); i < Math.min(W, Math.round(c.max.x + hx)); i++) top[j * W + i] = Math.max(top[j * W + i], c.max.y);
    }
    _roofs = { map: ATMO.name, hx, hz, W, top };
  }
  const { hx, hz, W, top } = _roofs, i = Math.floor(x + hx), j = Math.floor(z + hz);
  return i >= 0 && j >= 0 && i < W && j < hz * 2 ? top[j * W + i] : 0;
}
function _atmoUpdateFx(dt, on) {
  const t = ATMO.t, A = ATMO.windA, gust = ATMO.gust, cx = camera.position.x, cz = camera.position.z;
  for (const f of ATMO.fx) {
    f.obj.visible = on; if (f.sheets) for (const s of f.sheets) s.visible = on;
    if (!on) continue;
    const sp = f.spec, k = 1 + gust * (sp.gk || 0), wx = Math.cos(A) * sp.ws * k, wz = Math.sin(A) * sp.ws * k, B = sp.B, ph = f.ph, sf = f.sf;
    if (sp.line) {
      const pos = f.obj.geometry.attributes.position.array, hd = f.head, lean = 0.3 + gust * 0.5;
      for (let i = 0; i < f.n; i++) {
        const s = sf[i], vx = Math.cos(A) * 6 * lean * s, vz = Math.sin(A) * 6 * lean * s, vy = sp.vy * s;
        let x = hd[i * 3] + vx * dt, y = hd[i * 3 + 1] + vy * dt, z = hd[i * 3 + 2] + vz * dt;
        if (y < _roofAt(x, z)) { y = sp.h * (0.9 + Math.random() * 0.1); x = cx + (Math.random() * 2 - 1) * B; z = cz + (Math.random() * 2 - 1) * B; }
        let dx = x - cx, dz = z - cz; if (dx > B) x -= 2 * B; else if (dx < -B) x += 2 * B; if (dz > B) z -= 2 * B; else if (dz < -B) z += 2 * B;
        hd[i * 3] = x; hd[i * 3 + 1] = y; hd[i * 3 + 2] = z;
        pos[i * 6] = x; pos[i * 6 + 1] = y; pos[i * 6 + 2] = z; pos[i * 6 + 3] = x - vx * 0.045; pos[i * 6 + 4] = y - vy * 0.045; pos[i * 6 + 5] = z - vz * 0.045;
      }
      f.obj.geometry.attributes.position.needsUpdate = true;
    } else {
      const pos = f.obj.geometry.attributes.position.array, turb = sp.turb || 0, H = sp.h, vy0 = sp.vy;
      for (let i = 0; i < f.n; i++) {
        const p = ph[i], s = sf[i];
        let x = pos[i * 3] + (wx * s + Math.sin(t * 0.9 + p) * turb * 0.5) * dt, y = pos[i * 3 + 1] + (vy0 * s + Math.sin(t * 1.3 + p * 1.7) * turb * 0.25) * dt, z = pos[i * 3 + 2] + (wz * s + Math.cos(t * 0.8 + p * 1.3) * turb * 0.5) * dt;
        const dx = x - cx, dz = z - cz;
        if (dx > B) x -= 2 * B; else if (dx < -B) x += 2 * B; if (dz > B) z -= 2 * B; else if (dz < -B) z += 2 * B;
        if (y < 0.05 || (vy0 < -0.3 && y < _roofAt(x, z))) y = vy0 < -0.3 ? H : 0.05; else if (y > H) y = vy0 > 0.3 ? 0.1 : H * 0.9;
        pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
      }
      f.obj.geometry.attributes.position.needsUpdate = true;
      if (sp.blink) {
        const c = f.cols, b = f.base, bl = sp.blink;
        for (let i = 0; i < f.n; i++) { const v = Math.max(0, 0.5 + 0.7 * Math.sin(t * bl + ph[i] * 3)); c[i * 3] = b[i * 3] * v; c[i * 3 + 1] = b[i * 3 + 1] * v; c[i * 3 + 2] = b[i * 3 + 2] * v; }
        f.obj.geometry.attributes.color.needsUpdate = true;
      }
    }
    if (f.sheets) {
      const sh = sp.sheet, sk = 1 + gust * 1.2;
      for (const s of f.sheets) {
        let x = s.position.x + Math.cos(A) * sh.ws * sk * 0.7 * dt, z = s.position.z + Math.sin(A) * sh.ws * sk * 0.7 * dt;
        const dx = x - cx, dz = z - cz; if (dx > 45) x -= 90; else if (dx < -45) x += 90; if (dz > 45) z -= 90; else if (dz < -45) z += 90;
        s.position.x = x; s.position.z = z;
        const pul = 1 + 0.15 * Math.sin(t * 0.4 + s.userData.ph); s.scale.set(s.userData.sz * pul * (1 + gust * 0.3), s.userData.sz * pul * 0.5, 1);
        s.material.opacity = sh.op * (0.55 + gust * 1.1);
      }
    }
  }
}
// ── sound: a bed for the place and the odd thing happening in it ──────────────────────────────────────────────────
// All of it is synthesised (nothing to download). Beds are looped noise through filters whose level follows the wind
// gusts; events are short one-shots scheduled at random. Everything routes through one bus per map so a map change
// is a cross-fade, and one master so the AMBIENT SOUND slider (settings) turns the lot down.
var ATMO_A = { ctx: null, map: null, master: null, masterCtx: null, bus: null, nodes: [], wind: null, ev: [], nb: {}, next: 0 };
function _aBuf(ctx, kind) {
  const c = ATMO_A.nb[kind]; if (c && c.ctx === ctx) return c.b;
  const len = Math.floor(ctx.sampleRate * 3), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  let last = 0, p0 = 0, p1 = 0, p2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    else if (kind === 'pink') { p0 = 0.99886 * p0 + w * 0.0555179; p1 = 0.99332 * p1 + w * 0.0750759; p2 = 0.969 * p2 + w * 0.153852; d[i] = (p0 + p1 + p2 + w * 0.1848) * 0.32; }
    else d[i] = w;
  }
  for (let i = 0; i < 400; i++) { const k = i / 400; d[i] *= k; d[len - 1 - i] *= k; }   // no click where the loop closes
  ATMO_A.nb[kind] = { ctx, b }; return b;
}
function _aOut(ctx, v, far, pan) {
  const g = ctx.createGain(); g.gain.value = v; let n = g;
  if (far) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = far; n.connect(lp); n = lp; }
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan ?? (Math.random() * 1.6 - 0.8); n.connect(p); n = p; }
  n.connect(ATMO_A.bus); return g;
}
// a tone that swells in, holds for `hold` of its length, then dies away
function _aTone(ctx, t, dur, o, type, f0, f1, vol, atk, hold) {
  const os = ctx.createOscillator(), g = ctx.createGain(); os.type = type; os.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (atk || 0.02)); if (hold) g.gain.setValueAtTime(vol, t + dur * hold); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  os.connect(g); g.connect(o); os.start(t); os.stop(t + dur + 0.05);
}
var _AFAR = { boom: 600, gun: 1800, siren: 1400, honk: 2200, horn: 1000, jet: 1500, heli: 900, hawk: 4200, gull: 4600, thunder: 500, crow: 2200 };
var _AEV = {
  bird(c, t, o) { const r = Math.random(), f = 2400 + Math.random() * 1800;
    if (r < 0.4) { const n = 3 + ((Math.random() * 3) | 0); for (let k = 0; k < n; k++) playTone(c, t + k * 0.11, 0.07, o, f, f * (Math.random() < 0.5 ? 1.3 : 0.78), 0.5, 'sine'); }
    else if (r < 0.75) { playTone(c, t, 0.5, o, f * 0.7, f * 1.1, 0.45, 'sine'); playTone(c, t + 0.58, 0.3, o, f * 1.1, f * 0.8, 0.4, 'sine'); }
    else for (let k = 0; k < 7; k++) playTone(c, t + k * 0.065, 0.05, o, f * (0.8 + Math.random() * 0.6), f * (0.8 + Math.random() * 0.6), 0.4, 'sine'); },
  hawk(c, t, o) { _aTone(c, t, 0.75, o, 'sawtooth', 2900, 1900, 0.35, 0.04); _aTone(c, t + 0.9, 0.5, o, 'sawtooth', 2700, 1800, 0.28, 0.04); },
  gull(c, t, o) { for (let k = 0; k < 3; k++) _aTone(c, t + k * 0.27, 0.3, o, 'sawtooth', 1900, 1250, 0.3, 0.03); },
  crow(c, t, o) { for (let k = 0; k < 3; k++) _aTone(c, t + k * 0.5, 0.3, o, 'sawtooth', 520, 330, 0.4, 0.02); },
  drip(c, t, o) { playTone(c, t, 0.06, o, 1800, 700, 0.5, 'sine'); playTone(c, t + 0.17, 0.06, o, 1750, 700, 0.18, 'sine'); playTone(c, t + 0.36, 0.06, o, 1700, 700, 0.08, 'sine'); },
  boom(c, t, o) { playFilteredNoise(c, t, 2.4, o, 1, 'lowpass', 240, 0.8, 0.03, 1.6); playTone(c, t, 1.2, o, 75, 28, 0.9, 'sine'); },
  gun(c, t, o) { const n = 3 + ((Math.random() * 6) | 0); let at = t; for (let k = 0; k < n; k++) { playFilteredNoise(c, at, 0.07, o, 0.7, 'bandpass', 1200, 0.7, 0.002, 2); playFilteredNoise(c, at + 0.01, 0.25, o, 0.25, 'lowpass', 500, 0.8, 0.01, 2); at += 0.06 + Math.random() * 0.09; } },
  siren(c, t, o) { const os = c.createOscillator(), g = c.createGain(); os.type = 'triangle'; os.frequency.setValueAtTime(620, t); for (let k = 0; k < 6; k++) os.frequency.linearRampToValueAtTime(k % 2 ? 620 : 900, t + (k + 1) * 1.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 1); g.gain.setValueAtTime(0.5, t + 5.2); g.gain.linearRampToValueAtTime(0.0001, t + 7.2); os.connect(g); g.connect(o); os.start(t); os.stop(t + 7.3); },
  alarm(c, t, o) { for (let k = 0; k < 8; k++) _aTone(c, t + k * 0.3, 0.22, o, 'square', 880, 880, 0.3, 0.01); },
  honk(c, t, o) { const n = Math.random() < 0.5 ? 1 : 2; for (let j = 0; j < n; j++) { _aTone(c, t + j * 0.35, 0.25, o, 'sawtooth', 410, 410, 0.4, 0.01, 0.6); _aTone(c, t + j * 0.35, 0.25, o, 'sawtooth', 510, 510, 0.3, 0.01, 0.6); } },
  horn(c, t, o) { _aTone(c, t, 2.4, o, 'sawtooth', 110, 108, 0.5, 0.25, 0.7); _aTone(c, t, 2.4, o, 'sawtooth', 138, 136, 0.4, 0.25, 0.7); },
  jet(c, t, o) { playFilteredNoise(c, t, 8, o, 0.5, 'bandpass', 500, 0.8, 3.5, 0); playFilteredNoise(c, t, 8, o, 0.3, 'lowpass', 260, 0.8, 3.5, 0); },
  heli(c, t, o) { for (let k = 0; k < 28; k++) playFilteredNoise(c, t + k * 0.09, 0.05, o, 0.8 * Math.pow(Math.sin(Math.PI * k / 28), 1.5) + 0.02, 'lowpass', 200, 0.7, 0.004, 1.2); },
  thunder(c, t, o) { playFilteredNoise(c, t, 4, o, 0.9, 'lowpass', 260, 0.7, 0.2, 1.2); playFilteredNoise(c, t + 0.8, 2.5, o, 0.5, 'lowpass', 180, 0.7, 0.1, 1.5); playTone(c, t, 2, o, 60, 30, 0.6, 'sine'); },
  cheer(c, t, o) { playFilteredNoise(c, t, 3.6, o, 0.6, 'bandpass', 900, 0.7, 1.2, 0); playFilteredNoise(c, t, 3.6, o, 0.25, 'bandpass', 2200, 0.9, 1.0, 0); },
  applause(c, t, o) { for (let k = 0; k < 30; k++) playFilteredNoise(c, t + k * 0.09 + Math.random() * 0.05, 0.03, o, (0.2 + Math.random() * 0.5) * Math.sin(Math.PI * k / 30), 'bandpass', 2200 + Math.random() * 1500, 0.8, 0.001, 1); },
  bells(c, t, o) { for (let k = 0; k < 8; k++) playTone(c, t + k * (0.07 + Math.random() * 0.05), 0.3, o, 3200 + Math.random() * 1200, 3000, 0.3, 'sine'); },
  chime(c, t, o) { const P = [523, 587, 659, 784, 880, 1047, 1175, 1319], n = 1 + ((Math.random() * 3) | 0); for (let k = 0; k < n; k++) { const f = P[(Math.random() * P.length) | 0], at = t + k * 0.35; playTone(c, at, 2.2, o, f, f, 0.35, 'sine'); playTone(c, at, 1.0, o, f * 2.76, f * 2.76, 0.08, 'sine'); } },
  ding(c, t, o) { playTone(c, t, 1.4, o, 659, 659, 0.35, 'sine'); playTone(c, t + 0.5, 1.6, o, 523, 523, 0.35, 'sine'); playTone(c, t, 0.5, o, 1318, 1318, 0.06, 'sine'); },
  clank(c, t, o) { const f = 420 + Math.random() * 300; playFilteredNoise(c, t, 0.03, o, 0.8, 'highpass', 2000, 0.7, 0.0005, 1); playFilteredNoise(c, t, 0.12, o, 0.6, 'lowpass', 900, 0.8, 0.001, 1.6); playTone(c, t, 0.3, o, f, f, 0.18, 'sine'); playTone(c, t, 0.2, o, f * 1.61, f * 1.61, 0.12, 'sine'); playTone(c, t, 0.12, o, f * 2.31, f * 2.31, 0.06, 'sine'); },
  hammer(c, t, o) { _AEV.clank(c, t, o); _AEV.clank(c, t + 0.55, o); },
  creak(c, t, o) { _aTone(c, t, 1.2, o, 'sawtooth', 70, 100 + Math.random() * 50, 0.4, 0.4, 0.5); playFilteredNoise(c, t, 1.2, o, 0.1, 'bandpass', 900, 1.5, 0.4, 0); },
  geiger(c, t, o) { let at = t; const n = 2 + ((Math.random() * 5) | 0); for (let k = 0; k < n; k++) { playFilteredNoise(c, at, 0.008, o, 0.9, 'highpass', 3000, 0.7, 0.0005, 1); at += 0.03 + Math.random() * 0.25; } },
  squeak(c, t, o) { playTone(c, t, 0.07, o, 4800, 3600, 0.3, 'sine'); playTone(c, t + 0.13, 0.07, o, 4600, 3500, 0.25, 'sine'); },
  pigeon(c, t, o) { for (let k = 0; k < 7; k++) playFilteredNoise(c, t + k * 0.065 * (1 + k * 0.12), 0.05, o, 0.5, 'bandpass', 1800, 0.6, 0.003, 1.2); },
  crackle(c, t, o) { let at = t; const n = 4 + ((Math.random() * 6) | 0); for (let k = 0; k < n; k++) { playFilteredNoise(c, at, 0.015, o, 0.2 + Math.random() * 0.7, 'bandpass', 2400, 1, 0.001, 1); at += 0.02 + Math.random() * 0.18; } },
  rails(c, t, o) { for (let k = 0; k < 12; k++) { const v = Math.sin(Math.PI * (k + 1) / 13); playFilteredNoise(c, t + k * 0.42, 0.08, o, 0.6 * v, 'lowpass', 900, 0.8, 0.002, 1.5); playFilteredNoise(c, t + k * 0.42 + 0.12, 0.07, o, 0.45 * v, 'lowpass', 800, 0.8, 0.002, 1.5); } },
  beep(c, t, o) { playTone(c, t, 0.08, o, 1040, 1040, 0.2, 'sine'); playTone(c, t + 0.12, 0.1, o, 1560, 1560, 0.2, 'sine'); },
  thump(c, t, o) { playTone(c, t, 0.3, o, 62, 36, 0.8, 'sine'); playFilteredNoise(c, t, 0.3, o, 0.4, 'lowpass', 160, 0.8, 0.005, 1.4); },
  glitch(c, t, o) { for (let k = 0; k < 4; k++) playTone(c, t + k * 0.045, 0.03, o, 300 + Math.random() * 2600, 300 + Math.random() * 2600, 0.25, 'square'); },
};
function _aEvent(name, vol) {
  const c = ATMO_A.ctx, fn = _AEV[name]; if (!c || !fn) return;
  fn(c, c.currentTime + 0.03, _aOut(c, vol * 0.5, _AFAR[name]));
}
function _aBuild(ctx, name) {
  const A = ATMO_A, prof = ATMO_PROFILES[name], snd = prof && prof.snd;
  if (A.bus && A.ctx === ctx) {   // the old place fades out, then is taken apart
    const old = A.bus, nodes = A.nodes; old.gain.cancelScheduledValues(ctx.currentTime); old.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    setTimeout(() => { for (const n of nodes) { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} } try { old.disconnect(); } catch (e) {} }, 2600);
  }
  A.ctx = ctx; A.map = name; A.nodes = []; A.wind = null; A.ev = [];
  if (!A.master || A.masterCtx !== ctx) { A.master = ctx.createGain(); A.master.gain.value = 0; A.master.connect(musicOut(ctx)); A.masterCtx = ctx; }
  A.bus = ctx.createGain(); A.bus.gain.value = 0; A.bus.connect(A.master); A.bus.gain.setTargetAtTime(1, ctx.currentTime + 0.1, 0.8);
  if (!snd) return;
  const N = (kind, ftype, freq, q, gain) => {
    const s = ctx.createBufferSource(); s.buffer = _aBuf(ctx, kind); s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q; const g = ctx.createGain(); g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(A.bus); s.start(0, Math.random() * 2.5); A.nodes.push(s); return { f, g };
  };
  const osc = (type, freq, dst, gain, det) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = freq; if (det) o.detune.value = det; g.gain.value = gain; o.connect(g); g.connect(dst); o.start(); A.nodes.push(o); return o; };
  const lfo = (freq, depth, param) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = freq; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); A.nodes.push(o); };
  if (snd.wind) {
    const f0 = snd.windF || 500, w = N('pink', 'bandpass', f0, 0.6, snd.wind); A.wind = { g: w.g, f: w.f, base: snd.wind, f0 };
    if (snd.wind >= 0.4) A.wind.h = N('pink', 'bandpass', f0 * 2.6, 4, snd.wind * 0.18);
  }
  if (snd.howl) { const h = N('pink', 'bandpass', 700, 10, snd.howl); lfo(0.07, 220, h.f.frequency); }
  if (snd.rumble) { const r = N('brown', 'lowpass', 140, 0.7, snd.rumble * 0.65); lfo(0.07, snd.rumble * 0.35, r.g.gain); }
  if (snd.hiss) N('white', 'highpass', snd.hissF || 4500, 0.7, snd.hiss);
  if (snd.rain) { N('white', 'bandpass', 3500, 0.4, snd.rain * 0.8); N('pink', 'lowpass', 1200, 0.5, snd.rain * 0.5); }
  if (snd.waves) { const w = N('brown', 'lowpass', 600, 0.6, snd.waves * 0.5); lfo(0.09, snd.waves * 0.5, w.g.gain); const h = N('white', 'highpass', 3000, 0.7, snd.waves * 0.06); lfo(0.09, snd.waves * 0.06, h.g.gain); }
  if (snd.city) { const c = N('brown', 'lowpass', 260, 0.6, snd.city); lfo(0.05, snd.city * 0.3, c.g.gain); N('pink', 'bandpass', 900, 0.5, snd.city * 0.3); }
  if (snd.crowd) { const c = N('pink', 'bandpass', 600, 0.8, snd.crowd * 0.7); lfo(0.13, snd.crowd * 0.3, c.g.gain); N('pink', 'bandpass', 1800, 1, snd.crowd * 0.4); }
  if (snd.hum) { const [f, v] = snd.hum; for (const [m, a] of [[1, 1], [2, 0.5], [3, 0.3], [4, 0.12]]) osc('sine', f * m + (Math.random() - 0.5) * 0.3, A.bus, v * a); }
  if (snd.insect) for (const [f, rate] of [[4300, 26], [5200, 19]]) {
    const am = ctx.createGain(); am.gain.value = snd.insect * 0.5; const o = ctx.createOscillator(); o.frequency.value = f; o.connect(am); am.connect(A.bus); o.start(); A.nodes.push(o);
    const gate = ctx.createOscillator(), gg = ctx.createGain(); gate.type = 'square'; gate.frequency.value = rate; gg.gain.value = snd.insect * 0.5; gate.connect(gg); gg.connect(am.gain); gate.start(); A.nodes.push(gate); lfo(0.17, snd.insect * 0.4, am.gain);
  }
  if (snd.pad) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 1.2; const g = ctx.createGain(); g.gain.value = snd.pad; lp.connect(g); g.connect(A.bus);
    for (const [f, det] of [[55, -6], [82.4, 5], [110, -4], [164.8, 7]]) osc('sawtooth', f, lp, 0.25, det);
    lfo(0.05, 160, lp.frequency);
  }
  for (const [n, lo, hi, v] of (snd.ev || [])) A.ev.push({ n, lo, hi, v, next: ATMO.t + lo * (0.2 + Math.random() * 0.6) });
}
function _atmoAudio(dt) {
  const ctx = (typeof audioCtx !== 'undefined') ? audioCtx : null, A = ATMO_A;
  const vol = (typeof GAMEPLAY_SETTINGS !== 'undefined' && GAMEPLAY_SETTINGS.ambient != null) ? GAMEPLAY_SETTINGS.ambient : 1;
  if (!ctx || ctx.state !== 'running') return;
  if (A.ctx !== ctx || A.map !== ATMO.name) _aBuild(ctx, ATMO.name);
  A.master.gain.setTargetAtTime(0.12 * vol, ctx.currentTime, 0.15);   // was 0.6: the wind and hum buried the gunfire
  if (vol <= 0.01) return;
  A.next -= dt;
  if (A.next <= 0) {   // the wind follows the gusts, a few times a second is plenty
    A.next = 0.1;
    if (A.wind) { const g = ATMO.gust, w = A.wind; w.g.gain.setTargetAtTime(w.base * (0.55 + g * 1.0), ctx.currentTime, 0.15); w.f.frequency.setTargetAtTime(w.f0 * (0.75 + g * 0.6), ctx.currentTime, 0.2); if (w.h) w.h.g.gain.setTargetAtTime(w.base * 0.18 * (0.3 + g * 1.6), ctx.currentTime, 0.2); }
  }
  for (const e of A.ev) if (ATMO.t >= e.next) { e.next = ATMO.t + e.lo + Math.random() * (e.hi - e.lo); try { _aEvent(e.n, e.v); } catch (err) {} }
}

// ── what each place is like ───────────────────────────────────────────────────────────────────────────────────────
var ATMO_PROFILES = {};
function _ap(names, p) { for (const n of names.split(' ')) ATMO_PROFILES[n] = Object.assign({}, ATMO_PROFILES[n] || {}, p); }
var _SUN = [0.9, 0.62, 0xffe8b8], _SUNLOW = [0.9, 0.22, 0xffb070];
var _CL = (n, c) => [n, c == null ? 0xffffff : c];
_ap('battlefield', { ground: 'dirt', amp: 0.16, mottle: [0.84, 0.9, 0.74], clutter: { n: 260, parts: [['tuft', [0x7a8a48, 0x6a7a3c], 0.4], ['rock', [0x7a7060, 0x6a6050], 0.25], ['rubble', [0x6a6050, 0x8a806a], 0.2], ['shrub', 0x5a6a38, 0.15]] }, relief: 9, shape: 'hill', fog: [60, 170], zen: 0x7a9ab8, sun: _SUNLOW, cloud: _CL(14, 0xc8ccd0), fx: ['ash'], gusty: 0.6, snd: { wind: 0.3, windF: 480, rumble: 0.08, ev: [['boom', 9, 22, 0.6], ['gun', 6, 16, 0.4]] } });
_ap('range', { ground: 'concrete', amp: 0.01, mottle: [0.97, 0.97, 0.97], clutter: { n: 0, parts: [] }, fog: [80, 200], zen: 0xb3d4df, sun: _SUN, cloud: _CL(6), fx: [], gusty: 0.15, snd: { wind: 0.12, windF: 500, ev: [] } });
// an outdoor map is fog-free past what the camera can see: lift the fog out to where it ends
// ── switching on, and the per-frame tick ──────────────────────────────────────────────────────────────────────────
function atmoActivate(name) {
  const prof = ATMO_PROFILES[name], g = MAP_GROUPS[name];
  ATMO.name = name; ATMO.prof = prof || null; ATMO.gust = 0; ATMO.gustTarget = 0; ATMO.gustT = 3 + Math.random() * 4;
  _atmoClearFx();
  if (scene.fog && scene.fog.isFog) { const f = (prof && prof.fog) || [40, 120]; scene.fog.near = f[0]; scene.fog.far = f[1]; ATMO.fog0 = f.slice(); }
  if (!prof || !g) { if (ATMO.dome) ATMO.dome.visible = false; _atmoClouds(name, {}); return; }
  _atmoGround(name, prof); _atmoClutter(name, prof);
  if (prof.relief && !g._hasFarGround) { const th = MAP_THEMES[name]; _atmoFarGround(name, g, th ? _thShade(th.g, 0.9) : 0x6a7a50, prof.relief, prof.shape); }
  // the sky is drawn relative to the scene's own background colour (so lights going out darken it), which therefore has to start as this map's sky
  if (g._skyColor != null && scene.background && scene.background.setHex) scene.background.setHex(g._skyColor);
  _atmoSky(name, prof); _atmoClouds(name, prof);
  ATMO.fx = (prof.fx || []).map(_atmoMakeFx).filter(Boolean);
  ATMO.windA = _thRng(name)() * 6.28;
}
function updateAtmosphere(dt) {
  if (!ATMO.name) return;
  const prof = ATMO.prof || {}, cam = camera.position;
  ATMO.t += dt;
  ATMO.gustT -= dt;
  if (ATMO.gustT <= 0) {   // now and then the wind picks up for a few seconds, and drops again
    const up = Math.random() < 0.55;
    ATMO.gustTarget = up ? (0.5 + Math.random() * 0.5) * (prof.gusty ?? 0.35) : 0; ATMO.gustT = up ? 3 + Math.random() * 5 : 5 + Math.random() * 12;
  }
  ATMO.gust += (ATMO.gustTarget - ATMO.gust) * Math.min(1, dt * 0.9);
  ATMO.windA += Math.sin(ATMO.t * 0.05) * dt * 0.02;
  const fxOn = !(typeof GAMEPLAY_SETTINGS !== 'undefined' && GAMEPLAY_SETTINGS.weatherFx === false);
  _atmoUpdateFx(dt, fxOn);
  const d = ATMO.dome;
  if (d && d.visible) {
    d.position.copy(cam);
    const bg = scene.background, H = d.userData.horizon;   // follows whatever the scene's own sky does (lights going out, doomsday phases)
    if (bg && bg.isColor && H) d.material.color.setRGB(H.r > 0.004 ? Math.min(3, bg.r / H.r) : 1, H.g > 0.004 ? Math.min(3, bg.g / H.g) : 1, H.b > 0.004 ? Math.min(3, bg.b / H.b) : 1);
  }
  const C = ATMO.clouds;
  if (C) for (const m of C.list) {
    let x = m.position.x + Math.cos(ATMO.windA) * m.userData.sp * (1 + ATMO.gust) * dt, z = m.position.z + Math.sin(ATMO.windA) * m.userData.sp * (1 + ATMO.gust) * dt;
    const dx = x - cam.x, dz = z - cam.z; if (dx > 150) x -= 300; else if (dx < -150) x += 300; if (dz > 150) z -= 300; else if (dz < -150) z += 300;
    m.position.x = x; m.position.z = z;
  }
  if (prof.haze && scene.fog && scene.fog.isFog) scene.fog.far = ATMO.fog0[1] * (1 - 0.4 * prof.haze * ATMO.gust);   // a gust of sand or snow thins the view
  _atmoAudio(dt);
}

function _pointInRotRect(x, z, r, pad = 0) {
  const a = r.rot || 0, cs = Math.cos(a), sn = Math.sin(a);
  const dx = x - r.x, dz = z - r.z;
  const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
  return Math.abs(lx) < r.w * 0.5 + pad && Math.abs(lz) < r.d * 0.5 + pad;
}

// ══════════════════════════════════════════════════════════════════════════
//   🏢  THE TOWER  the map Zombie Tower is played on
// The tunnel, stood on end: twenty-five floors of the same dark hall, each a 64 m square with its own clutter (pillars, barricades,
// rubble, containers, a zig-zag of partitions, open floor), one above the other, 6.5 m apart. There is no stair and the lifts are out
// of order: the way up is one ladder per floor, up through a hole in the slab above it, and the holes alternate between opposite
// corners, so every floor has to be crossed corner to corner. The ground floor is the lobby you start in, the top one is the open roof.
// A way down is any hole you step into (there is no damage for a fall; the dead cannot climb after you).
// It is not in MAP_IDS on purpose: it is only ever the forced map of Zombie Tower, so no other mode is dealt it.
// ══════════════════════════════════════════════════════════════════════════
registerMap('zombie_tower');
MAP_THEMES.zombie_tower = Object.assign(_T(0x2a2e34, 0x262a2f, 0x3a3f46, 0x2f343b, 0x4a3426, 0x64583f, 0xffc46a, 0xffc46a, 0x020309, 'industrial', []), { keep: true, customDetail: true });
const ZOMBIE_TOWER_MAP = 'zombie_tower';
const MAP_TOWER = { floors: [], lamps: [], wake: { x: 0, z: 2 } };   // per floor: the boxes that stop a body and the hole; every lamp: [x, y, z, floor]
const TOWER_FLOORS = 25, TOWER_FH = 6.5, TOWER_HALF = 32;     // 25 floors, 6.5 m apart, slabs 0.6 m thick, a 64 m square, a hole 3 m across
const towerFloorTop = (k) => k * TOWER_FH;
const towerFloorOfY = (feetY) => Math.max(0, Math.min(TOWER_FLOORS - 1, Math.floor((feetY + 0.6) / TOWER_FH)));
// ⭕ BOSS ARENA: a plain round pit, 62 m across the middle to the wall, with the Warden standing at the exact centre. Six pillars to hide behind,
// six low blocks further out, rings painted on the floor. Like the Zombie Tower it is not in MAP_IDS: only the Boss Fight is ever dealt it.
registerMap('boss_arena');
MAP_THEMES.boss_arena = Object.assign(_T(0x2a2d34, 0x23262c, 0x3a3e46, 0x2b2f36, 0x3a2f2a, 0x54483a, 0xffb060, 0xffb060, 0x07080c, 'industrial', []), { keep: true, customDetail: true });
// What the dead route over: one grid per floor (1 m cells), made when a floor is first needed. A cell is shut where a thing of that floor
// stands (and a body's width round it), round the hole, and along the walls.
const _towerGrids = {};
function towerGrid(k) {
  if (_towerGrids[k]) return _towerGrids[k];
  const F = MAP_TOWER.floors[k]; if (!F) return null;
  const cell = 1, W = TOWER_HALF * 2, H = W, x0 = -TOWER_HALF, z0 = -TOWER_HALF, R = 0.55, blocked = new Uint8Array(W * H);
  const mark = (ax0, ax1, az0, az1, r) => {
    for (let j = Math.max(0, Math.floor((az0 - r - z0) / cell)); j <= Math.min(H - 1, Math.floor((az1 + r - z0) / cell)); j++) {
      const cz = z0 + (j + 0.5) * cell; if (cz <= az0 - r || cz >= az1 + r) continue;
      for (let i = Math.max(0, Math.floor((ax0 - r - x0) / cell)); i <= Math.min(W - 1, Math.floor((ax1 + r - x0) / cell)); i++) { const cx = x0 + (i + 0.5) * cell; if (cx > ax0 - r && cx < ax1 + r) blocked[j * W + i] = 1; }
    }
  };
  for (const b of F.boxes) { mark(b[0], b[1], b[2], b[3], R); const i0 = Math.max(0, Math.floor((b[0] - x0) / cell)), i1 = Math.min(W - 1, Math.floor((b[1] - x0) / cell)), j0 = Math.max(0, Math.floor((b[2] - z0) / cell)), j1 = Math.min(H - 1, Math.floor((b[3] - z0) / cell)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) blocked[j * W + i] = 1; }
  if (F.hole) mark(F.hole.x0, F.hole.x1, F.hole.z0, F.hole.z1, 1.1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const cx = x0 + (i + 0.5) * cell, cz = z0 + (j + 0.5) * cell; if (Math.abs(cx) > TOWER_HALF - 0.9 || Math.abs(cz) > TOWER_HALF - 0.9) blocked[j * W + i] = 1; }
  return (_towerGrids[k] = { cell, W, H, x0, z0, blocked, dist: null, goal: -1, goalAt: 0 });
}

// ═══ 🎵 MUSIC ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// No audio files: the music is played by the game, on the same Web Audio context as the sounds. Each track is a few chords and a few
// layers (pads, a choir, bells, plucks, a bass, stabs, drums), written as a function from a bar number to the notes in it, so a loop is
// always the same loop. The lobby and the menus have a theme, and every map has a track (see MUSIC_FOR_MAP: a few have their own, the rest
// share one by the kind of place). Settings → MUSIC turns it down or off. It starts with the first click (the browser will not play before one).
var MUSIC = { ctx: null, track: null, bus: null, out: null, bar: 0, nextT: 0 };
const MUSIC_FOR_MAP = {
  // the ones that had a track of their own
  
  // and now every other place, by what kind of place it is
  m4_tower: 'groove', m4_tower_big: 'groove', m4_tower_super: 'groove',

  zombie_tower: 'dread',
  base_raid: 'march',
  obby: 'circus', parkour: 'arena',

};
const _MSC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], phrygian: [0, 1, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], pent: [0, 3, 5, 7, 10] };
const _mHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const _mNote = (root, scale, deg, oct = 0) => { const S = _MSC[scale], n = S.length, d = Math.floor(deg / n), i = ((deg % n) + n) % n; return root + S[i] + 12 * (d + oct); };
const _mChord = (root, scale, deg, oct = 0) => [_mNote(root, scale, deg, oct), _mNote(root, scale, deg + 2, oct), _mNote(root, scale, deg + 4, oct)];
const _mE = (s, d, i, n, v) => ({ s, d, i, n, v });

// the voices. c = context, t = when, o = where it goes, n = the note(s) as MIDI numbers, d = seconds, v = how hard (0..1)
const _MV = {
  pad(c, t, o, n, d, v) {                                     // warm: two detuned saws a note, the filter opening and closing over the bar
    const g = c.createGain(), lp = c.createBiquadFilter(), a = Math.min(1.4, d * 0.35); lp.type = 'lowpass'; lp.Q.value = 0.6;
    lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1500, t + d * 0.5); lp.frequency.linearRampToValueAtTime(700, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.11, t + a); g.gain.setValueAtTime(v * 0.11, Math.max(t + a, t + d - a)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.25);
    lp.connect(g); g.connect(o);
    for (const m of n) for (const det of [-7, 7]) { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = _mHz(m); os.detune.value = det; os.connect(lp); os.start(t); os.stop(t + d + 0.3); }
  },
  choir(c, t, o, n, d, v) {                                   // voices: a saw through two vowel filters, with a little vibrato
    const g = c.createGain(), a = Math.min(1.1, d * 0.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.09, t + a); g.gain.setValueAtTime(v * 0.09, Math.max(t + a, t + d - a)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.3);
    g.connect(o);
    const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(); f1.type = f2.type = 'bandpass'; f1.frequency.value = 720; f2.frequency.value = 1180; f1.Q.value = f2.Q.value = 4;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 7; lfo.connect(lg);
    f1.connect(g); f2.connect(g); lfo.start(t); lfo.stop(t + d + 0.4);
    for (const m of n) { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = _mHz(m); lg.connect(os.detune); os.connect(f1); os.connect(f2); os.start(t); os.stop(t + d + 0.4); }
  },
  drone(c, t, o, n, d, v) {                                   // a low sine under everything
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.2, t + Math.min(1.5, d * 0.4)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.3); g.connect(o);
    for (const m of n) { const os = c.createOscillator(); os.type = 'sine'; os.frequency.value = _mHz(m); os.connect(g); os.start(t); os.stop(t + d + 0.4); }
  },
  bell(c, t, o, n, d, v) {                                    // a struck bell: a sine and two inharmonic partials, each dying away at its own rate
    for (const m of n) {
      const f = _mHz(m);
      for (const [k, a, dec] of [[1, 0.22, 1], [2.76, 0.09, 0.55], [5.4, 0.04, 0.3]]) {
        const os = c.createOscillator(), g = c.createGain(); os.type = 'sine'; os.frequency.value = f * k;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.2, d * dec));
        os.connect(g); g.connect(o); os.start(t); os.stop(t + d + 0.1);
      }
    }
  },
  pluck(c, t, o, n, d, v, e) {                                // a plucked string: a short filter sweep and a quick decay
    for (const m of n) {
      const os = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); os.type = (e && e.w) || 'triangle'; os.frequency.value = _mHz(m);
      lp.type = 'lowpass'; lp.Q.value = 1; lp.frequency.setValueAtTime(3600, t); lp.frequency.exponentialRampToValueAtTime(700, t + Math.min(0.4, d));
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.2, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, d));
      os.connect(lp); lp.connect(g); g.connect(o); os.start(t); os.stop(t + d + 0.15);
    }
  },
  bass(c, t, o, n, d, v, e) {                                 // a low saw (or square) with a filter that closes on each note
    for (const m of n) {
      const os = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain(); os.type = (e && e.w) || 'sawtooth'; os.frequency.value = _mHz(m);
      lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime((e && e.cut) || 900, t); lp.frequency.exponentialRampToValueAtTime(220, t + Math.max(0.1, d));
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.34, t + 0.01); g.gain.setValueAtTime(v * 0.34, t + Math.max(0.02, d * 0.6)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.04);
      os.connect(lp); lp.connect(g); g.connect(o); os.start(t); os.stop(t + d + 0.1);
    }
  },
  stab(c, t, o, n, d, v) {                                    // a chord hit: saws through a filter that snaps shut
    const lp = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.Q.value = 1.5; lp.frequency.setValueAtTime(3800, t); lp.frequency.exponentialRampToValueAtTime(500, t + Math.max(0.1, d));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.16, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.1, d)); lp.connect(g); g.connect(o);
    for (const m of n) { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = _mHz(m); os.detune.value = (m % 2 ? 6 : -6); os.connect(lp); os.start(t); os.stop(t + d + 0.1); }
  },
  kick(c, t, o, n, d, v) { playTone(c, t, 0.3, o, 150, 42, 0.95 * v, 'sine'); playFilteredNoise(c, t, 0.02, o, 0.3 * v, 'highpass', 2500, 0.7, 0.0005, 1); },
  tim(c, t, o, n, d, v) { playTone(c, t, 1.1, o, 96, 40, 0.8 * v, 'sine'); playFilteredNoise(c, t, 0.25, o, 0.15 * v, 'lowpass', 400, 0.7, 0.002, 1.5); },
  snare(c, t, o, n, d, v) { playFilteredNoise(c, t, 0.17, o, 0.6 * v, 'bandpass', 1900, 0.8, 0.001, 1.6); playTone(c, t, 0.12, o, 210, 130, 0.4 * v, 'triangle'); },
  clap(c, t, o, n, d, v) { for (let k = 0; k < 3; k++) playFilteredNoise(c, t + k * 0.011, 0.09, o, 0.5 * v, 'bandpass', 1400, 1.0, 0.001, 1.8); playFilteredNoise(c, t + 0.034, 0.22, o, 0.3 * v, 'bandpass', 1300, 0.8, 0.002, 2.2); },
  hat(c, t, o, n, d, v) { playFilteredNoise(c, t, 0.05, o, 0.55 * v, 'highpass', 6500, 0.7, 0.001, 1.4); },
  ohat(c, t, o, n, d, v) { playFilteredNoise(c, t, 0.18, o, 0.5 * v, 'highpass', 6000, 0.7, 0.001, 1.8); },
  clank(c, t, o, n, d, v) { const f = 330 + (n && n[0] ? n[0] : 0) * 9; playFilteredNoise(c, t, 0.05, o, 0.5 * v, 'highpass', 2200, 0.7, 0.0005, 1); playTone(c, t, 0.4, o, f, f * 0.99, 0.2 * v, 'square'); playTone(c, t, 0.3, o, f * 1.47, f * 1.46, 0.12 * v, 'sine'); },
  hiss(c, t, o, n, d, v) { playFilteredNoise(c, t, 0.22, o, 0.18 * v, 'highpass', 5200, 0.7, 0.02, 1.2); },
  riser(c, t, o, n, d, v) {                                   // a long rush of noise that climbs
    playFilteredNoise(c, t, d, o, 0.4 * v, 'bandpass', 600, 0.9, d * 0.9, 0);
    const os = c.createOscillator(), g = c.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(110, t); os.frequency.exponentialRampToValueAtTime(880, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06 * v, t + d); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.05); os.connect(g); g.connect(o); os.start(t); os.stop(t + d + 0.1);
  },
};

// the tracks: bpm, bars in the loop, how loud each part is and how much of it goes to the reverb, and bar(b) = the notes in bar b
const MUSIC_TRACKS = {
  lobby: { bpm: 76, bars: 8, mix: { pad: 1.0, drone: 0.9, bass: 0.8, pluck: 0.6, bell: 0.7, drums: 0.6 }, send: { pad: 0.55, pluck: 0.4, bell: 0.85 }, bar(b) {          // the hub after dark: slow, low and minor all the way (the first version was a bright A minor pop loop: fast, claps, a bell tune up high)
    const R = 45, P = [0, 3, 0, 6, 0, 3, 1, 0], c = P[b], ch = _mChord(R + 12, 'phrygian', c, 0), root = _mNote(R, 'phrygian', c, 0), ev = [];      // A phrygian: Am, Dm, Am, Gm, Am, Dm, B-flat (the half step over the root is the dark one), Am
    ev.push(_mE(0, 16, 'drone', [R - 12, R], 0.6));
    ev.push(_mE(0, 16, 'pad', ch, 0.7));
    for (const [s, d, k] of [[0, 7, 0], [8, 6, b % 2 ? 7 : 0]]) ev.push(Object.assign(_mE(s, d, 'bass', [root + k], 0.7), { w: 'triangle', cut: 480 }));
    if (b % 4 !== 3) for (const [s, k] of [[0, 0], [6, 2], [10, 1]]) ev.push(_mE(s, 3.5, 'pluck', [ch[k]], 0.38));       // a muted figure, three notes a bar and then silence
    if (b % 2 === 0) { ev.push(_mE(2, 5, 'bell', [ch[0] + 12], 0.34)); ev.push(_mE(10, 6, 'bell', [ch[2] + 12], 0.3)); }
    else if (b % 4 === 1) ev.push(_mE(6, 7, 'bell', [ch[1] + 12], 0.28));
    ev.push(_mE(0, 1, 'kick', null, 0.55)); if (b % 2) ev.push(_mE(10, 1, 'kick', null, 0.38));
    if (b % 4 === 0) ev.push(_mE(0, 1, 'tim', null, 0.35));
    for (const s of [4, 12]) ev.push(_mE(s, 1, 'hiss', null, 0.35));
    if (b === 7) ev.push(_mE(4, 12, 'riser', null, 0.3));                   // the loop leans back into the first chord
    return ev;
  } },

  industry: { bpm: 104, bars: 8, mix: { pad: 0.6, bass: 1, stab: 0.7, drums: 1 }, send: { pad: 0.3, stab: 0.12 }, bar(b) {
    const R = 40, P = [0, 0, 1, 0, 0, 0, 4, 1], c = P[b], root = _mNote(R, 'phrygian', c, 0), ch = _mChord(R, 'phrygian', c, 1), ev = [];
    ev.push(_mE(0, 16, 'pad', _mChord(R, 'phrygian', c, 0), 0.5));
    for (const [s, k] of [[0, 0], [3, 0], [6, 12], [8, 0], [10, 0], [12, 7], [14, 12]]) ev.push(_mE(s, 1.6, 'bass', [root + k], 0.85));
    for (const s of [0, 6, 8, 14]) ev.push(_mE(s, 1, 'kick', null, 0.85)); for (const s of [4, 12]) { ev.push(_mE(s, 1, 'snare', null, 0.7)); ev.push(_mE(s, 1, 'clank', [root], 0.35)); }
    for (let s = 0; s < 16; s++) ev.push(_mE(s, 1, 'hat', null, s % 4 === 2 ? 0.45 : 0.18));
    for (const s of (b % 2 ? [7, 15] : [3, 11])) ev.push(_mE(s, 1, 'clank', [root + 7 * (s % 3)], 0.5));
    for (const s of [0, 4, 8, 12]) ev.push(_mE(s, 1, 'hiss', null, 0.5));
    if (b % 2 === 0) for (const s of [0, 7, 10]) ev.push(_mE(s, 2, 'stab', ch, 0.55));
    return ev;
  } },
  arena: { bpm: 124, bars: 8, mix: { bass: 1, stab: 0.9, pluck: 0.7, drums: 1, pad: 0.5 }, send: { stab: 0.2, pluck: 0.25, pad: 0.3 }, bar(b) {
    const R = 40, P = [0, 5, 2, 6, 0, 5, 2, 4], c = P[b], root = _mNote(R, 'minor', c, 0), ev = [];
    ev.push(_mE(0, 16, 'pad', _mChord(R, 'minor', c, 1), 0.45));
    for (const s of [0, 4, 8, 12]) ev.push(_mE(s, 1, 'kick', null, 0.9)); for (const s of [4, 12]) ev.push(_mE(s, 1, 'clap', null, 0.8));
    for (const s of [2, 6, 10, 14]) ev.push(_mE(s, 1, 'ohat', null, 0.5)); for (let s = 0; s < 16; s += 2) ev.push(_mE(s + 1, 1, 'hat', null, 0.18));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1.7, 'bass', [root + (s % 8 === 6 ? 12 : 0)], s % 4 === 0 ? 0.9 : 0.65));
    for (const s of [0, 3, 6, 10, 12]) ev.push(_mE(s, 2, 'stab', [root + 12, root + 19, root + 24], 0.6));
    if (b >= 4) { const L = [[0, 4, 2], [3, 3, 1], [6, 2, 2], [10, 4, 1], [12, 6, 4]]; for (const [s, deg, d] of L) ev.push(_mE(s, d, 'pluck', [_mNote(R, 'minor', deg + c, 2)], 0.7, 0)); }
    if (b === 3 || b === 7) ev.push(_mE(0, 15, 'riser', null, 0.6));
    return ev;
  } },
  neon: { bpm: 100, bars: 8, mix: { pad: 0.8, bass: 0.9, pluck: 0.8, drums: 0.9, bell: 0.6 }, send: { pad: 0.5, pluck: 0.35, bell: 0.5 }, bar(b) {
    const R = 45, P = [0, 5, 2, 6], c = P[b % 4], ch = _mChord(R, 'minor', c, 1), root = _mNote(R, 'minor', c, 0), ev = [];
    ev.push(_mE(0, 16, 'pad', _mChord(R, 'minor', c, 0), 0.7));
    const up = [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1], ch[0] + 12, ch[1]];
    for (let s = 0; s < 16; s++) ev.push(_mE(s, 1.4, 'pluck', [up[s % 8] + (s % 4 === 3 ? 12 : 0)], 0.4 + (s % 4 === 0 ? 0.2 : 0)));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1.8, 'bass', [root], 0.75));
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'kick', null, 0.85)); ev.push(_mE(10, 1, 'kick', null, 0.55)); for (const s of [4, 12]) ev.push(_mE(s, 1, 'snare', null, 0.7));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.28));
    if (b >= 4) for (const [s, deg, d] of [[0, 7, 3], [4, 9, 2], [8, 8, 3], [12, 6, 4]]) ev.push(_mE(s, d, 'bell', [_mNote(R, 'minor', deg + (c ? 0 : 0), 1)], 0.5));
    return ev;
  } },
  tropic: { bpm: 96, bars: 8, mix: { pad: 0.55, bass: 1.0, pluck: 0.85, bell: 0.95, stab: 0.55, drums: 0.8 }, send: { pad: 0.4, pluck: 0.3, bell: 0.55, stab: 0.2 }, bar(b) {
    const R = 55, P = [0, 4, 5, 3, 0, 4, 3, 4], c = P[b], ch = _mChord(R, 'major', c, 0), root = _mNote(R, 'major', c, -1), ev = [];
    ev.push(_mE(0, 16, 'pad', ch, 0.5));
    for (const [s, k, v] of [[0, 0, 0.9], [3, 0, 0.6], [6, 7, 0.7], [8, 0, 0.85], [11, 0, 0.6], [14, 7, 0.65]]) ev.push(_mE(s, 2.2, 'bass', [root + k], v));      // a calypso bass
    for (const s of [2, 6, 10, 14]) ev.push(_mE(s, 1.2, 'stab', [ch[0] + 12, ch[1] + 12, ch[2] + 12], 0.42));                                                    // the offbeat skank
    for (let k = 0; k < 8; k++) ev.push(_mE(k * 2, 1.8, 'pluck', [ch[k % 3] + 12], 0.3));                                                                          // a marimba rolling over the chord
    const A = [[0, 4], [3, 5], [6, 7], [8, 5], [11, 4]], B = [[0, 5], [2, 7], [4, 9], [8, 7], [12, 5]];                                                           // steel-drum tunes, pentatonic, two phrases
    for (const [s, deg] of (b % 2 ? B : A)) ev.push(_mE(s, 2.6, 'bell', [_mNote(R, 'major', deg + (c ? 0 : 0), 1)], 0.5));
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'kick', null, 0.7)); if (b % 2) ev.push(_mE(10, 1, 'kick', null, 0.5));
    for (const s of [4, 12]) ev.push(_mE(s, 1, 'clap', null, 0.32));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.18)); for (let s = 1; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.1));              // a shaker
    return ev;
  } },
  // ── a track for every kind of place ─────────────────────────────────────────────────────────────────────────────────────────────
  frontier: { bpm: 82, bars: 8, mix: { pad: 0.45, drone: 0.95, pluck: 1.25, bass: 0.8, drums: 0.9, bell: 0.6 }, send: { pad: 0.5, pluck: 0.4, bell: 0.6 }, bar(b) {      // a desert: a drone, a twanging pentatonic, hand drums
    const R = 45, P = [0, 0, 3, 4, 0, 0, 3, 4], c = P[b], root = R + [0, 0, 5, 7][b % 4], ev = [];
    ev.push(_mE(0, 16, 'drone', [R - 12, R - 5], 0.8)); ev.push(_mE(0, 16, 'pad', [root, root + 7, root + 12], 0.35));
    const mel = [[0, 0], [3, 2], [6, 3], [8, 4], [11, 3], [14, 2]];
    for (const [s, deg] of mel) ev.push(Object.assign(_mE(s, 2.4, 'pluck', [_mNote(R + 12, 'pent', deg + (b % 4 === 2 ? 1 : 0), 0)], 0.5), { w: 'sawtooth' }));
    for (const s of [0, 6, 8]) ev.push(Object.assign(_mE(s, 1.6, 'bass', [root - 12], 0.7), { w: 'square', cut: 600 }));
    for (const s of [0, 6, 10]) ev.push(_mE(s, 1, 'tim', null, s === 0 ? 0.6 : 0.35));
    for (const s of [4, 12]) ev.push(_mE(s, 1, 'clap', null, 0.22)); for (let s = 1; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.1));
    if (b >= 4) ev.push(_mE(2, 10, 'bell', [_mNote(R + 12, 'pent', 7 + (b % 2) * 2, 1)], 0.3));
    return ev;
  } },
  jungle: { bpm: 104, bars: 8, mix: { pad: 0.5, drone: 0.9, pluck: 1.0, bass: 0.7, drums: 1.0, bell: 0.55 }, send: { pad: 0.5, pluck: 0.45, bell: 0.5 }, bar(b) {     // a forest: toms, shakers, a marimba, the hum of the air
    const R = 50, P = [0, 0, 3, 0, 0, 4, 3, 0], c = P[b], ev = [];
    ev.push(_mE(0, 16, 'drone', [R - 12, R - 5], 0.7)); ev.push(_mE(0, 16, 'pad', [R + [0, 0, 5, 0, 0, 7, 5, 0][b], R + [0, 0, 5, 0, 0, 7, 5, 0][b] + 7], 0.3));
    for (const s of [0, 3, 6, 7, 10, 12, 14]) ev.push(_mE(s, 1, s % 6 === 0 ? 'tim' : 'kick', null, s === 0 ? 0.7 : 0.4));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.2)); for (const s of [3, 7, 11, 15]) ev.push(_mE(s, 1, 'hat', null, 0.28));
    const mar = [0, 2, 4, 2, 3, 1, 2, 0];
    for (let k = 0; k < 8; k++) ev.push(_mE(k * 2, 1.6, 'pluck', [_mNote(R + 12, 'pent', mar[(k + b) % 8] + (b % 4 >= 2 ? 1 : 0), 0)], 0.45));
    for (const s of [0, 8]) ev.push(Object.assign(_mE(s, 3, 'bass', [R - 12 + (b % 4 === 3 ? 3 : 0)], 0.65), { w: 'triangle' }));
    if (b % 2) ev.push(_mE(5, 6, 'bell', [_mNote(R + 12, 'pent', 6, 1)], 0.28));
    return ev;
  } },
  frost: { bpm: 60, bars: 8, mix: { pad: 1.2, drone: 1.0, bell: 1.3, pluck: 0.7 }, send: { pad: 0.8, bell: 0.9, pluck: 0.7 }, bar(b) {                                    // a cold place: slow chords, a bell here and there, wind
    const R = 52, P = [0, 5, 3, 4, 0, 5, 1, 4], c = P[b], ev = [];
    ev.push(_mE(0, 16, 'pad', _mChord(R, 'minor', c, 0), 0.7)); ev.push(_mE(0, 16, 'drone', [_mNote(R, 'minor', c, -2)], 0.7));
    const S = [[2, 7], [6, 9], [10, 8], [13, 6]]; for (const [s, deg] of S) if ((s + b * 3) % 5 !== 0) ev.push(_mE(s, 6, 'bell', [_mNote(R, 'minor', c + deg - 7, 2)], 0.38));
    for (let s = 0; s < 16; s += 4) ev.push(_mE(s, 3, 'pluck', [_mNote(R, 'minor', c + (s % 8 ? 2 : 4), 1)], 0.28));
    ev.push(_mE(0, 1, 'hiss', null, 0.5)); ev.push(_mE(8, 1, 'hiss', null, 0.35));
    return ev;
  } },

  dread: { bpm: 52, bars: 8, mix: { drone: 1.5, choir: 0.7, bell: 0.9, drums: 0.9, pad: 0.8 }, send: { drone: 0.4, choir: 0.9, bell: 1.0, pad: 0.6 }, bar(b) {                // somewhere you should not be: a low drone, a heartbeat, a note that does not belong
    const R = 38, ev = [];
    ev.push(_mE(0, 16, 'drone', [R, R + 7], 0.8)); ev.push(_mE(0, 16, 'pad', [R + 12, R + 13, R + 19], 0.35));
    ev.push(_mE(0, 1, 'tim', null, 0.55)); ev.push(_mE(2, 1, 'tim', null, 0.35));
    if (b % 2) { ev.push(_mE(8, 1, 'tim', null, 0.45)); ev.push(_mE(10, 1, 'tim', null, 0.28)); }
    if (b >= 2) ev.push(_mE(3 + (b * 5) % 9, 8, 'bell', [R + 36 + (b % 3), R + 42], 0.3));
    if (b % 4 === 3) ev.push(_mE(0, 15, 'riser', null, 0.35)); if (b % 4 === 1) ev.push(_mE(4, 12, 'choir', [R + 24, R + 25], 0.5));
    return ev;
  } },
  march: { bpm: 108, bars: 8, mix: { pad: 0.4, bass: 0.8, stab: 0.8, pluck: 0.8, drums: 0.8 }, send: { pad: 0.3, stab: 0.2, pluck: 0.25 }, bar(b) {                            // a war: a snare roll, a pedal bass, brass stabs
    const R = 43, P = [0, 0, 5, 4, 0, 0, 5, 3], c = P[b], root = _mNote(R, 'minor', c, 0), ev = [];
    ev.push(_mE(0, 16, 'pad', _mChord(R, 'minor', c, 0), 0.4));
    for (const s of [0, 2, 3, 4, 6, 8, 10, 11, 12, 14]) ev.push(_mE(s, 1, 'snare', null, s % 4 === 0 ? 0.55 : 0.35));
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'kick', null, 0.85)); ev.push(_mE(11, 1, 'kick', null, 0.5));
    for (const s of [0, 4, 8, 12]) ev.push(_mE(s, 2, 'bass', [root - 12], 0.75));
    for (const s of [0, 6]) ev.push(_mE(s, 2.5, 'stab', [root + 12, root + 15, root + 19], 0.55));
    if (b >= 4) for (const [s, deg, d] of [[0, 4, 3], [4, 3, 2], [6, 4, 2], [8, 6, 4], [12, 4, 3]]) ev.push(Object.assign(_mE(s, d, 'pluck', [_mNote(R, 'minor', deg + c, 2)], 0.45), { w: 'square' }));
    if (b === 3 || b === 7) ev.push(_mE(0, 15, 'riser', null, 0.45));
    return ev;
  } },
  circus: { bpm: 132, bars: 8, mix: { bass: 0.9, pluck: 1.0, bell: 0.9, drums: 0.7, pad: 0.3 }, send: { pluck: 0.25, bell: 0.4, pad: 0.2 }, bar(b) {                           // a fairground: an oom-pah and a tune that cannot stop smiling
    const R = 60, P = [0, 3, 4, 0, 0, 3, 4, 0], c = P[b], ch = _mChord(R, 'major', c, 0), root = _mNote(R, 'major', c, -1), ev = [];
    ev.push(_mE(0, 16, 'pad', ch, 0.28));
    for (const s of [0, 8]) ev.push(Object.assign(_mE(s, 3, 'bass', [root], 0.8), { w: 'square', cut: 700 }));
    for (const s of [4, 12]) ev.push(Object.assign(_mE(s, 2, 'pluck', [ch[0] + 12, ch[1] + 12, ch[2] + 12], 0.34), { w: 'square' }));
    const M = [[0, 4], [1, 5], [2, 4], [4, 2], [6, 4], [8, 5], [9, 6], [10, 5], [12, 4], [14, 2]];
    for (const [s, deg] of M) ev.push(Object.assign(_mE(s, 1.4, 'pluck', [_mNote(R, 'major', deg + (b % 4 === 1 ? 3 : b % 4 === 2 ? 4 : 0), 1)], 0.5), { w: 'square' }));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.2));
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'kick', null, 0.55)); for (const s of [4, 12]) ev.push(_mE(s, 1, 'snare', null, 0.3));
    if (b % 2 === 0) ev.push(_mE(0, 8, 'bell', [_mNote(R, 'major', c + 4, 2)], 0.3));
    return ev;
  } },

  storm: { bpm: 128, bars: 8, mix: { pad: 0.6, choir: 0.8, bass: 0.8, stab: 0.65, drums: 0.8, pluck: 0.6 }, send: { choir: 0.6, stab: 0.2, pluck: 0.4, pad: 0.4 }, bar(b) {      // weather coming in: a driving bass, thunder in the drums, a choir over it
    const R = 41, P = [0, 0, 5, 3, 0, 0, 6, 4], c = P[b], root = _mNote(R, 'minor', c, 0), ev = [];
    ev.push(_mE(0, 16, 'choir', _mChord(R, 'minor', c, 1), 0.55)); ev.push(_mE(0, 16, 'pad', _mChord(R, 'minor', c, 0), 0.4));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1.7, 'bass', [root + (s % 8 === 6 ? 7 : 0)], s % 4 === 0 ? 0.9 : 0.65));
    for (const s of [0, 4, 8, 12]) ev.push(_mE(s, 1, 'kick', null, 0.85)); for (const s of [4, 12]) ev.push(_mE(s, 1, 'snare', null, 0.7));
    for (const s of [14, 15]) ev.push(_mE(s, 1, 'tim', null, 0.5)); ev.push(_mE(7, 1, 'tim', null, 0.35));
    for (let s = 1; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.2)); ev.push(_mE(2, 1, 'hiss', null, 0.5)); ev.push(_mE(10, 1, 'hiss', null, 0.4));
    for (const s of [0, 3, 6, 10]) ev.push(_mE(s, 2, 'stab', [root + 12, root + 19], 0.45));
    if (b % 4 === 3) ev.push(_mE(0, 15, 'riser', null, 0.5));
    return ev;
  } },
  forge: { bpm: 72, bars: 8, mix: { pad: 0.6, bass: 0.8, stab: 0.65, drums: 0.7, drone: 0.8 }, send: { pad: 0.3, stab: 0.1, drone: 0.2 }, bar(b) {                                // a furnace: a slow, heavy beat, steam, hammer blows
    const R = 36, P = [0, 0, 1, 0, 0, 0, 4, 1], c = P[b], root = _mNote(R, 'phrygian', c, 0), ev = [];
    ev.push(_mE(0, 16, 'drone', [R - 12, R], 0.8)); ev.push(_mE(0, 16, 'pad', _mChord(R, 'phrygian', c, 0), 0.45));
    for (const [s, k] of [[0, 0], [6, 0], [8, 0], [14, 1]]) ev.push(_mE(s, 3, 'bass', [root + k], 0.95));
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'kick', null, 0.95)); ev.push(_mE(10, 1, 'kick', null, 0.55));
    for (const s of [4, 12]) { ev.push(_mE(s, 1, 'clank', [root], 0.6)); ev.push(_mE(s, 1, 'snare', null, 0.4)); }
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'hiss', null, 0.6)); for (const s of [2, 6, 10, 14]) ev.push(_mE(s, 1, 'hat', null, 0.16));
    if (b % 2 === 0) ev.push(_mE(0, 3, 'stab', [root + 12, root + 13, root + 19], 0.5));
    if (b === 7) ev.push(_mE(0, 15, 'riser', null, 0.45));
    return ev;
  } },
  groove: { bpm: 100, bars: 8, mix: { pad: 0.6, bass: 0.9, pluck: 0.9, drums: 0.9, bell: 0.7 }, send: { pad: 0.4, pluck: 0.3, bell: 0.5 }, bar(b) {                            // anywhere else: an easy, steady beat that stays out of the way
    const R = 52, P = [0, 6, 3, 4, 0, 6, 3, 5], c = P[b], ch = _mChord(R, 'dorian', c, 0), root = _mNote(R, 'dorian', c, -1), ev = [];
    ev.push(_mE(0, 16, 'pad', ch, 0.5));
    for (const [s, k] of [[0, 0], [3, 0], [6, 12], [8, 0], [11, 7], [14, 0]]) ev.push(Object.assign(_mE(s, 2.2, 'bass', [root + k], 0.75), { w: 'triangle' }));
    const arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 12, ch[0] + 24, ch[2] + 12, ch[1] + 12, ch[0] + 12];
    for (let k = 0; k < 8; k++) ev.push(_mE(k * 2, 1.8, 'pluck', [arp[k]], 0.34));
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'kick', null, 0.7)); if (b % 2) ev.push(_mE(10, 1, 'kick', null, 0.45));
    for (const s of [4, 12]) ev.push(_mE(s, 1, 'clap', null, 0.4));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, 0.2));
    if (b >= 4) ev.push(_mE(4, 8, 'bell', [_mNote(R, 'dorian', c + 4, 2)], 0.35));
    return ev;
  } },
  drift: { bpm: 58, bars: 8, mix: { choir: 1.5, drone: 1.4, bell: 1.2, pad: 1.2 }, send: { choir: 0.9, bell: 0.9, pad: 0.7 }, bar(b) {
    const R = 48, P = [0, 3, 4, 5, 0, 3, 1, 4], c = P[b], ev = [];
    ev.push(_mE(0, 16, 'pad', _mChord(R, 'lydian', c, 0), 0.7)); ev.push(_mE(0, 16, 'choir', [_mNote(R, 'lydian', c + 4, 1)], 0.5)); ev.push(_mE(0, 16, 'drone', [_mNote(R, 'lydian', c, -2)], 0.8));
    const S = [[2, 7], [7, 9], [11, 6], [14, 8]]; for (const [s, deg] of S) if ((s + b) % 3 !== 0) ev.push(_mE(s, 6, 'bell', [_mNote(R, 'lydian', c + deg - 7, 2)], 0.4));
    return ev;
  } },
};
const _mMixDefaults = { pad: 0.9, choir: 0.9, drone: 0.8, bass: 0.9, pluck: 0.8, bell: 0.7, stab: 0.8, drums: 0.9 };

// What should be playing now: the lobby's theme in the lobby and the menus, a map's own track in a match, otherwise nothing.
const LOBBY_MUSIC = false;    // the lobby and menu theme is switched off for now (Andy: "delete it for now"); MUSIC_TRACKS.lobby is kept as it is: set this to true to bring it back
function musicWanted() {
  if (window.PVP_CUP?.song) return PVP_CUP.song;              // the podium of the Party Cup
  if (inLobby || !gameStarted) return LOBBY_MUSIC ? 'lobby' : null;
  if (/^\d+v\d+$/.test(currentModeId() || '')) return null;    // 1v1, 2v2, 3v3, 5v5, 10v10: no music while you play (it was distracting)
  return MUSIC_FOR_MAP[activeMapName] || null;
}
function _musicReverb(ctx) {
  const len = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
  const cv = ctx.createConvolver(); cv.buffer = ir; return cv;
}
function _musicSwitch(ctx, id) {
  const M = MUSIC, old = M.bus;
  if (old) { old.gain.cancelScheduledValues(ctx.currentTime); old.gain.setTargetAtTime(0, ctx.currentTime, 0.35); setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 2600); }
  M.track = id; M.bus = null; M.out = null; M.bar = 0;
  if (!id || !MUSIC_TRACKS[id]) { M.track = null; return; }
  if (!M.master || M.masterCtx !== ctx) { M.master = ctx.createGain(); M.master.gain.value = 0; M.master.connect(musicOut(ctx)); M.masterCtx = ctx; }
  const T = MUSIC_TRACKS[id], bus = ctx.createGain(), rev = _musicReverb(ctx), revGain = ctx.createGain();
  bus.gain.value = 0; bus.connect(M.master); rev.connect(revGain); revGain.gain.value = 0.55; revGain.connect(bus);
  bus.gain.setTargetAtTime(1, ctx.currentTime + 0.6, 0.8);                // fades in as the old one fades out
  const out = {};
  for (const k of Object.keys(_mMixDefaults)) {
    const g = ctx.createGain(); g.gain.value = (T.mix && T.mix[k] != null ? T.mix[k] : _mMixDefaults[k]); g.connect(bus);
    if (T.send && T.send[k]) { const s = ctx.createGain(); s.gain.value = T.send[k]; g.connect(s); s.connect(rev); }
    out[k] = g;
  }
  M.bus = bus; M.out = out; M.nextT = ctx.currentTime + 0.7;
}
const _MPART = { pad: 'pad', choir: 'choir', drone: 'drone', bass: 'bass', pluck: 'pluck', bell: 'bell', stab: 'stab', kick: 'drums', tim: 'drums', snare: 'drums', clap: 'drums', hat: 'drums', ohat: 'drums', clank: 'drums', hiss: 'drums', riser: 'drums' };
function _musicBar(ctx, id, bar, t0) {
  const T = MUSIC_TRACKS[id], step = 60 / T.bpm / 4;
  for (const e of T.bar(bar % T.bars)) {
    const f = _MV[e.i], o = MUSIC.out && MUSIC.out[_MPART[e.i]]; if (!f || !o) continue;
    f(ctx, t0 + e.s * step, o, e.n, Math.max(0.05, e.d * step), e.v == null ? 0.6 : e.v, e);
  }
}
// 🎺 DEATHMATCH MUSIC (team and free-for-all, against the clock). Two clips of Andy's from ElevenLabs, both 120 bpm and on the same beat:
//   bed     "An original instrumental #1": loops through the match, then fades away from 40 s left
//   finale  "An intense instrumental #4": comes in under the fading bed with about 31 s left and peaks as time runs out. The clip only builds for
//           18 s, so one 12 s stretch of it (24 beats, 3.06 to 15.06 s) is played twice to fill the half minute.
// Both follow the match clock (join late and you hear the right place) through the game's own sound output, so the master volume and a flashbang
// apply. A page opened as a file cannot fetch(), so there each clip is an <audio> element with the volume worked out by hand.
const DM_MUSIC = {
  bed:    { file: 'music/deathmatch-bed.mp3', gain: 0.28, loop: 30, ring: false,
            at: left => (left > 29.5 ? { pos: (30 - left % 30) % 30, level: Math.min(1, Math.sqrt((left - 29.5) / 10.5)) } : null) },
  finale: { file: 'music/deathmatch-finale.mp3', gain: 0.4, loop: 0, ring: true,
            at: left => { if (left > 31 || left <= 0.05) return null; const u = 31.5 - left; return { pos: u < 15.06 ? u : u - 12, level: 1 }; } },
};
let _dmClockLast = null, _dmStill = 0;
function deathmatchMusicOn() {
  return !!(match && match.active && !match.over && !match.tiebreaker && !inLobby && gameStarted && !matchTimeUnlimited() &&
    (match.type === 'ffa' || (match.type === 'race' && match.cfg.forcedMap !== 'base_raid')));
}
function dmLoad(ctx, C) {
  if (C.buffer || C.tag || C.loading) return;
  C.loading = true;
  fetch(C.file).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(b => ctx.decodeAudioData(b)).then(b => { C.buffer = b; })
    .catch(() => { C.tag = new Audio(C.file); C.tag.preload = 'auto'; })
    .finally(() => { C.loading = false; });
}
function dmStart(ctx, C, pos) {
  const V = { owner: match, from: pos, began: ctx.currentTime, fade: 0, level: 1, over: false };
  if (C.buffer) {
    V.src = ctx.createBufferSource(); V.src.buffer = C.buffer; if (C.loop) { V.src.loop = true; V.src.loopStart = 0; V.src.loopEnd = C.loop; }
    V.gain = ctx.createGain(); V.gain.gain.value = 0; V.src.connect(V.gain); V.gain.connect(musicOut(ctx)); V.src.onended = () => { V.over = true; }; V.src.start(0, pos);
  } else if (C.tag) {
    V.tag = C.tag; V.tag.loop = !!C.loop; V.tag.volume = 0; V.tag.currentTime = pos; V.tag.onended = () => { V.over = true; };
    V.tag.play()?.catch(() => { V.over = true; });
  } else return null;                                                                  // still loading
  return V;
}
function dmWhere(ctx, C, V) { if (V.tag) return V.tag.currentTime; const p = V.from + (ctx.currentTime - V.began); return C.loop ? p % C.loop : p; }
function dmDrop(V) { try { if (V.src) { V.src.stop(); V.gain.disconnect(); } else V.tag.pause(); } catch (e) {} }
// Called every frame from updateMusic. True while the deathmatch music has the floor (a map's own track steps aside).
function updateDeathmatchMusic(ctx, vol, dt) {
  const on = deathmatchMusicOn(), left = on ? match.timeLeft : 0;
  _dmStill = on && left === _dmClockLast ? _dmStill + dt : 0; _dmClockLast = on ? left : null;      // a clock that has stopped: the game is paused
  const running = on && vol > 0.01 && _dmStill < 0.3;
  let busy = false;
  for (const C of [DM_MUSIC.bed, DM_MUSIC.finale]) {
    if (on && vol > 0.01) dmLoad(ctx, C);
    const want = running ? C.at(left) : null;
    let V = C.voice || null;
    if (V && want && V.owner !== match) { dmDrop(V); V = null; }                      // left over from the match before
    if (want) {
      if (V && !V.over) {
        let off = dmWhere(ctx, C, V) - want.pos; if (C.loop) off -= Math.round(off / C.loop) * C.loop;
        if (Math.abs(off) > 0.4) {                                                    // the finale's repeat, or the clock and the sound have parted
          if (V.tag) V.tag.currentTime = want.pos;
          else { const old = V; old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04); setTimeout(() => dmDrop(old), 250); V = dmStart(ctx, C, want.pos); if (V) V.fade = old.fade; }
        }
      }
      if (!V) V = dmStart(ctx, C, want.pos);
      if (V) { V.fade = Math.min(1, V.fade + dt / (C.loop ? 2 : 0.15)); V.level = want.level; }
    } else if (V) {
      // The finale rings on over the result when time ran out. Anything else (a kill goal, a pause, leaving) fades quickly.
      const rang = C.ring && !inLobby && (!match || V.owner !== match || match.over || match.timeLeft <= 0.05) && dmWhere(ctx, C, V) > 17;
      V.fade -= dt / (rang ? 7 : 0.4);
      if (V.fade <= 0 || V.over) { dmDrop(V); V = null; }
    }
    C.voice = V;
    if (!V || V.over) continue;
    busy = true;
    const level = C.gain * Math.min(1.5, vol) * Math.max(0, V.fade) * V.level;
    if (V.gain) V.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
    else V.tag.volume = Math.max(0, Math.min(1, level * masterVolume() * (Date.now() < flashBlindUntil ? 0 : 1)));
  }
  return on || busy;
}
function updateMusic(dt) {
  const ctx = (typeof audioCtx !== 'undefined') ? audioCtx : null, M = MUSIC;
  if (!ctx || ctx.state !== 'running') return;
  warmSounds();                                                      // (the shots around you, fetched or made ahead of time)
  const vol = (typeof GAMEPLAY_SETTINGS !== 'undefined' && GAMEPLAY_SETTINGS.music != null) ? GAMEPLAY_SETTINGS.music : 0.5;
  const deathmatch = updateDeathmatchMusic(ctx, vol, dt);
  const want = vol > 0.01 && !deathmatch ? musicWanted() : null;
  if (M.ctx !== ctx) { M.ctx = ctx; M.bus = null; M.out = null; M.track = undefined; }
  if (want !== M.track) _musicSwitch(ctx, want);
  if (M.master) M.master.gain.setTargetAtTime(0.1 * Math.max(0, Math.min(1.5, vol)), ctx.currentTime, 0.2);   // was 0.5: music sat on top of the guns
  if (!M.track || !M.out) return;
  const T = MUSIC_TRACKS[M.track], barDur = 60 / T.bpm * 4;
  if (M.nextT < ctx.currentTime - 0.5) M.nextT = ctx.currentTime + 0.1;     // the tab was asleep: do not play the bars it missed
  while (M.nextT < ctx.currentTime + 1.4) { _musicBar(ctx, M.track, M.bar, M.nextT); M.nextT += barDur; M.bar++; }
}

// A ramp that starts up on a block rather than on the floor: the same wedge and hidden 0.25 m steps as addRamp, lifted y0 (it has no entry in MAP_RAMPS).
function _gbRampUp(name, x0, z0, ux, uz, w, y0, rise, run, color) {
  const th = Math.atan2(-uz, ux), zx = Math.sin(th), zz = Math.cos(th);
  const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(run, 0); wedge.lineTo(run, rise); wedge.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: w, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color }));
  mesh.rotation.y = th; mesh.position.set(x0 - zx * w / 2, y0, z0 - zz * w / 2); MAP_GROUPS[name].add(mesh);
  const n = Math.max(1, Math.round(rise / 0.25)), d = run / n, alongX = Math.abs(ux) > 0.5;
  for (let i = 0; i < n; i++) {
    const h = (i + 0.5) * 0.25, dist = PLAYER_RADIUS + i * d + d / 2;
    addMapBox(name, x0 + ux * dist, y0 + h / 2, z0 + uz * dist, alongX ? d : w, h, alongX ? w : d, color).visible = false;
  }
}

for (const id of GRID_MAP_IDS) _ap(id, { fog: [260, 1400], zen: 0x2a78dc, gusty: 0.04, snd: {} });   // a clear blue sky: no clouds, no weather, no sun disc

// Flat shading for every map, whatever built it. The generic arena pass that
// used to run first (addLowPolyArenaWalls / addLowPolyArenaCover over every map
// without a _BESPOKE layout) sat behind a flag that has been `true` since it was
// introduced, so none of it ever ran -- gone with its two colour tables in #69.
function flatShadeMap(group) {
  group.traverse(o => {
    if (!o.isMesh) return;
    if (o.geometry) {
      if (o.geometry.index) o.geometry = o.geometry.toNonIndexed();
      if (o.geometry.attributes?.normal) o.geometry.deleteAttribute('normal');
      o.geometry.computeVertexNormals();
    }
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(mat => {
      if (!mat || mat.isSpriteMaterial) return;
      if ('flatShading' in mat) {
        mat.flatShading = true;
        mat.needsUpdate = true;
      }
    });
  });
}

