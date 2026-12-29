// ── 👁 Seeing what somebody else's weapon is doing ───────────────────────────────────────────────────────────────────
// Raising a scope is a thing you do with your face in a lens, and nobody else could tell: a sniper was invisible right up
// to the shot. Now whoever scopes in throws a bright glint off the glass (everyone else in the match sees it; the server
// relays 'scopeState'), and a katana whose Deflect is on glows (a flash as it starts, then a pulsing halo round the blade
// for as long as the guard holds; 'deflectState' from the server, kept going by 'projectileDeflected'). Bots do the same
// from their own sim: a sniper bot glints the moment it settles on a target, a bot katana glows through its guard.
// Each is a few sprites made from two small textures, culled by walls like anything else, gone in half a second (the glow,
// when the guard ends). A glint is a soft dark disc under a white star as well as a glow, because a glow added to a bright
// map (sand, snow) vanishes; and it grows with distance so that a glint 100 m away is still a glint. Tune the look here.
const DEFLECT_GLOW_WEAPONS = new Set(['katana']);                  // whose Deflect is shown (the Tennis Racket's would be one word more)
const SCOPE_GLINT = { size: 2, ms: 560, color: 0xfff6e0 };          // world size at close range, how long: a bright upright PLUS. (The katana's is the same star turned into an X.)
const DEFLECT_X = Math.PI / 4;
// A glint is only for whoever the scope is pointed at: full within `full` degrees of their aim, a bit fainter out to `near`,
// gone past `none`. So a glint means a sniper is looking your way, and a bright one that you are in the crosshairs.
const SCOPE_GLINT_HELD = { size: 1.7 };
const SCOPE_AIM = { full: 3 * Math.PI / 180, near: 14 * Math.PI / 180, none: 24 * Math.PI / 180, faint: 0.6 };
function scopeStrengthAt(off) {
  if (off <= SCOPE_AIM.full) return 1;
  if (off <= SCOPE_AIM.near) return 1 - (1 - SCOPE_AIM.faint) * (off - SCOPE_AIM.full) / (SCOPE_AIM.near - SCOPE_AIM.full);
  return Math.max(0, SCOPE_AIM.faint * (SCOPE_AIM.none - off) / (SCOPE_AIM.none - SCOPE_AIM.near));
}
const _aimDir = new THREE.Vector3(), _aimToMe = new THREE.Vector3();
// How much of a body's glint I get: aim() is the way their scope points (no answer: all of it).
function _scopeStrength(mesh, aim) {
  const dir = aim && aim();
  if (!dir) return 1;
  _aimToMe.set(camera.position.x - mesh.position.x, camera.position.y - mesh.position.y - 1.6, camera.position.z - mesh.position.z).normalize();   // from their eye
  return scopeStrengthAt(Math.acos(Math.max(-1, Math.min(1, _aimDir.set(dir.x, dir.y, dir.z).normalize().dot(_aimToMe)))));
}
const GLINT_WEAPONS = new Set(['srx', 'crossbow', 'sentinel', 'longbow', 'barrett']);   // (the others with a scope do not give you away)
function isGlintWeapon(w) { return !!w && GLINT_WEAPONS.has(w.baseId || w.id); }
const DEFLECT_FLASH = { ms: 360, color: 0xe4f3ff };               // the flash as a Deflect starts
const DEFLECT_GLOW = { color: 0x8fc8ff, opacity: 0.95, pulseHz: 7 };
let _tellTex = null, _tellDarkTex = null;
function _tellTexture() {
  if (_tellTex) return _tellTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const halo = g.createRadialGradient(64, 64, 0, 64, 64, 60);
  halo.addColorStop(0, 'rgba(255,255,255,1)'); halo.addColorStop(0.1, 'rgba(255,255,255,0.95)');
  halo.addColorStop(0.28, 'rgba(255,255,255,0.35)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 128, 128);
  const h = g.createLinearGradient(2, 64, 126, 64); h.addColorStop(0, 'rgba(255,255,255,0)'); h.addColorStop(0.5, 'rgba(255,255,255,1)'); h.addColorStop(1, 'rgba(255,255,255,0)');
  const v = g.createLinearGradient(64, 2, 64, 126); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(0.5, 'rgba(255,255,255,1)'); v.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = h; g.fillRect(2, 59, 124, 10);                      // the four long points of the star
  g.fillStyle = v; g.fillRect(59, 2, 10, 124);
  _tellTex = new THREE.CanvasTexture(c);
  return _tellTex;
}
function _tellDarkTexture() {
  if (_tellDarkTex) return _tellDarkTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  d.addColorStop(0, 'rgba(0,0,0,0.6)'); d.addColorStop(0.55, 'rgba(0,0,0,0.3)'); d.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
  _tellDarkTex = new THREE.CanvasTexture(c);
  return _tellDarkTex;
}
const _worldTells = [], _tellToward = new THREE.Vector3(), _tellAt = new THREE.Vector3(), _tellScale = new THREE.Vector3();
// The sniper's + is drawn hard-edged, four thin needles to a point and a small white middle, with no soft bloom round it.
let _sharpTex = null;
function _sharpStarTexture() {
  if (_sharpTex) return _sharpTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.translate(128, 128);
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-7, 0); g.lineTo(0, -127); g.lineTo(7, 0); g.lineTo(0, 7); g.closePath(); g.fill(); g.rotate(Math.PI / 2); }
  g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill();
  _sharpTex = new THREE.CanvasTexture(c);
  _sharpTex.anisotropy = 4;
  return _sharpTex;
}
function _scopeSprites() {
  const map = _sharpStarTexture();
  const list = [
    _tellSprite({ dark: true, k: 0.8, am: 0.45, spin: 0 }),
    _tellSprite({ color: SCOPE_GLINT.color, k: 1, am: 1, spin: 0 }),
    _tellSprite({ color: 0xffffff, k: 1, am: 1, spin: 0, add: true }),
    _tellSprite({ color: 0xffffff, k: 0.34, am: 1, spin: 0, add: true }),
  ];
  for (let i = 1; i < list.length; i++) list[i].material.map = map;
  return list;
}
// One bright star, never spinning, so its shape says what it is: upright (a +) off a sniper's glass, turned (an X) off a guarding katana.
function _starSprites(color, rot) {
  return [
    _tellSprite({ dark: true, k: 1.6, am: 0.55, spin: 0 }),                       // a soft dark disc: the star stands out on sand and snow
    _tellSprite({ color, rot, k: 1, am: 1, spin: 0 }),                            // the star itself, solid
    _tellSprite({ color: 0xffffff, rot, k: 1.15, am: 0.9, spin: 0, add: true }),  // the same star again, glowing
    _tellSprite({ color: 0xffffff, rot, k: 0.45, am: 1, spin: 0, add: true }),    // a hot middle
  ];
}
// k: size relative to the effect's, am: its share of the effect's opacity, spin: which way it turns
function _tellSprite({ color = 0xffffff, rot = 0, k = 1, am = 1, spin = 1, add = false, dark = false } = {}) {
  const m = new THREE.SpriteMaterial({ map: dark ? _tellDarkTexture() : _tellTexture(), color, transparent: true, opacity: 0, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, fog: false });
  m.rotation = rot;
  const s = new THREE.Sprite(m); s.renderOrder = 998; Object.assign(s.userData, { k, am, spin, rot0: rot });
  return s;
}
function _removeTell(fx) {
  for (const s of fx.sprites) { if (s.parent) s.parent.remove(s); if (s.material) s.material.dispose(); }
}
// Where somebody's weapon is, in the world: the gun in their hands, else a body's chest height. (One vector for every call: copy it to keep it.)
const _tellSpot = new THREE.Vector3();
function _tellAnchor(mesh) {
  const v = _tellSpot;
  if (mesh && mesh._gun && mesh._gun.parent) { mesh._gun.updateWorldMatrix(true, false); mesh._gun.getWorldPosition(v); return v; }
  if (mesh) return v.copy(mesh.position).setY(mesh.position.y + 1.35);
  return null;
}
// A bright star at a point that grows and fades: far=true makes it larger the further it is from you, so a glint 100 m away is still a glint.
function spawnTellFlash(pos, { size = 1, ms = 400, color = 0xffffff, far = true, rot = 0, scope = false, mesh = null, aim = null } = {}) {
  if (!pos) return null;
  const fx = { kind: 'flash', t0: performance.now(), ms, size, far, mesh, aim, sprites: scope ? _scopeSprites() : _starSprites(color, rot) };
  fx.base = pos.clone();
  for (const s of fx.sprites) { s.position.copy(pos); scene.add(s); }
  let flashes = 0; for (const f of _worldTells) if (f.kind === 'flash') flashes++;
  if (flashes >= 12) { const i = _worldTells.findIndex(f => f.kind === 'flash'); _removeTell(_worldTells[i]); _worldTells.splice(i, 1); }   // a crowd of snipers is still only a dozen stars
  _worldTells.push(fx);
  return fx;
}
function scopeGlint(mesh, aim = null) {
  if (!mesh || mesh.visible === false) return null;
  return spawnTellFlash(_tellAnchor(mesh), { ...SCOPE_GLINT, scope: true, mesh, aim });
}
// The held glint on one body: starts it, or keeps it going until `ms` from now. aim() says which way their scope points.
function holdScopeGlint(mesh, ms, aim, now = performance.now()) {
  if (!mesh) return null;
  let fx = _worldTells.find(f => f.kind === 'scope' && f.mesh === mesh);
  if (fx) { fx.until = now + ms; fx.aim = aim; return fx; }
  fx = { kind: 'scope', mesh, aim, t0: now, until: now + ms, sprites: _scopeSprites() };
  for (const s of fx.sprites) { s.visible = false; scene.add(s); }
  _worldTells.push(fx);
  return fx;
}
function dropScopeGlint(mesh) {
  for (let i = _worldTells.length - 1; i >= 0; i--) {
    const fx = _worldTells[i];
    if (fx.kind === 'scope' && fx.mesh === mesh) { _removeTell(fx); _worldTells.splice(i, 1); }
  }
}
// Somebody's katana is guarding: a flash, then a halo on the blade until `ms` from now. A second call only extends it.
function startDeflectGlow(mesh, ms, now = performance.now()) {
  const gun = mesh && mesh._gun;
  if (!gun || !DEFLECT_GLOW_WEAPONS.has(mesh._gunId) || !(ms > 0)) return false;
  let fx = _worldTells.find(f => f.kind === 'deflect' && f.mesh === mesh && f.gun === gun);
  if (fx) { fx.until = Math.max(fx.until, now + ms); return true; }
  gun.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(gun), sz = box.getSize(new THREE.Vector3()), wc = box.getCenter(new THREE.Vector3());
  const ws = gun.getWorldScale(new THREE.Vector3()).x || 1;
  const L = Math.max(0.9, Math.max(sz.x, sz.y, sz.z) / ws);          // about the blade's length, in the gun's own units
  fx = { kind: 'deflect', mesh, gun, t0: now, until: now + ms, L, sprites: [_tellSprite({ color: DEFLECT_GLOW.color, rot: DEFLECT_X, k: 1, am: 1, spin: 0 }), _tellSprite({ color: 0xffffff, rot: DEFLECT_X, k: 0.7, am: 0.8, spin: 0, add: true })] };
  fx.local = gun.worldToLocal(wc.clone());
  for (const s of fx.sprites) { s.position.copy(wc); scene.add(s); }
  _worldTells.push(fx);
  spawnTellFlash(wc, { size: Math.max(1.2, L * 2), ms: DEFLECT_FLASH.ms, color: DEFLECT_FLASH.color, rot: DEFLECT_X });
  return true;
}
function updateWorldTells(now = performance.now()) {
  for (let i = _worldTells.length - 1; i >= 0; i--) {
    const fx = _worldTells[i];
    if (fx.kind === 'flash') {
      const t = now - fx.t0;
      if (t >= fx.ms) { _removeTell(fx); _worldTells.splice(i, 1); continue; }
      const a = t < 50 ? t / 50 : Math.pow(1 - (t - 50) / (fx.ms - 50), 1.6);
      const grow = 0.55 + 0.9 * (1 - Math.pow(1 - Math.min(1, t / 160), 3));
      const dist = camera.position.distanceTo(fx.base), d = fx.far ? Math.min(16, Math.max(0.7, dist * 0.1)) : 1;
      const seen = fx.aim ? _scopeStrength(fx.mesh, fx.aim) : 1;
      _tellToward.copy(camera.position).sub(fx.base).normalize().multiplyScalar(Math.min(1.5, Math.max(0.35, dist * 0.02)));   // a little in front of whoever holds it, or their body hides most of it
      for (const s of fx.sprites) {
        const sc = fx.size * d * grow * s.userData.k * (0.7 + 0.3 * seen);
        s.position.copy(fx.base).add(_tellToward);
        s.visible = seen > 0;
        s.scale.set(sc, sc, 1); s.material.opacity = a * s.userData.am * seen; s.material.rotation = s.userData.rot0 + t * 0.0016 * s.userData.spin;
      }
    } else if (fx.kind === 'scope') {
      if (now >= fx.until || !fx.mesh.parent) { _removeTell(fx); _worldTells.splice(i, 1); continue; }
      const at = fx.mesh.visible === false ? null : _tellAnchor(fx.mesh);
      let strength = 0, dist = 0;
      if (at) {
        at.y += 0.12;                                                   // the lens sits on top of the gun
        _tellToward.copy(camera.position).sub(at); dist = _tellToward.length(); _tellToward.normalize();
        strength = _scopeStrength(fx.mesh, fx.aim);
      }
      const t = now - fx.t0;
      const twinkle = 0.84 + 0.16 * Math.sin(t * 0.011), flare = 1 + 0.45 * Math.pow(Math.max(0, Math.sin(t * 0.0052)), 12);
      const d = Math.min(8, Math.max(0.45, dist * 0.065));
      if (strength > 0) _tellToward.multiplyScalar(Math.min(1.5, Math.max(0.35, dist * 0.02)));
      for (const s of fx.sprites) {
        s.visible = strength > 0;
        if (!s.visible) continue;
        const sc = SCOPE_GLINT_HELD.size * d * flare * s.userData.k * (0.7 + 0.3 * strength);
        s.position.copy(at).add(_tellToward);
        s.scale.set(sc, sc, 1); s.material.opacity = strength * twinkle * s.userData.am;
        s.material.rotation = s.userData.rot0 + t * 0.0005 * s.userData.spin;
      }
    } else if (fx.kind === 'deflect') {
      const left = fx.until - now;
      if (left <= 0 || !fx.gun.parent || fx.mesh._gun !== fx.gun || fx.mesh.visible === false) { _removeTell(fx); _worldTells.splice(i, 1); continue; }
      const fade = Math.min(1, left / 180), pulse = 0.78 + 0.22 * Math.sin(now * 0.001 * DEFLECT_GLOW.pulseHz * Math.PI * 2);
      fx.gun.updateWorldMatrix(true, false); _tellAt.copy(fx.local); fx.gun.localToWorld(_tellAt);
      _tellToward.copy(camera.position).sub(_tellAt).normalize().multiplyScalar(0.3);
      const ws = fx.gun.getWorldScale(_tellScale).x || 1;
      for (const s of fx.sprites) {
        const sc = fx.L * ws * (1.7 + 0.2 * pulse) * (s.userData.k < 1 ? 1.5 : 1);
        s.position.copy(_tellAt).add(_tellToward); s.scale.set(sc, sc, 1); s.material.opacity = DEFLECT_GLOW.opacity * s.userData.am * fade * pulse;
        s.material.rotation = s.userData.rot0 + now * 0.0009 * s.userData.spin;
      }
    }
  }
}
function clearWorldTells() { for (const fx of _worldTells) _removeTell(fx); _worldTells.length = 0; }
// A sniper bot lowers its eye to the glass when it settles on somebody far enough away to need it, and again each time it has lost them for a moment and found them again.
function botScopeTell(bot, w, engaged, now) {
  if (!isGlintWeapon(w)) return;
  if (engaged) {
    // level aim: bots keep a heading, not a pitch
    const aim = () => {
      const m = remoteMeshes[bot.id];
      if (!m) return null;
      const flat = Math.hypot(camera.position.x - m.position.x, camera.position.z - m.position.z) || 1;
      return { x: -Math.sin(bot.rotY || 0), y: (camera.position.y - m.position.y - 1.6) / flat, z: -Math.cos(bot.rotY || 0) };
    };
    if (!bot._scopedAt) { bot._scopedAt = now; scopeGlint(remoteMeshes[bot.id], aim); }
    // the lens stays lit while it stays on target
    holdScopeGlint(remoteMeshes[bot.id], 300, aim);
    bot._scopeSeen = now;
  } else if (bot._scopedAt && now - (bot._scopeSeen || 0) > 1500) bot._scopedAt = 0;
}

