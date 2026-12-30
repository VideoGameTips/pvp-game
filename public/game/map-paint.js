// ── 🔩 The metal pass ───────────────────────────────────────────────────────
// The hand-built Lambert and Phong paints of the weapons become MeshStandardMaterial, lit by scene.environment, with roughness and bumps that tell
// steel from polymer from walnut. Bright-specular and glossy in a grey, steel, gold, brass or copper is metal; everything else is furniture.
function _metalizeMat(m) {
  if (!m || (m.userData && m.userData.metalDone)) return m;
  if (!m.isMeshPhongMaterial && !m.isMeshLambertMaterial) return m;
  // Glass, decals and anything glowing keep exactly what they were given.
  if (m.transparent || m.map || (m.emissive && m.emissive.getHex() !== 0)) { (m.userData = m.userData || {}).metalDone = true; return m; }
  const G = gunSurf();
  // sRGB, not the linear working space: the thresholds below are the hex
  // values you see in the builders.
  m.color.getHSL(_mHSL, THREE.SRGBColorSpace);
  if (m.specular) m.specular.getHSL(_mSpec, THREE.SRGBColorSpace); else { _mSpec.l = 0; }
  const shin = m.shininess || 0;
  const glossy = m.isMeshPhongMaterial && shin >= 60 && _mSpec.l >= 0.55;
  const warmMetal = _mHSL.h > 0.03 && _mHSL.h < 0.17 && _mHSL.s < 0.75;
  const isMetal = (glossy && (_mHSL.s < 0.45 || warmMetal)) || (_mHSL.s<.22 && _mHSL.l>.12 && shin>=60);
  const isWood  = !isMetal && _mHSL.h > 0.015 && _mHSL.h < 0.13 && _mHSL.s > 0.22 && _mHSL.l > 0.12 && _mHSL.l < 0.62;
  const isBore  = _mHSL.l < 0.10;              // bores, gaps, shadow lines
  let p,finishKind;
  if (m.userData && m.userData.skinTone) {
    // Skin. The polymer surface that suits a gun grip is a stipple of dark flecks, and on a fist it read as granite.
    p = { roughness: 0.6, metalness: 0.0, envMapIntensity: 0.55 };
    finishKind='skin';
  } else if (isMetal) {
    // A polished slide and a bead-blasted receiver are both metal; shininess
    // is what the builder already used to say which, so it still decides.
    p = { surface: G.steel, roughness: Math.max(.15,.24-(shin-60)/900), metalness: .88,
          bumpScale: 0, envMapIntensity: 1.3 };
    finishKind='steel';
  } else if (isBore) {
    p = { roughness: .64, metalness: .12, envMapIntensity: .75 };
    finishKind='shadow';
  } else if (isWood) {
    p = { surface: G.wood, roughness: .39, metalness: 0, bumpScale: .0002, envMapIntensity: 1 };
    finishKind='wood';
  } else {
    // Glass-filled polymer, rubber, coloured plastic: matte, a clear-coat's
    // worth of reflection and no more.
    p = { surface: G.poly, roughness: m.isMeshPhongMaterial && shin > 40 ? .36 : .53,
          metalness: _mHSL.s>.3 && shin>40 ? .22 : .02, bumpScale: 0, envMapIntensity: 1 };
    finishKind='polymer';
  }
  p.color = m.color.clone();
  for (const k of ['side', 'flatShading', 'depthTest', 'depthWrite', 'polygonOffset',
                   'polygonOffsetFactor', 'polygonOffsetUnits', 'name', 'alphaTest', 'visible'])
    if (m[k] !== undefined) p[k] = m[k];
  const out = pbrMat(p);
  // The new material's own userData last but one: pbrMat keeps `surfaceMap` there, and without it no weapon colour skin shows.
  out.userData = Object.assign({}, m.userData, out.userData, { metalDone: true,weaponMaterial:finishKind });
  return out;
}
function metalizeModel(root) {
  if (!root || !root.traverse) return;
  const swap = new Map();
  const conv = (m) => {
    if (!m) return m;
    if (swap.has(m)) return swap.get(m);
    let out = m;
    try { out = _metalizeMat(m); } catch (e) { console.warn('[pbr]', e); }
    if (out?.isMeshStandardMaterial && out.metalness > .5 && !out.envMap && window.PVE_WEAPON_FINISH) {
      out.envMap = PVE_WEAPON_FINISH.environment(renderer); out.needsUpdate = true;
    }
    swap.set(m, out);
    return out;
  };
  root.traverse(o => {
    if (!o.isMesh || (o.userData && o.userData.vmHand)) return;
    if (Array.isArray(o.material)) o.material = o.material.map(conv);
    else o.material = conv(o.material);
  });
  // A few builders keep a handle on a material to recolour it later, and
  // would otherwise be left holding the one that is no longer on the model.
  for (const k of ['_bodyMat', '_accentMat', '_hpFillMat']) {
    if (root[k] && swap.has(root[k])) root[k] = swap.get(root[k]);
  }
}

{
  const _camAdd = camera.add;
  camera.add = function (...objs) {
    for (const o of objs) { try { metalizeModel(o); } catch (e) { console.warn('[metal]', e); } }
    return _camAdd.apply(this, objs);
  };
}

// ── 🌍 What metal and cloth reflect ─────────────────────────────────────────
// People and weapons are MeshStandardMaterial, which is lit by what it can reflect, so it needs surroundings: a sky with a sun, haze and a ground bounce,
// painted in a canvas and blurred for every roughness by PMREMGenerator. It is scene.environment: the maps are Lambert and Phong and do not see it.
let _pbrEnvTex = null;
function _pbrEnv() {
  if (_pbrEnvTex) return _pbrEnvTex;
  const W = 1024, H = 512, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  // v = 0 is straight up, v = 0.5 the horizon, v = 1 straight down.
  const sky = x.createLinearGradient(0, 0, 0, H * 0.5);
  sky.addColorStop(0.00, '#2f6cb8');      // zenith
  sky.addColorStop(0.45, '#7fb0e2');
  sky.addColorStop(0.82, '#cfe0ef');
  sky.addColorStop(1.00, '#eef2f4');      // horizon haze
  x.fillStyle = sky; x.fillRect(0, 0, W, H * 0.5);
  // Cloud bank. Soft, low-contrast and banded around the upper sky: it is what
  // puts a gradient across a shoulder or a barrel as the character turns.
  x.globalAlpha = 0.5;
  const erand = _rng(0x5c1e5);   // the rule the rest of this file follows: the
  for (let i = 0; i < 46; i++) { // environment every surface reflects must not
    const cx = erand() * W, cy = erand() * H * 0.40;   // reshuffle on reload
    const r = 26 + erand() * 90;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  }
  x.globalAlpha = 1;
  // The sun, placed to agree with the directional light at (30, 50, 20):
  // elevation atan2(50, |30,20|) ≈ 54°, so v ≈ 0.5 - 54/180.
  const sx = W * 0.62, sy = H * (0.5 - 54 / 180);
  const glow = x.createRadialGradient(sx, sy, 0, sx, sy, 200);
  glow.addColorStop(0.00, 'rgba(255,252,240,1)');
  glow.addColorStop(0.06, 'rgba(255,244,214,0.95)');
  glow.addColorStop(0.30, 'rgba(255,230,190,0.35)');
  glow.addColorStop(1.00, 'rgba(255,225,185,0)');
  x.fillStyle = glow; x.fillRect(sx - 200, sy - 200, 400, 400);
  // The ground half, much darker than the sky: light top and shaded underside are what makes a limb read as round.
  const gnd = x.createLinearGradient(0, H * 0.5, 0, H);
  gnd.addColorStop(0.00, '#8d8a80');
  gnd.addColorStop(0.18, '#6e6a60');
  gnd.addColorStop(0.60, '#3c3a35');
  gnd.addColorStop(1.00, '#211f1c');
  x.fillStyle = gnd; x.fillRect(0, H * 0.5, W, H * 0.5);
  // Warm bounce where the sun hits the ground, under the sun's own azimuth.
  const b = x.createRadialGradient(sx, H * 0.56, 0, sx, H * 0.56, 300);
  b.addColorStop(0, 'rgba(228,196,150,0.5)');
  b.addColorStop(1, 'rgba(228,196,150,0)');
  x.fillStyle = b; x.fillRect(sx - 300, H * 0.5, 600, 300);

  const eq = new THREE.CanvasTexture(c);
  eq.mapping = THREE.EquirectangularReflectionMapping;
  if ('colorSpace' in eq && THREE.SRGBColorSpace !== undefined) eq.colorSpace = THREE.SRGBColorSpace;
  else if (THREE.sRGBEncoding !== undefined) eq.encoding = THREE.sRGBEncoding;
  eq.needsUpdate = true;
  try {
    const pm = new THREE.PMREMGenerator(renderer);
    pm.compileEquirectangularShader();
    const rt = pm.fromEquirectangular(eq);
    pm.dispose(); eq.dispose();
    return (_pbrEnvTex = rt.texture);
  } catch (e) {
    // No float render targets (very old mobile GL): the raw equirect still
    // reflects, it just doesn't blur correctly on rough surfaces.
    console.warn('[pbr] PMREM unavailable, using raw equirect:', e?.message || e);
    return (_pbrEnvTex = eq);
  }
}
scene.environment = _pbrEnv();

