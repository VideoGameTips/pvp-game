// The two finisher packs of finisher-catalog.js: their place in the Skins finisher picker and their cards in the shop.
// How the 48 moves look is in finisher-packs.js, which comes with the skins.
(() => {
  'use strict';
  const CAT = window.PVP_FINISHER_PACKS;
  // ── on the list of finishers, owned with their pack ──
  const owns = id => { const pack = CAT.packOf(id); return !pack || ownsSkin(pack.id); };
  for (const pack of CAT.PACKS) for (const [id, name, rarity, title, color, desc] of pack.list) { FINISHERS.push({ id, name, title, color, desc, extra: true, pack: pack.id, rarity }); FINISHER_IDS.push(id); }
  try { const saved = localStorage.getItem('pvp_finisher'); if (CAT.ids.includes(saved)) myFinisher = saved; } catch (e) {}     // (the server checks it is owned)
  const baseSet = setMyFinisher;
  setMyFinisher = function (id) { if (!owns(id)) return; return baseSet.apply(this, arguments); };
  const baseChoice = finisherChoiceOf;
  finisherChoiceOf = function (killerId) { const v = baseChoice.apply(this, arguments); return v && killerId === myId && !owns(v) ? null : v; };
  const label = f => `${f.name} · ${f.rarity.toUpperCase()}${owns(f.id) ? '' : ' ('+I18N.t('locked')+')'}`;
  const baseSkins = openSkinsPanel;
  openSkinsPanel = function () {
    const r = baseSkins.apply(this, arguments), select = document.getElementById('finisher-select');
    if (select && !select.dataset.packs) {
      select.dataset.packs = '1';
      for (const pack of CAT.PACKS) {
        const group = document.createElement('optgroup'); group.label = pack.name + (ownsSkin(pack.id) ? '' : ` (${I18N.t('locked')})`);
        for (const [id] of pack.list) { const o = select.querySelector(`option[value="${id}"]`); if (o) { o.textContent = label(FINISHERS.find(f => f.id === id)); group.appendChild(o); } }
        select.appendChild(group);
      }
      select.addEventListener('change', () => {
        const pack = CAT.packOf(select.value), desc = document.getElementById('finisher-desc');
        if (pack && desc && !owns(select.value)) desc.textContent = `${FINISHERS.find(f => f.id === select.value).desc} Locked: buy ${pack.name} in the shop (Bundles) to equip it. PREVIEW works.`;
      });
    }
    return r;
  };
  async function buyFinisherPack(packId) {
    const pack = CAT.PACKS.find(p => p.id === packId);
    if (!currentUser) { alert('Log in first.'); return false; }
    if (!pack || ownsSkin(pack.id)) return false;
    if ((currentUser.credits ?? 0) < pack.price) { alert(`Not enough donuts.\nThe pack costs ${money(pack.price)} · You have ${currentUser.credits ?? 0}`); return false; }
    if (!await uiConfirm(`Unlock ${pack.name} for ${money(pack.price)}?\n\n24 finishers to equip in Skins → Finisher.`)) return false;
    const r = await authRequest('/shop/finisher-pack', { username: currentUser.username, password: currentUser.password, packId });
    if (!r || r.error) { alert(r?.error || 'The shop did not answer. Try again.'); return false; }
    currentUser.skinInventory = r.skinInventory || currentUser.skinInventory; currentUser.credits = r.credits ?? currentUser.credits;
    updateUserInfoBar(); alert(`Unlocked ${pack.name}. Equip one in Skins → Finisher.`);
    return true;
  }
  const TINT = { rare: '#55b8ff', epic: '#c479ff', legendary: '#ffc83a' };
  const baseBundles = renderShopBundles;
  renderShopBundles = function (body) {
    const r = baseBundles.apply(this, arguments);
    for (const pack of [...CAT.PACKS].reverse()) {
      const card = document.createElement('div'); card.className = 'shop-bundle'; card.dataset.finisherPack = pack.id;
      const count = k => pack.list.filter(f => f[2] === k).length;
      card.innerHTML = `<h3>Finisher Pack: ${pack.name}</h3><p class="catalog-status">24 ELIMINATION EFFECTS · ${count('rare')} RARE · ${count('epic')} EPIC · ${count('legendary')} LEGENDARY</p>`
        + `<div class="bundle-contents">${pack.list.map(f => `<button type="button" data-finisher-try="${f[0]}" style="border-color:${TINT[f[2]]}" title="${f[5]}">${f[1]}</button>`).join('')}</div>`
        + `<p class="catalog-status">Tap one to preview it when you are in the game.</p>`
        + (ownsSkin(pack.id) ? '<div class="catalog-status">OWNED</div>' : `<button class="shop-buy-bundle">UNLOCK / ${catalogPrice(pack.price)}</button>`);
      card.querySelector('.shop-buy-bundle')?.addEventListener('click', async () => { if (await buyFinisherPack(pack.id)) renderShop(); });
      card.querySelectorAll('[data-finisher-try]').forEach(b => b.addEventListener('click', () => {
        if (!gameStarted) { alert('Previews play on a dummy in front of you once you are in the game.'); return; }
        const screen = document.getElementById('shop-screen'); if (screen) screen.style.display = 'none';
        whenLooks('skins', () => previewFinisher(b.dataset.finisherTry));
      }));
      body.prepend(card);
    }
    return r;
  };
  window.PVP_FINISHER_SHOP = { buy: buyFinisherPack, owns };
})();
