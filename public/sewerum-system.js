// 💉 THE SEWERUM IN A MATCH: the shot you give yourself, and what it looks like.
//
// The rules are public/sewerum-rules.js (the server has the very same file and decides). Here: pressing the button asks the server (`useSewerum`), the server's
// answer (`sewerumState`) puts the shield on whoever got it (everybody in the room hears it, so a shield is seen on others too), and every frame
// draws the shield bar under the health bar and a green cage round whoever has one. Damage takes the shield first: that is done where the damage is
// taken (applyEnvironmentDamage, applyBotDamageToPlayer), through PVP_SEWERUM.damage.
(() => {
  'use strict';
  const rules = window.PVP_SEWERUM;
  if (!rules) return;
  const $ = id => document.getElementById(id);
  const revisions = new Map();
  let pendingAt = 0, lastShield = 0, status = null, pips = [];

  // The button (trySupport in strikes.js): one dose, if there is one, nothing is running and the wait is over.
  function use(item, unlimited) {
    const me = players[myId], now = Date.now();
    if (!me || inLobby || now - pendingAt < 2500) return;
    const s = rules.tick(me, now);
    if (s.shield > 0 || now < s.readyAt || (!unlimited && s.left <= 0)) return;
    pendingAt = now;
    startUseAnim('support', item, 'inject');
    socket.emit('useSewerum');
  }
  function reset() { pendingAt = 0; lastShield = 0; }

  socket.on('sewerumState', data => {
    const me = players[data?.targetId];
    if (!me || !Number.isSafeInteger(data.revision) || data.revision <= (revisions.get(data.targetId) || 0)) return;
    revisions.set(data.targetId, data.revision);
    rules.restore(me, data);
    if (data.targetId !== myId) return;
    pendingAt = 0;
    const idx = SUPPORT_ITEMS.findIndex(x => x.id === 'sewerum');
    if (idx >= 0) supportUses[idx] = data.left;
    if (data.accepted === false) showAnnouncement('SEWERUM', 'Not ready', '#67e6a0', 900);
    else if (data.accepted && data.shield > 0) playSoundEvent('heal', { volume: .7, minGap: 200 });
    updateAmmoHUD();
  });

  function find() {
    status = $('sewerum-status');
    pips = status ? [...status.querySelectorAll('.sewerum-pip')] : [];
  }
  function update() {
    const now = Date.now(), me = players[myId];
    if (!status) find();
    if (status) {
      const s = me?._sewerum ? rules.tick(me, now) : null, held = activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'sewerum';
      const waiting = !!s && s.readyAt > now, shielded = !!s && s.shield > 0;
      const visible = gameStarted && !isDead && !inLobby && (shielded || waiting || held);
      status.hidden = !visible;
      if (visible) {
        const left = s ? s.left : rules.doses, shield = s ? s.shield : 0;
        status.classList.toggle('on', shielded);
        status.classList.toggle('ending', shielded && s.until - now < 1000);
        if (shield < lastShield - 0.5) { status.classList.remove('hit'); void status.offsetWidth; status.classList.add('hit'); }
        pips.forEach((p, i) => p.classList.toggle('spent', i >= left));
        $('sewerum-value').textContent = shielded ? Math.ceil(shield) : (left <= 0 ? 'EMPTY' : waiting ? 'WAIT' : 'READY');
        $('sewerum-time').textContent = shielded ? ((s.until - now) / 1000).toFixed(1) + 's' : waiting && left > 0 ? Math.ceil((s.readyAt - now) / 1000) + 's' : '';
        $('sewerum-fill').style.width = (shield / rules.capacity * 100) + '%';
        $('sewerum-wait').style.width = !shielded && waiting ? Math.max(0, (s.readyAt - now) / rules.cooldown * 100) + '%' : '0%';
      }
      lastShield = me?._sewerum?.shield || 0;
      $('health-bar')?.classList.toggle('shielded', !!status && !status.hidden && status.classList.contains('on'));
      if (held && s) $('ammo-reserve').textContent = now < s.readyAt ? `READY IN ${Math.ceil((s.readyAt - now) / 1000)}s` : 'DOSES';
    }
    // a green cage round whoever has a shield (you do not see your own)
    for (const [id, mesh] of Object.entries(remoteMeshes)) {
      const p = players[id], active = id !== myId && gameStarted && !inLobby && !p?.dead && p?._sewerum && rules.tick(p, now).shield > 0;
      if (active && !mesh._sewerumFx) {
        const fx = new THREE.Mesh(new THREE.CylinderGeometry(.52, .43, 1.35, 8, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x67e6a0, wireframe: true, transparent: true, opacity: .28, depthWrite: false }));
        fx.position.y = .95; fx.userData.eqFx = true; fx.raycast = () => {}; mesh.add(fx); mesh._sewerumFx = fx;
      }
      if (mesh._sewerumFx) { mesh._sewerumFx.visible = !!active; if (active) mesh._sewerumFx.material.opacity = .2 + .14 * p._sewerum.shield / rules.capacity; }
    }
  }
  eachFrame('sewerum', update, 'swap portals');
  window.PVP_SEWERUM_UI = { use, reset };
})();