// ── 🧵 Surfaces painted in a canvas ─────────────────────────────────────────
// A picture that is painted once and kept by name. A phone gets it at 0.4 of the size: a sixth of the memory and of the time to paint it,
// and nothing that can be seen at the size things are there.
const ART_SCALE = (() => {
  try {
    const touch = (navigator.maxTouchPoints || 0) > 0 ||
                  (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const shortEdge = Math.min(screen.width || 9999, screen.height || 9999);
    return (touch && shortEdge <= 900) ? 0.4 : 1;
  } catch (e) { return 1; }
})();
const artRes = n => Math.max(32, Math.round(n * ART_SCALE));

const _surfCache = new Map();
function surfTex(key, rawSize, draw, dataMap = false) {
  const size = artRes(rawSize);
  const ck = key + '@' + size + (dataMap ? ':d' : '');
  let t = _surfCache.get(ck);
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  draw(x, size);
  t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);
  // A roughness or bump map is DATA, not a picture: putting it through the sRGB
  // decode would brighten every value and flatten the whole range.
  if (!dataMap) {
    if ('colorSpace' in t && THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
  }
  t.needsUpdate = true;
  _surfCache.set(ck, t);
  return t;
}

// Noise that is the same every time: a pattern must not reshuffle when the page is loaded again.
function _rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
// Fine grain: nothing real is perfectly even, and a flat fill says "3D model" at once.
function _grain(x, size, rnd, { n = 9000, a = 0.05, dark = true, r = 1 } = {}) {
  for (let i = 0; i < n; i++) {
    const v = rnd();
    x.fillStyle = (dark && v < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (a * (0.4 + rnd())).toFixed(3) + ')';
    x.fillRect(rnd() * size, rnd() * size, r, r);
  }
}
// What a gun is made of, painted the first time a gun is drawn: { map, roughnessMap, bumpMap }, ready to spread into a material.
//   map          the colour (white: the gun's own colour is laid over it)
//   roughnessMap where it is glossy and where it is dusty: this is what tells steel from plastic
//   bumpMap      relief, so that the grain catches the light
let _gunSurf = null;
function gunSurf() {
  if (_gunSurf) return _gunSurf;
  // `back` first, then whatever the surface has on it; the same numbers every time, so a gun looks the same tomorrow
  const paint = (name, size, seed, back, on) => surfTex('gun-' + name, size, (x, s) => {
    x.fillStyle = back; x.fillRect(0, 0, s, s);
    on(x, s, _rng(seed));
  }, back !== '#ffffff');
  const lines = (x, s, rnd, n, light, dark) => {
    for (let i = 0; i < n; i++) { x.fillStyle = rnd() < 0.5 ? light : dark; x.fillRect(0, rnd() * s, s, 1); }
  };
  const marks = (x, s, rnd, n, color, long, more, high = 0) => {
    x.fillStyle = color;
    for (let i = 0; i < n; i++) x.fillRect(rnd() * s, rnd() * s, long + rnd() * more, 1 + (high && rnd() * high));
  };
  const steel = {   // lengthwise machining marks, and the odd bright scratch where the finish has been knocked off
    map: paint('steel', 256, 71 * 2246822519, '#ffffff', (x, s, rnd) => {
      lines(x, s, rnd, 260, 'rgba(255,255,255,0.045)', 'rgba(0,0,0,0.06)');
      marks(x, s, rnd, 30, 'rgba(206,212,220,0.3)', 4, 30);
      _grain(x, s, rnd, { n: 9000, a: 0.05 });
    }),
    roughnessMap: paint('steelR', 128, 71 * 16777619, '#4e4e4e', (x, s, rnd) => {
      x.fillStyle = 'rgba(150,150,150,0.3)';
      for (let i = 0; i < 150; i++) x.fillRect(0, rnd() * s, s, 1);
      marks(x, s, rnd, 26, 'rgba(16,16,16,0.6)', 6, 34, 2);      // worn until it shines
    }),
    bumpMap: paint('steelB', 256, 71 * 69069, '#808080', (x, s, rnd) =>
      lines(x, s, rnd, 300, 'rgba(255,255,255,0.22)', 'rgba(0,0,0,0.22)')),
  };
  const poly = {    // grips and magazines: a fine stipple, matte
    map: paint('poly', 256, 83 * 2654435761, '#ffffff', (x, s, rnd) => {
      _grain(x, s, rnd, { n: 22000, a: 0.06, r: 2 });
      x.fillStyle = 'rgba(190,190,196,0.055)';                   // glass fibre
      for (let i = 0; i < 1100; i++) x.fillRect(rnd() * s, rnd() * s, 2, 1);
    }),
    roughnessMap: paint('polyR', 128, 83 * 40503, '#b0b0b0', (x, s, rnd) => _grain(x, s, rnd, { n: 5000, a: 0.22, r: 2 })),
    bumpMap: steel.bumpMap,                                      // (at a strength of 0: it is here so that steel and plastic are drawn by one program)
  };
  const grain = (x, s, rnd, light, dark, more, width, wide) => {
    for (let i = 0; i < 70; i++) {
      const y0 = rnd() * s, amp = 2 + rnd() * 7;
      x.strokeStyle = rnd() < more ? dark : light;
      x.lineWidth = width + rnd() * wide;
      x.beginPath();
      for (let xx = 0; xx <= s; xx += 8) x.lineTo(xx, y0 + Math.sin(xx / 34 + i) * amp);
      x.stroke();
    }
  };
  const wood = {    // walnut: grain lines that follow one way
    map: paint('wood', 256, 97 * 2166136261, '#ffffff', (x, s, rnd) => {
      grain(x, s, rnd, 'rgba(216,170,120,0.17)', 'rgba(42,22,10,0.24)', 0.6, 0.6, 2.2);
      _grain(x, s, rnd, { n: 7000, a: 0.05 });
    }),
    roughnessMap: paint('woodR', 128, 97 * 16777619, '#6a6a6a', (x, s, rnd) => _grain(x, s, rnd, { n: 4000, a: 0.22, r: 2 })),
    bumpMap: paint('woodB', 256, 97 * 69069, '#808080', (x, s, rnd) =>
      grain(x, s, rnd, 'rgba(255,255,255,0.3)', 'rgba(0,0,0,0.3)', 0.5, 1, 2)),
  };
  return (_gunSurf = { steel, poly, wood });
}

// A PBR material in one call. `surface` is a SURF.* result (or nothing, for a
// plain painted part); everything else is a MeshStandardMaterial parameter.
function pbrMat(opts = {}) {
  const { surface, repeat, ...rest } = opts;
  const p = Object.assign({ roughness: 0.6, metalness: 0.0, envMapIntensity: 1.0 }, rest);
  if (surface) {
    p.map = surface.map;
    p.userData = Object.assign({ surfaceMap: true }, p.userData);
    p.roughnessMap = surface.roughnessMap;
    p.bumpMap = surface.bumpMap;
    if (p.bumpScale === undefined) p.bumpScale = 0.0016;
  }
  const m = new THREE.MeshStandardMaterial(p);
  // Repeating a shared texture means cloning it, or every part using that
  // surface inherits the last repeat anyone set.
  if (surface && repeat) {
    for (const k of ['map', 'roughnessMap', 'bumpMap']) {
      if (!m[k]) continue;
      m[k] = m[k].clone(); m[k].needsUpdate = true;
      m[k].repeat.set(repeat[0], repeat[1]);
    }
  }
  m.userData.metalDone = true;   // already PBR: the Phong finishing pass must skip it
  return m;
}

// Procedural weapon audio: no asset files needed, unlocked by the first player gesture.
// 🔊 Sound: sound.js plays it, sound-recipes.js says what each one is made of.

// ── Lighting ───────────────────────────────────────────────────────────────
const mapAmbient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(mapAmbient);
const mapSkyFill = new THREE.HemisphereLight(0xc5ddf2, 0x544c3d, 0);
scene.add(mapSkyFill);
// 🔦 These travel with the camera: a point light falls off ACROSS a flat face, so the gun in your hands reads as a solid thing.
const _vmKey  = new THREE.PointLight(0xfff2e0, 0.85, 14, 1.4);
_vmKey.position.set(0.45, 0.25, 0.35);
const _vmFill = new THREE.PointLight(0x9fc0ff, 0.45, 14, 1.4);
_vmFill.position.set(-0.5, -0.15, 0.3);
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(30, 50, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 200;
sun.shadow.camera.left = -60; sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;  sun.shadow.camera.bottom = -60;
// Soft shadows. normalBias keeps a curved surface from striping itself with its own shadow; radius softens the edge.
sun.shadow.normalBias = 0.02;
sun.shadow.bias = -0.0004;
sun.shadow.radius = 2.5;
scene.add(sun);

function applyMapLighting(name) {
  const concept = name === 'blank';
  const indoor = ['space','orbital_station','sewer','gravity_lab','lockdown','studio','opera','labyrinth','m4_tower','m4_tower_big','m4_tower_super'].includes(name);
  const dark = indoor || ['volcano','doomsday','cyber','laser_vault','neon_tokyo','battleground'].includes(name);
  const bright = name === 'sky_arena';                       // heaven: soft light from everywhere, so the faces away from the sun stay white
  mapAmbient.intensity = concept ? .6 : bright ? .62 : dark ? .34 : .24;
  mapSkyFill.intensity = concept ? 0 : bright ? 1.05 : dark ? .22 : .58;
  if (name === 'battleground') { mapAmbient.intensity = .56; mapSkyFill.intensity = .5; }   // lit like a pro arena: the grey and white has to read
  mapSkyFill.color.setHex(dark ? 0x8495b5 : bright ? 0xf4f8ff : 0xc5ddf2);
  mapSkyFill.groundColor.setHex(dark ? 0x39313a : bright ? 0xf2f2fb : 0x645a43);
  sun.color.setHex(concept || dark || bright ? 0xffffff : 0xffefd5);
  sun.intensity = concept ? 1.2 : dark ? .85 : 1.45;
  if (MAP_GROUPS[name]?.userData.authoredVolcano) { mapAmbient.intensity=.45;mapSkyFill.intensity=.45;sun.intensity=1.15; }
  if (GRID_MAP_IDS.includes(name)) { mapAmbient.intensity = .95; mapSkyFill.intensity = .6; mapSkyFill.color.setHex(0xe8f2ff); mapSkyFill.groundColor.setHex(0xdfe6ee); sun.color.setHex(0xffffff); sun.intensity = 1.15; }   // a bright even white room: the walls read and the grid shows
  if (MAP_GROUPS[name]?._gridConcept) {
    mapAmbient.intensity=.38; mapSkyFill.intensity=.40;
    mapSkyFill.color.setHex(0xffffff); mapSkyFill.groundColor.setHex(0xe3e3e3); sun.intensity=1.08;
  }
  MAP_GROUPS[name]?.userData.relight?.();      // a dressed map lights itself (public/map-decor.js)
  { const vf = MAP_GROUPS[name]?.userData.viewFar || 200, vn = MAP_GROUPS[name]?.userData.viewNear || 0.05; if (camera.far !== vf || camera.near !== vn) { camera.far = vf; camera.near = vn; camera.updateProjectionMatrix(); } }   // a huge map (Vastlands) sees further
  const b = MAP_BOUNDS[name], reach = concept ? 60 : Math.min(180, Math.max(b?.halfX || 60, b?.halfZ || 60) + 12);
  if (concept) sun.position.set(30, 50, 20);
  else sun.position.set(reach * .65, reach * 1.35, reach * .4);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -reach;
  sun.shadow.camera.right = sun.shadow.camera.top = reach;
  sun.shadow.camera.far = concept ? 200 : reach * 4;
  sun.shadow.camera.updateProjectionMatrix();
}

// ── Wall collision boxes ────────────────────────────────────────────────────
// Populated by buildMap(); used by resolveWallCollisions() each frame.
const wallColliders = []; // Array of THREE.Box3
// 🧱 Every collider is an axis-aligned box, and the box round a turned wall is far bigger than the wall. So a turned box gets a run of thin strips
// that follow its outline, each overshooting by 0.6 m at most; one that is nearly square-on stays a single box.
const TURNED_BOX_SLACK = 0.6;
function turnedBoxColliders(x, y, z, w, h, d, rotY) {
  const half = Math.PI / 2;
  const r = ((rotY % half) + half) % half, fold = Math.min(r, half - r);
  const c = Math.cos(rotY), sn = Math.sin(rotY);
  const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
    .map(([lx, lz]) => [x + lx * c + lz * sn, z - lx * sn + lz * c]);
  const xs = corners.map(q => q[0]), zs = corners.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const whole = () => new THREE.Box3(new THREE.Vector3(x0, y - h / 2, Math.min(...zs)),
                                     new THREE.Vector3(x1, y + h / 2, Math.max(...zs)));
  if (fold < 0.03) return [whole()];
  const step = Math.max(0.6, Math.min(4, TURNED_BOX_SLACK / Math.tan(fold)));
  const n = Math.min(48, Math.max(1, Math.ceil((x1 - x0) / step)));
  if (n === 1) return [whole()];
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n;
    // z-range of the (convex) footprint inside the strip [a, b]: the corners
    // that fall inside it, plus where each edge crosses the two strip edges.
    let lo = Infinity, hi = -Infinity;
    const take = (zz) => { if (zz < lo) lo = zz; if (zz > hi) hi = zz; };
    for (const q of corners) if (q[0] >= a && q[0] <= b) take(q[1]);
    for (let k = 0; k < 4; k++) {
      const p = corners[k], q = corners[(k + 1) % 4];
      for (const X of [a, b]) {
        if ((p[0] - X) * (q[0] - X) > 0 || p[0] === q[0]) continue;
        take(p[1] + (q[1] - p[1]) * (X - p[0]) / (q[0] - p[0]));
      }
    }
    if (lo > hi) continue;
    out.push(new THREE.Box3(new THREE.Vector3(a, y - h / 2, lo), new THREE.Vector3(b, y + h / 2, hi)));
  }
  return out.length ? out : [whole()];
}
// Register a mesh's collider(s): a box turned about Y gets the strips above,
// anything else (props, cylinders, upright boxes) the single Box3 it always had.
function pushMeshColliders(list, mesh) {
  mesh.updateMatrixWorld(true);
  const start = list.length;
  const g = mesh.geometry, p = g && g.parameters;
  if (g && g.type === 'BoxGeometry' && p && mesh.rotation.y &&
      !mesh.rotation.x && !mesh.rotation.z && mesh.scale.x === 1 && mesh.scale.y === 1 && mesh.scale.z === 1 &&
      (!mesh.parent || (!mesh.parent.rotation.y && mesh.parent.scale.x === 1 && mesh.parent.scale.z === 1))) {
    const wp = new THREE.Vector3(); mesh.getWorldPosition(wp);
    list.push(...turnedBoxColliders(wp.x, wp.y, wp.z, p.width, p.height, p.depth, mesh.rotation.y));
  } else list.push(new THREE.Box3().setFromObject(mesh));
  const surface = mesh.userData.surfaceKind || (mesh.material?.metalness > .5 ? 'metal' : null);
  if (surface) for (let i=start;i<list.length;i++) list[i].surfaceKind=surface;
  const voltMat = voltMaterialOf(mesh, surface);                 // (what the Volt Arc feels)
  for (let i=start;i<list.length;i++) list[i].voltMat=voltMat;
}

let PLAYER_EYE_HEIGHT = 1.65;
let PLAYER_RADIUS = 0.38;
// 🛡️ The juggernaut is twice the size: a higher eye, a wider body (not twice: doorways still have to let him through), and hit
// spheres to match. One place sets all of it, and 1 puts everything back.
let playerBodyScale = 1;
function setPlayerBodyScale(sc) {
  if (sc === playerBodyScale) return;
  const feetY = camera.position.y - (window._crouchEye || PLAYER_EYE_HEIGHT);
  playerBodyScale = sc; PLAYER_EYE_HEIGHT = 1.65 * sc; PLAYER_RADIUS = 0.38 * (1 + (sc - 1) * 0.6);
  window._crouchEye = PLAYER_EYE_HEIGHT; camera.position.y = feetY + PLAYER_EYE_HEIGHT;
}

// Where the player's feet are. The eye is lower while you crouch or slide (window._crouchEye), so they are measured from there.
// A jump out of a slide stands the eye up in one frame while the camera is still down: for a moment the feet would come out UNDER what you just
// left, a crate would stop counting as ground and shove you off its side. So while you rise, the feet are never below where they left the ground
// (_launchFeet, from doJump; forgotten after 200 ms).
function playerFeetY() {
  const f = camera.position.y - (window._crouchEye || PLAYER_EYE_HEIGHT);
  const L = window._launchFeet;
  if (L && f < L.y && slamState && slamState.vel > 0 && Date.now() - L.at < 200) return L.y;
  return f;
}
// Is there floor under (x, z)? Everywhere, except on a map with a void edge, where it stops at the ground's end.
function floorExistsAt(x, z) {
  const v = MAP_VOID[activeMapName];
  if (!v) return true;
  if (v.inside) return v.inside(x, z);                                    // an outline (public/map-shapes.js): the region's own test, exact
  if (v.rects) { for (const r of v.rects) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return true; return false; }   // a harbour: islands of ground
  return Math.abs(x) <= v.halfX && Math.abs(z) <= v.halfZ;
}
// A surface above 14 m is not ground -- that is how a wall top, a roof or a stack stops counting as a floor. The
// outskirts' towers are built to be stood on and say so with box.tall.
function _standable(box) { return (box.max.y > 0.05 || box.sunk === true) && (box.max.y <= 14 || box.tall === true); }   // (sunk: a ledge below floor level, Gridlocked's lower pillars)
// A floor has an underside: on a map with a void you can fall off and drift back in below it, and from there it is no ground. Judged by where your EYES are,
// never your feet: jumping out of a slide, the feet work out to be a metre underground for a moment while you are plainly on top.
const UNDER_EYE_Y = 0.1;
function beneathFloor(eyeY) { return !!MAP_VOID[activeMapName] && eyeY < UNDER_EYE_Y; }
// The smooth surface of a ramp under (x, z) for feet at `feetY`, or null. A ramp is drawn as a wedge and collides as hidden 0.25 m stairs: feet within reach
// of the wedge stand on the wedge, or the view would jolt from stair to stair.
const RAMP_SKIN = 0.2;                 // (whatever tops out within this of the slope is the slope's own stairs)
// Your eyes when you stand on the land at x, z. (Not 1.65: on the big maps that is inside the hill.)
const eyeOnLand = (x, z) => Math.max(0, MAP_TERRAIN[activeMapName]?.(x, z) || 0) + PLAYER_EYE_HEIGHT;
function rampFloorAt(x, z, feetY) {
  // { y: the slope here, over, lip }: the ramp's own stairs, boxes that top out no higher than `over`, and boxes level with `lip`
  // (the platform at the top, whose edge reaches a body's width down the slope and used to hoist you the last bit early) are neither
  // stood on nor bumped into.
  let best = null;
  for (const r of MAP_RAMPS[activeMapName] || []) {
    const along = (x - r.x0) * r.ux + (z - r.z0) * r.uz, side = Math.abs((x - r.x0) * -r.uz + (z - r.z0) * r.ux);
    if (along < -0.1 || along > r.run + 0.1 || side > r.halfW + 0.2) continue;
    const y = Math.max(0, Math.min(r.rise, along * r.tan));
    if (y - feetY > 0.65 || feetY - y > 0.45) continue;
    if (best === null || y > best.y) best = { y, over: Math.min(r.rise + 0.03, y + RAMP_SKIN), lip: r.rise - y <= (PLAYER_RADIUS + 0.35) * r.tan + 0.03 ? r.rise : null };
  }
  const T = MAP_TERRAIN[activeMapName];                                   // rolling ground (Vastlands): the smooth surface is a slope too, its hidden stair boxes are ignored like a ramp's
  if (T) { const y = T(x, z); if (y > 0.02 && feetY - y <= 0.45 && (best === null || y > best.y)) best = { y, over: y + RAMP_SKIN, lip: null }; }
  for (const r of T?.ramps || []) {                                       // the tall ramps and decks on the mountains: smooth slopes that start high up
    const along = (x - r.x0) * r.ux + (z - r.z0) * r.uz, side = Math.abs((x - r.x0) * -r.uz + (z - r.z0) * r.ux);
    if (along < -0.1 || along > r.run + 0.1 || side > r.halfW + 0.2) continue;
    const y = r.y0 + Math.max(0, Math.min(r.rise, along * r.tan));
    if (y - feetY <= 0.65 && feetY - y <= 0.45 && (best === null || y > best.y)) best = { y, over: y + RAMP_SKIN, lip: null };
  }
  return best;
}
function rampOwns(slope, box) { return box.rampStair === true || box.max.y <= slope.over || (slope.lip !== null && Math.abs(box.max.y - slope.lip) < 0.03); }
function getGroundEyeY(px = camera.position.x, pz = camera.position.z, eyeY) {
  const feetY = eyeY === undefined ? playerFeetY() : eyeY - PLAYER_EYE_HEIGHT;
  let groundY = floorExistsAt(px, pz) && !beneathFloor(eyeY === undefined ? camera.position.y : eyeY) ? PLAYER_EYE_HEIGHT : -10000;
  const slope = rampFloorAt(px, pz, feetY);
  if (slope !== null) groundY = Math.max(groundY, slope.y + PLAYER_EYE_HEIGHT);
  for (const box of wallColliders) {
    if (!_standable(box)) continue;
    if (slope !== null && rampOwns(slope, box)) continue;
    if (feetY + 0.35 < box.max.y) continue;
    if (px < box.min.x - PLAYER_RADIUS || px > box.max.x + PLAYER_RADIUS) continue;
    if (pz < box.min.z - PLAYER_RADIUS || pz > box.max.z + PLAYER_RADIUS) continue;
    groundY = Math.max(groundY, box.max.y + PLAYER_EYE_HEIGHT);
  }
  return groundY;
}

function getLandingEyeY(prevEyeY, px = camera.position.x, pz = camera.position.z, currEyeY = camera.position.y) {
  const eye = window._crouchEye || PLAYER_EYE_HEIGHT;
  const prevFeetY = prevEyeY - eye;
  const currFeetY = currEyeY - eye;
  let groundY = getGroundEyeY(px, pz, currEyeY);
  if (floorExistsAt(px, pz) && !beneathFloor(prevEyeY)) groundY = Math.max(groundY, PLAYER_EYE_HEIGHT);   // came down through it this frame, however fast: that is a landing
  const slope = rampFloorAt(px, pz, currFeetY);
  if (slope !== null && prevFeetY >= slope.y - 0.30) groundY = Math.max(groundY, slope.y + PLAYER_EYE_HEIGHT);
  for (const box of wallColliders) {
    if (!_standable(box)) continue;
    if (slope !== null && rampOwns(slope, box)) continue;
    if (px < box.min.x - PLAYER_RADIUS || px > box.max.x + PLAYER_RADIUS) continue;
    if (pz < box.min.z - PLAYER_RADIUS || pz > box.max.z + PLAYER_RADIUS) continue;
    const top = box.max.y;
    if (prevFeetY >= top - 0.30 && currFeetY <= top + 0.45) {
      groundY = Math.max(groundY, top + PLAYER_EYE_HEIGHT);
    }
  }
  return groundY;
}

const PLAYER_HEAD_CLEARANCE = .18;
function resolvePlayerCeiling(prevEyeY) {
  const nextEyeY = camera.position.y;
  if (nextEyeY <= prevEyeY) return false;
  const under = beneathFloor(prevEyeY) && floorExistsAt(camera.position.x, camera.position.z);
  let limit = under ? prevEyeY : Infinity;          // from underneath, the floor is a ceiling
  for (const box of wallColliders) {
    if (prevEyeY + PLAYER_HEAD_CLEARANCE > box.min.y + .025 || nextEyeY + PLAYER_HEAD_CLEARANCE < box.min.y) continue;
    if (camera.position.x <= box.min.x - PLAYER_RADIUS || camera.position.x >= box.max.x + PLAYER_RADIUS
        || camera.position.z <= box.min.z - PLAYER_RADIUS || camera.position.z >= box.max.z + PLAYER_RADIUS) continue;
    limit = Math.min(limit, box.min.y - PLAYER_HEAD_CLEARANCE - .015);
  }
  if (!Number.isFinite(limit)) return false;
  camera.position.y = limit;
  playerYVel = Math.min(0, playerYVel);
  if (slamState) { slamState.vel = Math.min(0, slamState.vel); if (slamState.type === 'jump') slamState.type = 'fall'; }
  window._climbing = false; window._climbArmed = false;
  return true;
}

// How tall the body may stand here: the underside of whatever is overhead, less the head's clearance. Standing up under a low ceiling would put the eye
// inside the slab, and the wall pass would throw the body out through its nearest side.
const MIN_EYE_HEIGHT = 0.5;
function playerHeadroomEye(px = camera.position.x, pz = camera.position.z) {
  const floorY = getGroundEyeY(px, pz) - PLAYER_EYE_HEIGHT;
  let limit = PLAYER_EYE_HEIGHT;
  for (const box of wallColliders) {
    if (box.min.y <= floorY + 0.5) continue;                       // a step or a wall base, not a ceiling
    if (box.min.y - floorY - PLAYER_HEAD_CLEARANCE - 0.02 >= limit) continue;
    if (px <= box.min.x - PLAYER_RADIUS || px >= box.max.x + PLAYER_RADIUS
        || pz <= box.min.z - PLAYER_RADIUS || pz >= box.max.z + PLAYER_RADIUS) continue;
    limit = box.min.y - floorY - PLAYER_HEAD_CLEARANCE - 0.02;
  }
  return Math.max(MIN_EYE_HEIGHT, limit);
}

// 🏃‍♂️ WALL RUNNING (replaces the wall climb). Jump with real momentum (a slide jump, a blast, a ramp: at least 10 m/s, well past a normal run's 7) alongside a tall wall and keep pushing
// forward along it: you run on the wall. Gravity all but lets go of you (a slow sink), the camera rolls hard AWAY from the wall, and you keep your speed -- which bleeds off a little
// every second -- for at most 4 seconds. It ends when the time is up, your speed falls under 6.5 m/s, the wall ends, you let go of forward, or you jump: a wall jump kicks you off the
// wall with your speed. One run per jump (a wall jump gives you another, on a different wall). Run on the left wall and the view rolls right and the other way round (flip WALLRUN_TILT_AWAY).
const WALLRUN_MIN_SPEED = 10, WALLRUN_KEEP_SPEED = 6.5, WALLRUN_MAX_S = 4, WALLRUN_ROLL = 0.44, WALLRUN_SINK = -0.35, WALLRUN_DECAY = 0.5, WALLRUN_TILT_AWAY = true;
window._wallRun = null; window._wallRunSpent = false; window._wallRunLast = null;
function wallRunSurface() {                                   // the tall wall beside the body: { nx, nz, gap } (the normal points from the wall to you), or null
  const x = camera.position.x, z = camera.position.z, feet = playerFeetY();
  let best = null, bd = PLAYER_RADIUS + (modeRules().wallRun?.near ?? 0.34);
  for (const b of wallColliders) {
    if (b.min.y > feet + 0.5 || b.max.y < feet + 1.7) continue;           // it has to stand beside the whole body
    let gap, nx = 0, nz = 0;
    if (z > b.min.z + 0.05 && z < b.max.z - 0.05 && (x <= b.min.x || x >= b.max.x)) { nx = x <= b.min.x ? -1 : 1; gap = nx < 0 ? b.min.x - x : x - b.max.x; }
    else if (x > b.min.x + 0.05 && x < b.max.x - 0.05 && (z <= b.min.z || z >= b.max.z)) { nz = z <= b.min.z ? -1 : 1; gap = nz < 0 ? b.min.z - z : z - b.max.z; }
    else continue;
    if (gap < bd) { bd = gap; best = { nx, nz, gap }; }
  }
  return best;
}
function wallRunEnd(spent) {                                   // you keep the speed you had, in the air, until you land
  const w = window._wallRun; if (!w) return;
  window._wallRun = null;
  _extVel.x = w.tx * w.speed * 0.9; _extVel.z = w.tz * w.speed * 0.9; window._blastCarry = true;
  window._wallRunLast = { nx: w.nx, nz: w.nz, at: Date.now() };
  if (spent) window._wallRunSpent = true;
}
function wallRunLand() { window._wallRun = null; window._wallRunSpent = false; window._wallRunLast = null; }
function wallRunJump() {                                       // Space while running: off the wall, with your speed
  const w = window._wallRun; if (!w) return false;
  window._wallRun = null; window._wallRunSpent = false;
  window._wallRunLast = { nx: w.nx, nz: w.nz, at: Date.now() };
  _extVel.x = w.nx * 7 + w.tx * w.speed * 0.85; _extVel.z = w.nz * 7 + w.tz * w.speed * 0.85; window._blastCarry = true;
  slamState = { vel: JUMP_VEL * 0.85, type: 'jump' }; playerYVel = 0; airTime = 0; window._climbArmed = true;
  playSoundEvent('footstep', { volume: 0.6, pitch: 1.4, minGap: 60 }); spawnHitParticle(camera.position.clone().setY(camera.position.y - 1.0));
  return true;
}
const _wallRunWay = new THREE.Vector3();
function wallRunStep(dt, dir) {                                // called every airborne frame; true while you are running on a wall this frame
  if (isDead || adminFlyActive() || pilotedVehicle || window._mapLadder || thornRooted()) { window._wallRun = null; return false; }
  const hasDir = !!dir && dir.lengthSq() > 0.01;
  let w = window._wallRun;
  if (!w) {
    if (!window._climbArmed || window._wallRunSpent || !hasDir) return false;
    const sp = Math.hypot(playerVelocity.x, playerVelocity.z);
    if (sp < (modeRules().wallRun?.from ?? WALLRUN_MIN_SPEED)) return false;      // it takes real momentum
    const s = wallRunSurface(); if (!s) return false;
    const L = window._wallRunLast; if (L && Date.now() - L.at < 1500 && L.nx === s.nx && L.nz === s.nz) return false;      // not the wall you just kicked off
    if ((playerVelocity.x * s.nx + playerVelocity.z * s.nz) / sp < -0.55) return false;                                  // head-on is a crash, not a run
    let tx = -s.nz, tz = s.nx; if (playerVelocity.x * tx + playerVelocity.z * tz < 0) { tx = -tx; tz = -tz; }
    if (tx * dir.x + tz * dir.z < 0.2) return false;           // and you have to be pushing along it
    const rx = Math.cos(euler.y), rz = -Math.sin(euler.y), side = (-s.nx * rx - s.nz * rz) >= 0 ? 1 : -1;                  // +1: the wall is on your right
    w = window._wallRun = { nx: s.nx, nz: s.nz, tx, tz, speed: Math.min(26, Math.abs(playerVelocity.x * tx + playerVelocity.z * tz)), t: 0, side, fx: 0 };
    _extVel.x = _extVel.z = 0; window._blastCarry = false;
    playSoundEvent('footstep', { volume: 0.7, pitch: 1.2, minGap: 60 });
  }
  w.t += dt; airTime = 0;                                      // (the air's growing pull starts over: it is not falling)
  const s = wallRunSurface();
  if (!s || s.nx !== w.nx || s.nz !== w.nz) { wallRunEnd(true); return false; }        // the wall ran out
  w.speed = Math.max(0, w.speed - WALLRUN_DECAY * dt);
  if (w.t > WALLRUN_MAX_S || w.speed < (modeRules().wallRun?.keep ?? WALLRUN_KEEP_SPEED) || !hasDir || tx_dot(dir, w) < 0) { wallRunEnd(true); return false; }
  _extVel.x = _extVel.z = 0;
  moveWithWalls(_wallRunWay.set(w.tx, 0, w.tz), w.speed * dt);
  const adj = s.gap - (PLAYER_RADIUS + 0.02), k = Math.min(1, dt * 8);                   // stay against the face
  camera.position.x -= w.nx * adj * k; camera.position.z -= w.nz * adj * k;
  w.fx += dt;
  if (w.fx > 0.22) { w.fx = 0; playSoundEvent('footstep', { volume: 0.45, pitch: 1.45, minGap: 90 }); spawnHitParticle(camera.position.clone().setY(camera.position.y - 1.3).addScaledVector(new THREE.Vector3(-w.nx, 0, -w.nz), 0.4)); }
  return true;
}
function tx_dot(dir, w) { return dir.x * w.tx + dir.z * w.tz; }
const wallRunSide = () => { const w = window._wallRun; return w ? WALL_SIDES.findIndex(s => s && s.nx === w.nx && s.nz === w.nz) : 0; };      // (0: on no wall)
function wallRunRoll() {                                       // the view rolls hard AWAY from the wall (set WALLRUN_TILT_AWAY false to lean into it)
  const w = window._wallRun; if (!w || isDead) return 0;
  return (WALLRUN_TILT_AWAY ? 1 : -1) * w.side * WALLRUN_ROLL * Math.min(1, w.t / 0.15);
}

function isPlayerGrounded() {
  return playerFeetY() <= getGroundEyeY() - PLAYER_EYE_HEIGHT + (gliding ? 0.3 : 0.04) &&          // (gliding, your knees bend at once: momentum.js)
    playerYVel <= 0 && (!slamState || slamState.vel <= 0);
}

function wallKickNormal(position, feet, colliders = wallColliders) {
  let distance = PLAYER_RADIUS + .24, best = null;
  const x = position.x, z = position.z;
  for (const b of colliders) {
    if (b.max.y < feet + .65 || b.min.y > feet + .75 || b.max.y - b.min.y < 1.10) continue;
    let gap, nx = 0, nz = 0;
    if (z > b.min.z + .03 && z < b.max.z - .03 && (x <= b.min.x || x >= b.max.x)) {
      nx = x <= b.min.x ? -1 : 1; gap = nx < 0 ? b.min.x - x : x - b.max.x;
    } else if (x > b.min.x + .03 && x < b.max.x - .03 && (z <= b.min.z || z >= b.max.z)) {
      nz = z <= b.min.z ? -1 : 1; gap = nz < 0 ? b.min.z - z : z - b.max.z;
    }
    if (gap !== undefined && gap < distance) { distance = gap; best = { x:nx, z:nz }; }
  }
  return best;
}

function tryPlayerWallKick() {
  if (window._wallRun) return wallRunJump();                       // Space while wall running: off the wall, with your speed
  if (wallKickUsed || isDead || !window._climbArmed || adminFlyActive() || pilotedVehicle ||
      window._mapLadder || slamState?.type === 'slam') return false;
  const normal = wallKickNormal(camera.position, playerFeetY());
  if (!normal) return false;
  wallKickUsed = true;
  const tangent = normal.x ? playerVelocity.z : playerVelocity.x;
  const carry = Math.max(-3.5, Math.min(3.5, tangent * .42));
  _extVel.x = normal.x * 9 + Math.abs(normal.z) * carry;
  _extVel.z = normal.z * 9 + Math.abs(normal.x) * carry;
  slamState = { vel: JUMP_VEL * .78, type:'jump' };
  playerYVel = airTime = 0;
  window._climbing = window._climbArmed = false; window._slideUntil = 0;
  return true;
}

// 🧱 Move the player in steps of at most 0.25 m, resolving walls after each: a longer step (a dash, a slide, a slow frame) could carry you past the
// middle of a wall, and then the shortest way out is the far side.
const MAX_MOVE_STEP = 0.25;
const RAMP_LAUNCH_MAX = 6;    // extra m/s up from a ramp slide-jump, however fast the slide
const RAMP_JUMP_VEL_MULT = Math.SQRT2;   // a ramp jump goes 2x as HIGH as it did (apex = v^2 / 2g, so 1.414x the upward speed)
function moveWithWalls(dir, dist) {
  if (!(dist > 0)||thornRooted()) return;
  const n = Math.min(120, Math.max(1, Math.ceil(dist / MAX_MOVE_STEP)));
  const d = dist / n;
  for (let i = 0; i < n; i++) {
    camera.position.addScaledVector(dir, d);
    if (n > 1) resolveWallCollisions();
  }
}

function resolveWallCollisions() {
  const RADIUS = PLAYER_RADIUS; // player footprint radius
  let px = camera.position.x;
  let pz = camera.position.z;
  let feetY = playerFeetY();
  const slope = rampFloorAt(px, pz, feetY);
  if (slope !== null && slope.y > feetY) { camera.position.y = slope.y + (window._crouchEye || PLAYER_EYE_HEIGHT); feetY = slope.y; }   // up the wedge, not up its stairs
  const py = camera.position.y;
  for (const box of wallColliders) {
    if (feetY >= box.max.y - 0.08 || box._brick) continue;     // (the Trowel's wall can stand at any angle: it does its own pushing)
    if (slope !== null && rampOwns(slope, box)) continue;
    // Quick vertical cull — player occupies y ∈ [0.65, 2.65]
    if (py + PLAYER_HEAD_CLEARANCE <= box.min.y || feetY >= box.max.y) continue;
    // Expand box horizontally by player radius (Minkowski sum)
    const exMinX = box.min.x - RADIUS;
    const exMaxX = box.max.x + RADIUS;
    const exMinZ = box.min.z - RADIUS;
    const exMaxZ = box.max.z + RADIUS;
    if (px <= exMinX || px >= exMaxX || pz <= exMinZ || pz >= exMaxZ) continue;
    if (box.max.y > feetY && box.max.y <= feetY + 0.65) {
      camera.position.y = box.max.y + (window._crouchEye || PLAYER_EYE_HEIGHT);
      feetY = box.max.y;
      continue;
    }
    // Inside — find smallest push-out distance and eject on that axis
    const dLeft  = px - exMinX;
    const dRight = exMaxX - px;
    const dFront = pz - exMinZ;
    const dBack  = exMaxZ - pz;
    const minD = Math.min(dLeft, dRight, dFront, dBack);
    // Deep inside something that starts above the knees is a head in a ceiling, not a body in a wall (a walk into a
    // wall is at most a step deep): lower the head under it. The way out sideways is the far edge of a roof.
    if (minD > 0.6 && box.min.y > feetY + 0.5) {
      camera.position.y = Math.min(camera.position.y, box.min.y - PLAYER_HEAD_CLEARANCE - 0.015);
      continue;
    }
    if      (minD === dLeft)  px = exMinX;
    else if (minD === dRight) px = exMaxX;
    else if (minD === dFront) pz = exMinZ;
    else                      pz = exMaxZ;
  }
  camera.position.x = px;
  camera.position.z = pz;
  window.PVP_TROWEL?.collide(RADIUS);
}

// feetY: how high the feet of whoever moves are. 0 for bots, who stand on the floor.
function resolvePosCollisions(px, pz, feetY = 0) {
  const RADIUS = PLAYER_RADIUS;
  for (const box of wallsAt(px, pz)) {
    if (feetY >= box.max.y - 0.08) continue;
    // A slab overhead (a roof, a deck, a bridge) is not in the way, only what overlaps the body is: or every bot under it is pushed out to its edge.
    if (box.min.y >= feetY + 1.8) continue;
    const exMinX = box.min.x - RADIUS, exMaxX = box.max.x + RADIUS;
    const exMinZ = box.min.z - RADIUS, exMaxZ = box.max.z + RADIUS;
    if (px <= exMinX || px >= exMaxX || pz <= exMinZ || pz >= exMaxZ) continue;
    const dL = px - exMinX, dR = exMaxX - px, dF = pz - exMinZ, dB = exMaxZ - pz;
    const m = Math.min(dL, dR, dF, dB);
    if (m === dL) px = exMinX; else if (m === dR) px = exMaxX;
    else if (m === dF) pz = exMinZ; else pz = exMaxZ;
  }
  return [px, pz];
}

// ── Map Groups ──────────────────────────────────────────────────────────────
const MAP_GROUPS = {};
// Where each side starts on a map that names it, and the places a map wants called out. The builders below fill them in.
var MAP_SPAWNS = {}, MAP_POIS = {}, MAP_LADDERS = {};
// Wall-less maps (OUTSKIRTS). MAP_BOT_BOUNDS: the old arena, which is where bots stay. MAP_VOID: the map has a real
// edge -- floor exists only inside {halfX, halfZ}; past it you fall, and below killY you are gone.
var MAP_BOT_BOUNDS = {}, MAP_VOID = {};
// Every map that can be played, and those the random draw skips. server.js has the same two lists: it picks the map.
const MAP_IDS = ['blank', 'urban', 'warehouse', 'forest', 'vietnam', 'volcano', 'cyber', 'desert', 'tundra', 'space', 'airport', 'trenches', 'chernobyl', 'refinery', 'skydock', 'sewer', 'gravity_lab', 'glassworks', 'carrier', 'overgrowth', 'orbital_station', 'foundry', 'carnival', 'biosphere', 'lockdown', 'studio', 'temple', 'holiday', 'labyrinth', 'arena', 'opera', 'doomsday', 'train', 'dreamscape', 'pearl_harbor', 'titanic', 'supermarket', 'pyongyang', 'traffic_cone_republic', 'flying_moai', 'big_arena', 'super_arena', 'big_harbor', 'storm_pier', 'pinball_arcade', 'laser_vault', 'cargo_belts', 'gale_peaks', 'magma_rise', 'neon_tokyo', 'sky_arena', 'shipyard', 'battleground', 'atoll', 'duel_grid', 'duel_crossroads', 'duel_pillars', 'duel_platform', 'duel_alley', 'duel_cells', 'duel_loft', 'duel_yard'];
const THIN_MAPS = new Set([]);
// ⚔️ Plain arenas for two, dealt only to 1v1 and kept out of every other random draw. The four big ones (144 x 224 m) are for 2v2 now and then, the small
// ones (56 x 88 m, ten seconds from spawn to spawn) for 1v1.
const DUEL_BIG_IDS = ['duel_grid', 'duel_crossroads', 'duel_pillars', 'duel_platform'];
const DUEL_SMALL_IDS = ['duel_alley', 'duel_cells', 'duel_loft', 'duel_yard'];
const DUEL_MAP_IDS = DUEL_BIG_IDS.concat(DUEL_SMALL_IDS);
const DUEL_ONLY_MAPS = new Set(DUEL_MAP_IDS);
// The original graybox test maps stay loaded for Battle Simulator, not normal map selection.
const GB_TINY_IDS = ['gb_duel_yard', 'gb_split_cover', 'gb_boxyard', 'gb_l_block'];     // graybox maps, 1v1 - 2v2
const GB_SMALL_IDS = ['gb_center_ramp', 'gb_ring_walk', 'gb_overpass', 'gb_crossroads'];    // 1v1 - 3v3
const GB_MEDIUM_IDS = ['gb_factory', 'gb_arc_hall', 'gb_terrace', 'gb_cargo'];   // 1v1 - 3v3
const GB_LARGE_IDS = ['gb_three_lanes', 'gb_dual_bridge', 'gb_pentagon', 'gb_hub'];    // 3v3 - 5v5
const GB_MAP_IDS = GB_TINY_IDS.concat(GB_SMALL_IDS, GB_MEDIUM_IDS, GB_LARGE_IDS);
MAP_IDS.push(...GB_MAP_IDS);
const CONCEPT_SMALL_IDS = ['corner_yard', 'split_plaza', 'warehouse_box', 'overlook', 'shift_maze', 'launch_pad', 'rotator', 'low_grav'];
const CONCEPT_MEDIUM_IDS = ['bridgeworks', 'courtyard', 'double_ramp', 'atrium', 'multi_level_yard', 'reactor_core', 'grid_trenches', 'skybridge'];
const CONCEPT_LARGE_IDS = ['three_lanes', 'central_tower', 'crossroads', 'ring_fortress', 'industrial_complex', 'canyon_ridge', 'fortress_keep', 'space_dock'];
const CONCEPT_MAP_IDS = CONCEPT_SMALL_IDS.concat(CONCEPT_MEDIUM_IDS, CONCEPT_LARGE_IDS);
MAP_IDS.push(...CONCEPT_MAP_IDS);
const TEN_MAP_IDS = ['iron_harbor', 'siegebreaker', 'dead_city', 'fracture_canyon', 'megaforge', 'titan_carrier'];   // the six 10v10 block maps (buildTenMap)
MAP_IDS.push(...TEN_MAP_IDS);
// 🆕 The maps are being remade: every map made before this is ARCHIVED (still built, never dealt), and every normal mode plays the new ones.
// Each stands in map-list.js (and in server.js); archived layouts stay out of rotation.
const NEW_MAP_IDS = [];                                                        // (map-list.js fills it: addMap)
const GRID_MAP_IDS = CONCEPT_MAP_IDS.concat(TEN_MAP_IDS, GB_MAP_IDS);
const ARCHIVED_MAP_IDS = new Set(MAP_IDS);
// A picked map only counts in the mode it was made for: a duel map left over from a 1v1 is 'auto' anywhere else.
// Which map a pick means in a mode: a duel map is 1v1's (anywhere else the pick counts as random). It is what
// spawnGameBots resolves the map from, so it has to keep the duel map the VOTE chose (lobbyStart puts it in
// selectedMap); returning 'auto' for it here re-rolled a random duel map and ignored the vote.
function effectivePickedMap(modeId, map) {
  if (map !== 'auto' && !MAP_IDS.includes(map) && !MAP_GROUPS[map]) return 'auto';
  if (DUEL_ONLY_MAPS.has(map) && modeId !== '1v1' && modeId !== '2v2') return 'auto';
  if (ARCHIVED_MAP_IDS.has(map)) return 'auto';
  if ((CONCEPT_MAP_IDS.includes(map) || TEN_MAP_IDS.includes(map) || NEW_MAP_IDS.includes(map)) && !mapPoolForMode(modeId).includes(map)) return 'auto';
  return map;
}
const BIG_NEW_MAP_IDS = [], FIVE_NEW_MAP_IDS = [];                              // 10v10's own maps and 5v5's (map-list.js: pools)
function mapPoolForMode(modeId) {
  // Only the new maps are dealt; large-team layouts stay in 10v10. Mirrors server.js.
  const koth = m => m === 'vastlands' || m === 'volcano_isle' || m === 'island_war' || m === 'hill_country';                    // far too big for a team fight: King of the Hill's alone
  const big = BIG_NEW_MAP_IDS.filter(m => MAP_GROUPS[m] && !koth(m));
  if (modeId === '10v10' && big.length) return big;
  const rest = NEW_MAP_IDS.filter(m => !BIG_NEW_MAP_IDS.includes(m) && !FIVE_NEW_MAP_IDS.includes(m) && !koth(m));
  if (modeId === '5v5') return rest.concat(FIVE_NEW_MAP_IDS.filter(m => !koth(m)));
  // 1v1, 2v2 and 3v3 share one pool: the main maps and the 3v3 pack together (Andy). Mirrors server.js.
  return (modeId === '1v1' || modeId === '2v2' || modeId === '3v3') ? rest.concat(NEW_MAP_IDS.filter(m => /^v3_/.test(m))) : rest;
}
function randomMapForMode(modeId) {
  const pool = mapPoolForMode(modeId);
  return pool[Math.floor(Math.random() * pool.length)];
}
// What a player asks the lobby for before anyone is found: nothing. Every lobby match picks its map by a vote once the
// people are known (see the map vote, below), so there is no map to ask for up front.
function lobbyPrePick(modeId, map) { return 'auto'; }

const MAP_COLLIDERS = {};
const MAP_BOUNDS = {};
// 📐 A slope is a smooth wedge over a staircase of hidden steps. A map registers each one here (its footprint, the way it climbs, rise / run), so that
// a slide gains speed going down it and a slide-jump launches you up it.
const MAP_RAMPS = {};
const MAP_TERRAIN = {};     // map -> (x, z) => ground height: rolling hills (public/vast-maps.js); its colliders are hidden 0.3 m stairs under the smooth surface
// Where the straight line a->b first goes under the rolling ground, as a fraction of the way (Infinity: it never does).
function terrainHit(ax, ay, az, bx, by, bz) {
  const T = MAP_TERRAIN[activeMapName];
  if (!T) return Infinity;
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5));
  for (let i = 1; i <= n; i++) { const t = i / n; if (ay + (by - ay) * t < T(ax + (bx - ax) * t, az + (bz - az) * t) - 0.02) return t; }
  return Infinity;
}
// Where something in flight meets a hillside (`lift` = its own radius): how far along, the spot, and which way the ground faces
function terrainContact(from, to, lift = 0) {
  const T = MAP_TERRAIN[activeMapName];
  if (!T) return null;
  const t = terrainHit(from.x, from.y - lift, from.z, to.x, to.y - lift, to.z);
  if (t > 1) return null;
  const point = from.clone().lerp(to, t), x = point.x, z = point.z; point.y = T(x, z) + lift;
  return { t, point, normal: new THREE.Vector3(T(x - 1, z) - T(x + 1, z), 2, T(x, z - 1) - T(x, z + 1)).normalize() };
}
function registerRamp(mapName, r) {
  const len = Math.hypot(r.ux, r.uz) || 1;
  (MAP_RAMPS[mapName] ||= []).push({ ...r, ux: r.ux / len, uz: r.uz / len, tan: r.rise / r.run });
}
// Height of a ramp's surface at (x, z), or null when that point is off the ramp.
function rampSurfaceAt(r, x, z) {
  const along = (x - r.x0) * r.ux + (z - r.z0) * r.uz;
  const side = Math.abs((x - r.x0) * -r.uz + (z - r.z0) * r.ux);
  if (along < -0.1 || along > r.run + 0.1 || side > r.halfW) return null;
  return Math.max(0, Math.min(r.rise, along * r.tan));
}
function botGroundYAt(x, z, fromY = 0, stepUp = 0.95, dropReach = 1.25) {
  let ground = MAP_TERRAIN[activeMapName] ? MAP_TERRAIN[activeMapName](x, z) : 0;
  for (const r of MAP_RAMPS[activeMapName] || []) {
    const y = rampSurfaceAt(r, x, z);
    if (y == null) continue;
    if (y <= fromY + stepUp && fromY - y <= dropReach) ground = Math.max(ground, y);
  }
  for (const box of wallsAt(x, z)) {
    if (!_standable(box)) continue;
    if (x < box.min.x - PLAYER_RADIUS || x > box.max.x + PLAYER_RADIUS) continue;
    if (z < box.min.z - PLAYER_RADIUS || z > box.max.z + PLAYER_RADIUS) continue;
    const top = box.max.y;
    if (top <= fromY + stepUp && fromY - top <= dropReach) ground = Math.max(ground, top);
  }
  return ground;
}
// What holds a bot up. botGroundYAt always has the ground at height 0 under everything; on a map with a void there is
// nothing there where the floor stops, and a bot over such a gap has nothing under it (it used to stroll across on air).
const BOT_NOTHING = -1000;
function botSupportY(x, z, fromY = 0, stepUp = 0.95, dropReach = 1.25) {
  const g = botGroundYAt(x, z, fromY, stepUp, dropReach);
  return g > 0.05 || !MAP_VOID[activeMapName] || floorExistsAt(x, z) ? g : BOT_NOTHING;
}
// A bot watches its footing: a step of its own that ends over a gap is not taken (it slides along the edge instead).
// Only its own steps: whatever throws it out there still drops it.
function botFooting(bot, x, z, fromX, fromZ) {
  const sea = MAP_TERRAIN[activeMapName]?.deep;                            // a map with deep water: nobody on foot walks into it
  if (sea && !bot._padFlight && sea(x, z) && !sea(fromX, fromZ)) return !sea(x, fromZ) ? [x, fromZ] : !sea(fromX, z) ? [fromX, z] : [fromX, fromZ];
  if (!MAP_VOID[activeMapName] || bot._padFlight || bot._lobbyVisitor) return [x, z];
  const safe = (a, b) => botSupportY(a, b, bot.y || 0, 1.05, 8) > BOT_NOTHING;
  if (safe(x, z) || !safe(fromX, fromZ)) return [x, z];
  bot._airCarryX = 0; bot._airCarryZ = 0;
  return safe(x, fromZ) ? [x, fromZ] : safe(fromX, z) ? [fromX, z] : [fromX, fromZ];
}
// The ramp the player is standing on (feet on its surface), or null.
function rampUnderPlayer() {
  const list = MAP_RAMPS[activeMapName];
  if (!list) return null;
  const px = camera.position.x, pz = camera.position.z;
  const feet = camera.position.y - (window._crouchEye || PLAYER_EYE_HEIGHT);
  for (const r of list) {
    const along = (px - r.x0) * r.ux + (pz - r.z0) * r.uz;                 // metres up the ramp from its foot
    const side = Math.abs((px - r.x0) * -r.uz + (pz - r.z0) * r.ux);        // metres off the ramp's centre line
    if (along < -0.2 || along > r.run + 0.2 || side > r.halfW + 0.2) continue;
    const surface = Math.max(0, Math.min(r.rise, along * r.tan));
    if (Math.abs(feet - surface) < 0.45) return r;
  }
  return null;
}
// Per-map gimmicks — { damageZones, jumpPads, iceZones, oilZones, lowGravZones } (each is array of {x,z,r})
const MAP_GIMMICKS = {};
let activeMapName = 'fresh_grid';
let activeMapGimmicks = { damageZones: [], jumpPads: [], iceZones: [], oilZones: [], lowGravZones: [] };
const ARCHIVED_LOBBY_MAPS = new Set(['lobby13']);
function isArchivedLobbyMap(name) { return ARCHIVED_LOBBY_MAPS.has(String(name || '')); }

