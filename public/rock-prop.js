// 🪨 THE ROCK PROP: boulders, layered slabs and crags. Each starts as a ball, gets broken along flat faces, roughened, then painted
// with darker crevices, pale lichen and moss on top. make() gives one that exactly fills a box 2 x 2 x 2, so the game can stretch
// it to any size. Used by Vastlands (public/vast-maps.js).
(() => {
  'use strict';
  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (i, j, k) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1440662683); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smooth = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const noise = (x, y, z) => {                                                                             // -1..1
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(x - i), v = smooth(y - j), w = smooth(z - k);
    const at = (dk) => mix(mix(hash(i, j, k + dk), hash(i + 1, j, k + dk), u), mix(hash(i, j + 1, k + dk), hash(i + 1, j + 1, k + dk), u), v);
    return mix(at(0), at(1), w) * 2 - 1;
  };
  const KINDS = { boulder: { cuts: 11, deep: 0.62, rough: 0.16, strata: 0 }, slab: { cuts: 8, deep: 0.66, rough: 0.1, strata: 5 }, crag: { cuts: 15, deep: 0.55, rough: 0.2, strata: 0 } };

  function make(kind = 'boulder', seed = 1, detail = 7) {
    const K = KINDS[kind] || KINDS.boulder, r = seeded(seed * 97 + kind.length), geo = new THREE.IcosahedronGeometry(1, detail), p = geo.attributes.position;
    const cuts = [];
    for (let i = 0; i < K.cuts; i++) { const u = r() * 2 - 1, a = r() * 6.28, s = Math.sqrt(1 - u * u); cuts.push([s * Math.cos(a), u, s * Math.sin(a), K.deep + r() * 0.3]); }
    const off = r() * 40, dents = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {                                                                    // (depends only on where the point is, so shared corners stay together)
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const lump = noise(x * 1.4 + off, y * 1.4, z * 1.4) * 0.3; x *= 1 + lump; y *= 1 + lump; z *= 1 + lump;
      for (const [nx, ny, nz, d] of cuts) { const over = x * nx + y * ny + z * nz - d; if (over > 0) { x -= nx * over; y -= ny * over; z -= nz * over; } }
      const n1 = noise(x * 3.1 + off, y * 3.1, z * 3.1), n2 = noise(x * 7.3, y * 7.3 + off, z * 7.3), crack = 1 - Math.min(1, Math.abs(noise(x * 2.2, y * 2.2, z * 2.2 + off)) * 7);
      const dent = n1 * K.rough + n2 * K.rough * 0.4 - Math.max(0, crack) * 0.07; dents[i] = dent;
      x *= 1 + dent; y *= 1 + dent; z *= 1 + dent;
      if (K.strata) { const q = y * K.strata, step = Math.floor(q) + smooth(Math.max(0, Math.min(1, (q - Math.floor(q) - 0.7) / 0.3))); const shelf = mix(q, step, 0.75) / K.strata; const pinch = 1 - (q - Math.floor(q) > 0.72 ? 0.09 : 0); y = shelf; x *= pinch; z *= pinch; }
      p.setXYZ(i, x, y, z);
    }
    geo.computeBoundingBox();
    const b = geo.boundingBox, cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, sx = 2 / (b.max.x - b.min.x), sy = 2 / (b.max.y - b.min.y), sz = 2 / (b.max.z - b.min.z);
    for (let i = 0; i < p.count; i++) p.setXYZ(i, (p.getX(i) - cx) * sx, (p.getY(i) - cy) * sy, (p.getZ(i) - cz) * sz);
    // shading: part flat facet, part rounded, so the broken faces stay crisp without looking like a die
    geo.computeVertexNormals();                                                                            // (no shared points here, so these are the flat ones)
    const n = geo.attributes.normal, round = new Map(), key = i => Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500);
    for (let i = 0; i < p.count; i++) { const k = key(i), s = round.get(k) || round.set(k, [0, 0, 0]).get(k); s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); }
    const col = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2), tone = [[0.46, 0.44, 0.41], [0.50, 0.45, 0.38], [0.40, 0.41, 0.42]][seed % 3];
    for (let f = 0; f < p.count; f += 3) {
      const fx = Math.abs(n.getX(f)), fy = Math.abs(n.getY(f)), fz = Math.abs(n.getZ(f));                 // lay the grain on each face from the side it faces
      for (let i = f; i < f + 3; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = round.get(key(i)), l = Math.hypot(s[0], s[1], s[2]) || 1;
        let nx = mix(n.getX(i), s[0] / l, 0.5), ny = mix(n.getY(i), s[1] / l, 0.5), nz = mix(n.getZ(i), s[2] / l, 0.5); const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
        n.setXYZ(i, nx, ny, nz);
        uv[i * 2] = (fx >= fy && fx >= fz ? z : x) * 0.55; uv[i * 2 + 1] = (fy >= fx && fy >= fz ? z : y) * 0.55;
        let c = tone.slice(); const shade = 1 + noise(x * 2.4 + off, y * 2.4, z * 2.4) * 0.22 + noise(x * 9, y * 9, z * 9) * 0.1 + Math.min(0, dents[i]) * 1.5 - Math.max(0, -y - 0.45) * 0.45;
        c = c.map(v => v * shade);
        if (noise(x * 4.2, y * 4.2 + off, z * 4.2) > 0.38) c = c.map((v, j) => mix(v, [0.66, 0.67, 0.55][j], 0.55));                       // lichen
        const moss = Math.max(0, Math.min(1, (ny - 0.45) * 2.6 + noise(x * 3 + 9, y * 3, z * 3) * 1.4 - 0.5));
        c = c.map((v, j) => mix(v, [0.20, 0.31, 0.09][j] * (1 + noise(x * 14, y * 14, z * 14) * 0.35), moss * 0.85));
        col.set(c, i * 3);
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.computeBoundingSphere();
    return geo;
  }

  let MAT = null;
  function material() {
    if (MAT) return MAT;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = seeded(61);
    g.fillStyle = '#dcdad6'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) { g.fillStyle = ['rgba(0,0,0,.16)', 'rgba(255,255,255,.4)', 'rgba(90,70,40,.14)', 'rgba(0,0,0,.08)'][Math.floor(r() * 4)]; g.fillRect(r() * 256, r() * 256, 1 + r() * 3.5, 1 + r() * 2.5); }
    for (let i = 0; i < 16; i++) {                                                                         // hairline cracks
      let x = r() * 256, y = r() * 256, a = r() * 6.28; g.strokeStyle = 'rgba(30,26,22,.32)'; g.lineWidth = 0.8 + r(); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 8; y += Math.sin(a) * 8; g.lineTo(x, y); } g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return (MAT = new THREE.MeshLambertMaterial({ map: t, vertexColors: true }));
  }

  window.PVP_ROCK = { make, material, KINDS: Object.keys(KINDS) };
})();
