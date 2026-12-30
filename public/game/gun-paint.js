// ══════════════════════════════════════════════════════════════════════════
// MAP SURFACES: shared deterministic textures, metre-scaled UVs and material-specific sheen.
// Preserve existing artwork/glow materials and keep Blank's concept-map finish.
const _mapMatCache = new Map();
function mapSurfaceTexture(kind) {
  const texture = surfTex('map-surface:'+kind,256,(ctx,s) => {
    const rnd = _thRng('map-surface:'+kind);
    ctx.fillStyle = '#ededed'; ctx.fillRect(0,0,s,s);
    _grain(ctx,s,rnd,{n:kind==='metal'?1800:6500,a:kind==='ice'?.035:.10,r:1});
    if (kind==='wood') {
      for (let i=0;i<130;i++) {
        const y=rnd()*s;
        ctx.strokeStyle='rgba(55,40,24,'+(.04+rnd()*.12)+')'; ctx.lineWidth=.4+rnd();
        ctx.beginPath(); ctx.moveTo(0,y);
        ctx.bezierCurveTo(s*.3,y-3,s*.7,y+3,s,y); ctx.stroke();
      }
      for (let y=0;y<s;y+=s/4) { ctx.fillStyle='rgba(35,27,20,.22)'; ctx.fillRect(0,y,s,1); }
    } else if (kind==='metal') {
      for (let i=0;i<70;i++) {
        ctx.fillStyle='rgba(40,43,46,.035)'; ctx.fillRect(rnd()*s,rnd()*s,8+rnd()*30,.5);
      }
    } else if (kind==='concrete' || kind==='stone') {
      for (let i=0;i<140;i++) {
        ctx.fillStyle='rgba(45,43,39,.08)';
        ctx.fillRect(rnd()*s,rnd()*s,1+rnd()*3,1+rnd()*3);
      }
      if (kind==='concrete') {
        ctx.fillStyle='rgba(45,43,39,.10)'; ctx.fillRect(0,0,s,1); ctx.fillRect(0,0,1,s);
      }
    }
  });
  texture.userData.mapSurface=true;
  return texture;
}
function mapSurfaceKind(mesh, name) {
  if (mesh.userData.mapSurface) return mesh.userData.mapSurface;
  const th = MAP_THEMES[name];
  if (!th || name==='blank' || name==='range') return null;
  const ground = mesh.geometry.type==='PlaneGeometry' || mesh.userData.thCls==='floor';
  // Only architecture/ground: never turn foliage, glass, signs or effects into concrete.
  if (!ground && !['wall','perimeter','deck','roof','cover'].includes(mesh.userData.thCls)) return null;
  if (name==='titanic') return ground || mesh.userData.thCls==='deck' ? 'wood' : 'metal';
  if (name==='foundry' && !ground) return 'metal';
  if (th.motif==='ice') return 'ice';
  if (['space','neon'].includes(th.motif)) return 'metal';
  if (ground && ['nature','desert','fire'].includes(th.motif)) return 'earth';
  if (['nature','desert','fire'].includes(th.motif)) return 'stone';
  return 'concrete';
}
function mapSurfaceUV(mesh) {
  // Project in world metres rather than stretching one texture across a 300 m floor.
  let geo = mesh.geometry.clone();
  if (geo.index) geo=geo.toNonIndexed();
  const pos=geo.attributes.position, uv=new Float32Array(pos.count*2);
  const a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3(), n=new THREE.Vector3();
  for (let i=0;i<pos.count;i+=3) {
    a.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(pos,i+1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(pos,i+2).applyMatrix4(mesh.matrixWorld);
    n.subVectors(b,a).cross(c.clone().sub(a));
    const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
    for (const [j,p] of [[i,a],[i+1,b],[i+2,c]]) {
      uv[j*2]=(ax>ay && ax>az?p.z:p.x)/2;
      uv[j*2+1]=(ay>=ax && ay>=az?p.z:p.y)/2;
    }
  }
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  mesh.geometry=geo;
}
function _weatherGeometry(geo) {
  if (!geo || geo.attributes.color || !geo.attributes.position) return;
  const pos = geo.attributes.position, n = pos.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    // Deterministic hash of the vertex position -> a small brightness offset.
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
    const v = 1 + ((h - Math.floor(h)) - 0.5) * 0.17;   // +-8.5% brightness
    col[i*3] = col[i*3+1] = col[i*3+2] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
function weatherMapGroup(group) {
  if (!group || group._weathered || group._gridConcept) return;
  group._weathered = true;
  group.updateMatrixWorld(true);
  const name=Object.keys(MAP_GROUPS).find(n => MAP_GROUPS[n]===group);
  group.traverse(o => {
    if (!o.isMesh || !o.material || !o.geometry) return;
    const m = o.material;
    if (['wall','perimeter','deck','roof','cover'].includes(o.userData.thCls) && !m.transparent) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
    if (m.type !== 'MeshLambertMaterial' || m.transparent || m.emissive?.getHex()) return;
    _weatherGeometry(o.geometry);
    const isGround = o.geometry.type === 'PlaneGeometry';
    const kind = !m.map && o.visible ? mapSurfaceKind(o,name) : null;
    if (kind) mapSurfaceUV(o);
    const key = m.uuid + (isGround ? '|g' : '|w') + '|' + (kind || 'plain');
    let weathered = _mapMatCache.get(key);
    if (!weathered) {
      weathered = new THREE.MeshPhongMaterial({
        color: m.color.getHex(),
        map: m.map || (kind ? mapSurfaceTexture(kind) : null),
        bumpMap: kind ? mapSurfaceTexture(kind) : null,
        bumpScale: kind==='stone' ? .075 : kind==='concrete' ? .025 : .015,
        shininess: kind==='metal' ? 48 : kind==='ice' ? 65 : kind==='stone' ? 34 : kind ? 7 : isGround ? 26 : 12,
        specular: kind==='metal' ? 0x737980 : kind==='ice' ? 0x89949c : kind==='stone' ? 0x555d62 : kind ? 0x242424 : isGround ? 0x55585c : 0x2e3033,
        vertexColors: true,
        flatShading: true,
        side: m.side,
      });
      _mapMatCache.set(key, weathered);
    }
    o.material = weathered;
  });
}

// ═══ 🎲 MOVING PARTS OF A MAP ═══
// The player and every bot behind one set of handles (hurt, heal, push, lift, root, slow), for a map that does something to whoever is on it:
// the jump ramps of Crossshift S2, and the gimmicks of the old maps (old-map-dressing.js).
// What the kill feed says when a map gets somebody:
const GIM_LABELS = {
  rocket: 'was caught in the rocket exhaust', singularity: 'was pulled into a singularity', coal: 'got coal in their stocking', bomb: 'was caught in the air raid',
  shell: 'was caught in a searchlight', mine: 'stepped on a mine', volt_backfire: 'was struck by their own lightning', shockwave: 'was caught by a stage shockwave',
  meteor: 'was struck by a meteor',
};
var _gimSlowState = { map: null, v: 1 }, _gimRollState = { map: null, v: 0 }, _gimBoostUntil = 0;
function _gimSlowNow() { return (_gimSlowState.map === activeMapName ? _gimSlowState.v : 1) * (Date.now() < _gimBoostUntil ? 1.4 : 1); }
function _gimRollNow() { return _gimRollState.map === activeMapName ? _gimRollState.v : 0; }

// many flat boxes, one draw call: paint, stripes, marks. parts = [[w, h, d, x, y, z], ...]
function _lkFlat(g, parts, mat) {
  const geos = parts.map(([w, h, d, x, y, z]) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); return b.toNonIndexed(); });
  let n = 0; for (const b of geos) n += b.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let at = 0;
  for (const b of geos) { pos.set(b.attributes.position.array, at * 3); nor.set(b.attributes.normal.array, at * 3); at += b.attributes.position.count; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const m = new THREE.Mesh(geo, mat); g.add(m); return m;
}

function resetMapStructures(name) {
  for (const d of mapDestructibles) if (d.mapName===name && d.structureKind) {
    d.hp=d.maxHp; d.mesh.visible=true; d.cracks.material.opacity=d.structureKind==='wall'?.18:0; applyStructureStage(d);
    for (const c of d.colliderRefs) if (!wallColliders.includes(c)) wallColliders.push(c);
  }
}

// ── 💡 Light glow ───────────────────────────────────────────────────────────────────────────────────────
// Lamps, lit windows, neon strips and signs were flat bright boxes: nothing in the picture said they were light.
// Every map now gets a glow pass the first time it is played (after its dressing, so the themed windows and signs
// are in): each lit surface gets a soft additive halo, drawn as one batch of sprites per map, and the brightest
// pockets get a real point light so the walls and floor around them pick up the colour. Existing point lights are
// brightened instead of added to. Nothing here has a collider and nothing changes what you can see through.
var _glowTex = null;
function _glowSpriteTex() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}
var GLOW_MAX_POINTS = 1800;
var GLOW_LIGHT_BOOST = 1.9;
function buildMapGlow(name) {
  const g = MAP_GROUPS[name];
  if (!g || g._glowBuilt) return;
  g._glowBuilt = true;
  const P = [], C = [], S = [];
  const lum = (r, gg, b) => Math.max(r, gg, b);
  const push = (x, y, z, r, gg, b, size) => { P.push(x, y, z); C.push(r, gg, b); S.push(size); };
  const tmp = new THREE.Vector3(), col = new THREE.Color();
  g.updateMatrixWorld(true);
  g.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.material || o.userData.mapGlow) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.side === THREE.BackSide || (m.transparent && m.opacity < 0.85)) return;
    const geo = o.geometry;
    // 1. a batch of lit boxes (themed windows, strips, lamps): one halo per box, long strips get a few along them
    if (o.userData.themeDecor && m.isMeshBasicMaterial && m.vertexColors && geo.attributes.position && geo.attributes.color) {
      const A = geo.attributes.position, K = geo.attributes.color;
      for (let i = 0; i + 35 < A.count; i += 36) {
        const r = K.getX(i), gg = K.getY(i), b = K.getZ(i);
        if (lum(r, gg, b) < 0.55) continue;                          // a dark pane, not a light
        let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        for (let k = 0; k < 36; k++) {
          tmp.set(A.getX(i + k), A.getY(i + k), A.getZ(i + k)).applyMatrix4(o.matrixWorld);
          x0 = Math.min(x0, tmp.x); y0 = Math.min(y0, tmp.y); z0 = Math.min(z0, tmp.z);
          x1 = Math.max(x1, tmp.x); y1 = Math.max(y1, tmp.y); z1 = Math.max(z1, tmp.z);
        }
        const d = [x1 - x0, y1 - y0, z1 - z0], span = Math.max(d[0], d[1], d[2]);
        if (span < 0.12 || span > 40) continue;
        const sorted = d.slice().sort((p, q) => q - p), face = Math.max(sorted[1], 0.3);
        const size = Math.max(0.9, Math.min(5, face * 2.4 + 0.6));
        const axis = d[0] === span ? 0 : d[1] === span ? 1 : 2;
        const n = Math.max(1, Math.min(6, Math.ceil(span / Math.max(face * 2, 1.5))));
        const lo = [x0, y0, z0], hi = [x1, y1, z1];
        for (let q = 0; q < n; q++) {
          const t = n === 1 ? 0.5 : (q + 0.5) / n, p = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
          p[axis] = lo[axis] + (hi[axis] - lo[axis]) * t;
          push(p[0], p[1], p[2], r, gg, b, size);
        }
      }
      return;
    }
    // 2. a single light object: an unlit-material lamp or lantern, a sign (which names its own colour), an emissive part
    let r, gg, b;
    if (o.userData.glowColor != null) { col.setHex(o.userData.glowColor); r = col.r; gg = col.g; b = col.b; }
    else if (m.isMeshBasicMaterial && !m.map && m.color && !m.vertexColors) { r = m.color.r; gg = m.color.g; b = m.color.b; }
    else if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0 && !m.map) { r = m.emissive.r; gg = m.emissive.g; b = m.emissive.b; }
    else return;
    if (lum(r, gg, b) < 0.55) return;
    geo.computeBoundingBox();
    const bb = geo.boundingBox; if (!bb) return;
    const dim = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
    const world = dim * Math.max(o.scale.x, o.scale.y, o.scale.z);
    if (world < 0.08 || world > 6) return;                           // a speck, or a sky dome / floor / wall: not a lamp
    bb.getCenter(tmp); tmp.applyMatrix4(o.matrixWorld);
    push(tmp.x, tmp.y, tmp.z, r, gg, b, Math.max(1.0, Math.min(5, world * 3.0 + 0.5)));
  });
  const total = S.length;
  g.userData.glowPoints = Math.min(total, GLOW_MAX_POINTS);
  if (!total) return;
  // keep the brightest and biggest if a map is very busy
  let order = S.map((_, i) => i);
  if (total > GLOW_MAX_POINTS) {
    order.sort((a, c) => (S[c] * lum(C[c * 3], C[c * 3 + 1], C[c * 3 + 2])) - (S[a] * lum(C[a * 3], C[a * 3 + 1], C[a * 3 + 2])));
    order = order.slice(0, GLOW_MAX_POINTS);
  }
  const pos = new Float32Array(order.length * 3), cols = new Float32Array(order.length * 3), sizes = new Float32Array(order.length);
  order.forEach((i, k) => {
    pos[k * 3] = P[i * 3]; pos[k * 3 + 1] = P[i * 3 + 1]; pos[k * 3 + 2] = P[i * 3 + 2];
    cols[k * 3] = C[i * 3]; cols[k * 3 + 1] = C[i * 3 + 1]; cols[k * 3 + 2] = C[i * 3 + 2];
    sizes[k] = S[i];
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  const uniforms = { map: { value: _glowSpriteTex() }, uScale: { value: 600 }, uGain: { value: 0.85 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float uScale;' +
      'void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(size * uScale / max(0.5, -mv.z), 2.0, 260.0); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform sampler2D map; uniform float uGain; varying vec3 vC;' +
      'void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(vC * uGain, a); }',
  });
  // the sprite is sized in metres: pixels = metres * (half the screen height / tan(half the field of view)) / distance
  mat.onBeforeRender = (renderer, scene, cam) => { uniforms.uScale.value = renderer.domElement.height * 0.5 / Math.tan((cam.fov || 75) * Math.PI / 360); };
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.renderOrder = 5; pts.userData.mapGlow = true;
  g.add(pts);
  // light: brighten what is there, or add up to four where the lit surfaces are densest
  const lights = [];
  g.traverse(o => { if (o.isPointLight) lights.push(o); });
  for (const L of lights) if (!L.userData._glowBoosted) { L.userData._glowBoosted = true; L.intensity *= GLOW_LIGHT_BOOST; L.distance = L.distance ? L.distance * 1.3 : L.distance; }
  if (lights.length < 4) {
    const cell = 22, bins = new Map();
    order.forEach((i, k) => {
      const key = Math.floor(P[i * 3] / cell) + ',' + Math.floor(P[i * 3 + 2] / cell);
      const w = S[i] * lum(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]);
      let bn = bins.get(key); if (!bn) bins.set(key, bn = { w: 0, x: 0, y: 0, z: 0, r: 0, g: 0, b: 0 });
      bn.w += w; bn.x += P[i * 3] * w; bn.y += P[i * 3 + 1] * w; bn.z += P[i * 3 + 2] * w;
      bn.r += C[i * 3] * w; bn.g += C[i * 3 + 1] * w; bn.b += C[i * 3 + 2] * w;
    });
    const best = [...bins.values()].sort((a, c) => c.w - a.w).slice(0, 4 - lights.length);
    for (const bn of best) {
      if (bn.w < 6) continue;
      col.setRGB(bn.r / bn.w, bn.g / bn.w, bn.b / bn.w);
      const L = new THREE.PointLight(col.getHex(), 2.0, 26, 1.5);
      L.position.set(bn.x / bn.w, Math.max(3, Math.min(8, bn.y / bn.w)), bn.z / bn.w);
      L.userData._glowBoosted = true;
      g.add(L);
    }
  }
}

