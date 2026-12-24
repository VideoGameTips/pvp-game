// The looks of every map that was a white blockout, except Forge and Alleys (forge-decor.js, alleys-decor.js): looks only, see decor-kit.js.
(() => {
  'use strict';
  const { seeded, texture, lit, fill, pick, rivet, speckle, courses, paint, kit } = DECOR, cut = paintedTexture;

  // ───────────────────────────────────────── EVERY OTHER MAP ─────────────────────────────────────────
  // The remaining blockouts share one dresser: each part is told apart by its shape (floor, outer wall, wall, deck, ramp,
  // cover, pillar), given the theme's surface, and the place gets its trim, its skyline, sky, light and air. Looks only.
  const speckled = (base, dots, n, seams) => (g, r, s) => {          // ground: sand, mud, grass, snow, asphalt, concrete
    fill(g, base, 0, 0, s, s);
    for (let i = 0; i < n; i++) { const w = 1 + r() * 4; fill(g, pick(r, dots), r() * s, r() * s, w, w * (.5 + r())); }
    if (seams) for (let i = 0; i < s; i += seams) { fill(g, 'rgba(0,0,0,.25)', i, 0, 3, s); fill(g, 'rgba(0,0,0,.25)', 0, i, s, 3); }
  };
  const blocks = (w, h, mortar, colors, gap = 2) => (g, r, s) => { courses(g, r, s, w, h, mortar, colors, gap, 'rgba(255,255,255,.14)'); speckle(g, r, s, 600); };
  const planks = colors => (g, r, s) => { for (let y = 0; y < s; y += 32) { fill(g, pick(r, colors), 0, y, s, 31); fill(g, 'rgba(0,0,0,.5)', 0, y + 30, s, 2); const cut = r() * s; fill(g, 'rgba(0,0,0,.45)', cut, y, 3, 31); for (const x of [cut + 8, cut - 8]) rivet(g, x, y + 15); } speckle(g, r, s, 900); };
  const ribs = base => (g, r, s) => { fill(g, base, 0, 0, s, s); for (let x = 0; x < s; x += 16) { fill(g, 'rgba(255,255,255,.17)', x, 0, 4, s); fill(g, 'rgba(0,0,0,.30)', x + 9, 0, 4, s); } speckle(g, r, s, 500); for (let y = 0; y < s; y += 128) fill(g, 'rgba(0,0,0,.35)', 0, y, s, 6); for (let i = 0; i < 24; i++) fill(g, 'rgba(150,70,30,.28)', r() * s, r() * s, 3, 8 + r() * 30); };
  const plates = (base, line, glint, step = 128) => (g, r, s) => { fill(g, base, 0, 0, s, s); speckle(g, r, s, 300); for (let x = 0; x < s; x += step) for (let y = 0; y < s; y += step) { fill(g, line, x, y, step, 3); fill(g, line, x, y, 3, step); fill(g, glint, x + 3, y + 3, step - 3, 2); for (const [a, b] of [[10, 10], [step - 10, 10], [10, step - 10], [step - 10, step - 10]]) rivet(g, x + a, y + b); } };
  const bags = colors => (g, r, s) => { courses(g, r, s, 64, 24, '#2c261a', colors, 2, 'rgba(255,240,200,.28)'); speckle(g, r, s, 900); };

  const day = (a, b, c, d, e, f) => ({ amb: a, sky: b, skyCol: c, ground: d, sun: e, sunCol: f });
  const THEMES = {
    fresh_grid: { floor: plates('#566c80', '#34475a', 'rgba(210,235,255,.25)', 64), wall: plates('#2f8f94', '#1d5f66', 'rgba(220,255,250,.3)'), cover: [ribs('#e0832a'), ribs('#2a6fc8')], deck: paint.tread, trim: 0x233444, glow: 0x6af0e0, skyline: 'city', shades: [0x4a6a88, 0x3a5874, 0x5c7c96],
      sky: 0x9fd0ee, zen: 0x3a80c8, light: day(.7, .7, 0xe8f4ff, 0x8aa0b0, 1.1, 0xfff4e0) },
    citadel: { floor: blocks(64, 64, '#5a5a62', ['#a9a6a0', '#9c9993', '#b4b1aa', '#928f8a']), wall: blocks(64, 32, '#4c4a50', ['#b9b2a4', '#a8a194', '#c6c0b2', '#9a9488']), perimeter: blocks(64, 32, '#38363e', ['#8a857c', '#7a756e', '#99938a']), deck: planks(['#7a5632', '#6a4a2a', '#855f38']), cover: [blocks(48, 32, '#413f46', ['#8f8a80', '#a19b90'])],
      trim: 0x6a665e, glow: 0xffc46a, banner: ['#1f4ab8', '#ffffff'], crown: 'merlons', skyline: 'peaks', shades: [0x7d8aa6, 0x6b7894, 0x8f9cb6], cap: 0xf4f8ff, sky: 0xaed4f2, zen: 0x2c6cc0, light: day(.65, .75, 0xdcecff, 0xa8b4c8, 1.2, 0xfff2dc), fx: ['snowsoft'], snd: { wind: .16 } },
    rail_yard: { floor: speckled('#5f554c', ['#7a6e62', '#4a423a', '#8a7c6c', '#3c3630'], 2600), wall: blocks(32, 16, '#2e201c', ['#8a463a', '#7a3e34', '#964f40'], 1), deck: paint.tread, cover: [ribs('#b0402e'), ribs('#2c5f9a'), ribs('#c8862a'), ribs('#3c7a52')], rail: plates('#2c2a2e', '#141318', 'rgba(255,220,180,.25)', 64), pillar: plates('#8a2f28', '#5a1c18', 'rgba(255,200,170,.3)', 64), beam: plates('#9a342a', '#5a1c18', 'rgba(255,200,170,.3)', 64),
      trim: 0x2c2224, glow: 0xffb050, skyline: 'city', shades: [0x4a2c4a, 0x3a2440, 0x5c3650], sky: 0xf08a5a, zen: 0x4a3278, light: day(.6, .65, 0xffd0b0, 0x8a6070, 1.15, 0xffb070), fx: ['dust'], snd: { wind: .1, hum: [58, .03] } },
    trench_network: { floor: speckled('#6a5236', ['#7c6242', '#54402a', '#8a7050', '#43321f'], 2800), wall: planks(['#7a5a36', '#664a2c', '#85633c', '#58401f']), ceiling: planks(['#4a3620', '#3e2d1a', '#553f26']), deck: planks(['#8a6840', '#765736']), cover: [bags(['#b8a574', '#a8946a', '#c6b484'])], ramp: planks(['#8a6840', '#765736']), perimeter: speckled('#5a452e', ['#6c5438', '#483722', '#2e2416'], 2200),
      trim: 0x3a2c1c, glow: 0xffc070, skyline: 'trees', shades: [0x33402a, 0x2a3522, 0x3f4a30], sky: 0x8a8f90, zen: 0x4c5660, light: day(.95, .8, 0xffe8c8, 0x8a7050, .8, 0xffe0b0), snd: { rumble: .12 } },
    highland_ridge: { floor: speckled('#5f8a3c', ['#71a048', '#4c7330', '#86b455', '#6a5a38'], 2600), wall: blocks(96, 48, '#4a4a42', ['#8a8a7e', '#76766c', '#9a988a', '#6a6e5c'], 3), deck: planks(['#8a6338', '#74522e', '#9a7040']), cover: [blocks(48, 48, '#3c4034', ['#7c8070', '#8c8e7c', '#5c7040'], 3), planks(['#8a6338', '#74522e'])], ramp: speckled('#7a6844', ['#8c7a52', '#645436', '#5f8a3c'], 2000),
      trim: 0x4a4638, glow: 0xffd27a, skyline: 'peaks', shades: [0x5c7a5a, 0x4c6a4e, 0x6f8a70], cap: 0xe8f0e8, trees: true, sky: 0xbfe0f0, zen: 0x3a82c4, light: day(.65, .75, 0xe0f0ff, 0x7a9060, 1.2, 0xfff0d0), fx: ['pollen'], snd: { wind: .18 } },
    scrapyard: { floor: speckled('#7a6248', ['#8e7456', '#5e4a36', '#4a4a4c', '#9a6a3a'], 3000), wall: ribs('#8a5a3a'), perimeter: ribs('#6a5448'), deck: paint.tread, cover: [ribs('#b0402e'), ribs('#2c6a8a'), ribs('#c8982a'), ribs('#4a7a4a'), ribs('#77737a'), ribs('#9a5a2c')], ramp: plates('#7a6a5a', '#4a3e34', 'rgba(255,230,200,.2)', 64),
      trim: 0x4a342a, glow: 0xffa040, skyline: 'junk', shades: [0x7a4a30, 0x4a5a66, 0x8a7a3a, 0x5a5258], sky: 0xe6b478, zen: 0x7a6a8a, light: day(.65, .65, 0xffe4c0, 0x8a6a50, 1.15, 0xffd098), fx: ['dust'], snd: { wind: .14, hum: [55, .02] } },
    colosseum: { floor: speckled('#d8b878', ['#e6c98c', '#c4a262', '#b89456', '#efd8a4'], 2600), wall: blocks(64, 32, '#8a6a44', ['#e0c492', '#d2b27e', '#ecd4a6', '#c8a870']), deck: blocks(64, 64, '#9a8a6a', ['#f0e4c8', '#e4d6b4', '#f8eeda']), cover: [blocks(48, 32, '#6a4a30', ['#c89058', '#b87e48'])], pillar: ribs('#ded4c0'),
      trim: 0xa8844c, glow: 0xffb050, banner: ['#a8202a', '#ffd23a'], crown: 'merlons', skyline: 'columns', shades: [0xd8c098, 0xc4aa80, 0xe6d2ac], sky: 0xa8d8f8, zen: 0x2a74d0, light: day(.62, .7, 0xfff0d8, 0xb89868, 1.25, 0xffe8bc), fx: ['dustgold'], snd: { wind: .1 } },
    nexus: { floor: plates('#34405c', '#1a2238', 'rgba(120,220,255,.35)', 64), wall: plates('#c4d0e4', '#7e8cac', 'rgba(255,255,255,.6)'), perimeter: plates('#2a3454', '#141a30', 'rgba(110,200,255,.3)'), deck: plates('#8a9cc0', '#4c5a80', 'rgba(210,245,255,.5)', 64), cover: [plates('#5a4a9a', '#322860', 'rgba(220,200,255,.4)', 64), plates('#2a7a9a', '#164a60', 'rgba(190,255,255,.4)', 64)], ramp: plates('#7c90b8', '#44547a', 'rgba(210,245,255,.4)', 64),
      trim: 0x141c34, glow: 0x55e8ff, strip: true, skyline: 'spires', shades: [0x1c2648, 0x262050, 0x14305a], sky: 0x1a2250, zen: 0x05071a, light: day(.85, .85, 0xd0e4ff, 0x6a6ab0, .95, 0xdce8ff), fx: ['stardust'], snd: { hum: [72, .035] } },
    downtown: { floor: speckled('#3e424c', ['#4c515c', '#30333c', '#5a5e68'], 2200, 128), wall: [blocks(32, 16, '#33211e', ['#a8523e', '#94473a'], 1), blocks(64, 64, '#22303c', ['#5a8aa8', '#6c9cb8', '#4a7894'], 5), blocks(96, 48, '#6a6258', ['#d8ccb4', '#c8bca4']), blocks(64, 64, '#25342c', ['#4a8a6c', '#589a7a'], 5)], deck: speckled('#8c9098', ['#9ca0a8', '#767a84'], 1400, 128), cover: [ribs('#c8382e'), ribs('#e0b02a'), ribs('#2a64b0')], ramp: speckled('#80848e', ['#90949e', '#6a6e78'], 1200),
      trim: 0x2c2e38, glow: 0xffd27a, strip: true, skyline: 'city', shades: [0x2a3150, 0x3a2c4c, 0x24324a], sky: 0xe89a7a, zen: 0x2c3a78, light: day(.7, .72, 0xffdcc8, 0x6a6a90, 1.05, 0xffc89a), snd: { city: .14 } },
    warfield: { floor: speckled('#6e6040', ['#827250', '#544830', '#5a6a38', '#3e3422'], 3000), wall: speckled('#6a5c40', ['#7c6c4c', '#524630', '#8a7a58'], 2400), perimeter: speckled('#55482f', ['#665738', '#403620'], 2000), deck: planks(['#7a5c38', '#684d2e', '#886842']), cover: [bags(['#aa9a6c', '#9a8a60', '#b8a878']), blocks(64, 48, '#33362e', ['#6c705e', '#7a7e6a'])], ramp: planks(['#7a5c38', '#684d2e']),
      trim: 0x3c3422, glow: 0xffb060, banner: ['#4a5a2c', '#e8dca0'], skyline: 'trees', shades: [0x3c4228, 0x32381f, 0x4a4a2e], sky: 0xa8a898, zen: 0x5a6068, light: day(.75, .75, 0xe8e4d0, 0x7a6a48, .95, 0xf4e4c0), fx: ['ash'], snd: { wind: .14, rumble: .1 } },
    fortress: { floor: blocks(64, 64, '#262830', ['#6a6c76', '#5c5e68', '#767884'], 3), wall: blocks(64, 32, '#1e1e26', ['#6e6a72', '#5e5a64', '#7c7882']), perimeter: blocks(96, 48, '#141419', ['#4a4852', '#3e3c46', '#54525c']), deck: plates('#58545c', '#2c2a32', 'rgba(255,220,200,.2)', 64), cover: [planks(['#6a482c', '#58391f']), plates('#6a5c54', '#362e2a', 'rgba(255,210,180,.25)', 64)], ramp: blocks(32, 32, '#222228', ['#68646c', '#76727a']),
      trim: 0x2a2830, glow: 0xff8a3a, banner: ['#8a1620', '#f0c040'], crown: 'merlons', skyline: 'peaks', shades: [0x41435a, 0x34364a, 0x50526a], sky: 0x8a86a8, zen: 0x2a2848, light: day(.8, .8, 0xd8d4f0, 0x6a5a70, 1.0, 0xffd8c0), fx: ['ash'], snd: { wind: .2 } },
    legion: { floor: blocks(64, 64, '#a89a84', ['#e6dccb', '#d8ccb8', '#f0e8da', '#cfc2ac']), wall: blocks(96, 48, '#9a7e5c', ['#eadcc0', '#dccaa8', '#f4e8d0']), perimeter: blocks(96, 48, '#7a5c3c', ['#c8a878', '#b89668', '#d6b888']), deck: blocks(64, 64, '#8a6a48', ['#c87850', '#b86a44', '#d4885c']), cover: [blocks(48, 32, '#8a7a68', ['#f6f0e4', '#e6dccc'])], pillar: ribs('#e8e0d0'), ramp: blocks(32, 32, '#9a8468', ['#e0d0b4', '#d0bea0']),
      trim: 0xc89a3a, glow: 0xffc050, banner: ['#9a1a24', '#ffd23a'], skyline: 'columns', shades: [0xe8d4b0, 0xd4bc94, 0xf2e2c4], trees: true, sky: 0xf6c890, zen: 0x4a6ab8, light: day(.65, .7, 0xfff0e0, 0xb89870, 1.2, 0xffd8a0), fx: ['dustgold'], snd: { wind: .1 } },
  };
  // The six map concepts and the small map pack each borrow a look and change what
  // makes the place.
  const like = (base, o) => Object.assign({}, THEMES[base], { banner: null, crown: null, strip: false, trees: false, cap: null, fx: [] }, o);
  const white = plates('#dfe6ee', '#9aa8bc', 'rgba(255,255,255,.7)'), dark = plates('#404a56', '#1c222a', 'rgba(130,255,190,.4)', 64),
    sand = speckled('#d2a868', ['#e0bc7e', '#bc9254', '#ecd096'], 2600), adobe = blocks(64, 32, '#7a5030', ['#c8905c', '#b87e4c', '#d6a06c']),
    moss = blocks(64, 48, '#33402c', ['#7e8470', '#5c7444', '#8e917e', '#6a7a58'], 3), concrete = speckled('#8b8f94', ['#9a9ea4', '#787c82'], 1600, 128),
    redWood = planks(['#9a3a2c', '#86322a', '#a84634']);
  const noon = day(.7, .75, 0xe8f4ff, 0x8aa0b0, 1.15, 0xfff4e0), dusk = day(.65, .68, 0xffd8c0, 0x806078, 1.1, 0xffc090), night = day(.85, .85, 0xd0e0ff, 0x6a6aa8, .95, 0xdce6ff), cold = day(.7, .8, 0xdcf0ff, 0x9ab4cc, 1.1, 0xeef8ff);
  const snowy = { sky: 0xbcdcf4, zen: 0x3a76bc, light: cold, skyline: 'peaks', shades: [0x8098b4, 0x6a82a0, 0x98aec8], cap: 0xf6fbff, fx: ['snowsoft'] };
  const spacey = { sky: 0x0e1234, zen: 0x02030c, light: night, skyline: 'spires', fx: ['stardust'], strip: true };
  Object.assign(THEMES, {
    dockyard: like('rail_yard', { floor: concrete, wall: ribs('#7a3a34'), perimeter: ribs('#4a5a6c'), cover: [ribs('#b0402e'), ribs('#2c5f9a'), ribs('#c8862a'), ribs('#3c7a52')], skyline: 'junk', shades: [0x8a3a2c, 0x2c4a6a, 0x6a5a4a], sky: 0xf09a70, zen: 0x4a3c80, light: dusk, special: (mid, size, top) => top > 10 && Math.abs(mid.x) < 10 && Math.abs(mid.z) < 15 ? ribs('#d0342a') : null }),
    summit: like('citadel', Object.assign({}, snowy, { floor: speckled('#e4eef6', ['#ffffff', '#ccdce8'], 1800), wall: plates('#6a7484', '#404a58', 'rgba(255,255,255,.3)'), deck: paint.tread, cover: [ribs('#c8642a'), blocks(64, 48, '#3a3e48', ['#8a909c', '#7a808c'])], trim: 0xf4f8ff, glow: 0xffc870, strip: true })),
    ruins: like('highland_ridge', { floor: blocks(64, 64, '#4a5038', ['#a4a088', '#8c906c', '#b0aa90'], 3), wall: moss, perimeter: moss, deck: moss, ramp: moss, cover: [moss, blocks(48, 48, '#4a4434', ['#b0a484', '#9c9072'])], banner: ['#9a2028', '#ffd23a'], skyline: 'trees', shades: [0x3a6a2c, 0x2c5422, 0x4c8038], trees: true, sky: 0xc4e4f4, zen: 0x3a7cc0, fx: ['pollen'] }),
    wasteland: like('colosseum', { floor: sand, wall: adobe, perimeter: blocks(96, 64, '#5a3420', ['#b46c40', '#9c5a34', '#c47c4c'], 3), cover: [ribs('#8a6a4a'), planks(['#9a7444', '#86623a']), blocks(64, 48, '#5a3420', ['#b46c40', '#9c5a34'], 3)], deck: planks(['#9a7444', '#86623a']), banner: ['#b0302a', '#f4e4c0'], skyline: 'peaks', shades: [0xc4704a, 0xa4583a, 0xd88c60], sky: 0xc4e0f4, zen: 0x3a74c0, fx: ['dust'], special: (mid, size, top) => top > 10.5 && size.x * size.z > 20 ? speckled('#b4643c', ['#c87a4c', '#9a5030', '#d8946a'], 2200) : null }),
  });
  // Octagon and Octagon Fort (octagon-maps.js). `square`: wall caps and lamps only on square-on walls (these have many slanted ones).
  const apron = (base, o) => (mid, size, top) => top < 0 ? o : null;
  THEMES.octagon = like('nexus', { square: true, floor: plates('#46505e', '#2a313c', 'rgba(210,230,255,.22)', 64), wall: plates('#c2cbd8', '#7d8899', 'rgba(255,255,255,.6)'), perimeter: plates('#3a4a68', '#202a42', 'rgba(140,200,255,.35)'), deck: paint.tread, cover: [ribs('#c8382e'), ribs('#2c5f9a'), ribs('#d8962a')],
    special: apron(0, plates('#242a36', '#141822', 'rgba(110,170,255,.18)', 64)), trim: 0x1c2438, glow: 0x6fd8ff, strip: true, skyline: 'city', shades: [0x2a3150, 0x3a2c4c, 0x24324a], sky: 0x4a5a8c, zen: 0x141a3a, light: day(.78, .78, 0xd8e6ff, 0x6a70a0, 1, 0xeaf0ff) });
  THEMES.octagon_fort = like('citadel', { square: true, floor: blocks(64, 64, '#6a5a44', ['#b8a584', '#a89574', '#c6b494', '#9e8c6e']), wall: blocks(64, 32, '#4e4438', ['#d2c2a0', '#c2b08e', '#e0d2b2', '#b4a282']), perimeter: blocks(64, 32, '#352c28', ['#8e7660', '#7e6854', '#a08a70']), deck: blocks(64, 64, '#5a4630', ['#a8855c', '#98764f', '#b69268']), cover: [planks(['#9a7242', '#866036', '#aa8250']), blocks(64, 32, '#6a5c48', ['#cbbd9e', '#bbad8e', '#d9ccae'])],
    special: apron(0, speckled('#7a8a4a', ['#8c9c58', '#66763c', '#9a9060'], 2400)), trim: 0x4a3c2c, glow: 0xffb050, skyline: 'peaks', shades: [0x7a86a6, 0x66728e, 0x8c98b4], cap: 0xf2f6ff, trees: true, sky: 0xa8d0f0, zen: 0x2e6cba, light: day(.66, .72, 0xe8f2ff, 0x8a7c5c, 1.12, 0xfff0d4) });

  // Andy's core maps (core-maps.js). They were the last ones still in blank white: white fighters in front of white walls.
  const ends = (blue, red, middle) => (mid, size, top) => top > 2.7 || top < .5 || size.x * size.z >= 45 ? null : mid.z > 8 ? blue : mid.z < -8 ? red : middle;       // cover says whose end you are at
  const outdoors = { square: true, foot: 10 }, adrift = { square: true, foot: 70 };                     // foot: how far down the skyline reaches (all the way, where you can look over the edge)
  const orange = plates('#d07a2a', '#7a4212', 'rgba(255,230,190,.35)', 64), blueBox = ribs('#2f66b0'), redBox = ribs('#b8392e'), yellowBox = ribs('#d09a2c');
  const stoneOf = (dark, tones) => blocks(48, 32, dark, tones);
  THEMES.foundry_core = like('rail_yard', { ...adrift, floor: plates('#5e5a56', '#2c2826', 'rgba(255,225,195,.2)', 64), wall: blocks(32, 16, '#2e1c18', ['#8f4a38', '#7e4030', '#9c5642'], 1), perimeter: paint.iron, pillar: paint.iron, beam: paint.iron, deck: paint.tread, ramp: paint.tread, rail: orange,
    special: (mid, size, top) => (top > 9 && Math.hypot(mid.x, mid.z) < 8 ? paint.iron : ends(blueBox, redBox, yellowBox)(mid, size, top)), trim: 0x2b2320, glow: 0xff9a3c, skyline: 'city', shades: [0x4a3230, 0x583a34, 0x3c2a2c], sky: 0xa8623e, zen: 0x35222e, light: day(.72, .72, 0xffdcc0, 0x8a6250, 1.15, 0xffcc9a), fx: ['embers'] });
  THEMES.sky_dockyard = like('rail_yard', { ...adrift, floor: plates('#7d8896', '#4a5462', 'rgba(255,255,255,.3)', 64), wall: plates('#c0cad6', '#7c899a', 'rgba(255,255,255,.6)'), perimeter: plates('#c0cad6', '#7c899a', 'rgba(255,255,255,.6)'), pillar: orange, beam: orange, rail: orange, deck: paint.tread, ramp: paint.tread,
    special: (mid, size, top) => (top > 8.5 ? orange : size.y > 1.6 && size.y < 3.1 && size.x > 4 ? ribs('#3c7a52') : ends(blueBox, redBox, yellowBox)(mid, size, top)), trim: 0x2a3442, glow: 0xffd27a, skyline: 'peaks', shades: [0x8fa8c4, 0x7d97b6, 0xa4bad2], cap: 0xffffff, sky: 0xaed8f2, zen: 0x3478c4, light: noon });
  THEMES.alpha = like('highland_ridge', { ...outdoors, floor: speckled('#7d8a5a', ['#8c9a66', '#6b7748', '#97875e', '#5f6b42'], 2600), wall: concrete, perimeter: blocks(96, 48, '#3c4234', ['#7a8068', '#6c725c', '#888e76'], 3), pillar: concrete, deck: planks(['#8a6840', '#765736', '#96744a']), ramp: planks(['#8a6840', '#765736']),
    special: ends(blueBox, redBox, bags(['#b8a574', '#a8946a', '#c6b484'])), trim: 0x3c4030, glow: 0xffd27a, skyline: 'trees', shades: [0x3f6a34, 0x33582c, 0x4f7c40], sky: 0xbfe0f4, zen: 0x3a80c8, light: noon, fx: ['pollen'] });
  THEMES.big_alpha = like('wasteland', { ...outdoors, special: ends(blueBox, redBox, bags(['#c8a868', '#b8965a', '#d6b87a'])), floor: speckled('#b8935c', ['#c8a46c', '#a5824e', '#d4b47e'], 2600), wall: blocks(64, 32, '#6a5038', ['#a08468', '#94785c', '#ac9074']), pillar: blocks(64, 32, '#6a5038', ['#a08468', '#94785c']), ramp: planks(['#9a7444', '#86623a']), trim: 0x5a4028, glow: 0xffc070, skyline: 'peaks', shades: [0xc08058, 0xa86c48, 0xd49670], sky: 0xf2c89a, zen: 0x4a70b4, light: day(.7, .72, 0xffecd8, 0xa88a68, 1.15, 0xffe0b0), fx: ['dust'] });
  // (the tower's floors each have their colour, so a glance tells which level a fighter is on)
  const level = { 4: plates('#2f8c94', '#17525a', 'rgba(190,255,250,.35)', 64), 8: plates('#8a56b8', '#4c2a6e', 'rgba(240,215,255,.35)', 64), 12: plates('#d0922c', '#7c5212', 'rgba(255,240,200,.4)', 64) };
  THEMES.ascend = like('nexus', { ...adrift, floor: plates('#4a5570', '#28304a', 'rgba(170,210,255,.25)', 64), wall: plates('#6e7c9c', '#3e4a68', 'rgba(220,235,255,.35)'), perimeter: plates('#4c5878', '#28324e', 'rgba(170,210,255,.3)'), pillar: plates('#4c5878', '#28324e', 'rgba(170,210,255,.3)'), deck: plates('#6e7c9c', '#3e4a68', 'rgba(220,235,255,.35)', 64),
    special: (mid, size, top) => (size.y <= .9 && size.x * size.z > 4 && level[Math.round(top)]) || ends(blueBox, redBox, yellowBox)(mid, size, top), trim: 0x18203a, glow: 0x6fe0ff, strip: false, skyline: 'spires', shades: [0x26305a, 0x322a60, 0x1c3a66], sky: 0x3a4684, zen: 0x0c1030, light: day(.82, .82, 0xd4e4ff, 0x7070b0, 1, 0xe6eeff), fx: ['stardust'] });
  THEMES.siege = like('citadel', { ...outdoors, floor: blocks(64, 64, '#5c5046', ['#a89684', '#988674', '#b6a492', '#8e7e6e']), wall: blocks(64, 32, '#4a3e38', ['#b8a48c', '#a8947e', '#c6b49a']), perimeter: blocks(64, 32, '#352c2c', ['#85746a', '#75665e', '#958478']), pillar: blocks(64, 32, '#4a3e38', ['#a8947e', '#98866e']), deck: planks(['#7a5632', '#6a4a2a', '#855f38']), ramp: planks(['#7a5632', '#6a4a2a']),
    special: ends(stoneOf('#26304c', ['#6a86bc', '#5c77ac', '#7a95c8']), stoneOf('#4c2224', ['#bc6660', '#ac5852', '#c87670']), stoneOf('#413f46', ['#8f8a80', '#a19b90'])), banner: [['#1f4ab8', '#ffffff'], ['#a8202a', '#ffd23a']], trim: 0x4a4038, glow: 0xffb050, skyline: 'peaks', shades: [0x8a7a96, 0x766884, 0x9e8ea8], cap: 0xffeede, trees: true, sky: 0xf4c4a0, zen: 0x5668ac, light: day(.68, .72, 0xffe8dc, 0x90786c, 1.18, 0xffd8ac) });

  // The thing each sheet's picture is remembered by. All of it is paint on what is already there, hung well overhead, flat on
  // the ground, or outside the walls: nothing a player could walk into or hide behind.
  const extraMesh = (G, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.userData.mapGlow = m.userData.themeDecor = true; G.add(m); return m; };
  const flatGlow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
  const planet = (d, x, y, z, rad) => {
    const map = cut(512, 256, g => { const r = seeded(97); g.fillStyle = '#1c5fb4'; g.fillRect(0, 0, 512, 256);
      for (const [n, color, w, h] of [[46, '#3f8a46', 46, 30], [30, '#b49a62', 24, 16], [70, 'rgba(255,255,255,.55)', 60, 9]]) { g.fillStyle = color; for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(r() * 512, 28 + r() * 200, 6 + r() * w, 3 + r() * h, r() - .5, 0, 7); g.fill(); } }
      g.fillStyle = '#eef6ff'; g.fillRect(0, 0, 512, 16); g.fillRect(0, 240, 512, 16); });
    extraMesh(d.G, new THREE.SphereGeometry(rad, 28, 18), new THREE.MeshBasicMaterial({ map, fog: false }), x, y, z).rotation.set(.35, 2.2, .2);
    extraMesh(d.G, new THREE.SphereGeometry(rad * 1.07, 28, 18), new THREE.MeshBasicMaterial({ color: 0x6ab4ff, transparent: true, opacity: .2, side: THREE.BackSide, fog: false, depthWrite: false }), x, y, z);
  };
  // glowing hoops hugging a round column or a square block
  const hoops = (d, rad, heights, color) => { for (const y of heights) extraMesh(d.G, new THREE.TorusGeometry(rad, .14, 8, 40), flatGlow(color), 0, y, 0).rotation.x = Math.PI / 2; };
  const belts = (d, half, heights, color) => { for (const y of heights) for (const s of [-1, 1]) { d.lamp(0, y, s * (half + .04), half * 2, .22, .06, color); d.lamp(s * (half + .04), y, 0, .06, .22, half * 2, color); } };
  const pool = (d, x, y, z, w, h, color, opacity = .85) => flat(extraMesh(d.G, new THREE.CircleGeometry(1, 28), flatGlow(color, opacity), x, y, z)).scale.set(w / 2, h / 2, 1);
  const sea = (d, y, color) => extraMesh(d.G, new THREE.PlaneGeometry(1600, 1600), new THREE.MeshPhongMaterial({ color, shininess: 90, specular: 0x88bbcc }), 0, y, 0).rotation.x = -Math.PI / 2;
  const flat = m => { m.rotation.x = -Math.PI / 2; return m; };
  const LANDMARKS = {
    dockyard: d => { d.box(0, 14.6, 7, 4, 2.4, 3, 0xc8382e); d.box(0, 20, 7, .7, 8, .7, 0xc8382e); d.box(-7, 23.6, 7, 28, .8, .8, 0xc8382e); d.box(-19, 19.6, 7, .16, 7.4, .16, 0x222222); d.lamp(0, 24.4, 7, .6, .6, .6, 0xff3a2a);
      sea(d, -1.6, 0x2c6a82); },
    summit: d => { for (const s of [-1, 1]) { d.lamp(-37 * s, 12.5, 66 * s, .8, .8, .8, 0xff3a2a); for (const y of [6, 8.5, 11]) d.box(-37 * s, y, 66 * s, 5, .18, .18, 0xc8382e); }
      const dome = extraMesh(d.G, new THREE.SphereGeometry(13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xdfe8f2, flatShading: true }), d.hx + 22, -1, 0); d.box(d.hx + 22, -8, 0, 24, 14, 24, 0x6a7484); d.box(d.hx + 12, 9, 0, 10, 1.2, 1.2, 0x39414e); },
    ruins: d => { // a waterfall down a cliff behind each end of the temple
      for (const s of [-1, 1]) { const z = s * (d.hz + 17); d.box(0, 9, z + s * 4, 38, 30, 7, 0x6c705a); for (const x of [-15, -8, 9, 16]) d.box(x, 25, z + s * 3, 6, 5 + Math.abs(x) % 4, 6, 0x4c6a34);
        const fall = extraMesh(d.G, new THREE.PlaneGeometry(9, 30), flatGlow(0x8ad4f4, .85), 0, 9, z + s * .35); for (const x of [-3, -.6, 2.2]) d.lamp(x, 9, z + s * .2, .5, 29, .05, 0xe8f8ff); d.lamp(0, -2, z - s * 2, 14, 1.2, 4, 0xd8f0fc); } },
    wasteland: d => { for (const s of [-1, 1]) { const x = 26 * s, z = -6 * s; for (const y of [12, 17, 22]) d.box(x, y, z, 5.4 - y / 6, .22, .22, 0xb0302a); d.box(x, 28, z, .35, 5, .35, 0xd8d8d8); d.lamp(x, 30.8, z, .7, .7, .7, 0xff3a2a); }
      // the great rock arch, far off beyond one side
      for (const s of [-1, 1]) { d.box(d.hx + 26, 10, s * 17, 11, 30, 9, 0xb4643c); d.box(d.hx + 26, 24, s * 12.5, 10, 8, 10, 0xc4744a); } d.box(d.hx + 26, 30, 0, 9, 7, 24, 0xb4643c); d.box(d.hx + 26, 34.5, 3, 7, 3, 12, 0xd0845a); },
    // the reactor stands in a lake of molten metal, far below
    foundry_core: d => { d.sheet(new THREE.MeshBasicMaterial({ map: texture(128, paint.molten, 71), color: 0xd89a84 }), 420, 420, 0, -30, 0, -Math.PI / 2, 0, 24); belts(d, 4.2, [15.4, 17.8, 20.2], 0xff8a1e); belts(d, 3, [23], 0xffc050); },
    // above the clouds
    sky_dockyard: d => { d.sheet(new THREE.MeshBasicMaterial({ color: 0xd6e6f4 }), 1600, 1600, 0, -22, 0, -Math.PI / 2);
      const r = seeded(211), puff = new THREE.MeshPhongMaterial({ color: 0xf4faff, emissive: 0x8298ae, flatShading: true, shininess: 0 });
      for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2 + r() * .2, far = 1.5 + r() * 1.2, w = 9 + r() * 14; extraMesh(d.G, new THREE.IcosahedronGeometry(1, 1), puff, Math.cos(a) * d.hx * far, -20 + r() * 3, Math.sin(a) * d.hz * far).scale.set(w, w * .34, w * .8); } },
    ascend: d => { belts(d, 1.8, [24.4, 26.4, 28.4], 0x6fe0ff); d.lamp(0, 30.3, 0, 2.2, .5, 2.2, 0xff6ad5); },
  };

  const slopes = mesh => { const n = mesh.geometry.attributes.normal; if (!n) return false; const v = new THREE.Vector3(), m = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld); for (let i = 0; i < n.count; i += 3) { const y = Math.abs(v.fromBufferAttribute(n, i).applyMatrix3(m).normalize().y); if (y > .2 && y < .96) return true; } return false; };
  function dressMap(id) {
    const T = THEMES[id], G = MAP_GROUPS[id], bound = MAP_BOUNDS[id];
    if (!T || !G || !bound || G.userData.decorated) return;
    G.userData.decorated = true;
    const made = new Map(), skin = p => { if (!made.has(p)) made.set(p, lit(p, 211 + made.size * 13)); return made.get(p); };
    const hx = bound.halfX, hz = bound.halfZ, box3 = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3(), edges = [], parts = [];
    G.updateMatrixWorld(true);
    G.traverse(m => { if (m.isMesh && !m.userData.themeDecor) parts.push(m); });
    for (const m of parts) {
      if (T.square && !m.visible) continue;                          // (unseen collision pieces: no trim on them)
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (!mat || mat.isMeshBasicMaterial || (mat.transparent && mat.opacity < .95)) continue;                         // lamps, team pads, glass stay
      box3.setFromObject(m); box3.getSize(size); box3.getCenter(mid);
      const flat = Math.min(size.x, size.z), wide = Math.max(size.x, size.z), top = box3.max.y, low = box3.min.y;
      let kind = 'wall';
      if (top <= .16) kind = 'floor';
      else if (size.y < .12 && low > 1.5) kind = 'ceiling';
      else if (slopes(m)) kind = 'ramp';
      else if (size.y <= .35 && top <= .4 && flat <= 1) kind = 'rail';
      else if (size.y >= 3.4 && (Math.abs(mid.x) > hx * .86 || Math.abs(mid.z) > hz * .86)) kind = 'perimeter';
      else if (size.y <= .9 && low > 1.2) kind = flat <= 1.8 && wide >= 16 ? 'beam' : 'deck';
      else if (top <= 2.7 && size.x * size.z < 45) kind = 'cover';
      else if (wide <= 2.4 && size.y >= 2.4) kind = 'pillar';
      if (m.userData.skinAs) kind = m.userData.skinAs;                // (stair steps: small boxes that are not cover)
      let look = T[kind] || { floor: T.floor, ceiling: T.deck, ramp: T.deck, rail: T.deck, perimeter: T.wall, beam: T.deck, deck: T.deck, cover: T.cover, pillar: T.wall, wall: T.wall }[kind];
      if (Array.isArray(look)) look = look[Math.abs(Math.round(mid.x * .37) * 7 + Math.round(mid.z * .29) * 3) % look.length];
      if (T.special) look = T.special(mid, size, top, low) || look;
      worldWrap(m); m.material = skin(look);
      if (kind === 'perimeter' || (kind === 'wall' && size.y >= 3)) edges.push({ kind, x: mid.x, z: mid.z, top, low, sx: size.x, sz: size.z, boxy: m.geometry.attributes.position.count <= 36 && !(T.square && Math.abs(Math.sin(2 * m.rotation.y)) > .02) });
    }

    const { box, lamp, sheet, done } = kit(G), r = seeded(307 + id.length * 31);
    const banners = [].concat(T.banner && Array.isArray(T.banner[0]) ? T.banner : T.banner ? [T.banner] : []).map(([cloth, mark]) => new THREE.MeshLambertMaterial({ transparent: true, map: cut(128, 320, g => { g.fillStyle = cloth; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 270); g.lineTo(64, 318); g.lineTo(0, 270); g.fill(); g.strokeStyle = mark; g.lineWidth = 7; g.stroke(); g.fillStyle = mark; g.beginPath(); g.moveTo(64, 70); g.lineTo(100, 120); g.lineTo(80, 118); g.lineTo(64, 190); g.lineTo(48, 118); g.lineTo(28, 120); g.closePath(); g.fill(); g.fillRect(34, 200, 60, 10); }) }));       // (two of them: the blue end's and the red end's)
    let flags = 0, lamps = 0, caps = 0;
    for (const e of edges) {
      if (!e.boxy) continue;
      const alongX = e.sx >= e.sz, long = alongX ? e.sx : e.sz, thick = alongX ? e.sz : e.sx;
      if (thick > 3.2 || long < 2) continue;
      const nx = alongX ? 0 : -Math.sign(e.x) || 1, nz = alongX ? -Math.sign(e.z) || 1 : 0, face = thick / 2;
      if (caps++ < 500) box(e.x, e.top + .07, e.z, e.sx + .16, .16, e.sz + .16, T.trim);
      if (e.kind !== 'perimeter') continue;
      if (T.crown === 'merlons') for (let s = -long / 2 + .5; s <= long / 2 - .5; s += 1.8) box(e.x + (alongX ? s : 0), e.top + .5, e.z + (alongX ? 0 : s), alongX ? .9 : thick + .1, .7, alongX ? thick + .1 : .9, T.trim);
      if (T.strip) lamp(e.x + nx * (face + .04), 2.9, e.z + nz * (face + .04), alongX ? Math.max(.5, long - .4) : .05, .12, alongX ? .05 : Math.max(.5, long - .4), T.glow);
      if (banners.length && long >= 3 && flags++ % 3 === 0 && flags < 90) sheet(banners[e.z < 0 ? banners.length - 1 : 0], 1.7, Math.min(4.2, e.top - 1), e.x + nx * (face + .05), Math.min(e.top - 2.4, 4.2), e.z + nz * (face + .05), 0, Math.atan2(nx, nz));
      else if (long >= 2.5 && lamps++ % 4 === 1 && lamps < 140) { box(e.x + nx * (face + .12), 3.3, e.z + nz * (face + .12), .3, .5, .3, T.trim); lamp(e.x + nx * (face + .22), 3.2, e.z + nz * (face + .22), .24, .32, .24, T.glow); }
    }

    // the skyline, all of it well outside the walls
    const ring = (n, gap, spread, fn) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * (Math.PI / n), far = gap + r() * spread; fn(Math.cos(a) * (hx + far) * 1.08, Math.sin(a) * (hz + far) * 1.08, i); } };
    const foot = T.foot || 10, big = Math.max(hx, hz) > 40, shade = () => pick(r, T.shades);
    if (T.skyline === 'city') ring(big ? 46 : 30, 14, 26, (x, z) => {
      const w = 5 + r() * 8, h = 9 + r() * (big ? 30 : 16); box(x, (h - foot) / 2, z, w, h + foot, w, shade()); box(x, h + .25, z, w + .4, .5, w + .4, T.trim);
      const k = Math.abs(x) / hx > Math.abs(z) / hz, fx = k ? -Math.sign(x) * (w / 2 + .05) : 0, fz = k ? 0 : -Math.sign(z) * (w / 2 + .05);
      for (let y = 5; y < h - 1; y += 2.6) for (let u = -w / 2 + 1; u < w / 2 - .7; u += 2) if (r() < .42) lamp(x + fx + (k ? 0 : u), y, z + fz + (k ? u : 0), k ? .05 : .9, 1.1, k ? .9 : .05, pick(r, [0xc8a85a, 0x6a90b8, 0xd8c080]));
    });
    const cone = (x, z, rad, h, color, y = -6) => { const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6 + (r() * 3 | 0)), new THREE.MeshPhongMaterial({ color, flatShading: true, shininess: 4 })); m.position.set(x, y + h / 2, z); m.rotation.y = r() * 3; m.userData.mapGlow = true; G.add(m); return m; };
    if (T.skyline === 'peaks') ring(big ? 26 : 20, 36, 34, (x, z) => { const h = 22 + r() * (big ? 40 : 24), rad = h * (.65 + r() * .35); const deep = foot > 10 ? 18 : 0, wider = (h + deep) / h; cone(x, z, rad * wider, h + deep, shade(), -6 - deep); if (T.cap) cone(x, z, rad * .36, h * .36, T.cap, -6 + h * .65); });
    const tree = (x, z, s) => { box(x, s * .8 - 3, z, s * .35, s * 1.6 + 6, s * .35, 0x4a3420); for (let k = 0; k < 3; k++) cone(x, z, s * (1.5 - k * .35), s * 1.7, shade(), s * (1.1 + k * .9)); };
    if (T.skyline === 'trees') ring(big ? 80 : 50, 7, 26, (x, z) => tree(x, z, 2 + r() * 2.4));
    if (T.trees) ring(big ? 34 : 20, 6, 10, (x, z) => tree(x, z, 1.8 + r() * 1.8));
    if (T.skyline === 'junk') { ring(big ? 44 : 28, 9, 20, (x, z) => { let y = -3; for (let k = 0, n = 2 + (r() * 5 | 0); k < n; k++) { const w = 4 + r() * 5, h = 2 + r() * 1.4, turned = r() < .5; box(x + (r() - .5) * 2, y + h / 2, z + (r() - .5) * 2, turned ? w : 2.6, h, turned ? 2.6 : w, shade()); y += h; } });
      ring(5, 30, 8, (x, z) => { const h = 24 + r() * 12; box(x, h / 2 - 4, z, 1.4, h + 8, 1.4, 0xd89a22); box(x + (x > 0 ? -7 : 7), h, z, 18, 1, 1, 0xd89a22); box(x + (x > 0 ? -14 : 14), h - 4, z, .2, 8, .2, 0x2a2a2a); }); }
    if (T.skyline === 'columns') { ring(big ? 52 : 34, 9, 4, (x, z, i) => { const h = i % 7 === 3 ? 7 + r() * 5 : 17 + r() * 3; box(x, h / 2 - 4, z, 2.2, h + 8, 2.2, shade()); box(x, h + .4, z, 3.2, .8, 3.2, T.trim); box(x, .6, z, 3, 1.2, 3, T.trim); if (i % 3 === 0 && h > 12) box(x, h + 1.8, z, 7, 1.8, 2.6, shade()); }); ring(16, 42, 22, (x, z) => cone(x, z, 22 + r() * 14, 16 + r() * 16, shade())); }
    if (T.skyline === 'spires') ring(big ? 40 : 24, 14, 30, (x, z) => { const h = 14 + r() * 34, w = 2.5 + r() * 4, deep = Math.max(12, foot); box(x, (h - deep) / 2, z, w, h + deep, w, shade()); box(x, h + 3, z, w * .35, 6, w * .35, shade()); lamp(x, h + 6.2, z, w * .4, .5, w * .4, T.glow); for (let y = 6; y < h; y += 7) lamp(x, y, z, w + .12, .18, w + .12, pick(r, [0x2a8ab8, 0x6a4ab8, 0x2a6a8a])); });
    if (LANDMARKS[id]) LANDMARKS[id]({ G, box, lamp, sheet, hx, hz });
    done();

    G._skyColor = T.sky; G.userData.relight = () => { const L = T.light; mapAmbient.intensity = L.amb; mapSkyFill.intensity = L.sky; mapSkyFill.color.setHex(L.skyCol); mapSkyFill.groundColor.setHex(L.ground); sun.intensity = L.sun; sun.color.setHex(L.sunCol); };
    const span = Math.max(hx, hz);
    _ap(id, { fog: [Math.max(45, span * 1.3), Math.max(170, span * 4)], zen: T.zen, gusty: .1, fx: T.fx || [], snd: T.snd || {} });
  }

  for (const id in THEMES) dressMapWith(id, () => dressMap(id));
})();
