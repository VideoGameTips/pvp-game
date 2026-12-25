// ── 🎯 Hit grades ───────────────────────────────────────────────────────────
// Every hit is graded by two things the player can act on: was it a CRITICAL
// (a head hit) and how much of the damage survived the range (falloff 1.0 = all
// of it). The grade sets the colour of the number that flies off the target and
// the pitch/ring of the click.
//
//   white   normal hit, most of the damage lost to range   (falloff < 0.60)
//   yellow  normal hit, medium or no drop-off
//   orange  critical, a fair amount lost to range           (falloff < 0.90)
//   red     critical, nearly no drop-off                    (falloff >= 0.90)
//   blue    critical dead on the head centre, no drop-off   (rare)
//
// 'Dead on' is within PERFECT_HEAD_MISS metres of the head sphere's centre (the
// sphere is 0.28 m, so about one head hit in twelve at a normal spread).
const HIT_TIERS = {
  white:  { color: '#ffffff', size: 0,  rank: 0, click: 0.86 },
  yellow: { color: '#ffd83a', size: 2,  rank: 1, click: 1.00 },
  orange: { color: '#ff8a1f', size: 5,  rank: 2, click: 1.00 },
  red:    { color: '#ff2b2b', size: 7,  rank: 3, click: 1.12 },
  blue:   { color: '#3db4ff', size: 11, rank: 4, click: 1.30 },
};
const PERFECT_HEAD_MISS = 0.085;
function gradeHit(headshot, falloff, headMiss) {
  if (headshot) {
    if (falloff >= 0.97 && headMiss != null && headMiss <= PERFECT_HEAD_MISS) return 'blue';
    return falloff >= 0.9 ? 'red' : 'orange';
  }
  return falloff < 0.6 ? 'white' : 'yellow';
}

// Numbers that fly off the target. They are anchored to the world point that was hit and fling
// themselves sideways, AWAY from the crosshair (left of centre goes left, right goes right), up
// and then down under a little gravity. The old per-hit number sat up and to the right and
// stacked five-deep on the kill confirm (#40); this one never goes near the middle of the screen.
const _flyNums = [];
let _flyFlip = 0;
const _flyGate = {};          // targetId -> { t, rank }: a fast gun does not need 35 numbers a second
function spawnHitNumber(targetId, worldPos, damage, tier, label = null, hack = false) {
  if (!(damage > 0) || !worldPos) return;
  const T = HIT_TIERS[tier] || HIT_TIERS.white;
  const now = performance.now();
  const g = _flyGate[targetId];
  if (g && now - g.t < 45 && T.rank <= g.rank) return;
  _flyGate[targetId] = { t: now, rank: T.rank };
  const sc = worldToScreen(worldPos);
  if (!sc) return;
  while (_flyNums.length >= 18) { const o = _flyNums.shift(); o.el.remove(); }
  const el = document.createElement('div');
  el.setAttribute('style', DMG_BASE_STYLE);
  el.style.color = T.color;
  el.style.fontSize = Math.min(42, 14 + T.size + Math.floor(damage / 9)) + 'px';
  if (tier === 'blue') el.style.textShadow = '-1px -1px 0 #002a55,1px -1px 0 #002a55,-1px 1px 0 #002a55,1px 1px 0 #002a55,0 0 12px #3db4ff';
  el.textContent = label ?? damage;
  document.body.appendChild(el);
  if (hack) _hackFlicker(el, String(label ?? damage), hack === true ? 'hack' : hack);
  const mid = window.innerWidth / 2;
  const side = Math.abs(sc.x - mid) < 40 ? ((_flyFlip++ & 1) ? 1 : -1) : (sc.x < mid ? -1 : 1);
  _flyNums.push({
    el, pos: worldPos.clone(), t0: now, tier,
    vx: side * (120 + Math.random() * 80),
    vy: -(170 + Math.random() * 70),
    life: tier === 'blue' ? 1150 : tier === 'white' || tier === 'yellow' ? 780 : 950,
  });
}
function updateFlyNumbers() {
  if (!_flyNums.length) return;
  const now = performance.now();
  for (let i = _flyNums.length - 1; i >= 0; i--) {
    const o = _flyNums[i];
    const age = now - o.t0;
    if (age >= o.life) { o.el.remove(); _flyNums.splice(i, 1); continue; }
    const sc = worldToScreen(o.pos);
    if (!sc) { o.el.style.display = 'none'; continue; }
    const s = age / 1000;
    o.el.style.display = 'block';
    o.el.style.left = (sc.x + o.vx * s) + 'px';
    o.el.style.top  = (sc.y + o.vy * s + 520 * s * s * 0.5) + 'px';
    const pop = age < 110 ? 1 + 0.45 * (1 - age / 110) : 1;      // lands with a little punch
    o.el.style.transform = 'translate(-50%,-50%) scale(' + pop.toFixed(2) + ')';
    const fadeAt = o.life * 0.55;
    o.el.style.opacity = age < fadeAt ? '1' : String(Math.max(0, 1 - (age - fadeAt) / (o.life - fadeAt)));
  }
}

let _lobbyHitNoted = false;
function noteLobbyHit() {
  if (_lobbyHitNoted) return;
  _lobbyHitNoted = true;
  pushFeedLine('No damage in the lobby — DUEL or MODES to fight', '', '#aaffaa', true);
}
// ⭐ Level and win streak under the tag. Only drawn when the server sent them (an older server does not), and only
// rewritten when a number changed -- this runs every frame.
let _lobbyStatsKey = '';
function syncLobbyStats(on) {
  const el = document.getElementById('lobby-stats');
  if (!el) return;
  const u = currentUser;
  const ok = !!(on && u && !u.isAdmin && typeof u.level === 'number' && u.level > 0);
  if ((el.style.display === 'block') !== ok) el.style.display = ok ? 'block' : 'none';
  if (!ok) return;
  const key = [u.level, u.xp, u.levelXp, u.nextLevelXp, u.winStreak, u.bestStreak].join(':');
  if (key === _lobbyStatsKey) return;
  _lobbyStatsKey = key;
  const span = Math.max(1, (u.nextLevelXp || 0) - (u.levelXp || 0)), into = Math.max(0, Math.min(span, (u.xp || 0) - (u.levelXp || 0)));
  const set = (id, t) => { const n = document.getElementById(id); if (n && n.textContent !== t) n.textContent = t; };
  set('ls-lv', 'LV ' + u.level);
  set('ls-xp', into + ' / ' + span + ' XP');
  const fill = document.getElementById('ls-fill'); if (fill) fill.style.width = Math.round(into / span * 100) + '%';
  const st = u.winStreak || 0;
  set('ls-n', String(st));
  const flames = document.getElementById('ls-fire'); if (flames) flames.innerHTML = PVP_ICON('bolt').repeat(st >= 10 ? 3 : st >= 5 ? 2 : 1);
  set('ls-best', (u.bestStreak || 0) > 0 ? 'BEST ' + u.bestStreak : '');
  const row = document.getElementById('ls-streak');
  if (row) { row.classList.toggle('hot', st >= 3); row.classList.toggle('cold', st === 0); }
}
// ⚠️ On a map with no wall the edge is just ground that stops: say so a few metres before it.
let _edgeWarnEl = null;
function syncEdgeWarning() {
  let near = false;
  if (MAP_BOT_BOUNDS[activeMapName] && activeMapName !== ZOMBIE_TOWER_MAP && gameStarted && !inLobby && !isDead && !match?.zombie?.story) {
    const b = MAP_BOUNDS[activeMapName];
    near = Math.min(b.halfX - Math.abs(camera.position.x), b.halfZ - Math.abs(camera.position.z)) < 7;
  }
  if (!near && !_edgeWarnEl) return;
  if (!_edgeWarnEl) {
    _edgeWarnEl = document.createElement('div');
    _edgeWarnEl.style.cssText = 'position:fixed;top:17%;left:50%;transform:translateX(-50%);z-index:60;display:none;padding:6px 16px;'
      + 'border-radius:8px;background:rgba(110,18,18,0.82);border:1px solid #ff8a6a;color:#ffe0d4;pointer-events:none;'
      + 'font:700 14px/1.3 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;letter-spacing:1px;white-space:nowrap;';
    _edgeWarnEl.textContent = 'EDGE OF THE ARENA — TURN BACK';
    document.body.appendChild(_edgeWarnEl);
  }
  const want = near ? 'block' : 'none';
  if (_edgeWarnEl.style.display !== want) _edgeWarnEl.style.display = want;
}
function syncLobbyTag() {
  const el = document.getElementById('lobby-tag');
  const on = gameStarted && inLobby;
  if (el && (el.style.display === 'block') !== on) el.style.display = on ? 'block' : 'none';
  syncLobbyStats(on);
  // The key list is for learning, which happens in the lobby — not over the weapon slots mid-fight (#37).
  const keys = document.getElementById('controls-hint');
  if (keys && !isTouchUI()) { const want = on ? '' : 'none'; if (keys.style.display !== want) keys.style.display = want; }
}

// ── 🪟 In-game dialogs (#43) ────────────────────────────────────────────────
// The browser's own alert / confirm / prompt were grey system boxes with the site address on top —
// a different look on every phone — and froze the game while open. One dialog in the #21 frame
// replaces all three. confirm/prompt callers await the answer; every other alert() goes through
// uiAlert without blocking. Text is translated as the old i18n wrappers did.
// control: optional object that gets control.close(value) — for a dialog that can be taken
// back from outside, like a duel challenge that expired (#46).
function uiDialog({ message, okText = 'OK', cancelText = null, input = null, control = null, password = false }) {
  return new Promise(resolve => {
    releasePointer();                     // a locked mouse can't click it (#25)
    const wrap = document.createElement('div');
    wrap.className = 'ui-dialog-wrap';
    wrap.innerHTML = `<div class="ui-dialog" role="dialog" aria-modal="true">
      <div class="ui-dialog-msg" data-no-i18n></div>
      ${input !== null ? '<input class="ui-dialog-input" maxlength="64" autocomplete="off"' + (password ? ' type="password"' : '') + '>' : ''}
      <div class="ui-dialog-btns">${cancelText ? '<button type="button" class="ui-cancel"></button>' : ''}<button type="button" class="ui-ok"></button></div>
    </div>`;
    wrap.querySelector('.ui-dialog-msg').textContent = plainWords(I18N.t(String(message ?? '')));
    const ok = wrap.querySelector('.ui-ok'), cancel = wrap.querySelector('.ui-cancel'), inp = wrap.querySelector('.ui-dialog-input');
    ok.textContent = okText;
    if (cancel) cancel.textContent = cancelText;
    if (inp) inp.value = input || '';
    const done = v => { if (!wrap.isConnected) return; document.removeEventListener('keydown', key, true); wrap.remove(); resolve(v); };
    if (control) control.close = done;
    const key = e => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); ok.click(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); (cancel || ok).click(); }
      else e.stopPropagation();             // typing in the dialog must not move the player
    };
    ok.addEventListener('click', () => done(inp ? inp.value : true));
    if (cancel) cancel.addEventListener('click', () => done(inp ? null : false));
    document.addEventListener('keydown', key, true);
    document.body.appendChild(wrap);
    (inp || ok).focus();
  });
}
const uiAlert   = m => uiDialog({ message: m });
const uiConfirm = m => uiDialog({ message: m, okText: 'OK', cancelText: 'Cancel' });
const uiPrompt  = (m, d = '') => uiDialog({ message: m, okText: 'OK', cancelText: 'Cancel', input: d });
const uiPassPrompt = m => uiDialog({ message: m, okText: 'OK', cancelText: 'Cancel', input: '', password: true });
window.alert = m => { uiAlert(m); };   // the ~50 fire-and-forget alerts

