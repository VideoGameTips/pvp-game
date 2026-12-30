// 🔊 THE SOUND DESK. Every sound of the game goes through here; what the sounds are made of is in sound-recipes.js.
//
//   a clip     one sound, ready to play: one channel, cut to what is heard, and how loud it is (clip.loud). It comes from a recording
//              (`recording`) or is made up once from a recipe (`cooked`), away from the game, so that a shot is one thing to play and not thirty.
//   playClip   plays a clip AT a loudness. Nothing is turned up or down by hand: a table says "a pistol is -19", the clip knows how loud it is,
//              the difference is the volume. So a new recording sits right in the mix whatever its maker did.
//   a place    where it happens: quieter and duller with distance, left or right of where you look, dull behind you (`heardFrom`)
//
//   own shots ─ squeeze ┐
//   the world ─ squeeze ┼─ effects volume ┐
//   hits, kills, hurt ──┘                 ├─ master volume ─ flashbang ─ limiter ─ ceiling ─ out        (nothing can go over the ceiling)
//                          music volume ──┘
//
// Loudness is dB of the loudest tenth of a second, weighted the way an ear hears.
let audioCtx = null, weaponSoundLastAt = {}, soundEventLastAt = {};
const SOUND_MIX = 1.15;                                    // how hard a recipe is driven while it is made
const fromDb = db => 10 ** (db / 20), toDb = x => 20 * Math.log10(Math.max(x, 1e-9));

// ── on, off, and the volumes ────────────────────────────────────────────────
function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) { audioCtx = new Ctx(); installMasterVolume(audioCtx); }
  return audioCtx;
}
function unlockAudio() {
  if (document.hidden) return;                                // (away from the page: silence)
  const ctx = getAudioCtx();
  // iPhones play web audio on the "ringer" channel, which the silent switch mutes: ask for the "playback" one (Safari 17+).
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
  if (!ctx) return;
  if (ctx.state !== 'running') ctx.resume()?.catch?.(() => {});   // 'suspended' before the first tap, 'interrupted' after a call or a lock screen
  if (unlockAudio._primed) return;                            // iOS only counts a sound that is STARTED inside a tap: play one silent sample once.
  try {
    const src = ctx.createBufferSource(); src.buffer = ctx.createBuffer(1, 1, 22050); src.connect(ctx.destination); src.start(0);
    unlockAudio._primed = true;
  } catch (e) {}
}
// Every kind of tap, press and key, for as long as the sound is not running: iOS lets only touchend and click start it, a touchstart is used up
// for nothing. In the capture phase, so that the touch buttons that stop an event still count.
['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'].forEach(evt => {
  window.addEventListener(evt, () => { if (!audioCtx || audioCtx.state !== 'running' || !unlockAudio._primed) unlockAudio(); }, { passive: true, capture: true });
});
// Another tab or another window in front: the game is silent, and goes on where it was when you are back.
document.addEventListener('visibilitychange', () => {
  if (!audioCtx) return;
  (document.hidden ? audioCtx.suspend() : audioCtx.resume())?.catch?.(() => {});
});

const volumeOf = (key, usual = 1) => { const v = typeof GAMEPLAY_SETTINGS === 'undefined' ? usual : Number(GAMEPLAY_SETTINGS[key] ?? usual); return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : usual; };
const masterVolume = () => volumeOf('masterVol');
function applyMasterVolume() {
  if (!audioCtx?.__master) return;
  audioCtx.__master.gain.setTargetAtTime(masterVolume(), audioCtx.currentTime, .05);
  audioCtx.__fx.gain.setTargetAtTime(volumeOf('sfxVol'), audioCtx.currentTime, .05);
}
// The browser's compressor turns everything up by itself (the "makeup" of the standard: 0.6 of what it takes off a full-scale sound). Undone here,
// so that a quiet sound comes out of it as it went in.
function squeeze(ctx, threshold, ratio, attack, release) {
  const comp = ctx.createDynamicsCompressor(), after = ctx.createGain();
  comp.threshold.value = threshold; comp.knee.value = 0; comp.ratio.value = ratio; comp.attack.value = attack; comp.release.value = release;
  after.gain.value = fromDb(.6 * threshold * (1 - 1 / ratio));
  comp.connect(after);
  return { in: comp, out: after };
}
// Straight up to .7, then bent, never over .96.
function ceilingCurve() {
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) { const x = i / 1024 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .7 ? a : .7 + .26 * Math.tanh((a - .7) / .26)); }
  return curve;
}
// Whatever is connected to ctx.destination, anywhere in the game, goes through the volumes and the limiter: that name leads to the effects now.
function installMasterVolume(ctx) {
  try {
    const out = ctx.destination, knob = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const fx = knob(volumeOf('sfxVol')), music = knob(1), master = knob(masterVolume());
    // 💥 A flashbang turns these two down for whoever it caught (flashDeafen): a gain silences, and a high shelf keeps the fade back muffled.
    const muffle = ctx.createBiquadFilter(), duck = knob(1), limiter = squeeze(ctx, -3, 20, .001, .12), ceiling = ctx.createWaveShaper();
    muffle.type = 'highshelf'; muffle.frequency.value = 500; muffle.gain.value = 0;
    ceiling.curve = ceilingCurve();
    fx.connect(master); music.connect(master);
    master.connect(muffle); muffle.connect(duck); duck.connect(limiter.in); limiter.out.connect(ceiling); ceiling.connect(out);
    Object.defineProperty(ctx, 'destination', { configurable: true, get: () => fx });
    Object.assign(ctx, { __master: master, __fx: fx, __music: music, __deaf: { muffle, duck, out: limiter.in } });
    soundDesk(ctx);                                           // (now, not at the first shot: a compressor swallows whatever comes in its first moments)
  } catch (e) { console.warn('[master volume]', e); }
}
const musicOut = ctx => ctx.__music || ctx.destination;       // for what has a volume of its own: the music, and the wind and birds of a map