// Am I on the glass? Said when it changes, and repeated every second while it is so (late joiners, a dropped message).
// Checked every frame too, because a weapon switch or a death lowers the scope without going through setADS.
let _scopeOn = false, _scopeSentAt = 0;
function syncScopeState(now = performance.now()) {
  const on = !!(isADS && !isDead && (activeSlot === 'primary' || activeSlot === 'secondary') && isGlintWeapon(currentWeapon));
  if (on === _scopeOn && !(on && now - _scopeSentAt > 1000)) return;
  _scopeOn = on; _scopeSentAt = now;
  try { socket.emit('scopeState', { on }); } catch (e) {}
}
// The sights come down whatever is in your hands by now: the lens goes away, the crosshair is back.
function lowerSights() {
  if (!isADS) return;
  isADS = false; targetFOV = baseFOV(); setWeaponADSPos(false); syncScopeState();
  document.getElementById('scope-overlay').style.display = 'none';
  document.getElementById('crosshair').style.display = 'block';
}
function setADS(on) {
  if (isDead || (on && inLobby)) return;
  // Aiming is a GUN action: this ends by showing the gun's model, which must not happen over a knife or a utility.
  if (activeSlot !== 'primary' && activeSlot !== 'secondary') return;
  if(currentWeapon.id==='hellfire'){
    if(on)fireHellfireCore();
    isADS=false;return;
  }
  if (currentWeapon.voltArc && on) { isADS = false; return; }           // ⚡ the Volt Arc has no sights
  isADS = !!on;
  syncScopeState();                                                     // everybody else sees the glint off the glass
  targetFOV = isADS ? currentWeapon.adsZoom : baseFOV();
  setWeaponADSPos(isADS);
  const isSniperADS = isADS && isScopedWeapon(currentWeapon);
  const overlay = document.getElementById('scope-overlay');
  overlay.style.display = isSniperADS ? 'block' : 'none';
  if (isSniperADS) drawScope();
  // Hide crosshair and weapon model when scoped
  document.getElementById('crosshair').style.display = isSniperADS ? 'none' : 'block';
  weaponModels[currentWeaponIdx].visible = !isSniperADS;
}

