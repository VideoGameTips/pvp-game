// AIM LAB: hitting dots on a wall, to find the mouse sensitivity that suits you. It uses the game's own sensitivity and field of view,
// and draws in 2D, so nothing of the game moves meanwhile. What you did is kept on this device (pvp_aimlab).
const AIMLAB_KEY = 'pvp_aimlab';
function _labRuns() { try { const v = JSON.parse(localStorage.getItem(AIMLAB_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function _labSave(run) { const all = _labRuns(); all.push(run); while (all.length > 80) all.shift(); try { localStorage.setItem(AIMLAB_KEY, JSON.stringify(all)); } catch (e) {} }
function aimLabCompare() {                                                              // runs grouped by drill and sensitivity: how many, and the averages
  const g = {};
  for (const r of _labRuns()) { const key = r.mode + '|' + r.sens.toFixed(2); const o = g[key] || (g[key] = { mode: r.mode, sens: r.sens, n: 0, acc: 0, ms: 0, on: 0 }); o.n++; o.acc += r.acc; o.ms += r.avgMs || 0; o.on += r.onTarget || 0; }
  return Object.values(g).map(o => ({ mode: o.mode, sens: o.sens, n: o.n, acc: o.acc / o.n, avgMs: o.ms / o.n, onTarget: o.on / o.n }));
}
function openAimLab() {
  closeOtherDialogs('aimlab-overlay');
  const MODES = { flick: { name: 'FLICK', desc: '30 targets, one at a time. Click each as fast as you can.' }, moving: { name: 'MOVING', desc: '20 strafing targets. Click them before they leave.' }, tracking: { name: 'TRACKING', desc: '15 s. Keep the crosshair on the target, which never stops.' } };
  const old = document.getElementById('aimlab-overlay'); if (old) old.remove();
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  const ov = document.createElement('div'); ov.id = 'aimlab-overlay';
  ov.innerHTML = `<canvas id="al-cv"></canvas>
    <header id="al-bar"><h2>AIM LAB</h2>
      <div class="seg">${Object.entries(MODES).map(([m, d]) => `<button type="button" class="al-m" data-m="${m}">${d.name}</button>`).join('')}</div>
      <label id="al-sensbox"><span>SENSITIVITY</span><input id="al-sens" type="range" min="0.3" max="2.5" step="0.05"><output id="al-sensv" data-no-i18n></output></label>
      <button id="al-start" class="btn main">START</button><button id="al-exit" class="win-x close" aria-label="Close">${PVP_ICON('close')}</button>
    </header>
    <div id="al-hud" role="status"></div><div id="al-res" hidden></div>`;
  const aim = document.createElement('div'); aim.className = 'win-mid'; ov.append(aim); buildCrosshairParts(aim, CROSSHAIR);
  document.body.appendChild(ov);
  const cv = ov.querySelector('#al-cv'), g = cv.getContext('2d');
  const D2R = Math.PI / 180;
  const st = { mode: 'flick', running: false, locked: false, yaw: 0, pitch: 0, targets: [], t0: 0, shots: 0, hits: 0, times: [], onT: 0, tTot: 0, errSum: 0, errN: 0, spawned: 0, lastT: 0, flash: [], done: false };
  const radPerPx = () => SENS * lookSensMult();
  const lockCv = () => { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} };    // (a refused lock is not an error)
  const fit = () => { cv.width = window.innerWidth; cv.height = window.innerHeight; };
  fit(); window.addEventListener('resize', fit);
  const setMode = m => { st.mode = m; for (const b of ov.querySelectorAll('.al-m')) b.setAttribute('aria-pressed', b.dataset.m === m); hud(MODES[m].desc); };
  let said = ''; const hud = (text, vars) => { const t = text ? I18N.t(text, vars) : ''; if (t !== said) ov.querySelector('#al-hud').textContent = said = t; };
  const sensEl = ov.querySelector('#al-sens'), sensV = ov.querySelector('#al-sensv');
  const syncSens = () => { sensEl.value = GAMEPLAY_SETTINGS.lookSens; sensV.textContent = Number(GAMEPLAY_SETTINGS.lookSens).toFixed(2) + '×'; };
  sensEl.addEventListener('input', () => { GAMEPLAY_SETTINGS.lookSens = _dClamp('lookSens', parseFloat(sensEl.value)); sensV.textContent = GAMEPLAY_SETTINGS.lookSens.toFixed(2) + '×'; saveGameplaySettings(); });
  // geometry: a direction is (yaw, pitch); the view looks along (st.yaw, st.pitch)
  const dirOf = (y, p) => [Math.cos(p) * Math.sin(y), Math.sin(p), Math.cos(p) * Math.cos(y)];
  const basis = () => { const y = st.yaw, p = st.pitch; return { F: dirOf(y, p), R: [Math.cos(y), 0, -Math.sin(y)], U: [-Math.sin(p) * Math.sin(y), Math.cos(p), -Math.sin(p) * Math.cos(y)] }; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const proj = (tv, B) => { const z = dot(tv, B.F); if (z <= 0.01) return null; const f = (cv.height / 2) / Math.tan(baseFOV() * D2R / 2); return { x: cv.width / 2 + f * dot(tv, B.R) / z, y: cv.height / 2 - f * dot(tv, B.U) / z, f }; };
  const angTo = (t, B) => Math.acos(Math.max(-1, Math.min(1, dot(dirOf(t.yaw, t.pitch), B.F))));
  const spawnFlick = () => {
    let y, p; do { y = (Math.random() * 70 - 35) * D2R; p = (Math.random() * 40 - 18) * D2R; } while (Math.hypot((y - (st.lastY || 0)) / D2R, (p - (st.lastP || 0)) / D2R) < 14);
    st.lastY = y; st.lastP = p; st.targets = [{ yaw: y, pitch: p, r: 1.7 * D2R, born: performance.now() }]; st.spawned++;
  };
  const spawnMoving = () => {
    const dir = Math.random() < 0.5 ? 1 : -1, p = (Math.random() * 28 - 10) * D2R;
    st.targets.push({ yaw: -dir * 32 * D2R, pitch: p, r: 2.0 * D2R, vy: dir * (18 + Math.random() * 14) * D2R, born: performance.now(), life: 3200 }); st.spawned++;
  };
  const trackPos = t => ({ yaw: (22 * Math.sin(0.7 * t) + 9 * Math.sin(1.9 * t + 1)) * D2R, pitch: (9 * Math.sin(0.9 * t + 2) + 3 * Math.sin(2.3 * t)) * D2R });
  const start = () => {
    Object.assign(st, { running: true, done: false, yaw: 0, pitch: 0, targets: [], shots: 0, hits: 0, times: [], onT: 0, tTot: 0, errSum: 0, errN: 0, spawned: 0, t0: performance.now(), lastT: performance.now(), flash: [], lastY: 0, lastP: 0 });
    ov.querySelector('#al-res').hidden = true;
    if (st.mode === 'flick') spawnFlick(); else if (st.mode === 'tracking') { const q = trackPos(0); st.targets = [{ yaw: q.yaw, pitch: q.pitch, r: 2.4 * D2R, track: true }]; }
    lockCv();
  };
  const finish = () => {
    st.running = false; st.done = true; const secs = (performance.now() - st.t0) / 1000;
    const run = { t: Date.now(), mode: st.mode, sens: Number(GAMEPLAY_SETTINGS.lookSens), fov: Math.round(baseFOV()) };
    if (st.mode === 'tracking') { run.onTarget = st.tTot ? st.onT / st.tTot : 0; run.acc = run.onTarget; run.avgErr = st.errN ? st.errSum / st.errN / D2R : 0; }
    else { run.shots = st.shots; run.hits = st.hits; run.acc = st.shots ? st.hits / st.shots : 0; run.avgMs = st.times.length ? st.times.reduce((a, b) => a + b, 0) / st.times.length : 0; run.secs = secs; }
    _labSave(run); try { document.exitPointerLock(); } catch (e) {}
    const best = {}; for (const c of aimLabCompare()) { const sc = c.mode === 'tracking' ? c.onTarget : c.acc * 1000 - c.avgMs * 0.05; if (!best[c.mode] || sc > best[c.mode].sc) best[c.mode] = { sc, sens: c.sens }; }
    const runs = aimLabCompare().sort((a, b) => a.mode.localeCompare(b.mode) || a.sens - b.sens), track = st.mode === 'tracking', res = ov.querySelector('#al-res'); res.hidden = false;
    const say = [track ? I18N.t('{n}% ON TARGET', { n: Math.round(run.onTarget * 100) }) : I18N.t('{n}% ACCURACY', { n: Math.round(run.acc * 100) }) + ' · ' + Math.round(run.avgMs) + ' ms',
      track ? I18N.t('Average error {n}°', { n: run.avgErr.toFixed(1) }) : I18N.t('{hits} hits of {shots} shots · {secs} s', { hits: run.hits, shots: run.shots, secs: run.secs.toFixed(1) })];
    res.innerHTML = `<h2>${MODES[st.mode].name}</h2><p class="al-big" data-no-i18n>${say[0]}</p><p data-no-i18n>${say[1]}</p>
      <h3>YOUR RUNS BY SENSITIVITY</h3><p class="win-note">The best one is in color. Change the sensitivity above and run again to compare.</p>
      ${PVP_UI.table(['DRILL', 'SENS', 'RUNS', 'ACCURACY', 'AVG HIT TIME'], runs.map(c => { const b = best[c.mode]?.sens === c.sens ? t => `<b class="good">${t}</b>` : t => t; return [MODES[c.mode].name, b(c.sens.toFixed(2) + '×'), c.n, b(Math.round(c.acc * 100) + '%'), c.mode === 'tracking' ? '–' : Math.round(c.avgMs) + ' ms']; }))}
      <div class="win-foot"><button id="al-again" class="btn main">RUN AGAIN</button><button id="al-clear" class="btn">CLEAR RUNS</button></div>`;
    ov.querySelector('#al-again').addEventListener('click', start);
    ov.querySelector('#al-clear').addEventListener('click', () => { try { localStorage.removeItem(AIMLAB_KEY); } catch (e) {} res.hidden = true; hud('Runs cleared.'); });
    hud('');
  };
  const onMove = e => {
    if (!st.locked) return;
    st.yaw += e.movementX * radPerPx(); st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch - e.movementY * radPerPx()));
  };
  const onDown = e => {
    if (e.button !== 0) return;
    if (!st.running || !st.locked || st.mode === 'tracking') return;
    const B = basis(); st.shots++;
    let hit = -1, bestA = 1e9; st.targets.forEach((t, i) => { const a = angTo(t, B); if (a <= t.r && a < bestA) { bestA = a; hit = i; } });
    if (hit >= 0) {
      const t = st.targets[hit]; st.hits++; st.times.push(performance.now() - t.born); st.flash.push({ yaw: t.yaw, pitch: t.pitch, at: performance.now() }); st.targets.splice(hit, 1);
      if (st.mode === 'flick') { if (st.hits >= 30) finish(); else spawnFlick(); }
      else if (st.hits >= 20 || (st.spawned >= 20 && !st.targets.length)) finish();
    }
  };
  const swallow = e => { if (e.type === 'mousedown') onDown(e); e.stopImmediatePropagation(); if (e.type === 'contextmenu') e.preventDefault(); };
  const keys = e => { if (e.code === 'Escape') return; e.stopImmediatePropagation(); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); };
  const lockChange = () => { st.locked = document.pointerLockElement === cv; if (!st.locked && st.running) { hud('Paused: click the screen to carry on'); } else if (st.locked) hud(''); };
  cv.addEventListener('click', () => { if (!st.locked && document.getElementById('al-res').hidden) lockCv(); });
  document.addEventListener('pointerlockchange', lockChange);
  document.addEventListener('mousemove', onMove);
  const winHandlers = [];                                                                // (everything added to the window is taken off again in close())
  const addWin = (ev, fn) => { window.addEventListener(ev, fn, true); winHandlers.push([ev, fn]); };
  ['mousedown', 'mouseup', 'contextmenu', 'wheel'].forEach(ev => addWin(ev, e => { if (window.PVP_AIMLAB) swallow(e); }));
  ['keydown', 'keyup'].forEach(ev => addWin(ev, e => { if (window.PVP_AIMLAB) keys(e); }));
  window.PVP_AIMLAB = true;
  let raf = 0;
  const draw = now => {
    raf = requestAnimationFrame(draw);
    const W = cv.width, H = cv.height, B = basis(), dt = Math.min(0.05, (now - (st.lastT || now)) / 1000); st.lastT = now;
    // the drill
    if (st.running && st.locked) {
      if (st.mode === 'moving') {
        for (const t of st.targets) t.yaw += t.vy * dt;
        st.targets = st.targets.filter(t => Math.abs(t.yaw) < 36 * D2R && now - t.born < t.life);
        if (st.spawned < 20 && st.targets.length < 2 && Math.random() < dt * 1.6) spawnMoving();
        if (st.spawned >= 20 && !st.targets.length) finish();
      } else if (st.mode === 'tracking') {
        const q = trackPos((now - st.t0) / 1000), t = st.targets[0]; t.yaw = q.yaw; t.pitch = q.pitch;
        const a = angTo(t, B); st.tTot += dt; st.errSum += a; st.errN++; if (a <= t.r) st.onT += dt;
        hud('{secs} s · {n}% on target', { secs: Math.max(0, 15 - (now - st.t0) / 1000).toFixed(1), n: Math.round(100 * st.onT / Math.max(0.001, st.tTot)) });
        if ((now - st.t0) / 1000 >= 15) finish();
      } else hud('{hits} / 30 · {n}% accuracy', { hits: st.hits, n: st.shots ? Math.round(100 * st.hits / st.shots) : 100 });
      if (st.mode === 'moving') hud('{hits} hits · {shots} shots', { hits: st.hits, shots: st.shots });
    }
    // the picture: a dark wall with reference dots every 10 degrees, so turning is visible
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#2a211c'); gr.addColorStop(1, '#14100d'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,220,190,0.3)';
    for (let yy = -90; yy <= 90; yy += 10) for (let pp = -40; pp <= 60; pp += 10) { const q = proj(dirOf(yy * D2R, pp * D2R), B); if (q && q.x > -10 && q.x < W + 10 && q.y > -10 && q.y < H + 10) g.fillRect(q.x - 1.5, q.y - 1.5, 3, 3); }
    for (const t of st.targets) {
      const q = proj(dirOf(t.yaw, t.pitch), B); if (!q) continue; const r = Math.max(5, q.f * Math.tan(t.r));
      g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fillStyle = t.track ? '#ffb347' : '#ff5a6a'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
      g.beginPath(); g.arc(q.x, q.y, r * 0.45, 0, 7); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill();
    }
    st.flash = st.flash.filter(f => now - f.at < 260);
    for (const f of st.flash) { const q = proj(dirOf(f.yaw, f.pitch), B); if (!q) continue; const k = (now - f.at) / 260; g.beginPath(); g.arc(q.x, q.y, 10 + 40 * k, 0, 7); g.strokeStyle = `rgba(125,255,176,${1 - k})`; g.lineWidth = 3; g.stroke(); }
  };
  const close = () => {
    cancelAnimationFrame(raf); window.PVP_AIMLAB = false; window.removeEventListener('resize', fit);
    document.removeEventListener('pointerlockchange', lockChange); document.removeEventListener('mousemove', onMove);
    try { document.exitPointerLock(); } catch (e) {}
    for (const [ev, fn] of winHandlers) window.removeEventListener(ev, fn, true);
    ov.remove();
  };
  ov.querySelector('#al-exit').addEventListener('click', close);
  ov.querySelector('#al-start').addEventListener('click', start);
  ov.querySelectorAll('.al-m').forEach(b => b.addEventListener('click', () => { if (!st.running) setMode(b.dataset.m); }));
  setMode('flick'); syncSens();
  window.__aimlab = { st, start, finish, basis, angTo, onDown, close, spawnMoving };
  raf = requestAnimationFrame(draw);
}