function registerMap(name) {
  if (MAP_GROUPS[name]) return;                 // (on the list already, and now it is being built: see map-loader.js)
  const group = new THREE.Group();
  scene.add(group);
  group.visible = false;
  MAP_GROUPS[name] = group;
  MAP_COLLIDERS[name] = [];
  MAP_GIMMICKS[name] = { damageZones: [], jumpPads: [], iceZones: [], oilZones: [], lowGravZones: [] };
}
function setMapBounds(mapName, width, depth = width) {
  MAP_BOUNDS[mapName] = { halfX: width / 2, halfZ: depth / 2 };
}

registerMap('battlefield');
registerMap('range');
registerMap('obby');
registerMap('parkour');
const rangeMapGroup       = MAP_GROUPS.range;

// 🗺️ The maps from before the remake (ARCHIVED_MAP_IDS) are in old-maps.js, which is not part of the page: only the story campaign, the Battle
// Simulator, an old replay and the admin's map builder still ask for one. needMap(id).then(() => activateMap(id)): it is fetched the first time.
// How a map is fetched and built (listMap, needMap, withMap): map-loader.js.

function activateMap(name) {
  if (!MAP_GROUPS[name] && typeof buildOldMap === 'function') buildOldMap(name);
  finishMap(name);                              // built and dressed, all of it (map-loader.js)
  if (!mapHere(name)) comeWhenItIsHere(name);
  // ⚡ DETACH the other maps, do not merely hide them (#73). three.js skips an
  // invisible subtree when it builds the render list, but updateMatrixWorld
  // recurses unconditionally and renderer.render calls it once a frame — so
  // sixty-three maps sitting in the scene cost 23,287 nodes of matrix walk
  // every frame whether or not anyone can see them. Measured on blank, same
  // camera, identical 171 draw calls either way: 8.0 ms attached, 3.5 ms
  // detached, and scene.updateMatrixWorld alone 5.56 ms → 1.01 ms.
  //
  // Nothing here depends on a map group being in the scene: colliders live in
  // MAP_COLLIDERS and are built at addMapBox time, the killcam raycasts
  // MAP_GROUPS[activeMapName] directly, and nothing iterates scene.children.
  // (matrixWorldAutoUpdate = false on the inactive groups was measured and does
  // nothing — 9.40 → 9.60 ms. Don't.)
  const _target = MAP_GROUPS[name];
  for (const [n, g] of Object.entries(MAP_GROUPS)) {
    const on = (n === name);
    g.visible = on;
    // Only re-home anything if the map asked for actually exists, so a bad
    // name cannot detach all sixty-three and leave a black screen.
    if (!_target) continue;
    if (on) { if (!g.parent) scene.add(g); }
    else if (g.parent) g.parent.remove(g);
  }
  // The haze takes the colour of the sky it hangs under, so a dark map is not wrapped in pale blue.
  if (scene.fog && scene.fog.color && MAP_GROUPS[name] && MAP_GROUPS[name]._skyColor != null) scene.fog.color.setHex(MAP_GROUPS[name]._skyColor);
  if (typeof atmoActivate === 'function') { try { atmoActivate(name); } catch (e) { console.warn('[atmo]', name, e); } }
  try { if (window.PVP_SHAPES) PVP_SHAPES.apply(name); } catch (e) { console.warn('[shape]', name, e); }      // (and the atmosphere's own ground, which is a plane the size of the old floor)
  applyMapLighting(name);
  clearPlantedSpears();                       // last map's spears; their boxes go with the colliders below
  wallColliders.length = 0;
  if (MAP_COLLIDERS[name]) wallColliders.push(...MAP_COLLIDERS[name]);
  activeMapName = name;
  if (trainingDummiesReady) spawnTrainingDummies();
  for (const dest of mapDestructibles) if (dest.mapName === name) {
    dest.hp = dest.maxHp;
    dest.mesh.visible = true;
  }
  resetMapStructures(name);
  activeMapGimmicks = MAP_GIMMICKS[name] || { damageZones: [], jumpPads: [], iceZones: [], oilZones: [], lowGravZones: [] };
  if (typeof MAP_MECH !== 'undefined' && MAP_MECH && MAP_MECH[name]) MAP_MECH[name].reset();
  takeDownOldMaps(name);
  window.PVP_PARTY?.dress();                  // (party-decor.js: flags and balloons, or none)
}