// ── 🎯 Hit / kill / ammo at the crosshair (#34; the hitmarker itself was redrawn as an X, see below) ─────────────────────
// Before this a hit showed only a small number at the target (and a sound a muted phone never
// plays); a kill made the body vanish and left one line in the corner feed; an empty gun did
// nothing at all. Shooters answer all three where the eyes already are: on the crosshair.
// ── 🎯 The hitmarker, and what a CONFIRMED hit does at the crosshair ──────────────────────────────────────────────
// An X of four short ticks pointing at the crosshair, with a gap in the middle so the crosshair stays readable. It is
// its own element (#hitmarker, at the centre of the screen like the crosshair) so nothing it does moves the crosshair.
//   white = a hit · red = a headshot · gold = an elimination · grey = Lobby 13 (nothing takes damage there)
// A confirmed hit is one that really took health off someone: a bot or a dummy this client simulates is confirmed on the
// spot; a real player is confirmed by the server's 'playerHit' (so a shot that missed, was deflected, was blocked by a
// shield or a spawn guard, or that the server threw out, shows nothing). The same call draws the marker, plays the
// click and (if switched on) floats the number, so the three can never disagree.
//
// TO ADJUST IT: the timing, size and colour of each kind are in HITMARKER_LOOK below (ms and pixels, colours as CSS);
// the resting gap and stroke shape are in the `.hm-x` rules in index.html; the three sounds are 'hm_body', 'hm_head'
// and 'hm_kill' in playSoundEvent; the player's own choices (on/off, size, opacity, volume, numbers) are HITMARKER.
const HITMARKER_DEFAULT = { enabled: true, size: 1, opacity: 1, volume: 1, numbers: false };
function sanitizeHitmarker(o) {
  const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  o = o || {};
  return {
    enabled: o.enabled === undefined ? HITMARKER_DEFAULT.enabled : !!o.enabled,
    size: num(o.size, 0.5, 2, HITMARKER_DEFAULT.size),
    opacity: num(o.opacity, 0.2, 1, HITMARKER_DEFAULT.opacity),
    volume: num(o.volume, 0, 1, HITMARKER_DEFAULT.volume),
    numbers: o.numbers === undefined ? HITMARKER_DEFAULT.numbers : !!o.numbers,
  };
}
let HITMARKER = { ...HITMARKER_DEFAULT };
try { HITMARKER = sanitizeHitmarker(JSON.parse(localStorage.getItem('pvp_hitmarker') || '{}')); } catch (e) {}
function saveHitmarker() {
  HITMARKER = sanitizeHitmarker(HITMARKER);
  try { localStorage.setItem('pvp_hitmarker', JSON.stringify(HITMARKER)); } catch (e) {}
}
// grow: how far the ticks fly outward (px) in growMs, then they come back in and fade by totalMs. len: stroke length scale.
const HITMARKER_LOOK = {
  hit:   { color: '#ffffff', grow: 3.5, growMs: 60, totalMs: 190, len: 1.00 },
  head:  { color: '#ff3b30', grow: 6.5, growMs: 60, totalMs: 195, len: 1.10 },
  kill:  { color: '#ffc72e', grow: 8.0, growMs: 70, totalMs: 280, len: 1.25 },
  lobby: { color: '#aab0b8', grow: 3.0, growMs: 60, totalMs: 190, len: 1.00 },
};
const _hmEaseOut = u => 1 - Math.pow(1 - u, 3);
const _hmEaseInOut = u => u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
// Where the marker is `age` ms after a hit: how far out the ticks are (px from their resting place), their length scale and
// their opacity. null once it is over. Pure, and a function of time only: not of the frame rate or the fire rate.
function hitmarkerPose(look, age) {
  if (!(age >= 0) || age >= look.totalMs) return null;
  if (age < look.growMs) return { off: look.grow * _hmEaseOut(age / look.growMs), len: 1, alpha: 1 };
  const u = (age - look.growMs) / (look.totalMs - look.growMs), e = _hmEaseInOut(u);
  return { off: look.grow * (1 - e) - 1.2 * e, len: 1 - 0.25 * e, alpha: 1 - u * u };
}
const _hitmarkerPriority = kind => kind === 'kill' ? 3 : kind === 'head' ? 2 : 1;
// How far from the middle the ticks rest: outside whatever the player's crosshair is (a ring is round, so the X starts
// outside it; arms lie on the axes and the X on the diagonals clears them, more so for thick arms or a dot).
function hitmarkerRestGap(scale = 1) {
  let c = {}; try { c = CROSSHAIR || {}; } catch (e) {}
  const t = Math.max(1, +c.thickness || 2);
  const ring = c.shape === 'circle' ? (+c.size || 10) + t + 3 : 0;
  const dot = (c.shape === 'dot' || c.shape === 'crossdot' || +c.dot > 0) ? Math.max(+c.dot || 0, 2) + 5 : 0;
  return Math.max(7, ring, dot, (t / 2 + 3) * 1.42) + (scale - 1) * 3;
}
const _hmSet = (el, name, v) => { if (el.style.setProperty) el.style.setProperty(name, v); else el.style[name] = v; };
// One marker on screen: restarts on every hit (it never stacks), draws itself the moment it is called, then keeps itself
// going on animation frames (only while it is visible) from the clock, so it takes the same time at any frame rate.
function makeHitmarkerView(getEl) {
  const v = { el: null, kind: null, prio: 0, prioUntil: 0, t0: 0, raf: 0, active: false, gap: 7, scale: 1, op: 1 };
  const grab = () => v.el || (v.el = getEl());
  v.render = now => {
    const el = grab(); if (!el) return false;
    const look = HITMARKER_LOOK[v.kind] || HITMARKER_LOOK.hit, pose = hitmarkerPose(look, now - v.t0);
    if (!pose) { el.style.opacity = '0'; v.active = false; return false; }
    _hmSet(el, '--hm-gap', (v.gap + pose.off * v.scale).toFixed(2));
    _hmSet(el, '--hm-len', (look.len * pose.len).toFixed(3));
    el.style.opacity = (pose.alpha * v.op).toFixed(3);
    return true;
  };
  v.loop = () => { v.raf = 0; if (v.render(performance.now())) v.raf = requestAnimationFrame(v.loop); };
  v.play = (kind, now = performance.now()) => {
    const el = grab(); if (!el) return false;
    const look = HITMARKER_LOOK[kind] || HITMARKER_LOOK.hit, prio = _hitmarkerPriority(kind);
    if (now < v.prioUntil && prio < v.prio) return false;                    // a kill or a headshot is not overwritten by a body hit that lands in its first moments
    if (v.active && kind === v.kind && now - v.t0 < 16) return true;         // the pellets of one shotgun blast are one marker
    v.kind = kind; v.prio = prio; v.t0 = now; v.prioUntil = now + (kind === 'kill' ? 260 : 120);
    v.scale = HITMARKER.size; v.op = HITMARKER.opacity; v.gap = hitmarkerRestGap(v.scale);
    _hmSet(el, '--hm-s', String(v.scale));
    el.className = 'hm-x' + (kind === 'hit' ? '' : ' ' + kind); el.style.color = look.color;
    v.active = true; v.render(now);
    if (!v.raf) v.raf = requestAnimationFrame(v.loop);
    return true;
  };
  v.clear = () => {
    if (v.raf) cancelAnimationFrame(v.raf);
    v.raf = 0; v.active = false; v.prio = 0; v.prioUntil = 0;
    const el = v.el; if (el) el.style.opacity = '0';
  };
  return v;
}
// Damage numbers by the crosshair: up and to the side, rising a short way and fading. Very quick hits (the pellets of a
// shotgun, an SMG burst) add up into the number already on its way up, so it stays readable. Five elements, made once.
function makeHitNumberLayer(getHost) {
  const L = { host: null, slots: [], last: null, raf: 0, side: 1 };
  const DUR = 650, RISE = 26;
  const host = () => L.host || (L.host = getHost());
  const fill = s => { s.el.textContent = String(s.total); s.el.className = s.head ? 'head' : ''; s.el.style.fontSize = ((s.head ? 19 : 17) * HITMARKER.size).toFixed(1) + 'px'; };
  const draw = (s, now) => {
    const u = (now - s.t0) / DUR;
    if (u >= 1) { s.on = false; s.el.style.opacity = '0'; return false; }
    const e = 1 - (1 - u) * (1 - u);
    s.el.style.transform = 'translate(calc(-50% + ' + s.x.toFixed(1) + 'px),calc(-50% + ' + (s.y - RISE * e).toFixed(1) + 'px))';
    s.el.style.opacity = u < 0.55 ? '1' : String(Math.max(0, 1 - (u - 0.55) / 0.45));
    return true;
  };
  L.tick = () => { L.raf = 0; const now = performance.now(); let any = false; for (const s of L.slots) if (s.on && draw(s, now)) any = true; if (any) L.raf = requestAnimationFrame(L.tick); };
  L.add = (damage, head, now = performance.now()) => {
    const h = host(); damage = Math.round(damage);
    if (!h || !(damage > 0)) return false;
    const cur = L.last;
    if (cur && cur.on && now - cur.t0 < 260 && now - cur.last < 120) { cur.total += damage; cur.head = cur.head || !!head; cur.last = now; fill(cur); return true; }
    let s = L.slots.find(x => !x.on);
    if (!s) {
      if (L.slots.length < 5) { s = { el: document.createElement('b'), on: false }; h.appendChild(s.el); L.slots.push(s); }
      else s = L.slots.reduce((a, b) => a.t0 <= b.t0 ? a : b);
    }
    L.side = -L.side;                                                         // the next one goes to the other side of the crosshair
    Object.assign(s, { on: true, t0: now, last: now, total: damage, head: !!head, x: L.side * 26 * HITMARKER.size, y: -20 * HITMARKER.size });
    L.last = s; fill(s); draw(s, now);
    if (!L.raf) L.raf = requestAnimationFrame(L.tick);
    return true;
  };
  L.clear = () => { if (L.raf) cancelAnimationFrame(L.raf); L.raf = 0; L.last = null; for (const s of L.slots) { s.on = false; s.el.style.opacity = '0'; } };
  return L;
}
let hitmarkerPriorityUntil = 0, hitmarkerPriority = 0;      // (what the view last decided: the combat-feedback test and clearCombatFeedback read them)
const HITMARKER_VIEW = makeHitmarkerView(() => document.getElementById('hitmarker'));
const HITMARKER_NUMBERS = makeHitNumberLayer(() => document.getElementById('hm-dmg') || document.getElementById('hud'));
function showHitmarker(kind) {
  if (!HITMARKER.enabled) return;
  HITMARKER_VIEW.play(kind);
  hitmarkerPriority = HITMARKER_VIEW.prio; hitmarkerPriorityUntil = HITMARKER_VIEW.prioUntil;
}
function addHitNumber(damage, headshot) { if (HITMARKER.numbers) HITMARKER_NUMBERS.add(damage, headshot); }
// Fast hits can overlap. Duck dense hits without dropping body-shot cues.
const _hmSoundLog = [];
let _lastHeadDingAt = -1e9;     // when the last headshot ding rang: a kill's own tone waits for it (see confirmKill)
function playHitConfirmSound(kind, tier, pitch = 1) {
  const vol = HITMARKER.volume;
  if (!(vol > 0)) return false;
  const now = performance.now();
  while (_hmSoundLog.length && now - _hmSoundLog[0] > 500) _hmSoundLog.shift();
  const crowd = _hmSoundLog.length;
  _hmSoundLog.push(now);
  if (kind === 'head') _lastHeadDingAt = now;
  const base = kind === 'kill' ? 0.9 : kind === 'head' ? 0.85 : 0.7, duck = kind === 'kill' || kind === 'head' ? 1 : 1 / (1 + 0.08 * Math.min(crowd, 12));   // (a headshot ding is never ducked)
  playSoundEvent(kind === 'kill' ? 'hm_kill' : kind === 'head' ? 'hm_head' : 'hm_body',
    { volume: base * vol * duck, minGap: 0, tier, pitch });
  if(kind==='head')playSoundEvent('hm_body',{volume:.7*vol/(1+.08*Math.min(crowd,12)),minGap:0,tier,pitch});
  return true;
}
// A confirmed hit that is not a kill: marker, click, number (the number is what was actually taken off).
function hitConfirmed(kind, o = {}) {
  if(o.damage>0&&o.fd?.mesh)flashDamagedCharacter(o.fd.mesh);
  showHitmarker(kind);
  playHitConfirmSound(kind, o.tier);
  if (o.damage > 0) addHitNumber(o.damage, kind === 'head');
  if (o.fd && o.damage > 0) floatDamage(o.fd.id, o.fd.mesh, o.fd.raw, o.damage, kind === 'head', false, o.fd.meta);
}
// What a bullet has already been counted as (a bot's hit is confirmed here and then echoed by the server), and the grade it
// had when it was fired, so a player's hit, confirmed by the server a moment later, rings the same.
const _hmSeen = new Map(), _hmTiers = new Map();
function _hmFirstTime(targetId, bulletId, now = performance.now()) {
  if (!bulletId) return true;
  if (_hmSeen.size > 120) for (const [k, t] of _hmSeen) if (now - t > 2000) _hmSeen.delete(k);
  const key = targetId + '|' + bulletId;
  if (_hmSeen.has(key)) return false;
  _hmSeen.set(key, now);
  return true;
}
function _hmRememberTier(bulletId, tier) {
  if (!bulletId || !tier) return;
  if (_hmTiers.size > 64) _hmTiers.delete(_hmTiers.keys().next().value);
  _hmTiers.set(bulletId, tier);
}
// The server's word that I took health off someone (a real player, or a bot this client does not simulate): `dealt` is what
// it took (older servers: the drop in what we knew of their health). Nothing taken, nothing shown; a reflected round, an
// environmental tick or a heal is not my hit. Lethal body shots play their impact, but leave the marker to confirmKill.
function hitConfirmFromServer(data, knownHpBefore) {
  if (!data || data.shooterId !== myId || data.targetId === myId) return false;
  if (data.healthEvent === 'environment' || data.healthEvent === 'heal' || inLobby) return false;
  if (!_hmFirstTime(data.targetId, data.bulletId)) return false;
  const dealt = Number.isFinite(data.dealt) ? data.dealt : (Number.isFinite(knownHpBefore) && Number.isFinite(data.hp) ? knownHpBefore - data.hp : 0);
  if (!(dealt > 0)) return false;
  const head = !!data.headshot;
  const saved = _fdMeta.get(data.targetId + '|' + data.bulletId) || {};
  const meta = { ...saved, reflected: !!data.reflected || !!data.reflectedDamage || !!saved.reflected,
    critical: !!data.shattered || !!saved.critical };
  matchNoteHit(data.weapon, dealt, head);                                          // (the match analysis)
  if (data.hp <= 0) { floatDamage(data.targetId, remoteMeshes[data.targetId], _fdRaw.get(data.bulletId), dealt, head, true, meta);
    playHitConfirmSound(head ? 'head' : 'hit', _hmTiers.get(data.bulletId));   // (a killing headshot rings the ding too)
    addHitNumber(dealt, head);
    return true;
  }
  hitConfirmed(head ? 'head' : 'hit', { tier: _hmTiers.get(data.bulletId), damage: dealt, fd: { id: data.targetId, mesh: remoteMeshes[data.targetId], raw: _fdRaw.get(data.bulletId), meta } });
  return true;
}
// The local hit path and the server's echo both report the same kill; only the first one counts.
const KILL_CHAIN_MS = 10000, KILL_ECHO_MS = 2500;
const _killConfirms = new Map();
let _killChainCount = 0, _killChainAt = 0;
function confirmKill(id, name) {
  if (!id || id === myId || inLobby || match?.over) return false;
  if ((players[id]?.team ?? resolveBot(id)?.team) === 'ally' && match?.type !== 'ffa') return false;
  const now = performance.now();
  for (const [target, at] of _killConfirms) if (now - at >= KILL_ECHO_MS) _killConfirms.delete(target);
  if (_killConfirms.has(id)) return false;
  _killConfirms.set(id, now);
  matchNoteKill((_killInfo[id] && _killInfo[id].weapon) || heldItemId());          // (the match analysis)
  _killChainCount = now - _killChainAt <= KILL_CHAIN_MS ? _killChainCount + 1 : 1;
  _killChainAt = now;
  const round = match?.roundActive ? match._aceRound : null;
  const ace = round?.remaining.delete(id) && round.remaining.size === 0 && round.total >= 2;
  showHitmarker('kill');
  feelKillPulse();
  // Logarithmic steps stay audible through long chains without capping the count or pitch.
  { const kp = 1 + .29 * Math.log2(_killChainCount), since = performance.now() - _lastHeadDingAt;
    // A killing headshot used to play the ding and the elimination tone on the same instant, and the loud elimination cue buried the ding: you
    // heard a kill, never the headshot. The kill tone now waits for the ding to land.
    if (since < 250) setTimeout(() => playHitConfirmSound('kill', undefined, kp), 170 - Math.min(since, 150)); else playHitConfirmSound('kill', undefined, kp); }
  if (_killChainCount >= 2 || ace) showKillBanner(_killChainCount, ace, round?.total);
  const el = document.getElementById('kill-confirm');
  if (el) {
    const info = _killInfo[id];
    const caption = info?.killer === myId && now - info.t < 4000 ? eliminationCaption(info) : '';
    el.textContent = (caption || I18N.t('ELIMINATED')) + ' \u00b7 ' + (name || 'Enemy');
    el.style.transition = 'none'; el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.style.transition = 'opacity 0.25s'; el.style.opacity = '0'; }, 900);
  }
  return true;
}
// A kill used to make the body vanish on the spot. It tips over for a moment first, so you see it
// go down — and is upright again before anything can show it again (respawns set visible = true).
// Undoes dropBody's fall-over tilt (and any finisher rotation) on respawn.
// dropBody only self-heals the tilt on its own 1600ms timeout, which a rapid
// re-kill orphans (each dropBody call mints a fresh _drop token, so the prior
// timeout's reset silently no-ops) — so a respawn must force it back upright
// itself rather than trust that timeout to have run. Yaw (rotation.y) is left
// alone; only the fall-over's x/z tilt is cleared.
function resetDeathPose(mesh) {
  window.PVP_RAGDOLL?.reset(mesh);
  if (!mesh) return;
  mesh._drop = null;
  mesh.rotation.x = 0;
  mesh.rotation.z = 0;
  const rig = mesh._rig;
  if (rig) {
    Object.assign(rig, BODY_AT_REST);
    for (const part of [rig.legL, rig.legR, rig.kneeL, rig.kneeR, rig.footL, rig.footR,
                        rig.armL, rig.armR, rig.elbowL, rig.elbowR, rig.wristL, rig.wristR,
                        rig.head, rig.torso, rig.neck, rig.pelvis]) {
      if (!part) continue;
      part.rotation.x = 0; part.rotation.y = 0; part.rotation.z = 0;
    }
    if (rig.torso) rig.torso.scale.set(1, 1, 1);
  }
  for (const child of mesh.children || []) {
    if (child._baseY !== undefined) child.position.y = child._baseY;
  }
}