// The three ways in. `own` and `world` are squeezed, each by itself: a long burst does not pile up, and a crowd does not drown your own gun.
function soundDesk(ctx) {
  if (ctx.__desk) return ctx.__desk;
  const way = (threshold, ratio) => { const s = squeeze(ctx, threshold, ratio, .003, .1), dip = ctx.createGain(); s.out.connect(dip); dip.connect(ctx.destination); return { in: s.in, dip: dip.gain }; };
  return (ctx.__desk = { own: way(-10, 2.5), world: way(-15, 3), cue: { in: ctx.destination } });
}
// A kill or a headshot: the guns step back for a moment, so that you hear it.
function makeRoomForCue(ctx) {
  const desk = soundDesk(ctx), now = ctx.currentTime;
  for (const { dip } of [desk.own, desk.world]) { dip.cancelScheduledValues(now); dip.setTargetAtTime(.55, now, .006); dip.setTargetAtTime(1, now + .16, .09); }
}

// ── the room ────────────────────────────────────────────────────────────────
// Indoors the walls are close: a dense cluster of early reflections, bright, and gone quickly. Outside there is a gap, a few slaps off buildings
// far away, and a long thin decay over open ground. (Everything that is not in this list is outside.)
const INDOOR_MAPS = new Set(['warehouse', 'supermarket', 'space', 'orbital_station', 'sewer', 'gravity_lab', 'glassworks', 'airport', 'foundry',
  'lockdown', 'studio', 'opera', 'labyrinth', 'temple', 'biosphere', 'lobby13', 'range']);
const indoorsNow = () => INDOOR_MAPS.has(typeof activeMapName === 'undefined' ? '' : activeMapName);
const ROOMS = {
  //           seconds, how it dies, the early part, level, wash, what the wash loses, slaps [after, level, pitch]
  indoor:  { secs: 2,   fall: 1.7, early: t => t < .07 ? 1 + Math.random() * 2.2 : 1, level: .55, wash: .9,  cut: 2600, slaps: [[.085, .34, 1700], [.185, .17, 1100], [.34, .09, 800]] },
  outdoor: { secs: 3.6, fall: 1,   early: t => Math.min(1, t / .02),                  level: .22, wash: .62, cut: 1250, slaps: [[.165, .3, 1150], [.315, .2, 820], [.52, .13, 620], [.82, .075, 480]] },
};
function getReverbBus(ctx, indoor) {
  const rooms = ctx.__rooms || (ctx.__rooms = {}), name = indoor ? 'indoor' : 'outdoor', R = ROOMS[name];
  if (rooms[name]) return rooms[name];
  const input = ctx.createGain(), len = Math.floor(ctx.sampleRate * R.secs), echo = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = echo.getChannelData(ch); for (let i = 0; i < len; i++) { const t = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, R.fall) * R.early(t) * R.level; } }
  const conv = ctx.createConvolver(), wash = ctx.createGain(), cut = ctx.createBiquadFilter();
  conv.buffer = echo; wash.gain.value = R.wash; cut.type = 'lowpass'; cut.frequency.value = R.cut;
  input.connect(conv).connect(cut).connect(wash).connect(ctx.destination);
  for (const [after, level, pitch] of R.slaps) {
    const late = ctx.createDelay(1), g = ctx.createGain(), f = ctx.createBiquadFilter();
    late.delayTime.value = after; g.gain.value = level; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = .6;
    input.connect(late).connect(f).connect(g).connect(ctx.destination);
  }
  return (rooms[name] = input);
}

