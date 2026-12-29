// 🎼 WHAT EVERY SOUND IS MADE OF: which recording a gun plays, the recipes of the made-up sounds, and how loud each one is meant to be.
// sound.js makes them and plays them; this file is tables.
//
// A recipe is a function of a pen `s`. Times are seconds from the start of the sound, levels are against each other (how loud the whole
// comes out is the table's `db`, see sound.js):
//   s.tone(at, secs, fromHz, toHz, level, wave)                       one note, sliding
//   s.noise(at, secs, level, filter, hz, q, attack, shape)            filtered noise. shape 0: full from the first moment, a real strike
//   s.sweep(at, secs, level, filter, fromHz, toHz, q, shape)          the same with the filter sliding: gas expanding, something flying past
//   s.wash(at, secs, level, tone)                                     plain noise dying away, brighter with `tone`
//   s.clack(at, level, hz, ring)                                      a piece of metal set down
//   s.blast(at, kind, level) · s.action(at, name, level) · s.sfx(at, name, level)      a whole BLASTS, GUN_ACTIONS or OBJECT_SFX inside this one

// ── the four things sound is made of ────────────────────────────────────────
function noiseThrough(ctx, start, dur, out, volume, { type, from, to = from, q, attack = 0, bright = 1, shape = 0 }) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur)), buffer = ctx.createBuffer(1, len, ctx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * bright * (shape === 1 ? 1 - i / len : shape ? Math.pow(1 - i / len, shape) : 1);
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), loud = Math.max(.001, volume);
  src.buffer = buffer;
  filter.type = type; filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  if (to !== from) filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + dur);
  gain.gain.setValueAtTime(attack ? .001 : loud, start);
  if (attack) gain.gain.linearRampToValueAtTime(loud, start + attack);
  gain.gain.exponentialRampToValueAtTime(.001, start + dur);
  src.connect(filter).connect(gain).connect(out);
  src.start(start); src.stop(start + dur + .02);
}
const playFilteredNoise = (ctx, start, dur, out, volume, type, hz, q = .7, attack = .001, shape = 1.8) => noiseThrough(ctx, start, dur, out, volume, { type, from: hz, q, attack, shape });
const playSweptNoise = (ctx, start, dur, out, volume, type, from, to, q = .8, shape = 1.4) => noiseThrough(ctx, start, dur, out, volume, { type, from, to, q, shape });
const playNoise = (ctx, start, dur, out, volume, tone = .5) => noiseThrough(ctx, start, dur, out, volume, { type: 'bandpass', from: 900 + tone * 2200, q: .7, bright: tone, shape: 1 });
function playTone(ctx, start, dur, out, from, to, volume, wave = 'square') {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur);
  gain.gain.setValueAtTime(Math.max(.001, volume), start);
  gain.gain.exponentialRampToValueAtTime(.001, start + dur);
  osc.connect(gain).connect(out);
  osc.start(start); osc.stop(start + dur + .02);
}
// A recipe becomes a list of layers, so its length is known before anything is made (and a check can read it without a sound card).
function sketchSound(make, { v = 1 } = {}) {
  const layers = [];
  let t0 = 0, loud = v, secs = 0;
  const lay = (draw, at, dur, ...rest) => { const start = Math.max(0, t0 + at); layers.push([draw, start, dur, rest]); secs = Math.max(secs, start + dur); };
  const inside = (at, level, fill) => { const was = [t0, loud]; t0 += at; loud *= level; fill(s); [t0, loud] = was; };
  const s = {
    tone: (at, dur, from, to, level, wave) => lay(playTone, at, dur, from, to, level * loud, wave),
    noise: (at, dur, level, ...rest) => lay(playFilteredNoise, at, dur, level * loud, ...rest),
    sweep: (at, dur, level, ...rest) => lay(playSweptNoise, at, dur, level * loud, ...rest),
    wash: (at, dur, level, tone) => lay(playNoise, at, dur, level * loud, tone),
    // Wide, and then it stops: a noisy edge, the mass behind it, a short mid body that is cut off, and the part seating a moment later.
    // Narrow filters that ring sound like dripping water, not like steel.
    clack(at, level, hz, ring = .055) {
      s.noise(at, .006, level * .85, 'bandpass', hz * 2.4, .8, .0002, 0);
      s.noise(at, .03, level, 'lowpass', hz * .72, .9, .0004, 1.9);
      s.noise(at, ring * .4, level * .55, 'bandpass', hz, 2.6, .0004, 2.4);
      s.noise(at + .012, .018, level * .48, 'lowpass', hz * .58, 1, .0004, 2.2);
    },
    blast: (at, kind, level = 1, dry = false) => inside(at, level, () => blastLayers(s, BLASTS[kind] || BLASTS.rifle, dry)),
    action: (at, name, level = 1) => inside(at, level, () => actionLayers(s, name)),
    sfx: (at, name, level = 1) => inside(at, level, OBJECT_SFX[name] || OBJECT_SFX.click),
  };
  make(s);
  return { layers, secs };
}
function drawLayers(ctx, start, out, layers) { for (const [draw, at, dur, rest] of layers) draw(ctx, start + at, dur, out, ...rest); }
function metalClack(ctx, at, out, level, hz, ring) { drawLayers(ctx, at, out, sketchSound(s => s.clack(0, level, hz, ring)).layers); }

// ── a gunshot ───────────────────────────────────────────────────────────────
// A bang is five things at once:
//   crack  a few milliseconds of wide noise, at full level at once: the B     [level, hz, secs]
//   gas    the blast, wide open and collapsing                                [level, from, to, secs]
//   body   the part with a pitch: the A                                       [level, secs, hz, q]
//   punch  a tone falling fast, felt more than heard                          [level, secs, from, to]
//   tail   the report rolling away; without it a shot stops dead              [level, secs, hz]
//   chest  a low note under it   ·   steel  the receiver ringing, on the fast metal guns
const BLASTS = {
  rifle:            { crack: [1.4, 3400, .005],  gas: [1.05, 6608, 519, .057], body: [.75, .034, 1180, .6],  punch: [.48, .052, 270, 80], tail: [.32, .4, 780],  chest: [.28] },
  boom:             { crack: [1.15, 2700, .008], gas: [1.25, 5192, 378, .11],  body: [.88, .055, 700, .6],   punch: [.72, .082, 230, 67], tail: [.32, .44, 620] },
  crack:            { crack: [1.5, 3500, .005],  gas: [1.05, 7080, 555, .062], body: [.78, .038, 1120, .7],  punch: [.5, .056, 276, 83],  tail: [.34, .52, 760], chest: [.3] },
  pistol:           { crack: [1.28, 3200, .005], gas: [.95, 6372, 637, .047],  body: [.76, .032, 1300, .7],  punch: [.44, .044, 264, 85], tail: [.26, .3, 880],  chest: [.2] },
  auto_blast:       { crack: [1.32, 3100, .004], gas: [1, 6490, 590, .042],    body: [.72, .028, 1220, .5],  punch: [.4, .04, 259, 80],   tail: [.21, .24, 800], chest: [.27] },
  auto_blast_heavy: { crack: [1.28, 2750, .006], gas: [1.1, 5546, 448, .068],  body: [.76, .038, 960, .55],  punch: [.58, .06, 239, 71],  tail: [.28, .36, 600], chest: [.34] },
  heavy:            { crack: [1.24, 2550, .007], gas: [1.15, 4956, 401, .078], body: [.8, .046, 880, .65],   punch: [.62, .07, 244, 71],  tail: [.32, .42, 580] },
  thump:            { crack: [.7, 2300, .006],   gas: [1, 4248, 354, .1],      body: [.55, .08, 820, .7, 'lowpass'], punch: [.4, .095, 207, 60], tail: [.28, .45, 460] },
  // the metal ones: higher, shorter, a ring of steel (the faster the gun, the shorter it has to be)
  ak_metal:         { crack: [1.45, 4700, .0045], gas: [.95, 8600, 900, .04],  body: [.7, .026, 1900, .6],   punch: [.36, .034, 380, 140], tail: [.2, .2, 1100],  chest: [.14, .05, 120, 85],  steel: [[.3, .03, 2650, 7], [.2, .022, 4300, 9]] },
  smg_metal:        { crack: [1.4, 5200, .0035],  gas: [.8, 9200, 1100, .03],  body: [.62, .02, 2100, .6],   punch: [.3, .026, 430, 170],  tail: [.15, .14, 1300], chest: [.1, .04, 130, 95],   steel: [[.26, .022, 3000, 8], [.16, .016, 4800, 10]] },
  p90_metal:        { crack: [1.35, 6200, .003],  gas: [.7, 9800, 1400, .024], body: [.58, .016, 2600, .6],  punch: [.26, .02, 520, 220],  tail: [.11, .11, 1500], chest: [.07, .03, 140, 100],  steel: [[.24, .018, 3600, 9], [.14, .012, 5600, 11]] },
};
function blastLayers(s, B, dry) {
  s.noise(0, B.crack[2], B.crack[0], 'bandpass', B.crack[1], .45, .0002, 0);
  s.sweep(0, B.gas[3], B.gas[0], 'lowpass', B.gas[1], B.gas[2], .9, 1.3);
  s.noise(0, B.body[1], B.body[0], B.body[4] || 'bandpass', B.body[2], B.body[3]);
  s.tone(0, B.punch[1], B.punch[2], B.punch[3], B.punch[0], 'triangle');
  if (B.chest) { const [level, secs = .075, from = 150, to = 92] = B.chest; s.tone(0, secs, from, to, level, 'sine'); }
  for (const [level, secs, hz, q] of B.steel || []) s.noise(.0025, secs, level, 'bandpass', hz, q, .001, 2.2);
  if (!dry) s.noise(.012, B.tail[1], B.tail[0], 'lowpass', B.tail[2], .5, .004, 1.1);
}
// The gun working. It starts with the shot, while the muzzle still flashes: [when, level, pitch, ring] per piece of steel,
// `links` a chain running through [level, how many], `brass` the case landing [when, level]. `level` is the whole of it against the bang.
const GUN_ACTIONS = {
  shotgun:   { level: 2.9, steel: [[.006, 1, 520, .085], [.052, .52, 900, .045], [.1, .95, 420, .095]], brass: [.1, .22] },
  bolt:      { level: 2.9, steel: [[.008, .95, 760, .08], [.058, .48, 1200, .04], [.118, .9, 560, .09]], brass: [.09, .24] },
  revolver:  { level: 2.9, steel: [[.005, .85, 900, .05], [.03, .55, 640, .04]] },
  ak_rifle:  { level: 2.9, steel: [[.003, .62, 1250, .04], [.024, .72, 880, .05]], links: [.24, 3], brass: [.03, .2] },
  smg_metal: { level: 2.9, steel: [[.002, .5, 1350, .03], [.016, .55, 980, .036]], links: [.16, 2], brass: [.03, .14] },
  p90_metal: { level: 2.9, steel: [[.002, .45, 1500, .028]], links: [.14, 2], brass: [.03, .12] },
  slide:     { level: 2.9, steel: [[.004, .9, 980, .048], [.03, 1.05, 680, .062]], links: [.2, 2], brass: [.04, .26] },
  rifle:     { level: 2.9, steel: [[.003, .85, 870, .044], [.03, 1, 600, .06]], links: [.34, 4], brass: [.03, .24] },
  // quieter and rounder on purpose: Andy likes these best as they are
  water_belt:  { level: .4, water: .04 },
  water_rifle: { level: .4, water: .052 },
};
function actionLayers(s, name) {
  if (!name) return;
  const A = GUN_ACTIONS[name] || GUN_ACTIONS.rifle, V = A.level;
  for (const [at, level, hz, ring] of A.steel || []) s.clack(at, V * level, hz, ring);
  if (A.links) {
    const [level, links] = A.links;
    s.tone(.002, .055, 98, 50, V * level * .6, 'sine');
    for (let i = 0; i < links; i++) {
      const at = .011 + i * .0105 + Math.random() * .0015, hz = 2200 + i * 430 + Math.random() * 220;
      s.noise(at, .0075, V * level * (.85 - i * .1), 'bandpass', hz, 3, .0002, 0);
      s.noise(at + .0008, .014, V * level * .32, 'bandpass', hz * .5, 2, .0003, 1.8);
    }
  }
  if (A.brass) {                                             // three dry ticks, each quieter and sooner than the one before
    const [after, level] = A.brass, hz = 2300 + Math.random() * 900;
    let at = after + .3 + Math.random() * .2, gap = .07 + Math.random() * .03, v = V * level;
    s.noise(at, .022, v * .5, 'lowpass', 800, .9, .0004, 2);
    for (let i = 0; i < 3; i++, at += gap, gap *= .55, v *= .5) {
      s.noise(at, .006, v * .9, 'highpass', 1800, .7, .0002, 0);
      s.noise(at, .016, v * .7, 'bandpass', hz * (1 + i * .07), 2, .0003, 2.2);
    }
  }
  if (A.water) {
    s.tone(.006, .07, 155, 190, V * .75, 'triangle');
    s.noise(A.water, .026, V, 'bandpass', 980, .75);
    s.noise(A.water + .03, .018, V * .52, 'bandpass', 1450, .55);
    s.noise(.004, .006, V * .3, 'bandpass', 3400, 4, .0002, .6);
  }
}
// The report of a big rifle coming back off whatever is out there: later, darker, fainter each time. [after, level, pitch]
const FAR_ECHOES = [[.3, .055, 1500], [.62, .037, 980], [1.05, .026, 680], [1.6, .018, 480], [2.25, .012, 350], [3.05, .008, 260]];

