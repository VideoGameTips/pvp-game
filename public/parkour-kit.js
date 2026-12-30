// 🏃 PARKOUR: what the roofs and the town are drawn with: painted walls and floors, and shapes put together by their corners. Used by parkour-map.js (the
// course) and parkour-town.js (the things on the roofs, and the town). The colours mean something to a runner, so nothing else wears them:
//   yellow  this way, hold on here        blue  run along it        orange  slide under it        red  it throws you or it carries you
// Everything that stands still is put into a few large shapes by its paint (kit.done), cut into strips across the course, so that only what lies ahead is drawn.
(() => {
  'use strict';
  const PAINT = { yellow: 0xffc21f, blue: 0x1f86e8, orange: 0xff7a2e, red: 0xf0473a, iron: 0x3b4252, steel: 0x8d97a8, pale: 0xe9e4da, white: 0xf7f4ee, wood: 0xb0794a, leaf: 0x5c9a4e, dark: 0x23293a, green: 0x44d17a };
  const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (r, list) => list[(r() * list.length) | 0];
  const cell = (seed, f, i) => { const r = seeded(seed * 7919 + f * 131 + i * 1709 + 1); r(); r(); return r; };      // (every window has dice of its own: the picture of a wall and the picture of its lamps agree)

  // ── painted walls: one picture is 12.8 m wide and four floors high; it is laid from the roof downwards ──
  const WALL = 12.8, PX = 40;                                  // pixels a metre
  const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function glass(g, r, x, y, w, h, lit) {
    if (lit) { const k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, '#ffdf9c'); k.addColorStop(1, '#f5994a'); g.fillStyle = k; g.fillRect(x, y, w, h); if (r() < .5) fill(g, 'rgba(150,80,30,.35)', x, y, w * .28, h); if (r() < .4) fill(g, 'rgba(120,60,30,.4)', x + w * .55, y + h * .55, w * .2, h * .45); return; }
    const k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, pick(r, ['#8fb4d6', '#7ea6cb', '#a4bfd8'])); k.addColorStop(1, '#2c4364'); g.fillStyle = k; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,236,214,.26)'; g.beginPath(); g.moveTo(x + w * .15, y + h); g.lineTo(x + w * .75, y); g.lineTo(x + w * 1.05, y); g.lineTo(x + w * .45, y + h); g.fill(); g.restore();
    if (r() < .35) fill(g, 'rgba(240,232,220,.75)', x, y, w, h * (.2 + r() * .35));      // a blind
  }
  // how(…), the pen, the seed, the size, and whether only what shines is wanted
  const FACES = {
    flats({ base, trim, course, shutter, balcony, lit = .13 }, g, seed, s, glow) {
      if (!glow) {
        const r = seeded(seed); fill(g, base, 0, 0, s, s);
        if (course) for (let y = 0; y < s; y += 8) for (let x = (y / 8) % 2 ? -10 : 0; x < s; x += 20) fill(g, pick(r, course), x, y, 19, 7);
        else for (let i = 0; i < 260; i++) fill(g, r() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.05)', r() * s, r() * s, 6 + r() * 40, 3 + r() * 14);
      }
      for (let f = 0; f < 4; f++) {
        if (!glow) { fill(g, trim, 0, f * 128, s, 6); fill(g, 'rgba(20,20,40,.28)', 0, f * 128 + 6, s, 5); }
        for (let i = 0; i < 4; i++) {
          const r = cell(seed, f, i), on = r() < lit, box = r() < .16, plants = r() < .5, w = 54, h = 74, x = i * 128 + 37, y = f * 128 + 27;
          if (glow) { if (on) glass(g, r, x, y, w, h, true); continue; }
          fill(g, 'rgba(20,20,40,.25)', x - 4, y - 2, w + 12, h + 12); fill(g, trim, x - 6, y - 7, w + 12, h + 13); glass(g, r, x, y, w, h, on); fill(g, trim, x + w / 2 - 2, y, 4, h); fill(g, trim, x, y + h * .36, w, 3);
          fill(g, trim, x - 10, y + h + 4, w + 20, 7); fill(g, 'rgba(20,20,40,.3)', x - 10, y + h + 11, w + 20, 5);
          if (shutter) for (const at of [x - 32, x + w + 8]) { fill(g, shutter, at, y - 4, 24, h + 8); for (let k = 0; k < h; k += 6) fill(g, 'rgba(0,0,0,.18)', at + 3, y + k, 18, 2); }
          if (balcony && (i + f) % 2) { fill(g, 'rgba(20,20,40,.32)', x - 24, y + h + 12, w + 48, 12); fill(g, trim, x - 28, y + h + 4, w + 56, 9); for (let k = -26; k <= w + 26; k += 8) fill(g, '#3a4152', x + k, y + h - 32, 2, 36); fill(g, '#3a4152', x - 28, y + h - 34, w + 56, 4); if (plants) { fill(g, '#4f8a48', x - 20, y + h - 14, 20, 16); fill(g, '#c9694a', x - 18, y + h - 2, 16, 6); } }
          else if (box) { fill(g, '#dfe2e4', x + 8, y + h + 14, 38, 22); fill(g, '#9aa3ab', x + 12, y + h + 18, 20, 14); }
        }
      }
    },
    office({ base, rail, lit = .16 }, g, seed, s, glow) {
      if (!glow) fill(g, base, 0, 0, s, s);
      for (let f = 0; f < 4; f++) {
        const y = f * 128 + 26, h = 82, late = cell(seed, f, 99)() < .5; if (!glow) { fill(g, 'rgba(20,20,40,.35)', 0, y - 5, s, 6); fill(g, 'rgba(255,255,255,.35)', 0, y + h + 3, s, 5); fill(g, 'rgba(20,20,40,.14)', 0, y + h + 8, s, 3); }
        for (let i = 0; i < 8; i++) { const r = cell(seed, f, i), on = r() < (late ? lit * 1.8 : lit * .4); if (!glow || on) glass(g, r, i * 64, y, 64, h, on); if (!glow) { fill(g, rail, i * 64 - 2, y - 2, 5, h + 4); fill(g, rail, i * 64, y + h * .7, 64, 3); } }
      }
    },
    tower({ base, rail, lit = .07 }, g, seed, s, glow) {
      for (let f = 0; f < 8; f++) for (let i = 0; i < 8; i++) {
        const r = cell(seed, f, i), on = r() < lit * (f % 2 ? .5 : 1), tone = r(); if (on) glass(g, r, i * 64, f * 64, 64, 64, true); if (glow) continue;
        if (!on) { const k = g.createLinearGradient(i * 64, f * 64, i * 64 + 40, f * 64 + 64); k.addColorStop(0, tone < .3 ? '#a9c9e2' : '#86add0'); k.addColorStop(1, base); g.fillStyle = k; g.fillRect(i * 64, f * 64, 64, 64); }
        fill(g, rail, i * 64, f * 64, 2, 64); fill(g, rail, i * 64, f * 64, 64, f % 2 ? 2 : 6);
      }
    },
    raw(_, g, seed, s, glow) {                                  // still being built: floors and pillars, and a lamp here and there
      for (let f = 0; f < 4; f++) {
        const y = f * 128; if (!glow) { const k = g.createLinearGradient(0, y + 24, 0, y + 128); k.addColorStop(0, '#2b2c38'); k.addColorStop(1, '#565766'); g.fillStyle = k; g.fillRect(0, y, s, 128); }
        for (let i = 0; i < 4; i++) {
          const r = cell(seed, f, i), on = r() < .25, prop = r(); if (on) { const k = g.createRadialGradient(i * 128 + 74, y + 48, 2, i * 128 + 74, y + 48, 52); k.addColorStop(0, '#fff1c0'); k.addColorStop(.25, 'rgba(255,190,90,.75)'); k.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = k; g.fillRect(i * 128 + 12, y + 22, 116, 104); }
          if (!glow) { if (prop < .4) fill(g, '#7a6a55', i * 128 + 40, y + 96, 52, 32); else if (prop < .6) for (let k = 0; k < 3; k++) fill(g, '#8b7a63', i * 128 + 40 + k * 26, y + 24, 5, 104); fill(g, '#b5b0a6', i * 128, y, 22, 128); fill(g, 'rgba(20,20,40,.25)', i * 128 + 22, y + 22, 7, 106); }
        }
        if (!glow) { fill(g, '#c9c4b9', 0, y, s, 22); fill(g, 'rgba(20,20,40,.35)', 0, y + 22, s, 7); for (let x = 12; x < s; x += 40) fill(g, 'rgba(60,50,50,.35)', x, y + 9, 4, 4); }
      }
    },
  };
  const HOUSES = {
    brick: ['flats', { base: '#8c4a35', course: ['#a5573d', '#9b5038', '#b06246', '#93492f', '#a65f48'], trim: '#ecdcc4' }], cream: ['flats', { base: '#f0dfbf', trim: '#fff8ea', shutter: '#4f8d93' }], rose: ['flats', { base: '#dfa691', trim: '#fff0e2', balcony: true }],
    sand: ['flats', { base: '#d9b98a', trim: '#f6e9cf', balcony: true, shutter: '#8a5a3c' }], slate: ['office', { base: '#a4aebf', rail: '#5b6679' }], office: ['office', { base: '#e6e0d4', rail: '#6d7686' }], tower: ['tower', { base: '#34557a', rail: '#dfe7ee' }], dusk: ['tower', { base: '#3c3f66', rail: '#7f86a6', lit: .14 }], raw: ['raw', {}],
  };

  // ── painted floors: one picture is 8 m square ──
  const FLOORS = {
    felt(g, r, s) { fill(g, '#cfc7bb', 0, 0, s, s); for (let i = 0; i < 900; i++) fill(g, r() < .5 ? 'rgba(60,50,60,.10)' : 'rgba(255,250,240,.18)', r() * s, r() * s, 2 + r() * 3, 2); for (let y = 0; y < s; y += s / 4) { fill(g, 'rgba(70,60,75,.28)', 0, y, s, 2); fill(g, 'rgba(255,255,255,.28)', 0, y + 2, s, 2); } for (let i = 0; i < 5; i++) { const x = r() * s, y = r() * s, k = 20 + r() * 50, c = g.createRadialGradient(x, y, 0, x, y, k); c.addColorStop(0, 'rgba(80,70,90,.13)'); c.addColorStop(1, 'rgba(80,70,90,0)'); g.fillStyle = c; g.fillRect(x - k, y - k, k * 2, k * 2); } },
    tiles(g, r, s) { const n = 16, w = s / n; fill(g, '#8b5a48', 0, 0, s, s); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { fill(g, pick(r, ['#d8a184', '#cf967a', '#dfab8e', '#c98d72', '#d59c80']), i * w + 1, j * w + 1, w - 2, w - 2); fill(g, 'rgba(255,240,220,.18)', i * w + 1, j * w + 1, w - 2, 2); } },
    deck(g, r, s) { const n = 16, w = s / n; for (let i = 0; i < n; i++) { fill(g, pick(r, ['#c79a6b', '#bd8f60', '#d0a476', '#b98a5c']), 0, i * w, s, w); fill(g, 'rgba(60,35,25,.5)', 0, i * w, s, 2); const at = r() * s; fill(g, 'rgba(60,35,25,.5)', at, i * w, 2, w); for (let k = 0; k < 6; k++) fill(g, 'rgba(90,55,30,.16)', r() * s, i * w + 4 + r() * (w - 8), 30 + r() * 90, 1); } },
    slab(g, r, s) { fill(g, '#c4c0ba', 0, 0, s, s); for (let i = 0; i < 700; i++) fill(g, r() < .5 ? 'rgba(50,50,70,.08)' : 'rgba(255,255,255,.16)', r() * s, r() * s, 2 + r() * 5, 2 + r() * 2); for (let k = 0; k < 4; k++) { fill(g, 'rgba(60,58,75,.35)', k * s / 4, 0, 2, s); fill(g, 'rgba(60,58,75,.35)', 0, k * s / 4, s, 2); } for (let i = 0; i < 4; i++) fill(g, 'rgba(70,60,60,.10)', r() * s, r() * s, 30 + r() * 80, 20 + r() * 60); },
    dark(g, r, s) { fill(g, '#5b6478', 0, 0, s, s); for (let i = 0; i < 600; i++) fill(g, r() < .5 ? 'rgba(10,10,30,.14)' : 'rgba(255,255,255,.08)', r() * s, r() * s, 2 + r() * 4, 2); for (let k = 0; k < 4; k++) { fill(g, 'rgba(15,18,34,.4)', k * s / 4, 0, 2, s); fill(g, 'rgba(15,18,34,.4)', 0, k * s / 4, s, 2); } },
    white(g, r, s) { fill(g, '#ece8e1', 0, 0, s, s); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) fill(g, r() < .5 ? 'rgba(90,90,120,.05)' : 'rgba(255,255,255,.3)', i * s / 8 + 1, j * s / 8 + 1, s / 8 - 2, s / 8 - 2); for (let k = 0; k < 8; k++) { fill(g, 'rgba(90,90,115,.22)', k * s / 8, 0, 1, s); fill(g, 'rgba(90,90,115,.22)', 0, k * s / 8, s, 1); } },
  };
  const paints = new Map();
  const picture = (size, paint) => paintedTexture(size, size, g => paint(g, size), 1);
  function wallPaint(name) {
    if (paints.has(name)) return paints.get(name);
    const [kind, how] = HOUSES[name], seed = 11 + name.length * 131 + name.charCodeAt(0) * 7, S = WALL * PX, map = picture(S, (g, s) => FACES[kind](how, g, seed, s, false)), glow = picture(S, (g, s) => { fill(g, '#000', 0, 0, s, s); FACES[kind](how, g, seed, s, true); });
    const m = new THREE.MeshLambertMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: .6, vertexColors: true }); m.name = 'wall ' + name; paints.set(name, m); return m;
  }
  function floorPaint(name) { if (!paints.has(name)) { const m = new THREE.MeshLambertMaterial({ map: picture(512, (g, s) => FLOORS[name](g, seeded(5 + name.length * 77), s)), vertexColors: true }); m.name = 'floor ' + name; paints.set(name, m); } return paints.get(name); }

  // ── the kit ──
  window.PVP_PARKOUR_KIT = (G, again) => {                     // (again: the town is there already, and its painted walls are used once more)
    if (!again) paints.clear();                                 // (the map may have been taken down: its pictures are gone from the card)
    const lit = new THREE.MeshLambertMaterial({ vertexColors: true }), glow = new THREE.MeshBasicMaterial({ vertexColors: true }); lit.name = 'lit'; glow.name = 'glow';
    const store = new Map(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), tint = new Map(), STRIP = 72;
    const rgb = c => { let t = tint.get(c); if (!t) { const k = new THREE.Color(c); tint.set(c, t = [k.r, k.g, k.b]); } return t; };
    let T = null, far = false;
    // four corners, counted the way the clock does not go, seen from the front: bottom left, bottom right, top right, top left. dim: how dark its lower and its upper edge are
    function quad(mat, p0, p1, p2, p3, color, uv, dim0 = 1, dim1 = 1) {
      const P = [p0, p1, p2, p3].map(p => T ? v.set(p[0], p[1], p[2]).applyMatrix4(T).toArray() : p), key = mat.name + (far ? ' far' : ' ' + Math.floor(P[0][2] / STRIP));
      let s = store.get(key); if (!s) store.set(key, s = { mat, far, p: [], n: [], c: [], u: [], i: [] });
      n.crossVectors(a.set(P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]), b.set(P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2])).normalize(); if (!n.lengthSq()) n.crossVectors(a, b.set(P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2])).normalize();
      const at = s.p.length / 3, [r, gg, bb] = rgb(color); P.forEach((p, i) => { const k = i < 2 ? dim0 : dim1; s.p.push(p[0], p[1], p[2]); s.n.push(n.x, n.y, n.z); s.c.push(r * k, gg * k, bb * k); s.u.push(...(uv ? uv[i] : [0, 0])); }); s.i.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
    // a box by its corners. skip: the sides nobody sees ('t' top, 'b' bottom, n -z, s +z, e +x, w -x)
    function box(x0, y0, z0, x1, y1, z1, color, { mat = lit, skip = 'b', foot = 1 } = {}) {
      if (!skip.includes('s')) quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, null, foot); if (!skip.includes('n')) quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, null, foot);
      if (!skip.includes('e')) quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, null, foot); if (!skip.includes('w')) quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, null, foot);
      if (!skip.includes('t')) quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color); if (!skip.includes('b')) quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color);
    }
    const mid = (x, y, z, w, h, d, color, more) => box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, color, more);
    // a round thing standing up (r0 below, r1 above); a cone when r1 is 0
    function round(x, y, z, r0, r1, h, color, { sides = 10, mat = lit, cap = true } = {}) {
      for (let i = 0; i < sides; i++) { const p = i / sides * Math.PI * 2, q = (i + 1) / sides * Math.PI * 2, at = (w, r, yy) => [x + Math.sin(w) * r, yy, z + Math.cos(w) * r]; quad(mat, at(p, r0, y), at(q, r0, y), at(q, r1, y + h), at(p, r1, y + h), color); if (cap && r1 > 0) quad(mat, [x, y + h, z], at(p, r1, y + h), at((p + q) / 2, r1, y + h), at(q, r1, y + h), color); }
    }
    // a bar from one place to another
    function rod(p, q, r, color, { sides = 6, mat = lit } = {}) {
      const A = new THREE.Vector3(...p), way = new THREE.Vector3(...q).sub(A), long = way.length(), was = T, turn = new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()), new THREE.Vector3(1, 1, 1));
      T = was ? was.clone().multiply(turn) : turn; if (sides === 4) box(-r, 0, -r, r, long, r, color, { mat, skip: '' }); else round(0, 0, 0, r, r, long, color, { sides, mat }); T = was;
    }
    function ball(x, y, z, r, color, squash = 1, fine = 0) {     // twenty sides: the crown of a tree (fine: 1, a balloon)
      const g = new THREE.IcosahedronGeometry(r, fine).attributes.position; for (let i = 0; i < g.count; i += 3) { const q = k => [x + g.getX(i + k), y + g.getY(i + k) * squash, z + g.getZ(i + k)], low = Math.min(q(0)[1], q(1)[1], q(2)[1]) < y - r * .3; quad(lit, q(0), q(1), q(2), q(2), color, null, low ? .72 : 1, low ? .72 : 1); }
    }
    function at(x, y, z, turn, draw, size = 1) { const was = T, m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size, size)); T = was ? was.clone().multiply(m) : m; draw(); T = was; }
    const outThere = draw => { far = true; draw(); far = false; };

    // the four walls of a house from the street up to its roof
    function walls(x0, z0, x1, z1, top, name, { base = 0, color = 0xffffff, skip = '' } = {}) {
      const mat = wallPaint(name), v0 = (base - top) / WALL, side = (p, q, r, t, w, o) => quad(mat, p, q, r, t, color, [[o, v0], [o + w, v0], [o + w, 0], [o, 0]], .58), shift = ((x0 * 7 + z0 * 3) % 4 + 4) % 4 / 4;
      const w = Math.max(1, Math.round((x1 - x0) / 3.2)) / 4, d = Math.max(1, Math.round((z1 - z0) / 3.2)) / 4;      // (whole windows only)
      if (!skip.includes('s')) side([x0, base, z1], [x1, base, z1], [x1, top, z1], [x0, top, z1], w, shift); if (!skip.includes('n')) side([x1, base, z0], [x0, base, z0], [x0, top, z0], [x1, top, z0], w, shift);
      if (!skip.includes('e')) side([x1, base, z1], [x1, base, z0], [x1, top, z0], [x1, top, z1], d, shift); if (!skip.includes('w')) side([x0, base, z0], [x0, base, z1], [x0, top, z1], [x0, top, z0], d, shift);
    }
    const floor = (x0, z0, x1, z1, y, name, color = 0xffffff) => quad(floorPaint(name), [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], color, [[x0 / 8, -z1 / 8], [x1 / 8, -z1 / 8], [x1 / 8, -z0 / 8], [x0 / 8, -z0 / 8]]);
    // an arrow head painted on the floor, pointing along `yaw` (0: to -z)
    const chevron = (x, z, y, yaw, size, color = PAINT.yellow) => at(x, y, z, yaw, () => { for (const s of [-1, 1]) { const p = [[0, 0, -size * .5], [s * size, 0, size * .28], [s * size, 0, size * .72], [0, 0, -size * .06]]; quad(lit, ...(s > 0 ? [p[3], p[2], p[1], p[0]] : [p[2], p[3], p[0], p[1]]), color); } });
    // boxes with colours of their own as one shape, for what moves: [x0, y0, z0, x1, y1, z1, colour]
    function shape(list) {
      const P = [], N = [], K2 = [], c = new THREE.Color(); for (const [x0, y0, z0, x1, y1, z1, color] of list) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(color); for (let i = 0; i < g.attributes.position.count; i++) K2.push(c.r, c.g, c.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K2, 3)); return g;
    }
    // a flat picture on a wall, on a sign, in the sky: its own paint, its own draw
    function sheet(paint, w, h, px, py, corners, { shine = 0, alpha = false } = {}) {
      const map = paintedTexture(px, py, paint), m = new THREE.Mesh(new THREE.BufferGeometry(), shine ? new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: shine, transparent: alpha }) : new THREE.MeshLambertMaterial({ map, transparent: alpha }));
      m.geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3)); m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); m.geometry.setIndex([0, 1, 2, 0, 2, 3]); m.geometry.computeVertexNormals(); m.userData.mapGlow = true; m.receiveShadow = !shine; G.add(m); return m;
    }
    function done() {
      for (const { mat, far, p, n, c, u, i } of store.values()) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); if (mat.map) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(i);
        const m = new THREE.Mesh(g, mat); m.castShadow = !far && mat !== glow; m.receiveShadow = mat !== glow; m.userData.mapGlow = true; m.matrixAutoUpdate = false; G.add(m);
      }
      store.clear();
    }
    return { PAINT, seeded, pick, lit, glow, quad, box, mid, round, rod, ball, at, outThere, walls, floor, chevron, sheet, shape, done, fill };
  };
})();