// ── where it comes from ─────────────────────────────────────────────────────
// Per kind of sound: as loud as the table says up to `near` metres, so many dB less every time the distance doubles, nothing past `far`.
const GUNFIRE_EARSHOT = 65;
const REACH = {
  shot:  { near: 5, fall: 5.5, far: GUNFIRE_EARSHOT },
  boom:  { near: 6, fall: 4.5, far: 150 },
  world: { near: 4, fall: 5,   far: 48 },
};
const _ear = typeof THREE === 'undefined' ? null : new THREE.Vector3();
// { db, pan, cut }: how much quieter, how far left (-1) or right (+1), and where the high end stops. null when it is out of earshot.
function heardFrom(pos, reach = REACH.world) {
  if (!pos) return { db: 0, pan: 0, cut: 0 };
  const dx = pos.x - camera.position.x, dy = (pos.y ?? camera.position.y) - camera.position.y, dz = pos.z - camera.position.z, d = Math.hypot(dx, dy, dz);
  if (d >= reach.far) return null;
  let db = -reach.fall * Math.max(0, Math.log2(d / reach.near));
  const edge = (reach.far - d) / (reach.far * .25);            // the last quarter of the way fades out: nothing switches on as you walk
  if (edge < 1) db += toDb(edge);
  if (d < 1.5) return { db, pan: 0, cut: 0 };                  // it is you
  camera.getWorldDirection(_ear);
  const flat = Math.hypot(_ear.x, _ear.z) || 1, fx = _ear.x / flat, fz = _ear.z / flat, side = (dz * fx - dx * fz) / d, ahead = (dx * fx + dz * fz) / d;
  const cut = (1500 + 16500 * Math.exp(-d / 30)) * (ahead < -.25 ? .55 : 1);
  return { db, pan: Math.max(-.7, Math.min(.7, side * Math.min(1, d / 4))), cut: cut > 15000 ? 0 : cut };
}

// ── clips ───────────────────────────────────────────────────────────────────
const clips = new Map();                                      // name -> { clip } once it is there, or { coming }, or { failed: when }
// How loud a stretch of sound is: the loudest tenth of a second, through the two filters of the loudness standard.
function loudnessOf(data, rate) {
  const filters = [shelfFilter(rate, 1681, 4), bassFilter(rate, 38, .5)].map(c => ({ c, x1: 0, x2: 0, y1: 0, y2: 0 })), win = Math.max(1, Math.round(rate / 10));
  const ring = new Float32Array(win); let sum = 0, best = 0;
  for (let i = 0; i < data.length; i++) {
    let v = data[i];
    for (const f of filters) { const y = f.c[0] * v + f.c[1] * f.x1 + f.c[2] * f.x2 - f.c[3] * f.y1 - f.c[4] * f.y2; f.x2 = f.x1; f.x1 = v; f.y2 = f.y1; f.y1 = y; v = y; }
    v *= v; sum += v - ring[i % win]; ring[i % win] = v; if (sum > best) best = sum;
  }
  return toDb(Math.sqrt(best / win));
}
function shelfFilter(rate, hz, db) {
  const A = 10 ** (db / 40), w = 2 * Math.PI * hz / rate, cos = Math.cos(w), al = Math.sin(w) / 2 * Math.SQRT2, r = 2 * Math.sqrt(A) * al, a0 = (A + 1) - (A - 1) * cos + r;
  return [A * ((A + 1) + (A - 1) * cos + r) / a0, -2 * A * ((A - 1) + (A + 1) * cos) / a0, A * ((A + 1) + (A - 1) * cos - r) / a0, 2 * ((A - 1) - (A + 1) * cos) / a0, ((A + 1) - (A - 1) * cos - r) / a0];
}
function bassFilter(rate, hz, q) {
  const w = 2 * Math.PI * hz / rate, cos = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  return [(1 + cos) / 2 / a0, -(1 + cos) / a0, (1 + cos) / 2 / a0, -2 * cos / a0, (1 - al) / a0];
}
// A buffer becomes a clip: one channel, only from `from` to `to` seconds, no silence before or after, no click at either end.
function clipFrom(name, buffer, { from = 0, to = buffer.duration, fade = .01 } = {}) {
  const rate = buffer.sampleRate, L = buffer.getChannelData(0), R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L;
  let a = Math.floor(from * rate), b = Math.min(L.length, Math.ceil(to * rate)), peak = 0;
  for (let i = a; i < b; i++) peak = Math.max(peak, Math.abs(L[i] + R[i]) / 2);
  if (!peak) return null;
  while (a < b && Math.abs(L[a] + R[a]) / 2 < peak * .004) a++;
  while (b > a && Math.abs(L[b - 1] + R[b - 1]) / 2 < peak * .001) b--;
  const n = b - a, out = getAudioCtx().createBuffer(1, n, rate), d = out.getChannelData(0), soft = Math.min(n, Math.round(rate * .0008)), end = Math.max(1, Math.min(n, Math.round(rate * fade)));
  for (let i = 0; i < n; i++) d[i] = (L[a + i] + R[a + i]) / 2 * Math.min(1, (i + 1) / soft, (n - i) / end);
  return { name, buffer: out, loud: loudnessOf(d, rate), peak, secs: n / rate };
}
// The clip of that name, or null while it is on its way (or could not come). `make` is a promise of it; one that failed may be tried again later.
function clipNamed(name, make) {
  const have = clips.get(name);
  if (have?.clip) return have.clip;
  if (have?.coming || (have?.failed && performance.now() - have.failed < 20000)) return null;
  const entry = {};
  clips.set(name, entry);
  entry.coming = make().then(clip => { entry.clip = clip; if (!clip) entry.failed = performance.now(); })
    .catch(e => { entry.failed = performance.now(); console.warn('[sound]', name, e?.message || e); }).finally(() => { entry.coming = null; });
  return null;
}

