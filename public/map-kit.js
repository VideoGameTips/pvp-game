// 🧰 THE BUILDING TOOLS the map files share. Fetched with the first map somebody goes to (map-list.js).
// (paintedTexture, a picture painted with code, is in map-loader.js: the lobby is painted with it as well.)
//
//   seeded(n)              random numbers that come out the same for every player
//   inPoly(p, x, z)        is a point inside an outline
//   softStep(a, b, v)      from 0 to 1, softly
//   worldWrap, retile      a pattern laid on a mesh in world metres
//   floorSlab, floorStrips a floor of any outline: what is seen of it, and what is stood on
//   terrainMesh, onLand    hills drawn from a height(x, z), and something solid standing on them
//   cutMesh(mesh, side)    one big mesh in squares, so that what is behind you is not drawn
//   onlyShadow(mesh)       not in the picture, but its shadow is
//   thinOut(shape, cell)   the same shape for far away, with fewer triangles
//   drawCrowd(...)         many copies of one shape in one draw
//   gridRamp(...)          a ramp of the engine, with the white grid laid on it in metres
//   openWall(...)          a wall with a doorway in the middle
//   studMap(...)           a white blockout on the stud grid (v5-maps.js, legion-map.js)
//   layoutTools(id)        blocks, decks, ramps, stairs, rooms ... each with its twin on the other side of the map
//   sheetMap(id, spec)     a whole map from one of Andy's sheets: floor, drop, walls, pads, screens, dressing

function seeded(n) {
  let s = n;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function inPoly(p, x, z) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i], [c, d] = p[j];
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}

// n random specks of up to `big` pixels, in inks picked by chance
function paintSpecks(g, rnd, size, n, inks, big) {
  for (let i = 0; i < n; i++) { g.fillStyle = inks[Math.floor(rnd() * inks.length)]; g.fillRect(rnd() * size, rnd() * size, 1 + rnd() * big, 1 + rnd() * big * 0.7); }
}
// lines every `gap` pixels both ways: the seams of paving
function paintSeams(g, gap, ink) {
  g.strokeStyle = ink; g.lineWidth = 3;
  for (let k = 0; k <= 256; k += gap) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
}

// addRamp, with one tile of the grid every 4 m of slope whatever its size
function gridRamp(id, x, z, ux, uz, run, rise, width, material = CONCEPT_WHITE) {
  const group = MAP_GROUPS[id], first = group.children.length;
  addRamp(id, x, z, ux, uz, { run, rise, width, landing: 0, color: 0xffffff });
  const mesh = group.children[first], { position, normal, uv } = mesh.geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const px = position.getX(i), py = position.getY(i), pz = position.getZ(i);
    if (Math.abs(normal.getZ(i)) > 0.5) uv.setXY(i, px / 4, py / 4);
    else if (Math.abs(normal.getX(i)) > 0.95) uv.setXY(i, pz / 4, py / 4);
    else uv.setXY(i, px * Math.hypot(1, normal.getY(i) > 0 ? rise / run : 0) / 4, pz / 4);
  }
  mesh.material.dispose(); mesh.material = material;
  return mesh;
}

// A wall `span` long along 'x' or 'z' round (x, z), with an opening `gap` wide and `headroom` high in its middle. Returns the opening.
function openWall(block, x, z, span, axis, { gap, thick, base = 0, top, headroom }) {
  const wing = (span - gap) / 2, alongX = axis === 'x';
  for (const side of [-1, 1]) {
    const off = side * (gap + wing) / 2;
    block(x + (alongX ? off : 0), z + (alongX ? 0 : off), alongX ? wing : thick, alongX ? thick : wing, top, base);
  }
  block(x, z, alongX ? gap : thick, alongX ? thick : gap, top, base + headroom);
  return { x, z, axis, y: base, width: gap, height: headroom };
}

// 0 below a, 1 above b, and a soft curve between
function softStep(a, b, v) { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }

// the pattern laid in world metres, 4 m to a tile, on every face, however the part was made
function worldWrap(mesh) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3();
  for (let i = 0; i + 2 < p.count; i += 3) {
    a.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(p, i + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(p, i + 2).applyMatrix4(mesh.matrixWorld);
    n.subVectors(b, a).cross(u.subVectors(c, a)); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    [a, b, c].forEach((v, k) => { uv[(i + k) * 2] = (y >= x && y >= z ? v.x : x >= z ? v.z : v.x) / 4; uv[(i + k) * 2 + 1] = (y >= x && y >= z ? v.z : v.y) / 4; });
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.clearGroups(); mesh.geometry = g;
}
// the same for a plain box that keeps its corners: quicker, and it may be turned
function retile(m) {
  const gp = m.geometry && m.geometry.type === 'BoxGeometry' && m.geometry.parameters; if (!gp) return;
  const geo = m.geometry.clone(), uv = geo.attributes.uv, d = [[gp.depth, gp.height], [gp.depth, gp.height], [gp.width, gp.depth], [gp.width, gp.depth], [gp.width, gp.height], [gp.width, gp.height]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * d[f][0] / 4, uv.getY(i) * d[f][1] / 4); }
  m.geometry = geo;
}

