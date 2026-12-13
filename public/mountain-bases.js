// ⛰️ Outposts on the mountains of Vastlands (public/vast-maps.js). Each one has its summit cut flat, so the tip is not a spike and you
// can walk or drive onto it, then gets buildings and its own vehicles and guns (public/vehicles.js reads them). The map is the
// same turned half a circle, so every outpost has a twin. Far-off ones are for whoever takes a helicopter or a jet.
window.PVP_BASES = (() => {
'use strict';
const PI = Math.PI, CUT = .6, FILL = .78;      // how steep the land may be leaving a plateau, going up and going down
// [type, about x, about z, plateau radius]; `strip` is a runway running north to south
const MID = [
  ['battery', -138, 58, 24], ['radar', 142, 128, 22], ['roost', 264, 160, 22],
  ['airfield', -330, 90, 20, 110], ['fort', 300, 230, 34], ['guns', -260, 330, 30], ['snow', 40, 390, 28], ['ridge', -384, 192, 22],
];
const FAR = [['airfield', 1896, -828, 40, 240], ['heliport', -2036, -1280, 55], ['fort', -1400, 928, 55]];
// what each kind of outpost has parked on it: [vehicle, dx, dz, facing]
const PARK = {
  battery:  [['cannon', -10, 8, 0], ['cannon', 10, 8, 0]],
  radar:    [['aagun', -9, 8, 0]],
  roost:    [['gunheli', 4, 4, 0], ['howitzer', -13, -2, 0]],
  airfield: [['jet', 0, 45, 0], ['aagun', 9, -46, 0]],
  fort:     [['tank', -12, -2, 0], ['jeep', 10, 8, 0], ['cannon', 4, -16, 0]],
  guns:     [['howitzer', -13, 4, 0], ['heli', 12, -6, 0]],
  snow:     [['aagun', -12, 10, 0], ['heli', 8, -6, 0]],
  ridge:    [['jeep', 8, 6, 0], ['tank', -10, -8, 0]],
  heliport: [['heli', -24, 14, 0], ['gunheli', 22, 16, 0], ['aagun', 0, -30, 0]],
};
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const perches = [];                                  // vehicles waiting at the top of the tall ramps: [kind, x, z, facing, height]
const mid = MID.map(([type, ax, az, R, strip = 0]) => ({ type, ax, az, R, strip, search: 24 }));
const far = FAR.map(([type, ax, az, R, strip = 0]) => ({ type, ax, az, R, strip, search: 220, far: true }));

// Cut (and fill) a height grid so each outpost's summit is flat. `keep(x, z)` 0..1 protects the road and the start pads from being piled on.
function level(grid, nx, nz, cell, ox, oz, sites, keep) {
  for (const S of sites) {
    if (S.y !== undefined) continue;                     // found once: a second pass over the same land only levels it again
    let best = -1;
    for (let z = S.az - S.search; z <= S.az + S.search; z += cell) for (let x = S.ax - S.search; x <= S.ax + S.search; x += cell) {
      const i = Math.round((x + ox) / cell), j = Math.round((z + oz) / cell);
      if (i < 0 || j < 0 || i >= nx || j >= nz || grid[j * nx + i] <= best) continue;
      best = grid[j * nx + i]; S.x = i * cell - ox; S.z = j * cell - oz;
    }
    S.y = Math.max(4, best - (S.strip ? 9 : 4));
  }
  for (const S of sites) for (const side of [1, -1]) {
    const cx = side * S.x, cz = side * S.z, half = S.strip / 2, reach = S.R + half + 130;
    const i0 = Math.max(0, Math.floor((cx - reach + ox) / cell)), i1 = Math.min(nx - 1, Math.ceil((cx + reach + ox) / cell));
    const j0 = Math.max(0, Math.floor((cz - reach + oz) / cell)), j1 = Math.min(nz - 1, Math.ceil((cz + reach + oz) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * cell - ox, z = j * cell - oz;
      const d = Math.max(0, Math.hypot(x - cx, Math.max(0, Math.abs(z - cz) - half)) - S.R);
      const k = j * nx + i, low = S.y - FILL * d;
      let h = Math.min(grid[k], S.y + CUT * d);
      if (h < low) h += (low - h) * (d ? keep(x, z) : 1);
      grid[k] = h;
    }
  }
  // the flat tops once more, last: a taller neighbour's slopes must not leave bumps on them
  for (const S of sites) for (const side of [1, -1]) {
    const cx = side * S.x, cz = side * S.z, half = S.strip / 2;
    for (let j = Math.max(0, Math.floor((cz - half - S.R + oz) / cell)); j <= Math.min(nz - 1, Math.ceil((cz + half + S.R + oz) / cell)); j++) {
      for (let i = Math.max(0, Math.floor((cx - S.R + ox) / cell)); i <= Math.min(nx - 1, Math.ceil((cx + S.R + ox) / cell)); i++) {
        if (Math.hypot(i * cell - ox - cx, Math.max(0, Math.abs(j * cell - oz - cz) - half)) <= S.R) grid[j * nx + i] = S.y;
      }
    }
  }
}
// every vehicle parked on an outpost, both halves: [kind, x, z, facing]
function pads() {
  const out = [];
  for (const side of [1, -1]) for (const S of mid.concat(far)) {
    if (S.x === undefined) continue;
    const list = S.far && S.type === 'airfield' ? [['jet', 0, 90, 0], ['heli', 0, -90, 0]] : S.far && S.type === 'fort' ? [['tank', -18, 6, 0], ['jeep', 18, 10, 0], ['cannon', 0, -24, 0]] : PARK[S.type];
    for (const [kind, dx, dz, yaw] of list) out.push([kind, side * (S.x + dx), side * (S.z + dz), yaw + (side < 0 ? PI : 0)]);
  }
  return out.concat(perches);
}

// ── the buildings ──────────────────────────────────────────────────────
let M = null;
function mats() {
  if (M) return M;
  const m = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
  M = {
    wood: m(0x80603a), dark: m(0x453220), roof: m(0x8a3b2c), concrete: m(0x98958a), steel: m(0x6d757b), black: m(0x17191d), olive: m(0x59633c),
    canvas: m(0x8f8560, { side: THREE.DoubleSide }), sand: m(0xb29c68), white: m(0xe6e2d6, { side: THREE.DoubleSide }), red: m(0xb3362a), glass: m(0x6fa8c8), tar: m(0x3b3e44), paint: m(0xe8e4d0),
  };
  return M;
}
function kit(group, colliders, T) {
  const m = mats(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.themeDecor = true; group.add(o); return o; };
  const box = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = add(new THREE.BoxGeometry(w, h, d), mat, x, y, z); o.rotation.set(rx, ry, rz); return o; };
  const solid = (x, y, z, w, h, d) => { const b = new THREE.Box3(V(x - w / 2, y, z - d / 2), V(x + w / 2, y + h, z + d / 2)); b.tall = true; colliders.push(b); };
  // a box you can bump into and stand on, sitting with its bottom at y
  const block = (mat, w, h, d, x, y, z) => { box(mat, w, h, d, x, y + h / 2, z); solid(x, y, z, w, h, d); };
  const cyl = (mat, r, h, x, y, z, seg = 12, r2 = r) => add(new THREE.CylinderGeometry(r2, r, h, seg), mat, x, y, z);
  const ground = (x, z) => T(x, z);
  const bags = (x, z, w, d, h = 1.1) => { const y = ground(x, z) - .1; block(m.sand, w, h, d, x, y, z); box(m.dark, w + .04, .05, d + .04, x, y + h * .5, z); };
  const crates = (x, z) => { const y = ground(x, z); block(m.wood, 1.4, 1.1, 1.4, x, y, z); block(m.wood, 1.3, 1, 1.3, x + 1.5, y, z + .1); block(m.wood, 1, .8, 1, x + .5, y + 1.1, z); };
  const tent = (x, z) => {
    const y = ground(x, z);
    for (const q of [-1, 1]) box(m.canvas, 5, .08, 2.6, x, y + 1.05, z + q * .95, q * .82, 0, 0);
    box(m.dark, 5.3, .12, .12, x, y + 2, z); for (const e of [-2.5, 2.5]) box(m.dark, .12, 2, .12, x + e, y + 1, z);
  };
  // a wooden tower: stairs up one side to a railed deck with a roof
  const watchtower = (x, z, dir = 1) => {
    const y = ground(x, z), H = 8, top = y + H;
    for (const sx of [-2, 2]) for (const sz of [-2, 2]) { box(m.dark, .3, H + 3, .3, x + sx, y + (H + 3) / 2, z + sz); }
    for (const sz of [-2, 2]) for (const q of [-1, 1]) box(m.dark, .14, Math.hypot(4, H), .14, x, y + H / 2, z + sz, 0, 0, q * Math.atan2(4, H));
    block(m.wood, 4.6, .3, 4.6, x, top - .3, z);
    const n = Math.ceil(H / .55), run = .8;
    for (let i = 0; i < n; i++) { const sx = x + dir * (2.3 + (n - 1 - i) * run + run / 2), h = Math.min(H, (i + 1) * H / n); box(m.wood, run + .06, .14, 1.6, sx, y + h - .07, z); solid(sx, y + h - .5, z, run, .5, 1.6); }
    for (const [rx, rz, w, d] of [[0, -2.2, 4.6, .14], [0, 2.2, 4.6, .14], [-dir * 2.2, 0, .14, 4.6], [dir * 2.2, -1.55, .14, 1.5], [dir * 2.2, 1.55, .14, 1.5]]) block(m.dark, w, 1.05, d, x + rx, top, z + rz);
    for (const q of [-1, 1]) box(m.roof, 5.6, .18, 3.1, x, top + 3.35, z + q * 1.35, q * .38, 0, 0);
  };
  const hut = (x, z, w = 7, d = 5) => {
    const y = ground(x, z);
    block(m.concrete, .4, 3, d, x - w / 2, y, z); block(m.concrete, .4, 3, d, x + w / 2, y, z); block(m.concrete, w, 3, .4, x, y, z - d / 2);
    block(m.concrete, w / 2 - 1.1, 3, .4, x - w / 4 - .55, y, z + d / 2); block(m.concrete, w / 2 - 1.1, 3, .4, x + w / 4 + .55, y, z + d / 2);
    block(m.concrete, w + .8, .3, d + .8, x, y + 3, z);
    box(m.glass, .42, .8, 1.4, x - w / 2, y + 1.8, z); box(m.glass, .42, .8, 1.4, x + w / 2, y + 1.8, z);
  };
  const radar = (x, z) => {
    const y = ground(x, z);
    block(m.concrete, 6, 3.2, 6, x, y, z);
    add(new THREE.SphereGeometry(2.6, 18, 10, 0, PI * 2, 0, PI / 2), m.white, x, y + 3.2, z);
    block(m.steel, .5, 5, .5, x + 6, y, z);
    const dish = add(new THREE.SphereGeometry(2.2, 16, 8, 0, PI * 2, 0, .9), m.white, x + 6, y + 6.3, z); dish.rotation.x = -PI / 2 - .5;
    box(m.dark, .12, .12, 2.2, x + 6, y + 6, z + 1);
  };
  const mast = (x, z) => {
    const y = ground(x, z), H = 26;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const o = box(m.steel, .16, H, .16, x + sx * .6, y + H / 2, z + sz * .6); o.rotation.set(-sz * .018, 0, sx * .018); }
    for (let h = 2; h < H; h += 2.4) { const w = 2 * (1 - h / H * .7); box(m.steel, w, .08, .08, x, y + h, z - w / 2); box(m.steel, w, .08, .08, x, y + h, z + w / 2); box(m.steel, .08, .08, w, x - w / 2, y + h, z); box(m.steel, .08, .08, w, x + w / 2, y + h, z); }
    cyl(m.red, .28, .5, x, y + H + .3, z); solid(x, y, z, 1.6, 8, 1.6);
  };
  const helipad = (x, z) => {
    const y = ground(x, z);
    cyl(m.tar, 8, .12, x, y + .06, z, 28);
    for (const sx of [-1.8, 1.8]) box(m.paint, .7, .04, 5, x + sx, y + .14, z);
    box(m.paint, 3.6, .04, .7, x, y + .14, z);
  };
  // a walled yard with two gates and a step-up walk in the corners
  const walls = (x, z, r) => {
    const y = ground(x, z), gate = 4.5, len = r - gate;
    for (const q of [-1, 1]) for (const e of [-1, 1]) {
      block(m.concrete, len, 2.6, .8, x + e * (gate + len / 2), y, z + q * r);
      block(m.concrete, .8, 2.6, len, x + q * r, y, z + e * (gate + len / 2));
      for (let k = 1; k < len; k += 2.4) { box(m.concrete, 1.2, .5, .8, x + e * (gate + k), y + 2.85, z + q * r); box(m.concrete, .8, .5, 1.2, x + q * r, y + 2.85, z + e * (gate + k)); }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      block(m.concrete, 3, 3.6, 3, x + sx * r, y, z + sz * r);
      for (let i = 0; i < 6; i++) block(m.concrete, .7, (i + 1) * .5, 1.6, x + sx * (r - 1.85 - (5 - i) * .7), y, z + sz * (r - 1.3));
    }
  };
  const hangar = (x, z, along = 16) => {
    const y = ground(x, z), r = 7;
    const roof = add(new THREE.CylinderGeometry(r, r, along, 18, 1, true, -PI / 2, PI), m.canvas, x, y + .2, z); roof.rotation.x = -PI / 2;
    for (const q of [-1, 1]) { block(m.concrete, .6, 2.6, along, x + q * (r - .3), y, z); }
  };
  const tower = (x, z) => {                                                              // the airfield's control tower
    const y = ground(x, z);
    block(m.concrete, 4, 12, 4, x, y, z); block(m.concrete, 6, .5, 6, x, y + 12, z);
    box(m.glass, 5.2, 2, 5.2, x, y + 13.5, z); block(m.concrete, 6, .4, 6, x, y + 14.5, z);
    cyl(m.steel, .08, 4, x, y + 16.9, z, 6); cyl(m.red, .2, .3, x, y + 19, z, 8);
  };
  const flag = (x, z) => { const y = ground(x, z); cyl(m.steel, .1, 9, x, y + 4.5, z, 8); box(m.red, 2.4, 1.3, .08, x + 1.3, y + 8.2, z); };
  const runway = (x, z, len) => {
    const y = ground(x, z);
    box(m.tar, 13, .1, len, x, y + .05, z);
    for (let q = -len / 2 + 6; q < len / 2 - 6; q += 12) box(m.paint, .5, .03, 6, x, y + .11, z + q);
    for (const s of [-1, 1]) for (let q = -len / 2 + 4; q < len / 2; q += 14) box(m.red, .25, .35, .25, x + s * 7, y + .18, z + q);
  };
  // a very steep ramp (about 50 degrees) up to a deck in the sky. Feet and wheels ride it through T.ramps; (ux, uz) is uphill
  const skyRamp = (fx, fz, ux, uz, H = 16, run = 14, D = 12) => {
    const y0 = ground(fx, fz), top = y0 + H, a = Math.atan2(H, run), L = Math.hypot(run, H), tan = H / run, along = Math.abs(ux) > .5;
    const at = (d, side = 0) => [fx + ux * d - uz * side, fz + uz * d + ux * side];
    const slab = (mat, len, thick, wide, d, y, side, tilt) => { const [x, z] = at(d, side); box(mat, along ? len : wide, thick, along ? wide : len, x, y, z, along ? 0 : -tilt * uz, 0, along ? tilt * ux : 0); };
    slab(m.steel, L, .4, 10, run / 2, y0 + H / 2 - .2 / Math.cos(a), 0, a);
    for (const side of [-4.8, 4.8]) slab(m.red, L, .35, .4, run / 2, y0 + H / 2 + .2, side, a);
    for (let d = 1; d < run; d += 1.6) slab(m.black, .35, .08, 9.2, d, y0 + d * tan + .02, 0, a);
    slab(m.tar, D, .4, 10, run + D / 2, top - .2, 0, 0);
    for (const side of [-4.8, 4.8]) slab(m.paint, D, .06, .3, run + D / 2, top + .03, side, 0);
    for (let i = -4; i <= 4; i += 2) slab(i % 4 ? m.paint : m.red, .5, .06, 2, run + D - .3, top + .03, i, 0);    // the lip: nothing past here
    for (const d of [run * .55, run, run + D - .4]) {
      const h = Math.min(top, y0 + d * tan) - .4;
      for (const side of [-5.2, 5.2]) {
        const [x, z] = at(d, side), g = ground(x, z) - .5;
        if (h - g < .6) continue;
        box(m.dark, .5, h - g, .5, x, (g + h) / 2, z); solid(x, g, z, .5, h - g, .5);
      }
    }
    // for bullets and for whoever walks into it from underneath (the surface itself is T.ramps)
    const under = (d0, d1, y) => { const [x0, z0] = at(d0, -5), [x1, z1] = at(d1, 5), b = new THREE.Box3(V(Math.min(x0, x1), y - .5, Math.min(z0, z1)), V(Math.max(x0, x1), y - .05, Math.max(z0, z1))); b.rampStair = true; b.tall = true; colliders.push(b); };
    for (let i = 0; i < 8; i++) under(i * run / 8, (i + 1) * run / 8, y0 + i * H / 8);
    under(run, run + D, top);
    T.ramps.push({ x0: fx, z0: fz, ux, uz, run, rise: H, halfW: 5, tan, y0 }, { x0: fx + ux * run, z0: fz + uz * run, ux, uz, run: D, rise: 0, halfW: 5, tan: 0, y0: top });
  };
  const windmill = (x, z) => {
    const y = ground(x, z);
    add(new THREE.CylinderGeometry(2, 3.2, 14, 10), m.white, x, y + 7, z); solid(x, y, z, 5, 14, 5);
    add(new THREE.ConeGeometry(2.6, 2.4, 10), m.roof, x, y + 15.2, z);
    cyl(m.dark, .4, 1.4, x, y + 13, z + 2.4, 8).rotation.x = PI / 2;
    for (let i = 0; i < 4; i++) { const t = i * PI / 2 + .35; box(m.wood, 1.3, 7, .12, x + Math.sin(t) * 3.8, y + 13 + Math.cos(t) * 3.8, z + 3.1, 0, 0, -t); }
    box(m.dark, 1.4, 2.4, .3, x, y + 1.2, z + 3.05);
  };
  const waterTower = (x, z) => {
    const y = ground(x, z);
    for (const sx of [-2, 2]) for (const sz of [-2, 2]) { box(m.steel, .3, 9, .3, x + sx, y + 4.5, z + sz); solid(x + sx, y, z + sz, .3, 9, .3); }
    for (const sz of [-2, 2]) for (const q of [-1, 1]) box(m.steel, .12, 9.8, .12, x, y + 4.5, z + sz, 0, 0, q * .42);
    cyl(m.wood, 3, 4, x, y + 11, z, 16); add(new THREE.ConeGeometry(3.3, 1.8, 16), m.roof, x, y + 13.9, z); solid(x, y + 9, z, 5, 4, 5);
  };
  const ruin = (x, z) => {
    const y = ground(x, z) - .3;
    for (const [dx, dz, w, h, d] of [[-5, -4, 6, 4.2, .7], [3.5, -4, 3, 2.1, .7], [-7.7, 0, .7, 3.1, 7], [7, 1, .7, 4.8, 6], [-4, 5, 4, 1.4, .7], [4, 5, 5, 3, .7]]) block(m.concrete, w, h, d, x + dx, y, z + dz);
    block(m.concrete, 2.4, .7, 2.4, x + 1, y, z + 1); box(m.wood, 6, .25, .3, x - 1, y + .5, z - 1, 0, .6, .12);
  };
  const silo = (x, z) => {
    const y = ground(x, z);
    for (const dx of [-2.6, 2.6]) { cyl(m.concrete, 2.2, 11, x + dx, y + 5.5, z, 14); add(new THREE.SphereGeometry(2.2, 14, 8, 0, PI * 2, 0, PI / 2), m.steel, x + dx, y + 11, z); solid(x + dx, y, z, 4, 11, 4); }
    crates(x - 1, z + 5);
  };
  const camp = (x, z) => { tent(x - 4, z); tent(x + 4, z + 2); crates(x, z - 6); bags(x - 5, z - 7, 5, 1); bags(x + 7, z - 4, 1, 4); const y = ground(x, z + 6); cyl(m.black, .9, .2, x, y + .1, z + 6, 10); cyl(m.red, .35, .5, x, y + .4, z + 6, 7, .05); };
  const pillbox = (x, z) => { const y = ground(x, z) - .2; block(m.concrete, 6, 1.3, .8, x, y, z - 2.6); block(m.concrete, .8, 2.4, 5, x - 3, y, z); block(m.concrete, .8, 2.4, 5, x + 3, y, z); block(m.concrete, 1.6, 2.4, .8, x - 2.4, y, z - 2.6); block(m.concrete, 1.6, 2.4, .8, x + 2.4, y, z - 2.6); block(m.concrete, 7.4, .4, 6, x, y + 2.4, z - .1); };
  return { bags, crates, tent, watchtower, hut, radar, mast, helipad, walls, hangar, tower, flag, runway, skyRamp, windmill, waterTower, ruin, silo, camp, pillbox };
}
// what stands on each kind of outpost, around (x, z); +z is the back
const LAYOUT = {
  battery(K, x, z) { K.watchtower(x - 4, z - 10, 1); for (const dx of [-10, 10]) { K.bags(x + dx, z + 3, 6, 1); K.bags(x + dx - 4, z + 8, 1, 5); K.bags(x + dx + 4, z + 8, 1, 5); } K.crates(x, z + 14); K.tent(x + 2, z + 18); K.flag(x + 14, z - 8); },
  radar(K, x, z) { K.radar(x + 2, z - 6); K.hut(x + 8, z + 9, 7, 5); K.mast(x - 12, z - 10); K.bags(x - 9, z + 3, 6, 1); K.crates(x - 2, z + 12); },
  roost(K, x, z) { K.helipad(x + 4, z + 4); K.hut(x - 11, z - 6, 6, 5); K.watchtower(x - 6, z + 13, 1); K.bags(x + 6, z - 10, 7, 1); K.crates(x + 12, z - 8); K.flag(x - 14, z + 4); },
  airfield(K, x, z, S) { K.runway(x, z, S.strip + 16); K.tower(x - 14, z + 20); K.hangar(x - 15, z - 12, 18); K.hut(x + 14, z + 36, 6, 5); K.bags(x + 12, z - 40, 1, 5); K.crates(x + 11, z + 8); K.flag(x + 12, z + 50); },
  fort(K, x, z, S) { const r = Math.min(30, S.R - 4); K.walls(x, z, r); K.hut(x - 2, z + r - 8, 9, 6); K.watchtower(x - r + 8, z + 10, -1); K.tent(x + 14, z - 12); K.crates(x - 16, z - 16); K.flag(x, z + 8); },
  guns(K, x, z) { for (const [dx, dz, w, d] of [[-13, 12, 8, 1], [-19, 6, 1, 8], [-7, -4, 8, 1], [0, 16, 6, 1]]) K.bags(x + dx, z + dz, w, d); K.helipad(x + 12, z - 6); K.tent(x + 2, z + 20); K.tent(x + 10, z + 18); K.crates(x - 6, z + 12); K.watchtower(x - 16, z - 14, 1); K.hut(x + 14, z + 10, 7, 5); },
  snow(K, x, z) { K.helipad(x + 8, z - 6); K.mast(x - 16, z - 8); K.hut(x + 2, z + 14, 8, 6); K.bags(x - 12, z + 4, 7, 1); K.watchtower(x - 2, z - 18, 1); K.crates(x + 12, z + 14); K.flag(x + 18, z + 2); },
  ridge(K, x, z) { K.hut(x - 4, z + 15, 7, 5); K.watchtower(x + 8, z - 14, 1); for (const dx of [-14, -6]) K.bags(x + dx, z + 6, 5, 1); K.crates(x + 15, z - 4); K.flag(x, z - 2); },
  heliport(K, x, z) { K.helipad(x - 24, z + 14); K.helipad(x + 22, z + 16); K.tower(x, z + 32); K.hangar(x, z + 6, 16); K.radar(x + 30, z - 20); K.mast(x - 34, z - 22); K.bags(x, z - 38, 10, 1); K.watchtower(x - 36, z + 34, 1); K.crates(x + 14, z - 26); },
};
function build(group, T, colliders) {
  const K = kit(group, colliders, T), clear = [];
  for (const side of [1, -1]) for (const S of mid.concat(far)) {
    if (S.x === undefined) continue;
    const x = side * S.x, z = side * S.z;
    LAYOUT[S.type](K, x, z, S);
    if (S.strip) for (let q = -S.strip / 2; q <= S.strip / 2; q += 20) clear.push([x, z + q, S.R + 6]);
    clear.push([x, z, S.R + 8]);
  }
  // lookout towers all over the country: on gentle shoulders well up the far mountains, each with its twin
  let s = 977, n = 0;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4000 && n < 22; i++) {
    const x = (R() - .5) * 5200, z = R() * 2800, h = T(x, z);
    if (h < 60 || (Math.abs(x) < 460 && z < 500) || Math.hypot(T(x + 8, z) - T(x - 8, z), T(x, z + 8) - T(x, z - 8)) / 16 > .22) continue;
    for (const side of [1, -1]) { K.watchtower(side * x, side * z, 1); K.crates(side * x - 5, side * z + 3); K.tent(side * x, side * z + 9); clear.push([side * x, side * z, 14]); }
    n++;
  }
  outside(K, T, clear);
  return clear;
}
const road = z => 30 * Math.sin(PI * z / 110) + 260 * Math.sin(PI * z / 1900) * ss(260, 900, Math.abs(z));   // (the same line as vast-maps.js)
// Out in the country: very steep ramps on the mountains with a vehicle at the top, and windmills, ruins, camps and the rest between
function outside(K, T, clear) {
  let s = 4211;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const sites = T.sites ? Object.values(T.sites).flat() : [], used = [];
  const open = (x, z, gap) => !mid.concat(far).some(S => S.x !== undefined && [1, -1].some(q => Math.hypot(x - q * S.x, Math.max(0, Math.abs(z - q * S.z) - S.strip / 2)) < S.R + gap))
    && !used.some(p => Math.hypot(p[0] - x, p[1] - z) < gap + p[2] || Math.hypot(p[0] + x, p[1] + z) < gap + p[2])
    && !sites.some(p => Math.hypot(p[0] - x, p[1] - z) < 60 || Math.hypot(p[0] + x, p[1] + z) < 60) && Math.abs(x - road(z)) > 30;
  const KINDS = ['jeep', 'heli', 'tank', 'jeep', 'gunheli', 'jeep', 'tank', 'howitzer', 'heli', 'aagun', 'jeep', 'gunheli', 'tank', 'cannon'];
  const H = 16, run = 14, D = 12, tan = H / run;
  // ramps: a flat bit of mountain to drive on from, ground that stays under the slope, and air beyond the lip
  perches.length = 0; T.ramps = [];
  for (const [want, pick, low] of [[7, () => [(R() - .5) * 840, 30 + R() * 420], 24], [7, () => [(R() - .5) * 5000, R() * 2800], 80]]) {
    for (let i = 0, n = 0; i < 12000 && n < want; i++) {
      const [x, z] = pick(), y = T(x, z);
      if (y < low || (Math.abs(x) < 170 && z < 250) || !open(x, z, 45)) continue;
      let dir = null, best = -3;
      for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let fits = true;
        for (let d = -6; d <= run + D && fits; d += 2) for (const side of [-4.5, 0, 4.5]) {
          const h = T(x + ux * d - uz * side, z + uz * d + ux * side);
          if (d <= 0 ? Math.abs(h - y) > 1.4 : h > y + Math.min(H - 1.5, d * tan) + .5) { fits = false; break; }
        }
        if (!fits) continue;
        const fall = -(T(x + ux * (run + D + 20), z + uz * (run + D + 20)) - y);       // how far the ground has dropped beyond the lip
        if (fall > best) { best = fall; dir = [ux, uz]; }
      }
      if (!dir) continue;
      const [ux, uz] = dir, kind = KINDS[(perches.length / 2) % KINDS.length];
      for (const q of [1, -1]) {
        K.skyRamp(q * x, q * z, q * ux, q * uz, H, run, D);
        const d = run + D / 2, px = q * (x + ux * d), pz = q * (z + uz * d);
        perches.push([kind, px, pz, Math.atan2(-q * ux, -q * uz), y + H]);              // (nose to the drop)
        for (let c = -6; c <= run + D; c += 10) clear.push([q * (x + ux * c), q * (z + uz * c), 12]);
      }
      used.push([x + ux * 13, z + uz * 13, 24]); n++;
    }
  }
  // and the rest of the country: things to see and fight round
  const STUFF = ['windmill', 'camp', 'ruin', 'waterTower', 'pillbox', 'silo', 'mast', 'camp', 'ruin', 'hut'];
  for (const [want, pick, high] of [[20, () => [(R() - .5) * 1100, R() * 620], 130], [40, () => [(R() - .5) * 5200, R() * 3000], 420]]) {
    for (let i = 0, n = 0; i < 12000 && n < want; i++) {
      const [x, z] = pick(), y = T(x, z);
      if (y > high || (Math.abs(x) < 210 && z < 270) || !open(x, z, 28)) continue;
      if ([[9, 0], [-9, 0], [0, 9], [0, -9], [6, 6], [-6, -6]].some(([dx, dz]) => Math.abs(T(x + dx, z + dz) - y) > 1.8)) continue;
      const kind = STUFF[used.length % STUFF.length];
      for (const q of [1, -1]) { K[kind](q * x, q * z); clear.push([q * x, q * z, 13]); }
      used.push([x, z, 16]); n++;
    }
  }
}

