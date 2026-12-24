(() => {
  'use strict';
  const { PX, seeded, texture, lit, fill, pick, speckle, courses, paint, kit } = DECOR;     // (decor-kit.js)

  // ───────────────────────────────────────────────── ALLEYS ────────────────────────────────────────────────
  // A night market in the rain: wet cobbles and puddles, four brick shops each its own colour, graffiti on the walls,
  // neon signs, awnings over the doors, strings of lights across the lanes, and the lit city beyond the walls.
  const cut = paintedTexture;                                       // a see-through picture (graffiti, puddles, posters)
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
  }
  dressMapWith('alleys', dressAlleys);
})();
