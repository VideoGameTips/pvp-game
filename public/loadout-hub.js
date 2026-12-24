// The loadout screen: four shelves (main weapon, second weapon, melee, utility), one tap each, then READY.
// What is chosen stays in game.js (selectedPrimaryIdx … or, between two rounds, liveLoadoutDraft); this draws it and changes it.
// Stars and saved kits are kept in the browser, for every player apart (pvp.loadout.v1.…).
const LOADOUT_SLOTS = [
  { id: 'primary', key: 'p', kind: 'gun', label: 'Primary', items: WEAPONS, fits: w => w.slot !== 'secondary' && !w.ddayOnly && !w.modeOnly },
  { id: 'secondary', key: 's', kind: 'gun', label: 'Secondary', items: WEAPONS, fits: w => w.slot === 'secondary' && !w.ddayOnly && !w.modeOnly },
  { id: 'melee', key: 'm', kind: 'melee', label: 'Melee', items: MELEE_ITEMS, fits: () => true },
  { id: 'support', key: 'u', kind: 'support', label: 'Utility', items: SUPPORT_ITEMS, fits: () => true },
];
const loadoutPage = () => document.getElementById('loadout-screen');
const slotList = slot => document.getElementById(`loadout-${slot.id}-list`);
const adminItemOpen = id => id === 'hellfire' || id === 'omega_pistol' ? !!currentUser?.isAdmin : adminPassActive() || !!currentUser?.unlocks?.includes(id);
const canCarry = w => w.adminItem ? adminItemOpen(w.id) : isOwned(w.id);
let loadoutStep = 0;

function setLoadoutPick(key, i) {
  if (liveLoadoutDraft) liveLoadoutDraft[key] = i;
  else if (key === 'p') selectedPrimaryIdx = i; else if (key === 's') selectedSecondaryIdx = i; else if (key === 'm') selectedMeleeIdx = i; else selectedSupportIdx = i;
}

// ── Stars and saved kits ──
const loadoutProfileKey = () => 'pvp.loadout.v1.' + (currentUser?.username ? 'user.' + currentUser.username.toLowerCase() : 'guest');
function loadoutProfile() {
  let data = null; try { data = JSON.parse(localStorage.getItem(loadoutProfileKey())); } catch (e) {}
  return {
    favorites: Array.isArray(data?.favorites) ? data.favorites : [],
    kits: Array.isArray(data?.kits) ? data.kits.filter(k => typeof k?.name === 'string' && ['p', 's', 'm', 'u'].every(key => typeof k[key] === 'string')) : [],
  };
}
function keepLoadoutProfile(profile) {
  try { localStorage.setItem(loadoutProfileKey(), JSON.stringify(profile)); return true; } catch (e) { return false; }
}
const MAX_KITS = 12;
function saveKit(rawName, kit) {                               // returns what is wrong, or ''
  const name = rawName.trim(), profile = loadoutProfile();
  if (!name) return 'Enter a kit name.';
  if (profile.kits.some(k => k.name.toLowerCase() === name.toLowerCase())) return 'That kit name is already in use.';
  if (profile.kits.length >= MAX_KITS) return 'Delete a saved kit to make room.';
  profile.kits.push({ ...kit, name });
  return keepLoadoutProfile(profile) ? '' : 'Could not save this kit on this device.';
}
function deleteKit(name) {
  const profile = loadoutProfile();
  profile.kits = profile.kits.filter(k => k.name !== name);
  return keepLoadoutProfile(profile);
}
window.PVP_LOADOUT_HUB = { saveKit, deleteKit, kits: () => loadoutProfile().kits };