function drawCrossbowScope(ctx, W, H) {
  const cx=W/2,cy=H/2,r=Math.min(W,H)*.40;
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.globalCompositeOperation='source-over';
  ctx.strokeStyle='#111';ctx.lineWidth=8;ctx.beginPath();ctx.arc(cx,cy,r-3,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#000';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(cx-r+4,cy);ctx.lineTo(cx+r-4,cy);ctx.moveTo(cx,cy-r+4);ctx.lineTo(cx,cy+r-4);ctx.stroke();
  ctx.fillStyle='#ff3030';ctx.beginPath();ctx.arc(cx,cy,3,0,Math.PI*2);ctx.fill();
}
function drawScope() {
  const canvas = document.getElementById('scope-canvas');
  const W = window.innerWidth, H = window.innerHeight;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const crossbow=(currentWeapon?.baseId || currentWeapon?.id)==='crossbow';
  canvas.dataset.scopeStyle=crossbow?'crossbow':'sniper';
  if(crossbow){drawCrossbowScope(ctx,W,H);return;}
  const cx = W / 2, cy = H / 2;
  const r = Math.min(W, H) * 0.38;

  // Black border mask around the circle
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  // Cut out the circle — make it transparent so the 3D scene shows through
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // Scope rim
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Green reticle crosshair
  if (_activeModelSkin[currentWeapon?.id]?.series === 'stealth' && window.PVE_STEALTH) {
    PVE_STEALTH.drawScope(ctx, cx, cy, r); return;
  }
  ctx.strokeStyle = 'rgba(0,255,80,0.9)';
  ctx.lineWidth = 1.5;
  const gap = r * 0.18;
  // Horizontal
  ctx.beginPath(); ctx.moveTo(cx - r + 10, cy); ctx.lineTo(cx - gap, cy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + gap, cy);      ctx.lineTo(cx + r - 10, cy); ctx.stroke();
  // Vertical
  ctx.beginPath(); ctx.moveTo(cx, cy - r + 10); ctx.lineTo(cx, cy - gap); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, cy + gap);      ctx.lineTo(cx, cy + r - 10); ctx.stroke();

  // Center dot
  ctx.fillStyle = 'rgba(0,255,80,0.95)';
  ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();

  // Range stadia marks below center
  ctx.strokeStyle = 'rgba(0,255,80,0.6)';
  ctx.lineWidth = 1;
  [[0.06,16],[0.12,12],[0.18,9]].forEach(([offset, half]) => {
    const y = cy + r * offset;
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y); ctx.stroke();
  });
}

window.addEventListener('resize', () => {
  if (isADS && isScopedWeapon(currentWeapon)) drawScope();
  setWeaponADSPos(isADS);
});

function weaponSightPose(model) {
  if (model._adsSightPose) return model._adsSightPose;
  let line = model._sightLine;
  // Older cosmetic builders may have an optic but no explicit sight anchors.
  if (!line) model.traverse(o => {
    if (!line && o.userData.weaponOptic) line = { space: o, rear: new THREE.Vector3(0,0,.03), front: new THREE.Vector3(0,0,-.03) };
  });
  let rear, front;
  if (line) {
    const matrix = new THREE.Matrix4(), chain = [];
    for (let p=line.space;p && p!==model;p=p.parent) chain.unshift(p);
    for (const p of chain) { p.updateMatrix(); matrix.multiply(p.matrix); }
    rear = line.rear.clone().applyMatrix4(matrix).multiply(model.scale);
    front = line.front.clone().applyMatrix4(matrix).multiply(model.scale);
  } else {
    // No authored sights: keep the actual upper silhouette BELOW the reticle,
    // not the arbitrary model origin (hands, flashes and particles are excluded).
    let top = -.02;
    for (const part of _localPartBoxes(model)) {
      const o=part.obj, mat=Array.isArray(o.material)?o.material[0]:o.material;
      let skip=false;
      for(let p=o;p && p!==model;p=p.parent) if(p.userData.vmHand || p.userData.eqFx || p===model._flash) skip=true;
      if(skip || !mat || mat.transparent || mat.isMeshBasicMaterial || part.box.min.x>.012 || part.box.max.x<-.012) continue;
      top=Math.max(top,part.box.max.y);
    }
    rear=new THREE.Vector3(0,(top+.002)*model.scale.y,0);
    front=rear.clone().add(new THREE.Vector3(0,0,-.2));
  }
  const direction=front.clone().sub(rear).normalize();
  const rotation=new THREE.Quaternion().setFromUnitVectors(direction,new THREE.Vector3(0,0,-1));
  const point=rear.clone().applyQuaternion(rotation);
  return model._adsSightPose={ position:new THREE.Vector3(-point.x,-point.y,Math.min(-.25,-.18-point.z)), rotation:new THREE.Euler().setFromQuaternion(rotation), rear, front };
}
function setWeaponADSPos(ads) {
  const model = weaponModels[currentWeaponIdx];
  if (!model) return;
  if (model._aimOnlySight) model._aimOnlySight.visible=ads;
  if (!model._hipPosition) model._hipPosition = (model._homePos || model.position).clone();
  const position = ads ? weaponSightPose(model).position : model._hipPosition;
  if (!model._homePos) model._homePos = position.clone();
  else model._homePos.copy(position);
  if (!ads) model._homePos.x = Math.min(position.x, -position.z * camera.aspect * 0.42);     // a phone held upright is narrow: the gun comes in from the side
}

// ── Movement ───────────────────────────────────────────────────────────────
const SPEED = 11.25; // base movement speed (5 -> 7.5 -> 11.25, each a 1.5x bump)

// ── 🏆 WEAPON MASTERY — per-weapon kill counts + title progression
const MASTERY_TIERS = [
  { kills: 10,   title: 'Apprentice', color: '#88ccff' },
  { kills: 25,   title: 'Adept',      color: '#88ff99' },
  { kills: 100,  title: 'Veteran',    color: '#ffcc66' },
  { kills: 500,  title: 'Master',     color: '#ff8844' },
  { kills: 1000, title: 'Legend',     color: '#ff44dd' },
  { kills: 5000, title: 'Mythic',     color: '#ddccff' },
];
let weaponKills = {};
try { weaponKills = JSON.parse(localStorage.getItem('pvp_weapon_kills') || '{}'); } catch (e) {}
function saveWeaponKills() { try { localStorage.setItem('pvp_weapon_kills', JSON.stringify(weaponKills)); } catch(e) {} }
function weaponTitleFor(id) {
  const n = weaponKills[id] || 0;
  let t = null;
  for (const tier of MASTERY_TIERS) if (n >= tier.kills) t = tier;
  return t;
}
// Fast guns tagged `killReload: f` refill f of a magazine from reserve the moment they score a kill.
function applyKillReload(weaponId) {
  const idx = WEAPONS.findIndex(w => w.id === weaponId), w = WEAPONS[idx];
  if (!w || !w.killReload || (reloading && idx === currentWeaponIdx)) return;
  const pool = weaponAmmo[idx];
  if (!pool || pool.reserve <= 0 || pool.ammo >= w.mag) return;
  const take = Math.min(w.mag - pool.ammo, pool.reserve, Math.max(1, Math.ceil(w.mag * w.killReload)));
  pool.ammo += take; pool.reserve -= take;
  if (idx !== currentWeaponIdx) return;
  ammo = pool.ammo; reserve = pool.reserve;
  syncHeldAmmoModelForIndex(idx);
  updateAmmoHUD();
  flashAbilityName('KILL RELOAD');
}
function creditWeaponKill(weaponId) {
  if (!weaponId) return;
  window.PVP_PLAYER_RECORD?.kill(weaponId);
  applyKillReload(weaponId);
  const before = weaponKills[weaponId] || 0;
  const after  = before + 1;
  weaponKills[weaponId] = after;
  saveWeaponKills();
  // Did we just cross a tier threshold?
  for (const tier of MASTERY_TIERS) {
    if (before < tier.kills && after >= tier.kills) {
      const wname = WEAPONS.find(w => w.id === weaponId)?.name
                 || MELEE_ITEMS.find(m => m.id === weaponId)?.name
                 || SUPPORT_ITEMS.find(s => s.id === weaponId)?.name
                 || weaponId;
      showAnnouncement(tier.title, `${wname} · ${tier.kills} kills`, tier.color, 3500);
      break;
    }
  }
}
function currentEquippedId() {
  if (activeSlot === 'primary')   return WEAPONS[selectedPrimaryIdx]?.id;
  if (activeSlot === 'secondary') return WEAPONS[selectedSecondaryIdx]?.id;
  if (activeSlot === 'melee')     return equippedMeleeItem()?.id;
  if (activeSlot === 'support')   return SUPPORT_ITEMS[selectedSupportIdx]?.id;
  return null;
}

