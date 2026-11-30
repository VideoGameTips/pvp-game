// 🎨 MAP DRESSING: turns the finished white-grid layouts into places, one map at a time. LOOKS ONLY: nothing here adds,
// moves or removes a collider, so spawns, sightlines and routes are exactly the blockout's. Props stay flat on walls and
// floors, high out of reach, or outside the walls, so nothing looks like cover that a shot would go through.
// Loaded after every map file (index.html).
(() => {
  'use strict';
  if (typeof MAP_GROUPS === 'undefined') return;

  // ── surfaces: one canvas covers 4 x 4 m, which is how the white-grid maps lay out their UVs ──
  const PX = 64;                                                   // pixels per metre
  const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const texture = (size, paint, seed) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    paint(c.getContext('2d'), seeded(seed), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.userData.mapSurface = true;                                  // (lets the static boxes be merged into one draw call)
    return t;
  };
  const lit = (paint, seed) => new THREE.MeshLambertMaterial({ map: texture(4 * PX, paint, seed) });
  const fill = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const pick = (r, list) => list[(r() * list.length) | 0];
  const rivet = (g, x, y) => { fill(g, 'rgba(0,0,0,.45)', x - 2, y - 1, 5, 5); fill(g, 'rgba(255,255,255,.22)', x - 2, y - 2, 3, 3); };
  const speckle = (g, r, size, n) => { for (let i = 0; i < n; i++) fill(g, r() < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,235,210,.10)', r() * size, r() * size, 2, 2); };
  // courses of blocks, every other course shifted half a block; the pattern wraps at the tile's edges
  const courses = (g, r, size, w, h, mortar, colors, gap, shine) => {
    fill(g, mortar, 0, 0, size, size);
    for (let row = 0; row * h < size; row++) {
      const across = size / w, tone = Array.from({ length: across }, () => pick(r, colors));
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

  // ───────────────────────────────────────────────── FORGE ─────────────────────────────────────────────────
  // A foundry: brick walls, iron decks, a furnace under the middle platform with the chimney tower above it, grated channels of
  // molten metal in the floor, gears on the walls, ladles on cranes overhead, and smokestacks beyond the walls.
  function dressForge() {
    const G = MAP_GROUPS.forge, info = G && G.userData.forge;
    if (!info || G.userData.decorated) return;
    G.userData.decorated = true;

    const M = {
      brick: lit(paint.brick, 11), floor: lit(paint.flagstone, 23), steel: lit(paint.tread, 37),
      iron: lit(paint.iron, 41), ingot: lit(paint.ingot, 53), crate: lit(paint.crate, 67),
      molten: new THREE.MeshBasicMaterial({ map: texture(128, paint.molten, 71) }),
      mouth: new THREE.MeshBasicMaterial({ map: texture(128, paint.mouth, 83) }),
    };

    // 1. new surfaces on the blockout, told apart by size and place (by then the game has turned the boxes into plain
    // geometry, so the sizes are measured rather than read off it)
    const size = new THREE.Vector3(), near = (a, b) => Math.abs(a - b) < .01;
    for (const m of G.children) {
      if (!m.isMesh) continue;
      let skin = M.steel;                                          // ramps
      if (m.geometry.type !== 'ExtrudeGeometry') {
        m.geometry.computeBoundingBox(); m.geometry.boundingBox.getSize(size);
        const h = size.y, middle = Math.abs(m.position.x) <= 2 && Math.abs(m.position.z) <= 2;
        if (h < .01) skin = M.floor;
        else if (near(h, .5)) skin = M.steel;                      // decks
        else if (middle) skin = near(h, 3.5) ? M.iron : M.brick;   // the furnace under the platform; the chimney tower above it
        else if (near(h, 6)) skin = M.brick;                       // the outer wall
        else if (near(h, 3.5)) skin = M.iron;                      // pillars
        else if (near(h, 1.5)) skin = M.ingot;                     // stacked ingots
        else if (near(h, 2)) skin = M.crate;
      }
      m.material = skin;
    }

    const { box, lamp, sheet, done } = kit(G);

    // 2. the outer wall: iron coping, stone plinth, copper pipes, ribs and lamps
    const edge = info.outline;
    edge.forEach(([x, z], i) => {
      const [u, v] = edge[(i + 1) % edge.length], alongX = z === v, len = Math.abs(u - x) + Math.abs(v - z), mx = (x + u) / 2, mz = (z + v) / 2;
      const nx = alongX ? 0 : -Math.sign(mx), nz = alongX ? -Math.sign(mz) : 0;          // into the map
      const strip = (off, y, long, h, thick, color) => box(mx + nx * off, y, mz + nz * off, alongX ? long : thick, h, alongX ? thick : long, color);
      strip(0, 6.12, len + .66, .24, .7, 0x35302d);                                      // coping
      strip(0, .22, len + .56, .44, .56, 0x4d4039);                                      // plinth
      strip(.37, 5.2, Math.max(.4, len - .5), .2, .2, 0xb4683a);                         // pipe
      for (let s = -len / 2 + .5; s <= len / 2 - .4; s += 2) box(mx + (alongX ? s : nx * .37), 5.2, mz + (alongX ? nz * .37 : s), alongX ? .16 : .28, .28, alongX ? .28 : .16, 0x6f3d22);
      if (len >= 3 && len < 6) {                                                         // a caged lamp in the middle of a short wall
        strip(.30, 3.35, .56, .72, .1, 0x2b2522);
        lamp(mx + nx * .37, 3.35, mz + nz * .37, alongX ? .32 : .06, .46, alongX ? .06 : .32, 0xffb347);
        for (const dy of [-.14, .14]) strip(.42, 3.35 + dy, .44, .04, .03, 0x2b2522);
      }
      if (len >= 4) for (const s of [-1, 1]) box(mx + (alongX ? s * (len / 2 - .7) : nx * .29), 3, mz + (alongX ? nz * .29 : s * (len / 2 - .7)), alongX ? .34 : .1, 6, alongX ? .1 : .34, 0x3a332f);
    });

    // 3. gears turning on the four long walls
    const gearIron = new THREE.MeshPhongMaterial({ color: 0x8a6a45, flatShading: true, shininess: 30, specular: 0x403020 });
    const gearDark = new THREE.MeshPhongMaterial({ color: 0x4a403a, flatShading: true, shininess: 20 });
    const gear = (x, y, z, R, yaw, speed) => {                    // built facing +x, then turned to face into the map
      const mount = new THREE.Group(), wheel = new THREE.Group(); mount.position.set(x, y, z); mount.rotation.y = yaw; mount.add(wheel);
      const part = (geo, mat, a = 0, r = 0, dx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(dx, Math.cos(a) * r, Math.sin(a) * r); m.rotation.x = a; m.receiveShadow = true; wheel.add(m); return m; };
      const ring = part(new THREE.TorusGeometry(R * .84, R * .15, 4, 28).rotateY(Math.PI / 2).scale(.55, 1, 1), gearIron);
      for (let i = 0; i < 14; i++) part(new THREE.BoxGeometry(.13, R * .28, R * .24), gearIron, i / 14 * Math.PI * 2, R * 1.06);
      for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(.09, R * 1.6, R * .16), gearDark, i / 3 * Math.PI);
      part(new THREE.CylinderGeometry(R * .24, R * .24, .2, 12).rotateZ(Math.PI / 2), gearDark);
      part(new THREE.CylinderGeometry(R * .08, R * .08, .26, 8).rotateZ(Math.PI / 2), gearIron);
      ring.onBeforeRender = () => { wheel.rotation.x = performance.now() * .001 * speed; };
      G.add(mount);
    };
    gear(-15.6, 3.2, 0, 1.55, 0, .35); gear(15.6, 3.2, 0, 1.55, Math.PI, .35);
    gear(0, 3.3, -15.6, 1.35, -Math.PI / 2, -.45); gear(0, 3.3, 15.6, 1.35, Math.PI / 2, -.45);

    // 4. the furnace under the middle platform: a door of fire on each of its four faces
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const face = (off, along, y, long, h, thick, color, shines) => (shines ? lamp : box)(
        nx * (1.5 + off) + (nz ? along : 0), y, nz * (1.5 + off) + (nx ? along : 0), nx ? thick : long, h, nx ? long : thick, color);
      sheet(M.mouth, 1.5, 1.5, nx * 1.52, 1.15, nz * 1.52, 0, Math.atan2(nx, nz));
      for (const s of [-1, 1]) { face(.06, s * .88, 1.1, .26, 1.8, .12, 0x2d2724); face(.06, s * .62, 2.02, .34, .26, .12, 0x2d2724); }
      face(.06, 0, 2.18, 1.2, .24, .12, 0x2d2724);
      for (const s of [-.45, -.15, .15, .45]) face(.075, s, 1.15, .07, 1.5, .05, 0x1d1916);
      face(.09, 0, .34, 1.5, .1, .1, 0xff8a1e, true);
    }

    // 5. molten channels under grates: flat on the floor, safe to walk over
    const channel = (x, z, w, d) => {
      sheet(M.molten, w, d, x, .012, z, -Math.PI / 2, 0, 1.2);
      const alongX = w > d, long = alongX ? w : d, wide = alongX ? d : w;
      for (let s = -long / 2 + .18; s < long / 2; s += .36) box(x + (alongX ? s : 0), .026, z + (alongX ? 0 : s), alongX ? .11 : wide, .022, alongX ? wide : .11, 0x2a2523);
      for (const e of [-1, 1]) box(x + (alongX ? 0 : e * wide / 2), .026, z + (alongX ? e * wide / 2 : 0), alongX ? long : .1, .028, alongX ? .1 : long, 0x2a2523);
    };
    for (const s of [-1, 1]) {
      channel(0, s * 2.55, 5.7, .6); channel(s * 2.55, 0, .6, 4.5);          // round the furnace
      channel(s * 9.15, 0, 12.6, .5);                                        // out to the east and west gears
      channel(0, s * 7.6, .5, 9.5);                                          // toward both ends, stopping short of the spawns
    }

    // 6. the chimney tower: iron bands, glowing slits, molten metal in its window and a crown
    for (const y of [4.14, 5.9, 10.12, 11.86]) for (const s of [-1, 1]) { box(0, y, s * 2.03, 4.14, .24, .07, 0x2f2926); box(s * 2.03, y, 0, .07, .24, 4.14, 0x2f2926); }
    for (const s of [-1, 1]) {
      for (const z of [-1, 1]) lamp(s * 2.03, 7.9, z, .05, 1.7, .16, 0xff7a1a);
      lamp(s * .97, 6.2, 0, .05, .22, 3.4, 0xffa030);
      box(0, 12.2, s * 1.9, 4.2, .4, .4, 0x2f2926); box(s * 1.9, 12.2, 0, .4, .4, 3.4, 0x2f2926);
    }
    sheet(M.molten, 1.9, 3.9, 0, 6.02, 0, -Math.PI / 2, 0, 1.6);
    box(0, 12.9, 0, 1.7, 1.4, 1.7, 0x3a302b); lamp(0, 13.62, 0, 1.3, .08, 1.3, 0xff6a14);

    // 7. two cranes overhead, each with a ladle of metal on its chains
    for (const s of [-1, 1]) {
      const z = s * 8.5;
      for (const x of [-12, 12]) { box(x, 8.7, z, .4, 4.9, .4, 0x3a332f); box(x, 6.4, z, .7, .3, .7, 0x2b2522); }
      box(0, 11.25, z, 24.6, .42, .5, 0xa8812c);
      for (let x = -11; x <= 11; x += 2) box(x, 11.25, z, .16, .46, .54, 0x2b2522);
      box(s * 2.5, 10.9, z, .9, .36, .8, 0x4a403a);
      for (const dx of [-.6, .6]) for (let k = 0; k < 5; k++) box(s * 2.5 + dx, 10.62 - k * .26, z, k % 2 ? .06 : .16, .3, k % 2 ? .16 : .06, 0x5a524c);
      const lx = s * 2.5;
      box(lx, 8.95, z, 1.5, .16, 1.5, 0x2b2522);
      for (const e of [-1, 1]) { box(lx + e * .75, 9.35, z, .16, .9, 1.66, 0x4a403a); box(lx, 9.35, z + e * .75, 1.34, .9, .16, 0x4a403a); box(lx + e * .84, 9.6, z, .1, .24, .34, 0x2b2522); }
      lamp(lx, 9.68, z, 1.34, .08, 1.34, 0xffa028);
    }

    // 8. beyond the walls: smokestacks and the dark sheds of the rest of the works
    for (const [x, z, h, w] of [[-21, -17, 21, 2.8], [22, -20, 17, 2.4], [-23, 18, 16, 2.2], [-9, 27, 22, 3], [-27, 1, 13, 2], [28, 5, 19, 2.6]]) {
      box(x, h / 2 - 5, z, w, h + 10, w, 0x6e3a2a);
      for (let y = h - 1.2; y > 5; y -= 4.5) box(x, y, z, w + .14, .45, w + .14, 0x3a2c27);
      box(x, h + .25, z, w + .5, .5, w + .5, 0x2b2220); lamp(x, h + .56, z, w * .7, .12, w * .7, 0xff6a14);
    }
    const r = seeded(97);
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + r() * .12, far = 33 + r() * 11, x = Math.cos(a) * far, z = Math.sin(a) * far, w = 5 + r() * 6, h = 7 + r() * 9;
      box(x, h / 2 - 5, z, w, h + 10, w, pick(r, [0x3a2a2c, 0x46302e, 0x302428]));
      box(x, h + .2, z, w + .4, .4, w + .4, 0x241c1e);
      if (r() < .7) { const k = Math.abs(x) > Math.abs(z); lamp(x - (k ? Math.sign(x) * (w / 2 + .05) : 0), h - 1.6, z - (k ? 0 : Math.sign(z) * (w / 2 + .05)), k ? .06 : w * .5, .5, k ? w * .5 : .06, 0xff9a3c); }
    }

    done();

    // 9. the air: a smoky orange sky, embers, the hammer ringing somewhere, and furnace light
    G._skyColor = 0x9a5638;
    G._duelLook = { floor: '#776b61', fine: '#5f554e', bold: '#38322e', low: '#a97a42', tall: '#8f4d38', accent: '#ff9a3c', wall: '#5a3428' };
    G.userData.relight = () => {                                  // warm, and still bright enough to pick people out
      mapAmbient.intensity = .55; mapSkyFill.intensity = .62; mapSkyFill.color.setHex(0xffd9bc); mapSkyFill.groundColor.setHex(0x8a6250);
      sun.color.setHex(0xffd0a4); sun.intensity = 1.35;
    };
    _ap('forge', { fog: [45, 135], zen: 0x2c2234, gusty: 0.05, fx: ['embers', 'sparks'], snd: { rumble: 0.2, hiss: 0.04, hissF: 4000, hum: [60, 0.035], ev: [['hammer', 5, 12, 0.35], ['crackle', 3, 8, 0.3]] } });
    if (typeof MUSIC_FOR_MAP !== 'undefined') MUSIC_FOR_MAP.forge = 'forge';
    MAP_DESCS.forge = 'Forge: close-range foundry with a furnace tower, molten channels, four ramps and a connected upper ring.';
  }

  // ───────────────────────────────────────────────── ALLEYS ────────────────────────────────────────────────
  // A night market in the rain: wet cobbles and puddles, four brick shops each its own colour, graffiti on the walls,
  // neon signs, awnings over the doors, strings of lights across the lanes, and the lit city beyond the walls.
  const cut = (w, h, draw) => {                                     // a see-through picture (graffiti, puddles, posters)
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  };
  const decal = map => new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const FONT = '900 150px "Arial Black", "Arial Rounded MT Bold", Impact, sans-serif';

  // a spray-painted piece: a cloud of colour behind fat outlined letters, with runs of paint
  const piece = (word, [top, foot, cloud], seed) => decal(cut(512, 256, g => {
    const r = seeded(seed);
    for (let i = 0; i < 34; i++) {
      const x = 90 + r() * 332, y = 70 + r() * 116, rad = 22 + r() * 46, k = g.createRadialGradient(x, y, 0, x, y, rad);
      k.addColorStop(0, cloud + 'cc'); k.addColorStop(.7, cloud + '88'); k.addColorStop(1, cloud + '00'); g.fillStyle = k; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 160; i++) { g.fillStyle = r() < .5 ? cloud : top; g.beginPath(); g.arc(30 + r() * 452, 25 + r() * 205, r() * 3, 0, 7); g.fill(); }
    g.font = FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const wide = Math.min(1, 430 / g.measureText(word).width);
    g.save(); g.translate(256, 128); g.rotate((r() - .5) * .14); g.scale(wide, Math.min(1, wide * 1.35));
    g.strokeStyle = '#0c0a10'; g.lineWidth = 34; g.strokeText(word, 7, 8);
    g.strokeText(word, 0, 0);
    g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.strokeText(word, 0, 0);
    const k = g.createLinearGradient(0, -65, 0, 65); k.addColorStop(0, top); k.addColorStop(1, foot); g.fillStyle = k; g.fillText(word, 0, 0);
    g.restore();
    for (let i = 0; i < 9; i++) { const x = 70 + r() * 372, y = 168 + r() * 26, len = 14 + r() * 44; g.fillStyle = foot; g.fillRect(x, y, 4, len); g.beginPath(); g.arc(x + 2, y + len, 4, 0, 7); g.fill(); }
    for (let i = 0; i < 5; i++) {                                   // little shine stars
      const x = 60 + r() * 392, y = 40 + r() * 90, q = 6 + r() * 10; g.fillStyle = '#ffffff';
      g.beginPath(); g.moveTo(x, y - q); g.quadraticCurveTo(x, y, x + q, y); g.quadraticCurveTo(x, y, x, y + q); g.quadraticCurveTo(x, y, x - q, y); g.quadraticCurveTo(x, y, x, y - q); g.fill();
    }
  }));
  // drawn characters: a cat, a crown, a grinning slime, a bolt
  const doodle = (kind, color) => decal(cut(256, 256, g => {
    g.lineJoin = g.lineCap = 'round';
    const shape = (pts, fillColor) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fillColor; g.strokeStyle = '#0c0a10'; g.lineWidth = 12; g.stroke(); g.fill(); };
    const dot = (x, y, rad, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
    if (kind === 'cat') {
      shape([[50, 40], [96, 76], [160, 76], [206, 40], [214, 130], [188, 196], [128, 218], [68, 196], [42, 130]], color);
      for (const x of [93, 163]) { dot(x, 128, 19, '#fff'); dot(x, 131, 9, '#0c0a10'); }
      shape([[116, 158], [140, 158], [128, 172]], '#ff7aa8');
      g.strokeStyle = '#0c0a10'; g.lineWidth = 5; for (const d of [-1, 1]) for (const y of [160, 180]) { g.beginPath(); g.moveTo(128 + d * 34, y); g.lineTo(128 + d * 112, y - 8 + (y - 160) * .7); g.stroke(); }
    } else if (kind === 'crown') {
      shape([[36, 196], [28, 70], [86, 128], [128, 42], [170, 128], [228, 70], [220, 196]], color);
      for (const [x, y] of [[28, 62], [128, 34], [228, 62]]) { dot(x, y, 17, '#0c0a10'); dot(x, y, 11, '#fff'); }
      dot(128, 164, 16, '#ff4a6a');
    } else if (kind === 'slime') {
      g.beginPath(); g.moveTo(30, 206); g.bezierCurveTo(20, 60, 90, 36, 128, 36); g.bezierCurveTo(186, 36, 238, 80, 226, 206); g.quadraticCurveTo(200, 236, 180, 206); g.quadraticCurveTo(150, 232, 128, 208); g.quadraticCurveTo(96, 236, 78, 208); g.quadraticCurveTo(52, 232, 30, 206); g.closePath();
      g.fillStyle = color; g.strokeStyle = '#0c0a10'; g.lineWidth = 12; g.stroke(); g.fill();
      for (const x of [96, 164]) { dot(x, 112, 17, '#0c0a10'); dot(x - 5, 105, 6, '#fff'); }
      g.beginPath(); g.arc(130, 140, 40, .15, Math.PI - .15); g.lineWidth = 10; g.stroke(); dot(78, 64, 9, 'rgba(255,255,255,.8)');
    } else shape([[150, 18], [58, 144], [118, 144], [92, 238], [204, 98], [138, 98], [178, 18]], color);
  }));
  // a neon sign: lettering that lights itself, on a dark board
  const neon = (word, color, w = 512, h = 160) => new THREE.MeshBasicMaterial({ map: cut(w, h, g => {
    g.fillStyle = '#12101c'; g.fillRect(0, 0, w, h);
    g.strokeStyle = color; g.lineWidth = 6; g.shadowColor = color; g.shadowBlur = 18; g.strokeRect(11, 11, w - 22, h - 22);
    g.font = `900 ${Math.round(h * .56)}px "Arial Black", "PingFang SC", "Microsoft YaHei", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const wide = Math.min(1, (w - 60) / g.measureText(word).width); g.translate(w / 2, h / 2 + 3); g.scale(wide, 1);
    g.fillStyle = color; g.shadowBlur = 30; g.fillText(word, 0, 0); g.fillText(word, 0, 0);
    g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.72)'; g.fillText(word, 0, 0);
  }) });
  const shopWindow = (tintColor, seed) => new THREE.MeshBasicMaterial({ map: cut(256, 160, g => {
    const r = seeded(seed), k = g.createLinearGradient(0, 0, 0, 160); k.addColorStop(0, tintColor); k.addColorStop(1, '#3a2418'); g.fillStyle = k; g.fillRect(0, 0, 256, 160);
    for (const y of [74, 124]) { g.fillStyle = '#2a1a12'; g.fillRect(0, y, 256, 6); for (let x = 12; x < 236; x += 22 + r() * 14) { const h = 14 + r() * 28; g.fillStyle = pick(r, ['#5a2c22', '#26434a', '#4a3a1c', '#38243f']); g.fillRect(x, y - h, 10 + r() * 12, h); } }
    g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(90, 0); g.lineTo(20, 130); g.lineTo(0, 130); g.lineTo(0, 30); g.fill();
    g.strokeStyle = '#1c1418'; g.lineWidth = 10; g.strokeRect(0, 0, 256, 160); g.lineWidth = 5; for (const x of [85, 171]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); }
  }) });
  const puddle = seed => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: cut(256, 256, g => {
    const r = seeded(seed);
    g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, q = i % 14 === 0 ? 100 : 72 + r() * 50; const x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q; if (i) g.quadraticCurveTo(128 + Math.cos(a - .22) * (q + 14), 128 + Math.sin(a - .22) * (q + 14), x, y); else g.moveTo(x, y); }
    g.closePath(); g.fillStyle = 'rgba(14,20,44,.74)'; g.fill(); g.save(); g.clip();
    for (const c of ['255,60,170', '60,220,255', '255,180,70', '150,120,255']) {                      // the signs, reflected
      const x = 50 + r() * 156, k = g.createLinearGradient(x, 30, x, 226); k.addColorStop(0, `rgba(${c},0)`); k.addColorStop(.5, `rgba(${c},.55)`); k.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = k; for (let y = 30; y < 226; y += 7) g.fillRect(x - 3 - r() * 11, y, 8 + r() * 20, 4);
    }
    g.restore(); g.strokeStyle = 'rgba(190,215,255,.28)'; g.lineWidth = 3; g.stroke();
  }) });

  function dressAlleys() {
    const G = MAP_GROUPS.alleys, info = G && G.userData.alleys;
    if (!info || G.userData.decorated) return;
    G.userData.decorated = true;

    const brickwork = (colors, seed) => lit((g, r, size) => { courses(g, r, size, 32, 16, '#171219', colors, 1, 'rgba(210,220,255,.13)'); speckle(g, r, size, 400); }, seed);
    const ribbed = (base, seed) => lit((g, r, size) => {            // corrugated steel: a rib every quarter metre, a rim along the foot
      fill(g, base, 0, 0, size, size);
      for (let x = 0; x < size; x += 16) { fill(g, 'rgba(255,255,255,.16)', x, 0, 4, size); fill(g, 'rgba(0,0,0,.30)', x + 9, 0, 4, size); }
      speckle(g, r, size, 500); fill(g, 'rgba(0,0,0,.38)', 0, size - 7, size, 7);
      for (let i = 0; i < 26; i++) fill(g, 'rgba(160,80,30,.22)', r() * size, r() * size, 3, 8 + r() * 26);
    }, seed);
    const wet = (paintIt, seed, shine) => new THREE.MeshPhongMaterial({ map: texture(4 * PX, paintIt, seed), shininess: shine, specular: 0x4a5a86 });
    const M = {
      floor: wet((g, r, size) => { courses(g, r, size, 32, 32, '#14161f', ['#454a5a', '#3b4050', '#505566', '#424658'], 2, 'rgba(185,205,255,.22)'); speckle(g, r, size, 700); }, 111, 55),
      edge: brickwork(['#4b3340', '#573a45', '#43303c', '#503542'], 113),
      shops: [brickwork(['#9a4a40', '#87413a', '#a75648', '#7c3a36'], 127), brickwork(['#2f7276', '#286368', '#377d7e', '#245a60'], 131),
        brickwork(['#a97a3c', '#976b33', '#b88844', '#8a602f'], 137), brickwork(['#4f5a86', '#444d76', '#586496', '#3d466c'], 139)],
      roof: wet((g, r, size) => { fill(g, '#383c4a', 0, 0, size, size); speckle(g, r, size, 1400); for (let i = 0; i < size; i += 64) { fill(g, '#1b1d27', i, 0, 3, size); fill(g, '#1b1d27', 0, i, size, 3); fill(g, 'rgba(180,200,255,.20)', i + 3, 0, 2, size); } }, 149, 70),
      wood: lit((g, r, size) => { for (let y = 0; y < size; y += 16) { fill(g, pick(r, ['#5a3d2a', '#4c3324', '#634430']), 0, y, size, 15); fill(g, '#241710', 0, y + 15, size, 1); } speckle(g, r, size, 500); }, 151),
      stairs: new THREE.MeshLambertMaterial({ map: texture(4 * PX, paint.tread, 157), color: 0xd4dcf4 }),
      bin: ribbed('#2e6e4e', 163), crate: ribbed('#a4432f', 167),
    };

    // 1. surfaces
    const size = new THREE.Vector3(), near = (a, b) => Math.abs(a - b) < .01;
    for (const m of G.children) {
      if (!m.isMesh) continue;
      let skin = M.stairs;
      if (m.geometry.type !== 'ExtrudeGeometry') {
        m.geometry.computeBoundingBox(); m.geometry.boundingBox.getSize(size);
        const h = size.y, { x, y, z } = m.position;
        if (h < .01) skin = M.floor;
        else if (near(h, .5)) skin = y > 3.5 ? M.roof : M.wood;     // roofs and bridges; the beams over the doors
        else if (near(h, 6)) skin = M.edge;
        else if (near(h, 3.5)) skin = M.shops[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)];
        else if (near(h, 1.5)) skin = M.bin;
        else if (near(h, 2.5)) skin = M.crate;                      // the container in the middle
      }
      m.material = skin;
    }

    const { box, lamp, sheet, done } = kit(G);
    const r = seeded(173);
    // a flat panel against a wall: `n` is the way the wall faces, `off` how far out from the point given
    const hang = (mat, w, h, x, y, z, nx, nz, off = .03) => sheet(mat, w, h, x + nx * off, y, z + nz * off, 0, Math.atan2(nx, nz));

    // 2. the outer wall: coping, kerb, drainpipes and lanterns
    const edge = info.outline;
    edge.forEach(([x, z], i) => {
      const [u, v] = edge[(i + 1) % edge.length], alongX = z === v, len = Math.abs(u - x) + Math.abs(v - z), mx = (x + u) / 2, mz = (z + v) / 2;
      const nx = alongX ? 0 : -Math.sign(mx), nz = alongX ? -Math.sign(mz) : 0;
      const strip = (off, y, long, h, thick, color) => box(mx + nx * off, y, mz + nz * off, alongX ? long : thick, h, alongX ? thick : long, color);
      strip(0, 6.12, len + .66, .24, .7, 0x23202e);
      strip(0, .14, len + .56, .28, .58, 0x585c6c);
      const lanterns = Math.floor(len / 7);
      for (let k = 0; k < lanterns; k++) {
        const s = (k - (lanterns - 1) / 2) * 7.8, px = mx + (alongX ? s : 0), pz = mz + (alongX ? 0 : s);
        box(px + nx * .31, 3.5, pz + nz * .31, alongX ? .44 : .12, .12, alongX ? .12 : .44, 0x14121a);
        lamp(px + nx * .4, 3.24, pz + nz * .4, .26, .36, .26, 0xffbe6a);
      }
      if (len >= 3) { const s = len / 2 - .45, px = mx + (alongX ? s : 0), pz = mz + (alongX ? 0 : s); box(px + nx * .33, 3, pz + nz * .33, .16, 6, .16, 0x5d6476); for (const y of [1.1, 3.2, 5.3]) box(px + nx * .33, y, pz + nz * .33, .24, .1, .24, 0x2d303c); }
    });

    // 3. graffiti: big pieces along the outer wall
    const COLORS = [['#ffe14a', '#ff5a2a', '#7a2ad8'], ['#6af2ff', '#2a6cff', '#ff2a9a'], ['#b8ff4a', '#17b46a', '#1d2f9a'], ['#ff9ae0', '#e0218a', '#14b8c8'], ['#ffffff', '#ffb12a', '#c8243c']];
    [['PVP', -12.2], ['ALLEYS', -4.4], ['BOOM', 3.9], ['GG', 12]].forEach(([word, z], i) => hang(piece(word, COLORS[i], 200 + i), 3.9, 1.95, 13.75, 1.55 + (i % 2) * .15, z, -1, 0));
    [['LAZY', -12], ['404', -3.7], ['RESPAWN', 4.4], ['NO SCOPE', 12.2]].forEach(([word, z], i) => hang(piece(word, COLORS[(i + 2) % 5], 220 + i), 3.9, 1.95, -13.75, 1.7 - (i % 2) * .15, z, 1, 0));
    hang(doodle('cat', '#ffb12a'), 1.5, 1.5, 13.75, 1.5, -8.3, -1, 0); hang(doodle('crown', '#ffe14a'), 1.3, 1.3, 13.75, 1.9, 8, -1, 0);
    hang(doodle('slime', '#6aea5a'), 1.4, 1.4, -13.75, 1.35, 8.4, 1, 0); hang(doodle('bolt', '#4ae0ff'), 1.5, 1.5, -13.75, 1.8, -7.9, 1, 0);
    for (const s of [-1, 1]) {                                      // the walls beside each spawn
      hang(piece(s < 0 ? 'GLHF' : 'PUSH', COLORS[s < 0 ? 1 : 3], 240 + s), 3.2, 1.6, -8.6, 1.5, s * 16.75, 0, -s);
      hang(doodle(s < 0 ? 'slime' : 'cat', s < 0 ? '#c07aff' : '#ff7ab8'), 1.4, 1.4, 8.8, 1.5, s * 16.75, 0, -s);
    }

    // 4. the shops: lit windows facing the middle, graffiti facing the outer lanes, awnings and signs over the doors
    const SIGNS = [['NOODLES', '#ff3a9a'], ['ARCADE', '#3ae8ff'], ['拉面', '#ffb02a'], ['OPEN 24H', '#6aff6a']];
    const AWNING = [0xc8323c, 0x2a9a8a, 0xe09a2a, 0x6a4ab8];
    let n = 0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const shop = (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0);
      for (const end of [-1, 1]) {                                  // the two long faces: z-running walls, centred on |x| 3 and 10
        const faceX = sx * (end < 0 ? 2.5 : 10.5), out = sx * end;
        for (const wing of [4.75, 11.25]) {
          if (end < 0) hang(shopWindow(pick(r, ['#ffd27a', '#ffb066', '#b8e8ff', '#ffc0e0']), 300 + n++), 2.3, 1.45, faceX, 1.75, sz * wing, out, 0);
          else if (wing > 6) hang(piece(['TILT', 'ZOOM', 'WOW', 'YEET'][shop], COLORS[(shop + 1) % 5], 260 + shop), 3, 1.5, faceX, 1.55, sz * wing, out, 0);
          else hang(doodle(['crown', 'bolt', 'slime', 'cat'][shop], ['#ffe14a', '#4ae0ff', '#6aea5a', '#ff8ac0'][shop]), 1.5, 1.5, faceX, 1.6, sz * wing, out, 0);
        }
        for (let k = 0; k < 6; k++) {                              // a striped awning over the door, above head height
          const z = sz * 8 + (k - 2.5) * .5, c = k % 2 ? 0xe8e4da : AWNING[shop];
          box(faceX + out * .17, 3.2, z, .34, .09, .5, c); box(faceX + out * .46, 3.06, z, .26, .09, .5, c); box(faceX + out * .58, 2.94, z, .04, .16, .5, c);
        }
        if (end > 0) {                                              // the sign over the outer door
          const [word, color] = SIGNS[shop];
          hang(neon(word, color), 2.6, .6, faceX, 3.63, sz * 8, out, 0, .06);          // (kept under roof height: it must not hide anyone up there)
          lamp(faceX + out * .06, 3.96, sz * 8, .05, .06, 2.6, parseInt(color.slice(1), 16));
        }
      }
      for (const faceZ of [2.5, 13.5]) {                            // the short faces: a poster or a tag on each wing
        const out = faceZ < 8 ? -sz : sz;
        hang(faceZ < 8 ? shopWindow(pick(r, ['#ffd27a', '#b8e8ff']), 340 + n++) : doodle(pick(r, ['cat', 'crown', 'bolt', 'slime']), pick(r, ['#ffe14a', '#4ae0ff', '#ff8ac0', '#6aea5a'])),
          faceZ < 8 ? 1.5 : 1.15, faceZ < 8 ? 1.3 : 1.15, sx * 9, 1.65, sz * faceZ, 0, out);
      }
    }

    // 5. the container in the middle and the bins
    for (const s of [-1, 1]) {
      hang(piece(s < 0 ? 'PVP' : 'ARENA', COLORS[s < 0 ? 0 : 1], 280 + s), 3.5, 1.75, 0, 1.3, s * 1.5, 0, s);
      hang(doodle(s < 0 ? 'crown' : 'bolt', '#ffe14a'), 1.4, 1.4, s * 2, 1.35, 0, s, 0);
      for (const z of [-1.46, 1.46]) box(s * 1.96, 1.25, z, .14, 2.52, .14, 0x4a1c18);
      box(0, 2.46, s * 1.46, 4.06, .12, .12, 0x4a1c18);
      for (const end of [-1, 1]) { const x = s * 10, z = -end * 15; box(x, 1.52, z, 1.56, .08, 1.06, 0x1d2a26); box(x, 1.57, z, 1.2, .05, .12, 0x8a96a0); }
    }

    // 6. big signs on the end walls, readable from across the map
    for (const s of [-1, 1]) {
      hang(neon(s < 0 ? 'PVP ARENA' : 'NIGHT MARKET', s < 0 ? '#ff3a9a' : '#3ae8ff', 768, 160), 5.4, 1.12, 0, 4.55, s * 19.75, 0, -s, .04);
      lamp(0, 3.9, s * 19.68, 5.4, .07, .05, s < 0 ? 0xff3a9a : 0x3ae8ff);
      hang(neon(s < 0 ? '茶 TEA' : 'HOTEL', s < 0 ? '#6affc8' : '#ff5a5a'), 2.6, .82, s * 13.75, 4.5, s * 8.2, -s, 0, .04);
      hang(neon(s < 0 ? '游戏厅' : 'RAMEN', s < 0 ? '#ff6ad8' : '#ffd23a'), 2.6, .82, s * 13.75, 4.5, -s * 8.2, -s, 0, .04);
    }

    // 7. strings of coloured bulbs across the lanes, high above the roofs
    const wire = new THREE.LineBasicMaterial({ color: 0x0c0a12 }), BULBS = [0xffd27a, 0xff6a9a, 0x6ae0ff, 0x9aff8a];
    for (const z of [-15, 0, 15]) {
      const sag = x => 6.75 - .6 * (1 - (x / 14) ** 2);
      G.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 29 }, (_, i) => new THREE.Vector3(i - 14, sag(i - 14), z))), wire));
      for (let i = 0, x = -13.2; x <= 13.3; x += 1.2, i++) lamp(x, sag(x) - .11, z, .14, .17, .14, BULBS[i % 4]);
    }

    // 8. puddles, and the rings the rain makes in them
    const pools = [puddle(401), puddle(409), puddle(419)];
    const spots = [[0, -15, 3.2, 2], [-6.5, -15.2, 2.4, 1.6], [7.2, -15.6, 2.8, 1.8], [-12, -9.5, 2.2, 3.4], [11.8, -3, 2.4, 3.2], [-11.6, 3.5, 2.6, 2.6], [12.1, 9.8, 2, 3],
      [0.2, -8, 2.6, 2.2], [-0.8, 3.6, 2.4, 1.8], [1, 12.8, 2.8, 1.8], [-6.5, 0, 3.4, 2.2], [6.8, 0.4, 3, 2], [0, 15.4, 3, 2], [-7.6, 15.2, 2.4, 1.5], [6.2, 15, 2.2, 1.7], [-6.4, -8.2, 2, 1.5], [6.6, 8, 2.2, 1.6]];
    const ripple = new THREE.RingGeometry(.82, 1, 20).rotateX(-Math.PI / 2);
    spots.forEach(([x, z, w, d], i) => {
      const water = sheet(pools[i % 3], w, d, x, .013 + (i % 4) * .001, z, -Math.PI / 2, r() * .8 - .4);
      const mat = new THREE.MeshBasicMaterial({ color: 0xbcd4ff, transparent: true, opacity: 0, depthWrite: false });
      const ring = new THREE.Mesh(ripple, mat); ring.position.set(x, .022, z); ring.userData.mapGlow = true; G.add(ring);
      const where = seeded(500 + i); let turn = -1, ox = 0, oz = 0;
      water.onBeforeRender = () => {                               // each drop lands somewhere new in the puddle, spreads and fades
        const t = performance.now() / 900 + i * .37, now = Math.floor(t), part = t - now;
        if (now !== turn) { turn = now; ox = (where() - .5) * w * .5; oz = (where() - .5) * d * .5; }
        ring.position.set(x + ox, .022, z + oz); ring.scale.setScalar(.04 + part * .34); mat.opacity = .5 * (1 - part);
      };
    });

    for (const [x, z, w, d] of [[-7, -9.5, 2.6, 1.8], [6.2, -6.4, 2, 2.4], [-5.4, 7, 2.4, 1.7], [7.4, 10, 2.2, 2], [0.4, -8, 2.2, 1.5], [-0.6, 8.2, 1.8, 1.3], [6.6, 0.6, 1.5, 2.4]])
      sheet(pools[(Math.abs(x * 3 + z) | 0) % 3], w, d, x, 4.014, z, -Math.PI / 2, r() * .6 - .3);          // and on the roofs and bridges

    // 9. the city beyond the walls
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2 + r() * .1, far = 30 + r() * 12, x = Math.cos(a) * far * .86, z = Math.sin(a) * far * 1.08, w = 4.5 + r() * 5, h = 9 + r() * 13;
      box(x, h / 2 - 5, z, w, h + 10, w, pick(r, [0x171a30, 0x1e1b34, 0x12182a, 0x231c32]));
      box(x, h + .2, z, w + .35, .4, w + .35, 0x0c0d18);
      const k = Math.abs(x) > Math.abs(z), fx = k ? -Math.sign(x) * (w / 2 + .04) : 0, fz = k ? 0 : -Math.sign(z) * (w / 2 + .04);
      for (let y = 7.2; y < h - .8; y += 1.9) for (let u = -w / 2 + .9; u < w / 2 - .6; u += 1.5) {
        const on = r(); if (on < .45) continue;
        lamp(x + fx + (k ? 0 : u), y, z + fz + (k ? u : 0), k ? .05 : .7, .9, k ? .7 : .05, on > .96 ? 0xffe0a0 : pick(r, [0x8a7444, 0x4a6c8a, 0x6a4a80, 0x303a56]));
      }
    }

    done();

    // 10. the air: a purple night, rain, thunder far off, and light that still shows people clearly
    G._skyColor = 0x3a3064;
    G._duelLook = { floor: '#424658', fine: '#2e3242', bold: '#14161f', low: '#2e6e4e', tall: '#9a4a40', accent: '#ff3a9a', wall: '#503542' };
    G.userData.relight = () => {
      mapAmbient.intensity = .8; mapSkyFill.intensity = .95; mapSkyFill.color.setHex(0xc8d2ff); mapSkyFill.groundColor.setHex(0xa880a8);
      sun.color.setHex(0xd8e2ff); sun.intensity = 1.2;
    };
    _ap('alleys', { fog: [32, 120], zen: 0x0b0b1e, gusty: 0.15, fx: ['rain'], snd: { rain: 0.18, city: 0.08, hum: [60, 0.02], ev: [['thunder', 18, 40, 0.22], ['honk', 28, 55, 0.1]] } });
    if (typeof MUSIC_FOR_MAP !== 'undefined') MUSIC_FOR_MAP.alleys = 'neon';
    MAP_DESCS.alleys = 'Alleys: close-range rainy night market with graffiti, neon signs, walk-through shops and four connected rooftop bridges.';
  }

  // ───────────────────────────────────────── EVERY OTHER MAP ─────────────────────────────────────────
  // The remaining blockouts share one dresser: each part is told apart by its shape (floor, outer wall, wall, deck, ramp,
  // cover, pillar), given the theme's surface, and the place gets its trim, its skyline, sky, light and air. Looks only.
  const speckled = (base, dots, n, seams) => (g, r, s) => {          // ground: sand, mud, grass, snow, asphalt, concrete
    fill(g, base, 0, 0, s, s);
    for (let i = 0; i < n; i++) { const w = 1 + r() * 4; fill(g, pick(r, dots), r() * s, r() * s, w, w * (.5 + r())); }
    if (seams) for (let i = 0; i < s; i += seams) { fill(g, 'rgba(0,0,0,.25)', i, 0, 3, s); fill(g, 'rgba(0,0,0,.25)', 0, i, s, 3); }
  };
  const blocks = (w, h, mortar, colors, gap = 2) => (g, r, s) => { courses(g, r, s, w, h, mortar, colors, gap, 'rgba(255,255,255,.14)'); speckle(g, r, s, 600); };
  const planks = colors => (g, r, s) => { for (let y = 0; y < s; y += 32) { fill(g, pick(r, colors), 0, y, s, 31); fill(g, 'rgba(0,0,0,.5)', 0, y + 30, s, 2); const cut = r() * s; fill(g, 'rgba(0,0,0,.45)', cut, y, 3, 31); for (const x of [cut + 8, cut - 8]) rivet(g, x, y + 15); } speckle(g, r, s, 900); };
  const ribs = base => (g, r, s) => { fill(g, base, 0, 0, s, s); for (let x = 0; x < s; x += 16) { fill(g, 'rgba(255,255,255,.17)', x, 0, 4, s); fill(g, 'rgba(0,0,0,.30)', x + 9, 0, 4, s); } speckle(g, r, s, 500); for (let y = 0; y < s; y += 128) fill(g, 'rgba(0,0,0,.35)', 0, y, s, 6); for (let i = 0; i < 24; i++) fill(g, 'rgba(150,70,30,.28)', r() * s, r() * s, 3, 8 + r() * 30); };
  const plates = (base, line, glint, step = 128) => (g, r, s) => { fill(g, base, 0, 0, s, s); speckle(g, r, s, 300); for (let x = 0; x < s; x += step) for (let y = 0; y < s; y += step) { fill(g, line, x, y, step, 3); fill(g, line, x, y, 3, step); fill(g, glint, x + 3, y + 3, step - 3, 2); for (const [a, b] of [[10, 10], [step - 10, 10], [10, step - 10], [step - 10, step - 10]]) rivet(g, x + a, y + b); } };
  const bags = colors => (g, r, s) => { courses(g, r, s, 64, 24, '#2c261a', colors, 2, 'rgba(255,240,200,.28)'); speckle(g, r, s, 900); };

  const day = (a, b, c, d, e, f) => ({ amb: a, sky: b, skyCol: c, ground: d, sun: e, sunCol: f });
  const THEMES = {
    fresh_grid: { floor: plates('#566c80', '#34475a', 'rgba(210,235,255,.25)', 64), wall: plates('#2f8f94', '#1d5f66', 'rgba(220,255,250,.3)'), cover: [ribs('#e0832a'), ribs('#2a6fc8')], deck: paint.tread, trim: 0x233444, glow: 0x6af0e0, skyline: 'city', shades: [0x4a6a88, 0x3a5874, 0x5c7c96],
      sky: 0x9fd0ee, zen: 0x3a80c8, light: day(.7, .7, 0xe8f4ff, 0x8aa0b0, 1.1, 0xfff4e0), music: 'groove', desc: 'Fresh Grid: an open proving ground in teal and orange.', zh: 'Fresh Grid：青橙配色的开阔试验场。' },
    citadel: { floor: blocks(64, 64, '#5a5a62', ['#a9a6a0', '#9c9993', '#b4b1aa', '#928f8a']), wall: blocks(64, 32, '#4c4a50', ['#b9b2a4', '#a8a194', '#c6c0b2', '#9a9488']), perimeter: blocks(64, 32, '#38363e', ['#8a857c', '#7a756e', '#99938a']), deck: planks(['#7a5632', '#6a4a2a', '#855f38']), cover: [blocks(48, 32, '#413f46', ['#8f8a80', '#a19b90'])],
      trim: 0x6a665e, glow: 0xffc46a, banner: ['#1f4ab8', '#ffffff'], crown: 'merlons', skyline: 'peaks', shades: [0x7d8aa6, 0x6b7894, 0x8f9cb6], cap: 0xf4f8ff, sky: 0xaed4f2, zen: 0x2c6cc0, light: day(.65, .75, 0xdcecff, 0xa8b4c8, 1.2, 0xfff2dc), fx: ['snowsoft'], music: 'march', snd: { wind: .16 }, desc: 'Citadel: a castle in the snow peaks, with four towers, a central keep and blue banners.', zh: 'Citadel：雪山城堡，四座塔楼、中央主堡与蓝色旗帜。' },
    rail_yard: { floor: speckled('#5f554c', ['#7a6e62', '#4a423a', '#8a7c6c', '#3c3630'], 2600), wall: blocks(32, 16, '#2e201c', ['#8a463a', '#7a3e34', '#964f40'], 1), deck: paint.tread, cover: [ribs('#b0402e'), ribs('#2c5f9a'), ribs('#c8862a'), ribs('#3c7a52')], rail: plates('#2c2a2e', '#141318', 'rgba(255,220,180,.25)', 64), pillar: plates('#8a2f28', '#5a1c18', 'rgba(255,200,170,.3)', 64), beam: plates('#9a342a', '#5a1c18', 'rgba(255,200,170,.3)', 64),
      trim: 0x2c2224, glow: 0xffb050, skyline: 'city', shades: [0x4a2c4a, 0x3a2440, 0x5c3650], sky: 0xf08a5a, zen: 0x4a3278, light: day(.6, .65, 0xffd0b0, 0x8a6070, 1.15, 0xffb070), fx: ['dust'], music: 'industry', snd: { wind: .1, hum: [58, .03] }, desc: 'Rail Yard: a freight yard at sunset, with tracks, containers, loading platforms and a steel gantry.', zh: 'Rail Yard：夕阳下的货运场，铁轨、集装箱、装卸平台与钢制龙门架。' },
    trench_network: { floor: speckled('#6a5236', ['#7c6242', '#54402a', '#8a7050', '#43321f'], 2800), wall: planks(['#7a5a36', '#664a2c', '#85633c', '#58401f']), ceiling: planks(['#4a3620', '#3e2d1a', '#553f26']), deck: planks(['#8a6840', '#765736']), cover: [bags(['#b8a574', '#a8946a', '#c6b484'])], ramp: planks(['#8a6840', '#765736']), perimeter: speckled('#5a452e', ['#6c5438', '#483722', '#2e2416'], 2200),
      trim: 0x3a2c1c, glow: 0xffc070, skyline: 'trees', shades: [0x33402a, 0x2a3522, 0x3f4a30], sky: 0x8a8f90, zen: 0x4c5660, light: day(.95, .8, 0xffe8c8, 0x8a7050, .8, 0xffe0b0), music: 'march', snd: { rumble: .12 }, desc: 'Trench Network: roofed timber trenches, sandbags and lamplight.', zh: 'Trench Network：带顶木制战壕、沙袋与灯光。' },
    highland_ridge: { floor: speckled('#5f8a3c', ['#71a048', '#4c7330', '#86b455', '#6a5a38'], 2600), wall: blocks(96, 48, '#4a4a42', ['#8a8a7e', '#76766c', '#9a988a', '#6a6e5c'], 3), deck: planks(['#8a6338', '#74522e', '#9a7040']), cover: [blocks(48, 48, '#3c4034', ['#7c8070', '#8c8e7c', '#5c7040'], 3), planks(['#8a6338', '#74522e'])], ramp: speckled('#7a6844', ['#8c7a52', '#645436', '#5f8a3c'], 2000),
      trim: 0x4a4638, glow: 0xffd27a, skyline: 'peaks', shades: [0x5c7a5a, 0x4c6a4e, 0x6f8a70], cap: 0xe8f0e8, trees: true, sky: 0xbfe0f0, zen: 0x3a82c4, light: day(.65, .75, 0xe0f0ff, 0x7a9060, 1.2, 0xfff0d0), fx: ['pollen'], music: 'frontier', snd: { wind: .18 }, desc: 'Highland Ridge: green hills, grey crags and timber platforms under an open sky.', zh: 'Highland Ridge：青翠山丘、灰色岩壁与开阔天空下的木制平台。' },
    scrapyard: { floor: speckled('#7a6248', ['#8e7456', '#5e4a36', '#4a4a4c', '#9a6a3a'], 3000), wall: ribs('#8a5a3a'), perimeter: ribs('#6a5448'), deck: paint.tread, cover: [ribs('#b0402e'), ribs('#2c6a8a'), ribs('#c8982a'), ribs('#4a7a4a'), ribs('#77737a'), ribs('#9a5a2c')], ramp: plates('#7a6a5a', '#4a3e34', 'rgba(255,230,200,.2)', 64),
      trim: 0x4a342a, glow: 0xffa040, skyline: 'junk', shades: [0x7a4a30, 0x4a5a66, 0x8a7a3a, 0x5a5258], sky: 0xe6b478, zen: 0x7a6a8a, light: day(.65, .65, 0xffe4c0, 0x8a6a50, 1.15, 0xffd098), fx: ['dust'], music: 'industry', snd: { wind: .14, hum: [55, .02] }, desc: 'Scrapyard: stacked rusty containers and scrap heaps under a dusty sky.', zh: 'Scrapyard：尘土天空下层层叠起的锈蚀集装箱与废料堆。' },
    colosseum: { floor: speckled('#d8b878', ['#e6c98c', '#c4a262', '#b89456', '#efd8a4'], 2600), wall: blocks(64, 32, '#8a6a44', ['#e0c492', '#d2b27e', '#ecd4a6', '#c8a870']), deck: blocks(64, 64, '#9a8a6a', ['#f0e4c8', '#e4d6b4', '#f8eeda']), cover: [blocks(48, 32, '#6a4a30', ['#c89058', '#b87e48'])], pillar: ribs('#ded4c0'),
      trim: 0xa8844c, glow: 0xffb050, banner: ['#a8202a', '#ffd23a'], crown: 'merlons', skyline: 'columns', shades: [0xd8c098, 0xc4aa80, 0xe6d2ac], sky: 0xa8d8f8, zen: 0x2a74d0, light: day(.62, .7, 0xfff0d8, 0xb89868, 1.25, 0xffe8bc), fx: ['dustgold'], music: 'arena', snd: { wind: .1 }, desc: 'Colosseum: a sandstone arena with raised terraces, red banners and open routes beneath the stands.', zh: 'Colosseum：砂岩竞技场，高台看台、红色旗帜，看台下通道开阔。' },
    nexus: { floor: plates('#34405c', '#1a2238', 'rgba(120,220,255,.35)', 64), wall: plates('#c4d0e4', '#7e8cac', 'rgba(255,255,255,.6)'), perimeter: plates('#2a3454', '#141a30', 'rgba(110,200,255,.3)'), deck: plates('#8a9cc0', '#4c5a80', 'rgba(210,245,255,.5)', 64), cover: [plates('#5a4a9a', '#322860', 'rgba(220,200,255,.4)', 64), plates('#2a7a9a', '#164a60', 'rgba(190,255,255,.4)', 64)], ramp: plates('#7c90b8', '#44547a', 'rgba(210,245,255,.4)', 64),
      trim: 0x141c34, glow: 0x55e8ff, strip: true, skyline: 'spires', shades: [0x1c2648, 0x262050, 0x14305a], sky: 0x1a2250, zen: 0x05071a, light: day(.85, .85, 0xd0e4ff, 0x6a6ab0, .95, 0xdce8ff), fx: ['stardust'], music: 'neon', snd: { hum: [72, .035] }, desc: 'Nexus: a night-time reactor facility with an elevated ring, skybridges and glowing blue lines.', zh: 'Nexus：夜间反应堆设施，高架环道、空中桥梁与蓝色光带。' },
    downtown: { floor: speckled('#3e424c', ['#4c515c', '#30333c', '#5a5e68'], 2200, 128), wall: [blocks(32, 16, '#33211e', ['#a8523e', '#94473a'], 1), blocks(64, 64, '#22303c', ['#5a8aa8', '#6c9cb8', '#4a7894'], 5), blocks(96, 48, '#6a6258', ['#d8ccb4', '#c8bca4']), blocks(64, 64, '#25342c', ['#4a8a6c', '#589a7a'], 5)], deck: speckled('#8c9098', ['#9ca0a8', '#767a84'], 1400, 128), cover: [ribs('#c8382e'), ribs('#e0b02a'), ribs('#2a64b0')], ramp: speckled('#80848e', ['#90949e', '#6a6e78'], 1200),
      trim: 0x2c2e38, glow: 0xffd27a, strip: true, skyline: 'city', shades: [0x2a3150, 0x3a2c4c, 0x24324a], sky: 0xe89a7a, zen: 0x2c3a78, light: day(.7, .72, 0xffdcc8, 0x6a6a90, 1.05, 0xffc89a), music: 'groove', snd: { city: .14 }, desc: 'Downtown: evening city blocks with open streets, walk-through buildings, rooftop routes and bridges.', zh: 'Downtown：傍晚城区，开阔街道、可穿行的楼房、屋顶路线与桥梁。' },
    warfield: { floor: speckled('#6e6040', ['#827250', '#544830', '#5a6a38', '#3e3422'], 3000), wall: speckled('#6a5c40', ['#7c6c4c', '#524630', '#8a7a58'], 2400), perimeter: speckled('#55482f', ['#665738', '#403620'], 2000), deck: planks(['#7a5c38', '#684d2e', '#886842']), cover: [bags(['#aa9a6c', '#9a8a60', '#b8a878']), blocks(64, 48, '#33362e', ['#6c705e', '#7a7e6a'])], ramp: planks(['#7a5c38', '#684d2e']),
      trim: 0x3c3422, glow: 0xffb060, banner: ['#4a5a2c', '#e8dca0'], skyline: 'trees', shades: [0x3c4228, 0x32381f, 0x4a4a2e], sky: 0xa8a898, zen: 0x5a6068, light: day(.75, .75, 0xe8e4d0, 0x7a6a48, .95, 0xf4e4c0), fx: ['ash'], music: 'march', snd: { wind: .14, rumble: .1 }, desc: 'Warfield: muddy trenches, sandbagged bunkers, raised ridges, watchtowers and cross-routes.', zh: 'Warfield：泥泞战壕、沙袋掩体、高地、瞭望塔与交叉路线。' },
    fortress: { floor: blocks(64, 64, '#262830', ['#6a6c76', '#5c5e68', '#767884'], 3), wall: blocks(64, 32, '#1e1e26', ['#6e6a72', '#5e5a64', '#7c7882']), perimeter: blocks(96, 48, '#141419', ['#4a4852', '#3e3c46', '#54525c']), deck: plates('#58545c', '#2c2a32', 'rgba(255,220,200,.2)', 64), cover: [planks(['#6a482c', '#58391f']), plates('#6a5c54', '#362e2a', 'rgba(255,210,180,.25)', 64)], ramp: blocks(32, 32, '#222228', ['#68646c', '#76727a']),
      trim: 0x2a2830, glow: 0xff8a3a, banner: ['#8a1620', '#f0c040'], crown: 'merlons', skyline: 'peaks', shades: [0x41435a, 0x34364a, 0x50526a], sky: 0x8a86a8, zen: 0x2a2848, light: day(.8, .8, 0xd8d4f0, 0x6a5a70, 1.0, 0xffd8c0), fx: ['ash'], music: 'march', snd: { wind: .2 }, desc: 'Fortress: a dark stone stronghold with a high keep, open ravines, lower bridges and bastion routes.', zh: 'Fortress：暗色石堡，高耸主楼、开阔深谷、低层桥梁与棱堡路线。' },
    legion: { floor: blocks(64, 64, '#a89a84', ['#e6dccb', '#d8ccb8', '#f0e8da', '#cfc2ac']), wall: blocks(96, 48, '#9a7e5c', ['#eadcc0', '#dccaa8', '#f4e8d0']), perimeter: blocks(96, 48, '#7a5c3c', ['#c8a878', '#b89668', '#d6b888']), deck: blocks(64, 64, '#8a6a48', ['#c87850', '#b86a44', '#d4885c']), cover: [blocks(48, 32, '#8a7a68', ['#f6f0e4', '#e6dccc'])], pillar: ribs('#e8e0d0'), ramp: blocks(32, 32, '#9a8468', ['#e0d0b4', '#d0bea0']),
      trim: 0xc89a3a, glow: 0xffc050, banner: ['#9a1a24', '#ffd23a'], skyline: 'columns', shades: [0xe8d4b0, 0xd4bc94, 0xf2e2c4], trees: true, sky: 0xf6c890, zen: 0x4a6ab8, light: day(.65, .7, 0xfff0e0, 0xb89870, 1.2, 0xffd8a0), fx: ['dustgold'], music: 'march', snd: { wind: .1 }, desc: 'Legion: sunlit Roman ruins with a central rotunda, colonnades, rooftop flanks and open ground routes.', zh: 'Legion：阳光下的罗马遗迹，中央圆厅、柱廊、屋顶侧翼与开阔地面路线。' },
  };
  // the 3v3 pack, the six map concepts and the small map pack (grid-pack.js and the V1 grids): each borrows a look and changes what
  // makes the place. No `desc` of their own: they keep the descriptions they were built with.
  const like = (base, o) => Object.assign({}, THEMES[base], { desc: null, banner: null, crown: null, strip: false, trees: false, cap: null, fx: [] }, o);
  const white = plates('#dfe6ee', '#9aa8bc', 'rgba(255,255,255,.7)'), dark = plates('#404a56', '#1c222a', 'rgba(130,255,190,.4)', 64), ice = speckled('#bfe2f4', ['#d8f0fc', '#9ccbe6', '#eefaff'], 1600, 128),
    iceWall = blocks(96, 48, '#86b4d0', ['#a8d6ee', '#98cae6', '#bce2f6'], 2), sand = speckled('#d2a868', ['#e0bc7e', '#bc9254', '#ecd096'], 2600), adobe = blocks(64, 32, '#7a5030', ['#c8905c', '#b87e4c', '#d6a06c']),
    moss = blocks(64, 48, '#33402c', ['#7e8470', '#5c7444', '#8e917e', '#6a7a58'], 3), concrete = speckled('#8b8f94', ['#9a9ea4', '#787c82'], 1600, 128), water = speckled('#3f6f86', ['#52869e', '#335c72', '#78a8bc'], 1400),
    lawn = speckled('#6c9444', ['#80aa54', '#587c36', '#96bc66'], 2400), redWood = planks(['#9a3a2c', '#86322a', '#a84634']), tileW = blocks(32, 16, '#8a9096', ['#e8ecee', '#dde2e6'], 1);
  const noon = day(.7, .75, 0xe8f4ff, 0x8aa0b0, 1.15, 0xfff4e0), dusk = day(.65, .68, 0xffd8c0, 0x806078, 1.1, 0xffc090), night = day(.85, .85, 0xd0e0ff, 0x6a6aa8, .95, 0xdce6ff), indoors = day(.9, .8, 0xf4f0ea, 0x807870, .75, 0xfff0e0), cold = day(.7, .8, 0xdcf0ff, 0x9ab4cc, 1.1, 0xeef8ff);
  const snowy = { sky: 0xbcdcf4, zen: 0x3a76bc, light: cold, skyline: 'peaks', shades: [0x8098b4, 0x6a82a0, 0x98aec8], cap: 0xf6fbff, fx: ['snowsoft'], music: 'frost' };
  const spacey = { sky: 0x0e1234, zen: 0x02030c, light: night, skyline: 'spires', fx: ['stardust'], music: 'drift', strip: true };
  Object.assign(THEMES, {
    v3_skydock: like('fresh_grid', { floor: white, wall: plates('#6a8ab4', '#3c5880', 'rgba(255,255,255,.4)'), skyline: 'spires', shades: [0xa8bcd8, 0x8aa4c8, 0xc4d4ea], sky: 0xaed8f8, zen: 0x2a6cc4, music: 'drift' }),
    v3_observatory: like('nexus', Object.assign({}, spacey, { floor: blocks(64, 64, '#1c1e30', ['#4a4c6a', '#40425c']), wall: blocks(64, 32, '#2a2438', ['#8a80a4', '#7a7094']), trim: 0xc8a030, glow: 0xffd870, shades: [0x1c1c40, 0x2a2050, 0x181830] })),
    v3_cliffside: like('highland_ridge', { floor: speckled('#9a8468', ['#ae987a', '#82705a'], 2400), wall: blocks(96, 48, '#4a3c2c', ['#a08868', '#8c765a', '#b29a78'], 3), skyline: 'peaks', shades: [0x8a6a4e, 0x74583f, 0x9c7c5c], sky: 0xc4e2f4 }),
    v3_orbital: like('nexus', spacey),
    v3_canal: like('downtown', { floor: blocks(64, 64, '#4a4440', ['#9a928a', '#8a827a']), wall: blocks(32, 16, '#3a221c', ['#a85a44', '#944c3a', '#b4664e'], 1), deck: planks(['#8a6840', '#765736']), cover: [water, planks(['#8a6840', '#6a4a2a'])], sky: 0xbcd8e8, zen: 0x4a7cb0, light: noon, strip: false }),
    v3_tundra: like('citadel', Object.assign({}, snowy, { floor: speckled('#e4eef6', ['#ffffff', '#ccdce8'], 1800), wall: planks(['#6a4a34', '#58402c']), cover: [ribs('#b4402e'), ribs('#3a6a9a')], trim: 0xf4f8ff, trees: true })),
    v3_harbor: like('rail_yard', { floor: planks(['#7a6048', '#6a523c', '#866a50']), wall: ribs('#4a6a82'), skyline: 'junk', shades: [0x3a6078, 0x8a4a34, 0x56707e], sky: 0xa8d0e4, zen: 0x3a6ca0, light: noon, music: 'tropic' }),
    v3_citadel: like('citadel', { crown: 'merlons', banner: ['#8a1a22', '#ffd23a'], skyline: 'peaks', shades: THEMES.citadel.shades, sky: 0xf0b888, zen: 0x4a4a94, light: dusk }),
    v3_skybridge: like('fresh_grid', { floor: concrete, wall: white, deck: plates('#c46a2a', '#7a3e18', 'rgba(255,220,180,.4)', 64), cover: [ribs('#2a8a9a'), ribs('#e0a02a')], skyline: 'city', sky: 0xf4b890, zen: 0x5a6ab8, light: dusk }),
    v3_vertex: like('downtown', { floor: plates('#4a4262', '#2a2440', 'rgba(220,200,255,.3)', 64), wall: [plates('#e05a7a', '#983650', 'rgba(255,220,230,.4)'), plates('#38b4c8', '#1c7484', 'rgba(220,255,255,.4)'), plates('#f0b030', '#a87414', 'rgba(255,240,200,.4)'), white], glow: 0xff7ad0, strip: true, skyline: 'spires', shades: [0x5a2a6a, 0x2a4a7a, 0x7a2a5a], sky: 0x6a3a8a, zen: 0x180c38, light: night, music: 'neon' }),
    v3_trainyard: like('rail_yard', { sky: 0x9ab8cc, zen: 0x4a6488, light: noon, shades: [0x4a4652, 0x5c4a44, 0x3a4452] }),
    v3_ruins: like('highland_ridge', { floor: lawn, wall: moss, deck: moss, cover: [moss, blocks(48, 48, '#4a4434', ['#b0a484', '#9c9072'])], ramp: moss, trees: true, music: 'jungle' }),
    v3_factory: like('rail_yard', { floor: plates('#55504c', '#2c2826', 'rgba(255,210,160,.22)', 64), wall: ribs('#7a6a5c'), cover: [paint.crate, ribs('#c8862a')], deck: paint.tread, glow: 0xff8a2a, strip: true, sky: 0xb4785a, zen: 0x3a2c40, light: dusk, music: 'forge' }),
    v3_depot: like('colosseum', { floor: sand, wall: adobe, deck: planks(['#9a7444', '#86623a']), cover: [ribs('#8a7a42'), planks(['#9a7444', '#86623a']), ribs('#a8522e')], skyline: 'peaks', shades: [0xc4784a, 0xa8603a, 0xd89060], sky: 0xbadcf4, zen: 0x3a7ac8, music: 'frontier' }),
    v3_datacenter: like('nexus', { floor: dark, wall: plates('#67737f', '#303a46', 'rgba(150,255,210,.4)', 64), cover: [dark, plates('#1c4a3a', '#0c241c', 'rgba(120,255,180,.4)', 32)], glow: 0x3aff9a, strip: true, shades: [0x0e2a22, 0x14202c, 0x0a1c18], sky: 0x12302a, zen: 0x040e0c, light: day(1.25, .95, 0xd4ffe8, 0x5a8070, .9, 0xe4fff2), music: 'neon' }),
    v3_overgrowth: like('highland_ridge', { floor: lawn, wall: moss, cover: [moss, speckled('#4c7a34', ['#5c9440', '#38602a', '#78ac50'], 2600)], skyline: 'trees', shades: [0x3a6a2c, 0x2c5422, 0x4c8038], trees: true, sky: 0xbce4c8, zen: 0x3a8098, fx: ['pollen'], music: 'jungle' }),
    v3_market: like('downtown', { floor: blocks(32, 32, '#2c2622', ['#8a7a6a', '#7a6c5e'], 2), cover: [planks(['#8a5c34', '#765030']), ribs('#c8382e'), ribs('#2a9a6a'), ribs('#e0a02a')], banner: ['#c8382e', '#ffe08a'], music: 'groove' }),
    v3_garden: like('highland_ridge', { floor: lawn, wall: white, perimeter: blocks(64, 32, '#7a766c', ['#d8d4c8', '#c8c4b8']), deck: redWood, ramp: redWood, cover: [blocks(48, 48, '#4a4a44', ['#a4a49a', '#92928a']), redWood], skyline: 'trees', shades: [0xe890b0, 0xd87a9c, 0xf4a8c4], trees: true, sky: 0xd4ecf8, zen: 0x5a98d0, music: 'tropic' }),
    v3_biolab: like('nexus', { floor: tileW, wall: white, perimeter: plates('#8ab4b8', '#4a787c', 'rgba(255,255,255,.4)'), cover: [plates('#4ac88a', '#247a52', 'rgba(220,255,230,.5)', 64), white], deck: paint.tread, glow: 0x6aff9a, strip: true, sky: 0xb8e4dc, zen: 0x2c7a80, light: day(.7, .7, 0xe4fff8, 0x80a8a0, 1.0, 0xffffff), music: 'drift' }),
    v3_temple: like('colosseum', { floor: blocks(64, 64, '#6a5a3a', ['#c4ac78', '#b49c68']), wall: moss, perimeter: blocks(96, 48, '#4a3c24', ['#b8985c', '#a8884e']), cover: [moss, blocks(48, 48, '#6a4a24', ['#d8a850', '#c49440'])], trim: 0xd8a030, banner: ['#1c6a4a', '#ffd23a'], skyline: 'trees', shades: [0x3a6a2c, 0x2c5422, 0x4c8038], sky: 0xf0d4a0, zen: 0x4a88b8, music: 'jungle' }),
    v3_icecavern: like('citadel', Object.assign({}, snowy, { floor: ice, wall: iceWall, deck: iceWall, cover: [iceWall, blocks(48, 48, '#3a4a5c', ['#7a92a8', '#6a8298'])], ramp: ice, trim: 0xd8f4ff, glow: 0x8ae8ff, strip: true, sky: 0x6a9ac4, zen: 0x142c4c })),
    v3_warehouse: like('scrapyard', { floor: concrete, wall: blocks(32, 16, '#33211e', ['#9a5442', '#884a3a'], 1), cover: [planks(['#a87c48', '#946c3e']), planks(['#8a6438', '#785630']), ribs('#2a64b0')], skyline: 'city', shades: [0x4a4a5c, 0x5c4a4a, 0x3a4658], sky: 0xaec4d8, zen: 0x44649c, light: noon }),
    v3_sublevel: like('nexus', { floor: speckled('#55585c', ['#64676c', '#44474c'], 1600, 128), wall: concrete, perimeter: speckled('#3c3e44', ['#4a4c54', '#2e3036'], 1400, 128), cover: [paint.crate, concrete], glow: 0xffb040, strip: true, shades: [0x1c1c22, 0x26221c, 0x16181e], sky: 0x1c1c24, zen: 0x08080c, light: indoors, fx: ['dust'], music: 'dread' }),
    v3_metro: like('downtown', { floor: blocks(64, 64, '#2a2c32', ['#767a84', '#6a6e78']), wall: tileW, perimeter: blocks(32, 16, '#123028', ['#2c7a66', '#26685a'], 1), cover: [ribs('#c8382e'), ribs('#9aa0ac')], deck: paint.tread, glow: 0xfff0c0, sky: 0x2a2c3a, zen: 0x0a0c14, light: indoors }),
    dockyard: like('rail_yard', { floor: concrete, wall: ribs('#7a3a34'), perimeter: ribs('#4a5a6c'), cover: [ribs('#b0402e'), ribs('#2c5f9a'), ribs('#c8862a'), ribs('#3c7a52')], skyline: 'junk', shades: [0x8a3a2c, 0x2c4a6a, 0x6a5a4a], sky: 0xf09a70, zen: 0x4a3c80, light: dusk, special: (mid, size, top) => top > 10 && Math.abs(mid.x) < 10 && Math.abs(mid.z) < 15 ? ribs('#d0342a') : null }),
    summit: like('citadel', Object.assign({}, snowy, { floor: speckled('#e4eef6', ['#ffffff', '#ccdce8'], 1800), wall: plates('#6a7484', '#404a58', 'rgba(255,255,255,.3)'), deck: paint.tread, cover: [ribs('#c8642a'), blocks(64, 48, '#3a3e48', ['#8a909c', '#7a808c'])], trim: 0xf4f8ff, glow: 0xffc870, strip: true })),
    neon_core: like('nexus', { floor: plates('#2a2440', '#120e22', 'rgba(255,100,220,.35)', 64), wall: plates('#4a3a6a', '#241a3c', 'rgba(120,230,255,.35)'), cover: [plates('#b0287a', '#601440', 'rgba(255,200,230,.5)', 64), plates('#1c8ab0', '#0c4860', 'rgba(200,250,255,.5)', 64)], glow: 0xff3ac0, strip: true, skyline: 'city', shades: [0x1c1438, 0x2a1440, 0x141c38], sky: 0x4a1c5c, zen: 0x0c0620, light: night, fx: ['neon'], music: 'neon' }),
    ruins: like('highland_ridge', { floor: blocks(64, 64, '#4a5038', ['#a4a088', '#8c906c', '#b0aa90'], 3), wall: moss, perimeter: moss, deck: moss, ramp: moss, cover: [moss, blocks(48, 48, '#4a4434', ['#b0a484', '#9c9072'])], banner: ['#9a2028', '#ffd23a'], skyline: 'trees', shades: [0x3a6a2c, 0x2c5422, 0x4c8038], trees: true, sky: 0xc4e4f4, zen: 0x3a7cc0, fx: ['pollen'], music: 'jungle' }),
    orbital: like('nexus', Object.assign({}, spacey, { floor: white, wall: plates('#c4ccd8', '#7c8698', 'rgba(255,255,255,.6)'), cover: [plates('#c8382e', '#701c18', 'rgba(255,220,210,.4)', 64), dark], glow: 0xff5a4a })),
    wasteland: like('colosseum', { floor: sand, wall: adobe, perimeter: blocks(96, 64, '#5a3420', ['#b46c40', '#9c5a34', '#c47c4c'], 3), cover: [ribs('#8a6a4a'), planks(['#9a7444', '#86623a']), blocks(64, 48, '#5a3420', ['#b46c40', '#9c5a34'], 3)], deck: planks(['#9a7444', '#86623a']), banner: ['#b0302a', '#f4e4c0'], skyline: 'peaks', shades: [0xc4704a, 0xa4583a, 0xd88c60], sky: 0xc4e0f4, zen: 0x3a74c0, fx: ['dust'], music: 'frontier', special: (mid, size, top) => top > 10.5 && size.x * size.z > 20 ? speckled('#b4643c', ['#c87a4c', '#9a5030', '#d8946a'], 2200) : null }),
    zen_garden: like('highland_ridge', { floor: speckled('#c8c0a8', ['#d8d2bc', '#b4ac94', '#6c9444'], 2200), wall: white, perimeter: planks(['#5a3c28', '#4c3220']), deck: redWood, ramp: redWood, cover: [blocks(48, 48, '#4a4a44', ['#a4a49a', '#92928a']), redWood], banner: ['#c85a7a', '#ffffff'], skyline: 'trees', shades: [0xe890b0, 0xd87a9c, 0xf4a8c4], trees: true, sky: 0xf4d4d8, zen: 0x6a90c8, light: noon, music: 'tropic' }),
    shipbreak: like('rail_yard', { floor: plates('#5c5450', '#322c2a', 'rgba(255,210,180,.2)', 64), wall: ribs('#8a4a30'), cover: [ribs('#b0402e'), ribs('#2c5f9a'), ribs('#c8862a')], skyline: 'junk', shades: [0x7a3c28, 0x3a4a5a, 0x5c4c44], sky: 0xe88a6a, zen: 0x3c3878, light: dusk }),
    reactor: like('nexus', { floor: plates('#2c3644', '#141a24', 'rgba(110,220,255,.3)', 64), wall: plates('#8a96a8', '#4a5668', 'rgba(220,240,255,.4)'), cover: [paint.crate, plates('#2a6a9a', '#14344c', 'rgba(190,240,255,.5)', 64)], glow: 0x40c8ff, strip: true, shades: [0x14243c, 0x1c2c44, 0x0e1c30], sky: 0x101c30, zen: 0x040810, light: night, music: 'neon' }),
  });
  // The thing each sheet's picture is remembered by. All of it is paint on what is already there, hung well overhead, flat on
  // the ground, or outside the walls: nothing a player could walk into or hide behind.
  const extraMesh = (G, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.mapGlow = m.userData.themeDecor = true; G.add(m); return m; };
  const flatGlow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
  const planet = (d, x, y, z, rad) => {
    const map = cut(512, 256, g => { const r = seeded(97); g.fillStyle = '#1c5fb4'; g.fillRect(0, 0, 512, 256);
      for (const [n, color, w, h] of [[46, '#3f8a46', 46, 30], [30, '#b49a62', 24, 16], [70, 'rgba(255,255,255,.55)', 60, 9]]) { g.fillStyle = color; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(r() * 512, 28 + r() * 200, 6 + r() * w, 3 + r() * h, r() - .5, 0, 7); g.fill(); } }
      g.fillStyle = '#eef6ff'; g.fillRect(0, 0, 512, 16); g.fillRect(0, 240, 512, 16); });
    extraMesh(d.G, new THREE.SphereGeometry(rad, 28, 18), new THREE.MeshBasicMaterial({ map, fog: false }), x, y, z).rotation.set(.35, 2.2, .2);
    extraMesh(d.G, new THREE.SphereGeometry(rad * 1.07, 28, 18), new THREE.MeshBasicMaterial({ color: 0x6ab4ff, transparent: true, opacity: .2, side: THREE.BackSide, fog: false, depthWrite: false }), x, y, z);
  };
  // glowing hoops hugging a round column or a square block
  const hoops = (d, rad, heights, color) => { for (const y of heights) extraMesh(d.G, new THREE.TorusGeometry(rad, .14, 8, 40), flatGlow(color), 0, y, 0).rotation.x = Math.PI / 2; };
  const belts = (d, half, heights, color) => { for (const y of heights) for (const s of [-1, 1]) { d.lamp(0, y, s * (half + .04), half * 2, .22, .06, color); d.lamp(s * (half + .04), y, 0, .06, .22, half * 2, color); } };
  const pool = (d, x, y, z, w, h, color, opacity = .85) => flat(extraMesh(d.G, new THREE.CircleGeometry(1, 28), flatGlow(color, opacity), x, y, z)).scale.set(w / 2, h / 2, 1);
  const sea = (d, y, color) => extraMesh(d.G, new THREE.PlaneGeometry(1600, 1600), new THREE.MeshPhongMaterial({ color, shininess: 90, specular: 0x88bbcc }), 0, y, 0).rotation.x = -Math.PI / 2;
  const flat = m => { m.rotation.x = -Math.PI / 2; return m; };
  const LANDMARKS = {
    orbital: d => { planet(d, d.hx + 62, 44, -d.hz * .5, 30); hoops(d, 4.25, [3.2, 5.4, 7.6, 9.8, 11.8], 0xff4a3a);
      for (const rad of [7, 11]) flat(extraMesh(d.G, new THREE.RingGeometry(rad, rad + .35, 48), flatGlow(0xff5a4a, .8), 0, .025, 0)); },
    v3_orbital: d => { planet(d, -d.hx - 60, 40, d.hz * .4, 28); },
    v3_observatory: d => { planet(d, d.hx * .4, 70, -d.hz - 62, 17); },
    reactor: d => { belts(d, 6, [1.2, 3.4, 5.6, 7.8, 10, 12.2], 0x40d4ff); d.lamp(0, 13.4, 0, 7, .6, 7, 0x8ae8ff); d.lamp(0, 19, 0, 2.2, 11, 2.2, 0x40c8ff);
      for (const y of [16, 20, 24]) extraMesh(d.G, new THREE.TorusGeometry(4.6, .22, 8, 40), flatGlow(0x6ae0ff), 0, y, 0).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) for (const rad of [9.5]) { d.lamp(s * rad, .03, 0, .3, .04, rad * 2, 0xf0c020); d.lamp(0, .03, s * rad, rad * 2, .04, .3, 0xf0c020); } },
    dockyard: d => { d.box(0, 14.6, 7, 4, 2.4, 3, 0xc8382e); d.box(0, 20, 7, .7, 8, .7, 0xc8382e); d.box(-7, 23.6, 7, 28, .8, .8, 0xc8382e); d.box(-19, 19.6, 7, .16, 7.4, .16, 0x222222); d.lamp(0, 24.4, 7, .6, .6, .6, 0xff3a2a);
      sea(d, -1.6, 0x2c6a82); },
    summit: d => { for (const s of [-1, 1]) { d.lamp(-37 * s, 12.5, 66 * s, .8, .8, .8, 0xff3a2a); for (const y of [6, 8.5, 11]) d.box(-37 * s, y, 66 * s, 5, .18, .18, 0xc8382e); }
      const dome = extraMesh(d.G, new THREE.SphereGeometry(13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xdfe8f2, flatShading: true }), d.hx + 22, -1, 0); d.box(d.hx + 22, -8, 0, 24, 14, 24, 0x6a7484); d.box(d.hx + 12, 9, 0, 10, 1.2, 1.2, 0x39414e); },
    ruins: d => { // a waterfall down a cliff behind each end of the temple
      for (const s of [-1, 1]) { const z = s * (d.hz + 17); d.box(0, 9, z + s * 4, 38, 30, 7, 0x6c705a); for (const x of [-15, -8, 9, 16]) d.box(x, 25, z + s * 3, 6, 5 + Math.abs(x) % 4, 6, 0x4c6a34);
        const fall = extraMesh(d.G, new THREE.PlaneGeometry(9, 30), flatGlow(0x8ad4f4, .85), 0, 9, z + s * .35); for (const x of [-3, -.6, 2.2]) d.lamp(x, 9, z + s * .2, .5, 29, .05, 0xe8f8ff); d.lamp(0, -2, z - s * 2, 14, 1.2, 4, 0xd8f0fc); } },
    neon_core: d => { const signs = [['NEON', '#ff3ac0'], ['CORE', '#3ae0ff'], ['24H', '#ffd23a'], ['ARENA', '#8a6aff']];
      signs.forEach(([word, color], i) => { const mat = new THREE.MeshBasicMaterial({ transparent: true, map: cut(256, 112, g => { g.fillStyle = 'rgba(8,4,20,.9)'; g.fillRect(0, 0, 256, 112); g.strokeStyle = color; g.lineWidth = 7; g.strokeRect(6, 6, 244, 100); g.fillStyle = color; g.font = 'bold 62px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, 128, 60); }) });
        const side = i % 2 ? 1 : -1, end = i < 2 ? 1 : -1; d.sheet(mat, 16, 7, side * (d.hx + 7), 15, end * d.hz * .45, 0, -side * Math.PI / 2); });
      for (const s of [-1, 1]) for (const x of [-22, 22]) d.lamp(x, 19, s * (d.hz + 9), .5, 18, .5, x * s > 0 ? 0xff3ac0 : 0x3ae0ff); },
    wasteland: d => { for (const s of [-1, 1]) { const x = 26 * s, z = -6 * s; for (const y of [12, 17, 22]) d.box(x, y, z, 5.4 - y / 6, .22, .22, 0xb0302a); d.box(x, 28, z, .35, 5, .35, 0xd8d8d8); d.lamp(x, 30.8, z, .7, .7, .7, 0xff3a2a); }
      // the great rock arch, far off beyond one side
      for (const s of [-1, 1]) { d.box(d.hx + 26, 10, s * 17, 11, 30, 9, 0xb4643c); d.box(d.hx + 26, 24, s * 12.5, 10, 8, 10, 0xc4744a); } d.box(d.hx + 26, 30, 0, 9, 7, 24, 0xb4643c); d.box(d.hx + 26, 34.5, 3, 7, 3, 12, 0xd0845a); },
    shipbreak: d => { // the wreck she is named for, beached off one side
      const x = d.hx + 17; d.box(x, 2, 0, 15, 14, 58, 0x7a3426); d.box(x, 9.6, 0, 16, 1.2, 60, 0x3c3438); d.box(x, 2, 35, 10, 14, 12, 0x6a2c20); d.box(x, 2, 44, 5, 14, 7, 0x5c261c);
      d.box(x + 1, 14.5, -18, 11, 9, 14, 0xd8d0c4); d.box(x + 1, 20.4, -18, 13, 1.2, 16, 0x3c3438); for (const z of [-22, -18, -14]) d.lamp(x - 4.56, 15.6, z, .1, 1.6, 2.4, 0x8ac8e0);
      d.box(x + 1, 25, -21, 3.4, 8, 3.4, 0xb0302a); d.box(x + 1, 29.4, -21, 3.7, 1.2, 3.7, 0x222222); d.box(x, 18, 14, .8, 17, .8, 0x4a4440); d.box(x - 5, 25.6, 14, 11, .6, .6, 0x4a4440);
      for (const z of [-20, -6, 9, 23]) d.box(x - 7.6, 4, z, .2, 5.5, 3, 0x2a1c1a);
      sea(d, -1.6, 0x35586c); },
    zen_garden: d => { pool(d, 0, .068, 0, 21, 31, 0x2c7a8c, .9); const r = seeded(41);
      for (let i = 0; i < 16; i++) { const a = r() * 7, f = .45 + r() * .5; flat(extraMesh(d.G, new THREE.CircleGeometry(.5 + r() * .45, 10, 0, 5.6), flatGlow(i % 4 ? 0x4c9440 : 0xf4a0c0), Math.cos(a) * 10 * f, .075 + i * .0005, Math.sin(a) * 15 * f)); }
      for (const s of [-1, 1]) for (const z of [-30, -10, 10, 30]) { d.box(s * (d.hx - .2), 7.4, z, .1, 1.6, .1, 0x3a2418); d.lamp(s * (d.hx - .2), 6.2, z, 1, 1.2, 1, 0xff8a4a); }
      for (const s of [-1, 1]) { const z = s * (d.hz + 14); for (const x of [-7, 7]) d.box(x, 5, z, 1.5, 18, 1.5, 0xc0382a); d.box(0, 13.2, z, 20, 1.2, 2, 0xc0382a); d.box(0, 14.4, z, 23, .8, 2.4, 0x2a1c18); d.box(0, 10.6, z, 16, .8, 1, 0xc0382a); } },
    v3_canal: d => sea(d, -2.4, 0x3a7288),
    v3_harbor: d => sea(d, -1.6, 0x2c6a82),
  };

  const slopes = mesh => { const n = mesh.geometry.attributes.normal; if (!n) return false; const v = new THREE.Vector3(), m = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld); for (let i = 0; i < n.count; i += 3) { const y = Math.abs(v.fromBufferAttribute(n, i).applyMatrix3(m).normalize().y); if (y > .2 && y < .96) return true; } return false; };
  const worldWrap = mesh => {                                       // 4 m of texture per 4 m of world, on every face, however the part was made
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(); const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3();
    for (let i = 0; i + 2 < p.count; i += 3) {
      a.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(p, i + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(p, i + 2).applyMatrix4(mesh.matrixWorld);
      n.subVectors(b, a).cross(u.subVectors(c, a)); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
      [a, b, c].forEach((v, k) => { uv[(i + k) * 2] = (y >= x && y >= z ? v.x : x >= z ? v.z : v.x) / 4; uv[(i + k) * 2 + 1] = (y >= x && y >= z ? v.z : v.y) / 4; });
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.clearGroups(); mesh.geometry = g;
  };

  function dressMap(id) {
    const T = THEMES[id], G = MAP_GROUPS[id], bound = MAP_BOUNDS[id];
    if (!T || !G || !bound || G.userData.decorated) return;
    G.userData.decorated = true;
    const made = new Map(), skin = p => { if (!made.has(p)) made.set(p, lit(p, 211 + made.size * 13)); return made.get(p); };
    const hx = bound.halfX, hz = bound.halfZ, box3 = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(), edges = [], parts = [];
    G.updateMatrixWorld(true);
    G.traverse(m => { if (m.isMesh && !m.userData.themeDecor) parts.push(m); });
    for (const m of parts) {
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (mat && m.userData.mapMerged && !mat.isMeshBasicMaterial && !(mat.transparent && mat.opacity < .95)) {   // already baked into one piece (the map loaded at start-up): take it apart again, floor from walls
        const from = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, at = from.attributes.position, bins = { floor: [], wall: [] }, v = new THREE.Vector3();
        for (let i = 0; i + 2 < at.count; i += 3) { const tri = [0, 1, 2].map(k => v.fromBufferAttribute(at, i + k).applyMatrix4(m.matrixWorld).toArray()); (tri.every(q => q[1] <= .16) ? bins.floor : bins.wall).push(...tri.flat()); }
        for (const kind in bins) { if (!bins[kind].length) continue; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(bins[kind], 3)); geo.computeVertexNormals();
          const piece = new THREE.Mesh(geo); piece.receiveShadow = true; G.add(piece); piece.updateMatrixWorld(true); worldWrap(piece); piece.material = skin(T[kind]); }
        m.parent.remove(m); continue;
      }
      if (!mat || mat.isMeshBasicMaterial || (mat.transparent && mat.opacity < .95)) continue;                         // lamps, team pads, glass stay
      box3.setFromObject(m); box3.getSize(size); box3.getCenter(mid);
      const flat = Math.min(size.x, size.z), wide = Math.max(size.x, size.z), top = box3.max.y, low = box3.min.y;
      let kind = 'wall';
      if (top <= .16) kind = 'floor';
      else if (size.y < .12 && low > 1.5) kind = 'ceiling';
      else if (slopes(m)) kind = 'ramp';
      else if (size.y <= .35 && top <= .4 && flat <= 1) kind = 'rail';
      else if (size.y >= 3.4 && (Math.abs(mid.x) > hx * .86 || Math.abs(mid.z) > hz * .86)) kind = 'perimeter';
      else if (size.y <= .9 && low > 1.2) kind = flat <= 1.8 && wide >= 16 ? 'beam' : 'deck';
      else if (top <= 2.7 && size.x * size.z < 45) kind = 'cover';
      else if (wide <= 2.4 && size.y >= 2.4) kind = 'pillar';
      let look = T[kind] || { floor: T.floor, ceiling: T.deck, ramp: T.deck, rail: T.deck, perimeter: T.wall, beam: T.deck, deck: T.deck, cover: T.cover, pillar: T.wall, wall: T.wall }[kind];
      if (Array.isArray(look)) look = look[Math.abs(Math.round(mid.x * .37) * 7 + Math.round(mid.z * .29) * 3) % look.length];
      if (T.special) look = T.special(mid, size, top, low) || look;
      worldWrap(m); m.material = skin(look);
      if (kind === 'perimeter' || (kind === 'wall' && size.y >= 3)) edges.push({ kind, x: mid.x, z: mid.z, top, low, sx: size.x, sz: size.z, boxy: m.geometry.attributes.position.count <= 36 });
    }

    const { box, lamp, sheet, done } = kit(G), r = seeded(307 + id.length * 31);
    const banner = T.banner && new THREE.MeshLambertMaterial({ transparent: true, map: cut(128, 320, g => { const [cloth, mark] = T.banner; g.fillStyle = cloth; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 270); g.lineTo(64, 318); g.lineTo(0, 270); g.fill(); g.strokeStyle = mark; g.lineWidth = 7; g.stroke(); g.fillStyle = mark; g.beginPath(); g.moveTo(64, 70); g.lineTo(100, 120); g.lineTo(80, 118); g.lineTo(64, 190); g.lineTo(48, 118); g.lineTo(28, 120); g.closePath(); g.fill(); g.fillRect(34, 200, 60, 10); }) });
    let flags = 0, lamps = 0, caps = 0;
    for (const e of edges) {
      if (!e.boxy) continue;
      const alongX = e.sx >= e.sz, long = alongX ? e.sx : e.sz, thick = alongX ? e.sz : e.sx;
      if (thick > 3.2 || long < 2) continue;
      const nx = alongX ? 0 : -Math.sign(e.x) || 1, nz = alongX ? -Math.sign(e.z) || 1 : 0, face = thick / 2;
      if (caps++ < 500) box(e.x, e.top + .07, e.z, e.sx + .16, .16, e.sz + .16, T.trim);
      if (e.kind !== 'perimeter') continue;
      if (T.crown === 'merlons') for (let s = -long / 2 + .5; s <= long / 2 - .5; s += 1.8) box(e.x + (alongX ? s : 0), e.top + .5, e.z + (alongX ? 0 : s), alongX ? .9 : thick + .1, .7, alongX ? thick + .1 : .9, T.trim);
      if (T.strip) lamp(e.x + nx * (face + .04), 2.9, e.z + nz * (face + .04), alongX ? Math.max(.5, long - .4) : .05, .12, alongX ? .05 : Math.max(.5, long - .4), T.glow);
      if (banner && long >= 3 && flags++ % 3 === 0 && flags < 90) sheet(banner, 1.7, Math.min(4.2, e.top - 1), e.x + nx * (face + .05), Math.min(e.top - 2.4, 4.2), e.z + nz * (face + .05), 0, Math.atan2(nx, nz));
      else if (long >= 2.5 && lamps++ % 4 === 1 && lamps < 140) { box(e.x + nx * (face + .12), 3.3, e.z + nz * (face + .12), .3, .5, .3, T.trim); lamp(e.x + nx * (face + .22), 3.2, e.z + nz * (face + .22), .24, .32, .24, T.glow); }
    }

    // the skyline, all of it well outside the walls
    const ring = (n, gap, spread, fn) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * (Math.PI / n), far = gap + r() * spread; fn(Math.cos(a) * (hx + far) * 1.08, Math.sin(a) * (hz + far) * 1.08, i); } };
    const big = Math.max(hx, hz) > 40, shade = () => pick(r, T.shades);
    if (T.skyline === 'city') ring(big ? 46 : 30, 14, 26, (x, z) => {
      const w = 5 + r() * 8, h = 9 + r() * (big ? 30 : 16); box(x, h / 2 - 5, z, w, h + 10, w, shade()); box(x, h + .25, z, w + .4, .5, w + .4, T.trim);
      const k = Math.abs(x) / hx > Math.abs(z) / hz, fx = k ? -Math.sign(x) * (w / 2 + .05) : 0, fz = k ? 0 : -Math.sign(z) * (w / 2 + .05);
      for (let y = 5; y < h - 1; y += 2.6) for (let u = -w / 2 + 1; u < w / 2 - .7; u += 2) if (r() < .42) lamp(x + fx + (k ? 0 : u), y, z + fz + (k ? u : 0), k ? .05 : .9, 1.1, k ? .9 : .05, pick(r, [0xc8a85a, 0x6a90b8, 0xd8c080]));
    });
    const cone = (x, z, rad, h, color, y = -6) => { const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6 + (r() * 3 | 0)), new THREE.MeshPhongMaterial({ color, flatShading: true, shininess: 4 })); m.position.set(x, y + h / 2, z); m.rotation.y = r() * 3; m.userData.mapGlow = true; G.add(m); return m; };
    if (T.skyline === 'peaks') ring(big ? 26 : 20, 36, 34, (x, z) => { const h = 22 + r() * (big ? 40 : 24), rad = h * (.65 + r() * .35); cone(x, z, rad, h, shade()); if (T.cap) cone(x, z, rad * .36, h * .36, T.cap, -6 + h * .65); });
    const tree = (x, z, s) => { box(x, s * .8 - 3, z, s * .35, s * 1.6 + 6, s * .35, 0x4a3420); for (let k = 0; k < 3; k++) cone(x, z, s * (1.5 - k * .35), s * 1.7, shade(), s * (1.1 + k * .9)); };
    if (T.skyline === 'trees') ring(big ? 80 : 50, 7, 26, (x, z) => tree(x, z, 2 + r() * 2.4));
    if (T.trees) ring(big ? 34 : 20, 6, 10, (x, z) => tree(x, z, 1.8 + r() * 1.8));
    if (T.skyline === 'junk') { ring(big ? 44 : 28, 9, 20, (x, z) => { let y = -3; for (let k = 0, n = 2 + (r() * 5 | 0); k < n; k++) { const w = 4 + r() * 5, h = 2 + r() * 1.4, turned = r() < .5; box(x + (r() - .5) * 2, y + h / 2, z + (r() - .5) * 2, turned ? w : 2.6, h, turned ? 2.6 : w, shade()); y += h; } });
      ring(5, 30, 8, (x, z) => { const h = 24 + r() * 12; box(x, h / 2 - 4, z, 1.4, h + 8, 1.4, 0xd89a22); box(x + (x > 0 ? -7 : 7), h, z, 18, 1, 1, 0xd89a22); box(x + (x > 0 ? -14 : 14), h - 4, z, .2, 8, .2, 0x2a2a2a); }); }
    if (T.skyline === 'columns') { ring(big ? 52 : 34, 9, 4, (x, z, i) => { const h = i % 7 === 3 ? 7 + r() * 5 : 17 + r() * 3; box(x, h / 2 - 4, z, 2.2, h + 8, 2.2, shade()); box(x, h + .4, z, 3.2, .8, 3.2, T.trim); box(x, .6, z, 3, 1.2, 3, T.trim); if (i % 3 === 0 && h > 12) box(x, h + 1.8, z, 7, 1.8, 2.6, shade()); }); ring(16, 42, 22, (x, z) => cone(x, z, 22 + r() * 14, 16 + r() * 16, shade())); }
    if (T.skyline === 'spires') ring(big ? 40 : 24, 14, 30, (x, z) => { const h = 14 + r() * 34, w = 2.5 + r() * 4; box(x, h / 2 - 6, z, w, h + 12, w, shade()); box(x, h + 3, z, w * .35, 6, w * .35, shade()); lamp(x, h + 6.2, z, w * .4, .5, w * .4, T.glow); for (let y = 6; y < h; y += 7) lamp(x, y, z, w + .12, .18, w + .12, pick(r, [0x2a8ab8, 0x6a4ab8, 0x2a6a8a])); });
    if (LANDMARKS[id]) LANDMARKS[id]({ G, box, lamp, sheet, hx, hz });
    done();

    G._skyColor = T.sky; G.userData.relight = () => { const L = T.light; mapAmbient.intensity = L.amb; mapSkyFill.intensity = L.sky; mapSkyFill.color.setHex(L.skyCol); mapSkyFill.groundColor.setHex(L.ground); sun.intensity = L.sun; sun.color.setHex(L.sunCol); };
    const span = Math.max(hx, hz);
    _ap(id, { fog: [Math.max(45, span * 1.3), Math.max(170, span * 4)], zen: T.zen, gusty: .1, fx: T.fx || [], snd: T.snd || {} });
  }

  // dressed the first time each is played (a big map has thousands of parts), described from the start
  for (const id in THEMES) { if (THEMES[id].desc) MAP_DESCS[id] = THEMES[id].desc; if (typeof MUSIC_FOR_MAP !== 'undefined') MUSIC_FOR_MAP[id] = THEMES[id].music; }
  const baseActivate = activateMap;
  activateMap = function (name) { if (THEMES[name]) { try { dressMap(name); } catch (e) { console.warn('[decor]', name, e); } } return baseActivate.apply(this, arguments); };
  window.PVP_MAP_THEMES = THEMES;

  try { dressForge(); } catch (e) { console.warn('[decor] forge', e); }
  try { dressAlleys(); } catch (e) { console.warn('[decor] alleys', e); }
})();