// ── The screen ──
// mode: 'swap' (the lobby, the trash can), 'own' (build your own, then play), 'waiting', 'live' (between two rounds), or 'death'
function showLoadoutScreen(mode) {
  if (mode === 'death' && match?.type === 'br' && !match.over) return;       // King of the Hill brings people back itself
  if (fixedKitModeActive()) {
    holdFixedKit(); if (m4TowerModeActive()) showAnnouncement('FIXED KIT', 'M4 Tower locks M4A1 + grenades', '#ffcc88', 1200); requestPointerLockSafe();
    return;
  }
  if (mode !== 'live') discardLiveLoadout();
  if (!isLoadoutOpen()) { loadoutBefore = selectedLoadoutKit(); loadoutStep = 0; }
  if (mode === 'live') liveLoadoutDraft ||= { ...loadoutBefore };
  loadoutMode = mode || 'death';
  releasePointer();
  const page = loadoutPage(), dying = inLiveMatch() && loadoutMode === 'death', { icon } = PVP_UI;
  if (!page.querySelector('[data-step]')) buildLoadoutScreen(page);
  // Dead in a match there is nowhere to go back to: the way out is leaving it.
  page.querySelector('#loadout-exit-btn').innerHTML = dying ? icon('leave') + 'LEAVE MATCH' : icon('back') + 'BACK';
  page.querySelector('h2').textContent = loadoutMode === 'swap' ? (inLobby ? 'WEAPONS' : 'SWAP LOADOUT') : 'SELECT LOADOUT';
  const kits = page.querySelector('#best-loadouts-btn'); kits.hidden = !!liveLoadoutDraft || inLiveMatch();
  const live = page.querySelector('#live-loadout-status'); live.hidden = !liveLoadoutDraft;
  if (liveLoadoutDraft && !countdownActive) live.textContent = match.roundActive ? 'ROUND LIVE' : 'BETWEEN ROUNDS';
  if (!liveLoadoutDraft) mendLoadout();
  for (const slot of LOADOUT_SLOTS) fillShelf(slot);
  page.querySelector('#loadout-search').value = ''; page.querySelector('#loadout-favorites').setAttribute('aria-pressed', 'false');
  page.style.display = 'flex';
  syncLiveLoadoutButton();
  drawLoadout();
  if (dying && mpMatch() && loadoutReady()) startAutoRespawn();
}
// The kit of an old save may hold something retired, locked or of one mode only: the first thing you own takes its place.
function mendLoadout() {
  const gun = resolveWeaponLoadoutId(WEAPONS[selectedPrimaryIdx]?.id), melee = resolveMeleeLoadoutId(MELEE_ITEMS[selectedMeleeIdx]?.id);
  if (WEAPONS[selectedPrimaryIdx]?.skinOnly) { selectedPrimaryIdx = findWeaponIdx(gun.id); if (gun.skin) setGunStatSkin(gun.id, gun.skin); }
  if (MELEE_ITEMS[selectedMeleeIdx]?.skinOnly) { selectedMeleeIdx = findMeleeIdx(melee.id); if (melee.skin) setMeleeSkin(melee.id, melee.skin); }
  if (WEAPONS[selectedPrimaryIdx]?.modeOnly) selectedPrimaryIdx = null;
  sanitizeLoadoutSlots();                                      // never two weapons of one kind
  const kit = selectedLoadoutKit();
  for (const { key, items, fits } of LOADOUT_SLOTS) {
    const good = w => w && !w.archived && !w.skinOnly && fits(w) && canCarry(w);
    if (!good(items[kit[key]])) { const i = items.findIndex(good); setLoadoutPick(key, i < 0 ? null : i); }
  }
}
function loadoutStats(kind, w) {
  if (kind === 'gun') { const d = effectiveGunStats(w); return [`${d.type}${d.skinName ? ' · SKIN' : ''}`, `DMG ${w.damageLabel || d.damage}${w.pellets > 1 ? '×' + w.pellets : ''} · MAG ${w.mag} · ${d.auto ? 'AUTO' : 'SEMI'} · ${d.ammoRegen ? 'REGEN' : Math.round(1000 / d.fireRate) + '/s'}`]; }
  if (kind === 'melee') { const d = effectiveMeleeItem(w); return [`${d.type}${d.skinId ? ' · SKIN' : ''}`, `DMG ${d.damage} · RANGE ${d.range} · ${Math.round(1000 / d.cooldown)}/s`]; }
  return [w.type, `${w.heal ? 'HEAL ' + w.heal : w.blink ? 'BLINK ' + w.blink : w.refill ? 'REFILL AMMO' : 'DMG ' + (w.damage || 0)} · ${w.recharge ? 'RECHARGE ' + w.cooldown / 1000 + 's' : 'USES ' + w.uses}`];
}
function fillShelf(slot) {
  const { key, kind, items, fits } = slot, list = slotList(slot), now = selectedLoadoutKit()[key], fighting = inLiveMatch();
  const price = w => FREE_WEAPONS.has(w.id) ? 0 : shopCost(w.id) ?? -1;
  const all = items.map((w, i) => ({ w, i, mine: canCarry(w), cost: price(w) }))
    .filter(({ w, mine }) => !w.archived && !w.skinOnly && fits(w) && (mine || !w.adminItem && !fighting));
  // Yours first, the dearest on top; then what you can still get, the cheapest first.
  const shelves = [all.filter(c => c.mine).sort((a, b) => b.cost - a.cost), all.filter(c => !c.mine).sort((a, b) => a.cost - b.cost)];
  list.replaceChildren(...shelves[0].map(c => loadoutCard(slot, c, c.i === now)));
  if (!shelves[1].length) return;
  const line = document.createElement('p'); line.className = 'lh-more'; line.textContent = 'NOT YOURS YET. TAP ONE TO LOOK AT IT.';
  list.append(line, ...shelves[1].map(c => loadoutCard(slot, c, false)));
}
function decorateWeaponTier(card, item) {
  const key = PVP_SHOP_CATALOG.category(item.id, item), tier = PVP_SHOP_CATALOG.tiers[key], cost = shopCost(item.id);
  card.dataset.weaponTier = key; card.style.setProperty('--weapon-tier-color', tier.color);
  card.querySelector('.lc-preview')?.insertAdjacentHTML('beforeend', `<span class="weapon-tier-label">${tier.name}</span>`);
  (card.querySelector('.lc-copy') || card).insertAdjacentHTML('beforeend', `<div class="weapon-tier-price">${FREE_WEAPONS.has(item.id) ? 'Free starter' : cost == null ? 'Restricted unlock' : PVP_UI.icon('donut') + cost.toLocaleString('en-US')}</div>`);
}
function loadoutCard(slot, { w, i, mine }, chosen) {
  const card = document.createElement('div'), [type, stats] = loadoutStats(slot.kind, w), name = slot.kind === 'gun' ? displayWeaponName(w) : slot.kind === 'melee' ? displayMeleeName(w) : w.name;
  card.className = `loadout-card${chosen ? ' selected' : ''}${mine ? '' : ' catalog-card-locked'}`; card.dataset.idx = i; card.dataset.itemId = w.id;
  card.tabIndex = 0; card.setAttribute('role', 'button'); card.setAttribute('aria-label', mine ? name : name + ' - locked');
  const title = mine && weaponTitleFor(w.id);
  card.title = [type, stats, title && `${title.title} · ${weaponKills[w.id] || 0} kills`].filter(Boolean).join(' · ');
  card.innerHTML = `${loadoutPreviewHTML(w.id)}<div class="lc-copy"><div class="lc-name">${name}</div><div class="lc-type">${type}</div></div>`;
  decorateWeaponTier(card, w);
  const star = document.createElement('button'); star.type = 'button'; star.className = 'lh-favorite'; star.innerHTML = PVP_UI.icon('star'); star.setAttribute('aria-label', 'Favorite ' + name);
  star.onclick = e => {
    e.stopPropagation();
    const profile = loadoutProfile(), at = profile.favorites.indexOf(w.id);
    if (at < 0) profile.favorites.push(w.id); else profile.favorites.splice(at, 1);
    if (keepLoadoutProfile(profile)) drawLoadout(); else showAnnouncement('FAVORITES NOT SAVED', '', '#ffcc88', 1200);
  };
  card.querySelector('.lc-preview').appendChild(star);
  if (mine && !liveLoadoutDraft) {                             // everything that can dress this weapon
    const skins = document.createElement('button'); skins.type = 'button'; skins.className = 'lc-skins-btn'; skins.innerHTML = PVP_UI.icon('brush') + '<span>SKINS</span>'; skins.setAttribute('aria-label', 'SKINS');
    skins.onclick = e => { e.stopPropagation(); openItemSkins(slot.kind, w.id, () => showLoadoutScreen(loadoutMode)); };
    card.querySelector('.lc-preview').appendChild(skins);
  }
  card.onclick = () => {
    if (!mine) { openShopWeaponPreview(w.id); return; }
    setLoadoutPick(slot.key, i);
    for (const other of slotList(slot).children) other.classList.toggle('selected', other === card);
    const step = loadoutStep; drawLoadout();
    requestAnimationFrame(() => goToShelf(Math.min(3, step + 1)));
  };
  card.onkeydown = e => { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); card.click(); } };
  return card;
}
// Everything that changes with a tap: which shelf, what is on it, what is chosen.
function drawLoadout() {
  const page = loadoutPage(), kit = selectedLoadoutKit(), slot = LOADOUT_SLOTS[loadoutStep], $ = q => page.querySelector(q);
  page.dataset.loadoutStep = slot.id;
  $('#loadout-steps').querySelectorAll('button').forEach((b, i) => {
    const { items, key } = LOADOUT_SLOTS[i];
    b.setAttribute('aria-selected', i === loadoutStep); b.tabIndex = i === loadoutStep ? 0 : -1;
    b.querySelector('.lh-slot-name').textContent = items[kit[key]]?.name || 'Choose';
  });
  LOADOUT_SLOTS.forEach((s, i) => { slotList(s).parentElement.hidden = i !== loadoutStep; });
  const words = $('#loadout-search').value.trim().toLowerCase(), tier = $('#loadout-tier').value, stars = new Set(loadoutProfile().favorites), only = $('#loadout-favorites').getAttribute('aria-pressed') === 'true';
  const cards = [...slotList(slot).querySelectorAll('.loadout-card')];
  for (const card of cards) {
    const starred = stars.has(card.dataset.itemId), star = card.querySelector('.lh-favorite');
    const names = I18N.both(LOADOUT_SLOTS[loadoutStep].items.find(item => item.id === card.dataset.itemId)?.name || '');      // (found in either language)
    card.hidden = !(names + card.querySelector('.lc-copy').textContent.toLowerCase()).includes(words) || (tier !== 'all' && card.dataset.weaponTier !== tier) || (only && !starred);
    card.setAttribute('aria-pressed', card.classList.contains('selected'));
    star.setAttribute('aria-pressed', starred); star.title = starred ? 'Remove favorite' : 'Add favorite';
  }
  const shown = cards.filter(c => !c.hidden), more = slotList(slot).querySelector('.lh-more');
  if (more) more.hidden = !shown.some(c => c.classList.contains('catalog-card-locked'));
  $('#loadout-count').textContent = shown.length + (shown.length === 1 ? ' weapon' : ' weapons');
  $('.lh-empty').hidden = shown.length > 0; $('.lh-empty').textContent = only ? 'No matching favorites' : 'No matching weapons';
  $('#loadout-prev').disabled = loadoutStep === 0;
  const next = $('#loadout-next'), ready = $('#loadout-ready-btn'); next.hidden = loadoutStep === 3;
  if (loadoutStep < 3) next.innerHTML = `<span>${I18N.t('Next: ' + LOADOUT_SLOTS[loadoutStep + 1].label)}</span>${PVP_UI.icon('open')}`;
  if (!autoRespawn) ready.textContent = liveLoadoutDraft ? 'APPLY LOADOUT' : loadoutMode === 'swap' ? 'DONE' : 'READY';
  ready.disabled = !loadoutReady(); ready.style.pointerEvents = ready.disabled ? 'none' : 'all';      // (written out: Safari on a phone keeps the old answer of :disabled)
  hydrateLoadoutPreviews(page);
}
function goToShelf(step) {
  loadoutStep = Math.max(0, Math.min(3, step));
  document.getElementById('loadout-search').value = '';
  drawLoadout();
  slotList(LOADOUT_SLOTS[loadoutStep]).scrollTop = 0;
}
function buildLoadoutScreen(page) {
  const nav = page.querySelector('#loadout-steps'), stars = page.querySelector('#loadout-favorites');
  nav.innerHTML = LOADOUT_SLOTS.map((s, i) => `<button type="button" role="tab" aria-controls="loadout-${s.id}-list" data-step="${i}"><span class="lh-step-number">${i + 1}</span><span><strong>${s.label}</strong><span class="lh-slot-name"></span></span></button>`).join('');
  PVP_UI.on(nav, 'step', i => goToShelf(+i));
  nav.onkeydown = e => {
    const to = { ArrowLeft: loadoutStep + 3, ArrowRight: loadoutStep + 1, Home: 0, End: 3 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); goToShelf(to % 4); nav.children[loadoutStep].focus();
  };
  page.querySelector('#loadout-tier').innerHTML = '<option value="all">All categories</option>' + Object.entries(PVP_SHOP_CATALOG.tiers).map(([id, t]) => `<option value="${id}">${t.name}</option>`).join('');
  page.querySelector('#loadout-tier').onchange = page.querySelector('#loadout-search').oninput = drawLoadout;
  stars.onclick = () => { stars.setAttribute('aria-pressed', stars.getAttribute('aria-pressed') !== 'true'); drawLoadout(); };
  page.querySelector('#loadout-prev').onclick = () => goToShelf(loadoutStep - 1);
  page.querySelector('#loadout-next').onclick = () => goToShelf(loadoutStep + 1);
}