// Every walking, shooting and seeing check runs through every solid box on the map, so the ones out where the bots never go are
// only switched on while you are near them (vast-maps.js calls this once the whole map is built)
function lazy(group, colliders, keepX, keepZ) {
  const CELL = 96, cells = new Map();
  for (let i = colliders.length - 1; i >= 0; i--) {
    const b = colliders[i];
    if (b.max.x - b.min.x > 100 || b.max.z - b.min.z > 100 || (b.min.x < keepX && b.max.x > -keepX && b.min.z < keepZ && b.max.z > -keepZ)) continue;
    const x = (Math.floor(b.min.x / CELL) + .5) * CELL, z = (Math.floor(b.min.z / CELL) + .5) * CELL, key = x + ',' + z;
    (cells.get(key) || cells.set(key, { x, z, on: false, boxes: [] }).get(key)).boxes.push(b);
    colliders.splice(i, 1);
  }
  const all = [...cells.values()];
  let lx = 1e9, lz = 1e9;
  const refresh = cam => {
    const x = cam.position.x, z = cam.position.z, first = all.find(c => c.on)?.boxes[0];
    if (Math.hypot(x - lx, z - lz) < 16 && (!first || wallColliders.includes(first))) return;   // (a fresh load of the map drops them: put them back)
    lx = x; lz = z;
    const off = new Set(), have = new Set(wallColliders);
    for (const c of all) {
      c.on = Math.hypot(c.x - x, c.z - z) < 260;
      for (const b of c.boxes) if (c.on && !have.has(b)) wallColliders.push(b); else if (!c.on && have.has(b)) off.add(b);
    }
    if (off.size) { let n = 0; for (const b of wallColliders) if (!off.has(b)) wallColliders[n++] = b; wallColliders.length = n; }
  };
  const eye = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial());
  eye.frustumCulled = false; eye.userData.themeDecor = true; eye.userData.mover = true;
  eye.onBeforeRender = (r, s, cam) => refresh(cam);
  group.add(eye);
}

return { level, pads, build, lazy, mid, far };
})();