function syncBotMesh(bot, opts = {}) {
  if (!bot) return null;
  if (opts.resetPose) {
    bot._vision = null;
    bot.yVel = 0;
    bot._airCarryX = 0; bot._airCarryZ = 0; bot._airCarryUntil = 0;
    bot._slideUntil = 0; bot._rootUntil = 0;
    clearBotStatusEffects(bot);                       // a respawned body is not still on fire or frozen
    // Left set, animateCharacters reads it again next frame and the fresh body
    // stands up still groping for a magazine.
    bot.reloadUntil = 0; bot.reloadFrom = 0;
    bot._gunAbilityBuff=null;bot._gunAbilityPower=null;bot._gunAbilityVolley=null;bot._regularMelee=null;
    bot._meleeCombo=0;bot._meleeAbilityAt=Date.now()+1500;bot._deflectUntil=0;
    bot.y = (typeof botGroundYAt === 'function') ? botGroundYAt(bot.x || 0, bot.z || 0, 0, 1.05, 2.2) : 0;
  }
  const mesh = remoteMeshes[bot.id];
  if (!mesh) return null;
  if(opts.resetPose)armRemoteMesh(mesh,bot.weaponId);
  const y = Number.isFinite(bot.y) ? bot.y : 0;
  mesh.position.set(bot.x || 0, y, bot.z || 0);
  mesh._turnTo = (bot.rotY || 0) + Math.PI;                  // (turnBody brings the body round)
  if (opts.resetPose || mesh.visible === false) mesh.rotation.y = mesh._turnTo;
  if (opts.visible !== undefined) mesh.visible = !!opts.visible;
  if (opts.resetPose) resetDeathPose(mesh);
  return mesh;
}

// The ragdoll takes a body over the moment it dies. A finisher the killer chose wins over it: while one owns the body the
// ragdoll is told it already has it (true), so it never starts, and dropBody does not tip the body over either.
function ragdollDeath(id, weaponId) {
  const m = remoteMeshes[id];
  if (m && m._finisher && performance.now() < m._finisher.until) return true;
  if (match?.type === 'br' && id !== myId && m && m.position.distanceTo(camera.position) > 40) { m.visible = false; return true; }   // 👑 too far to see it fall
  return window.PVP_RAGDOLL?.death(id, weaponId);
}
function dropBody(id) {
  if (ragdollDeath(id)) return;
  const mesh = remoteMeshes[id];
  if (!mesh || mesh._drop || !mesh.visible) return;
  const token = (mesh._drop = {});
  const from = mesh.rotation.x, tip = t => { if (mesh._drop === token) mesh.rotation.x = from - (Math.PI / 2) * t * t; };
  playFor(280, tip).then(() => tip(1));
  setTimeout(() => {
    if (mesh._drop !== token) return;
    mesh._drop = null;
    mesh.rotation.x = from;
    if (players[id]?.dead !== false) mesh.visible = false;   // still dead (or gone): now it can disappear
  }, 1600);
}