// ── Saved kits, kits we recommend, and which weapons do the most ──
const BEST_LOADOUTS = [
  { name: 'The Lockdown', desc: 'Tournament-grade fundamentals', p: 'burst', s: 'revolver', m: 'knife', u: 'medkit' },
  { name: 'Caffeine Crash', desc: 'Outrun every bullet', p: 'vector', s: 'machine_pistol', m: 'knife', u: 'adrenaline' },
  { name: 'Headhunter', desc: 'One scope. One tap.', p: 'srx', s: 'revolver', m: 'knife', u: 'smoke' },
  { name: 'For The Realm', desc: "Knight's loadout", p: 'sg8', s: 'flare', m: 'katana', u: 'smoke' },
  { name: 'No Brakes', desc: 'Sprint-only kit', p: 'p90', s: 'machine_pistol', m: 'knife', u: 'adrenaline' },
  { name: 'Permafrost', desc: 'Slow them, finish them', p: 'freeze_gun', s: 'auto_revolver', m: 'knife', u: 'freeze_ray' },
  { name: 'Steady Hand', desc: 'Mid-range scalpel', p: 'lever', s: 'duelist_pistol', m: 'bat', u: 'ammo_fountain' },
  { name: 'Recipe for Disaster', desc: 'Loaded with kitchen tools', p: 'paintball', s: 'laser_pointer', m: 'frying_pan', u: 'frag' },
  { name: 'Clown Convention', desc: 'Slapstick warfare', p: 'paintball', s: 'slingshot', m: 'baguette', u: 'smoke' },
  { name: 'Bread & Butter', desc: 'Reliable in any mode', p: 'ak20', s: 'revolver', m: 'bat', u: 'frag' },
  { name: 'Boots on Ground', desc: 'Mil-spec professional', p: 'ak20', s: 'revolver', m: 'combat_axe', u: 'frag' },
];
const canUseLoadoutPresets = () => isLoadoutOpen() && !liveLoadoutDraft && !inLiveMatch() && !fixedKitModeActive();
function loadoutPresetItems(kit) {
  const guns = [resolveWeaponLoadoutId(kit.p), resolveWeaponLoadoutId(kit.s)], melee = resolveMeleeLoadoutId(kit.m);
  const at = { p: findWeaponIdx(guns[0].id), s: findWeaponIdx(guns[1].id), m: findMeleeIdx(melee.id), u: findUtilIdx(kit.u) };
  const names = [], missing = [];
  for (const { key, items, fits } of LOADOUT_SLOTS) {
    const w = items[at[key]], name = w?.name || kit[key];
    names.push(name);
    if (!w || w.archived || w.skinOnly || !fits(w) || !canCarry(w)) missing.push(name);
  }
  return { at, guns, melee, names, missing };
}
function applyBestLoadout(kit) {                               // returns what is wrong, or ''
  if (!canUseLoadoutPresets()) return 'Kits can only be equipped before a match.';
  const { at, guns, melee, missing } = loadoutPresetItems(kit);
  if (missing.length) return I18N.t('Unavailable: {list}', { list: missing.join(', ') });
  for (const key in at) setLoadoutPick(key, at[key]);
  for (const gun of guns) if (gun.skin) setGunStatSkin(gun.id, gun.skin);
  if (melee.skin) setMeleeSkin(melee.id, melee.skin);
  document.getElementById('best-loadouts-panel').style.display = 'none';
  showLoadoutScreen(loadoutMode);
  return '';
}
function openSavedKits() {
  if (!canUseLoadoutPresets()) return;
  const row = (kit, i, what) => {
    const { names, missing } = loadoutPresetItems(kit), name = escHtml(kit.name);
    return `<div class="${what === 'equip' ? 'kit-row' : 'kit-best'}"><div><strong data-no-i18n>${what === 'equip' ? name : I18N.t(kit.name)}</strong><small>${names.map(escHtml).join(' · ')}</small>${missing.length ? `<small class="bad" data-no-i18n>${I18N.t('Unavailable: {list}', { list: missing.map(n => escHtml(I18N.t(n))).join(', ') })}</small>` : ''}</div>
      <button type="button" class="btn" data-${what}="${i}" aria-label="Equip ${name}" ${missing.length ? 'disabled' : ''}>Equip</button>${what === 'equip' ? `<button type="button" class="round" data-delete="${i}" aria-label="Delete ${name}" title="Delete kit">${PVP_UI.icon('trash')}</button>` : ''}</div>`;
  };
  const kits = loadoutProfile().kits;
  const panel = PVP_UI.open('best-loadouts-panel', 'Saved Kits', `<form class="field-row"><input class="field" type="text" placeholder="Kit name" aria-label="Kit name" maxlength="32" required><button type="submit" class="btn">Save Current Kit</button></form>
    <p class="kit-status win-say" role="status"></p>${kits.map((kit, i) => row(kit, i, 'equip')).join('') || '<p class="kit-empty win-note">No saved kits yet.</p>'}
    <details><summary>Recommended Kits</summary>${BEST_LOADOUTS.map((kit, i) => row(kit, i, 'best')).join('')}</details>
    <details><summary>Weapon Rankings</summary>${[['PRIMARY WEAPONS', 'primary'], ['SECONDARIES', 'secondary'], ['MELEES', 'melee'], ['UTILITIES', 'utility']].map(([title, kind]) => `<h3>${title}</h3><ol class="ranks">${rankedItems(kind, 8).map(({ item, score }) => `<li><span>${item.name}</span><b>${score}</b></li>`).join('')}</ol>`).join('')}</details>`);
  const input = panel.querySelector('input'), say = text => { panel.querySelector('.kit-status').textContent = text; };
  panel.querySelector('.win-x').setAttribute('aria-label', 'Close saved kits');
  panel.onkeydown = e => e.stopPropagation();                  // typing a name must not press the keys of the game
  const again = text => { openSavedKits(); document.querySelector('#best-loadouts-panel .kit-status').textContent = text; };
  PVP_UI.on(panel, 'equip', i => say(applyBestLoadout(kits[i])));
  PVP_UI.on(panel, 'best', i => say(applyBestLoadout(BEST_LOADOUTS[i])));
  PVP_UI.on(panel, 'delete', i => again(deleteKit(kits[i].name) ? I18N.t('Deleted {name}.', { name: kits[i].name }) : 'Could not delete this kit.'));
  panel.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const kit = {}, now = selectedLoadoutKit(); for (const { key, items } of LOADOUT_SLOTS) kit[key] = items[now[key]]?.id;
    if (loadoutPresetItems(kit).missing.length) { say('Choose a valid item for each slot first.'); return; }
    const wrong = saveKit(input.value, kit);
    if (wrong) say(wrong); else again(I18N.t('Saved {name}.', { name: input.value.trim() }));
  };
}
const _bestBtn = document.getElementById('best-loadouts-btn');
_bestBtn.addEventListener('click', openSavedKits);