function buildRangeTargetMesh() {
  const group = new THREE.Group();

  // Pole
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), poleMat);
  pole.position.set(0, 1.1, 0);
  group.add(pole);

  // Base
  const baseMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.5), baseMat);
  base.position.set(0, 0.04, 0);
  group.add(base);

  // Board (white backing)
  const boardMat = new THREE.MeshLambertMaterial({ color: 0xf5f5f5 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.05), boardMat);
  board.position.set(0, 2.0, 0);
  group.add(board);

  // Bullseye rings — using flat discs (CylinderGeometry rotated x=PI/2)
  const rings = [
    { r: 0.30, color: 0x242e32, z: 0.035 },
    { r: 0.20, color: 0xf5f2e6, z: 0.075 },
    { r: 0.09, color: 0xe2ac42, z: 0.115 },
  ];
  rings.forEach(({ r, color, z }) => {
    const rm = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, 0.06, 16),
      new THREE.MeshLambertMaterial({ color })
    );
    rm.rotation.x = Math.PI / 2;
    rm.position.set(0, 2.0, z);
    group.add(rm);
  });

  return group;
}


// Shared helper: add a wall/prop to a map and register its collider
function addMapBox(mapName, x, y, z, w, h, d, color, rotY = 0, opacity = 1, surface = null) {
  const mat = new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rotY) m.rotation.y = rotY;
  m.userData.mapStatic = true;        // may be baked into a merged draw call (#66)
  if (surface) m.userData.surfaceKind=surface;
  MAP_GROUPS[mapName].add(m);
  m.updateMatrixWorld(true);
  pushMeshColliders(MAP_COLLIDERS[mapName], m);
  return m;
}