// 🎙️ Recordings. On a website each one is fetched when somebody needs it; a page opened as a file may not fetch anything, so there all of them
// come at once inside sound-data.js (written by tools/embed-sounds.js), which is also the way out when a file is missing.
let soundFilesHere = location.protocol !== 'file:';
function embeddedSound(url) {
  try {
    const text = window.SOUND_DATA && window.SOUND_DATA[url];
    if (!text) return null;
    const bin = atob(text), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  } catch (e) { return null; }
}
async function soundBytes(url) {
  if (window.SOUND_DATA) return embeddedSound(url) || Promise.reject(new Error(url + ' is not in sound-data.js'));
  if (soundFilesHere) {
    const answer = await fetch(url).catch(() => null);
    if (answer?.ok) return answer.arrayBuffer();
    if (answer) soundFilesHere = false;                       // (the server is there and has no such file: this place carries them the other way)
  }
  await needPack('sounds');
  return embeddedSound(url) || Promise.reject(new Error('no ' + url));
}
const wholeRecordings = new Map();                             // decoded, kept only for the moment: two guns may take their part of one file
function wholeRecording(file) {
  if (!wholeRecordings.has(file)) {
    const ctx = getAudioCtx();
    wholeRecordings.set(file, soundBytes(SAMPLE_FILES[file]).then(bytes => new Promise((done, fail) => { ctx.decodeAudioData(bytes, done, fail)?.catch?.(fail); })));
    setTimeout(() => wholeRecordings.delete(file), 8000);
  }
  return wholeRecordings.get(file);
}
// `def` is a row of WEAPON_SAMPLES and its like: { file, from, len, fade, rate }. The clip is that part of the file.
function recording(def) {
  const speed = def.rate[1], to = def.from + def.len * speed;
  return clipNamed(`${def.file} ${def.from}-${to.toFixed(3)}`, () => wholeRecording(def.file).then(whole => clipFrom(def.file, whole, { from: def.from, to, fade: def.fade * speed })));
}

// 🍳 Made-up sounds: the recipe is drawn once, faster than it sounds, then it is a clip like the others. `mastered`: a gun, driven hard
// into a compressor and a soft clipper the way a recorded shot is (about 7 dB between its peak and its level).
const SETTLED = .15;                                         // (see installMasterVolume)
function cooked(name, make, options = {}) {
  return clipNamed(name, async () => {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext, rate = getAudioCtx().sampleRate, { layers, secs } = sketchSound(make, options);
    const kitchen = new Offline(1, Math.ceil((SETTLED + secs + .06) * rate), rate), input = kitchen.createGain(), comp = kitchen.createDynamicsCompressor();
    input.connect(comp);
    if (options.mastered) {
      input.gain.value = 25;
      comp.threshold.value = -22; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = .002; comp.release.value = .09;
      const clip = kitchen.createWaveShaper(); clip.curve = ceilingCurve();
      const down = kitchen.createGain(); down.gain.value = 2.2;
      comp.connect(down).connect(clip).connect(kitchen.destination);
    } else comp.connect(kitchen.destination);
    drawLayers(kitchen, SETTLED, input, layers);
    return clipFrom(name, await kitchen.startRendering());
  });
}

