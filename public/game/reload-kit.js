// ── Reload styles ──────────────────────────────────────────────────────────
// Guns tagged `activeReload` (the heavy, slow-reloading ones) get an ACTIVE RELOAD: tap R again while the marker is inside the
// green zone and the reload snaps shut and you shoot 25% faster for a moment;
// tap it late and the gun jams for half a second. Tapping early does nothing, so
// a nervous double-tap of R never costs you anything.
// `reloadStyle: 'shell'` guns (the shotguns) load one shell per beat instead,
// so every shell is in the gun the moment it lands and firing mid-reload keeps
// whatever has gone in so far.
let _reloadSt = null;                 // the reload in progress
let activeReloadBoostUntil = 0;
const ACTIVE_RELOAD_RATE = 0.8;       // fire interval multiplier while boosted
const ACTIVE_RELOAD_BOOST_MS = 3000;
const ACTIVE_RELOAD_JAM_MS = 500;

function _arEls() {
  let wrap = document.getElementById('active-reload');
  if (wrap) return wrap;
  const host = document.getElementById('reload-flash')?.parentNode || document.body;
  wrap = document.createElement('div');
  wrap.id = 'active-reload';
  wrap.style.cssText = 'position:absolute;top:50%;left:50%;margin-top:74px;transform:translateX(-50%);display:none;pointer-events:none;text-align:center;z-index:30';
  wrap.innerHTML = '<div class="ar-msg" style="font-size:12px;letter-spacing:2px;height:16px;color:#7dffa0"></div>'
    + '<div class="ar-bar" style="position:relative;width:190px;height:9px;margin:0 auto;background:rgba(0,0,0,0.55);border:1px solid rgba(255,255,255,0.35);border-radius:5px;overflow:hidden">'
    + '<div class="ar-zone" style="position:absolute;top:0;bottom:0;background:rgba(90,255,140,0.9)"></div>'
    + '<div class="ar-tick" style="position:absolute;top:0;bottom:0;width:3px;background:#fff;left:0"></div></div>';
  host.appendChild(wrap);
  return wrap;
}
function _arMessage(text, color) {
  const wrap = _arEls(), msg = wrap.querySelector('.ar-msg');
  msg.textContent = text; msg.style.color = color;
  wrap.style.display = 'block';
  wrap.querySelector('.ar-bar').style.display = 'none';
  clearTimeout(wrap._hide);
  wrap._hide = setTimeout(() => { wrap.style.display = 'none'; msg.textContent = ''; }, 700);
}
function updateActiveReloadHUD() {
  const wrap = document.getElementById('active-reload');
  const st = _reloadSt;
  const live = reloading && st && st.w0 != null && !st.pressed;
  if (!live) {
    if (wrap && wrap._shownBar) {          // the marker is done; only a result message may stay up
      wrap._shownBar = false;
      wrap.querySelector('.ar-bar').style.display = 'none';
      if (!wrap.querySelector('.ar-msg').textContent) wrap.style.display = 'none';
    }
    return;
  }
  const el = _arEls();
  if (!el._shownBar) {
    el._shownBar = true;
    clearTimeout(el._hide);
    const z = el.querySelector('.ar-zone');
    z.style.left = (st.w0 * 100) + '%'; z.style.width = ((st.w1 - st.w0) * 100) + '%';
    el.querySelector('.ar-msg').textContent = '';
    el.querySelector('.ar-bar').style.display = 'block';
    el.style.display = 'block';
  }
  el.querySelector('.ar-tick').style.left = Math.min(100, Math.max(0, (Date.now() - st.start) / st.dur * 100)) + '%';
}
// Re-time a reload that is already running without the animation jumping.
function _retimeReload(st, newDur, progress, skipProps) {
  st.dur = newDur; st.start = Date.now() - progress * newDur;
  const m = st.model;
  if (!m) return;
  m._reloadDur = newDur; m._reloadStart = st.start; m._propRun = st.start;
  if (skipProps) m._propFired = -1;      // everything before this point has "happened"
}
function _endReload(st, fill) {
  if (st.token !== _reloadToken || st.done) return;
  st.done = true;
  clearTimeout(st.timer);
  if (fill) {
    const need = st.weapon.mag - st.pool.ammo;
    const take = Math.min(need, st.pool.reserve);
    st.pool.ammo += take; st.pool.reserve -= take;
  }
  reloading = false;
  if (_reloadSt === st) _reloadSt = null;
  const flash = document.getElementById('reload-flash');
  if (flash) flash.style.display = 'none';
  if (st.model) { if (st.model._donutCoreRig) resetDonutCoreReload(st.model); st.model._reloadStart = 0; }
  // Only touch the HUD globals if that gun is still the one in your hands.
  if (currentWeaponIdx === st.idx) { ammo = st.pool.ammo; reserve = st.pool.reserve; }
  syncHeldAmmoModelForIndex(st.idx);
  updateAmmoHUD();
}
function tryActiveReload() {
  const st = _reloadSt;
  if (!reloading || !st || st.done || st.w0 == null || st.pressed) return false;
  const elapsed = Date.now() - st.start, p = elapsed / st.dur;
  if (p < st.w0) return false;           // too early to count — ignored, no penalty
  st.pressed = true;
  clearTimeout(st.timer);
  if (p <= st.w1) {
    activeReloadBoostUntil = Date.now() + ACTIVE_RELOAD_BOOST_MS;
    const skipTo = 0.9;
    let left = st.dur * (1 - p);
    if (p < skipTo) { _retimeReload(st, st.dur, skipTo, true); left = st.dur * (1 - skipTo); }
    st.timer = setTimeout(() => _endReload(st, true), left);
    _arMessage('ACTIVE RELOAD', '#7dffa0');
    playSoundEvent('click', { volume: 0.42, pitch: 1.9, minGap: 0 });
  } else {
    _retimeReload(st, st.dur + ACTIVE_RELOAD_JAM_MS, elapsed / (st.dur + ACTIVE_RELOAD_JAM_MS), false);
    st.timer = setTimeout(() => _endReload(st, true), st.dur - elapsed);
    _arMessage('JAMMED', '#ff6a5a');
    playSoundEvent('click', { volume: 0.4, pitch: 0.55, minGap: 0 });
  }
  return true;
}

// One reload pose/prop plan per shell gun, built for the number of shells that are
// actually missing: lead-in, one load cycle per shell (the shell lands on the
// rise, and the round counts on that very beat), then the closing action.
// Times are fractions of a FULL reload; lead + mag cycles + tail = 1.
const SHELL_RELOAD = {
  sg8: { lead: .10, tail: .15, where: 'mag',
    leadKeys: [[.8, { py:.03, rx:.13, rz:.34 }]],
    dip: { py:.03, rx:.13, rz:.34, hy:-.13, hz:.02 }, rise: { py:.04, rx:.15, rz:.36, hy:-.02, hz:.05 },
    tailKeys: [[.1, { py:.02, rx:.08, rz:.10, hz:-.05, hy:-.05 }], [.45, { az:.040, py:.03, rx:.10, rz:.10, hz:-.06 }], [.85, { az:0, py:.05, rx:.16, rz:.06, hz:.09 }]],
    tailProps: [[.55, 'shell', null, 1, 'breech']] },
  shorty: { lead: .16, tail: .24, where: 'mag',
    leadKeys: [[.8, { py:.03, rx:.14, rz:.38 }]],
    dip: { py:.03, rx:.14, rz:.38, hy:-.13, hz:.02 }, rise: { py:.04, rx:.16, rz:.40, hy:-.02, hz:.05 },
    tailKeys: [[.1, { py:.02, rx:.08, rz:.10, hz:-.05, hy:-.05 }], [.45, { az:.036, py:.03, rx:.10, rz:.10, hz:-.06, hy:-.04 }], [.9, { az:0, py:.05, rx:.18, rz:.08, hz:.10 }]],
    tailProps: [[.5, 'shell', null, 1, 'breech']] },
  sawed_off: { lead: .45, tail: .20, where: 'breech', eject: .9,
    leadKeys: [[.18, { py:.03, rx:.20, rz:.14, hx:.03 }], [.40, { arx:-.16, py:.05, rx:.90, pz:.04, hx:.05, hy:-.02 }],
               [.67, { arx:-.44, py:.05, rx:.98, pz:.05, hx:.06, hy:-.09, hz:-.05, hr:.7 }], [.89, { arx:-.46, py:.05, rx:.98, pz:.05, hx:-.06, hy:-.14, hr:.9 }]],
    dip: { arx:-.44, py:.05, rx:.98, pz:.05, hy:-.16, hz:-.02 }, rise: { arx:-.44, py:.05, rx:.98, pz:.05, hy:.02, hz:-.03 },
    tailKeys: [[.35, { arx:-.20, py:.03, rx:.34, pz:.02, hy:-.02 }], [.9, { arx:0, py:.05, rx:.16 }]], tailProps: [] },
  boomstick: { lead: .45, tail: .20, where: 'breech', eject: .82,
    leadKeys: [[.16, { py:.04, rx:.24, rz:-.12, hx:.04 }], [.36, { arx:-.207, py:.06, rx:1.00, pz:.05, hx:.06, hy:-.03 }],
               [.60, { arx:-.460, py:.06, rx:1.08, pz:.06, hx:.07, hy:-.10, hz:-.06, hr:.8 }], [.82, { arx:-.460, py:.06, rx:1.08, pz:.06, hx:-.07, hy:-.15, hr:1.0 }]],
    dip: { arx:-.460, py:.06, rx:1.08, pz:.06, hy:-.17, hz:-.03 }, rise: { arx:-.460, py:.06, rx:1.08, pz:.06, hy:.03, hz:-.04 },
    tailKeys: [[.3, { arx:-.123, py:.04, rx:.38, pz:.03, hy:-.02 }], [.9, { py:.06, rx:.18 }]], tailProps: [] },
};
SHELL_RELOAD.breach = SHELL_RELOAD.sg8;
SHELL_RELOAD.outlaw = SHELL_RELOAD.sawed_off;
// Returns { frac, keys, props, loadAt } for `n` missing shells; loadAt[k] is the
// fraction of the (shortened) reload at which shell k+1 lands.
function _shellReloadPlan(id, mag, n) {
  const sp = SHELL_RELOAD[id];
  if (!sp) return null;
  const per = (1 - sp.lead - sp.tail) / mag;
  const total = sp.lead + n * per + sp.tail;
  const T = f => f / total;
  const keys = [], props = [], loadAt = [];
  for (const [u, pose] of sp.leadKeys) keys.push(K(T(u * sp.lead), pose));
  if (sp.eject != null) props.push(RP(T(sp.eject * sp.lead), 'shell', null, Math.max(1, n), 'breech'));
  for (let k = 0; k < n; k++) {
    const start = sp.lead + k * per;
    keys.push(K(T(start + per * 0.5), sp.dip));
    keys.push(K(T(start + per), sp.rise));
    props.push(RP(T(start + per), 'shell', 'arrive', 1, sp.where));
    loadAt.push(T(start + per));
  }
  const tail0 = sp.lead + n * per;
  for (const [u, pose] of sp.tailKeys) keys.push(K(T(tail0 + u * sp.tail), pose));
  for (const [u, k, m, c, w] of sp.tailProps) props.push(RP(T(tail0 + u * sp.tail), k, m, c, w));
  return { frac: total, keys, props, loadAt };
}

