// ── Every weapon goes off in its own way ─────────────────────────────────────────────────────────
// The rocket keeps the ball of fire of blast.js. The others are told here, each by what one would know it by in a single picture, and in the shape it reaches (BLAST_SHAPES, game/blast-shapes.js):
//   frag               a star of grey smoke and splinters that fly low over the ground         mortar_rifle   the ground itself, ten metres up, and it rains earth
//   grenade_launcher   burning lumps on arms of white smoke, like a spider; each goes off again   satchel       a wave of fire that rolls out along the ground, and black smoke over it
//   claymore           a fan of steel and torn-up dust, forwards only                          c4            a white dome of pressed air, and black teeth round it
//   land_mine          a jet of fire and dirt, straight up                                     moon_mine     violet dust that does not come down again
//   javelin_launcher   a spear of light from above, then the fire                              boombow       eight rays
// Only looks and pitch. What they are made of: the gas (PVP_BLAST.gas), burning sparks (PVP_SPARKS), everything small (PVP_SPECKS).
//   PVP_BOOMS.show(kind, at, floor, { dir, lumps })   true: it is drawn. floor: the height of the ground under it. dir: where a claymore points. lumps: blastLumps
//   PVP_BOOMS.lumps(at, floor, lumps, skin)           only the lumps of a grenade launcher that wears a skin with a burst of its own, in the skin's colours
//   PVP_BOOMS.has(kind)   .pitch(kind)
window.PVP_BOOMS = (() => {
  'use strict';
  const P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0], TAU = 6.2832, FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2), Z = P(0, 0, 1);
  const add = (...a) => PVP_SPECKS.add(...a), gas = (...a) => PVP_BLAST.gas(...a), later = [];
  const ball = (a, e, v) => P(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v);
  // Dust and smoke are as bright as the day. FIRE: the gas in its own colours
  const day = () => Math.max(.26, Math.min(1, sun.intensity * .42 + mapAmbient.intensity * .5 + mapSkyFill.intensity * .4)), dim = c => { const k = day(); return Math.round((c >> 16) * k) << 16 | Math.round((c >> 8 & 255) * k) << 8 | Math.round((c & 255) * k); };
  const FIRE = [0, 0, 0, 0], dust = (...three) => [...three.map(dim), 2], EARTH = [0x7a5c3e, 0xb08f66, 0x503a26], CLAY = [0x59452f, 0x86694a, 0x382a1b], GREY = [0x7a766f, 0xb9b4aa, 0x4d4a45], WHITE = [0xdedad2, 0xffffff, 0xefebe4], BLACK = [0x2e2a26, 0x57504a, 0x191613];
  let few = 1;
  const some = n => Math.max(1, Math.round(n * few));
  function flash(at, size, life, color = 0xfff2d2) { add('glint', { at, size, life, color, glow: true, hold: .45 }); add('puff', { at, size: size * .36, life: life * .75, color: 0xffffff, glow: true, hold: .6 }); add('puff', { at, size: size * .9, grow: 1.3, life: life * 2, color, alpha: .6, glow: true }); }
  function light(at, floor, size, life, color = 0xffd9a0, alpha = .85) { if (at.y - floor < 3) add('lit', { at: P(at.x, floor + .05, at.z), turn: FLAT, size, life, color, alpha, glow: true }); }
  function soot(at, floor, size, color = 0xffffff) { if (at.y - floor < 2) later.push([.28, () => add('burnt', { at: P(at.x, floor + .035, at.z), turn: FLAT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(Z, rnd(0, TAU))), size, life: 14, color, alpha: .9, hold: .7 })]); }
  // Lumps of ground and bits of metal. up: how steep [from, to]
  function clods(at, floor, n, v, up, size, colors, life = [1.4, 2.8]) { for (let i = 0; i < some(n); i++) { const big = rnd(...size); add('chip', { at, v: ball(rnd(0, TAU), rnd(...up), rnd(...v)), size: [big, big * rnd(.5, 1), big * rnd(.6, 1.2)], color: dim(one(colors)), life: rnd(...life), hold: .85, fall: 17, spin: rnd(4, 13), floor: floor + big * .4 }); } }
  // Dust that runs out over the ground
  function skirt(at, floor, n, v, size, color, life = [.5, .95], alpha = .36) { for (let i = 0; i < some(n); i++) { const a = (i + rnd(-.4, .4)) / some(n) * TAU, s = rnd(...v); add('puff', { at: P(at.x + Math.cos(a) * .8, floor + .25, at.z + Math.sin(a) * .8), v: P(Math.cos(a) * s, rnd(.2, 1), Math.sin(a) * s), size: rnd(...size), grow: 3.3, life: rnd(...life), color: dim(color), alpha }); } }
  const sparks = (at, floor, n, v, up, how, way = () => rnd(0, TAU)) => { for (let i = 0; i < some(n); i++) PVP_SPARKS.add({ at, v: ball(way(i), rnd(...up), rnd(...v)), floor, ...how, life: rnd(...how.life), pop: how.pop ? rnd(...how.pop) : 0, hot: one(how.hot), cold: one(how.cold) }); };
  // An arm of smoke along `way`, out to `far` metres: balls of gas that stay in touch, smaller towards its end
  function arm(from, way, far, thick, life, floor, dyes, { drag = 4.4, fall = 0, rise = .25 } = {}) { const n = Math.max(4, Math.ceil(far / thick * 2.1)); for (let k = 0; k < n; k++) { const u = (k + .6) / n; gas(from.clone().addScaledVector(way, .3), way.clone().multiplyScalar(far * u * drag), thick * (1.25 - .72 * u), life * (.85 + .2 * u), floor, dyes, { drag, wait: .03 * u, fall, rise }); } }
  const STEEL = { tail: .05, thick: .017, drag: 8.6, life: [.1, .26], pop: [.08, .22], hot: [0xffffff, 0xffeebc], cold: [0xffb84e, 0xff9a30] }, EMBER = { tail: .16, thick: .026, drag: 3.2, life: [.4, 1], hot: [0xffe39a, 0xffc24a], cold: [0xff7a14, 0xe04a08] };

  // Glowing lumps in high arcs, smoke behind them, a small bang where each comes down
  function arc(at, lumps, C) {
    for (const l of lumps) {
      const from = P(at.x, at.y, at.z), v = P(l.vx, l.vy, l.vz), secs = l.secs, n = Math.max(6, some(secs / .045)); add('puff', { at: from, v, fall: 16, life: secs, hold: .95, size: .34, color: C.hot, glow: true }); add('glint', { at: from, v, fall: 16, life: secs, hold: .95, size: .62, color: C.glow, glow: true });
      for (let k = 0; k < n; k++) { const t = secs * (k + .5) / n; gas(P(at.x + l.vx * t, at.y + l.vy * t - 8 * t * t, at.z + l.vz * t), P(rnd(-.3, .3), rnd(.1, .5), rnd(-.3, .3)), .75 + .55 * k / n, rnd(.95, 1.35), -1000, C.trail, { wait: t, drag: 2, rise: .3 }); }
      later.push([secs, () => { const there = P(l.x, l.y + .25, l.z); flash(there, 1.1, .08, C.flash); light(there, l.y, 2.4, .25, C.lit); for (let k = 0; k < 2; k++) gas(there, P(rnd(-.8, .8), rnd(1, 2.4), rnd(-.8, .8)), rnd(1.3, 1.8), rnd(.4, .6), l.y, C.fire); sparks(there, l.y, 16, [7, 16], [.1, 1.4], { ...C.spark, life: [.25, .6] }); soot(there, l.y, .4); }]);
    }
  }

  const LOOKS = {
    // splinters: a crack, hardly any fire, and everything goes sideways
    frag(at, floor) {
      const mid = P(at.x, Math.max(at.y, floor + .35), at.z), smoke = dust(...GREY); flash(mid, 2.3, .08); light(at, floor, 4.6, .16, 0xffe2b0);
      gas(mid, P(0, 1, 0), 2.7, .34, floor, FIRE, { drag: 1.6 }); for (let i = 0; i < 3; i++) gas(mid, ball(rnd(0, TAU), .5, 1.4), rnd(2.4, 3), rnd(1.1, 1.5), floor, smoke, { rise: .8, wait: .03 });
      for (let i = 0, n = 13, turn = rnd(0, TAU); i < n; i++) { const way = ball(turn + i / n * TAU + rnd(-.13, .13), i % 3 ? rnd(.06, .34) : rnd(.6, 1.25), 1); arm(mid, way, rnd(3.6, 5.2), 1.5, .62, floor, smoke); }
      sparks(mid, floor, 170, [55, 100], [-.05, .16], STEEL); sparks(mid, floor, 40, [40, 80], [.2, 1.25], STEEL); skirt(at, floor, 30, [8, 13], [.3, .5], 0xa89c8a); clods(mid, floor, 26, [5, 13], [.2, 1.3], [.03, .08], [0x2a2826, 0x45423e, 0x6a655e]); soot(at, floor, .95);
    },
    // the shell digs itself in first
    mortar_rifle(at, floor) {
      const foot = P(at.x, floor + .3, at.z), earth = dust(...EARTH), clay = dust(...CLAY); flash(foot, 1.7, .08, 0xffd9a0); light(at, floor, 3.4, .2, 0xffb868); gas(foot, P(0, 2.5, 0), 2, .3, floor, FIRE);
      for (let i = 0; i < 24; i++) gas(P(at.x + rnd(-.35, .35), floor + .3, at.z + rnd(-.35, .35)), P(rnd(-.9, .9), 5 + i * .98, rnd(-.9, .9)), rnd(1.4, 2) + i * .035, rnd(1.25, 1.75), floor, i % 3 ? earth : clay, { drag: 1.45, fall: 10, wait: i * .006, rise: 0 });
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; gas(foot, P(Math.cos(a) * rnd(3, 4.6), rnd(21, 25.5), Math.sin(a) * rnd(3, 4.6)), rnd(1.5, 2.1), rnd(1.5, 1.9), floor, earth, { drag: 1.5, fall: 10, rise: 0 }); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; gas(foot, P(Math.cos(a) * rnd(5, 8), rnd(.6, 2), Math.sin(a) * rnd(5, 8)), rnd(1.1, 1.6), rnd(.8, 1.2), floor, i % 2 ? earth : clay, { drag: 2.6, rise: .1 }); }
      clods(foot, floor, 90, [8, 21], [1.05, 1.55], [.05, .17], [0x5a4029, 0x7a5a3a, 0x3f2d1c], [1.8, 3]); clods(foot, floor, 14, [9, 17], [1.1, 1.5], [.22, .38], [0x5a4029, 0x4a3521], [2, 3]); sparks(foot, floor, 24, [16, 30], [.9, 1.5], EMBER); soot(at, floor, 1.35, 0xc8a47c);
    },
    // white-hot lumps that trail smoke, come down in a ring and go off once more (when and where: blastLumps)
    grenade_launcher(at, floor, { lumps = [] }) {
      const mid = P(at.x, Math.max(at.y, floor + .6), at.z), white = dust(...WHITE); flash(mid, 3.1, .1, 0xfffbe8); light(at, floor, 6, .32, 0xfff0c4);
      for (let i = 0; i < 4; i++) gas(mid, ball(i * 1.57 + rnd(0, 1), rnd(.2, 1.1), 3), rnd(2.2, 2.9), rnd(.45, .6), floor, [0xffc23a, 0xffffff, dim(0xd8d4cc), 4], { drag: 2 }); sparks(mid, floor, 80, [14, 34], [-.05, 1.5], { ...EMBER, hot: [0xffffff, 0xfff0b0], cold: [0xffc23a, 0xff9a1e] });
      arc(at, lumps, { hot: 0xffe9a8, glow: 0xffd98a, trail: white, flash: 0xfff2c0, lit: 0xffd9a0, fire: FIRE, spark: EMBER }); soot(at, floor, .9);
    },
    // too much of everything, and all of it runs along the ground
    satchel(at, floor) {
      const mid = P(at.x, Math.max(at.y, floor + .9), at.z), black = dust(...BLACK); flash(mid, 5.4, .15, 0xffe6ba); light(at, floor, 10, .55, 0xff9a4a);
      for (let i = 0, n = 30; i < n; i++) { const a = (i + rnd(-.3, .3)) / n * TAU, v = rnd(17.5, 21); gas(P(at.x + Math.cos(a) * .9, floor + rnd(.6, 1), at.z + Math.sin(a) * .9), P(Math.cos(a) * v, rnd(.2, 1.3), Math.sin(a) * v), rnd(2.5, 3.4), rnd(.8, 1.1), floor, FIRE, { drag: 2.35, rise: .35 }); }
      for (let i = 0, n = 16; i < n; i++) { const a = (i + rnd(-.3, .3)) / n * TAU, v = rnd(8, 12); gas(P(at.x, floor + rnd(.8, 1.4), at.z), P(Math.cos(a) * v, rnd(1, 3), Math.sin(a) * v), rnd(2.8, 3.6), rnd(.9, 1.3), floor, FIRE, { drag: 2.1, wait: rnd(0, .05), rise: .6 }); }
      for (let i = 0; i < 13; i++) gas(P(at.x + rnd(-1, 1), floor + 1, at.z + rnd(-1, 1)), P(rnd(-.8, .8), 3 + i * 1.05, rnd(-.8, .8)), rnd(3, 4.4), rnd(2.4, 3.3), floor, black, { drag: .85, wait: .16 + i * .016, rise: 1.2 });
      add('ring', { at: P(at.x, floor + .07, at.z), turn: FLAT, size: 1.5, grow: 6, life: .38, color: 0xfff0d8, alpha: .6, glow: true }); clods(mid, floor, 46, [8, 20], [.15, 1.35], [.05, .2], [0x1f1b18, 0x3a332c, 0x5c5248]); sparks(mid, floor, 90, [18, 42], [.05, 1.4], EMBER); skirt(at, floor, 34, [12, 19], [.5, .8], 0xa08e78, [.7, 1.2]); soot(at, floor, 2.6);
    },
    claymore(at, floor, { dir = { x: 0, z: -1 } }) {
      const to = Math.atan2(dir.z, dir.x), fan = () => to + rnd(-1, 1) * .6, mid = P(at.x + dir.x * .3, Math.max(at.y, floor + .3), at.z + dir.z * .3), dirt = dust(...EARTH), smoke = dust(...GREY); flash(mid, 2.5, .09); for (let k = 0; k < 4; k++) light(P(at.x + dir.x * (1 + k * 1.9), at.y, at.z + dir.z * (1 + k * 1.9)), floor, 2 + k * .7, .2 - .02 * k);
      for (let i = 0; i < 6; i++) { const a = to + rnd(-.32, .32), v = rnd(9, 17); gas(mid, P(Math.cos(a) * v, rnd(.4, 1.6), Math.sin(a) * v), rnd(1.3, 2), rnd(.28, .42), floor, FIRE, { drag: 3 }); }
      sparks(mid, floor, 280, [80, 128], [-.03, .15], { ...STEEL, drag: 9.4 }, fan); for (let i = 0; i < 36; i++) { const a = fan(), v = rnd(6, 25); gas(P(at.x + dir.x * .6, floor + .35, at.z + dir.z * .6), P(Math.cos(a) * v, rnd(.3, 1.8), Math.sin(a) * v), rnd(1, 1.9), rnd(.75, 1.25), floor, i % 3 ? dirt : smoke, { drag: 2.7, rise: .25 }); }
      for (let i = 0; i < 12; i++) { const a = to + Math.PI + rnd(-1.1, 1.1), v = rnd(4, 9); gas(P(at.x, floor + .35, at.z), P(Math.cos(a) * v, rnd(.5, 2), Math.sin(a) * v), rnd(1, 1.6), rnd(.7, 1.05), floor, smoke, { drag: 2.8, rise: .4 }); }
      for (let i = 0; i < some(40); i++) { const a = fan(), v = rnd(8, 22), big = rnd(.03, .1); add('chip', { at: mid, v: P(Math.cos(a) * v, rnd(1, 7), Math.sin(a) * v), size: [big, big * .6, big], color: dim(one([0x5a4029, 0x7a5a3a, 0x3a3632])), life: rnd(1, 2), hold: .8, fall: 17, spin: 9, floor: floor + .03 }); } soot(at, floor, .8);
    },
    c4(at, floor) {
      const mid = P(at.x, Math.max(at.y, floor + .5), at.z), white = dust(...WHITE), black = dust(...BLACK); flash(mid, 4.4, .12, 0xeef6ff); light(at, floor, 8.5, .34, 0xdcecff); dome(P(at.x, floor, at.z), 7.6, .3);
      for (let i = 0, n = 18; i < n; i++) gas(mid, ball(i * 2.39996, rnd(.02, 1.3), rnd(23, 29)), rnd(1.5, 2.2), rnd(.32, .5), floor, white, { drag: 5 }); for (let i = 0; i < 3; i++) gas(mid, ball(i * 2.1, .7, 3), rnd(2, 2.6), rnd(.4, .5), floor, FIRE);
      for (let i = 0, n = 12, turn = rnd(0, TAU); i < n; i++) { const way = ball(turn + i / n * TAU + rnd(-.1, .1), rnd(.55, 1.1), 1); arm(mid, way, rnd(5.6, 7.6), 1.55, .85, floor, black, { drag: 3.4, fall: 2 }); }
      sparks(mid, floor, 90, [34, 66], [0, 1.45], { tail: .07, thick: .024, drag: 6, life: [.18, .42], hot: [0xffffff, 0xdff0ff], cold: [0x7fb8ff, 0x9ad0ff] }); clods(mid, floor, 34, [8, 20], [.4, 1.35], [.05, .16], [0x1f1b18, 0x3a332c]); skirt(at, floor, 30, [14, 21], [.4, .7], 0xb8b0a4); soot(at, floor, 1.8);
    },
    land_mine(at, floor) {
      const foot = P(at.x, floor + .2, at.z), earth = dust(...EARTH); flash(foot, 2.2, .09); light(at, floor, 4.4, .26, 0xffa850);
      for (let i = 0; i < 9; i++) gas(foot, P(rnd(-.7, .7), 5 + i * 2.4, rnd(-.7, .7)), 1.75 - i * .07, rnd(.38, .6), floor, FIRE, { drag: 2, wait: i * .005 }); for (let i = 0; i < 16; i++) gas(foot, P(rnd(-1.3, 1.3), 5 + i * 1.35, rnd(-1.3, 1.3)), rnd(1.1, 1.6), rnd(1, 1.45), floor, earth, { drag: 1.6, fall: 9, wait: .05 + i * .006 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rnd(-.2, .2), v = rnd(5, 7.4); gas(foot, P(Math.cos(a) * v, rnd(.8, 2.4), Math.sin(a) * v), rnd(1, 1.4), rnd(.7, 1), floor, earth, { drag: 2.6 }); }
      sparks(foot, floor, 80, [20, 46], [1.22, 1.55], EMBER); clods(foot, floor, 46, [8, 19], [1.1, 1.5], [.04, .13], [0x5a4029, 0x7a5a3a, 0x2f2a26]); skirt(at, floor, 22, [6, 10], [.3, .5], 0xa08e78); soot(at, floor, 1.1);
    },
    moon_mine(at, floor) {
      const mid = P(at.x, Math.max(at.y, floor + .8), at.z), violet = [dim(0x9a83ff), dim(0xf3eeff), dim(0x5b4a94), 1]; flash(mid, 3, .14, 0xe6dcff); light(at, floor, 6.5, .7, 0xa58cff, .7);
      for (let i = 0, n = 15; i < n; i++) gas(mid, ball(i * 2.39996, Math.asin(1 - 2 * (i + .5) / n) * .9 + .2, rnd(5, 8)), rnd(2.1, 3), rnd(2.1, 3), floor, violet, { drag: 2.2, rise: rnd(.5, 1) }); add('ring', { at: P(at.x, floor + .07, at.z), turn: FLAT, size: 1.2, grow: 5.2, life: .8, color: 0xb9a4ff, alpha: .7, glow: true });
      sparks(mid, floor, 130, [10, 22], [-.3, 1.5], { tail: .16, thick: .022, drag: 3.6, fall: -.5, life: [1.4, 3], pop: [.16, .42], hot: [0xffffff, 0xe6dcff], cold: [0xb08cff, 0x8c6cff] });
      for (let i = 0; i < some(24); i++) { const big = rnd(.04, .14); add('gem', { at: mid, v: ball(rnd(0, TAU), rnd(.3, 1.3), rnd(2, 5)), size: big, color: dim(one([0x8d86a8, 0xb9b2d4])), life: rnd(2.4, 3.6), hold: .7, fall: 1.7, spin: 2.4, floor: floor + big }); }
    },
    javelin_launcher(at, floor) {
      const top = P(at.x, at.y + 11, at.z); for (let i = 0; i < 26; i++) PVP_SPARKS.add({ at: P(top.x + rnd(-.12, .12), top.y + rnd(-1, 1), top.z + rnd(-.12, .12)), v: P(0, -rnd(120, 170), 0), life: .1, tail: .09, thick: .07, drag: 1, fall: 0, floor, hot: 0xffffff, cold: 0x9fd0ff });
      later.push([.07, () => { PVP_BLAST.burst(at, 1, floor); add('glint', { at, size: 3.4, life: .12, color: 0xe6f2ff, glow: true, hold: .5 }); sparks(at, floor, 110, [30, 62], [1.36, 1.56], { tail: .13, thick: .034, drag: 3.2, life: [.5, 1.1], hot: [0xffffff, 0xd6ecff], cold: [0xff9a30, 0x7fb8ff] }); }]);
    },
    boombow(at, floor) {
      PVP_BLAST.burst(at, .52, floor); const turn = rnd(0, TAU), mid = P(at.x, Math.max(at.y, floor + .3), at.z); flash(mid, 2.4, .1, 0xffe08a);
      sparks(mid, floor, 120, [13, 34], [.02, .5], { ...EMBER, tail: .12, thick: .034, life: [.35, .7], pop: [.2, .45] }, i => turn + (i % 8) / 8 * TAU + rnd(-.045, .045));
    },
  };
  const PITCH = { frag: 1.22, mortar_rifle: .78, grenade_launcher: 1.06, satchel: .68, claymore: 1.4, c4: .9, land_mine: 1.1, moon_mine: .86, javelin_launcher: .94, boombow: 1.32 };

  // The pressed air of the C4: half a ball that is white at its edge and gone in a moment
  let shell = null;
  function dome(at, r, secs) {
    shell ||= new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, Math.PI / 2);
    const m = new THREE.Mesh(shell, new THREE.ShaderMaterial({ uniforms: { left: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec3 n,to;varying float up;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);to=cameraPosition-w.xyz;up=position.y;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: 'uniform float left;varying vec3 n,to;varying float up;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(to))),2.2),a=(rim*.85+.05)*left*(.55+.45*smoothstep(0.,.3,up));gl_FragColor=vec4(vec3(.93,.97,1.)*a,a*.8);}' }));
    m.position.copy(at); m.frustumCulled = false; m.raycast = () => {}; m.renderOrder = 3; m.userData.noSmooth = true; playFor(secs * 1000, p => { m.scale.setScalar(r * (.12 + .88 * (1 - (1 - p) ** 2.4))); m.material.uniforms.left.value = (1 - p) ** 1.4; }, m);
  }

  function show(kind, at, floor, how = {}) {
    if (!LOOKS[kind] || !PVP_BLAST.ready || window.PVP_BATTLE_SIM?.lowEffects) return false;
    const far = at.distanceTo(camera.position); few = (isTouchUI() ? .6 : 1) * (far > 120 ? .25 : far > 60 ? .5 : 1); PVP_SPARKS.ready(); LOOKS[kind](at, Math.max(floor, at.y - 40), how || {}); return true;
  }
  // (a skin that has no colours of its own, only its ring: the gears)
  function skinned(at, floor, lumps, skin) {
    if (!PVP_BLAST.ready || window.PVP_BATTLE_SIM?.lowEffects) return; few = (isTouchUI() ? .6 : 1) * (at.distanceTo(camera.position) > 60 ? .5 : 1); PVP_SPARKS.ready(); const { fire = skin.ring, core = 0xffffff, smoke = 0x8a8078, ring = fire } = skin;
    arc(at, lumps, { hot: core, glow: fire, trail: [dim(smoke), dim(core), dim(smoke), 2], flash: core, lit: fire, fire: [fire, core, smoke, 1], spark: { ...EMBER, hot: [core, 0xffffff], cold: [fire, ring] } });
  }
  let epoch = 0;
  eachFrame('booms', dt => { if (epoch !== matchEpoch) { epoch = matchEpoch; later.length = 0; } for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1](); }, 'specks');
  return { show, lumps: skinned, has: kind => !!LOOKS[kind], pitch: kind => PITCH[kind] || 1, kinds: Object.keys(LOOKS) };
})();