const FINISHERS = [
  { id: 'launch',    name: 'Launch Finish',     color: 0x66ccff, title: 'LAUNCHED' },
  { id: 'spin',      name: 'Spinout Finish',    color: 0xffdd55, title: 'SPUN OUT' },
  { id: 'shatter',   name: 'Shatter Finish',    color: 0x9fe8ff, title: 'SHATTERED' },
  { id: 'confetti',  name: 'Confetti Finish',   color: 0xff66cc, title: 'PARTY FINISH' },
  { id: 'lightning', name: 'Lightning Finish',  color: 0x88ddff, title: 'ZAPPED' },
  { id: 'collapse',  name: 'Collapse Finish',   color: 0xaa66ff, title: 'COLLAPSED' },
  { id: 'raincloud', name: 'Raincloud Finish',  color: 0x8aa0b8, title: 'CLOUD PUNISHED' },
];
function _disposeFinisherObject(o) {
  if (!o) return;
  if (o.geometry) o.geometry.dispose();
  if (o.material) {
    if (Array.isArray(o.material)) o.material.forEach(m => m && m.dispose && m.dispose());
    else o.material.dispose();
  }
}
// A glowing speck thrown off by a body or a blade. size, life in ms, opacity, vel in metres a second.
function _spawnFinisherSpark(at, color, { size = .07, life = 620, opacity = .9, vel } = {}) {
  PVP_SPECKS.add('puff', { at, color, alpha: opacity, size: size * 1.25, life: life / 1000, fall: 8, grow: 1.8, v: vel || { x: (Math.random() - .5) * 6, y: 2 + Math.random() * 5, z: (Math.random() - .5) * 6 } });
}
// How they go is in finishers.js, with the skins; until that is here a body just falls.
function triggerFinisher(targetId, weaponId, killerId = myId, skinId = null) {
  if (havePack('skins')) finishBody(targetId, weaponId, killerId, skinId);
  else if (killerId === myId) ragdollDeath(targetId, weaponId);
}
// ══════════════════════════════════════════════════════════════════════════
// 🎬 SELECTABLE FINISHERS. A finisher is what happens to the body of the person you finish: it moves in a way of its own, and it
// takes the body away from the ragdoll (see ragdollDeath). You pick yours in 🎭 SKINS → FINISHER (and can preview it); "Automatic"
// is how it always was: by weapon, and the ragdoll. The pick is sent with your skin, so everybody who watches you finish someone
// sees yours. These are the new ones; the seven above them can be picked too.
// ══════════════════════════════════════════════════════════════════════════
const FINISHER_EXTRA = [
  { id: 'moonwalk',   name: 'Moonwalk',    color: 0xff77dd, title: 'MOONWALKED',  desc: 'Slides backwards, upright and smooth, then falls over.' },
  { id: 'backflip',   name: 'Backflip',    color: 0xffcc44, title: 'FLIPPED',     desc: 'A big jump and two backflips.' },
  { id: 'helicopter', name: 'Helicopter',  color: 0x88ddff, title: 'CHOPPERED',   desc: 'Spins up like a rotor, lifts off, drops.' },
  { id: 'balloon',    name: 'Balloon',     color: 0xff88aa, title: 'POPPED',      desc: 'Blows up like a balloon and floats away, then pops.' },
  { id: 'freeze',     name: 'Ice Block',   color: 0x9fe8ff, title: 'FROZEN SOLID', desc: 'Freezes stiff, shivers, then shatters.' },
  { id: 'tumbleweed', name: 'Tumbleweed',  color: 0xd9b36a, title: 'TUMBLED',     desc: 'Curls into a ball and rolls away, bouncing.' },
  { id: 'rocket',     name: 'Rocket Man',  color: 0xff8844, title: 'LAUNCHED SKYWARD', desc: 'Straight up on a trail of fire, then fireworks.' },
  { id: 'ghost',      name: 'Ghost',       color: 0xe6f0ff, title: 'HAUNTED',     desc: 'Turns into a pale ghost, floats up and fades.' },
  { id: 'sink',       name: 'Trapdoor',    color: 0xb89c70, title: 'SWALLOWED',   desc: 'Spins as the floor swallows them whole.' },
  { id: 'disco',      name: 'Disco Fever', color: 0xff44ff, title: 'DISCO FEVER', desc: 'Cannot help dancing, in coloured light, then drops.' },
];
FINISHERS.push(...FINISHER_EXTRA.map(f => ({ ...f, extra: true })));
const FINISHER_DESC = { launch: 'Flung sideways in a tumbling arc.', spin: 'Spins out like a top.', shatter: 'Bursts into ice shards.', confetti: 'A burst of confetti.', lightning: 'Struck by lightning.', collapse: 'Shrinks into nothing, spinning.', raincloud: 'A little rain cloud rains junk on them.' };
const FINISHER_IDS = FINISHERS.map(f => f.id);
let myFinisher = (() => { try { const v = localStorage.getItem('pvp_finisher'); return FINISHER_IDS.includes(v) ? v : 'auto'; } catch (e) { return 'auto'; } })();
function setMyFinisher(id) {
  myFinisher = FINISHER_IDS.includes(id) ? id : 'auto';
  try { localStorage.setItem('pvp_finisher', myFinisher); } catch (e) {}
  try { emitMySkin(); } catch (e) {}
}
// The id of the finisher the killer chose (null: Automatic, or not one we know).
function finisherChoiceOf(killerId) {
  const v = killerId === myId ? myFinisher : players[killerId] && players[killerId].finisher;
  return v && v !== 'auto' && FINISHER_IDS.includes(v) ? v : null;
}

// One line under the crosshair: LOW AMMO / RELOAD / OUT OF AMMO. RELOADING... takes the same spot.
function updateAmmoHint() {
  const hint = document.getElementById('ammo-hint'), box = document.getElementById('ammo');
  if (!hint) return;
  let state = '';
  if (gameStarted && !isDead && !reloading && (activeSlot === 'primary' || activeSlot === 'secondary')
      && currentWeapon && !currentWeapon.ammoRegen && !currentWeapon.returningDisc) {
    const pool = weaponAmmo[currentWeaponIdx];
    if (pool && pool.ammo < 900000) {                      // lobby / range: bottomless, nothing to say
      if (pool.ammo <= 0) state = currentWeapon.id==='harpoon_gun' ? 'empty' : pool.reserve > 0 ? 'empty' : 'out';
      else if ((currentWeapon.mag || 30) > 3 && currentWeapon.id!=='harpoon_gun' && pool.ammo < (modeRules().rounds || currentWeapon.mag) && pool.ammo <= Math.max(1, Math.ceil((currentWeapon.mag || 30) * 0.25))) state = 'low';
    }
  }
  hint.className = state;
  hint.textContent = state === 'low' ? 'LOW AMMO'
    : state === 'empty' ? (currentWeapon.id==='harpoon_gun' ? (isTouchUI() ? 'TAP ↻ TO RECALL' : 'RIGHT-CLICK TO RECALL') : isTouchUI() ? 'TAP ↻ TO RELOAD' : I18N.t('PRESS ' + keyLabel(keyBoundTo('reload')) + ' TO RELOAD'))
    : state === 'out' ? 'OUT OF AMMO · SWITCH WEAPON' : '';
  if (box) { box.classList.toggle('low', state === 'low'); box.classList.toggle('empty', state === 'empty'); box.classList.toggle('out', state === 'out'); }
  const rb = document.getElementById('btn-reload-mobile');
  if (rb) rb.classList.toggle('pulse', state === 'empty');
}
// Pulling the trigger on nothing: a click, and the hint says why.
let _lastDryFire = 0;
function dryFire() {
  const now = performance.now();
  if (now - _lastDryFire < 250) return;
  _lastDryFire = now;
  playSoundEvent('dry_fire', { volume: 0.9, minGap: 200 });
  updateAmmoHint();
  leaveEmptyGun();
}
// Not a round left for this gun, and the trigger pulled again: the other gun comes to hand, or else the melee. (You get your first gun back when you respawn.)
function leaveEmptyGun() {
  const has = i => (weaponAmmo[i]?.ammo || 0) + (weaponAmmo[i]?.reserve || 0) > 0;
  if (document.getElementById('ammo-hint')?.className !== 'out' || fixedKitModeActive() || rngKit() || ['range', 'campaign'].includes(match?.type)) return;
  const other = activeSlot === 'primary' ? ['secondary', selectedSecondaryIdx] : ['primary', selectedPrimaryIdx];
  takeSlot(slotOpen(other[0]) && has(other[1]) ? other[0] : 'melee'); updateAmmoHint();
}

// A floating number for things with no running total (destructibles). Players, bots and dummies
// already get one number that adds up above their heads (trackTotalDamage), so they no longer
// also spawn a number per hit — five quick hits stacked five of them in a column on the crosshair,
// over the kill confirm (#40). It starts up and to the right of the hit and drifts up, never down
// onto the crosshair.
function showDamageNumber(worldPos, damage, headshot = false) {
  if (!(damage > 0)) return;
  const sc = worldToScreen(worldPos);
  if (!sc) return;
  const el = document.createElement('div');
  el.setAttribute('style', DMG_BASE_STYLE);
  el.style.color    = headshot ? '#ffd700' : dmgColor(damage);
  el.style.fontSize = Math.min(36, (headshot ? 18 : 14) + Math.floor(damage / 9)) + 'px';
  el.style.left     = (sc.x + 30) + 'px';
  el.style.top      = (sc.y - 26) + 'px';
  PVP_DAMAGE_SYMBOLS.paint(el, floatDmgLook(damage,headshot,false));
  document.body.appendChild(el);
  playFor(1100, t => {
    el.style.transform = `translate(-50%, calc(-50% - ${40 * t}px))`;
    el.style.opacity = t < 0.3 ? '1' : String(1 - (t - 0.3) / 0.7);
  }).then(() => el.remove());
}

const DMG_TOTAL_STYLE = [
  'position:fixed', 'pointer-events:none', 'user-select:none',
  'z-index:99999', 'font-family:Arial Black,Arial,sans-serif', 'font-weight:900',
  'font-size:19px', 'color:#ff4400',
  'text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000',
  'transform:translate(-50%,-100%)', 'transform-origin:50% 100%',   // (no grey box behind it)
].join(';');

const DMG_TOTAL_LIFE = 1100;    // ms the running total stays up after your last hit (it was 3.5 s)
function trackTotalDamage(targetId, damage, targetMesh, tier, label = null, hack = false) {
  if (!(damage > 0) || !targetMesh) return;
  if (FLOATDMG.on && !String(targetId).startsWith('o_')) {                      // the floating number replaces the running total over my target's head
    if (targetMesh._rig) flinchCharacter(targetMesh, damage, targetMesh.position.x - camera.position.x, targetMesh.position.z - camera.position.z);
    if (!tier) floatDamage(targetId, targetMesh, damage, damage, false, false);   // (damage with no hit of its own to confirm it: an ability, an explosion)
    return;
  }
  if (!damageTracker[targetId]) {
    const el = document.createElement('div');
    el.setAttribute('style', DMG_TOTAL_STYLE);
    document.body.appendChild(el);
    damageTracker[targetId] = { total: 0, lastHit: 0, el, mesh: targetMesh };
  }
  if (targetMesh._rig) flinchCharacter(targetMesh, damage, targetMesh.position.x - camera.position.x, targetMesh.position.z - camera.position.z);
  const tr = damageTracker[targetId];
  tr.total  += damage;
  tr.lastHit = performance.now();
  tr.el.textContent  = label ?? tr.total;
  tr.el.style.opacity = '1';
  // The running total wears the grade of the latest hit, so a string of crits reads red/orange.
  const T = tier && HIT_TIERS[tier];
  if (T) tr.el.style.color = T.color;
  if (hack) _hackFlicker(tr.el, () => label ?? tr.total, hack === true ? 'hack' : hack);          // a skin with a hit look: its colour, and it scrambles before it settles
}