// A shell gun's skin with its own reload is cut at its repeating beat: the lead-in, then as many insertions as there are shells missing (the
// drawn ones cycled if more are needed), then the finish. A reload with no repeating beat is one motion: shortened, not repeated.
function _skinShellPlan(r, id, mag, n) {
  if (!r || !r.keys) return null;
  const props = r.props || [], beats = r.beats || [];
  const groups = {};
  props.forEach(p => { if (p.m === 'arrive' && p.n === 1) (groups[p.k] = groups[p.k] || []).push(p.t); });
  let arr = null;
  for (const k in groups) if (groups[k].length >= 2 && (!arr || groups[k].length > arr.length)) arr = groups[k];
  const sp = SHELL_RELOAD[id] || { lead: .1, tail: .15 };
  if (!arr) {
    const last = props.reduce((m, p) => p.m === 'arrive' ? Math.max(m, p.t) : m, 0.5);
    const frac = Math.min(1, 0.5 + 0.5 * n / mag);
    const loadAt = []; for (let k = 0; k < n; k++) loadAt.push(Math.min(0.97, last + k * 0.012));
    return { frac, keys: r.keys, props, beats, finish: r.finish, loadAt, skin: true };
  }
  arr = arr.slice().sort((a, b) => a - b);
  const N = arr.length, per0 = (arr[N - 1] - arr[0]) / (N - 1);
  const A = arr[0] - per0, B = arr[N - 1];
  const perU = (1 - sp.lead - sp.tail) / mag;
  const totalU = A + n * perU + (1 - B), fullU = A + mag * perU + (1 - B);
  const T = u => Math.min(0.9999, u / totalU);
  const win = j => [j > 0 ? arr[j - 1] : arr[0] - per0, arr[j]];   // one insertion: from the last arrival to this one
  const keys = [], outProps = [], outBeats = [], loadAt = [];
  const inWin = (t, lo, hi) => t > lo + 1e-6 && t <= hi + 1e-6;
  r.keys.forEach(k => { if (k.t <= A + 1e-6) keys.push(K(T(k.t), k)); });
  props.forEach(p => { if (p.t <= A + 1e-6) outProps.push(Object.assign({}, p, { t: T(p.t) })); });
  beats.forEach(b => { if (b.t <= A + 1e-6) outBeats.push({ t: T(b.t), s: b.s }); });
  for (let k = 0; k < n; k++) {
    const [lo, hi] = win(k % N), start = A + k * perU, sc = perU / (hi - lo);
    const map = t => start + (t - lo) * sc;
    r.keys.forEach(q => { if (inWin(q.t, lo, hi)) keys.push(K(T(map(q.t)), q)); });
    props.forEach(p => { if (inWin(p.t, lo, hi)) outProps.push(Object.assign({}, p, { t: T(map(p.t)) })); });
    beats.forEach(b => { if (inWin(b.t, lo, hi)) outBeats.push({ t: T(map(b.t)), s: b.s }); });
    loadAt.push(T(start + perU));
  }
  const shift = A + n * perU - B;
  r.keys.forEach(k => { if (k.t > B + 1e-6) keys.push(K(T(k.t + shift), k)); });
  props.forEach(p => { if (p.t > B + 1e-6) outProps.push(Object.assign({}, p, { t: T(p.t + shift) })); });
  beats.forEach(b => { if (b.t > B + 1e-6) outBeats.push({ t: T(b.t + shift), s: b.s }); });
  keys.sort((a, b) => a.t - b.t);
  return { frac: totalU / fullU, keys, props: outProps, beats: outBeats, finish: r.finish, loadAt, skin: true };
}
// The plan for the gun that is actually in your hands: its skin's own routine if
// it has one, otherwise the gun's.
function _shellPlanFor(weapon, n) {
  if (_activeModelSkin[weapon.id]?.rarity === 'donut') {
    const plan = _shellReloadPlan(weapon.id,weapon.mag,n);
    return {...plan,loadAt:Array(n).fill(.74)};
  }
  const fx = _skinFxFor(weapon.id);
  return (fx && fx.reload && _skinShellPlan(fx.reload, weapon.id, weapon.mag, n))
      || _shellReloadPlan(weapon.id, weapon.mag, n);
}

function cancelReload() {
  if (!reloading) return;
  _reloadToken++;                       // any timer still pending is now stale
  reloading = false;
  stopReloadSound();
  const m = _reloadSt?.model || weaponModels[currentWeaponIdx];       // the gun being loaded, which may not be the one in hand by now
  if (_reloadSt) { clearTimeout(_reloadSt.timer); _reloadSt.done = true; _reloadSt = null; }
  const flash = document.getElementById('reload-flash');
  if (flash) flash.style.display = 'none';
  if (m) { if (m._donutCoreRig) resetDonutCoreReload(m); m._reloadStart = 0; }
}

function startReload() {
  if (inLobby) return;   // 🛋️ the lobby's fists cannot hit, shoot or throw anything
  if (!equipReady()) return;   // ⏱️ it is still coming up
  cancelInspect();
  const pool = weaponAmmo[currentWeaponIdx];
  if (reloading || pool.ammo === currentWeapon.mag || pool.reserve === 0) return;
  const token = ++_reloadToken;
  const reloadIdx = currentWeaponIdx;   // whose reload this is
  const reloadWeapon = currentWeapon;   // and whose magazine size to fill to
  reloading = true;
  updateAmmoHint();   // RELOADING... takes the hint's line (#34)
  document.getElementById('reload-flash').style.display = 'block';
  playSoundEvent('draw', { volume: 0.35, pitch: 0.9, minGap: 60 });   // the press is heard at once, the magazine a moment later
  const speed = (Date.now() < adrenalineUntil ? 0.5 : 1) * (modeRules().reloads?.() ?? 1);
  const shellStyle = reloadWeapon.reloadStyle === 'shell';
  const missing = Math.min(reloadWeapon.mag - pool.ammo, pool.reserve);
  // A shell gun's reload is as long as the shells it is short of, and its
  // animation, sound and ammo count all run off one plan built for that number.
  const plan = shellStyle ? _shellPlanFor(reloadWeapon, missing) : null;
  const dur = reloadWeapon.reloadTime * speed * (plan ? plan.frac : 1);
  // After dur, not before: the whole sequence is scheduled against the real
  // length of this reload, so adrenaline halving it moves every beat with it.
  playReloadSound(currentWeapon, dur, plan);
  // Trigger reload animation on the current weapon model
  const model = weaponModels[currentWeaponIdx];
  if (model) {
    model._reloadStart = Date.now();
    model._reloadDur = dur;
    model._reloadPlan = plan;
  }
  const st = { token, idx: reloadIdx, weapon: reloadWeapon, pool, model, dur, start: Date.now(),
               w0: null, w1: null, pressed: false, done: false, timer: 0 };
  _reloadSt = st;
  if (plan) {
    for (let k = 1; k <= missing; k++) {
      setTimeout(() => {
        if (token !== _reloadToken || pool.reserve <= 0 || pool.ammo >= reloadWeapon.mag) return;
        pool.ammo++; pool.reserve--;
        if (currentWeaponIdx === reloadIdx) { ammo = pool.ammo; reserve = pool.reserve; }
        syncHeldAmmoModelForIndex(reloadIdx);
        updateAmmoHUD();
      }, dur * plan.loadAt[k - 1]);
    }
    st.timer = setTimeout(() => _endReload(st, false), dur);
  } else {
    if (reloadWeapon.activeReload && dur >= 650) {
      const width = Math.max(0.14, 240 / dur);
      st.w0 = Math.min(0.92 - width, 0.45 + Math.random() * 0.20);
      st.w1 = st.w0 + width;
    }
    st.timer = setTimeout(() => _endReload(st, true), dur);
  }
}