camera.add(_vmKey); camera.add(_vmFill);
scene.add(camera);   // lights parented to the camera only render if it is in the scene
// Every gun that was ever held hangs here, hidden: a hundred of them are five thousand parts. Where those are only matters once they show.
camera.updateMatrixWorld = function (force) {
  const all = this.children; this.children = all.filter(o => o.visible);
  try { THREE.PerspectiveCamera.prototype.updateMatrixWorld.call(this, force); } finally { this.children = all; }
};

// ── 💥 Muzzle blast ────────────────────────────────────────────────────────
// Brief, violently bright, throws light on what is in front of you, and leaves smoke behind. One pooled light and a ring of puffs, so a minigun allocates nothing.
// (The light is there from the start: one light more, and every material in sight has to be made ready for it again. That once stopped the first shot of a match for a third of a second.)
const _muzzleLight = new THREE.PointLight(0xffcc66, 0, 14, 2);
scene.add(_muzzleLight);
const _smokePool = [];
let _smokeIdx = 0;
// 💨 One soft texture for every puff: three offset blobs that fade to nothing at the edge, so it is lopsided and does not look like a ball.
const _getPuffTexture = gpOnce(() => gpPicture(64, 64, x => {
  for (const [cx, cy, r, a] of [[32, 32, 30, 0.85], [24, 27, 20, 0.50], [41, 38, 17, 0.45]]) {
    gpSpotOn(x, 64, cx, cy, 0, r, [[0, 'rgba(255,255,255,' + a + ')'], [0.55, 'rgba(255,255,255,' + (a * 0.35) + ')'], [1, 'rgba(255,255,255,0)']]);
  }
}));
function _getSmokePuff() {
  // Pool is bigger than it was because each puff now lives longer; at a
  // minigun's fire rate the old ten were being stolen back mid-fade.
  if (_smokePool.length < 24) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: _getPuffTexture(), color: 0x9a9a9a,
      transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; scene.add(m); _smokePool.push(m);
    return m;
  }
  const m = _smokePool[_smokeIdx % _smokePool.length]; _smokeIdx++;
  return m;
}
// What a gun throws out on every shot. Revolvers are left out on purpose: their brass stays in the cylinder until it is swung out in the reload.
const EJECT_ON_FIRE = {
  vanguard:'case', sentinel:'case', enforcer:'case', warden:'case', longbow:'case', spectre:'case', guardian:'case', sidewinder:'case', phantom:'case', breach:'shell',
  raptor:'case', bulldog:'case', tempest:'case',
  sg8:'shell', shorty:'shell',
  ak20:'case', xm7:'case', burst:'case', vector:'case', mp40:'case', p90:'case',
  p90_spec:'case', hkmp7:'case', machine_pistol:'case', smart_smg:'case', twin_ar:'case',
  lancer:'case', flechette:'case', burst_cannon:'case', srx:'case', lever:'case',
  m1_garand:'case', amr:'case', barrett:'case', mauser:'case', rpd:'case', mg42:'case',
  minigun:'case', gau19:'case', m134:'case', mk44:'case',
  pistol:'case', hand_cannon:'case', desert_eagle:'case', m1911:'case', glock18:'case',
  five_seven:'case', switchblade_gun:'case', nail_gun:'nail', pulse_needle:'nail',
};
// A gun with a cylinder or a drum turns it one chamber a shot.
function indexCylinder(model) {
  const m = model && model._parts && model._parts.main;
  if (!m || !m._chambers) return;
  m._spinTo = (m._spinTo || 0) + (Math.PI * 2) / m._chambers;
}
function updateCylinders(dt) {
  const model = weaponModels[currentWeaponIdx];
  const m = model && model._parts && model._parts.main;
  if (!m || !m._chambers) return;
  const to = m._spinTo || 0;
  m._spin = (m._spin || 0) + (to - (m._spin || 0)) * Math.min(1, dt * 14);
  // Reloads and inspections both own the assembly pose for the entire frame.
  if (!reloading && !model._inspectMode) m.rotation.z = m._spin;
}

function ejectFiredCase(model) {
  if (model?._ironMaiden) return;   // the chamber press ejects its own illuminated hull
  const id = WEAPONS[currentWeaponIdx]?.id;
  const k = EJECT_ON_FIRE[id] && (model?._caseLight ? 'light' : EJECT_ON_FIRE[id]);
  if (!k || !model || !model._anchors) return;
  // A minigun at 32 ms a round would bury the screen in brass.
  if (_rProps.length > 26) return;
  try { spawnReloadProp(model, k, 'eject', 'breech', { life: 0.70, eject: true }); } catch (e) {}
}

