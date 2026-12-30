// 🏃 PARKOUR: the course. Rooftops, from START to FINISH, with nothing under them but the street.
// Everything a runner can use stands in tables beside the boxes (PVP_PARKOUR: bars, zips, boards, movers, checkpoints), and parkour.js reads them.
// Going forward is -z, then +x over the crane, then -z again. Heights are where the feet stand. The numbers fit the game's own jump: 2.9 m high,
// 0.84 s long, so 8.8 m far at full speed (10.6 m/s) and 5.4 m from a standing start; whoever comes too short by up to 2.7 m gets hold of the edge.
// How it is painted: parkour-kit.js. The things that stand about, and the town: parkour-town.js.
(() => {
  'use strict';
  const ID = 'parkour', WEST_SUN = [-2.16, .56, 0xffc68a];                                            // where the sun stands: behind your left shoulder, low
  const C = window.PVP_PARKOUR = { bars: [], zips: [], boards: [], movers: [], checkpoints: [], start: { x: 0, y: 16, z: 102, yaw: 0 }, finish: null };

  planMap(ID, function* () {
    const G = MAP_GROUPS[ID], K = PVP_PARKOUR_KIT(G), T = PVP_PARKOUR_TOWN(K, G), P = K.PAINT, { box, mid, rod, round, quad, at, sheet, chevron, fill } = K, roofs = [];
    for (const list of ['bars', 'zips', 'boards', 'movers', 'checkpoints']) C[list].length = 0;      // (it may be built again)
    G._glowBuilt = true; G._skyColor = 0xf6b98f;
    _ap(ID, { fog: [90, 430], zen: 0x4a74c4, sun: WEST_SUN, cloud: _CL(10, 0xfff1e4), fx: [], gusty: .12, snd: { wind: .1, windF: 420, ev: [] } });
    setMapBounds(ID, 160, 380); G.userData.viewFar = 460; G.userData.viewNear = .08;
    MAP_VOID[ID] = { rects: [], killY: -40 };                       // no floor anywhere: parkour.js has you back on a roof long before that

    // ── what you bump into ── (each beside what it looks like)
    const solid = (x0, y0, z0, x1, y1, z1, more) => { const b = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); b.tall = true; Object.assign(b, more); MAP_COLLIDERS[ID].push(b); return b; };
    // a house: walls down to the street, and a roof. leave: the side you jump off (a yellow edge and three arrows) · hold: the sides you come from (a yellow lip) · rail: the sides with a low wall
    const YAW = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 };
    function house(x0, z0, x1, z1, top, { wall = 'cream', floor = 'felt', trim = 0xe4d9c8, leave = '', hold = '', rail = '', tint, at: aim } = {}) {
      solid(x0, 0, z0, x1, top - .5, z1); solid(x0, top - .5, z0, x1, top, z1); roofs.push({ x0, z0, x1, z1, top });
      K.walls(x0, z0, x1, z1, top - .8, wall, { color: tint }); const o = .1, X0 = x0 - o, X1 = x1 + o, Z0 = z0 - o, Z1 = z1 + o;
      box(X0, top - .8, Z0, X1, top - .26, Z1, trim, { skip: 'bt' }); box(X0 - .08, top - .9, Z0 - .08, X1 + .08, top - .74, Z1 + .08, 0x9c9288, { skip: '' });
      for (const [side, f] of Object.entries({ s: [X0, Z1, X1, Z1, 0, .02], n: [X0, Z0, X1, Z0, 0, -.02], e: [X1, Z0, X1, Z1, .02, 0], w: [X0, Z0, X0, Z1, -.02, 0] })) box(Math.min(f[0], f[0] + f[4]), top - .26, Math.min(f[1], f[1] + f[5]), Math.max(f[2], f[2] + f[4]), top, Math.max(f[3], f[3] + f[5]), hold.includes(side) || leave === side ? P.yellow : trim, { skip: 'bt' });
      if (floor) K.floor(X0, Z0, X1, Z1, top, floor);
      if (leave) {
        const s = { n: [X0, Z0, X1, Z0 + .55], s: [X0, Z1 - .55, X1, Z1], e: [X1 - .55, Z0, X1, Z1], w: [X0, Z0, X0 + .55, Z1] }[leave]; quad(K.lit, [s[0], top + .012, s[3]], [s[2], top + .012, s[3]], [s[2], top + .012, s[1]], [s[0], top + .012, s[1]], P.yellow);
        const [cx, cz] = aim || [(x0 + x1) / 2, (z0 + z1) / 2]; for (let i = 0; i < 3; i++) { const k = 1.7 + i * 1.15; chevron(leave === 'e' ? x1 - k : leave === 'w' ? x0 + k : cx, leave === 'n' ? z0 + k : leave === 's' ? z1 - k : cz, top + .014, YAW[leave], .95 - i * .1); }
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
    function board(x0, y0, z0, x1, y1, z1, { faces = '', legs = 0, art = 'arrows' } = {}) {
      solid(x0, y0, z0, x1, y1, z1, { noVault: true }); const X = x1 - x0 > z1 - z0, o = .07;
      box(x0, y0, z0, x1, y1, z1, 0x1a63b0, { skip: '' }); for (const y of [y0, y1 - .22]) box(x0 - o, y, z0 - o, x1 + o, y + .22, z1 + o, 0xe9eef5, { skip: '' }); if (X) for (const x of [x0 - o, x1 - .22 + o]) box(x, y0, z0 - o, x + .22, y1, z1 + o, 0xe9eef5, { skip: '' }); else for (const z of [z0 - o, z1 - .22 + o]) box(x0 - o, y0, z, x1 + o, y1, z + .22, 0xe9eef5, { skip: '' });
      const w = X ? x1 - x0 : z1 - z0, h = y1 - y0, px = 1024, py = Math.round(px * h / w); for (const [side, way, look = art] of faces) {
        const c = { w: [[x0 - .02, y0, z0], [x0 - .02, y0, z1], [x0 - .02, y1, z1], [x0 - .02, y1, z0]], e: [[x1 + .02, y0, z1], [x1 + .02, y0, z0], [x1 + .02, y1, z0], [x1 + .02, y1, z1]], s: [[x0, y0, z1 + .02], [x1, y0, z1 + .02], [x1, y1, z1 + .02], [x0, y1, z1 + .02]] }[side]; poster(sheet(g => ART[look](g, px, py, way), w, h, px, py, c, { shine: .42 }), look, px, py, way); if (look !== 'logo' && look !== 'eraser') heads(c, w, h, way, look === 'cloth' ? 4 : 5);
        for (let k = 1.5; k < w - 1; k += 3.4) { const lamp = side === 's' ? [x0 + k, z1, 0, 1] : [side === 'w' ? x0 : x1, z0 + k, side === 'w' ? -1 : 1, 0], [lx, lz, nx, nz] = lamp; rod([lx, y1, lz], [lx + nx * .9, y1 + .5, lz + nz * .9], .035, P.iron, { sides: 4 }); mid(lx + nx * .95, y1 + .38, lz + nz * .95, nx ? .22 : .7, .12, nx ? .7 : .22, 0xfff0cc, { mat: K.glow }); }
      }
      if (legs) for (let k = 1; k < w; k += (w - 2) / Math.max(1, legs - 1)) { const x = X ? x0 + k : (x0 + x1) / 2, z = X ? (z0 + z1) / 2 : z0 + k; for (const [a, b] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) rod([x + a, 0, z + b], [x + a, y0, z + b], .09, P.iron, { sides: 4 }); for (let y = 0; y < y0 - 2; y += 2.4) { rod([x - .5, y, z - .5], [x + .5, y + 2.4, z - .5], .04, 0x566076, { sides: 4 }); rod([x + .5, y, z + .5], [x - .5, y + 2.4, z + .5], .04, 0x566076, { sides: 4 }); rod([x - .5, y, z + .5], [x - .5, y + 2.4, z - .5], .04, 0x566076, { sides: 4 }); rod([x + .5, y, z - .5], [x + .5, y + 2.4, z + .5], .04, 0x566076, { sides: 4 }); } }
    }
    const blue = (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#3aa2ff'); k.addColorStop(1, '#1565c4'); g.fillStyle = k; g.fillRect(0, 0, w, h); };
    const arrows = (g, w, h, way, n, alpha) => { g.fillStyle = `rgba(255,255,255,${alpha})`; const s = h * .34; for (let i = 0; i < n; i++) { const x = (i + .5) * w / n; g.beginPath(); for (const [a, b] of [[-.55, -1], [-.05, -1], [.55, 0], [-.05, 1], [-.55, 1], [.05, 0]]) g.lineTo(x + a * s * way, h / 2 + b * s); g.fill(); } };
    const ART = {
      arrows(g, w, h) { blue(g, w, h); for (let i = 1; i < 6; i++) { fill(g, 'rgba(8,40,95,.30)', i * w / 6 - 2, 0, 4, h); fill(g, 'rgba(255,255,255,.16)', i * w / 6 + 2, 0, 3, h); } },
      logo(g, w, h, way) { blue(g, w, h); g.save(); g.translate(0, h * .19); arrows(g, w, h, way, 6, .92); g.restore(); },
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
    function wire(a, b) { C.zips.push({ a, b }); rod(a, b, .04, P.red); for (const [p, s] of [[a, 1], [b, -1]]) { const foot = p[1] - (s > 0 ? 4.3 : 4.6); for (const d of [-.7, .7]) rod([p[0] + d, foot, p[2] + s * .1], [p[0], p[1] + .25, p[2]], .07, P.red, { sides: 4 }); for (const d of [-1.5, 1.5]) rod([p[0] + d, foot, p[2] + s * 1.7], [p[0], p[1] + .1, p[2]], .04, P.iron, { sides: 4 }); mid(p[0], p[1] - .1, p[2], .3, .34, .3, P.red, { skip: '' }); } }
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
    yield .05;

    // ── 1 · START: run, a hand on the wall, the first gap ──
    house(-7, 84, 7, 106, 16, { wall: 'brick', floor: '', leave: 'n', rail: 'ew' });
    sheet((g, w, h) => { const k = w / 14.2; fill(g, '#56a5a0', 0, 0, w, h); const r = K.seeded(5); for (let i = 0; i < 2600; i++) fill(g, r() < .5 ? 'rgba(10,30,40,.10)' : 'rgba(220,255,250,.10)', r() * w, r() * h, 2 + r() * 3, 2); for (let i = 0; i <= 6; i++) fill(g, 'rgba(247,244,238,.92)', (1.1 + i * 2) * k - 2, 0, 5, h); fill(g, 'rgba(247,244,238,.95)', 0, 3.55 * k, w, .5 * k); g.fillStyle = 'rgba(247,244,238,.92)'; g.textAlign = 'center'; g.font = `900 ${1.5 * k}px "Arial Black", Arial, sans-serif`; for (let i = 0; i < 6; i++) g.fillText(String(i + 1), (2.1 + i * 2) * k, 3.1 * k); }, 14.2, 22.2, 1024, 1601, [[-7.1, 16.002, 106.1], [7.1, 16.002, 106.1], [7.1, 16.002, 83.9], [-7.1, 16.002, 83.9]]);
    over(-7, 92.7, 7, 93.3, 16, 1);
    for (const x of [-6.35, 6.35]) { solid(x - .2, 16, 95.4, x + .2, 21, 95.8, { noVault: true }); mid(x, 16, 95.6, .36, 5, .36, P.iron); mid(x, 16, 95.6, .8, .12, .8, 0x2c3447); }
    box(-6.6, 19.7, 95.42, 6.6, 21.3, 95.78, 0x23293a, { skip: '' }); word('START', 13.2, 1.6, [[-6.6, 19.7, 95.8], [6.6, 19.7, 95.8], [6.6, 21.3, 95.8], [-6.6, 21.3, 95.8]]); T.things.lamps([-6.3, 20.6, 95.8], [-4.4, 18.6, 104.8], 12, .7); T.things.lamps([6.3, 20.6, 95.8], [5.2, 19.2, 105], 12, .7);
    thing('stairs', -4.9, 16, 104.5, Math.PI, [3, 2.6, 2.6]); thing('ac', 5.4, 16, 104.9, Math.PI, [1.7, 1.2, 1.1]); thing('antenna', 6.2, 16, 103.2, 0, null, 3.2); thing('vent', -6, 16, 87.2, 0, [.4, .9, .4]); thing('planter', 5.9, 16, 88.4, Math.PI / 2, [.9, .95, 2.4], 2.4, .9, 4); for (const z of [97.4, 99, 100.6]) for (const s of [-1, 1]) T.fan(s * 6.1, 16, z, -s * 1.3); for (const s of [-1, 1]) { solid(s * 5.55 - .06, 16, 96.6, s * 5.55 + .06, 17, 101.4, { noVault: true }); for (const z of [96.6, 99, 101.4]) mid(s * 5.55, 16, z, .07, 1, .07, P.iron); rod([s * 5.55, 16.97, 96.6], [s * 5.55, 16.97, 101.4], .035, P.white, { sides: 4 }); }
    // ── 2 · over, over, under, and off the springboard ──
    house(-8, 50, 8, 77.5, 15.4, { wall: 'cream', leave: 'n', hold: 's', rail: 'ew' });
    over(-6, 71.2, 1.2, 72.6, 15.4, 1.15, 'air'); over(-1.2, 66.2, 6.5, 67.6, 15.4, 1.15, 'plants');
    under(-8, 59.5, 8, 60.5, 15.4, 'duct');
    spring(0, 52, 15.4, 0, -1, 17, 2);
    thing('tank', -5.9, 15.4, 55.6, 0, [2.6, 4.4, 2.6]); thing('skylight', 5.2, 15.4, 55.6, Math.PI / 2, [2, .6, 2.8]); thing('line', -5, 15.4, 64.2, 0, null, 4.6, 7); thing('chimney', 6.6, 15.4, 73.6, Math.PI / 2, [.8, 1.8, 1]); thing('elbow', 6.8, 15.4, 62.4, Math.PI, [.6, 1.1, .8]); thing('dish', -7, 15.4, 75.2, .6);
    T.perch(4.6, 15.45, 70.4); T.perch(-4.8, 15.45, 68.6);
    yield .15;
    // ── 3 · along the wall (or over the towers, slower) ──
    house(-8, 26, 8, 44, 18.6, { wall: 'rose', floor: 'tiles', leave: 'n', hold: 's', rail: 'ew', at: [1.6, 0] }); checkpoint(-8, 40.6, 8, 43, 18.6, 0);
    solid(-8, 18.6, 31, -2.5, 21.6, 36); box(-8, 18.6, 31, -2.5, 21.4, 36, 0xf3eadb, { skip: 'b' }); box(-8.2, 21.4, 30.8, -2.3, 21.6, 36.2, 0xb9ad9d, { skip: '' }); box(-6.2, 18.6, 36, -4.9, 20.8, 36.05, 0x5d7f86, { skip: 'n' }); box(-6.35, 18.6, 36, -4.75, 20.95, 36.03, 0xb9ad9d, { skip: 'n' }); mid(-5.55, 21.1, 36.12, .4, .12, .2, 0xffe0a0, { mat: K.glow }); box(-4.2, 19.5, 36, -3.1, 20.6, 36.04, 0xffdc94, { mat: K.glow, skip: 'n' }); T.put('ac', -4.4, 21.6, 32.6, 0); T.put('antenna', -7, 21.6, 34.8, 0, 3.6);
    over(-2.5, 33.2, 8, 33.8, 18.6, 1);
    thing('parasol', 5.6, 18.6, 38.4, .4, [.3, 2.4, .3], 0x3f8f8b); thing('planter', 6.9, 18.6, 31, Math.PI / 2, [.9, .95, 2.4], 2.4, .9, 8); thing('pot', -6.9, 18.6, 38.6, 0, [.8, .6, .8], 3); thing('pot', -6.9, 18.6, 28.4, 0, [.8, .6, .8], 5);
    board(2.7, 15, 5, 3.3, 25.5, 28.6, { faces: [['w', -1, 'arrows'], ['e', 1]], legs: 3, art: 'logo' });
    for (const [z0, z1, top] of [[17.2, 20, 18.2], [9.8, 12.6, 17.8]]) { house(-6.4, z0, -3.6, z1, top, { wall: 'brick', floor: 'slab', hold: 'nsew' }); }
    // ── 4 · up the wall ──
    house(-8, -9, 8, 4.5, 17.4, { wall: 'sand', floor: 'deck', hold: 's', rail: 'ew' }); solid(4.4, 17.4, -9, 8, 19.4, -6.4); for (const [x, y, z, s] of [[5.4, 17.4, -8, 1.8], [7.2, 17.4, -7.9, 1.5], [5.5, 19.2, -8, .2], [7.1, 18.9, -8, 1]]) if (s > .5) T.put('crate', x, y, z, .02, s);
    house(-8, -27, 8, -9, 22.2, { wall: 'office', floor: 'slab', leave: 'n', hold: 's', rail: 'ew' }); checkpoint(-8, -12.6, 8, -10, 22.2, 0);
    chevron(0, -4.6, 17.42, 0, 1); chevron(0, -5.8, 17.42, 0, .9);
    over(-5, -19.4, 5, -18, 22.2, 1.05, 'air');
    thing('parasol', -5.6, 17.4, 1.4, .3, [.3, 2.4, .3], 0x7a5a8f); thing('parasol', 5.8, 17.4, .8, .9, [.3, 2.4, .3], 0x7a5a8f); T.fan(-6.3, 17.4, -.2, 1.2); T.fan(6.4, 17.4, 2.4, -2); T.fan(6.7, 17.4, -1.2, -1.4); thing('planter', -6.6, 17.4, -4.4, Math.PI / 2, [.9, .95, 2.4], 2.4, .9, 12); T.things.lamps([-7.8, 21.2, -8.9], [-7.4, 20.4, 4], 10, .6); T.things.lamps([7.8, 21.2, -8.9], [7.4, 20.4, 4], 10, .6); for (const x of [-7.4, 7.4]) rod([x, 17.4, 4], [x, 20.5, 4], .05, P.iron, { sides: 4 });
    thing('stairs', 5.9, 22.2, -14.6, -Math.PI / 2, [2.6, 2.6, 3]); thing('ac', -6.6, 22.2, -16, Math.PI / 2, [1.1, 1.2, 1.7]); thing('ac', -6.6, 22.2, -18.3, Math.PI / 2, [1.1, 1.2, 1.7]); thing('vent', 6.8, 22.2, -21.6, 0, [.4, .9, .4]); steam(5.2, -25.4, 22.2, 0, -1, 17.4, 6.4, 17.6, { period: 2.6, on: .95, from: 0 }); T.perch(-3.8, 22.25, -23.6);
    yield .3;
    // ── 5 · from bar to bar (or along the wall on the left) ──
    bar(0, 27.2, -31.2, 'x'); bar(0, 27.2, -37.7, 'x');
    board(-8.6, 20, -43, -8, 29, -26.6, { faces: [['e', 1]], legs: 3, art: 'cloth' });
    // ── 6 · the crane: a narrow beam and what swings across it (or along the wall) ──
    house(-8, -60, 10, -43, 21.4, { wall: 'raw', floor: 'slab', trim: 0xc9c4b9, leave: 'e', hold: 's', rail: 'w', at: [0, -54] }); checkpoint(-8, -47.6, 10, -45, 21.4, -Math.PI / 2, 0, -49.5);
    solid(10, 20.9, -54.6, 30, 21.4, -53.4); box(10, 21.2, -54.6, 30, 21.4, -53.4, P.yellow, { skip: '' }); for (const z of [-54.5, -53.5]) { rod([10, 20.1, z], [30, 20.1, z], .08, 0xd99a12, { sides: 4 }); for (let x = 10; x < 30; x += 2) { rod([x, 20.1, z], [x + 1, 21.2, z], .05, 0xd99a12, { sides: 4 }); rod([x + 1, 21.2, z], [x + 2, 20.1, z], .05, 0xd99a12, { sides: 4 }); } } for (let x = 11; x < 30; x += 2) box(x, 21.405, -54.6, x + .12, 21.41, -53.4, 0xb07a0c, { skip: 'b' });
    board(9.6, 19, -61, 30.4, 29, -60.4, { faces: [['s', 1]], legs: 3, art: 'eraser' });
    C.movers.push({ kind: 'ball', x: 20, y: 22.6, z: -54, rope: 14, swing: .42, period: 2.9, from: 1.08, r: 1.05 });
    for (const [x, z] of [[-6.6, -57.6], [-5, -57.8]]) thing('bricks', x, 21.4, z, 0, [1.3, 1, 1.1], x * -7 | 0); thing('sacks', 7.9, 21.4, -46.2, .1, [1.4, .9, 1.2]); thing('rebar', -5.4, 21.4, -44.6, 0, null); thing('barrel', 8.8, 21.4, -48.4, 0, [.6, .9, .6]); thing('barrel', 9, 21.4, -49.3, 0, [.6, .9, .6], 0x7a5a8f); thing('barrier', 6.4, 21.4, -59, 0, null); thing('barrier', 8.4, 21.4, -58.8, .15, null); for (let x = -7.4; x < 10; x += 2.9) for (const z of [-59.7]) { rod([x, 21.4, z], [x, 22.5, z], .05, 0x8a5a48, { sides: 4 }); rod([x + .3, 21.4, z], [x + .3, 22.3, z], .05, 0x8a5a48, { sides: 4 }); }
    bend(-.6, 21.4, -59.3, 's', 7, 1);
    crane();
    // ── 7 · under the girder and onto the wire ──
    house(30, -62, 48, -46, 21.4, { wall: 'raw', floor: 'slab', trim: 0xc9c4b9, leave: 'n', hold: 'w', rail: 'e', at: [43, 0] }); checkpoint(30.6, -62, 33, -46, 21.4, -Math.PI / 2, 32, -54); C.checkpoints.at(-1).train = 3.1;      // (so many seconds later you hang on the wire, and the train goes through under you)
   
    under(37, -62, 38, -46, 21.4, 'girder'); bend(47.2, 21.4, -55.6, 'w', 7, -1);
    wire([43, 25.7, -60.6], [43, 19.2, -101]);
    thing('sacks', 46.6, 21.4, -47.4, 0, [1.4, .9, 1.2]); thing('bricks', 46.6, 21.4, -49.4, 1.57, [1.1, 1, 1.3], 4); thing('crate', 46.7, 21.4, -52, .1, [1.1, 1.1, 1.1], 1.1); thing('rebar', 41.6, 21.4, -47.2, 0, null); thing('barrier', 40, 21.4, -61.3, 0, null); thing('barrier', 46.6, 21.4, -61.3, 0, null);
    yield .45;
    // ── 8 · the sun field: three in a row ──
    house(34, -122, 52, -96, 14.6, { wall: 'slate', floor: 'dark', trim: 0xd3d8e0, leave: 'n', hold: 's', rail: 'ew' }); checkpoint(34, -105, 52, -102, 14.6, 0);
    for (const z of [-109, -114, -119]) over(35.5, z - .5, 50.5, z + .5, 14.6, 1.05, 'sun');
    thing('stairs', 36, 14.6, -98.2, Math.PI / 2, [2.6, 2.6, 3]); thing('ac', 50.4, 14.6, -98, -Math.PI / 2, [1.1, 1.2, 1.7]); thing('ac', 50.4, 14.6, -100.3, -Math.PI / 2, [1.1, 1.2, 1.7]); T.perch(47.5, 14.65, -106.6);
    // ── 9 · up once more, and down: roll! ──
    house(36, -137, 50, -127, 18.4, { wall: 'tower', floor: 'dark', trim: 0xe6ebf1, leave: 'n', hold: 's', rail: 'ew' }); checkpoint(36, -130.6, 50, -128, 18.4, 0);
    sheet(g => { g.clearRect(0, 0, 512, 512); g.strokeStyle = '#f7f4ee'; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 230, 0, 7); g.stroke(); fill(g, '#f7f4ee', 150, 130, 44, 252); fill(g, '#f7f4ee', 318, 130, 44, 252); fill(g, '#f7f4ee', 190, 234, 130, 44); }, 7, 7, 512, 512, [[39.6, 18.412, -129.4], [46.4, 18.412, -129.4], [46.4, 18.412, -136.2], [39.6, 18.412, -136.2]], { alpha: true });
    house(35, -172, 51, -146.5, 10, { wall: 'brick', floor: 'white', hold: 's', rail: 'ew' });
    C.finish = { x0: 35, x1: 51, z: -154.6, y: 10 };
    for (let i = 0; i < 16; i++) for (let k = 0; k < 2; k++) quad(K.lit, [35 + i, 10.012, -154.6 + k * .7 + .7], [36 + i, 10.012, -154.6 + k * .7 + .7], [36 + i, 10.012, -154.6 + k * .7], [35 + i, 10.012, -154.6 + k * .7], (i + k) % 2 ? 0xf7f4ee : 0x23293a);
    for (const x of [35.6, 50.4]) { solid(x - .25, 10, -156.4, x + .25, 16, -155.9, { noVault: true }); mid(x, 10, -156.15, .44, 6, .44, P.iron); mid(x, 10, -156.15, .9, .14, .9, 0x2c3447); for (let i = 0; i < 6; i++) K.ball(x + [.3, -.32, .1, -.2, .35, -.1][i], 11 + i * .82, -155.8 + (i % 2 ? .18 : -.1), .44 + (i % 3) * .06, [P.yellow, 0xf7f4ee, 0x3f8f8b][i % 3], 1.12, 1); }
    box(35.4, 14.6, -156.35, 50.6, 16.4, -155.95, 0x23293a, { skip: '' }); word('FINISH', 15.2, 1.8, [[35.4, 14.6, -155.93], [50.6, 14.6, -155.93], [50.6, 16.4, -155.93], [35.4, 16.4, -155.93]], '#ffc21f', '#23293a');
    solid(35, 10, -172, 51, 11.25, -171.8, { noVault: true }); for (let x = 35; x <= 51; x += 2) mid(x, 10, -171.9, .08, 1.2, .08, P.iron); rod([35, 11.22, -171.9], [51, 11.22, -171.9], .05, P.iron, { sides: 4 }); rod([35, 10.7, -171.9], [51, 10.7, -171.9], .03, P.iron, { sides: 4 });
    for (const [x, z] of [[40, -168.6], [46, -168.8]]) thing('parasol', x, 10, z, x, [.3, 2.4, .3], x < 43 ? 0x3f8f8b : 0x7a5a8f); for (const x of [42.2, 43.8]) thing('chair', x, 10, -170, Math.PI, null, 0x3f8f8b);
    { const r = K.seeded(404); for (const s of [-1, 1]) { const rope = 43 + s * 5.6; solid(rope - .06, 10, -169, rope + .06, 11, -157.4, { noVault: true }); for (let z = -157.4; z > -169.1; z -= 2.9) mid(rope, 10, z, .08, 1, .08, P.iron); rod([rope, 10.97, -169], [rope, 10.97, -157.4], .035, P.white, { sides: 4 }); for (let i = 0; i < 15; i++) { const x = rope + s * (.55 + r() * 1.5), z = -157.6 - (i + r() * .6) * .76; T.fan(x, 10, z, -s * 1.5708 + (r() - .5) * .5); } } }
    T.things.lamps([35.6, 15.8, -156.3], [35.3, 13.4, -171.6], 14, 1); T.things.lamps([50.4, 15.8, -156.3], [50.7, 13.4, -171.6], 14, 1); T.things.lamps([35.6, 15.8, -156.3], [50.7, 13.4, -171.6], 20, 1.2); T.things.lamps([50.4, 15.8, -156.3], [35.3, 13.4, -171.6], 20, 1.2); for (const x of [35.3, 50.7]) rod([x, 10, -171.6], [x, 13.5, -171.6], .06, P.iron, { sides: 4 });
    yield .55;

    // the crane the ball hangs from: its mast stands in the street behind the blue wall
    function crane() {
      const x = 20, z = -66, y = 37, gold = 0xe9ae22; for (const [a, b] of [[-.8, -.8], [.8, -.8], [.8, .8], [-.8, .8]]) rod([x + a, 0, z + b], [x + a, y + 6, z + b], .11, gold, { sides: 4 });
      for (let k = 0; k < y + 5; k += 1.9) for (const [a, b, c, d] of [[-.8, -.8, .8, -.8], [.8, -.8, .8, .8], [.8, .8, -.8, .8], [-.8, .8, -.8, -.8]]) rod([x + a, k, z + b], [x + c, k + 1.9, z + d], .055, gold, { sides: 4 });
      mid(x, y - .4, z, 2.6, .5, 2.6, 0x3b4252); mid(x + 1.7, y - 1.6, z + .4, 1.4, 1.9, 1.7, 0xf4ead0); mid(x + 1.7, y - .9, z + 1.27, 1.2, .9, .04, 0x7fb0d6); mid(x + 2.42, y - .9, z + .4, .04, .9, 1.4, 0x7fb0d6);
      const arm = (z0, z1, tip) => { const s = Math.sign(z1 - z0); for (const a of [-.6, .6]) rod([x + a, y, z0], [x + a, y, z1], .08, gold, { sides: 4 }); rod([x, y + 1.3, z0], [x, y + 1.3, z1 - s * 1.2], .08, gold, { sides: 4 }); for (let k = z0; s * (z1 - k) > 1; k += s * 1.6) { rod([x - .6, y, k], [x, y + 1.3, k + s * .8], .045, gold, { sides: 4 }); rod([x, y + 1.3, k + s * .8], [x + .6, y, k + s * 1.6], .045, gold, { sides: 4 }); rod([x - .6, y, k], [x + .6, y, k + s * 1.6], .045, gold, { sides: 4 }); } rod([x, y + 6, z], [x, y + 1.2, tip], .04, 0x3b4252, { sides: 4 }); };
      arm(z, z + 26, z + 20); arm(z, z - 10, z - 8); mid(x, y - 1.6, z - 8.6, 1.6, 1.9, 2, 0x8f8a86); mid(x, y - .35, -54, 1.1, .35, 1.3, 0x3b4252); mid(x, y + 6, z, .3, .3, .3, 0xff5648, { mat: K.glow });
    }
    T.town(roofs); yield .8;
    K.done(); T.moving(); yield .95;

    // The sun goes with you: its shadows are sharp round you, wherever on the course you are. (Put back when the match is cleaned up: C.sunDown)
    const way = new THREE.Vector3(Math.cos(WEST_SUN[1]) * Math.sin(WEST_SUN[0]), Math.sin(WEST_SUN[1]), -Math.cos(WEST_SUN[1]) * Math.cos(WEST_SUN[0])), REACH = 46, side = new THREE.Vector3().crossVectors(way, new THREE.Vector3(0, 1, 0)).normalize(), rise = new THREE.Vector3().crossVectors(side, way), mark = new THREE.Vector3();
    G.userData.relight = () => { mapAmbient.intensity = .27; mapSkyFill.intensity = 1; mapSkyFill.color.setHex(0xa8c0ff); mapSkyFill.groundColor.setHex(0xe0a68a); sun.intensity = 4; sun.color.setHex(0xffcf9e); };
    function light() {
      const c = sun.shadow.camera, grain = REACH * 2 / sun.shadow.mapSize.x; mark.copy(camera.position); const u = Math.round(mark.dot(side) / grain) * grain, v = Math.round(mark.dot(rise) / grain) * grain, w = mark.dot(way); mark.set(0, 0, 0).addScaledVector(side, u).addScaledVector(rise, v).addScaledVector(way, w);      // (whole grains, or the edges of the shadows crawl)
      sun.target.position.copy(mark); sun.target.updateMatrixWorld(); sun.position.copy(mark).addScaledVector(way, 110); if (c.right !== REACH) { c.left = c.bottom = -REACH; c.right = c.top = REACH; c.near = .5; c.far = 230; c.updateProjectionMatrix(); sun.shadow.normalBias = .06; }
    }
    C.sunDown = () => { sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); sun.shadow.normalBias = .02; };
    C.town = T; MAP_MECH[ID] = { reset() {}, update(dt) { light(); T.update(dt); } };
  });
})();