// Map gimmicks: lava DOT, jump pads, ice, low-grav
let _lavaTickAt = 0;
let _playerInLowGrav = false;
function updateMapGimmicks(dt) {
  const g = activeMapGimmicks;
  if (!g) return;
  const now = Date.now();
  const inDamageZone = (z, x, zz, feet = 0) => {
    if (z.surfaceY != null && feet > z.surfaceY + .22) return false;
    if (z.safeRects?.some(r => _pointInRotRect(x, zz, r))) return false;
    if (z.w && z.d) {
      return _pointInRotRect(x, zz, z);
    }
    const dx = x - z.x, dz = zz - z.z, r = z.r || z.radius || 0;
    return dx*dx + dz*dz < r * r;
  };
  // ── Damage zones (lava etc.) — tick every 500ms ─────────────────────────
  if (g.damageZones && g.damageZones.length && now - _lavaTickAt >= 500) {
    _lavaTickAt = now;
    // Player
    if (!isDead && match?.type !== 'range' && !isShielded()) {
      for (const z of g.damageZones) {
        if (inDamageZone(z, camera.position.x, camera.position.z, playerFeetY())) {
          // Apply half a second's worth (since tick is 500ms)
          const dmg = (z.dps || 4) / 2;
          const me = players[myId];
          if (me) {
            applyEnvironmentDamage(dmg, z.type || 'lava');
            updateHealthHUD(me.hp);
            flashHitIndicator();
            if (me.hp <= 0 && !isDead) applyBotDamageToPlayer(z.type || 'lava', null);
          }
          break;
        }
      }
    }
    // Bots
    for (const bot of gameBots) {
      if (bot.dead) continue;
      for (const z of g.damageZones) {
        if (inDamageZone(z, bot.x, bot.z, bot.y || 0)) {
          _mechHurtBot(bot, (z.dps || 4) / 2, z.type || 'lava');
          break;
        }
      }
    }
  }
  // ── Jump pads — launch player straight up on contact ────────────────────
  if (g.jumpPads && g.jumpPads.length) {
    for (const p of g.jumpPads) {
      const dx = camera.position.x - p.x, dz = camera.position.z - p.z;
      if (dx*dx + dz*dz < p.r * p.r && camera.position.y < 2.2) {
        slamState = { vel: p.vel || 14 };
        camera.position.y = 2.2;                    // off the pad at once, so it is one push, the same at any frame rate
        flashScreen('rgba(255,204,34,0.18)', 200);
        break;
      }
    }
    // Bots
    for (const bot of gameBots) {
      if (bot.dead) continue;
      for (const p of g.jumpPads) {
        const dx = bot.x - p.x, dz = bot.z - p.z;
        if (dx*dx + dz*dz < p.r * p.r && (bot.y || 0) < 0.5) {
          bot.yVel = p.vel || 14; bot.y = bot.y || 0;
          break;
        }
      }
    }
  }
  // ── Low-grav zones: store player flag — used by updateMovement gravity ──
  _playerInLowGrav = false;
  if (g.lowGravZones && g.lowGravZones.length) {
    for (const z of g.lowGravZones) {
      const dx = camera.position.x - z.x, dz = camera.position.z - z.z;
      if (dx*dx + dz*dz < z.r * z.r && (z.yMax==null || playerFeetY()<z.yMax)) { _playerInLowGrav = true; break; }
    }
  }
  // Ice and oil slicks are handled inline in updateMovement (friction reduction)
}

function playerOnIce() {
  const g = activeMapGimmicks;
  if (!g) return false;
  const on = z => Math.hypot(camera.position.x - z.x, camera.position.z - z.z) < z.r && (z.yMax == null || playerFeetY() < z.yMax);
  return !!(g.iceZones?.some(on) || g.oilZones?.some(on));
}

// ── 🤚 View hands ────────────────────────────────────────────────────────────
// Every gun gets two hands (arms.js), so the weapon reads as being HELD rather
// than floating in front of the camera.
//
// The anchors are derived from each model's own geometry rather than being
// hand-placed 99 times. The trigger hand is found from the trigger-guard torus
// (every hand-detailed gun has exactly one, at a distinctive radius); the
// support hand is placed under the forend, at the model's actual underside for
// that slice of z. Pistols get a cupped support hand under the grip instead,
// because nobody puts their off hand on a Glock's muzzle.
// The viewmodel guns were covering 39% of the screen's width, which is small
// for a first-person weapon. They are scaled up as a group, and the hands are
// counter-scaled in attachViewHands so this lever moves the GUN only.
const VM_GUN_SCALE = 1.10, VM_SHORT = 0.34;     // shorter than this, muzzle to back, it is held like a pistol

// Every mesh's box, expressed in the ROOT's own space. Built by walking the
// tree with an accumulated matrix rather than Box3.setFromObject, which would
// bake in the model's viewmodel offset and any parent transform.
function _localPartBoxes(root) {
  const out = [];
  const walk = (o, m) => {
    o.updateMatrix();
    const mm = m.clone().multiply(o.matrix);
    if (o.isMesh && o.geometry && o.visible !== false) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      out.push({ box: o.geometry.boundingBox.clone().applyMatrix4(mm), obj: o, m: mm });
    }
    for (const c of o.children) walk(c, mm);
  };
  for (const c of root.children) walk(c, new THREE.Matrix4());
  return out;
}