// One call per landed hit, from emitHit and from the training dummies: grade it, fling the
// number, tint the running total, and click. Returns the grade.
const DISCHARGE_HIT_COLORS = new Map([
  ['taser',0xffe258], ['storm_bloom',0x6edaff], ['storm_bloom_ball',0x6edaff], ['storm_bloom_aura',0x6edaff]
]);
const _lastDischargeHit = new WeakMap();
function hitFeedback(targetId, mesh, hitPos, damage, headshot, falloff, headMiss, weaponId = null, quiet = false) {   // quiet: the click is the hitmarker's (hitConfirmed), not this one's
  const tier = gradeHit(headshot, falloff == null ? 1 : falloff, headMiss);
  const at = hitPos || (mesh ? mesh.position.clone().setY(mesh.position.y + 1.2) : null);
  const label = weaponId === 'omega_pistol' ? '\u03a9' : null;
  const hack = _hitKind(weaponId);                                          // the style of its skin's hit look, if it has one (hack / error / gold)
  if (hack && at) skinHitFX(hack, at, true);                            // a blade or a blast has no round to do it: every such hit does it here (skinHitFX drops the twin from a round)
  if (!FLOATDMG.on) spawnHitNumber(targetId, at, damage, tier, label, hack);
  if (mesh) trackTotalDamage(targetId, damage, mesh, tier, label, hack);
  if (damage > 0) {
    const tint=DISCHARGE_HIT_COLORS.get(weaponId), now=performance.now();
    if(tint&&at&&mesh&&now-(_lastDischargeHit.get(mesh)??-Infinity)>=110) {
      _lastDischargeHit.set(mesh,now);
      spawnElectricDischarge(at,tint,weaponId==='storm_bloom_ball'?.94:.48);
    }
    if (!quiet) {                                                           // (the click is the hitmarker's: hitConfirmed)
      const crit = headshot;
      playSoundEvent(crit ? 'headshot' : 'hitmarker', {
        volume: crit ? 1.1 : 0.8, minGap: crit ? 0 : 35, tier,
      });
    }
  }
  return tier;
}

// ── 💥 Floating damage numbers ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A short pop of the damage you dealt, just above the enemy's head and tied to their body: body hit = white, headshot = bold gold with a "!", the hit that eliminates = red with a "✕". It appears at once,
// pops (115%), floats about 25 px up and fades in 0.75 s. A slight random sideways offset keeps hits from landing exactly on each other, and hits on one target inside 0.12 s are added into one number so a
// P90 does not paint a column. Only YOUR hits (the paths that confirm a hit: a bot or dummy here, the server's playerHit for a real player). It shows the damage the weapon dealt (raw: 120 even if the
// target had 40 left) or what actually came off (effective: 40); the choice is in Settings -> Floating Damage. The old fling-away numbers and the running total over the head give way to it.
const FLOATDMG_DEFAULT = { on: true, life: 0.75, pop: 1.15, combine: true, kill: true, mode: 'raw' };
let FLOATDMG = (() => { try { const s = JSON.parse(localStorage.getItem('pvp_floatdmg') || 'null'); return Object.assign({}, FLOATDMG_DEFAULT, s && typeof s === 'object' ? s : {}); } catch (e) { return { ...FLOATDMG_DEFAULT }; } })();
function saveFloatDmg() { try { localStorage.setItem('pvp_floatdmg', JSON.stringify(FLOATDMG)); } catch (e) {} }
const FLOATDMG_COMBINE_MS = 120, FLOATDMG_RISE_PX = 25, FLOATDMG_MAX = 28;
const _fdRaw = new Map();                                   // bulletId -> what the weapon dealt, for the server's later word on a real player's hit
const _fdMeta = new Map();
function damageSymbolMeta(weaponId, targetId, mesh, opts = {}, damage, falloff = 1) {
  const weapon = projectileWeaponSpec(weaponId);
  const melee = MELEE_ITEMS.some(m => m.id === weaponId || m.ability?.combo?.some(s => s.id === weaponId || s.aoe?.id === weaponId));
  const distance = opts.shotDistance;
  let kind = null;
  if (melee) kind = 'slash';
  if (/slam/.test(weaponId)) kind = 'slam';
  if (/dash/.test(weaponId)) kind = 'dash';
  if (/black_hole/.test(weaponId)) kind = 'blackHole';
  else if (['gravity_launcher','gravity_hammer','magnetar','event_horizon','void_harvester'].includes(weaponId)) kind = 'vortex';
  else if (/tesla|arc_|electric|storm_bloom|storm_core|shock_baton/.test(weaponId)) kind = 'electric';
  else if (/freeze|frost|abs_zero|cyroclasm/.test(weaponId)) kind = 'frost';
  else if (/tripwire/.test(weaponId)) kind = 'tripwire';
  else if (/land_mine|claymore|moon_mine|stasis_mine/.test(weaponId)) kind = 'mine';
  else if (/mini_turret/.test(weaponId)) kind = 'turret';
  else if (/drone/.test(weaponId)) kind = 'drone';
  else if (/emp/.test(weaponId)) kind = 'emp';
  else if (/molotov|thermite|flame|hellfire|_burn|_fire/.test(weaponId)) kind = opts.periodic ? 'burning' : 'fire';
  else if (opts.periodic && weapon?.poisonOnHit) kind = 'poison';
  else if (opts.periodic && weapon?.burnOnHit) kind = 'burning';
  else if (/bleed/.test(weaponId) || opts.periodic && MELEE_ITEMS.find(m => m.id === weaponId)?.bleedOnHit) kind = 'bleed';
  else if (EXPLOSIVE_KINDS.has(projectileKind(weaponId)) || ['frag','satchel','c4','sticky_charge','explosive_barrel','orbital_strike','tac_nuke','antimatter_bomb','mega_nuke'].includes(weaponId)) kind = 'explosion';
  else if (weapon?.knockback && !kind) kind = 'shockwave';
  const bot = resolveBot(targetId);
  return {
    kind, melee, hit: _hitKind(weaponId), reflected: !!opts.reflectedDamage,
    ricochet: !!opts.ricochet, pierced: !!opts.pierced,
    critical: !opts.periodic && !opts.reflectedDamage && damage > (weapon?.damage || getClientWeaponDamage(weaponId)) * falloff * 1.05 && !opts.headshot,
    airborne: !!opts.airborne || !!(mesh?._rig?.jump > .35) || !!(bot && Math.abs(bot.yVel || 0) > 1 && mesh?._rig?.jump > .1),
    longRange: Number.isFinite(distance) && distance >= 35,
  };
}
function rememberDamageSymbolMeta(targetId, bulletId, meta) {
  if (!bulletId) return;
  if (_fdMeta.size >= 160) _fdMeta.delete(_fdMeta.keys().next().value);
  _fdMeta.set(targetId + '|' + bulletId, meta);
}
function _fdRememberRaw(bulletId, raw) {
  if (!bulletId || !(raw > 0)) return;
  if (_fdRaw.size > 80) _fdRaw.delete(_fdRaw.keys().next().value);
  _fdRaw.set(bulletId, raw);
}
const FLOATDMG_STYLE = ['position:fixed', 'pointer-events:none', 'user-select:none', 'z-index:99998', 'font-family:Arial Black,Arial,sans-serif', 'font-weight:900', 'white-space:nowrap',
  'text-shadow:-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000,2px 2px 0 #000,0 0 7px rgba(0,0,0,.85)', 'transform:translate(-50%,-100%)', 'transform-origin:50% 100%'].join(';');
// How a number looks: its text, colour and size, from what it was
function floatDmgLook(total, head, lethal, meta = {}, count = 1, equal = false, first = total) {
  const n = Math.max(0, Math.round(total));
  const red = lethal && FLOATDMG.kill;
  const look = PVP_DAMAGE_SYMBOLS.look(total, head, lethal && FLOATDMG.kill, meta, count, equal, first);
  return {
    ...look,
    size: (head ? 30 : lethal ? 25 : 22) + Math.min(6, Math.floor(n / 60)) + (red && head ? 2 : 0),
    glow: '0 0 8px ' + look.color,
  };
}
// Where a number is at time t (0..1 of its life): scale, rise in px, opacity. Pure, so a preview and the game run the very same curve.
function floatDmgPose(t, pop) {
  const e = Math.min(1, t / 0.2), s = t < 0.2 ? 0.9 + (pop - 0.9) * e : pop - (pop - 1) * Math.min(1, (t - 0.2) / 0.8);
  const rise = FLOATDMG_RISE_PX * (1 - (1 - t) * (1 - t));
  return { scale: s, rise, opacity: t < 0.55 ? 1 : Math.max(0, 1 - (t - 0.55) / 0.45) };
}
const _floatNums = [];
const _floatLast = {};                                      // targetId -> the number a quick follow-up hit can still be added into
function floatDamage(targetId, mesh, raw, effective, headshot, lethal, meta = {}) {
  if (!FLOATDMG.on || !targetId) return null;
  const shown = FLOATDMG.mode === 'effective' ? effective : (raw > 0 ? raw : effective);
  if (!(shown > 0) && !meta.blocked) return null;
  const now = performance.now(), last = _floatLast[targetId];
  const family = [meta.kind || '',meta.hit || '',!!meta.reflected,!!meta.shield,!!meta.ricochet,!!meta.pierced].join('|');
  if (FLOATDMG.combine && last && !last.dead && !last.lethal && last.family === family && now - last.first <= FLOATDMG_COMBINE_MS) {
    last.total += shown; last.head = last.head || !!headshot; last.lethal = last.lethal || !!lethal;
    last.count++; last.equal = last.equal && Math.round(shown) === Math.round(last.unit);
    for (const flag of ['critical','airborne','longRange']) last.meta[flag] ||= !!meta[flag];
    _floatPaint(last); return last;
  }
  const pos = mesh && mesh.position ? mesh.position.clone() : null;
  if (!pos) return null;
  while (_floatNums.length >= FLOATDMG_MAX) { const o = _floatNums.shift(); o.dead = true; o.el.remove(); }
  const el = document.createElement('div');
  el.setAttribute('style', FLOATDMG_STYLE);
  document.body.appendChild(el);
  const entry = { el, mesh, pos, targetId, t0: now, first: now, total: shown, unit: shown, count: 1, equal: true,
    meta: {...meta}, family, head: !!headshot, lethal: !!lethal, dx: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 20), dead: false };
  _floatPaint(entry);
  _floatNums.push(entry); _floatLast[targetId] = entry;
  return entry;
}
function _floatPaint(o) {
  const L = floatDmgLook(o.total, o.head, o.lethal, o.meta, o.count, o.equal, o.unit);
  if (o.meta.blocked) { L.text = 'BLOCKED'; L.label = 'Shield blocked the hit'; }
  PVP_DAMAGE_SYMBOLS.paint(o.el, L);
  o.el.style.fontSize = L.size + 'px';
  o.el.style.textShadow = (L.glow ? L.glow + ',' : '') + '-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000,2px 2px 0 #000,0 0 7px rgba(0,0,0,.85)';
  if (o.meta.hit && !o.meta.blocked) {                         // a skin with a hit look: its colour on the number, which scrambles before it settles
    const value = o.el.querySelector('.ds-value');
    if (value) { _hackFlicker(value, L.text, o.meta.hit); o.el.style.color = value.style.color; o.el.style.textShadow = value.style.textShadow; }
  }
  o.halfWidth = (o.el.getBoundingClientRect().width || 100) / 2;
}
function updateFloatDamage() {
  if (!_floatNums.length) return;
  const now = performance.now(), life = Math.max(150, FLOATDMG.life * 1000);
  for (let i = _floatNums.length - 1; i >= 0; i--) {
    const o = _floatNums[i], age = now - o.t0;
    if (age >= life) { o.dead = true; o.el.remove(); _floatNums.splice(i, 1); if (_floatLast[o.targetId] === o) delete _floatLast[o.targetId]; continue; }
    if (o.mesh && o.mesh.position && o.mesh.visible !== false) o.pos.copy(o.mesh.position);        // it stays with the body while the body is there
    const sc = worldToScreen(o.pos.clone().setY(o.pos.y + 2.05));                                 // just above the head (the crown is at 1.78)
    if (!sc) { o.el.style.display = 'none'; continue; }
    const P = floatDmgPose(age / life, FLOATDMG.pop * (o.lethal && FLOATDMG.kill ? 1.1 : 1));
    o.el.style.display = 'block';
    const half = Math.min(window.innerWidth / 2 - 8, (o.halfWidth || 50) + 8);
    o.el.style.left = Math.max(half, Math.min(window.innerWidth - half, sc.x + o.dx)) + 'px';
    o.el.style.top = (sc.y - P.rise) + 'px';
    o.el.style.opacity = String(P.opacity);
    o.el.style.transform = 'translate(-50%,-100%) scale(' + P.scale.toFixed(3) + ')';
  }
}

