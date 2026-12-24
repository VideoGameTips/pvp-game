// ── A body is one draw ───────────────────────────────────────────────────────────────────────────
// A person is a head, a chest, two arms and two legs that bend, and whatever sticks out of them (a hat, a beak, a shell).
// All of it is one shape on ten joints with one picture, so sixteen people in a fight are sixteen draws, not three hundred.
//   sheet     the 24 sides of the six blocks on one picture, 8 across and 4 down: head, chest, arm, leg
//   shape     the blocks and the worn things, every point tied to its joint
//   outline   the same shape once more, a little bigger, inside out, in one colour: whose side they are on
window.PVP_PEOPLE = (() => {
  const SIDES = ['right', 'left', 'top', 'bottom', 'front', 'back'];                          // the order THREE draws a box in
  const PARTS = ['head', 'torso', 'arm', 'leg'], ACROSS = 8, DOWN = 4, PLAIN = 6;             // PLAIN: the cell behind the head's six, near white, for worn things (their colour is in their points)
  const JOINTS = ['head', 'torso', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR'];

  // ── what somebody wears ──
  // A picture is a painter: it is handed p(colour, x, y, wide, high) and thinks in 16 x 16 dots.
  const half = (draw, from) => p => draw((c, x, y, w = 1, h = 1) => { const a = Math.max(y, from), b = Math.min(y + h, from + 8); if (b > a) p(c, x, (a - from) * 2, w, (b - a) * 2); });
  // faces: { head, torso, arm, leg }, each { front, back, right, left, top, bottom }. The halves of an arm and a leg are for the sleeve in your own view and for the skin painter.
  function person(faces, more) {
    return { sheetFaces: faces, head: { ...faces.head, side: faces.head.right }, torso: { ...faces.torso, side: faces.torso.right },
      armU: half(faces.arm.front, 0), armF: half(faces.arm.front, 8), leg: half(faces.leg.front, 0), shin: half(faces.leg.front, 8), ...more };
  }
  // The same from the parts a painter of skins fills in: an upper and a lower half of each limb, with the hand and the boot at its end.
  function fromParts({ head, torso, armU, armF, leg, shin }, { hand, foot, ...more }) {
    const at = (draw, a, b) => p => draw((c, x, y, w = 1, h = 1) => p(c, x, a + y * (b - a) / 16, w, h * (b - a) / 16)), css = c => typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c;
    const limb = (upper, lower, bend, end) => { const all = p => { at(upper, 0, bend)(p); at(lower, bend, 14)(p); p(css(end), 0, 14, 16, 2); }, cap = p => p(css(end), 0, 0, 16, 16); return { front: all, back: all, right: all, left: all, top: upper, bottom: cap }; };
    const box = f => ({ ...f, right: f.right || f.side, left: f.left || f.side });
    return { ...person({ head: box(head), torso: box(torso), arm: limb(armU, armF, 10.5, hand), leg: limb(leg, shin, 8.5, foot) }, { hand, foot, fine: true, ...more }), armU, armF, leg, shin };
  }
  // All 24 sides on one picture. Fine art has 64 dots a side instead of 16; art.finish works a side over and gives back how it shines (The Blank's metal).
  const looks = new Map();
  // art.fetch: its pictures are in a file of their own. ready(art) gets it, once; painted(art, draw) draws now, in plain colours, and again when it is here.
  const ready = art => art.fetch ? art.coming ||= art.fetch().then(() => { delete art.fetch; }).finally(() => { delete art.coming; }) : Promise.resolve();
  const painted = (art, draw) => { draw(); if (art.fetch) ready(art).then(draw, e => console.warn('[skin]', art._id, e)); };
  function look(art) {
    const had = looks.get(art._id); if (had) { if (art.fetch && !art.coming) painted(art, had.draw); return had; }
    const dots = art.fine ? 64 : 16, scale = dots / 16, canvas = () => { const c = document.createElement('canvas'); c.width = dots * ACROSS; c.height = dots * DOWN; return c; };
    const layers = { map: canvas(), ...(art.finish && { glow: canvas(), orm: canvas() }) }, on = Object.fromEntries(Object.entries(layers).map(([k, c]) => [k, c.getContext('2d')])), side = document.createElement('canvas'); side.width = side.height = dots;
    const g = side.getContext('2d', { willReadFrequently: true }), p = (c, x, y, w = 1, h = 1) => { const X = Math.round(x * scale), Y = Math.round(y * scale); g.fillStyle = c; g.fillRect(X, Y, Math.round((x + w) * scale) - X, Math.round((y + h) * scale) - Y); };
    const draw = () => PARTS.forEach((part, j) => SIDES.forEach((name, i) => {
      g.clearRect(0, 0, dots, dots); art.sheetFaces[part][name](p); const shine = art.finish?.(g, part, name); on.map.drawImage(side, i * dots, j * dots);
      if (shine) for (const k of ['glow', 'orm']) on[k].drawImage(shine[k], i * dots, j * dots);
    }));
    const made = { draw: () => { draw(); for (const k in layers) if (made[k]) made[k].needsUpdate = true; } };
    painted(art, made.draw);
    for (let i = 0; i < 256; i++) { const v = 236 + (Math.imul(i + 3, 2654435761) >>> 0) % 20; on.map.fillStyle = `rgb(${v},${v},${v})`; on.map.fillRect((PLAIN + (i & 15) / 16) * dots, (i >> 4) * scale, scale, scale); }
    if (on.orm) { on.orm.fillStyle = 'rgb(255,200,0)'; on.orm.fillRect(PLAIN * dots, 0, dots, dots); }
    for (const [k, c] of Object.entries(layers)) { const x = made[k] = new THREE.CanvasTexture(c); x.magFilter = THREE.NearestFilter; x.minFilter = THREE.NearestMipmapNearestFilter; if (k !== 'orm') x.colorSpace = THREE.SRGBColorSpace; }
    looks.set(art._id, made); return made;
  }
  function material(art) {
    const { map, orm, glow } = look(art);
    return shines(orm ? new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, emissive: 0xffffff, emissiveMap: glow, envMapIntensity: 1.6 })
      : new THREE.MeshLambertMaterial({ map }));
  }
  // Somebody's 24 sides as a canvas: use(canvas) is called now, and again when pictures that were on their way are here.
  const picture = (art, use) => { const { map } = look(art); painted(art, () => use(map.image)); };
  function forget(art) { const l = art && looks.get(art._id); if (l) { for (const t of Object.values(l)) t.dispose?.(); looks.delete(art._id); } }

  // Collects boxes and other shapes into one. `joint` ties a point to its joints: [first, second, share of the second].
  function builder() {
    const pos = [], nor = [], uv = [], col = [], glow = [], out = [], si = [], sw = [], index = [];
    const v = new THREE.Vector3(), n = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
    function add(geometry, matrix, joint, { cell, tint = white, shine = 0, span } = {}) {
      const a = geometry.attributes, first = pos.length / 3, turn = new THREE.Matrix3().getNormalMatrix(matrix), middle = new THREE.Vector3().applyMatrix4(matrix);
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(matrix); n.fromBufferAttribute(a.normal, i).applyMatrix3(turn).normalize();
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z);
        const [cx, cy] = cell(i), [w, h] = span ? span(i) : [1, 1], inset = k => .02 + .96 * k;
        uv.push((cx + inset(a.uv ? a.uv.getX(i) * w : .5)) / ACROSS, 1 - (cy + 1 - inset(a.uv ? a.uv.getY(i) * h : .5)) / DOWN);
        col.push(tint.r, tint.g, tint.b); glow.push(shine);
        const [j0, j1, k] = joint(v); si.push(j0, j1, 0, 0); sw.push(1 - k, k, 0, 0);
        v.sub(middle); v.set(Math.sign(Math.round(v.x * 1e4)), Math.sign(Math.round(v.y * 1e4)), Math.sign(Math.round(v.z * 1e4))).normalize(); out.push(v.x, v.y, v.z);      // away from the middle, corners outwards
      }
      const order = geometry.index ? geometry.index.array : Array.from({ length: a.position.count }, (_, i) => i);
      for (const i of order) index.push(first + i);
    }
    function done() {
      const g = new THREE.BufferGeometry(), put = (name, list, size) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
      put('position', pos, 3); put('normal', nor, 3); put('uv', uv, 2); put('color', col, 3); put('glow', glow, 1); put('outwards', out, 3); put('skinWeight', sw, 4);
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setIndex(index); g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    }
    return { add, done };
  }

  const side = geometry => { const of = []; for (const { start, count, materialIndex } of geometry.groups) for (let i = start; i < start + count; i++) of[geometry.index.getX(i)] = materialIndex; return of; };
  const at = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), up = (rows, cell) => i => [cell[i], rows];
  // Where each worn block is on somebody standing straight, how big and what colour.
  function wornBlocks(Q, worn = []) {
    return worn.map(([where, x, y, z, w, h, d, colour, more]) => {
      const { tilt = 0, glow = 0 } = more || {}, head = where === 'h', k = (head ? Q.head : Q.tw) / 16;
      return { on: head ? 'head' : 'torso', size: [w * k, h * k, d * k], dots: [w, h, d], glow, tint: new THREE.Color('#' + colour),
        place: at(x * k, (head ? Q.headCenter : (Q.torsoBot + Q.torsoTop) / 2) + y * k, z * k).multiply(new THREE.Matrix4().makeRotationZ(tilt)) };
    });
  }
  // Q: the sizes of the blocks (BLANK, VESPER). worn: blocks in dots (cast-art.js). gear: { head, torso }, groups of ordinary meshes (hair) in the body's own space.
  function shape(Q, worn = [], gear = []) {
    const b = builder(), J = Object.fromEntries(JOINTS.map((name, i) => [name, i])), only = j => () => [j, 0, 0];
    const block = (w, h, d, x, y, z, row, joint, rings = 1) => { const g = new THREE.BoxGeometry(w, h, d, 1, rings, 1); b.add(g, at(x, y, z), joint, { cell: up(row, side(g)) }); g.dispose(); };
    block(Q.head, Q.head, Q.head, 0, Q.headCenter, 0, 0, only(J.head));
    block(Q.tw, Q.th, Q.td, 0, (Q.torsoBot + Q.torsoTop) / 2, 0, 1, only(J.torso));
    // A limb is one box with a few rings where it bends.
    const limb = (w, h, d, x, top, bend, row, upper, lower) => {
      const g = new THREE.BoxGeometry(w, h, d, 1, 4, 1), p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal, levels = [top - h, bend - .045, bend, bend + .045, top];
      for (let i = 0; i < p.count; i++) { const y = levels[Math.round((p.getY(i) / h + .5) * 4)]; p.setY(i, y - top + h / 2); if (Math.abs(n.getY(i)) < .5) uv.setY(i, (y - top + h) / h); }
      b.add(g, at(x, top - h / 2, 0), v => [upper, lower, v.y > bend + .02 ? 0 : v.y < bend - .02 ? 1 : .5], { cell: up(row, side(g)) }); g.dispose();
    };
    for (const [s, S] of [[-1, 'L'], [1, 'R']]) {
      limb(Q.aw, Q.ah, Q.ad, s * (Q.tw + Q.aw) / 2, Q.torsoTop, BODY.elbow, 2, J['arm' + S], J['elbow' + S]);
      limb(Q.lw, Q.lh, Q.ld, s * Q.lw / 2, Q.lh, BODY.knee, 3, J['leg' + S], J['knee' + S]);
    }
    const plain = () => [PLAIN, 0];
    for (const { on, size, dots: [w, h, d], place, tint, glow } of wornBlocks(Q, worn)) {
      const g = new THREE.BoxGeometry(...size), of = side(g);
      b.add(g, place, only(J[on]), { cell: plain, tint, shine: glow, span: i => (of[i] < 2 ? [d, h] : of[i] < 4 ? [w, d] : [w, h]).map(v => Math.min(1, Math.ceil(v) / 16)) }); g.dispose();
    }
    for (const root of gear) { root.updateMatrixWorld(true); root.traverse(o => { if (o.isMesh) b.add(o.geometry, o.matrixWorld, only(J.head), { cell: plain, tint: o.material.color }); }); }
    return b.done();
  }
  const kept = new Map();                                     // everybody of one build shares a shape; one with their own hair does not
  // The body itself. joints: the ten of JOINTS, standing at rest, children of `group`. gear: see shape().
  let rest = null;
  function body(group, art, Q, joints, gear = []) {
    const key = art.worn ? art._id : Q === BLANK ? 'plain' : 'wide', own = gear.length > 0; let geometry = own ? null : kept.get(key);
    if (!geometry) { geometry = shape(Q, art.worn, gear); if (!own) kept.set(key, geometry); }
    if (!rest) { group.updateMatrixWorld(true); const home = group.matrixWorld.clone().invert(); rest = joints.map(j => home.clone().multiply(j.matrixWorld).invert()); }
    const mesh = new THREE.SkinnedMesh(geometry, material(art)); mesh.bind(new THREE.Skeleton(joints, rest), new THREE.Matrix4());
    mesh.castShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .95, 0), 2); mesh.userData.noSmooth = true; mesh.userData.sharedGeo = !own;
    group.add(mesh); group._body = mesh; return mesh;
  }

  // A worn thing can shine by itself (a visor, a lamp, a flame): how much is in its points.
  function shines(material) {
    material.vertexColors = true;
    material.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;\nvarying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
    };
    material.customProgramCacheKey = () => 'person'; material.clone = () => shines(new material.constructor().copy(material));      // (the red of a hit is a copy)
    return material;
  }

  // ── whose side they are on ──
  const screen = { value: 720 };
  const line = (color, dots) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide, toneMapped: false });
    m.onBeforeCompile = s => {
      s.uniforms.screen = screen; s.uniforms.dots = { value: dots };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 outwards;\nuniform float screen, dots;')
        .replace('#include <project_vertex>', `vec3 away = mat3(bindMatrixInverse) * mat3(boneMatX * skinWeight.x + boneMatY * skinWeight.y) * mat3(bindMatrix) * outwards;
          float far = -(modelViewMatrix * vec4(transformed, 1.)).z;
          transformed += normalize(away) * clamp(far * dots * 2. / (projectionMatrix[1][1] * screen), .011, .16);
          #include <project_vertex>
          vec4 behind = projectionMatrix * (mvPosition - vec4(0., 0., .22, 0.));                  // the line stays behind the body: round the outside, never across it
          gl_Position.z = behind.z / behind.w * gl_Position.w;`);
    };
    m.customProgramCacheKey = () => 'outline';
    return m;
  };
  const LINES = { ally: line(0x3aa0ff, 2), enemy: line(0xff3b3b, 1.6) };
  // which: 'ally', 'enemy' or null
  function outline(group, which) {
    const body = group?._body, had = group?._outline; if (!body || (group._side || null) === (which || null)) return;
    group._side = which || null;
    if (!which) { if (had) had.visible = false; return; }
    if (!had) {
      const o = group._outline = new THREE.SkinnedMesh(body.geometry, LINES[which]); o.bind(body.skeleton, body.bindMatrix); o.boundingSphere = body.boundingSphere; o.userData.sharedGeo = o.userData.sharedLook = o.userData.outline = o.userData.noSmooth = true; o.raycast = () => {};
      body.parent.add(o);
    }
    group._outline.material = LINES[which]; group._outline.visible = true;
  }
  const measure = height => { screen.value = height; };

  return { JOINTS, person, fromParts, body, wornBlocks, outline, measure, forget, ready, painted, picture };
})();