function attachViewHands(root) {
  const handScale = 1 / (root.scale.x || 1);   // hands stay the size they were measured at
  if (!root || root._handsDone) return;
  if (root._akimbo) { attachAkimboHands(root); return; }   // two guns, two hands: fitted on their own
  root._handsDone = true;
  const parts = _localPartBoxes(root);
  if (!parts.length) return;
  const full = new THREE.Box3();
  parts.forEach(p => full.union(p.box));
  const size = full.getSize(new THREE.Vector3());
  const ctr  = full.getCenter(new THREE.Vector3());
  if (!isFinite(size.z) || size.z < 0.02) return;

  // Trigger hand: locate the trigger-guard torus. Every hand-detailed gun has
  // one at ring radius 0.017-0.023 with a 0.0032-0.0040 tube, which no coil,
  // cam or chain link in the set matches.
  let gripAt = null;
  for (const p of parts) {
    const g = p.obj.geometry;
    if (g.type !== 'TorusGeometry') continue;
    const pr = g.parameters || {};
    if (pr.radius >= 0.015 && pr.radius <= 0.024 && pr.tube >= 0.0030 && pr.tube <= 0.0042) {
      const c = p.box.getCenter(new THREE.Vector3());
      if (!gripAt || c.y < gripAt.y) gripAt = c;
    }
  }
  if (!gripAt) {
    // Fallback for the guns with no guard torus -- the rotaries held by spade
    // grips, the improvised ones with a handle bolted on, the Desert Eagle's
    // squared guard. On all of those the grip is the lowest thing in the REAR
    // of the weapon, not the lowest thing overall: on a minigun that would be
    // the ammo can slung under the middle.
    let best = null;
    const rearOf = ctr.z + size.z * 0.05;
    for (const p of parts) {
      const c = p.box.getCenter(new THREE.Vector3());
      if (c.z < rearOf) continue;
      if (!best || c.y < best.y) best = c;
    }
    gripAt = best || ctr.clone();
  }
  // Where reload parts come from and go to on THIS weapon. Computed for every
  // one of them, before any early return: a weapon without anchors spawns its
  // magazine at the camera origin, floating in the middle of the screen.
  const fl0 = root._flash ? root._flash.position : null;
  root._anchors = {
    mag:    { x: 0,     y: gripAt.y - 0.020, z: gripAt.z - 0.055 },
    breech: { x: 0.022, y: gripAt.y + 0.078, z: gripAt.z - 0.045 },
    muzzle: { x: fl0 ? fl0.x : 0, y: fl0 ? fl0.y : gripAt.y + 0.06, z: fl0 ? fl0.z + 0.02 : full.min.z },
    // The back of the weapon, for a glue stick, a plug or a hose.
    rear:   { x: 0,     y: gripAt.y + 0.050, z: full.max.z - 0.010 },
  };
  root._homePos = root.position.clone();

  // A throwable IS the thing in the hand — a fan of knives, a cone, a pie.
  // It has a hand of its own (holdThrowable, arms.js), and nothing to reload.
  if (root._throwable) return;

  const rear = _makeViewHand(1, 'grip');
  rear.scale.setScalar(handScale);
  // Sit the trigger hand ON the grip and a little behind it, so its front face
  // clears the magwell instead of covering it.
  rear.position.set(0.004, gripAt.y - 0.020, gripAt.z + 0.036);
  rear.rotation.set(0.26, 0, 0.10);
  root.add(rear);

  // Only something genuinely pen-shaped is held in one hand throughout: short
  // AND thin. Measuring length alone caught the taser, nail gun, flare and
  // signal pistol, which are small but have a proper grip and a second hand.
  const tiny = Math.max(size.x, size.y, size.z) < 0.22 && size.x < 0.08 && size.y < 0.08;
  if (tiny) {
    root._hands = { rear, front: rear, rearHome: rear.position.clone(),
                    frontHome: rear.position.clone(), rearRot: rear.rotation.clone(),
                    frontRot: rear.rotation.clone(), gripAt: gripAt.clone(), size,
                    pistolish: true, single: true };
    return;
  }

  // Support hand. A short gun is fired one-handed, so its off hand cups under
  // the grip; a long gun gets a hand on the forend, resting on whatever the
  // underside actually is at that point rather than at a guessed height.
  const pistolish = size.z < VM_SHORT;
  const places = root.userData.hands, cupped = pistolish || !!places?.foregrip || places?.front?.[2] > 0;     // (behind the trigger: the second hand on a pistol grip)
  const front = _makeViewHand(-1, cupped ? 'grip' : 'under');
  front.scale.setScalar(handScale);
  if (pistolish) {
    front.position.set(-0.052, gripAt.y - 0.050, gripAt.z + 0.030);
    front.rotation.set(0.30, 0.22, -0.42);
  } else {
    const body = gpBodyBox(root, parts);
    const fz = Math.min(gripAt.z - 0.090, (body.min.z + body.max.z) / 2 - (body.max.z - body.min.z) * 0.16);
    let underY = Infinity;
    for (const p of parts) {
      if (p.box.max.z < fz - 0.030 || p.box.min.z > fz + 0.030) continue;
      underY = Math.min(underY, p.box.min.y);   // the true underside at this slice
    }
    if (!isFinite(underY)) underY = full.min.y;
    front.position.set(-0.004, Math.max(underY - 0.030, gripAt.y - 0.010), fz);
    front.rotation.set(0.16, 0, -0.10);
  }
  root.add(front);

  // A pistol is fired one-handed: the support hand is hidden until a reload
  // needs it, and hidden again the moment the reload is over.
  if (pistolish && !root.userData.hands?.both) front.visible = false;

  // A model that says where it is held (HAND_PLACES): the spots worked out above are guesses, and on these they landed on magazines, bipods or thin air.
  const held = root.userData.hands;
  if (held) { if (held.rear) rear.position.fromArray(held.rear); if (held.front) front.position.fromArray(held.front); }
  if (!cupped) handUnderForend(front);
  root._hands = {
    hideFront: pistolish && !held?.both,
    rear, front,
    rearHome: rear.position.clone(), frontHome: front.position.clone(),
    rearRot: rear.rotation.clone(), frontRot: front.rotation.clone(),
    gripAt: gripAt.clone(), size, pistolish,
  };
}

// Hands go on last, after the finishing pass, so that never panels a knuckle; and HERE, because attachViewHands reads consts declared just
// above (earlier it would throw inside the try/catch, and no gun would have hands).
// A heavy weapon does not fit in the view held as close as a pistol, so each one is pushed back until it does. A part at camera-space y is
// in the frame at depth z when |y| <= -z*TAN, so the depth it needs is -(|y|/TAN) minus its own offset along the barrel. Satisfying seven
// parts in eight leaves the grip and the magazine floor free to sit off the bottom edge.
const _VM_TAN = Math.tan((75 / 2) * Math.PI / 180);
const VM_MIN_Z = -0.25;   // never closer than the original rest distance
const VM_MAX_Z = -0.42;   // and never so far it looks like someone else's gun
// Then every gun goes this much to the right, down and away, so it keeps to the bottom right corner and leaves the crosshair and whoever is
// near it clear (it used to cover a third of the right half). Mostly DOWN: a gun lies along your line of sight, so a low one leaves by the
// bottom of the picture before its stock ends, and one that is only pushed away shows the flat end of the stock hanging in the air.
const VM_ASIDE = new THREE.Vector3(0.07, -0.12, -0.10);
const VM_ASIDE_SHORT = new THREE.Vector3(0.06, -0.06, -0.04);   // a pistol has no stock to hide, and is small enough already

// The stock guns are all held at the far end. (They were once measured from the floor instead of from the eye; every hand, sight and inspect
// has been set to it since.)
function fitRestDistance(m, stock) {
  if(m._disc)return; // A held disc has a face-on silhouette, not a barrel to fit vertically.
  m.position.z = stock ? VM_MAX_Z : fittingDistance(m);
  const { min, max } = _localPartBoxes(m).reduce((all, part) => all.union(part.box), new THREE.Box3()), aside = max.z - min.z < VM_SHORT ? VM_ASIDE_SHORT : VM_ASIDE;
  m.position.add(aside);
  if (m._akimbo) m.position.x -= aside.x;     // a pair stays in the middle
}
function fittingDistance(m) {
  const b = new THREE.Box3(), c = new THREE.Vector3();
  const need = [];
  m.updateMatrixWorld(true);
  m.traverse(o => {
    if (!o.isMesh || o.userData.vmHand) return;
    b.setFromObject(o); b.getCenter(c);
    if (-c.z <= 0.05) return;                 // behind the eye: a stock lives there
    need.push(-(Math.abs(c.y) / _VM_TAN) - (c.z - m.position.z));
  });
  if (need.length < 4) return m.position.z;
  need.sort((a, z) => a - z);
  return Math.max(VM_MAX_Z, Math.min(VM_MIN_Z, need[Math.floor(need.length * 0.125)]));
}

// ── ⚙️ Gun mechanics ─────────────────────────────────────────────────────────
// The reload tracks move the gun and the hands, and throw props about -- but the
// gun itself never changed: the magazine you "pulled" was still in the well, a
// fresh one flew up and vanished, and a rocket launcher kept a rocket that was
// never there to begin with. This finds the working parts on each model (from
// where the magwell is, since every model has an anchor for it) and makes them
// do what the action says:
//   mag     the real magazine leaves the well when the old one is thrown and
//           slides back in when the new one arrives
//   knob    a charging handle on rifles and SMGs: hauled back on the rack, and
//           kicks with every shot
//   slide   a pistol's slide: blows back on each shot, locks open on an empty
//           gun, and is racked shut when the reload finishes
//   loaded  a launcher's projectile (rocket, shell, bolt, arrow...) sits in the
//           front of the gun until it is fired, and stays gone until a fresh
//           one has been loaded
// Everything is derived per frame from ammo and reload progress, so a cancelled
// reload or a weapon swap leaves nothing stuck half way.
function _mechPartsOf(model) {
  return _localPartBoxes(model).filter(p => {
    if (p.obj.parent !== model) return false;          // only pieces we can lift out whole
    for (let o = p.obj; o && o !== model; o = o.parent) if (o.userData && o.userData.vmHand) return false;
    return !p.obj.userData.eqFx && !p.obj.userData.legendFx && p.obj !== model._flash;
  });
}
function _mechAllParts(model) {
  return _localPartBoxes(model).filter(p => {
    for (let o = p.obj; o && o !== model; o = o.parent) {
      if (o === model._flash || (o.userData && (o.userData.vmHand || o.userData.eqFx || o.userData.legendFx))) return false;
    }
    return true;
  });
}
function _mechWrap(model, parts, pivot) {
  const g = new THREE.Group();
  g.position.copy(pivot);
  for (const p of parts) { p.obj.position.sub(pivot); g.add(p.obj); }   // add() re-parents
  model.add(g);
  return g;
}
const _mechMat = (c, sh) => new THREE.MeshPhongMaterial({ color: c, shininess: sh == null ? 70 : sh, specular: 0x9aa2ac });
function _mechRound(kind, s = 1) {   // built pointing down -Z, origin at its rear
  const g = new THREE.Group();
  const cyl = (r, len, z, c) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), _mechMat(c)); m.rotation.x = Math.PI / 2; m.position.z = z; g.add(m); return m; };
  const cone = (r, len, z, c) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, len, 12), _mechMat(c, 90)); m.rotation.x = -Math.PI / 2; m.position.z = z; g.add(m); return m; };
  if (kind === 'rocket') { cyl(0.020 * s, 0.070 * s, -0.035 * s, 0x4a5334); cone(0.024 * s, 0.085 * s, -0.1125 * s, 0x7a4a2a); cyl(0.0225 * s, 0.008 * s, -0.070 * s, 0x2a2e26); }
  else if (kind === 'shell') { cyl(0.0165, 0.050, -0.025, 0x6d6a3a); cone(0.0165, 0.030, -0.065, 0x8a6a30); }
  else if (kind === 'potato') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), _mechMat(0xc9a86a, 20)); m.scale.set(1, 0.9, 1.15); m.position.z = -0.006; g.add(m); }
  else if (kind === 'bolt') {
    cyl(0.0042, 0.300, -0.150, 0xb08a55); cone(0.0085, 0.032, -0.316, 0xc9d0d8);
    for (let i = 0; i < 3; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.020, 0.040), _mechMat(0xd83a3a, 30)); f.position.z = -0.012; f.rotation.z = i * Math.PI / 3; g.add(f); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}