// ── 💥 Muzzle blast styles ──────────────────────────────────────────────────
// len, wid: the shape of the flash · sparks, spd, cone, spark: how many embers, how fast, how wide, how big · ring: the size of the shock ring
// puffs, smoke: how many puffs, how thick · light: how bright. It is all short and out of the middle: the view has to stay clear of the target.
const MUZZLE_STYLES = {
  // (Turned up on purpose: bigger, longer jets, twice the sparks, a shock ring on every loud gun and a much brighter light. The smoke is left alone so the view still clears.)
  rifle:   { len: 1.75, wid: 1.30, sparks: 8,  spd: 6.5, cone: 0.24, spark: 0.026, ring: 0.40, puffs: 1, smoke: 1.0, light: 1.80 },
  rapid:   { len: 1.45, wid: 1.15, sparks: 3,  spd: 5.5, cone: 0.32, spark: 0.021, ring: 0.28, puffs: 1, smoke: 0.8, light: 1.55 },
  pistol:  { len: 1.25, wid: 1.55, sparks: 6,  spd: 5.5, cone: 0.38, spark: 0.024, ring: 0.36, puffs: 1, smoke: 0.8, light: 1.65 },
  shotgun: { len: 1.40, wid: 2.40, sparks: 16, spd: 7.0, cone: 0.56, spark: 0.029, ring: 0.62, puffs: 2, smoke: 1.4, light: 2.10 },
  heavy:   { len: 2.25, wid: 1.70, sparks: 14, spd: 9.5, cone: 0.18, spark: 0.034, ring: 0.90, puffs: 2, smoke: 1.7, light: 2.50 },
  energy:  { len: 1.45, wid: 1.35, sparks: 6,  spd: 4.5, cone: 0.50, spark: 0.021, ring: 0.48, puffs: 0, smoke: 0,   light: 2.00, energy: true },
  gatling: { len: 3.60, wid: 2.60, sparks: 7,  spd: 12,  cone: 0.30, spark: 0.032, ring: 0,    puffs: 1, smoke: 0.9, light: 3.40, last: 80 },      // one stream of fire: each flash is still there when the next one comes
  air:     { len: 1.00, wid: 1.00, sparks: 0,  spd: 0,   cone: 0,    spark: 0,     ring: 0,    puffs: 2, smoke: 1.3, light: 0 },         // pressed air: a white puff
  quiet:   { len: 0.95, wid: 1.05, sparks: 0,  spd: 0,   cone: 0,    spark: 0,     ring: 0,    puffs: 1, smoke: 0.5, light: 0.75 },   // (a suppressed gun still throws no sparks and no ring: bigger, but quiet)
};
function muzzleStyleFor(w) {
  if (!w) return MUZZLE_STYLES.rifle;
  const id = String(w.baseId || w.id || ''), type = String(w.type || '').toLowerCase();
  let kind = '';
  try { kind = weaponAudioProfile(id, w).kind || ''; } catch (e) {}
  if (w.silentShots || /silent|suppress/.test(type)) return MUZZLE_STYLES.quiet;
  if (/^(throwing_|cream_pie|traffic_cone|slingshot|dart_gun|boomerang|sticker)/.test(id)) return MUZZLE_STYLES.quiet;   // thrown or flung: no powder
  if (/^(minigun|chain_gun|mg42)$/.test(id)) return MUZZLE_STYLES.gatling;
  if (id === 'paintball') return MUZZLE_STYLES.air;
  if (id === 'taser') return MUZZLE_STYLES.energy;
  if (id === 'flamethrower') return MUZZLE_STYLES.rapid;                                                              // (a stream, not a bang)
  if (/shotgun/.test(type) || (w.pellets || 1) >= 4) return MUZZLE_STYLES.shotgun;
  if (/^(railgun|coilgun|barrett|amr|srx)/.test(id)) return MUZZLE_STYLES.heavy;        // (a railgun sounds like energy, and fires like artillery)
  if (kind === 'energy' || kind === 'energy_beam' || kind === 'gravity_sphere' || kind === 'arc' || kind === 'freeze' || kind === 'pop') return MUZZLE_STYLES.energy;
  if (/sniper|marksman|anti-materiel|cannon|railgun/.test(type) || kind === 'crack' || kind === 'boom' || (w.damage || 0) >= 90) return MUZZLE_STYLES.heavy;
  if (w.auto && (w.fireRate || 999) <= 75) return MUZZLE_STYLES.rapid;                    // 13+ rounds a second: an SMG, a minigun
  if (/pistol|revolver|secondary/.test(type) || w.slot === 'secondary' || kind === 'pistol') return MUZZLE_STYLES.pistol;
  return MUZZLE_STYLES.rifle;
}
// Sparks and rings are pooled sprites, moved by one shared updater: an automatic gun fires twenty a second.
const _getSparkTexture = gpOnce(() => gpSpot(32, 0, 15, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.85)'], [0.6, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]));
const _getRingTexture = gpOnce(() => gpSpot(64, 18, 31, [[0, 'rgba(255,255,255,0)'], [0.55, 'rgba(255,255,255,0.9)'], [0.8, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]));
const _muzzleFx = [];                  // live sparks and rings: { sprite, kind, age, life, v: Vector3, size0, size1, op }
const _sparkPool = [], _ringPool = [];
function _fxSprite(pool, max, tex) {
  if (pool.length < max) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffd890, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false; scene.add(m); pool.push(m);
    return m;
  }
  let oldest = pool[0];                   // all busy: take the one that has been going longest
  for (const m of pool) if (!m.visible) return m;
  for (const m of pool) if ((m.userData.fxAge || 0) > (oldest.userData.fxAge || 0)) oldest = m;
  const i = _muzzleFx.findIndex(f => f.sprite === oldest);
  if (i >= 0) _muzzleFx.splice(i, 1);
  return oldest;
}
function spawnMuzzleSparks(world, fwd, st, tint, scale) {
  const n = Math.round(st.sparks * (hyperrealisticOn() ? 1.6 : 1) * Math.min(1.3, 0.8 + scale * 0.25));
  for (let i = 0; i < n; i++) {
    const sp = _fxSprite(_sparkPool, 48, _getSparkTexture());
    const v = fwd.clone();
    v.x += (Math.random() - 0.5) * st.cone * 2; v.y += (Math.random() - 0.3) * st.cone * 1.6; v.z += (Math.random() - 0.5) * st.cone * 2;
    v.normalize().multiplyScalar(st.spd * (0.55 + Math.random() * 0.9));
    sp.visible = true; sp.position.copy(world).addScaledVector(fwd, 0.03);
    sp.material.color.setHex(st.energy ? tint : (Math.random() < 0.35 ? 0xfff2c0 : 0xffb050));
    const size = st.spark * (0.7 + Math.random() * 0.7);
    sp.scale.setScalar(size); sp.material.opacity = 1; sp.userData.fxAge = 0;
    _muzzleFx.push({ sprite: sp, kind: 'spark', age: 0, life: 0.10 + Math.random() * 0.12, v, size0: size, size1: size * 0.3, op: 1 });
  }
}
function spawnMuzzleRing(world, fwd, st, tint) {
  if (!st.ring) return;
  const sp = _fxSprite(_ringPool, 8, _getRingTexture());
  sp.visible = true; sp.position.copy(world).addScaledVector(fwd, 0.05);
  sp.material.color.setHex(st.energy ? tint : 0xffe6c0);
  sp.scale.setScalar(0.04); sp.material.opacity = 0.55; sp.userData.fxAge = 0;
  _muzzleFx.push({ sprite: sp, kind: 'ring', age: 0, life: 0.085, v: fwd.clone().multiplyScalar(1.2), size0: 0.04, size1: st.ring, op: 0.55 });
}
// Something electric strikes: the taser, a bolt of a storm (arcs.js).
function spawnElectricDischarge(at, tint, size=.55) { window.PVP_ARCS?.zap(at, size * 1.15, tint); }
function updateMuzzleFx(dt) {
  for (let i = _muzzleFx.length - 1; i >= 0; i--) {
    const f = _muzzleFx[i];
    f.age += dt; f.sprite.userData.fxAge = f.age;
    const t = f.age / f.life;
    if (t >= 1) { f.sprite.visible = false; f.sprite.material.opacity = 0; _muzzleFx.splice(i, 1); continue; }
    if (f.kind === 'spark') {
      f.v.y -= 7 * dt;                                     // they fall as they go
      f.sprite.position.addScaledVector(f.v, dt);
      f.sprite.scale.setScalar(f.size0 + (f.size1 - f.size0) * t);
      f.sprite.material.opacity = f.op * (1 - t) * (1 - t);
    } else {
      f.sprite.position.addScaledVector(f.v, dt);
      const e = 1 - (1 - t) * (1 - t);                     // a front: fast at first, then it stops
      f.sprite.scale.setScalar(f.size0 + (f.size1 - f.size0) * e);
      f.sprite.material.opacity = f.kind === 'burst' ? f.op * Math.min(1, (1 - t) * 2.2) : f.op * (1 - t) * (1 - t);   // (a burst stays solid for half its life)
    }
  }
}
function triggerMuzzleBlast(model, opts = {}) {
  if (!model || !model._flash) return;
  ejectFiredCase(model);
  indexCylinder(model);
  const CFX = window.PVP_COMBAT_FX;                                   // the player's own muzzle-flash settings (combat-visuals.js): 0 = no flash at all
  if (CFX && CFX.muzzle <= 0) return;
  const flash = model._shotPose?.() || model._flash;
  model._steamShot?.();
  const st = muzzleStyleFor(opts.weapon);
  const tint = opts.color || (flash.material && flash.material.color ? flash.material.color.getHex() : 0xffcc66);
  // No two shots look alike: random roll and a size jitter.
  const s0 = (opts.scale || 1) * (flash._bolts ? .62 : .9) * hyperrealismFactor('muzzle') * (1.12 + Math.random() * 0.46) * 1.3 * (CFX ? CFX.muzzle : 1);   // steadier, harder: less size lottery (and 30% bigger: turned up on purpose)
  flash.visible = true; flash._another?.();
  if (st.energy || opts.weapon && /^(energy|energy_beam|gravity_sphere|spark|slug|ice|void|phase)$/.test(projectileKind(opts.weapon.baseId || opts.weapon.id))) flash._charge?.(opts.weapon?.bulletColor || 0x9fdcff);
  flash.rotation.z = Math.random() * Math.PI * 2;
  flash.scale.set(s0 * st.wid, s0 * st.wid, s0 * st.len);

  const world = new THREE.Vector3(); flash.getWorldPosition(world);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const light = _muzzleLight;
  light.color.setHex(tint);
  light.position.copy(world);

  // Sparks thrown forward and (on the loud guns) the blast front racing out ahead of the muzzle.
  try { if (!CFX || CFX.quality !== 'low') spawnMuzzleSparks(world, fwd, st, tint, opts.scale || 1); if (!CFX || CFX.quality === 'high') spawnMuzzleRing(world, fwd, st, tint); } catch (e) {}

  const dur = opts.duration || st.last || 55;   // a spike: 35-65 ms so it reads as a flash, not a glow
  const start = performance.now();
  const step = () => {
    const t = (performance.now() - start) / dur;
    if (t >= 1) {
      flash.visible = false; flash.scale.setScalar(1);
      light.intensity = 0;
      light.color.setHex(tint);
    } else {
      // A blast is a spike: full size almost at once, then gone. The old curve
      // grew the flash to triple size across the whole 95 ms, which is a bubble
      // inflating on the end of the barrel rather than a shot going off.
      const k = t < 0.10 ? t / 0.10 : 1 - (t - 0.10) / 0.90;
      const f = s0 * (0.32 + 1.08 * k);
      flash.scale.set(f * st.wid, f * st.wid, f * st.len);
      // The light leads white-hot and settles to the gun's own colour.
      if (t < 0.22) light.color.setHex(0xfff4dc); else if (t < 0.40) light.color.setHex(tint);
      light.intensity = 16 * s0 * st.light * (1 - t) * (1 - t) * (1 - t) * (1 - t);
      requestAnimationFrame(step);
    }
  };
  requestAnimationFrame(step);

  // Smoke outlives the flash: it keeps expanding and drifting as it thins. A dense quick puff at the crown and, from
  // the big guns, a second larger and slower one behind it (and lower in opacity, so it never fills the view).
  const smokeScale = opts.scale || 1;
  const runPuff = (puff, o) => {
    puff.visible = true;
    puff.position.copy(world).addScaledVector(fwd, o.start);
    puff.scale.setScalar(0.02);
    puff.material.opacity = o.op;
    puff.material.rotation = Math.random() * Math.PI * 2;   // no two puffs the same way up
    puff.material.color.setHex(o.color);
    const sStart = performance.now(), sDur = o.dur;
    const spin = (Math.random() * 2 - 1) * 0.9;
    const smoke = () => {
      const t = (performance.now() - sStart) / sDur;
      if (t >= 1) { puff.visible = false; puff.material.opacity = 0; puff.material.color.setHex(0x9a9a9a); return; }
      // Gas leaves the bore fast and the air stops it almost at once, so the
      // puff grows quickly and then barely at all, and its drift decays to
      // nothing instead of continuing at a constant speed. Once it has slowed it
      // starts to rise, because it is hotter than the air around it. The old
      // version grew and travelled at a fixed rate for its whole life, which is
      // a ball being pushed along a rail.
      const e = Math.sqrt(t);
      puff.scale.setScalar((0.03 + e * o.grow) * smokeScale);
      puff.position.addScaledVector(fwd, o.drift * (1 - t) * (1 - t));
      puff.position.y += o.rise * t;
      puff.material.rotation += spin * 0.016;
      puff.material.opacity = o.op * (1 - t) * (1 - t) * (1 + t * 0.6);
      requestAnimationFrame(smoke);
    };
    requestAnimationFrame(smoke);
  };
  if (CFX && CFX.quality === 'low') return;                           // (low quality: the flash and its light, no smoke)
  if (st.puffs >= 1) runPuff(_getSmokePuff(), { start: 0.05, op: 0.42 * Math.min(1.3, st.smoke), dur: st === MUZZLE_STYLES.air ? 300 : 520, grow: 0.26 * st.smoke, drift: 0.011, rise: 0.0018, color: st === MUZZLE_STYLES.air ? 0xe8f0f6 : 0x9a9a9a });
  if (st.puffs >= 2 && !(CFX && CFX.quality === 'medium')) runPuff(_getSmokePuff(), { start: 0.16, op: 0.24, dur: 760, grow: 0.34 * st.smoke, drift: 0.006, rise: 0.0026, color: 0x7c7c7c });
}
// ═══ 🔫 THE GUNS ════════════════════════════════════════════════════════════════════════════════════════════════
// How one is drawn, and the parts they share: gun-parts.js.

// ── Everyday-object skins ───────────────────────────────────────────────────
function _skM(c, sh = 90, sp = 0xffffff) { return gpPaint(c, sh, sp); }

// 🟩 The hacker look, for every Hacker skin. The black takes no light, so it reads as a hole; the shape is its green outlines and a few lit details.
function _hackKit(pal = {}) {                                              // (a palette: X!@&!@ is the same void with red in it)
  const main = pal.main ?? 0x2dff6a, dim = pal.dim ?? 0x14a043, faint = pal.faint ?? 0x0b6a2a;
  const mat = c => gpGlow(c), lin = c => new THREE.LineBasicMaterial({ color: c });
  const kit = { black: mat(0x000000), green: mat(main), dim: mat(dim), faint: mat(faint), edge: lin(main), edgeDim: lin(dim) };
  kit.outline = (host, mesh, angle = 30, lm = kit.edge) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, angle), lm); e.position.copy(mesh.position); e.rotation.copy(mesh.rotation); e.userData.noSmooth = true; host.add(e); return e; };
  return kit;
}
// The lines a part is outlined with. Round parts have no sharp edges, so a cylinder gets six lines and two rings, a sphere its rings and meridians.
// Anything else gets the edges that turn more than 35 degrees (null = do that).
function _hackLines(geo) {
  const P = geo.parameters || {}, v = [];
  const ring = (r, y, n = 16) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; v.push(r * Math.cos(a), y, r * Math.sin(a), r * Math.cos(b), y, r * Math.sin(b)); } };
  if (geo.type === 'CylinderGeometry' || geo.type === 'ConeGeometry') {
    const cone = geo.type === 'ConeGeometry', rt = cone ? 0 : P.radiusTop, rb = cone ? P.radius : P.radiusBottom, h = P.height;
    if (rt > 0) ring(rt, h / 2); if (rb > 0) ring(rb, -h / 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; v.push(rt * Math.cos(a), h / 2, rt * Math.sin(a), rb * Math.cos(a), -h / 2, rb * Math.sin(a)); }
  } else if (geo.type === 'SphereGeometry') {
    const r = P.radius;
    for (const f of [-0.55, 0, 0.55]) ring(r * Math.sqrt(1 - f * f), r * f, 20);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI, ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i < 20; i++) { const s = i / 20 * Math.PI * 2, t = (i + 1) / 20 * Math.PI * 2; v.push(r * Math.cos(s) * ca, r * Math.sin(s), r * Math.cos(s) * sa, r * Math.cos(t) * ca, r * Math.sin(t), r * Math.cos(t) * sa); } }
  } else return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
}

