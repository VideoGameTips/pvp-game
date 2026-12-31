// ── HUD ────────────────────────────────────────────────────────────────────
function updateAmmoHUD() {
  if (activeSlot === 'melee' || activeSlot === 'support') {
    updateWeaponHUD();
    return;
  }
  const pool = weaponAmmo[currentWeaponIdx];
  document.getElementById('ammo-count').textContent = pool.ammo;
  document.getElementById('ammo-reserve').textContent =
    currentWeapon.id==='fission_disc' ? (window.PVP_FISSION_DISC?.deployed?'IN FLIGHT':pool.ammo?'REUSABLE':'CATCHING') : currentWeapon.ammoRegen ? '↑ AUTO' : pool.reserve >= 99999 ? '/ ∞' : `/ ${pool.reserve}`;
  if (currentWeapon.endless) { document.getElementById('ammo-count').textContent = '∞'; document.getElementById('ammo-reserve').textContent = 'ENDLESS'; }
  updateAmmoHint();
}
function updateWeaponHUD() {
  updateAmmoHint();   // melee / support: nothing to warn about
  if (activeSlot === 'melee' && selectedMeleeIdx !== null && selectedMeleeIdx >= 0) {
    document.getElementById('ammo-gun').textContent = displayMeleeName(MELEE_ITEMS[selectedMeleeIdx]);
    const _shieldItem = MELEE_ITEMS[selectedMeleeIdx];
    document.getElementById('ammo-count').textContent = _shieldItem.shield ? riotShieldHp : '';
    document.getElementById('ammo-reserve').textContent = _shieldItem.shield ? 'SHIELD HP' : '';
    return;
  }
  if (activeSlot === 'support' && selectedSupportIdx !== null && selectedSupportIdx >= 0) {
    const item = SUPPORT_ITEMS[selectedSupportIdx];
    document.getElementById('ammo-gun').textContent = item.name;
    if (item.recharge) {
      const left=Math.max(0,(supportRechargeUntil[item.id] || 0)-Date.now());
      document.getElementById('ammo-count').textContent=medkitHealChannel?'HEALING':left?Math.ceil(left/1000)+'s':'READY TO USE';
      document.getElementById('ammo-reserve').textContent=left?'RECHARGING':'REUSABLE';
      return;
    }
    document.getElementById('ammo-count').textContent = adminInfiniteAmmoActive() ? 'UNLIMITED' : item.infinite && supportUses[selectedSupportIdx] > 0 ? '∞' : supportUses[selectedSupportIdx];
    document.getElementById('ammo-reserve').textContent = item.id === 'satchel'
      ? `${activeSatchels.filter(s => s.ownerId === myId).length} deployed` : 'USES';
    return;
  }
  document.getElementById('ammo-gun').textContent = displayWeaponName(currentWeapon);
}
// Damage with no known direction (lava, burning, a shield soaking a hit): a short red pulse at the
// screen edge. The ring that used to flash here sat on the crosshair, where a shooter looks for
// their OWN hits — the hitmarker lives there now (#34, #36).
function flashHitIndicator(kind = 'damage') {
  edgePulse(kind, 0.8, 370);
}
// The rim of the screen lights up and dies away: red when you are hurt, blue when something was turned aside.
function edgePulse(kind, strength, ms) {
  const el = document.getElementById('dmg-edge');
  if (!el) return;
  el.classList.toggle('guard', kind === 'guard');
  el._pulse?.cancel();
  el._pulse = el.animate([{ opacity: strength }, { opacity: strength * .8, offset: .25 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
}
// An arc around the crosshair, turned toward whoever hit you: up = in front, down = behind (#36).
const damageDirectionEntries = [];
function clearCombatFeedback() {
  clearFlashBlind();
  for(const mesh of damagedCharacterFlashes.keys())restoreDamageFlash(mesh);
  window.PVP_FIELD_UTILITIES?.clear();
  _radLocal.clear();
  for(const exposure of _radVisual.values())exposure.until=0;
  resetKillChain();
  suppressionLevel = suppressionAt = 0;
  const suppression = document.getElementById('suppression-edge');
  if (suppression) suppression.style.opacity = '0';
  for (const entry of damageDirectionEntries) entry.el.remove();
  damageDirectionEntries.length = 0;
  for (const entry of _floatNums) { entry.dead = true; entry.el.remove(); }
  _floatNums.length = 0;
  for (const id of Object.keys(_floatLast)) delete _floatLast[id];
  _fdMeta.clear(); _fdRaw.clear();
  hitmarkerPriority = 0; hitmarkerPriorityUntil = 0;
  HITMARKER_VIEW.clear(); HITMARKER_NUMBERS.clear(); clearWorldTells(); PVP_SPECKS.clear(); window.PVP_WATER?.clear(); window.PVP_MELON?.clear(); window.PVP_NEGATIVE?.clear(); window.PVP_CLAWS?.clear();
  for (const id of ['hitmarker','dmg-edge']) {
    const el = document.getElementById(id);
    if (el) { clearTimeout(el._t); el.style.opacity = '0'; }
  }
}

// ═══ ✨ FEEL PASS 2: kill pulse, low-health cracks, grenade preview, pickup glow, match intro card, victory confetti, final-kill freeze ═══
// (Everything here makes its own elements and its own CSS: nothing to add to index.html. Damage direction already existed: showDamageDirection.)
let _feel2Css = false;
function feel2Css() {
  if (_feel2Css) return; _feel2Css = true;
  const s = document.createElement('style');
  s.textContent = `
  .k-ring { position: fixed; left: 50%; top: 50%; width: 30px; height: 30px; margin: -15px 0 0 -15px; border-radius: 50%; border: 2px solid rgba(255,90,70,.95);
    box-shadow: 0 0 10px rgba(255,60,40,.7), inset 0 0 8px rgba(255,60,40,.5); pointer-events: none; z-index: 80; }
  .hp-cracks { position: fixed; width: 44vmin; height: 44vmin; pointer-events: none; z-index: 79; opacity: 0; transition: opacity .5s; background-size: 100% 100%;
    -webkit-mask: radial-gradient(circle at var(--from), #000 30%, transparent 92%); mask: radial-gradient(circle at var(--from), #000 30%, transparent 92%); }
  .hp-cracks.on { opacity: .85; }
  .intro-card { position: fixed; left: 50%; top: 62px; z-index: 81; transform: translateX(-50%); box-sizing: border-box; width: min(560px, calc(100vw - 24px)); padding: 12px 18px 14px; border: 1px solid var(--h-line); border-radius: var(--w-R); background: var(--h-bg); color: #fff; font: var(--w-font); text-align: center; pointer-events: none; }
  .intro-mode { color: var(--w-gold); font-weight: 700; } .intro-map { margin: 0 0 6px; font-size: clamp(24px, 5vw, 34px); line-height: 1.2; font-weight: 800; }
  .intro-aim { margin: 0 0 8px; font-size: 17px; font-weight: 700; } .intro-teams { display: flex; justify-content: center; gap: 14px; font-size: 14px; } .intro-side { flex: 1; min-width: 0; } .intro-side b { display: block; }
  .intro-side.me b { color: var(--w-good); } .intro-side.them b { color: var(--w-bad); } .intro-vs { align-self: center; font-size: 17px; font-weight: 800; }
  body:has(.intro-card) :is(#msg-feed, #match-announce, #frontline-hud) { visibility: hidden; }      /* they say the same, on the same place */
  body.touch-ui:has(.intro-card) #weapon-selector { visibility: hidden; }
  body.touch-ui .intro-card { top: 96px; } @media (orientation: landscape) { body.touch-ui .intro-card { top: 44px; padding: 5px 14px 7px; } body.touch-ui .intro-map { display: inline; font-size: 20px; } body.touch-ui .intro-mode { display: inline; margin-right: 10px; } }
  .ff-bar { position: fixed; left: 0; width: 100%; background: #000; z-index: 120; pointer-events: none; height: 0; }
  .ff-cap { position: fixed; left: 0; width: 100%; bottom: 17%; z-index: 121; pointer-events: none; text-align: center; color: #fff; font-family: var(--w-face); }
  .ff-cap .a { font-size: 16px; font-weight: 700; color: #ffb3a8; text-shadow: 0 1px 4px #000; } .ff-cap .b { font-size: clamp(20px, 4vw, 34px); font-weight: 900; text-shadow: 0 2px 14px #000; }
  .ff-vig { position: fixed; inset: 0; z-index: 119; pointer-events: none; background: radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.75) 100%); opacity: 0; }
  `;
  document.head.appendChild(s);
}

// 2. Kill confirmation pulse: the crosshair swells, and a red ring leaves it
function feelKillPulse() {
  try {
    feel2Css();
    const ch = document.getElementById('crosshair');
    if (ch && ch.animate) ch.animate([{ scale: 1 }, { scale: 1.7, offset: 0.25 }, { scale: 1 }], { duration: 280, easing: 'ease-out' });
    const ring = document.createElement('div'); ring.className = 'k-ring'; document.body.appendChild(ring);
    const a = ring.animate([{ transform: 'scale(.7)', opacity: 1 }, { transform: 'scale(2.8)', opacity: 0 }], { duration: 420, easing: 'cubic-bezier(.1,.7,.3,1)' });
    a.onfinish = () => ring.remove(); setTimeout(() => ring.remove(), 700);
  } catch (e) {}
}

// 7. Low health: the glass breaks from the corners. Under 30% two of them, under 15% all four. Drawn once.
let _hpCracks = null;
function crackedCorner(seed, right, bottom) {
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, path = points => 'M' + points.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  const rays = Array.from({ length: 9 }, (_, i) => {                       // splinters that run out from the corner …
    const turn = (3 + i * 10.5 + rnd() * 6) * Math.PI / 180;
    return [9, 20, 34, 51, 72, 96].slice(0, 3 + Math.floor(rnd() * 4)).map(r => { const a = turn + (rnd() - .5) * .12, d = r * (.88 + rnd() * .24); return [d * Math.cos(a), d * Math.sin(a)]; });
  });
  let lines = '', panes = '';
  rays.forEach((ray, i) => {
    lines += path([[0, 0], ...ray]);
    for (let k = 0; k < Math.min(ray.length, rays[i + 1]?.length || 0); k++) {      // … and cracks across, from one to the next
      if (rnd() < .6) lines += path([ray[k], rays[i + 1][k]]);
      if (k && rnd() < .45) panes += path([ray[k - 1], ray[k], rays[i + 1][k], rays[i + 1][k - 1]]) + 'Z';
    }
  });
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><g transform='translate(${right ? 100 : 0} ${bottom ? 100 : 0}) scale(${right ? -1 : 1} ${bottom ? -1 : 1})' fill='none' stroke-linejoin='round'><path d='${panes}' fill='white' opacity='.13'/><path d='${lines}' stroke='black' stroke-width='.9' opacity='.28'/><path d='${lines}' stroke='white' stroke-width='.38' opacity='.8'/></g></svg>`;
  const el = document.createElement('div'), x = right ? 'right' : 'left', y = bottom ? 'bottom' : 'top';
  el.className = 'hp-cracks'; el.style.cssText = `${x}: 0; ${y}: 0; --from: ${x} ${y}; background-image: url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  document.body.append(el);
  return el;
}
function feelHpCracks(hp, maxHp) {
  feel2Css();
  const left = maxHp > 0 && hp > 0 && !inLobby ? hp / maxHp : 1;
  if (!_hpCracks && left > .3) return;
  _hpCracks ||= [crackedCorner(7321, false, false), crackedCorner(90211, true, true), crackedCorner(4412, true, false), crackedCorner(55173, false, true)];
  _hpCracks.forEach((el, i) => el.classList.toggle('on', left <= (i < 2 ? .3 : .15)));
}

// 4. Grenade trajectory preview: a dotted arc, drawn with the grenade's own physics, while you hold a frag (the cook)
let _gpv = null;
function _gpvBuild() {
  const N = 90, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 11, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(c);
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffd070, size: 0.11, map: tex, transparent: true, opacity: 0.9, depthWrite: false, alphaTest: 0.2 }));
  pts.frustumCulled = false; pts.renderOrder = 998;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.30, 24), new THREE.MeshBasicMaterial({ color: 0xff6a3a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  ring.renderOrder = 998;
  const group = new THREE.Group(); group.add(pts); group.add(ring); scene.add(group);
  return { group, pts, ring, N, tmp: new THREE.Vector3() };
}
function updateGrenadePreview() {
  const on = fragCook && gameStarted && !isDead && !countdownActive && !match?.over && !inLobby;
  if (!on) { if (_gpv) _gpv.group.visible = false; return; }
  if (!_gpv) _gpv = _gpvBuild();
  if (!_gpv.group.parent) scene.add(_gpv.group);
  const origin = new THREE.Vector3(); camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0.12, -0.18, -0.30).applyQuaternion(camera.quaternion));
  const dir = new THREE.Vector3(0, 0.18, -1).applyQuaternion(camera.quaternion).normalize();
  const g = { mesh: { position: origin.clone() }, velX: dir.x * 20, velY: dir.y * 20, velZ: dir.z * 20, bounceCount: 0 };
  const left = Math.max(0.2, Math.min(3, (fragCook.explodeAt - Date.now()) / 1000)), step = 1 / 30, arr = _gpv.pts.geometry.attributes.position.array;
  let n = 0, t = 0, last = origin.clone();
  while (t < left && n < _gpv.N) {
    g.velY -= GRENADE_GRAVITY * step; const hit = moveGrenadeWithCollision(g, step); t += step;
    if (t > 0.1) { arr[n * 3] = g.mesh.position.x; arr[n * 3 + 1] = g.mesh.position.y; arr[n * 3 + 2] = g.mesh.position.z; n++; }
    last.copy(g.mesh.position); if (hit) break;
  }
  for (let i = n; i < _gpv.N; i++) { arr[i * 3] = last.x; arr[i * 3 + 1] = last.y - 1000; arr[i * 3 + 2] = last.z; }     // (the unused dots, parked far below)
  _gpv.pts.geometry.attributes.position.needsUpdate = true; _gpv.pts.geometry.setDrawRange(0, _gpv.N);
  _gpv.ring.position.copy(last).add(new THREE.Vector3(0, 0.03, 0)); _gpv.ring.rotation.x = -Math.PI / 2;
  const pulse = 1 + 0.12 * Math.sin(performance.now() / 110); _gpv.ring.scale.setScalar(pulse);
  _gpv.group.visible = true;
}