// Launchers whose projectile is a piece of the gun's own model, found by shape.
const _MECH_FIND = {
  rpg: (P) => P.filter(p => p.obj.userData.warhead),
  boombow: (P) => P.some(p => p.obj.userData.nockedArrow) ? P.filter(p => p.obj.userData.nockedArrow) : P.filter(p => { const c = p.box.getCenter(new THREE.Vector3()); return p.obj.geometry.type === 'CylinderGeometry' && Math.abs(c.x) < 0.003 && Math.abs(c.y) < 0.003 && c.z < 0.0 && c.z > -0.215; }),
  // the harpoon: its shaft, head and barbs are all the same bright steel, sitting on the rail
  harpoon_gun: (P) => P.filter(p => { const c = p.box.getCenter(new THREE.Vector3()), s = p.box.getSize(new THREE.Vector3()); const col = p.obj.material && p.obj.material.color && p.obj.material.color.getHex(); return col === 0x8d959d && Math.abs(c.y - 0.044) < 0.005 && Math.abs(c.x) < 0.012 && (c.z < -0.32 || s.z > 0.3); }),
  // the model's own potato (and its three eyes) in the muzzle
  potato_cannon: (P) => P.filter(p => { const c = p.box.getCenter(new THREE.Vector3()); const col = p.obj.material && p.obj.material.color && p.obj.material.color.getHex(); return p.obj.geometry.type === 'SphereGeometry' && c.z < -0.27 && (col === 0xa98a56 || col === 0x1c1f23); }),
  // seven barrels, five of them loaded: the coloured caps
  firework_launcher: (P) => P.filter(p => { const s = p.box.getSize(new THREE.Vector3()), c = p.box.getCenter(new THREE.Vector3()); return p.obj.geometry.type === 'CylinderGeometry' && s.z < 0.02 && s.z > 0.01 && s.x > 0.03 && c.z < -0.17; }),
};
const _MECH_ROUND = {   // synthesized projectile, placed on the muzzle anchor
  rpg: { kind: 'rocket', s: 1.0, dz: 0.03 }, bazooka: { kind: 'rocket', s: 1.25, dz: 0.03 },
  mortar_rifle: { kind: 'shell', s: 1, dz: 0.02 },
};
function _buildMech(model, id, evs) {
  const A = model._anchors, w = WEAPONS.find(x => x.id === id);
  if (!A || !w || model._throwable) return null;
  const P = _mechPartsOf(model);
  const M = { kick: 0, kickAt: performance.now() };
  // ── magazine
  if (evs.some(e => e.k === 'mag' && e.m === 'eject')) {
    const explicit = model._parts?.magazine;
    const cand = explicit ? [] : P.filter(p => {
      const c = p.box.getCenter(new THREE.Vector3()), sz = p.box.getSize(new THREE.Vector3());
      return p.obj.geometry.type !== 'TorusGeometry' && p.obj.geometry.type !== 'SphereGeometry'
        && Math.abs(c.x) <= 0.02 && c.z >= A.mag.z - 0.10 && c.z <= A.mag.z + 0.06
        && c.y <= A.mag.y + 0.05 && p.box.max.y <= A.mag.y + 0.075 && p.box.min.y <= A.mag.y + 0.02
        && sz.z <= 0.10 && sz.y <= 0.20;
    });
    if (explicit) M.mag = { g: explicit, home: explicit.position.clone(), n: explicit.children.length };
    else if (cand.length) {
      const u = new THREE.Box3(); cand.forEach(p => u.union(p.box));
      if (u.max.y - u.min.y >= 0.05 && u.min.y < A.mag.y + 0.005) {
        const top = new THREE.Vector3((u.min.x + u.max.x) / 2, u.max.y, (u.min.z + u.max.z) / 2);
        M.mag = { g: _mechWrap(model, cand, top), home: top.clone(), n: cand.length };
      }
    }
  }
  // ── pistol slide / rifle charging handle
  const evsKinds = evs.map(e => e.k);
  const fullB = new THREE.Box3(); P.forEach(p => fullB.union(p.box));
  if (model._parts?.slide) {
    const g=model._parts.slide;M.slide={g,z0:g.position.z,n:g.children.length};
  } else if (w.slot === 'secondary' && evsKinds.includes('mag') && /Secondary|Pistol|Hand Cannon|Armor Piercer/.test(w.type)) {
    // the slide: the highest long box, plus the small fittings sitting on it
    const top = P.filter(p => { const sz = p.box.getSize(new THREE.Vector3()), c = p.box.getCenter(new THREE.Vector3()); return p.obj.geometry.type === 'BoxGeometry' && sz.z >= 0.09 && sz.y >= 0.022 && Math.abs(c.x) < 0.02 && c.y > A.mag.y + 0.03; })
                  .sort((a, b) => b.box.max.y - a.box.max.y)[0];
    if (top) {
      const tc = top.box.getCenter(new THREE.Vector3());
      const fit = P.filter(p => { if (p === top) return true; const c = p.box.getCenter(new THREE.Vector3()), sz = p.box.getSize(new THREE.Vector3());
        return p.obj.geometry.type !== 'TorusGeometry' && Math.abs(c.x) < 0.02 && c.y >= tc.y - 0.004 && c.y <= top.box.max.y + 0.02 && p.box.min.z >= top.box.min.z - 0.01 && p.box.max.z <= top.box.max.z + 0.02 && sz.z < 0.09; });
      {
        const sg = _mechWrap(model, fit, new THREE.Vector3(tc.x, tc.y, tc.z));
        M.slide = { g: sg, z0: sg.position.z, n: fit.length };
      }
    }
  } else if (evsKinds.includes('mag') && !model._parts) {
    const knob = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.006, 0.016), _mechMat(0x2b2f35, 60)); knob.add(stem);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.011, 0.022), _mechMat(0x454b53, 90)); grip.position.set(0.008, 0, 0.004); knob.add(grip);
    knob.position.set(0.030, A.breech.y - 0.006, A.breech.z);
    // Sit it on the receiver actually there. A fixed 30 mm out is right for a broad receiver and floats beside a round
    // tube (the MP-40's, 21 mm across): find the biggest part under the knob and put its stem against that part's side.
    {
      const z = A.breech.z;
      const rec = P.filter(p => p.obj.geometry.type !== 'TorusGeometry' && p.box.min.z <= z && p.box.max.z >= z && Math.abs(p.box.getCenter(new THREE.Vector3()).x) <= 0.012)
        .sort((a, b) => { const va = a.box.getSize(new THREE.Vector3()), vb = b.box.getSize(new THREE.Vector3()); return vb.x * vb.y * vb.z - va.x * va.y * va.z; })[0];
      if (rec) {
        const c = rec.box.getCenter(new THREE.Vector3()), round = rec.obj.geometry.type === 'CylinderGeometry';
        let y = round ? c.y + 0.004 : Math.min(A.breech.y - 0.006, rec.box.max.y - 0.004);
        y = Math.max(y, rec.box.min.y + 0.004);
        knob.position.set(rec.box.max.x + 0.003, y, z);   // the stem is 10 mm wide: its inner face sinks 2 mm into the side
      }
    }
    model.add(knob); M.knob = { g: knob, home: knob.position.clone() };
  }
  // ── the projectile that sits in the front of a launcher
  const authoredHandle = model._parts?.main;
  if (authoredHandle?.userData.chargingHandle) M.knob = { g: authoredHandle, home: authoredHandle.position.clone() };
  const find = _MECH_FIND[id], make = _MECH_ROUND[id] || (id === 'crossbow' ? { kind: 'bolt' } : null);
  const hit = find ? find(_mechAllParts(model)) : [];
  if (hit.length) {
    M.loaded = { objs: hit.map(p => p.obj), stacked: id === 'firework_launcher', n: hit.length };
  } else if (make && !model.userData.skipLoadedProp) {
    const r = _mechRound(make.kind, make.s || 1);
    if (id === 'crossbow') r.position.set(0, 0.0385, 0.06);
    else r.position.set(A.muzzle.x, A.muzzle.y, A.muzzle.z + (make.dz || 0));
    model.add(r); M.loaded = { objs: [r], n: 1 };
  }
  M.loadedKind = evs.filter(e => e.m === 'arrive' && e.k !== 'mag').map(e => e.t);
  if (M.mag) {
    M.mag.rotation = M.mag.g.quaternion.clone();
    M.mag.withdraw = new THREE.Vector3(-.025, M.mag.g.userData.topMagazine ? .14 : -.14, .035);
  }
  return (M.mag || M.knob || M.slide || M.loaded) ? M : null;
}
// Skins that ARE guns get working parts. The everyday-object skins (a hair dryer
// for an MP-40, a tuba for a bazooka) must not: a charging handle on a hair
// dryer or a rocket in a tuba is the joke ruined.
function _skinHasMechanics(skin) {
  if (!skin) return true;                                   // the stock gun
  if (skin.finishOnly || skin.stockHandling) return true;
  if (skin.noMech) return false;                            // a pair (the Akimbo skins): the pair has its own slides and magazines
  if (skin.series === 'stealth' || skin.id==='grenade_launcher_industrial') return true;
  if (skin.rarity === 'donut' || skin.rarity === 'legend' || skin.id === 'aug') return true;
  try { return GEN1_GATED_MODEL_SKIN_IDS.has(skin.id); } catch (e) { return false; }   // the realistic military set
}
function ensureMech(model, id) {
  if (model._mech !== undefined) return model._mech;
  const evs = RELOAD_PROPS[id] || [];
  try { model._mech = _buildMech(model, id, evs); } catch (e) { model._mech = null; console.warn('[mech]', id, e); }
  return model._mech;
}
const _eqSm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// tR: reload progress 0..1 while reloading (null otherwise); evs: this reload's prop beats.
function updateGunMech(model, id, tR, evs, durMs) {
  const M = model._mech;
  if (!M) return;
  const now = performance.now(), dt = Math.min(0.1, (now - M.kickAt) / 1000); M.kickAt = now;
  M.kick *= Math.exp(-dt * 22);
  if (_equip && _equip.model === model) return;          // the entrance is moving every piece itself
  const idx = weaponModels.indexOf(model);
  const ammo = idx >= 0 && weaponAmmo[idx] ? weaponAmmo[idx].ammo : 1;
  const magSize = idx >= 0 ? WEAPONS[idx].mag : 1;
  // magazine
  if (M.mag) {
    let vis = true, pull = 0, pouch = 0;
    if (tR != null) {
      const out = evs?.find(e => e.k === 'mag' && e.m === 'eject'), inn = evs?.find(e => e.k === 'mag' && e.m === 'arrive');
      if (out) {
        const release = Math.max(0, out.t - .13);
        pull = _eqSm((tR - release) / Math.max(.001, out.t - release));
        if (tR >= out.t) {
          vis = false;
          if (inn && tR < inn.t) {
            const k = _eqSm((tR - out.t) / Math.max(.001, inn.t - out.t));
            pouch = Math.sin(k * Math.PI) * .25;
            vis = k >= .5;
          }
        }
        if (inn && tR >= inn.t) {
          pull = 1 - _eqSm((tR - inn.t) * durMs / 300); vis = true;
        }
      }
    }
    const g = M.mag.g;
    g.visible = vis;
    g.position.copy(M.mag.home).addScaledVector(M.mag.withdraw, pull);
    g.position.y -= pouch;
    g.quaternion.copy(M.mag.rotation);
    g.rotateX(.32 * pull);
  }
  // charging handle
  if (M.knob) {
    let back = 0.030 * M.kick;
    if (tR != null) {
      if (tR > 0.80 && tR <= 0.88) back = Math.max(back, 0.040 * _eqSm((tR - 0.80) / 0.08));
      else if (tR > 0.88 && tR < 0.92) back = Math.max(back, 0.040 * (1 - _eqSm((tR - 0.88) / 0.04)));
    }
    M.knob.g.position.set(M.knob.home.x, M.knob.home.y, M.knob.home.z + back);
  }
  // pistol slide
  if (M.slide) {
    let back = 0.026 * M.kick;
    const locked = ammo <= 0 ? 0.030 : 0;
    if (tR == null) back = Math.max(back, locked);
    else if (tR <= 0.80) back = Math.max(back, locked);
    else if (tR <= 0.88) back = Math.max(locked, 0.045 * _eqSm((tR - 0.80) / 0.08));
    else if (tR < 0.92) back = 0.045 * (1 - _eqSm((tR - 0.88) / 0.04));
    M.slide.g.position.z = M.slide.z0 + back;
  }
  // projectile in the launcher
  if (M.loaded) {
    const objs = M.loaded.objs, n = objs.length;
    let shown;
    if (tR != null && M.loadedKind.length) {
      let landed = 0; for (const t of M.loadedKind) if (tR >= t + 300 / durMs) landed++;
      shown = M.loadedKind.length > 1 ? landed / M.loadedKind.length : (landed ? 1 : 0);
    } else shown = Math.max(0, Math.min(1, ammo / Math.max(1, magSize)));
    if (M.loaded.stacked) { const c = Math.round(shown * n); for (let i = 0; i < n; i++) objs[i].visible = i < c; }
    else for (const o of objs) o.visible = shown > 0.001;
  }
}