// 🔥 A small golden phoenix rises out of whoever is taken out by an AK-20 in PHOENIX REIGN. Everyone who can see the kill sees it; it fades in under a second.
const _phoenixTexture = gpOnce(() => gpPicture(128, 128, x => {
  const grad = x.createLinearGradient(0, 128, 0, 0); grad.addColorStop(0, '#ff3a2a'); grad.addColorStop(0.5, '#ffb62e'); grad.addColorStop(1, '#fff0a8');
  x.fillStyle = grad; x.shadowColor = '#ffb62e'; x.shadowBlur = 10;
  x.beginPath();                                                       // wings up, head high, a fan of tail feathers below
  x.moveTo(64, 14); x.lineTo(72, 34); x.lineTo(94, 12); x.lineTo(88, 44); x.lineTo(120, 40); x.lineTo(92, 62); x.lineTo(100, 78); x.lineTo(76, 74);
  x.lineTo(84, 118); x.lineTo(64, 96); x.lineTo(44, 118); x.lineTo(52, 74); x.lineTo(28, 78); x.lineTo(36, 62); x.lineTo(8, 40); x.lineTo(40, 44); x.lineTo(34, 12); x.lineTo(56, 34);
  x.closePath(); x.fill();
}));
function phoenixKillFlare(targetId, killerId) {
  const skin = killerId === myId ? (equippedModelSkins && equippedModelSkins.ak20) : (players[killerId] && players[killerId].weaponSkin);
  if (skin !== 'ak20_phoenix_reign') return;
  const mesh = remoteMeshes[targetId];
  const at = mesh ? mesh.position.clone() : (targetId === myId ? camera.position.clone().setY(0) : null);
  if (!at) return;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _phoenixTexture(), transparent: true, opacity: 0, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, color: 0xffffff }));
  sp.position.copy(at).y += 1.1; sp.scale.set(1.25, 1.25, 1); scene.add(sp);
  const t0 = performance.now(), life = 900;
  const step = () => {
    const k = (performance.now() - t0) / life;
    if (k >= 1) { scene.remove(sp); sp.material.dispose(); return; }
    sp.position.y = at.y + 1.1 + k * 1.5; sp.scale.setScalar(1.25 + k * 0.6); sp.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.7;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function spawnOrbitalBeam(pos) {
  // 🛰️ Where the grenade lands: a beam from the sky for 0.2 s and a targeting circle. Only for show; the damage is the launcher's own.
  const epoch = matchEpoch, t0 = performance.now();
  const add = gpLight(0xff7a1a, 0.9, { side: THREE.DoubleSide });
  const white = gpLight(0xfff0d0, 1, { side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 80, 16, 1, true), add); beam.position.set(pos.x, pos.y + 40, pos.z);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 80, 10, 1, true), white); core.position.copy(beam.position);
  const holo = new THREE.Group(); holo.position.set(pos.x, Math.max(0.06, pos.y - 0.4), pos.z);
  const holoM = gpLight(0xff8a2a, 0.85, { side: THREE.DoubleSide });
  for (const [a, b] of [[2.6, 2.75], [1.4, 1.48], [0.5, 0.58]]) gpMesh(holo, new THREE.RingGeometry(a, b, 48, 1), holoM, 0, 0, 0, -Math.PI / 2);
  for (let i = 0; i < 4; i++) gpMesh(holo, new THREE.PlaneGeometry(0.07, 1.9), holoM, 0, 0, 0, -Math.PI / 2, 0, i * Math.PI / 2).scale.set(1, 1, 1);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, tk = new THREE.Mesh(new THREE.PlaneGeometry(0.09, i % 4 ? 0.28 : 0.5), holoM); tk.rotation.x = -Math.PI / 2; tk.rotation.z = -a; tk.position.set(Math.sin(a) * 3.0, 0, Math.cos(a) * 3.0); holo.add(tk); }
  scene.add(beam, core, holo);
  const tick = () => {
    const t = (performance.now() - t0) / 1000;
    if (epoch !== matchEpoch || t > 1.0) { scene.remove(beam, core, holo); [beam, core].forEach(m => m.geometry.dispose()); holo.traverse(o => { if (o.geometry) o.geometry.dispose(); }); add.dispose(); white.dispose(); holoM.dispose(); return; }
    const b = Math.max(0, 1 - t / 0.2); beam.visible = core.visible = b > 0; add.opacity = 0.9 * b; white.opacity = b; beam.scale.set(1 + (1 - b) * 0.6, 1, 1 + (1 - b) * 0.6);
    const lock = Math.min(1, t / 0.18); holo.scale.setScalar(1.7 - 0.7 * lock); holo.rotation.y = (1 - lock) * 1.6 + t * 0.5;
    holoM.opacity = 0.85 * Math.min(1, lock * 2) * (t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// 🌑 Moon Mine -> Eclipse Engine. A cratered moon in six plates over a red core. As the fuse burns down three legs unfold, the plates slide apart, two rings open and turn,
// they line up into a small eclipse, and it breaks apart in the blast. The look is a whole eclipse in your palm. Flight, fuse, trigger and damage are the Moon Mine's own.
const _eclipseCorona = gpOnce(() => gpSpot(128, 20, 63, [[0, 'rgba(255,40,50,0)'], [0.50, 'rgba(255,60,70,0.95)'], [0.72, 'rgba(255,40,60,0.35)'], [1, 'rgba(255,30,50,0)']]));
const _eclipseSun = gpOnce(() => gpSpot(128, 4, 63, [[0, 'rgba(255,250,220,1)'], [0.3, 'rgba(255,190,70,0.8)'], [1, 'rgba(255,120,30,0)']]));
function _eclipseParts(host) {
  const nm = o => { o.userData.noSmooth = true; return o; };
  const crustM = gpPaint(0x8c9096, 25, 0x333333, { flatShading: true, side: THREE.DoubleSide });
  const craterM = new THREE.MeshPhongMaterial({ color: 0x5a5e64, flatShading: true });
  const darkM = gpPaint(0x0c0c0e, 80, 0x667080);
  const steelM = gpPaint(0x4a515c, 140, 0xc0cad8);
  const crimson = gpGlow(0xff2030);
  const coreM = gpGlow(0xff2a30);
  const R = 0.052, TAU = Math.PI * 2;
  const moon = new THREE.Group(); host.add(moon);
  const slices = [];
  for (let i = 0; i < 6; i++) {                                                                   // six crust plates, each a sixth of the sphere, cut low-poly
    const phi0 = i * Math.PI / 3, mid = phi0 + Math.PI / 6;
    const m = nm(new THREE.Mesh(new THREE.SphereGeometry(R, 3, 5, phi0, Math.PI / 3), crustM)); moon.add(m);
    for (const [dphi, th, rr] of [[-0.18, 1.0, 0.0085], [0.20, 1.9, 0.0065]]) {                  // a crater or two on each, flat discs set into the surface
      const ph = mid + dphi, n = new THREE.Vector3(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th));
      const c = nm(new THREE.Mesh(new THREE.CylinderGeometry(rr, rr * 1.2, 0.003, 6), craterM)); c.position.copy(n).multiplyScalar(R * 0.995); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); m.add(c);
    }
    slices.push({ m, dir: new THREE.Vector3(-Math.cos(mid), 0, Math.sin(mid)), mid });
  }
  const seams = [];
  for (let i = 0; i < 6; i++) {                                                                   // the crimson cracks between the plates
    const arc = nm(new THREE.Mesh(new THREE.TorusGeometry(R * 0.994, 0.0016, 4, 10, Math.PI), crimson));
    const pivot = new THREE.Group(); arc.rotation.z = -Math.PI / 2; pivot.add(arc); pivot.rotation.y = Math.PI + i * Math.PI / 3; moon.add(pivot); seams.push(pivot);
  }
  const equator = nm(new THREE.Mesh(new THREE.TorusGeometry(R * 1.035, 0.0024, 5, 24), darkM)); equator.rotation.x = Math.PI / 2; moon.add(equator);
  const core = nm(new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), coreM)); moon.add(core);
  const mkRing = (radius, segs, lit) => {                                                         // an orbital ring: a hoop of separate angular blocks
    const tilt = new THREE.Group(), spin = new THREE.Group(); tilt.add(spin); host.add(tilt);
    for (let k = 0; k < segs; k++) {
      const a = k / segs * TAU, seg = nm(new THREE.Mesh(new THREE.BoxGeometry(TAU * radius / segs * 0.82, 0.008, 0.014), k % 2 ? steelM : darkM));
      seg.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius); seg.rotation.y = -a; spin.add(seg);
      if (lit && k % 3 === 0) { const l = nm(new THREE.Mesh(new THREE.BoxGeometry(TAU * radius / segs * 0.5, 0.003, 0.003), crimson)); l.position.set(Math.cos(a) * radius, 0.0055, Math.sin(a) * radius); l.rotation.y = -a; spin.add(l); }
    }
    return { tilt, spin };
  };
  const ringA = mkRing(0.088, 12, false), ringB = mkRing(0.122, 16, true);
  const legs = [];
  for (let i = 0; i < 3; i++) {                                                                   // three mechanical legs under it
    const a = i * TAU / 3 + Math.PI / 6, root = new THREE.Group(); root.position.set(Math.cos(a) * 0.030, -0.040, Math.sin(a) * 0.030); root.rotation.y = -a; host.add(root);
    const knee = new THREE.Group(); root.add(knee);
    const up = nm(new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.050, 0.010), steelM)); up.position.y = -0.025; knee.add(up);
    const lo = new THREE.Group(); lo.position.y = -0.050; lo.rotation.z = -0.55; knee.add(lo);
    const lb = nm(new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.040, 0.008), darkM)); lb.position.y = -0.020; lo.add(lb);
    const ft = nm(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.005, 0.018), steelM)); ft.position.y = -0.042; lo.add(ft);
    legs.push({ root, knee });
  }
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: _eclipseCorona(), color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); corona.scale.setScalar(0.30); host.add(corona);
  const sunG = new THREE.Group(); sunG.visible = false; sunG.userData.eqFx = true; sunG.position.set(0, 0, -0.10); host.add(sunG);
  sunG.add(nm(new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), gpGlow(0xffd060))));
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: _eclipseSun(), color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })); sunGlow.scale.setScalar(0.26); sunG.add(sunGlow);
  const sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const grey = new THREE.Color(0x8c9096), black = new THREE.Color(0x040405), red = new THREE.Color(0xff2a30), dead = new THREE.Color(0x120204);
  // o: { open, legs, rings, align, dark (core), corona, spin, dim (totality), sun, moonX }, everything 0..1 but spin (radians) and moonX (metres)
  const pose = o => {
    const op = sm(o.open || 0);
    for (const s of slices) { s.m.position.copy(s.dir).multiplyScalar(0.034 * op); s.m.position.y = 0.008 * op; s.m.rotation.set(0, 0, 0); }
    core.visible = op > 0.02; core.scale.setScalar(0.7 + 0.3 * op); coreM.color.copy(red).lerp(dead, o.dark || 0);
    crustM.color.copy(grey).lerp(black, o.dim || 0); craterM.color.setHex((o.dim || 0) > 0.5 ? 0x050506 : 0x5a5e64);
    for (const p of seams) p.visible = !(o.dim > 0.5);
    const lg = sm(o.legs || 0);
    for (const L of legs) { L.root.visible = lg > 0.01 && !(o.dim > 0.5); L.knee.rotation.z = THREE.MathUtils.lerp(-1.40, 0.62, lg); }
    const rg = sm(o.rings || 0), al = sm(o.align || 0), vis = rg > 0.01 && !(o.dim > 0.5);
    ringA.tilt.visible = ringB.tilt.visible = vis;
    ringA.tilt.scale.setScalar(Math.max(0.001, rg)); ringB.tilt.scale.setScalar(Math.max(0.001, rg));
    ringA.tilt.rotation.set(THREE.MathUtils.lerp(0.95, 0, al), 0, 0); ringB.tilt.rotation.set(0, 0, THREE.MathUtils.lerp(-0.80, 0, al));
    ringA.spin.rotation.y = o.spin || 0; ringB.spin.rotation.y = -(o.spin || 0) * 0.7;
    corona.visible = (o.corona || 0) > 0.01; corona.material.opacity = Math.min(1, o.corona || 0); corona.scale.setScalar(0.27 + 0.10 * (o.corona || 0));
    sunG.visible = (o.sun || 0) > 0.01 && !(o.dim > 0.5); sunG.scale.setScalar(Math.max(0.001, sm(o.sun || 0)));
    moon.position.x = o.moonX || 0;
  };
  const rest = { open: 0, legs: 0, rings: 0, align: 0, dark: 0, corona: 0, spin: 0, dim: 0, sun: 0, moonX: 0 };
  pose(rest);
  return { moon, pose, rest, slices, ringA, ringB, legs };
}
// The mine in the air: the same body as in your hand, driven off the fuse. (The flight, the fuse, the proximity trigger and the damage are the Moon Mine's own.)
function _eclipseWorld() { const g = new THREE.Group(); g._eclipse = _eclipseParts(g); return g; }
function _eclipseGrenadeTick(g, dt, now) {
  const E = g.mesh._eclipse; if (!E) return;
  const sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const p = g.explodeAt ? 1 - Math.max(0, g.explodeAt - now) / 4200 : 0;
  g.mesh.rotation.x = g.mesh.rotation.z = 0;                                                       // it floats upright, legs down
  E.pose({ legs: sm((p - 0.06) / 0.12), open: sm((p - 0.22) / 0.16), rings: sm((p - 0.40) / 0.26), align: sm((p - 0.78) / 0.14), dark: sm((p - 0.80) / 0.12), corona: sm((p - 0.82) / 0.12), spin: now / 1000 * 3.2, dim: 0, sun: 0, moonX: 0 });
  E.moon.rotation.y += dt * 0.9;
}
// Pieces of something that blew up fly apart, tumble, bounce on the ground and are gone. `fill` puts them in, with add(material, at, speed, tumble).
function throwPieces(size, mats, fill) {
  const geo = new THREE.BoxGeometry(...size), list = [], epoch = matchEpoch, any = n => (Math.random() - 0.5) * n;
  fill((mat, at, speed, tumble) => {
    const m = new THREE.Mesh(geo, mat); m.position.copy(at); scene.add(m);
    list.push({ m, v: new THREE.Vector3(...speed), s: new THREE.Vector3(any(tumble), any(tumble), any(tumble)) }); return m;
  });
  const t0 = performance.now(); let last = t0;
  const tick = () => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (const { m, v, s } of list) {
      v.y -= 16 * dt; m.position.addScaledVector(v, dt);
      if (m.position.y < 0.03) { m.position.y = 0.03; v.y *= -0.3; v.x *= 0.7; v.z *= 0.7; s.multiplyScalar(0.6); }
      m.rotation.x += s.x * dt; m.rotation.y += s.y * dt; m.rotation.z += s.z * dt;
    }
    if (now - t0 < 1600 && epoch === matchEpoch) { requestAnimationFrame(tick); return; }
    for (const { m } of list) scene.remove(m);
    geo.dispose(); mats.forEach(m => m.dispose());
  };
  requestAnimationFrame(tick);
}
function _eclipseBurst(pos) {                                                                      // the crust breaks apart and the rings snap in
  const mats = [new THREE.MeshLambertMaterial({ color: 0x8c9096 }), new THREE.MeshLambertMaterial({ color: 0x0c0c0e }), gpGlow(0xff2030)];
  throwPieces([0.22, 0.05, 0.12], mats, add => {
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; add(mats[0], pos, [Math.cos(a) * 6, 3 + Math.random() * 3, Math.sin(a) * 6], 18); }
    for (let k = 0; k < 10; k++) {                                                                 // the rings snap inward
      const a = k / 10 * Math.PI * 2, x = Math.cos(a), z = Math.sin(a);
      add(mats[k % 3 ? 1 : 2], new THREE.Vector3(x * 0.35, 0, z * 0.35).add(pos), [-x * 4, 2 + Math.random() * 2, -z * 4], 22).scale.set(0.6, 0.3, 0.3);
    }
  });
}
function spawnEclipseFlash(pos) {                                                                  // the blast: a black disc with a crimson corona and rays, and a red flash over the screen
  const root = new THREE.Group(); root.position.copy(pos).add(new THREE.Vector3(0, 1.2, 0)); scene.add(root);
  const add = (color, op) => gpLight(color, op, { depthTest: false, side: THREE.DoubleSide });
  const discM = gpGlow(0x000000, 1, { depthWrite: false, depthTest: false });
  const disc = gpMesh(root, new THREE.CircleGeometry(1, 28), discM); disc.renderOrder = 998;
  const corona = new THREE.Sprite(new THREE.SpriteMaterial({ map: _eclipseCorona(), color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); corona.renderOrder = 997; root.add(corona);
  const rayM = add(0xff3040, 0.9), rays = [];
  for (let i = 0; i < 12; i++) { const r = gpMesh(root, new THREE.PlaneGeometry(0.22, 1), rayM); r.renderOrder = 997; rays.push(r); }
  try { const d = camera.position.distanceTo(root.position); if (d < 40) flashScreen('rgba(255,30,50,0.30)', 320); } catch (e) {}
  const t0 = performance.now(), epoch = matchEpoch;
  const tick = () => {
    const t = (performance.now() - t0) / 1000;
    if (t > 1.0 || epoch !== matchEpoch) { scene.remove(root); disc.geometry.dispose(); discM.dispose(); corona.material.dispose(); rayM.dispose(); rays.forEach(r => r.geometry.dispose()); return; }
    root.quaternion.copy(camera.quaternion);
    const grow = 1 - Math.pow(1 - Math.min(1, t / 0.28), 3), fade = Math.max(0, 1 - Math.max(0, t - 0.25) / 0.75);
    disc.scale.setScalar(0.4 + 2.6 * grow); discM.opacity = Math.max(0, 1 - Math.max(0, t - 0.35) / 0.4);
    corona.scale.setScalar(2 + 11 * grow); corona.material.opacity = fade;
    rays.forEach((r, i) => { const a = i / 12 * Math.PI * 2 + t * 0.6; r.rotation.z = a; r.scale.set(1, 1.5 + 6 * grow * (0.6 + 0.4 * ((i * 7) % 5) / 4), 1); r.position.set(-Math.sin(a) * (1.6 + 3.2 * grow) * 0.5, Math.cos(a) * (1.6 + 3.2 * grow) * 0.5, 0); });
    rayM.opacity = 0.9 * fade;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// 🔥 Embers thrown off a shot: world-space glow sprites that fly, fall and die out.
const _legendEmbers = [];
function _updateLegendEmbers(dt) {
  for (let i = _legendEmbers.length - 1; i >= 0; i--) {
    const p = _legendEmbers[i]; p.life += dt;
    const t = p.life / p.max;
    if (t >= 1) { scene.remove(p.sp); p.mat.dispose(); _legendEmbers.splice(i, 1); continue; }
    p.v.y -= 3.2 * dt;
    p.sp.position.addScaledVector(p.v, dt);
    p.mat.opacity = Math.pow(1 - t, 1.5);
    p.sp.scale.setScalar(p.s0 * (1 - 0.6 * t));
  }
}
// Its arrows: dark shaft, red head, and a red afterimage laid down behind them as they fly.
function _buildLegendArrow(tint, r) {
  const P = _projCache('legendArrow|' + r, () => ({
    shaft: new THREE.CylinderGeometry(r * 0.20, r * 0.20, r * 9, 6), shaftM: gpPaint(0x140a0e, 160, 0x992222),
    head:  new THREE.ConeGeometry(r * 0.55, r * 1.9, 6),            headM: gpGlow(0xff2a1a),
    fletch:new THREE.BoxGeometry(r * 0.05, r * 1.3, r * 1.0),       fletchM: gpGlow(0xff4a30),
  }));
  const g = new THREE.Group();
  gpMesh(g, P.head, P.headM, 0, -r * 0.9);
  gpMesh(g, P.shaft, P.shaftM, 0, -r * 6.3);
  [0, Math.PI * 2 / 3, Math.PI * 4 / 3].forEach(a => {
    gpMesh(g, P.fletch, P.fletchM, Math.cos(a) * r * 0.3, -r * 10.2, Math.sin(a) * r * 0.3, 0, -a);
  });
  g._alignToDir = true;
  g._bloodTrail = { tint: 0xff1a12, r: Math.min(r, 0.05) * 0.8 };
  return g;
}

// 🛰️ Black Hole Seed -> Sputnik. A silver sphere with four antennas: folded in the hand, open in flight, and a red pulse goes out where it lands.
function _sputnikBody() {
  const g = new THREE.Group();
  const silver = gpPaint(0xdfe4ea, 260, 0xffffff);
  const seam = gpPaint(0x7a828c, 80, 0xffffff);
  const redM = gpGlow(0xff3a2a);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.036, 20, 14), silver));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.0362, 0.0012, 6, 28), seam));                          // the seam round its equator
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 6, 5), seam); b.position.set(Math.cos(a) * 0.0362, Math.sin(a) * 0.0362, 0); g.add(b); }
  const ants = [];
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.019, sy * 0.019, 0.024); g.add(piv);
    gpBall(piv, seam, 0.0036, 0, 0, 0, 6, 5);
    gpMesh(piv, new THREE.CylinderGeometry(0.0011, 0.0016, 0.17, 6), silver, 0, 0, 0.085, Math.PI / 2);
    gpBall(piv, redM, 0.0032, 0, 0, 0.172, 6, 5);
    ants.push({ piv, sx, sy });
  }
  const Z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3();
  const pose = u => {                                                                                    // 0 = folded back along the body, 1 = swept out
    const ang = 0.10 + u * 0.78, s = Math.sin(ang) * 0.7071, c = Math.cos(ang);
    for (const a of ants) a.piv.quaternion.setFromUnitVectors(Z, d.set(a.sx * s, a.sy * s, c).normalize());
  };
  pose(0);
  return { g, pose, redM };
}
function _buildSputnikFlight() {
  const { g, pose, redM } = _sputnikBody();
  g.scale.setScalar(1.5);
  const t0 = performance.now();
  g.children[0].onBeforeRender = () => {                                                                 // (runs every frame it is drawn: no loop needed)
    const t = (performance.now() - t0) / 1000;
    pose(Math.max(0, Math.min(1, (t - 0.08) / 0.35)));                                                   // the antennas unfold a moment after it leaves your hand
    redM.color.setHex(Math.sin(t * 14) > 0 ? 0xff3a2a : 0x7a1a14);
  };
  return g;
}

