// 🛋️ The lobby: no weapons, two bare fists that cannot hit anything, and a bar along the bottom — WEAPONS (your loadout,
// and each weapon's skins and wraps), BACKPACK (your boxes) and SETTINGS. Keys 1, 2, 3, because the mouse is locked while
// you walk about. The weapon bins that used to stand here are in the Shooting Range now.
(function () {
  'use strict';
  const unarmed = () => inLobby && gameStarted;
  let bar = null, backpack = null, fists = null, lastClass = false;

  // ── the fists (first person only; nothing here ever hits) ──
  function buildFistPair() {
    const M = _vmArmMats();
    const one = () => {
      const g = new THREE.Group();
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.068, 0.082), M.hand);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.082, 0.62), M.f);
      arm.position.z = 0.04 + 0.31;
      g.add(hand, arm);
      g.traverse(o => { o.userData.vmHand = true; o.castShadow = false; });
      camera.add(g);
      return g;
    };
    fists = [one(), one()];
    refreshViewArms();
  }
  const elbow = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1);
  function placeFists() {
    if (!fists) buildFistPair();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov || 75) / 2), aspect = camera.aspect || 1.6;
    const amp = Math.min(1, armSwing.move) * (1 - armSwing.air), t = performance.now() * 0.001;
    const wide = Math.min(0.52, 0.34 + aspect * 0.12);
    fists.forEach((g, i) => {
      const side = i ? 1 : -1, s = Math.sin(armSwing.phase) * side;
      const d = 0.55 + s * amp * 0.07;
      const x = side * wide, y = -0.70 + s * amp * 0.12 + Math.sin(t * 1.8 + i) * 0.012 + armSwing.air * 0.18;
      g.position.set(x * d * tan * aspect, y * d * tan, -d);
      elbow.set(side * 1.0 * 0.34 * tan * aspect, -1.9 * 0.34 * tan, -0.34);
      g.quaternion.setFromUnitVectors(zAxis, elbow.sub(g.position).normalize());
      g.visible = true;
    });
  }
  // Called just before the frame is drawn. In the lobby it hides whatever is in your hands and shows the fists; it returns
  // what it hid, so the caller can put it back after drawing (nothing else has to know the lobby disarmed you).
  function beforeRender() {
    const on = unarmed() && !SOCIAL_VIEW.mode && !window.PVP_LOBBY_CASE?.active;   // (a box opening has the stage to itself)
    if (!on) { if (fists) for (const f of fists) f.visible = false; return []; }
    placeFists();
    const hidden = camera.children.filter(o => o.visible && !(o instanceof THREE.Light) && !fists.includes(o));
    for (const o of hidden) o.visible = false;
    return hidden;
  }

  // ── the bar ──
  function button(label, key, run) {
    const b = document.createElement('button');
    b.type = 'button';
    const k = document.createElement('kbd'); k.textContent = key;
    const text = document.createElement('span'); text.textContent = label;
    b.append(k, text);
    bindTap(b, run);
    return b;
  }
  const open = {
    weapons() { closeBackpack(); closeOtherDialogs(); showLoadoutScreen('swap'); },
    backpack() { closeOtherDialogs('backpack-panel'); showBackpack(); },
    settings() { closeBackpack(); openSettingsHub(); },
    sushi() { closeBackpack(); window.Sushi?.toggle(); },          // on sushigamelab.com: back to the site, rankings, language, account
  };
  function buildBar() {
    bar = document.createElement('nav');
    bar.id = 'lobby-bar';
    bar.setAttribute('aria-label', 'Lobby menu');
    bar.append(button('WEAPONS', '1', open.weapons), button('BACKPACK', '2', open.backpack), button('SETTINGS', '3', open.settings));
    if (window.Sushi) {
      const b = button('SUSHI', '4', open.sushi);
      b.id = 'lobby-sushi-btn';
      b.insertAdjacentHTML('beforeend', '<img src="/logo.svg" alt="" width="26" height="26">');
      bar.append(b);
    }
    document.body.appendChild(bar);
  }
  function tick() {
    const on = !!unarmed();
    if (on !== lastClass) { lastClass = on; document.body.classList.toggle('lobby-unarmed', on); if (on) { shooting = false; if (isADS) setADS(false); } }
    if (on && !bar) buildBar();
    if (bar) {
      const show = on && !anyDialogOpen() && !isLoadoutOpen() && !window.PVP_LOBBY_CASE?.active;
      if (bar.hidden === show) bar.hidden = !show;
    }
    if (!on) closeBackpack();
  }
  // 1 / 2 / 3. Returns true if the key was the lobby's (the weapon slots must not also act on it).
  function key(code) {
    if (!unarmed()) return false;
    const name = { Digit1: 'weapons', Digit2: 'backpack', Digit3: 'settings', Digit4: window.Sushi ? 'sushi' : undefined }[code];
    if (name && !isLoadoutOpen() && !window.PVP_LOBBY_CASE?.active && document.activeElement?.tagName !== 'INPUT') {
      releasePointer();
      open[name]();
    }
    return true;
  }

  // ── the backpack ──
  const itemOf = id => WEAPONS.find(x => x.id === id) || MELEE_ITEMS.find(x => x.id === id) || SUPPORT_ITEMS.find(x => x.id === id);
  const kindOf = id => WEAPONS.some(x => x.id === id) ? 'gun' : MELEE_ITEMS.some(x => x.id === id) ? 'melee' : 'support';
  function closeBackpack() { if (backpack) backpack.style.display = 'none'; }
  function ownedWraps() {
    return (currentUser?.skinInventory || []).map(line => PVP_WRAP_BOX.parse(line)).filter(Boolean)
      .filter(p => itemOf(p.item) && WEAPON_SKINS_BY_ID[p.wrap]);
  }
  function showBackpack() {
    if (!backpack) {
      backpack = document.createElement('section');
      backpack.id = 'backpack-panel';
      backpack.setAttribute('role', 'dialog');
      backpack.setAttribute('aria-label', 'Backpack');
      for (const ev of ['keydown', 'keyup', 'mousedown', 'click', 'wheel', 'touchstart', 'touchmove']) backpack.addEventListener(ev, e => e.stopPropagation());
      backpack.addEventListener('keydown', e => { if (e.key === 'Escape') closeBackpack(); });
      document.body.appendChild(backpack);
    }
    backpack.style.display = 'flex';
    releasePointer();
    render();
  }
  function render() {
    const admin = !!currentUser?.isAdmin;
    const count = id => admin ? '∞' : (currentUser?.skinCasePacks?.[id] || 0);
    const boxes = [
      { id: PVP_WRAP_BOX.ID, name: 'Wrap Box', about: 'One wrap for one of your weapons.', cost: PVP_WRAP_BOX.COST, accent: '#ff8fc4',
        buy: () => buyWrapBox(), open: () => openWrapBox() },
      ...Object.entries(CLIENT_SKIN_CASES).filter(([, c]) => c.defs().length).map(([id, c]) => ({
        id, name: c.name, about: 'One weapon skin.', cost: c.cost, accent: c.accent, buy: () => buySkinCase(id), open: () => openSkinCase(id) })),
    ];
    const wraps = ownedWraps();
    backpack.innerHTML = `<header><h2>BACKPACK</h2><span class="bp-donuts">${escHtml(String(money(currentUser?.credits ?? 0)))}</span><button type="button" data-close aria-label="Close">✕</button></header>
      <div class="bp-body">
        <div class="bp-boxes">${boxes.map((b, i) => `<article style="--accent:${b.accent}">
          <div class="bp-crate" aria-hidden="true"></div>
          <h3>${escHtml(b.name)}</h3><p>${escHtml(b.about)}</p>
          <p class="bp-count"><span>Unopened</span> <b>${count(b.id)}</b></p>
          <div class="bp-actions"><button type="button" data-open="${i}" ${count(b.id) ? '' : 'disabled'}>OPEN</button>
          <button type="button" data-buy="${i}">BUY · ${escHtml(String(money(b.cost)))}</button></div></article>`).join('')}</div>
        <h3 class="bp-head">YOUR BOX WRAPS</h3>
        ${wraps.length ? `<div class="bp-wraps">${wraps.map((p, i) => {
          const wrap = WEAPON_SKINS_BY_ID[p.wrap], on = equippedWraps[p.item] === p.wrap;
          return `<button type="button" data-wear="${i}" aria-pressed="${on}" style="--accent:${rarityCss(PVP_WRAP_BOX.WRAPS[p.wrap])}">
            <i style="background:linear-gradient(90deg,${wrap.sw[0]} 0 50%,${wrap.sw[1]} 50%)"></i><b data-no-i18n>${escHtml(wrap.name)}</b><span data-no-i18n>${escHtml(itemOf(p.item).name)}</span>
            <em>${on ? 'WEARING' : 'WEAR'}</em></button>`;
        }).join('')}</div>` : '<p class="bp-empty">Open a Wrap Box to get your first one.</p>'}
      </div>`;
    backpack.querySelector('[data-close]').onclick = closeBackpack;
    backpack.querySelectorAll('[data-buy]').forEach(el => el.onclick = async () => { await boxes[+el.dataset.buy].buy(); render(); });
    backpack.querySelectorAll('[data-open]').forEach(el => el.onclick = async () => {
      closeBackpack();                                                          // the box opens out in the lobby
      if (window.PVP_LOBBY_CASE) PVP_LOBBY_CASE.after = showBackpack;
      const done = await boxes[+el.dataset.open].open();
      if (!done) { if (window.PVP_LOBBY_CASE) PVP_LOBBY_CASE.after = null; showBackpack(); }
    });
    backpack.querySelectorAll('[data-wear]').forEach(el => el.onclick = () => {
      const p = wraps[+el.dataset.wear];
      setItemWrap(kindOf(p.item), p.item, equippedWraps[p.item] === p.wrap ? '' : p.wrap);
      render();
    });
  }

  async function wrapBoxRequest(path) {
    if (!currentUser || currentUser.guest) { alert('Log in first.'); return null; }
    const r = await authRequest(path, { username: currentUser.username, password: currentUser.password });
    if (!r || r.error) { alert(r?.error || 'shop error'); return null; }
    currentUser.credits = r.credits ?? currentUser.credits;
    currentUser.skinCasePacks = r.skinCasePacks || currentUser.skinCasePacks;
    currentUser.skinInventory = r.skinInventory || currentUser.skinInventory;
    updateUserInfoBar();
    return r;
  }
  async function buyWrapBox() {
    if (!currentUser || currentUser.guest) { alert('Log in first.'); return false; }
    if (!currentUser.isAdmin && (currentUser.credits ?? 0) < PVP_WRAP_BOX.COST) { alert('Not enough donuts.'); return false; }
    if (!await uiConfirm(`Buy one Wrap Box for ${money(PVP_WRAP_BOX.COST)}?`)) return false;
    return !!await wrapBoxRequest('/shop/buy-wrap-box');
  }
  let opening = false;
  async function openWrapBox() {
    if (opening || window.PVP_LOBBY_CASE?.active || !inLobby) return false;
    opening = true;
    try {
      const r = await wrapBoxRequest('/shop/open-wrap-box');
      if (!r) return false;
      const wrap = WEAPON_SKINS_BY_ID[r.wrap], item = itemOf(r.item);
      if (!wrap || !item) return false;
      const prize = { ...wrap, rarity: r.rarity, name: wrap.name + ' · ' + item.name, weapon: r.item, newLabel: 'NEW WRAP',
        onEquip: () => setItemWrap(kindOf(r.item), r.item, r.wrap) };
      if (!window.PVP_LOBBY_CASE?.show(prize, false, { name: 'Wrap Box', accent: '#ff8fc4' })) alert(prize.name);
      return true;
    } catch (e) { console.warn('[wrap box]', e); return false; }
    finally { opening = false; }
  }

  window.PVP_LOBBY_MENU = { tick, key, beforeRender, openBackpack: open.backpack, get unarmed() { return !!unarmed(); } };
})();
