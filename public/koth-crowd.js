// 👑 King of the Hill puts a hundred fighters on one map, and drawing and thinking for all of them every frame is what
// made it crawl. Nobody can tell a soldier 200 m off from a simple figure, or that it thinks a little less often, so:
//  - drawing: the nearest few are drawn in full; the rest are one simple figure each, all drawn together in one go
//  - shadows: only the three next to you throw their own; for the others the simple figures throw it, in one go as well
//  - shots: the glowing trails of everybody's energy guns are drawn in two strokes, and a bullet a street away is left out
//  - thinking: bots near you think every frame, farther ones every third or sixth frame (and then move that much more)
// Only the drawing is swapped, and only while the picture is taken: every bot is still where it is, to be seen, shot and hit.
window.PVP_CROWD = (() => {
const FULL = 14, FULL_DIST = 60, MAX = 128, OWN_SHADOW = 3;
let frame = 0, figures = null, shades = null;
const hidden = [], near = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
const crowded = () => !!match && match.type === 'br';

function figure() {                                     // legs, body, head and a gun: four boxes in one piece, coloured
  const pos = [], col = [], normal = [];
  for (const [w, h, d, x, y, z, colour] of [[0.34, 0.8, 0.26, 0, 0.4, 0, 0x2b2f36], [0.56, 0.72, 0.32, 0, 1.16, 0, 0x4a5340],
    [0.32, 0.32, 0.32, 0, 1.7, 0, 0xc8986c], [0.09, 0.12, 0.78, 0.2, 1.2, 0.34, 0x15161a]]) {
    const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), c = new THREE.Color(colour);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
    pos.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array); g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), MAX);
  mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  return mesh;
}

// how long this bot's turn is worth: 0 = not its turn yet
function step(bot, dt) {
  if (!crowded()) return dt;
  const d = Math.hypot(bot.x - camera.position.x, bot.z - camera.position.z), every = d < 50 ? 1 : d < 120 ? 3 : 6;
  bot._owed = Math.min(0.1, (bot._owed || 0) + dt);
  if ((frame + (bot._turn ??= Math.floor(Math.random() * 4))) % every) return 0;
  const owed = bot._owed; bot._owed = 0;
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
  const mesh = new THREE.InstancedMesh(geo, mat, _TRAIL_MAX + 1); mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.fade = fade; scene.add(mesh);
  return mesh;
}
function shotsInOne(view) {
  const segs = _TRAIL.segs;
  if (segs.length && !tubes) tubes = [tube(_TRAIL.glowGeo, true), tube(_TRAIL.coreGeo, false)];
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
  if (!crowded()) { tubes?.forEach(mesh => { mesh.visible = false; }); if (figures) { figures.visible = shades.visible = false; for (const bot of gameBots) sunFor(remoteMeshes[bot.id], true); } return; }
  if (!figures) { figures = figure(); shades = onlyShadow(figure()); }
  const zoom = Math.tan((view.fov || 75) * Math.PI / 360) / Math.tan(75 * Math.PI / 360);   // through a scope a far bot is big: draw it in full
  shotsInOne(view); near.length = 0;
  for (const bot of gameBots) {
    const mesh = !bot.dead && remoteMeshes[bot.id];
    if (mesh && mesh.visible && !mesh._ragdoll) near.push({ mesh, d: mesh.position.distanceTo(view.position) * zoom });
  }
  near.sort((a, b) => a.d - b.d);
  let n = 0, s = 0;
  near.forEach((o, i) => {
    if (i < FULL && o.d < FULL_DIST) {
      sunFor(o.mesh, i < OWN_SHADOW);
      if (i >= OWN_SHADOW) shades.setMatrixAt(s++, M.compose(o.mesh.position, Q.setFromAxisAngle(UP, o.mesh.rotation.y), ONE));
      return;
    }
    o.mesh.visible = false; o.mesh.matrixWorldAutoUpdate = false; hidden.push(o.mesh);   // (not drawn: its eighty parts need no working out either)
    if (n < MAX) figures.setMatrixAt(n++, M.compose(o.mesh.position, Q.setFromAxisAngle(UP, o.mesh.rotation.y), ONE));
  });
  figures.count = n; figures.visible = n > 0; figures.instanceMatrix.needsUpdate = true;
  shades.count = s; shades.visible = s > 0; shades.instanceMatrix.needsUpdate = true;
}
function afterRender() { for (const mesh of hidden) { mesh.visible = true; mesh.matrixWorldAutoUpdate = true; } hidden.length = 0; for (const o of flown) o.visible = true; flown.length = 0; }

return { step, tick, beforeRender, afterRender };
})();