function addMapGround(mapName, color, gridColor) {
  setMapBounds(mapName, 100, 100);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshLambertMaterial({ color }));
  ground.rotation.x = -Math.PI / 2;
  MAP_GROUPS[mapName].add(ground);
  if (gridColor != null) {
    const grid = new THREE.GridHelper(100, 50, gridColor, gridColor);
    grid.position.y = 0.01;
    MAP_GROUPS[mapName].add(grid);
  }
}
function addOuterWalls(mapName, color) {
  [[100,12,1,0,6,-50],[100,12,1,0,6,50],[1,12,100,-50,6,0],[1,12,100,50,6,0]].forEach(([w,h,d,x,y,z]) => {
    addMapBox(mapName, x, y, z, w, h, d, color);
  });
}

// ── 🧟 THE TUNNEL: the map Zombie Survival was played on (ARCHIVED: Zombie Tower plays in THE TOWER now; this is kept, not built) ── ──────────────────────────────────────────────────
const MAP_ZOMBIE_WAKE = {};
const MAP_ZOMBIE_LAMPS = {};   // where the tunnel's lamps hang (z of each section): a few real lights are moved to the ones nearest you
// (archived: Zombie Tower plays in THE TOWER now; call buildZombieTunnel() and point GAME_MODE_CONFIGS.zombies.forcedMap at 'zombie_tunnel' to bring the endless tunnel back)