// ── playing ─────────────────────────────────────────────────────────────────
// How many of a kind may sound at once. One too many: the quietest stops, or the new one does not start if that is the quietest.
const VOICES = { own: 18, world: 16, boom: 6, step: 6, cue: 14 };
const playing = { own: [], world: [], boom: [], step: [], cue: [] };
function stopVoice(v, after = 0) {
  if (v.over) return;
  v.over = true;
  const kind = playing[v.on], at = kind.indexOf(v), now = v.ctx.currentTime + after;
  if (at >= 0) kind.splice(at, 1);
  try { v.gain.gain.cancelScheduledValues(now); v.gain.gain.setTargetAtTime(0, now, .003); v.src.stop(now + .02); } catch (e) {}
}
function roomForVoice(on, level) {
  const kind = playing[on];
  if (kind.length < VOICES[on]) return true;
  const now = kind[0].ctx.currentTime, fading = v => v.level - 25 * Math.max(0, now - v.start);
  const quietest = kind.reduce((a, b) => fading(b) < fading(a) ? b : a);
  if (on !== 'cue' && fading(quietest) > level) return false;
  stopVoice(quietest);
  return true;
}
const _solo = {};
// clip: from `recording` or `cooked` (null: nothing happens) · db: how loud · volume: 1 is what the table says · on: which kind (VOICES)
// place: from heardFrom · when: a time of ctx · room: how much of it the walls get · solo: a name; the one before of that name stops
function playClip(clip, { db = -24, volume = 1, pitch = 1, on = 'world', place = null, when = 0, room = 0, solo = '', shape = null } = {}) {
  const ctx = getAudioCtx();
  if (!clip || !ctx || ctx.state !== 'running' || !(volume > 0)) return null;
  const level = db + toDb(volume) + (place ? place.db : 0), start = Math.max(ctx.currentTime, when);
  if (level < -66 || !roomForVoice(on, level)) return null;
  const src = ctx.createBufferSource(), gain = ctx.createGain(), nodes = [src, gain], desk = soundDesk(ctx);
  src.buffer = clip.buffer; src.playbackRate.value = pitch;
  gain.gain.value = Math.min(fromDb(level - clip.loud), .9 / clip.peak);
  let last = src;
  const then = node => { last.connect(node); last = node; if (node !== gain) nodes.push(node); };
  const filter = (type, hz, db) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; if (db !== undefined) f.gain.value = db; then(f); };
  then(gain);
  if (shape?.attack) filter('highshelf', 2500, shape.attack);
  if (shape?.body) filter('lowshelf', 220, shape.body);
  if (place?.cut) filter('lowpass', place.cut);
  if (room > 0) { const send = ctx.createGain(); send.gain.value = room; last.connect(send).connect(getReverbBus(ctx, indoorsNow())); nodes.push(send); }
  if (place?.pan && ctx.createStereoPanner) { const pan = ctx.createStereoPanner(); pan.pan.value = place.pan; then(pan); }
  last.connect((desk[on === 'boom' || on === 'step' ? 'world' : on]).in);
  const voice = { ctx, src, gain, on, level, start };
  playing[on].push(voice);
  src.onended = () => { for (const n of nodes) n.disconnect(); const at = playing[on].indexOf(voice); if (at >= 0) playing[on].splice(at, 1); voice.over = true; };
  src.start(start);
  if (shape?.dur < 1) { const end = start + clip.secs / pitch * shape.dur; gain.gain.setTargetAtTime(0, end * .4 + start * .6, (end - start) * .25); src.stop(end + .05); }
  if (solo) { if (_solo[solo]) stopVoice(_solo[solo], Math.max(0, start - ctx.currentTime)); _solo[solo] = voice; }
  return voice;
}
// A made-up sound that is not there yet is worth a short wait (it takes a few milliseconds), not a late one.
function playCooked(name, make, options, how) {
  const clip = cooked(name, make, options);
  if (clip) return playClip(clip, how);
  const asked = performance.now(), entry = clips.get(name);
  entry.coming?.then(() => { if (entry.clip && performance.now() - asked < 180) playClip(entry.clip, how); });
  return null;
}

// ── 🎛️ your own shots, the way you like them (the SHOOT FX window) ─────────
let SHOOT_FX = { pitch: 1, vol: 1, attack: 1, body: 1, dur: 1 };
try { SHOOT_FX = { ...SHOOT_FX, ...JSON.parse(localStorage.getItem('pvp_shoot_fx') || 'null') }; } catch (e) {}
function saveShootFx() { try { localStorage.setItem('pvp_shoot_fx', JSON.stringify(SHOOT_FX)); } catch (e) {} }
const shotShape = () => ({ attack: toDb(Math.max(.15, SHOOT_FX.attack)), body: toDb(Math.max(.15, SHOOT_FX.body)), dur: SHOOT_FX.dur });

