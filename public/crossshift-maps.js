// ✳️ CROSSSHIFT v2 and CROSSSHIFT S2, off Andy's two map sheets: walled close-range arenas with a purple-edged platform over a lit
// underpass in the middle, catwalks out to side arches, a blue gate at one end and a red one at the other.
// v2 has four ramps off the platform, two-storey corner houses and long side stairs. S2 is the compact one, with two big yellow
// jump ramps that throw you high into the air.
//
// Frame: x runs across, z from spawn to spawn; +z is the blue end. Metres. Both teams get the same ground: v2 is written as one
// quarter and mirrored into the other three; S2 is mirrored too, except the ramps and stairs, which are turned half a circle
// (one jump ramp on each side).
(() => {
  'use strict';
  const KIT = window.PVP_CORE_KIT;
  if (!KIT || typeof registerRamp !== 'function') return;
  const { map, poly } = KIT;
  const DECK = 3, SKY = 14;
  const BLUE = 0x3a7cff, RED = 0xff4452, PURPLE = 0xb46cff, YELLOW = 0xf2b52c, ORANGE = 0xff9a2e, PINK = 0xffb4c4;

  const inPoly = (p, x, z) => { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside; } return inside; };

  // ── surfaces ── one canvas per kind, 4 m to a tile
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (g) draw(g, w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const tiles = (base, seam, light, cell) => { const t = canvas(256, 256, g => {
      g.fillStyle = base; g.fillRect(0, 0, 256, 256);
      for (let y = 0, row = 0; y < 256; y += cell, row++) for (let x = (row % 2) * -cell / 2; x < 256; x += cell) {
        g.fillStyle = (Math.abs(x * 7 + y * 13) % 5) < 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'; g.fillRect(x, y, cell, cell);
        g.strokeStyle = seam; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3);
        g.fillStyle = light; g.fillRect(x + 4, y + 4, cell - 8, 2);
      }
    }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshLambertMaterial({ map: t }); };
  const crate = (face, edge) => new THREE.MeshLambertMaterial({ map: canvas(128, 128, g => {
    g.fillStyle = face; g.fillRect(0, 0, 128, 128); g.strokeStyle = edge; g.lineWidth = 12; g.strokeRect(6, 6, 116, 116);
    g.lineWidth = 9; g.beginPath(); g.moveTo(14, 114); g.lineTo(114, 14); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.4)'; for (const [x, y] of [[12, 12], [116, 12], [12, 116], [116, 116]]) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  }) });
  const lit = (mat, hex, k) => { mat.emissive.setHex(hex); mat.emissiveIntensity = k; return mat; };
  let SURF = null;
  const surfaces = () => SURF || (SURF = {
    floor: tiles('#8b8ca4', '#6c6d86', 'rgba(255,255,255,.12)', 64),
    apron: tiles('#5b5d78', '#474862', 'rgba(255,255,255,.08)', 128),
    wall: tiles('#a3a5bc', '#74768f', 'rgba(255,255,255,.22)', 64),
    block: tiles('#b3b4c8', '#7d7f98', 'rgba(255,255,255,.3)', 64),
    deck: tiles('#8f89ac', '#676184', 'rgba(255,255,255,.2)', 64),
    stair: tiles('#9a9cb2', '#6f718a', 'rgba(255,255,255,.35)', 64),
    walk: tiles('#7c7e92', '#52546a', 'rgba(255,220,120,.3)', 32),
    ramp: tiles('#8d8ba6', '#686680', 'rgba(255,255,255,.18)', 64),
    jump: tiles('#c79a45', '#8d6a24', 'rgba(255,255,255,.35)', 64),
    blue: lit(tiles('#2f62d8', '#1c3c90', 'rgba(255,255,255,.3)', 64), 0x1c46c0, 0.45),
    red: lit(tiles('#d23c48', '#8a1f2a', 'rgba(255,255,255,.3)', 64), 0xc01c2c, 0.45),
    yellow: new THREE.MeshLambertMaterial({ color: YELLOW }),
    dark: new THREE.MeshLambertMaterial({ color: 0x3c3e52 }),
  });
  let CRATES = null;
  const crates = () => CRATES || (CRATES = { orange: crate('#d98a2c', '#8c5212'), grey: crate('#8a8da0', '#55586c'), purple: crate('#8e5cae', '#57307a'),
    amber: lit(crate('#ffa81f', '#a85e00'), 0xb86400, 0.35), steel: lit(crate('#a7a6cc', '#615f8c'), 0x2c2860, 0.25) });
  // Super Flank's own surfaces: big smooth panels with a violet cast
  let GLOSS = null;
  const gloss = () => GLOSS || (GLOSS = Object.assign({}, surfaces(), {
    floor: lit(tiles('#8f8cb8', '#7a77a4', 'rgba(255,255,255,.1)', 128), 0x231552, 0.35),
    wall: lit(tiles('#aaa6d2', '#857fb4', 'rgba(255,255,255,.24)', 128), 0x2c1a60, 0.3),
    block: lit(tiles('#bab6de', '#8d88bc', 'rgba(255,255,255,.34)', 128), 0x2c1a60, 0.26),
    deck: lit(tiles('#9b8cc6', '#7a6ca8', 'rgba(255,255,255,.24)', 128), 0x2a1458, 0.3),
    walk: lit(tiles('#86819f', '#5c5782', 'rgba(255,220,120,.32)', 64), 0x221650, 0.25),
    jump: lit(tiles('#e3ad3c', '#b07f1c', 'rgba(255,255,255,.4)', 128), 0x8a5a00, 0.35),
  }));

  // uv in world metres, so a long wall and a short one carry the same blocks
  const worldWrap = mesh => {
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(), p = g.attributes.position, uv = new Float32Array(p.count * 2);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3();
    for (let i = 0; i + 2 < p.count; i += 3) {
      a.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); b.fromBufferAttribute(p, i + 1).applyMatrix4(mesh.matrixWorld); c.fromBufferAttribute(p, i + 2).applyMatrix4(mesh.matrixWorld);
      n.subVectors(b, a).cross(u.subVectors(c, a)); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
      [a, b, c].forEach((v, k) => { uv[(i + k) * 2] = (y >= x && y >= z ? v.x : x >= z ? v.z : v.x) / 4; uv[(i + k) * 2 + 1] = (y >= x && y >= z ? v.z : v.y) / 4; });
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.clearGroups(); mesh.geometry = g;
  };

  // ── the building tools of one map ──
  function tools(id, K) {
    const group = MAP_GROUPS[id];
    const hide = m => { m.visible = false; return m; };
    const tag = (m, skin) => { m.userData.skin = skin; return m; };
    // a solid box from corner to corner
    const solid = (x0, x1, z0, z1, top, base = 0, skin = 'block') => tag(K.one((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(z1 - z0), top, base), skin);
    // a wall along a line, `t` thick
    const line = (a, b, top, base = 0, t = 0.9, skin = 'wall') => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); return tag(K.one((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, t, top, base, -Math.atan2(b[1] - a[1], b[0] - a[0])), skin); };
    // looks only
    const paint = (x, y, z, w, h, d, color, ry = 0, opacity = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })); m.position.set(x, y, z); m.rotation.y = ry; m.userData.themeDecor = true; group.add(m); return m; };
    const prop = (x, y, z, w, h, d, color, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color })); m.position.set(x, y, z); m.rotation.y = ry; m.userData.themeDecor = true; group.add(m); return m; };
    const glowLine = (a, b, y, color, t = 0.1, h = 0.1) => paint((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]), h, t, color, -Math.atan2(b[1] - a[1], b[0] - a[0]));
    // a picture on a flat sheet; `face` is the way it looks (radians about y), or 'up' for one lying on a floor
    const sheet = (tex, w, h, x, y, z, face, glow = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: face === 'up' ? THREE.FrontSide : THREE.DoubleSide }));
      m.position.set(x, y, z); if (face === 'up') m.rotation.x = -Math.PI / 2; else m.rotation.y = face; m.userData.themeDecor = true; if (!glow) m.material.color.setHex(0xd8d8e8); group.add(m); return m; };
    // one of each sign, shared
    const emblemTex = canvas(256, 256, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(128, 24); g.lineTo(240, 220); g.lineTo(170, 220); g.lineTo(128, 142); g.lineTo(86, 220); g.lineTo(16, 220); g.closePath(); g.fill(); g.fillRect(96, 178, 64, 16); });
    const chevronTex = color => canvas(256, 128, g => { g.strokeStyle = color; g.lineWidth = 22; g.lineJoin = 'miter'; g.shadowColor = color; g.shadowBlur = 14; for (const x of [50, 112, 174]) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x + 42, 64); g.lineTo(x, 106); g.stroke(); } });
    const signTex = text => canvas(512, 128, g => { g.fillStyle = '#fff'; g.font = 'bold 74px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#fff'; g.shadowBlur = 8; g.fillText(text, 256, 68, 490); });
    const bannerTex = cloth => canvas(128, 256, g => { g.fillStyle = cloth; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 214); g.lineTo(64, 254); g.lineTo(0, 214); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.strokeRect(8, 8, 112, 190); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(64, 62); g.lineTo(106, 136); g.lineTo(80, 136); g.lineTo(64, 108); g.lineTo(48, 136); g.lineTo(22, 136); g.closePath(); g.fill(); });
    const hazardTex = canvas(256, 64, g => { g.fillStyle = '#3a3a46'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#e8ac2a'; for (let x = -64; x < 256; x += 48) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 24, 64); g.lineTo(x + 88, 0); g.lineTo(x + 64, 0); g.fill(); } });
    const CHEV = chevronTex('#f4d8ff'), CHEV_Y = chevronTex('#fff0b0');

    const T = {
      group, solid, line, paint, prop, glowLine, sheet, hide, tag, emblemTex, CHEV, CHEV_Y, hazardTex,
      // every mirror of a point: all four for (x, z) off both axes, two on an axis, one in the middle
      quad: fn => { const seen = new Set(); for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) fn(sx, sz, k => { if (seen.has(k)) return false; seen.add(k); return true; }); },
      // a block, mirrored
      box: (x, z, w, d, top, base = 0, skin = 'block', angle = 0) => T.quad((sx, sz, once) => { if (once(`${(x * sx).toFixed(2)},${(z * sz).toFixed(2)}`)) tag(K.one(x * sx, z * sz, w, d, top, base, angle * sx * sz), skin); }),
      // a crate (or a stack of them) mirrored: `across` side by side along x, `up` high, each `s` on a side
      stack: (x, z, s, across, up, colours, turned = false) => T.quad((sx, sz, once) => {
        if (!once(`c${(x * sx).toFixed(2)},${(z * sz).toFixed(2)}`)) return;
        for (let i = 0; i < across; i++) for (let k = 0; k < up; k++) {
          const off = (i - (across - 1) / 2) * s, cx = x * sx + (turned ? 0 : off), cz = z * sz + (turned ? off : 0), y = (T.base || 0) + k * s;
          const m = new THREE.Mesh(new THREE.BoxGeometry(s - 0.04, s - 0.02, s - 0.04), crates()[colours[(i + k) % colours.length]]);
          m.position.set(cx, y + s / 2, cz); m.userData.mapStatic = true; m.userData.crate = true; group.add(m);
          hide(K.one(cx, cz, s, s, y + s, y));
        }
      }),
      // an upper floor of any shape: a slab you can walk under. Drawn once where it is told, with strips to stand on
      deck: (pts, base = DECK - 0.5, y = DECK, skin = 'deck') => {
        const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y - base, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2); geo.translate(0, base, 0);
        const m = new THREE.Mesh(geo, CONCEPT_WHITE); m.userData.mapStatic = true; group.add(m); tag(m, skin);
        const zs = pts.map(q => q[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), rows = Math.max(1, Math.ceil((z1 - z0) / 0.55));
        for (let r = 0; r < rows; r++) {
          const a = z0 + (z1 - z0) * r / rows, b = z0 + (z1 - z0) * (r + 1) / rows, mid = (a + b) / 2, cut = [];
          pts.forEach(([x, z], i) => { const [u, v] = pts[(i + 1) % pts.length]; if ((z > mid) !== (v > mid)) cut.push(x + (u - x) * (mid - z) / (v - z)); });
          cut.sort((i, j) => i - j);
          for (let i = 0; i + 1 < cut.length; i += 2) if (cut[i + 1] - cut[i] > 0.05) hide(K.one((cut[i] + cut[i + 1]) / 2, mid, cut[i + 1] - cut[i], b - a, y, base));
        }
      },
      // a rectangle of upper floor
      slab: (x0, x1, z0, z1, y = DECK, skin = 'walk', thick = 0.4) => solid(x0, x1, z0, z1, y, y - thick, skin),
      // a yellow handrail on posts along a line, standing at height y
      rail: (a, b, y = DECK) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 1.7));
        if (Math.abs(b[0] - a[0]) < 0.01 || Math.abs(b[1] - a[1]) < 0.01) line(a, b, y + 1.0, y + 0.84, 0.14, 'yellow');
        else {                                       // slantwise: a turned collider is far fatter than its bar, so draw it and block with small blocks
          const bar = tag(K.lookOne((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, 0.14, y + 1.0, y + 0.84, -Math.atan2(b[1] - a[1], b[0] - a[0])), 'yellow'); bar.userData.mapStatic = true;
          const m = Math.ceil(len / 0.3);
          for (let i = 0; i <= m; i++) { const x = a[0] + (b[0] - a[0]) * i / m, z = a[1] + (b[1] - a[1]) * i / m; hide(solid(x - 0.08, x + 0.08, z - 0.08, z + 0.08, y + 1.0, y + 0.84, 'yellow')); }
        }
        if (group.userData.gloss) prop((a[0] + b[0]) / 2, y + 0.5, (a[1] + b[1]) / 2, len, 0.07, 0.07, YELLOW, -Math.atan2(b[1] - a[1], b[0] - a[0]));   // (painted, not lit: this map has a lot of rail)
        else glowLine(a, b, y + 0.5, YELLOW, 0.07, 0.07);
        for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; solid(x - 0.08, x + 0.08, z - 0.08, z + 0.08, y + 1.02, y, 'yellow'); }
      },
      // a ramp from the middle of its foot to the middle of its head, `width` wide, ground to deck, a yellow curb up each side
      ramp: (lo, hi, width, o = {}) => {
        const y = o.rise || DECK, [x0, z0] = lo, run = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), ux = (hi[0] - lo[0]) / run, uz = (hi[1] - lo[1]) / run, ang = -Math.atan2(uz, ux);
        const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(run, 0); wedge.lineTo(run, y); wedge.closePath();
        const geo = new THREE.ExtrudeGeometry(wedge, { depth: width, bevelEnabled: false }); geo.translate(0, 0, -width / 2);
        const m = new THREE.Mesh(geo, CONCEPT_WHITE); m.position.set(x0, 0.005, z0); m.rotation.y = ang; m.userData.mapStatic = true; group.add(m); tag(m, o.skin || 'ramp');
        const n = Math.round(y / 0.25), d = run / n, had = MAP_COLLIDERS[id].length;
        for (let i = 0; i < n; i++) { const along = PLAYER_RADIUS + (i + 0.5) * d; hide(K.one(x0 + ux * along, z0 + uz * along, d, width, (i + 0.5) * 0.25, 0, ang)); }
        for (const c of MAP_COLLIDERS[id].slice(had)) c.rampStair = true;          // (feet walk the drawn slope, not these)
        registerRamp(id, { x0, z0, ux, uz, run, rise: y, halfW: width / 2 });
        const slope = Math.atan2(y, run), long = Math.hypot(run, y);
        for (const e of [1, -1]) {
          const ox = -uz * e * (width / 2 - 0.09), oz = ux * e * (width / 2 - 0.09);
          const curb = paint(x0 + ux * run / 2 + ox, y / 2 + 0.07, z0 + uz * run / 2 + oz, long, 0.14, 0.18, YELLOW); curb.rotation.set(0, ang, slope, 'YZX');
        }
        return { x0, z0, ux, uz, run, rise: y, halfW: width / 2, slope, ang };
      },
      // stairs the same way
      stairs: (lo, hi, width, y = DECK) => {
        const run = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]), dx = (hi[0] - lo[0]) / run, dz = (hi[1] - lo[1]) / run, n = Math.round(y / 0.3), d = run / n;
        for (let i = 0; i < n; i++) {
          const at = (i + 0.5) * d, c = [lo[0] + dx * at, lo[1] + dz * at], h = (i + 1) * y / n;
          line([c[0] + dz * width / 2, c[1] - dx * width / 2], [c[0] - dz * width / 2, c[1] + dx * width / 2], h, 0, d + 0.02, 'stair');
          const lip = [lo[0] + dx * (i * d + 0.06), lo[1] + dz * (i * d + 0.06)];
          for (const e of [1, -1]) (group.userData.gloss ? prop : paint)(lip[0] - dz * e * (width / 2 - 0.12), h + 0.012, lip[1] + dx * e * (width / 2 - 0.12), 0.2, 0.02, 0.2, YELLOW);
        }
      },
      // the walled edge of the arena, written for the +x +z quarter and mirrored: inner face on the line, a trim band, a light bar
      walls: (pts, height, bars = true) => {
        T.quad((sx, sz) => {
          for (let i = 0; i + 1 < pts.length; i++) {
            const a = [pts[i][0] * sx, pts[i][1] * sz], b = [pts[i + 1][0] * sx, pts[i + 1][1] * sz], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
            let nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len; if (nx * (a[0] + b[0]) + nz * (a[1] + b[1]) < 0) { nx = -nx; nz = -nz; }   // outward
            const out = (p, k) => [p[0] + nx * k, p[1] + nz * k], ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
            line(out(a, 0.55), out(b, 0.55), height, 0, 1.1, 'wall');
            hide(line(out(a, 0.3), out(b, 0.3), SKY, 0, 0.4));                                              // the fence nobody sees: a high jump stays inside
            glowLine(out(a, -0.03), out(b, -0.03), height - 0.55, 0x8890b8, 0.08, 0.14);
            const along = t => [a[0] + ux * len * t, a[1] + uz * len * t];
            // a buttress at each end of the run
            for (const t of [0, 1]) { const p = out(along(t), 0.5); prop(p[0], (height + 0.35) / 2, p[1], 1.35, height + 0.35, 1.35, 0x9597b0, -Math.atan2(uz, ux)); }
            if (bars && len > 4) {
              const colour = Math.abs(nx) > 0.9 ? ORANGE : PINK, w = Math.min(2.6, len * 0.4), m = along(0.5);
              const c = out(m, -0.05); glowLine([c[0] - ux * w / 2, c[1] - uz * w / 2], [c[0] + ux * w / 2, c[1] + uz * w / 2], 2.6, colour, 0.08, 0.24);
              if (len > 6) { const h = out(along(0.2), -0.04); sheet(hazardTex, 1.8, 0.45, h[0], 2.6, h[1], Math.atan2(-nx, -nz), false); }
            }
          }
        });
      },
      // a spawn gate in the end wall at z = ±wallZ: the alcove the team starts in, a lit frame in its colour, a sign, banners
      gate: (wallZ, half, deep, height, text, sz, banner = 7) => {
        const colour = sz > 0 ? BLUE : RED, skin = sz > 0 ? 'blue' : 'red', Z = v => v * sz, back = sz > 0 ? Math.PI : 0;
        for (const s of [1, -1]) {
          solid(s * half, s * (half + 1), Z(wallZ), Z(wallZ + deep + 1), height - 0.8, 0, 'wall');
          solid(s * half, s * (half + 1.3), Z(wallZ - 0.7), Z(wallZ + 0.9), height + 0.6, 0, skin);                  // the two posts
          paint(s * (half - 0.04), 1.6, Z(wallZ - 0.72), 0.14, 3.2, 0.14, colour);
          paint(s * (half + 0.65), height + 0.66, Z(wallZ - 0.5), 1.0, 0.1, 0.2, 0xffffff);
        }
        solid(-half, half, Z(wallZ - 0.5), Z(wallZ + 0.7), height + 0.4, 3.3, skin);                                   // the lintel
        solid(-half, half, Z(wallZ + 0.7), Z(wallZ + deep), 3.8, 3.3, skin);                                           // the roof of the alcove
        solid(-half - 1, half + 1, Z(wallZ + deep), Z(wallZ + deep + 1), height - 0.8, 0, 'wall');
        hide(solid(-half - 1, half + 1, Z(wallZ + deep + 0.05), Z(wallZ + deep + 0.45), SKY, 0));
        for (const s of [1, -1]) hide(solid(s * (half + 0.1), s * (half + 0.5), Z(wallZ), Z(wallZ + deep), SKY, height - 0.8));
        paint(0, 3.24, Z(wallZ - 0.52), half * 2, 0.14, 0.1, colour);
        paint(0, 0.012, Z(wallZ + deep / 2), half * 2 - 0.2, 0.012, deep - 0.4, colour, 0, 0.18);
        paint(0, 1.65, Z(wallZ + deep - 0.03), half * 1.2, 2.6, 0.04, colour, 0, 0.22);
        sheet(signTex(text), half * 1.7, half * 0.425, 0, (3.3 + height + 0.4) / 2, Z(wallZ - 0.53), back);
        const cloth = bannerTex(sz > 0 ? '#2b58c8' : '#c22e3c');
        for (const s of [1, -1]) {
          sheet(cloth, 1.7, 3.4, s * banner, height - 1.4, Z(wallZ - 0.12), back, false);
          prop(s * banner, height + 0.4, Z(wallZ - 0.15), 2.2, 0.18, 0.18, 0x3a3c4c);
          for (const e of [-1.35, 1.35]) { prop(s * banner + e, height + 0.55, Z(wallZ - 0.1), 0.6, 0.34, 0.3, 0x30323f); paint(s * banner + e, height + 0.55, Z(wallZ - 0.27), 0.46, 0.22, 0.04, 0xfff6d8); }
        }
      },
      poi: (label, x, z, y = 0) => { K.mark(label, x, z, y); if (Math.abs(x) > 0.5 || Math.abs(z) > 0.5) K.mark(label + ' (far side)', -x, -z, y); },
    };
    return T;
  }

  // the look: surfaces onto everything that was built, floor lines, and the light
  function dress(group) {
    const S = group.userData.gloss ? gloss() : surfaces();
    group.updateMatrixWorld(true);
    group.traverse(m => {
      if (!m.isMesh || !m.visible || m.userData.themeDecor || m.userData.crate) return;
      const skin = m.userData.floor ? (m.userData.apron ? 'apron' : 'floor') : m.userData.skin;
      if (!skin) return;
      worldWrap(m); if (m.material !== CONCEPT_WHITE) m.material.dispose?.(); m.material = S[skin];
    });
  }
  const light = () => { mapAmbient.intensity = 0.72; mapSkyFill.intensity = 0.7; mapSkyFill.color.setHex(0xd8dcff); mapSkyFill.groundColor.setHex(0x8a76b8); sun.intensity = 0.9; sun.color.setHex(0xfff0e6); };

  // one arena: `q` is the wall line of the +x +z quarter from the gate to the middle of the side
  function arena(id, spec) {
    const { half, deep, q } = spec, wallZ = q[0][1];
    const right = [[half, wallZ + deep], ...q];                                      // up the +x side, back to front
    const floor = [...right.map(([x, z]) => [x, z]), ...right.slice().reverse().filter(p => p[1] > 0).map(([x, z]) => [x, -z]),
      ...right.map(([x, z]) => [-x, -z]), ...right.slice().reverse().filter(p => p[1] > 0).map(([x, z]) => [-x, z])];
    map(id, {
      name: spec.name, desc: spec.desc, mid: [poly(floor)], spawn: half - 1.2, sky: 0x9ccbf6, zen: 0x3f78d6, music: spec.music, light: spec.light || light, skin: dress,
      draw: K => {
        const T = tools(id, K);
        const apron = K.lookOne(0, 0, 2 * q[q.length - 1][0] + 40, 2 * (wallZ + deep) + 36, -0.06, -1.3); apron.userData.floor = true; apron.userData.apron = true;
        T.walls(q, spec.height);
        T.gate(wallZ, half, deep, spec.height + 0.8, 'BLUE SPAWN', 1, spec.banner);
        T.gate(wallZ, half, deep, spec.height + 0.8, 'RED SPAWN', -1, spec.banner);
        spec.draw(T);
      },
    });
    MAP_VOID[id].inside = (x, z) => inPoly(floor, x, z);
  }

  // an eight-sided platform: half-width a, half-depth b, corners cut by c
  const octagon = (a, b, c) => [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]];
  // the middle of both maps: the platform, its purple edge, the emblem on top and the lit underside
  function platform(T, a, b, c) {
    T.deck(octagon(a, b, c));
    const rim = octagon(a + 0.04, b + 0.04, c);
    rim.forEach((p, i) => { const n = rim[(i + 1) % rim.length]; T.glowLine(p, n, DECK - 0.04, PURPLE, 0.14, 0.12); T.glowLine(p, n, DECK - 0.46, 0x7a48c8, 0.1, 0.08); });
    T.paint(0, DECK + 0.006, 0, 5.4, 0.008, 4.4, 0x6a6488, 0, 0.55);
    T.sheet(T.emblemTex, 3.2, 3.2, 0, DECK + 0.02, 0, 'up').rotation.z = Math.PI;          // (reads right way up from the red end, as on the sheet)
    // under it: a ring of light in the ceiling and its glow on the floor
    for (const s of [1, -1]) { T.paint(0, DECK - 0.52, s * b * 0.45, a * 0.9, 0.05, 0.16, 0xd8a8ff); T.paint(s * a * 0.45, DECK - 0.52, 0, 0.16, 0.05, b * 0.9 + 0.16, 0xd8a8ff); }
    T.paint(0, 0.01, 0, a * 1.5, 0.01, b * 1.5, PURPLE, 0, 0.2);
  }
  // a side arch: two thick legs and the floor across them, a passage through along z
  function arch(T, x0, x1, hz, leg = 1.1) {
    for (const s of [1, -1]) {
      const X = v => v * s;
      for (const [a, b] of [[x0, x0 + leg], [x1 - leg, x1]]) T.solid(X(a), X(b), -hz, hz, DECK - 0.5, 0, 'block');
      T.slab(X(x0), X(x1), -hz, hz, DECK, 'deck', 0.5);
      const mid = (x0 + x1) / 2, gap = x1 - x0 - leg * 2;
      T.paint(X(mid), DECK - 0.53, 0, 0.18, 0.05, hz * 1.7, 0xd8a8ff);
      T.paint(X(mid), 0.012, 0, gap, 0.01, hz * 2, PURPLE, 0, 0.22);
      for (const e of [1, -1]) {
        for (const x of [x0 + leg + 0.05, x1 - leg - 0.05]) T.paint(X(x), 1.25, e * (hz + 0.02), 0.1, 2.5, 0.06, PURPLE);
        T.sheet(T.CHEV, 1.0, 0.5, X(x0 + leg / 2), 1.75, e * (hz + 0.04), e > 0 ? 0 : Math.PI);
      }
    }
  }
  // yellow paint on the floor, in every quarter
  const floorLines = (T, runs) => T.quad((sx, sz) => { for (const [a, b] of runs) T.glowLine([a[0] * sx, a[1] * sz], [b[0] * sx, b[1] * sz], 0.012, 0xd8a838, 0.14, 0.008); });

  // ═══════════════ CROSSSHIFT v2 ═══════════════
  arena('crossshift_v2', {
    name: 'Crossshift v2', music: 'neon', half: 3.6, deep: 4.5, height: 6, banner: 7.6,
    desc: 'Crossshift v2: close quarters on three levels. A high platform over a lit underpass, four ramps up to it, catwalks to the side arches, two-storey corner houses and long stairs down the sides.',
    q: [[3.6, 23], [15, 23], [24, 14], [24, 0]],
    draw: T => {
      // ── the middle ──
      platform(T, 6, 5.5, 2);
      T.box(4.2, 4.2, 1.1, 1.1, DECK - 0.5, 0, 'block');                                    // the four legs of the platform
      T.box(5.4, 1.45, 1.0, 0.7, DECK - 0.5, 0, 'block');
      T.stack(2.3, 1.7, 1.15, 1, 1, ['purple']);                                            // crates down in the underpass
      for (const s of [1, -1]) {                                                            // one orange crate on top at each end
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), crates().orange); m.position.set(s * 3.4, DECK + 0.6, s * 3.0); m.userData.mapStatic = true; m.userData.crate = true; T.group.add(m);
        T.hide(T.solid(s * 3.4 - 0.6, s * 3.4 + 0.6, s * 3.0 - 0.6, s * 3.0 + 0.6, DECK + 1.2, DECK));
      }
      // four ramps off the platform's cut corners
      for (const sx of [1, -1]) for (const sz of [1, -1]) {
        const head = [sx * 4.98, sz * 4.48], u = 0.7071;
        T.ramp([head[0] + sx * u * 6.4, head[1] + sz * u * 6.4], head, 2.5);
      }
      // catwalks out to the sides
      for (const s of [1, -1]) {
        T.slab(s * 6, s * 15.5, -1.3, 1.3);
        for (const z of [1.24, -1.24]) T.rail([s * 6.2, z], [s * 15.4, z]);
      }
      // ── the side arches, and the walk from each to the corner houses ──
      arch(T, 15.5, 20.5, 3.2);
      for (const s of [1, -1]) T.rail([s * 20.42, -3.1], [s * 20.42, 3.1]);
      T.quad((sx, sz) => {
        const X = v => v * sx, Z = v => v * sz;
        T.slab(X(16), X(18.4), Z(3.2), Z(11.5));
        T.rail([X(16.06), Z(3.3)], [X(16.06), Z(11.2)]); T.rail([X(18.34), Z(3.3)], [X(18.34), Z(11.2)]);
        // the long stairs up the side wall, and the landing at the top
        T.stairs([X(22.4), Z(4.4)], [X(22.4), Z(11.5)], 2.8);
        T.slab(X(21), X(23.8), Z(11.5), Z(14), DECK, 'deck', DECK);
        // the corner house: a room below, a room above, a roof you can only jump to
        const wall = (x0, x1, z0, z1, top, base) => T.solid(X(x0), X(x1), Z(z0), Z(z1), top, base, 'wall');
        wall(14.5, 15.8, 11.5, 12.1, 2.5, 0); wall(18.2, 21, 11.5, 12.1, 2.5, 0);               // front below, a door in it
        wall(14.5, 15.1, 12.1, 12.7, 2.5, 0); wall(14.5, 15.1, 15.1, 15.9, 2.5, 0);             // inner side below, a wide door
        wall(14.5, 21, 15.9, 16.5, 2.5, 0); wall(20.4, 21, 12.1, 15.9, 2.5, 0);
        T.slab(X(14.5), X(21), Z(11.5), Z(16.5), DECK, 'deck', 0.5);
        wall(14.5, 15.9, 11.5, 12.1, 5.5, DECK); wall(18.5, 21, 11.5, 12.1, 5.5, DECK);         // upstairs: the doorway off the walk
        wall(14.5, 15.1, 12.1, 12.8, 5.5, DECK); wall(14.5, 15.1, 14.8, 15.9, 5.5, DECK); wall(14.5, 15.1, 12.8, 14.8, DECK + 1.0, DECK); wall(14.5, 15.1, 12.8, 14.8, 5.5, 4.7);   // a window to the middle
        wall(14.5, 21, 15.9, 16.5, 5.5, DECK); wall(20.4, 21, 14, 15.9, 5.5, DECK); wall(20.4, 21, 12.1, 14, 5.5, 5.4);   // the door to the stairs
        T.slab(X(14.2), X(21.3), Z(11.2), Z(16.8), 6, 'block', 0.5);
        // its lit doorway
        for (const x of [16, 18.4]) T.paint(X(x), DECK + 1.25, Z(11.47), 0.14, 2.5, 0.06, ORANGE);
        T.paint(X(17.2), DECK + 2.55, Z(11.47), 2.54, 0.14, 0.06, ORANGE);
        T.paint(X(17.2), DECK + 2.3, Z(15.86), 2.6, 0.5, 0.05, 0xffb868);
        T.paint(X(17.2), 2.46, Z(14), 3, 0.05, 0.2, 0xd8a8ff);
        T.paint(X(14.46), 2.3, Z(13.9), 0.06, 0.14, 2.4, PURPLE);
        T.glowLine([X(14.2), Z(11.17)], [X(21.3), Z(11.17)], 5.7, 0x8890b8, 0.06, 0.2);
      });
      // on the roofs: a dish, a mast, a case
      T.prop(-17.5, 6.6, 14, 0.25, 1.2, 0.25, 0x555868); const dish = T.prop(-17.5, 7.3, 13.8, 1.7, 1.7, 0.18, 0xd8dae4); dish.rotation.set(-0.5, 0.4, 0.78);
      for (const [x, z] of [[19.5, 15], [-19.5, -15]]) { T.prop(x, 7.5, z, 0.14, 3, 0.14, 0x3a3c4c); T.paint(x, 9.1, z, 0.24, 0.24, 0.24, 0xff5a5a); }
      for (const [x, z] of [[16.4, 14.4], [-16.4, -14.4], [17.5, -14]]) T.prop(x, 6.4, z, 1.6, 0.8, 1.1, 0x54566a);
      // ── cover ──
      for (const s of [1, -1]) T.solid(-4.3, 4.3, s * 18.6, s * 19.8, 2.4, 0, 'block');                    // the screen in front of each gate
      T.box(3.6, 11.6, 3.2, 1.2, 1.9);
      T.box(6.6, 15.4, 1.6, 1.6, 3.4);                                                                       // the tall posts
      T.box(10.2, 18.6, 3.4, 1.1, 1.8);
      T.box(13.6, 19.4, 3.6, 0.9, 1.7, 0, 'block', -Math.PI / 4);                                            // the slanted wall
      T.quad((sx, sz) => T.sheet(T.CHEV, 1.2, 0.6, sx * 13.25, 1.15, sz * 19.05, Math.atan2(-sx, -sz)));
      T.stack(10.8, 12.6, 1.3, 2, 2, ['orange', 'grey']);
      T.stack(11.6, 4.6, 1.4, 1, 1, ['grey']);
      T.stack(19.2, 7.6, 1.2, 1, 1, ['grey']);                                                               // under the walk
      floorLines(T, [[[0, 8.4], [4.6, 8.4]], [[4.6, 8.4], [7.4, 11.2]], [[7.4, 11.2], [7.4, 17]], [[13.4, 0], [13.4, 8.6]], [[13.4, 8.6], [10, 10.4]]]);
      T.poi('Platform', 0, 3.5, DECK); T.poi('Underpass', 0, 0); T.poi('Side arch', 18, 0); T.poi('Catwalk', 11, 0, DECK);
      T.poi('Corner house', 17.6, 14, 0); T.poi('Upstairs', 18, 13.6, DECK); T.poi('Walkway', 17.2, 7, DECK); T.poi('Side lane', 22.4, 0);
      T.poi('Other corner', -17.6, 14, 0); T.poi('Other upstairs', -18, 13.6, DECK);
    },
  });

  // ═══════════════ CROSSSHIFT S2: the compact one ═══════════════
  const JUMPS = [];
  arena('crossshift_s2', {
    name: 'Crossshift S2', music: 'storm', half: 3.4, deep: 4.5, height: 5.5, banner: 6.8,
    desc: 'Crossshift S2: compact and fast. A platform over a centre tunnel, catwalks to the side walkways, and two yellow jump ramps that throw you high into the air.',
    q: [[3.4, 17], [11.5, 17], [18, 10.5], [18, 0]],
    draw: T => {
      // ── the middle: a longer platform, the tunnel under it ──
      platform(T, 5.5, 7, 2);
      T.box(4.0, 6.0, 1.4, 1.3, DECK - 0.5);
      T.box(4.6, 1.9, 1.2, 1.2, DECK - 0.5);
      T.stack(2.5, 3.2, 1.15, 1, 1, ['orange']);
      for (const s of [1, -1]) {                                                            // the lit mouth of the tunnel
        T.paint(0, DECK - 0.54, s * 6.9, 6.6, 0.08, 0.1, 0xd8a8ff);
        for (const x of [3.28, -3.28]) T.paint(x, 1.25, s * 6.67, 0.1, 2.5, 0.06, PURPLE);
      }
      // the low walls round each side of the top (the gap is where the catwalk comes in)
      T.box(4.85, 3.0, 0.7, 2.6, DECK + 1.1, DECK);
      T.box(3.85, 3.95, 1.3, 0.7, DECK + 1.1, DECK);
      T.box(3.4, 6.25, 1.3, 1.0, DECK + 1.3, DECK);                                          // the two blocks at each end
      // ── catwalks, side arches, the walkways along the walls ──
      for (const s of [1, -1]) {
        T.slab(s * 5.5, s * 11.5, -1.3, 1.3);
        for (const z of [1.24, -1.24]) T.rail([s * 5.7, z], [s * 11.4, z]);
      }
      arch(T, 11.5, 15.2, 3, 0.9);
      for (const s of [1, -1]) {
        T.slab(s * 15.2, s * 18, -9.2, 9.2, DECK, 'deck', 0.5);
        for (const z of [-8.4, -4.2, 4.2, 8.4]) T.solid(s * 15.2, s * 15.8, z - 0.3, z + 0.3, DECK - 0.5, 0, 'block');
        T.glowLine([s * 15.18, -9.2], [s * 15.18, -3], DECK - 0.25, PURPLE, 0.08, 0.1); T.glowLine([s * 15.18, 3], [s * 15.18, 9.2], DECK - 0.25, PURPLE, 0.08, 0.1);
        // the tall frames at the arch's ends: a post each side and a sign above head height
        for (const e of [1, -1]) {
          for (const x of [11.5, 14.7]) T.solid(s * x, s * (x + 0.5), e * 2.5, e * 3, 6.2, DECK, 'block');
          T.solid(s * 11.5, s * 15.2, e * 2.5, e * 3, 6.2, 5.2, 'block');
          T.sheet(T.CHEV, 1.5, 0.75, s * 13.35, 5.7, e * 3.03, e > 0 ? 0 : Math.PI);
          T.sheet(T.CHEV, 1.5, 0.75, s * 13.35, 5.7, e * 2.47, e > 0 ? Math.PI : 0);
        }
      }
      // ── up to the walkways: a jump ramp on one side of each end, stairs on the other (turned half a circle) ──
      for (const s of [1, -1]) {
        const r = T.ramp([s * 8.6, -s * 12.4], [s * 15.2, -s * 7.4], 3.2, { skin: 'jump' });
        if (!JUMPS.some(j => Math.abs(j.x0 - r.x0) < 0.1)) JUMPS.push(r);
        for (const k of [0.32, 0.55, 0.78]) {                                                // the arrows up it
          const m = T.sheet(T.CHEV_Y, 2.0, 1.0, r.x0 + r.ux * r.run * k, r.rise * k + 0.07, r.z0 + r.uz * r.run * k, 'up');
          m.rotation.set(-Math.PI / 2, 0, 0); m.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), r.slope); m.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), r.ang);
        }
        T.stairs([s * 10, s * 7.6], [s * 15.2, s * 7.6], 2.6);
      }
      // ── cover ──
      for (const s of [1, -1]) T.solid(-3.9, 3.9, s * 12.9, s * 13.9, 2.4, 0, 'block');                     // the screen in front of each gate
      T.stack(6.9, 8.9, 1.3, 2, 2, ['grey', 'orange']);
      T.box(6.4, 14.4, 1.6, 1.6, 1.7);
      T.stack(9.4, 3.6, 1.3, 1, 1, ['grey']);
      floorLines(T, [[[0, 8.8], [4.4, 8.8]], [[4.4, 8.8], [5.6, 11]], [[5.6, 11], [5.6, 12.4]], [[10.4, 0], [10.4, 5.4]], [[10.4, 5.4], [8.6, 6.4]]]);
      T.poi('Platform', 0, 3, DECK); T.poi('Tunnel', 0, 0); T.poi('Side arch', 13.3, 0); T.poi('Catwalk', 8.5, 0, DECK);
      T.poi('Walkway', 16.6, 0, DECK); T.poi('Walkway end', 16.6, 8, DECK); T.poi('Other walkway end', -16.6, 8, DECK); T.poi('Behind the arch', 16.6, 6);
    },
  });

  // 🚀 the jump ramps: running up past the last stretch of one throws you into the air
  const LAUNCH = 18;
  const jumpMech = list => {
    const lastAlong = new WeakMap();
    const onLip = (x, z, feet) => list.find(r => {
      const along = (x - r.x0) * r.ux + (z - r.z0) * r.uz, side = Math.abs((x - r.x0) * -r.uz + (z - r.z0) * r.ux);
      return along > r.run - 1.5 && along < r.run + 0.3 && side < r.halfW && Math.abs(feet - r.rise * Math.min(1, along / r.run)) < 0.8;
    });
    return {
      reset() {},
      update() {
        if (!isDead && !inLobby && !slamState) {
          const r = onLip(camera.position.x, camera.position.z, _mechFeetY());
          if (r && playerVelocity.x * r.ux + playerVelocity.z * r.uz > 0) {                   // only going up: walking back down it is just a walk
            _gimMe.lift(LAUNCH); flashScreen('rgba(255,204,34,0.18)', 200); playEquipSound('whoosh');
          }
        }
        for (const b of gameBots) {
          if (b.dead) continue;
          const r = onLip(b.x, b.z, b.y || 0), along = r ? (b.x - r.x0) * r.ux + (b.z - r.z0) * r.uz : null, was = lastAlong.get(b);
          if (r && was != null && along > was + 0.001 && !((b.yVel || 0) > 0.5)) _gimBot(b).lift(LAUNCH);
          if (along == null) lastAlong.delete(b); else lastAlong.set(b, along);
        }
      },
    };
  };
  MAP_MECH.crossshift_s2 = jumpMech(JUMPS);

  // ═══════════════ SUPER FLANK: the sides win it ═══════════════
  // A bare red middle that is dangerous to stand in; purple lanes round both sides, covered along their middle; four launch ramps;
  // a walkway over each spawn exit with stairs down, catwalks from it to the side towers, and bridges from those onto the lane roofs.
  const FLANK_JUMPS = [];
  arena('super_flank', {
    name: 'Super Flank', music: 'neon', half: 3.6, deep: 4.5, height: 6, banner: 8,
    desc: 'Super Flank: the centre is bare and deadly. Win it round the sides: purple flank lanes with covered tunnels, four launch ramps, catwalks and bridges overhead.',
    q: [[3.6, 24], [12, 24], [19.5, 20.5], [23.8, 12.5], [25, 4], [25, 0]],
    light: () => { mapAmbient.intensity = 0.7; mapSkyFill.intensity = 0.78; mapSkyFill.color.setHex(0xd6d0ff); mapSkyFill.groundColor.setHex(0x8f58d8); sun.intensity = 0.85; sun.color.setHex(0xffeee8); },
    draw: T => {
      T.group.userData.gloss = true;
      const wash = (pts, color, opacity, y = 0.014) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; m.position.y = y; m.userData.themeDecor = true; T.group.add(m); };
      const arrow = (tex, x, y, z, dx, dz, w = 2.2) => { const m = T.sheet(tex, w, w / 2, x, y, z, 'up'); m.rotation.set(-Math.PI / 2, 0, 0); m.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), -Math.atan2(dz, dx)); return m; };
      // ── the middle: painted as the danger it is ──
      const risk = [[-5, -8.6], [5, -8.6], [5, -5], [8.2, -5], [8.2, 5], [5, 5], [5, 8.6], [-5, 8.6], [-5, 5], [-8.2, 5], [-8.2, -5], [-5, -5]];
      wash(risk, 0xff3a62, 0.24);
      risk.forEach((a, i) => { const b = risk[(i + 1) % risk.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(len / 1.3));
        for (let k = 0; k < n; k++) { const u = (k + 0.18) / n, v = (k + 0.76) / n; T.glowLine([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v], 0.02, 0xff4a6e, 0.2, 0.012); } });
      const warn = canvas(256, 224, g => { g.fillStyle = '#ffd0da'; g.beginPath(); g.moveTo(128, 8); g.lineTo(248, 214); g.lineTo(8, 214); g.closePath(); g.fill(); g.fillStyle = '#c22a50'; g.fillRect(114, 76, 28, 80); g.beginPath(); g.arc(128, 184, 17, 0, 7); g.fill(); });
      const words = canvas(512, 192, g => { g.fillStyle = '#ffd0da'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 88px Arial, sans-serif'; g.fillText('CENTER', 256, 52, 490); g.font = 'bold 68px Arial, sans-serif'; g.fillText('(HIGH RISK)', 256, 144, 490); });
      T.sheet(warn, 3.0, 2.6, 0, 0.03, 0.2, 'up').rotation.z = Math.PI;
      T.sheet(words, 5.0, 1.9, 0, 0.03, -2.6, 'up').rotation.z = Math.PI;                    // each end reads its own
      T.sheet(words, 5.0, 1.9, 0, 0.03, 2.8, 'up');
      T.stack(4.8, 5.2, 1.25, 2, 2, ['amber', 'steel']);                                     // the only cover out there
      T.box(7.0, 9.8, 1.5, 1.5, 1.9);
      // ── each end: the wall in front of the exit, the stairs, the walkway over the spawn ──
      for (const s of [1, -1]) {
        T.solid(-3.2, 3.2, s * 9.8, s * 11.2, 2.4, 0, 'block');
        T.stairs([0, s * 13.8], [0, s * 18.5], 5);
        T.slab(-9, 9, s * 18.5, s * 21.5, DECK, 'deck', 0.5);
        T.glowLine([-9, s * 18.48], [-2.6, s * 18.48], DECK - 0.25, PURPLE, 0.08, 0.1); T.glowLine([2.6, s * 18.48], [9, s * 18.48], DECK - 0.25, PURPLE, 0.08, 0.1);
        for (const x of [1, -1]) { T.rail([x * 2.7, s * 18.56], [x * 5.8, s * 18.56]); T.rail([x * 8.92, s * 18.6], [x * 8.92, s * 21.4]); }
      }
      T.box(4.6, 19.4, 0.8, 0.8, DECK - 0.5); T.box(8.5, 21.0, 0.8, 0.8, DECK - 0.5);
      T.stack(3.2, 17.5, 1.2, 1, 2, ['steel', 'amber']);
      T.quad((sx, sz) => {
        const X = v => v * sx, Z = v => v * sz, P = (x, z) => [x * sx, z * sz];
        // the catwalk from the walkway down to the side tower
        const a = [7.2, 18.6], b = [12.4, 8.4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, nx = -uz * 1.2, nz = ux * 1.2;
        T.deck([P(a[0] + nx, a[1] + nz), P(b[0] + nx, b[1] + nz), P(b[0] - nx, b[1] - nz), P(a[0] - nx, a[1] - nz)], DECK - 0.4, DECK, 'walk');
        for (const e of [0.95, -0.95]) T.rail(P(a[0] + nx * e + ux * 0.5, a[1] + nz * e + uz * 0.5), P(b[0] + nx * e - ux * 0.7, b[1] + nz * e - uz * 0.7));
        T.solid(X(9.4), X(10.2), Z(13.1), Z(13.9), DECK - 0.4, 0, 'block');
        // the side tower: two legs, a floor across, a crate on top
        for (const [x0, x1] of [[11, 11.9], [13.7, 14.6]]) T.solid(X(x0), X(x1), Z(4.5), Z(8.5), DECK - 0.5, 0, 'block');
        T.slab(X(11), X(14.6), Z(4.5), Z(8.5), DECK, 'deck', 0.5);
        T.rail(P(11.07, 4.7), P(11.07, 7.9)); T.rail(P(11.2, 4.57), P(14.4, 4.57));
        for (const z of [4.47, 8.53]) T.paint(X(12.8), DECK - 0.24, Z(z), 2.4, 0.14, 0.06, 0x6aa8ff);
        // the bridge from it over to the lane roof
        T.slab(X(14.6), X(17.6), Z(5.5), Z(8));
        T.rail(P(14.7, 5.57), P(17.5, 5.57)); T.rail(P(14.7, 7.93), P(17.5, 7.93));
        // the covered stretch of the lane, a door through its inner wall
        T.solid(X(17.6), X(18.4), Z(1.5), Z(8), DECK - 0.5, 0, 'wall');
        T.slab(X(17.6), X(25), Z(0), Z(8), DECK, 'deck', 0.5);
        T.rail(P(17.67, 0), P(17.67, 5.4));
        for (const z of [2, 5.8]) T.paint(X(21.4), DECK - 0.53, Z(z), 2.2, 0.05, 0.12, 0xa878e0);
        T.paint(X(18.43), 0.5, Z(4.7), 0.06, 0.1, 6.4, PURPLE);
        T.sheet(T.CHEV, 1.8, 0.9, X(18.45), 1.55, Z(4.4), sx * Math.PI / 2);
        T.sheet(T.CHEV, 1.8, 0.9, X(24.4), 1.55, Z(4.4), -sx * Math.PI / 2);
        // the lit frame over each way in
        for (const x of [17.9, 23.9]) T.solid(X(x), X(x + 0.5), Z(7.5), Z(8), 6.2, DECK, 'block');
        T.solid(X(17.9), X(24.4), Z(7.5), Z(8), 6.2, 5.2, 'block');
        for (const e of [1, -1]) T.sheet(T.CHEV, 2.0, 1.0, X(21.2), 5.7, Z(7.75 + e * 0.28), sz * e > 0 ? 0 : Math.PI);
        T.paint(X(21.2), 2.42, Z(8.03), 5.6, 0.12, 0.06, PURPLE);
        // the curved wall that keeps the lane to itself
        T.line(P(18.1, 10), P(18.7, 13), 2.6, 0, 0.9, 'wall'); T.line(P(18.7, 13), P(18.0, 16.5), 2.6, 0, 0.9, 'wall');
        // purple underfoot, arrows toward the fight
        wash([P(18.4, 0), P(24.9, 0), P(24.9, 4), P(23.7, 12.4), P(19.5, 20.3), P(18, 16.6), P(18.7, 13), P(18.1, 10), P(18.4, 8)], 0x8a3cff, 0.34);
        arrow(T.CHEV, X(21.6), 0.04, Z(11.6), 0, -sz); arrow(T.CHEV, X(20.2), 0.04, Z(17.2), sx * 0.45, -sz * 0.9);
      });
      // ── the four launch ramps, each with a flat lip at the top ──
      T.quad((sx, sz) => {
        const r = T.ramp([sx * 16.8, sz * 17.2], [sx * 13.8, sz * 11], 3.2, { skin: 'jump' });
        if (!FLANK_JUMPS.some(j => Math.abs(j.x0 - r.x0) < 0.1 && Math.abs(j.z0 - r.z0) < 0.1)) FLANK_JUMPS.push(r);
        const hx = r.x0 + r.ux * r.run, hz = r.z0 + r.uz * r.run;
        T.line([hx, hz], [hx + r.ux * 1.0, hz + r.uz * 1.0], DECK, DECK - 0.5, 3.2, 'jump');
        T.glowLine([hx + r.ux + r.uz * 1.6, hz + r.uz - r.ux * 1.6], [hx + r.ux - r.uz * 1.6, hz + r.uz + r.ux * 1.6], DECK + 0.02, YELLOW, 0.2, 0.1);
        for (const k of [0.3, 0.55, 0.8]) {                                                  // the arrows up it
          const m = T.sheet(T.CHEV_Y, 2.1, 1.05, r.x0 + r.ux * r.run * k, r.rise * k + 0.07, r.z0 + r.uz * r.run * k, 'up');
          m.rotation.set(-Math.PI / 2, 0, 0); m.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), r.slope); m.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), r.ang);
        }
      });
      // cover down low, and the one crate on each tower
      T.stack(12.4, 13.6, 1.25, 1, 2, ['amber']);
      T.stack(12.8, 2.4, 1.2, 2, 1, ['steel']);
      T.base = DECK; T.stack(11.9, 5.5, 1.15, 1, 1, ['amber']); T.base = 0;
      floorLines(T, [[[0, 12.6], [6, 12.6]], [[6, 12.6], [9.4, 9.2]], [[9.4, 9.2], [9.4, 0]]]);
      T.poi('Centre', 0, 5); T.poi('Spawn walkway', 6.5, 20, DECK); T.poi('Under the walkway', 6, 20);
      T.poi('Side tower', 13, 7, DECK); T.poi('Other side tower', -13, 7, DECK); T.poi('Lane roof', 21, 3, DECK); T.poi('Other lane roof', -21, 3, DECK);
      T.poi('Lane tunnel', 21.5, 0); T.poi('Flank lane', 21, 13); T.poi('Under the tower', 12.8, 6.5);
    },
  });
  MAP_MECH.super_flank = jumpMech(FLANK_JUMPS);
  window.SUPER_FLANK_JUMPS = FLANK_JUMPS;
  window.CROSSSHIFT_JUMPS = JUMPS;
})();