// 5. Dropped weapons glow in their rarity colour: an outline shell that breathes and a ring on the floor
function feelPickupGlow(group, box, color) {
  try {
    const c = new THREE.Color(color);
    const shell = new THREE.Mesh(box.geometry, new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    shell.scale.setScalar(1.38); box.add(shell);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; group.add(ring);
    return { shell, ring };
  } catch (e) { return null; }
}
function feelPickupGlowTick(gl, t, i) {
  if (!gl) return;
  const k = 0.5 + 0.5 * Math.sin(t * 3.2 + i);
  gl.shell.material.opacity = 0.28 + 0.3 * k;
  gl.ring.material.opacity = 0.25 + 0.35 * (1 - k); gl.ring.scale.setScalar(1 + 0.25 * k);
}

// 8. Match intro card: the map, the mode, who is on whose side, before the countdown ends
function showMatchIntroCard() {
  try {
    if (!match || !['elim', 'race', 'ffa', 'br', 'frontlines', 'dday'].includes(match.type) || (match.round || 1) > 1) return;
    feel2Css();
    setTimeout(() => {
      if (!match || match.over) return;
      const mine = [], theirs = [], all = [];
      for (const [id, p] of Object.entries(players)) {
        if (!p || p.isDummy || !p.name) continue;
        all.push(p.name);
        if (id === myId) continue;
        (localEntityTeam(id) === localEntityTeam(myId) ? mine : theirs).push(p.name);
      }
      const list = a => a.length ? a.slice(0, 5).join(' · ') + (a.length > 5 ? ` · +${a.length - 5}` : '') : '—';
      const modeId = currentModeId(), mode = match.cfg?.quick ? window.PVP_EASY.label(match.cfg) : match.cfg?.label || (modeId ? modeCardLabel(modeId) : String(match.type).toUpperCase());
      const el = document.createElement('div'); el.className = 'intro-card';
      const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const teams = match.type === 'ffa' || (match.type === 'br' && !match.cfg?.squad)
        ? `<div class="intro-side me"><b>FREE FOR ALL</b>${esc(all.length)} fighters · every one for themselves</div>`
        : `<div class="intro-side me"><b>YOUR TEAM</b><span data-no-i18n>${esc(I18N.t('You') + (mine.length ? ' · ' + list(mine) : ''))}</span></div>${theirs.length ? `<div class="intro-vs">VS</div><div class="intro-side them"><b>ENEMY</b><span data-no-i18n>${esc(list(theirs))}</span></div>` : ''}`;
      const aim = ['br', 'frontlines', 'dday'].includes(match.type) || match.cfg?.forcedMap ? `<p class="intro-aim">${esc(PVP_SETS.modes[modeId]?.[1] || '')}</p>` : '';      // (what it is about, where it is not simply one team against another)
      const map = match.cfg?.forcedMap ? mode : mapCardLabel(activeMapName);      // (a mode with a hall of its own: one name is enough)
      el.innerHTML = `${map.toUpperCase() === mode.toUpperCase() ? '' : `<div class="intro-mode">${esc(mode)}</div>`}<div class="intro-map">${esc(map)}</div>${aim}<div class="intro-teams">${teams}</div>`;
      document.body.appendChild(el);
      const a = el.animate([{ opacity: 0, transform: 'translate(-50%,-24px)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: 0.12 }, { opacity: 1, transform: 'translate(-50%,0)', offset: 0.82 }, { opacity: 0, transform: 'translate(-50%,-10px)' }], { duration: 3400, easing: 'ease-out' });
      a.onfinish = () => el.remove(); setTimeout(() => el.remove(), 4200);
    }, 200);
  } catch (e) {}
}

// 6. Victory confetti: small paper bursts round the winning side's names (the title, and the MVP panel when there is one)
function feelVictoryConfetti(won) {
  try {
    if (!won) return;
    const screen = document.getElementById('match-over-screen'); if (!screen || screen.style.display === 'none') return;
    const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:111;pointer-events:none;';
    cv.width = innerWidth; cv.height = innerHeight; document.body.appendChild(cv);
    const g = cv.getContext('2d'), cols = ['#ffd866', '#ff6a8a', '#6fc3ff', '#7affb0', '#ffffff', '#c58aff'], parts = [];
    const spots = [];
    for (const sel of ['#match-over-title', '[id*="mvp"]', '#match-over-sub']) { const e = screen.querySelector(sel); if (e) { const r = e.getBoundingClientRect(); if (r.width > 0) spots.push([r.left + r.width / 2, r.top + r.height / 2, r.width]); } }
    if (!spots.length) spots.push([innerWidth / 2, innerHeight * 0.25, 300]);
    const burst = (x, y, w, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 360;
      parts.push({ x: x + (Math.random() - .5) * w * 0.5, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, r: Math.random() * 6.28, vr: (Math.random() - .5) * 14, w: 4 + Math.random() * 5, h: 2 + Math.random() * 4, c: cols[i % cols.length], life: 1.6 + Math.random() * 1.3 }); } };
    spots.forEach((s, i) => setTimeout(() => burst(s[0], s[1], s[2], 46), i * 160));
    setTimeout(() => spots.forEach(s => burst(s[0], s[1], s[2], 26)), 900);
    let last = performance.now(), stop = last + 4500;
    const tick = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; g.clearRect(0, 0, cv.width, cv.height);
      for (const p of parts) { p.vy += 620 * dt; p.vx *= 1 - 0.9 * dt; p.vy *= 1 - 0.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= dt;
        if (p.life <= 0) continue; g.save(); g.globalAlpha = Math.min(1, p.life * 1.5); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.abs(Math.sin(p.r * 1.7)) * 0.8 + 0.2); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
      if (now < stop || parts.some(p => p.life > 0)) requestAnimationFrame(tick); else cv.remove();
    };
    requestAnimationFrame(tick); setTimeout(() => cv.remove(), 9000);
  } catch (e) {}
}

// 10. Final-kill freeze-frame: the picture stops for a beat on the elimination that ended the match, with bars and the names. (Not a replay: just a held frame.)
let _feelLastKill = null, _feelFreezeUntil = 0, _feelFreezeDrawn = false;
function feelNoteKill(targetId, killerId) {
  const nm = id => id ? (players[id]?.name || resolveBot(id)?.name || null) : null;
  _feelLastKill = { t: performance.now(), targetId, killerId, tn: nm(targetId), kn: nm(killerId) };
}
function feelFinalFreeze() {                         // returns how long the picture is held (ms), 0 for no freeze
  try {
    const k = _feelLastKill;
    if (!k || !match || match.forfeit || !['elim', 'race', 'ffa', 'br', 'frontlines', 'dday'].includes(match.type)) return 0;
    if (performance.now() - k.t > 900 || !k.killerId || k.killerId === k.targetId || !k.tn) return 0;
    _feelLastKill = null; feel2Css();
    const MS = 1250; _feelFreezeUntil = performance.now() + MS; _feelFreezeDrawn = false;
    const mk = (cls, extra) => { const e = document.createElement('div'); e.className = cls; if (extra) e.style.cssText = extra; document.body.appendChild(e); return e; };
    document.body.classList.add('replaying');      // the lists are away while it is held (match.css)
    const top = mk('ff-bar', 'top:0'), bot = mk('ff-bar', 'bottom:0'), vig = mk('ff-vig');
    const cap = mk('ff-cap'); cap.innerHTML = `<div class="a">FINAL ELIMINATION</div><div class="b"></div>`; cap.lastChild.textContent = `${k.kn || 'Someone'}  ▸  ${k.tn}`;
    const opts = { duration: MS, fill: 'forwards' };
    top.animate([{ height: '0' }, { height: '11vh' }], { duration: 260, fill: 'forwards', easing: 'ease-out' }); bot.animate([{ height: '0' }, { height: '11vh' }], { duration: 260, fill: 'forwards', easing: 'ease-out' });
    vig.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
    cap.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none', offset: 0.22 }, { opacity: 1 }], opts);
    let zoom = null; try { zoom = renderer.domElement.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: MS, easing: 'ease-out', fill: 'forwards' }); } catch (e) {}
    try { playSoundEvent('replay_thump', { volume: 0.9, minGap: 0 }); } catch (e) {}
    setTimeout(() => { document.body.classList.remove('replaying'); for (const e of [top, bot, vig, cap]) e.remove(); try { zoom && zoom.cancel(); } catch (e) {} _feelFreezeUntil = 0; }, MS);
    return MS;
  } catch (e) { _feelFreezeUntil = 0; return 0; }
}