// ── a shot ──────────────────────────────────────────────────────────────────
// The pitch of the shot being made right now: your own skin has one (SKIN_PITCH), set for the length of one call.
let _wpnPitch = 1;
const _burstClipAt = {};
// A clip with a whole burst in it plays once per burst, not once per bullet: while it still sounds, that shooter's other bullets are quiet.
function burstClipStillSounding(id, opts) {
  if (!BURST_CLIP_S[id]) return false;
  const key = id + ':' + (opts.remote ? opts.source || 'r' : 'me'), now = performance.now();
  if (_burstClipAt[key] && now - _burstClipAt[key] < BURST_CLIP_S[id] * 1000) return true;
  _burstClipAt[key] = now;
  return false;
}
const ownSkinOf = id => { try { return _activeModelSkin[id] || null; } catch (e) { return null; } };   // (a sound before the whole game has loaded must not throw)
function skinPitchFor(weaponId) {
  const skin = ownSkinOf(weaponId);
  return !skin || SKIN_SAMPLES[skin.id] || SKIN_VOICE[skin.id] ? 1 : skinPitchOf(skin.id);
}
function playWeaponSound(idOrWeapon, opts = {}) {
  if (window.PVP_BATTLE_SIM?.lowEffects && !window.PVP_BATTLE_SIM.allowSound()) return;
  const id = typeof idOrWeapon === 'object' ? idOrWeapon?.id : idOrWeapon;
  if (THROWN_SOUND_IDS.has(id)) return playSoundEvent('grenade_throw', { volume: opts.volume ?? .85, remote: opts.remote, position: opts.position, minGap: 40 });
  _wpnPitch = opts.remote ? (opts.skinId ? skinPitchOf(opts.skinId) : 1) : (id ? skinPitchFor(id) : 1);
  try { return _playWeaponSound(idOrWeapon, opts); } finally { _wpnPitch = 1; }
}
// How loud this gun is: by what kind it is (SHOT_DB), and the faster it fires the quieter each shot, because they add up.
function shotLevel(kind, weapon) {
  const gap = Number(weapon?.fireRate) || 300;
  return (SHOT_DB[kind] ?? SHOT_DB.other) - Math.max(0, Math.min(3.5, 1.6 * Math.log2(110 / gap)));
}
// What is heard when this gun fires: { clip, name, make, options, db }. Its skin's own voice, a recording, or the made-up shot.
function shotOf(id, base, remote) {
  const skin = remote ? null : ownSkinOf(id), fx = remote ? null : _skinFxFor(id), plain = weaponAudioProfile(id, base), db = shotLevel(plain.kind, base);
  if (skin && SKIN_VOICE[skin.id]) return { name: 'skin ' + skin.id, make: SKIN_VOICE[skin.id], options: { v: SOUND_MIX }, db };
  // A skin that is only another real gun plays the gun's recording; one with a voice of its own (a laser, a donut) keeps that.
  const ownVoice = fx?.sound && !REAL_GUN_VOICES.has(fx.sound.kind);
  const def = skin?.series === 'stealth' ? STEALTH_SHOT : (skin && SKIN_SAMPLES[skin.id]) || (ownVoice ? null : WEAPON_SAMPLES[id]);
  const clip = def && recording(def);
  if (clip) return { clip, db: def === STEALTH_SHOT ? SHOT_DB.pfft : db, rate: def.rate[0] + Math.random() * (def.rate[1] - def.rate[0]), recorded: true };
  const p = fx?.sound || plain, indoor = !!p.tail && indoorsNow();
  return { name: `shot ${fx?.sound ? 'skin ' + skin.id : id}${indoor ? ' in' : ''}`, db: fx?.sound ? shotLevel(p.kind, base) : db, rate: .98 + Math.random() * .04,
    make: s => shotRecipe(s, p, { dry: DRY_WEAPONS.has(id), indoor, violence: base ? weaponKickStrength(base, base.pellets || 1) : 1 }),
    options: { v: (p.vol || .3) * SOUND_MIX, mastered: GUN_BUS_KINDS.has(p.kind) } };
}
function _playWeaponSound(idOrWeapon, opts = {}) {
  if (!getAudioCtx()) return;
  const base = opts.baseWeapon || (typeof idOrWeapon === 'object' ? idOrWeapon : null) || WEAPONS.find(w => w.id === idOrWeapon);
  const id = (typeof idOrWeapon === 'object' ? idOrWeapon.id : idOrWeapon) || base?.id || 'weapon', remote = !!opts.remote;
  const place = remote ? heardFrom(opts.position, REACH.shot) : null;
  if (remote && !place) return;                                // out of earshot: not played, and it does not keep a near one quiet
  const key = `${id}_${remote ? 'r' : 'l'}`, now = performance.now();
  if (weaponSoundLastAt[key] && now - weaponSoundLastAt[key] < (opts.minGap ?? (remote ? 55 : 18))) return;
  weaponSoundLastAt[key] = now;
  const shot = shotOf(id, base, remote), dry = DRY_WEAPONS.has(id), alone = ONE_SHOT_AT_A_TIME.has(id);
  if (shot.recorded && burstClipStillSounding(id, opts)) return;
  const own = !remote;
  const how = { db: shot.db - (remote ? 2 : 0), volume: (opts.volume ?? 1) * (own ? SHOOT_FX.vol * Math.min(1.25, hyperrealismFactor('audio')) : 1),
    pitch: (shot.rate || 1) * _wpnPitch * (own ? SHOOT_FX.pitch : 1), on: own ? 'own' : 'world', place, shape: own ? shotShape() : null,
    room: dry || alone ? 0 : own ? .05 : .1, solo: alone ? id + ':' + (remote ? opts.source || 'r' : 'me') : '' };
  if (shot.clip) playClip(shot.clip, how); else playCooked(shot.name, shot.make, shot.options, how);
  const chime = own && SKIN_CHIME[ownSkinOf(id)?.id];          // a skin that rings after its shot (the Midas Revolver)
  if (chime) playCooked('chime ' + ownSkinOf(id).id, chime, { v: SOUND_MIX }, { db: -30, on: 'own', when: getAudioCtx().currentTime + .03 });
}