function weaponNeedsAimingSight(w, model) {
  return !!w && !w.archived && !w.skinOnly && !w.adminItem && !w.modeOnly && !w.ddayOnly
    && !isScopedWeapon(w) && !model._akimbo && !model._throwable
    && !['boombow','slingshot','gunslinger','javelin_launcher','hellfire'].includes(w.id);
}
function ensureWeaponAimingSight(model, weaponId) {
  const w=WEAPONS.find(w=>w.id===weaponId);
  if(!weaponNeedsAimingSight(w,model) || model._sightLine) return;
  let top=-.02;
  for(const p of _localPartBoxes(model)) {
    const mat=Array.isArray(p.obj.material)?p.obj.material[0]:p.obj.material;
    let skip=false;
    for(let o=p.obj;o && o!==model;o=o.parent)if(o.userData.vmHand || o.userData.eqFx || o===model._flash)skip=true;
    if(skip || !mat || p.obj.isSprite || mat.blending===THREE.AdditiveBlending || mat.opacity<.2 || p.box.min.x>.012 || p.box.max.x<-.012)continue;
    top=Math.max(top,p.box.max.y);
  }
  model._aimOnlySight=gpReflexSight(model,0,top+.029,.025,top,true);
  model._aimOnlySight.visible=false;model._adsSightPose=null;
}
function prepViewModel(m, weaponId, sightWeaponId = weaponId, stock = false) {
  if (!m) return m;
  m.scale.setScalar(VM_GUN_SCALE);
  fitRestDistance(m, stock);                   // before hands: attachViewHands captures _homePos
  m._hipPosition = m.position.clone();
  try { attachViewHands(m); } catch (e) { console.warn('[hands]', e); }
  if (m._throwable) holdThrowable(m, sightWeaponId);
  holdInOneHand(m, sightWeaponId);
  if (m.userData.verticalLaunchCells && m._hands) {
    const H=m._hands;
    H.rear.position.set(.025,-.095,.065);H.front.position.set(-.045,-.087,-.09);
    H.rearHome.copy(H.rear.position);H.frontHome.copy(H.front.position);
    H.front.visible=true;H.hideFront=false;m._equipmentHands=true;
  }
  if (typeof addViewArms === 'function') { try { addViewArms(m); } catch (e) { console.warn('[arms]', e); } }
  // A bullpup puts its magazine behind the grip, so the generic magwell anchor
  // lands in front of the trigger at nothing. A builder can say otherwise.
  if (m._anchorOverride && m._anchors) Object.assign(m._anchors, m._anchorOverride);
  try { metalizeModel(m); } catch (e) {}       // parts added by the passes above
  if (weaponId) ensureMech(m, weaponId);       // working parts, once the finished model is final
  ensureWeaponAimingSight(m,sightWeaponId);
  rememberRest(m);                             // before anything has animated it: what copies of it are made from
  m.traverse(o => { o.castShadow = false; });  // (a second draw of a hundred parts, for a shadow nobody ever sees whole)
  return m;
}
// Where the hands go on the low-poly guns, in each model's own space: `rear` on the pistol grip, `front` round the forend. Default models only.
// foregrip: there is an upright grip there, for the whole hand to close on.
const HAND_PLACES = {
  riftmaker: { front: [-0.004, -0.032, -0.150] },  resonator: { front: [-0.004, -0.036, -0.138] },
  vanguard: { front: [-0.004, -0.032, -0.150] },  sentinel: { front: [-0.004, -0.032, -0.168] },  enforcer: { front: [-0.004, -0.034, -0.145] },
  warden:   { front: [-0.004, -0.034, -0.178] },  longbow:  { front: [-0.004, -0.032, -0.172] },  spectre:  { front: [-0.004, -0.032, -0.120] },
  outlaw:   { front: [-0.004, -0.022, -0.155] },  breach:   { front: [-0.004, -0.036, -0.165] },
  raptor:  { front: [-0.004, -0.044, -0.098], foregrip: true },     // the stubby angled foregrip
  bulldog: { front: [-0.004, -0.044, -0.140] },     // round the forend, well ahead of the grip
  mosquito: { front: [-0.004, -0.044, -0.104] },     // under the ribbed forend
  ak20:         { rear: [0.004, -0.092, 0.112], front: [-0.004, -0.036, -0.190] },
  m4_commando:  { rear: [0.004, -0.090, 0.112], front: [-0.004, -0.040, -0.200] },
  cyroclasm:    { rear: [0.004, -0.058, 0.082], front: [-0.004, -0.030, -0.170] },
  storm_bloom:  { rear: [0.004, -0.064, 0.082], front: [-0.004, -0.058, -0.140] },
  energy_rifle: { rear: [0.004, -0.058, 0.082], front: [-0.004, -0.044, -0.170] },
  swap_gun:     { rear: [0.004, -0.048, 0.070], front: [-0.004, -0.062, -0.150] },
  sg8:          { front: [-0.004, -0.040, -0.165] },     // round the pump
  srx:          { front: [-0.004, -0.028, -0.200] },     // the handguard, behind the bipod
  rpd:          { front: [-0.004, -0.032, -0.168] },     // the handguard, ahead of the drum
  mp40:         { front: [-0.004, -0.034, -0.118] },     // the ribbed forend, ahead of the magazine
  p90:          { rear: [0.004, -0.048, 0.000], front: [-0.004, -0.050, -0.122] },
  vector:       { front: [-0.004, -0.056, -0.108], foregrip: true },     // the angled foregrip
  paintball:    { front: [-0.004, -0.036, -0.120] },     // under the frame
  burst:        { front: [-0.004, -0.016, -0.188] },
  twin_burst:   { front: [-0.034, -0.062, 0.048] },
  gunslinger:   { front: [-0.004, -0.042, -0.118] },     // under the wood forend
  gravity_cannon: { front: [-0.004, -0.058, -0.096] },
  boombow:      { rear: [0.004, -0.004, -0.001], front: [-0.004, -0.032, -0.047], foregrip: true },   // one on the string (at rest), one on the grip
  p90_spec: { rear: [0.004, -0.048, 0.000], front: [-0.004, -0.050, -0.122] },
  phase_rifle: { front: [-0.004, -0.028, -0.160] },
  hellfire: { front: [-0.004, -0.030, -0.150] },
  omega_pistol: { front: [-0.034, -0.062, 0.048] },
  chrono_pistol: { front: [-0.034, -0.062, 0.048] },
  air_rifle: { front: [-0.004, -0.050, -0.150] },
  twin_ar: { front: [-0.004, -0.028, -0.160] },
  swarm_rifle: { front: [-0.004, -0.028, -0.140] },
  m12: { front: [-0.004, -0.030, -0.182] },
  asmg9: { front: [-0.004, -0.028, -0.118] },
  cycler: { front: [-0.004, -0.028, -0.145] },
  gatecrasher: { front: [-0.004, -0.028, -0.150] },
  crossbow: { front: [-0.004, -0.038, -0.110] },
  harpoon_gun: { front: [-0.004, -0.060, -0.064] },
  flare: { front: [-0.034, -0.062, 0.048] },
  dart_gun: { front: [-0.034, -0.062, 0.048] },
  taser: { rear: [0.004, -0.074, 0.084], front: [-0.034, -0.082, 0.070] },     // low on the grip
  laser_pointer: { front: [-0.034, -0.056, 0.036] },
  nail_gun: { front: [-0.034, -0.060, 0.040] },
  machine_revolver: { front: [-0.034, -0.062, 0.048] },
  m134:         { rear: [0.004, -0.030, 0.178], front: [-0.050, -0.030, -0.004] },
  chain_gun:    { rear: [0.004, -0.030, 0.178], front: [-0.050, -0.030, -0.004] },
  minigun:      { rear: [0.004, -0.030, 0.178], front: [-0.050, -0.030, -0.004] },    // the spade grip, and under the left side of the housing (on the carry handle the arm lay across the whole gun)
  gau19:        { rear: [0.004, -0.030, 0.178], front: [-0.050, -0.030, -0.004] },
  amr:          { front: [-0.004, -0.036, -0.160] },
  railgun:      { front: [-0.004, -0.050, -0.238] },
  flamethrower: { front: [-0.004, -0.052, -0.150], foregrip: true },     // the front grip of the wand
  freeze_gun:   { rear: [0.004, -0.048, 0.026], front: [-0.004, -0.052, -0.084], foregrip: true },   // the pistol grip, and the vertical grip under the rail
  mortar_rifle: { rear: [0.004, -0.080, 0.022], front: [-0.004, -0.066, -0.142], foregrip: true },   // through the loop, and on the stubby fore grip
  gravity_launcher: { front: [-0.004, -0.058, -0.096] },
  potato_cannon: { front: [-0.004, -0.060, -0.150], foregrip: true },    // the foregrip
  foam_cannon:  { front: [-0.004, -0.044, -0.120] },
  bazooka:      { rear: [0.004, -0.078, 0.040], front: [-0.004, -0.062, 0.100] },
  mk44:         { rear: [0.004, -0.070, 0.092], front: [-0.004, -0.038, -0.160] },
  desert_eagle: { front: [-0.034, -0.062, 0.046] },
  snub_revolver: { front: [-0.034, -0.062, 0.048] },
  m1911: { front: [-0.034, -0.062, 0.048] },
  glock18: { front: [-0.034, -0.062, 0.048] },
  duelist_pistol: { front: [-0.034, -0.062, 0.048] },
  auto_revolver: { front: [-0.034, -0.062, 0.048] },
  continuum:    { front: [-0.004, -0.032, -0.140] },
  hkmp7:        { front: [-0.004, -0.052, -0.110], foregrip: true },     // the foregrip
  xm7:          { front: [-0.004, -0.028, -0.200] },
  barrett:      { front: [-0.004, -0.040, -0.160] },     // the receiver, behind the bipod
  mg42:         { front: [-0.004, -0.028, -0.180] },     // the jacket
  five_seven:   { front: [-0.034, -0.062, 0.046] },      // a second hand cupped at the grip
  machine_pistol: { front: [-0.036, -0.052, 0.048] },
  sawed_off:    { rear: [0.004, -0.046, 0.082], front: [-0.004, -0.036, -0.092] },     // the sawn grip and the splinter forend
  m4a1_arena:   { front: [-0.004, -0.022, -0.185] },     // round the handguard
  mmg:          { front: [-0.004, -0.024, -0.170] },     // the vented shroud
  mauser:       { front: [-0.030, -0.082, 0.052] },      // cupped under the grip
  hand_cannon:  { front: [-0.004, -0.040, -0.128] },     // under the barrel lug
  lever:        { front: [-0.004, -0.022, -0.148] },     // the wooden forend
  grenade_launcher: { front: [-0.004, -0.052, -0.204], foregrip: true }, // the foregrip
  rpg:          { rear: [0.004, -0.064, -0.022], front: [-0.004, -0.052, 0.066], foregrip: true },   // both hands on its two grips
};

