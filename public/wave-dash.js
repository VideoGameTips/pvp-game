// 〰️ WAVE DASH: hold to rise, let go to dive, and stay between the spikes for as long as you can.
// Fetched when somebody opens it (mode_wave_dash in packs.js). It is drawn in a canvas of its own over the whole page, so the 3D world is not
// drawn meanwhile. Lengths are pixels of the page, times are seconds; everything runs on wave.t, which stands still under an open window.
(() => {
  const wave = window.PVP_WAVE = {
    canvas: null, ctx: null, menu: null, w: 1, h: 1, dpr: 1,
    holding: false, keys: new Set(), fingers: new Set(),
    t: 0, px: 0, y: 0, vy: 0, dist: 0,
    best: Number(localStorage.getItem('pvp_wave_dash_best') || 0),
    trail: [], trailTheme: localStorage.getItem('pvp_wave_trail') || 'comet',
    things: [], nextX: 0, gapY: 0, spawned: 0,          // what comes at you; where the next one goes; the middle of its gap
    run: null, bossAt: 0,                               // things come in runs of one idea: { left, kinds, theme }
    glow: 0, glowAt: 0, lastGlow: -9,                   // the background lights up for a moment
    said: 0, demonSaid: false, extreme: false, slashes: [], crash: 0,
    waiting: true, over: false,                         // nothing comes at you until your first press; the last picture stays behind the results
  };
  const RISE = 410, SIZE = 7, MARGIN = 18;              // how fast you rise and dive; how big you are; how near the edge is the end

  const TRAILS = {
    comet: { name: 'COMET', hues: [184, 214, 274], glow: '#66f7ff' }, inferno: { name: 'INFERNO', hues: [8, 34, 54], glow: '#ff7848' },
    toxic: { name: 'TOXIC', hues: [92, 132, 164], glow: '#7cff55' }, royal: { name: 'ROYAL', hues: [270, 302, 334], glow: '#d06cff' },
    void: { name: 'VOID', hues: [210, 250, 325], glow: '#8aa8ff' },
  };
  const THEMES = {
    cyan: { hues: [184, 204], bg: ['#080a14', '#101b32', '#090b12'], line: '102,247,255' },
    red: { hues: [0, 10, 350], bg: ['#160506', '#321015', '#100508'], line: '255,70,70' },
    violet: { hues: [274, 300], bg: ['#090716', '#211138', '#0c0714'], line: '210,112,255' },
    amber: { hues: [32, 48], bg: ['#130b05', '#2e1b08', '#100804'], line: '255,184,80' },
    green: { hues: [96, 132], bg: ['#06120a', '#102a17', '#071009'], line: '124,255,85' },
    white: { hues: [205, 225], bg: ['#11131a', '#262b36', '#0d0f15'], line: '220,235,255' },
    black: { hues: [250, 286], bg: ['#020204', '#070711', '#010104'], line: '130,120,190' },
  };
  // [kinds, theme, at least, at most, how likely (p: how far you are, 0 to 1; d: demon mode, 0 to 1; x: extreme demon, 0 or 1)]
  const RUNS = [
    [['top', 'bottom'], 'cyan', 6, 10, () => 1.2],
    [['pinch', 'diamonds'], 'white', 5, 8, () => 1],
    [['spinner', 'sweep'], 'violet', 5, 8, p => p > .25 ? .95 : .35],
    [['shooter', 'burst'], 'amber', 4, 7, p => p > .34 ? .82 : .16],
    [['sword', 'zone'], 'red', 4, 6, p => p > .45 ? .68 : .06],
    [['mines', 'diamonds'], 'green', 4, 6, p => p > .55 ? .46 : .02],
    [['dark', 'mines'], 'black', 3, 5, p => p > .68 ? .14 : 0],
    [['claws', 'jaws'], 'green', 4, 6, (p, d, x) => d > .18 || x ? .4 + d * .55 + x * .45 : 0],
    [['saws', 'spinner'], 'red', 4, 6, (p, d, x) => d > .18 || x ? .34 + d * .48 + x * .36 : 0],
    [['sniper', 'pinch'], 'amber', 3, 5, (p, d, x) => d > .18 || x ? .26 + d * .36 + x * .3 : 0],
    [['sword', 'saws'], 'red', 3, 5, (p, d, x) => x * .7],
    [['sniper', 'burst'], 'red', 3, 5, (p, d, x) => x * .62],
    [['dark', 'sniper'], 'black', 3, 4, (p, d, x) => x * .18],
  ];

  // ── how hard ──
  function hardness() {
    const early = Math.min(1, wave.dist / 5200), late = Math.min(1, wave.dist / 14000), demon = Math.min(1, Math.max(0, (wave.dist - 18000) / 24000)), x = wave.extreme ? 1 : 0;
    return {
      speed: 340 + 150 * early + 55 * late + 90 * demon + 155 * x,
      gap: Math.max(92, wave.h * (.42 - .12 * early - .06 * demon - .07 * x)),
      spacing: Math.max(108, 286 - 68 * early - 42 * demon - 52 * x),
      width: 92 + 38 * early + 18 * demon + 34 * x,
      size: 78 + 42 * early + 28 * demon + 38 * x,
      demon, x,
    };
  }
  function nextRun(d) {
    const p = Math.min(1, wave.dist / 6500);
    if (p < .16) { wave.run = { left: 7, kinds: RUNS[0][0], theme: 'cyan' }; return; }
    const odds = RUNS.map(r => r[4](p, d.demon, d.x));
    let roll = Math.random() * odds.reduce((a, b) => a + b), at = 0;
    while (at < RUNS.length - 1 && (roll -= odds[at]) > 0) at++;
    const [kinds, theme, least, most] = RUNS[at];
    wave.run = { left: Math.max(2, Math.round((least + Math.floor(Math.random() * (most - least + 1))) * (d.x ? .82 : 1))), kinds, theme };
  }
  function addThing() {
    const d = hardness();
    wave.spawned++;
    // The next gap is never farther up or down than you can fly on the way there.
    const reach = d.spacing / d.speed * RISE * .96, edge = d.gap * .55 + 28;
    const drift = wave.spawned % 3 === 0 ? (wave.gapY < wave.h * .5 ? 1 : -1) * (.58 + Math.random() * .36) * reach : (Math.random() * 2 - 1) * reach * .82;
    wave.gapY = Math.max(edge, Math.min(wave.h - edge, wave.gapY + drift));
    let kind, theme;
    if (wave.dist >= wave.bossAt && wave.spawned % (d.x ? 3 : 5) === 0) {
      kind = 'boss'; theme = 'violet';
      wave.bossAt = wave.dist + (d.x ? 2500 : 6400) + Math.random() * (d.x ? 1700 : 3800);
    } else {
      if (!wave.run?.left) nextRun(d);
      wave.run.left--; theme = wave.run.theme;
      kind = wave.run.kinds[(wave.spawned + (Math.random() < .72 ? 0 : 1)) % 2];
    }
    const hues = THEMES[theme].hues;
    wave.things.push({
      kind, theme, x: wave.nextX, w: d.width, gapY: wave.gapY, gapH: d.gap, size: d.size, hue: hues[Math.floor(Math.random() * hues.length)] + (Math.random() - .5) * 16,
      spin: Math.random() * Math.PI, phase: Math.random() * Math.PI * 2, fired: false, shots: [], beam: null, clock: 0, pattern: Math.floor(Math.random() * 3),
    });
    wave.nextX += d.spacing + Math.random() * 46;
  }

  // ── a pen ──
  let pen = null;
  const color = (hue, light = 57, alpha = 1) => `hsla(${hue}, 92%, ${light}%, ${alpha})`;
  function shape(points, fill, edge = 'rgba(255,255,255,.55)', width = 2) {
    pen.beginPath();
    for (let i = 0; i < points.length; i += 2) pen.lineTo(points[i], points[i + 1]);
    pen.closePath();
    if (fill) { pen.fillStyle = fill; pen.fill(); }
    if (edge) { pen.strokeStyle = edge; pen.lineWidth = width; pen.stroke(); }
  }
  function disc(x, y, r, fill, edge, width = 2) {
    pen.beginPath(); pen.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { pen.fillStyle = fill; pen.fill(); }
    if (edge) { pen.strokeStyle = edge; pen.lineWidth = width; pen.stroke(); }
  }
  function line(ax, ay, bx, by, ...strokes) {            // strokes: width, color, width, color… the widest first: that is what makes it glow
    pen.beginPath(); pen.moveTo(ax, ay); pen.lineTo(bx, by);
    for (let i = 0; i < strokes.length; i += 2) { pen.lineWidth = strokes[i]; pen.strokeStyle = strokes[i + 1]; pen.stroke(); }
  }
  const placed = (x, y, turn, draw) => { pen.save(); pen.translate(x, y); pen.rotate(turn); draw(); pen.restore(); };
  // A soft ball of light, painted once for each colour.
  const balls = new Map();
  function ball(x, y, r, hue, alpha) {
    const key = Math.round(hue / 12) * 12;
    let pic = balls.get(key);
    if (!pic) {
      pic = document.createElement('canvas'); pic.width = pic.height = 64;
      const c = pic.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, color(key, 78)); g.addColorStop(.4, color(key + 20, 58, .45)); g.addColorStop(1, color(key + 50, 48, 0));
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      balls.set(key, pic);
    }
    pen.globalAlpha = alpha; pen.drawImage(pic, x - r, y - r, r * 2, r * 2); pen.globalAlpha = 1;
  }

  // ── is it hit? ──
  const nearLine = (x, y, ax, ay, bx, by) => {
    const vx = bx - ax, vy = by - ay, at = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / Math.max(1, vx * vx + vy * vy)));
    return Math.hypot(x - ax - vx * at, y - ay - vy * at);
  };
  const inDiamond = (cx, cy, rx, ry) => Math.abs(wave.px - cx) / (rx + SIZE) + Math.abs(wave.y - cy) / (ry + SIZE) < 1;
  const inColumn = o => wave.px + SIZE >= o.x && wave.px - SIZE <= o.x + o.w;
  const spikeReach = o => Math.max(0, 1 - Math.abs(wave.px - o.x - o.w / 2) / (o.w / 2));
  const shotHits = s => s.life > 0 && (s.beam ? nearLine(wave.px, wave.y, s.x - s.vx * .12, s.y - s.vy * .12, s.x, s.y) : Math.hypot(wave.px - s.x, wave.y - s.y)) < SIZE + s.r;

  const topOf = o => o.gapY - o.gapH / 2, bottomOf = o => o.gapY + o.gapH / 2, middle = o => o.x + o.w / 2;
  const diamondsOf = o => [Math.max(52, topOf(o) - o.size * .42), Math.min(wave.h - 52, bottomOf(o) + o.size * .42)];
  const wobble = (o, speed) => (Math.sin(wave.t * speed + o.phase) + 1) / 2;
  const sweepOf = o => {
    const at = wave.t * 3.2 + o.phase, len = Math.min(210, o.gapH * 1.28) / 2, turn = Math.sin(wave.t * 2.72 + o.phase) * .92;
    const y = o.gapY + Math.sin(at) * o.gapH * .34, dx = Math.cos(turn) * len, dy = Math.sin(turn) * len;
    return [middle(o) - dx, y - dy, middle(o) + dx, y + dy];
  };
  const swordOf = o => {
    const down = Math.sin(o.phase) > 0, slam = wobble(o, 7.2) ** 3.2, from = down ? topOf(o) - 34 : bottomOf(o) + 34, len = o.gapH * (.35 + slam * 1.35);
    return { x: o.x + o.w * (.42 + .14 * Math.sin(o.phase)), from, to: down ? from + len : from - len, live: slam > .54 };
  };
  const zoneOf = o => ({ y: o.gapY + Math.sin(o.phase * 1.7) * o.gapH * .24, half: 12 + o.size * .04, live: wobble(o, 5.6) > .68 });
  const minesOf = o => {
    const pulse = Math.sin(wave.t * 4 + o.phase) * 8;
    return [[o.x + o.w * .34, topOf(o) + o.size * .24 + pulse], [o.x + o.w * .68, o.gapY], [o.x + o.w * .34, bottomOf(o) - o.size * .24 - pulse]];
  };
  const sawsOf = o => [0, 1, 2].map(i => [o.x + o.w * (.22 + i * .28), o.gapY + Math.sin(wave.t * 6 + o.phase + i * 1.7) * o.gapH * .22]);
  const clawGap = o => o.gapH * (.48 - wobble(o, 7.44) * .28), jawGap = o => o.gapH * (.5 - wobble(o, 5.25) ** 2.2 * .3);
  const bossOf = o => {
    const size = o.size * (wave.extreme ? 1.58 : 1.36);
    return { size, x: Math.min(middle(o), wave.w - Math.max(104, size * .58)), y: Math.max(72, Math.min(wave.h - 72, o.gapY)) };
  };

  // ── what comes at you: hit(o) and draw(o); act(o, dt) for those that do something of their own ──
  const spike = (o, base, tip) => {
    if (Math.abs(tip - base) <= 8) return;
    shape([o.x, base, o.x + o.w, base, middle(o), tip], color(o.hue));
    shape([middle(o), tip, o.x + o.w * .64, base, o.x + o.w * .52, base], 'rgba(255,255,255,.22)', null);
  };
  const diamond = (x, y, o, turn, hue) => placed(x, y, turn * .22, () => {
    const rx = o.size * .72, ry = o.size * .54;
    shape([0, -ry, rx, 0, 0, ry, -rx, 0], color(hue));
    shape([0, -ry, rx * .28, 0, 0, ry * .36], 'rgba(255,255,255,.2)', null);
  });
  const teeth = (o, y, up, count, half, long, fill) => {
    for (let i = 0; i < count; i++) {
      const x = o.x + half + 2 + i * (o.w - half * 2 - 4) / (count - 1), root = y + (up ? long : -long);
      shape([x - half, root, x + half, root, x, y], fill);
    }
  };
  // Two walls that close in on the middle: what is solid is what kills you.
  const press = (o, gap, hue, light, count, half, long, tooth) => {
    const top = o.gapY - gap, bottom = o.gapY + gap;
    pen.fillStyle = color(hue, light - 22); pen.fillRect(o.x, 0, o.w, top - long); pen.fillRect(o.x, bottom + long, o.w, wave.h - bottom - long);
    line(o.x, top - long, o.x + o.w, top - long, 4, color(hue, light)); line(o.x, bottom + long, o.x + o.w, bottom + long, 4, color(hue, light));
    teeth(o, top, false, count, half, long, tooth); teeth(o, bottom, true, count, half, long, tooth);
  };
  const shot = s => {
    if (s.life <= 0) return;
    if (s.beam) line(s.x - s.vx * .16, s.y - s.vy * .16, s.x, s.y, 18, 'rgba(120,240,255,.3)', 9, 'rgba(160,250,255,.6)', 4, '#ffffff');
    else { line(s.x - s.vx * .045, s.y - s.vy * .045, s.x, s.y, 4, 'rgba(255,230,120,.38)'); ball(s.x, s.y, s.r * 2.6, s.hue, .8); disc(s.x, s.y, s.r, color(s.hue, 76)); }
  };
  const hitByShot = o => o.shots.some(shotHits);
  const turret = o => ({ x: middle(o), y: o.gapY + Math.sin(o.phase) * o.gapH * .36 });
  function shoot(o) {
    if (o.fired || o.x >= wave.w * .92 || o.x <= wave.px + 28) return;
    o.fired = true;
    const from = turret(o), beam = o.kind === 'burst', lead = (from.x - wave.px) / 760;
    const dx = wave.px - from.x, dy = wave.y + wave.vy * lead * .72 - from.y, turn = Math.atan2(dy, dx);
    const send = (a, speed, life, r) => o.shots.push({ ...from, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life, r, beam, hue: 40 });
    if (beam) send(turn, 940, .62, 8);
    else { send(turn, 760, 1.15, 8); send(turn - .16, 690, 1.05, 7); send(turn + .16, 690, 1.05, 7); }
    lightUp(); hear('laser', .4, beam ? 1.5 : 1.2);
  }
  const drawTurret = o => {
    if (!o.fired || o.shots.some(s => s.life > .15)) placed(turret(o).x, turret(o).y, 0, () => shape([18, 0, -10, -16, -18, 0, -10, 16], o.fired ? 'rgba(255,120,90,.42)' : color(o.hue + 300, 61)));
    o.shots.forEach(shot);
  };

  const KINDS = {
    top: { hit: o => inColumn(o) && wave.y - SIZE < topOf(o) * spikeReach(o), draw: o => spike(o, 0, topOf(o)) },
    bottom: { hit: o => inColumn(o) && wave.y + SIZE > wave.h + (bottomOf(o) - wave.h) * spikeReach(o), draw: o => spike(o, wave.h, bottomOf(o)) },
    pinch: { hit: o => KINDS.top.hit(o) || KINDS.bottom.hit(o), draw(o) { KINDS.top.draw(o); KINDS.bottom.draw(o); } },
    diamonds: {
      hit: o => diamondsOf(o).some(y => inDiamond(middle(o), y, o.size * .36, o.size * .27)),
      draw(o) { const [a, b] = diamondsOf(o); diamond(middle(o), a, o, o.spin, o.hue); diamond(middle(o), b, o, -o.spin, o.hue + 24); },
    },
    spinner: {
      hit(o) {
        const dx = wave.px - middle(o), dy = wave.y - o.gapY, far = Math.hypot(dx, dy);
        if (far < SIZE + 13) return true;
        if (far > o.size * .62 + SIZE) return false;
        const off = (Math.atan2(dy, dx) - wave.t * 4.5 - o.phase) / (Math.PI / 2);      // (four blades: how far from the nearest, in quarter turns)
        return Math.abs(off - Math.round(off)) * Math.PI / 2 < .13 + SIZE / Math.max(40, far);
      },
      draw: o => placed(middle(o), o.gapY, wave.t * 4.5 + o.phase, () => {
        for (let i = 0; i < 4; i++) { pen.rotate(Math.PI / 2); shape([13, -8, o.size * .62, 0, 13, 8], color(o.hue + 42, 58)); }
        disc(0, 0, 13, '#05060a', 'rgba(255,255,255,.6)');
      }),
    },
    sweep: {
      hit: o => nearLine(wave.px, wave.y, ...sweepOf(o)) < SIZE + 7,
      draw(o) {
        const [ax, ay, bx, by] = sweepOf(o);
        line(ax, ay, bx, by, 26, color(o.hue + 120, 62, .16), 16, color(o.hue + 120, 62, .3), 6, color(o.hue + 120, 66), 2, '#ffffff');
        disc(ax, ay, 7, '#e9fbff'); disc(bx, by, 7, '#e9fbff');
      },
    },
    sword: {
      hit(o) { const s = swordOf(o); return s.live && Math.abs(wave.px - s.x) <= SIZE + 13 && wave.y + SIZE > Math.min(s.from, s.to) && wave.y - SIZE < Math.max(s.from, s.to); },
      draw(o) {
        const s = swordOf(o);
        if (s.live) line(s.x, s.from, s.x, s.to, 30, 'rgba(255,70,233,.2)', 18, 'rgba(255,120,240,.5)', 6, '#ffffff');
        else { line(s.x, s.from, s.x, s.to, 8, 'rgba(255,70,233,.2)', 3, 'rgba(255,70,233,.5)'); line(s.x - 20, s.to, s.x + 20, s.to, 2, 'rgba(255,70,233,.3)'); }
        disc(s.x, s.from, 10, s.live ? '#ffffff' : '#ff9cf3');
      },
    },
    zone: {
      hit(o) { const z = zoneOf(o); return z.live && wave.px + SIZE > o.x - 12 && wave.px - SIZE < o.x + o.w + 12 && Math.abs(wave.y - z.y) < z.half + SIZE; },
      draw(o) {
        const z = zoneOf(o), x = o.x - 12, w = o.w + 24;
        shape([x, z.y - z.half, x + w, z.y - z.half, x + w, z.y + z.half, x, z.y + z.half], z.live ? 'rgba(255,40,80,.55)' : 'rgba(255,40,80,.12)', z.live ? 'rgba(255,255,255,.62)' : 'rgba(255,90,120,.45)', z.live ? 3 : 1);
        if (z.live) line(x, z.y, x + w, z.y, 5, '#ff3355');
      },
    },
    shooter: { act: shoot, hit: hitByShot, draw: drawTurret },
    burst: { act: shoot, hit: hitByShot, draw: drawTurret },
    mines: {
      hit: o => minesOf(o).some(([x, y]) => Math.hypot(wave.px - x, wave.y - y) < SIZE + 16),
      draw(o) { for (const [x, y] of minesOf(o)) { ball(x, y, 34, o.hue + 180, .35); disc(x, y, 16 + Math.sin(wave.t * 6.8 + x) * 2, color(o.hue + 180, 58), 'rgba(255,255,255,.62)'); } },
    },
    dark: { hit: () => false, draw(o) { for (let i = 0; i < 5; i++) disc(middle(o), o.gapY, o.size * (.22 + i * .08), null, 'rgba(180,180,210,.35)'); } },
    claws: { hit: o => inColumn(o) && Math.abs(wave.y - o.gapY) > clawGap(o) - SIZE, draw: o => press(o, clawGap(o), o.hue + 290, 60, 4, 11, 38, color(o.hue + 290, 62)) },
    jaws: { hit: o => inColumn(o) && Math.abs(wave.y - o.gapY) > jawGap(o) - SIZE, draw: o => press(o, jawGap(o), o.hue + 80, 48, 7, 6, 22, '#f8fff4') },
    saws: {
      hit: o => sawsOf(o).some(([x, y]) => Math.hypot(wave.px - x, wave.y - y) < SIZE + o.size * .22),
      draw(o) {
        for (const [x, y] of sawsOf(o)) placed(x, y, wave.t * 13.2 + x * .01, () => {
          const r = o.size * .22, points = [];
          for (let i = 0; i < 14; i++) { const a = i / 7 * Math.PI, rr = i % 2 ? r * .68 : r; points.push(Math.cos(a) * rr, Math.sin(a) * rr); }
          shape(points, color(o.hue + 35)); disc(0, 0, r * .25, '#05060a');
        });
      },
    },
    sniper: {        // a red line shows where, .42 s later it is a laser
      act(o, dt) {
        if (!o.fired && o.x < wave.w * .84 && o.x > wave.px + 18) {
          o.fired = true; o.beam = { y: Math.max(28, Math.min(wave.h - 28, wave.y + wave.vy * .18)), warn: .42, life: .23 };
        }
        runBeam(o, dt);
      },
      hit: o => beamHits(o, 7),
      draw(o) { drawBeam(o, 18); disc(middle(o), o.gapY, 15, o.beam?.warn <= 0 ? '#ffffff' : '#ff3366', 'rgba(255,255,255,.7)'); },
    },
    boss: {          // it stops at the right edge, fires fans of shots and a beam for about six seconds, and lets you go
      act(o, dt) {
        o.clock += dt;
        if (o.fired) o.age += dt;
        else if (o.x < wave.w * .88) { o.fired = true; o.clock = o.age = 0; hear('incoming_siren', .5); say('BOSS', 'Pattern fight.', '#ff66cc'); }
        const wait = wave.extreme ? .72 : .92, most = wave.extreme ? 14 : 10;
        if (o.fired && o.age < 5.4 && o.clock > wait && o.shots.length < most) {
          o.clock = 0;
          const b = bossOf(o), x = b.x - b.size * .42, y = b.y + Math.sin(o.age * 2.4 + o.phase) * o.gapH * .32, turn = Math.PI + Math.sin(o.age * 1.7 + o.phase) * .36;
          for (const off of [[-.38, 0, .38], [-.52, -.18, .18, .52], [-.66, 0, .66]][o.pattern])
            if (o.shots.length < most) o.shots.push({ x, y, vx: Math.cos(turn + off) * 470, vy: Math.sin(turn + off) * 470, life: 1.65, r: 7, hue: 318 });
          hear('laser', .35, .9);
          if (!o.beam && (o.pattern === 1 || Math.floor(o.age / wait) % 2 === 0))
            o.beam = { y: Math.max(42, Math.min(wave.h - 42, b.y + Math.sin(o.age * 1.15 + o.phase) * o.gapH * .48)), warn: .36, life: wave.extreme ? .34 : .26 };
        }
        runBeam(o, dt);
      },
      hit: o => { const b = bossOf(o); return inDiamond(b.x, b.y, b.size * .48, b.size * .38) || beamHits(o, 12) || hitByShot(o); },
      draw(o) {
        const { x, y, size } = bossOf(o);
        drawBeam(o, 24);
        ball(x, y, size, o.hue + 270, .4);
        shape([x, y - size * .38, x + size * .48, y, x, y + size * .38, x - size * .48, y], color(o.hue + 270, 44), 'rgba(255,255,255,.7)', 4);
        disc(x, y, size * .58 + Math.sin(wave.t * 7 + o.phase) * 6, null, 'rgba(255,80,220,.34)', 3);
        disc(x, y, size * .13 + Math.sin(wave.t * 12) * 3, '#fff');
        disc(x - size * .05 + Math.sin(wave.t * 6) * size * .03, y, size * .055, '#120018');
        for (let i = 0; i < 4; i++) {
          const a = wave.t * 1.7 + o.phase + i * Math.PI / 2;
          line(x + Math.cos(a) * size * .66, y + Math.sin(a) * size * .44, x + Math.cos(a + .38) * size * .82, y + Math.sin(a + .38) * size * .54, 2, 'rgba(255,255,255,.24)');
        }
        o.shots.forEach(shot);
      },
      gone: o => o.fired && o.age > 6.2,
    },
  };
  function runBeam(o, dt) {
    const b = o.beam;
    if (!b) return;
    if (b.warn > 0) { b.warn -= dt; if (b.warn <= 0) { lightUp(); hear('laser', .5, .7); } }
    else { b.life -= dt; if (b.life <= 0) o.beam = null; }
  }
  const beamHits = (o, half) => !!o.beam && o.beam.warn <= 0 && Math.abs(wave.y - o.beam.y) < SIZE + half;
  function drawBeam({ beam }, width) {
    if (!beam) return;
    if (beam.warn > 0) { pen.setLineDash([18, 18]); line(0, beam.y, wave.w, beam.y, 2, 'rgba(255,90,130,.75)'); pen.setLineDash([]); }
    else line(0, beam.y, wave.w, beam.y, width * 1.6, 'rgba(255,40,110,.25)', width, 'rgba(255,60,130,.8)', 5, '#ffffff');
  }
  const flying = s => s.life > 0 && s.x > -40 && s.x < wave.w + 80;
  const done = o => !o.shots.some(flying) && !o.beam && (KINDS[o.kind].gone ? KINDS[o.kind].gone(o) : o.x + o.w < -60);

  // ── one frame ──
  const hear = (name, volume, pitch = 1) => playSoundEvent(name, { volume, pitch, minGap: 120 });
  const say = (title, line, hue) => pushFeedLine(title, line, hue, true);
  // (the whole screen used to flash black and white here. A soft light instead, never more than twice a second)
  function lightUp() { if (wave.t - wave.lastGlow > .5) { wave.glow = 1; wave.lastGlow = wave.t; } }
  const score = () => Math.floor(wave.dist / 10);

  function tick(dt) {
    if (anyDialogOpen()) { wave.keys.clear(); wave.fingers.clear(); return; }     // (the settings are open: it waits)
    resize();
    wave.t += dt;
    if (wave.crash) {
      wave.crash += dt; runTrail(dt); draw();
      if (wave.crash > .75) endMatch(null, match.waveRecord ? 'A new best!' : '');
      return;
    }
    const up = wave.keys.size || wave.fingers.size;
    if (wave.waiting && !up) {
      wave.y = wave.h * .52 + Math.sin(wave.t * 2.4) * 16; wave.vy = 0;
      leaveTrail(dt); runTrail(dt); draw();
      return;
    }
    if (wave.waiting) { wave.waiting = false; wave.menu.style.display = 'none'; }
    const d = hardness();
    wave.vy = up ? -RISE : RISE;
    wave.y += wave.vy * dt; wave.dist += d.speed * dt; wave.nextX -= d.speed * dt;
    leaveTrail(dt); runTrail(dt);
    for (const o of wave.things) {
      o.x -= d.speed * dt * (o.kind === 'boss' && o.fired ? .18 : 1);
      if (o.kind === 'boss' && o.fired) o.x = Math.max(o.x, wave.w - Math.max(150, o.size * 1.12));
      KINDS[o.kind].act?.(o, dt);
      for (const s of o.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
    }
    wave.things = wave.things.filter(o => !done(o));
    while (wave.nextX < wave.w + 260) addThing();
    match.waveScore = score();
    if (wave.y < MARGIN || wave.y > wave.h - MARGIN || wave.things.some(o => KINDS[o.kind].hit(o))) crash();
    const step = Math.floor(match.waveScore / 250);
    if (step > wave.said) { wave.said = step; lightUp(); hear('radar_ping', .5, 1 + Math.min(1, step * .06)); }
    if (wave.dist > wave.glowAt) { wave.glowAt = wave.dist + 1250 + Math.random() * 1050; lightUp(); }
    if (d.demon && !wave.demonSaid) { wave.demonSaid = true; say('DEMON MODE', 'The wave is now mean on purpose.', '#ff3366'); }
    draw();
  }
  function crash() {
    wave.crash = .001;
    keepBest();
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 420, hues = TRAILS[wave.trailTheme].hues;
      wave.trail.push({ x: wave.px, y: wave.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: .35 + Math.random() * .5, r: 4 + Math.random() * 7, hue: hues[i % hues.length], loose: true });
    }
    hear('glass_shatter', .9, .8);
  }
  function keepBest() {
    if (score() <= wave.best) return;
    wave.best = score(); if (match) match.waveRecord = true;
    try { localStorage.setItem('pvp_wave_dash_best', String(wave.best)); } catch (e) {}
  }
  function leaveTrail(dt) {
    const hues = TRAILS[wave.trailTheme].hues;
    for (let i = Math.max(2, Math.min(7, Math.ceil(dt * 160))); i--;) {
      wave.trail.push({ x: wave.px - i * 4 - Math.random() * 10, y: wave.y + (Math.random() - .5) * 12, vx: -160 - Math.random() * 160, vy: -wave.vy * .05 + (Math.random() - .5) * 36,
        age: 0, life: .34 + Math.random() * .34, r: 2.4 + Math.random() * 5.8, hue: hues[Math.floor(Math.random() * hues.length)] + (Math.random() - .5) * 18 });
    }
  }
  function runTrail(dt) {
    for (const p of wave.trail) { p.x += p.vx * dt; p.y += p.vy * dt; p.age += dt; }
    wave.trail = wave.trail.filter(p => p.age < p.life).slice(-190);
  }

  // ── the picture ──
  function draw() {
    const { w, h } = wave; pen = wave.ctx;
    const ahead = wave.things.filter(o => middle(o) > wave.px - 120).sort((a, b) => Math.abs(middle(a) - wave.px) - Math.abs(middle(b) - wave.px))[0];
    const theme = THEMES[ahead?.theme || 'cyan'], fx = Math.min(1, gameplaySettingMult('screenFx'));
    const sky = pen.createLinearGradient(0, 0, 0, h);
    theme.bg.forEach((c, i) => sky.addColorStop([0, .52, 1][i], c));
    pen.fillStyle = sky; pen.fillRect(0, 0, w, h);
    wave.glow *= Math.pow(.02, Math.min(.05, wave.t - (wave.drawnAt ?? wave.t))); wave.drawnAt = wave.t;      // (gone in about half a second)
    if (wave.glow > .02 && fx) { pen.fillStyle = `rgba(${theme.line},${.13 * wave.glow * fx})`; pen.fillRect(0, 0, w, h); }
    pen.beginPath();
    for (let x = -(wave.dist * .22) % 42; x < w; x += 42) { pen.moveTo(x, 0); pen.lineTo(x, h); }
    for (let y = 0; y < h; y += 42) { pen.moveTo(0, y); pen.lineTo(w, y); }
    pen.strokeStyle = `rgba(${theme.line},${.13 + .15 * wave.glow * fx})`; pen.lineWidth = 1; pen.stroke();

    pen.lineCap = 'butt';
    for (const o of wave.things) if (o.x < w + 60) KINDS[o.kind].draw(o);
    drawDark(w, h);
    pen.globalCompositeOperation = 'lighter';
    pen.lineCap = pen.lineJoin = 'round';
    const path = wave.trail.filter(p => !p.loose);
    if (path.length > 2 && !wave.crash) for (const [back, width, c] of [[70, 18, 'rgba(255,70,240,.2)'], [58, 10, 'rgba(102,247,255,.35)'], [46, 4, 'rgba(255,255,255,.7)']]) {
      pen.beginPath(); for (const p of path.slice(-back)) pen.lineTo(p.x, p.y);
      pen.lineWidth = width; pen.strokeStyle = c; pen.stroke();
    }
    for (const p of wave.trail) { const left = 1 - p.age / p.life; ball(p.x, p.y, p.r * (2.6 + left), p.hue, .75 * left); }
    pen.globalCompositeOperation = 'source-over';
    if (!wave.crash) drawShip();
    if (wave.waiting) drawHowTo(w, h); else if (!wave.over) drawScore(w);
  }
  function drawShip() {
    const { glow, hues } = TRAILS[wave.trailTheme];
    ball(wave.px, wave.y, 44, hues[0], .55);
    placed(wave.px, wave.y, wave.waiting ? Math.cos(wave.t * 2.4) * .16 : wave.vy < 0 ? -.72 : .72, () => {
      pen.scale(1.38, 1.38);
      shape([18, 0, -11, -11, -5, 0, -11, 11], '#ffffff', '#05060a', 5); shape([18, 0, -11, -11, -5, 0, -11, 11], '#ffffff', null);
      shape([-8, -7, -20, 0, -8, 7], glow, null);
    });
  }
  function drawDark(w, h) {
    const near = Math.min(1, Math.max(0, ...wave.things.filter(o => o.kind === 'dark').map(o => 1 - Math.abs(middle(o) - wave.px) / (w * .58))));
    if (near <= .01) return;
    const g = pen.createRadialGradient(wave.px, wave.y, 40, wave.px, wave.y, 330);      // you carry a lamp
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.45, `rgba(0,0,0,${.35 * near})`); g.addColorStop(1, `rgba(0,0,0,${.88 * near})`);
    pen.fillStyle = g; pen.fillRect(0, 0, w, h);
  }
  function drawScore(w) {
    const now = score(), top = w < 700 ? 88 : 44;       // (under the two buttons of a phone)
    pen.textAlign = 'center';
    pen.font = '800 40px system-ui, sans-serif'; pen.lineWidth = 6; pen.strokeStyle = 'rgba(4,6,12,.75)'; pen.strokeText(now, w / 2, top); pen.fillStyle = '#ffffff'; pen.fillText(now, w / 2, top);
    const best = I18N.t('Best {n}', { n: Math.max(wave.best, now) });
    pen.font = '700 15px system-ui, sans-serif'; pen.lineWidth = 4; pen.strokeText(best, w / 2, top + 24); pen.fillStyle = now > wave.best && wave.best ? '#ffd45e' : '#b9cbda'; pen.fillText(best, w / 2, top + 24);
    if (wave.extreme) { pen.font = '900 16px system-ui, sans-serif'; pen.fillStyle = '#ff3355'; pen.fillText(I18N.t('EXTREME DEMON'), w / 2, top + 48); }
    pen.textAlign = 'start';
  }

  function drawHowTo(w, h) {
    const write = (words, size, y, fill) => {
      pen.font = `800 ${size}px system-ui, sans-serif`;
      const fits = Math.min(size, size * (w - 32) / pen.measureText(words).width);        // (one line, on the narrowest phone too)
      pen.font = `800 ${fits}px system-ui, sans-serif`;
      pen.lineWidth = fits / 6; pen.strokeStyle = 'rgba(4,6,12,.8)'; pen.strokeText(words, w / 2, y); pen.fillStyle = fill; pen.fillText(words, w / 2, y);
    };
    pen.textAlign = 'center';
    write(I18N.t('Hold to rise, let go to dive'), Math.min(56, h * .11), h * .34, '#ffffff');
    write(I18N.t(isTouchUI() ? 'Put a finger on the screen to begin' : 'Space or the mouse: press to begin'), Math.min(26, h * .06), h * .34 + Math.min(44, h * .1), '#b9e9f5');
    pen.textAlign = 'start';
  }

  // ── the canvas, the keys, the row of trails ──
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(320, innerWidth), h = Math.max(240, innerHeight);
    if (wave.w !== w || wave.h !== h || wave.dpr !== dpr) {
      wave.canvas.width = Math.round(w * dpr); wave.canvas.height = Math.round(h * dpr);
      wave.y *= h / wave.h; Object.assign(wave, { w, h, dpr, px: Math.max(86, Math.min(170, w * .22)) });
      wave.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  const playing = () => match?.type === 'wave_dash' && !match.over;
  const isUp = e => ['Space', 'ArrowUp', 'KeyW', keyBoundTo('jump')].includes(e.code);
  function build() {
    if (wave.canvas) return;
    const c = wave.canvas = document.createElement('canvas');
    c.id = 'wave-dash-canvas';
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:58;background:#080a14;touch-action:none;';
    wave.ctx = c.getContext('2d');
    c.addEventListener('pointerdown', e => { e.preventDefault(); wave.fingers.add(e.pointerId); });
    for (const up of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(up, e => wave.fingers.delete(e.pointerId));
    addEventListener('blur', () => { wave.fingers.clear(); wave.keys.clear(); });
    document.addEventListener('keydown', e => {
      if (!playing() || anyDialogOpen()) return;
      if (e.code === 'Slash') slash();
      if (isUp(e)) { e.preventDefault(); wave.keys.add(e.code); }
    }, true);
    document.addEventListener('keyup', e => { if (wave.keys.delete(e.code)) e.preventDefault(); }, true);
    const menu = wave.menu = document.createElement('div');
    menu.id = 'wave-trail-menu';
    menu.style.cssText = 'position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:80;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;width:max-content;max-width:calc(100vw - 20px);'
      + 'background:rgba(5,8,16,.86);border:1px solid rgba(102,247,255,.45);border-radius:10px;padding:8px 10px;color:#8ca9bd;font:700 13px system-ui,sans-serif;';
    menu.innerHTML = '<span>TRAIL</span>' + Object.entries(TRAILS).map(([id, t]) =>
      `<button type="button" data-trail="${id}" style="min-height:40px;white-space:nowrap;border:1px solid ${t.glow};color:${t.glow};border-radius:7px;padding:6px 9px;font:inherit;cursor:pointer;">${t.name}</button>`).join('');
    menu.addEventListener('click', e => {
      const id = e.target.closest('[data-trail]')?.dataset.trail;
      if (!id) return;
      wave.trailTheme = id; try { localStorage.setItem('pvp_wave_trail', id); } catch (err) {}
      markTrail();
    });
    document.body.append(c, menu);
  }
  function markTrail() { for (const b of wave.menu.querySelectorAll('[data-trail]')) b.style.background = b.dataset.trail === wave.trailTheme ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.05)'; }
  function slash() {       // three times within a second
    wave.slashes = [...wave.slashes.filter(at => wave.t - at <= 1), wave.t];
    if (wave.slashes.length < 3 || wave.extreme) return;
    wave.extreme = true; wave.bossAt = Math.min(wave.bossAt, wave.dist + 850);
    lightUp(); say('EXTREME DEMON', 'Good luck.', '#ff3355');
  }
  function show(on) {
    if (!wave.canvas) return;
    wave.canvas.style.display = on ? 'block' : 'none';
    wave.menu.style.display = on ? 'flex' : 'none';
    if (match) match.covered = on;                                   // (game.js: nobody sees the world behind it, so it is not drawn)
  }

  Object.assign(wave, { KINDS, draw, addThing, hardness });      // (for the tools)
  MODE_RULES.wave_dash = {
    practice: true, noFight: true,
    init() {                                              // already there while it counts down, so you see what is coming
      build();
      if (!TRAILS[wave.trailTheme]) wave.trailTheme = 'comet';
      wave.w = 0; wave.h = 1; resize();
      Object.assign(wave, { t: 0, drawnAt: 0, y: wave.h * .52, vy: 0, dist: 0, things: [], trail: [], nextX: wave.w + 220, gapY: wave.h * .52, spawned: 0, run: null, bossAt: 5200,
        glow: 0, glowAt: 850 + Math.random() * 550, lastGlow: -9, said: 0, demonSaid: false, extreme: false, slashes: [], crash: 0, waiting: true, over: false });
      wave.keys.clear(); wave.fingers.clear();
      match.waveScore = 0;
      while (wave.nextX < wave.w + 260) addThing();
      show(true); markTrail(); draw(); releasePointer();
    },
    tick,
    clean() {                                             // your last moment stays, dimmed, behind the results
      if (wave.dist) keepBest();
      wave.over = true; wave.menu.style.display = 'none'; draw();
      document.getElementById('match-over-screen').style.background = 'rgba(6,8,16,.62)';
    },
    gone() { show(false); document.getElementById('match-over-screen').style.background = ''; },
    score: () => `Wave Dash score: ${match.waveScore || 0} · Best: ${wave.best}`,
  };
})();