// ── 🧵 One draw call per colour, per map ────────────────────────────────────
// A map is cheap in triangles and ruinous in draws, so every static box is baked into one shape per paint. What may be baked is what addMapBox built
// (it tags its meshes): the moving parts of a map are built by hand and never tagged, and what can be shot to pieces is held back.
// Nothing else cares: bullets meet wallColliders, and the killcam's look for walls works the same.
function _meshesHeldByMechanics() {
  const held = new Set();
  for (const d of mapDestructibles) d.mesh?.traverse(o => { if (o.isMesh) held.add(o); });
  return held;
}
// Paints are alike when everything you can see of them is. Shared metre-scaled surface pictures can be joined with their UVs intact; custom artwork and
// things with several paints keep their own draw. (weatherMapGroup swaps every opaque Lambert for a cached vertexColors Phong when a map loads.)
function _paintKey(o) {
  const m = o.material, a = o.geometry?.attributes;
  if (!m || Array.isArray(m) || !a?.position || (m.map && (!m.map.userData.mapSurface || !a.uv)) || (m.vertexColors && !a.color)) return null;
  if (!m.isMeshLambertMaterial && !m.isMeshPhongMaterial && !(m.isMeshBasicMaterial && !m.transparent)) return null;
  return [m.type, m.color.getHex(), m.transparent, +m.opacity.toFixed(3), m.depthWrite, m.blending, m.fog, m.flatShading, m.vertexColors, m.shininess | 0, m.specular?.getHex(), m.side,
    m.map?.uuid, m.emissive?.getHex(), m.emissiveIntensity, o.castShadow, o.receiveShadow, o.renderOrder, o.userData.mapGlow].join('|');
}
function mergeMapStatics(name, held) {
  const group = MAP_GROUPS[name];
  if (!group || group._merged) return 0;
  group.updateMatrixWorld(true);
  const home = group.matrixWorld.clone().invert(), alike = new Map();
  group.traverse(o => {
    // (hidden on purpose: addRamp builds its slope out of step boxes that exist only to be collided with)
    if (!o.isMesh || !o.userData?.mapStatic || o.visible === false || held.has(o)) return;
    const key = _paintKey(o); if (key) (alike.get(key) || alike.set(key, []).get(key)).push(o);
  });
  let saved = 0;
  for (const list of alike.values()) {
    if (list.length < 2) continue;
    const first = list[0], mat = first.material;
    const mesh = new THREE.Mesh(PVP_DRAW.join(list.map(o => ({ geometry: o.geometry, matrix: home.clone().multiply(o.matrixWorld) })), { uv: !!mat.map, color: mat.vertexColors }), mat);
    mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow; mesh.renderOrder = first.renderOrder;
    mesh.userData.mapMerged = true; if (first.userData.mapGlow) mesh.userData.mapGlow = true;
    // The paints are NOT disposed: weatherMapGroup hands out cached ones, so another box, on another map, may be using the same.
    for (const o of list) { o.removeFromParent(); o.geometry.dispose(); }
    group.add(mesh); saved += list.length - 1;
  }
  group._merged = true;
  return saved;
}
// After dressThemeMap has run for the map (it finds the boxes it decorates by the tags noteMapBoxes put on each one), the first time it is played.
let _mapDrawsSaved = 0;
function mergeMapOnActivate(name) {
  const group = MAP_GROUPS[name];
  if (!group || group._merged) return;
  try { _mapDrawsSaved += mergeMapStatics(name, _meshesHeldByMechanics()); }
  catch (e) { console.warn('[merge]', name, e); }
}