function updateDamageNumbers() {
  updateFlyNumbers();
  updateFloatDamage();
  if (!gameStarted) return;
  const now = performance.now();
  for (const [id, tr] of Object.entries(damageTracker)) {
    if (!tr.mesh || !tr.el) { delete damageTracker[id]; continue; }
    const age = now - tr.lastHit;
    if (age > DMG_TOTAL_LIFE) { tr.el.remove(); delete damageTracker[id]; continue; }          // gone quickly: it must not point at where somebody is
    tr.el.style.opacity = age > DMG_TOTAL_LIFE - 350 ? String(Math.max(0, (DMG_TOTAL_LIFE - age) / 350)) : '1';
    tr.el.style.transform = 'translate(-50%,-100%) scale(' + (1 + 0.35 * Math.max(0, 1 - age / 140)).toFixed(3) + ')';   // a quick pop on every hit
    const sc = worldToScreen(tr.mesh.position.clone().setY(tr.mesh.position.y + 2.00));  // crown is 1.78 (#53)
    if (!sc) { tr.el.style.display = 'none'; continue; }
    tr.el.style.display = 'block';
    tr.el.style.left = sc.x + 'px';
    tr.el.style.top  = sc.y + 'px';
  }
}

// Weapons that one-shot on headshot
// (The Boombow used to be here. At a third of the damage and four times the pace it is not a one-shot weapon.)
const INSTAKILL_HS_WEAPONS = new Set(['srx', 'railgun', 'lever', 'railgun_ab']);

// 🤫 Secret weapon category sets used for hidden synergy mechanics
const ELECTRIC_WEAPONS = new Set(['arc_rifle','arc_torrent','taser','pistol','shock_baton','storm_core','revolver','freeze_gun','coilgun','plasma_carbine','storm_bloom','storm_bloom_ball','storm_bloom_aura','gatecrasher_beam']);
const FIRE_WEAPONS     = new Set(['flamethrower','hellfire','hellfire_burn','hellfire_pool','firework_launcher','sg8','fire_axe','fire_poker','thermite','molotov']);
const GRAVITY_WEAPONS  = new Set(['gravity_launcher','gravity_hammer','gravity_paint','event_horizon','magnetar','void_harvester','black_hole_seed']);
const FROST_WEAPONS    = new Set(['freeze_gun','frost_blaster','abs_zero','cyroclasm','cyroclasm_laser']);
const BOT_STUN_ON_HIT_WEAPONS = new Set(['arc_torrent']);
// Taser hits PLANT the target (no walking) but leave it free to turn and shoot:
// a full stun skipped the bot's whole AI, so a wired player could never answer.
const BOT_ROOT_ON_HIT_WEAPONS = new Map([['taser', 700]]);

// Returns a synergy multiplier for damage based on map zones + weapon category.
// Examples:
//   fire weapons on forest map    = ×1.3 (and target keeps burning)
//   gravity weapons in low-grav   = ×1.5
//   frost weapons on tundra/space = ×1.4
// All bonuses are discoverable, never advertised in the UI.
function getSecretSynergy(weaponId, hitPos) {
  if (!weaponId || !hitPos) return 1;
  // Electric weapons are already control-heavy; hidden bonus damage made tiny
  // zaps feel like surprise kills, so they deliberately get no map multiplier.
  if (ELECTRIC_WEAPONS.has(weaponId)) {
    return 1;
  }
  // Fire synergy with foliage maps
  if (FIRE_WEAPONS.has(weaponId)) {
    if (activeMapName === 'forest' || activeMapName === 'overgrowth') return 1.30;
  }
  // Gravity synergy in low-grav zones
  if (GRAVITY_WEAPONS.has(weaponId)) {
    const lg = activeMapGimmicks.lowGravZones || [];
    for (const z of lg) {
      const dx = hitPos.x - z.x, dz = hitPos.z - z.z;
      if (dx*dx + dz*dz < z.r * z.r) return 1.5;
    }
    if (activeMapName === 'space' || activeMapName === 'orbital_station' || activeMapName === 'gravity_lab') return 1.25;
  }
  // Frost synergy on cold maps
  if (FROST_WEAPONS.has(weaponId)) {
    if (activeMapName === 'tundra' || activeMapName === 'space' || activeMapName === 'holiday') return 1.40;
  }
  return 1;
}

function localEntityTeam(id) {
  if (!id) return null;
  if (id === myId) return (players[myId] && players[myId].team) || 'ally';
  const p = players[id];
  if (p && p.team) return p.team;
  const bot = gameBots.find(b => b.id === id);
  return bot && bot.team ? bot.team : null;
}

function friendlyFireBlocked(targetId, shooterId = myId) {
  if (!targetId || !shooterId || targetId === shooterId || inLobby) return false;
  if (match && match.jugg && match.jugg.id) return targetId !== match.jugg.id && shooterId !== match.jugg.id;   // the hunters are one side: only the juggernaut is anyone's target
  const modeType = (match && match.type) || (selectedModeConfig && selectedModeConfig.type) || '';
  if (modeType === 'ffa' || modeType === 'arcade' || modeType === 'br' || modeType === 'range') return false;
  const shooterTeam = localEntityTeam(shooterId);
  const targetTeam = localEntityTeam(targetId);
  return !!(shooterTeam && targetTeam && shooterTeam === targetTeam);
}