// Whole shots that are no gunshot. d: seconds, f1 -> f2: pitch, p: the row of the table (GUN_VOICES, or a skin's `sound`)
const SHOT_RECIPES = {
  firework: (s, { f1, f2 }) => {
    s.tone(0, .1, f1, f2, 1, 'sine');
    s.tone(.055, .2, 620, 1080, .22, 'triangle');
    s.wash(.09, .13, .42, .9);
  },
  arc: (s, { d, f1, f2 }) => {
    s.noise(0, .022, .9, 'highpass', 2400, .4);
    s.tone(0, d, f1, f2, 1, 'sawtooth');
    s.wash(0, d, .55, 1);
  },
  freeze: (s, { d, f1, f2 }) => {
    s.wash(0, d, 1, .52);
    s.tone(.035, .08, f1, f2, .36, 'triangle');
  },
  flamethrower: (s, { d, f1, f2 }) => {
    s.wash(0, d, 1, .22);
    s.tone(0, d * .8, f1, f2, .2, 'sawtooth');
  },
  flame: (s, { d, f1, f2 }) => {
    s.wash(0, d, 1, .25);
    s.tone(0, d * .7, f1, f2, .25, 'sawtooth');
  },
  energy: (s, { d, f1, f2 }) => {
    s.noise(0, .018, .7, 'highpass', 2800, .5);
    s.tone(0, d, f1, f2, 1, 'sawtooth');
    s.tone(.01, d * .65, f1 * 1.7, f2 * 1.2, .3, 'sine');
  },
  twang: (s, { d, f1, f2 }) => {
    s.tone(0, d, f1, f2, 1, 'triangle');
    s.wash(.015, .08, .25, .3);
  },
  pop: (s, { d, f1, f2 }) => {
    s.tone(0, d, f1, f2, 1, 'triangle');
    s.wash(0, d * .55, .18, .35);
  },
  pfft: (s, { d, f1 }) => {   // a suppressed gun: the gas, then the slide
    s.noise(0, d, 1, 'lowpass', f1, .7, .0005, 1.6);
    s.clack(.004, .8, 700, .03);
  },
  flick: (s, { d, f1, f2 }) => {   // a bill snapped off a stack: a dry paper crack, a quick riffle of flutter, a swish of air. No tone in it at all.
    s.noise(0, .01, .95, 'highpass', 3600, .6, .0002, 1.4);
    for (let i = 0; i < 4; i++)
      s.noise(.01 + i * .013, .016, .55 - i * .1, 'bandpass', f1 + Math.random() * f2, 1.8, .0003, 1.6);
    s.sweep(.004, d * .8, .45, 'highpass', 2800, 6200, .8);
  },
  swish: (s, { d, f1, f2 }) => s.sweep(0, d, 1, 'bandpass', f1, f2, 1),   // air past something long
  zip: (s, { d, f1, f2 }) => s.sweep(0, d, 1, 'highpass', f1, f2, .8),   // tape off a roll, a label out of a slot
  type: (s, { d, f1, f2, p }) => {   // a typewriter key; the sniper rings the carriage bell
    s.clack(0, 1, f1, .022);
    s.noise(0, .005, .8, 'highpass', 4400, .6, .0002, 1.4);
    if (p.n) for (let i = 1; i < p.n; i++) s.clack(i * .018, .7, f1 * (1 + i * .08), .018);
    if (p.bell) s.tone(.02, .6, 2400, 2390, .35, 'sine');
  },
  splash: (s, { d, f1, f2 }) => {
    s.noise(0, d, 1, 'bandpass', f1 * 3, .7, .002, 1.2);
    s.noise(.02, d * 1.5, .4, 'highpass', 3000, .5, .01, 1.2);
  },
  melon: (s, { d, f1, f2 }) => {   // something round and heavy leaves something hollow and wet
    s.tone(0, d * .7, f1, f2, .9, 'sine'); s.noise(0, .012, .9, 'bandpass', 1300, .8, .0003, .8); s.noise(.002, d * .55, .9, 'lowpass', 620, .9, .001, 1.3);
    s.sweep(.02, d * 1.1, .5, 'bandpass', 2400, 800, .9, 1.4);
  },
  anti: (s, { d, f1, f2, p }) => {   // the air goes in, for a blink, and then all of it comes out at once: harder and shorter than powder
    for (let i = 0; i < 4; i++) s.noise(i * .009, .017, .14 + .15 * i, 'bandpass', 900 * 1.6 ** i, .9, .013, 0);
    s.noise(.037, .005, 1.5, 'highpass', 2600, .6, .0001, 0); s.noise(.038, .05, 1.2, 'bandpass', 1500, .6, .0003, 1.8); s.sweep(.038, .24, 1.25, 'lowpass', 7200, 240, .7, 1.5); s.tone(.038, d, f1, f2, .95, 'sine');
    s.noise(.06, .55, .3, 'lowpass', 300, .8, .01, 1.5); if (p.action) s.action(.1, p.action, 1);
  },
  chip: (s, { d, f1, f2 }) => {   // 8-bit: a square wave falling off a cliff, and a burst of noise
    s.tone(0, d, f1, f2, 1, 'square');
    s.wash(0, d * .4, .3, .9);
  },
  hellfire: (s, { d, f1, f2, p }) => {   // an FFA Legend: the gun's own report, and fire roaring out behind it
    s.blast(0, p.base || 'rifle', 1);
    if (p.action) s.action(0, p.action, 1);
    s.noise(0, d * 2.2, .4, 'lowpass', 520, .8, .004, 1.1);
    for (let i = 0; i < 4; i++)
      s.noise(.02 + i * .03 + Math.random() * .02, .012, .25, 'highpass', 2600 + Math.random() * 2000, .8, .0003, 1.5);
  },
  holo: (s, { d, f1, f2 }) => {   // a hologram firing: the report, thinned, and a digital chirp
    s.blast(0, 'auto_blast', .7);
    s.tone(0, d, f1, f2, .35, 'square');
  },
  glitch: s => {   // one shot, stuttered three times, and a burst of digital noise
    for (let i = 0; i < 3; i++) s.blast(i * .018, 'pistol', 1 - i * .3);
    s.noise(.01, .05, .3, 'highpass', 5000, .5, .0003, 1.4);
    s.tone(0, .04, 1200, 3200, .2, 'square');
  },
  laser: (s, { d, f1, f2 }) => {   // neon: a falling zap and a bright blip
    s.tone(0, d, f1, f2, 1, 'sawtooth');
    s.tone(0, .03, f1 * 2, f1 * 2, .3, 'square');
  },
  cosmic: (s, { d, f1, f2 }) => {   // stars: a falling arpeggio over a low swell
    [1, .8, .66, .5].forEach((r, i) => s.tone(i * .035, d, f1 * r, f1 * r, 1 - i * .18, 'sine'));
    s.tone(0, d * 1.5, f2, f2 * .7, .4, 'sine');
  },
  glazeshot: (s, { d, f1, f2, p }) => {   // a donut gun: the real gun's report, then the steel ringing on after it
    s.blast(0, p.base || 'rifle', 1);
    if (p.action) s.action(0, p.action, 1);
    s.clack(.003, .6, f1, .06);
    s.tone(.004, d * 1.8, f2, f2 * .996, .16, 'sine');            // the ring
    s.tone(.004, d * 1.1, f2 * 2.76, f2 * 2.72, .07, 'sine');      // its inharmonic partial: a bell, not a whistle
  },
};
SHOT_RECIPES.throw = SHOT_RECIPES.pop;
function shotRecipe(s, p, { dry, indoor, violence }) {
  // the pressure snap in front of everything, short, so that a fast gun gets bite and not mush
  const bite = Math.max(.75, Math.min(2.2, violence));
  s.noise(0, .004, .42 * bite, 'bandpass', 4200, .38, .0001, 0);
  s.sweep(0, .026, .28 * bite, 'lowpass', 7800, 420, .85, 1.05);
  s.tone(.001, .03, 92, 42, .18 * bite, 'triangle');
  const special = SHOT_RECIPES[p.kind];
  if (special) special(s, { d: p.dur || .1, f1: p.f1 || 800, f2: p.f2 || p.f1 || 800, p });
  else { s.blast(0, p.kind, 1, dry); s.action(0, p.action || (BLASTS[p.kind] ? '' : 'rifle')); }
  if (p.tail && !dry) {
    const far = p.tail * (indoor ? .35 : 1);                 // indoors there is nowhere for it to go
    for (const [after, level, hz] of FAR_ECHOES) s.noise(after * (.7 + far * .5), .34 + after * .42, level * far, 'lowpass', hz, .6, .02, 1);
  }
}

// ── which gun has which voice ───────────────────────────────────────────────
// `vol` is how hard the recipe is driven (more: dirtier), not how loud it is heard. A gun with a recording (WEAPON_SAMPLES) uses its row only
// for its kind, and until the recording has come.
const voiced = (kind, vol, dur, f1, f2, action, tail) => ({ kind, vol, dur, f1, f2, ...(action && { action }), ...(tail !== undefined && { tail }) });
const GUN_VOICES = {
  ak20: voiced('ak_metal', .24, .075, 260, 90, 'ak_rifle'),
  p90: voiced('p90_metal', .2, .06, 760, 240, 'p90_metal'),
  p90_spec: voiced('p90_metal', .2, .06, 760, 240, 'p90_metal'),
  mosquito: voiced('p90_metal', .13, .05, 700, 230),
  gunslinger: voiced('pistol', .34, .12, 540, 120, 'revolver'),
  akimbo: voiced('pistol', .3, .1, 620, 170),
  twin_burst: voiced('pistol', .4, .12, 430, 110),
  ironclad: voiced('pistol', .46, .15, 420, 90, 'revolver'),
  afterimage: voiced('pistol', .34, .09, 620, 180),
  omega_pistol: voiced('crack', .5, .22, 110, 35, 'single'),
  longbow: voiced('crack', .82, .2, 560, 70, 'bolt', 1.35),          // a heavy sniper, whatever its name has in it
  amr: voiced('crack', .66, .18, 680, 95, 'bolt', 1.35),
  air_rifle: voiced('crack', .66, .18, 680, 95, 'bolt', 0),
  warden: voiced('auto_blast_heavy', .29, .1, 240, 85, 'water_belt', .3),
  spectre: voiced('pfft', .2, .06, 820, 280),
  phantom: voiced('pfft', .24, .07, 900, 300),
  // launchers
  javelin_launcher: voiced('thump', .46, .3, 100, 40, 'single'),
  potato_cannon: voiced('thump', .36, .18, 140, 60, 'single'),
  shockwave_launcher: voiced('thump', .46, .3, 80, 30, 'single'),
  seismic_hammer: voiced('thump', .5, .34, 55, 22, 'single'),
  mortar_rifle: voiced('thump', .44, .28, 120, 48, 'single'),
  grenade_launcher: voiced('thump', .44, .28, 120, 48, 'single'),
  nebula_mortar: voiced('thump', .48, .32, 90, 32, 'single'),
  firework_launcher: voiced('firework', .36, .26, 130, 55),
  // lightning, ice, fire
  arc_torrent: voiced('arc', .26, .11, 980, 320),
  arc_rifle: voiced('arc', .3, .13, 1240, 380),
  volt_arc: voiced('arc', .2, .12, 1500, 720),
  taser: voiced('arc', .22, .2, 880, 1180),
  storm_core: voiced('arc', .34, .16, 1080, 540),
  freeze_gun: voiced('freeze', .24, .16, 680, 420),
  frost_blaster: voiced('freeze', .24, .16, 680, 420),
  abs_zero: voiced('freeze', .28, .18, 980, 380),
  hellfire: voiced('flamethrower', .42, .17, 72, 40),
  flamethrower: voiced('flamethrower', .24, .18, 95, 58),
  foam_cannon: voiced('flame', .2, .14, 160, 90),
  // energy
  plasma_carbine: voiced('energy', .3, .14, 880, 540),
  energy_rifle: voiced('energy', .34, .22, 760, 260),
  riftmaker: voiced('energy', .32, .14, 260, 880),
  resonator: voiced('energy', .42, .28, 190, 85),
  corkscrew: voiced('energy', .3, .13, 420, 1040),
  gravity_cannon: voiced('energy', .4, .3, 420, 130),
  railgun: voiced('energy', .42, .32, 1620, 120),
  coilgun: voiced('energy', .36, .24, 1320, 160),
  cycler: voiced('energy', .26, .1, 1080, 520),
  glassmaker: voiced('energy', .3, .16, 1480, 680),
  event_horizon: voiced('energy', .32, .18, 380, 120),
  solar_lance: voiced('energy', .36, .22, 1480, 880),
  quantum_repeater: voiced('energy', .28, .1, 920, 1320),
  magnetar: voiced('energy', .4, .26, 580, 120),
  prism_engine: voiced('energy', .28, .14, 1380, 980),
  void_harvester: voiced('energy', .44, .3, 280, 60),
  pulse_needle: voiced('energy', .22, .08, 1880, 780),
  // thrown, spat, slung
  thorncaster: voiced('pop', .3, .08, 960, 300),
  paintball: voiced('pop', .32, .11, 480, 160),
  sticker_blaster: voiced('pop', .26, .1, 680, 240),
  slingshot: voiced('twang', .34, .18, 420, 130),
  boomerang: voiced('twang', .2, .16, 380, 180),
  throwing_axes: voiced('throw', .23, .12, 780, 260),
  throwing_knives: voiced('throw', .23, .12, 780, 260),
  spear_throw: voiced('throw', .23, .12, 780, 260),
};
// A gun without a row: by what is in its name, or in its type. The first that fits.
const VOICE_RULES = [
  [/bow|harpoon/, null, voiced('twang', .34, .18, 420, 130)],
  [/rail|coil|laser/, null, voiced('energy', .32, .2, 920, 170)],
  [/freeze|cryo/, null, voiced('energy', .26, .22, 740, 260)],
  [/flame|firework/, null, voiced('flame', .22, .16, 120, 70)],
  [/grenade|rocket|flare/, null, voiced('thump', .42, .28, 110, 45, 'single')],
  [/paint/, null, voiced('pop', .28, .13, 520, 190)],
  [/knife|throwing/, null, voiced('throw', .23, .12, 780, 260)],
  [/shotgun|sg8|shorty|sawed|spas|^boomstick$/, /shotgun/, voiced('boom', .56, .22, 150, 55, 'shotgun', .55)],
  [/srx|lever|^m1_garand$|^duelist_pistol$/, /sniper|marksman/, voiced('crack', .66, .18, 680, 95, 'bolt', 1)],
  [/vector|mp40|^(machine_pistol|tempest|hkmp7|smart_smg)$/, /smg/, voiced('smg_metal', .2, .06, 430, 160, 'smg_metal')],
  [/minigun|rpd|^(gau19|m134)$/, /lmg|heavy/, voiced('auto_blast_heavy', .3, .11, 230, 80, 'water_belt', .3)],
  [/revolver/, null, voiced('pistol', .34, .12, 540, 120, 'revolver')],
  [/pistol|hand_cannon|^(mauser|nail_gun)$/, /secondary/, voiced('pistol', .34, .12, 540, 120, 'slide')],
];
const PLAIN_AUTO = voiced('auto_blast', .23, .08, 145, 52, 'water_rifle'), PLAIN_RIFLE = voiced('rifle', .38, .1, 145, 52, 'rifle');
function weaponAudioProfile(id, baseWeapon) {
  const w = baseWeapon || WEAPONS.find(x => x.id === id) || {}, name = String(id || w.id || '').toLowerCase(), type = (w.type || '').toLowerCase();
  if (GUN_VOICES[name]) return GUN_VOICES[name];
  const rule = VOICE_RULES.find(([inName, inType]) => inName.test(name) || inType?.test(type));
  return rule ? rule[2] : w.auto ? PLAIN_AUTO : PLAIN_RIFLE;
}
// 🎚️ How loud your own shot is, by kind (dB, see sound.js; somebody else's is 3 less, and falls with distance; a fast gun is less per shot).
const SHOT_DB = { boom: -16.5, crack: -16.5, thump: -17, firework: -18, pistol: -19, rifle: -18.5, auto_blast: -19.5, auto_blast_heavy: -19, ak_metal: -19, smg_metal: -20, p90_metal: -20.5,
  energy: -19.5, arc: -21, freeze: -24, flame: -24, flamethrower: -23, twang: -22, pop: -23, throw: -25, pfft: -28, other: -20 };