// How much a weapon does, in one number: damage in a second, how sure it hits, magazine, reload, and what else it can do.
function _rankClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function weaponDPS(w) {
  return (w.damage || 0) * (w.pellets || 1) * (1000 / Math.max(20, w.fireRate || 200));
}
function weaponSustainDPS(w) {
  const shots = Math.max(1, w.mag || 1);
  const cycle = w.noReload ? (shots * Math.max(20, w.fireRate || 200)) : (shots * Math.max(20, w.fireRate || 200) + Math.max(0, w.reloadTime || 0));
  return ((w.damage || 0) * (w.pellets || 1) * shots) / Math.max(0.1, cycle / 1000);
}
function abilityValue(ab) {
  if (!ab) return 0;
  let v = 0;
  if (ab.damage) v += Math.min(60, ab.damage * 0.45);
  if (ab.radius) v += Math.min(28, ab.radius * 4);
  if (ab.count) v += Math.min(32, ab.count * 4);
  if (ab.dmgMult) v += 18 * (ab.dmgMult - 1);
  if (ab.rateMult && ab.rateMult < 1) v += 12;
  if (ab.speedMult && ab.speedMult > 1) v += Math.min(22, ab.speedMult * 3);
  if (ab.reveal || ab.empDur || ab.stunDur || ab.launchVel || ab.antiGrav || ab.trafficStop) v += 22;
  if (ab.foamFortress || ab.deflect || ab.type === 'melee_parry') v += 18;
  return v;
}
function balancedGunScore(w) {
  const burst = weaponDPS(w);
  const sustain = weaponSustainDPS(w);
  const spread = Math.max(0, w.spread || 0);
  const pellets = Math.max(1, w.pellets || 1);
  const accuracy = _rankClamp(1 - spread * (pellets > 1 ? 2.6 : 15), 0.22, 1);
  const projectile = _rankClamp((w.bulletSpeed || 100) / 160, 0.25, 1.8);
  const mag = _rankClamp((w.mag || 1) / 40, 0.3, 2.0);
  const reload = w.noReload ? 1.25 : _rankClamp(2400 / Math.max(700, w.reloadTime || 2200), 0.55, 1.45);
  const speedFeel = projectile * (spread > 0.025 ? 0.86 : 1);
  const utility = abilityValue(w.ability) + (w.bounce ? 12 : 0) + (w.poisonOnHit || w.burnOnHit || w.bleedOnHit ? 18 : 0) + (w.frostSlow ? 18 : 0);
  return Math.round((burst * 0.38 + sustain * 0.32) * accuracy + speedFeel * 42 + mag * 8 + reload * 12 + utility);
}
function balancedMeleeScore(m) {
  const dps = (m.damage || 0) * (1000 / Math.max(120, m.cooldown || 450));
  const range = _rankClamp((m.range || 1.5) / 2.2, 0.6, 1.9);
  const speed = _rankClamp(m.speedMult || 1, 0.9, 2.2);
  const traits = (m.shield ? 26 : 0) + (m.doubleJump ? 24 : 0) + (m.aoeOnSwing ? 22 : 0) +
    (m.healOnHit || m.lifestealOnHit ? 20 : 0) + (m.chainOnHit ? 16 : 0) +
    (m.launchOnHit ? 12 : 0) + (m.bleedOnHit || m.burnOnHit ? 14 : 0);
  return Math.round(dps * 0.58 + range * 32 + speed * 34 + abilityValue(m.ability) + traits);
}
function balancedUtilityScore(u) {
  const uses = Math.max(1, u.uses || 1);
  const dmg = (u.damage || 0) * uses;
  const heal = (u.heal || 0) * uses + (u.healPerSec || 0) * ((u.shieldDur || 0) / 1000);
  const burst = (u.burst || 1) * (u.damage || 0) * 0.45;
  const area = (u.radius || u.empRadius || u.stunRadius || u.burnRadius || u.nukeRadius || 0) * 10;
  const mobility = (u.blink || 0) * 7 + (u.speedBuff ? (u.speedBuff - 1) * 55 : 0) + (u.bounceVel || 0) * 4;
  const control = (u.empDur || u.stunDur || 0) / 100 + (u.isTripwire ? 18 : 0) + (u.decoyDur ? 18 : 0) + (u.magnetRadius ? 20 : 0);
  const deploy = (u.droneDur ? 28 : 0) + (u.coilDur ? 24 : 0) + (u.swarmDur ? 24 : 0);
  const cooldown = _rankClamp(1400 / Math.max(500, u.cooldown || 1000), 0.65, 1.5);
  return Math.round((dmg * 0.5 + heal * 0.85 + burst + area + mobility + control + deploy) * cooldown);
}
function rankedItems(kind, limit = 10) {
  let items;
  if (kind === 'primary') items = WEAPONS.filter(w => w.slot !== 'secondary' && !w.ddayOnly && !w.adminItem && !w.skinOnly && !w.modeOnly && !w.archived);
  else if (kind === 'secondary') items = WEAPONS.filter(w => w.slot === 'secondary' && !w.ddayOnly && !w.adminItem && !w.skinOnly && !w.modeOnly && !w.archived);
  else if (kind === 'melee') items = MELEE_ITEMS.filter(m => !m.adminItem && !m.skinOnly && !m.archived);
  else items = SUPPORT_ITEMS.filter(u => !u.adminItem && !u.archived);
  const scoreFn = kind === 'melee' ? balancedMeleeScore : kind === 'utility' ? balancedUtilityScore : balancedGunScore;
  return items.map(item => ({ item, score: scoreFn(item) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
