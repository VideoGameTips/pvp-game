// EVERY FRAME. One table of steps, done from top to bottom; each on its own, so that one that breaks never stops the picture.
//
//   eachFrame('name', (dt, now) => …)             one more step, at the end. The same name again: the new one takes the old one's place.
//   eachFrame('name', fn, 'other')                just before that step, whichever of the two is told first
//   offFrame('name')                              no more
//   return FRAME_OVER                             from a step: nothing after it is done this time (a mode with a picture of its own, a pause)
//
// The game's own steps, in their order, are in game.js by loop(). What is there only sometimes (a mode, an event, a weapon in a file of its own)
// puts itself in and takes itself out: loop() knows nobody by name. dt is in seconds and never more than 0.05; now is performance.now().
let FRAME_STEPS = [];                    // a new list at every change, so that a step may add or take out others while the list is being done
const FRAME_OVER = Symbol('the frame ends here');
function eachFrame(name, fn, before) {
  const old = FRAME_STEPS.find(s => s.name === name);
  if (old) { old.fn = fn; return; }
  const step = { name, fn, before, ms: 0, saidAt: -Infinity }, waiting = FRAME_STEPS.filter(s => s.before === name);
  const rest = FRAME_STEPS.filter(s => s.before !== name), at = before ? rest.findIndex(s => s.name === before) : -1;
  rest.splice(at < 0 ? rest.length : at, 0, ...waiting, step);
  FRAME_STEPS = rest;
}
function offFrame(name) { FRAME_STEPS = FRAME_STEPS.filter(s => s.name !== name); }
function frameStepFailed(step, e) {      // said once in two seconds, not sixty times in one
  const now = performance.now();
  if (now - step.saidAt < 2000) return;
  step.saidAt = now;
  console.error('[loop] ' + step.name + ' failed:', e?.message || e, e?.stack || '');
}
// `timed`: how long each of them takes, smoothed over about half a second (frameCosts, shown with the frame rate).
function runFrame(dt, now, timed) {
  for (const step of FRAME_STEPS) {
    const from = timed ? performance.now() : 0;
    let over = false;
    try { over = step.fn(dt, now) === FRAME_OVER; } catch (e) { frameStepFailed(step, e); }
    if (timed) step.ms += (performance.now() - from - step.ms) * 0.04;
    if (over) return;
  }
}
const frameCosts = n => [...FRAME_STEPS].sort((a, b) => b.ms - a.ms).slice(0, n);