const GUN_BUS_KINDS = new Set(Object.keys(BLASTS).filter(kind => kind !== 'heavy' && kind !== 'thump'));   // (mastered like a recorded shot, see `cooked`)
// The kinds that are a real gun's report: a skin with one of these is only another real gun, and plays the gun's recording.
const REAL_GUN_VOICES = new Set(['auto_blast', 'auto_blast_heavy', 'rifle', 'crack', 'heavy', 'boom', 'thump', 'pistol']);
const THROWN_SOUND_IDS = new Set(['throwing_knives', 'throwing_axes', 'boomerang', 'cream_pie']);          // their "shot" is the throw
const DRY_WEAPONS = new Set(['air_rifle']);                  // no echo at all, for anybody: a puff of air in a barrel carries across no valley
const ONE_SHOT_AT_A_TIME = new Set(['mmg']);                 // each new shot cuts off the one before it (per shooter): only the last of a burst rings out
const BURST_CLIP_S = { burst: .6 };                          // this recording has the whole burst in it: seconds it sounds

// ── 🎙️ the recordings ──────────────────────────────────────────────────────
// Andy's clips (most of them ElevenLabs). Where each one is played is in the tables below. tools/embed-sounds.js and tools/make-sound-organizer.js
// read these four tables too. A row: `from` and `len` seconds cut the useful part out of the file (`from` skips the quiet before the bang), `fade` rounds
// the cut off, `rate` is the speed it plays at, a range. How loud it is played is not here: SHOT_DB and EVENT_SOUNDS say it, the clip is measured.
const SAMPLE_FILES = {
  itemThrow: 'sounds/item-throw.mp3',            // "A single short, punchy..." #3 (ElevenLabs): anything you throw
  elimination: 'sounds/elimination-first.mp3',
  bodyshot:  'sounds/bodyshot-first.mp3',
  headshot:  'sounds/headshot-ding.mp3',    // a short bright ding (ElevenLabs), played as it was recorded, as the headshot sound; the 2.6 s of silence after it is cut off
  stealth: 'sounds/stealth-shot.mp3',
  vector:    'sounds/vector-shot.mp3',      // a sharp crack, over in a third of a second
  thump:     'sounds/thump-shot.mp3',       // a big dull thud, nearly all low end: a large-bore pistol
  ring:      'sounds/ring-shot.mp3',        // a heavy mid-range shot that rings out for a second and a half: a rifle in open ground
  cryo:      'sounds/cryo-shot.mp3',        // a short, bright futuristic shot ("A single futuristic ...", ElevenLabs): Cyroclasm, and the Freeze Ray lower
  radPulse:  'sounds/rad-pulse.mp3',        // another take of the same prompt ("A single futuristic... #1"), half a second, loud from the first frame: the Rad Pulse
  thornCast: 'sounds/thorncaster.mp3',      // two seconds of something organic firing ("A single fantasy bio... #1", ElevenLabs): the Thorncaster, which only plays the first third
  gunslinger: 'sounds/gunslinger.mp3',     // "Exactly one stylized... #2" (ElevenLabs), three seconds with a long ring: the Gunslinger
  twinBurst:  'sounds/twin-burst.mp3',     // "Exactly ONE futuristic..." (ElevenLabs), one shot: the Twin Burst plays it once for each of its two bullets
  retroRail:      'sounds/retro-rail.mp3',      // three takes of "A single retro-futur..." (ElevenLabs): the Railgun,
  retroEnergy:    'sounds/retro-energy.mp3',    // the Energy Rifle,
  retroContinuum: 'sounds/retro-continuum.mp3', // and the Continuum
  harpoon:    'sounds/harpoon-shot.wav',    // "Exactly one stylized... #2" (ElevenLabs, sent as a WAV: kept here as the first second, mono 32 kHz): the Harpoon Gun
  mmg:        'sounds/mmg-shot.mp3',        // "Exactly ONE isolated... #1" (ElevenLabs), half a second: the MMG
  cryoFreeze: 'sounds/cryo-freeze.mp3',     // a two-second freezing hiss ("A futuristic cryogen...", ElevenLabs): Cryo Dump
  blast:     'sounds/rocket-blast.mp3',     // a roar that holds full level for the first second and dies away over four: something launched
  lightning: 'sounds/lightning-bolt.mp3',   // a crackle that builds, a crack, then the thunder
  isolated:  'sounds/isolated-shot.mp3',    // one thick low boom, loud for 0.4 s and then gone (a faint click at 1 s that is not played). Its file name is cut off ("A single, isolated s..."): judged from the sound to be a shotgun, so it is on the shotguns
  heavy:     'sounds/heavy-shot.mp3',       // a thick mid-heavy bang with its echo behind it, then a hiss of room that is not played. File name "A single heavy shot...": judged to be a big rifle, so it is on the lever and the garand
  rocket:    'sounds/rpg-rocket.mp3',       // a deep roar, 95% of it below 250 Hz, holding for four seconds: a rocket motor
  // "A singular, ultra-short ..." (half a second, over almost at once): the rapid-fire guns
  quick1:    'sounds/quick-shot-1.mp3',     // onset at once, 0.12 s to fall 20 dB: the SMGs
  quick2:    'sounds/quick-shot-2.mp3',     // 90 ms of nothing, then a thud with a little more mid in it: the machine guns
  // "An ultra-short, dry ..." (they are 3 s long, with a boomy tail: cut short)
  dry1:      'sounds/dry-shot-1.mp3',
  dry4:      'sounds/dry-shot-4.mp3',
  // "A short, sharp single ..."
  sharp1:    'sounds/sharp-shot-1.mp3',     // a thick thump that falls away quickly: the revolvers
  sharp3:    'sounds/sharp-shot-3.mp3',     // the sharpest of them all (a very sudden start): the pistols
  single:    'sounds/single-shot.mp3',      // "One single isolated ...": the most mid-range of the guns (a third of it is above 250 Hz): an assault rifle
  heavy3:    'sounds/heavy-shot-3.mp3',     // "One singular heavy s...": a big low boom
  isolatedB: 'sounds/isolated-shot-b.mp3',  // "A single, isolated s..." again, a tighter take than the first
  // "A crisp, loud AK-47 ..." (3 s each; the shot starts 95 ms and 60 ms in, a lead-in that is not played: it would be a lag on every shot; each has a second, quieter bang near 0.45 s that is cut off too)
  // "A single stylized vi..." (1 s each): three lasers (the Railgun and the laser skins) and one more of the same prompt that Andy wanted for an SMG
  laser1:    'sounds/laser-shot-1.mp3',     // the brightest laser: half of its first 150 ms is above 250 Hz, a third of it from 250 Hz to 2 kHz: pistols
  laser2:    'sounds/laser-shot-2.mp3',     // the low, slow one (94 % of its first 150 ms below 250 Hz, takes 0.42 s to fall 20 dB): the sniper and the shotgun skins
  laser4:    'sounds/laser-shot-4.mp3',     // the short one (down 20 dB after 0.24 s): the rapid-fire skins
  smgV3:     'sounds/smg-shot-v3.mp3',      // "A single stylized vi... #3": a low zap, nearly nothing above 250 Hz
  // "A snappy single gun..." (2 s) and "A single stylized ac..." (3 s each): the SMGs. The ac ones have a long room tail: only the first 0.3 s is played
  snappy2:   'sounds/smg-snappy-2.mp3',     // starts at once, most of it above 250 Hz after the first 100 ms: the machine pistol
  smgA1:     'sounds/smg-shot-a1.mp3',      // starts at once, falls fastest of the three: the P90 (29 ms between shots)
  smgA3:     'sounds/smg-shot-a3.mp3',      // the shot starts 70 ms in (a lead-in that is not played): the MP-40
  smgA4:     'sounds/smg-shot-a4.mp3',      // the longest tail, 91 % below 250 Hz: the HK-MP7
  ak1:       'sounds/ak-shot-1.mp3',        // the realistic skins' (AK-47, M4A1): starts at once (10 ms in), 88 % of its first 150 ms below 250 Hz; a slapback echo at 0.3 s that is cut off
  ak2:       'sounds/ak-shot-2.mp3',        // the crack: nearly three quarters of its first 150 ms is between 250 Hz and 2 kHz: the twin-barrel rifle
  ak4:       'sounds/ak-shot-4.mp3',        // the boom: almost all of its first 150 ms is below 250 Hz: the AK20
  // "The exact moment of ..." (8 s each: they start at the bang, so there is no lead-in to skip)
  boomRoll:  'sounds/boom-roll.mp3',        // holds full level for 3.4 s, a long rolling blast
  boomTwin:  'sounds/boom-twin.mp3',        // a blast, a lull, and a second blast at 2.7 s (that one is not played)
  boomCrack: 'sounds/boom-crack.mp3',       // a very sudden start with a real crack in it
};
// One recording, one gun: two guns you can get may share one only at pitches at least 12 % apart, and nowhere outside 0.8 to 1.25 (less sounds the same,
// more distorts: Andy). Two that nobody can get follow the same rule; one of each may be alike. `verify-boot --sample` holds the tables to it.
// The big shots of an ability (hand_cannon_ab, barrett_ab) are not here on purpose: they keep their own sound, so you hear them coming.
const WEAPON_SAMPLES = {
  vector:           { file: 'vector', from: 0.00, len: 1.2, fade: 0.4, rate: [1, 1] },   // (the clip as it was made: the same sound every shot, at its own pitch; only the last 1.8 s of silence is not played)
  // snipers: the ring. The bigger the gun the lower it plays
  srx:              { file: 'ring', from: 0.10, len: 2.0, fade: 0.7, rate: [1, 1] },
  amr:              { file: 'ring', from: 0.12, len: 2.0, fade: 0.7, rate: [1, 1] },
  barrett:          { file: 'ring', from: 0.10, len: 2.0, fade: 0.7, rate: [0.85, 0.85] },
  // big-bore pistols: the thud
  hand_cannon:      { file: 'thump', from: 0.02, len: 1.6, fade: 0.6, rate: [1, 1] },
  desert_eagle:     { file: 'thump', from: 0.02, len: 1.6, fade: 0.6, rate: [1.08, 1.08] },
  // things that are launched: the blast (the Bazooka at its own pitch, the grenade launcher high), and the RPG-7's rocket (a recording of its own: "A heavy RPG rocket...")
  rpg:              { file: 'rocket', from: 0.00, len: 2.6, fade: 1.2, rate: [1, 1] },
  bazooka:          { file: 'rocket', from: 0.00, len: 2.6, fade: 1.2, rate: [0.88, 0.88] },       // (the RPG-7's rocket, lower: the launcher is the same kind of gun; the blast clip is Storm Bloom's alone, Andy)
  grenade_launcher: { file: 'heavy3', from: 0.00, len: 1.20, fade: 0.50, rate: [1.19, 1.19] },
  // shotguns: the boom, cut before the faint click that follows it at 1 s (a bigger bore plays it lower, a smaller one higher)
  sg8:              { file: 'isolated', from: 0.00, len: 0.95, fade: 0.35, rate: [1, 1] },
  sawed_off:        { file: 'isolated', from: 0.00, len: 0.95, fade: 0.35, rate: [0.87, 0.87] },
  shorty:           { file: 'isolated', from: 0.00, len: 0.95, fade: 0.35, rate: [1.14, 1.14] },
  // big rifles: the heavy shot, cut before the hiss of room that sits under it from 1.8 s (the chain gun plays a short piece of it)
  lever:            { file: 'heavy', from: 0.04, len: 1.7, fade: 0.7, rate: [0.95, 0.95] },
  m1_garand:        { file: 'heavy', from: 0.06, len: 1.7, fade: 0.7, rate: [1.12, 1.12] },
  mk44:             { file: 'heavy', from: 0.04, len: 0.50, fade: 0.25, rate: [0.9, 0.9] },
  // the rapid-fire guns get the shortest clips, cut to half a second or less (the heavier the gun, the lower it plays): SMGs
  machine_pistol:   { file: 'snappy2', from: 0.00, len: 0.30, fade: 0.15, rate: [1.0, 1.0] },     // (Andy: the machine pistol first)
  mp40:             { file: 'smgA3', from: 0.06, len: 0.32, fade: 0.15, rate: [1.0, 1.0] },
  p90:              { file: 'smgA1', from: 0.00, len: 0.25, fade: 0.12, rate: [1.0, 1.0] },
  hkmp7:            { file: 'smgA4', from: 0.01, len: 0.30, fade: 0.14, rate: [1.0, 1.0] },
  p90_spec:         { file: 'smgV3', from: 0.00, len: 0.30, fade: 0.14, rate: [1.0, 1.0] },
  // machine guns
  rpd:              { file: 'quick2', from: 0.08, len: 0.36, fade: 0.20, rate: [1.14, 1.14] },
  mg42:             { file: 'quick2', from: 0.09, len: 0.38, fade: 0.20, rate: [1.0, 1.0] },
  minigun:          { file: 'quick2', from: 0.10, len: 0.38, fade: 0.20, rate: [0.87, 0.87] },
  m134:             { file: 'quick2', from: 0.08, len: 0.38, fade: 0.20, rate: [0.85, 0.85] },
  // assault rifles: a take each (the dry ones: the burst rifle and the XM7 share the first, the arena rifle and the full-auto pistol the second), the AK20's own
  burst:            { file: 'dry1', from: 0.01, len: 0.70, fade: 0.35, rate: [0.95, 0.95] },
  xm7:              { file: 'dry1', from: 0.01, len: 0.70, fade: 0.35, rate: [1.02, 1.02] },
  m4a1_arena:       { file: 'dry4', from: 0.02, len: 0.70, fade: 0.35, rate: [1.0, 1.0] },
  glock18:          { file: 'dry4', from: 0.02, len: 0.50, fade: 0.25, rate: [1.1, 1.1] },
  ak20:             { file: 'ak4', from: 0.05, len: 0.33, fade: 0.12, rate: [1.0, 1.0] },    // ("A crisp, loud AK-47 ... #4": cut before its second bang at 0.45 s)
  twin_ar:          { file: 'ak2', from: 0.085, len: 0.36, fade: 0.15, rate: [1.0, 1.0] },
  swarm_rifle:      { file: 'single', from: 0.00, len: 0.70, fade: 0.35, rate: [1.0, 1.0] },    // (the clip the AK20 had before the AK-47 ones)
  // pistols, then revolvers (the clips start with the shot itself: nothing at the start can be moved without cutting into it, so these differ in pitch only)
  pistol:           { file: 'sharp3', from: 0.00, len: 0.80, fade: 0.40, rate: [1.0, 1.0] },
  mauser:           { file: 'sharp3', from: 0.00, len: 0.80, fade: 0.40, rate: [0.88, 0.88] },
  akimbo:           { file: 'sharp3', from: 0.00, len: 0.70, fade: 0.40, rate: [1.14, 1.14] },
  m1911:            { file: 'sharp3', from: 0.00, len: 0.70, fade: 0.40, rate: [1.06, 1.06] },
  auto_revolver:    { file: 'sharp1', from: 0.00, len: 0.60, fade: 0.45, rate: [0.82, 0.82] },
  revolver:         { file: 'sharp1', from: 0.00, len: 1.00, fade: 0.45, rate: [0.93, 0.93] },
  duelist_pistol:   { file: 'sharp1', from: 0.00, len: 1.00, fade: 0.45, rate: [1.05, 1.05] },
  snub_revolver:    { file: 'sharp1', from: 0.00, len: 0.90, fade: 0.45, rate: [1.19, 1.19] },
  five_seven:       { file: 'sharp1', from: 0.00, len: 0.70, fade: 0.45, rate: [1.1, 1.1] },
  // the heavy launchers: a big low boom (the mounted MG plays a short piece of it)
  mortar_rifle:     { file: 'heavy3', from: 0.00, len: 1.80, fade: 0.70, rate: [0.9, 0.9] },
  javelin_launcher: { file: 'heavy3', from: 0.00, len: 1.60, fade: 0.70, rate: [1.05, 1.05] },
  gau19:            { file: 'heavy3', from: 0.00, len: 0.50, fade: 0.25, rate: [0.85, 0.85] },
  // the Gunslinger: a recording of its own, played once a pull (every 700 ms), so the long ring is cut at 0.80 s. Gain 0.184 plays it
  // as loud as the take it replaced (-28 dBFS over the cut).
  gunslinger:       { file: 'gunslinger', from: 0.00, len: 0.80, fade: 0.35, rate: [1.0, 1.0] },
  // the Twin Burst: one shot in the clip, so each bullet of the pair plays it (80 ms apart). Half as loud as usual (-29 dBFS)
  // because the two copies stack.
  twin_burst:       { file: 'twinBurst', from: 0.00, len: 0.55, fade: 0.25, rate: [1.0, 1.0] },
  // the blast ("A single blast from ..." #4) is Storm Bloom's sound, and nobody's else but the hyper-elemental guns (Andy): the Storm Cannon, a slow lightning gun that is out of the shop, plays it lower. The fast elemental
  // guns (Freeze Gun, Frost Blaster, Flamethrower, Hellfire) fire every 35-110 ms: a 2 s blast on each shot would pile up, so they keep their own sound until a short cut of it is wanted.
  cyroclasm:        { file: 'cryo', from: 0.00, len: 0.30, fade: 0.15, rate: [1.0, 1.0] },   // (a shot every 60 ms, so a short cut: as loud as the SMGs)
  cyroclasm_laser:  { file: 'cryoFreeze', from: 0.02, len: 1.40, fade: 0.80, rate: [1.0, 1.0] },   // Cryo Dump, the freeze blast: Andy gave it a recording of its own
  frost_blaster:    { file: 'cryo', from: 0.00, len: 0.50, fade: 0.22, rate: [0.80, 0.80] },  // the Freeze Ray (it hits as 'frost_blaster'): the Cyroclasm's shot, lower and heavier
  storm_bloom:      { file: 'blast', from: 0.00, len: 1.80, fade: 0.80, rate: [1.0, 1.0] },
  storm_cannon:     { file: 'blast', from: 0.00, len: 2.00, fade: 0.90, rate: [0.88, 0.88] },
  // the three retro-futuristic shots, one each (the laser skins have the three lasers, see SKIN_SAMPLES)
  railgun:          { file: 'retroRail', from: 0.00, len: 1.20, fade: 0.60, rate: [1.0, 1.0] },
  energy_rifle:     { file: 'retroEnergy', from: 0.00, len: 0.60, fade: 0.30, rate: [1.0, 1.0] },
  continuum:        { file: 'retroContinuum', from: 0.04, len: 0.45, fade: 0.22, rate: [1.0, 1.0] },
  // the Rad Pulse. Its own take, so it plays at its own pitch. The clip is loud from the first frame (no lead-in to skip) and
  // is down 20 dB by 0.32 s, so 0.40 s takes all of it. It fires six a second, faster than the three above, so the tails
  // overlap: gain 0.26 puts its played level at -27 dBFS, the quiet end of the band the other energy guns sit in.
  rad_pulse:        { file: 'radPulse', from: 0.00, len: 0.40, fade: 0.18, rate: [1.0, 1.0] },
  // the Thorncaster. The clip runs two seconds but the gun fires nine a second, so only the launch is any use: the body is
  // loud to 0.30 s and the rest would be eight copies of a tail piling up on each other. 0.38 s, faded over the last 0.18.
  // It fires faster than the Rad Pulse, so it sits a shade under it at -27.3 dBFS.
  thorncaster:      { file: 'thornCast', from: 0.00, len: 0.38, fade: 0.18, rate: [1.0, 1.0] },
  harpoon_gun:      { file: 'harpoon', from: 0.00, len: 0.95, fade: 0.40, rate: [1.0, 1.0] },
  mmg:              { file: 'mmg', from: 0.00, len: 0.30, fade: 0.14, rate: [1.0, 1.0] },   // (a rapid-fire gun: a short cut, as loud as the SMGs)
};
// By skin, for its wearer (somebody else hears the gun's own). The other real-gun skins play the gun's recording.
const SKIN_SAMPLES = {
  pistol_blaster:     { file: 'laser1', from: 0.00, len: 0.50, fade: 0.25, rate: [1.19, 1.19] },
};
const STEALTH_SHOT = { file: 'stealth', from: .085, len: 1.75, fade: .04, rate: [1, 1] };   // every skin of the stealth series
// What happens and has a recording. `min`: the volume it has to ask for (the little pops of a map keep the made-up boom); `dedupe`: ms in which a second
// one is the same one (a rocket is announced twice).
const EVENT_SAMPLES = {
  // 🤾 Throwing something: grenades and utilities, thrown weapons, hurled axes and spears (Andy's recording)
  grenade_throw: { min: 0, dedupe: 0, clips: [
    { file: 'itemThrow', from: 0.04, len: 0.36, fade: 0.1, rate: [0.96, 1.04] },
  ] },
  hm_kill: { min: 0, dedupe: 0, clips: [
    { file: 'elimination', from: 0, len: 1.05, fade: 0.15, rate: [1, 1] },
  ] },
  hm_body: { min: 0, dedupe: 0, clips: [
    { file: 'bodyshot', from: 0, len: 0.21, fade: 0.04, rate: [1, 1] },
  ] },
  // 🎯 What a headshot HIT sounds like (the hitmarker's head click): the ding at its normal pitch. Same clip as the 'headshot' event below.
  hm_head: { min: 0, dedupe: 0, clips: [
    { file: 'headshot', from: 0.10, len: 0.35, fade: 0.12, rate: [1, 1] },
  ] },
  // 🎯 The headshot: the ding at its normal pitch. No tier changes it, the click that goes with every hit is the hitmarker's.
  headshot: { min: 0, dedupe: 0, clips: [
    { file: 'headshot', from: 0.10, len: 0.35, fade: 0.12, rate: [1, 1] },   // the ding as it was recorded: normal pitch, about the loudness of a gun shot (gain 0.6)
  ] },
  explosion: { min: 0.85, dedupe: 150, clips: [
    { file: 'boomCrack', from: 0.03, len: 2.8, fade: 1.2, rate: [1, 1] },
    { file: 'boomRoll', from: 0.00, len: 2.6, fade: 1.2, rate: [1, 1] },
    { file: 'boomTwin', from: 0.00, len: 2.4, fade: 1.0, rate: [1, 1] },
  ] },
};

