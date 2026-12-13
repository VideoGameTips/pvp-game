// 🛡️ THE BUNKER PROP: a poured-concrete bunker (form-board lines, stains, a sloped footing, firing slits, framed doorways, a steel
// door, lamps, vents, sandbags on the roof) and the sandbag stack that goes with it. Built to whatever size it is asked for, so it
// sits exactly on the walls a map already collides with. Used by Vastlands (public/vast-maps.js).
(() => {
  'use strict';
  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function texture(size, paint) {
    const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const specks = (g, r, size, n, inks, big) => { for (let i = 0; i < n; i++) { g.fillStyle = inks[Math.floor(r() * inks.length)]; g.fillRect(r() * size, r() * size, 1 + r() * big, 1 + r() * big * 0.7); } };
  // one tile is 3 m of wall: board lines, tie holes, rain stains and pits
  const concrete = (base, seed) => texture(512, (g, S) => {
    const r = seeded(seed); g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, w = 30 + r() * 110, q = g.createRadialGradient(x, y, 2, x, y, w); q.addColorStop(0, r() < 0.5 ? 'rgba(60,58,50,.10)' : 'rgba(215,212,200,.10)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - w, y - w, w * 2, w * 2); }
    specks(g, r, S, 9000, ['rgba(30,28,24,.20)', 'rgba(255,255,255,.13)', 'rgba(80,70,50,.14)'], 2.6);
    for (let y = 0; y < S; y += 64) { g.fillStyle = 'rgba(40,36,30,.20)'; g.fillRect(0, y, S, 2); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(0, y + 2, S, 2); }
    for (let y = 96; y < S; y += 192) for (let x = 64; x < S; x += 128) { g.fillStyle = 'rgba(25,22,18,.55)'; g.beginPath(); g.arc(x, y, 6, 0, 6.29); g.fill(); g.fillStyle = 'rgba(120,70,35,.22)'; g.fillRect(x - 3, y + 5, 6, 30 + r() * 60); }
    for (let i = 0; i < 34; i++) { const x = r() * S, y = r() * S, l = 40 + r() * 190, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(38,34,26,.22)'); q.addColorStop(1, 'rgba(38,34,26,0)'); g.fillStyle = q; g.fillRect(x, y, 3 + r() * 12, l); }
    g.strokeStyle = 'rgba(30,26,20,.4)'; g.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 26; y += 6 + r() * 14; g.lineTo(x, y); } g.stroke(); }
  });
  const steel = () => texture(128, (g, S) => { const r = seeded(9); g.fillStyle = '#4a5054'; g.fillRect(0, 0, S, S); specks(g, r, S, 500, ['rgba(0,0,0,.2)', 'rgba(255,255,255,.1)'], 3); specks(g, r, S, 90, ['rgba(140,75,30,.45)', 'rgba(110,55,20,.35)'], 9); });
  const burlap = () => texture(128, (g, S) => {
    const r = seeded(17); g.fillStyle = '#a8966a'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 4) { g.fillStyle = 'rgba(70,55,30,.22)'; g.fillRect(0, y, S, 1.5); } for (let x = 0; x < S; x += 4) { g.fillStyle = 'rgba(255,240,200,.14)'; g.fillRect(x, 0, 1.5, S); }
    specks(g, r, S, 260, ['rgba(60,45,25,.3)', 'rgba(220,205,160,.25)'], 5);
  });

  let MATS = null;
  function materials() {
    if (MATS) return MATS;
    const lam = o => new THREE.MeshLambertMaterial(o);
    return (MATS = {
      wall: lam({ map: concrete('#9b988d', 3) }), trim: lam({ map: concrete('#7f7c72', 5) }), steel: lam({ map: steel() }),
      bag: lam({ map: burlap() }), bag2: lam({ map: burlap(), color: 0xc9c0a4 }), dark: new THREE.MeshBasicMaterial({ color: 0x0c0d0e }), lamp: new THREE.MeshBasicMaterial({ color: 0xffd27a }),
    });
  }

  // ── geometry helpers ──
  const metres = (geo, w, h, d, tile = 3) => {                                 // the pattern laid in metres on every face, whatever the size
    const uv = geo.attributes.uv, f = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let s = 0; s < 6; s++) for (let k = 0; k < 4; k++) { const i = s * 4 + k; uv.setXY(i, uv.getX(i) * f[s][0] / tile, uv.getY(i) * f[s][1] / tile); }
    return geo;
  };
  const block = (w, h, d, tile) => metres(new THREE.BoxGeometry(w, h, d), w, h, d, tile);
  let BAG = null;
  const bagGeo = () => {                                                      // a filled sack: a box with its corners slumped in and its middle fat
    if (BAG) return BAG;
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 2, 2), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const ex = Math.pow(Math.abs(v.x) * 2, 3), ez = Math.pow(Math.abs(v.z) * 2, 3), ey = Math.pow(Math.abs(v.y) * 2, 3);
      v.y *= 1 - 0.45 * ex - 0.2 * ez; v.x *= 1 - 0.1 * ey - 0.08 * ez; v.z *= 1 - 0.2 * ey - 0.12 * ex; p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return (BAG = g);
  };
  function maker(group) {
    const M = materials();
    return (geo, mat, x, y, z, ry = 0, kind = '') => { const m = new THREE.Mesh(geo, M[mat]); m.position.set(x, y, z); m.rotation.y = ry; m.userData.lod = kind; group.add(m); return m; };
  }
  function bag(put, r, x, y, z, ry, long = 0.66) {
    const m = put(bagGeo(), r() < 0.7 ? 'bag' : 'bag2', x + (r() - 0.5) * 0.04, y, z + (r() - 0.5) * 0.04, ry + (r() - 0.5) * 0.14, 'fine'); m.scale.set(long * (0.96 + r() * 0.08), 0.3 + r() * 0.04, 0.4 + r() * 0.05);
  }
  // a course-laid stack of sacks filling w x d x h, standing at y = 0. Far off it is one plain block
  function sandbags(w, d, h, seed = 1) {
    const g = new THREE.Group(), put = maker(g), r = seeded(seed), rows = Math.max(1, Math.round(h / 0.27)), rise = h / rows, deep = 0.42;
    for (let k = 0; k < rows; k++) {
      const y = rise * (k + 0.5), shift = (k % 2) * 0.5;
      const run = (len, place) => { const n = Math.max(1, Math.round(len / 0.64)), each = len / n;
        if (!shift || n < 2) { for (let i = 0; i < n; i++) place(-len / 2 + each * (i + 0.5), each * 1.07); return; }
        for (const e of [-1, 1]) place(e * (len / 2 - each * 0.26), each * 0.54);                                 // every other course starts with a half sack
        for (let i = 1; i < n; i++) place(-len / 2 + each * i, each * 1.07); };
      if (d < 0.9) run(w, (u, l) => bag(put, r, u, y, 0, 0, l));
      else if (w < 0.9) run(d, (u, l) => bag(put, r, 0, y, u, Math.PI / 2, l));
      else if (k === rows - 1) for (let j = 0, nz = Math.round(d / deep); j < nz; j++) run(w, (u, l) => bag(put, r, u, y, -d / 2 + d / nz * (j + 0.5), 0, l));   // the top course covers it over
      else {
        for (const s of [-1, 1]) run(w, (u, l) => bag(put, r, u, y, s * (d - deep) / 2, 0, l));
        if (d > 1.1) for (const s of [-1, 1]) run(d - deep * 1.6, (u, l) => bag(put, r, s * (w - deep) / 2, y, u, Math.PI / 2, l));
      }
    }
    if (w > 0.9 && d > 0.9) put(block(w - 0.5, h - 0.2, d - 0.5, 1.2), 'bag2', 0, (h - 0.2) / 2, 0, 0, 'fine');   // earth packed inside
    put(block(w * 0.96, h * 0.95, d * 0.96, 1.2), 'bag', 0, h * 0.475, 0, 0, 'coarse');
    return g;
  }

  // ── the bunker itself. w, d, h and doors are those of the collision walls it dresses (public/core-maps.js K.room) ──
  const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  function build(w, d, h, doors = 'NSEW', seed = 1) {
    const g = new THREE.Group(), put = maker(g), r = seeded(seed), t = 0.8, top = h - 0.5, DOOR = 3;
    let leaf = true;
    for (const [side, [ox, oz]] of Object.entries(DIRS)) {
      const cx = ox * w / 2, cz = oz * d / 2, len = ox ? d - t : w + t, open = doors.includes(side) && len >= DOOR + 1;
      const ry = ox ? Math.PI / 2 : 0;                                       // (a box laid along this wall: its width runs along the wall)
      // u along the wall, out from its middle plane
      const at = (u, out) => ox ? [cx + ox * out, cz + u] : [cx + u, cz + oz * out];
      const piece = (mat, u, out, y, long, tall, deep, kind) => { const [x, z] = at(u, out); return put(block(long, tall, deep), mat, x, y, z, ry, kind); };
      const solid = open ? [-1, 1].map(k => [k * (DOOR + (len - DOOR) / 2) / 2, (len - DOOR) / 2]) : [[0, len]];
      for (const [u, long] of solid) {
        piece('wall', u, 0, top / 2, long, top, t);
        piece('trim', u, t / 2 + 0.1, 0.22, long, 0.44, 0.2); piece('trim', u, t / 2 + 0.04, 0.55, long, 0.22, 0.08);      // the footing, in two steps
        if (long >= 1.3) for (let k = 0, n = Math.max(1, Math.floor(long / 3.6)); k < n; k++) {                              // firing slits
          const su = u - long / 2 + long / n * (k + 0.5), sl = Math.min(1.5, long / n - 0.45);
          piece('dark', su, t / 2 + 0.006, 1.55, sl, 0.24, 0.02); piece('trim', su, t / 2 + 0.1, 1.79, sl + 0.34, 0.2, 0.2); piece('trim', su, t / 2 + 0.05, 1.36, sl + 0.2, 0.12, 0.1);
          for (const e of [-1, 1]) piece('steel', su + e * (sl / 2 + 0.05), t / 2 + 0.03, 1.55, 0.1, 0.34, 0.06, 'fine');
          if (h > 5.5) { piece('dark', su, t / 2 + 0.006, 4.5, Math.min(0.8, sl), 0.7, 0.02); piece('trim', su, t / 2 + 0.07, 4.95, Math.min(0.8, sl) + 0.3, 0.16, 0.14); for (let b = -1; b <= 1; b++) piece('steel', su + b * 0.2, t / 2 + 0.03, 4.5, 0.05, 0.7, 0.04, 'fine'); }
        }
      }
      if (h > 5.5) piece('trim', 0, t / 2 + 0.07, 3.45, len, 0.3, 0.14);                                                    // the band between floors
      if (open) {
        if (top > 3.1) piece('wall', 0, 0, (top + 3) / 2, DOOR, top - 3, t);
        for (const e of [-1, 1]) { piece('trim', e * (DOOR / 2 + 0.17), t / 2 + 0.08, 1.55, 0.34, 3.1, 0.16); piece('steel', e * (DOOR / 2 - 0.02), t / 2 - 0.1, 1.5, 0.07, 3, 0.2, 'fine'); }
        piece('trim', 0, t / 2 + 0.11, 3.22, DOOR + 0.9, 0.36, 0.22); piece('steel', 0, t / 2 + 0.01, 3.01, DOOR, 0.09, 0.05, 'fine');
        piece('steel', 0, t / 2 + 0.17, 3.56, 0.34, 0.16, 0.14, 'fine'); piece('lamp', 0, t / 2 + 0.2, 3.46, 0.2, 0.07, 0.1, 'fine');
        const wing = (len - DOOR) / 2;
        if (leaf && wing >= 1.75) {                                                                                          // one steel door, swung right back against the wall
          leaf = false; const u = DOOR / 2 + 0.42 + 0.7;
          if (u + 0.7 <= len / 2) {
            piece('steel', u, t / 2 + 0.14, 1.45, 1.4, 2.8, 0.09);
            for (const y of [0.45, 1.45, 2.45]) piece('steel', u, t / 2 + 0.2, y, 1.3, 0.12, 0.05, 'fine');
            piece('dark', u, t / 2 + 0.195, 2.05, 0.4, 0.14, 0.02, 'fine'); piece('steel', u + 0.45, t / 2 + 0.23, 1.3, 0.08, 0.36, 0.07, 'fine');
          }
        } else if (wing >= 1.2) {                                                                                            // sacks by the doorway
          const bags = sandbags(Math.min(wing - 0.2, 1.3), 0.34, 0.86, seed * 7 + side.charCodeAt(0)); const [x, z] = at(-(DOOR / 2 + 0.3 + Math.min(wing - 0.2, 1.3) / 2), t / 2 + 0.22);
          bags.rotation.y = ry; bags.position.set(x, 0, z); bags.updateMatrix(); for (const m of [...bags.children]) { m.applyMatrix4(bags.matrix); m.userData.lod = m.userData.lod || 'fine'; g.add(m); }
        }
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { put(block(0.5, top, 0.5), 'trim', sx * (w / 2 + 0.22), top / 2, sz * (d / 2 + 0.22)); put(block(0.74, 0.5, 0.74), 'trim', sx * (w / 2 + 0.3), 0.25, sz * (d / 2 + 0.3)); }   // corner buttresses
    // the roof slab, its overhanging lip, and what is on it
    put(block(w + t, 0.5, d + t), 'wall', 0, h - 0.25, 0);
    for (const s of [-1, 1]) { put(block(w + t + 0.6, 0.26, 0.3), 'trim', 0, h - 0.3, s * (d / 2 + t / 2 + 0.15)); put(block(0.3, 0.26, d + t), 'trim', s * (w / 2 + t / 2 + 0.15), h - 0.3, 0); }
    for (let k = 0; k < 2; k++) {
      const course = (len, place) => { const n = Math.round((len - k * 0.6) / 0.66); for (let i = 0; i < n; i++) if (k === 0 || r() < 0.55) place(-(len - k * 0.6) / 2 + (len - k * 0.6) / n * (i + 0.5)); };
      for (const s of [-1, 1]) { course(w + t, u => bag(put, r, u, h + 0.14 + k * 0.26, s * (d / 2 + 0.1), 0)); course(d - 0.2, u => bag(put, r, s * (w / 2 + 0.1), h + 0.14 + k * 0.26, u, Math.PI / 2)); }
    }
    const cyl = (rad, len) => new THREE.CylinderGeometry(rad, rad, len, 10);
    for (let k = 0; k < 2; k++) { const x = (r() - 0.5) * (w - 2.4), z = (r() - 0.5) * (d - 2.4); put(cyl(0.17, 0.8), 'steel', x, h + 0.4, z); put(cyl(0.3, 0.1), 'steel', x, h + 0.86, z, 0, 'fine'); put(block(0.7, 0.16, 0.7), 'trim', x, h + 0.08, z); }
    if (h > 5.5) {                                                                                                            // a tall one carries a lookout post
      const cw = Math.min(3.6, w - 2.4), cd = Math.min(3.6, d - 2.4);
      put(block(cw, 1.3, cd), 'wall', 0, h + 0.65, 0); put(block(cw + 0.5, 0.3, cd + 0.5), 'trim', 0, h + 1.45, 0);
      for (const s of [-1, 1]) { put(block(cw * 0.7, 0.22, 0.02), 'dark', 0, h + 0.9, s * (cd / 2 + 0.006)); put(block(0.02, 0.22, cd * 0.7), 'dark', s * (cw / 2 + 0.006), h + 0.9, 0); }
      put(cyl(0.04, 3.4), 'steel', cw / 2 - 0.3, h + 3.3, cd / 2 - 0.3, 0, 'fine'); put(block(0.5, 0.04, 0.04), 'steel', cw / 2 - 0.3, h + 4.5, cd / 2 - 0.3, 0, 'fine');
    } else if (r() < 0.6) { put(cyl(0.035, 2.6), 'steel', w / 2 - 0.5, h + 1.3, -d / 2 + 0.5, 0, 'fine'); }
    const px = (r() < 0.5 ? -1 : 1) * (w / 2 - 0.7), pz = d / 2 + t / 2 + 0.09;                                            // a conduit up one wall
    if (!doors.includes('S')) { put(cyl(0.05, top - 0.3), 'steel', px, (top - 0.3) / 2 + 0.3, pz, 0, 'fine'); put(block(0.4, 0.55, 0.14), 'steel', px, 1.1, pz, 0, 'fine'); }
    return g;
  }

  window.PVP_BUNKER = { build, sandbags, materials };
})();