// 🕷️ Frag Grenade -> Spider Mine. Eight legs folded round the body and one red eye, brighter once the pin is pulled. Where it lands it stands up and the eye flashes faster
// and faster. It never walks: fuse, flight, damage and radius are the Frag Grenade's. Look: it crawls up your wrist, you shake it off, it jumps back.
function _spiderParts(host) {
  const blk = _skM(0x15181c, 120, 0x667080), orange = _skM(0xff7a1a, 140, 0xffc890), steel = _skM(0x4a515c, 140, 0xc0cad8);
  const eyeM = gpGlow(0x7a0a0a);
  const parts = [], rise = [];
  const add = (o, risesWithBody) => { host.add(o); parts.push(o); o.userData.base = o.position.clone(); if (risesWithBody) rise.push(o); return o; };
  const body = add(new THREE.Mesh(new THREE.SphereGeometry(0.060, 14, 10), blk), true);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.0605, 0.0085, 6, 22), orange); band.rotation.x = Math.PI / 2; add(band, true);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.012, 0.044), orange); plate.position.y = 0.054; add(plate, true);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.018, 8), steel); cap.position.y = 0.068; add(cap, true);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), eyeM); eye.position.set(0, 0.012, 0.056); add(eye, true);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0032, 6, 14), steel); ring.position.set(0, 0.012, 0.0585); add(ring, true);
  const R0 = 0.064, Lu = 0.065, Ll = 0.175, legs = [];
  for (let k = 0; k < 8; k++) {
    const th = k / 8 * Math.PI * 2 + Math.PI / 8;
    const lg = new THREE.Group(); lg.position.set(Math.cos(th) * R0, -0.005, Math.sin(th) * R0); lg.rotation.y = -th; add(lg, true);
    const up = new THREE.Group(); lg.add(up);
    gpMesh(up, new THREE.BoxGeometry(Lu, 0.013, 0.015), k % 2 ? orange : blk, Lu / 2);
    const lo = new THREE.Group(); lo.position.x = Lu; up.add(lo);
    const knee = gpBall(up, steel, 0.0095, 0, 0, 0); knee.position.x = Lu;
    gpMesh(lo, new THREE.BoxGeometry(Ll, 0.011, 0.013), blk, Ll / 2);
    gpMesh(lo, new THREE.BoxGeometry(0.020, 0.012, 0.020), orange, Ll);
    legs.push({ lg, up, lo, k });
  }
  // u: 0 folded .. 1 planted; r: how far the body is raised (0..0.025); walk: 0..1 how hard the legs are going; t: seconds; off: where the whole spider is
  const pose = (u, r, walk, t, off) => {
    const e = gpEase(gpClamp(u));
    for (const o of parts) { o.position.copy(o.userData.base); if (off) o.position.add(off); }
    for (const o of rise) o.position.y += r;
    for (const L of legs) {
      const hingeY = -0.005 + r, auP = 0.75;
      const absP = -Math.asin(Math.max(-1, Math.min(1, (0.10 + hingeY + Lu * Math.sin(auP)) / Ll)));        // the lower leg that puts the foot on the floor
      let au = THREE.MathUtils.lerp(1.42, auP, e), ab = THREE.MathUtils.lerp(-1.53, absP, e);
      if (walk > 0) { const ph = Math.sin(t * 11 + (L.k % 2) * Math.PI); au += 0.30 * Math.max(0, ph) * walk; ab += 0.22 * ph * walk; }
      L.up.rotation.z = au; L.lo.rotation.z = ab - au;
    }
  };
  pose(0, 0, 0, 0, null);
  return { parts, legs, eyeM, eye, pose, body };
}
// The spider in the air and on the ground. One model, the same body as in your hand; the animation is driven off the grenade's own state.
function _spiderWorld() { const g = new THREE.Group(); g._spider = _spiderParts(g); return g; }
function _spiderGrenadeTick(g, dt, now) {
  const S = g.mesh._spider; if (!S) return;
  if (g.landedAt === undefined && (g.bounceCount || 0) >= 1) {                                          // CLACK: the legs unfold
    g.landedAt = now; g.restFor = 0;
    try { playSoundEvent('melee_heavy', { position: g.mesh.position, volume: 0.5, pitch: 1.7, minGap: 0 }); } catch (e) {}
  }
  const landed = g.landedAt !== undefined, speed = Math.hypot(g.velX, g.velY, g.velZ);
  let u = 0, r = 0;
  if (!landed) { g.mesh.rotation.x += dt * 5; g.mesh.rotation.z += dt * 3; }
  else {
    u = Math.min(1, (now - g.landedAt) / 200);
    const k = Math.min(1, dt * 8); g.mesh.rotation.x *= 1 - k; g.mesh.rotation.z *= 1 - k;                // it rights itself and stands on its feet
    if (speed < 0.5) g.restFor += dt;
    const x = Math.max(0, Math.min(1, (g.restFor - 0.15) / 0.35)); r = 0.025 * x * x * (3 - 2 * x);       // then it rises on its legs
  }
  const frac = 1 - Math.max(0, g.explodeAt - now) / GRENADE_FUSE, rate = 2.5 + 20 * frac * frac;          // the eye flashes faster and faster
  g._ph = (g._ph || 0) + dt * rate * Math.PI * 2;
  const on = Math.sin(g._ph) > 0;
  S.eyeM.color.setHex(on ? 0xff2a1a : 0x4a0a08);
  if (on && !g._was && g.isOwn && !g.visualOnly) { try { playSoundEvent('dry_fire', { position: g.mesh.position, volume: 0.16, minGap: 0 }); } catch (e) {} }
  g._was = on;
  S.pose(u, r, 0, now / 1000, null);
}
// The blast: the legs spring outward and fall.
function _spiderBurst(pos) {
  const mats = [new THREE.MeshLambertMaterial({ color: 0x15181c }), new THREE.MeshLambertMaterial({ color: 0xff7a1a })];
  throwPieces([0.17, 0.014, 0.014], mats, add => {
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.3; add(mats[k % 2], pos, [Math.cos(a) * 5.5, 4 + Math.random() * 3, Math.sin(a) * 5.5], 24); }
  });
}

