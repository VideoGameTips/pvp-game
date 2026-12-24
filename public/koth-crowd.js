// 👑 King of the Hill puts a hundred fighters on one map, and drawing and thinking for all of them every frame is what
// made it crawl. Nobody can tell a soldier 200 m off from a simple figure, or that it thinks a little less often, so:
//  - drawing: the nearest few are drawn in full; the rest are one simple figure each, all drawn together in one go
//  - shadows: only the three next to you throw their own; for the others the simple figures throw it, in one go as well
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
  bot._owed = (bot._owed || 0) + dt;
  if ((frame + (bot._turn ??= Math.floor(Math.random() * 4))) % every && bot._owed < 0.1) return 0;   // on a slow computer nobody loses time by waiting
  const owed = Math.min(0.1, bot._owed); bot._owed = 0;
  return owed;
}
const tick = () => { frame++; };

// whether the parts of a fighter throw shadows of their own (looked at again now and then: a gun they have just picked up is a new part)
function sunFor(mesh, own) {
  if (!mesh || (mesh._ownShadow ?? true) === own && (own || frame % 30)) return;
  mesh._ownShadow = own;
  mesh.traverse(o => { if (o.isMesh) { o._casts ??= o.castShadow; o.castShadow = own && o._casts; } });
}
function beforeRender(view = camera) {
  if (!crowded()) { if (figures) { figures.visible = shades.visible = false; for (const bot of gameBots) sunFor(remoteMeshes[bot.id], true); } return; }
  if (!figures) { figures = figure(); shades = onlyShadow(figure()); }
  const zoom = Math.tan((view.fov || 75) * Math.PI / 360) / Math.tan(75 * Math.PI / 360);   // through a scope a far bot is big: draw it in full
  near.length = 0;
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
function afterRender() { for (const mesh of hidden) { mesh.visible = true; mesh.matrixWorldAutoUpdate = true; } hidden.length = 0; }

return { step, tick, beforeRender, afterRender };
})();