// ──────────────────────────────────────────────────────────────────────────
// M4 TOWERS: dark, tight, roofed kill-race arenas of two, three and four storeys (the taller, the wider). Every corner is a climb of
// small steps from floor to floor; every upper floor is four decks round an open middle, so downstairs can shoot up.
// ──────────────────────────────────────────────────────────────────────────
const M4_TOWER_MAP_NAMES = new Set(['m4_tower', 'm4_tower_big', 'm4_tower_super']);
for (const id of M4_TOWER_MAP_NAMES) registerMap(id);

// ──────────────────────────────────────────────────────────────────────────
// BASE RAID — PvE compound assault. Player and allies start outside the south
// breach; guards fill the courtyard, towers, barracks and command building.
// ──────────────────────────────────────────────────────────────────────────
registerMap('base_raid');

function mapBlastDamage(origin, target, ignoredCollider) {
  const delta = target.clone().sub(origin), distance = delta.length();
  if (distance >= 7) return 0;
  const ray = new THREE.Ray(origin, delta.normalize()), hit = new THREE.Vector3();
  if (wallColliders.some(c => c !== ignoredCollider && ray.intersectBox(c, hit) && hit.distanceTo(origin) < distance - 0.15)) return 0;
  return Math.round(100 * (1 - distance / 7));
}