// ── everything else that makes a sound ──────────────────────────────────────
function playSoundEvent(name, opts = {}) {
  const before = _wpnPitch;
  try {
    // your own melee or support skin has a pitch too
    if (!opts.remote && (/^(melee_|chainsaw_)/.test(name) || name === 'katana_deflect' || name === 'air_launch')) {
      const [items, idx, worn, skins, models] = activeSlot === 'melee' ? [MELEE_ITEMS, selectedMeleeIdx, equippedMeleeModelSkins, MELEE_MODEL_SKINS, meleeModels]
        : activeSlot === 'support' ? [SUPPORT_ITEMS, selectedSupportIdx, equippedSupportModelSkins, SUPPORT_MODEL_SKINS, supportModels] : [[]];
      const id = worn?.[items[idx]?.id], skin = id && skins.find(s => s.id === id && s._model === models[idx]);
      if (skin) _wpnPitch = skinPitchOf(skin.id);
    }
    return _playSoundEvent(name, opts);
  } finally { _wpnPitch = before; }
}
const _eventSampleState = {};
// One of an event's recordings, never the same twice running. null: none is here yet, or this one is too small for a recording. false: it is
// already being heard (one rocket is announced twice).
function eventRecording(name, volume) {
  const E = EVENT_SAMPLES[name];
  if (!E || volume < E.min) return null;
  const ready = E.clips.map(def => ({ def, clip: recording(def) })).filter(c => c.clip);
  if (!ready.length) return null;
  const last = _eventSampleState[name] || (_eventSampleState[name] = { def: null, at: -1e9 }), now = performance.now();
  if (now - last.at < E.dedupe) return false;
  let k = Math.floor(Math.random() * ready.length);
  if (ready.length > 1 && ready[k].def === last.def) k = (k + 1) % ready.length;
  last.def = ready[k].def; last.at = now;
  return ready[k];
}
function _playSoundEvent(name, opts = {}) {
  if (!getAudioCtx()) return;
  name = modeRules().sounds?.[name] || name;                    // (a mode may have its own: parkour runs on roofs)
  const E = EVENT_SOUNDS[name] || EVENT_SOUNDS.thud, on = E.on || 'world', place = heardFrom(opts.position, REACH[on] || REACH.world);
  if (!place) return;
  const key = `${name}_${opts.remote ? 'r' : 'l'}`, now = performance.now(), minGap = opts.minGap ?? 80;
  if (soundEventLastAt[key] && now - soundEventLastAt[key] < minGap) return;
  soundEventLastAt[key] = now;
  const volume = opts.volume ?? 1, real = eventRecording(name, volume);
  if (real === false) return;
  const how = { db: E.db, volume, pitch: (opts.pitch || 1) * _wpnPitch, on, place, room: E.room || 0 };
  if (E.duck) makeRoomForCue(getAudioCtx());
  if (real) { const [a, b] = real.def.rate; how.pitch *= a + Math.random() * (b - a); return void playClip(real.clip, how); }
  if (on !== 'cue') how.pitch *= .97 + Math.random() * .06;    // (or the same step a hundred times)
  const kind = E.by ? String(opts[E.by] ?? '') : '';
  playCooked(`event ${name} ${kind}`, s => E.make(s, opts), { v: SOUND_MIX }, how);
}
// Somebody else's step. `heard` comes from enemyStepSound: { gain, pan, lowpass }.
function playStepSound(heard, volume, pitch) {
  if (!heard || heard.gain <= .005) return;
  playCooked('event footstep ', EVENT_SOUNDS.footstep.make, { v: SOUND_MIX }, { db: STEP_DB.others, volume: heard.gain * volume, pitch, on: 'step', place: { db: 0, pan: heard.pan, cut: heard.lowpass } });
}
// What an object of a skin does as it is drawn, turned or loaded (OBJECT_SFX).
function playObjectSound(name, how = {}) {
  const known = OBJECT_SFX[name] ? name : 'click';
  return playCooked('object ' + known, OBJECT_SFX[known], { v: .7 }, { db: OBJECT_SFX_DB[known] ?? -30, on: 'own', ...how });
}
function playEquipSound(name) { if (name) playObjectSound(name); }