// ── the skins' own shots ────────────────────────────────────────────────────
// Every gun skin sounds a little different from the gun under it, to its wearer: one pitch each, 7 to 12 % off, never so much that it distorts.
// Heavy long things lower, light silly ones higher; a skin that is not named here gets a pitch out of its name. 1: the gun's own shot, on purpose.
const SKIN_PITCH = {
  m1_garand_paradox: 1,
  minigun_iron_tempest: 1, revolver_blackbox: 1, p90_zero_recoil: 1,
  revolver_deadeye: 1,
  revolver_relic_six: 1,
  grenade_launcher_sandstorm: .92,
  javelin_thunderbird: 1.08,
  sg8_iron_maiden: .9,
  nail_gun_factory_override: .89, freeze_ray_absolute_zero: 1.1,
  combat_axe_guillotine: .88,
  revolver_sheriff: 1.12,
  srx_light50: .85,
  burst_scar_h: .94, ak20_aug: .93, burst_g11: 1.2,
};
function _skinPitchHash(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  h >>>= 0;
  return Math.round((1 + ((h & 1) ? 1 : -1) * (.07 + .05 * (((h >>> 1) % 1000) / 1000))) * 1000) / 1000;
}
const skinPitchOf = skinId => SKIN_PITCH[skinId] || _skinPitchHash(skinId);
// 🟩 The Hacker Pistol is a laser blaster, not a pistol (Andy): a click, a saw sweeping down through the whole range, a square one an octave under
// it, a bright ping on top, and three little pulses stuttering after it as if the shot were glitching. k < 1: a shorter zap, for a fast gun.
const hackerZap = (k, stutter) => s => {
  s.noise(0, .01, .9, 'highpass', 5200, .7, .0002, 0);
  s.tone(0, .2 * k, 2800, 230, 1, 'sawtooth');
  s.tone(.004, .17 * k, 1400, 115, .65, 'square');
  s.tone(.01, .11 * k, 5600, 880, .3, 'sine');
  if (stutter) [.105, .145, .182].forEach((at, i) => s.tone(at, .018, 980 - i * 230, 760 - i * 230, .38, 'square'));
};
const SKIN_VOICE = {                                         // skin -> its whole shot
  pistol_hacker: hackerZap(1, true), ak20_hacker: hackerZap(.5, false), grenade_launcher_hacker: hackerZap(1.5, true),
  ak20_xerror: s => {                                        // ☠️ X!@&!@: a click, a modem scream, a saw dropping, three buzzing repeats as if it were read back wrong
    s.noise(0, .012, .9, 'highpass', 3800, .7, .0002, 0);
    for (let i = 0; i < 7; i++) { const hz = i % 2 ? 2300 - i * 130 : 1150 - i * 40; s.tone(i * .014, .016, hz, hz * .96, .42, 'square'); }
    s.tone(0, .22, 3200, 90, .8, 'sawtooth');
    s.tone(.01, .2, 170, 40, .9, 'square');
    [.12, .165, .21].forEach((at, i) => s.tone(at, .03, 420 - i * 90, 150, .4, 'sawtooth'));
  },
};
const SKIN_CHIME = {                                         // skin -> what rings after the gun's own shot
  revolver_midas: s => {                                     // 👑 a coin, not a bell
    s.tone(0, .6, 2400, 2390, .2, 'sine');
    s.tone(0, .34, 6624, 6480, .056, 'sine');
    s.tone(.06, .4, 3250, 3235, .08, 'sine');
    s.noise(0, .006, .1, 'highpass', 6000, .6, .0002, 0);
  },
  pistol_frost: s => {                                       // ❄️ struck glass and a crackle of frost
    s.tone(0, .42, 3700, 3680, .16, 'sine');
    s.tone(0, .28, 5550, 5540, .072, 'sine');
    s.tone(.03, .3, 5400, 5380, .051, 'sine');
    for (let i = 0; i < 4; i++) s.noise(.02 + i * .022, .012, .08, 'highpass', 7000 + Math.random() * 1500, .8, .0002, 0);
  },
};