// 💠 Crossbow -> FRACTURE. A crossbow that looks like a broken object hanging in the air: 20 big obsidian shards with REAL empty gaps between them (each shard is its
// own piece, with a separation offset from where it would sit if the crossbow were whole), three jagged limb shards a side in place of the bow arms, a split bolt rail,
// a shattered stock, and a violet crystal hanging in the gap where the receiver should connect. Cut faces are dark violet with a glowing violet edge.
//   idle     every shard drifts a few millimetres, as if barely held
//   fire     the shards snap into alignment as the bolt goes, then come apart again
//   reload   the limb shards spread outward and come back
//   inspect  the crossbow tilts from side to side and the gaps open wider
// (looks only: damage, bolt speed, fire rate and behaviour are the Crossbow's.)

// ═══ 🌿 THE HUNGRY GARDEN: a living, starving Minigun (Mythic). Six thorned stems with little mouths, a flower bud for a body, a belt of seed pods ═══

// ═══ 🦢 THE ORIGAMI EMPEROR: a Javelin Launcher folded from metallic paper ═══
// Pearl and silver sheets creased in gold: six panels make the tube and open like petals on a shot, a paper wing opens when you aim, a reload folds a new missile,
// a look unfolds it all into a crane that flaps once. The missile is a crane too (spawnJavelin), and a kill sends a flock up. Looks only.
let _orM = null;
function _orMats() {
  if (_orM) return _orM;
  const P = (c, sh, sp, em = 0) => gpPaint(c, sh, sp, { emissive: em, flatShading: true, side: THREE.DoubleSide });
  return (_orM = { pearl: P(0xf4f1ea, 90, 0xffffff, 0x14130f), silver: P(0xc7cfdb, 150, 0xffffff, 0x0a0c10), cobalt: P(0x2a5fd0, 80, 0x9ab8ff, 0x061a44), gold: P(0xe0b040, 170, 0xfff0b0, 0x2a1a00),
    line: new THREE.LineBasicMaterial({ color: 0xe6c060, transparent: true, opacity: 0.85 }) });
}
function _orTris(list, mat, crease = true) {                    // flat triangles from [[x,y,z]x3]...
  const a = []; for (const t of list) for (const v of t) a.push(v[0], v[1], v[2]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); if (crease) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 10), _orMats().line)); return m;
}
// the crane: a long pointed body (a missile in paper), swept wings that flap about their roots, a tail fin. Length 0.62 at scale 1, nose along -z.
function _orCrane(scale = 1) {
  const M = _orMats(), g = new THREE.Group(), tris = [];
  const T = [0, 0, -0.34], U = [0, 0.04, -0.04], L = [-0.032, -0.012, -0.04], R = [0.032, -0.012, -0.04], Tl = [0, 0.01, 0.28];
  const body = [[T, U, L], [T, R, U], [T, L, R], [Tl, L, U], [Tl, U, R], [Tl, R, L]]; g.add(_orTris(body, M.silver)); tris.push(...body);
  const fin = [[[0, 0.01, 0.28], [0, 0.10, 0.20], [0, 0.015, 0.10]]]; g.add(_orTris(fin, M.cobalt)); tris.push(...fin);
  const wings = [];
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(s * 0.03, 0.012, 0); g.add(hinge);
    const w = [[[0, 0, -0.10], [s * 0.22, 0.05, 0.04], [s * 0.30, 0.06, 0.16]], [[0, 0, -0.10], [s * 0.30, 0.06, 0.16], [0, 0, 0.12]]];
    hinge.add(_orTris(w, M.pearl)); hinge.add(_orTris([[[s * 0.22, 0.05, 0.04], [s * 0.30, 0.06, 0.16], [s * 0.27, 0.085, 0.02]]], M.cobalt, false));
    for (const t of w) tris.push(t.map(v => [v[0] + s * 0.03, v[1] + 0.012, v[2]]));
    wings.push({ hinge, s });
  }
  g.scale.setScalar(scale); g.userData.wings = wings; g.userData.tris = tris;
  g.userData.flap = a => { for (const { hinge, s } of wings) hinge.rotation.z = s * a; };      // +a lifts the tips
  g.userData.flap(-0.12);
  return g;
}
function _orMissile() { const m = _orCrane(0.95); m.userData.flap(-0.18); return m; }