// Helper: emit hit to server AND show damage numbers AND apply damage client-authoritatively
// ── 🎲 Gimmick on-hit effects ──────────────────────────────────────────────────────────────────────────────────────
// The retired guns that now live only in the RNG modes each carried a special, written as a flag on the weapon
// (knockback, pinOnHit, slowOnHit, gravityPull, leaveBurnZone, chainLightning, launchOnHit) that nothing ever read, so
// a Harpoon Gun was a slow rifle and a Shockwave Launcher a quiet one. They are read here, on the player's own shot
// landing on a bot (a real player's position is theirs to move, so against one they only deal their damage).
function gimmickOnHit(weaponId, pid, hitPos, dmg, opts) {
  const w = WEAPONS.find(x => x.id === weaponId);
  if (!w || !(w.knockback || w.pinOnHit || w.slowOnHit || w.gravityPull || w.leaveBurnZone || w.chainLightning || w.launchOnHit)) return;
  const bot = resolveBot(pid);
  if (!bot || bot.dead || !players[pid] || !players[pid].isBot) return;
  const now = Date.now();
  const p = hitPos ? hitPos.clone() : new THREE.Vector3(bot.x, 1.2, bot.z);
  const dx = bot.x - camera.position.x, dz = bot.z - camera.position.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
  // shoved back along the shot (Shockwave Launcher 8, Airburst Projector 5)
  if (w.knockback) { bot.kbVX = (bot.kbVX || 0) + ux * w.knockback * 2; bot.kbVZ = (bot.kbVZ || 0) + uz * w.knockback * 2; spawnAbilityAOEFX(p, 0.7, 0xffffff); }
  // pinned where it stands, free to turn and shoot (Harpoon Gun)
  if (w.pinOnHit) { bot._rootUntil = Math.max(bot._rootUntil || 0, now + 2500); spawnAbilityAOEFX(p, 0.9, 0xd8d8d8); }
  // slowed for a moment (Sticker Blaster, Foam Cannon)
  if (w.slowOnHit) { bot._chillUntil = Math.max(bot._chillUntil || 0, now + (w.slowOnHit.dur || 1000)); spawnAbilityAOEFX(p, 0.5, 0xffd0f0); }
  // popped into the air (Seismic Hammer)
  if (w.launchOnHit) { bot.yVel = Math.max(bot.yVel || 0, w.launchOnHit); bot.y = bot.y || 0; spawnAbilityAOEFX(p.clone().setY(0.3), 1.2, 0xc8a070); }
  // everything within 8 m of the impact is dragged in towards it (Gravity Launcher)
  if (w.gravityPull) {
    for (const b of gameBots) {
      if (b.dead) continue;
      const bx = p.x - b.x, bz = p.z - b.z, bl = Math.hypot(bx, bz);
      if (bl > 8 || bl < 0.3) continue;
      b.kbVX = (b.kbVX || 0) + bx / bl * w.gravityPull * 2.4; b.kbVZ = (b.kbVZ || 0) + bz / bl * w.gravityPull * 2.4;
    }
    spawnAbilityAOEFX(p, 2.2, 0xaa44ff);
  }
  // a pool of fire where it lands (Firework Launcher)
  if (w.leaveBurnZone) spawnBurnZone(p.clone().setY(0), 3, 9, 4000);
  // arcs to the two nearest other bots within 9 m for half damage (Arc Rifle)
  if (w.chainLightning && !opts.chained) {
    const near = gameBots.filter(b => !b.dead && b.id !== pid && Math.hypot(b.x - bot.x, b.z - bot.z) <= 9)
      .sort((a, b) => Math.hypot(a.x - bot.x, a.z - bot.z) - Math.hypot(b.x - bot.x, b.z - bot.z)).slice(0, 2);
    for (const b of near) {
      const bp = new THREE.Vector3(b.x, 1.2, b.z);
      spawnAbilityAOEFX(bp, 0.8, 0x88ccff);
      emitHit(b.id, `chain_${myId}_${now}_${b.id}`, weaponId, bp, false, { damageOverride: Math.max(1, Math.round(dmg * 0.5)), chained: true });
    }
  }
}
function emitHit(pid, bulletId, weaponId, hitWorldPos, headshot = false, opts = {}) {
  if (weaponId==='swap_gun') return;
  // 🛋️ Lobby 13 is a no-combat chill zone — the cast is neutral and can't be hurt. The hit still
  // shows (grey), and the first one says why nothing happened: a gun that seems to do nothing reads
  // as broken (#35).
  if (inLobby) { showHitmarker('lobby'); noteLobbyHit(); return; }
  if (players[pid]?.dead) return;   // a body going down is not a target (#34)
  const isBot    = players[pid] && players[pid].isBot;
  if (friendlyFireBlocked(pid, myId)) return;
  if(weaponId==='flamethrower'){
    if(!window.PVP_FLAMES?.contact(pid))return;
    headshot=false;opts={...opts,damageOverride:10};
  }
  const killTags = killfeedShotTags(weaponId, { ...opts, targetId: pid });
  noteKillInfo(pid, myId, weaponId, headshot, { tags: killTags });
  const instakill = weaponId==='omega_pistol' || headshot && INSTAKILL_HS_WEAPONS.has(weaponId);
  const baseDmg = getClientWeaponDamage(weaponId);
  // 🤫 Secret synergy: certain weapons get a damage bonus in matching map zones
  const synergy = getSecretSynergy(weaponId, hitWorldPos);
  const mesh    = remoteMeshes[pid];
  // 📏 Range falloff: distance from shooter to point of impact, same formula
  // the server applies to real PvP hits (WEAPON_FALLOFF, mirrored in server.js)
  const hitDist = hitWorldPos ? camera.position.distanceTo(hitWorldPos)
                 : mesh ? camera.position.distanceTo(mesh.position) : null;
  const falloff = falloffMultiplier(weaponId, hitDist);
  // 🔥 Plasma Carbine: the bolt grows as it travels, up to +80% at 45 m (it gives up what the other guns lose over distance)
  const plasmaGrow = WEAPONS.find(w => w.id === weaponId)?.plasmaGrows && hitDist != null ? 1 + 0.8 * Math.min(1, hitDist / 45) : 1;
  const power = !opts.reflectedDamage && modeRules().power?.() || 1;      // (what you took in the tower)
  const dmg = Number.isFinite(opts.damageOverride) ? Math.max(0, Math.min(999, Math.round(opts.damageOverride * power))) : (headshot && instakill) ? 999 : Math.round(
    (headshot ? baseDmg * headshotMultFor(weaponId) : baseDmg) * power * synergy * falloff * plasmaGrow * (opts.wallPenetrated && gatecrasherPiercesWalls(weaponId) ? .5 : 1) * (Number.isFinite(opts.damageScale) ? opts.damageScale : 1));
  const symbolMeta = damageSymbolMeta(weaponId, pid, mesh, {...opts,headshot,periodic:opts.periodic || String(bulletId).startsWith('dot_')}, dmg, falloff);
  if (!opts.reflectedDamage) {
    if (modeRules().blocks?.(pid, hitWorldPos, weaponId, {...opts,damageOverride:dmg})) return;
    const guardingBot = resolveBot(pid);
    if (!window.PVP_BATTLE_SIM?.active && guardingBot && !guardingBot.dead && (guardingBot._deflectUntil > Date.now()) && !opts.periodic && projectileWeaponSpec(weaponId) && !EXPLOSIVE_KINDS.has(projectileKind(weaponId))) {
      reflectBotShotAtPlayer(pid,weaponId,hitWorldPos||new THREE.Vector3(guardingBot.x,1,guardingBot.z),dmg);
      return;
    }
  }
  // With other real players in the match, a bot this hit kills on our screen is dead on
  // everyone's (#48): the server takes `fatal` as the kill. (Guests know a bot's HP from
  // the server's playerHit; the host from its own simulation.)
  const botHp = isBot ? (resolveBot(pid) || players[pid] || {}).hp : null;
  const fatal = !!(isBot && mpMatch() && botHp != null && instakill);
  socket.emit(isBot ? 'hitBot' : 'hit', {
    [isBot ? 'botId' : 'targetId']: pid,
    bulletId, weapon: weaponId, skin: opts.skinId ?? (_skinHitId(weaponId) || undefined),
    headshot, instakill, fatal, tags: killTags, wallPenetrated: !!opts.wallPenetrated,
    damageOverride: dmg, reflectedDamage: !!opts.reflectedDamage,
  });
  // Briefly tint the damage number / spawn a synergy spark for player discovery
  if (synergy > 1 && hitWorldPos) {
    spawnAbilityAOEFX(hitWorldPos.clone().setY(hitWorldPos.y + 0.4), 0.6,
      ELECTRIC_WEAPONS.has(weaponId) ? 0x66ccff :
      FIRE_WEAPONS.has(weaponId)     ? 0xff6622 :
      GRAVITY_WEAPONS.has(weaponId)  ? 0xaa44ff : 0x99eeff);
  }
  // 🎯 Grade, number, click. A head hit is "dead on" when it lands near the middle of the head sphere;
  // callers that know the miss distance pass it, otherwise it is measured from the impact point.
  let headMiss = Number.isFinite(opts.headMiss) ? opts.headMiss : null;
  if (headshot && headMiss == null && hitWorldPos && mesh) {
    const off = (mesh._rig && mesh._rig.hitHeadOff !== undefined) ? mesh._rig.hitHeadOff : 1.65;
    const z = mesh._rig?.hitHeadZ || 0;
    headMiss = Math.hypot(hitWorldPos.x - (mesh.position.x+Math.sin(mesh.rotation.y)*z), hitWorldPos.y - (mesh.position.y + off), hitWorldPos.z - (mesh.position.z+Math.cos(mesh.rotation.y)*z));
  }
  const hitTier = hitFeedback(pid, mesh, hitWorldPos, dmg, headshot, Number.isFinite(opts.damageOverride) ? 1 : falloff, headMiss, weaponId, true);
  // (No hitmarker here: it is drawn once the hit is CONFIRMED. A bot this client simulates is confirmed below, when its health
  //  comes off; a real player's hit is confirmed by the server's 'playerHit', so a deflected or shielded shot shows nothing.)
  if (!isBot) { _hmRememberTier(bulletId, hitTier); _fdRememberRaw(bulletId, instakill ? 999 : dmg); rememberDamageSymbolMeta(pid,bulletId,symbolMeta); }
  // Switchblade Gun: any successful hit re-charges to the 100-dmg shot
  if (weaponId === 'switchblade_gun' || weaponId === 'switchblade_charged') {
    switchbladeCharged = true;
    showAnnouncement('CHARGED', 'Next shot: 100 dmg', '#cc66ff', 800);
    updateSwitchbladeHUD();
  }
  // ❄️ Ice weapons chill on hit — the Frost Blaster was the only one that did,
  // which made the cryo weapons cosmetic. Every ice-kind projectile now bleeds
  // the target's speed; frostSlow is 100 = full speed, 0 = frozen solid.
  const _hitKind = projectileKind(weaponId, WEAPONS.find(w => w.id === weaponId));
  if (_hitKind === 'ice' && weaponId !== 'frost_blaster') {
    const bot = resolveBot(pid);
    if (bot && !bot.dead) {
      if (weaponId === 'cyroclasm' || weaponId === 'cyroclasm_laser') {
        // Cyroclasm chills; it does not stack. Sixteen shots a second at -8 each used to freeze a target
        // solid inside a second. Now a hit just keeps the chill alive for a moment more.
        bot._chillUntil = Date.now() + (weaponId === 'cyroclasm_laser' ? 2500 : CHILL_MS);
      } else {
        const chill = 8;
        bot.frostSlow = Math.max(0, (bot.frostSlow || 100) - chill);
      }
      spawnAbilityAOEFX(hitWorldPos ? hitWorldPos.clone() : mesh.position.clone(), 0.5, 0x9fe8ff);
    }
  }
  if (weaponId === 'storm_bloom_ball') _applyRootToTarget(pid, 3000, 0x9fe8ff);
  else if (weaponId === 'storm_bloom_aura') _applyRootToTarget(pid, 1000, 0x9fe8ff);
  if (isBot && !opts.periodic) gimmickOnHit(weaponId, pid, hitWorldPos, dmg, opts);   // burn ticks cannot create another pool
  // ⚡ Only explicit stun weapons should interrupt bot AI. Cycler and Laser
  // Pointer are also "energy" visuals and fire rapidly; treating every energy
  // hit as a stun chain-locked bots forever and skipped their gravity updates.
  if (BOT_STUN_ON_HIT_WEAPONS.has(weaponId)) {
    const bot = resolveBot(pid);
    if (bot && !bot.dead) {
      const wSpec = WEAPONS.find(w => w.id === weaponId);
      const dur = Math.max(120, Math.min(1200, wSpec?.disableOnHit || 700));
      bot._stunUntil = Math.max(bot._stunUntil || 0, Date.now() + dur);
      spawnAbilityAOEFX(hitWorldPos ? hitWorldPos.clone() : mesh.position.clone(), 0.7, 0xffffff);
    }
  } else if (BOT_ROOT_ON_HIT_WEAPONS.has(weaponId)) {
    const bot = resolveBot(pid);
    if (bot && !bot.dead) {
      bot._rootUntil = Math.max(bot._rootUntil || 0, Date.now() + BOT_ROOT_ON_HIT_WEAPONS.get(weaponId));
      spawnAbilityAOEFX(hitWorldPos ? hitWorldPos.clone() : mesh.position.clone(), 0.7, 0xffff55);
    }
  }

  // ── Client-authoritative damage: apply HP loss locally (works offline too) ─
  if (isBot) {
    const bot = resolveBot(pid);
    if (bot && !bot.dead) {
      const effective = weaponId==='omega_pistol' ? bot.hp : instakill ? 9999 : dmg;
      const hpBeforeHit = bot.hp;
      bot.hp = Math.max(0, bot.hp - effective);
      if (players[pid]) players[pid].hp = bot.hp;
      const dealtToBot = hpBeforeHit - bot.hp, firstCount = _hmFirstTime(pid, bulletId);   // what really came off, and whether this bullet has been counted
      if(firstCount&&dealtToBot>0)flashDamagedCharacter(mesh);
      if(weaponId==='rad_pulse'&&firstCount&&dealtToBot>0&&!bot.dead&&!socket.connected)applyLocalRadiation(pid);
      if (firstCount) matchNoteHit(weaponId, dealtToBot, headshot);
      if (firstCount) modeRules().hit?.(weaponId, dealtToBot, headshot, pid);   // the range's accuracy tracker and DPS test count every real hit
      // Flee-trigger metrics: track recent damage + consecutive hits
      const nowT = Date.now();
      if (!bot._lastBigHit || nowT - bot._lastBigHit > 1500) bot._recentDmg = 0;
      bot._recentDmg = (bot._recentDmg || 0) + effective;
      bot._lastBigHit = nowT;
      if (!bot._lastHitAt || nowT - bot._lastHitAt < 1200) bot._consecutiveHits = (bot._consecutiveHits || 0) + 1;
      else bot._consecutiveHits = 1;
      bot._lastHitAt = nowT;
      if (bot.hp <= 0) {
        bot.dead = true;
        if (players[pid]) players[pid].dead = true;
        triggerFinisher(pid, weaponId || currentEquippedId(),myId,opts.skinId);
        dropBody(pid);   // tips over, then hides (#34)
        myKills++;
        creditWeaponKill(currentEquippedId());
        saveKillReplay(pid, currentEquippedId());
        // 🧠 The cast remembers: this character recalls you killing them with this weapon.
        if (bot.charId) {
          recordCharMemory(bot.charId, { youKilledThemWith: weaponDisplayName(currentEquippedId()), team: bot.team });
          noteRival(bot, 'youKilled');
        }
        sayKills();
        const botName = players[pid]?.name || 'Bot';
        if (firstCount) {
          if (dealtToBot > 0) playHitConfirmSound(headshot ? 'head' : 'hit', hitTier);   // (a killing headshot rings the ding too, then the kill tone)
          addHitNumber(dealtToBot, headshot); floatDamage(pid, remoteMeshes[pid], instakill ? 999 : dmg, dealtToBot, headshot, true, symbolMeta);
        }
        confirmKill(pid, botName);
        onEntityDied(pid, myId);
        // Schedule local respawn after 3s (in case server isn't responding)
        setTimeout(() => clientRespawnBot(pid), 3000);
      } else if (firstCount) hitConfirmed(headshot ? 'head' : 'hit', { tier: hitTier, damage: dealtToBot, fd: { id: pid, mesh: remoteMeshes[pid], raw: instakill ? 999 : dmg, meta: symbolMeta } });
    }
  }
}

// A bot brought down another bot on this screen. fatal: the server works damage out differently, and a bot it thinks alive is never brought
// back: it lay there for the rest of the match. If the server says nothing for a second (a flame's last tick, a bot it has dead already), the
// fall is settled here, in every mode: on the hill one that nobody had counted kept its lives, and the match had no end.
function botFellsBot(victim, killer, weaponId, bulletId) {
  victim.dead = true;
  socket.emit('hitBot', { botId: victim.id, weapon: weaponId, bulletId, killerId: killer.id, instakill: true, fatal: true });
  const m = match, fell = performance.now();
  setTimeout(() => {
    if (match !== m || !victim.dead || _diedAt.get(victim.id) >= fell || resolveBot(victim.id) !== victim) return;
    dropBody(victim.id); onEntityDied(victim.id, killer.id);
    if (victim.zombie || m?.jugg || modeRules().botBack?.(victim) === false) return;      // (the mode brings its bots back itself, or not at all)
    setTimeout(() => { if (match === m && victim.dead) socket.emit('forceRespawnBot', { id: victim.id, hp: victim.maxHp || 300 }); }, 2000);
  }, 1000);
}
// Local bot respawn (fallback when server is unavailable)
function clientRespawnBot(botId) {
  const bot = resolveBot(botId);
  if (!bot || !bot.dead) return;
  if (bot.campaignActor) return;
  if (modeRules().botBack?.(bot) === false) return;      // (the mode brings its bots back itself, or not at all)
  const teamBots = gameBots.filter(b => b.team === bot.team);
  const idx = teamBots.indexOf(bot);
  const sp = botSideSpawn(idx, teamBots.length, bot.team);
  bot.x = sp.x; bot.z = sp.z;
  const _rhp = bot.maxHp || 300;
  bot.hp = _rhp; bot.dead = false;
  bot.prevHp = _rhp; bot.stuckTimer = 0;
  if (bot.state !== 'turret') bot.state = 'chase';
  if (players[botId]) { players[botId].hp = _rhp; players[botId].dead = false; players[botId].x = sp.x; players[botId].z = sp.z; }
  syncBotMesh(bot, { visible: true, resetPose: true });
}