// 👁 KILLER VIEW. The moment you die to somebody, your view becomes theirs: through their eyes, doing whatever they do (without a gun in the picture). If they play in third person you see them from behind, in second person from in front (their view mode is sent by
// the 'setView' event). It ends when you respawn, when they die, or after a few seconds, and what the death held back (the loadout, the waiting screen) comes
// up then. The death replay (KILLCAM) is archived; this is what takes its place.
const KILLER_VIEW = { active: false, id: null, mode: 'first', until: 0, hidden: new Set(), hid: null, pitch: 0, savedPos: null, savedQuat: null };
const KILLER_VIEW_MS = 7000;
// The gun in somebody else's first-person hands: the weapon's own model (their skin if they wear one) at viewmodel size, with their wrap painted on it.
function makeKillerViewGun(weaponId, skinId, wrapId) {
  const src = modelSeen(weaponId, skinId);
  if (!src || !src.traverse) return null;
  const root = new THREE.Group(), mine = ownPaint(src);
  let parts = 0;
  restingParts(src, (o, at) => {
    const m = new THREE.Mesh(o.geometry, mine(o));
    m.matrix.copy(at); m.matrix.decompose(m.position, m.quaternion, m.scale);
    m.castShadow = false; root.add(m); parts++;
  });
  if (!parts || parts > 220) return null;
  const skin = wrapId && WEAPON_SKINS_BY_ID[wrapId];
  if (skin) { try { applyWeaponSkin(root, skin); } catch (e) { console.warn('[killer view] wrap', e); } }
  const holder = new THREE.Group();
  holder.add(root); holder.position.set(0.12, -0.10, -0.25); holder.userData.killerGun = true;
  return holder;
}
function _disposeViewGun(h) {
  if (!h) return;
  if (h.parent) h.parent.remove(h);
  h.traverse(o => {                                              // (the geometry is the weapon's own, shared: only the painted materials are ours)
    const ms = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    for (const m of ms) { try { m.dispose(); } catch (e) {} }
  });
  const root = h.children[0];
  if (root && root._skinClones) for (const c of root._skinClones.values()) { try { c.dispose(); } catch (e) {} }
}
function _killerSnapshot(id) {
  const mesh = remoteMeshes[id];
  if (!mesh) return null;
  const p = players[id] || {};
  return { mesh, p, x: mesh.position.x, y: mesh.position.y + PLAYER_EYE_HEIGHT, z: mesh.position.z, yaw: mesh.rotation.y - Math.PI, pitch: Number.isFinite(p.rotX) ? p.rotX : 0 };
}
function startKillerView(killerId, weaponId) {
  if (KILLER_VIEW.active || !killerId || killerId === myId || isDead === false) return;
  if (match && match.over) return;
  const snap = _killerSnapshot(killerId);
  if (!snap || players[killerId]?.dead) return;
  const K = KILLER_VIEW;
  K.active = true; K.id = killerId; K.until = performance.now() + KILLER_VIEW_MS; K.pitch = snap.pitch;
  K.savedPos = camera.position.clone(); K.savedQuat = camera.quaternion.clone();
  K.mode = snap.p.view === 'third' || snap.p.view === 'second' ? snap.p.view : 'first';
  K.hidden = new Set();
  window.PVP_KILLER_VIEW = true;                                   // the ragdoll's falling-head camera gives way to this one
  for (const c of camera.children) if (c.visible && !c.isLight) { c.visible = false; K.hidden.add(c); }   // my own gun and its lights ride on the camera
}
function stopKillerView() {
  const K = KILLER_VIEW;
  if (!K.active) return;
  K.active = false; window.PVP_KILLER_VIEW = false;
  for (const c of K.hidden) c.visible = true;
  K.hidden = new Set();
  const m = remoteMeshes[K.id];
  if (m && K.hid && players[K.id]?.dead !== true) m.visible = true;
  K.hid = null;
  if (K.savedPos) camera.position.copy(K.savedPos);
  if (K.savedQuat) camera.quaternion.copy(K.savedQuat);
  camera.fov = targetFOV || 75; camera.updateProjectionMatrix();
  for (const fn of _afterKillcam.splice(0)) { try { fn(); } catch (e) { console.warn('[killer view] held job', e); } }   // what the death held back: loadout, waiting screen, spectating
  for (const job of [..._pendingDeathJobs]) { try { job(); } catch (e) { console.warn('[killer view] death job', e); } }
}
function updateKillerView(dt) {
  const K = KILLER_VIEW;
  if (!K.active) return;
  if (!isDead || performance.now() > K.until || (match && match.over)) { stopKillerView(); return; }
  const snap = _killerSnapshot(K.id);
  if (!snap || snap.p.dead === true) { stopKillerView(); return; }
  const view = snap.p.view === 'third' || snap.p.view === 'second' ? snap.p.view : 'first';
  K.mode = view;
  K.pitch += (snap.pitch - K.pitch) * Math.min(1, dt * 18);
  for (const c of camera.children) if (c.visible && !c.isLight) { c.visible = false; K.hidden.add(c); }   // whatever the game turned back on
  const f = new THREE.Vector3(-Math.sin(snap.yaw), 0, -Math.cos(snap.yaw)), them = behindThem(K.id, snap.x, snap.y, snap.z);
  if (them.riding) {                                                  // (at the wheel their eyes are in the middle of the machine)
    camera.position.copy(them.at); camera.rotation.set(-.12, them.yaw, 0, 'YXZ');
  } else if (view === 'first') {
    if (!K.hid) K.hid = true;
    snap.mesh.visible = false;                                       // their body stays out of their own eyes
    camera.position.set(snap.x, snap.y, snap.z);
    camera.rotation.set(K.pitch, snap.yaw, 0, 'YXZ');
  } else {
    snap.mesh.visible = true;                                        // third person: there they are, with the gun, the skin and the wrap on them
    if (view === 'third') {
      camera.position.set(snap.x - f.x * 3.0, snap.y + 0.45, snap.z - f.z * 3.0);
      camera.rotation.set(K.pitch * 0.6 - 0.1, snap.yaw, 0, 'YXZ');
    } else {                                                          // second person: from in front of them, looking back at them
      camera.position.set(snap.x + f.x * 2.6, snap.y + 0.1, snap.z + f.z * 2.6);
      camera.rotation.set(-0.08, snap.yaw + Math.PI, 0, 'YXZ');
    }
  }
}

// ── 🎬 Watching how you died: the state the replay below plays with, and a ring of where everybody was (the kill log's theatre reads it).
// `active` is what the rest of the game asks: nothing else opens on top of a replay until it ends (afterDeath / runAfterKillcam wait).
const KILLCAM = {
  buf: [],                // ring of frames { t, entities: { id: {x,y,z,rotY} } }
  capacity: 100,          // 100 frames × 100 ms = 10 s
  lastSampleAt: 0,
  active: false,
  startedAt: 0,
  killerId: null,
  savedCamPos: null,
  savedCamQuat: null,
};
const _afterKillcam = [];

function killcamSample(now) {
  if (now - KILLCAM.lastSampleAt < 100) return;
  KILLCAM.lastSampleAt = now;
  const ents = {};
  ents[myId] = { x: camera.position.x, y: camera.position.y, z: camera.position.z, rotY: euler.y, rotX: euler.x, wall: wallRunSide() || undefined };
  for (const b of gameBots) {
    if (!b) continue;
    ents[b.id] = { x: b.x, y: (b.y || 0) + 1, z: b.z, rotY: b.rotY || 0, rotX: b.rotX || 0 };
  }
  for (const [id, mesh] of Object.entries(remoteMeshes)) {
    if (ents[id] || !mesh.visible) continue;
    ents[id] = { x: mesh.position.x, y: mesh.position.y + PLAYER_EYE_HEIGHT,
      z: mesh.position.z, rotY: players[id]?.rotY || 0, wall: WALL_SIDES.indexOf(mesh._onWall || null) || undefined };
  }
  KILLCAM.buf.push({ t: now, entities: ents });
  if (KILLCAM.buf.length > KILLCAM.capacity) KILLCAM.buf.shift();
}
function makeKillcamActor(name, team, skin, hair = null) {
  const body = makePlayerMesh(name, false, team, skin || 'default', { hair });
  scene.add(body);
  return body;
}
function startKillcam(killerId, weaponId) {
  if (KILLREPLAY_SETTINGS.mode === 'off') return;
  try { if (startKillReplay(killerId, weaponId)) return; } catch (e) { console.warn('[replay]', e); try { stopKillcam(); } catch (e2) {} }   // the dramatic replay from their eyes; if there is nothing to replay, ...
  try { startKillerView(killerId, weaponId); } catch (e) { console.warn('[killer view]', e); }                                        // ... you watch your killer live instead
}
function stopKillcam() {
  if (KILLREPLAY.active) endKillReplay();
  if (!KILLCAM.active) return;
  KILLCAM.active = false;
  document.body.classList.remove('killcam-on');
  const km = remoteMeshes[KILLCAM.killerId];
  if (km && players[KILLCAM.killerId]?.dead !== true) km.visible = true;
  if (KILLCAM.savedCamPos) camera.position.copy(KILLCAM.savedCamPos);
  if (KILLCAM.savedCamQuat) camera.quaternion.copy(KILLCAM.savedCamQuat);
  camera.fov = targetFOV || 75; camera.updateProjectionMatrix();   // the replay zoomed
  for (const fn of _afterKillcam.splice(0)) fn();   // what the killcam held back: loadout, waiting screen, spectating
  for (const job of [..._pendingDeathJobs]) job();  // and what was still counting down (afterDeath)
}
function updateKillcam(now) {
  if (KILLREPLAY.active) { updateKillReplay(now); return; }
  if (!KILLCAM.active) return;
  if (!isDead) stopKillcam();   // a new round (or a respawn) brought you back: you're playing again
}