// ── things: what an object of a skin does while it is drawn, turned, loaded ─
const OBJECT_SFX = {
  click: s => {
    s.noise(0, .01, .55, 'highpass', 2600, .6, .0002, 1.6);
    s.noise(.004, .018, .3, 'bandpass', 1400, 1.2, .0003, 2);
  },
  snapin: s => {
    s.clack(0, .55, 900, .03);
    s.noise(0, .012, .5, 'highpass', 3000, .6, .0002, 1.6);
  },
  slideout: s => s.sweep(0, .1, .3, 'bandpass', 900, 1600, 1),
  clack: s => s.clack(0, .8, 520, .05),   // two heavy metal parts closing on each other
  rattle: s => {
    for (let i = 0; i < 4; i++)
      s.noise(i * .03 + Math.random() * .02, .02, .22, 'bandpass', 2000 + Math.random() * 1500, 2.5, .0003, 1.8);
  },
  rustle: s => {
    for (let i = 0; i < 3; i++)
      s.noise(i * .04, .05, .14, 'bandpass', 3200 + Math.random() * 1400, 1.2, .002, 1.3);
  },
  brush: s => s.sweep(0, .16, .22, 'bandpass', 3800, 1600, 1.4),
  clink: s => {
    s.tone(0, .16, 2600, 2590, .2, 'sine');
    s.tone(0, .1, 2600 * 2.7, 2600 * 2.7, .06, 'sine');
  },
  cling: s => {   // a hard metal-on-metal strike that rings: a piece slamming into the core
    const f = 1500 + Math.random() * 1500;   // a different pitch every hit, so a cascade sounds like real metal
    s.noise(0, .012, .55, 'highpass', 3200, .6, .0002, 1.6);   // the strike
    s.clack(0, .45, f * .6, .03);   // the body knock
    // inharmonic partials: it rings like struck metal rather than a sine ping
    [1, 2.76, 5.4, 8.93].forEach((m, i) => s.tone(0, .3 - i * .05, f * m, f * m * .998, .2 / (1 + i * .9), 'sine'));
  },
  plop: s => s.tone(0, .07, 520, 180, .4, 'sine'),
  bloop: s => s.tone(0, .08, 300, 900, .35, 'sine'),
  glug: s => {
    for (let i = 0; i < 3; i++) s.tone(i * .09, .06, 360 - i * 50, 220 - i * 30, .3, 'sine');
  },
  hiss: s => s.noise(0, .3, .26, 'highpass', 3400, .5, .01, 1.2),
  squeak: s => s.tone(0, .07, 1400, 1900, .18, 'triangle'),
  pump: s => {
    s.sweep(0, .16, .3, 'bandpass', 700, 1800, 1.2);
    s.noise(.15, .02, .3, 'highpass', 2400, .6, .0002, 1.6);
  },
  tick: s => s.noise(0, .006, .45, 'highpass', 4200, .6, .0002, 1.4),
  dial: s => {
    for (let i = 0; i < 7; i++) s.sfx(i * .055, 'tick', .8);
  },
  ding: s => {
    s.tone(0, .9, 2100, 2080, .3, 'sine');
    s.tone(0, .5, 2100 * 2.76, 2100 * 2.7, .08, 'sine');
  },
  beep: s => {
    s.tone(0, .07, 1760, 1760, .22, 'square');
    s.tone(.1, .09, 2349, 2349, .22, 'square');
  },
  pluck: s => s.tone(0, .35, 440, 438, .26, 'triangle'),
  boing: s => {
    s.tone(0, .1, 180, 420, .3, 'triangle');
    s.tone(.1, .14, 420, 260, .22, 'triangle');
  },
  honk: s => {
    s.tone(0, .14, 370, 360, .26, 'sawtooth');
    s.tone(0, .14, 555, 540, .1, 'square');
  },
  buzz: s => s.tone(0, .3, 120, 120, .16, 'square'),
  hum: s => {
    s.tone(0, .4, 60, 60, .22, 'sine');
    s.tone(0, .4, 120, 120, .1, 'sine');
  },
  rip: s => s.sweep(0, .14, .32, 'highpass', 1800, 5200, .7),
  splat: s => {
    s.noise(0, .08, .4, 'lowpass', 700, .8, .001, 1.6);
    s.tone(0, .06, 160, 70, .3, 'sine');
  },
  crunch: s => {
    for (let i = 0; i < 4; i++)
      s.noise(i * .025, .02, .3, 'bandpass', 2400 + Math.random() * 1800, 1.8, .0003, 1.6);
  },
  type: s => {
    s.clack(0, .4, 1500, .02);
    s.noise(0, .006, .4, 'highpass', 4000, .6, .0002, 1.4);
  },
  typing: s => {
    for (let i = 0; i < 5; i++) s.sfx(i * .075 + Math.random() * .02, 'type', .8);
  },
  sprinkle: s => {
    for (let i = 0; i < 5; i++) s.sfx(i * .07, 'tick');
    s.noise(0, .35, .12, 'highpass', 3000, .5, .01, 1.2);
  },
  tap: s => s.noise(0, .025, .4, 'bandpass', 900, 1.2, .0004, 1.8),
  crystal: s => {   // shards gathering: a shimmer that climbs
    for (let i = 0; i < 7; i++) s.tone(i * .07, .3, 1200 + i * 330, 1200 + i * 330, .1, 'sine');
    s.noise(0, .6, .08, 'highpass', 6000, .5, .05, 1);
  },
  chime: s => {   // ...and locking into one piece
    s.tone(0, .8, 1760, 1755, .22, 'sine');
    s.tone(0, .6, 2637, 2630, .12, 'sine');
    s.sfx(0, 'click', .7);
  },
  fold: s => {
    for (let i = 0; i < 4; i++)
      s.noise(i * .09, .04, .2, 'bandpass', 2600 + i * 300, 1.4, .001, 1.4);
  },
  brick: s => {   // snapped together, one after another
    for (let i = 0; i < 5; i++) s.sfx(i * .12, 'snapin', .6);
  },
  bleep: s => {   // for the 8-bit skins: two quick soft notes
    s.tone(0, .05, 784, 784, .09, 'triangle');
    s.tone(.055, .07, 1175, 1175, .09, 'triangle');
  },
  warp: s => {
    s.tone(0, .5, 180, 900, .22, 'sine');
    s.sweep(0, .5, .16, 'bandpass', 3000, 400, 1.2);
  },
  fireup: s => {   // an FFA Legend drawn: the fire catching, all at once
    s.noise(0, .55, .4, 'lowpass', 700, .8, .06, 1.1);
    s.tone(0, .45, 60, 110, .3, 'sine');
    for (let i = 0; i < 6; i++)
      s.noise(.05 + i * .06 + Math.random() * .03, .012, .18, 'highpass', 2600 + Math.random() * 2400, .8, .0003, 1.5);
  },
  shing: s => {   // steel leaving a scabbard, and ringing
    s.sweep(0, .35, .3, 'highpass', 2400, 6800, 1.2);
    s.tone(.25, .5, 3400, 3380, .12, 'sine');
  },
  slam: s => {   // something heavy hitting the floor, and the fire running out from it
    s.tone(0, .25, 90, 40, .5, 'sine');
    s.noise(0, .4, .35, 'lowpass', 500, .8, .002, 1.2);
  },
  singularity: s => {   // a black hole opening: a sub-bass drop, and everything pulled in
    s.tone(0, .9, 120, 28, .45, 'sine');
    s.noise(0, .9, .22, 'lowpass', 800, .8, .5, .6);
    s.tone(.2, .6, 3000, 5200, .05, 'sine');
  },
  bloom: s => {   // petals gathering: soft rising chimes over a breath of air
    [523, 587, 659, 784, 880].forEach((f, i) => s.tone(i * .09, .5, f, f, .09, 'sine'));
    s.noise(0, .6, .06, 'highpass', 4000, .5, .1, 1);
  },
  thunder: s => {   // the crack, then the rumble rolling away
    s.noise(0, .05, .8, 'highpass', 2500, .5, .0003, 1.4);
    s.noise(.03, 1.2, .45, 'lowpass', 300, .8, .02, 1);
    s.tone(0, .6, 70, 35, .35, 'sine');
  },
  scan: s => {   // a scanner sweeping up, ticking as it goes
    s.tone(0, .5, 400, 2400, .12, 'square');
    for (let i = 0; i < 6; i++) s.sfx(i * .08, 'tick', .6);
  },
  glitchsfx: s => {   // digital garbage: random blips and bursts
    for (let i = 0; i < 8; i++) {
      const at = i * .05 + Math.random() * .02;
      s.tone(at, .03, 200 + Math.random() * 3000, 200 + Math.random() * 3000, .12, 'square');
      if (i % 2) s.noise(at, .02, .15, 'highpass', 3000, .5, .0003, 1.4);
    }
  },
  pour: s => {   // water poured into a tank, and bubbling
    s.noise(0, .7, .25, 'bandpass', 900, .8, .05, 1);
    for (let i = 0; i < 5; i++) s.tone(.1 + i * .1, .06, 300 + i * 60, 700 + i * 90, .14, 'sine');
  },
  windup: s => {   // a key wound: ratchet clicks, quickening
    for (let i = 0; i < 9; i++) s.clack(i * .1 - i * i * .004, .3, 1800 + i * 80, .015);
  },
  starfall: s => {   // stars appearing one at a time
    for (let i = 0; i < 8; i++) s.tone(i * .05, .4, 1760 + i * 220, 1760 + i * 220, .07, 'sine');
  },
  boo: s => {   // a ghost's moan, rising and wavering
    for (let i = 0; i < 6; i++) s.tone(i * .12, .14, 220 + i * 25 + (i % 2) * 18, 240 + i * 25, .14, 'sine');
  },
  shatter: s => {   // glass breaking: a crack and a shower of small bright pieces
    s.noise(0, .04, .5, 'highpass', 3500, .6, .0003, 1.4);
    for (let i = 0; i < 10; i++) s.tone(.02 + Math.random() * .25, .08, 2500 + Math.random() * 3500, 2500 + Math.random() * 3500, .06, 'sine');
  },
  ignite: s => {   // a blade of light running out: a rising hum and a crackle
    s.tone(0, .35, 90, 180, .24, 'sawtooth');
    s.tone(0, .4, 180, 360, .14, 'sine');
    s.noise(0, .2, .12, 'highpass', 4200, .6, .002, 1.2);
  },
  whoosh: s => s.sweep(0, .25, .3, 'bandpass', 500, 2400, 1),   // something spun or thrown past the ear
  rack: s => {   // a lever worked: out, and home
    s.clack(0, .8, 420, .06);
    s.clack(.12, .9, 360, .07);
  },
  cock: s => {   // a hammer drawn back
    s.clack(0, .6, 900, .04);
    s.sfx(.03, 'click', .6);
  },
};
const OBJECT_SFX_DB = { cling: -27, fireup: -25, slam: -23, singularity: -23, thunder: -21, shatter: -25, warp: -27, ignite: -27, rack: -28, windup: -29, pour: -29, crystal: -28, whoosh: -29, tick: -34, tap: -33 };   // (the others -30)
// What each part of a reload sounds like: [taken off or thrown clear, put on]
const PROP_SFX = {
  battery: ['slideout', 'snapin'], cell: ['rattle', 'snapin'], drum: ['slideout', 'snapin'],
  balloon: ['plop', 'plop'], leaf: ['rustle', 'rustle'], ice: ['clink', 'clink'],
  lettuce: ['rustle', 'rustle'], bobber: ['plop', 'plop'], staples: ['slideout', 'snapin'],
  caps: ['rustle', 'click'], plug: ['click', 'snapin'], tape: ['rip', 'snapin'],
  lenscap: ['click', 'click'], cork: ['squeak', 'squeak'], gluestick: ['squeak', 'squeak'],
  spool: ['rattle', 'click'], peel: ['rip', 'rip'], banana: ['tap', 'tap'],
  drop: ['plop', 'plop'], hairball: ['brush', 'brush'], note: ['pluck', 'pluck'],
  carrot: ['crunch', 'tap'], coupling: ['click', 'snapin'], grain: ['rattle', 'rattle'],
  band: ['boing', 'boing'], dust: ['brush', 'brush'], popper: ['rustle', 'click'],
  beater: ['click', 'snapin'], refill: ['glug', 'glug'], bubble: ['bloop', 'bloop'],
  puck: ['tap', 'tap'], crisp: ['crunch', 'crunch'], pin: ['click', 'click'],
  coin: ['clink', 'clink'], cash: ['rustle', 'rustle'], gumball: ['rattle', 'rattle'], comb: ['click', 'snapin'], bit: ['glitchsfx', 'snapin'],
  candle: ['tap', 'tap'], reel: ['rattle', 'click'], paint: ['splat', 'splat'],
  filter: ['slideout', 'snapin'], canister: ['hiss', 'snapin'], dash: ['type', 'type'],
  shard: ['clink', 'clink'], paper: ['fold', 'fold'], brick: ['click', 'snapin'], pixel: ['tick', 'tick'],
  soul: ['whoosh', 'fireup'], ash: ['brush', 'brush'], coal: ['crunch', 'hiss'], magma: ['hiss', 'snapin'],
  holomag: ['slideout', 'beep'], rainbowmag: ['slideout', 'snapin'], bloodoutline: ['whoosh', 'ignite'], blooddagger: ['ignite', 'clink'],
};

// A reload: [how loud, recipe] per part, and what each step of RELOAD_PROPS plays: [as it leaves, as it is seated, how many pieces fall at most]
const RELOAD_SOUNDS = {
  magOut: [-34, s => {                                       // the catch, the magazine free, and a good while later it lands
    s.clack(0, .4, 1900, .026);
    s.clack(.02, .5, 430, .07);
    s.noise(.4, .06, .34, 'bandpass', 320, 3.5, .0005, 1.7);
    s.clack(.406, .22, 240, .05);
    s.noise(.445, .04, .18, 'bandpass', 520, 4, .0005, 1.8);
  }],
  magIn: [-30, s => {                                        // seated, and it is a solid hit
    s.noise(0, .03, .4, 'lowpass', 700, .9, .0004, 1.5);
    s.clack(.012, .95, 380, .09);
  }],
  shellIn: [-33, s => {
    s.noise(0, .022, .42, 'bandpass', 900, 3, .0004, 1.6);
    s.noise(.018, .03, .3, 'bandpass', 460, 5, .0005, 1.5);
  }],
  roundIn: [-34, s => {
    s.noise(0, .016, .38, 'bandpass', 1700, 7, .0003, 1.5);
    s.clack(.01, .3, 620, .038);
  }],
  heavyIn: [-30, s => s.clack(0, .85, 300, .11)],
  brass: [-39, s => s.clack(0, .3, 3000, .022)],
  open: [-32, s => s.clack(0, .75, 500, .085)],
  shut: [-30, s => s.clack(0, .95, 400, .1)],
  bolt: [-31, s => s.clack(0, .8, 560, .075)],
};
const RELOAD_STEPS = { mag: ['magOut', 'magIn', 0], shell: [null, 'shellIn', 4], round: [null, 'roundIn', 4], dart: [null, 'roundIn', 4], grenade: [null, 'heavyIn', 4], clip: [null, 'magIn', 2] };