// ── 🔁 a reload ─────────────────────────────────────────────────────────────
// Read off the animation: RELOAD_PROPS says when a magazine leaves and when the fresh one seats, RELOAD_KEYS when a cylinder swings out or a pump
// is racked, and each gets its sound at that moment.
const _asmBeatCache = {};
function assemblyBeats(id, trackOverride) {                    // where a weapon's moving parts open and shut, as fractions of the reload
  if (!trackOverride && id in _asmBeatCache) return _asmBeatCache[id];
  const keys = trackOverride || RELOAD_KEYS[id], keep = v => trackOverride ? v : (_asmBeatCache[id] = v);
  const moved = k => Math.abs(k.ax) + Math.abs(k.ay) + Math.abs(k.az) + Math.abs(k.arx) + Math.abs(k.ary) + Math.abs(k.arz);
  const most = keys ? Math.max(0, ...keys.map(moved)) : 0;
  if (most < .005) return keep(null);
  const far = keys.filter(k => moved(k) > most * .5);
  return keep({ open: far[0].t, shut: Math.min(.99, far.at(-1).t + .06) });
}
let _reloadVoices = [];
function stopReloadSound() { _reloadVoices.forEach(v => stopVoice(v)); _reloadVoices = []; }
function playReloadSound(w, durMs, plan) {
  const ctx = getAudioCtx(), id = w?.id || '';
  if (!ctx || ctx.state !== 'running' || ownSkinOf(id)?.rarity === 'donut') return;     // (the donuts load themselves, with sounds of their own)
  stopReloadSound();
  const dur = Math.max(.2, (durMs || w?.reloadTime || 1500) / 1000), t0 = ctx.currentTime, at = frac => t0 + dur * frac;
  const keep = v => { if (v) _reloadVoices.push(v); };
  const part = (name, when, pitch = 1) => { const [db, make] = RELOAD_SOUNDS[name]; keep(playCooked('reload ' + name, make, { v: .62 }, { db, on: 'own', when, pitch, room: .05 })); };
  const thing = (name, when) => keep(playObjectSound(name, { when, room: .05 }));
  const falling = (n, when) => { for (let i = 0; i < n; i++) part('brass', when + i * .045 + Math.random() * .05, .85 + Math.random() * .4); };

  const fx = _skinFxFor(id), skinReload = plan?.skin ? plan : fx?.reload, steps = skinReload?.props || plan?.props || RELOAD_PROPS[id] || [];
  let magOut = false;
  for (const e of steps) {
    const t = at(e.t), arriving = e.m === 'arrive', [leave, seat, pieces] = RELOAD_STEPS[e.k] || [null, null, 5];
    if (PROP_SFX[e.k]) thing(PROP_SFX[e.k][arriving ? 1 : 0], t);
    else if (e.k === 'mag' && e.dust) { thing(PROP_SFX.ash[0], t); magOut = true; }       // a mag that turns to ash makes no clatter
    else if (arriving && seat) part(seat, t);
    else if (!arriving && leave) { part(leave, t); magOut = true; }
    else falling(Math.min(pieces, e.n || 1), t);
  }
  // An object's reload is the object's: its own beats, the sound it finishes on, and none of the gun's.
  if (skinReload) {
    for (const b of skinReload.beats) thing(b.s, at(b.t));
    if (skinReload.finish) thing(skinReload.finish, at(.94));
    return;
  }
  const beats = assemblyBeats(id, plan?.keys);
  if (beats) { part('open', at(beats.open)); part('shut', at(beats.shut)); }
  if (!steps.length) { part('magOut', at(.22)); part('magIn', at(.62)); }                 // a weapon with no table of its own: never silent
  if (magOut || !steps.length) part('bolt', at(.93));
}

// ── what will be needed soon ────────────────────────────────────────────────
// Your own guns and the ones around you, the sounds of every fight: fetched or made before the first shot. Called every frame; it looks once a
// second, and while something is missing it makes three at a time, eight times a second: nobody feels it.
let _warmAt = 0;
function* soundsWorthHaving() {
  const mine = [selectedPrimaryIdx, typeof selectedSecondaryIdx === 'undefined' ? null : selectedSecondaryIdx, currentWeaponIdx].filter(i => i != null).map(i => WEAPONS[i]).filter(Boolean);
  for (const w of mine) yield shotOf(w.id, w, false);
  for (const name of FIGHT_SOUNDS) if (EVENT_SAMPLES[name]) for (const def of EVENT_SAMPLES[name].clips) yield { clip: recording(def) };
  for (const name of FIGHT_SOUNDS) if (!EVENT_SOUNDS[name].by) yield { name: `event ${name} `, make: s => EVENT_SOUNDS[name].make(s, {}), options: { v: SOUND_MIX } };
  for (const [name, [, make]] of Object.entries(RELOAD_SOUNDS)) yield { name: 'reload ' + name, make, options: { v: .62 } };
  if (typeof gameBots !== 'undefined') for (const id of new Set(gameBots.map(b => b.weaponId))) if (id) yield shotOf(id, WEAPONS.find(w => w.id === id), true);
}
function warmSounds() {
  const now = performance.now();
  if (now < _warmAt) return;
  _warmAt = now + 1000;
  let made = 0;
  for (const s of soundsWorthHaving()) {
    if (s.clip || !s.make || clips.get(s.name)?.clip) continue;
    if (!clips.has(s.name)) { cooked(s.name, s.make, s.options); if (++made >= 3) { _warmAt = now + 120; return; } }
  }
}