// 3. Rank promotion: a new rank's emblem assembles out of eight shards that fly in from every side, flashes, and names itself.
// (Listens to the same rankUpdate the ranked panel does: ranked.js is not touched.)
function feelRankPromotion(u) {
  try {
    const R = window.PVP_RANK, badge = window.PVP_RANKED && window.PVP_RANKED.badge;
    if (!u || !u.after || u.before == null || !(u.delta > 0) || !R || !badge) return;
    const after = R.tierOf(u.after.points), beforeRank = Number.isFinite(u.before.rank) ? u.before.rank : R.tierOf(u.before.points || 0).rank;
    if (!(after.rank > beforeRank)) return;
    feel2Css();
    const old = document.getElementById('rank-promo'); if (old) old.remove();
    const root = document.createElement('div'); root.id = 'rank-promo';
    root.style.cssText = 'position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:radial-gradient(ellipse at center,rgba(12,14,24,.985),rgba(0,0,0,.995));color:#fff;font-family:var(--w-face);cursor:pointer;';
    const stage = document.createElement('div'); stage.style.cssText = 'position:relative;width:min(240px,60vw);height:min(240px,60vw);';
    root.appendChild(stage);
    const SIZE = 240, N = 8, shards = [];
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2 - Math.PI / 2, a1 = (i + 1) / N * Math.PI * 2 - Math.PI / 2, P = a => `${(50 + 80 * Math.cos(a)).toFixed(1)}% ${(50 + 80 * Math.sin(a)).toFixed(1)}%`;
      const w = document.createElement('div'); w.style.cssText = `position:absolute;inset:0;clip-path:polygon(50% 50%, ${P(a0)}, ${P((a0 + a1) / 2)}, ${P(a1)});will-change:transform,opacity;opacity:0;`;
      const c = badge(after.rank, SIZE); c.style.cssText = 'width:100%;height:100%;display:block;filter:drop-shadow(0 0 14px rgba(255,255,255,.25));'; w.appendChild(c); stage.appendChild(w); shards.push([w, (a0 + a1) / 2]);
    }
    const ring = document.createElement('div'); ring.style.cssText = 'position:absolute;inset:-6%;border-radius:50%;border:3px solid #fff;opacity:0;';
    stage.appendChild(ring);
    const head = document.createElement('div'); head.style.cssText = 'font-size:14px;letter-spacing:10px;color:#ffd866;opacity:0;'; head.textContent = 'RANK UP';
    const name = document.createElement('div'); name.style.cssText = 'font-size:clamp(26px,7vw,46px);font-weight:900;letter-spacing:6px;opacity:0;text-shadow:0 0 28px currentColor;'; name.textContent = String(after.name || '').toUpperCase();
    const sub = document.createElement('div'); sub.style.cssText = 'font-size:12px;letter-spacing:3px;color:#aaa;opacity:0;'; sub.textContent = 'click to continue';
    root.append(head, name, sub); document.body.appendChild(root);
    shards.forEach(([w, ang], i) => {                                    // each shard comes in from far away along its own angle, turning, and clicks into place
      const d = 520 + (i % 3) * 120, dx = Math.cos(ang) * d, dy = Math.sin(ang) * d, rot = (i % 2 ? 1 : -1) * (60 + i * 17);
      w.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${rot}deg) scale(.4)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none', opacity: 1 }],
        { duration: 760, delay: 250 + i * 110, easing: 'cubic-bezier(.2,.9,.25,1.15)', fill: 'forwards' });
      setTimeout(() => { try { playSoundEvent('hitmarker', { volume: 0.5, minGap: 0, tier: i % 2 ? 'orange' : 'blue' }); } catch (e) {} }, 250 + i * 110 + 650);
    });
    const done = 250 + N * 110 + 800;
    ring.animate([{ transform: 'scale(.6)', opacity: 0.95 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 800, delay: done, easing: 'ease-out', fill: 'forwards' });
    stage.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.4)', offset: 0.3 }, { filter: 'brightness(1)' }], { duration: 700, delay: done });
    for (const [el, delay] of [[head, done + 150], [name, done + 330], [sub, done + 1200]]) el.animate([{ opacity: 0, transform: 'translateY(10px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay, fill: 'forwards', easing: 'ease-out' });
    setTimeout(() => { try { playSoundEvent('hm_kill', { volume: 1, minGap: 0, pitch: 1.2 }); } catch (e) {} }, done);
    const close = () => { root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => root.remove(); setTimeout(() => root.remove(), 600); };
    root.addEventListener('click', close); setTimeout(close, done + 4200);
  } catch (e) {}
}
try { if (typeof socket !== 'undefined' && socket && socket.on) socket.on('rankUpdate', u => feelRankPromotion(u)); } catch (e) {}
function showDamageDirection(fromId) {
  const layer = document.getElementById('dmg-dir');
  const src = players[fromId] || gameBots.find(b => b.id === fromId);
  if (!layer || !src || !Number.isFinite(src.x) || !Number.isFinite(src.z)) { flashHitIndicator(); return; }
  let entry = damageDirectionEntries.find(x => x.id === fromId);
  if (!entry) {
    if (damageDirectionEntries.length >= 4) damageDirectionEntries.shift().el.remove();
    const el = document.createElement('div'); el.className = 'dmg-arc'; layer.appendChild(el);
    entry = { id: fromId, el }; damageDirectionEntries.push(entry);
  }
  // Remember the shot origin, not a live enemy position: this is feedback,
  // never a tracker for someone moving behind cover.
  entry.x = src.x; entry.z = src.z; entry.at = performance.now();
  updateDamageDirections(entry.at);
}
function updateDamageDirections(now = performance.now()) {
  if (!gameStarted || isDead) {
    for (const entry of damageDirectionEntries) entry.el.remove();
    damageDirectionEntries.length = 0; return;
  }
  for (let i=damageDirectionEntries.length-1;i>=0;i--) {
    const entry = damageDirectionEntries[i], age = now-entry.at;
    if (age >= 1050) { entry.el.remove(); damageDirectionEntries.splice(i,1); continue; }
    const yaw = Math.atan2(camera.position.x-entry.x,camera.position.z-entry.z)-euler.y;
    const rel = Math.atan2(Math.sin(yaw),Math.cos(yaw));
    entry.el.style.transform = `rotate(${(-rel*180/Math.PI).toFixed(1)}deg)`;
    entry.el.style.opacity = String(age < 400 ? 1 : Math.max(0,1-(age-400)/650));
  }
}
function updateHealthHUD(hp) {
  // The bar is a share of THIS mode's health: the Towers are 100 HP, and a full bar there read as a third.
  const maxHp = matchMaxHp();
  document.getElementById('health-fill').style.width = `${Math.min(100, hp / maxHp * 100).toFixed(1)}%`;
  document.getElementById('health-num').textContent = hp;
  // Under 30%: the edges stay red until you heal, respawn or die (#36).
  const low = document.getElementById('low-hp');
  if (low) low.classList.toggle('on', hp > 0 && hp <= maxHp * 0.3 && !inLobby);
  feelHpCracks(hp, maxHp);                                   // glass cracks at the edges: a few under 30%, many under 15%
}

// ── Spectator mode (watch teammates after dying) ────────────────────────────
function getLiveAllies() {
  const allies=gameBots.filter(b=>b.team==='ally'&&!b.dead);
  const ids=new Set(gameBots.map(b=>b.id));
  for(const [id,mesh] of Object.entries(remoteMeshes)){
    if(id===myId||ids.has(id)||!mesh.visible||players[id]?.dead||localEntityTeam(id)!==localEntityTeam(myId))continue;
    allies.push({id,x:mesh.position.x,y:mesh.position.y,z:mesh.position.z,rotY:mesh.rotation.y});
  }
  return allies.length || match?.type !== 'br' ? allies : gameBots.filter(b => !b.dead);      // (King of the Hill: nobody is on your side, so whoever still stands)
}
const outOfLives = () => match?.type === 'br' && !(match.lives[myId] > 0);
function watchEliminationRound() {
  if(!isDead||!match||match.over||!modeRules().back?.()?.nextRound)return;
  document.getElementById('waiting-screen').style.display='none';
  spectatorDeathAt ??= performance.now();
  if(!match.roundActive || performance.now()-spectatorDeathAt<3000)return;
  enterSpectator();releasePointer();
}
function enterSpectator() {
  if (window.PVP_RAGDOLL?.controlling) return;
  spectatorState ||= { idx: 0, lastSwitch: 0 };
  hideHeldModels(); hideDeathCard();      // (the bar below says the same from now on)
  if (outOfLives() || match?.cfg.squad) releasePointer();          // for its buttons
  showSpectatorHUD();
  updateSpectatorHUD();
}
function exitSpectator() {
  spectatorDeathAt = null;
  if (!spectatorState) return;
  spectatorState = null;
  const hud = document.getElementById('spectator-hud');
  if (hud) hud.style.display = 'none';
}
// Who is watched stays watched, whoever else falls or comes back: their place in the list, or whoever stands there now
function watchedAlly(allies) {
  const S = spectatorState, at = allies.findIndex(a => a.id === S.id);
  if (at >= 0) return S.idx = at;
  S.idx %= allies.length; S.id = allies[S.idx].id;
  return S.idx;
}
function spectatorCycle(dir) {
  if (!spectatorState) return;
  const allies = getLiveAllies();
  if (allies.length === 0) return;
  spectatorState.idx = ((watchedAlly(allies) + dir) % allies.length + allies.length) % allies.length;
  spectatorState.id = allies[spectatorState.idx].id;
  spectatorState.lastSwitch = performance.now();
  updateSpectatorHUD();
}
function updateSpectatorCamera(dt) {
  if (!isDead) { exitSpectator(); return; }
  if (!spectatorState) watchEliminationRound();
  if (!spectatorState && outOfLives() && !match.over && !_pendingDeathJobs.size && !KILLCAM.active && !KILLER_VIEW.active) enterSpectator();      // (your body may have rolled down a hill until now)
  if (window.PVP_RAGDOLL?.controlling) return;
  if (!spectatorState) return;
  const allies = getLiveAllies();
  if (allies.length === 0) return;
  const ally = allies[watchedAlly(allies)];
  // Over their shoulder; through their eyes only where there is no room behind them.
  const { eye, yaw, room, at } = behindThem(ally.id, ally.x, (ally.y || 0) + 1.65, ally.z), near = room < .9, goal = near ? eye : at, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(near ? players[ally.id]?.rotX || 0 : -.12, yaw, 0, 'YXZ')), soft = camera.position.distanceTo(goal) < 6 ? Math.min(1, dt * 9) : 1;
  camera.position.lerp(goal, soft); camera.quaternion.slerp(turn, soft);
}
function showSpectatorHUD() {
  let hud = document.getElementById('spectator-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'spectator-hud';
    hud.innerHTML='<span id="spectator-info"></span>';
    document.body.appendChild(hud);
  }
  hud.style.display = 'block';
  const loadout=document.getElementById('change-loadout-btn');
  if(loadout)loadout.style.display=match?.type==='elim'?'':'none';
}
function updateSpectatorHUD() {
  const hud = document.getElementById('spectator-hud');
  if (!hud || !spectatorState) return;
  const allies = getLiveAllies();
  const info=document.getElementById('spectator-info');
  const out = outOfLives(), say = text => { if (info && info._says !== text) info.textContent = info._says = text; };
  for (const id of ['spectator-again', 'spectator-leave']) document.getElementById(id).hidden = !out;
  if (allies.length === 0) { say(out ? 'You are out' : 'Waiting for next round'); return; }
  const ally = allies[watchedAlly(allies)];
  const name = players[ally.id]?.name || 'Ally', wait = modeRules().back?.()?.say?.();
  say(wait ? `${wait} · Watching ${name}` : out ? `You are out · ${Object.values(match.lives).filter(n => n > 0).length} still in it · Watching ${name}` : `Watching ${name} · ${spectatorState.idx+1}/${allies.length}`);
}

