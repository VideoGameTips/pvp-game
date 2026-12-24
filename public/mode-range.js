// ── 🎯 PRACTICE RANGE 2.0 ────────────────────────────────────────────────────────────────────────────────────────────
// The range was thirteen boards, two of them sliding, and a counter that scored KILLS as hits. Now: P opens the range
// controls. Targets can be still, a mix, or all moving, at a speed you set; ammo uses normal magazines and reserves, with manual
// restocking, and weapon switching can be instant; a DPS TEST aims everything at a dummy that cannot die for 10 or 30 seconds and tells you damage, DPS,
// accuracy, headshots and how long that weapon takes to kill 300 health, keeping your best per weapon; and an accuracy tracker
// counts every real hit (every pellet), headshot and point of damage, in total and per weapon. Nothing here is ranked or
// touches your account. (Mouse sensitivity: the AIM LAB button opens the calibration room.)
const RANGE2_DEFAULT = { layout: 'mixed', speed: 4, instant: true };
function sanitizeRange2(o) {
  o = o || {};
  const sp = Number(o.speed);
  return { layout: ['static', 'mixed', 'moving'].includes(o.layout) ? o.layout : RANGE2_DEFAULT.layout, speed: Number.isFinite(sp) ? Math.min(14, Math.max(1, sp)) : RANGE2_DEFAULT.speed,
    instant: o.instant === undefined ? RANGE2_DEFAULT.instant : !!o.instant };
}
let rangeTargets = [], rangeStats = { shots: 0, hits: 0 };      // a target: { id, baseX, z, moving, dir, speed, respawnAt }
let RANGE2 = { ...RANGE2_DEFAULT };
try { RANGE2 = sanitizeRange2(JSON.parse(localStorage.getItem('pvp_range2') || '{}')); } catch (e) {}
function saveRange2() { RANGE2 = sanitizeRange2(RANGE2); try { localStorage.setItem('pvp_range2', JSON.stringify(RANGE2)); } catch (e) {} }
const RANGE_BEST_KEY = 'pvp_range_best';
function rangeBest() { try { const v = JSON.parse(localStorage.getItem(RANGE_BEST_KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
const RANGE_SESSION = { shots: 0, hits: 0, heads: 0, damage: 0, kills: 0, t0: 0, byWeapon: {} };
const RANGE_DPS = { state: 'idle', t0: 0, ms: 10000, countdownMs: 3000, damage: 0, hits: 0, shots: 0, heads: 0, weaponId: null, result: null };
function rangeSessionReset() { Object.assign(RANGE_SESSION, { shots: 0, hits: 0, heads: 0, damage: 0, kills: 0, t0: Date.now(), byWeapon: {} }); rangeStats.shots = 0; rangeStats.hits = 0; }
const _rw = id => RANGE_SESSION.byWeapon[id] || (RANGE_SESSION.byWeapon[id] = { shots: 0, hits: 0, heads: 0, damage: 0 });
function rangeNoteShot(weaponId, pellets = 1) {
  if (!weaponId) return;
  const n = Math.max(1, Math.round(pellets));
  RANGE_SESSION.shots += n; _rw(weaponId).shots += n; rangeStats.shots = RANGE_SESSION.shots;
  if (RANGE_DPS.state === 'running') RANGE_DPS.shots += n;
  updateRangeHUD(); updateMatchHUD();
}
function rangeNoteHit(weaponId, damage, head, targetId) {
  if (!weaponId || !(damage > 0)) return;
  RANGE_SESSION.hits++; RANGE_SESSION.damage += damage; if (head) RANGE_SESSION.heads++;
  const w = _rw(weaponId); w.hits++; w.damage += damage; if (head) w.heads++;
  rangeStats.hits = RANGE_SESSION.hits;
  const rt = rangeTargets.find(r => r.id === targetId);
  if (RANGE_DPS.state === 'running' && rt && rt.dummy) { RANGE_DPS.damage += damage; RANGE_DPS.hits++; if (head) RANGE_DPS.heads++; }
  updateRangeHUD(); updateMatchHUD();
}
// Which of the boards move and how fast, for the layout and the speed asked for. The dummy never moves.
function applyRangeLayout() {
  rangeTargets.forEach((rt, i) => {
    if (rt.dummy) { rt.moving = false; return; }
    rt.moving = RANGE2.layout === 'moving' ? true : RANGE2.layout === 'static' ? false : rt.mixedMoving;
    rt.speed = RANGE2.speed * (RANGE2.layout === 'moving' ? 0.75 + (i % 4) * 0.17 : 1);          // (a few speeds at once, so tracking is not one rhythm)
    if (!rt.moving) { const bot = gameBots.find(b => b.id === rt.id), mesh = remoteMeshes[rt.id]; if (bot) bot.x = rt.baseX; if (mesh) mesh.position.x = rt.baseX; }
  });
}
function rangeStartDps(ms) {
  const D = RANGE_DPS;
  if (match?.type !== 'range' || !rangeTargets.some(r => r.dummy)) return false;
  Object.assign(D, { state: 'countdown', t0: performance.now(), ms, damage: 0, hits: 0, shots: 0, heads: 0, weaponId: heldItemId(), result: null });
  showAnnouncement('DPS TEST', 'Get ready: ' + Math.round(ms / 1000) + ' s on the dummy', '#ffcc44', 2200);
  return true;
}
function rangeFinishDps(now) {
  const D = RANGE_DPS, secs = D.ms / 1000, dps = D.damage / secs;
  const r = D.result = { weaponId: D.weaponId, secs, damage: Math.round(D.damage), dps, hits: D.hits, shots: D.shots, heads: D.heads, acc: D.shots ? Math.min(1, D.hits / D.shots) : 0, ttk: dps > 0 ? 300 / dps : null, best: false };
  const best = rangeBest(), key = D.weaponId + '|' + secs;
  if (!best[key] || dps > best[key].dps) { best[key] = { dps, damage: r.damage, t: Date.now() }; r.best = true; try { localStorage.setItem(RANGE_BEST_KEY, JSON.stringify(best)); } catch (e) {} }
  D.state = 'done';
  showAnnouncement('DPS ' + Math.round(dps), (r.best ? 'NEW BEST · ' : '') + weaponDisplayName(D.weaponId) + ' · ' + r.damage + ' damage', '#44ddff', 3200);
  try { playSoundEvent('hm_kill', { volume: 0.8, minGap: 0 }); } catch (e) {}
  rangeOpenPanel();
}
// Range drills and DPS tests share the same finite ammo pools and reload rules.
function updateRange2(dt) {
  const D = RANGE_DPS, now = performance.now();
  if (D.state === 'countdown' && now - D.t0 >= D.countdownMs) { D.state = 'running'; D.t0 = now; D.damage = D.hits = D.shots = D.heads = 0; showAnnouncement('GO', '', '#44ff88', 700); }
  else if (D.state === 'running' && now - D.t0 >= D.ms) rangeFinishDps(now);
  updateRangeHUD();
}
function rangePanelOpen() { const p = document.getElementById('range-panel'); return !!p && p.style.display === 'block'; }
function rangeClosePanel() { const p = document.getElementById('range-panel'); if (p) p.style.display = 'none'; }
function rangeOpenPanel() {
  if (match?.type !== 'range') return;
  releasePointer();
  const U = PVP_UI, S = RANGE_SESSION, share = (a, b) => (b ? Math.round(Math.min(1, a / b) * 100) : 0) + '%', busy = RANGE_DPS.state === 'running' || RANGE_DPS.state === 'countdown';
  const guns = Object.entries(S.byWeapon).sort((a, b) => b[1].shots - a[1].shots).map(([id, w]) => [weaponDisplayName(id), w.shots, w.hits, share(w.hits, w.shots), share(w.heads, w.hits), Math.round(w.damage)]);
  const best = Object.entries(rangeBest()).sort((a, b) => b[1].dps - a[1].dps).slice(0, 6).map(([k, v]) => { const [id, secs] = k.split('|'); return [weaponDisplayName(id), secs + ' s', Math.round(v.dps), v.damage]; });
  const R = RANGE_DPS.state === 'done' && RANGE_DPS.result;
  const panel = U.open('range-panel', 'RANGE CONTROLS', `
    ${R ? `<div class="case" style="--tint:var(--w-good)"><h3 data-no-i18n>${I18N.t(weaponDisplayName(R.weaponId))} · ${R.secs} s${R.best ? ' · ' + I18N.t('NEW BEST') : ''}</h3><p><b class="big" data-no-i18n>${Math.round(R.dps)}</b> <span>damage per second</span></p><p data-no-i18n>${I18N.t('{damage} damage · {hits} hits · {heads} headshots', { damage: R.damage, hits: R.hits, heads: R.heads })}${R.ttk ? ' · ' + I18N.t('300 HP in {n} s', { n: R.ttk.toFixed(2) }) : ''}</p></div>` : ''}
    ${U.row('TARGETS', U.seg('lay', [['static', 'STILL'], ['mixed', 'MIXED'], ['moving', 'ALL MOVING']], RANGE2.layout))}
    ${U.slide('speed', 'TARGET SPEED', 1, 14, .5, RANGE2.speed, v => v.toFixed(1) + ' m/s')}
    ${U.row('INSTANT WEAPON SWITCHING', U.toggle('data-ins aria-label="INSTANT WEAPON SWITCHING"', RANGE2.instant))}
    ${U.row('AMMO', `<button type="button" class="btn" data-restock ${busy ? 'disabled' : ''}>RESTOCK AMMO</button>`)}
    ${U.row('DPS TEST', `<div class="seg"><button type="button" data-dps="10000">10 SECONDS</button><button type="button" data-dps="30000">30 SECONDS</button></div>`, 'Shoot the blue-grey dummy. It cannot die.')}
    ${isTouchUI() ? '' : U.row('AIM LAB', '<button type="button" class="btn" data-aim>OPEN</button>', 'Finds the mouse speed that suits you.')}
    <h3>ACCURACY TRACKER</h3>
    ${guns.length ? `<p class="win-note" data-no-i18n>${I18N.t('{shots} shots · {hits} hits · {acc} · {heads} headshots · {damage} damage', { shots: S.shots, hits: S.hits, acc: share(S.hits, S.shots), heads: share(S.heads, S.hits), damage: Math.round(S.damage) })}</p>
      ${U.table(['WEAPON', 'SHOTS', 'HITS', 'ACC', 'HS', 'DMG'], guns)}<button type="button" class="btn" data-reset>START COUNTING AGAIN</button>` : '<p class="win-note">Shoot something: every shot, hit, headshot and point of damage is counted here.</p>'}
    ${best.length ? '<h3>BEST DPS</h3>' + U.table(['WEAPON', 'TEST', 'DPS', 'DAMAGE'], best) : ''}`);
  const redo = () => rangeOpenPanel(), saved = () => { saveRange2(); applyRangeLayout(); };
  U.on(panel, 'lay', v => { RANGE2.layout = v; saved(); redo(); });
  U.slides(panel, (key, v) => { RANGE2.speed = v; saved(); });
  U.on(panel, 'ins', () => { RANGE2.instant = !RANGE2.instant; saveRange2(); redo(); });
  U.on(panel, 'dps', ms => { if (rangeStartDps(+ms)) rangeClosePanel(); });
  U.on(panel, 'aim', () => { rangeClosePanel(); withPack('aimLab', () => openAimLab()); });
  U.on(panel, 'reset', () => { rangeSessionReset(); updateRangeHUD(); redo(); });
  U.on(panel, 'restock', () => {
    if (RANGE_DPS.state === 'running' || RANGE_DPS.state === 'countdown') return;
    cancelReload();
    resetRangeAmmo();
    const pool = weaponAmmo[currentWeaponIdx];
    if (pool) { ammo = pool.ammo; reserve = pool.reserve; syncHeldAmmoModelForIndex(currentWeaponIdx); }
    updateAmmoHUD();
  });
}
function updateRange(dt) {
  updateRange2(dt);
  showLobbyPrompt(rangeExitNearby()?'Return to lobby / '+fKeyHint(false):null);
  const now = Date.now();
  for (const rt of rangeTargets) {
    const pData = players[rt.id];
    const bot   = gameBots.find(b => b.id === rt.id);
    const mesh  = remoteMeshes[rt.id];

    // Respawn check
    if (pData && pData.dead && rt.respawnAt > 0 && now >= rt.respawnAt) {
      pData.dead = false;
      _diedAt.delete(rt.id);
      pData.hp   = 100;
      if (bot)  { bot.dead = false; bot.hp = 100; bot.prevHp = 100; }
      if (mesh) { resetDeathPose(mesh); mesh.visible = true; }
      rt.respawnAt = 0;
      socket.emit('forceRespawnBot', { botId: rt.id, x: bot ? bot.x : rt.baseX, z: rt.z, hp: 100 });
    }

    // Moving target animation
    if (rt.moving && pData && !pData.dead) {
      const newX = (bot ? bot.x : rt.baseX) + rt.dir * rt.speed * dt;
      if (newX > rt.baseX + 10 || newX < rt.baseX - 10) rt.dir *= -1;
      const cx = Math.max(rt.baseX - 10, Math.min(rt.baseX + 10, newX));
      if (bot)  bot.x = cx;
      if (mesh) mesh.position.x = cx;
    }
  }
}
// ── Shooting Range: target spawning ────────────────────────────────────────
function spawnRangeTargets() {
  const now = Date.now();

  const targetDefs = [
    // Close row (z=26): 5 static targets
    { tx: -14, tz: 26, moving: false },
    { tx:  -7, tz: 26, moving: false },
    { tx:   0, tz: 26, moving: false },
    { tx:   7, tz: 26, moving: false },
    { tx:  14, tz: 26, moving: false },
    // Mid row (z=14): 3 static targets
    { tx: -10, tz: 14, moving: false },
    { tx:   0, tz: 14, moving: false },
    { tx:  10, tz: 14, moving: false },
    // Moving targets at z=10
    { tx:  -8, tz: 10, moving: true },
    { tx:   8, tz: 10, moving: true },
    { tx: -15, tz: -10, moving: false },
    { tx:   6, tz: -22, moving: false },
    { tx:  15, tz: -32, moving: false },
    // the DPS dummy: it cannot die
    { tx:   0, tz:  20, moving: false, dummy: true },
  ];

  const bots = targetDefs.map(({ tx, tz, moving, dummy }, i) => {
    const body = buildRangeTargetMesh(), id = `range_target_${now}_${i}`;
    if (dummy) body.traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0xf5f5f5) { o.material = o.material.clone(); o.material.color.setHex(0x7fb6c4); } });   // (a blue-grey board)
    rangeTargets.push({ id, baseX: tx, z: tz, moving, mixedMoving: moving, dummy: !!dummy, dir: (i % 2) ? 1 : -1, speed: 3, respawnAt: 0 });
    return newBot({ id, name: dummy ? 'DPS DUMMY' : `Target ${i + 1}`, team: 'enemy', weaponId: 'ak20', body, x: tx, z: tz, rotY: Math.PI, hp: dummy ? 9999999 : 100, state: 'target', tell: false });
  });
  applyRangeLayout();
  tellOfBots(bots);
}

function initRange() {
  rangeTargets = [];
  rangeStats = { shots: 0, hits: 0 };
  rangeSessionReset(); RANGE_DPS.state = 'idle';
  spawnRangeTargets();
  updateRangeHUD();
  const hud = document.getElementById('range-hud');
  if (hud) hud.style.display = 'flex';
}

// The button at the top of the range: its window (P), or, while the test runs, how it goes.
function updateRangeHUD() {
  const el = document.getElementById('range-text'), D = RANGE_DPS, gone = (performance.now() - D.t0) / 1000;
  const text = D.state === 'countdown' ? I18N.t('Test in {n} s', { n: Math.max(0, D.countdownMs / 1000 - gone).toFixed(1) })
    : D.state === 'running' ? I18N.t('{n} s · {damage} damage · {dps} a second', { n: Math.max(0, D.ms / 1000 - gone).toFixed(1), damage: Math.round(D.damage), dps: Math.round(D.damage / Math.max(1, gone)) }) : I18N.t('RANGE CONTROLS');
  if (el && el.textContent !== text) el.textContent = text;
}

function rangeExitNearby(){return gameStarted && match?.type==='range' && !isDead && Math.hypot(camera.position.x+16,camera.position.z-41)<2.8;}
function returnFromRange(){teardownMatchWorld();selectMode('lobby13');}

MODE_RULES.range = {
  practice: true,
  use() { if (!rangeExitNearby()) return false; returnFromRange(); return true; },
  useWord: () => rangeExitNearby() ? 'EXIT' : '',
  panel: () => rangePanelOpen() ? rangeClosePanel() : rangeOpenPanel(),      // P
  swapMs: () => RANGE2.instant ? 60 : 0,
  shot: rangeNoteShot,
  hit: rangeNoteHit,
  tick: dt => updateRange(dt),
  map: 'range',
  enter() { camera.position.set(0, 1.65, 38); faceToward(0, 0); },
  init: () => initRange(),
  clean() { rangeTargets = []; document.getElementById('range-hud').style.display = 'none'; },
  start() { showAnnouncement(match.cfg.rangeTitle || 'SHOOTING RANGE', match.cfg.rangeSub || 'Hit the targets · No enemies!', '#44ddff', 2800); grantSpawnShield(0); },
  back: () => ({ ms: 1, place: MODE_RULES.range.enter }),
  kill(id) {
    if (id === myId) return;
    RANGE_SESSION.kills++;
    updateRangeHUD(); updateMatchHUD();
    const target = rangeTargets.find(r => r.id === id), bot = resolveBot(id), mesh = remoteMeshes[id];
    if (!target) return;
    target.respawnAt = Date.now() + 2000;
    if (bot) bot.dead = true;
    if (players[id]) players[id].dead = true;
    if (mesh) mesh.rotation.x = Math.PI / 2;      // the target tips over
  },
  bar: () => [`SHOTS ${rangeStats.shots}`, match.cfg.rangeTitle || 'SHOOTING RANGE', `ACC ${rangeStats.shots > 0 ? Math.round(rangeStats.hits / rangeStats.shots * 100) : 0}%`],
};
