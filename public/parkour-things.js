// 🏃 PARKOUR: what a course is made of. Each thing is drawn and made solid in one go, and whatever a runner can use is written into the tables of PVP_PARKOUR
// (bars, zips, boards, movers, faces, checkpoints), which parkour.js reads. PVP_PARKOUR_THINGS(kit, town, group, walls) gives them, in the coordinates of the map; the
// stages (parkour-stages.js) are put together out of them. The colours: yellow this way, blue run along it, orange slide under it, red it throws or carries you.
//
// What moves is a function of the race's clock, so it stands in the same place for everybody, and in every run of the same course. A mover:
//   at(t)       puts it where it is at t seconds        box     what you stand on or bump into, if anything
//   carry       whoever stands on it goes with it       touch(p, feet, head, t)   does it strike somebody who is there? Then it says how: [vx, up, vz]
//   reset()     as if nobody had been here (a plank that has fallen)
(() => {
  'use strict';
  const C = window.PVP_PARKOUR = { bars: [], zips: [], boards: [], movers: [], faces: [], checkpoints: [], start: null, finish: null };
  window.PVP_PARKOUR_THINGS = (K, T, G, walls, roofs) => {
  const P = K.PAINT, { box, mid, rod, round, quad, at, sheet, chevron, fill } = K;

  // ── what you bump into ── (each beside what it looks like)
  const solid = (x0, y0, z0, x1, y1, z1, more) => { const b = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); b.tall = true; Object.assign(b, more); walls.push(b); return b; };
  // a house: walls down to the street, and a roof. leave: the side you jump off (a yellow edge and three arrows) · hold: the sides you come from (a yellow lip) · rail: the sides with a low wall
  const YAW = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 };
  function house(x0, z0, x1, z1, top, { wall = 'cream', floor = 'felt', trim = 0xe4d9c8, leave = '', hold = '', rail = '', tint, bare, at: aim } = {}) {
    solid(x0, 0, z0, x1, top - .5, z1); solid(x0, top - .5, z0, x1, top, z1); roofs?.push({ x0, z0, x1, z1, top });
    K.walls(x0, z0, x1, z1, top - .8, wall, { color: tint }); const o = .1, X0 = x0 - o, X1 = x1 + o, Z0 = z0 - o, Z1 = z1 + o;
    box(X0, top - .8, Z0, X1, top - .26, Z1, trim, { skip: 'bt' }); box(X0 - .08, top - .9, Z0 - .08, X1 + .08, top - .74, Z1 + .08, 0x9c9288, { skip: '' });
    for (const [side, f] of Object.entries({ s: [X0, Z1, X1, Z1, 0, .02], n: [X0, Z0, X1, Z0, 0, -.02], e: [X1, Z0, X1, Z1, .02, 0], w: [X0, Z0, X0, Z1, -.02, 0] })) box(Math.min(f[0], f[0] + f[4]), top - .26, Math.min(f[1], f[1] + f[5]), Math.max(f[2], f[2] + f[4]), top, Math.max(f[3], f[3] + f[5]), hold.includes(side) || leave === side ? P.yellow : trim, { skip: 'bt' });
    if (floor) K.floor(X0, Z0, X1, Z1, top, floor);
    if (leave) {
      const s = { n: [X0, Z0, X1, Z0 + .55], s: [X0, Z1 - .55, X1, Z1], e: [X1 - .55, Z0, X1, Z1], w: [X0, Z0, X0 + .55, Z1] }[leave]; quad(K.lit, [s[0], top + .012, s[3]], [s[2], top + .012, s[3]], [s[2], top + .012, s[1]], [s[0], top + .012, s[1]], P.yellow);
      const [cx, cz] = aim || [(x0 + x1) / 2, (z0 + z1) / 2]; for (let i = 0; i < 3 && !bare; i++) { const k = 1.7 + i * 1.15; chevron(leave === 'e' ? x1 - k : leave === 'w' ? x0 + k : cx, leave === 'n' ? z0 + k : leave === 's' ? z1 - k : cz, top + .014, YAW[leave], .95 - i * .1); }
    }
    for (const side of rail) { const r = { w: [x0, z0, x0 + .32, z1], e: [x1 - .32, z0, x1, z1], n: [x0, z0, x1, z0 + .32], s: [x0, z1 - .32, x1, z1] }[side]; solid(r[0], top, r[1], r[2], top + .42, r[3]); box(r[0] - .06, top, r[1], r[2] + .06, top + .36, r[3], trim); box(r[0] - .1, top + .34, r[1] - .04, r[2] + .1, top + .42, r[3] + .04, 0xc9bca9, { skip: '' }); }
  }
  // something to go over with a hand on it. Its upper edge is yellow
  function over(x0, z0, x1, z1, floor, h = 1.05, kind = 'wall') {
    solid(x0, floor, z0, x1, floor + h, z1); const t = floor + h, w = x1 - x0, d = z1 - z0;
    if (kind === 'wall') { box(x0, floor, z0, x1, t - .12, z1, 0xe9e0d2); box(x0 - .02, floor, z0 - .02, x1 + .02, floor + .2, z1 + .02, 0xb9aea0); }
    if (kind === 'air') { box(x0, floor + .1, z0 + .04, x1, t - .12, z1 - .04, 0xd3d8dc); for (let x = x0 + .3; x < x1 - .5; x += 1.45) { box(x, floor + .24, z1 - .05, x + 1.1, t - .3, z1 - .02, 0x4a5364, { skip: 'bn' }); for (let i = 0; i < 4; i++) box(x, floor + .32 + i * .15, z1 - .03, x + 1.1, floor + .36 + i * .15, z1, 0xa5afbb, { skip: 'n' }); } for (let x = x0 + .2; x < x1; x += 2.2) box(x, floor, z0 + .1, x + .16, floor + .12, z1 - .1, 0x2c3447); }
    if (kind === 'plants') { box(x0, floor, z0, x1, t - .14, z1, P.wood); for (let x = x0; x < x1; x += .62) box(x, floor + .02, z1 - .01, x + .03, t - .16, z1 + .012, 0x8d5f3a, { skip: 'bn' }); box(x0 + .24, t - .14, z0 + .24, x1 - .24, t - .05, z1 - .24, 0x4e3b34); const r = K.seeded(91); for (let x = x0 + .45; x < x1 - .3; x += .5) K.ball(x, t - .06, (z0 + z1) / 2 + (r() - .5) * .3, .19 + r() * .07, K.pick(r, [0x5c9a4e, 0x6fae55, 0x4c8748]), .8); }
    if (kind === 'sun') { box(x0, floor, z0 + .1, x0 + .1, t - .1, z1 - .1, 0x8d97a8); box(x1 - .1, floor, z0 + .1, x1, t - .1, z1 - .1, 0x8d97a8); for (let x = x0 + 3; x < x1 - 1; x += 3) box(x, floor, z0 + .2, x + .1, t - .1, z1 - .2, 0x8d97a8); quad(K.lit, [x0, t - .5, z1 - .02], [x1, t - .5, z1 - .02], [x1, t - .02, z0 + .16], [x0, t - .02, z0 + .16], 0x24407a); quad(K.lit, [x1, t - .55, z1 - .02], [x0, t - .55, z1 - .02], [x0, t - .07, z0 + .1], [x1, t - .07, z0 + .1], 0x8d97a8); for (let x = x0; x <= x1 + .01; x += .75) rod([x, t - .49, z1 - .02], [x, t - .01, z0 + .16], .016, 0xb9cbe6, { sides: 4 }); rod([x0, t - .25, (z0 + z1) / 2 + .07], [x1, t - .25, (z0 + z1) / 2 + .07], .016, 0xb9cbe6, { sides: 4 }); box(x0, t - .62, z1 - .06, x1, t - .46, z1 + .02, P.yellow, { skip: '' }); box(x0 - .02, t - .1, z0 - .02, x1 + .02, t, z0 + .2, P.yellow, { skip: '' }); return; }
    if (kind === 'plants') { box(x0 - .03, t - .14, z0 - .03, x1 + .03, t, z0 + .24, P.yellow, { skip: '' }); box(x0 - .03, t - .14, z1 - .24, x1 + .03, t, z1 + .03, P.yellow, { skip: '' }); for (const x of [x0 - .03, x1 - .21]) box(x, t - .14, z0 + .24, x + .24, t, z1 - .24, P.yellow, { skip: '' }); } else box(x0 - .03, t - .12, z0 - .03, x1 + .03, t, z1 + .03, P.yellow, { skip: '' });
  }
  // something to go under, sliding. along: 'x' (it lies across a way to -z) or 'z'
  function under(x0, z0, x1, z1, floor, kind, gap = 1.12, thick = 2.3) {
    const y0 = floor + gap, y1 = y0 + thick, X = x1 - x0 > z1 - z0; solid(x0, y0, z0, x1, y1, z1, { noVault: true });
    const long = X ? x1 - x0 : z1 - z0, cut = (k, w, low, high, more, color) => X ? box(x0 + k, y0 + low, z0 - more, x0 + k + w, y0 + high, z1 + more, color, { skip: '' }) : box(x0 - more, y0 + low, z0 + k, x1 + more, y0 + high, z0 + k + w, color, { skip: '' });
    if (kind === 'duct') { cut(0, long, .16, thick - .1, 0, P.orange); for (let k = 0; k < long - .1; k += 2) cut(k, .14, .1, thick, .07, 0xd45a1c); for (let k = 1; k < long; k += 4) cut(k - .3, .7, thick * .42, thick * .74, .05, 0x5a3426); }
    else { for (const y of [.12, 1.28]) { cut(0, long, y, y + .16, .12, P.orange); cut(0, long, y + .16, y + .9, -.34, 0xe0641f); cut(0, long, y + .9, y + 1.06, .12, P.orange); for (let k = 1; k < long; k += 2.6) cut(k, .1, y + .16, y + .9, .08, 0xd45a1c); } }
    for (let k = 0, i = 0; k < long - .01; k += .5, i++) cut(k, Math.min(.5, long - k), 0, .16, .08, i % 2 ? 0xfff3e4 : 0x33302f);      // (the edge you have to stay under)
    const feet = X ? [[x0 + .18, (z0 + z1) / 2], [x1 - .18, (z0 + z1) / 2]] : [[(x0 + x1) / 2, z0 + .18], [(x0 + x1) / 2, z1 - .18]]; for (const [x, z] of feet) { solid(x - .15, floor, z - .15, x + .15, y0, z + .15, { noVault: true }); mid(x, floor, z, .3, gap, .3, P.iron); mid(x, floor, z, .55, .06, .55, 0x2c3447); }
  }
  // white arrow heads on it, cut out and not painted: you run past them at arm's length
  function heads(c, w, h, way, n) {
    const [o, r, , l] = c.map(p => new THREE.Vector3(...p)), U = r.clone().sub(o).divideScalar(w), V = l.clone().sub(o).divideScalar(h), out = U.clone().cross(V).multiplyScalar(.012), s = h * .34, q = (cx, a, b) => o.clone().add(out).addScaledVector(U, cx + a * s * way).addScaledVector(V, h / 2 + b * s).toArray();
    for (let i = 0; i < n; i++) { const cx = (i + .5) * w / n; for (const f of [[[.05, 0], [.55, 0], [-.05, 1], [-.55, 1]], [[-.55, -1], [-.05, -1], [.55, 0], [.05, 0]]]) { const p = f.map(([a, b]) => q(cx, a, b)); quad(K.glow, ...(way > 0 ? p : [p[1], p[0], p[3], p[2]]), 0xeaf0fb); } }
  }
  // a wall to run along: a great blue board on a steel frame, lit from above. pictures: which faces carry one, and which way its arrows go
  function board(x0, y0, z0, x1, y1, z1, { faces = '', legs = 0, art = 'arrows', heads: many = 5 } = {}) {
    solid(x0, y0, z0, x1, y1, z1, { noVault: true }); const X = x1 - x0 > z1 - z0, o = .07;
    box(x0, y0, z0, x1, y1, z1, 0x1a63b0, { skip: '' }); for (const y of [y0, y1 - .22]) box(x0 - o, y, z0 - o, x1 + o, y + .22, z1 + o, 0xe9eef5, { skip: '' }); if (X) for (const x of [x0 - o, x1 - .22 + o]) box(x, y0, z0 - o, x + .22, y1, z1 + o, 0xe9eef5, { skip: '' }); else for (const z of [z0 - o, z1 - .22 + o]) box(x0 - o, y0, z, x1 + o, y1, z + .22, 0xe9eef5, { skip: '' });
    const w = X ? x1 - x0 : z1 - z0, h = y1 - y0, px = 1024, py = Math.round(px * h / w); for (const [side, way, look = art] of faces) {
      const c = { w: [[x0 - .02, y0, z0], [x0 - .02, y0, z1], [x0 - .02, y1, z1], [x0 - .02, y1, z0]], e: [[x1 + .02, y0, z1], [x1 + .02, y0, z0], [x1 + .02, y1, z0], [x1 + .02, y1, z1]], s: [[x0, y0, z1 + .02], [x1, y0, z1 + .02], [x1, y1, z1 + .02], [x0, y1, z1 + .02]] }[side]; poster(sheet(g => ART[look](g, px, py, way), w, h, px, py, c, { shine: .42 }), look, px, py, way); if (look !== 'logo' && look !== 'eraser') heads(c, w, h, way, many);
      for (let k = 1.5; k < w - 1; k += 3.4) { const lamp = side === 's' ? [x0 + k, z1, 0, 1] : [side === 'w' ? x0 : x1, z0 + k, side === 'w' ? -1 : 1, 0], [lx, lz, nx, nz] = lamp; rod([lx, y1, lz], [lx + nx * .9, y1 + .5, lz + nz * .9], .035, P.iron, { sides: 4 }); mid(lx + nx * .95, y1 + .38, lz + nz * .95, nx ? .22 : .7, .12, nx ? .7 : .22, 0xfff0cc, { mat: K.glow }); }
    }
    if (legs) for (let k = 1; k < w; k += (w - 2) / Math.max(1, legs - 1)) { const x = X ? x0 + k : (x0 + x1) / 2, z = X ? (z0 + z1) / 2 : z0 + k; for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) rod([x + a, 0, z + b], [x + a, y0, z + b], .09, P.iron, { sides: 4 }); for (let y = 0; y < y0 - 2; y += 2.4) { rod([x - .5, y, z - .5], [x + .5, y + 2.4, z - .5], .04, 0x566076, { sides: 4 }); rod([x + .5, y, z + .5], [x - .5, y + 2.4, z + .5], .04, 0x566076, { sides: 4 }); rod([x - .5, y, z + .5], [x - .5, y + 2.4, z - .5], .04, 0x566076, { sides: 4 }); rod([x + .5, y, z - .5], [x + .5, y + 2.4, z + .5], .04, 0x566076, { sides: 4 }); } }
  }
  const blue = (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#3aa2ff'); k.addColorStop(1, '#1565c4'); g.fillStyle = k; g.fillRect(0, 0, w, h); };
  const arrows = (g, w, h, way, n, alpha) => { g.fillStyle = `rgba(255,255,255,${alpha})`; const s = h * .34; for (let i = 0; i < n; i++) { const x = (i + .5) * w / n; g.beginPath(); for (const [a, b] of [[-.55, -1], [-.05, -1], [.55, 0], [-.05, 1], [-.55, 1], [.05, 0]]) g.lineTo(x + a * s * way, h / 2 + b * s); g.fill(); } };
  const ART = {
    arrows(g, w, h) { blue(g, w, h); for (let i = 1; i < 6; i++) { fill(g, 'rgba(8,40,95,.30)', i * w / 6 - 2, 0, 4, h); fill(g, 'rgba(255,255,255,.16)', i * w / 6 + 2, 0, 3, h); } },
    logo(g, w, h, way) { blue(g, w, h); g.save(); g.translate(0, h * .19); g.scale(1, .8); arrows(g, w, h, way, Math.max(2, Math.round(w / h * 2)), .92); g.restore(); },
    cloth(g, w, h) { blue(g, w, h); for (let x = 0; x < w; x += w / 8) { fill(g, 'rgba(8,40,95,.35)', x, 0, 4, h); fill(g, 'rgba(255,255,255,.18)', x + 4, 0, 3, h); for (let y = 14; y < h; y += 62) { g.fillStyle = 'rgba(230,240,255,.8)'; g.beginPath(); g.arc(x + 14, y, 4, 0, 7); g.fill(); } } },
    eraser(g, w, h, way) { blue(g, w, h); arrows(g, w, h, way, 7, .16); g.save(); g.translate(w * .16, h * .53); g.rotate(-.13); fill(g, 'rgba(10,30,70,.3)', -70, -58, 152, 132); fill(g, '#ff9db8', -78, -68, 150, 88); fill(g, '#f7f4ee', -78, 8, 150, 54); fill(g, '#23293a', -34, -34, 13, 20); fill(g, '#23293a', 16, -34, 13, 20); g.strokeStyle = '#23293a'; g.lineWidth = 6; g.beginPath(); g.arc(-3, -10, 13, .2, 2.9); g.stroke(); g.restore(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '900 118px "Arial Black", Arial, sans-serif'; g.fillText('SUPER EASY', w * .28, h * .47, w * .68); g.fillStyle = '#ffd23f'; g.fillText('GAME', w * .28, h * .76, w * .5); },
  };
  // the logo comes a moment later than the wall
  function poster(mesh, art, w, h, way) { if (art !== 'logo') return; const map = mesh.material.map, logo = new Image(); logo.onload = () => { const g = map.image.getContext('2d'); ART.logo(g, w, h, way); const lh = h * .33, lw = lh * logo.width / logo.height; g.drawImage(logo, (w - lw) / 2, h * .035, lw, lh); map.needsUpdate = true; }; logo.src = 'outblast.webp'; }
  // a bar to swing round, between two posts that stand in the street
  function bar(x, y, z, axis, half = 2.6) {
    C.bars.push({ x, y, z, axis, half }); const end = s => axis === 'x' ? [x + s * half, z] : [x, z + s * half], [ax, az] = end(-1), [bx, bz] = end(1); rod([ax, y, az], [bx, y, bz], .06, P.red, { sides: 8 }); for (const k of [-.5, .5]) rod([x + (axis === 'x' ? k * half - .16 : 0), y, z + (axis === 'x' ? 0 : k * half - .16)], [x + (axis === 'x' ? k * half + .16 : 0), y, z + (axis === 'x' ? 0 : k * half + .16)], .068, P.white, { sides: 8 });
    for (const s of [-1, 1]) { const [px, pz] = end(s); for (const d of [-.55, .55]) { rod([px, 0, pz + d], [px, y + (d < 0 ? .5 : -.2), pz + d], .06, P.iron, { sides: 4 }); } for (let yy = 1.5; yy < y - 1; yy += 2.2) { rod([px, yy, pz - .55], [px, yy, pz + .55], .04, 0x566076, { sides: 4 }); rod([px, yy, pz - .55], [px, yy + 2.2, pz + .55], .03, 0x566076, { sides: 4 }); } mid(px, y - .14, pz, .22, .28, .3, 0x2c3447, { skip: '' }); rod([px, y, pz - .55], [px, y, pz + .1], .06, P.iron, { sides: 4 }); }
  }
  // a cable to ride down, from a to b. low: which of its two ends stand on a tower of their own, up from the street (the others stand on a roof)
  function wire(a, b, low = '') {
    C.zips.push({ a, b }); rod(a, b, .04, P.red);
    for (const [p, s, own] of [[a, 1, low.includes('a')], [b, -1, low.includes('b')]]) {
      if (own) { const o = p[0] < 0 ? -1 : 1, x = p[0] + o * 1.5; for (const [dx, dz] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) rod([x + dx, 0, p[2] + dz], [x + dx * .5, p[1] + .7, p[2] + dz * .5], .08, P.iron, { sides: 4 }); for (let y = 0; y < p[1] - 2; y += 2.4) for (const [q, r] of [[-.5, .5], [.5, -.5]]) { rod([x + q, y, p[2] - .5], [x + r, y + 2.4, p[2] - .5], .035, 0x566076, { sides: 4 }); rod([x + q, y, p[2] + .5], [x + r, y + 2.4, p[2] + .5], .035, 0x566076, { sides: 4 }); } rod([x, p[1] + .5, p[2]], [p[0], p[1] + .12, p[2]], .09, P.red, { sides: 6 }); rod([x, p[1] - 1.2, p[2]], [p[0] + o * .4, p[1] + .1, p[2]], .05, P.red, { sides: 4 }); }
      else { const foot = p[1] - (s > 0 ? 4.3 : 4.6); for (const d of [-.7, .7]) rod([p[0] + d, foot, p[2] + s * .1], [p[0], p[1] + .25, p[2]], .07, P.red, { sides: 4 }); for (const d of [-1.5, 1.5]) rod([p[0] + d, foot, p[2] + s * 1.7], [p[0], p[1] + .1, p[2]], .04, P.iron, { sides: 4 }); }
      mid(p[0], p[1] - .1, p[2], .3, .34, .3, P.red, { skip: '' });
    }
  }
  function spring(x, z, floor, dx, dz, up, push) { C.boards.push({ x, z, y: floor, dx, dz, up, push, half: 1.3, least: 10.2 }); const h = .24; box(x - 1.25, floor, z - .85, x + 1.25, floor + .05, z + .9, 0x2c3447); quad(K.lit, [x - 1.15, floor + .06, z + .85], [x + 1.15, floor + .06, z + .85], [x + 1.15, floor + h, z - .8], [x - 1.15, floor + h, z - .8], P.red); box(x - 1.15, floor + h - .07, z - .84, x + 1.15, floor + h, z - .78, 0xb92d22, { skip: '' }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) round(x + s * .8, floor + .05, z - .5 + i * .3, .09, .09, .10 - i * .03, 0xb9bec8, { sides: 6 }); at(x, floor + .012 + .15, z + .02, 0, () => { for (const s of [-1, 1]) { const q = [[0, .085, -.5], [s * .55, .02, .05], [s * .55, -.012, .3], [0, .05, -.22]]; quad(K.lit, ...(s > 0 ? [q[3], q[2], q[1], q[0]] : [q[2], q[3], q[0], q[1]]), P.white); } }); }
  // a grating in the roof that steam comes out of, now and then: whoever runs over it just then flies a long way
  function steam(x, z, floor, dx, dz, up, push, least, beat) {
    C.boards.push({ x, z, y: floor, dx, dz, up, push, least, half: 1.05, steam: { ...beat, was: false } }); box(x - 1.1, floor, z - 1.1, x + 1.1, floor + .05, z + 1.1, P.red); box(x - .92, floor + .05, z - .92, x + .92, floor + .06, z + .92, 0x1d2230, { skip: 'b' }); for (let k = -.8; k <= .81; k += .2) box(x - .92, floor + .06, z + k - .035, x + .92, floor + .1, z + k + .035, 0xc9382c, { skip: 'b' });
    for (const s of [-1, 1]) { rod([x + s * 1.3, floor + .12, z - 1], [x + s * 1.3, floor + .12, z + 3.2], .1, 0xb9bec8, { sides: 6 }); rod([x + s * 1.3, floor + .12, z - .4], [x + s * .95, floor + .06, z - .4], .08, 0xb9bec8, { sides: 6 }); }
  }
  // where you come back to: a green line on the floor between two green lamps. It lights up when you are across (parkour-look.js)
  function checkpoint(x0, z0, x1, z1, y, yaw, x = (x0 + x1) / 2, z = (z0 + z1) / 2) {
    const lamp = new THREE.MeshBasicMaterial({ color: 0x2f9c57, transparent: true, opacity: .5, depthWrite: false }), across = x1 - x0 > z1 - z0, w = across ? x1 - x0 - .7 : .5, d = across ? .5 : z1 - z0 - .7, m = new THREE.Mesh(new THREE.BoxGeometry(w, .012, d), lamp); m.position.set(across ? (x0 + x1) / 2 : x0 + .5, y + .012, across ? z1 - .5 : (z0 + z1) / 2); m.userData.mapGlow = true; G.add(m);
    const posts = across ? [[x0 + .5, m.position.z], [x1 - .5, m.position.z]] : [[m.position.x, z0 + .5], [m.position.x, z1 - .5]]; const heads = posts.map(([px, pz]) => { mid(px, y, pz, .16, 1.9, .16, P.iron); const q = new THREE.Mesh(new THREE.BoxGeometry(.26, .5, .26), new THREE.MeshBasicMaterial({ color: 0x2f9c57 })); q.position.set(px, y + 2.1, pz); q.userData.mapGlow = true; G.add(q); return q; });
    C.checkpoints.push({ x0, z0, x1, z1, y, yaw, x, z, lamps: [m, ...heads] });
  }
  // a bend: black with yellow arrow heads, like beside a road. It stands across your way (side: which way it looks), and the arrows say where you go
  function bend(x, y, z, side, w, way) {
    const turn = { s: 0, w: -Math.PI / 2, e: Math.PI / 2, n: Math.PI }[side]; at(x, y, z, turn, () => { for (const s of [-1, 1]) mid(s * w * .36, 0, -.1, .12, 1.9, .12, P.iron); box(-w / 2, .75, -.06, w / 2, 2.05, .02, 0x23293a, { skip: '' }); for (let i = 0, n = Math.round(w / 1.15); i < n; i++) { const cx = (i + .5) * w / n - w / 2, q = (a, b) => [cx + a * way, 1.4 + b, .03], up = [q(-.36, .5), q(0, .5), q(.36, 0), q(0, 0)], low = [q(0, 0), q(.36, 0), q(0, -.5), q(-.36, -.5)]; for (const f of [up, low]) quad(K.lit, ...(way > 0 ? [f[3], f[2], f[1], f[0]] : f), P.yellow); } });
    const X = side === 's' || side === 'n'; solid(x - (X ? w / 2 : .12), y, z - (X ? .12 : w / 2), x + (X ? w / 2 : .12), y + 2.05, z + (X ? .12 : w / 2), { noVault: true });
  }
  const thing = (what, x, y, z, turn = 0, size = null, ...how) => { T.put(what, x, y, z, turn, ...how); if (size) solid(x - size[0] / 2, y, z - size[2] / 2, x + size[0] / 2, y + size[1], z + size[2] / 2); };
  const word = (text, w, h, corners, paper = '#23293a', ink = '#ffc21f') => sheet(g => { fill(g, paper, 0, 0, 1024, Math.round(1024 * h / w)); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `italic 900 ${Math.round(1024 * h / w * .86)}px "Arial Black", Arial, sans-serif`; g.fillText(text, 512, 1024 * h / w * .55, 960); }, w, h, 1024, Math.round(1024 * h / w), corners, { shine: .35 });

  // ── what moves ──
  const mover = m => { C.movers.push(m); return m; }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  // boxes of their own colours that move as one: [x0, y0, z0, x1, y1, z1, colour] round the middle of the thing
  const moving = (boxes, more = {}) => { const m = new THREE.Mesh(K.shape(boxes), K.lit); m.castShadow = m.receiveShadow = true; m.userData.mapGlow = true; Object.assign(m, more); G.add(m); return m; };
  const setBox = (b, x0, y0, z0, x1, y1, z1) => { b.min.set(x0, y0, z0); b.max.set(x1, y1, z1); };

  // an iron ball on a cable, swinging across your way (along x). It sweeps you off
  function ball(x, z, y, { rope = 11, swing = .42, period = 2.9, from = 0, r = 1.05 } = {}) {
    const b = new THREE.Group(), iron = new THREE.MeshLambertMaterial({ color: 0x2c3342 }), red = new THREE.MeshLambertMaterial({ color: 0xf0473a }), cable = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, rope - r, 6), iron);
    for (const [geo, mat] of [[new THREE.SphereGeometry(r, 20, 14), iron], [new THREE.CylinderGeometry(r * 1.012, r * 1.012, r * .42, 20, 1, true), red], [new THREE.CylinderGeometry(.16, .2, .34, 8).translate(0, r + .08, 0), iron]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.position.y = -rope; b.add(m); }
    cable.position.y = -(rope - r) / 2; b.add(cable); b.position.set(x, y + rope, z); b.traverse(o => { o.userData.mapGlow = true; }); G.add(b); mid(x, y + rope - .1, z, .7, .3, .7, 0x3b4252);
    return mover({ kind: 'ball', x, y, z, r, now: V(x, y, z),
      at(t) { const a = swing * Math.sin((t / period + from) * Math.PI * 2); this.now.set(x + Math.sin(a) * rope, y + (1 - Math.cos(a)) * rope, z); this.way = Math.sign(Math.cos((t / period + from) * Math.PI * 2)) || 1; b.rotation.z = a; },
      touch(p, feet, head) { const n = this.now; return Math.hypot(p.x - n.x, p.z - n.z) < r + PLAYER_RADIUS - .08 && head > n.y - r + .1 && feet < n.y + r - .1 ? [this.way * 10, 5, 0] : null; } });
  }
  // a deck that hangs from a crane and goes about. path(t) says where its middle is: [x, y (its top), z]
  function deck(w, d, path, { rope = 13, colour = P.wood } = {}) {
    const m = moving([[-w / 2, -.34, -d / 2, w / 2, 0, d / 2, colour], [-w / 2 - .05, -.2, d / 2 - .22, w / 2 + .05, .02, d / 2 + .05, P.yellow], [-w / 2 - .05, -.2, -d / 2 - .05, w / 2 + .05, .02, -d / 2 + .22, P.yellow], [-w / 2 + .1, -.5, -d / 2 + .3, -w / 2 + .3, -.3, d / 2 - .3, P.iron], [w / 2 - .3, -.5, -d / 2 + .3, w / 2 - .1, -.3, d / 2 - .3, P.iron], [-.25, 5.6, -.25, .25, 6.1, .25, P.iron], [-.05, 6, -.05, .05, rope, .05, 0x2c3342]]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, 1, 4), new THREE.MeshLambertMaterial({ color: 0x2c3342 })), A = V(a * (w / 2 - .12), 0, b * (d / 2 - .12)), B = V(0, 5.7, 0); c.position.copy(A).add(B).multiplyScalar(.5); c.scale.y = A.distanceTo(B); c.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); c.userData.mapGlow = true; m.add(c); }
    const b = solid(-1, -1, -1, 1, 1, 1, { carry: true }); return mover({ kind: 'deck', box: b, carry: true, path, at(t) { const [x, y, z] = path(t); setBox(b, x - w / 2, y - .34, z - d / 2, x + w / 2, y, z + d / 2); m.position.set(x, y, z); } });
  }
  // two arms that turn round a post: low ones to jump over, high ones to slide under
  function sweeper(x, z, y, R, arms, speed, from = 0) {
    const boxes = [[-.45, 0, -.45, .45, 1.9, .45, P.iron], [-.6, 1.9, -.6, .6, 2.1, .6, 0xe9e4da]]; for (const { low, high, turn } of arms) { const s = turn ? -1 : 1; for (let k = 0; k < R - .4; k += .8) boxes.push([Math.min(s * (.4 + k), s * Math.min(R, 1.2 + k)), low, -.17, Math.max(s * (.4 + k), s * Math.min(R, 1.2 + k)), high, .17, Math.round(k / .8) % 2 ? 0xf7f4ee : low > .9 ? P.orange : P.red]); }
    const m = moving(boxes); m.position.set(x, y, z); solid(x - .45, y, z - .45, x + .45, y + 2, z + .45, { noVault: true });
    return mover({ kind: 'sweep', x, z, y, R, arms, speed, angle: 0, at(t) { this.angle = from + speed * t; m.rotation.y = this.angle; },
      // how far an arm is from somebody at (px, pz), in seconds until it is there (0: it is there). undefined: out of its reach
      comes(px, pz, arm) { const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (d > R + .5) return undefined; let a = Math.atan2(-dz, dx) - this.angle - (arm.turn || 0); a = ((a % 6.28319) + 6.28319) % 6.28319; return (speed > 0 ? a : (6.28319 - a) % 6.28319) / Math.abs(speed); },
      touch(p, feet, head) { const dx = p.x - x, dz = p.z - z; for (const arm of arms) { const a = this.angle + (arm.turn || 0), cx = Math.cos(a), cz = -Math.sin(a), along = dx * cx + dz * cz, off = Math.abs(dx * cz - dz * cx); if (along > .2 && along < R + .25 && off < .17 + PLAYER_RADIUS - .06 && feet < y + arm.high - .06 && head > y + arm.low + .04) { const s = Math.sign(speed); return [s * cz * 9, 5.5, -s * cx * 9]; } } return null; } });
  }
  // a block that shoots out of a wall (from x0 to x1) and draws back
  function piston(x0, x1, z, w, y, { period = 2.6, on = .9, from = 0, tall = 1.75 } = {}) {
    const s = Math.sign(x1 - x0), long = Math.abs(x1 - x0), m = moving([[-.5, .1, -w / 2, 0, tall, w / 2, 0xe9e4da], [-.62, .06, -w / 2 - .05, -.42, tall + .04, w / 2 + .05, P.red], [-.05, .06, -w / 2 - .05, .02, tall + .04, w / 2 + .05, P.red], [-long - .6, .7, -.25, -.5, 1.15, .25, 0x8d97a8]]); if (s < 0) m.rotation.y = Math.PI;
    const b = solid(0, 0, 0, 1, 1, 1, { noVault: true }), up = u => u * u * (3 - 2 * u); box(Math.min(x0, x0 - s * .3), y - .05, z - w / 2 - .25, Math.max(x0, x0 - s * .3) + .001, y + tall + .3, z + w / 2 + .25, 0x2c3447, { skip: 'b' });
    return mover({ kind: 'piston', box: b, z, w, out: 0, period, on, from,
      how(t) { const k = ((t / period + from) % 1 + 1) % 1 * period; return k < .14 ? up(k / .14) : k < on ? 1 : k < on + .5 ? 1 - up((k - on) / .5) : 0; },
      at(t) { const k = this.out = this.how(t), x = x0 + s * long * k; m.position.set(x, y, z); if (k > .04) setBox(b, Math.min(x0, x), y + .06, z - w / 2, Math.max(x0, x), y + tall, z + w / 2); else setBox(b, x0 - s * 3, y - 9, z, x0 - s * 3 + .1, y - 8, z + .1); } });
  }
  // a board that gives way a moment after you have stepped on it, and is back a little later
  function plank(x, z, w, d, y, holds = .42) {
    const m = moving([[-w / 2, -.2, -d / 2, w / 2, 0, d / 2, 0xc79a6b], [-w / 2, -.205, -d / 2 + .3, w / 2, .008, -d / 2 + .5, 0x8d5f3a], [-w / 2, -.205, d / 2 - .5, w / 2, .008, d / 2 - .3, 0x8d5f3a]]), b = solid(0, 0, 0, 1, 1, 1);
    return mover({ kind: 'plank', box: b, stood: null, x, z, y, stand(t) { this.stood ??= t; }, reset() { this.stood = null; },
      at(t) { const k = this.stood === null ? -1 : t - this.stood; if (k > 3.4) this.stood = null; const fall = k > holds && k < 3.4 ? 14 * (k - holds) ** 2 : 0, shake = k > 0 && k < holds ? Math.sin(k * 90) * .03 : 0; m.position.set(x + shake, y - fall, z); m.rotation.x = Math.min(1.2, fall * .12); m.visible = fall < 30; if (fall > .5) setBox(b, x, -60, z, x + .1, -59, z + .1); else setBox(b, x - w / 2, y - .2 - fall, z - d / 2, x + w / 2, y - fall, z + d / 2); } });
  }
  // a line across your way (along x), and trains on it, one after the other: their roofs carry you off
  function rails(z, y, v, { from = 0, reach = 78, long = 15, gap = 3, half: w = 2 } = {}) {
    const n = Math.ceil(reach * 2 / (long + gap)), whole = n * (long + gap), under = y - 3.45, wagon = K.shape([[-long / 2, .5, -w, long / 2, 1.35, w, v > 0 ? 0x3f7f86 : 0x7a5a8f], [-long / 2, 1.35, -w, long / 2, 2.5, w, 0x2f3a50], [-long / 2, 2.5, -w, long / 2, 3.32, w, 0xf1ede6], [-long / 2, 3.32, -w - .05, long / 2, 3.45, w + .05, 0xd9d4ca], [-long / 2, 3.3, w - .08, long / 2, 3.47, w + .1, P.yellow], [-long / 2, 3.3, -w - .1, long / 2, 3.47, .08 - w, P.yellow], [-5.4, 0, -1.2, -3.2, .5, 1.2, 0x252a36], [3.2, 0, -1.2, 5.4, .5, 1.2, 0x252a36]]);
    const panes = []; for (let k = 0; k < 7; k++) for (const s of [-1, 1]) panes.push([-6.7 + k * 2, 1.5, s * (w + .01) - .01, -5.3 + k * 2, 2.35, s * (w + .01) + .01, 0xffdc94]); const many = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.mapGlow = true; m.castShadow = mat === K.lit; G.add(m); return m; }, body = many(wagon, K.lit), lit = many(K.shape(panes), K.glow), m4 = new THREE.Matrix4(), boxes = Array.from({ length: n }, () => solid(0, 0, 0, 1, 1, 1));
    box(-reach, under - .9, z - 2.4, reach, under, z + 2.4, 0xaaa7ad, { skip: '' }); for (const s of [-1, 1]) box(-reach, under, z + s * 1.1 - .07, reach, under + .14, z + s * 1.1 + .07, 0x6d7484); for (let x = -reach + 5; x < reach; x += 14) if (Math.abs(x) > 5) mid(x, 0, z, 1.3, under - .9, 1.7, 0xb5b0ae);
    const all = { kind: 'train', z, v, y, cars: [], x: (i, t) => ((i * (long + gap) + from + v * t) % whole + whole) % whole - whole / 2 };
    for (let i = 0; i < n; i++) all.cars.push(mover({ kind: 'wagon', of: all, box: boxes[i], carry: true, i, at(t) { const x = all.x(i, t); setBox(boxes[i], x - long / 2, under + .5, z - w, x + long / 2, y, z + w); m4.makeTranslation(x, under, z); body.setMatrixAt(i, m4); lit.setMatrixAt(i, m4); if (!i) body.instanceMatrix.needsUpdate = lit.instanceMatrix.needsUpdate = true; } }));
    // is there a roof at x at that moment, and for how much longer?
    all.over = (x, t, spare = 1.2) => all.cars.some(c => Math.abs(all.x(c.i, t) - x) < long / 2 - spare); return all;
  }

  return { solid, house, over, under, board, bar, wire, spring, steam, checkpoint, bend, thing, word, ball, deck, sweeper, piston, plank, rails, moving };
  };
})();
