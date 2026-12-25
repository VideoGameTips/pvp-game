// 👑 King of the Hill puts a hundred fighters on one map, and drawing and thinking for all of them every frame is what
// made it crawl. Nobody can tell that somebody 200 m off has no fingers, or thinks a little less often, so:
//  - drawing: the nearest few are drawn in full; the rest wear the same clothes on a simpler body, all drawn together in one go
//  - shadows: only the three next to you throw their own; for the others the simple figures throw it, in one go as well
//  - shots: the glowing trails of everybody's energy guns are drawn in two strokes, and a bullet a street away is left out
//  - thinking: bots near you think every frame, farther ones every third or sixth frame (and then move that much more)
// Only the drawing is swapped, and only while the picture is taken: every bot is still where it is, to be seen, shot and hit.
window.PVP_CROWD = (() => {
const FULL = 14, FULL_DIST = 60, MAX = 128, OWN_SHADOW = 3, HATS = 140, BLOCKS = 1024;      // (hats: beyond that many metres a block of one is smaller than a dot)
let frame = 0, far = null;
const hidden = [], near = [], M = new THREE.Matrix4(), W = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const crowded = () => !!match && match.type === 'br';

// Everybody far away, in their own clothes: one shape holding a long gun, one picture with everybody's clothes on it, and one block for all hats and beaks.
function farPeople() {
  const ACROSS = 8, WIDE = 128, HIGH = 64, sheet = document.createElement('canvas'), looks = new Map(); sheet.width = ACROSS * WIDE; sheet.height = ACROSS * HIGH;
  const on = sheet.getContext('2d'), map = new THREE.CanvasTexture(sheet); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.NearestMipmapNearestFilter;
  function lookOf(id) {                                 // where their clothes are on the picture, and what they wear on top
    const art = PIXEL_SKINS[id] || PIXEL_SKINS.blank_red, had = looks.get(art._id); if (had) return had;
    const place = looks.size % (ACROSS * ACROSS), x = place % ACROSS * WIDE, y = Math.floor(place / ACROSS) * HIGH;
    const worn = PVP_PEOPLE.wornBlocks(art.sheetDimensions || BLANK, art.worn).map(b => ({ tint: b.tint, at: b.place.multiply(new THREE.Matrix4().makeScale(...b.size)) }));
    const look = { place, worn }; looks.set(art._id, look);
    PVP_PEOPLE.picture(art, canvas => { on.clearRect(x, y, WIDE, HIGH); on.drawImage(canvas, x, y, WIDE, HIGH); map.needsUpdate = true; });
    return look;
  }
  // The shape: a real person, stood still once with a gun in their hands. Only the legs move, by the angles of the real ones.
  const plain = Object.keys(PIXEL_SKINS).find(id => PIXEL_SKINS[id].sheetDimensions && !PIXEL_SKINS[id].worn && !PIXEL_SKINS[id].fetch) || 'blank_red', who = makePlayerMesh('', true, 'enemy', plain), r = who._rig, { arm, sup } = HOLDS.long.ready;
  r.armR.rotation.set(arm[0], arm[1], arm[2]); r.elbowR.rotation.x = arm[3]; r.armL.rotation.set(sup[0], sup[1], sup[2]); r.elbowL.rotation.x = sup[3]; who.updateMatrixWorld(true);
  const hip = r.legL.position.y.toFixed(3), body = who._body, from = body.geometry.attributes, pos = [], uv = [], col = [], leg = [], v = new THREE.Vector3();
  for (const i of body.geometry.index.array) {
    body.applyBoneTransform(i, v.fromBufferAttribute(from.position, i)); pos.push(v.x, v.y, v.z); uv.push(from.uv.getX(i), from.uv.getY(i)); col.push(1, 1, 1);
    const joint = PVP_PEOPLE.JOINTS[from.skinIndex.getX(i)]; leg.push(!/^(leg|knee)/.test(joint) ? 0 : joint.endsWith('L') ? -1 : 1);
  }
  for (const [w, h, d, y, z, colour] of [[.07, .14, .44, .05, .08, 0x2b2f36], [.045, .045, .36, .07, .46, 0x1b1d22], [.06, .12, .22, .02, -.22, 0x3a3f48]]) {      // body, barrel and stock, pointing where a real one does
    const g = new THREE.BoxGeometry(w, h, d).translate(0, y, z).applyMatrix4(r.gripR.matrixWorld).toNonIndexed(), c = new THREE.Color(colour);
    pos.push(...g.attributes.position.array); for (let i = 0; i < g.attributes.position.count; i++) { uv.push(6.5 / 8, 1 - .5 / 4); col.push(c.r, c.g, c.b); leg.push(0); } g.dispose();
  }
  disposeBody(who);
  const shape = new THREE.BufferGeometry(), put = (name, list, size) => shape.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  put('position', pos, 3); put('uv', uv, 2); put('color', col, 3); put('leg', leg, 1); shape.computeVertexNormals();
  const shade = shape.clone();                         // (a shape of its own: three.js looks at the numbers of a shape once a frame, and one that also throws shadows is looked at too early)
  const wears = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); wears.setUsage(THREE.DynamicDrawUsage); shape.setAttribute('wears', wears);      // place on the picture, left leg, right leg
  const cloth = new THREE.MeshLambertMaterial({ map, vertexColors: true });
  cloth.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float leg;\nattribute vec3 wears;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (vMapUv + vec2(mod(wears.x, ${ACROSS}.), ${ACROSS - 1}. - floor(wears.x / ${ACROSS}.))) / ${ACROSS}.;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nif (leg != 0.) { float a = leg < 0. ? wears.y : wears.z; vec2 hip = vec2(${hip}, 0.); transformed.yz = hip + mat2(cos(a), sin(a), -sin(a), cos(a)) * (transformed.yz - hip); }`);
  };
  const crowd = (geometry, material, many) => { const m = new THREE.InstancedMesh(geometry, material, many); m.frustumCulled = m.visible = false; m.userData.noSmooth = true; scene.add(m); return m; };
  return { lookOf, wears, figures: crowd(shape, cloth, MAX), hats: crowd(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), BLOCKS), shades: onlyShadow(crowd(shade, new THREE.MeshBasicMaterial(), MAX)) };
}

// how long this bot's turn is worth: 0 = not its turn yet
function step(bot, dt) {
  if (!crowded()) return dt;
  const d = Math.hypot(bot.x - camera.position.x, bot.z - camera.position.z), every = d < 50 ? 1 : d < 120 ? 3 : 6;
  bot._owed = (bot._owed || 0) + dt;
  if ((frame + (bot._turn ??= Math.floor(Math.random() * 4))) % every && bot._owed < 0.1) return 0;   // on a slow computer nobody loses time by waiting
  const owed = Math.min(0.1, bot._owed); bot._owed = 0;
  return owed;
}
const tick = () => { frame++; };

// The trail of an energy bolt is a chain of short tubes, each a glow and a core (_trailSeg in game.js), and there can be 220 of them. Here all glows
// are one crowd and all cores another; they look the same.
let tubes = null;
const flown = [], C = new THREE.Color(), S = new THREE.Vector3();
function tube(shape, soft) {
  const geo = shape.clone(), fade = new THREE.InstancedBufferAttribute(new Float32Array(_TRAIL_MAX + 1), 1); geo.setAttribute('fade', fade);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = sh => {
    const passed = 'varying float vFade; varying vec3 vN; varying vec3 vV;\n';
    sh.vertexShader = 'attribute float fade;\n' + passed + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade; vN = normalMatrix * mat3(instanceMatrix) * normal; vV = -(modelViewMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = passed + sh.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= vFade' + (soft ? ' * pow(abs(dot(normalize(vN), normalize(vV))), 2.0);' : ';'));   // (as in _energyGlow)
  };
  mat.customProgramCacheKey = () => 'crowd-trail' + soft;
  const mesh = new THREE.InstancedMesh(geo, mat, _TRAIL_MAX + 1); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.fade = fade; mesh.setColorAt(0, C); scene.add(mesh);      // (its colours from the start: they make another program of it)
  return mesh;
}
function shotsInOne(view) {
  const segs = _TRAIL.segs;
  if (!tubes) tubes = [tube(_TRAIL.glowGeo, true), tube(_TRAIL.coreGeo, false)];
  tubes?.forEach((mesh, k) => {
    segs.forEach((s, i) => {
      const part = k ? s.core : s.glow;
      mesh.setMatrixAt(i, M.compose(s.group.position, s.group.quaternion, S.set(part.scale.x, s.group.scale.y, part.scale.z)));
      mesh.setColorAt(i, C.copy(part.material.color)); mesh.userData.fade.array[i] = part.material.opacity;
    });
    mesh.count = segs.length; mesh.visible = segs.length > 0;
    mesh.instanceMatrix.needsUpdate = mesh.userData.fade.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  const leave = o => { if (o.visible) { o.visible = false; flown.push(o); } };
  for (const s of segs) leave(s.group);
  for (const b of localBullets) if (!b.isOwn && b.mesh && b.mesh.position.distanceTo(view.position) > 130) leave(b.mesh);
}
// whether the parts of a fighter throw shadows of their own (looked at again now and then: a gun they have just picked up is a new part)
function sunFor(mesh, own) {
  if (!mesh || (mesh._ownShadow ?? true) === own && (own || frame % 30)) return;
  mesh._ownShadow = own;
  mesh.traverse(o => { if (o.isMesh) { o._casts ??= o.castShadow; o.castShadow = own && o._casts; } });
}
function beforeRender(view = camera) {
  if (!crowded()) { near.length = 0; tubes?.forEach(mesh => { mesh.visible = false; }); if (far) { far.figures.visible = far.hats.visible = far.shades.visible = false; for (const bot of gameBots) sunFor(remoteMeshes[bot.id], true); } return; }
  const { lookOf, wears, figures, hats, shades } = far ||= farPeople();
  const zoom = Math.tan((view.fov || 75) * Math.PI / 360) / Math.tan(75 * Math.PI / 360);   // through a scope a far bot is big: draw it in full
  shotsInOne(view); near.length = 0;
  for (const bot of gameBots) {
    const mesh = !bot.dead && remoteMeshes[bot.id];
    if (mesh && mesh.visible && !mesh._ragdoll) near.push({ mesh, d: mesh.position.distanceTo(view.position) * zoom });
  }
  near.sort((a, b) => a.d - b.d);
  let n = 0, h = 0, s = 0;
  near.forEach(({ mesh, d }, i) => {
    const at = () => M.compose(mesh.position, Q.setFromAxisAngle(UP, mesh.rotation.y), ONE);
    if (i < FULL && d < FULL_DIST) {
      sunFor(mesh, i < OWN_SHADOW);
      if (i >= OWN_SHADOW) shades.setMatrixAt(s++, at());
      return;
    }
    mesh.visible = false; mesh.matrixWorldAutoUpdate = false; hidden.push(mesh);   // (not drawn: its parts need no working out either)
    if (n >= MAX) return;
    const look = lookOf(mesh._skinId), rig = mesh._rig;
    figures.setMatrixAt(n, at()); wears.setXYZ(n++, look.place, rig?.legL.rotation.x || 0, rig?.legR.rotation.x || 0);
    if (d < HATS) for (const block of look.worn) if (h < BLOCKS) { hats.setMatrixAt(h, W.multiplyMatrices(M, block.at)); hats.setColorAt(h++, block.tint); }
  });
  for (const [mesh, count] of [[figures, n], [hats, h], [shades, s]]) { mesh.count = count; mesh.visible = count > 0; mesh.instanceMatrix.needsUpdate = true; }
  wears.needsUpdate = true; if (hats.instanceColor) hats.instanceColor.needsUpdate = true;
}
function afterRender() { for (const mesh of hidden) { mesh.visible = true; mesh.matrixWorldAutoUpdate = true; } hidden.length = 0; for (const o of flown) o.visible = true; flown.length = 0; }

return { step, tick, beforeRender, afterRender };
})();