// Client-side bot damage to player (applies immediately; server also processes for auth)
const CLIENT_WEAPON_DAMAGE = Object.fromEntries([
  ['flamethrower_burn',3],
  ...WEAPONS.map(w => [w.id, w.damage]),
  ...MELEE_ITEMS.map(m => [m.id, m.damage]),      // (what is an item is not named again below: the item's own number is the server's too)
  ['ak20_skin_twin', 20], ['ak20_skin_tracking', 25], ['ak20_skin_swarm', 17],
  ['pistol_skin_darker', 21], ['pistol_skin_bluish', 20], ['revolver_skin_rusty', 57],
  ['ak20_skin_cardboard', 29], ['ak20_skin_midnight', 31], ['sg8_skin_duck_tape', 17],
  ['sg8_skin_confetti', 16], ['srx_skin_taped_laser', 92], ['paintball_skin_moldy', 39],
  ['flamethrower_skin_water', 9], ['crossbow_skin_noodle', 76], ['minigun_skin_arcade', 7],
  ['rpg_skin_soda', 118],
  ['spear_throw', 85], ['pickle', 22], ['shield_charge', 60], ['bat_crowd_clear', 100], ['fists_uppercut', 50], ['zombie_claw', 30], ['sledge_hop', 20], ['sledge_spin', 40], ['fists_cross', 35], ['axe_upper', 45], ['axe_airwhirl', 50], ['axe_chop', 70], ['sabre_slash', 40], ['sabre_rise', 55], ['bat_swing', 32], ['bat_back', 38], ['bat_homerun', 70], ['pan_clang', 22], ['pan_dong', 50], ['shield_bash', 25], ['spear_thrust', 40], ['spear_sweep', 38], ['spear_skewer', 65],
  // Opera/Doomsday map hazards — without these, applyBotDamageToPlayer's own
  // ||25 fallback silently underdealt them too (#51).
  ['chandelier', 200], ['debris', 120], ['lightning_strike', 70],
  ['knife_instakill', 999],
  // New ability-shot weapon ids
  ['m1_garand_ab', 150], ['plasma_storm', 35], ['arc_overload', 70],
  ['singularity', 90], ['rotten_potato', 40], ['sticker_bomb', 35],
  ['chain_pull', 60], ['airburst', 95], ['toxin_dart', 30], ['blind_flash', 0],
  ['gatecrasher_slug', 40], ['gatecrasher_beam', 40],
  ['cyroclasm_laser', 10], ['storm_bloom_ball', 100], ['storm_bloom_aura', 10],
  ['hellfire_burn',7],['hellfire_pool',10],
  ['switchblade_charged', 100],
  ['lancer_blade', 50],   // ⚔️ Lancer bayonet-charge hit (main shot uses the WEAPONS 'lancer' damage)
  ['flare_burn', 5],
  ['molotov_burn', 10], ['molotov_fire', 5],  // 🔥 inside-the-flames tick / lingering on-fire DOT
  ['rpg_splash', 70], ['bazooka_splash', 85], ['gravity_cannon_splash', 20], ['gravity_cannon_c1', 7], ['javelin_launcher_splash', 70], // rocket area splash
  ['grenade_launcher_splash', 75], ['gravity_launcher_splash', 45], ['potato_cannon_splash', 36], ['mortar_rifle_splash', 72], ['firework_launcher_splash', 30], ['shockwave_launcher_splash', 29], ['storm_cannon_splash', 42], ['pinball_launcher_splash', 36], ['nebula_mortar_splash', 66],  // 💣 launcher area splash (60% of the direct hit)
  // 3rd-batch primaries + abilities
  ['coilgun_ab', 220], ['needle_storm', 16], ['vent_burst', 30], ['dragon_breath', 4],
  // 3rd-batch secondaries
  ['emp_burst', 25],
  // 3rd-batch melees
  ['combat_axe_throw', 120],
  // 3rd-batch supports
  ['hunter_drone', 100], ['emp_grenade', 25], ['sticky_charge', 120], ['satchel', 140],
  // 😈 P2W batch
  ['orbital_strike', 250], ['guardian_drone', 14], ['nano_shield', 0], ['tesla_coil', 16],
  ['acid_pool', 8], ['bee_sting', 5],   // 🧪 acid tick / 🐝 bee sting
  ['thunderstorm', 60],
  // Lazy weapons batch
  ['boss_minigun', 11], ['boss_missile', 55], ['boss_mortar', 70], ['boss_laser', 16], ['boss_orb', 24], ['boss_shock', 45], ['boss_acid', 12], ['boss_uzi', 8], ['boss_rail', 65], ['air_grenade', 15], ['land_mine', 298], ['frost_freeze', 9999],
  // 🔬 Tech / Physics batch
  ['hyper_disc', 80],
  // Map hazards
  ['lava', 4],
  ['acid', 6],
  ['explosive_barrel', 100],
  // The classic
  // 👑 BR vehicle guns
  ['jeep_gun', 22],
  // 🪖 ADMIN weapons + ability shots
  ['barrett_ab', 600],
  ['desert_eagle_ab', 195], ['ppk_ab', 135],
  ['tomahawk_throw', 180],
  ['c4', 200], ['claymore', 250], ['stun_grenade', 10], ['thermite', 8],
  ['predator_uav', 0], ['care_package', 0], ['tac_nuke', 500], ['antimatter_bomb', 999], ['mega_nuke', 999],
  // New melees
]);
// A bot's hit on the local player. The server subtracts HP on botHitMe knowing nothing of the spawn
// shield, a riot shield, a parry, Lobby 13 or the range, so it only hears of hits that land here —
// it used to hear of every one, and killed shielded players showing full health (#22).
// share: of a blast, how much of it (1: I stand at its heart)
function botHitsMe(botId, weaponId, head, wallPenetrated = false, reflectedDamage, share = 1) {
  if (modeRules().wards?.()) return;      // (it does nothing: neither side counts it)
  _botHitHead = !!head;
  const damage = Math.round(getClientWeaponDamage(weaponId) * (head ? headshotMultFor(weaponId) : 1) * (wallPenetrated && gatecrasherPiercesWalls(weaponId) ? .5 : 1) * share);
  _botHitTold = true;
  const landed = applyBotDamageToPlayer(weaponId, botId, reflectedDamage??damage, Number.isFinite(reflectedDamage));
  _botHitHead = _botHitTold = false;
  if (landed) socket.emit('botHitMe', { botId, weapon: weaponId, headshot: !!head, wallPenetrated, reflectedDamage, share: share < 1 ? share * (modeRules().softer?.() || 1) : modeRules().softer?.() });
}
// A death played out here — a bot's bullet, a hazard — told to the server when other real
// players are in the match (#48): its own sums can still say we're alive, and then nobody
// else ever hears of it (the host's round would never end).
let _localDeathAt = 0;
function tellServerIDied(killerId, meta = {}) {
  _localDeathAt = performance.now();      // (against bots too: the server's word for the same death used to come after ours, without a name on it)
  // (King of the Hill against bots too: left out, the server's copy of your health drained on from life to life, and then it
  // "killed" you while you were up)
  if (!mpMatch() && !(match?.type === 'br' && !match.cfg.squad)) return;
  socket.emit('iDied', {
    killerId: killerId || null,
    weapon: meta.weapon || null,
    cause: meta.cause || null,
    tags: cleanKillfeedTags(meta.tags),
    headshot: !!meta.headshot,
  });
}
function killLocalOutOfBounds(killerId = null) {
  if (isDead || match?.type === 'range' || adminMapBuilderOpen) return false;
  const meta = killerId
    ? { weapon: 'air_blaster', cause: 'ringout', tags: ['RING OUT'] }
    : { cause: 'fall', tags: ['FELL'] };
  noteKillInfo(myId, killerId || myId, meta.weapon || null, false, meta);
  const me = players[myId];
  if (me) { me.hp = 0; me.dead = true; }
  updateHealthHUD(0);
  isDead = true;
  lowerSights(); targetFOV = baseFOV(); shooting = false; cancelReload();
  abilityBuff = null; meleeAbilityBuff = null; pendingFanFire = null;
  tellServerIDied(killerId, meta);
  playSoundEvent('air_launch', { volume: 1.0, minGap: 80 });
  const scope = document.getElementById('scope-overlay');
  if (scope) scope.style.display = 'none';
  onEntityDied(myId, killerId || null);
  afterMyDeath(killerId, 'air_blaster');
  return true;
}
// A bot killed by the map itself (lightning, lasers, lava, falling debris): same
// bookkeeping as any other death — feed line, body, round count, respawn.
function killBotByHazard(bot, hazardId) {
  if (!bot || bot.dead) return false;
  noteKillInfo(bot.id, null, null, false, { cause: 'hazard', label: KILLFEED_HAZARDS[hazardId] || 'died' });
  bot.dead = true; bot.hp = 0;
  if (players[bot.id]) { players[bot.id].hp = 0; players[bot.id].dead = true; }
  dropBody(bot.id);
  onEntityDied(bot.id, null);
  setTimeout(() => clientRespawnBot(bot.id), 3000);
  return true;
}
function killBotOutOfBounds(bot, killerId = null) {
  if (!bot || bot.dead) return false;
  const meta = killerId
    ? { weapon: 'air_blaster', cause: 'ringout', tags: ['RING OUT'] }
    : { cause: 'fall', tags: ['FELL'] };
  noteKillInfo(bot.id, killerId || bot.id, meta.weapon || null, false, meta);
  bot.dead = true; bot.hp = 0;
  if (players[bot.id]) { players[bot.id].hp = 0; players[bot.id].dead = true; }
  dropBody(bot.id);
  if (killerId === myId) {
    myKills++;
    creditWeaponKill('air_blaster');
    saveKillReplay(bot.id, 'air_blaster');
    sayKills();
    if (confirmKill(bot.id, players[bot.id]?.name || 'Bot')) showAnnouncement('RING OUT', players[bot.id]?.name || 'Bot', '#aaccff', 1200);
  }
  onEntityDied(bot.id, killerId || null);
  setTimeout(() => clientRespawnBot(bot.id), 3000);
  return true;
}
// Returns true when the hit landed — only then is the server told (botHitsMe, #22).
function applyBotDamageToPlayer(weaponId, botId, damageOverride, reflectedDamage = false, selfInflicted = false) {
  // While you are protected nothing lands: no damage, and none of the slow, root or fire that rides on it.
  if (!isDead && isShielded() && !reflectedDamage && !holdingReflectKatana()) return;
  if (!botId && KILLFEED_HAZARDS[weaponId]) noteKillInfo(myId, null, null, false, { cause: 'hazard', label: KILLFEED_HAZARDS[weaponId] });
  else noteKillInfo(myId, selfInflicted ? myId : botId, weaponId, !selfInflicted && _botHitHead);   // for the kill feed, should this be the one that kills
  // 🛋️ Lobby 13 is a no-combat chill zone — nobody takes damage.
  if (inLobby) return;
  if (botId && friendlyFireBlocked(myId, botId)) return;
  // In a vehicle, the armour takes it
  if (!reflectedDamage && window.PVP_VEHICLES?.absorb(damageOverride ?? getClientWeaponDamage(weaponId))) return true;
  if(weaponId==='flamethrower'&&!reflectedDamage){
    if(!window.PVP_FLAMES?.contact(myId))return false;
    damageOverride=10;_botHitHead=false;
  }
  if (!isDead && !reflectedDamage && players[myId]?.hp > 0 && holdingReflectKatana() && botId && projectileWeaponSpec(weaponId) && !EXPLOSIVE_KINDS.has(projectileKind(weaponId))) {
    const damage=damageOverride??Math.round(getClientWeaponDamage(weaponId)*(_botHitHead?headshotMultFor(weaponId):1));
    triggerDeflectImpact(_fallbackDeflectWorldPos(), { from: botId });reflectDamageToShooter(botId,weaponId,null,damage);return;
  }
  // ⚡ Admin god mode: no damage taken
  if (!reflectedDamage && adminCheats.godMode && currentUser?.isAdmin) { flashHitIndicator(); return; }
  // ❄️⚡ The same effects, pointed at us. Ice bleeds our speed on top of its
  // damage; energy whites out the screen for a moment. Both fall through to the
  // normal damage path below.
  {
    const k = projectileKind(weaponId, WEAPONS.find(w => w.id === weaponId));
    if (k === 'ice' && !isDead) { if (weaponId === 'cyroclasm') chillPlayer(); else playerFrostSlow = Math.max(0, playerFrostSlow - 8); }      // (the Cyroclasm's is a chill, not a stack)
  }
  // 🎨 Weapon-specific vision effect (paintball splatter, etc.) on top of the normal flash.
  {
    const _vfx = WEAPONS.find(w => w.id === weaponId)?.visionHit;
    if (_vfx && !isDead) applyVisionHitEffect(_vfx);
  }
  if (weaponId === 'storm_bloom_ball') playerRootedUntil = Math.max(playerRootedUntil, Date.now() + 3000);
  else if (weaponId === 'storm_bloom_aura') playerRootedUntil = Math.max(playerRootedUntil, Date.now() + 1000);
  // Frost-freeze death routes via this function with a special weapon ID
  if (weaponId === 'frost_freeze') {
    if (isDead) return;
    const me = players[myId];
    if (me) me.hp = 0;
    playSoundEvent('freeze_shatter', { volume: 1.1 });
    updateHealthHUD(0);
    isDead = true;
    tellServerIDied(botId, { weapon: weaponId });
    onEntityDied(myId, botId || null);
    afterMyDeath(botId, weaponId);
    return true;
  }
  const piercesDefense = weaponPiercesDefenses(weaponId);
  if (!selfInflicted && !reflectedDamage && !isDead && !isShielded() && !piercesDefense && isRiotShieldBlocking()) {
    depleteRiotShield(CLIENT_WEAPON_DAMAGE[weaponId] || 25);
    return; // The shot that breaks the shield was still absorbed by it.
  }
  if (isDead || !reflectedDamage && isShielded()) return;
  if (!selfInflicted && !reflectedDamage && !piercesDefense && (meleeAbilityBuff?.type === 'parry' || meleeAbilityBuff?.type === 'deflect')) {
    flashHitIndicator('guard');
    if (meleeAbilityBuff?.type === 'deflect') {
      triggerDeflectImpact(_fallbackDeflectWorldPos(), { from: botId });
      reflectDamageToShooter(botId, weaponId, null, damageOverride);
    }
    return;
  }
  if (match?.type === 'range') return;
  const baseDamage = selfInflicted ? getClientWeaponDamage(weaponId) : CLIENT_WEAPON_DAMAGE[weaponId] || 25;
  const damageCap = reflectedDamage ? 9999 : baseDamage * (!selfInflicted && _botHitHead ? headshotMultFor(weaponId) : 1);
  const full = Number.isFinite(damageOverride) ? Math.max(0, Math.min(damageCap, Math.round(damageOverride))) : baseDamage;
  const dmg = full && botId && !reflectedDamage ? Math.max(1, Math.round(full * (modeRules().softer?.() ?? 1))) : full;
  const me = players[myId];
  if (!me || !dmg) { console.warn('[damage] no me or dmg', me, dmg); return; }
  if ((botId || selfInflicted) && window.PVP_AIRDROP?.absorb(dmg)) { if (botId) showDamageDirection(botId); return; }      // (armour out of an airdrop: the server hears nothing of this hit)
  const oldHp = me.hp;
  if (window.PVP_SEWERUM) window.PVP_SEWERUM.damage(me, dmg);      // (a Sewerum shield takes it first)
  else me.hp = Math.max(0, me.hp - dmg);
  const lost = oldHp - me.hp, shielded = dmg - lost;
  if (!botId) reportEnvironmentDamage(dmg, weaponId, lost);
  else if (!_botHitTold) reportEnvironmentDamage(Math.min(lost, oldHp - 1) + shielded, weaponId, Math.min(lost, oldHp - 1));      // (a blast, a mine, a boss: the server hears of it too, or the next medkit gives it all back; who killed you is told below)
  if (selfInflicted) cancelMedkitHeal('interrupted by damage');
  console.log(`[damage] bot hit: ${weaponId}(${dmg}dmg) ${oldHp}→${me.hp}`);
  updateHealthHUD(me.hp);
  if (oldHp > 75 && me.hp <= 75 && me.hp > 0) playSoundEvent('low_hp', { volume: 1.0, minGap: 2500 });
  flashDamageScreen(oldHp - me.hp);
  if (botId) showDamageDirection(botId); else flashHitIndicator();
  if (me.hp <= 0 && !isDead) {
    isDead = true;
    tellServerIDied(botId, { weapon: weaponId, headshot: !selfInflicted && _botHitHead });
    lowerSights(); targetFOV = baseFOV(); shooting = false;
    cancelReload();
    // Clear any active buffs so bots stop reacting to a dead player's lingering effects
    abilityBuff = null; meleeAbilityBuff = null; pendingFanFire = null;
    const scope = document.getElementById('scope-overlay');
    if (scope) scope.style.display = 'none';
    // Speech bubble: killer bot taunts
    if (botId) {
      const killerBot = gameBots.find(b => b.id === botId);
      if (killerBot) {
        const line = pickThought('killed_enemy');
        if (line) showBotSpeech(killerBot, line, 2500, '#44ff44');
        // 🧠 The cast remembers: this character recalls killing you with this weapon.
        if (killerBot.charId) {
          recordCharMemory(killerBot.charId, { killedYouWith: weaponDisplayName(weaponId), team: killerBot.team });
          noteRival(killerBot, 'killedYou');
        }
      }
    }
    // Notify match logic (round end / kill tracking)
    onEntityDied(myId, botId || null);
    afterMyDeath(botId, weaponId);
  }
  return true;
}
function showScoreboard(v) {
  const el = document.getElementById('scoreboard');
  if (!v) { el.style.display='none'; return; }
  el.style.display='block';
  const tbody = document.getElementById('score-body');
  tbody.innerHTML='';
  // Bots' kills live in this match's own count (#31), not on the server's player records — the
  // board used to show 0 for every bot (#44).
  const kills = p => Math.max(p.kills | 0, matchScore[p.id] | 0), deaths = p => Math.max(p.deaths | 0, matchDeaths[p.id] | 0);
  Object.values(players).sort((a,b)=>kills(b)-kills(a)).forEach(p => {
    const tr = document.createElement('tr');
    if (p.id===myId) tr.className='me';
    tr.innerHTML=`<td>${escHtml(p.name)}</td><td>${kills(p)}</td><td>${deaths(p)}</td><td>${p.hp|0}</td>`;
    tbody.appendChild(tr);
  });
}
// 📋 Phones have no Tab key, so they had no scoreboard at all (#44): tap the score strip to open it,
// tap it (or the board) again to close; it closes itself after 6 s.
(() => {
  const strip = document.getElementById('match-hud'), board = document.getElementById('scoreboard');
  if (!strip || !board) return;
  const toggle = e => {
    if (!isTouchUI()) return;
    e.preventDefault(); e.stopPropagation();
    const open = board.style.display === 'block';
    showScoreboard(!open);
    clearTimeout(board._t);
    if (!open) board._t = setTimeout(() => showScoreboard(false), 6000);
  };
  strip.addEventListener('touchstart', toggle, { passive: false });
  board.addEventListener('touchstart', toggle, { passive: false });
})();

