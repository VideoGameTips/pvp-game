// 🎨 MAP DRESSING turns the finished white-grid layouts into places, one map at a time. LOOKS ONLY: nothing in it adds,
// moves or removes a collider, so spawns, sightlines and routes are exactly the blockout's. Props stay flat on walls and
// floors, high out of reach, or outside the walls, so nothing looks like cover that a shot would go through.
// This is what the dressers draw with; they are forge-decor.js, alleys-decor.js and, for every other map, map-decor.js.
const DECOR = (() => {
  'use strict';

  // ── surfaces: one canvas covers 4 x 4 m, which is how the white-grid maps lay out their UVs ──
  const PX = 64;                                                   // pixels per metre
  const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const texture = (size, paint, seed) => {
    const t = paintedTexture(size, size, g => paint(g, seeded(seed), size), 1);
    t.userData.mapSurface = true;                                  // (lets the static boxes be merged into one draw call)
    return t;
  };
  const lit = (paint, seed) => new THREE.MeshLambertMaterial({ map: texture(4 * PX, paint, seed) });
  const fill = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const pick = (r, list) => list[(r() * list.length) | 0];
  const rivet = (g, x, y) => { fill(g, 'rgba(0,0,0,.45)', x - 2, y - 1, 5, 5); fill(g, 'rgba(255,255,255,.22)', x - 2, y - 2, 3, 3); };
  const speckle = (g, r, size, n) => { for (let i = 0; i < n; i++) fill(g, r() < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,235,210,.10)', r() * size, r() * size, 2, 2); };
  // courses of blocks, every other course shifted half a block; the pattern wraps at the tile's edges
  const courses = (g, r, size, wide, high, mortar, colors, gap, shine) => {
    fill(g, mortar, 0, 0, size, size);
    const across = Math.round(size / wide), rows = 2 * Math.round(size / high / 2), w = size / across, h = size / rows;      // (a whole number of them, or there are holes in the wall)
    for (let row = 0; row < rows; row++) {
      const tone = Array.from({ length: across }, () => pick(r, colors));
      for (let i = -1; i < across; i++) {
        const x = i * w + (row % 2 ? w / 2 : 0), y = row * h;
        fill(g, tone[(i + across) % across], x + gap, y + gap, w - gap * 2, h - gap * 2);
        fill(g, shine, x + gap, y + gap, w - gap * 2, 2);
        fill(g, 'rgba(0,0,0,.22)', x + gap, y + h - gap - 2, w - gap * 2, 2);
      }
    }
  };

  const paint = {
    brick(g, r, s) { courses(g, r, s, 32, 16, '#3a2a24', ['#93492f', '#87422c', '#9e5436', '#7a3b29', '#8f4d38', '#6e3626'], 1, 'rgba(255,200,160,.16)'); speckle(g, r, s, 500); },
    flagstone(g, r, s) {
      courses(g, r, s, 64, 64, '#38322e', ['#776b61', '#6d625a', '#7f7268', '#675d56', '#74695d'], 2, 'rgba(255,230,205,.10)');
      speckle(g, r, s, 900);
      for (let i = 0; i < 9; i++) {                                // soot
        const x = 30 + r() * (s - 60), y = 30 + r() * (s - 60), rad = 14 + r() * 16, k = g.createRadialGradient(x, y, 0, x, y, rad);
        k.addColorStop(0, 'rgba(20,14,10,.28)'); k.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = k; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    },
    tread(g, r, s) {                                               // chequer plate in 2 m sheets
      fill(g, '#666d76', 0, 0, s, s);
      g.lineCap = 'round';
      for (let y = 8; y < s; y += 16) for (let x = 8; x < s; x += 16) {
        const d = ((x + y) / 16) % 2 < 1 ? 1 : -1;
        for (const [c, o] of [['rgba(0,0,0,.30)', 1.5], ['rgba(235,242,250,.30)', 0]]) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 4, y - 4 * d + o); g.lineTo(x + 4, y + 4 * d + o); g.stroke(); }
      }
      speckle(g, r, s, 350);
      for (let x = 0; x < s; x += 128) for (let y = 0; y < s; y += 128) {
        fill(g, '#33383e', x, y, 128, 3); fill(g, '#33383e', x, y, 3, 128); fill(g, 'rgba(255,255,255,.14)', x + 3, y + 3, 125, 2);
        for (const [a, b] of [[11, 11], [117, 11], [11, 117], [117, 117]]) rivet(g, x + a, y + b);
      }
    },
    iron(g, r, s) {
      fill(g, '#4b4643', 0, 0, s, s); speckle(g, r, s, 700);
      for (let y = 0; y < s; y += 64) {
        fill(g, '#2a2624', 0, y, s, 10); fill(g, 'rgba(255,225,200,.18)', 0, y + 10, s, 2);
        for (let x = 12; x < s; x += 32) rivet(g, x, y + 5);
      }
      for (let i = 0; i < 40; i++) fill(g, 'rgba(150,70,30,.20)', r() * s, r() * s, 2 + r() * 4, 6 + r() * 22);   // rust runs
    },
    ingot(g, r, s) {                                               // cast bars, each wider at the foot, stacked with dark gaps
      fill(g, '#17120e', 0, 0, s, s);
      for (let row = 0; row * 24 < s; row++) {                     // counted up from the foot, so a 1.5 m block shows exactly four rows
        const y = s - (row + 1) * 24, across = 4, tone = Array.from({ length: across }, () => pick(r, [['#f0c670', '#a8702a'], ['#e6ad58', '#8f5c22'], ['#f6d488', '#b27c34']]));
        for (let i = -1; i < across; i++) {
          const x = i * 64 + (row % 2 ? 32 : 0), [top, foot] = tone[(i + across) % across], k = g.createLinearGradient(0, y + 3, 0, y + 22);
          k.addColorStop(0, top); k.addColorStop(1, foot); g.fillStyle = k;
          g.beginPath(); g.moveTo(x + 11, y + 3); g.lineTo(x + 53, y + 3); g.lineTo(x + 61, y + 22); g.lineTo(x + 3, y + 22); g.closePath(); g.fill();
          fill(g, 'rgba(255,245,200,.75)', x + 12, y + 4, 40, 2);
        }
      }
    },
    crate(g, r, s) {                                               // riveted iron with a hazard stripe along the top of a 2 m block
      paint.iron(g, r, s);
      const top = s - 2 * PX;                                      // (the canvas runs downward, the wall's UV upward)
      g.save(); g.beginPath(); g.rect(0, top, s, 14); g.clip(); fill(g, '#e0a526', 0, top, s, 14);
      g.fillStyle = '#1d1916';
      for (let x = -16; x < s; x += 32) { g.beginPath(); g.moveTo(x, top + 14); g.lineTo(x + 14, top); g.lineTo(x + 30, top); g.lineTo(x + 16, top + 14); g.fill(); }
      g.restore();
    },
    molten(g, r, s) {
      fill(g, '#e2470c', 0, 0, s, s);
      for (let i = 0; i < 60; i++) {
        const x = r() * s, y = r() * s, rad = 4 + r() * 12, c = pick(r, ['255,190,50', '255,120,20', '120,25,5']);
        for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
          const k = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
          k.addColorStop(0, `rgba(${c},.95)`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
        }
      }
    },
    mouth(g, r, s) {                                               // the fire seen through a furnace door
      fill(g, '#2a0d05', 0, 0, s, s);
      const k = g.createRadialGradient(s / 2, s * .86, 2, s / 2, s * .86, s * .85);
      k.addColorStop(0, '#fff2b0'); k.addColorStop(.28, '#ffb12a'); k.addColorStop(.6, '#d9460c'); k.addColorStop(1, '#2a0d05'); g.fillStyle = k; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 26; i++) { const x = r() * s, h = 12 + r() * 40; g.fillStyle = 'rgba(255,200,70,.35)'; g.beginPath(); g.moveTo(x - 6, s); g.lineTo(x + (r() - .5) * 14, s - h); g.lineTo(x + 6, s); g.fill(); }
    },
  };

  // what every map's dressing draws with: `box` is lit by the sun, `lamp` shines by itself, `sheet` is a flat textured panel
  const kit = G => {
    const solid = _thBuf(), glow = _thBuf();
    const at = (x, y, z) => ({ position: { x, y, z }, rotation: { y: 0 } });
    const tint = color => new THREE.Color(color).getHex(THREE.LinearSRGBColorSpace);      // (these batches take linear colour: unconverted, everything comes out pale)
    return {
      box: (x, y, z, w, h, d, color) => _thBox(solid, at(x, y, z), 0, 0, 0, w, h, d, tint(color)),
      lamp: (x, y, z, w, h, d, color) => _thBox(glow, at(x, y, z), 0, 0, 0, w, h, d, tint(color)),
      sheet: (mat, w, h, x, y, z, rx = 0, ry = 0, repeat = 0) => {
        const geo = new THREE.PlaneGeometry(w, h);
        if (repeat) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / repeat, uv.getY(i) * h / repeat); }
        const m = new THREE.Mesh(geo, mat); m.rotation.set(rx, ry, 0, 'YXZ'); m.position.set(x, y, z); m.userData.mapGlow = true; G.add(m);
        return m;
      },
      done: () => { _thMesh(G, solid, false); _thMesh(G, glow, true); },
    };
  };
  return { PX, seeded, texture, lit, fill, pick, rivet, speckle, courses, paint, kit };
})();