const smoothstep01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// The first shape of a gun, for the skins drawn on it. archive/old-guns.js adds the ones only archived skins use.
const CLASSIC_GUNS = { revolver: () => buildRevolver(), minigun: () => buildMinigun(), p90: () => buildP90(), rpg: () => buildRPG(), lever: () => buildLeverRifle() };
const _classicModels = {};
function classicOf(id) {
  if (!CLASSIC_GUNS[id]) return null;
  if (!_classicModels[id]) { _classicModels[id] = prepViewModel(CLASSIC_GUNS[id](), id); _classicModels[id].visible = false; }
  return _classicModels[id];
}

// 🎒 The flamethrower's tank pack, worn on the back of anyone holding the default flamethrower: two olive fuel tanks, the
// rounded pressure bottle between them, brass valves, a tube frame, shoulder straps, and a black hose to the wand that
// follows it as the arms move. Sizes are in the body's own metres, measured from the middle of the chest (+z is forward).
function buildFlameTankPack(torso, gun) {
  const g = new THREE.Group();
  const olive = new THREE.MeshLambertMaterial({ color: 0x77744c, flatShading: true }), shade = new THREE.MeshLambertMaterial({ color: 0x55533a, flatShading: true });
  const brass = new THREE.MeshLambertMaterial({ color: 0xc49a48, flatShading: true }), black = new THREE.MeshLambertMaterial({ color: 0x1d1714, flatShading: true });
  const add = (mat, geo, x, y, z, rx = 0, rz = 0, shadow = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = shadow; g.add(m); return m; };
  const cyl = (mat, rTop, rBottom, h, x, y, z, rx, rz, shadow) => add(mat, new THREE.CylinderGeometry(rTop, rBottom, h, 10), x, y, z, rx, rz, shadow);
  const box = (mat, w, h, d, x, y, z) => add(mat, new THREE.BoxGeometry(w, h, d), x, y, z);
  const Z = -0.250;
  for (const s of [-1, 1]) {                                                                    // the two fuel tanks
    const x = s * 0.112;
    cyl(olive, 0.094, 0.094, 0.430, x, 0.030, Z, 0, 0, true); cyl(olive, 0.060, 0.094, 0.040, x, 0.265, Z); cyl(olive, 0.094, 0.076, 0.026, x, -0.198, Z);
    cyl(brass, 0.024, 0.024, 0.022, x, 0.296, Z); cyl(shade, 0.099, 0.099, 0.014, x, 0.000, Z);
  }
  box(shade, 0.220, 0.014, 0.016, 0, 0.262, Z);
  // the pressure bottle, standing proud between them
  cyl(olive, 0.076, 0.076, 0.230, 0, 0.130, Z - 0.072, 0, 0, true);
  add(olive, new THREE.SphereGeometry(0.076, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.245, Z - 0.072);
  cyl(olive, 0.076, 0.028, 0.062, 0, -0.016, Z - 0.072); cyl(shade, 0.080, 0.080, 0.014, 0, 0.140, Z - 0.072);
  // its valve, the pipes and the outlet the hose leaves from
  cyl(brass, 0.018, 0.018, 0.050, 0, -0.070, Z - 0.072); box(brass, 0.046, 0.036, 0.036, 0, -0.080, Z - 0.072);
  cyl(brass, 0.022, 0.022, 0.030, -0.040, -0.080, Z - 0.072, 0, Math.PI / 2); cyl(shade, 0.014, 0.014, 0.120, 0.080, -0.080, Z - 0.072, 0, Math.PI / 2);
  const side = 1;                                                                               // the gun hand's side of the body
  cyl(olive, 0.022, 0.022, 0.230, side * 0.030, -0.165, Z - 0.080, 0, Math.PI / 2);
  cyl(brass, 0.029, 0.029, 0.048, side * 0.162, -0.165, Z - 0.080, 0, Math.PI / 2);
  for (const x of [-0.150, 0, 0.150]) cyl(shade, 0.008, 0.008, 0.130, x, -0.265, Z);
  cyl(shade, 0.009, 0.009, 0.320, 0, -0.330, Z, 0, Math.PI / 2);
  for (const s of [-1, 1]) {                                                                    // the straps over the shoulders
    box(black, 0.042, 0.014, 0.380, s * 0.120, 0.318, -0.010); box(black, 0.042, 0.380, 0.014, s * 0.120, 0.135, 0.168);
  }
  // the hose: re-laid each frame from the outlet to the back of the wand
  const SEG = 28, RAD = 7;
  const from = new THREE.Vector3(side * 0.188, -0.165, Z - 0.080), to = new THREE.Vector3(), last = new THREE.Vector3(1e9, 0, 0);
  const points = [from.clone(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const path = new THREE.CatmullRomCurve3(points);
  const lay = () => {
    points[1].set(side * 0.300, -0.210, Z - 0.050);
    points[2].set((from.x + to.x) / 2 + side * 0.130, Math.min(from.y, to.y) - 0.160, (from.z + to.z) / 2);
    points[3].set(to.x + side * 0.040, to.y - 0.070, to.z - 0.110);
    points[4].copy(to);
    path.updateArcLengths();
    return new THREE.TubeGeometry(path, SEG, 0.019, RAD, false);
  };
  to.set(side * 0.260, -0.150, 0.180);
  const hose = new THREE.Mesh(lay(), black); hose.frustumCulled = false; g.add(hose);
  hose.onBeforeRender = () => {
    const end = gun && gun.parent && gun.userData.hoseEnd;
    if (!end) return;
    to.copy(end); gun.localToWorld(to); torso.worldToLocal(to);
    if (to.distanceToSquared(last) < 1e-5) return;
    last.copy(to);
    const next = lay();
    for (const name of ['position', 'normal']) { const a = hose.geometry.attributes[name]; a.array.set(next.attributes[name].array); a.needsUpdate = true; }
    next.dispose();
  };
  g.traverse(o => { if (o.isMesh) o.raycast = () => {}; });                                      // looks only: it is not part of anyone's hitbox
  return g;
}
// Put the pack on a body, or take it off, to match what the body is holding.
function wearFlamePack(mesh, on) {
  if (mesh._pack) {
    mesh._pack.parent && mesh._pack.parent.remove(mesh._pack);
    mesh._pack.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    mesh._pack = null;
  }
  const torso = mesh._rig && mesh._rig.torso;
  if (!on || !torso) return;
  mesh._pack = buildFlameTankPack(torso, mesh._gun);
  torso.add(mesh._pack);
}

// P90 — futuristic bullpup, translucent top mag
// Each cross-section is a small polygon so the shark reads as facets, not a smooth tube.
function buildFacetedSharkHull(material) {
  const rings=[[-.257,.024,.017,.012],[-.218,.041,.032,.015],[-.122,.055,.051,.014],
    [-.016,.049,.055,.008],[.10,.032,.038,.004],[.194,.014,.020,.003],[.234,.006,.009,.003]];
  const vertices=[],indices=[],sides=8;
  for(const [z,w,h,y] of rings)for(let i=0;i<sides;i++){
    const a=(i+.5)*Math.PI*2/sides;
    vertices.push(Math.cos(a)*w,y+Math.sin(a)*h,z);
  }
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){
    const a=j*sides+i,b=j*sides+(i+1)%sides;indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  const last=(rings.length-1)*sides;
  for(let i=1;i<sides-1;i++)indices.push(0,i+1,i,last,last+i,last+i+1);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();
  const hull=new THREE.Mesh(flat,material);hull.userData.noSmooth=true;return hull;
}
function sharkFin(group,material,points,x,z) {
  const shape=new THREE.Shape(points.map(([a,b])=>new THREE.Vector2(a,b)));
  const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),material);
  mesh.rotation.y=Math.PI/2;mesh.position.set(x,0,z);mesh.userData.noSmooth=true;group.add(mesh);return mesh;
}

// A hand's place and turn for the gun it holds, in the model's space (a hand is a child of the model, not of the
// holder, so that addViewArms can run an arm out of it the way it does for every other gun).
function placeAkimboHand(A, hand, i) {
  const holder = A.holders[i], gun = A.guns[i];
  holder.updateMatrix(); gun.updateMatrix();
  // Compose the whole grip frame, including the left pistol's reflection.
  // Adding Euler angles dropped yaw and left the glove behind during flips.
  const matrix=A.handMatrix || (A.handMatrix=new THREE.Matrix4());
  matrix.copy(holder.matrix).multiply(gun.matrix).multiply(A.handPose[i]);
  matrix.decompose(hand.position,hand.quaternion,hand.scale);
}
function attachAkimboHands(root) {
  const A = root._akimbo;
  root._handsDone = true;
  const handScale = 1 / (root.scale.x || 1);
  A.handPose=[];
  const make = (side, i) => {
    const h = _makeViewHand(side);
    h.scale.setScalar(handScale);
    A.handLocal[i] = new THREE.Vector3(0.004, -0.046, 0.036);      // the trigger hand on the grip, a little behind it
    A.handRot[i] = new THREE.Euler(0.26, 0, 0.10);
    A.handPose[i]=new THREE.Matrix4().compose(A.handLocal[i],new THREE.Quaternion().setFromEuler(A.handRot[i]),new THREE.Vector3(handScale,handScale,handScale));
    root.add(h);
    placeAkimboHand(A, h, i);
    return h;
  };
  const rear = make(1, 0), front = make(-1, 1);
  const parts = _localPartBoxes(root), full = new THREE.Box3();
  parts.forEach(p => full.union(p.box));
  const size = full.getSize(new THREE.Vector3());
  // Where the reload parts come from and go to: a magazine out of EACH gun.
  const magAt = A.guns[0]._magAt || { y: -0.150, z: 0.050 };                    // (most pairs carry a long stick magazine)
  const at = (i, x, y, z) => { const holder = A.holders[i], gun = A.guns[i]; holder.updateMatrix(); gun.updateMatrix();
    const v = new THREE.Vector3(x, y, z).applyMatrix4(gun.matrix).applyMatrix4(holder.matrix); return { x: v.x, y: v.y, z: v.z }; };
  root._anchors = {
    mag: at(0, 0, magAt.y, magAt.z), magR: at(0, 0, magAt.y, magAt.z), magL: at(1, 0, magAt.y, magAt.z),
    breech: at(0, 0.013, 0.026, -0.040), muzzle: at(0, 0, 0.020, -0.150), rear: at(0, 0, 0.040, 0.030),
  };
  root._homePos = root.position.clone();
  // `single`: the reload code then moves only the trigger hand (and by nothing, the track has no hand offsets); both
  // hands are kept on their guns by updateAkimboHands.
  root._hands = { rear, front, rearHome: rear.position.clone(), frontHome: front.position.clone(),
                  rearRot: rear.rotation.clone(), frontRot: front.rotation.clone(),
                  gripAt: new THREE.Vector3(0, -0.026, 0), size, pistolish: false, single: true, akimbo: true };
  if (typeof addViewArms === 'function') addViewArms(root);
}
// The next shot comes from the other hand: its muzzle flash, its kick, its slide.
function akimboFire(model) {
  const A = model && model._akimbo;
  if (!A) return;
  A.hand = 1 - A.hand;
  model._flash = A.flashes[A.hand];
  A.kick[A.hand] = 1;
}
function updateAkimboHands(dt) {
  const model = currentWeaponIdx != null ? weaponModels[currentWeaponIdx] : null;       // (only the one in your hands moves)
  {
    const A = model && model._akimbo;
    if (!A || !model.visible) return;
    const reloading = model._reloadStart && model._reloadDur && !model._inspectMode;
    const rt = reloading ? Math.min(1, (Date.now() - model._reloadStart) / model._reloadDur) : 0;
    const roll = reloading ? Math.sin(Math.PI * rt) : 0;
    const tossing = !!(_equip && _equip.model === model && _equip.type === 'flip');   // the entrance is spinning the holders: leave their pose to it, the hands still follow
    for (let i = 0; i < 2 && !tossing; i++) {
      A.kick[i] *= Math.exp(-dt * 16);
      if (A.kick[i] < 0.002) A.kick[i] = 0;
      const k = A.kick[i], side = i === 0 ? 1 : -1, holder = A.holders[i];
      holder.position.set(A.rest[i].x, A.rest[i].y, A.rest[i].z + k * 0.018);
      holder.rotation.x = -k * 0.07;
      holder.rotation.z = side * 0.42 * roll;                    // a reload rolls each gun in toward the other
      A.guns[i]._slide.position.z = k * 0.024;                   // and every shot runs the slide back
    }
    const H = model._hands;
    if (H) { placeAkimboHand(A, H.rear, 0); placeAkimboHand(A, H.front, 1); }
  }
}

// ── Trashcan model ────────────────────────────────────────────────────────
function buildTrashcan() {
  const g = new THREE.Group();
  const binMat  = new THREE.MeshLambertMaterial({ color: 0x1e6b1e }); // dark green
  const lidMat  = new THREE.MeshLambertMaterial({ color: 0x155215 }); // darker green lid
  const metalMat= new THREE.MeshLambertMaterial({ color: 0x7a8c7a }); // grey metal trim

  // Main body — slightly tapered (wider at bottom)
  gpMesh(g, new THREE.CylinderGeometry(0.22, 0.27, 0.88, 10), binMat, 0, 0.44);

  // Metal rim at top
  gpMesh(g, new THREE.CylinderGeometry(0.24, 0.24, 0.04, 10), metalMat, 0, 0.90);

  // Lid (slightly wider than rim, angled)
  gpMesh(g, new THREE.CylinderGeometry(0.10, 0.25, 0.09, 10), lidMat, 0, 0.97);

  // Handle on lid
  const handleGeo = new THREE.TorusGeometry(0.06, 0.016, 5, 10, Math.PI);
  gpMesh(g, handleGeo, metalMat, 0, 1.06, 0, -Math.PI / 2);

  // Bottom disc (cap)
  gpMesh(g, new THREE.CylinderGeometry(0.27, 0.27, 0.04, 10), metalMat, 0, 0.02);

  // Recycle symbol panel (sticker-like rectangle on front)
  gpMesh(g, new THREE.BoxGeometry(0.24, 0.28, 0.01), new THREE.MeshLambertMaterial({ color: 0x2a9a2a }), 0, 0.46, 0.23);

  g.castShadow = true; g.receiveShadow = true;
  return g;
}

// Trashcan positions in world space (x, z): either side of the middle firing bay of the Shooting Range
const TRASHCAN_POSITIONS = [
  { x:  2.6, z: 36 },
  { x: -2.6, z: 36 },
];
const trashcanMeshes = [];       // (the bins and their glow rings: they stand in the range only; the lobby has the WEAPONS button instead)
let nearTrashcan = false;

function placeTrashcans() {
  TRASHCAN_POSITIONS.forEach(pos => {
    const tc = buildTrashcan();
    tc.position.set(pos.x, 0, pos.z);
    // Slightly rotate each for variety
    tc.rotation.y = Math.random() * Math.PI * 2;
    scene.add(tc);
    tc.visible = false;
    trashcanMeshes.push(tc);
    // Subtle glow ring on ground under it
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.30, 0.42, 16),
      new THREE.MeshBasicMaterial({ color: 0x22aa22, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(pos.x, 0.02, pos.z);
    glow.visible = false;
    scene.add(glow); trashcanMeshes.push(glow);
  });
}
placeTrashcans();

