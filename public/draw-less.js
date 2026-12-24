// ── Fewer draws ──────────────────────────────────────────────────────────────────────────────────
// The graphics card is handed one mesh at a time, and each costs about the same however small it is. A rifle is 140 little
// parts and a person ten boxes with six pictures each, so a match with fifteen people was 3,900 draws a frame.
//   join        many shapes become one
//   joinParts   the parts of a model that shine alike become one mesh, their own colours go along in the points
//   sheet       the six pictures of a box go on one, and the box becomes one draw
window.PVP_DRAW = (() => {
  // A copy of a ball, a tube or a box: three.js first makes a new one of its own default size, 500 points, only to throw them away. Copies are made by the
  // hundred when guns, vehicles and maps are built.
  THREE.BufferGeometry.prototype.clone = function () {
    const g = new THREE.BufferGeometry().copy(this); g.type = this.type;
    if (this.parameters) g.parameters = { ...this.parameters };
    return g;
  };
  // list: [{ geometry, matrix, tint }]. The new shape carries `uv` (for pictures) and `color` (the parts' colours) if asked to.
  const v = new THREE.Vector3(), facing = new THREE.Matrix3();
  function join(list, { uv = false, color = false } = {}) {
    let points = 0, corners = 0;
    for (const { geometry: g } of list) { points += g.attributes.position.count; corners += (g.index || g.attributes.position).count; }
    const out = new THREE.BufferGeometry();
    const lay = (name, size) => { const a = new Float32Array(points * size); out.setAttribute(name, new THREE.BufferAttribute(a, size)); return a; };
    const pos = lay('position', 3), nor = lay('normal', 3), col = color && lay('color', 3), pic = uv && lay('uv', 2);
    const index = new (points > 65535 ? Uint32Array : Uint16Array)(corners);
    let at = 0, turn = 0;
    for (const { geometry, matrix, tint } of list) {
      const bare = !geometry.attributes.normal, g = bare ? geometry.clone().applyMatrix4(matrix) : geometry;
      if (bare) g.computeVertexNormals();
      const a = g.attributes, n = a.position.count, end = turn + (g.index || a.position).count, turned = facing.getNormalMatrix(matrix);
      if (bare) { pos.set(a.position.array, at * 3); nor.set(a.normal.array, at * 3); }
      else for (let i = 0, k = at * 3; i < n; i++, k += 3) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(matrix); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        v.fromBufferAttribute(a.normal, i).applyNormalMatrix(turned); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
      }
      if (pic && a.uv) pic.set(a.uv.array, at * 2);
      if (col) for (let i = 0, c = at * 3; i < n; i++) {
        col[c++] = (tint ? tint.r : 1) * (a.color ? a.color.getX(i) : 1);
        col[c++] = (tint ? tint.g : 1) * (a.color ? a.color.getY(i) : 1);
        col[c++] = (tint ? tint.b : 1) * (a.color ? a.color.getZ(i) : 1);
      }
      const first = turn;
      for (; turn < end; turn++) index[turn] = at + (g.index ? g.index.array[turn - first] : turn - first);
      if (matrix.determinant() < 0) for (let i = first; i < end; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]];   // mirrored: or its faces look inwards
      at += n;
    }
    out.setIndex(new THREE.BufferAttribute(index, 1));
    out.computeBoundingBox(); out.computeBoundingSphere();
    return out;
  }

  const PICTURES = ['map', 'bumpMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'envMap'];
  // Two materials with the same look differ in nothing but their colour (and in how rough or shiny they are by less than you would see).
  const lookOf = m => [m.type, ...PICTURES.map(p => m[p]?.uuid), Math.round((m.roughness || 0) * 5), Math.round((m.metalness || 0) * 4),
    Math.round((m.shininess || 0) / 40), Math.round((m.envMapIntensity || 0) * 2), m.emissive && m.emissiveIntensity ? m.emissive.getHex() : 0, m.side,
    m.transparent ? m.opacity : 1, m.depthWrite, m.blending, m.flatShading, m.alphaTest, m.customProgramCacheKey()].join();
  const room = o => { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()).multiply(o.scale); return s.x * s.y + s.y * s.z + s.x * s.z; };
  // A part painted with several materials is as many parts.
  function onePaint(o) {
    if (!Array.isArray(o.material)) return [o];
    const { index, attributes, groups } = o.geometry;
    return groups.map(({ start, count, materialIndex }) => {
      const m = new THREE.Mesh(o.geometry.clone().setIndex(Array.from({ length: Math.min(count, (index || attributes.position).count - start) }, (_, i) => index ? index.getX(start + i) : start + i)), o.material[materialIndex]);
      m.matrixWorld.copy(o.matrixWorld); m.scale.copy(o.scale); return m;
    });
  }
  // Every material under `root` has to be root's own: the joined meshes keep the biggest part's and repaint it white.
  function joinParts(root) {
    root.updateMatrixWorld(true);
    const home = root.matrixWorld.clone().invert(), looks = new Map(), out = new THREE.Group();
    root.traverse(o => {
      if (o.isMesh && o.geometry && o.material) for (const part of onePaint(o)) {
        const look = lookOf(part.material); (looks.get(look) || looks.set(look, []).get(look)).push(part);
      }
    });
    for (const parts of looks.values()) {
      const material = parts.reduce((a, b) => room(b) > room(a) ? b : a).material;
      const geometry = join(parts.map(o => ({ geometry: o.geometry, matrix: home.clone().multiply(o.matrixWorld), tint: o.material.color })),
        { uv: PICTURES.some(p => material[p]), color: true });
      for (const o of parts) if (o.material !== material) o.material.dispose();
      material.color?.set(0xffffff); material.vertexColors = true; material.needsUpdate = true;
      out.add(new THREE.Mesh(geometry, material));
    }
    Object.assign(out.userData, root.userData);
    return out;
  }

  // A box's sides in the order THREE draws them, on a sheet of 4 x 2 cells (cells of 2^n: the smaller copies for far away never mix two sides).
  const SIDES = 6, ACROSS = 4, DOWN = 2;
  function sheet(pictures) {
    const { width: w, height: h } = pictures[0].image, c = document.createElement('canvas'); c.width = w * ACROSS; c.height = h * DOWN;
    const g = c.getContext('2d'); pictures.forEach((p, i) => g.drawImage(p.image, (i % ACROSS) * w, Math.floor(i / ACROSS) * h));
    const t = new THREE.CanvasTexture(c), like = pictures[0];
    t.magFilter = like.magFilter; t.minFilter = like.minFilter; t.generateMipmaps = like.generateMipmaps; t.colorSpace = like.colorSpace;
    return t;
  }
  // The same box, each side looking at its own cell. Half a dot is left off at the edges, so no side shows its neighbour's.
  const onSheet = new WeakMap();
  function sheetBox(geometry, dots = 64) {
    let g = onSheet.get(geometry);
    if (!g) {
      onSheet.set(geometry, g = geometry.clone());
      const uv = g.attributes.uv = g.attributes.uv.clone(), done = new Set(), inset = v => (0.5 + v * (dots - 1)) / dots;
      for (const { start, count, materialIndex: k } of g.groups.slice(0, SIDES)) for (let i = start; i < start + count; i++) {
        const v = g.index ? g.index.getX(i) : i; if (done.has(v)) continue; done.add(v);
        uv.setXY(v, (k % ACROSS + inset(uv.getX(v))) / ACROSS, 1 - (Math.floor(k / ACROSS) + 1 - inset(uv.getY(v))) / DOWN);
      }
      g.clearGroups();
    }
    return g;
  }
  return { join, joinParts, sheet, sheetBox };
})();