// ── Training dummies ───────────────────────────────────────────────────────
const TRAINING_DUMMIES = [
  { id: 'dummy_100', label: '300 HP', hp: 300, maxHp: 300, infinite: false, x:  7, z: 5, color: 0xdd4422 },
  { id: 'dummy_inf', label: '∞ HP',   hp: 999, maxHp: 999, infinite: true,  x: -7, z: 5, color: 0x2255dd },
];
var trainingDummiesReady = true;

// Headshots were a flat x2 for every weapon in the game, and headshotMult sat
// in the table doing nothing but carrying a comment admitting it was a stub.
// It is read now, so a weapon can be worth more or less than double up top.
function headshotMultFor(weaponId) {
  const w = WEAPONS.find(x => x.id === weaponId);
  return (w && w.headshotMult) ? w.headshotMult : 2;
}

function getClientWeaponDamage(weaponId) {
  if(weaponId==='rad_pulse_dot')return 6;
  const w = WEAPONS.find(x => x.id === weaponId);
  if (w) return w.damage;
  const m = MELEE_ITEMS.find(x => x.id === weaponId);
  if (m) return m.damage;
  const s = SUPPORT_ITEMS.find(x => x.id === weaponId && x.damage);
  if (s) return s.damage;
  const ab = { volt_arc_self:18, gravity_cannon_splash:20, gravity_cannon_c1:7, thorncaster_ab:40, sg8_wave:20, crossbow_ab:220, crossbow_c1:140, sg100_ab:140, lever_ab:150,
               railgun_ab:330, boombow_ab:252, boombow_c1:212, cycler_ab:32, hand_cannon_ab:175, phase_rifle_ph:22 };
  if (ab[weaponId] != null) return ab[weaponId];
  // Fall through to the big table the bot->player path uses, so synthetic ids
  // like '<weapon>_splash' resolve in BOTH directions. Without this every splash
  // hit we dealt was worth the 10 default — including rockets, whose 70-damage
  // splash entry has been sitting in that table unused.
  if (typeof CLIENT_WEAPON_DAMAGE !== 'undefined' && CLIENT_WEAPON_DAMAGE[weaponId] != null) {
    return CLIENT_WEAPON_DAMAGE[weaponId];
  }
  return 10;
}

function weaponPiercesDefenses(weaponId) {
  if (weaponId === 'gatecrasher_slug' || weaponId === 'gatecrasher_beam') return true;
  const w = WEAPONS.find(x => x.id === weaponId);
  return !!w?.ignoreDefenses;
}

function gatecrasherPiercesWalls(id) {
  return id === 'gatecrasher' || id === 'gatecrasher_slug' || id === 'gatecrasher_beam' || id === 'phase_rifle_ph';   // (the Phase Rifle's rounds while Phase Shift is up)
}
function projectileWallDamageScale(b, hitT = 1) {
  return gatecrasherPiercesWalls(b.weaponId) && (b.wallPenetrated || hitT >= b._wallEntryT) ? .5 : 1;
}

function makeTrainingDummyMesh(dummy) {
  const g    = new THREE.Group();
  const mat  = new THREE.MeshLambertMaterial({ color: dummy.color });
  const dark = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const wood = new THREE.MeshLambertMaterial({ color: 0x7a5230 });

  // Vertical post
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 8), wood);
  post.position.y = 0.5; g.add(post);

  // Body (torso)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.75, 8), mat);
  torso.position.y = 1.25; g.add(torso);

  // Arms crossbar
  const arms = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 6), mat);
  arms.rotation.z = Math.PI / 2; arms.position.y = 1.55; g.add(arms);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 8, 7), mat);
  head.position.y = 1.90; g.add(head);

  // Face X markers
  const xMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const x1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.025), xMat);
  x1.position.set(0.055, 1.895, -0.195); x1.rotation.z = Math.PI/4; g.add(x1);
  const x2 = x1.clone(); x2.rotation.z = -Math.PI/4; g.add(x2);
  const x3 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.025), xMat);
  x3.position.set(-0.055, 1.895, -0.195); x3.rotation.z = Math.PI/4; g.add(x3);
  const x4 = x3.clone(); x4.rotation.z = -Math.PI/4; g.add(x4);

  // HP bar background
  const hpBg = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.08, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x222222 }));
  hpBg.position.y = 2.35; g.add(hpBg);

  // HP bar fill
  const fillColor = dummy.infinite ? 0x22aaff : 0x44ee44;
  const hpFillMat = new THREE.MeshBasicMaterial({ color: fillColor });
  const hpFill = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.05), hpFillMat);
  hpFill.position.y = 2.35; g.add(hpFill);

  g._hpFill    = hpFill;
  g._hpFillMat = hpFillMat;
  g._bodyMat   = mat;
  g._dummy     = dummy;
  return g;
}

function spawnTrainingDummies() {
  TRAINING_DUMMIES.forEach(dummy => {
    const mesh = dummy._mesh || (dummy._mesh = makeTrainingDummyMesh(dummy));
    if (activeMapName !== 'lobby13') {
      mesh.visible = false;
      mesh.removeFromParent();
      if (remoteMeshes[dummy.id] === mesh) delete remoteMeshes[dummy.id];
      if (players[dummy.id]?.isDummy) delete players[dummy.id];
      return;
    }
    mesh.visible = true;
    mesh.position.set(dummy.x, 0, dummy.z);
    scene.add(mesh);
    remoteMeshes[dummy.id] = mesh;
    players[dummy.id] = { id: dummy.id, name: dummy.label, hp: dummy.hp, x: dummy.x, y: 0, z: dummy.z, isDummy: true };
  });
}
spawnTrainingDummies(); // safe here — TRAINING_DUMMIES const is already initialised above

function handleDummyHit(dummy, mesh, opts, hitPos) {
  if (activeMapName !== 'lobby13' || !mesh?.visible) return;
  if(opts.weaponId==='flamethrower'){
    if(!window.PVP_FLAMES?.contact(dummy.id))return;
    opts={...opts,damage:10,headshot:false,falloff:1};
  }
  const dmg = opts.damage ?? getClientWeaponDamage(opts.weaponId);
  if(!(dmg>0)||!dummy.infinite&&dummy.hp<=0)return;
  if(opts.weaponId==='rad_pulse'&&dmg>0&&(dummy.infinite||dummy.hp>dmg))applyLocalRadiation(dummy.id);
  const dummyTier = hitFeedback(dummy.id, mesh, hitPos, dmg, !!opts.headshot, opts.falloff, opts.headMiss, opts.weaponId, true);
  if (dummy.infinite || dummy.hp > 0) hitConfirmed(opts.headshot ? 'head' : 'hit', { tier: dummyTier, damage: dummy.infinite ? dmg : Math.min(dmg, dummy.hp), fd: { id: dummy.id, mesh, raw: dmg, meta: damageSymbolMeta(opts.weaponId, dummy.id, mesh, opts, dmg, opts.falloff ?? 1) } });   // (a dummy greyed out and waiting to come back takes nothing)
  if (dummy.infinite) {
    flashDummyMesh(mesh);
    return;
  }
  dummy.hp = Math.max(0, dummy.hp - dmg);

  // Update HP bar scale (pivot is at bar center so shift left as it shrinks)
  const ratio = dummy.hp / dummy.maxHp;
  if (mesh._hpFill) {
    mesh._hpFill.scale.x = Math.max(0.001, ratio);
    mesh._hpFill.position.x = -(0.66 * (1 - ratio)) / 2;
  }

  flashDummyMesh(mesh);

  if (dummy.hp <= 0) {
    _radLocal.delete(dummy.id);
    const exposure=_radVisual.get(dummy.id);if(exposure)exposure.until=0;
    // Temporarily grey out, then respawn after 2s
    if (mesh._bodyMat) mesh._bodyMat.color.setHex(0x666666);
    setTimeout(() => {
      dummy.hp = dummy.maxHp;
      if (mesh._hpFill) { mesh._hpFill.scale.x = 1; mesh._hpFill.position.x = 0; }
      if (mesh._bodyMat) mesh._bodyMat.color.setHex(dummy.color);
    }, 2000);
  }
}

const DAMAGE_FLASH_MS=50;
const damagedCharacterFlashes=new Map();
function restoreDamageFlash(mesh){
  const state=damagedCharacterFlashes.get(mesh);if(!state)return;
  clearTimeout(state.timer);
  for(const part of state.parts)if(part.object.material===part.tint)part.object.material=part.original;
  // A death can clone the body mid-flash; restore that clone's shared materials too.
  mesh._ragdoll?.visual?.traverse(o=>{
    if(!o.material)return;
    if(Array.isArray(o.material))o.material=o.material.map(m=>state.originalByTint.get(m)||m);
    else o.material=state.originalByTint.get(o.material)||o.material;
  });
  for(const material of state.materials)material.dispose();
  damagedCharacterFlashes.delete(mesh);
}
function flashDamagedCharacter(mesh){
  if(!mesh)return;
  if(mesh._ragdoll?.visual){restoreDamageFlash(mesh);mesh=mesh._ragdoll.visual;}
  let state=damagedCharacterFlashes.get(mesh);
  if(!state){
    state={parts:[],materials:new Set(),originalByTint:new Map(),timer:null};
    const clones=new Map(),objects=new Set(),rig=mesh._rig;
    const roots=rig?['head','torso','neck','pelvis','legL','legR','armL','armR','body'].map(k=>rig[k]).filter(Boolean):[mesh];
    for(const root of roots)root.traverse(o=>{
      if(!o.isMesh||!o.material||objects.has(o)||!rig&&!mesh._ragdollVisual&&o.material!==mesh._bodyMat)return;
      objects.add(o);
      const tint=material=>{
        if(clones.has(material))return clones.get(material);
        const m=material.clone();
        m.color?.setHex(0xff3333);
        if(m.emissive){m.emissive.setHex(0xff1515);m.emissiveIntensity=.4;}
        clones.set(material,m);state.materials.add(m);state.originalByTint.set(m,material);return m;
      };
      const original=o.material,red=Array.isArray(original)?original.map(tint):tint(original);
      state.parts.push({object:o,original,tint:red});o.material=red;
    });
    damagedCharacterFlashes.set(mesh,state);
  }
  clearTimeout(state.timer);
  state.timer=setTimeout(()=>restoreDamageFlash(mesh),DAMAGE_FLASH_MS);
}
function flashDummyMesh(mesh){flashDamagedCharacter(mesh);}

// ── Bullet update & hit detection ─────────────────────────────────────────
const _bpos = new THREE.Vector3();
// Scratch objects for wall-bullet collision (reused every frame to avoid GC)
const _bulletRay   = new THREE.Ray();
const _bulletRayDir = new THREE.Vector3();
const _bulletPrev  = new THREE.Vector3();
const _wallHitPt   = new THREE.Vector3();