// a flat slab of any outline (and holes in it) from `base` to `top`, the grid laid on it in world metres
function floorSlab(outline, holes, base, top) {
  const path = (Kind, pts) => new Kind(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const shape = path(THREE.Shape, outline);
  for (const h of holes) shape.holes.push(path(THREE.Path, h));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: top - base, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2); geo.translate(0, base, 0);
  const { position: p, normal: n, uv } = geo.attributes;
  for (let k = 0; k < p.count; k++) { if (Math.abs(n.getY(k)) > 0.5) uv.setXY(k, p.getX(k) / 4, p.getZ(k) / 4); else uv.setXY(k, (p.getX(k) + p.getZ(k)) / 4, p.getY(k) / 4); }
  const mesh = new THREE.Mesh(geo, CONCEPT_WHITE); mesh.userData.mapStatic = true;
  return mesh;
}
// thin strips across the same outline, `step` deep: strip(x, z, width, depth) lays each
function floorStrips(outline, step, strip) {
  const zs = outline.map(q => q[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), rows = Math.max(1, Math.ceil((z1 - z0) / step));
  for (let r = 0; r < rows; r++) {
    const a = z0 + (z1 - z0) * r / rows, b = z0 + (z1 - z0) * (r + 1) / rows, mid = (a + b) / 2, cut = [];
    outline.forEach(([x, z], i) => { const [u, v] = outline[(i + 1) % outline.length]; if ((z > mid) !== (v > mid)) cut.push(x + (u - x) * (mid - z) / (v - z)); });
    cut.sort((i, j) => i - j);
    for (let i = 0; i + 1 < cut.length; i += 2) if (cut[i + 1] - cut[i] > 0.05) strip((cut[i] + cut[i + 1]) / 2, mid, cut[i + 1] - cut[i], b - a);
  }
}

// ── open country ──
// The land between -X..X and -Z..Z, a corner every `cell` metres, coloured by height: bands [[from height, colour] ...], each corner made
// `bright` + chance * `uneven` times as bright. map: a pale pattern over it, 9 m to a tile. paint(c, x, z): a last word on the colour.
// bare: squares lying flat at 0 are left out (a sea bed, drawn as one big plane).
function terrainMesh(group, { X, Z, cell, height, bands, bright, uneven, map, paint, bare }) {
  const nx = Math.round(X * 2 / cell) + 1, nz = Math.round(Z * 2 / cell) + 1, pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2);
  const ys = new Float32Array(nx * nz), idx = [], rnd = seeded(5), c = new THREE.Color(), next = new THREE.Color();
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = i * cell - X, z = j * cell - Z, y = height(x, z);
    ys[k] = y; pos.set([x, y + 0.012, z], k * 3); uv.set([x / 9, z / 9], k * 2);
    let b = 0; while (b < bands.length - 2 && y > bands[b + 1][0]) b++;
    c.setHex(bands[b][1]).lerp(next.setHex(bands[b + 1][1]), Math.max(0, Math.min(1, (y - bands[b][0]) / (bands[b + 1][0] - bands[b][0]))));
    if (paint) paint(c, x, z);
    c.multiplyScalar(bright + rnd() * uneven);
    col.set([c.r, c.g, c.b], k * 3);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, e = a + nx;
    if (!bare || ys[a] || ys[b] || ys[e] || ys[e + 1]) idx.push(a, e, b, b, e, e + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (map) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: map || null })); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group.add(mesh);
}
// One mesh cut into squares `side` metres across, so that what is behind you is not drawn. They share its points: it looks the same and takes no more memory.
function cutMesh(mesh, side) {
  const { index, attributes } = mesh.geometry, p = attributes.position, squares = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), key = Math.floor(p.getX(a) / side) + ',' + Math.floor(p.getZ(a) / side);
    (squares.get(key) || squares.set(key, []).get(key)).push(a, index.getX(i + 1), index.getX(i + 2));
  }
  for (const corners of squares.values()) {
    const geo = new THREE.BufferGeometry(), box = new THREE.Box3(); geo.setIndex(corners);
    for (const name in attributes) geo.setAttribute(name, attributes[name]);
    for (const c of corners) box.expandByPoint(v.fromBufferAttribute(p, c));
    geo.boundingBox = box; geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const part = new THREE.Mesh(geo, mesh.material); part.userData = { ...mesh.userData }; part.castShadow = mesh.castShadow; part.receiveShadow = mesh.receiveShadow;
    mesh.parent.add(part);
  }
  mesh.removeFromParent();
}
// This mesh is not in the picture, only its shadow is: one plain shape can throw it for something with a hundred parts.
// (The shadows are drawn first, by another road; what is asked here is only the picture.)
function onlyShadow(mesh) {
  mesh.castShadow = true; mesh.receiveShadow = false;
  mesh.onBeforeRender = () => mesh.geometry.setDrawRange(Infinity, 0);
  mesh.onAfterRender = () => mesh.geometry.setDrawRange(0, Infinity);
  return mesh;
}
// A shape for far away: points nearer to each other than `cell` metres become one, and the triangles that leaves without a face are dropped.
// Takes a shape without an index (three points a triangle); every corner keeps its own light and colour.
function thinOut(geometry, cell) {
  const p = geometry.attributes.position, xyz = p.array, spots = new Map(), spotOf = new Uint32Array(p.count), sum = [], seen = new Set(), kept = [];
  for (let i = 0; i < p.count; i++) {
    let key = 0; for (let k = 0; k < 3; k++) key = key * 8192 + Math.round(xyz[i * 3 + k] / cell) + 4096;
    let spot = spots.get(key); if (spot === undefined) { spots.set(key, spot = spots.size); sum.push(0, 0, 0, 0); }
    for (let k = 0; k < 3; k++) sum[spot * 4 + k] += xyz[i * 3 + k];
    sum[spot * 4 + 3]++; spotOf[i] = spot;
  }
  for (let i = 0; i < p.count; i += 3) {
    const a = spotOf[i], b = spotOf[i + 1], c = spotOf[i + 2], low = Math.min(a, b, c), next = low === a ? b : low === b ? c : a, last = a + b + c - low - next;
    const key = (low * spots.size + next) * spots.size + last;
    if (a !== b && b !== c && a !== c && !seen.has(key)) { seen.add(key); kept.push(i, i + 1, i + 2); }
  }
  const out = new THREE.BufferGeometry();
  for (const [name, { array }] of Object.entries(geometry.attributes)) {
    const to = new Float32Array(kept.length * 3); out.setAttribute(name, new THREE.BufferAttribute(to, 3));
    kept.forEach((i, n) => { for (let k = 0; k < 3; k++) to[n * 3 + k] = name === 'position' ? sum[spotOf[i] * 4 + k] / sum[spotOf[i] * 4 + 3] : array[i * 3 + k]; });
  }
  return out;
}
// something solid standing on the land: from just under the lowest ground it covers to `up` above the highest. Returns { base, top }
function onLand(K, height, x, z, w, d, up, turn = 0, unseen = null) {
  const hs = [height(x, z), height(x - w / 2, z - d / 2), height(x + w / 2, z - d / 2), height(x - w / 2, z + d / 2), height(x + w / 2, z + d / 2)];
  const base = Math.min(...hs) - 0.3, top = Math.max(...hs) + up;
  if (unseen && !turn) MAP_COLLIDERS[unseen].push(new THREE.Box3(new THREE.Vector3(x - w / 2, base, z - d / 2), new THREE.Vector3(x + w / 2, top, z + d / 2)));      // (what is drawn some other way needs no box of its own: `unseen`, the map)
  else K.one(x, z, w, d, top, base, turn);
  return { base, top };
}
// (for such a map: only the land and what stands on it is seen, not the kit's own floor, walls and blocks)
const onlyScenery = g => { for (const o of g.children) if (o.isMesh && !o.userData.themeDecor && !o.isInstancedMesh) o.visible = false; };

