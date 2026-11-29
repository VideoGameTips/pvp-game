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

  try { dressForge(); } catch (e) { console.warn('[decor] forge', e); }
  try { dressAlleys(); } catch (e) { console.warn('[decor] alleys', e); }
})();
