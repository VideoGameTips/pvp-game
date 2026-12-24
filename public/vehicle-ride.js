// ── How a vehicle feels (vehicles.js) ──────────────────────────────────────────────────────────────
//   PVP_RIDE.body(v, dt, push, turn)   the body on its springs: the nose lifts when you pull away and dips when you brake, it leans in a bend and squats when it lands
//   PVP_RIDE.jolt(v, nod, tip, sink)   something shook it: a wall, a landing, its own gun
//   PVP_RIDE.boom(v, from, to, dt, walls)   how far back the camera may stand before a wall or a hill is in the way: in at once, out again gently
//   PVP_RIDE.sound(mine, fleet) / quiet()   the engine: yours, and the nearest of the others
window.PVP_RIDE = (() => {
'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), STEP = 1 / 120;
// [springs: how quick, how soon at rest · nose per m/s² · lean per m/s² sideways (a bike leans into a bend, a car out of it) · most lean]
const SPRINGS = { tank: [7, .5, .006, -.0016, .04], bike: [11, .9, .008, .016, .5], snow: [10, .7, .006, .004, .16], hover: [4, .5, .009, .005, .13], hatch: [9, .5, .0034, -.0022, .075], jeep: [8, .42, .0062, -.003, .1] };
const settled = () => ({ nod: 0, nodV: 0, tip: 0, tipV: 0, sink: 0, sinkV: 0, push: 0, left: 0 });
const of = v => (v.ride ||= settled());

function body(v, dt, push, turn) {
  const [quick, calm, nose, lean, most] = SPRINGS[v.kind] || SPRINGS.jeep, r = of(v);
  r.push += (push - r.push) * (1 - Math.exp(-dt * 9));                     // (a key is on or off; the weight takes a moment)
  const goal = { nod: clamp(r.push * nose, -.07, .07), tip: clamp(turn * lean, -most, most), sink: 0 };
  for (r.left += dt; r.left >= STEP; r.left -= STEP) for (const k of ['nod', 'tip', 'sink']) {
    r[k + 'V'] += ((goal[k] - r[k]) * quick * quick - r[k + 'V'] * 2 * calm * quick) * STEP; r[k] += r[k + 'V'] * STEP;
  }
  r.sink = clamp(r.sink, -.35, .35); r.nod = clamp(r.nod, -.2, .2);
}
function jolt(v, nod = 0, tip = 0, sink = 0) { const r = of(v); r.nodV += nod; r.tipV += tip; r.sinkV += sink; }

const _ray = new THREE.Ray(), _hit = new THREE.Vector3(), _fat = new THREE.Box3();
function boom(v, from, to, dt, walls) {
  const far = _ray.direction.copy(to).sub(from).length();
  _ray.origin.copy(from); _ray.direction.divideScalar(far);
  let free = Math.min(1, terrainHit(from.x, from.y, from.z, to.x, to.y - .5, to.z)) * far;
  for (const box of walls) {
    if (box.containsPoint(from)) continue;                                  // (a shed you are parked in: nothing to see through)
    _fat.copy(box).expandByScalar(.35);
    if (!_fat.containsPoint(from) && _ray.intersectBox(_fat, _hit)) free = Math.min(free, _hit.distanceTo(from));
  }
  free = Math.max(2.5, free);
  v.boom = v.boom === undefined || free < v.boom ? free : Math.min(free, v.boom + (free - v.boom) * (1 - Math.exp(-dt * 3)) + dt);
  return v.boom / far;
}

// ── engines ──
// Two voices: yours and the nearest other one. A motor is two low notes that climb through the gears, a rotor chopped air, a jet rushing air.
const MOTOR = { tank: [34, 3, .15], bike: [70, 5, .08], snow: [62, 4, .08], jeep: [42, 4, .11], hatch: [48, 5, .1], hover: [55, 1, .1], sub: [28, 1, .1], p51: [58, 1, .12], ac130: [44, 1, .13] };
const voices = [];
function voice(i, ctx) {
  if (voices[i]?.ctx === ctx) return voices[i];
  const out = ctx.createGain(), low = ctx.createBiquadFilter(), air = ctx.createBufferSource(), band = ctx.createBiquadFilter(), airGain = ctx.createGain(), chop = ctx.createOscillator(), chopGain = ctx.createGain(), motor = ctx.createGain();
  const notes = ['sawtooth', 'square'].map(type => { const o = ctx.createOscillator(); o.type = type; o.connect(motor); o.start(); return o; });
  out.gain.value = airGain.gain.value = motor.gain.value = chopGain.gain.value = 0;
  low.type = 'lowpass'; band.type = 'bandpass'; band.Q.value = .6; air.buffer = _aBuf(ctx, 'pink'); air.loop = true;
  motor.connect(low); low.connect(out); air.connect(band); band.connect(airGain); airGain.connect(out); chop.connect(chopGain); chopGain.connect(airGain.gain); out.connect(ctx.destination);
  air.start(); chop.start();
  return (voices[i] = { ctx, out, low, band, airGain, chop, chopGain, motor, notes });
}
function sing(i, v, loud) {
  const ctx = audioCtx;
  if (!ctx || ctx.state !== 'running') return;
  if (!v || loud <= .01) { if (voices[i]) voices[i].out.gain.setTargetAtTime(0, ctx.currentTime, .12); return; }
  const s = voice(i, ctx), t = ctx.currentTime, to = (param, value, slow = .08) => param.setTargetAtTime(value, t, slow);
  const K = PVP_VEHICLES.KINDS[v.kind], speed = Math.abs(v.speed || 0), rotor = K.climb || v.hover, motor = MOTOR[v.kind];
  to(s.out.gain, loud, .15);
  if (motor) {
    const [low, gears, vol] = motor, share = clamp(speed / (K.ground?.top || K.top || 17), 0, 1), gear = Math.min(gears - 1, Math.floor(share * gears)), rev = gears > 1 ? .35 + .65 * (share * gears - gear) : .4 + .6 * share;
    const note = low * (1 + rev * 1.3 + gear * .12) * (v.throttle ? 1.06 : 1);
    to(s.notes[0].frequency, note, .06); to(s.notes[1].frequency, note * .502, .06);
    to(s.low.frequency, 180 + rev * 420 + (v.throttle ? 260 : 0)); to(s.motor.gain, vol * (v.throttle ? 1 : .6));
  } else to(s.motor.gain, 0);
  if (rotor) { to(s.band.frequency, 260); to(s.chop.frequency, (v.rotor || 0) * .75); to(s.airGain.gain, .1 * (v.rotor || 0) / 17); to(s.chopGain.gain, .09 * (v.rotor || 0) / 17); }
  else if (!motor) { const k = clamp(speed / 160, 0, 1); to(s.band.frequency, 320 + k * 900 + (v.throttle ? 260 : 0)); to(s.airGain.gain, .05 + k * .13 + (v.throttle ? .05 : 0)); to(s.chopGain.gain, 0); }
  else { to(s.airGain.gain, .025 * clamp(speed / 30, 0, 1)); to(s.band.frequency, 500); to(s.chopGain.gain, 0); }
}
let soundAt = 0;
function sound(mine, fleet) {
  const now = performance.now();
  if (now - soundAt < 50) return;                                           // (twenty times a second is plenty for an ear)
  soundAt = now;
  const c = camera.position; let other = null, gap = 90;
  for (const v of fleet) if (v !== mine && !v.dead && (v.bot || v.driver) && !PVP_VEHICLES.KINDS[v.kind].fixed) { const d = Math.hypot(v.x - c.x, v.y - c.y, v.z - c.z); if (d < gap) { gap = d; other = v; } }
  const hush = document.hidden || !!match?.over;
  sing(0, !hush && mine && !mine.dead && !PVP_VEHICLES.KINDS[mine.kind].fixed ? mine : null, .8);
  sing(1, hush ? null : other, .7 * (1 - gap / 90) ** 2);
}
const quiet = () => voices.forEach((s, i) => sing(i, null, 0));
document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
return { body, jolt, boom, sound, quiet, settled };
})();
