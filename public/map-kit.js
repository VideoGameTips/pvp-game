// 🧰 THE BUILDING TOOLS the map files share. Everything here only runs while a map is being built (see map-loader.js).
//
//   seeded(n)              random numbers that come out the same for every player
//   inPoly(p, x, z)        is a point inside an outline
//   softStep(a, b, v)      from 0 to 1, softly
//   paintedTexture         a picture painted with code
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

// A picture painted with code: paint(g, w, h). repeat: how often it is laid side by side (a number, or [across, up]); without it, once.
function paintedTexture(w, h, paint, repeat = 0) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...(repeat.length ? repeat : [repeat, repeat])); }
  return t;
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
  cutMesh(mesh, Math.max(X, Z) / 3);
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
function onLand(K, height, x, z, w, d, up, turn = 0) {
  const hs = [height(x, z), height(x - w / 2, z - d / 2), height(x + w / 2, z - d / 2), height(x - w / 2, z + d / 2), height(x + w / 2, z + d / 2)];
  const base = Math.min(...hs) - 0.3, top = Math.max(...hs) + up;
  K.one(x, z, w, d, top, base, turn);
  return { base, top };
}
// (for such a map: only the land and what stands on it is seen, not the kit's own floor, walls and blocks)
const onlyScenery = g => { for (const o of g.children) if (o.isMesh && !o.userData.themeDecor && !o.isInstancedMesh) o.visible = false; };

// many copies of one shape, drawn in one go: list of [x, y, z, sx, sy, sz, turn, tilt]
function drawCrowd(group, geo, material, list) {
  if (!list.length) return;
  const mesh = new THREE.InstancedMesh(geo, material, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, sx, sy, sz, ry = 0, rz = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, rz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.userData.themeDecor = true; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
}
const flatLook = color => new THREE.MeshLambertMaterial({ color, flatShading: true });

// The big 10v10 blockouts are drawn on a stud grid: S metres to a stud across, Y metres to a stud up.
const STUD = 0.75, STUD_UP = 0.375;
// wide, deep: in studs. draw({ group, block, ramp, wall }) works in metres: block(x, z, width, depth, top, base), ramp(x, z, ux, uz, run, rise, width),
// wall(x, z, span, axis, base, top, headroom, gap) with a doorway in the middle.
function studMap(id, wide, deep, about, draw) {
  addMap(id, Object.assign({ sky: 0xc4d6e5, grid: 'concept' }, about), () => {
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

// spec: name, desc, sky, zen, music, fog, fx, snd, look; big (10v10 and 5v5 only); outline (a walled ground) or mid + half (shapes over a drop);
// wall (height), battlements, spawn (half width of the pads), screenZ + screenW; light() sets the lamps, skin(group) dresses it instead of the
// white grid; draw(K) puts everything on it; then(K) is for what has to come after the pads and the dressing; last() after everything else,
// even the baking of the boxes (map-loader.js).
function sheetMap(id, spec) {
  const air = { fog: spec.fog || [260, 1400], zen: spec.zen, gusty: 0.02, snd: spec.snd || {} };
  if (spec.fx) air.fx = spec.fx;
  addMap(id, { name: spec.name, desc: spec.desc, sky: spec.sky, music: spec.music, air, grid: 'concept', pools: spec.big ? [BIG_NEW_MAP_IDS, FIVE_NEW_MAP_IDS] : [] }, () => layOutSheet(id, spec));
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

// ── faces that fight ──
// Two things run into each other with a side in the same plane (two walls at a corner, a deck on a post): both draw it, and it flickers.
// The smaller of the two draws that side 5 mm further in (3 cm out in the scenery, which is only seen from afar). What you bump into
// and stand on does not change.
function settleFaces(id) {
  const NEAR = 0.0015, things = [], v = new THREE.Vector3(), one = new THREE.Vector3(), axes = ['x', 'y', 'z'];
  MAP_GROUPS[id].updateMatrixWorld(true);
  MAP_GROUPS[id].traverse(mesh => {
    const p = mesh.geometry?.attributes.position;
    if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.visible || p.count > 3000 || p.isInterleavedBufferAttribute) return;
    if ([].concat(mesh.material).some(m => m.transparent || m.polygonOffset || !m.depthWrite)) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    things.push({ mesh, box: new THREE.Box3().setFromObject(mesh, true), moved: [0, 0, 0, 0, 0, 0] });
  });
  things.sort((a, b) => a.box.min.x - b.box.min.x);
  const meets = (a, b, axis) => a.box.min[axis] < b.box.max[axis] - NEAR && b.box.min[axis] < a.box.max[axis] - NEAR;
  const face = (a, k) => { const [u, w] = axes.filter((_, i) => i !== k); return (a.box.max[u] - a.box.min[u]) * (a.box.max[w] - a.box.min[w]); };
  const beside = axes.flatMap(() => [new Map(), new Map()]);                          // for each of the six sides: thing -> those it shares the plane with
  const link = (map, a, b) => (map.get(a) || map.set(a, []).get(a)).push(b);
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length && things[j].box.min.x < things[i].box.max.x - NEAR; j++) {
    const a = things[i], b = things[j];
    if (!meets(a, b, 'y') || !meets(a, b, 'z')) continue;
    for (let side = 0; side < 6; side++) {
      const end = side & 1 ? 'max' : 'min', axis = axes[side >> 1];
      if (Math.abs(a.box[end][axis] - b.box[end][axis]) < NEAR) { link(beside[side], a, b); link(beside[side], b, a); }
    }
  }
  beside.forEach((map, side) => {                                                    // the largest stays where it is; each of the others takes the first free step in
    const placed = new Set();
    for (const a of [...map.keys()].sort((p, q) => face(q, side >> 1) - face(p, side >> 1))) {
      const taken = map.get(a).filter(b => placed.has(b)).map(b => b.moved[side]);
      while (taken.includes(a.moved[side])) a.moved[side]++;
      placed.add(a);
    }
  });
  const edge = MAP_BOT_BOUNDS[id] || MAP_BOUNDS[id];
  for (const { mesh, box, moved } of things) {
    if (!moved.some(Boolean)) continue;
    const IN = Math.max(box.max.x - edge.halfX, -box.min.x - edge.halfX, box.max.z - edge.halfZ, -box.min.z - edge.halfZ) > 3 ? 0.03 : 0.005;
    const p = (mesh.geometry = mesh.geometry.clone()).attributes.position, back = mesh.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); one.copy(v);
      moved.forEach((n, side) => { const axis = axes[side >> 1], end = side & 1 ? 'max' : 'min'; if (n && Math.abs(v[axis] - box[end][axis]) < NEAR) one[axis] += (side & 1 ? -IN : IN) * n; });
      if (!one.equals(v)) { one.applyMatrix4(back); p.setXYZ(i, one.x, one.y, one.z); }
    }
  }
}
