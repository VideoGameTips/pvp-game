// 🏃 PARKOUR: what you hear. Hands on stone and steel, cloth, the air, the crowd: everything out of filtered noise (a pure note among them makes a toy of it).
// Single sounds are recipes like all others (sound-recipes.js); what goes on for a while (the air at your ears, the wire, the trains) is a strip of noise that
// runs all the time and is turned up and down here, once a frame. Tried with the ear tool, one by one: a palm, a pipe, a gust, applause.
(() => {
  'use strict';
  const C = window.PVP_PARKOUR, M = C.me, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const rustle = (s, at, level) => { for (let i = 0; i < 4; i++) s.noise(at + i * .045, .10, level * (1 - i * .17), 'bandpass', 1500 + i * 420, .6, .025, 1.1); };
  Object.assign(EVENT_SOUNDS, {
    pk_step: { db: -33, on: 'step', make: s => { s.noise(0, .085, .7, 'lowpass', 380, 1.1, .0011, 1.6); s.noise(.005, .022, .34, 'bandpass', 2700, .7, .002, 1.5); } },
    pk_clack: { db: -30, make: s => { for (const at of [0, .096]) s.noise(at, .065, .7, 'lowpass', 150, 1.8, .001, 2.6); s.noise(0, .3, .10, 'bandpass', 900, .8, .05, 1); } },
    pk_hand: { db: -29, on: 'step', make: s => { s.noise(0, .03, .6, 'bandpass', 950, .8, .0005, 1.6); s.noise(.001, .08, .5, 'lowpass', 380, .7, .001, 1.8); s.noise(.035, .15, .09, 'highpass', 2600, .5, .04, 1); } },
    pk_rush: { db: -31, on: 'own', make: s => { s.noise(0, .38, .5, 'bandpass', 316, 1.32, .136, 1.7); s.noise(.15, .5, .37, 'bandpass', 2728, .7, .12, 1); } },
    pk_bar: { db: -29, on: 'step', make: s => { s.noise(0, .16, .45, 'bandpass', 2036, 50, .001, 1.75); s.noise(0, .34, .083, 'bandpass', 4302, 50, .001, 1.5); s.noise(0, .07, .7, 'lowpass', 670, .8, .001, 1.8); } },
    pk_spring: { db: -25, on: 'step', make: s => { s.noise(0, .13, .8, 'lowpass', 129, .88, .002, 1.3); s.noise(.039, .06, .10, 'bandpass', 351, 1.2, .002, 1.7); s.noise(.05, .30, .28, 'bandpass', 800, .6, .16, 1); } },
    pk_roll: { db: -26, on: 'step', make: s => { s.noise(0, .10, .8, 'lowpass', 224, 1.2, .0006, 2.4); rustle(s, .04, .26); rustle(s, .19, .18); s.noise(.34, .08, .45, 'lowpass', 260, 1.1, .001, 2.2); } },
    pk_land: { db: -28, on: 'step', make: s => { s.noise(0, .089, .8, 'lowpass', 224, 1.25, .0006, 2.7); s.noise(.001, .02, .07, 'bandpass', 1202, .8, .002, 1.6); } },
    pk_tick: { db: -26, on: 'cue', make: s => { s.noise(0, .05, .8, 'bandpass', 1180, 11, .0004, 1.5); s.noise(0, .012, .5, 'bandpass', 2700, 3, .0003, 0); s.noise(0, .04, .35, 'lowpass', 420, .8, .0006, 1.6); } },
    pk_gun: { db: -20, on: 'cue', make: s => { s.blast(0, 'pistol', 1); s.noise(.16, .30, .05, 'lowpass', 1000, .7, .02, 1.8); } },      // the starter's pistol, and the houses that answer
    // twenty pairs of hands, each with a beat of its own, and the voices under them
    pk_cheer: { db: -25, make: s => {
      let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, louder = t => Math.min(1, (t + .15) * 3) * Math.min(1, (3 - t) * .8);
      for (let k = 0; k < 21; k++) { let t = r() * .35; const step = 1 / (3.2 + r() * 1.6), hz = 947 + r() * 1700, d = .0242 + r() * .02, g = .25 + r() * .75, q = 2.13 + r() * .6; while (t < 2.7) { s.noise(t, d, g * (.6 + r() * .4) * .6 * louder(t), 'bandpass', hz, q, .0004, 2.5); t += step * (.88 + r() * .24); } }
      for (let i = 0; i < 9; i++) s.noise(i * .28, .7, .26, 'bandpass', 770 + r() * 500, 1.6, .2, .7);
    } },
    pk_steam: { db: -25, make: s => { s.noise(0, .78, .5, 'highpass', 2845, .93, .147, .63); s.noise(0, .5, .058, 'bandpass', 900, .6, .05, 1); } },
  });
  const play = (name, volume = 1, pitch = 1, more) => playSoundEvent(name, { volume, pitch, minGap: 60, ...more }), later = (ms, ...how) => setTimeout(() => { if (match?.type === 'parkour') play(...how); }, ms);
  // What sounds when. (parkour.js says what happens; here is what that sounds like.)
  const SAY = {
    over: () => { play('pk_hand', .9); later(150, 'pk_rush', .35, 1.5); }, onto: () => { play('pk_hand', .9, .95); later(130, 'pk_land', .4, 1.2); }, up: () => { play('pk_hand', 1, .92); later(80, 'pk_hand', .8, 1.05); later(330, 'pk_rush', .25, 1.3); },
    swing: () => play('pk_bar', .9), front: () => play('pk_tick', .3, 1.6), off: () => play('pk_rush', .8), wire: () => play('pk_bar', 1, .9), board: () => { play('pk_spring'); later(90, 'pk_rush', .8); }, roll: () => play('pk_roll'), stumble: () => { play('pk_land', 1.3, .8); later(120, 'pk_roll', .4, 1.2); },
    land: v => play('pk_land', clamp((v - 8) / 14, .12, .9), 1.25 - v * .012), fall: () => play('pk_rush', 1, .6), hit: () => { play('pk_land', 1.4, .7); play('pk_rush', .9, .8); },
    count: () => play('pk_tick', .9), go: () => play('pk_gun', 1), check: () => { play('pk_tick', .6, 1.35); later(95, 'pk_tick', .7, 1.7); }, end: () => { play('confetti_blast', .7); play('pk_cheer', 1.2); }, lost: () => play('pk_tick', .8, .7), asked: () => { play('pk_tick', .7, 1.2); later(130, 'pk_tick', .7, 1.2); later(260, 'pk_tick', .8, 1.6); },
    late: () => play('footstep', .5, 1.2), steam: at => play('pk_steam', .9, 1, { position: at }), cheer: at => play('pk_cheer', .9, 1, { position: at }),
  };
  C.sound = (what, ...how) => { try { SAY[what]?.(...how); } catch (e) { console.warn('[parkour] sound', what, e.message); } };

  // ── what goes on for a while ──
  let strips = null, clack = 0;
  function begin(ctx) {
    const long = ctx.sampleRate * 3 | 0, noise = ctx.createBuffer(1, long, ctx.sampleRate), d = noise.getChannelData(0); for (let i = 0; i < long; i++) d[i] = Math.random() * 2 - 1;
    const strip = (type, hz, q) => { const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = noise; src.loop = true; src.loopStart = 0; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; src.connect(f).connect(g).connect(ctx.__fx || ctx.destination); src.start(0, Math.random() * 2); return { f, g, src, last: 0 }; };
    strips = { ctx, air: strip('bandpass', 420, .5), wire: strip('bandpass', 1500, 5), hum: strip('bandpass', 260, 3), train: strip('lowpass', 137, .7) };
  }
  const set = (s, gain, hz) => { const t = strips.ctx.currentTime; if (Math.abs(gain - s.last) > .0004) { s.g.gain.setTargetAtTime(gain, t, .07); s.last = gain; } if (hz) s.f.frequency.setTargetAtTime(hz, t, .09); };
  // Made ahead of time, one a picture, so that the first pistol shot does not have to wait.
  const ahead = Object.keys(EVENT_SOUNDS).filter(n => n.startsWith('pk_'));
  C.hear = () => {
    const ctx = getAudioCtx?.(); if (!ctx || ctx.state !== 'running') return; if (!strips || strips.ctx !== ctx) begin(ctx); if (ahead.length) { const n = ahead.pop(); cooked(`event ${n} `, s => EVENT_SOUNDS[n].make(s, {}), { v: SOUND_MIX }); }
    const v = Math.hypot(playerVelocity.x, playerVelocity.z), down = slamState ? Math.abs(slamState.vel) : Math.abs(playerYVel), fast = clamp((Math.hypot(v, down * .7) - 6) / 14, 0, 1), on = M.move?.kind === 'wire' ? clamp(M.move.v / 16, .3, 1) : 0, t = performance.now() / 1000;
    set(strips.air, M.phase === 'wait' ? .004 : .006 + .075 * fast ** 1.5, 320 + 900 * fast); set(strips.wire, on * .035 * (1 + .25 * Math.sin(t * 31)), 1050 + 900 * on); set(strips.hum, on * .05, 210 + 160 * on);
    // what moves on the course, when it is near: the trains rumble over the joints of their rails, a ball rushes through the lowest point, a drawer strikes the end of its way
    const p = camera.position; let near = 0; for (const m of C.movers) {
      if (m.kind === 'wagon') { near = Math.max(near, 1 - Math.hypot(Math.max(0, Math.abs((m.box.min.x + m.box.max.x) / 2 - p.x) - 7), m.of.z - p.z) / 60); continue; }
      if (m.kind === 'ball' && Math.abs(m.z - p.z) < 26) { const side = Math.sign(m.now.x - m.x); if (m.heard && side !== m.heard) play('pk_rush', .55, .72, { position: m.now, minGap: 0 }); m.heard = side || m.heard; }
      if (m.kind === 'piston' && Math.abs(m.z - p.z) < 24) { const out = m.out > .97; if (out && !m.heard) play('pk_land', .7, .7, { position: new THREE.Vector3(0, p.y - 1, m.z), minGap: 0 }); m.heard = out; }
    }
    near = Math.max(0, near) ** 2; set(strips.train, near * .26); if (near > .02 && t > clack) { clack = t + .62; play('pk_clack', near); }
  };
  C.silence = () => { if (strips) for (const s of [strips.air, strips.wire, strips.hum, strips.train]) set(s, 0); };
})();