// 🛋️ LOBBY 13: a place to hang out, with a marked pit for a 1v1 at the side.
registerMap('lobby13');

const mapDestructibles = []; // [{ mesh, hp, maxHp, type, mapName, onDestroy }]

// 🎢 MAPS THAT FIGHT BACK. What moves lives in MAP_MECH[map] = { reset(), update(dt) }, run by the main loop for the map you are on; what stands still
// (jump pads, damage zones) is in MAP_GIMMICKS.
var MAP_MECH = {};
function updateMapMechanics(dt) {
  const M = MAP_MECH[activeMapName];
  if (M) M.update(Math.min(dt, 0.1));
}
function _mechHurtBot(bot, dmg, hazardId) {
  if (!bot || bot.dead) return;
  bot.hp -= dmg;
  const bm = remoteMeshes[bot.id];
  if (bm) { trackTotalDamage(bot.id, dmg, bm); spawnHitParticle(bm.position.clone().setY(1.0)); }
  if (bot.hp <= 0) killBotByHazard(bot, hazardId);
}

// ── the maps drawn in this file ──

// buildLobby13Map();   (the old Lobby 13, kept: the home lobby is now The Nexus, built by public/nexus-lobby.js)

function mapLadderPose(ladder) {
  ladder.anchor.updateWorldMatrix(true,false);
  const box = new THREE.Box3().setFromObject(ladder.anchor);
  const center = ladder.anchor.getWorldPosition(new THREE.Vector3());
  const normal = ladder.anchor.getWorldDirection(new THREE.Vector3()); normal.y = 0; normal.normalize();
  return { x:center.x,z:center.z,bottom:box.min.y,top:box.max.y,normal,width:ladder.width };
}

function updateMapLadderMove(dt, input) {
  const ladders = MAP_LADDERS[activeMapName] || [];
  let ladder = window._mapLadder;
  if (isDead || thornRooted() || slamState || (window._slideUntil && Date.now() < window._slideUntil) || (adminCheats.fly && currentUser?.isAdmin)      // (whoever slides does not take hold of a ladder)
      || Math.hypot(_extVel.x,_extVel.z) > 4 || (ladder && !ladders.includes(ladder))) {
    window._mapLadder = null; return false;
  }
  if (Date.now() < (window._ladderDetachUntil || 0)) return false;
  if (ladder) {
    const p = mapLadderPose(ladder), feet = playerFeetY();
    if (Math.hypot(camera.position.x-p.x,camera.position.z-p.z)>p.width+1.5 || feet<p.bottom-1 || feet>p.top+1) {
      window._mapLadder = null; return false;
    }
  }
  if (!ladder) {
    for (const candidate of ladders) {
      const p = mapLadderPose(candidate), dx = camera.position.x-p.x, dz = camera.position.z-p.z;
      const sideways = Math.abs(dx*p.normal.z-dz*p.normal.x), front = dx*p.normal.x+dz*p.normal.z;
      const feet = playerFeetY();
      if (sideways > p.width/2+.25 || front < -.15 || front > 1 || feet < p.bottom-.35 || feet > p.top+.2) continue;
      if (input.dot(p.normal) > -.15 && !(keys['KeyS'] || joyDir.y > .15)) continue;
      if (candidate.locked) { if (candidate.onBlocked) candidate.onBlocked(candidate); continue; }   // (a shut hatch: see the tower)
      ladder = candidate; window._mapLadder = ladder; break;
    }
  }
  if (!ladder) return false;
  const p = mapLadderPose(ladder), eye = window._crouchEye || PLAYER_EYE_HEIGHT;
  if (keys['Space'] || window._mobileJump) {
    window._mapLadder = null; window._ladderDetachUntil = Date.now()+450;
    window._prevSpaceDown = true; window._mobileJump = false; playerYVel = 6.5;
    _extVel.x = (input.lengthSq() ? input.x : p.normal.x)*5;
    _extVel.z = (input.lengthSq() ? input.z : p.normal.z)*5;
    return false;
  }
  const upward = (keys['KeyW'] || joyDir.y < -.15) ? 1 : 0;
  const downward = (keys['KeyS'] || joyDir.y > .15) ? 1 : 0;
  const speed = Date.now() < playerRootedUntil ? 0 : 9*Math.max(0,playerFrostSlow)/100;
  playerFrostSlow = Math.min(100,playerFrostSlow+dt*2);
  const feet = THREE.MathUtils.clamp(playerFeetY()+(upward-downward)*speed*dt,p.bottom,p.top);
  camera.position.x = p.x+p.normal.x*.55; camera.position.z = p.z+p.normal.z*.55;
  const previousY = camera.position.y;
  camera.position.y = feet+eye; playerYVel = 0;
  window._slideUntil = 0; window._climbing = true;
  resolvePlayerCeiling(previousY);
  if ((upward && feet >= p.top-.01 && camera.position.y >= p.top+eye-.05) || (downward && feet <= p.bottom+.01)) {
    const top = upward > 0;
    camera.position.x = p.x+p.normal.x*(top ? -1 : .85);
    camera.position.z = p.z+p.normal.z*(top ? -1 : .85);
    camera.position.y = (top ? p.top+.04 : p.bottom)+eye;
    resolveWallCollisions();
    if (top) ladder.stepOff?.(ladder);
    window._mapLadder = null; window._climbing = false; window._ladderDetachUntil = Date.now()+400;
  }
  return true;
}

// ═══ 🎨 MAP THEMES ═══════════════════════════════════════════════════════════
// The grid-concept pass gave every map a layout, in white. This gives every map a place: its own palette (ground,
// walls, cover, decks, trim, accent, sky), its own solid props placed in the open (cars, crates, trees, sandbags,
// pyramids, ice...) and, the first time the map is played, a detail pass over every wall, block and deck -- base and
// cap bands, pilasters, lit and dark windows, rails, stripes, and a motif per theme (vines, snow, neon edges,
// cracks of lava, crenellations, string lights...). The recolour and the props happen at load, before the surface
// pass that weathers the materials; the detail is built on first use as a handful of merged meshes (no colliders:
// it is dressing, not geometry), so a map nobody plays costs nothing.
//   [ground, grid, wall, wall2, cover, deck, trim, accent, sky, motif, props, lit-window]
const _T = (g, gr, w, w2, c, d, t, a, sky, motif, props, wl) => ({ g, gr, w, w2, c, d, t, a, sky, motif, props: props || [], wl: wl ?? 0xffd98a });
const MAP_THEMES = {
  battlefield: Object.assign(_T(0x5f7a45, 0x4f6a39, 0x7b705f, 0x6a6050, 0x6b5d49, 0x8a7d66, 0xc2a45a, 0xb23a2e, 0x9cc4e4, 'nature', ['sandbags', 'trees', 'crates']), { keep: true }),
  range: Object.assign(_T(0x6b7076, 0x565b61, 0x8c929a, 0x777d85, 0x5a6068, 0x9aa0a8, 0xe8c43a, 0xd04a3a, 0xb3d4df, 'industrial', []), {keep:true,customDetail:true}),
  // The Towers keep their own build: dressing only.
  m4_tower:       Object.assign(_T(0x51585c, 0x3c4246, 0x454a50, 0x25282d, 0x5b635f, 0x747b80, 0xa98d55, 0xd8962a, 0x070809, 'neon', [], 0xffc870), { keep: true, tower: true }),
  m4_tower_big:   Object.assign(_T(0x51585c, 0x3c4246, 0x454a50, 0x25282d, 0x5b635f, 0x747b80, 0xa98d55, 0xd8962a, 0x070809, 'neon', [], 0xffc870), { keep: true, tower: true }),
  m4_tower_super: Object.assign(_T(0x51585c, 0x3c4246, 0x454a50, 0x25282d, 0x5b635f, 0x747b80, 0xa98d55, 0xd8962a, 0x070809, 'neon', [], 0xffc870), { keep: true, tower: true }),
};
const _thShade = (hex, f) => { const r = Math.min(255, ((hex >> 16) & 255) * f), g = Math.min(255, ((hex >> 8) & 255) * f), b = Math.min(255, (hex & 255) * f); return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b); };
function _thRng(name) {
  let h = 2166136261; for (let i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// ═══ 🌬️ MAP ATMOSPHERE ═══════════════════════════════════════════════════════════════════════════════════════════
// The layouts are built; this makes them feel like places. Per map (profiles at the bottom of this block):
//   • a ground with a surface -- a tileable detail texture (sand ripples, grass, snow, asphalt, planks...) on a
//     mesh that is gently uneven, with the colour mottled across it, and a scatter of small stones, tufts and rubble;
//   • terrain past the walls (dunes, hills) that fades into the haze, a sky that shades from horizon to zenith with
//     the sun's glow in it, and drifting clouds;
//   • weather in the air round the player -- blown sand, snow, ash, embers, leaves, rain, spray, dust -- that leans
//     into the same wind gusts, which also thin the fog;
//   • and sound: a bed of wind / rain / surf / machinery hum for the place, with its own birds, distant guns,
//     sirens, drips and clanks arriving at random.
// Everything here is dressing: nothing collides, and the ground stays flat for the players' feet (the unevenness is
// only ever DOWN from the floor, a few centimetres, so nobody sinks into it). Colliders and layouts are untouched.
var ATMO = { name: null, gust: 0, gustTarget: 0, gustT: 4, windA: 0.6, t: 0, tex: {}, fx: [], sheets: null, dome: null, clouds: null, fog0: [40, 120], audioT: 0 };
function _anHash(x, z) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function _anSm(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
// value noise: free (period 0) or tileable over Px x Pz lattice cells
function _anN(x, z, Px, Pz, s) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  let x0 = ix, x1 = ix + 1, z0 = iz, z1 = iz + 1;
  if (Px) { x0 = ((ix % Px) + Px) % Px; x1 = (x0 + 1) % Px; }
  if (Pz) { z0 = ((iz % Pz) + Pz) % Pz; z1 = (z0 + 1) % Pz; }
  const o = (s || 0) * 977;
  const a = _anHash(x0 + o, z0), b = _anHash(x1 + o, z0), c = _anHash(x0 + o, z1), d = _anHash(x1 + o, z1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function _anFbm(x, z, oct, s) { let sum = 0, a = 0.5, f = 1, norm = 0; for (let i = 0; i < oct; i++) { sum += a * _anN(x * f, z * f, 0, 0, (s || 0) + i); norm += a; a *= 0.5; f *= 2.03; } return sum / norm; }
// the same, wrapping every `base` cells (octaves double it), for textures that must tile
function _anTile(u, v, base, oct, s) { let sum = 0, a = 0.5, P = base, norm = 0; for (let i = 0; i < oct; i++) { sum += a * _anN(u * P, v * P, P, P, (s || 0) + i); norm += a; a *= 0.5; P *= 2; } return sum / norm; }

