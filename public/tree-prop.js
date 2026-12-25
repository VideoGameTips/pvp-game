// 🌲 THE TREE PROP: pines and oaks built from a real trunk, limbs and hundreds of leaf cards painted on a canvas, plus a flat
// stand-in of each for the far distance. Used by plantProps (public/map-kit.js). Everything is made here, no files to load.
(() => {
  'use strict';
  const HEIGHT = { pine: 14, spruce: 15, oak: 11.5 };
  const stroke = (g, x0, y0, x1, y1, ink, wide) => { g.strokeStyle = ink; g.lineWidth = wide; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const pickOf = (r, a) => a[Math.floor(r() * a.length)];

  // one bough, seen from above: stem, side twigs, and needles all along them
  const needleTex = () => paintedTexture(512, 256, g => {
    const r = seeded(11), inks = ['#1f4a22', '#2a5a28', '#346a2e', '#3f7a34', '#24512a'];
    g.lineCap = 'round';
    const needles = (x0, y0, x1, y1, len, n) => { const a = Math.atan2(y1 - y0, x1 - x0);
      for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, l = len * (1 - t * 0.5) * (0.7 + r() * 0.5);
        for (const s of [-1, 1]) { const na = a + s * (0.7 + r() * 0.5); stroke(g, x, y, x + Math.cos(na) * l, y + Math.sin(na) * l, pickOf(r, inks), 3.2); } } };
    for (let i = 0; i < 13; i++) { const t = 0.04 + i / 14, x = 512 * t, l = (1 - t) * 150 + 34;
      for (const s of [-1, 1]) { const ex = x + l * 0.62, ey = 128 + s * l * 0.68; stroke(g, x, 128, ex, ey, '#4a3624', 3.5); needles(x, 128, ex, ey, 30, 20); } }
    stroke(g, 0, 128, 500, 128, '#4a3624', 8); needles(0, 128, 504, 128, 34, 60);
  });
  // a spray of broad leaves
  const leafTex = () => paintedTexture(256, 256, g => {
    const r = seeded(23), inks = ['#2f5f22', '#3f7428', '#53882f', '#689a37', '#477a2a'];
    for (let i = 0; i < 9; i++) { const a = r() * 6.28; stroke(g, 128, 128, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92, '#4d3b28', 3); }
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.28, d = Math.sqrt(r()) * 114, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = pickOf(r, inks); g.beginPath(); g.ellipse(0, 0, 9 + r() * 4, 4.5 + r() * 2, 0, 0, 6.29); g.fill();
      stroke(g, -8, 0, 8, 0, 'rgba(20,40,10,.35)', 1); g.restore();
    }
  });
  const barkTex = () => { const t = paintedTexture(128, 256, (g, w, h) => {
    const r = seeded(5); g.fillStyle = '#5c4532'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, l = 8 + r() * 36; stroke(g, x, y, x + (r() - 0.5) * 5, y + l, pickOf(r, ['#32251a', '#6f563f', '#4a3727', '#81684e']), 1 + r() * 3); }
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // the far stand-ins: the whole tree seen from the side
  const farTex = kind => paintedTexture(256, 512, (g, w, h) => {
    const r = seeded(kind === 'oak' ? 41 : 37); g.lineCap = 'round';
    stroke(g, w / 2, h, w / 2, h * (kind === 'oak' ? 0.5 : 0.08), '#4a3626', kind === 'oak' ? 22 : 14);
    if (kind === 'oak') {
      const inks = ['#2f5f22', '#3f7428', '#53882f', '#477a2a'];
      const clumps = [[0.5, 0.2, 0.25], [0.29, 0.3, 0.23], [0.72, 0.28, 0.24], [0.5, 0.36, 0.3], [0.25, 0.45, 0.2], [0.74, 0.46, 0.22], [0.52, 0.52, 0.22]];   // lumpy, not a ball
      for (let i = 0; i < 3400; i++) { const [cx, cy, size] = pickOf(r, clumps), a = r() * 6.28, d = Math.sqrt(r()) * size * w, x = cx * w + Math.cos(a) * d, y = cy * h + Math.sin(a) * d;
        g.fillStyle = pickOf(r, inks); g.beginPath(); g.ellipse(x, y, 6, 4, r() * 3, 0, 6.29); g.fill(); }
    } else {
      const inks = ['#1f4a22', '#2a5a28', '#346a2e', '#24512a'];
      for (let y = h * 0.03; y < h * 0.86; y += 5) { const t = y / (h * 0.86), half = (6 + t * w * 0.46) * (0.72 + r() * 0.34);
        for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const l = half * (0.35 + r() * 0.65), x = w / 2 + s * l * (k / 7); stroke(g, x, y + (k / 7) * 9, x + s * l * 0.3, y + 10 + r() * 12, pickOf(r, inks), 5); } }
    }
  });

  // Eyes inside a crown see nothing but green. So the leaves of that one tree fade away while you are in it; its trunk and limbs stay.
  // q: 1 where the crown ends, less inside it. (h: how far the eye is from the trunk, y: how far above its foot; both for a tree of size 1)
  const CROWN = { pine: 'y < 0.9 || y > 15.0 ? 9.0 : h / (4.3 * pow(1.0 - y / 15.0, 0.7) + 0.6)', oak: 'length(vec2(h / 5.4, (y - 7.9) / 4.2))' };
  const clearInside = (mat, kind) => {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = 'varying float vGone;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vGone = 0.0;
        #ifdef USE_INSTANCING
          mat4 stands = modelViewMatrix * instanceMatrix;
          float size = length(instanceMatrix[1].xyz), y = dot(-stands[3].xyz, viewMatrix[1].xyz), h = length(stands[3].xyz + viewMatrix[1].xyz * y) / size;
          y /= size;
          vGone = 1.0 - smoothstep(1.0, 1.25, ${CROWN[kind]});
        #endif`);
      sh.fragmentShader = 'varying float vGone;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
        if (vGone > fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))) discard;`);
    };
    mat.customProgramCacheKey = () => 'crown ' + kind;
    return mat;
  };

  const bows = m => window.PVP_BLAST?.bows(m, .045) || m;                       // (to the shock wave of a nuke)
  let MATS = null;
  function materials() {
    if (MATS) return MATS;
    const leafy = (map, opts) => new THREE.MeshLambertMaterial(Object.assign({ map, alphaTest: 0.38, vertexColors: true, emissive: 0x132410 }, opts));
    return (MATS = {
      bark: bows(new THREE.MeshLambertMaterial({ map: barkTex() })),
      pine: bows(clearInside(leafy(needleTex()), 'pine')), oak: bows(clearInside(leafy(leafTex()), 'oak')),
      farPine: leafy(farTex('pine'), { vertexColors: false, alphaTest: 0.45 }), farOak: leafy(farTex('oak'), { vertexColors: false, alphaTest: 0.45 }),
    });
  }

  // ── geometry ──
  function builder() {
    const pos = [], nor = [], uv = [], col = [], idx = [];
    return {
      // a strip of quads along `rows` of [left, right, u] points, seen from both sides and lit the same from each
      strip(rows, normal, shade) {
        for (const flip of [false, true]) {
          const base = pos.length / 3;
          for (const [a, b, u] of rows) for (const [p, v] of [[a, 0], [b, 1]]) { pos.push(p[0], p[1], p[2]); nor.push(normal[0], normal[1], normal[2]); uv.push(u, v); col.push(shade, shade, shade); }
          for (let i = 0; i < rows.length - 1; i++) { const k = base + i * 2; if (flip) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); else idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
        }
      },
      // a tapered limb from a to b
      limb(a, b, r0, r1, sides = 7) {
        const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(); d.normalize();
        const s = new THREE.Vector3(Math.abs(d.y) < 0.95 ? 0 : 1, Math.abs(d.y) < 0.95 ? 1 : 0, 0).cross(d).normalize(), t = d.clone().cross(s), base = pos.length / 3;
        for (const [c, rad, v] of [[a, r0, 0], [b, r1, len / 2.5]]) for (let i = 0; i <= sides; i++) {
          const q = i / sides * Math.PI * 2, nx = s.x * Math.cos(q) + t.x * Math.sin(q), ny = s.y * Math.cos(q) + t.y * Math.sin(q), nz = s.z * Math.cos(q) + t.z * Math.sin(q);
          pos.push(c[0] + nx * rad, c[1] + ny * rad, c[2] + nz * rad); nor.push(nx, ny, nz); uv.push(i / sides * 2, v); col.push(1, 1, 1);
        }
        for (let i = 0; i < sides; i++) { const k = base + i, m = k + sides + 1; idx.push(k, k + 1, m, k + 1, m + 1, m); }
      },
      done() {
        const g = new THREE.BufferGeometry();
        for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
        g.setIndex(idx); g.computeBoundingSphere(); return g;
      },
    };
  }
  const unit = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  // a pine or spruce: whorls of boughs, longer and more drooping toward the foot
  // light: for the trees across the field, with half of the leaves, each of them wider
  function conifer(kind, seed, light) {
    const r = seeded(seed), H = HEIGHT[kind], wood = builder(), leaves = builder(), spruce = kind === 'spruce';
    const lean = [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3], axis = y => [lean[0] * (y / H), y, lean[1] * (y / H)];
    wood.limb([0, -0.6, 0], axis(0.5), 0.56, 0.36, 9);
    const parts = light ? 2 : 5;
    for (let i = 0; i < parts; i++) { const y0 = 0.5 + (H - 0.9) * i / parts, y1 = 0.5 + (H - 0.9) * (i + 1) / parts; wood.limb(axis(y0), axis(y1), 0.36 * (1 - y0 / H) + 0.02, 0.36 * (1 - y1 / H) + 0.02, light ? 5 : 9); }
    const foot = spruce ? 1.5 : 3.4, levels = light ? 15 : spruce ? 21 : 17;
    for (let l = 0; l < levels; l++) {
      const t = l / levels, y = foot + (H - 0.7 - foot) * t, count = 6, spin = r() * 6.28;
      for (let b = 0; b < count; b++) {
        const a = spin + b / count * 6.28 + (r() - 0.5) * 0.5, long = (Math.pow(1 - t, spruce ? 0.9 : 0.7) * (spruce ? 3.3 : 3.7) + 0.55) * (0.75 + r() * 0.4);
        const dx = Math.cos(a), dz = Math.sin(a), at = axis(y + (r() - 0.5) * 0.45), droop = (spruce ? 0.34 : 0.2) * (1 - t * 0.6);
        const spine = [[0, 0], [0.55, -droop * 0.7], [1, -droop * 0.75 + 0.04]].map(([u, dy]) => [u, [at[0] + dx * long * u, at[1] + long * dy, at[2] + dz * long * u]]);
        if (long > 1.4 && !light) wood.limb(spine[0][1], spine[1][1], 0.06, 0.02, 4);
        for (const roll of light ? [b % 2 ? 0.5 : -0.5] : [0.5 + r() * 0.3, -0.6 - r() * 0.3]) {          // two blades at different tilts, so it is not paper-thin from any side
          const half = long * (light ? 0.56 : 0.33), sx = -dz * Math.cos(roll), sz = dx * Math.cos(roll), sy = Math.sin(roll);
          leaves.strip(spine.map(([u, p]) => { const w = half * (u === 1 ? 0.45 : 1); return [[p[0] - sx * w, p[1] - sy * w, p[2] - sz * w], [p[0] + sx * w, p[1] + sy * w, p[2] + sz * w], u]; }),
            unit(dx * 0.6, 0.8, dz * 0.6), 0.62 + t * 0.42 + r() * 0.12);
        }
      }
    }
    for (const a of [0, 1.57]) { const sx = Math.cos(a) * 0.55, sz = Math.sin(a) * 0.55; leaves.strip([[[-sx, H - 1.7, -sz], [sx, H - 1.7, sz], 0], [[lean[0] - sx * 0.1, H + 0.35, lean[1] - sz * 0.1], [lean[0] + sx * 0.1, H + 0.35, lean[1] + sz * 0.1], 1]], [0, 1, 0], 1.05); }
    return { wood: wood.done(), leaves: leaves.done(), height: H, leaf: 'pine' };
  }
  // an oak: a stout trunk that splits into limbs, under a broad crown of leaf sprays
  function oak(seed, light) {
    const r = seeded(seed), wood = builder(), leaves = builder(), crown = [0, 7.9, 0];
    wood.limb([0, -0.6, 0], [0, 0.6, 0], 0.72, 0.46, 10); wood.limb([0, 0.6, 0], [0.12, 3.6, -0.08], 0.46, 0.33, 10);
    const tips = [];
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 6.28 + r() * 0.7, out = 1.3 + r() * 1.2, mid = [Math.cos(a) * out, 5.2 + r() * 1.3, Math.sin(a) * out], tip = [Math.cos(a) * (out + 1.3 + r()), mid[1] + 1.1 + r() * 1.6, Math.sin(a) * (out + 1.3 + r())];
      wood.limb([0.1, 3.2 + r() * 0.7, -0.05], mid, 0.24, 0.13, 6); wood.limb(mid, tip, 0.13, 0.04, 5); tips.push(mid, tip);
    }
    wood.limb([0.12, 3.6, -0.08], [0, 8.6, 0], 0.3, 0.05, 7);
    const spray = (c, size) => {
      const n = unit(c[0] - crown[0], (c[1] - crown[1]) * 1.2 + 1.4, c[2] - crown[2]), shade = 0.6 + Math.max(0, Math.min(0.55, (c[1] - 5) / 10)) + r() * 0.12;
      for (let k = 0; k < (light ? 2 : 3); k++) {
        const u = unit(r() - 0.5, (r() - 0.5) * (k ? 1.6 : 0.4), r() - 0.5), v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).cross(new THREE.Vector3(...u)).normalize(), h = size / 2;
        leaves.strip([-1, 1].map((s, i) => [[c[0] + u[0] * h * s - v.x * h, c[1] + u[1] * h * s - v.y * h, c[2] + u[2] * h * s - v.z * h], [c[0] + u[0] * h * s + v.x * h, c[1] + u[1] * h * s + v.y * h, c[2] + u[2] * h * s + v.z * h], i]), n, shade);
      }
    };
    for (const t of tips) spray(t, 2.5 + r() * 0.6);
    for (let i = 0; i < (light ? 34 : 70); i++) { const a = r() * 6.28, q = Math.acos(2 * r() - 1), d = 0.45 + Math.pow(r(), 0.4) * 0.55; spray([Math.sin(q) * Math.cos(a) * 4.2 * d, crown[1] + Math.cos(q) * 2.9 * d, Math.sin(q) * Math.sin(a) * 4.2 * d], (1.9 + r() * 0.9) * (light ? 1.4 : 1)); }
    return { wood: wood.done(), leaves: leaves.done(), height: HEIGHT.oak, leaf: 'oak' };
  }
  // two crossed flats for the far distance, lit from above like the crown of the real one
  function far(kind) {
    const H = kind === 'oak' ? HEIGHT.oak : HEIGHT.pine + 0.4, half = H * (kind === 'oak' ? 0.42 : 0.3), b = builder();
    for (const a of [0.3, 1.87]) { const x = Math.cos(a) * half, z = Math.sin(a) * half;
      b.strip([[[-x, 0, -z], [-x, H, -z], 0], [[x, 0, z], [x, H, z], 1]], unit(0, 1, 0.2), 1); }
    return b.done();
  }
  const make = (kind, seed = 1, light = false) => kind === 'oak' ? oak(100 + seed, light) : conifer(kind, (kind === 'spruce' ? 300 : 200) + seed, light);

  window.PVP_TREE = { make, far, materials, bows, HEIGHT };
})();