// ── 🎞 THE DRAMATIC REPLAY: how you were killed, through your killer's eyes ───────────────────────────────────────────
// The old three-camera death replay was archived and what stood in for it was a LIVE look through the killer's eyes after
// you were already dead. This is a replay of the moments BEFORE it: everybody's pose is recorded 20 times a second (yours,
// every body in the scene) for the last five seconds; when you die the last 3.6 s play back from your killer's exact point
// of view (their position, their look direction, the gun in their hands, their shots as they fired them, every hit
// landing on you with their hitmarker), run in real time and then slowed to a crawl for the last second and a half, the
// kill held in a freeze with a gold marker, a boom and a red flash, then a fade into the death screen. Letterbox bars, a
// vignette that closes in, a heartbeat and a REC badge make it feel like a replay; SPACE, ENTER or a click skips it.
// Everybody else is hidden while it plays: they are somewhere else now, and the clip is about the two of you.
// Settings: Settings -> Hitmarker -> KILLCAM (replay / live view / off). The numbers are in KILLREPLAY_LOOK.
const KILLREPLAY_DEFAULT = { mode: 'live' };                         // 'live' (you watch your killer through their eyes: the default) | 'replay' | 'off'
let KILLREPLAY_SETTINGS = { ...KILLREPLAY_DEFAULT };
try { const m = (JSON.parse(localStorage.getItem('pvp_killreplay') || '{}') || {}).mode; if (['replay', 'live', 'off'].includes(m)) KILLREPLAY_SETTINGS.mode = m; } catch (e) {}
function saveKillReplaySettings() { try { localStorage.setItem('pvp_killreplay', JSON.stringify(KILLREPLAY_SETTINGS)); } catch (e) {} }
const KILLREPLAY_LOOK = {
  clipMs: 3600,        // how much of the run-up to the kill is shown
  slowFrom: 1500,      // the slow-down starts this long (clip ms) before the kill ...
  slowTo: 600,         // ... and is complete this long before it
  slowSpeed: 0.27,     // the crawl (1 = real time)
  holdMs: 650,         // the freeze on the kill
  fadeMs: 550,         // then to black
  fovStart: 75, fovEnd: 61, fovPunch: 9,
  barsPct: 11,         // letterbox bars: share of the screen height, top and bottom
};
const KILLREPLAY = { active: false, buf: [], capacity: 100, lastSampleAt: 0, lastDate: 0, clip: null, hpSeen: null, hits: [], firedAt: {}, ui: null, ghost: null, gun: null, hiddenKids: [], hiddenBodies: [], tracers: [] };
// Playback speed with `left` ms of the clip still to play: real time, then eased down to the crawl.
function replaySpeed(left) {
  const L = KILLREPLAY_LOOK;
  if (left >= L.slowFrom) return 1;
  if (left <= L.slowTo) return L.slowSpeed;
  const u = (L.slowFrom - left) / (L.slowFrom - L.slowTo);
  return 1 + (L.slowSpeed - 1) * (u * u * (3 - 2 * u));
}
// ── the recorder: 20 samples a second, only while alive, frozen the moment you die
function replaySample(now) {
  const R = KILLREPLAY;
  if (now - R.lastSampleAt < 50) return;
  if (!myId || isDead || !gameStarted || inLobby || KILLCAM.active) { R.lastSampleAt = now; return; }
  const gap = R.buf.length && now - R.buf[R.buf.length - 1].t > 700;               // a respawn, a pause, a new round: the old frames are somebody else's story
  if (gap) { R.buf.length = 0; R.hits.length = 0; }
  const nowDate = Date.now(), prevDate = R.lastDate || nowDate - 50;
  const prevT = R.lastSampleAt;
  R.lastSampleAt = now; R.lastDate = nowDate;
  const ids = [myId], d = [camera.position.x, camera.position.y - PLAYER_EYE_HEIGHT, camera.position.z, euler.y, euler.x, 0];
  const myEye = camera.position;
  for (const id in remoteMeshes) {
    const mesh = remoteMeshes[id];
    if (!mesh || !mesh.visible || id === myId) continue;
    const p = players[id] || {}, bot = p.isBot ? gameBots.find(b => b.id === id) : null;
    const fired = (R.firedAt[id] > prevT || (bot && bot.lastShot > prevDate)) ? 1 : 0;
    let pitch = Number.isFinite(p.rotX) ? p.rotX : 0;
    if (bot) { const dx = myEye.x - mesh.position.x, dz = myEye.z - mesh.position.z; pitch = Math.atan2(myEye.y - 0.2 - (mesh.position.y + PLAYER_EYE_HEIGHT), Math.hypot(dx, dz) || 1); }   // a bot looks where it aims: at you
    ids.push(id); d.push(mesh.position.x, mesh.position.y, mesh.position.z, mesh.rotation.y - Math.PI, pitch, fired);
  }
  R.buf.push({ t: now, ids, d: Float32Array.from(d), wall: wallRunSide() });        // (wall: the one I run along)
  if (R.buf.length > R.capacity) R.buf.shift();
  // health coming off me is a hit on me: the replay shows it as the killer's hitmarker
  const hp = players[myId] && Number.isFinite(players[myId].hp) ? players[myId].hp : null;
  if (hp != null && R.hpSeen != null && hp < R.hpSeen - 0.5) { R.hits.push({ t: now, dmg: R.hpSeen - hp }); if (R.hits.length > 40) R.hits.shift(); }
  R.hpSeen = hp;
}
// Where `id` was at absolute time `tc` (ms), between two samples: x, y (feet), z, yaw, pitch, fired.
function replayAt(clip, id, tc) {
  const fr = clip.frames;
  let i = 0; while (i < fr.length - 2 && fr[i + 1].t <= tc) i++;
  const a = fr[i], b = fr[Math.min(fr.length - 1, i + 1)];
  const ia = a.ids.indexOf(id); if (ia < 0) return null;
  let ib = b.ids.indexOf(id); const A = ia * 6; let B = ib * 6;
  if (ib < 0) { ib = ia; B = A; }
  const k = b.t > a.t ? Math.max(0, Math.min(1, (tc - a.t) / (b.t - a.t))) : 0, mix = (x, y) => x + (y - x) * k;
  const dy = Math.atan2(Math.sin(b.d[B + 3] - a.d[A + 3]), Math.cos(b.d[B + 3] - a.d[A + 3]));
  return { x: mix(a.d[A], b.d[B]), y: mix(a.d[A + 1], b.d[B + 1]), z: mix(a.d[A + 2], b.d[B + 2]), yaw: a.d[A + 3] + dy * k, pitch: mix(a.d[A + 4], b.d[B + 4]), fired: a.d[A + 5], wall: id === myId ? a.wall : 0 };
}
function _replayUI() {
  const mk = (css, text) => { const e = document.createElement('div'); e.style.cssText = css; if (text != null) e.textContent = text; document.body.appendChild(e); return e; };
  const L = KILLREPLAY_LOOK, bar = pos => `position:fixed;left:0;right:0;${pos}:0;height:${L.barsPct}%;background:#000;z-index:9000;pointer-events:none;transform:scaleY(0);transform-origin:${pos === 'top' ? 'top' : 'bottom'};`;
  const ui = {
    top: mk(bar('top')), bottom: mk(bar('bottom')),
    vignette: mk('position:fixed;inset:0;z-index:8999;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 38%,rgba(0,0,0,0.85) 100%);'),
    flash: mk('position:fixed;inset:0;z-index:9001;pointer-events:none;opacity:0;background:#ff2418;mix-blend-mode:screen;'),
    fade: mk('position:fixed;inset:0;z-index:9002;pointer-events:none;opacity:0;background:#000;'),
    rec: mk('position:fixed;left:3.5%;top:' + (L.barsPct + 2.5) + '%;z-index:9003;pointer-events:none;color:#ff4a4a;font:700 15px var(--w-face);letter-spacing:3px;text-shadow:0 1px 3px #000;', ''),
    tag: mk('position:fixed;right:3.5%;top:' + (L.barsPct + 2.5) + '%;z-index:9003;pointer-events:none;color:#e8f0ff;font:700 12px var(--w-face);letter-spacing:3px;text-shadow:0 1px 3px #000;text-align:right;', ''),
    banner: mk('position:fixed;left:0;right:0;bottom:' + (L.barsPct + 5) + '%;z-index:9003;pointer-events:none;text-align:center;opacity:0;transform:translateY(14px);transition:opacity .25s,transform .25s;color:#fff;font:900 34px "Arial Black",Arial,sans-serif;letter-spacing:5px;text-shadow:0 2px 6px #000,0 0 22px rgba(255,60,40,.75);'),
  };
  ui.sub = document.createElement('div'); ui.sub.style.cssText = 'font:700 15px var(--w-face);letter-spacing:4px;margin-top:8px;color:#ffd9c0;'; ui.title = document.createElement('div'); ui.banner.appendChild(ui.title); ui.banner.appendChild(ui.sub);
  ui.skip = mk('position:fixed;right:3.5%;bottom:' + (L.barsPct + 2.5) + '%;z-index:9003;pointer-events:none;color:#cfd8e8;font:700 11px var(--w-face);letter-spacing:3px;opacity:.75;text-shadow:0 1px 3px #000;', isTouchUI() ? 'TAP TO SKIP' : 'SPACE · SKIP');
  return ui;
}
function startKillReplay(killerId, weaponId) {
  const R = KILLREPLAY, L = KILLREPLAY_LOOK;
  if (KILLREPLAY_SETTINGS.mode !== 'replay' || R.active || KILLCAM.active || !killerId || killerId === myId || !isDead) return false;
  if (match && match.over) return false;
  if (!R.buf.length || R.buf.length < 12) return false;
  const lastT = R.buf[R.buf.length - 1].t, frames = R.buf.filter(f => f.t >= lastT - L.clipMs);
  if (frames.length < 12 || !frames[frames.length - 1].ids.includes(killerId) || !frames[frames.length - 1].ids.includes(myId)) return false;
  const withKiller = frames.filter(f => f.ids.includes(killerId)).length;
  if (withKiller < frames.length * 0.6) return false;                                // they were not in the picture for most of it: nothing to show from their eyes
  const clip = { frames, t0: frames[0].t, t1: frames[frames.length - 1].t, killerId };
  clip.ms = clip.t1 - clip.t0;
  Object.assign(R, { active: true, clip, u: 0, phase: 'play', lastT: performance.now(), holdLeft: L.holdMs, fadeLeft: L.fadeMs, killed: false, kick: 0, beat: 0, hitIdx: 0, firedIdx: 0, doneFov: 75 });
  R.tracers.length = 0;
  KILLCAM.active = true; KILLCAM.killerId = killerId; KILLCAM.savedCamPos = camera.position.clone(); KILLCAM.savedCamQuat = camera.quaternion.clone(); KILLCAM.startedAt = performance.now();
  window.PVP_KILLER_VIEW = true;                                                    // the ragdoll's falling-head camera gives way to this one
  document.body.classList.add('killcam-on');
  for (const id of ['death-screen', 'waiting-screen']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
  document.body.classList.add('replaying');      // the lists are away while it runs (match.css)
  R.hiddenKids = camera.children.filter(c => c.visible && !c.isLight); for (const c of R.hiddenKids) c.visible = false;   // my own gun rides on the camera
  R.hiddenBodies = []; for (const id in remoteMeshes) { const m = remoteMeshes[id]; if (m && m.visible) { R.hiddenBodies.push(m); m.visible = false; } }
  R.ghost = makeKillcamActor(currentUser?.username || 'You', 'ally', mySkin, myHair); scene.add(R.ghost);
  const kp = players[killerId] || {}, kb = gameBots.find(b => b.id === killerId);
  const wid = weaponId || kp.weaponId || (kb && kb.weaponId) || null;
  try { R.gun = wid ? makeKillerViewGun(wid, kp.weaponSkin || null, kp.wrap || null) : null; } catch (e) { R.gun = null; }
  if (R.gun) camera.add(R.gun);
  R.ui = _replayUI();
  R.killerName = String(kp.name || (kb && kb.name) || I18N.t('AN ENEMY')).toUpperCase(); R.weaponName = wid ? weaponDisplayName(wid) : '';
  const last = R.clip.frames[R.clip.frames.length - 1], ki = last.ids.indexOf(killerId) * 6, vi = last.ids.indexOf(myId) * 6;
  R.dist = Math.hypot(last.d[ki] - last.d[vi], last.d[ki + 2] - last.d[vi + 2]);
  R.head = !!(_killInfo[myId] && _killInfo[myId].head);
  R.ui.rec.textContent = I18N.t('● REC'); R.ui.tag.textContent = I18N.t('REPLAY · HOW YOU DIED');
  R.onKey = e => { if (['Space', 'Enter', 'NumpadEnter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); stopKillcam(); } };
  R.onClick = e => { e.stopImmediatePropagation(); stopKillcam(); };
  window.addEventListener('keydown', R.onKey, true); window.addEventListener('mousedown', R.onClick, true); window.addEventListener('touchstart', R.onClick, true);
  try { playSoundEvent('replay_whoosh', { volume: 0.9, minGap: 0 }); } catch (e) {}
  return true;
}
function endKillReplay() {
  const R = KILLREPLAY;
  if (!R.active) return;
  R.active = false; window.PVP_KILLER_VIEW = false;
  window.removeEventListener('keydown', R.onKey, true); window.removeEventListener('mousedown', R.onClick, true); window.removeEventListener('touchstart', R.onClick, true);
  if (R.ui) { for (const k of Object.keys(R.ui)) { const e = R.ui[k]; if (e && e.parentNode) e.parentNode.removeChild(e); } R.ui = null; }
  if (R.ghost) { scene.remove(R.ghost); try { disposeBody(R.ghost); } catch (e) {} R.ghost = null; }
  _disposeViewGun(R.gun); R.gun = null;
  document.body.classList.remove('replaying');
  for (const c of R.hiddenKids) c.visible = true; R.hiddenKids = [];
  for (const m of R.hiddenBodies) { const id = Object.keys(remoteMeshes).find(k => remoteMeshes[k] === m); if (!id || players[id]?.dead !== true) m.visible = true; } R.hiddenBodies = [];
  for (const t of R.tracers) { if (t.mesh.parent) t.mesh.parent.remove(t.mesh); t.mesh.material.dispose(); } R.tracers.length = 0;
  try { renderer.domElement.style.filter = ''; } catch (e) {}
  camera.fov = targetFOV || 75; camera.updateProjectionMatrix();
  R.clip = null; R.buf.length = 0; R.hits.length = 0; R.hpSeen = null;               // (the next life records its own)
}
function updateKillReplay(now) {
  const R = KILLREPLAY, L = KILLREPLAY_LOOK, C = R.clip;
  if (!R.active || !C) return;
  if (!isDead) { stopKillcam(); return; }                                          // a new round, a respawn: you are playing again
  const dt = Math.min(0.05, (now - R.lastT) / 1000); R.lastT = now;
  const bars = Math.min(1, (now - KILLCAM.startedAt) / 350);
  R.ui.top.style.transform = R.ui.bottom.style.transform = `scaleY(${bars.toFixed(3)})`;
  let speed = 1;
  if (R.phase === 'play') {
    speed = replaySpeed(C.ms - R.u);
    R.u = Math.min(C.ms, R.u + dt * 1000 * speed);
    if (R.u >= C.ms) { R.phase = 'hold'; _replayKill(now); }
  } else if (R.phase === 'hold') {
    speed = 0; R.holdLeft -= dt * 1000;
    if (R.holdLeft <= 0) R.phase = 'fade';
  } else {
    speed = 0; R.fadeLeft -= dt * 1000;
    R.ui.fade.style.opacity = String(Math.min(1, 1 - R.fadeLeft / L.fadeMs));
    if (R.fadeLeft <= 0) { stopKillcam(); return; }
  }
  const tc = C.t0 + R.u, K = replayAt(C, C.killerId, tc), V = replayAt(C, myId, tc);
  if (!K) return;
  // the killer's eyes, exactly: where they stood, where they looked
  const slow = Math.max(0, Math.min(1, (1 - speed) / (1 - L.slowSpeed)));
  const jitter = (1 - Math.abs(Math.sin(now * 0.013))) * 0.0016 * (1 + 2 * slow);
  camera.position.set(K.x, K.y + PLAYER_EYE_HEIGHT, K.z);
  camera.rotation.set(K.pitch + (Math.sin(now * 0.021) * jitter), K.yaw + Math.cos(now * 0.017) * jitter, 0, 'YXZ');
  if (R.punch > 0) R.punch = Math.max(0, R.punch - dt * 2.2);
  const distNow = V ? Math.hypot(K.x - V.x, K.z - V.z) : 0;
  const fov = L.fovStart + (L.fovEnd - L.fovStart) * (R.u / C.ms) - slow * Math.min(16, 0.45 * distNow) - (R.punch || 0) * L.fovPunch;   // (it pushes in on the kill, more the further away it was)
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
  if (R.ghost && V) {
    const stands = stanceAt(V.x, V.y, V.z); R.ghost.position.set(V.x, stands.y, V.z); R.ghost.rotation.y = V.yaw + Math.PI;
    R.ghost._onWall = WALL_SIDES[V.wall] || null; animateCharacterMesh(R.ghost, dt * Math.max(0.2, speed), stands.crouch, stands.slide, stands.jump);
  }
  // their gun: it kicks with every shot they fired, and flashes
  if (R.gun) {
    R.kick = Math.max(0, R.kick - dt * 7 * Math.max(0.25, speed));
    R.gun.visible = true; R.gun.position.z = -0.25 + 0.05 * R.kick; R.gun.rotation.x = 0.07 * R.kick;
  }
  const fr = C.frames;
  while (R.firedIdx < fr.length && fr[R.firedIdx].t <= tc) {                        // every sample passed since the last frame: a shot they fired, a hit that landed on me
    const f = fr[R.firedIdx++], ik = f.ids.indexOf(C.killerId);
    if (ik >= 0 && f.d[ik * 6 + 5]) _replayShot(K, tc);
  }
  while (R.hitIdx < R.hits.length && R.hits[R.hitIdx].t < C.t0) R.hitIdx++;
  while (R.hitIdx < R.hits.length && R.hits[R.hitIdx].t <= tc && R.hits[R.hitIdx].t <= C.t1 - 40) {
    const h = R.hits[R.hitIdx++];
    showHitmarker('hit'); try { playHitConfirmSound('hit'); } catch (e) {}
    if (V) { try { spawnHitParticle(new THREE.Vector3(V.x, V.y + 1.25, V.z)); } catch (e) {} }
  }
  _replayTracers(dt * Math.max(0.3, speed));
  // the look: slower is darker, closer and more drained
  R.ui.vignette.style.opacity = (0.35 + 0.65 * slow).toFixed(3);
  try { renderer.domElement.style.filter = `saturate(${(1 - 0.45 * slow).toFixed(2)}) contrast(${(1.08 + 0.1 * slow).toFixed(2)})`; } catch (e) {}
  const left = Math.max(0, (C.ms - R.u) / 1000);
  R.ui.rec.textContent = ((Math.floor(now / 500) % 2) ? '● ' : '○ ') + 'REC  -' + left.toFixed(1) + 's' + (speed < 0.99 && speed > 0 && innerWidth > 600 ? '  ×' + speed.toFixed(2) : '');
  if (slow > 0.4 && now - R.beat > 640) { R.beat = now; try { playSoundEvent('replay_thump', { volume: 0.7, minGap: 0 }); } catch (e) {} }
}
// A thin tracer from the muzzle along their line of sight, and a flash at the muzzle.
const _replayTracer = new THREE.BoxGeometry(0.02, 0.02, 3.2);
function _replayShot(K, tc) {
  const R = KILLREPLAY;
  R.kick = 1;
  const f = new THREE.Vector3(-Math.sin(K.yaw) * Math.cos(K.pitch), Math.sin(K.pitch), -Math.cos(K.yaw) * Math.cos(K.pitch));
  const eye = new THREE.Vector3(K.x, K.y + PLAYER_EYE_HEIGHT, K.z);
  const muzzle = eye.clone().addScaledVector(f, 0.9).add(new THREE.Vector3(-f.z, 0, f.x).multiplyScalar(-0.1)).add(new THREE.Vector3(0, -0.1, 0));
  try { spawnTellFlash(muzzle, { size: 0.42, ms: 110, color: 0xffd28a, far: false }); } catch (e) {}
  if (R.tracers.length > 8) { const t = R.tracers.shift(); if (t.mesh.parent) t.mesh.parent.remove(t.mesh); t.mesh.material.dispose(); }
  const m = new THREE.Mesh(_replayTracer, new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.position.copy(muzzle).addScaledVector(f, 2.2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f);
  scene.add(m); R.tracers.push({ mesh: m, dir: f, life: 0.22, max: 0.22 });
}
function _replayTracers(dt) {
  const R = KILLREPLAY;
  for (let i = R.tracers.length - 1; i >= 0; i--) {
    const t = R.tracers[i]; t.life -= dt;
    if (t.life <= 0) { if (t.mesh.parent) t.mesh.parent.remove(t.mesh); t.mesh.material.dispose(); R.tracers.splice(i, 1); }
    else { t.mesh.position.addScaledVector(t.dir, 260 * dt); t.mesh.material.opacity = 0.9 * Math.min(1, t.life / (t.max * 0.5)); }      // a streak flying at their target
  }
}
// The moment of the kill: freeze, gold marker, a boom, a red flash, the name.
function _replayKill(now) {
  const R = KILLREPLAY;
  if (R.killed) return;
  R.killed = true; R.punch = 1;
  showHitmarker('kill'); try { playHitConfirmSound('kill'); playSoundEvent('replay_boom', { volume: 1.0, minGap: 0 }); } catch (e) {}
  const fl = R.ui.flash; fl.style.transition = 'none'; fl.style.opacity = '0.55'; requestAnimationFrame(() => { fl.style.transition = 'opacity .6s'; fl.style.opacity = '0'; });
  R.ui.title.textContent = I18N.t('ELIMINATED BY {who}', { who: R.killerName });
  R.ui.sub.textContent = [R.weaponName, Math.round(R.dist) + ' m', R.head ? I18N.t('HEADSHOT') : ''].filter(Boolean).join('  ·  ').toUpperCase();
  R.ui.banner.style.opacity = '1'; R.ui.banner.style.transform = 'translateY(0)';
}

// ── 📹 KILL LOG — save your kills and replay them from 6 cameras at once ──
// Each entry: { ts, victim, weapon, frames, killerId, victimId, favorite, pinned }
let killLog = [];
const KILL_LOG_CAP = 20; // auto-cleanup keeps newest 20 (favorites/pins immune)
try {
  const saved = JSON.parse(localStorage.getItem('pvp_kill_log') || '[]');
  if (Array.isArray(saved)) killLog = saved;
  for (const kill of killLog) kill.frames = onStage(kill.frames, kill.killerId, kill.victimId);
} catch (e) {}
// Who is in the replay: the two of them and the eight nearest to where it happened. (With all hundred of a big match six kills filled the browser's
// whole store: nothing else could be saved any more, and every further kill tried again.)
function onStage(frames, killerId, victimId) {
  const last = frames?.[frames.length - 1]?.entities, spot = last?.[victimId] || last?.[killerId]; if (!spot) return frames;
  const far = id => id === killerId || id === victimId ? -1 : Math.hypot(last[id].x - spot.x, last[id].z - spot.z), ids = Object.keys(last).sort((a, b) => far(a) - far(b)).slice(0, 10);
  return frames.map(f => ({ entities: Object.fromEntries(ids.filter(id => f.entities[id]).map(id => [id, f.entities[id]])) }));
}
let _killLogSoon = 0;                       // (written a little after the kill, not in the middle of it)
window.addEventListener('pagehide', () => { if (_killLogSoon) saveKillLogToDisk(); });
function saveKillLogToDisk() {
  clearTimeout(_killLogSoon); _killLogSoon = 0;
  try { localStorage.setItem('pvp_kill_log', JSON.stringify(killLog)); }
  catch (e) { /* quota — drop oldest non-favorite and retry once */
    const i = killLog.map((k,idx)=>({k,idx})).reverse().find(o=>!o.k.favorite && !o.k.pinned);
    if (i) { killLog.splice(i.idx, 1); try { localStorage.setItem('pvp_kill_log', JSON.stringify(killLog)); } catch(e2){} }
  }
}
function rd(n) { return Math.round(n * 100) / 100; } // round to 2dp to shrink storage

// ── Was this an explosion, or a shot? ──────────────────────────────────────
// PROJECTILE_KIND_BY_ID says what each weapon fires and splashRadius that it detonates. Support items have no such table: their names are
// tested a word at a time. ("cannon" and "launcher" are not in the list: they are shapes of tube, and a Confetti Cannon does not explode.)
const EXPLOSIVE_KILL_WORDS = new Set([
  'explosive', 'explosives', 'grenade', 'grenades', 'bomb', 'bombs', 'nuke',
  'dynamite', 'mine', 'rocket', 'missile', 'frag', 'c4', 'mortar', 'artillery',
  'firework', 'fireworks', 'claymore',
]);
function namedAsExplosive(id, type) {
  return (String(id || '') + ' ' + String(type || '')).toLowerCase()
    .split(/[^a-z0-9]+/)
    .some(w => EXPLOSIVE_KILL_WORDS.has(w));
}
function isExplosiveKill(weaponId, wpn, sup) {
  if (wpn) {
    const k = projectileKind(weaponId, wpn);
    if (k === 'grenade' || k === 'rocket' || wpn.splashRadius) return true;
    // The Boombow fires a bolt that detonates: the projectile is not the blast.
    return namedAsExplosive(weaponId, wpn.type);
  }
  if (sup) return namedAsExplosive(weaponId, sup.type);
  return false;
}

// What somebody of that name wears: one of the cast, or a drawn character ("Nova", "Nova 2").
function lookOfName(name) {
  const cast = window.CHAT_CAST || {}, id = Object.keys(cast).find(k => cast[k].name === name);
  return TEAMMATE_SKINS[id] || SKINS.find(s => s.id !== 'default' && s.name === String(name).replace(/ \d+$/, ''))?.id || 'default';
}
function saveKillReplay(victimId, weaponId) {
  if (!KILLCAM.buf.length) return;
  // Deep-copy + round the recent frames so storage stays compact
  const frames = onStage(KILLCAM.buf, myId, victimId).map(f => ({
    entities: Object.fromEntries(Object.entries(f.entities).map(([id, e]) =>
      [id, { x: rd(e.x), y: rd(e.y), z: rd(e.z), rotY: rd(e.rotY||0), rotX: rd(e.rotX||0), wall: e.wall }])),
  }));
  const victimName = players[victimId]?.name || 'Enemy';
  // A skinned melee comes with the SKIN's id, which is in none of the three tables: resolve it back to the melee it is and keep the skin's
  // name for the label. A base id wins the lookup, because some skins share one with a real melee ('hatchet' is also worn on the combat axe).
  let melee = MELEE_ITEMS.find(m => m.id === weaponId);
  const mskin = melee ? null : BASIC_MELEE_SKINS.find(s => s.id === weaponId);
  if (mskin) melee = MELEE_ITEMS.find(m => m.id === mskin.skinFor);
  const wpn = WEAPONS.find(w => w.id === weaponId);
  const sup = SUPPORT_ITEMS.find(s => s.id === weaponId);
  const wname = wpn?.name || mskin?.name || melee?.name || sup?.name || (weaponId || 'weapon');
  // 🏷️ Classify the kill so the Kill Log can flex distinctive bragging graphics.
  let kind = 'gun';
  if (melee) kind = 'melee';
  else if (isExplosiveKill(weaponId, wpn, sup)) kind = 'explosive';
  // Slide-kill = the player was mid-slide when the kill landed. Pure swagger.
  const slide = !!(window._slideUntil && Date.now() < window._slideUntil);
  // Simple "score" heuristic: # of frames where target was alive (longer chase = higher)
  const score = frames.length;
  killLog.unshift({ ts: Date.now(), victim: victimName, weapon: wname, mapId: activeMapName,
                    frames, killerId: myId, victimId, favorite: false, pinned: false, score,
                    kind, slide });
  autoCleanupKillLog();
  _killLogSoon ||= setTimeout(saveKillLogToDisk, 2500);
}
// 🤖 Keep newest KILL_LOG_CAP, but never evict favorited or pinned entries.
function autoCleanupKillLog() {
  // Sort so pinned float to the top, then newest first
  killLog.sort((a, b) => (b.pinned - a.pinned) || (b.ts - a.ts));
  if (killLog.length <= KILL_LOG_CAP) return;
  // Remove the oldest non-protected entries until under cap
  for (let i = killLog.length - 1; i >= 0 && killLog.length > KILL_LOG_CAP; i--) {
    if (!killLog[i].favorite && !killLog[i].pinned) killLog.splice(i, 1);
  }
}

const THEATER = { active: false };           // the replay from six cameras: kill-theater.js, fetched when somebody watches one

// 🏋️ Weapon weights — how much the equipped item slows your move speed.
// 0 = no penalty (fast), 1 = -100% (frozen). Floor of 0.15 enforced.
// Override per-weapon by adding `weight: 0.x` in the item definition.
// Defaults are heuristic from type / damage / mag size:
const FIXED_WEIGHTS = {                                         // set by hand
  fists: 0.00, knife: 0.05, baguette: 0.02, screwdriver: 0.05,
  minigun: 0.40, m134: 0.55, gau19: 0.50, mk44: 0.45,
  barrett: 0.45, amr: 0.45, rpd: 0.30,
  flamethrower: 0.35, mortar_rifle: 0.40, gravity_launcher: 0.35,
  grenade_launcher: 0.30, sledge: 0.30, titan_hammer: 0.45, gravity_hammer: 0.30,
  fire_axe: 0.20, combat_axe: 0.18, chainsaw: 0.25, lightsabre: 0.05,
  riot_shield: 0.20, vampire_blade: 0.10, katana: 0.08, sabre: 0.06,
  spear: 0.10, bat: 0.05, crowbar: 0.05, hatchet: 0.07, machete: 0.06,
  shovel: 0.15, fire_poker: 0.06, meat_cleaver: 0.10,
  void_harvester: 0.55, nebula_mortar: 0.50, storm_core: 0.40, prism_engine: 0.30,
  pinball_launcher: 0.40, seismic_hammer: 0.45, harpoon_gun: 0.30,
};
function getDefaultWeaponWeight(item) {
  if (!item) return 0;
  const id = item.id;
  if (FIXED_WEIGHTS[id] != null) return FIXED_WEIGHTS[id];
  // Secondaries: light by default
  if (item.slot === 'secondary') return 0.05;
  // Melees: tiny default
  if (item.range != null && item.cooldown != null && !item.slot) return 0.07; // melee
  // Support items: usually light unless they're huge
  if (item.uses != null && item.cooldown && !item.slot) return 0.05;
  // Primaries: scale with damage * mag
  const dmg = item.damage || 20;
  const mag = item.mag || 30;
  // Loosely: 6 × 30 = 180 → 0.10. 95 × 5 = 475 → ~0.20. 100 × 12 = 1200 → ~0.30.
  const raw = (dmg * mag) / 5000;
  return Math.max(0.05, Math.min(0.40, raw));
}
const dir = new THREE.Vector3(), moveFwd = new THREE.Vector3(), moveRight = new THREE.Vector3();
const BOUNDS = 48;
function getMapBounds() {
  const b = MAP_BOUNDS[activeMapName];
  if (b) return Math.max(b.halfX, b.halfZ);
  return BOUNDS;
}
function getMapBoundsRect() {
  const b = MAP_BOUNDS[activeMapName];
  if (b) return b;
  const fallback = getMapBounds();
  return { halfX: fallback, halfZ: fallback };
}
function isOutOfBoundsXZ(x, z) {
  // The Towers are walled, roofed rooms: there is no edge to fall off, and the old ring-out line sat ON the wall,
  // so bots spawned against it died on the spot, over and over, and the player's respawn went with them.
  if (M4_TOWER_MAP_NAMES.has(activeMapName)) return false;
  const b = getMapBoundsRect();
  // A void edge is not a line you die on: you walk off the floor and fall, and the fall kills you (isPlayerFallenOff).
  // This is only the far backstop, well out under the map.
  const m = MAP_VOID[activeMapName] ? MAP_VOID[activeMapName].far : 0;
  return Math.abs(x) > b.halfX + m || Math.abs(z) > b.halfZ + m;
}
// Bots have no falling to do: they are killed at the edge of the floor, as they always were.
function isBotOutOfBoundsXZ(x, z) {
  if (M4_TOWER_MAP_NAMES.has(activeMapName)) return false;
  const b = getMapBoundsRect();
  return Math.abs(x) > b.halfX || Math.abs(z) > b.halfZ;
}
// Fallen off the edge of a map with a void and dropped past the point of no return.
function isPlayerFallenOff() {
  const v = MAP_VOID[activeMapName];
  return !!v && camera.position.y < v.killY;
}

function updateAdminBuilderFreeCam(dt) {
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const up = new THREE.Vector3(0, 1, 0);
  dir.set(0, 0, 0);
  if (keys['KeyW'] || joyDir.y < -0.15) dir.add(fwd);
  if (keys['KeyS'] || joyDir.y >  0.15) dir.sub(fwd);
  if (keys['KeyA'] || joyDir.x < -0.15) dir.sub(right);
  if (keys['KeyD'] || joyDir.x >  0.15) dir.add(right);
  if (keys['Space'] || window._mobileJump) dir.add(up);
  if (keys['ShiftLeft'] || keys['ShiftRight'] || keys['ControlLeft'] || keys['ControlRight'] || window._mobileCrouch) dir.sub(up);
  if (dir.lengthSq() > 0.001) {
    dir.normalize();
    const fast = keys['AltLeft'] || keys['AltRight'] ? 2.2 : 1;
    const speed = 18 * fast;
    camera.position.addScaledVector(dir, speed * dt);
    const bound = getMapBounds() + 40;
    camera.position.x = Math.max(-bound, Math.min(bound, camera.position.x));
    camera.position.y = Math.max(0.25, Math.min(80, camera.position.y));
    camera.position.z = Math.max(-bound, Math.min(bound, camera.position.z));
  }
  playerYVel = 0;
  slamState = null;
}

function updateGrappleRide(dt) {
  if (!_grappleRide) return false;
  if(thornRooted()){_grappleRide=null;return false;}
  const now = Date.now();
  const dest = _grappleRide.dest;
  const delta = dest.clone().sub(camera.position);
  const dist = delta.length();
  if (dist < 0.45 || now > _grappleRide.until) {
    camera.position.copy(dest);
    resolveWallCollisions();
    camera.position.y = Math.max(camera.position.y, getGroundEyeY(camera.position.x, camera.position.z, camera.position.y));
    playerYVel = 0;
    slamState = null;
    _grappleRide = null;
    return false;
  }

  const stepLen = Math.min(dist, 72 * dt);
  const step = delta.multiplyScalar(stepLen / dist);
  const steps = Math.min(24, Math.max(1, Math.ceil(stepLen / 0.30)));
  for (let i = 0; i < steps; i++) {
    camera.position.x += step.x / steps;
    camera.position.y += step.y / steps;
    camera.position.z += step.z / steps;
    resolveWallCollisions();
  }
  _extVel.x = 0; _extVel.z = 0; window._blastCarry = false;
  playerYVel = 0;
  slamState = null;
  if (now >= (window._nextGrappleRideFx || 0)) {
    window._nextGrappleRideFx = now + 60;
    spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 0.85), 0.42, 0x99eeff);
  }
  if (isOutOfBoundsXZ(camera.position.x, camera.position.z)) {
    killLocalOutOfBounds(window._lastAirBlastBy || null);
    _grappleRide = null;
    return false;
  }
  return true;
}

// A melee weapon in your hands does not make you any quicker (it used to: one and a half times, the knife twice). Only a motor that is revved up does.
function equippedMeleeMoveMult(item) {
  if (meleeAbilityBuff?.type !== 'revup') return 1;
  return meleeAbilityBuff.hold ? (chainsawFuel > 0 ? (item?.ability?.moveBoost ?? 1) : 1) : 3;
}

