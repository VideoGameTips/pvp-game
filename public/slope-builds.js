// Slanted structures on the Vastlands mountainsides: cable cars up to the peaks, incline railways, stairways to lookout decks on
// stilts, steep-roofed cabins and sloped concrete gun bunkers. public/vast-maps.js calls build() once the land exists. Everything
// is found from the land itself, placed on one half and turned round for the other, so both teams get the same.
window.PVP_SLOPES = (() => {
'use strict';
const PI = Math.PI;

function canvas(draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); let s = 977;
  draw(x, () => ((s = (s * 16807) % 2147483647) / 2147483647));
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const speckle = (x, R, base, n) => { x.fillStyle = base; x.fillRect(0, 0, 128, 128); for (let i = 0; i < n; i++) { x.fillStyle = R() < .5 ? `rgba(0,0,0,${R() * .18})` : `rgba(255,255,255,${R() * .12})`; x.fillRect(R() * 128, R() * 128, 1 + R() * 3, 1 + R() * 3); } };
let M = null;
function mats() {
  if (M) return M;
  const m = o => new THREE.MeshLambertMaterial(o);
  M = {
    wood: m({ map: canvas((x, R) => { speckle(x, R, '#80603a', 700); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(30,18,6,.55)'; x.fillRect(0, i * 16, 128, 2); x.fillRect(R() * 128, i * 16, 2, 16); } }) }),
    dark: m({ map: canvas((x, R) => speckle(x, R, '#4a3522', 900)) }),
    roof: m({ map: canvas((x, R) => { speckle(x, R, '#8a3b2c', 600); for (let i = 0; i < 16; i++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(i * 8, 0, 2, 128); x.fillStyle = 'rgba(255,200,180,.18)'; x.fillRect(i * 8 + 3, 0, 2, 128); } }, 2, 2) }),
    concrete: m({ map: canvas((x, R) => { speckle(x, R, '#8d8a80', 1600); for (let i = 0; i < 22; i++) { x.fillStyle = `rgba(40,36,28,${.08 + R() * .14})`; x.fillRect(R() * 128, R() * 90, 1 + R() * 3, 18 + R() * 40); } }, 2, 2) }),
    steel: m({ color: 0x6d757b }), black: m({ color: 0x14161a }), glass: m({ color: 0x6fa8c8 }), red: m({ color: 0xb3362a }), white: m({ color: 0xe6e2d6 }),
  };
  return M;
}

function build(group, T, colliders) {
  const m = mats(), clear = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const add = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.castShadow = o.receiveShadow = true; o.userData.themeDecor = true; group.add(o); return o; };
  const box = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = add(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
  // a square beam from one point to another
  const beam = (mat, a, b, w, h = w) => { const o = add(new THREE.BoxGeometry(w, h, a.distanceTo(b)), mat); o.position.copy(a).add(b).multiplyScalar(.5); o.lookAt(b); return o; };
  const solid = (x0, y0, z0, x1, y1, z1) => colliders.push(new THREE.Box3(V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1))));
  const post = (mat, x, z, top, w) => { const low = T(x, z) - .5; if (top - low > .1) box(mat, w, top - low, w, x, (top + low) / 2, z); };

  // ── finding room ─────────────────────────────────────────────────────
  const sites = T.sites ? Object.values(T.sites).flat() : [];
  const taken = [];
  for (const S of window.PVP_BASES?.mid || []) if (S.x !== undefined) for (let q = -S.strip / 2; q <= S.strip / 2; q += 30) taken.push([S.x, S.z + q, S.R + 16]);   // not on an outpost
  const busy = (x, z, r) => (Math.abs(z) > 140 && Math.abs(z) < 340 && Math.abs(x) < 135) || sites.some(([sx, sz]) => Math.min(Math.hypot(x - sx, z - sz), Math.hypot(x + sx, z + sz)) < r + 40)
    || taken.some(([tx, tz, tr]) => Math.min(Math.hypot(x - tx, z - tz), Math.hypot(x + tx, z + tz)) < r + tr)
    || (!!T.airfield && T.airfield(x, z) < 10);                              // nothing strung across a runway
  // A straight climb of `len` metres running east or west: the one that gains the most height without dipping
  function climb(len, minGain, maxGrade, taper = 0) {
    let best = null, score = minGain;
    for (let z = 12; z <= 430; z += 11) for (let x = -400; x <= 400; x += 11) for (const dir of [1, -1]) {
      const top = x + dir * len;
      if (Math.abs(top) > 425 || Math.abs(x) < 26) continue;
      const y0 = T(x, z), gain = T(top, z) - y0;
      if (gain <= score || gain / len > maxGrade || y0 > 46) continue;
      let ok = true, last = y0;
      for (let i = 1; i <= 8 && ok; i++) { const px = x + dir * len * i / 8, h = T(px, z); ok = h > last - 3 && h < y0 + gain * i / 8 + 7 && !busy(px, z, taper); last = h; }
      if (ok && !busy(x, z, taper) && !busy((x + top) / 2, z, len / 2 * .8)) { score = gain; best = { x, z, dir, len, y0, y1: T(top, z) }; }
    }
    if (best) taken.push([best.x + best.dir * len / 2, best.z, len / 2 + 6]);
    return best;
  }
  // A shelf on a hillside: sloping ground that faces east or west
  function shelf(r, seed) {
    let best = null, score = 0;
    for (let z = 14 + (seed % 5) * 3; z <= 440; z += 13) for (let x = -390 + (seed % 7) * 2; x <= 390; x += 13) {
      if (busy(x, z, r + 6)) continue;
      const h = T(x, z), gx = (T(x + 7, z) - T(x - 7, z)) / 14, gz = (T(x, z + 7) - T(x, z - 7)) / 14;
      if (Math.abs(gx) < .22 || Math.abs(gx) > .75 || Math.abs(gz) > .3 || h < 7 || h > 100) continue;
      const sc = 100 - Math.abs(h - 20) - Math.abs(gz) * 60 + ((Math.sin(x * 12.9 + z * 78.2 + seed) * 43758) % 1) * 26;   // (scattered, not in a row)
      if (sc > score) { score = sc; best = { x, z, down: gx > 0 ? -1 : 1 }; }
    }
    if (best) taken.push([best.x, best.z, r + 26]);
    return best;
  }
  const both = fn => { for (const s of [1, -1]) fn(s); };
  const movers = [];

  // ── a small roof that slants one way, on four posts ──────────────────
  function shed(cx, y, cz, w, d, dir) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(m.dark, .22, sx === dir ? 3.4 : 2.6, .22, cx + sx * (w / 2 - .2), y + (sx === dir ? 1.7 : 1.3), cz + sz * (d / 2 - .2));
    const rise = .8, len = Math.hypot(w + 1, rise);
    box(m.roof, len, .16, d + 1, cx, y + 3.1, cz, 0, 0, dir * Math.atan2(rise, w));
  }

  // ── cable car ────────────────────────────────────────────────────────
  function cableCar(line) {
    both(s => {
      const x0 = s * line.x, z = s * line.z, dir = s * line.dir, x1 = x0 + dir * line.len, n = Math.max(2, Math.round(line.len / 46)), tops = [];
      for (let i = 0; i <= n; i++) {
        const x = x0 + dir * line.len * i / n, end = i === 0 || i === n, g = T(x, z), top = g + (end ? 6 : 13);
        tops.push(V(x, top, z));
        const spread = end ? 2.6 : 2.2, reach = end ? 2.6 : .5;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
          const foot = V(x + sx * spread, T(x + sx * spread, z + sz * spread) - .4, z + sz * spread);
          beam(m.steel, foot, V(x + sx * reach, top, z + sz * reach), .24);
        }
        if (!end) for (let k = 1; k < 4; k++) { const y = g + (top - g) * k / 4, w = spread - (spread - reach) * k / 4; for (const q of [-1, 1]) { box(m.steel, w * 2, .12, .12, x, y, z + q * w); box(m.steel, .12, .12, w * 2, x + q * w, y, z); } }
        box(m.red, .5, .4, 7, x, top + .1, z);
        for (const q of [-1, 1]) box(m.black, 1.1, .5, .3, x, top + .2, z + q * 3);
        solid(x - 1, g - 1, z - 1, x + 1, g + 3, z + 1);
        clear.push([x, z, 7]);
      }
      for (const lane of [-3, 3]) for (let i = 0; i < n; i++) {
        let from = tops[i].clone().add(V(0, .3, lane));
        for (let k = 1; k <= 4; k++) { const u = k / 4, p = tops[i].clone().lerp(tops[i + 1], u); p.y += .3 - Math.sin(u * PI) * 1.4; p.z += lane; beam(m.black, from, p, .09); from = p; }
      }
      for (const [x, way] of [[x0 - dir * 3, -dir], [x1 + dir * 3, dir]]) {              // the two stations
        const y = T(x, z) + .25;
        box(m.concrete, 7, .6, 10, x, y - .1, z); shed(x, y, z, 6, 9, way);
        box(m.wood, .3, 2.6, 9, x + way * 2.8, y + 1.5, z); box(m.glass, .34, .9, 3, x + way * 2.8, y + 1.8, z);
        solid(x + way * 2.6, y - 1, z - 4.5, x + way * 3, y + 3, z + 4.5);
        clear.push([x, z, 9]);
      }
      for (const lane of [-3, 3]) {                                                       // one cabin going up, one coming down
        const car = new THREE.Group();
        const part = (mat, w, h, d, x, y, zz) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, zz); o.castShadow = true; car.add(o); return o; };
        part(m.red, 2.6, 1.1, 2.1, 0, -3.6, 0); part(m.glass, 2.5, .9, 2.0, 0, -2.6, 0); part(m.white, 2.8, .22, 2.3, 0, -2.0, 0);
        for (const sx of [-1.25, 0, 1.25]) for (const sz of [-1, 1]) part(m.red, .12, .95, .12, sx, -2.6, sz);
        part(m.steel, .16, 1.9, .16, 0, -1.0, 0); part(m.black, 1.0, .25, .25, 0, 0, 0);
        group.add(car);
        movers.push({ car, pts: tops.map(p => p.clone().add(V(0, .3, lane))), phase: lane > 0 ? 0 : 1, speed: 7 / line.len, sag: 1.4 });
      }
    });
  }

  // ── incline railway ──────────────────────────────────────────────────
  function railway(line) {
    both(s => {
      const x0 = s * line.x, z = s * line.z, dir = s * line.dir, n = Math.ceil(line.len / 6), pts = [];
      for (let i = 0; i <= n; i++) { const x = x0 + dir * line.len * i / n, y = Math.max(T(x0, z) + 1 + (T(x0 + dir * line.len, z) - T(x0, z)) * i / n, T(x, z) + .8, T(x, z - 1.6) + .5, T(x, z + 1.6) + .5); pts.push(V(x, y, z)); }
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[i + 1];
        for (const q of [-.8, .8]) beam(m.steel, a.clone().add(V(0, .18, q)), b.clone().add(V(0, .18, q)), .14, .2);
        for (const q of [-1.2, 1.2]) beam(m.dark, a.clone().add(V(0, -.2, q)), b.clone().add(V(0, -.2, q)), .28, .36);
        for (let k = 0; k < 5; k++) { const p = a.clone().lerp(b, k / 5); box(m.wood, .45, .14, 3, p.x, p.y, p.z); }
        for (const q of [-1.2, 1.2]) post(m.dark, a.x, z + q, a.y - .2, .32);
        if (a.y - T(a.x, z) > 1.6) { beam(m.dark, V(a.x, T(a.x, z - 1.2), z - 1.2), V(a.x, a.y - .3, z + 1.2), .16); beam(m.dark, V(a.x, T(a.x, z + 1.2), z + 1.2), V(a.x, a.y - .3, z - 1.2), .16); }
        solid(a.x, Math.min(T(a.x, z), T(b.x, z)) - 1, z - 1.3, b.x, Math.min(a.y, b.y), z + 1.3);
        clear.push([(a.x + b.x) / 2, z, 5]);
      }
      const top = pts[n], hx = top.x + dir * 4.5, hy = Math.max(top.y - .3, T(hx, z));       // winding house at the top
      box(m.concrete, 6, 1.2, 7, hx, hy - .5, z); box(m.wood, 4.6, 2.8, 5.6, hx, hy + 1.5, z);
      for (const q of [-1, 1]) box(m.roof, 6, .18, 3.6, hx, hy + 3.6, z + q * 1.55, q * .48, 0, 0);
      box(m.black, .2, 1.4, 1.4, hx - dir * 2.35, hy + 1.3, z); solid(hx - 2.3, hy - 2, z - 2.8, hx + 2.3, hy + 3, z + 2.8);
      clear.push([hx, z, 8]);
      const car = new THREE.Group();                                                        // the car: a level floor on a slanted frame
      const part = (mat, w, h, d, x, y, zz, rz = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, zz); o.rotation.z = rz; o.castShadow = true; car.add(o); return o; };
      const tilt = Math.atan2(pts[n].y - pts[0].y, line.len) * dir;
      part(m.steel, 5.4, .3, 2.2, 0, .5, 0, tilt); part(m.dark, 3.4, .25, 2.4, 0, 1.5, 0);
      part(m.red, 3.4, .9, .14, 0, 2.05, 1.15); part(m.red, 3.4, .9, .14, 0, 2.05, -1.15); part(m.red, .14, .9, 2.4, -1.65, 2.05, 0); part(m.red, .14, .9, 2.4, 1.65, 2.05, 0);
      for (const sx of [-1.6, 1.6]) for (const sz of [-1.1, 1.1]) part(m.steel, .1, 1.3, .1, sx, 3.1, sz);
      part(m.white, 3.7, .16, 2.7, 0, 3.8, 0);
      for (const sx of [-1, 1]) part(m.steel, .16, 1.1 + sx * dir * Math.tan(tilt) * dir * 1.4, 1.8, sx * 1.3, 1.0, 0);
      group.add(car);
      movers.push({ car, pts, phase: s > 0 ? 0 : 1, speed: 4 / line.len, sag: 0 });
    });
  }

  // ── stairway up to a lookout deck on stilts ──────────────────────────
  function stairway(line) {
    both(s => {
      const x0 = s * line.x, z = s * line.z, dir = s * line.dir, y0 = T(x0, z), y1 = T(x0 + dir * line.len, z) + 2.5;
      const n = Math.max(Math.ceil((y1 - y0) / .3), Math.ceil(line.len / 1.1)), run = line.len / n;
      let prev = V(x0, y0, z), h = y0;
      for (let i = 0; i < n; i++) {
        const xa = x0 + dir * run * i, xb = xa + dir * run, mid = (xa + xb) / 2;
        h = Math.min(h + .42, Math.max(y0 + (y1 - y0) * (i + 1) / n, T(mid, z) + .15));    // never a step too tall to walk up
        box(m.wood, run + .1, .14, 2.6, mid, h - .07, z);
        solid(xa, h - .5, z - 1.3, xb, h, z + 1.3);
        if (i % 4 === 3 || i === n - 1) {
          const p = V(xb, h, z);
          for (const q of [-1.15, 1.15]) {
            beam(m.dark, prev.clone().add(V(0, -.3, q)), p.clone().add(V(0, -.3, q)), .2, .34);
            post(m.dark, xb, z + q, h - .3, .24);
            box(m.dark, .12, 1.15, .12, xb, h + .55, z + q);
            beam(m.wood, prev.clone().add(V(0, 1.1, q)), p.clone().add(V(0, 1.1, q)), .1, .12);
          }
          prev = p;
          clear.push([xb, z, 4]);
        }
      }
      const cx = x0 + dir * (line.len + 5);                                                // the deck
      box(m.wood, 10, .35, 10, cx, h - .18, z); solid(cx - 5, h - .6, z - 5, cx + 5, h, z + 5);
      for (const sx of [-4.5, 0, 4.5]) for (const sz of [-4.5, 0, 4.5]) post(m.dark, cx + sx, z + sz, h - .3, .34);
      for (const q of [-4.5, 4.5]) for (const sx of [-4.5, 0]) { const a = cx + sx, b = a + 4.5; if (h - T(a, z + q) > 2) { beam(m.dark, V(a, T(a, z + q), z + q), V(b, h - .5, z + q), .16); beam(m.dark, V(a, h - .5, z + q), V(b, T(b, z + q), z + q), .16); } }
      for (let k = -4.8; k <= 4.8; k += 1.6) {
        for (const [px, pz] of [[cx + k, z - 4.8], [cx + k, z + 4.8], [cx + dir * 4.8, z + k]]) box(m.dark, .12, 1.15, .12, px, h + .57, pz);
      }
      for (const q of [-4.8, 4.8]) { box(m.wood, 9.8, .14, .14, cx, h + 1.15, z + q); solid(cx - 5, h, z + q - .08, cx + 5, h + 1.15, z + q + .08); }
      box(m.wood, .14, .14, 9.8, cx + dir * 4.8, h + 1.15, z); solid(cx + dir * 4.72, h, z - 5, cx + dir * 4.88, h + 1.15, z + 5);
      shed(cx + dir * 2, h, z, 4.5, 5, dir);
      clear.push([cx, z, 10]);
    });
  }

  // ── steep-roofed cabin ───────────────────────────────────────────────
  function cabin(spot) {
    both(s => {
      const x = s * spot.x, z = s * spot.z, f = s * spot.down, floor = Math.max(T(x - f * 3.5, z), T(x, z)) + .4;   // f: the way the front faces
      const low = Math.min(T(x + f * 4, z - 4), T(x + f * 4, z + 4), T(x - f * 4, z)) - .6;
      box(m.concrete, 8, floor - low, 8, x, (floor + low) / 2, z); solid(x - 4, low, z - 4, x + 4, floor, z + 4);
      for (const q of [-1, 1]) {
        box(m.roof, 9.4, .24, 7.4, x, floor + 3.0, z + q * 2.05, q * .98, 0, 0);
        box(m.dark, 9.6, .2, .2, x, floor + .2, z + q * 4.05);
      }
      box(m.dark, 9.8, .3, .3, x, floor + 6.15, z);
      const tri = new THREE.Shape(); tri.moveTo(-3.6, 0); tri.lineTo(3.6, 0); tri.lineTo(0, 5.6); tri.closePath();
      for (const end of [-1, 1]) { const g = add(new THREE.ExtrudeGeometry(tri, { depth: .25, bevelEnabled: false }), m.wood); g.rotation.y = PI / 2; g.position.set(x + end * 3.9 - .12, floor, z); }
      box(m.black, .34, 2.2, 1.2, x + f * 4.0, floor + 1.1, z); for (const q of [-1.7, 1.7]) box(m.glass, .34, .9, .9, x + f * 4.0, floor + 1.5, z + q);
      box(m.glass, .34, .8, 1.0, x + f * 4.0, floor + 3.4, z);
      box(m.concrete, .8, 3, .8, x - f * 2, floor + 4.8, z + 1.6);
      solid(x - 4, floor, z - 2.6, x + 4, floor + 4, z + 2.6);
      const px = x + f * 5.6;                                                              // porch on stilts
      box(m.wood, 3.2, .22, 8, px, floor - .11, z); solid(px - 1.6, floor - .4, z - 4, px + 1.6, floor, z + 4);
      for (const q of [-3.8, -1.3, 1.3, 3.8]) { post(m.dark, px + f * 1.45, z + q, floor - .2, .26); box(m.dark, .12, 1, .12, px + f * 1.45, floor + .5, z + q); }
      box(m.wood, .14, .14, 8, px + f * 1.45, floor + 1.05, z);
      clear.push([x, z, 11]);
    });
  }

  // ── sloped concrete gun bunker dug into the hillside ─────────────────
  function wedge(spot) {
    both(s => {
      const x = s * spot.x, z = s * spot.z, f = s * spot.down;
      const floor = Math.max(T(x, z), T(x + f * 3, z)) - .3, low = Math.min(T(x + f * 6, z - 6), T(x + f * 6, z + 6)) - 1;
      // side view, +x toward the valley
      const prism = (pts, depth, mat, at) => { const sh = new THREE.Shape(); pts.forEach(([a, b], i) => (i ? sh.lineTo(a * f, b) : sh.moveTo(a * f, b))); sh.closePath(); const o = add(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: .08, bevelSize: .08, bevelSegments: 1 }), mat); o.position.set(x, floor, at - depth / 2); return o; };
      prism([[-4.5, low - floor], [6.2, low - floor], [6.2, .2], [2.4, 3.3], [-4.5, 3.3]], 11, m.concrete, z);
      prism([[-4.8, 3.3], [3.1, 3.3], [2.6, 3.9], [-4.8, 4.3]], 12.2, m.concrete, z);
      for (const q of [-5.8, 5.8]) prism([[-4.5, low - floor], [7.6, low - floor], [7.6, .6], [2.8, 3.6], [-4.5, 3.6]], .7, m.concrete, z + q);
      const slant = Math.atan2(3.8, 3.1);
      for (const q of [-2.8, 2.8]) {
        box(m.black, .5, .55, 3.6, x + f * 3.95, floor + 2.1, z + q, 0, 0, f * slant);
        const gun = add(new THREE.CylinderGeometry(.09, .11, 2.6, 8), m.black); gun.rotation.z = -f * PI / 2; gun.position.set(x + f * 4.9, floor + 2.1, z + q);
      }
      for (let k = -5; k <= 5; k += 1.25) box(m.dark, .9, .5, 1.1, x - f * 1.5 + ((k * 7) % 3) * .2, floor + 4.5, z + k);
      solid(x - f * 4.5, low, z - 5.5, x + f * 4.2, floor + 1.7, z + 5.5);
      solid(x - f * 4.5, floor + 1.7, z - 5.5, x + f * 2.6, floor + 4.2, z + 5.5);
      clear.push([x, z, 10]);
    });
  }

  // ── lay them out ─────────────────────────────────────────────────────
  for (let i = 0; i < 3; i++) { const line = climb(170, 16, .8) || climb(120, 10, .8); if (line) cableCar(line); }
  for (let i = 0; i < 3; i++) { const rail = climb(96, 14, .7) || climb(70, 9, .7); if (rail) railway(rail); }
  for (let i = 0; i < 4; i++) { const stair = climb(52, 10, .6, 2) || climb(36, 6, .6, 2); if (stair) stairway(stair); }
  for (let i = 0; i < 8; i++) { const spot = shelf(8, 3 + i * 11); if (spot) wedge(spot); }
  for (let i = 0; i < 12; i++) { const spot = shelf(8, 40 + i * 13); if (spot) cabin(spot); }

  // the cars keep moving while the map is on screen
  const clock = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial());
  clock.frustumCulled = false; clock.userData.themeDecor = true; clock.userData.mover = true;
  clock.onBeforeRender = () => {
    const t = Date.now() / 1000;
    for (const mv of movers) {
      let u = (t * mv.speed + mv.phase) % 2; if (u > 1) u = 2 - u;                         // there and back
      const f = u * (mv.pts.length - 1), i = Math.min(mv.pts.length - 2, Math.floor(f)), k = f - i;
      mv.car.position.lerpVectors(mv.pts[i], mv.pts[i + 1], k); mv.car.position.y -= Math.sin(k * PI) * mv.sag;
      mv.car.updateMatrixWorld(true);
    }
  };
  group.add(clock); clock.onBeforeRender();
  return clear;
}

return { build };
})();