// ── everything that happens ─────────────────────────────────────────────────
//   db    how loud (dB, see sound.js)        on    cue: for you alone, never held back · boom: carries far · step · world (when not said)
//   room  how much of it the walls get       duck  the guns step back for it
//   by    the option that changes the recipe (the tier of a hit, what the blade is made of)
// The ones with a recording (EVENT_SAMPLES) use the recipe only until it has come.
const STEP_DB = { others: -24 };                             // somebody else's step right beside you; it falls off from there (enemyStepSound)
const FIGHT_SOUNDS = ['hm_body', 'hm_head', 'hm_kill', 'headshot', 'explosion', 'grenade_throw', 'hurt', 'footstep', 'draw', 'dry_fire', 'slide', 'low_hp', 'bullet_whiz'];   // made or fetched ahead (warmSounds)
// Stars that go out, each with a small crack of its own: n of them, from `from` on, over `over` seconds; most of them in the middle of it.
const crackles = (s, n, from, over, level) => { for (let i = 0; i < n; i++) { const at = from + over * (Math.random() + Math.random()) / 2, loud = level * (.3 + .7 * Math.random() ** 2), hz = 2400 + Math.random() * 3200; s.noise(at, .003, loud * 1.5, 'highpass', hz, .5, .0002, 0); s.noise(at, .016, loud, 'bandpass', hz * .8, 1, .0003, 2.2); } };
const EVENT_SOUNDS = {
  wood_break: { db: -24, make: s => {
    s.noise(0, .11, .5, 'bandpass', 1300, .8);
    s.noise(.04, .38, .32, 'lowpass', 850, .7);
    for (let i = 0; i < 3; i++) s.tone(i * .035, .07, 210 + i * 65, 65, .12, 'triangle');
  } },
  replay_whoosh: { db: -27, on: 'cue', make: s => {   // the rewind: a rising sweep of air and a falling tone under it
    s.noise(0, .5, .26, 'bandpass', 700, .8, .12, 1.4);
    s.tone(0, .42, 160, 720, .1, 'sine');
  } },
  replay_thump: { db: -24, on: 'cue', make: s => {   // a heartbeat: two soft low thumps
    s.tone(0, .13, 72, 44, .34, 'sine');
    s.tone(.17, .11, 66, 42, .26, 'sine');
  } },
  replay_boom: { db: -19, on: 'cue', make: s => {   // the kill: a deep boom and a breath of noise
    s.tone(0, .55, 95, 32, .45, 'sine');
    s.noise(0, .18, .22, 'lowpass', 900, .7, .002, 1.8);
  } },
  hm_body: { db: -20, on: 'cue', by: 'tier', make: (s, o) => {   // (while its recording is on the way) soft, short; `tier` nudges the pitch, a far weak hit is duller
    const k = (HIT_TIERS[o.tier] || HIT_TIERS.yellow).click;
    s.noise(0, .005, .13, 'highpass', 3200 * k, .5, .0002, 0);
    s.tone(0, .024, 1750 * k, 1150 * k, .11, 'sine');
    s.tone(0, .034, 250, 130, .08, 'sine');
  } },
  hm_head: { db: -17, on: 'cue', by: 'tier', duck: true, make: (s, o) => {   // (the same) harder, higher, three ringing partials
    const k = (HIT_TIERS[o.tier] || HIT_TIERS.orange).click;
    s.noise(0, .004, .2, 'highpass', 5200, .5, .0002, 0);
    s.tone(0, .085, 3000 * k, 2960 * k, .13, 'sine');
    s.tone(0, .06, 4500 * k, 4440 * k, .085, 'sine');
    s.tone(0, .042, 6200 * k, 6100 * k, .045, 'sine');
    s.tone(0, .04, 300, 140, .09, 'sine');
  } },
  hm_kill: { db: -15, on: 'cue', duck: true, make: s => {   // (the same) two quick rising notes and a soft low thump
    s.tone(0, .075, 880, 880, .12, 'triangle');
    s.tone(.06, .13, 1318.5, 1318.5, .13, 'triangle');
    s.tone(.06, .09, 2637, 2637, .04, 'sine');
    s.tone(0, .09, 170, 70, .1, 'sine');
  } },
  hitmarker: { db: -23, on: 'cue', by: 'tier', make: (s, o) => {   // a click, not a beep: a hard edge, a short tick that falls away, a small wooden thock under it
    const k = (HIT_TIERS[o.tier] || HIT_TIERS.yellow).click;
    s.noise(0, .006, .2, 'highpass', 3600 * k, .5, .0002, 0);
    s.tone(0, .03, 2100 * k, 1250 * k, .15, 'sine');
    s.tone(0, .04, 290, 130, .11, 'sine');
    s.noise(0, .018, .08, 'bandpass', 1700 * k, 1.2, .0004, 2);
  } },
  headshot: { db: -17, on: 'cue', by: 'tier', duck: true, make: (s, o) => {   // a struck bar: the hard edge, three partials that do not belong to one note. Dead on (blue): a second, brighter ting
    const k = (HIT_TIERS[o.tier] || HIT_TIERS.orange).click;
    s.noise(0, .005, .24, 'highpass', 4600, .5, .0002, 0);
    s.tone(0, .115, 2480 * k, 2440 * k, .15, 'sine');
    s.tone(0, .085, 3700 * k, 3640 * k, .1, 'sine');
    s.tone(0, .06, 5310 * k, 5200 * k, .065, 'sine');
    s.tone(0, .05, 310, 120, .13, 'sine');   // the thunk it was hit with
    if (o.tier === 'blue') {
      s.tone(.055, .14, 3720 * k, 3680 * k, .12, 'sine');
      s.tone(.055, .1, 5560 * k, 5500 * k, .07, 'sine');
      s.tone(.055, .07, 7900, 7600, .04, 'sine');
    }
  } },
  kill: { db: -21, on: 'cue', make: s => {
    s.tone(0, .18, 125, 48, .22, 'sine');
    s.wash(0, .07, .08, .45);
  } },
  low_hp: { db: -25, on: 'cue', make: s => {
    s.tone(0, .13, 82, 68, .16, 'sine');
    s.tone(.18, .1, 92, 74, .12, 'sine');
    s.tone(.03, .42, 1850, 1580, .035, 'triangle');
  } },
  glass_shatter: { db: -25, make: s => {
    s.noise(0, .16, .34, 'highpass', 3200, .7);
    s.tone(0, .07, 3600, 2900, .1, 'triangle');
    s.tone(.035, .09, 4700, 3800, .07, 'triangle');
    s.tone(.08, .12, 2500, 2100, .06, 'triangle');
  } },
  // Ice. What makes it ice and not glass: a dry crack with a weight under it, and then many small hard pieces, each with a short high ring of its own
  freeze_shatter: { db: -21, room: .25, make: s => {
    s.noise(0, .012, .9, 'highpass', 1800, .6, .0002, 0); s.noise(0, .13, .6, 'bandpass', 950, .8, .0004, 1.6); s.tone(0, .16, 190, 66, .32, 'triangle');
    for (const [at, hz, level] of [[.012, 3900, .2], [.03, 2700, .24], [.055, 5200, .16], [.08, 3300, .18], [.115, 4400, .14], [.15, 2400, .15], [.2, 5700, .1], [.25, 3600, .1], [.33, 4700, .07], [.43, 2900, .06]]) { s.noise(at, .02, level * 1.5, 'bandpass', hz, 5, .0003, 1.8); s.tone(at, .07, hz * 1.02, hz * .97, level * .34, 'sine'); }
  } },
  ice_crack: { db: -27, make: s => {                                   // one crack that runs through a block
    s.noise(0, .008, 1, 'highpass', 2300, .7, .0002, 0); s.noise(.003, .06, .7, 'bandpass', 1500, 1.1, .0003, 1.8); s.tone(0, .09, 260, 110, .3, 'triangle'); s.noise(.045, .02, .4, 'bandpass', 3700, 4, .0003, 1.6); s.noise(.085, .016, .24, 'bandpass', 5100, 5, .0003, 1.6);
  } },
  ice_freeze: { db: -20, room: .2, make: s => {                        // it grows over somebody: a crackle that runs together, a breath of cold, and the block shuts with a knock
    s.sweep(0, .34, .34, 'bandpass', 1900, 6800, 1.1, .3); s.noise(.02, .9, .2, 'highpass', 4200, .5, .06, 1.6);
    for (let i = 0; i < 13; i++) { const at = .012 + .27 * (1 - (1 - i / 13) ** 1.7), hz = 2100 + i * i * 23 + (i % 3) * 700; s.noise(at, .014, .3 + i * .025, 'bandpass', hz, 4, .0003, 1.4); }
    s.noise(.285, .012, .8, 'lowpass', 2600, .7, .0003, 0); s.tone(.285, .2, 150, 74, .5, 'triangle'); s.noise(.29, .16, .4, 'lowpass', 520, .8, .001, 1.7);
  } },
  ice_burst: { db: -15, on: 'boom', room: .35, make: s => {            // a ball of ice goes off: a hard thump, the crystals shoot out of the ground, the cold air rushes over it and settles
    s.noise(0, .014, 1, 'highpass', 1500, .5, .0002, 0); s.sweep(0, .3, .95, 'lowpass', 5200, 190, .8, 1.1); s.tone(0, .42, 112, 36, .55, 'sine'); s.noise(.01, .5, .45, 'lowpass', 340, .7, .003, 1.5);
    for (let i = 0; i < 17; i++) { const at = .018 + i * .0135 + (i % 4) * .004, hz = 1500 + ((i * 7) % 17) * 260; s.noise(at, .017, .42 - i * .014, 'bandpass', hz, 3.4, .0003, 1.5); if (i % 2) s.tone(at, .1, hz * 1.4, hz * 1.36, .07, 'sine'); }
    s.sweep(.05, 1.5, .42, 'bandpass', 5600, 1100, .7, 1.1); s.noise(.12, 1.9, .16, 'highpass', 5200, .5, .1, 1.4);
    for (const [at, hz] of [[.24, 4100], [.36, 5300], [.5, 3500], [.69, 6100], [.9, 4600]]) s.tone(at, .2, hz, hz * .99, .035, 'sine');
  } },
  chainsaw_idle: { db: -29, make: s => {   // 2-stroke engine: 3 quick pulses simulating piston firing + steady saw raspChainsaw
    for (let i = 0; i < 3; i++) {
      const t = i * .04;
      s.tone(t, .035, 88, 82, .2, 'sawtooth');
      s.noise(t, .035, .22, 'highpass', 1800, .4);
    }
    s.tone(0, .16, 58, 60, .16, 'sawtooth'); // steady idle drone
    s.tone(0, .16, 32, 34, .14, 'sine');     // sub
  } },
  chainsaw_rev: { db: -25, make: s => {   // Full throttle — 4 rapid pulses (higher RPM) + screaming top end
    for (let i = 0; i < 4; i++) {
      const t = i * .025;
      s.tone(t, .022, 135, 128, .26, 'sawtooth');
      s.noise(t, .022, .28, 'highpass', 2200, .35);
    }
    s.tone(0, .13, 78, 82, .2, 'sawtooth'); // rev drone
    s.tone(0, .13, 240, 280, .1, 'square'); // shrieky harmonic
  } },
  foundry_clang: { db: -24, make: s => {
    s.clack(0, .52, 245, .17);
    s.clack(.012, .24, 1230, .12);
    s.noise(0, .065, .3, 'bandpass', 2400, .7);
    s.tone(0, .14, 95, 42, .21, 'triangle');
  } },
  hypercube_lock: { db: -27, make: s => {
    s.tone(0, .11, 1480, 360, .15, 'triangle');
    s.tone(.015, .18, 740, 370, .11, 'sine');
    s.noise(0, .025, .18, 'highpass', 3300, .7);
    s.clack(.018, .25, 860, .055);
  } },
  iron_express_whistle: { db: -24, by: 'short', make: (s, o) => {
    const dur = o.short ? .22 : .63;
    s.noise(0, dur, .18, 'bandpass', 1650, .85, .025);
    for (const [hz, gain] of [[495, .2], [620, .13], [742, .09]]) {
      s.tone(0, dur, hz, hz * 1.045, gain, 'sine');
      s.tone(.01, dur * .84, hz * 2, hz * 2.02, gain * .2, 'triangle');
    }
  } },
  iron_express_steam: { db: -28, make: s => {
    s.noise(0, .21, .23, 'highpass', 1900, .65);
    s.clack(0, .13, 610, .045);
  } },
  chainsaw_hit: { db: -22, make: s => {   // Crunching wood/flesh impact
    s.noise(0, .14, .42, 'lowpass', 1400, .6);
    s.tone(0, .1, 165, 65, .26, 'sawtooth');
    s.wash(.02, .12, .3, .85);
  } },
  iron_jaws_clamp: { db: -23, make: s => {
    s.clack(0, .38, 510, .075);
    s.clack(.014, .23, 980, .085);
    s.noise(0, .056, .32, 'bandpass', 3100, .85);
    s.tone(0, .088, 170, 54, .23, 'triangle');
  } },
  iron_jaws_clang: { db: -20, make: s => {
    s.clack(0, .55, 285, .16);
    s.clack(.014, .23, 1260, .085);
    s.noise(0, .056, .32, 'bandpass', 2100, .85);
    s.tone(0, .088, 105, 54, .23, 'triangle');
  } },
  blink: { db: -24, make: s => {
    s.tone(0, .18, 180, 720, .18, 'triangle');
    s.wash(.03, .2, .18, .7);
    s.tone(.18, .11, 90, 48, .16, 'sine');
  } },
  air_burst: { db: -18, on: 'boom', room: .15, make: s => {
    s.tone(0, .35, 95, 38, .28, 'sine');
    s.wash(0, .26, .16, .22);
  } },
  air_launch: { db: -24, make: s => s.tone(0, .38, 260, 920, .12, 'triangle') },
  blackhole_activate: { db: -20, on: 'boom', make: s => {
    s.tone(0, .45, 62, 38, .3, 'sine');
    s.wash(0, .3, .12, .18);
  } },
  blackhole_collapse: { db: -18, on: 'boom', room: .2, make: s => {
    s.wash(0, .24, .26, .9);
    s.tone(.08, .36, 72, 28, .34, 'sawtooth');
  } },
  fire_sizzle: { db: -30, room: .1, make: s => {
    s.wash(0, .32, .1, .75);
    s.tone(.04, .08, 720, 980, .035, 'triangle');
  } },
  melee_swing: { db: -26, make: s => {
    s.noise(0, .19, .42, 'bandpass', 950, .55, .025, 0);
    s.noise(.025, .12, .2, 'highpass', 2600, .5, .012, 0);
  } },
  melee_fist: { db: -27, make: s => {
    s.noise(0, .13, .46, 'lowpass', 850, .6, .018, 0);
    s.noise(.015, .07, .18, 'bandpass', 1900, .5, .008, 0);
  } },
  melee_chain: { db: -25, make: s => {
    s.noise(0, .24, .48, 'bandpass', 700, .6, .025, 0);
    for (let i = 0; i < 5; i++) s.noise(i * .027, .038, .22, 'bandpass', 2600 + i * 430, 2.1, .001, 1);
  } },
  melee_whirlwind: { db: -24, make: s => {   // Two blade passes, scheduled on the audio clock to match the two rotations.
    for (let i = 0; i < 2; i++) {
      s.noise(i * .17, .17, .65, 'bandpass', 780, .5, .016, 0);
      s.noise(i * .17 + .025, .13, .35, 'highpass', 2200, .5, .01, 0);
    }
  } },
  melee_impact: { db: -20, on: 'cue', by: 'material', make: (s, o) => {
    const heavy = o.material === 'heavy', blade = o.material === 'blade';
    s.noise(0, .025, .62, 'bandpass', blade ? 2300 : 1250, .65, .0005, 0);
    s.noise(.005, heavy ? .22 : .13, .6, 'lowpass', heavy ? 520 : 900, .6, .001, 1);
    s.tone(0, .085, heavy ? 105 : 150, 42, .2, 'sine');
  } },
  slam_boom: { db: -16, on: 'boom', room: .3, make: s => {   // a hammer meets the floor from five metres up: the crack, a drop that is mostly felt, a rumble rolling away
    s.noise(0, .012, .8, 'bandpass', 1500, .5, .0002, 0);
    s.tone(0, .6, 92, 24, .55, 'sine');
    s.tone(.01, .24, 190, 58, .26, 'triangle');
    s.noise(.01, .5, .55, 'lowpass', 260, .7, .002, 1.4);
    s.noise(.06, 1.05, .2, 'lowpass', 140, .6, .02, 1.1);
  } },
  melee_heavy: { db: -25, make: s => {
    s.noise(0, .27, .66, 'lowpass', 650, .6, .035, 0);
    s.noise(.025, .19, .42, 'bandpass', 1350, .5, .025, 0);
  } },
  melee_blade: { db: -26, make: s => {
    s.noise(0, .18, .48, 'bandpass', 1750, .5, .018, 0);
    s.noise(.025, .13, .3, 'highpass', 3800, .5, .012, 0);
  } },
  footstep: { db: -36, on: 'step', make: s => {
    s.noise(0, .07, .3, 'lowpass', 420, .7);
    s.noise(0, .025, .1, 'bandpass', 1500, .9, .001, 0);
    s.tone(0, .05, 130, 60, .18, 'sine');
  } },
  katana_deflect: { db: -22, make: s => {   // Metallic "shiing" — bright sustained ring + sharp attack
    s.noise(0, .022, .18, 'highpass', 3600, .4);
    s.tone(0, .32, 2200, 1640, .16, 'triangle');
    s.tone(.02, .26, 3400, 2400, .1, 'sine');
  } },
  deflect_ping: { db: -22, make: s => {   // Short, bright blade-on-bullet ping for each successful deflect.
    s.noise(0, .012, .16, 'highpass', 5200, .45);
    s.tone(0, .18, 3150, 2350, .18, 'triangle');
    s.tone(.012, .12, 5600, 3800, .07, 'sine');
  } },
  parry_deflect: { db: -22, make: s => {   // Similar but heavier/lower for shield bash deflect
    s.noise(0, .03, .22, 'highpass', 2400, .4);
    s.tone(0, .3, 1480, 920, .18, 'triangle');
  } },
  splat: { db: -27, make: s => {           // paint, foam or a cream pie lands
    s.noise(0, .09, .45, 'lowpass', 900, .8, .001, 1.5);
    s.noise(.02, .15, .16, 'bandpass', 430, 1.2, .004, 1.8);
    s.tone(0, .07, 190, 70, .28, 'sine');
  } },
  water_burst: { db: -14, on: 'boom', room: .25, make: s => {      // a balloon full of water (water.js): the rubber snaps, the water slaps down and flies up, and comes down again like a shower
    const r = Math.random; s.noise(0, .005, 1.3, 'highpass', 2200, .6, .0002, 0); s.noise(.001, .03, .8, 'bandpass', 1300, .8, .0003, 1.6); s.noise(.004, .11, 1.1, 'lowpass', 700, .7, .002, 1.3); s.tone(0, .15, 130, 46, .5, 'sine');
    s.sweep(.004, .34, 1.35, 'lowpass', 9500, 1300, .5, 1.4); s.sweep(.02, .5, .6, 'bandpass', 3800, 1100, .6, 1.3); s.noise(.1, 1.25, .3, 'bandpass', 2500, .4, .3, 1.2); s.noise(.2, 1.1, .13, 'highpass', 4300, .5, .25, 1.3);
    for (let i = 0; i < 150; i++) { const at = .28 + 1.25 * r() ** .9, k = r(); s.noise(at, .005 + .011 * r(), (.1 + .4 * k) * (1.1 - (at - .28) / 1.4), 'bandpass', 1100 + 4600 * r() ** 2, 3 + 7 * r(), .0004, 1.4); }
  } },
  melon_burst: { db: -13, on: 'boom', room: .25, make: s => {      // a watermelon (melon.js): the rind cracks, it is hollow for a moment, then wet; and then the pieces come down one after the other
    const r = Math.random; s.noise(0, .007, 1.4, 'bandpass', 1700, .7, .0002, 0); s.noise(.006, .02, .9, 'bandpass', 900, 1.1, .0004, 1.2); s.noise(.002, .09, 1.2, 'lowpass', 460, 1, .001, 1.5); s.tone(0, .13, 175, 58, .55, 'sine');
    s.sweep(.008, .26, 1.2, 'lowpass', 6200, 620, .7, 1.4); s.sweep(.03, .34, .5, 'bandpass', 2600, 700, .8, 1.3); s.noise(.12, .7, .14, 'bandpass', 2100, .5, .1, 1.4);
    for (let i = 0; i < 30; i++) { const at = .3 + .85 * r(), k = r(); s.noise(at, .018 + .035 * k, (.12 + .34 * k) * (1.25 - at), 'lowpass', 420 + 900 * r(), .9, .0008, 1.6); s.noise(at, .006, (.1 + .2 * k) * (1.25 - at), 'bandpass', 1800 + 1600 * r(), .8, .0003, 1); }
  } },
  // the balisong (balisong.js): a handle strikes the blade or the other handle; the whole of it goes through the air
  bali_snap: { db: -22, make: s => { s.clack(0, .9, 2500 + Math.random() * 500, .022); s.noise(.001, .012, .5, 'bandpass', 5200, 1.2, .0002, 1.6); s.noise(.016, .010, .22, 'bandpass', 3400, 1.4, .0003, 1.8); } },
  bali_air: { db: -31, make: s => { s.noise(0, .13, .5, 'bandpass', 1500, .8, .045, 1.2); s.noise(.01, .10, .3, 'highpass', 3600, .6, .04, 1.4); } },
  // a cat's paw (cat-claws.js): the claws slide out, all of them or only one; they go through the air; they go down a wall, four at a time and never evenly; they catch in somebody's clothes
  claw_out: { db: -27, make: s => { for (let i = 0; i < 5; i++) { const t = i * .014 + Math.random() * .006; s.noise(t, .010, .8, 'bandpass', 5200 + 700 * i, 3, .0004, .8); s.noise(t + .004, .016, .3, 'highpass', 7000, .7, .001, .6); } } },
  claw_tick: { db: -30, make: s => { s.noise(0, .009, .9, 'bandpass', 5600, 3.2, .0004, .8); s.noise(.004, .018, .3, 'highpass', 7200, .7, .001, .6); } },
  claw_rake: { db: -28, make: s => { s.noise(0, .13, .5, 'bandpass', 1300, .7, .035, .6); for (let i = 0; i < 4; i++) s.noise(.028 + i * .009, .075, .20, 'bandpass', 4200 + 900 * i, 5, .022, .9); } },
  claw_whet: { db: -27, make: s => { for (let i = 0; i < 26; i++) { const t = i * .0088 + Math.random() * .004; s.noise(t, .012, (.25 + .5 * Math.random()) * Math.sin((i + 1) / 27 * Math.PI), 'bandpass', 3000 + 60 * i + 900 * Math.random(), 4, .0008, 1); } s.noise(0, .22, .22, 'bandpass', 5200, .8, .05, 1.2); } },
  claw_wall: { db: -24, make: s => { for (let i = 0; i < 22; i++) { const t = i * .0072 + Math.random() * .004; s.noise(t, .011, .30 + .5 * Math.random(), 'bandpass', 2300 + 2600 * Math.random(), 2.4, .0006, 1.2); } s.noise(0, .17, .28, 'highpass', 3000, .6, .008, 1.4); s.noise(0, .10, .3, 'lowpass', 420, .7, .004, .8); } },
  claw_hit: { db: -25, make: s => { for (let i = 0; i < 9; i++) s.noise(i * .0075 + Math.random() * .003, .010, .5 + .4 * Math.random(), 'bandpass', 1700 + 1500 * Math.random(), 1.8, .0005, 1); s.noise(.002, .075, .45, 'bandpass', 2600, .8, .004, 1.6); } },
  // antimatter (negative.js): everything is drawn in, higher and higher, and then there is a crack. anti_end: somebody is taken out by it, and it thunders. And the rifle that comes apart and shuts again
  anti_hit: { db: -18, on: 'boom', room: .2, make: s => {
    for (let i = 0; i < 9; i++) s.noise(i * .024, .036, .05 + .5 * (i / 8) ** 2, 'bandpass', 400 * 1.37 ** i, 1, .028, 0);
    s.noise(.25, .005, 1.4, 'highpass', 2600, .6, .0001, 0); s.noise(.251, .06, 1.1, 'bandpass', 1300, .7, .0003, 1.8); s.tone(.251, .17, 185, 46, .8, 'sine'); s.noise(.256, .4, .24, 'lowpass', 520, .7, .004, 1.5);
  } },
  anti_end: { db: -11, on: 'boom', room: .3, make: s => {
    for (let i = 0; i < 17; i++) s.noise(i * .033, .05, .03 + .6 * (i / 16) ** 2.2, 'bandpass', 210 * 1.24 ** i, .9, .04, 0);
    const t = .575; s.noise(t, .006, 1.7, 'highpass', 2400, .6, .0001, 0); s.noise(t + .001, .1, 1.35, 'lowpass', 900, .8, .0005, 1.3); s.sweep(t, .5, 1.25, 'lowpass', 8200, 180, .7, 1.3); s.tone(t, .45, 120, 30, 1, 'sine'); s.noise(t + .1, 1.4, .36, 'lowpass', 250, .7, .12, 1.2); s.noise(t + .02, .5, .16, 'highpass', 3800, .5, .01, 1.7);
  } },
  anti_open: { db: -23, make: s => { for (let i = 0; i < 6; i++) s.clack(.02 + i * .052, .42 + .06 * i, 760 + 170 * i, .04); s.noise(0, .42, .1, 'bandpass', 3400, .5, .2, 1.1); } },
  anti_shut: { db: -23, make: s => { for (let i = 0; i < 5; i++) s.clack(i * .03, .7 - .05 * i, 1400 - 180 * i, .045); } },
  balloon: { db: -25, make: s => {         // one bursts (party-decor.js)
    s.noise(0, .03, .9, 'highpass', 1400, .7, .0003, 1.6);
    s.tone(0, .05, 560, 170, .5, 'triangle');
    s.noise(.012, .1, .1, 'bandpass', 2400, 1);
  } },
  vampire_slash: { db: -25, make: s => {   // Wet squelch + bloody chime
    s.noise(0, .1, .22, 'lowpass', 800, .7);
    s.tone(.04, .1, 880, 220, .1, 'sine');
  } },
  instakill_zip: { db: -25, make: s => {   // Quick zip for knife stealth stab
    s.noise(0, .04, .2, 'highpass', 3000, .5);
    s.tone(0, .07, 1980, 380, .1, 'sawtooth');
  } },
  silent_kill: { db: -34, make: s => s.noise(0, .18, .06, 'lowpass', 300, .6) },   // Garrote — barely audible thud + breath
  spin_revup: { db: -26, make: s => {   // Chainsaw revup-style for spin abilities (yoyo, screwdriver, nunchucks)
    s.tone(0, .2, 320, 540, .12, 'sawtooth');
    s.noise(0, .2, .1, 'bandpass', 760, .9);
  } },
  heavy_buff: { db: -26, make: s => {   // Generic "heavy swing buff active" cue — low resonant pulse
    s.tone(0, .18, 88, 132, .2, 'sine');
    s.tone(.04, .12, 220, 110, .1, 'triangle');
  } },
  pull_yank: { db: -25, make: s => {   // Cane yank — whoosh + thud
    s.noise(0, .18, .2, 'bandpass', 480, 1.2);
    s.tone(.06, .1, 220, 80, .16, 'sine');
  } },
  heal: { db: -25, on: 'cue', make: s => {
    s.tone(0, .22, 660, 990, .18, 'sine');
    s.tone(.06, .16, 1320, 1760, .12, 'triangle');
    s.noise(0, .18, .08, 'lowpass', 380, .5);
  } },
  inject: { db: -27, on: 'cue', make: s => {
    s.noise(0, .1, .18, 'highpass', 1800, .6);
    s.tone(.04, .1, 520, 200, .12, 'sawtooth');
  } },
  ammo_refill: { db: -27, on: 'cue', make: s => {
    s.noise(0, .06, .2, 'highpass', 2200, .4);
    s.tone(0, .1, 420, 240, .14, 'triangle');
    s.tone(.1, .08, 320, 180, .1, 'square');
  } },
  smoke_hiss: { db: -27, make: s => {
    s.noise(0, .4, .26, 'bandpass', 2400, .8);
    s.noise(0, .4, .1, 'lowpass', 600, .5);
  } },
  hurt: { db: -19, on: 'cue', make: s => {   // a round lands on you: a dull knock, with a little cloth in it
    s.tone(0, .1, 190, 62, .42, 'sine');
    s.noise(0, .055, .34, 'lowpass', 900, .7, .0008, 1.6);
  } },
  slide: { db: -31, make: s => {   // soles skidding, slower and slower
    s.sweep(0, .5, .26, 'bandpass', 1500, 380, .8, 1.3);
    s.noise(0, .06, .24, 'lowpass', 420, .7);
  } },
  draw: { db: -31, make: s => {   // whatever you reach for coming up into your hands
    s.sweep(0, .11, .2, 'bandpass', 700, 2100, .9, 1.2);
    s.clack(.075, .2, 1150, .028);
  } },
  dry_fire: { db: -28, on: 'cue', make: s => s.tone(0, .025, 2200, 1600, .16, 'square') },
  mine_arm: { db: -29, make: s => {
    s.tone(0, .04, 1320, 1320, .12, 'square');
    s.tone(.12, .04, 1320, 1320, .12, 'square');
  } },
  bounce: { db: -24, make: s => s.tone(0, .18, 220, 880, .22, 'sine') },
  drone_launch: { db: -27, make: s => {
    s.noise(0, .5, .2, 'bandpass', 1800, .9);
    s.tone(0, .5, 240, 540, .1, 'sawtooth');
  } },
  emp_zap: { db: -23, make: s => {
    s.tone(0, .16, 80, 110, .22, 'square');
    s.noise(0, .16, .3, 'highpass', 2400, .5);
  } },
  shield_up: { db: -25, make: s => {
    s.tone(0, .32, 220, 440, .2, 'sine');
    s.tone(.04, .28, 660, 880, .1, 'triangle');
  } },
  incoming_siren: { db: -22, on: 'boom', make: s => {
    s.tone(0, .18, 1200, 1800, .16, 'triangle');
    s.tone(.22, .18, 1200, 1800, .16, 'triangle');
    s.tone(.44, .18, 1200, 1800, .16, 'triangle');
  } },
  flashbang: { db: -16, on: 'boom', room: .2, make: s => {
    s.noise(0, .08, .4, 'highpass', 3200, .5);
    s.tone(0, .05, 2200, 1200, .2, 'sine');      // no ring here: only whoever is caught hears one (flashDeafen)
  } },
  thermite_ignite: { db: -23, make: s => {
    s.noise(0, .4, .3, 'bandpass', 1200, .7);
    s.tone(0, .25, 180, 360, .14, 'sawtooth');
  } },
  radar_ping: { db: -27, on: 'cue', make: s => {
    s.tone(0, .32, 1480, 980, .16, 'sine');
    s.tone(.05, .22, 2480, 1980, .08, 'triangle');
  } },
  air_drop: { db: -23, on: 'boom', make: s => {
    s.tone(0, .4, 320, 240, .22, 'sawtooth');
    s.tone(0, .4, 160, 120, .18, 'sine');
  } },
  nuke_siren: { db: -19, on: 'boom', make: s => {
    s.tone(0, 1.2, 220, 880, .32, 'sawtooth');
    s.tone(0, 1.2, 110, 440, .22, 'sine');
  } },
  nuke_fall: { db: -24, on: 'boom', make: s => {                       // the bomb on its way down: a whistle that sinks, and the air round it
    s.tone(0, 1.5, 1900, 420, .2, 'sine');
    s.tone(.02, 1.45, 1935, 432, .1, 'triangle');
    s.sweep(0, 1.5, .3, 'bandpass', 2600, 700, 1.4, .4);
  } },
  nuke_boom: { db: -13, on: 'boom', room: .4, make: s => {             // what comes under and after the crack of the explosion: weight, and a rumble that does not want to end
    s.noise(0, .02, .7, 'bandpass', 1500, .5, .0002, 0);
    s.sweep(0, .4, 1, 'lowpass', 3800, 150, .8, 1.1);
    s.noise(.02, 1.5, .8, 'lowpass', 280, .7, .004, 1.5);
    s.tone(0, .4, 86, 30, .28, 'triangle');
    s.noise(.15, 5.4, .5, 'lowpass', 135, .6, .25, 1.2);
    s.noise(1, 3.4, .2, 'lowpass', 460, .5, .6, 1.3);                  // the wind that comes back
  } },
  mega_boom: { db: -11, on: 'boom', room: .5, make: s => {             // the same from ten times as much: it comes in three blows and rolls round the hills for ten seconds
    for (const [at, level] of [[0, 1], [.42, .7], [1.05, .5]]) { s.sweep(at, .9, level, 'lowpass', 3400, 110, .8, 1); s.tone(at, 1.3, 78, 20, .6 * level, 'sine'); }
    s.noise(.02, 3.2, .8, 'lowpass', 230, .7, .01, 1.3);
    s.noise(.3, 10, .6, 'lowpass', 105, .6, .4, 1.1);
    s.noise(2, 6, .2, 'lowpass', 420, .5, 1.2, 1.2);
  } },
  nuke_wave: { db: -13, on: 'boom', room: .3, make: s => {             // its shock wave goes over you: one blow, then all the air that rushes after it
    s.noise(0, .03, .9, 'lowpass', 1400, .6, .0004, 0);
    s.tone(0, .5, 105, 25, .55, 'sine');
    s.sweep(.01, .7, .9, 'lowpass', 2600, 170, .7, .9);
    s.sweep(.08, 2.4, .5, 'bandpass', 1300, 260, .7, 1.2);
    s.noise(.3, 2.2, .22, 'highpass', 2400, .5, .3, 1.6);              // grit in it
  } },
  antimatter_fall: { db: -17, on: 'boom', make: s => {                 // everything falls into it: air from all sides, notes that climb over each other, and then, for a moment, nothing
    s.noise(0, 2.85, .5, 'bandpass', 420, .7, 2.6, 0); s.noise(.6, 2.25, .3, 'highpass', 2600, .5, 2.1, 0);
    for (const [at, secs, from, to, level] of [[0, 1, 48, 80, .2], [.7, 1, 80, 170, .26], [1.4, .9, 170, 400, .3], [2.05, .78, 400, 1500, .32]]) { s.tone(at, secs, from, to, level, 'sine'); s.tone(at, secs, from * 1.51, to * 1.49, level * .4, 'triangle'); }
  } },
  antimatter_boom: { db: -12, on: 'boom', room: .5, make: s => {       // a crack like all the glass in the world, a weight that drops out of hearing, and a chord that hangs in the air after it
    s.noise(0, .035, 1, 'highpass', 2600, .5, .0002, 0);
    s.sweep(0, 1, 1, 'lowpass', 6200, 110, .8, .9);
    s.tone(0, 1.7, 74, 20, .6, 'sine'); s.tone(.02, .8, 150, 38, .3, 'triangle');
    s.noise(.1, 6.4, .55, 'lowpass', 125, .6, .2, 1.1);
    for (const [at, hz] of [[.3, 392], [.45, 587], [.65, 880], [.9, 1175]]) s.tone(at, 5.2, hz, hz * .985, .04, 'sine');
  } },
  pad_key: { db: -34, make: s => { s.tone(0, .055, 1240, 1240, .2, 'square'); } },
  pad_yes: { db: -29, make: s => { [880, 1175, 1760].forEach((hz, i) => s.tone(i * .1, .16, hz, hz, .2, 'square')); } },
  pad_no: { db: -29, make: s => { for (const at of [0, .17]) s.tone(at, .14, 175, 160, .3, 'sawtooth'); } },
  c4_place: { db: -29, make: s => {
    s.tone(0, .03, 1200, 800, .16, 'square');
    s.tone(.08, .03, 1200, 800, .16, 'square');
  } },
  quack: { db: -24, make: s => {
    s.tone(0, .12, 480, 320, .24, 'sawtooth');
    s.tone(.1, .1, 420, 280, .2, 'sawtooth');
  } },
  siren_loop: { db: -23, make: s => {
    s.tone(0, .18, 480, 880, .22, 'sawtooth');
    s.tone(.2, .18, 480, 880, .22, 'sawtooth');
  } },
  confetti_blast: { db: -23, make: s => {
    for (let i = 0; i < 6; i++) {
      s.tone(i * .04, .05, 600 + Math.random() * 1200, 200, .1, 'square');
    }
    s.noise(0, .12, .2, 'highpass', 2400, .5);
  } },
  // Firecrackers. One of them is all edge: a crack, hardly any weight, a slap off the walls (kind: four of them, or it is a machine). The thick one is a bang, and then its stars go off one by one.
  cracker: { db: -20, on: 'boom', room: .16, by: 'kind', make: s => {
    s.noise(0, .004, 1.5, 'bandpass', 3600 + Math.random() * 1600, .5, .0002, 0);
    s.sweep(0, .03, 1, 'lowpass', 9500, 1100, .8, 1.2);
    s.noise(0, .02, .7, 'bandpass', 1700 + Math.random() * 600, .7, .0004, 1.8);
    s.tone(0, .026, 430, 150, .3, 'triangle');
    s.noise(.01, .15 + Math.random() * .08, .15, 'lowpass', 1300, .5, .004, 1.3);
  } },
  cracker_last: { db: -15, on: 'boom', room: .3, make: s => {
    s.noise(0, .006, 1.5, 'bandpass', 3300, .5, .0002, 0); s.sweep(0, .07, 1.1, 'lowpass', 9000, 700, .8, 1.1);
    s.noise(.002, .06, .8, 'bandpass', 1250, .7, .0006, 1.8); s.tone(0, .07, 230, 80, .3, 'triangle');
    s.noise(.03, .5, .13, 'lowpass', 900, .5, .01, 1.2); crackles(s, 34, .55, .65, .26); s.noise(.04, .9, .05, 'highpass', 5200, .5, .1, 1.2);
  } },
  cracker_fat: { db: -12, on: 'boom', room: .45, make: s => {              // the fat one: a crack that goes through your head, hardly any weight under it (that is what bombs have), the street that throws it back, and then a hundred stars, one by one
    s.noise(0, .007, 1.7, 'bandpass', 2900, .45, .0002, 0); s.noise(0, .04, 1, 'highpass', 2600, .5, .0002, 2);
    s.sweep(0, .1, 1.2, 'lowpass', 11000, 600, .8, 1.05); s.noise(.002, .09, .9, 'bandpass', 950, .7, .0006, 1.7); s.tone(0, .1, 190, 58, .4, 'triangle');
    for (const [at, level, hz] of [[.13, .34, 1900], [.24, .22, 1300], [.41, .13, 900]]) { s.noise(at, .01, level, 'bandpass', hz * 1.6, .6, .0004, .6); s.noise(at, .13, level * .6, 'lowpass', hz, .5, .003, 1.5); }
    s.noise(.05, 1.9, .085, 'highpass', 5000, .5, .12, 1.1); crackles(s, 120, .8, 1.25, .3);
  } },
  cracker_fuse: { db: -31, make: s => {                                  // it hisses and spits
    s.noise(0, 1.5, .34, 'highpass', 4200, .6, .05, .4);
    for (let i = 0; i < 32; i++) s.noise(Math.random() * 1.4, .004 + Math.random() * .008, .2 + Math.random() * .4, 'bandpass', 3000 + Math.random() * 4000, 1.4, .0002, 1);
  } },
  grenade_throw: { db: -27, make: s => {
    s.noise(0, .18, .28, 'bandpass', 620, .9);
    s.tone(0, .1, 360, 180, .1, 'sine');
  } },
  explosion: { db: -15, on: 'boom', room: .3, make: s => {
    // No oscillator carries it (that is a note) and nothing glides for long (that is a whoosh): gas is done expanding almost at once.
    // Detonation: instant and wide.
    s.noise(0, .01, .7, 'bandpass', 1800, .5, .0002, 0);
    // The fireball, collapsing fast.
    s.sweep(0, .14, .95, 'lowpass', 5000, 240, .8, 1.1);
    // The body. Static — this is where the weight is, and it must not glide.
    s.noise(.01, .3, .62, 'lowpass', 420, .7, .002, 1.5);
    // A brief punch for the chest. Quiet, or the whole thing turns into a note.
    s.tone(0, .1, 120, 44, .16, 'triangle');
    // Rumble rolling away.
    s.noise(.05, 1.1, .22, 'lowpass', 260, .6, .02, 1.1);
    // Rubble: a wash with a few real impacts in it. Many separate taps sound like somebody knocking on a door.
    s.noise(.06, .45, .13, 'bandpass', 1100, .7, .01, 2);
    for (let i = 0; i < 4; i++) {
      s.noise(.09 + Math.random() * .34, .01 + Math.random() * .016, .045 + Math.random() * .04, 'bandpass', 800 + Math.random() * 1800, 1.6, .0003, 2.4);
    }
  } },
  click: { db: -30, on: 'cue', make: s => s.sfx(0, 'click') },
  reload_finish: { db: -27, make: s => s.clack(0, .8, 560, .075) },
  laser: { db: -25, make: s => { s.tone(0, .09, 2400, 500, .3, 'sawtooth'); s.noise(0, .01, .2, 'highpass', 4000, .6, .0002, 0); } },
  bullet_whiz: { db: -24, make: s => { s.sweep(0, .16, .5, 'bandpass', 4200, 900, 1.6, 1.2); s.noise(0, .012, .3, 'highpass', 3500, .6, .0002, 0); } },   // one that went past your head
  thud: { db: -32, make: s => { s.noise(0, .1, .1, 'lowpass', 400, .6); s.tone(0, .08, 110, 60, .08, 'sine'); } },   // a name that is not in this table
};