// Melee and utility builders use their own handle coordinates, not gun trigger
// guards. Keep those coordinates intact inside a held assembly so procedural
// chains, orbiting parts and their animation hooks still share the same space.
function attachEquipmentHands(model, item, support = false, left = false) {      // left: it is the other one of a pair
  if (!model || !item || model._equipmentHands) return;
  model._equipmentHands = true;
  const id = item.id;
  let grip = new THREE.Vector3(0, 0, 0.11), second = null;
  if (support) {
    const parts = _localPartBoxes(model), box = new THREE.Box3();
    parts.forEach(p => box.union(p.box));
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    // Cradle small throwables from below/back, leaving the fuse and face clear.
    grip.set(center.x, center.y - Math.min(0.045, size.y * 0.38), center.z + size.z * 0.24);
    if (['air_blaster', 'grapple_hook', 'heal_gun', 'confetti_cannon'].includes(id)) {
      grip.set(0, -0.048, 0.05);
    } else if (['stim', 'vampire_syringe', 'berserker_serum'].includes(id)) {
      grip.copy(center);
    } else if (['medkit', 'satchel', 'hamburger', 'ammo_fountain', 'mini_turret', 'care_package'].includes(id) || size.x > 0.20) {
      grip.set(center.x + size.x * 0.40, center.y - size.y * 0.24, center.z + size.z * 0.18);
      second = new THREE.Vector3(center.x - size.x * 0.40, grip.y, grip.z);
    }
    if (model.userData.handsAt) { grip.fromArray(model.userData.handsAt); second = grip.clone().setX(-grip.x); }      // held at both sides, like a game pad
    if (model.userData.handAt) { grip.fromArray(model.userData.handAt); second = null; }                          // in one hand, there
  } else {
    const grips = {
      bat: [0,0,0.17], sabre: [0,0,0.112], frying_pan: [0,0,0.16],
      sledge: [0,0,0.23], spear: [0,0,0.19], katana: [0,0,0.16],
      baguette: [0,-0.048,0.17], knife: [0,0,0.108],
      chainsaw: [0,0,0.195], lightsabre: [0,0,0.125], riot_shield: [0.055,0,0.025],
      screwdriver: [0,0,0.128], crowbar: [0,0,0.025], fire_axe: [0,0,0.08],
      ots04: [0,0,0.110], shock_baton: [0,0,0.115], tennis_racket: [0,0,0.134], fire_poker: [0,0,0.117], meat_cleaver: [0,0,0.112], phase_blade: [0,0,0.118], vampire_blade: [0,0,0.114], karambit: [0,0,0.104], bayonet: [0,0,0.115], tomahawk: [0,0,0.083], titan_hammer: [0,0,0.23],
      shovel: [0,0,0.113], wrench: [0,0,0.117], pipe: [0,0,0.125], golf_club: [0,0,0.130], cane: [0,0,0.110], cricket_bat: [0,0,0.127],
      nunchucks: [0.055,0,0.025], umbrella: [0,0,0.12], yoyo: [0,0.08,-0.13],
      combat_axe: [0,0,0.07], brass_knuckles: [0,-0.01,0.025],
      hatchet: [0,0,0.08], machete: [0,0,0.11], gravity_hammer: [0,0,0.15],
      volt_whip: [0,0,0.13], garrote: [0.06,0,-0.04],
      scythe: [0,0,0.175], chain_hammer: [0,-0.052,0.11],
    };
    if (grips[id]) grip.fromArray(grips[id]);
    if (id === 'riot_shield') {
      const handle = _localPartBoxes(model).find(p => {
        const s = p.box.getSize(new THREE.Vector3());
        return s.x < 0.05 && s.y > 0.08 && s.z < 0.05 && p.box.getCenter(new THREE.Vector3()).x > 0;
      });
      if (handle) { handle.box.getCenter(grip); grip.z += 0.012; }
    }
    if (model.userData.handAt) grip.fromArray(model.userData.handAt);             // a model that says where it is held
    const supports = {
      sledge: [0,0,0.06], spear: [0,0,-0.04],
      chainsaw: [-0.025,0.055,0.055], scythe: [0,0,-0.06],
      gravity_hammer: [0,0,-0.035], titan_hammer: [0,0,-0.02],
      garrote: [-0.06,0,-0.04],
    };
    if (supports[id]) second = new THREE.Vector3().fromArray(supports[id]);
  }
  if (model._equipmentGrips) {
    grip.copy(model._equipmentGrips[0]);
    second = model._equipmentGrips[1].clone();
  }
  // Fists already ARE hands. Give them sleeves without stacking another fist.
  if (id === 'fists') grip.set(0, 0, -0.05);
  const held = new THREE.Group();
  held.name = 'held-equipment';
  for (const child of [...model.children]) held.add(child);
  model.add(held);
  model._heldItem = held;
  // The weapon keeps its original transform. Only the hand is fitted to it.
  const pose = id === 'fists' || id === 'brass_knuckles' ? 'fist' : ['riot_shield', 'nunchucks', 'air_blaster', 'grapple_hook', 'heal_gun', 'confetti_cannon', 'freeze_ray'].includes(id) ? 'grip'
    : (!support && !['baguette', 'chain_hammer'].includes(id)) || ['stim', 'vampire_syringe', 'berserker_serum', 'adrenaline'].includes(id) ? 'wrap' : 'under';
  const handAt = (at, left) => {
    const hand = _makeViewHand(left ? -1 : 1, pose);
    if (pose === 'under') hand.children[0].position.y = -0.016;      // (it lies in the palm, not in the wrist)
    hand.position.copy(at);
    hand.rotation.set(0.12, 0, left ? -0.12 : 0.12);
    if (id === 'katana') hand.rotation.set(0.18, 0.90, 0.22);
    if (id === 'riot_shield') hand.rotation.set(0.12, 0, Math.PI / 2);      // (its handle lies across)
    model.add(hand);
    return hand;
  };
  const rear = handAt(grip, left);
  const front = second ? handAt(second, true) : rear;
  model._hands = { rear, front, rearHome: rear.position.clone(), frontHome: front.position.clone(),
    rearRot: rear.rotation.clone(), frontRot: front.rotation.clone(),
    gripAt: grip.clone(), single: !second, pistolish: !second };
  if (id === 'fists') {
    // Keep one actual hand, not the old fist prop sitting in a gripping hand.
    held.clear();
    rear.children[0].userData.vmFist = true;
  }
  addViewArms(model);
  rememberRest(model);
}

