// 🏃 PARKOUR: the stages, and the course that is dealt out of them. A course is a row of roofs, each a checkpoint, 42 m apart; what lies between two of them is a
// stage. Five to eight different ones are dealt from a number (the seed), the easier ones first, so whoever has the same number has the same course. The last stretch is
// always the same: wall after wall over nothing (WALLS), and behind it the finish.
//
// Inside a stage everything is said from its own roof: x to the right, f how far ahead, h how high. A stage:
//   name, hard (1 to 3)     up: how much higher the next roof is         pad: how deep its own roof is (7), bare: no arrows on it     floor: so far below its roof you are lost (6)
//   tip                     what helps, [with keys, with a thumb]
//   S.hot                   0 to 1: the hotter, the quicker everything moves, and the smaller what you land on
//   build(S)                puts it there, and tells the robot the way (S.go): [x, f, what is done there, when: a function of the clock that says go]
//                           what: jump · slide · duck (Shift held in the air: a roll) · stop (let go of forward in the air, right above it)
(() => {
  'use strict';
  const C = window.PVP_PARKOUR, LONG = 42, PAD = 7, W = 6.5, HOUSES = ['brick', 'cream', 'rose', 'sand', 'office', 'slate', 'raw', 'tower'], FLOORS = ['felt', 'tiles', 'deck', 'slab', 'white', 'dark'];
  const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (r, list) => list[(r() * list.length) | 0], either = r => r() < .5 ? 1 : -1, wave = (t, period, from = 0) => Math.sin((t / period + from) * Math.PI * 2);
  // Is the ball out of the way in `lead` seconds, and for a moment before and after?
  const clear = (ball, lead) => t => { let ok = true; for (let k = -.22; k <= .23 && ok; k += .075) { ball.at(t + lead + k); ok = Math.abs(ball.now.x - ball.x) > 2.05; } ball.at(t); return ok; };

  const STAGES = C.STAGES = [
    { id: 'vents', name: 'VENTS', hard: 1, up: 2.6, pad: 33.8, tip: ['SPACE over it, SHIFT under it', 'JUMP over it, SLIDE under it'], build(S) {
      S.over(-W, 11, W, 12.1, 0, 1.1, 'air'); S.under(-W, 17.4, W, 18.4, 0, 'duct'); S.over(-W, 24.6, W, 25.7, 0, 1.1, 'plants'); S.spring(0, 32, 0, 17, 2);
      S.go([0, 15.2, 'slide'], [0, 32], [0, 42.5]);
    } },
    { id: 'climb', name: 'UP AND UP', hard: 1, up: 8.6, tip: ['SPACE at the wall, you climb by yourself', 'JUMP at the wall, you climb by yourself'], build(S) {
      S.house(-W, 12, W, 23, 4.7); S.over(-W, 16.4, W, 17.4, 4.7); S.house(-W, 28, W, 42, 8.6, { leave: '' }); S.under(-W, 35, W, 36, 8.6, 'girder');
      const ball = S.ball(0, 25.4, 7.4, { rope: 9, swing: .62, period: 2.9 - S.hot * .6, from: S.r() }); S.gantry(25.4, 25.4, 16.6);
      S.go([0, 6.8, 'jump'], [0, 21, '', clear(ball, .5)], [0, 22.7, 'jump'], [0, 32.8, 'slide'], [0, 43]);
    } },
    { id: 'bars', name: 'BARS', hard: 1, up: -.6, tip: ['SPACE to the red bar. SPACE lets go: at the front of the swing', 'JUMP to the red bar. JUMP lets go: at the front of the swing'], build(S) {
      for (const [x, f] of [[0, 11.2], [1.3, 17.7], [0, 24.2], [-1.3, 30.7], [0, 37.2]]) S.bar(x, f, 5, 2.3);
      S.go([0, 6.7, 'jump'], [.5, 17.7], [.4, 24.2], [-.5, 30.7], [-.2, 37.2], [0, 46]);
    } },
    { id: 'hook', name: 'WALL AND BAR', hard: 2, up: .4, tip: ['From the blue wall to the red bar. SPACE lets go: at the front', 'From the blue wall to the red bar. JUMP lets go: at the front'], build(S) {
      const s = either(S.r); S.wall(s, 9, 29.4, -3, 7.5); S.bar(s * .6, 34.6, 5.55, 2.6);
      S.go([s * 1.7, 6.6, 'jump'], [s * 2.5, 12], [s * 2.5, 28, 'jump'], [s * .6, 34.6], [0, 46]);
    } },
    { id: 'balls', name: 'THREE BALLS', hard: 2, up: 0, tip: ['Wait for the ball, then run', 'Wait for the ball, then run'], build(S) {
      S.beam(0, 7, 42, 0, .62); S.gantry(9.6, 37.4, 12.2); const from = S.r(), balls = [14.5, 23.5, 32.5].map((f, i) => S.ball(0, f, 1.25, { rope: 10, swing: .5, period: 2.7 - S.hot * .6, from: from + i * (.12 + S.r() * .3) }));
      S.go(...balls.map((b, i) => [0, 11 + i * 9, '', clear(b, .34)]), [0, 44]);
    } },
    { id: 'chimneys', name: 'CHIMNEYS', hard: 2, up: .8, tip: ['SPACE from one to the next. Let go of W above it', 'JUMP from one to the next. Let go of the stick above it'], build(S) {
      const s = either(S.r), tops = [[-2.2, 14, .3], [1.9, 21, 1.1], [-1.7, 28, .5], [1.6, 35, 1.3]]; for (const [x, f, h] of tops) S.tower(s * x, f, h, 1 - S.hot * .25);
      S.go([0, 6.7, 'jump'], ...tops.flatMap(([x, f]) => [[s * x, f, 'stop'], [s * x, f + .5, 'jump']]), [0, 44]);
    } },
    { id: 'planks', name: 'LOOSE BOARDS', hard: 2, up: .8, tip: ['Keep running: they fall', 'Keep running: they fall'], build(S) {
      const xs = [0, .9, 0, 0, 0, 0, -.9, 0]; xs.forEach((x, i) => S.plank(x, 9.4 + i * 3.95, 2.5 - S.hot * .5, 3.4, i * .1, .45 - S.hot * .15)); S.under(-3.4, 20.7, 3.4, 21.5, .3, 'duct', 1.12, 1.5);
      S.go([0, 6.7, 'jump'], [.8, 13.3], [0, 17.2, 'slide'], [0, 29.4], [-.8, 33.3], [0, 38.3, 'jump'], [0, 44]);
    } },
    { id: 'zigzag', name: 'ZIGZAG', hard: 2, up: .6, tip: ['SPACE from wall to wall', 'JUMP from wall to wall'], build(S) {
      const s = either(S.r); S.wall(s, 9.5, 20.5, -4, 7); S.wall(-s, 19, 30.5, -3, 8); S.wall(s, 28.5, 39.5, -2, 9);
      S.go([s * 1.6, 6.6, 'jump'], [s * 2.4, 13], [s * 2.4, 17.6, 'jump'], [-s * 2.4, 23.5], [-s * 2.4, 27.2, 'jump'], [s * 2.4, 33], [s * 2.4, 36.6, 'jump'], [0, 45]);
    } },
    { id: 'arms', name: 'TURNING ARMS', hard: 2, up: 0, pad: 37.6, wide: 7.6, tip: ['SPACE over the red one, SHIFT under the orange one', 'JUMP over the red one, SLIDE under the orange one'], build(S) {
      const two = (low, high) => [{ low, high, turn: 0 }, { low, high, turn: Math.PI }], a = S.sweeper(0, 15.4, 0, 6.8, two(.2, .62), 1.7 + S.hot * .7, S.r() * 6), b = S.sweeper(0, 29.2, 0, 6.8, two(1.12, 1.62), -1.7 - S.hot * .7, S.r() * 6); S.over(-7.6, 22, 7.6, 23, 0);
      S.go([2.6, 9], [3, 15.4, '', null, { arm: a, dodge: 'jump' }], [2.6, 21.6], [3, 29.2, '', null, { arm: b, dodge: 'slide' }], [2, 37.2, 'jump'], [0, 44]);
    } },
    { id: 'steam', name: 'STEAM', hard: 2, up: 1.2, bare: true, tip: ['Run over the red grating while it blows', 'Run over the red grating while it blows'], build(S) {
      const from = S.r() * 2.4, one = { period: 2.4, on: 1, from }, two = { period: 2.4, on: 1, from: from + 1.1 }, blows = (s, lead) => t => { const k = (t + lead + s.from) % s.period; return k > .04 && k < s.on - .12; };
      S.steam(0, 5.4, 0, 17, 5.6, 16, one); S.house(-4.6, 20.6, 4.6, 30, .6); S.steam(0, 28.2, .6, 17, 5.6, 15.4, two); S.go([0, 3.2, '', blows(one, .16)], [0, 24], [0, 26, '', blows(two, .16)], [0, 44]);
    } },
    { id: 'decks', name: 'CRANES', hard: 3, up: .8, tip: ['Jump when it comes towards you', 'Jump when it comes towards you'], build(S) {
      const k = S.r(), A = t => [3.8 * wave(t, 4.8, k), 12.8, .1], B = t => [0, 20.4, .9 + 1.9 * wave(t, 4.4, k + .3)], D = t => [-3.8 * wave(t, 4.6, k + .55), 28.4, .9], near = (P, lead, wide) => t => Math.abs(P(t + lead)[0]) < wide, low = (P, lead, most) => t => P(t + lead)[2] < most;
      S.deck(3.4, 3.4, A); S.deck(3.6, 3.4, B); S.deck(3.4, 3.4, D); S.house(-3.6, 34.6, 3.6, 42, .8, { leave: '' }); S.gantry(8, 33, 15);
      S.go([t => A(t + .5)[0] * .7, 5.6, '', near(A, .85, 2.4)], [t => A(t + .4)[0], 6.7, 'jump'], [t => A(t + .1)[0], 12.8, 'stop'], [t => A(t)[0] * .5, 14.2, 'jump', t => near(A, .4, 2.6)(t) && low(B, .6, 2)(t)], [0, 20.4, 'stop'], [t => D(t + .5)[0] * .6, 21.8, 'jump', near(D, .7, 2.4)], [t => D(t + .1)[0], 28.4, 'stop'], [t => D(t)[0] * .6, 29.8, 'jump', near(D, .4, 3)], [0, 44]);
    } },
    { id: 'trains', name: 'TWO TRAINS', hard: 3, up: .4, floor: 7.5, tip: ['Down onto the train, over to the other one', 'Down onto the train, over to the other one'], build(S) {
      // (the two pass each other in time: whoever lands on the middle of a wagon and runs on finds the other train under them, 1.1 s later)
      const k = S.r() * 18, a = S.rails(16, -2.5, 7, { from: k }), b = S.rails(24.2, -2.5, -7, { from: 8.7 - k }), roof = (T, x, ...when) => t => when.every(k => T.over(x, t + k, 1.6)), one = roof(a, -.5, .8, 1.3), two = roof(b, 1.5, 1.7, 2.2); S.house(-5, 30, 5, 36.4, -1);
      S.go([-1.5, 5.4, '', t => one(t) && two(t)], [-1, 6.7, 'jump'], [-.5, 15], [0, 17.3, 'jump'], [1, 24], [0, 25.5, 'jump'], [0, 31], [0, 36.1, 'jump'], [0, 44]);
    } },
    { id: 'drawers', name: 'DRAWERS', hard: 3, up: 0, tip: ['Run while they are shut', 'Run while they are shut'], build(S) {
      const s = either(S.r), side = (a, b) => s < 0 ? [a, b] : [-b, -a], [w0, w1] = side(-9, -1.35), [l0, l1] = side(-1.35, .62); S.house(w0, 7, w1, 42, 6, { leave: '', hold: '', floor: 'slab' }); S.ledge(l0, 7, l1, 42, 0, s);
      for (let f = 9.6; f < 42; f += 6) { const [p0, p1] = side(-1.4, -.72); S.pilaster(p0, f - .45, p1, f + .45, 2.15, 6); }
      const from = S.r(), period = 2.7 - S.hot * .5, all = [12.6, 18.6, 24.6, 30.6, 36.6].map((f, i) => S.piston(s * 1.35, -s * .85, f, 2.2, 0, { period, on: .95, from: from - i * .57 / period })),      // (one after the other: whoever starts at the right moment and keeps running gets through in one go)
        shut = (m, lead) => t => m.how(t + lead - .16) < .05 && m.how(t + lead) < .05 && m.how(t + lead + .24) < .05;
      S.go([-s * .3, 6.5], ...all.map((m, i) => [-s * .3, 10.4 + i * 6, '', shut(m, .2)]), [-s * .3, 41], [0, 44]);
    } },
    { id: 'wires', name: 'WIRE TO WIRE', hard: 3, up: -6.2, floor: 12, tip: ['At the end of the wire: over to the other one', 'At the end of the wire: over to the other one'], build(S) {
      const s = either(S.r); S.wire([-s, 6, 3.8], [-s, 25.4, .8], 'b'); S.wire([s, 23.6, .35], [s, 44, -3], 'a');
      S.go([-s, 5.4, 'jump'], [-s, 24.4], [s * 1.6, 29], [s, 44], [0, 47]);
    } },
  ];
  // The last stretch: five walls, right and left in turn, and nothing under them. The hotter, the shorter: then who leaps too early does not get to the next one, or
  // comes in under it. (They end where they always end, so the leap is always in the same place.)
  const WALLS = C.WALLS = { id: 'walls', name: 'THE WALLS', hard: 3, long: 68, up: 3.4, floor: 9, tip: ['SPACE from wall to wall, all the way to the end', 'JUMP from wall to wall, all the way to the end'], build(S) {
    const s = either(S.r), k = .3 + .7 * S.hot, steps = [], long = 9.8 - k * 3.3, low = 4 - k * 1.6; for (let i = 0; i < 5; i++) { const side = i % 2 ? -s : s, end = 19.4 + i * 10.8, h = 2.6 + i * (.55 - k * .85); S.wall(side, i ? end - long : 9.5, end, h - low, h + 5.2, i === 2 ? 'logo' : undefined); steps.push([side * 2.4, i ? end - 5 : 13.4], [side * 2.4, end - 1.4, 'jump']); }
    S.go([s * 1.6, 6.6, 'jump'], ...steps, [0, 71]);
  } };

  // ── a stage where it stands ──
  // B: the things (parkour-things.js), K: the kit. z0: where its roof begins, y0: how high it is. way: the robot's list, in the coordinates of the map
  function place(B, K, z0, y0, r, hot, way) {
    const z = f => z0 - f, y = h => y0 + h, P = K.PAINT, GOLD = 0xe9ae22, S = { r, z, y, hot,
      house: (x0, f0, x1, f1, h, o) => B.house(x0, z(f1), x1, z(f0), y(h), { wall: pick(r, HOUSES), floor: pick(r, FLOORS), leave: 'n', hold: 's', ...o }),
      tower: (x, f, h, s = .95) => S.house(x - s, f - s, x + s, f + s, h, { wall: 'brick', floor: 'slab', leave: '', hold: 'nsew' }),
      over: (x0, f0, x1, f1, h, tall = 1.05, kind = pick(r, ['wall', 'air', 'plants'])) => B.over(x0, z(f1), x1, z(f0), y(h), tall, kind),
      under: (x0, f0, x1, f1, h, ...how) => B.under(x0, z(f1), x1, z(f0), y(h), ...how),
      wall: (side, f0, f1, h0, h1, art, near = 2.9) => { C.faces.push({ side, x: near, from: z(f0), low: y(h0), high: y(h1) }); B.board(side > 0 ? near : -near - .6, y(h0), z(f1), side > 0 ? near + .6 : -near, y(h1), z(f0), { faces: [[side > 0 ? 'w' : 'e', side > 0 ? -1 : 1, art]], legs: 2, heads: Math.max(2, Math.round((f1 - f0) / 4.6)) }); },
      bar: (x, f, h, half) => B.bar(x, y(h), z(f), 'x', half), wire: (a, b, low) => B.wire([a[0], y(a[2]), z(a[1])], [b[0], y(b[2]), z(b[1])], low),
      spring: (x, f, h, up, push) => B.spring(x, z(f), y(h), 0, -1, up, push), steam: (x, f, h, ...how) => B.steam(x, z(f), y(h), 0, -1, ...how),
      ball: (x, f, h, o) => B.ball(x, z(f), y(h), o), sweeper: (x, f, h, ...how) => B.sweeper(x, z(f), y(h), ...how), deck: (w, d, path) => B.deck(w, d, t => { const [x, f, h] = path(t); return [x, y(h), z(f)]; }),
      piston: (x0, x1, f, w, h, o) => B.piston(x0, x1, z(f), w, y(h), o), plank: (x, f, w, d, h, holds) => B.plank(x, z(f), w, d, y(h), holds), rails: (f, h, v, o) => B.rails(z(f), y(h), v, o),
      // a yellow girder to walk on
      beam(x, f0, f1, h, half) {
        const a = z(f1), b = z(f0), t = y(h), edge = half - .08; B.solid(x - half, t - .5, a, x + half, t, b); K.box(x - half, t - .2, a, x + half, t, b, P.yellow, { skip: '' }); for (let k = a + 1; k < b; k += 2) K.box(x - half, t + .004, k, x + half, t + .009, k + .12, 0xb07a0c, { skip: 'b' });
        for (const s of [-1, 1]) { K.rod([x + s * edge, t - 1.3, a], [x + s * edge, t - 1.3, b], .07, 0xd99a12, { sides: 4 }); for (let k = a; k < b - .5; k += 2) { K.rod([x + s * edge, t - 1.3, k], [x + s * edge, t - .2, k + 1], .05, 0xd99a12, { sides: 4 }); K.rod([x + s * edge, t - .2, k + 1], [x + s * edge, t - 1.3, k + 2], .05, 0xd99a12, { sides: 4 }); } }
      },
      // a crane's track high over the stage: what hangs, hangs from it
      gantry(f0, f1, h) {
        const t = y(h); for (const f of [f0, f1]) { for (const s of [-1, 1]) { K.rod([s * 9.4, 0, z(f)], [s * 9.4, t + 1.2, z(f)], .2, GOLD, { sides: 4 }); K.rod([s * 9.4, t - 3, z(f)], [s * 6.6, t + .1, z(f)], .1, GOLD, { sides: 4 }); } for (const [low, high, d] of [[0, .4, .2], [1, 1.25, .14]]) K.box(-9.6, t + low, z(f) - d, 9.6, t + high, z(f) + d, GOLD, { skip: '' }); for (let x = -9.4; x < 9; x += 1.6) K.rod([x, t + .4, z(f)], [x + .8, t + 1, z(f)], .06, GOLD, { sides: 4 }); }
        for (const x of [-.5, .5]) K.box(x - .1, t + .4, z(f1), x + .1, t + .7, z(f0), 0x3b4252, { skip: '' });
      },
      // a narrow way along a wall. s: on which side the wall is
      ledge(x0, f0, x1, f1, h, s) { const a = z(f1), b = z(f0), t = y(h); B.solid(x0, t - .5, a, x1, t, b); K.box(x0, t - .32, a, x1, t, b, 0xd8d2c8, { skip: '' }); for (let f = f0 + .6; f < f1; f += 2.4) K.box(x0, t + .004, z(f + 1.1), x1, t + .011, z(f), P.yellow, { skip: 'b' }); for (let f = f0 + 1; f < f1; f += 3) K.rod([(x0 + x1) / 2, t - .4, z(f)], [s > 0 ? x1 : x0, t - 1.8, z(f)], .07, P.iron, { sides: 4 }); },
      pilaster(x0, f0, x1, f1, h0, h1) { B.solid(x0, y(h0), z(f1), x1, y(h1), z(f0), { noVault: true }); K.box(x0, y(h0), z(f1), x1, y(h1), z(f0), 0xe4d9c8, { skip: '' }); },
      go: (...steps) => { for (const [x, f, act = '', when = null, more] of steps) way.push({ x, z: z(f), act, when, ...more }); },
    };
    return S;
  }

  // ── the course ──
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) % 2147483645 + 1; };
  // What is dealt: the stages, and how high each roof is. hard: how many of each kind, [easy, middling, hard]. end: the last roof, where the finish wants it. only: exactly these.
  C.deal = (seed, { hard = [1, 4, 2], hot = .5, end = 18.4, only = null } = {}) => {
    const r = seeded(hash(seed)), kind = n => STAGES.filter(s => s.hard === n).map(s => [r(), s]).sort((a, b) => a[0] - b[0]).map(([, s]) => s); for (let i = 0; i < 6; i++) r();
    for (let turn = 0; turn < 400; turn++) {
      const list = only ? only.map(id => STAGES.find(s => s.id === id)) : hard.flatMap((n, k) => kind(k + 1).slice(0, n)); if (!only && r() < .6) { const i = 1 + Math.floor(r() * (list.length - 2)); [list[i], list[i + 1]] = [list[i + 1], list[i]]; }
      const row = [...list, WALLS], tops = [end]; for (const s of [...row].reverse()) tops.unshift(tops[0] - s.up); if (only || Math.min(...tops) >= 9 && Math.max(...tops) <= 37) return { seed, row, tops, hot };
    }
    throw new Error('no course for ' + seed);
  };
  // Puts it there. zEnd: where the roof behind the last stage begins (the course is laid backwards from it). Returns where the stages begin, and the robot's way.
  C.lay = ({ seed, row, tops, hot }, B, K, zEnd) => {
    const r = seeded(hash('look ' + seed)), way = [], starts = [zEnd]; for (const s of [...row].reverse()) starts.unshift(starts[0] + (s.long || LONG)); let last = '';
    row.forEach((s, i) => {
      const S = place(B, K, starts[i], tops[i], r, hot, way), deep = s.pad || PAD, half = s.wide || W; let wall = pick(r, HOUSES); if (wall === last) wall = pick(r, HOUSES); last = wall;
      S.house(-half, i ? 0 : -21, half, deep, 0, { wall, hold: i ? 's' : '', rail: deep > PAD ? 'ew' : '', bare: s.bare, ...(i ? {} : { floor: 'slab' }) }); if (i) B.checkpoint(-half, S.z(6), half, S.z(1), S.y(0), 0, 0, S.z(2.6)); way.push({ x: 0, z: S.z(.6), act: '', stage: i });
      s.build(S); if (i) { const [what, ...size] = pick(r, [['ac', 1.7, 1.2, 1.1], ['vent', .5, 1, .5], ['pot', .8, .6, .8], ['barrel', .6, .9, .6], ['crate', 1.1, 1.1, 1.1], ['elbow', .6, 1.1, .8]]); B.thing(what, either(r) * (half - 1.1), S.y(0), S.z(4.6), 0, size); }
    });
    way.push({ x: 0, z: zEnd - .6, act: '', stage: row.length }, { x: 0, z: zEnd - 9.6, act: 'jump' }, { x: 0, z: zEnd - 13, act: 'duck' }, { x: 0, z: zEnd - 44, act: '' }); return { way, starts };
  };
})();