// many copies of one shape, drawn in one go: list of [x, y, z, sx, sy, sz, turn, tilt, colour]
function drawCrowd(group, geo, material, list) {
  if (!list.length) return;
  const mesh = new THREE.InstancedMesh(geo, material, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach(([x, y, z, sx, sy, sz, ry = 0, rz = 0, hex], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, rz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (hex !== undefined) mesh.setColorAt(i, c.setHex(hex)); });
  mesh.userData.themeDecor = true; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
}
// One box drawn at many sizes: the picture on it is laid on in metres (`tile` of them across), so that a stone is a stone on every wall.
function inMetres(material, tile) {
  material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    vec3 far = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vMapUv = (abs(normal.y) > .5 ? far.xz : abs(normal.x) > .5 ? far.zy : far.xy) / ${tile.toFixed(2)};`); };
  material.customProgramCacheKey = () => 'in metres ' + tile;
  return material;
}
// rough blocks laid in rows
const laidStone = () => inMetres(new THREE.MeshLambertMaterial({ map: paintedTexture(256, 256, g => {
  const r = seeded(53); g.fillStyle = '#6f6358'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) { const x = (i * 86 + row * 43) % 256, light = 128 + r() * 34; g.fillStyle = `rgb(${light + 14},${light},${light - 16})`; for (const dx of [0, -256]) g.fillRect(x + dx + 2, row * 64 + 2, 81, 60); }
  paintSpecks(g, r, 256, 900, ['rgba(40,30,24,.25)', 'rgba(255,240,220,.16)'], 5);
}, 1) }), 2.4);
// How far a boulder is drawn from its middle. What stops you is a box .85 of its width; it bulges out of that, but never so far that your eye gets inside it.
const boulderReach = width => Math.min(width * .62, width * .425 + .28);
const flatLook = color => new THREE.MeshLambertMaterial({ color, flatShading: true });

// ── Wide country: what the open maps are made of ──────────────────────────────────────────────
// A tile of one colour with specks on it (and lines, for paving), drawn once.
const speckledTile = (base, specks, seed, seam = 0, seamInk = 'rgba(0,0,0,.2)') => paintedTexture(256, 256, g => {
  const r = seeded(seed); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (const [n, inks, big] of specks) paintSpecks(g, r, 256, n, inks, big);
  if (seam) paintSeams(g, seam, seamInk);
}, 1);
// what lies on every open land, over its own colours: pale, with blades and pebbles in it
let _landTile = null;
const landTile = () => _landTile ||= speckledTile('#e6e6e6', [[2600, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.35)', 'rgba(0,0,0,.08)'], 3], [220, ['rgba(0,0,0,.14)'], 6]], 17);
// Chance that is the same for everybody, in waves a metre long (x / 30: thirty). landWaves: the same with finer ones on it. Both -1..1
const landHash = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const landNoise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = softStep(0, 1, x - i), v = softStep(0, 1, z - j);      // -1..1
  return ((landHash(i, j) * (1 - u) + landHash(i + 1, j) * u) * (1 - v) + (landHash(i, j + 1) * (1 - u) + landHash(i + 1, j + 1) * u) * v) * 2 - 1; };
const landWaves = (x, z) => landNoise(x, z) * 0.57 + landNoise(x * 2.13 + 31, z * 2.13 + 7) * 0.29 + landNoise(x * 4.4 + 5, z * 4.4 + 53) * 0.14;
// A way through these points with its corners rounded off, and a point every few metres.
function softLine(pts, step = 2.5) {
  for (let n = 0; n < 3; n++) { const out = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; out.push([ax * .75 + bx * .25, az * .75 + bz * .25], [ax * .25 + bx * .75, az * .25 + bz * .75]); } out.push(pts[pts.length - 1]); pts = out; }
  const out = [pts[0]]; for (const q of pts) { const l = out[out.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= step) out.push(q); }
  return out;
}
// Tracks of trodden earth along `lines` ([x, z] every few metres), and round yards ([x, z, radius]): their edges run out into the grass, so bends and crossings
// show no seams. there(x, z): 0..1, less where something else lies on the ground; open(x, z): false, none here at all; squares: cut into such, so that what is
// behind you is not drawn (0: where all of it is less than a few squares would be)
let trackPaint = null;
function layTracks(group, lines, ground, width, { yards = [], there: seen = () => 1, open = () => true, squares = 240 } = {}) {
  trackPaint ||= new THREE.MeshLambertMaterial({ map: speckledTile('#9a8c6d', [[1800, ['rgba(70,55,30,.2)', 'rgba(205,190,150,.2)'], 4], [120, ['rgba(110,104,92,.45)'], 6]], 23), vertexColors: true, transparent: true, depthWrite: false,
    side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const pos = [], col = [], uv = [], up = [], idx = [], ACROSS = [[-.62, 0], [-.36, 1], [0, 1], [.36, 1], [.62, 0]], WIDE = ACROSS.length;
  const point = (px, pz, thick) => {
    const slope = new THREE.Vector3(ground(px - 2, pz) - ground(px + 2, pz), 4, ground(px, pz - 2) - ground(px, pz + 2)).normalize();
    pos.push(px, ground(px, pz) + .17, pz); col.push(1, 1, 1, thick * seen(px, pz)); uv.push(px / 6, pz / 6); up.push(slope.x, slope.y, slope.z);
  };
  for (const line of lines) {
    const base = pos.length / 3;
    line.forEach(([x, z], i) => {
      const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l, end = Math.min(1, i / 2, (line.length - 1 - i) / 2);
      for (const [s, there] of ACROSS) point(x + nx * s * width, z + nz * s * width, there * end);
    });
    for (let i = 0; i < line.length - 1; i++) if (open(...line[i]) && open(...line[i + 1])) for (let k = 0; k < WIDE - 1; k++) { const a = base + i * WIDE + k; idx.push(a, a + 1, a + WIDE, a + 1, a + WIDE + 1, a + WIDE); }
  }
  for (const [x, z, rad] of yards) {                                // rings of points round the middle, the outermost gone into the grass
    const AROUND = 20, base = pos.length / 3; point(x, z, 1);
    for (const [share, thick] of [[.4, 1], [.72, 1], [1, 0]]) for (let i = 0; i < AROUND; i++) { const a = i / AROUND * Math.PI * 2, r = rad * share * (1 + .16 * landNoise(x + Math.cos(a) * 2, z + Math.sin(a) * 2)); point(x + Math.cos(a) * r, z + Math.sin(a) * r, thick); }
    for (let i = 0; i < AROUND; i++) { const n = (i + 1) % AROUND; idx.push(base, base + 1 + n, base + 1 + i); for (let k = 0; k < 2; k++) { const a = base + 1 + k * AROUND; idx.push(a + i, a + n, a + AROUND + i, a + n, a + AROUND + n, a + AROUND + i); } }
  }
  const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
  for (const [name, list, size] of [['position', pos, 3], ['color', col, 4], ['uv', uv, 2], ['normal', up, 3]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  const mesh = new THREE.Mesh(geo, trackPaint); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group.add(mesh);
  if (squares) cutMesh(mesh, squares);
}
// Something that is asked before every picture what should be in it. (three.js asks its LOD objects that, ahead of everything after them in the group.)
function beforePicture(group, look) { const o = new THREE.LOD(); o.update = look; o.userData.themeDecor = o.userData.mover = true; group.add(o); }
// A great many of a few things (trees, rocks): the nearer, the finer; each is one model drawn over and over, which only stores where it stands and how big it is.
// list; tiers, finest first: { reach(t): how far out, kinds: [[geometry, material] ...] for each kind, receive }; near: where the last tier ends and the
// stand-ins begin; far: [which kinds, geometry, material, is it worth drawing far off]. Of the tiers only what the camera looks towards is drawn.
function nearAndFar(group, list, { near, cap, tiers, far, place, squares: side = 768 }) {
  const cells = new Map(), CELL_M = 64, eye = { value: new THREE.Vector3(1e9, near, 1e9) };               // (eye: where the tiers are centred, and how far out they reach)
  const spot = t => t.matrix || (t.matrix = place(new THREE.Object3D(), t).clone());
  for (const t of list) { const c = Math.floor(t[0] / CELL_M) + ',' + Math.floor(t[2] / CELL_M); (cells.get(c) || cells.set(c, []).get(c)).push(t); }
  // the far ones, in squares (0: all in one). The graphics card drops any that stand inside the circle of the tiers
  for (const [kinds, geo, mat, worth] of far) {
    mat.onBeforeCompile = sh => { sh.uniforms.uEye = eye; sh.vertexShader = 'uniform vec3 uEye;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\n  if (distance(instanceMatrix[3].xz, uEye.xz) < uEye.y) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n#endif'); };
    const squares = new Map();
    for (const t of list) if (kinds.includes(t[4]) && (!worth || worth(t))) { const q = side && Math.floor(t[0] / side) + ',' + Math.floor(t[2] / side); (squares.get(q) || squares.set(q, []).get(q)).push(t); }
    for (const spots of squares.values()) crowdOf(group, geo.clone(), mat, spots.map(spot));
  }
  let ax = 1e9, az = 1e9, ux = 0, uz = 0, wide = 0;                                                        // where the camera was and looked when the tiers were last filled
  const ahead = new THREE.Vector3(), pools = tiers.map(tier => tier.kinds.map(parts => ({ n: 0, meshes: null, parts })));
  beforePicture(group, cam => {
    const cx = cam.position.x, cz = cam.position.z; cam.getWorldDirection(ahead);
    const flat = Math.hypot(ahead.x, ahead.z), fx = ahead.x / (flat || 1), fz = ahead.z / (flat || 1);
    const half = flat < 0.75 ? Math.PI : Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 0.3;      // (looking well up or down: all round)
    if (Math.hypot(cx - ax, cz - az) < 6 && fx * ux + fz * uz > 0.985 && Math.abs(half - wide) < 0.06) return;
    ax = cx; az = cz; ux = fx; uz = fz; wide = half; eye.value.set(cx, near, cz);
    for (const kinds of pools) for (const pool of kinds) pool.n = 0;
    const reach = Math.ceil(near / CELL_M), ci = Math.floor(cx / CELL_M), cj = Math.floor(cz / CELL_M), edge = Math.cos(Math.min(Math.PI, half));
    for (let i = ci - reach; i <= ci + reach; i++) for (let j = cj - reach; j <= cj + reach; j++) for (const t of cells.get(i + ',' + j) || []) {
      const dx = t[0] - cx, dz = t[2] - cz, d = Math.hypot(dx, dz);
      if (d >= near || (d > 24 && dx * fx + dz * fz < d * edge - 5)) continue;                              // (what is close stays: its shadow may fall in front of you)
      const k = tiers.findIndex(tier => d < tier.reach(t)), pool = pools[k]?.[t[4]];
      if (!pool || pool.n >= cap) continue;
      for (const mesh of pool.meshes) mesh.setMatrixAt(pool.n, spot(t));
      pool.n++;
    }
    for (const kinds of pools) for (const { n, meshes } of kinds) for (const mesh of meshes) { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; }
  });
  tiers.forEach((tier, k) => { for (const pool of pools[k]) pool.meshes = pool.parts.map(([geo, mat]) => {
    const m = new THREE.InstancedMesh(geo, mat, cap); m.visible = m.frustumCulled = false; m.receiveShadow = !!tier.receive; m.userData.themeDecor = m.userData.mover = true;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(m); return m;
  }); });
}
// many of one shape that stay where they are
function crowdOf(group, geo, mat, matrices) {
  const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.computeBoundingSphere(); mesh.userData.themeDecor = true; group.add(mesh);
  return mesh;
}
// The sun's shadows fall in the middle of the map only (applyMapLighting), and whatever stands still there throws the same one all the time: one
// plain shape throws it for many things (onlyShadow)
const inTheSun = (x, z) => Math.hypot(x, z) < 280;
// The trees ([x, y, z, size, kind: 0 pine, 1 spruce, 2 oak]) and rocks ([x, y, z, [half width, half height, half depth], kind: 0 boulder, 1 slab, 2 crag, turn])
// of a map, out of public/tree-prop.js and public/rock-prop.js. A little at a time (at: how far the map is, for the bar); squares: see nearAndFar.
function* plantProps(group, TREES, ROCKS, at, squares) {
  const P = window.PVP_TREE, M = P.materials(), KINDS = ['pine', 'spruce', 'oak'], standIns = [[[0, 1], 'pine', M.farPine], [[2], 'oak', M.farOak]]; yield at;
  // (a paint that is used with shadows and without, or for a crowd and for a single thing, is set up anew for each of them in every picture: so each has its own)
  const trees = light => KINDS.map(kind => { const model = P.make(kind, 1, light), own = m => light ? light[m] ||= P.bows(M[m].clone()) : M[m]; return [[model.wood, own('bark')], [model.leaves, own(model.leaf)]]; });
  const placeTree = (o, [x, y, z, k]) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.set(0, (x * 7.3 + z * 3.1) % 6.28, 0); o.updateMatrix(); return o.matrix; };
  const fine = trees(null); yield at; const plain = trees({}); yield at;
  nearAndFar(group, TREES, { squares, near: 240, cap: 420, place: placeTree, tiers: [{ reach: () => 48, kinds: fine, receive: true }, { reach: () => 240, kinds: plain }], far: standIns.map(([kinds, kind, mat]) => [kinds, P.far(kind), mat]) }); yield at;
  // the shadow of a tree is that of its stand-in: a blot on the grass either way, for a hundredth of the work
  for (const [kinds, kind, mat] of standIns) {
    const spots = TREES.filter(t => kinds.includes(t[4]) && inTheSun(t[0], t[2])).map(t => t.matrix || (t.matrix = placeTree(new THREE.Object3D(), t).clone()));
    if (spots.length) onlyShadow(crowdOf(group, P.far(kind), new THREE.MeshLambertMaterial({ map: mat.map, alphaTest: mat.alphaTest }), spots));
  }
  yield at;
  const R = window.PVP_ROCK, stone = R.material();
  const placeRock = (o, [x, y, z, k, , turn]) => { o.position.set(x, y, z); o.scale.set(k[0], k[1], k[2]); o.rotation.set(0, turn, 0); o.updateMatrix(); return o.matrix; };
  // most of them are knee-high: those are plainer and are left out sooner (a pebble 80 m away is a dot)
  const few = R.KINDS.length;
  for (const t of ROCKS) if (t[3][0] < 0.6) t[4] += few;
  const lying = new Set(ROCKS.map(t => t[4])), rocks = (...details) => details.flatMap((detail, k) => R.KINDS.map((kind, i) => lying.has(i + k * few) ? [[R.make(kind, i + 1, detail), stone]] : []));
  const cut = rocks(6, 3); yield at;
  nearAndFar(group, ROCKS, { squares, near: 200, cap: 600,
    tiers: [{ reach: t => 10 + t[3][0] * 28, kinds: cut, receive: true }, { reach: t => 60 + t[3][0] * 130, kinds: rocks(2, 1), receive: true }],
    far: R.KINDS.map((kind, i) => [[i], R.make(kind, i + 1, 1), stone.clone(), t => t[3][0] > 1.1]).filter(([[i]]) => lying.has(i)),       // (pebbles are not worth drawing from far off)
    place: placeRock,
  });
  yield at;
  for (let i = 0; i < few * 2; i++) {                                                                    // (a little smaller than the stone, so that it does not darken the stone)
    const spots = ROCKS.filter(t => t[4] === i && t[3][0] > 0.3 && inTheSun(t[0], t[2])).map(t => placeRock(new THREE.Object3D(), t).clone());
    if (spots.length) onlyShadow(crowdOf(group, R.make(R.KINDS[i % few], i % few + 1, i < few ? 1 : 0).scale(0.94, 0.94, 0.94), new THREE.MeshLambertMaterial(), spots));
  }
}

// The big 10v10 blockouts are drawn on a stud grid: S metres to a stud across, Y metres to a stud up.
const STUD = 0.75, STUD_UP = 0.375;
// wide, deep: in studs. draw({ group, block, ramp, wall }) works in metres: block(x, z, width, depth, top, base), ramp(x, z, ux, uz, run, rise, width),
// wall(x, z, span, axis, base, top, headroom, gap) with a doorway in the middle.
function studMap(id, wide, deep, draw) {
  planMap(id, () => {
    setMapBounds(id, wide * STUD, deep * STUD);
    const group = MAP_GROUPS[id];
    // Per-pixel lighting keeps large ground batches free of vertex-lit dark bands.
    const material = new THREE.MeshPhongMaterial({ color: 0xffffff, map: CONCEPT_WHITE.map.clone(), specular: 0x000000, shininess: 0 });
    material.map.userData.mapSurface = true;
    const block = (x, z, w, d, top, base = 0) => addMapBox(id, x, (top + base) / 2, z, w, top - base, d, 0xffffff);
    const ramp = (...at) => { gridRamp(id, ...at, material).userData.mapStatic = true; };
    const wall = (x, z, span, axis, base, top, headroom, gap) => openWall(block, x, z, span, axis, { gap, thick: STUD, base, top, headroom });
    // one floor all over, and nothing to fall into
    const flatGround = () => {
      const hx = wide * STUD / 2, hz = deep * STUD / 2;
      block(0, 0, hx * 2, hz * 2, 0, -0.25);
      MAP_VOID[id] = { halfX: hx, halfZ: hz, rects: [{ x0: -hx, x1: hx, z0: -hz, z1: hz }], killY: -9, far: 12 };
    };
    draw({ group, block, ramp, wall, flatGround });
    _gridDress(id, material);
    group.traverse(m => { if (m.isMesh && m.visible) m.castShadow = m.receiveShadow = true; });
  });
}

const COMPASS = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };
// ── floor shapes: an outline and its holes (game x z) ──
const SHEET = (() => {
  const poly = (out, holes = []) => ({ out, holes });
  const rect = (x0, x1, z0, z1) => poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  const strip = (ax, az, bx, bz, w) => { const l = Math.hypot(bx - ax, bz - az), ox = -(bz - az) / l * w / 2, oz = (bx - ax) / l * w / 2; return poly([[ax + ox, az + oz], [bx + ox, bz + oz], [bx - ox, bz - oz], [ax - ox, az - oz]]); };
  const circle = (r, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [+(Math.cos(a) * r).toFixed(3), +(Math.sin(a) * r).toFixed(3)]; });
  const turnShape = s => poly(s.out.map(([x, z]) => [-x, -z]), s.holes.map(h => h.map(([x, z]) => [-x, -z])));
  return { poly, rect, strip, circle, turnShape };
})();

// ── the tools a layout is drawn with ──
// x runs across, z from spawn to spawn. Nearly every map is point-symmetric (turn it half a circle and it is the same), so a layout
// draws one side and the kit adds the other. `door`: how wide the doorways of a room are.
function layoutTools(id, door = 3) {
  const group = MAP_GROUPS[id];
  const pois = (MAP_POIS[id] = []);
  const raw = (x, z, w, d, top, base = 0, angle = 0) => addMapBox(id, x, (top + base) / 2, z, w, top - base, d, 0xffffff, angle);
  const look = (x, z, w, d, top, base = 0, angle = 0, tilt = 0) => {                           // scenery only: no collider
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, top - base, d), CONCEPT_WHITE);
    m.position.set(x, (top + base) / 2, z); m.rotation.set(0, angle, tilt); m.userData.mapStatic = true; group.add(m); return m;
  };
  const pair = (x, z, fn) => { fn(x, z, 1); if (Math.abs(x) > 1e-6 || Math.abs(z) > 1e-6) fn(-x, -z, -1); };
  const slope = (px, pz, ux, uz, rise, run, width) => gridRamp(id, px, pz, ux, uz, run, rise, width);
  const flight = (px, pz, dx, dz, y0, y1, run, width) => { const n = Math.round((y1 - y0) / 0.25);
    for (let i = 0; i < n; i++) { const at = (i + 0.5) * run / n; raw(px + dx * at, pz + dz * at, dx ? run / n : width, dz ? run / n : width, y0 + (i + 1) * 0.25, y0); } };
  const K = {
    // a block from `base` to `top`, w across and d long; `angle` turns it -- and its twin
    b: (x, z, w, d, top, base = 0, angle = 0) => pair(x, z, (px, pz) => raw(px, pz, w, d, top, base, angle)),
    one: raw,                                                  // (only one: at the middle, or on a map that is not the same from both ends)
    deck: (x, z, w, d, y) => K.b(x, z, w, d, y, y - 0.5),      // a floor at height y with room to walk under
    post: (x, z, y) => K.b(x, z, 0.8, 0.8, y - 0.5),
    look: (x, z, w, d, top, base = 0, angle = 0, tilt = 0) => pair(x, z, (px, pz, s) => look(px, pz, w, d, top, base, angle, tilt * s)),
    lookOne: look,
    // a ramp whose foot is at x z, climbing toward N / S / E / W -- and its twin
    ramp: (x, z, dir, rise, run, width) => pair(x, z, (px, pz, s) => slope(px, pz, COMPASS[dir][0] * s, COMPASS[dir][1] * s, rise, run, width)),
    // one ramp on its own (a map that is not the same from both ends)
    slope: (x, z, dir, rise, run, width) => slope(x, z, COMPASS[dir][0], COMPASS[dir][1], rise, run, width),
    // a building you walk through: doors on the sides named, a flat roof at h you can stand on (if there is a way up)
    room: (x, z, w, d, { h = 4.5, doors = 'NSEW', roof = true } = {}) => pair(x, z, (px, pz, s) => {
      const t = 0.8, top = roof ? h - 0.5 : h;
      for (const [side, [ox, oz]] of Object.entries(COMPASS)) {
        const cx = px + ox * s * w / 2, cz = pz + oz * s * d / 2, along = ox ? 'z' : 'x', len = ox ? d - t : w + t;
        const piece = (off, long, y1, y0 = 0) => raw(cx + (along === 'x' ? off : 0), cz + (along === 'z' ? off : 0), along === 'x' ? long : t, along === 'z' ? long : t, y1, y0);
        if (!doors.includes(side) || len < door + 1) { piece(0, len, top); continue; }
        const wing = (len - door) / 2;
        for (const k of [-1, 1]) piece(k * (door + wing) / 2, wing, top);
        if (top > 3.1) piece(0, door, top, 3);
      }
      if (roof) raw(px, pz, w + t, d + t, h, h - 0.5);
    }),
    // a wall along 'x' or 'z', optionally with a doorway in its middle
    wall: (x, z, len, axis, h, door = 0) => {
      if (!door) return K.b(x, z, axis === 'x' ? len : 0.9, axis === 'x' ? 0.9 : len, h);
      const wing = (len - door) / 2, off = (door + wing) / 2;
      for (const s of [-1, 1]) K.b(x + (axis === 'x' ? s * off : 0), z + (axis === 'z' ? s * off : 0), axis === 'x' ? wing : 0.9, axis === 'z' ? wing : 0.9, h);
      if (h > 3.1) K.b(x, z, axis === 'x' ? door : 0.9, axis === 'z' ? door : 0.9, h, 3);
    },
    arch: (x, z, axis, span, h) => pair(x, z, (px, pz) => {
      for (const s of [-1, 1]) raw(px + (axis === 'x' ? s * span / 2 : 0), pz + (axis === 'z' ? s * span / 2 : 0), 1.4, 1.4, h);
      raw(px, pz, axis === 'x' ? span + 1.4 : 1.2, axis === 'z' ? span + 1.4 : 1.2, h, h - 1);
    }),
    // a round column, near enough: a square with a bar each way
    round: (x, z, r, h, base = 0) => { K.b(x, z, r * 1.45, r * 1.45, h, base); K.b(x, z, r * 2, r * 0.8, h, base); K.b(x, z, r * 0.8, r * 2, h, base); },
    // a broken circle of wall round the middle: n pieces, the ones numbered in `gaps` left out (give both of a pair)
    ring: (r, h, n, gaps = [], thick = 0.9, base = 0) => {
      for (let i = 0; i < n; i++) {
        if (gaps.includes(i)) continue;
        const a = i / n * Math.PI * 2;
        raw(Math.cos(a) * r, Math.sin(a) * r, 2 * Math.PI * r / n * 1.04, thick, h, base, -a - Math.PI / 2);
      }
    },
    // a flat ring of floor at height y round the middle, in n straight pieces
    loft: (r, width, y, n) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; raw(Math.cos(a) * r, Math.sin(a) * r, 2 * Math.PI * (r + width / 2) / n * 1.02, width, y, y - 0.4, -a - Math.PI / 2); } },
    // a low lip along both edges of a straight bridge (to see the edge by: not cover, nothing to bump into)
    lips: (ax, az, bx, bz, w) => { const l = Math.hypot(bx - ax, bz - az), ang = -Math.atan2(bz - az, bx - ax), ox = -(bz - az) / l * (w / 2 - 0.14), oz = (bx - ax) / l * (w / 2 - 0.14);
      for (const s of [-1, 1]) K.look((ax + bx) / 2 + ox * s, (az + bz) / 2 + oz * s, l, 0.24, 0.2, 0, ang); },
    // the legs a platform stands on, down into the dark
    leg: (x, z, w, d = w) => K.look(x, z, w, d, -1.2, -34),
    // stairs that start up on something: from height y0 to y1 over `run` metres, climbing toward dir -- and their twin
    steps: (x, z, dir, y0, y1, run, width) => pair(x, z, (px, pz, s) => flight(px, pz, COMPASS[dir][0] * s, COMPASS[dir][1] * s, y0, y1, run, width)),
    flight: (x, z, dir, y0, y1, run, width) => flight(x, z, COMPASS[dir][0], COMPASS[dir][1], y0, y1, run, width),
    // battlements along a straight run at height y (looks only: they sit on a wall)
    merlons: (x0, z0, x1, z1, y, deep = 1.2) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.6)), ang = -Math.atan2(z1 - z0, x1 - x0);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; look(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 1.3, deep, y + 1, y, ang); } },
    // paint: a flat patch or a flag in a colour of its own (not turned to the other side, and left out of the white grid)
    paint: (x, y, z, w, h, d, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); m.userData.themeDecor = true; group.add(m); return m; },
    flag: (x, z, y, color) => { K.paint(x, y + 2.2, z, 0.18, 4.4, 0.18, 0xd8dde6); K.paint(x + 1.1, y + 3.7, z, 2.1, 1.3, 0.08, color); },
    poi: (label, x, z, y = 0) => pair(x, z, (px, pz, s) => pois.push([label + (s < 0 ? ' (far side)' : ''), px, pz, y])),
    mark: (label, x, z, y = 0) => pois.push([label, x, z, y]),
  };
  return K;
}

// spec (what the page has to know of the map is in map-list.js): outline (a walled ground) or mid + half (shapes over a drop);
// wall (height), battlements, spawn (half width of the pads), screenZ + screenW; light() sets the lamps, skin(group) dresses it instead of the
// white grid; draw(K) puts everything on it; then(K) is for what has to come after the pads and the dressing; last() after everything else,
// even the baking of the boxes (map-loader.js).
function sheetMap(id, spec) {
  planMap(id, () => layOutSheet(id, spec));
  if (spec.last) MAP_PLANS[id].last = spec.last;
}
function* layOutSheet(id, spec) {
  const group = MAP_GROUPS[id], { poly, turnShape } = SHEET;
  // the floor: `half` shapes are laid and turned, `mid` shapes are already symmetric
  const floors = spec.outline ? [poly(spec.outline)] : (spec.mid || []).slice();         // a walled ground (outline), or shapes over a drop
  for (const s of spec.half || []) floors.push(s, turnShape(s));
  const hx = Math.max(...floors.flatMap(s => s.out.map(p => Math.abs(p[0])))), hz = Math.max(...floors.flatMap(s => s.out.map(p => Math.abs(p[1]))));
  setMapBounds(id, hx * 2, hz * 2);
  floors.forEach((s, i) => {
    const m = floorSlab(s.out, s.holes, -1.2 - i * 0.0006, -i * 0.0006);                    // (a hair apart, so pieces that overlap do not shimmer)
    m.userData.floor = true; m.receiveShadow = true; group.add(m);
  });
  const standing = (x, z) => floors.some(s => inPoly(s.out, x, z) && !s.holes.some(h => inPoly(h, x, z)));
  MAP_VOID[id] = { halfX: hx, halfZ: hz, killY: -9, far: 14, inside: standing };

  const K = layoutTools(id);
  const more = spec.draw(K);                                                                   // (a large map draws itself in parts)
  if (more?.next) yield* more;
  if (spec.outline) spec.outline.forEach(([x, z], i) => {                                      // the wall round a walled ground
    const [u, v] = spec.outline[(i + 1) % spec.outline.length], len = Math.hypot(u - x, v - z);
    K.one((x + u) / 2, (z + v) / 2, len + 0.75, 1.2, spec.wall || 9, 0, Math.atan2(z - v, u - x));
    if (spec.battlements) K.merlons(x, z, u, v, spec.wall || 9);
  });
  // the pads at each end, and a screen in front of each so nobody is shot from the other one
  const sw = spec.spawn, padZ = hz - 2.6;
  MAP_SPAWNS[id] = { ally: { x0: -sw, x1: sw, z0: padZ - 0.7, z1: padZ + 0.7 }, enemy: { x0: -sw, x1: sw, z0: -padZ - 0.7, z1: -padZ + 0.7 } };
  if (spec.screenW) K.b(0, spec.screenZ, spec.screenW, 1.2, 5.8);                              // (a layout with something solid in front of its pads needs no extra screen)

  if (spec.skin) spec.skin(group); else _gridDress(id, CONCEPT_WHITE);                        // (a map with a look of its own dresses itself: public/story-maps.js)
  for (const m of group.children) if (m.isMesh && m.visible) m.castShadow = m.receiveShadow = true;
  if (spec.light) group.userData.relight = spec.light;
  if (spec.then) spec.then(K, group);
}

// ── ⚔️ 1v1 duel maps ────────────────────────────────────────────────────────�
// A 1v1 on a map built for ten players is five-sixths of a match spent finding the other person. These are four
// plain arenas for two, built from the same boxes as everything else, so a layout is a short list and an easy
// thing to add to. They were 36 x 56 m and Andy's verdict was "too tiny": they went to 72 x 112 m, and then to
// 144 x 224 m (twice the length and the breadth again), the spawns 200 m apart, about half a minute at a walk (less
// sliding, and the ramps are fast). The layouts below are still written as ONE 72 x 112 arena; the map is four of them
// (two tiles side by side, the second turned over, and the whole thing turned half a circle about the middle), plus the
// BIG pieces that only a map this size has (a high central wall, and high walls that split it into districts). Every
// layout is rotationally symmetric (turn it half a circle about the middle and it is the same map), so neither
// spawn has the better side; every one has ramps that lead somewhere worth standing; and no two share a recipe:
// long walls, waist-high walls, windowed walls (a sill and a lintel with a gap you can shoot through), arches,
// L-shaped bunkers, crate stacks and decks, with pillars only one ingredient of one map. The numbers are metres.
const DUEL_W = 144, DUEL_D = 224, DUEL_SPAWN_Z = 100;
const DUEL_HIGH_WALL = 5.5;   // a long wall is tall enough that nothing is seen over it from the floor (they were 3.2 to 3.6 m)
const DUEL_TILES = [{ ox: 36, oz: 56, fx: 1 }, { ox: -36, oz: 56, fx: -1 }];   // one old arena's centre, in the new map (the other two are these turned half a circle)
function buildDuelMap(name, o) {
  const W = o.w || DUEL_W, D = o.d || DUEL_D, SZ = o.spawnZ || DUEL_SPAWN_Z;   // (the small 1v1 arenas say their own size)
  registerMap(name);
  setMapBounds(name, W, D);
  const G = MAP_GROUPS[name];
  G._duelSize = { w: W, d: D, spawnZ: SZ };
  const tex = _duelGridTexture(o.floor, o.fine, o.bold);
  tex.repeat.set(W / 4, D / 4);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: tex }));
  ground.rotation.x = -Math.PI / 2;
  G.add(ground);
  // The border: a wall too tall to be anything but a wall.
  const T = 1, H = 10;
  addMapBox(name, 0, H / 2, -D / 2 - T / 2, W + 2 * T, H, T, o.wall);
  addMapBox(name, 0, H / 2,  D / 2 + T / 2, W + 2 * T, H, T, o.wall);
  addMapBox(name, -W / 2 - T / 2, H / 2, 0, T, H, D, o.wall);
  addMapBox(name,  W / 2 + T / 2, H / 2, 0, T, H, D, o.wall);
  // Cover is listed once and placed twice: where it is, and turned half a circle about the middle.
  // [x, z, width, height, depth, tone, elevation]: elevation is how far off the floor its bottom is (a lintel, a
  // parapet on a deck, a crate on a crate); left out it sits on the floor.
  // The arena of the layout is laid in each of the map's four quarters (see DUEL_TILES), then the pieces made for the whole
  // map (o.macro, o.macroRamps, in the map's own coordinates) go on top.
  const quarterCover = [], seen = new Set();
  for (const t of DUEL_TILES) for (const rot of [1, -1]) for (const [x, z, w, h, d, tone, e = 0] of o.cover) {
    const nx = rot * t.fx * x + t.ox, nz = rot * z + t.oz;
    const long = Math.max(w, d), thin = Math.min(w, d);
    const hh = (tone === 'tall' && e === 0 && long >= 8 && thin <= 1.8 && h >= 3) ? Math.max(h, DUEL_HIGH_WALL) : h;   // a long wall is a high wall
    const key = [nx, nz, w, hh, d, tone, e].join();
    if (seen.has(key)) continue;
    seen.add(key); quarterCover.push([nx, nz, w, hh, d, tone, e]);
  }
  for (const [x, z, w, h, d, tone, e = 0] of [...quarterCover, ...(o.macro || [])]) {
    const col = tone === 'hi' ? o.accent : tone === 'tall' ? o.tall : o.cover_;
    addMapBox(name, x, e + h / 2, z, w, h, d, col);
    if (x !== 0 || z !== 0) addMapBox(name, -x, e + h / 2, -z, w, h, d, col);
  }
  // Ramps likewise: a foot edge, the way it climbs, and the same turned half a circle. A ramp with no landing runs
  // straight onto whatever block it was built against (the same height by construction: rise = that block's top).
  const quarterRamps = [];
  for (const t of DUEL_TILES) for (const rot of [1, -1]) for (const r of o.ramps || []) {
    quarterRamps.push({ ...r, x: rot * t.fx * r.x + t.ox, z: rot * r.z + t.oz, ux: rot * t.fx * r.ux, uz: rot * r.uz });
  }
  for (const r of [...quarterRamps, ...(o.macroRamps || [])]) {
    const opt = { width: r.w, rise: r.rise, run: r.run, landing: r.land || 0, color: o.cover_, landColor: o.tall, lipColor: o.accent };
    addRamp(name, r.x, r.z, r.ux, r.uz, opt);
    addRamp(name, -r.x, -r.z, -r.ux, -r.uz, opt);
  }
  // Where each of you starts: a flat pad, blue and red.
  for (const [z, col] of [[SZ, 0x3a6aff], [-SZ, 0xff4a4a]]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(14, 0.04, 5), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.55 }));
    pad.position.set(0, 0.03, z); G.add(pad);
  }
  MAP_SPAWNS[name] = { ally: { x0: -6, x1: 6, z0: SZ - 2, z1: SZ + 2 }, enemy: { x0: -6, x1: 6, z0: -SZ - 2, z1: -SZ + 2 } };
  G._skyColor = o.sky;
  G._duelOpts = o;      // _duelFinish (below, once the decoration kit exists) dresses the arena from this
  // the palette the map-vote picture is drawn in (mapPictureGrid / drawMapPicture)
  const css = n => '#' + n.toString(16).padStart(6, '0');
  G._duelLook = { floor: o.floor, fine: o.fine, bold: o.bold, low: css(o.cover_), tall: css(o.tall), accent: css(o.accent), wall: css(o.wall) };
}
const GRID_LOOK = { floor: '#ffffff', fine: '#cdd6e0', bold: '#a3b4c8', wall: 0xffffff, cover_: 0xeef2f6, tall: 0xffffff, accent: 0xd6e6fa, sky: 0xa9d6f8 };
// White-grid concepts: every visible piece is either floor, cover, a ramp, or a supported deck.
const CONCEPT_LOOK = { _gridConcept: true, _skyColor: 0xc4d6e5, _duelLook: { floor: '#ffffff', fine: '#dedede', bold: '#9e9e9e', low: '#d6d6d6', tall: '#b4b4b4', accent: '#c2c2c2', wall: '#aaaaaa' } };
// A map drawn on a 1 m sheet W across and D deep: rects are its floor, as rows of squares [x0, x1, z0, z1], and past them you fall. layout() puts
// everything on it; its ramp(x, z, dir, run, rise, width) has the foot's middle at sheet (x, z) and climbs toward N, S, E or W.
function buildBlueprintMap(name, W, D, o, layout) {
  setMapBounds(name, W, D);
  const group = MAP_GROUPS[name], hx = W / 2, hz = D / 2, rects = o.rects || [[0, W - 1, 0, D - 1]];
  for (const [a, b, c, d] of rects) {                        // the ground: one grid-textured plane per patch
    const w = b - a + 1, dd = d - c + 1, x = a + w / 2 - hx, z = c + dd / 2 - hz, geo = new THREE.PlaneGeometry(w, dd).rotateX(-Math.PI / 2);
    const { position, uv } = geo.attributes, m = new THREE.Mesh(geo, CONCEPT_WHITE);
    for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) + x) / 4, (position.getZ(i) + z) / 4);
    m.position.set(x, 0, z); m.receiveShadow = true; group.add(m);
  }
  MAP_VOID[name] = { halfX: hx, halfZ: hz, killY: o.killY == null ? -9 : o.killY, far: 12, rects: rects.map(([a, b, c, d]) => ({ x0: a - hx, x1: b + 1 - hx, z0: c - hz, z1: d + 1 - hz })) };
  const toward = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  layout({ rects, ramp: (x, z, dir, run, rise, width) => gridRamp(name, x - hx, z - hz, ...toward[dir], run, rise, width) });
  const pad = ([x, z, hw, hd]) => ({ x0: x - hw - hx, x1: x + hw - hx, z0: z - hd - hz, z1: z + hd - hz });
  MAP_SPAWNS[name] = { ally: pad(o.spawnB), enemy: pad(o.spawnA) };                      // team A is the low-coordinate end, B the high
  _gridDress(name, CONCEPT_WHITE);
  for (const mesh of group.children) if (mesh.isMesh && mesh.visible) mesh.castShadow = mesh.receiveShadow = true;
  Object.assign(group, CONCEPT_LOOK);
}

// ── ramps, grids, trims and hazards of the engine's own box maps (moved here from game.js) ──
// 📐 Build a 45-degree ramp with a landing on top: rise = run, so exactly 45 degrees.
// (x0, z0) is the middle of the foot edge and (ux, uz) the way it climbs -- one of
// (0,1) (0,-1) (1,0) (-1,0). The game's floors are axis-aligned boxes, so the slope
// you see is a smooth wedge and the slope you walk on is a staircase of 0.25m
// hidden colliders under it: the same trick as the stairs, fine enough to feel
// like a ramp. Returns the AABB the whole thing covers, foot to far lip.
function addRamp(mapName, x0, z0, ux, uz, o = {}) {
  const RW = o.width || 5, RISE = o.rise || 3, RUN = o.run || RISE, LAND = o.landing == null ? 2.5 : o.landing, STEP = 0.25;
  const cMain = o.color != null ? o.color : 0xff9933, cLand = o.landColor != null ? o.landColor : 0xffb866, cLip = o.lipColor != null ? o.lipColor : 0xffee88;
  const th = Math.atan2(-uz, ux);                                   // turns shape-x onto (ux, uz)
  const zx = Math.sin(th), zz = Math.cos(th);                       // the extrusion's own direction
  const wedge = new THREE.Shape();
  wedge.moveTo(0, 0); wedge.lineTo(RUN, 0); wedge.lineTo(RUN, RISE); wedge.closePath();
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: RW, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: cMain }));
  mesh.rotation.y = th;
  mesh.position.set(x0 - zx * RW / 2, 0, z0 - zz * RW / 2);
  MAP_GROUPS[mapName].add(mesh);
  const alongX = Math.abs(ux) > 0.5;
  const at = (dist) => [x0 + ux * dist, z0 + uz * dist];
  const box = (dist0, len, y, h, color) => {                        // a slab from dist0, len long along the ramp
    const [cx, cz] = at(dist0 + len / 2);
    return addMapBox(mapName, cx, y, cz, alongX ? len : RW, h, alongX ? RW : len, color);
  };
  // The ground height under you comes from every box within your radius, i.e. from
  // the step half a body AHEAD -- at 45 degrees that alone would float your feet
  // 0.38m over the wedge. So the hidden steps sit one radius further along and half
  // a step lower, which centres the error.
  const n = Math.round(RISE / STEP), d = RUN / n;
  for (let i = 0; i < n; i++) {
    const h = (i + 0.5) * STEP;
    const had = MAP_COLLIDERS[mapName].length;
    box(PLAYER_RADIUS + i * d, d, h / 2, h, cMain).visible = false;   // collision only
    for (const c of MAP_COLLIDERS[mapName].slice(had)) c.rampStair = true;
  }
  registerRamp(mapName, { x0, z0, ux, uz, run: RUN, rise: RISE, halfW: RW / 2 });
  if (LAND > 0) {
    box(RUN, LAND, RISE / 2, RISE, cLand);                          // the landing on top
    box(RUN + LAND - 0.1, 0.1, RISE + 0.05, 0.1, cLip);             // lip stripe
  }
  const [ex, ez] = at(RUN + Math.max(0, LAND));
  const half = RW / 2;
  return alongX
    ? { minX: Math.min(x0, ex), maxX: Math.max(x0, ex), minZ: z0 - half, maxZ: z0 + half }
    : { minX: x0 - half, maxX: x0 + half, minZ: Math.min(z0, ez), maxZ: Math.max(z0, ez) };
}
function _duelGridTexture(floor, fine, bold) {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = floor; g.fillRect(0, 0, N, N);
  g.strokeStyle = fine; g.lineWidth = 2;                      // a 4 m tile cut into 1 m squares
  for (let i = 0; i <= N; i += N / 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, N); g.moveTo(0, i); g.lineTo(N, i); g.stroke(); }
  g.strokeStyle = bold; g.lineWidth = 6;                      // the tile edge, heavier
  g.strokeRect(0, 0, N, N);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if ('colorSpace' in t && THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
  else if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
  return t;
}
function _mechCanHurt() { return !isDead && !inLobby && match?.type !== 'range' && !countdownActive && !isShielded(); }
const _mechFeetY = () => camera.position.y - (window._crouchEye || PLAYER_EYE_HEIGHT);
// A map hazard that hurts the player: tick damage with the normal death path.
function _mechHurtPlayer(dmg, id) {
  if (!_mechCanHurt()) return false;
  if (adminCheats.godMode && currentUser?.isAdmin) { flashHitIndicator(); return false; }
  const me = players[myId];
  if (!me) return false;
  applyEnvironmentDamage(dmg, id);
  updateHealthHUD(me.hp);
  flashHitIndicator();
  if (me.hp <= 0 && !isDead) applyBotDamageToPlayer(id, null);
  return true;
}
// Detail, built the first time a map is played.
const _TH_FACES = [
  [[1, 0, 0], [[.5, -.5, .5], [.5, -.5, -.5], [.5, .5, -.5], [.5, .5, .5]]],
  [[-1, 0, 0], [[-.5, -.5, -.5], [-.5, -.5, .5], [-.5, .5, .5], [-.5, .5, -.5]]],
  [[0, 1, 0], [[-.5, .5, .5], [.5, .5, .5], [.5, .5, -.5], [-.5, .5, -.5]]],
  [[0, -1, 0], [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5]]],
  [[0, 0, 1], [[-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]]],
  [[0, 0, -1], [[.5, -.5, -.5], [-.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5]]],
];
function _thBuf() { return { p: [], n: [], c: [], boxes: 0 }; }
function _thBox(buf, host, lx, ly, lz, sx, sy, sz, hex) {
  const cs = Math.cos(host.rotation.y), sn = Math.sin(host.rotation.y);
  const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, bl = (hex & 255) / 255;
  const hx = host.position.x, hy = host.position.y, hz = host.position.z;
  const tx = (x, z) => x * cs + z * sn, tz = (x, z) => -x * sn + z * cs;
  const over = 0.008 + (buf.boxes++ % 4) * 0.004;              // a trim lies flush with what it is on: a few millimetres larger, so that the two do not flicker
  sx += over; sy += over; sz += over;
  for (const [nrm, quad] of _TH_FACES) {
    const nx = tx(nrm[0], nrm[2]), nz = tz(nrm[0], nrm[2]), ny = nrm[1];
    const V = quad.map(([cx, cy, cz]) => {
      const px = cx * sx + lx, py = cy * sy + ly, pz = cz * sz + lz;
      return [hx + tx(px, pz), hy + py, hz + tz(px, pz)];
    });
    for (const i of [0, 1, 2, 0, 2, 3]) { buf.p.push(V[i][0], V[i][1], V[i][2]); buf.n.push(nx, ny, nz); buf.c.push(r, g, bl); }
  }
}
function _thMesh(group, buf, glow) {
  if (!buf.p.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.p, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf.n, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.c, 3));
  const mat = glow ? new THREE.MeshBasicMaterial({ vertexColors: true })
                   : new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 14, specular: 0x2e3033 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.themeDecor = true; mesh.castShadow = false;
  group.add(mesh);
}
// ⬜ The WHITE GRID maps. Every lobby map from before them is archived (see ARCHIVED_MAP_IDS): the only modes that still deal the old maps are
// 5v5 and 10v10. These four are plain rooms: white walls and a white floor, a grid on every surface, nothing outside but a clear blue sky.
// They are built by buildDuelMap (so the layout is a short list, the same turned half a circle, with a screen across the middle that
// keeps the two starts from seeing each other), then every wall is given the grid, and no skyline or lit trim is added.
let _gridWallTex = null;
const _gridWallMats = {};
function _gridDress(name, gridMaterial = null) {
  const G = MAP_GROUPS[name];
  if (!gridMaterial && !_gridWallTex) _gridWallTex = _duelGridTexture('#ffffff', '#c6d0dc', '#9db0c6');
  for (const m of G.children) {
    const gp = m.isMesh && m.geometry && m.geometry.type === 'BoxGeometry' && m.geometry.parameters;
    if (!gp || !m.visible || (m.material && m.material.transparent) || m.userData.themeDecor) continue;     // (the spawn pads are see-through: left alone)
    const { width: w, height: h, depth: d } = gp, geo = m.geometry.clone(), uv = geo.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];                                             // +x -x +y -y +z -z: one grid tile per 4 m, whatever the size
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 4, uv.getY(i) * dims[f][1] / 4); }
    uv.needsUpdate = true; m.geometry = geo;
    const hex = m.material && m.material.color ? m.material.color.getHex() : 0xffffff;
    m.material = (gridMaterial && m.userData.surfaceKind==='metal' ? CONCEPT_METAL : gridMaterial) || _gridWallMats[hex] || (_gridWallMats[hex] = new THREE.MeshLambertMaterial({ map: _gridWallTex, color: hex }));
  }
  G._gridMap = true;
}
const CONCEPT_WHITE = new THREE.MeshLambertMaterial({ map: _duelGridTexture('#ffffff', '#d0d0d0', '#ababab'), flatShading: true });
const CONCEPT_METAL = new THREE.MeshStandardMaterial({ map: CONCEPT_WHITE.map, color:0xa4b9ca, metalness:.43, roughness:.43 });
const _gimV = new THREE.Vector3(), _gimActorCache = new WeakMap();
const _gimMe = {
  me: true, bot: null,
  get x() { return camera.position.x; }, get z() { return camera.position.z; }, get y() { return _mechFeetY(); },
  get id() { return myId; },
  hurt(d, id) { return _mechHurtPlayer(d, id); },
  heal(h) { const p = players[myId]; if (!p || isDead) return; const mx = matchMaxHp(); if (p.hp < mx) { p.hp = Math.min(mx, p.hp + h); updateHealthHUD(p.hp); } },
  push(dx, dz) { const l = Math.hypot(dx, dz); if (l > 1e-6 && !pilotedVehicle) moveWithWalls(_gimV.set(dx / l, 0, dz / l), l); },
  lift(v) { if (pilotedVehicle) return; if (!slamState || slamState.vel < v) slamState = { vel: v }; },
  root(ms) { playerRootedUntil = Math.max(playerRootedUntil, Date.now() + ms); },
  slow(f) { if (f < _gimSlowState.v) _gimSlowState.v = f; },
  boost(ms) { _gimBoostUntil = Math.max(_gimBoostUntil, Date.now() + ms); },
  teleport(x, z) { camera.position.x = x; camera.position.z = z; },
  refill(frac) {
    [selectedPrimaryIdx, selectedSecondaryIdx].forEach(idx => {
      const w = WEAPONS[idx], pool = weaponAmmo[idx];
      if (!w || !pool || w.noReload) return;
      pool.ammo = w.mag; pool.reserve = Math.min(w.reserve, pool.reserve + Math.ceil(w.reserve * frac));
    });
    updateAmmoHUD();
  },
  get airborne() { return !!slamState || playerYVel > 0.5; },
};
function _gimBot(b) {
  let a = _gimActorCache.get(b);
  if (a) return a;
  a = {
    me: false, bot: b,
    get x() { return b.x; }, get z() { return b.z; }, get y() { return b.y || 0; }, get id() { return b.id; },
    hurt(d, id) { _mechHurtBot(b, d, id); return true; },
    heal(h) { b.hp = Math.min(b.maxHp || 300, b.hp + h); },
    push(dx, dz) { const r = resolvePosCollisions(b.x + dx, b.z + dz, b.y || 0); b.x = r[0]; b.z = r[1]; },
    lift(v) { if (!(b.yVel > v)) b.yVel = v; b.y = b.y || 0; },
    root(ms) { b._gimRootT = Math.max(b._gimRootT || 0, ms / 1000); },
    slow(f) { b._gimSlow = Math.min(b._gimSlow == null ? 1 : b._gimSlow, f); },
    boost() {},
    teleport(x, z) { b.x = x; b.z = z; },
    refill() {},
    get airborne() { return (b.y || 0) > 0.4 || (b.yVel || 0) > 0.5; },
  };
  _gimActorCache.set(b, a);
  return a;
}
