// ── The cast ─────────────────────────────────────────────────────────────────────────────────────
// What Panic Panda, Duck Guy, Tank Turtle and the rest look like: the same 16 x 16 pictures the ten drawn characters wear
// (nova-textures.js and friends), written as a few lines each instead of a picture file.
//   a tile     256 colours; `on(base, [x, y, wide, high, colour] ...)` paints rectangles over a base
//   a head     skin, then hair (or a hood, or a helmet) hanging down as far as `fringe` says, then eyes
//   a limb     bands from the shoulder / hip down: [rows, colour]
//   worn       blocks that stick out: [where, x, y, z, wide, high, deep, colour, more], counted in dots from the middle of the
//              head ('h', which is 16 dots wide) or of the chest ('t', 16 across, 24 tall, 8 deep). +z is the way they face.
window.PVP_CAST = (() => {
  const rgb = c => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  const hex = a => a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };
  const dark = (c, k = .7) => hex(rgb(c).map(v => v * k)), light = (c, k = .25) => mix(c, 'ffffff', k);
  const INK = '15151b';

  const on = (base, ...rects) => {
    const t = Array(256).fill(base);
    for (const [x, y, w, h, c] of rects) for (let j = Math.max(0, y); j < Math.min(16, y + h); j++) for (let i = Math.max(0, x); i < Math.min(16, x + w); i++) t[j * 16 + i] = c;
    return t;
  };
  // A little picture in letters laid at x, y: ['.#.', '###'] with { '#': colour }.
  const pic = (x, y, rows, key) => rows.flatMap((row, j) => [...row].map((ch, i) => key[ch] && [x + i, y + j, 1, 1, key[ch]]).filter(Boolean));
  const flip = rects => rects.map(([x, y, w, h, c]) => [16 - x - w, y, w, h, c]);
  const both = rects => [...rects, ...flip(rects)];

  // Cloth is never one flat colour: every dot a shade off, hair in strands. The same every time, on every screen.
  const speck = (x, y, s) => { let h = Math.imul(x + 11, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(s + 5, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 - .5; };
  function painter(tile, seed, strands) {
    return p => { for (let i = 0; i < 256; i++) {
      const x = i & 15, y = i >> 4, k = 1 + speck(x, y, seed) * .09 + (strands ? speck(x, 0, seed + 9) * .16 : 0);
      p('#' + hex(rgb(tile[i]).map(v => v * k)), x, y);
    } };
  }

  // ── heads ──
  const L = 2, R = 10;                                       // the two eyes, four dots wide
  const eye = (rows, key) => [...pic(L, 9, rows, key), ...flip(pic(L, 9, rows, key))];
  const EYES = {                                             // k lash, w white, i iris, d the iris in the shade; the left eye (the other one is its mirror)
    calm:   ['.kkk', 'kkkk', 'wwdd', 'wwii', 'wwii'],
    angry:  ['kk..', 'kkkk', 'wwkk', 'wwii', 'wwii'],
    happy:  ['....', '....', '.kk.', 'k..k'],
    wide:   ['wwww', 'wwww', 'wkkw', 'wkkw', 'wwww'],
    sleepy: ['....', '....', 'kkkk', 'wwii'],
    sad:    ['..kk', 'kkk.', 'wwdd', 'wwii', 'bwii'],
  };
  const eyes = (mood, iris) => eye(EYES[mood], { k: INK, w: 'f7f7fa', i: iris, d: dark(iris, .55), b: '6cc6ff' });
  const shades = (c = '101014', shine = '4a5568') => [[1, 9, 14, 1, c], [1, 10, 6, 3, c], [9, 10, 6, 3, c], [2, 10, 2, 1, shine], [10, 10, 2, 1, shine]];
  const visor = (c, back = '0c0f16') => [[0, 8, 16, 6, back], [2, 10, 12, 2, c], [2, 9, 3, 1, light(c, .5)], [11, 12, 3, 1, dark(c, .7)]];
  const MOUTHS = { smile: ['k..k', '.kk.'], grin: ['kwwk', '.kk.'], open: ['.kk.', '.rr.'], flat: ['....', '.kk.'], frown: ['.kk.', 'k..k'] };
  const mouth = (kind, c = '8a3b34') => pic(6, 14, MOUTHS[kind], { k: c, w: 'ffffff', r: 'd8574e' });

  const SHORT = 'aaabccaaaaaaacdd', LONG = 'ccccffffffffffff', ALL = 'ffffffffffffffff';
  const drop = (depth, c, low = dark(c, .82)) => [...depth].flatMap((d, x) => { const n = parseInt(d, 16) + (d === 'f' ? 1 : 0); return [[x, 0, 1, n, c], [x, Math.max(0, n - 3), 1, Math.min(3, n), low]]; });
  // cover: the hair, hood, helmet or fur. fringe / side / back: how many rows it hangs down, dot by dot (side: from the face backwards).
  function head(seed, { skin, cover, fringe, side = SHORT, back = 'eeeeeeeeeeeeeeee', front = [], sides = [], behind = [], top = [], hair = true }) {
    const shadow = dark(skin, .86), F = [...drop(fringe, cover), ...front], S = [...drop(side, cover), ...sides], B = [...drop(back, cover), ...behind];
    const right = on(skin, [0, 15, 16, 1, shadow], ...S);
    return {
      front: painter(on(skin, [0, 15, 16, 1, shadow], ...F), seed, hair), back: painter(on(skin, ...B), seed + 1, hair),
      right: painter(right, seed + 2, hair), left: painter(right.map((c, i) => right[(i & 240) + 15 - (i & 15)]), seed + 2, hair),
      top: painter(on(cover, ...top), seed + 3, hair), bottom: painter(on(shadow), seed),
    };
  }

  // ── bodies ──  what a top looks like from the front, the back and the side
  const hem = c => [0, 14, 16, 2, dark(c, .6)];
  const TOPS = {
    // open over something else: a jacket, a coat
    jacket: ({ main, inner = 'e8e8ec', trim = dark(main, .6), neck }) => ({
      front: on(main, [5, 0, 6, 16, inner], [4, 0, 1, 16, trim], [11, 0, 1, 16, trim], [3, 0, 2, 3, light(main)], [11, 0, 2, 3, light(main)], [6, 0, 4, 1, neck || inner], [1, 10, 2, 1, trim], [13, 10, 2, 1, trim], hem(main)),
      back: on(main, [2, 0, 12, 2, light(main)], [7, 2, 2, 12, dark(main, .88)], hem(main)) }),
    hoodie: ({ main, trim = light(main, .4), neck }) => ({
      front: on(main, [3, 0, 10, 2, dark(main, .75)], [6, 0, 4, 1, neck || dark(main, .5)], [5, 2, 1, 4, trim], [10, 2, 1, 4, trim], [4, 9, 8, 4, dark(main, .84)], [4, 9, 8, 1, dark(main, .7)], hem(main)),
      back: on(main, [2, 0, 12, 5, dark(main, .8)], [4, 5, 8, 1, dark(main, .65)], hem(main)) }),
    tee: ({ main, neck, belt = '2a2622', buckle = 'd8b45a' }) => ({
      front: on(main, [5, 0, 6, 1, neck], [6, 1, 4, 1, neck], [4, 1, 2, 1, dark(main, .8)], [10, 1, 2, 1, dark(main, .8)], [0, 14, 16, 2, belt], [7, 14, 2, 2, buckle]),
      back: on(main, [5, 0, 6, 1, dark(main, .75)], [0, 14, 16, 2, belt]) }),
    suit: ({ main, tie = 'a02430', shirt = 'f1f1f4', neck }) => ({
      front: on(main, ...pic(4, 0, ['wwwnnwww', '.wwttww.', '.wwttww.', '..wttw..', '..wttw..', '...tt...'], { w: shirt, n: neck || shirt, t: tie }), [3, 1, 1, 4, light(main, .18)], [12, 1, 1, 4, light(main, .18)], [4, 4, 1, 3, light(main, .18)], [11, 4, 1, 3, light(main, .18)], [7, 8, 1, 1, light(main, .4)], [7, 11, 1, 1, light(main, .4)], [2, 6, 2, 1, shirt], hem(main)),
      back: on(main, [4, 0, 8, 1, light(main, .15)], [7, 9, 2, 5, dark(main, .8)], hem(main)) }),
    // a carrier with pouches over a shirt
    vest: ({ main, vest, tip = 'e0902a', neck }) => ({
      front: on(main, [5, 0, 6, 1, neck || dark(main)], [2, 2, 12, 11, vest], [3, 0, 2, 3, dark(vest, .75)], [11, 0, 2, 3, dark(vest, .75)], [3, 8, 3, 4, light(vest, .14)], [7, 8, 3, 4, light(vest, .14)], [11, 8, 2, 4, light(vest, .14)], [3, 8, 3, 1, tip], [7, 8, 3, 1, tip], [11, 8, 2, 1, tip], [4, 4, 5, 2, dark(vest, .7)], [0, 13, 16, 1, dark(vest, .5)], hem(main)),
      back: on(main, [2, 2, 12, 11, vest], [3, 0, 2, 3, dark(vest, .75)], [11, 0, 2, 3, dark(vest, .75)], [2, 6, 12, 1, dark(vest, .65)], hem(main)) }),
    // straps over a shirt: working clothes
    straps: ({ main, bib, buckle = 'd8b45a', neck }) => ({
      front: on(main, [5, 0, 6, 1, neck], [2, 0, 2, 7, bib], [12, 0, 2, 7, bib], [2, 6, 12, 10, bib], [2, 6, 2, 1, buckle], [12, 6, 2, 1, buckle], [5, 8, 6, 4, dark(bib, .8)], [5, 8, 6, 1, light(bib)]),
      back: on(main, ...pic(2, 0, ['bb........bb', '.bb......bb.', '..bb....bb..', '...bb..bb...', '....bbbb....', '.....bb.....', '....bbbb....', '...bb..bb...'], { b: bib }), [0, 9, 16, 7, bib]) }),
    // metal: a bright plate, bolts, a dark waist
    plate: ({ main, light: lamp = 'ffb03a', neck = '1a1d24' }) => ({
      front: on(dark(main, .55), [1, 1, 14, 9, main], [2, 1, 12, 1, light(main)], [5, 0, 6, 1, neck], [6, 4, 4, 3, INK], [7, 5, 2, 1, lamp], [2, 8, 1, 1, light(main, .5)], [13, 8, 1, 1, light(main, .5)], [3, 11, 10, 2, dark(main, .75)], hem(main)),
      back: on(dark(main, .55), [2, 1, 12, 10, main], [4, 3, 8, 1, INK], [4, 5, 8, 1, INK], [4, 7, 8, 1, INK], hem(main)) }),
    robe: ({ main, trim, sash = trim, neck }) => ({
      front: on(main, ...pic(3, 0, ['tt.nnnn.tt', '.tt.nn.tt.', '..tt..tt..', '...tttt...', '....tt....'], { t: trim, n: neck || dark(main, .5) }), [7, 5, 2, 11, trim], [0, 9, 16, 2, sash], [6, 9, 4, 2, light(sash)], [0, 15, 16, 1, trim]),
      back: on(main, [3, 0, 10, 1, trim], [0, 9, 16, 2, sash], [0, 15, 16, 1, trim]) }),
    // half one colour, half the other, with diamonds: a jester
    motley: ({ main, other, neck }) => ({
      front: on(main, [8, 0, 8, 16, other], ...pic(2, 3, ['.o..', 'ooo.', '.o..', '....', '....', '.o..', 'ooo.', '.o..'], { o: other }), ...pic(10, 3, ['..m.', '.mmm', '..m.', '....', '....', '..m.', '.mmm', '..m.'], { m: main }), [3, 0, 10, 2, 'f4e8c8'], [5, 0, 6, 1, neck], [7, 4, 2, 1, 'ffd24a'], [7, 8, 2, 1, 'ffd24a'], [7, 12, 2, 1, 'ffd24a'], [0, 15, 16, 1, 'ffd24a']),
      back: on(other, [8, 0, 8, 16, main], [3, 0, 10, 2, 'f4e8c8'], [0, 15, 16, 1, 'ffd24a']) }),
  };
  function torso(seed, { kind, front = [], back = [], side = [], ...how }) {
    const T = TOPS[kind](how), main = how.main, put = (tile, rects) => { for (const r of rects) on(0, r).forEach((c, i) => { if (c) tile[i] = c; }); return tile; };
    const flank = put(on(kind === 'plate' ? dark(main, .6) : dark(main, .9), [7, 2, 2, 11, dark(main, .72)], [0, 14, 16, 2, T.front[14 * 16]]), side);
    const S = painter(flank, seed + 6);
    return { front: painter(put(T.front, front), seed + 4), back: painter(put(T.back, back), seed + 5), right: S, left: S, top: painter(on(dark(main, .9)), seed), bottom: painter(on(dark(main, .5)), seed) };
  }
  function limb(seed, bands, extra = []) {
    let y = 0; const rects = [];
    for (const [rows, c] of bands) { rects.push([0, y, 16, rows, c], [0, y, 2, rows, dark(c, .72)], [14, y, 2, rows, dark(c, .72)]); if (y) rects.push([0, y, 16, 1, dark(c, .84)]); y += rows; }
    const last = bands[bands.length - 1][1], front = painter(on(last, ...rects, ...extra), seed + 7), side = painter(on(last, ...rects), seed + 8);
    return { front, back: side, right: side, left: side, top: painter(on(bands[0][1]), seed), bottom: painter(on(dark(last, .8)), seed) };
  }

  // ── things worn ──
  const box = (at, x, y, z, w, h, d, c, more) => [at, x, y, z, w, h, d, c, more];
  const pair = (at, x, ...rest) => [box(at, -x, ...rest), box(at, x, ...rest.slice(0, 6), rest[6]?.tilt ? { ...rest[6], tilt: -rest[6].tilt } : rest[6])];
  const cap = (c, brim = dark(c, .75)) => [box('h', 0, 7, 0, 17.4, 5, 17.4, c), box('h', 0, 10, 0, 12, 1.4, 12, light(c, .1)), box('h', 0, 5.3, 11, 14, 1.2, 6, brim)];
  const helmet = (c, band = dark(c, .7)) => [box('h', 0, 6.4, 0, 18, 6, 18, c), box('h', 0, 10, 0, 13, 2, 13, light(c, .08)), box('h', 0, 3.8, 0, 18.6, 1.4, 18.6, band)];
  const hat = (c, band, w, h, wide) => [box('h', 0, 8.4, 0, wide, 1.4, wide, c), box('h', 0, 9 + h / 2, 0, w, h, w, light(c, .06)), box('h', 0, 10.4, 0, w + .8, 2, w + .8, band)];
  const headset = (c, lamp) => [box('h', 0, 8.9, 0, 18.6, 1.6, 3, c), ...pair('h', 9, 4.6, 0, 1.6, 9, 3, c), ...pair('h', 9.2, -.5, 0, 3, 6, 6, dark(c, .8)), ...pair('h', 10.9, -.5, 0, .6, 3, 3, lamp, { glow: .9 })];
  const cape = (c, edge) => [box('t', 0, -2.5, -5, 17, 27, 1.2, c), box('t', 0, -15, -5, 17.2, 2, 1.4, edge), box('t', 0, 11.4, -.5, 17, 2, 10, edge)];
  const tail = (c, tie) => [box('h', 0, 3, -9.2, 5, 3, 3, tie), box('h', 0, -4, -10.6, 5, 14, 4, c), box('h', 0, -12, -10.4, 3.4, 4, 3, dark(c, .8))];
  const pigtails = (c, tie) => [...pair('h', 9, 3, -1, 3, 3, 4, tie), ...pair('h', 10.6, -3, -1, 4.4, 11, 5, c, { tilt: .14 }), ...pair('h', 11.6, -10, -1, 3, 4, 4, dark(c, .8), { tilt: .14 })];
  const ears = (c, inside) => [...pair('h', 5.6, 10, 0, 4, 4, 2.4, c), ...pair('h', 5.6, 9.6, 1.3, 2, 2.4, .4, inside)];
  const jester = (a, b) => [box('h', 0, 7.2, 0, 17.6, 4, 17.6, a), box('h', -9, 11, 0, 5, 9, 5, b, { tilt: .8 }), box('h', 9, 11, 0, 5, 9, 5, a, { tilt: -.8 }), box('h', 0, 12, 0, 5, 7, 5, b),
    ...pair('h', 13.4, 13.6, 0, 2.6, 2.6, 2.6, 'ffd24a'), box('h', 0, 16.4, 0, 2.6, 2.6, 2.6, 'ffd24a')];
  const crown = [box('h', 0, 9, 0, 13, 2.4, 13, 'ffcf33'), ...[[-5.4, 5.4], [5.4, 5.4], [-5.4, -5.4], [5.4, -5.4], [0, 5.6], [0, -5.6]].map(([x, z]) => box('h', x, 11.4, z, 2.2, 3, 2.2, 'ffe27a')), box('h', 0, 9, 6.7, 2, 1.6, .6, 'e0245e', { glow: .5 })];
  const spikes = (c, tip, rows) => rows.flatMap(([x, z, h, tilt = 0]) => [box('h', x, 7.6 + h / 2, z, 4, h, 4, c, { tilt }), box('h', x - Math.sin(tilt) * h * .8, 7.8 + h, z, 2.2, 3, 2.2, tip, { tilt })]);

  const PALE = 'f6d6bd', FAIR = 'f0c39d', TAN = 'd39a6c', DEEP = '8f5d3c';
  const BANGS = 'baa989aa9a989aab', MESSY = 'ba9a8b9a8a9b8a9b', NEAT = '9988877778889999', PART = 'bba99887766789ab', NONE = '0000000000000000';

  // hand: what their hands (and the fists you see in first person) are; glow: how much a worn block shines by itself
  const PEOPLE = {
    cc_kingchaos: { hand: '2a1238', head: { skin: '160a20', cover: '2a1040', fringe: 'fb987777777789bf', side: ALL, back: ALL, hair: false, front: [...eye(['....', '.rrr', 'rrrr', 'rr..'], { r: 'ff2f45' })] },
      top: { kind: 'robe', main: '3a1258', trim: 'e8b93a', sash: '7a1230', neck: '160a20' }, arm: [[7, '3a1258'], [1, 'e8b93a'], [4, '4d1a73'], [4, '1d0c2a']], leg: [[9, '24103a'], [1, 'e8b93a'], [6, '120818']],
      worn: [...cape('6a1236', 'e8b93a'), ...crown] },
    cc_bot: { hand: '59656f', head: { skin: '7b8894', cover: '7b8894', fringe: NONE, side: NONE, back: NONE, hair: false, front: [[0, 0, 16, 2, '94a2ae'], [1, 5, 14, 7, '10151d'], [3, 7, 3, 3, '37e6ff'], [10, 7, 3, 3, '37e6ff'], [3, 7, 1, 1, 'd6fbff'], [10, 7, 1, 1, 'd6fbff'], [4, 13, 8, 2, '39424b'], [5, 13, 1, 2, '7b8894'], [7, 13, 1, 2, '7b8894'], [9, 13, 1, 2, '7b8894']],
        sides: [[5, 5, 6, 6, '55616c'], [7, 7, 2, 2, '37e6ff'], [0, 14, 16, 2, '55616c']], behind: [[3, 4, 10, 1, '39424b'], [3, 6, 10, 1, '39424b'], [3, 8, 10, 1, '39424b']], top: [[1, 1, 14, 14, '94a2ae']] },
      top: { kind: 'plate', main: '8593a0', light: '37e6ff' }, arm: [[4, '94a2ae'], [2, '2b323a'], [5, '6c7884'], [1, '37e6ff'], [4, '39424b']], leg: [[5, '6c7884'], [2, '2b323a'], [6, '8593a0'], [3, '2b323a']],
      worn: [box('h', 5, 11, 0, .9, 6, .9, '39424b'), box('h', 5, 14.6, 0, 2.6, 2.6, 2.6, '37e6ff', { glow: 1 }), ...pair('h', 8.8, 0, 0, 2, 5, 5, '55616c')] },
    cc_rager: { hand: FAIR, head: { skin: 'f2a68e', cover: '8f1616', fringe: 'a987a98aa89a789a', front: [...eyes('angry', 'ff3b1f'), ...mouth('open'), [1, 13, 2, 1, 'e06a55'], [13, 13, 2, 1, 'e06a55']] },
      top: { kind: 'jacket', main: 'b51f1f', inner: '23181a', trim: 'ffb03a', neck: 'f2a68e', back: pic(4, 4, ['.#...#..', '.##.##..', '..###...', '.##.##..', '.#...#..'], { '#': 'ffb03a' }) }, arm: [[5, 'b51f1f'], [1, 'ffb03a'], [3, '8a1717'], [2, '23181a'], [5, 'f2a68e']], leg: [[10, '2b1d20'], [1, 'b51f1f'], [2, '2b1d20'], [3, '120d0f']],
      worn: spikes('a31a1a', 'ff6a2a', [[-5, -4, 5, .3], [0, -5, 7], [5, -4, 5, -.3], [-5, 2, 5, .35], [0, 2, 7], [5, 2, 6, -.35]]) },
    cc_mirage: { hand: PALE, head: { skin: PALE, cover: 'cfc4e6', fringe: PART, side: LONG, back: ALL, front: [...shades('1a1024', '9a6cff'), ...mouth('smile')] },
      top: { kind: 'jacket', main: '5b2c94', inner: '1a1024', trim: 'c79bff', neck: PALE, back: pic(4, 4, ['...##...', '..#..#..', '.#.##.#.', '..#..#..', '...##...'], { '#': 'c79bff' }) }, arm: [[6, '5b2c94'], [1, 'c79bff'], [5, '43206f'], [4, PALE]], leg: [[9, '2a1640'], [1, 'c79bff'], [3, '2a1640'], [3, 'e4dcf4']],
      worn: ears('cfc4e6', 'f2b8d8') },
    cc_grandmaster: { hand: PALE, head: { skin: PALE, cover: '3b2458', fringe: BANGS, side: LONG, back: ALL, front: [...eyes('calm', '5a7dff'), ...both([[1, 10, 6, 1, 'c9a24a'], [1, 13, 5, 1, 'c9a24a'], [6, 11, 1, 2, 'c9a24a']]), [7, 11, 2, 1, 'c9a24a'], ...mouth('smile')] },
      top: { kind: 'suit', main: '1f3158', tie: 'e8c25a', neck: PALE, back: pic(6, 3, ['.##.', '.##.', '####', '.##.', '####'], { '#': 'e8c25a' }) }, arm: [[2, 'e8c25a'], [9, '1f3158'], [1, 'f1f1f4'], [4, PALE]], leg: [[12, '16223e'], [4, '0d1220']], worn: tail('3b2458', 'e8c25a') },
    cc_lucky: { hand: FAIR, head: { skin: FAIR, cover: 'd8722a', fringe: '8876655555566788', side: 'ddddccaaaaaaacdd', front: [...eyes('happy', '2e9b3f'), ...mouth('grin'), ...both([[0, 11, 1, 5, 'd8722a'], [1, 14, 1, 2, 'd8722a']]), [3, 13, 2, 1, 'f0a088'], [11, 13, 2, 1, 'f0a088']] },
      top: { kind: 'jacket', main: '1f8a34', inner: 'f3efe0', trim: 'ffd24a', neck: FAIR, back: pic(4, 4, ['.##.##.', '#######', '.#####.', '#######', '.##.##.', '...#...', '....#..'], { '#': '9be36a' }) }, arm: [[10, '1f8a34'], [1, 'ffd24a'], [1, 'f3efe0'], [4, FAIR]], leg: [[7, '14602a'], [6, 'f3efe0'], [3, '1a1a1d']],
      worn: hat('1f8a34', '141414', 13, 8, 22).concat([box('h', 0, 10.4, 7, 4, 2.4, .8, 'ffd24a')]) },
    cc_medic: { hand: 'e9f3f5', head: { skin: TAN, cover: '4a2f1e', fringe: NEAT, front: [...eyes('calm', '2f9e8f'), ...mouth('smile')] },
      top: { kind: 'jacket', main: 'eef2f5', inner: 'd84a4a', trim: 'c5ced6', neck: TAN, front: pic(1, 5, ['.r.', 'rrr', '.r.'], { r: 'd92b35' }), back: pic(4, 3, ['...rr...', '...rr...', '.rrrrrr.', '.rrrrrr.', '...rr...', '...rr...'], { r: 'd92b35' }) }, arm: [[4, 'eef2f5'], [3, 'd92b35'], [5, 'eef2f5'], [4, '9fd7dc']], leg: [[12, 'cfd8df'], [4, '6d7a86']],
      worn: [...helmet('f4f6f8', 'd92b35'), box('h', 0, 7, 9.2, 2, 5, .6, 'd92b35'), box('h', 0, 7, 9.2, 5, 2, .6, 'd92b35'), box('t', 0, 1, -6.5, 11, 12, 5, 'd92b35'), box('t', 0, 1, -9.2, 2, 7, .6, 'ffffff'), box('t', 0, 1, -9.2, 7, 2, .6, 'ffffff')] },
    cc_goat: { hand: DEEP, head: { skin: DEEP, cover: '17130f', fringe: NEAT, front: [...shades(), ...mouth('grin', '3a1d14'), [6, 15, 4, 1, '17130f']] },
      top: { kind: 'tee', main: 'f1f1f1', neck: DEEP, front: pic(2, 5, ['.y.y.y.y.y.', '.yyyyyyyyy.', '.yyyyyyyyy.'], { y: 'f2b632' }), back: pic(6, 3, ['.##.', '###.', '.##.', '.##.', '.##.', '####'], { '#': 'f2b632' }) }, arm: [[6, 'f1f1f1'], [1, 'f2b632'], [6, DEEP], [1, 'f2b632'], [2, DEEP]], leg: [[12, '27303d'], [1, 'f1f1f1'], [3, 'f1f1f1']],
      worn: [...pair('h', 5, 9.6, 1, 3.4, 4, 3.4, 'e8dcc0', { tilt: .3 }), ...pair('h', 6.4, 12.4, -.6, 2.4, 4, 2.4, 'cbb98f', { tilt: .7 }), box('t', 0, 7, 4.6, 8, 1, .8, 'f2b632'), box('t', 0, 4.6, 4.8, 3, 3, .8, 'f2b632')] },
    cc_pyro: { hand: '3a2618', head: { skin: '2b2119', cover: 'c94f0e', fringe: '6665555555555666', side: '6666666666666666', back: ALL, hair: false, front: [[1, 7, 6, 5, 'ff9d2a'], [9, 7, 6, 5, 'ff9d2a'], [2, 8, 3, 2, 'ffe08a'], [10, 8, 3, 2, 'ffe08a'], [5, 12, 6, 4, '4a4a4f'], [6, 13, 4, 1, INK], [6, 15, 4, 1, INK]] },
      top: { kind: 'vest', main: 'd9601a', vest: '3a2a20', tip: 'ffcf33', back: pic(5, 3, ['..#...', '..##..', '.###..', '.####.', '######', '.####.'], { '#': 'ffcf33' }) }, arm: [[5, 'd9601a'], [2, 'ffcf33'], [5, 'd9601a'], [4, '3a2618']], leg: [[7, '4a3323'], [2, 'ffcf33'], [4, '4a3323'], [3, '1e1511']],
      worn: [...helmet('8a3a12', 'ffcf33'), ...pair('t', 4, 2, -6.4, 5, 16, 4.6, 'c23a1a'), ...pair('t', 4, 10.6, -6.4, 3, 2, 3, '9a9aa2')] },
    cc_ghost: { hand: 'dfe6ff', head: { skin: 'eef1ff', cover: 'eef1ff', fringe: NONE, side: NONE, back: NONE, hair: false, front: [[3, 6, 3, 5, '232846'], [10, 6, 3, 5, '232846'], [3, 6, 1, 2, '8fa4ff'], [10, 6, 1, 2, '8fa4ff'], [7, 12, 2, 3, '232846'], [1, 11, 2, 1, 'f3c4e2'], [13, 11, 2, 1, 'f3c4e2']] },
      top: { kind: 'robe', main: 'dfe5ff', trim: 'b9c4f4', sash: 'c9d3fb' }, arm: [[12, 'dfe5ff'], [2, 'b9c4f4'], [2, 'eef1ff']], leg: [[8, 'cdd6fb'], [5, 'b9c4f4'], [3, '9eacea']], worn: [box('h', 0, 9, 0, 11, 2, 11, 'eef1ff'), box('h', 2, 11, -1, 5, 3, 5, 'dfe5ff')] },
    cc_duck: { hand: 'f4c521', head: { skin: 'f7cd2b', cover: 'f7cd2b', fringe: NONE, side: NONE, back: NONE, hair: false, front: [[2, 4, 4, 5, 'ffffff'], [10, 4, 4, 5, 'ffffff'], [4, 5, 2, 3, INK], [10, 5, 2, 3, INK], [4, 5, 1, 1, 'ffffff'], [10, 5, 1, 1, 'ffffff'], [1, 11, 2, 1, 'f7a63a'], [13, 11, 2, 1, 'f7a63a']], behind: [[5, 11, 6, 2, 'e5b31b']] },
      top: { kind: 'tee', main: 'f7cd2b', neck: 'f7cd2b', belt: 'e5b31b', buckle: 'e5b31b', front: [[4, 5, 8, 8, 'fde27a'], [5, 1, 6, 2, '2f6fd0'], [7, 2, 2, 3, '2f6fd0']], back: [[5, 0, 6, 2, '2f6fd0'], [6, 10, 4, 3, 'fde27a']] }, arm: [[9, 'f4c521'], [3, 'e5b31b'], [4, 'fde27a']], leg: [[7, 'f4c521'], [9, 'ff8c1a']],
      worn: [box('h', 0, -2.4, 10, 9, 1.6, 6, 'ff9d2a'), box('h', 0, -4, 9.6, 7, 1.4, 5, 'e5760f'), box('h', 0, 9, -1, 2.4, 3, 2.4, 'fde27a', { tilt: .3 }), box('h', 1.6, 10, -2, 2, 3, 2, 'f7cd2b', { tilt: -.5 }), box('t', 0, -8, -5.6, 8, 4, 4, 'f4c521')] },
    cc_panic: { hand: '1d1d22', head: { skin: 'f7f7f4', cover: 'f7f7f4', fringe: NONE, side: NONE, back: NONE, hair: false, front: [...both([[1, 7, 5, 5, '1d1d22'], [2, 6, 4, 1, '1d1d22'], [1, 12, 3, 1, '1d1d22'], [3, 8, 2, 3, 'ffffff'], [4, 9, 1, 2, '4a6a8a']]), [7, 11, 2, 1, '1d1d22'], [6, 13, 4, 3, '7a2430'], [7, 14, 2, 2, 'e8697a'], [1, 1, 1, 3, '7fd0ff'], [14, 2, 1, 3, '7fd0ff']] },
      top: { kind: 'tee', main: 'f4f4f0', neck: '1d1d22', belt: '1d1d22', buckle: '1d1d22', front: [[0, 0, 16, 4, '1d1d22'], [3, 4, 10, 1, '55555c']], back: [[0, 0, 16, 5, '1d1d22']], side: [[0, 0, 16, 4, '1d1d22']] }, arm: [[13, '1d1d22'], [3, '34343b']], leg: [[13, '1d1d22'], [3, '34343b']],
      worn: [...pair('h', 6.4, 9, 0, 5.4, 5, 3.6, '1d1d22'), box('t', 0, -8, -5.4, 4, 4, 3, '1d1d22')] },
    cc_sharpshooter: { hand: '24281f', head: { skin: FAIR, cover: '2a1c14', fringe: BANGS, side: LONG, back: ALL, front: [...eyes('angry', '3aa05a'), [9, 9, 6, 5, '20242a'], [10, 10, 4, 3, 'ff3d4a'], [11, 10, 1, 1, 'ffd0d0'], ...mouth('flat')] },
      top: { kind: 'vest', main: '56683f', vest: '333d28', tip: 'ff3d4a', neck: FAIR }, arm: [[4, '56683f'], [2, '3c4a2c'], [6, '56683f'], [4, '24281f']], leg: [[4, '3f4c30'], [3, '2e3823'], [5, '3f4c30'], [4, '1b1d17']], worn: [...cap('3c4a2c'), ...tail('2a1c14', 'ff3d4a')] },
    cc_ladymayhem: { hand: 'fff0f7', head: { skin: PALE, cover: 'f26ab8', fringe: PART, side: LONG, back: ALL, front: [...eyes('happy', 'c81e8c'), ...mouth('grin', 'b0246e'), [2, 13, 2, 1, 'f58ac0'], [12, 13, 2, 1, 'f58ac0']] },
      top: { kind: 'motley', main: 'd62a96', other: '6a2ba8', neck: PALE }, arm: [[5, 'd62a96'], [5, '6a2ba8'], [2, 'f4e8c8'], [4, 'fff0f7']], leg: [[5, '6a2ba8'], [5, 'd62a96'], [3, '6a2ba8'], [3, 'ffd24a']], worn: jester('d62a96', '6a2ba8') },
    cc_jinx: { hand: PALE, head: { skin: PALE, cover: '25d3de', fringe: MESSY, side: LONG, back: ALL, front: [...eyes('calm', 'ff4fa0'), ...mouth('grin', 'a03060'), [11, 13, 3, 1, 'ff9ac8'], [2, 13, 3, 1, 'ff9ac8']] },
      top: { kind: 'hoodie', main: '16808c', trim: 'ff4fa0', neck: PALE, back: pic(5, 7, ['#....#', '.#..#.', '..##..', '.#..#.', '#....#'], { '#': 'ff4fa0' }) }, arm: [[7, '16808c'], [1, 'ff4fa0'], [4, '105f69'], [4, PALE]], leg: [[5, '22303c'], [2, 'ff4fa0'], [2, 'e9f3f5'], [2, 'ff4fa0'], [2, 'e9f3f5'], [3, '16808c']], worn: pigtails('25d3de', 'ff4fa0') },
    cc_pandora: { hand: PALE, head: { skin: PALE, cover: 'd9c8ff', fringe: BANGS, side: LONG, back: ALL, front: [...eyes('calm', '9a4dff'), ...mouth('smile', '8a3b8a')] },
      top: { kind: 'robe', main: '5a2f94', trim: 'd8a8ff', sash: 'ffd24a', neck: PALE, back: pic(5, 3, ['..##..', '.##...', '##....', '.##...', '..##..'], { '#': 'ffd24a' }) }, arm: [[8, '5a2f94'], [3, '7343b8'], [1, 'd8a8ff'], [4, PALE]], leg: [[8, '3a1c62'], [1, 'd8a8ff'], [3, '3a1c62'], [4, '1d0f33']],
      worn: [box('h', 0, 8.2, 0, 27, 1.2, 27, '3a1c62'), box('h', 0, 11, 0, 14, 5, 14, '4a2580'), box('h', 0, 9.6, 0, 14.8, 1.8, 14.8, 'ffd24a'), box('h', .6, 15.5, -.6, 9, 5, 9, '4a2580'), box('h', 1.8, 20, -1.8, 5, 5, 5, '4a2580', { tilt: -.2 }), box('h', 3.8, 23.6, -3, 2.6, 4, 2.6, '3a1c62', { tilt: -.5 })] },
    cc_wildfire: { hand: FAIR, head: { skin: FAIR, cover: 'ff7a1a', fringe: 'a98a9a89a8a9a89a', front: [...eyes('wide', 'ff3300'), ...mouth('open'), [2, 14, 2, 1, 'f0906a'], [12, 14, 2, 1, 'f0906a']], top: [[3, 3, 10, 10, 'ffb52e']] },
      top: { kind: 'tee', main: 'c42222', neck: FAIR, front: pic(4, 4, ['...#....', '..##.#..', '.###.##.', '.#y###..', '.#yy##..', '..yy#...'], { '#': 'ff8a1a', y: 'ffe14a' }), back: pic(5, 3, ['..#...', '..##..', '.###..', '.#y##.', '#yyy#.', '.#yy..'], { '#': 'ff8a1a', y: 'ffe14a' }) }, arm: [[5, 'c42222'], [1, 'ffb52e'], [10, FAIR]], leg: [[10, '3a1a1a'], [1, 'ff8a1a'], [1, 'ffe14a'], [4, '1e0f0f']],
      worn: spikes('ff5a12', 'ffd93a', [[-5, -4, 5, .35], [0, -5, 9], [5, -4, 6, -.35], [-5, 2, 6, .2], [0, 2, 7], [5, 2, 5, -.3]]).map(b => [...b.slice(0, 8), { ...b[8], glow: .45 }]) },
    cc_anarchy: { hand: '1a1a1f', head: { skin: PALE, cover: '3a2a48', fringe: '3322111111112233', side: '4445556666666777', back: '8888888888888888', front: [...eyes('angry', '9a2ad0'), [0, 13, 16, 3, 'c0202f'], ...pic(1, 13, ['w..w..w..w..w', '.w..w..w..w..'], { w: 'f0d0d0' })], sides: [[0, 12, 16, 3, 'c0202f']] },
      top: { kind: 'jacket', main: '2a2a31', inner: '6b2fa0', trim: 'b9bcc6', neck: 'c0202f', back: pic(4, 4, ['..####..', '.#.##.#.', '#######.', '##.##.##', '.##..##.'], { '#': 'b04cff' }) }, arm: [[2, 'b9bcc6'], [7, '2a2a31'], [1, 'b9bcc6'], [3, '2a2a31'], [3, '1a1a1f']], leg: [[5, '4a2a6a'], [1, 'b9bcc6'], [6, '4a2a6a'], [4, '141418']],
      worn: [-6, -3, 0, 3, 6].flatMap((z, i) => { const h = [6, 8, 9, 8, 6][i]; return [box('h', 0, 7.6 + h / 2, z, 3, h, 3, 'a92fe8'), box('h', 0, 8 + h, z, 2, 2, 2, 'e08aff')]; }).concat(pair('t', 9.6, 11.6, 0, 2, 2, 2, 'b9bcc6')) },
    cc_professional: { hand: '17171b', head: { skin: FAIR, cover: 'c3c8d2', fringe: NEAT, front: [...shades('0d0d10', '39404d'), ...mouth('flat')] },
      top: { kind: 'suit', main: '2e333d', tie: 'b0202c', neck: FAIR }, arm: [[11, '2e333d'], [1, 'f1f1f4'], [4, '17171b']], leg: [[13, '232730'], [3, '0c0c0f']], worn: [box('h', 2, 8.4, 1, 11, 1.6, 13, 'd6dae2'), box('h', 9, -1, 1, 1, 3, 3, '17171b')] },
    cc_afk: { hand: PALE, head: { skin: PALE, cover: '66727f', fringe: '9777766666677779', side: ALL, back: ALL, hair: false, front: [[4, 5, 8, 3, '4a3326'], ...eyes('sleepy', '5a86c9'), ...mouth('flat'), [3, 13, 2, 1, 'c9a5b8'], [11, 13, 2, 1, 'c9a5b8']] },
      top: { kind: 'hoodie', main: '66727f', trim: 'eef2f5', neck: PALE, front: pic(5, 5, ['####..', '...#..', '..#...', '.#....', '####..'], { '#': 'aee2ff' }), back: pic(4, 7, ['####.###', '..#...#.', '.#...#..', '####.###'], { '#': 'aee2ff' }) }, arm: [[12, '66727f'], [1, '4d5762'], [3, PALE]], leg: [[12, '39434f'], [1, 'eef2f5'], [3, 'eef2f5']], worn: headset('252b36', '5ee6ff') },
    cc_ragebaiter: { hand: '1a1d22', head: { skin: '14171d', cover: '14171d', fringe: NONE, side: NONE, back: NONE, hair: false, front: [...visor('ff4545'), [5, 14, 6, 2, '2b3038']], sides: [[0, 9, 6, 4, '0c0f16'], [0, 10, 4, 2, 'b02a2a']] },
      top: { kind: 'vest', main: '2d323b', vest: '1b1f26', tip: 'ff4545', back: pic(4, 4, ['#..##..#', '.#....#.', '........', '.######.', '#......#'], { '#': 'ff4545' }) }, arm: [[4, '2d323b'], [1, 'ff4545'], [7, '2d323b'], [4, '14171d']], leg: [[5, '23272f'], [3, '3a414c'], [5, '23272f'], [3, '101216']], worn: helmet('23272f', 'ff4545') },
    cc_noskill: { hand: TAN, head: { skin: TAN, cover: '5a3a1e', fringe: MESSY, front: [...eyes('wide', '3a2a18'), ...mouth('grin')] },
      top: { kind: 'tee', main: 'e8d9b8', neck: TAN, front: pic(3, 4, ['#..#.##..', '##.#.#.#.', '#.##.#.#.', '#..#.##..', '.........', '..rrrrr..'], { '#': '3a2a18', r: 'd23a2a' }) }, arm: [[6, 'e8d9b8'], [1, 'd23a2a'], [9, TAN]], leg: [[11, '7a5a34'], [1, 'e8d9b8'], [4, 'd23a2a']], worn: cap('d23a2a') },
    cc_engineer: { hand: '4a3a22', head: { skin: TAN, cover: '4a2a16', fringe: NEAT, front: [[1, 9, 14, 5, '2a2620'], [2, 10, 5, 3, '8fdcff'], [9, 10, 5, 3, '8fdcff'], [2, 10, 2, 1, 'e4f8ff'], [9, 10, 2, 1, 'e4f8ff'], ...mouth('smile')], sides: [[0, 10, 16, 2, '2a2620']] },
      top: { kind: 'straps', main: 'e9e2cf', bib: 'e07f1c', neck: TAN, front: [[0, 12, 16, 1, 'fff27a']], back: [[0, 12, 16, 1, 'fff27a']] }, arm: [[7, 'e9e2cf'], [1, 'fff27a'], [4, 'e9e2cf'], [4, '4a3a22']], leg: [[7, 'e07f1c'], [1, 'fff27a'], [5, 'e07f1c'], [3, '3a2716']],
      worn: [box('h', 0, 6.4, 0, 18, 4, 18, 'ffc91f'), box('h', 0, 9.6, 0, 14, 3, 14, 'ffd84f'), box('h', 0, 10.6, 0, 3, 2.4, 17, 'ffe88a'), box('h', 0, 4.8, 10, 15, 1.2, 4, 'e0ab10'), box('t', 9, -11, 0, 2, 5, 5, '7a5a34')] },
    cc_juicebox: { hand: '2f7de0', head: { skin: '2f7de0', cover: '2f7de0', fringe: NONE, side: NONE, back: NONE, hair: false, front: [[0, 0, 16, 3, 'ff9d2a'], [1, 4, 14, 11, 'ffffff'], ...eye(['.kk.', 'kwkk', 'kkkk', '.kk.'], { k: '1a3a6a', w: 'ffffff' }), [6, 13, 4, 1, '1a3a6a'], [2, 13, 2, 1, 'ffb0c8'], [12, 13, 2, 1, 'ffb0c8']],
        sides: [[0, 0, 16, 3, 'ff9d2a'], [4, 5, 8, 8, 'ff9d2a'], [6, 4, 4, 1, '49b04a'], [6, 7, 2, 2, 'ffd08a']], behind: [[0, 0, 16, 3, 'ff9d2a'], ...pic(3, 6, ['.#.#.#.#.#', '.#.#.#.#.#', '.#.#.#.#.#', '.#.#.#.#.#'], { '#': 'ffffff' })], top: [[2, 2, 12, 12, 'ffb75e'], [9, 6, 4, 4, '1a3a6a']] },
      top: { kind: 'tee', main: '2f7de0', neck: '2f7de0', belt: 'ff9d2a', buckle: 'ff9d2a', front: pic(4, 3, ['...gg...', '..oooo..', '.owoooo.', '.oooooo.', '.oooooo.', '..oooo..'], { o: 'ff9d2a', w: 'ffe0b0', g: '49b04a' }) }, arm: [[5, 'ff9d2a'], [8, '2f7de0'], [3, 'ffffff']], leg: [[9, '2361b4'], [3, 'ffffff'], [4, 'ff9d2a']],
      worn: [box('h', 3, 13, 0, 2, 10, 2, 'ff5aa0'), box('h', 5.4, 18, 0, 6, 2, 2, 'ff5aa0'), box('h', 3, 10.4, 0, 2.2, 1.6, 2.2, 'ffffff')] },
    cc_nucleardave: { hand: '26291c', head: { skin: '1c1f18', cover: 'e2d021', fringe: '7655555555555567', side: ALL, back: ALL, hair: false, front: [[1, 7, 6, 5, '49e03a'], [9, 7, 6, 5, '49e03a'], [2, 8, 2, 2, 'd4ffc0'], [10, 8, 2, 2, 'd4ffc0'], [5, 12, 6, 4, '54585c'], [6, 13, 1, 2, INK], [9, 13, 1, 2, INK]] },
      top: { kind: 'tee', main: 'e2d021', neck: '1c1f18', belt: '26291c', buckle: '49e03a', front: [[7, 2, 2, 12, '9c8f12'], ...pic(2, 4, ['#.#', '.#.', '.#.'], { '#': INK })], back: pic(4, 3, ['##....##', '.##..##.', '...##...', '...##...', '..####..', '..####..'], { '#': INK }) }, arm: [[10, 'e2d021'], [2, '26291c'], [4, '3a3f2a']], leg: [[10, 'e2d021'], [2, '26291c'], [4, '26291c']],
      worn: [...pair('h', 5, -6, 9, 4, 4, 3, '6a6f74'), ...pair('t', 4, 1, -6.6, 5, 15, 5, '7d8388'), ...pair('t', 4, 2, -9.3, 2, 8, .8, '6dff4a', { glow: 1 })] },
    cc_lorekeeper: { hand: '8a6a48', head: { skin: '1a120c', cover: '5c4128', fringe: 'fcaa88777788aacf', side: ALL, back: ALL, hair: false, front: [...eye(['....', '.yyy', 'yyyy', '.yy.'], { y: 'ffd65a' })] },
      top: { kind: 'robe', main: '5c4128', trim: 'c79a4a', sash: '2f2115', back: pic(5, 3, ['.####.', '#....#', '#.##.#', '#....#', '.####.'], { '#': 'ffd65a' }) }, arm: [[9, '5c4128'], [2, 'c79a4a'], [2, '3a2919'], [3, '8a6a48']], leg: [[11, '46301d'], [1, 'c79a4a'], [4, '241810']],
      worn: [...cape('46301d', 'c79a4a'), box('h', 0, 9, -2, 12, 2.4, 13, '5c4128'), box('t', 9.6, -8, 1, 2.4, 7, 5.4, '7a1f2a'), box('t', 9.7, -8, 1, 2, 6, 6, 'f0e2bd')] },
    cc_turtle: { hand: '7dbb4c', head: { skin: '8bc95a', cover: '8bc95a', fringe: NONE, side: NONE, back: NONE, hair: false, front: [[2, 6, 4, 5, 'ffffff'], [10, 6, 4, 5, 'ffffff'], [3, 7, 2, 3, INK], [11, 7, 2, 3, INK], [3, 7, 1, 1, 'ffffff'], [11, 7, 1, 1, 'ffffff'], [4, 13, 8, 1, '4a7a2c'], [3, 12, 1, 1, '4a7a2c'], [12, 12, 1, 1, '4a7a2c'], [1, 11, 2, 1, 'b5e07c'], [13, 11, 2, 1, 'b5e07c']], sides: [[5, 6, 2, 2, '6fae42'], [10, 9, 3, 2, '6fae42']], behind: [[3, 5, 3, 3, '6fae42'], [10, 8, 3, 3, '6fae42']] },
      top: { kind: 'tee', main: 'e8d79a', neck: '8bc95a', belt: '7a5426', buckle: 'd8b45a', front: [[0, 0, 2, 14, '7dbb4c'], [14, 0, 2, 14, '7dbb4c'], [2, 4, 12, 1, 'c4ae6a'], [2, 8, 12, 1, 'c4ae6a'], [2, 11, 12, 1, 'c4ae6a'], [7, 1, 2, 13, 'c4ae6a']] }, arm: [[4, '7dbb4c'], [2, '6fae42'], [6, '8bc95a'], [4, '7dbb4c']], leg: [[6, '7dbb4c'], [2, '6fae42'], [5, '7dbb4c'], [3, '5c9436']],
      worn: [...helmet('5c6b34', '3f4a22'), box('t', 0, 0, -5.6, 17, 21, 3.4, 'c98f43'), box('t', 0, 0, -7.6, 15, 19, 2.6, '7a4a20'), box('t', 0, 0, -9.4, 10, 13, 2, '8f5a28'), box('t', 0, 0, -10.6, 5, 7, 1.4, 'a86d34')] },
    cc_casual: { hand: FAIR, head: { skin: FAIR, cover: '6b4426', fringe: PART, front: [...eyes('calm', '4a78b8'), ...mouth('smile')] },
      top: { kind: 'jacket', main: '3f7fc4', inner: 'f1f1f4', trim: '2a5c94', neck: FAIR }, arm: [[8, '3f7fc4'], [1, 'f1f1f4'], [7, FAIR]], leg: [[12, '34507a'], [1, 'f1f1f4'], [3, 'e4e6ec']], worn: cap('2b57a8', 'f1f1f4') },
    cc_suspicious: { hand: '1b1b20', head: { skin: PALE, cover: '1b1b20', fringe: NEAT, front: [...shades('0b0b0e', 'c9a24a'), [5, 14, 6, 1, '1b1b20'], [4, 15, 2, 1, '1b1b20'], [10, 15, 2, 1, '1b1b20']] },
      top: { kind: 'jacket', main: '2a2a32', inner: '3c3c47', trim: '15151a', neck: '15151a', front: [[0, 10, 16, 1, 'c9a24a']], back: [[0, 10, 16, 1, 'c9a24a'], ...pic(6, 3, ['.##.', '#..#', '..#.', '.#..', '....', '.#..'], { '#': 'c9a24a' })] }, arm: [[12, '2a2a32'], [4, '1b1b20']], leg: [[10, '2a2a32'], [3, '1a1a20'], [3, '0c0c0f']],
      worn: [...hat('26262e', 'c9a24a', 13, 6, 24), ...pair('t', 7, 9, 3.4, 3.6, 7, 3.4, '2a2a32', { tilt: -.25 })] },
    cc_sweat: { hand: 'e8edf2', head: { skin: FAIR, cover: '1c1c24', fringe: MESSY, front: [[1, 8, 14, 5, '14181f'], [2, 9, 12, 3, '00d8ff'], [2, 9, 4, 1, 'c0f8ff'], [9, 11, 5, 1, 'ff3da6'], ...mouth('flat'), [14, 5, 1, 3, '7fd0ff'], [1, 13, 1, 2, '7fd0ff']], sides: [[0, 9, 12, 3, '14181f']] },
      top: { kind: 'hoodie', main: '252a34', trim: '00d8ff', neck: FAIR, front: [[0, 6, 4, 2, '00d8ff'], [12, 6, 4, 2, 'ff3da6']], back: pic(5, 6, ['##..##', '##..##', '..##..', '######', '#.##.#'], { '#': '00d8ff' }) }, arm: [[5, '252a34'], [1, '00d8ff'], [1, 'ff3da6'], [5, '252a34'], [4, 'e8edf2']], leg: [[7, '1b1f28'], [1, '00d8ff'], [5, '1b1f28'], [3, 'e8edf2']], worn: headset('20242e', 'ff3da6') },
    cc_janitor: { hand: 'f0c23a', head: { skin: FAIR, cover: 'b9bcc2', fringe: NEAT, front: [...eyes('sleepy', '5b7a9a'), [4, 13, 8, 2, 'c9ccd2'], [3, 14, 2, 1, 'c9ccd2'], [11, 14, 2, 1, 'c9ccd2']] },
      top: { kind: 'straps', main: '8fb3d4', bib: '2f5a8a', neck: FAIR, front: pic(6, 9, ['wwww', 'w..w', 'wwww'], { w: 'f1f1f4' }) }, arm: [[8, '8fb3d4'], [1, '2f5a8a'], [3, FAIR], [4, 'f0c23a']], leg: [[11, '2f5a8a'], [5, '23303e']], worn: [...cap('2f5a8a'), box('t', 9, -9, 0, 1.6, 6, 4, 'f2f2f2')] },
    cc_timekeeper: { hand: 'f1ece0', head: { skin: FAIR, cover: '5a3b22', fringe: NEAT, front: [...eyes('calm', 'b8862a'), [9, 10, 6, 1, 'ffcf4a'], [9, 14, 6, 1, 'ffcf4a'], [9, 10, 1, 5, 'ffcf4a'], [14, 10, 1, 5, 'ffcf4a'], [4, 14, 3, 1, '5a3b22'], [3, 13, 1, 1, '5a3b22']] },
      top: { kind: 'jacket', main: '6a4c32', inner: '9c2f2f', trim: 'ffcf4a', neck: 'f1ece0', front: pic(6, 7, ['.yy.', 'ywky', 'ykwy', '.yy.'], { y: 'ffcf4a', w: 'fffbe8', k: INK }), back: pic(4, 3, ['..yyyy..', '.ywwkwy.', 'ywwwkwwy', 'ywwwkkky', 'ywwwwwwy', '.ywwwwy.', '..yyyy..'], { y: 'ffcf4a', w: 'fffbe8', k: INK }) }, arm: [[11, '6a4c32'], [1, 'ffcf4a'], [4, 'f1ece0']], leg: [[12, '463424'], [1, 'ffcf4a'], [3, '20160e']], worn: hat('3a2a1c', 'ffcf4a', 13, 11, 21) },
    cc_wildcard: { hand: 'f4f0ff', head: { skin: 'f7f1ea', cover: '35c46a', fringe: MESSY, front: [...eyes('wide', '7a1ea0'), [5, 14, 6, 1, 'd8203a'], [4, 13, 1, 1, 'd8203a'], [11, 13, 1, 1, 'd8203a'], [3, 14, 1, 1, 'ff9ab0'], [12, 14, 1, 1, 'ff9ab0']] },
      top: { kind: 'motley', main: '8024ac', other: 'f0b81e', neck: 'f7f1ea', back: pic(5, 3, ['.####.', '#....#', '....#.', '..##..', '......', '..##..'], { '#': 'ffffff' }) }, arm: [[5, 'f0b81e'], [5, '8024ac'], [2, 'f4e8c8'], [4, 'f4f0ff']], leg: [[5, '8024ac'], [5, 'f0b81e'], [3, '8024ac'], [3, 'd8203a']], worn: jester('8024ac', 'f0b81e') },
    cc_drama: { hand: PALE, head: { skin: PALE, cover: 'ff8cc4', fringe: BANGS, side: LONG, back: ALL, front: [...eyes('sad', '4aa0ff'), [2, 14, 1, 2, '6cc6ff'], [13, 14, 1, 2, '6cc6ff'], ...mouth('frown', 'b0405a')] },
      top: { kind: 'tee', main: 'f05aa0', neck: PALE, belt: 'ffffff', buckle: 'ff8cc4', front: pic(4, 4, ['.ww..ww.', 'wwwkwwww', 'wwkkwwww', '.wwwkww.', '..wkww..', '...ww...'], { w: 'ffffff', k: 'f05aa0' }) }, arm: [[5, 'f05aa0'], [1, 'ffffff'], [10, PALE]], leg: [[4, 'a02868'], [5, PALE], [4, 'ffffff'], [3, 'f05aa0']], worn: [...pigtails('ff8cc4', '8a4cff'), box('h', 0, 9, 3, 6, 3, 2, '8a4cff'), box('h', 0, 9, 3.2, 2, 2, 2.4, 'c9a8ff')] },
    cc_pixel: { hand: FAIR, head: { skin: FAIR, cover: '6a3a1a', fringe: MESSY, front: [[1, 9, 14, 5, '10141a'], ...pic(2, 10, ['gg.g..g.gg..', 'g.gg.gg..g.g', '.gg.g..gg.gg'], { g: '6dff5a' }), ...mouth('grin')], sides: [[0, 10, 14, 3, '10141a']] },
      top: { kind: 'tee', main: '35b544', neck: FAIR, front: pic(3, 4, ['.#......#.', '..#....#..', '.########.', '##.####.##', '##########', '#.######.#', '#.#....#.#'], { '#': '0f3d16' }), back: pic(4, 4, ['..####..', '.######.', '.#.##.#.', '.######.', '.#.##.#.'], { '#': '0f3d16' }) }, arm: [[6, '35b544'], [1, 'f1f1f4'], [9, FAIR]], leg: [[12, '2c3a5c'], [1, 'f1f1f4'], [3, 'd23a2a']], worn: cap('1f7a30', '6dff5a') },
    // the three that are not in the chat's cast list, or stand about in The Nexus
    shadow: { hand: '101014', head: { skin: '0d0d11', cover: '1b1b22', fringe: 'fcba99888899abcf', side: ALL, back: ALL, hair: false, front: [...eye(['....', 'ww..', 'wwww', '..ww'], { w: 'ffffff' })] },
      top: { kind: 'robe', main: '17171d', trim: '34343f', sash: '26262f' }, arm: [[12, '17171d'], [1, '34343f'], [3, '101014']], leg: [[12, '131318'], [4, '08080a']], worn: [box('h', 0, 9, -2, 12, 2.4, 13, '1b1b22'), ...cape('17171d', '34343f')] },
    swat: { hand: '14171c', head: { skin: '1a1d22', cover: '1a1d22', fringe: NONE, side: NONE, back: NONE, hair: false, front: visor('3b8dff') },
      top: { kind: 'vest', main: '2a2f38', vest: '191c22', tip: '3b8dff' }, arm: [[12, '2a2f38'], [4, '14171c']], leg: [[5, '1f2329'], [3, '363c46'], [5, '1f2329'], [3, '0f1114']], worn: helmet('1f232a', '3b8dff') },
    recruit: { hand: FAIR, head: { skin: FAIR, cover: '3a2a1c', fringe: BANGS, side: LONG, back: ALL, front: [...eyes('calm', '2f9e8f'), ...mouth('smile')] },
      top: { kind: 'straps', main: '99c6f0', bib: '4a5d3a', neck: FAIR }, arm: [[6, '99c6f0'], [1, 'f1f1f4'], [5, FAIR], [4, '4a3a2a']], leg: [[12, '4a5d3a'], [4, '2a2018']], worn: tail('3a2a1c', 'e0902a') },
  };

  PEOPLE.cc_bot604 = JSON.parse(JSON.stringify(PEOPLE.cc_bot).replace(/37e6ff/g, 'ffa02e').replace(/d6fbff/g, 'fff0c8').replace(/94a2ae/g, 'b39a86').replace(/8593a0/g, 'a08a78').replace(/7b8894/g, '94806f').replace(/6c7884/g, '7d6b5d'));      // the other robot: rust and amber

  // ── the dead ──  silly more than scary: sleepy odd eyes, a missing tooth, a torn T-shirt. Four of them, so a crowd is not one body.
  const ROT = '86b86a', RING = '587f49', SORE = 'b5566a';
  const zombie = (shirt, trousers, hair, fringe, face, { front = [], ...more } = {}) => ({ hand: '86b86a',
    head: { skin: ROT, cover: hair, fringe, side: '9778600000007899', back: '9a8b97a9b8a79a89', front: face, sides: [[6, 9, 3, 3, dark(ROT, .8)], [11, 6, 2, 2, RING]], behind: [[4, 12, 3, 2, RING]] },
    top: { kind: 'tee', main: shirt, neck: ROT, belt: dark(trousers, .7), buckle: dark(trousers, .5), front: [...pic(2, 5, ['.aa...', 'aggga.', 'agggga', '.aagga', '...aa.'], { g: ROT, a: dark(shirt, .62) }), ...pic(10, 9, ['aa..', 'agga', '.aga', '..a.'], { g: ROT, a: dark(shirt, .62) }), [4, 14, 2, 2, dark(shirt)], [9, 14, 1, 2, dark(shirt)], ...front], back: pic(8, 6, ['.aa..', 'aggga', '.agga', '..aa.'], { g: ROT, a: dark(shirt, .62) }) },
    arm: [[4, shirt], [1, dark(shirt, .7)], [9, ROT], [2, dark(ROT, .8)]], tears: [[4, 5, 2, 2, shirt], [9, 5, 3, 1, shirt], [6, 9, 4, 2, RING]], leg: [[8, trousers], [2, dark(trousers, .8)], [3, trousers], [3, '3a332c']], holes: pic(4, 7, ['.gggg.', 'gggggg', '.gggg.'], { g: ROT }), ...more });
  const socket = (x, y, w, h, white, px, py) => [[x, y, w, h, RING], [x + 1, y + 1, w - 2, h - 2, white], [px, py, 1, 1, INK]], stitch = (x, y, n) => Array.from({ length: n }, (_, i) => i % 2 ? [x + i, y - 1, 1, 3, INK] : [x + i, y, 1, 1, INK]);
  Object.assign(PEOPLE, {
    zombie: zombie('3b6fb6', '4a5270', '3a3226', '6540033003004566', [...socket(1, 6, 5, 5, 'f6f3cf', 4, 8), ...socket(10, 7, 5, 4, 'f6f3cf', 11, 9), ...pic(4, 12, ['.kkkkkk.', 'kkwkkwkk', '.kkkkkk.'], { k: '3a2030', w: 'f4eed2' })]),
    zombie_b: zombie('c4453a', '5a5446', '6b3f22', '4433322222233344', [...stitch(3, 4, 8), ...socket(1, 6, 6, 6, 'fff6b8', 4, 9), [10, 9, 4, 1, INK], [10, 8, 4, 1, RING], ...pic(5, 13, ['kkkkkk.', 'k.k.k.k'], { k: '3a2030' })]),
    zombie_c: zombie('d4b63e', '46506e', '20242c', '7650000330005677', [...both([[2, 7, 4, 1, RING], [2, 8, 4, 1, INK], [2, 9, 4, 2, 'f6f3cf'], [4, 9, 1, 2, INK]]), ...pic(4, 12, ['kkkkkkkk', 'kwkkkwkk', '...tt...', '...tt...'], { k: '3a2030', w: 'f4eed2', t: SORE })]),
    zombie_d: zombie('8a909a', '3c4258', 'b9b4a4', '0033300000033300', [[0, 2, 16, 3, 'e6dcc0'], [0, 4, 16, 1, 'c2b690'], [9, 2, 3, 2, SORE], ...pic(2, 7, ['k..k', '.kk.', '.kk.', 'k..k'], { k: INK }), ...socket(9, 6, 6, 5, 'f6f3cf', 12, 9), ...pic(4, 13, ['kwkwkkwk', '.kkkkkk.'], { k: '3a2030', w: 'f4eed2' })], { worn: [box('h', 0, 4, 0, 16.8, 3, 16.8, 'e6dcc0')] }),
    // the big one of Juggernaut: welded plate with a slit to see through, lit red from inside
    jugger: { hand: '2a2e35', head: { skin: '4a5058', cover: '5d646e', fringe: '2222222222222222', side: '2222222222222222', back: '2222222222222222', hair: false, front: [[1, 4, 14, 7, '31363c'], [2, 5, 12, 5, '4a5058'], [2, 7, 12, 2, 'e0402f'], [2, 7, 4, 1, 'ff8a70'], [5, 12, 6, 1, '31363c'], [5, 14, 6, 1, '31363c']], sides: [[1, 5, 3, 5, '31363c'], [8, 6, 4, 4, '31363c']] },
      top: { kind: 'plate', main: '4d545d', light: 'e0402f' }, arm: [[5, '5d646e'], [1, 'c0392b'], [5, '3a4047'], [2, '5d646e'], [3, '2a2e35']], leg: [[6, '3a4047'], [3, '5d646e'], [4, '3a4047'], [3, '2a2e35']],
      worn: [...helmet('4a5058', 'c0392b'), ...pair('t', 10.5, 11.6, 0, 9, 4, 10, '5d646e'), ...pair('t', 10.5, 9.4, 0, 9.4, 1, 10.4, 'c0392b')] },
  });

  const faces = {};
  let seed = 1;
  for (const [id, who] of Object.entries(PEOPLE)) {
    const s = seed += 13;
    faces[id] = { hand: parseInt(who.hand, 16), worn: who.worn, faces: { head: head(s, who.head), torso: torso(s, who.top), arm: limb(s, who.arm, who.tears), leg: limb(s + 3, who.leg, who.holes) } };
  }
  return faces;
})();