// Weapon selector HUD — shows only the 2 chosen loadout slots
function updateWeaponSelector() {
  const pSlot = document.getElementById('ws-primary');
  const sSlot = document.getElementById('ws-secondary');
  const mSlot = document.getElementById('ws-melee');
  const uSlot = document.getElementById('ws-support');
  // 🎲 Dice Duel / Weapon Roulette: two slots, whatever the dice gave you; the melee and utility slots are gone.
  const kit = rngKit();
  [pSlot, sSlot, mSlot, uSlot].forEach((el, i) => { if (el) { el.style.display = slotOpen(HELD_SLOTS[i]) ? '' : 'none'; if (!kit) delete el.dataset.kind; } });
  if (kit) {
    [pSlot, sSlot].forEach((slot, i) => {
      if (!slot) return;
      const it = diceInfo(kit.slots[i]);
      slot.querySelector('.ws-name').textContent = it ? it.item.name : '—';
      slot.classList.toggle('active', kit.hand === i);
      slot.dataset.kind = it?.kind || '';
    });
    return;
  }
  if (pSlot) {
    pSlot.querySelector('.ws-name').textContent = selectedPrimaryIdx !== null ? displayWeaponName(WEAPONS[selectedPrimaryIdx]) : '—';
    pSlot.classList.toggle('active', activeSlot === 'primary');
  }
  if (sSlot) {
    sSlot.querySelector('.ws-name').textContent = selectedSecondaryIdx !== null ? displayWeaponName(WEAPONS[selectedSecondaryIdx]) : '—';
    sSlot.classList.toggle('active', activeSlot === 'secondary');
  }
  if (mSlot) {
    mSlot.querySelector('.ws-name').textContent = selectedMeleeIdx !== null && selectedMeleeIdx >= 0 ? displayMeleeName(MELEE_ITEMS[selectedMeleeIdx]) : '—';
    mSlot.classList.toggle('active', activeSlot === 'melee');
  }
  if (uSlot) {
    uSlot.querySelector('.ws-name').textContent = selectedSupportIdx !== null && selectedSupportIdx >= 0 ? SUPPORT_ITEMS[selectedSupportIdx].name : '—';
    uSlot.classList.toggle('active', activeSlot === 'support');
  }
}