function updateMeleeGripPose() {
  if (activeSlot !== 'melee' || MELEE_ITEMS[selectedMeleeIdx]?.id !== 'katana') return;
  const model = meleeModels[selectedMeleeIdx], H = model?._hands;
  if (!model?._equipmentHands || !H) return;
  const hand = H.rear;
  hand.rotation.copy(H.rearRot);
  // Flex the wrist around the grip, rather than sliding the palm off the hilt.
  if (meleeAbilityBuff?.type !== 'deflect' && meleeSwingT < 1) {
    const flex = Math.sin(Math.PI * meleeSwingT), side = model._swingSide || 1;
    hand.rotateX(-0.28 * flex);
    hand.rotateY(0.20 * flex * side);
    hand.rotateZ(-0.30 * flex * side);
  }
}

// A phone held upright is narrow: what lies at your right hand on a wide screen is outside it. So a melee weapon or a utility, whatever it is
// doing just then, is drawn nearer to the middle and a little farther off; its own place is given back before the next frame.
const _tallHands = [];
function giveBackTallHands() {
  for (const h of _tallHands.splice(0)) {
    if (h.m.position.x === h.shownX) h.m.position.x = h.x;
    if (h.m.position.y === h.shownY) h.m.position.y = h.y;
    if (h.m.position.z === h.shownZ) h.m.position.z = h.z;
  }
}
function drawTallHands() {
  if (camera.aspect >= 1 || (activeSlot !== 'melee' && activeSlot !== 'support')) return;
  const model = activeSlot === 'melee' ? meleeModels[selectedMeleeIdx] : supportModels[selectedSupportIdx];
  const across = Math.max(.3, camera.aspect * .84), back = (1 - camera.aspect) * .16;
  for (const m of [model, model?._offHand]) {
    if (!m?.visible || m._placesItself) continue;
    const { x, y, z } = m.position, low = y - back * .5;                                    // (farther off is nearer the middle: as much lower)
    m.position.x = x * across; m.position.z = z - back;
    if (activeSlot === 'support' && !itemInspect) m.position.y = Math.min(low, -.17 + (low + .17) * .35);      // held out to be used, it stays under the crosshair
    _tallHands.push({ m, x, y, z, shownX: m.position.x, shownY: m.position.y, shownZ: m.position.z });
  }
}

const equipmentSwayModels = [];
function resetEquipmentSway() {
  giveBackTallHands();
  for (const model of equipmentSwayModels) {
    const state = model._equipmentSway;
    if (!state) continue;
    // Input handlers may have started an attack or switched slots since the
    // previous render. Restore only axes that still contain our own offset.
    for (const axis of ['x', 'y', 'z']) {
      if (Math.abs(model.position[axis] - state.shownP[axis]) < 1e-7) model.position[axis] = state.baseP[axis];
      if (Math.abs(model.rotation[axis] - state.shownR[axis]) < 1e-7) model.rotation[axis] = state.baseR[axis];
    }
    model._equipmentSway = null;
  }
  equipmentSwayModels.length = 0;
}
function updateEquipmentSway() {
  resetEquipmentSway();
  if (!gameStarted || isDead || SOCIAL_VIEW.mode) return;
  const melee = activeSlot === 'melee', gun = !melee && activeSlot !== 'support';
  const model = melee ? meleeModels[selectedMeleeIdx] : gun ? weaponModels[currentWeaponIdx] : supportModels[selectedSupportIdx];
  if (!model?.visible) return;
  // The stride is for what hangs in the hands and does nothing (a gun has its own: updateRealismFeedback). A jump moves whatever they hold.
  const busy = gun || _equip?.model === model || itemInspect || (melee ? meleeSwingT < 1 || model._park || meleeAbilityBuff?.type === 'deflect'
      || batCrowdCharge || meleeSlam || meleeDash || scytheDash || chainMaulSwing : grenadeWindupT < 1 || medkitHealChannel);
  const hop = meleeSlam ? 0 : airSwing.y * airSwing.much; if (busy && Math.abs(hop) < 1e-5) return;
  const t = performance.now() * 0.001;
  const crouch = (window._crouchEye || 1.65) < 1.4 ? 0.55 : 1;
  const amp = 0.0035 * crouch;
  const pose = (m, phase) => {
    const kept = m._swayKept ||= { baseP: new THREE.Vector3(), baseR: new THREE.Euler(), shownP: new THREE.Vector3(), shownR: new THREE.Euler() };
    kept.baseP.copy(m.position); kept.baseR.copy(m.rotation);
    if (!busy) {
      const walk = heldWalkPose(t, phase, freeHandItem() === m);
      m.position.x += Math.sin(t * 1.8 + phase) * amp + walk.x * crouch;
      m.position.y += Math.cos(t * 2.2 + phase) * amp * 0.65 + walk.y * crouch;
      m.position.z += walk.z * crouch;
      m.rotation.x += walk.rx * crouch;
      m.rotation.y += walk.ry * crouch;
      m.rotation.z += Math.sin(t * 1.8 + phase) * 0.004 + walk.rz * crouch;
    }
    m.position.y += hop; m.rotation.x += hop * (hop > 0 ? AIR_SWING.up : AIR_SWING.down); m.rotation.z += hop * AIR_SWING.lean;
    kept.shownP.copy(m.position); kept.shownR.copy(m.rotation); m._equipmentSway = kept;
    equipmentSwayModels.push(m);
  };
  pose(model, 0);
  if (model._offHand?.visible) pose(model._offHand, Math.PI);
}

