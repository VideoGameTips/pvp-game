// The shop: a page of its own over the menu, a window for every weapon, and all that is bought.
// Prices, chances and what a chest holds are decided by the server (server.js, shop-catalog.js); here they are only shown.
let shopTab = 'primary';
let shopMediaObserver = null;                                 // draws the pictures of the packs when they come into view
const shopPage = () => document.getElementById('shop-screen');
const shopIsOpen = () => shopPage()?.style.display === 'block';
const catalogPrice = n => Number(n).toLocaleString('en-US') + ' donuts';
const shopSay = (s, vars) => I18N.t(s, vars);
const donutsOf = () => currentUser?.isAdmin ? Infinity : currentUser?.credits ?? 0;
const fragmentsOf = () => currentUser?.isAdmin ? Infinity : currentUser?.fragments ?? 0;

const SHOP_TABS = {
  donuts: ['GET DONUTS', renderShopDonuts], primary: ['PRIMARY', renderShopItems], secondary: ['SECONDARY', renderShopItems], melee: ['MELEE', renderShopItems], utility: ['UTILITY', renderShopItems],
  bundles: ['PACKS', body => renderShopBundles(body)],        // (looked up late: finisher-packs.js adds its packs to it)
  abilities: ['ABILITIES', renderShopAbilities], upgrade: ['UPGRADES', renderShopUpgrades], chests: ['CHESTS', renderShopChests], wheel: ['WHEEL', renderShopWheel],
};

function openShop() {
  if (!currentUser) { alert('Log in first.'); return; }
  closeOtherDialogs();
  let page = shopPage();
  if (!page) {
    page = document.createElement('div'); page.id = 'shop-screen'; page.className = 'page';
    document.body.appendChild(page);
  }
  page.style.display = 'block'; page.scrollTop = 0;
  renderShop();
  // Whether donuts can be bought at all, only the server knows: the tab for it comes when it has said so.
  if (PAYMENT_STATE === null) loadPaymentState().then(() => { if (shopIsOpen() && PAYMENT_STATE.enabled) renderShop(); });
}
function closeShop() { const page = shopPage(); if (page) page.style.display = 'none'; }

function renderShop() {
  const page = shopPage(), { icon } = PVP_UI;
  if (!page || !currentUser) return;
  shopMediaObserver?.disconnect();
  const amount = n => n === Infinity ? '∞' : n.toLocaleString('en-US'), at = page.scrollTop;
  page.innerHTML = `<header class="page-bar"><button type="button" class="btn close" id="shop-close">${icon('back')}BACK</button><h1>SHOP</h1>
      <span class="money">${icon('donut')}${amount(donutsOf())}</span><span class="money pieces">${icon('piece')}${amount(fragmentsOf())}</span></header>
    <nav class="pills" role="tablist">${Object.entries(SHOP_TABS).filter(([id]) => id !== 'donuts' || PAYMENT_STATE?.enabled)
      .map(([id, [label]]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${id === shopTab}">${label}</button>`).join('')}</nav>
    <div id="shop-body"></div>`;
  page.querySelector('#shop-close').onclick = closeShop;
  PVP_UI.on(page, 'tab', id => { shopTab = id; page.scrollTop = 0; renderShop(); });
  const on = page.querySelector('[aria-selected="true"]'), row = on.parentElement;
  row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  SHOP_TABS[shopTab][1](page.querySelector('#shop-body'), shopTab);
  page.scrollTop = at;
}
const redrawShop = () => { if (shopIsOpen()) renderShop(); };

// ── Weapons ──
const SHOP_SHELVES = {
  primary: () => WEAPONS.filter(w => w.slot !== 'secondary' && !w.ddayOnly && !w.skinOnly && !w.modeOnly),
  secondary: () => WEAPONS.filter(w => w.slot === 'secondary' && !w.ddayOnly && !w.skinOnly && !w.modeOnly),
  melee: () => MELEE_ITEMS.filter(m => !m.skinOnly),
  utility: () => SUPPORT_ITEMS,
};
function renderShopItems(body, slot) {
  // what you can still buy, the cheapest first; what you own already at the end
  const items = SHOP_SHELVES[slot]().filter(w => !w.archived && !w.adminItem && shopCost(w.id) != null)
    .map(w => ({ w, cost: shopCost(w.id), owned: isOwned(w.id), tier: PVP_SHOP_CATALOG.tiers[PVP_SHOP_CATALOG.category(w.id, w)] }))
    .sort((a, b) => a.owned - b.owned || a.cost - b.cost);
  body.innerHTML = `<div class="tiles shelf">${items.map(({ w, cost, owned, tier }) => `<button type="button" class="tile shop-item${owned ? ' owned' : ''}" data-look="${w.id}" style="--tier:${tier.color}">
      <img data-loadout-icon="${w.id}" alt=""><b data-no-i18n>${w.name}</b><small>${w.type}</small>
      <span class="cost${owned ? '' : cost <= donutsOf() ? ' can' : ''}">${owned ? `${PVP_UI.icon('check')}<span>OWNED</span>` : PVP_UI.icon('donut') + cost.toLocaleString('en-US')}</span></button>`).join('')}</div>`;
  PVP_UI.on(body, 'look', openShopWeaponPreview);
  hydrateLoadoutPreviews(body);
}
// What an item does, in a line of numbers.
function weaponFacts({ kind }, w) {
  if (kind === 'gun') return [['Damage', w.damage + (w.pellets > 1 ? ' × ' + w.pellets : '')], ['Magazine', w.mag], ['Fire', w.auto ? 'keeps firing' : 'one shot a click']];
  if (kind === 'melee') return [['Damage', w.damage], ['Reach', w.range + ' m']];
  return [w.heal ? ['Heals', w.heal] : ['Damage', w.damage || 0], w.recharge ? ['Comes back after', w.cooldown / 1000 + ' s'] : ['Uses', w.uses]];
}
function openShopWeaponPreview(id) {
  const at = heldItemOf(id); if (!at) return;
  const item = HELD[at.kind].items[at.i], { icon } = PVP_UI;
  releasePointer();
  const back = () => { if (isLoadoutOpen()) showLoadoutScreen(loadoutMode); };
  const cost = shopCost(id), owned = isOwned(id), pieces = fragmentUnlockCost(id), short = cost - donutsOf();
  const price = n => icon('donut') + n.toLocaleString('en-US');
  const panel = PVP_UI.open('weapon-inspect-panel', item.name, `<div class="win-stage inspect-stage"><img alt="Weapon model"></div>
    <input type="range" class="turn" min="-180" max="180" value="0" aria-label="Rotation">
    <dl class="facts">${weaponFacts(at, item).map(([what, much]) => `<div><dt>${what}</dt><dd>${much}</dd></div>`).join('')}</dl>
    ${owned ? '<p class="win-note have">This one is yours. Choose it on the loadout screen.</p>' : cost == null ? '<p class="win-note">This one is not for sale.</p>' : `
      ${short > 0 ? `<p class="win-note" data-no-i18n>${shopSay('You need {n} more donuts. Every match gives you some.', { n: short.toLocaleString('en-US') })}</p>` : ''}
      <footer class="win-foot"><button type="button" class="btn main" data-buy="buy" ${short > 0 ? 'disabled' : ''}><span>BUY</span>${price(cost)}</button></footer>
      <footer class="win-foot small"><button type="button" class="btn" data-buy="try" ${shopTrialCost(id) > donutsOf() ? 'disabled' : ''}><span>TRY IT FOR ONE MATCH</span>${price(shopTrialCost(id))}</button>
      <button type="button" class="btn" data-buy="pieces" ${pieces > fragmentsOf() ? 'disabled' : ''}><span>WITH FRAGMENTS</span>${icon('piece')}${pieces.toLocaleString('en-US')}</button></footer>`}`, { closing: back });
  const img = panel.querySelector('img'), slider = panel.querySelector('.turn'), stage = panel.querySelector('.inspect-stage');
  let yaw = 0, drag = null, waiting = false;
  const draw = () => { waiting = false; if (img.isConnected) withModel(at.kind, at.i, owned, model => { img.src = _renderWeaponIcon(model, { yaw, large: true }); }); };
  const turn = to => { yaw = to; if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  slider.oninput = () => turn(slider.value * Math.PI / 180);
  stage.onpointerdown = e => { drag = { x: e.clientX, yaw }; stage.setPointerCapture(e.pointerId); };
  stage.onpointermove = e => { if (!drag) return; turn(drag.yaw + (e.clientX - drag.x) * .012); slider.value = Math.max(-180, Math.min(180, yaw * 180 / Math.PI)); };
  stage.onpointerup = stage.onpointercancel = () => { drag = null; };
  PVP_UI.on(panel, 'buy', async how => {
    if (!await { buy: buyWeapon, try: trialWeapon, pieces: unlockWithFragments }[how](id)) return;
    redrawShop(); openShopWeaponPreview(id);
  });
  draw();
}

// ── Packs of three weapons ──
function drawBundleArt(canvas, bundle) {
  canvas.width = 640; canvas.height = 300; const c = canvas.getContext('2d');
  const box = (color, ...r) => { c.fillStyle = color; c.fillRect(...r); };
  box('#2b323a', 0, 0, 640, 300);
  c.fillStyle = '#f6f0e7'; c.font = 'bold 22px Arial'; c.fillText(bundle.name.toUpperCase(), 28, 32, 570);
  c.fillStyle = '#6d7984'; c.beginPath(); c.moveTo(45, 75); c.lineTo(580, 75); c.lineTo(610, 263); c.lineTo(25, 263); c.closePath(); c.fill();
  box('#3d4751', 38, 87, 560, 160);
  c.strokeStyle = '#a3afb9'; c.lineWidth = 4; c.strokeRect(47, 96, 542, 142);
  c.strokeStyle = '#6d7984'; c.lineWidth = 12; c.strokeRect(275, 49, 85, 27);
  for (const x of [72, 535]) box('#c3ccd4', x, 246, 30, 24);
  bundle.items.forEach((id, i) => {
    const src = weaponIconURL(id, false); if (!src) return;
    const img = new Image(); img.src = src;
    img.onload = () => { c.drawImage(img, ...[[130, 87, 370, 148], [40, 170, 250, 100], [345, 170, 250, 100]][i]); canvas.dispatchEvent(new Event('bundle-art-updated')); };
  });
}
function renderShopBundles(body) {
  body.className = 'packs';
  const yours = '<small class="have">OWNED</small>';
  for (const b of BUNDLES) {
    const apart = b.items.reduce((sum, id) => sum + (FREE_WEAPONS.has(id) ? 0 : shopCost(id) ?? 0), 0), all = b.items.every(isOwned) && b.skins.every(ownsSkin);
    const card = document.createElement('section'); card.className = 'shop-bundle';
    card.innerHTML = `<canvas width="640" height="300" data-bundle-id="${b.id}" aria-label="${b.name}"></canvas><h3>${b.name}</h3>
      <div class="bundle-contents">${b.items.map(id => `<button type="button" data-look="${id}">${weaponDisplayName(id)}${isOwned(id) ? yours : ''}</button>`).join('')}
        ${b.skins.map(id => `<span><img data-catalog-skin="${id}" alt="">${catalogSkin(id)?.name}${ownsSkin(id) ? yours : ''}</span>`).join('')}</div>
      ${all ? '<p class="have">ALL OF IT IS YOURS</p>' : `${apart > b.price ? `<p data-no-i18n>${shopSay('{n} donuts less than one by one', { n: (apart - b.price).toLocaleString('en-US') })}</p>` : ''}<button type="button" class="btn shop-buy-bundle">${PVP_UI.icon('donut')}${b.price.toLocaleString('en-US')}</button>`}`;
    PVP_UI.on(card, 'look', openShopWeaponPreview);
    card.querySelector('.shop-buy-bundle')?.addEventListener('click', async () => { if (await buyBundle(b.id)) renderShop(); });
    body.appendChild(card);
  }
  shopMediaObserver = new IntersectionObserver(seen => { for (const { isIntersecting, target: el } of seen) if (isIntersecting) {
    shopMediaObserver.unobserve(el);
    if (el.dataset.bundleId) drawBundleArt(el, BUNDLES.find(b => b.id === el.dataset.bundleId)); else el.src = catalogSkinImage(el.dataset.catalogSkin);
  } }, { rootMargin: '160px' });
  body.querySelectorAll('[data-bundle-id], [data-catalog-skin]').forEach(el => shopMediaObserver.observe(el));
}

// ── Abilities: a weapon can own several and carries one ──
function renderShopAbilities(body) {
  body.innerHTML = '<p class="win-note">A weapon can own several abilities and carries one of them. In a match, press the ability key to use it.</p>' + Object.keys(ABILITY_OPTIONS).map(id => WEAPONS.find(w => w.id === id)).filter(Boolean).map(w => {
    const options = abilityOptionsFor(w), now = equippedAbility(w)?.id || options[0].id;
    return `<h3>${w.name}</h3><div class="tiles roomy">${options.map(o => `<button type="button" class="tile${o.id === now ? ' on' : ''}" data-ability="${w.id} ${o.id}" aria-pressed="${o.id === now}"><b>${o.name}</b><small>${o.desc || ''}</small>
      <span class="cost${ownsAbility(o) ? '' : ' can'}">${o.id === now ? PVP_UI.icon('check') + '<span>IN USE</span>' : ownsAbility(o) ? '<span>USE THIS ONE</span>' : PVP_UI.icon('donut') + o.price}</span></button>`).join('')}</div>`;
  }).join('');
  PVP_UI.on(body, 'ability', async both => {
    const [weapon, id] = both.split(' '), option = abilityOptionsFor(WEAPONS.find(w => w.id === weapon)).find(o => o.id === id);
    if (!ownsAbility(option) && !await shopCall('buy-ability', { abilityId: id })) return;
    equippedAbilities[weapon] = id; saveEquippedAbilities(); renderShop();
  });
}

// ── Upgrades, paid with fragments ──
const UPGRADE_STEPS = [['damage', 'Damage', '+12%'], ['mag', 'Magazine', '+25%'], ['reload', 'Reload time', '−15%']];
function renderShopUpgrades(body) {
  const mine = [...new Set([...FREE_WEAPONS, ...(currentUser.purchased || [])])].map(id => WEAPONS.find(w => w.id === id)).filter(w => w && w.id !== 'harpoon_gun' && /^(primary|secondary)$/.test(w.slot));
  body.innerHTML = `<p class="win-note">Fragments make a weapon you own stronger, a step at a time. Fragments come from chests and from the wheel.</p><div class="tiles roomy">${mine.map(w => {
    const up = getWeaponUpgrades(w.id);
    return `<section class="tile"><b>${w.name}</b><small>${w.type}</small>${UPGRADE_STEPS.map(([stat, label, step]) => {
      const level = up[stat] || 0, cost = UPGRADE_COSTS_CLIENT[level], full = level >= MAX_LEVELS_PER_STAT;
      return `<button type="button" class="step" data-step="${w.id} ${stat}" ${full || cost > fragmentsOf() ? 'disabled' : ''}><span>${label}</span><em>${step}</em><span class="cost">${full ? 'MAXED' : PVP_UI.icon('piece') + cost}</span><meter max="${MAX_LEVELS_PER_STAT}" value="${level}"></meter></button>`;
    }).join('')}</section>`;
  }).join('')}</div>`;
  PVP_UI.on(body, 'step', async both => { if (await upgradeWeapon(...both.split(' '))) renderShop(); });
}

// ── Chests and the pass ──
function renderShopChests(body) {
  const pass = adminPassActive(), { icon } = PVP_UI;
  const chest = (type, name, tint, holds) => {
    const have = currentUser.chests?.[type] || 0;
    return `<section class="case" style="--tint:${tint}"><h3>${name}</h3><p>${holds}</p><p data-no-i18n>${shopSay('You have {n}', { n: have })}</p>
      <div class="win-foot small"><button type="button" class="btn${have ? ' main' : ''}" data-open="${type}" ${have ? '' : 'disabled'}>OPEN ONE</button><button type="button" class="btn" data-chest="${type}" ${CHEST_PRICES_CLIENT[type] > donutsOf() ? 'disabled' : ''}><span>BUY</span>${icon('donut')}${CHEST_PRICES_CLIENT[type].toLocaleString('en-US')}</button></div></section>`;
  };
  body.innerHTML = `<p class="win-note">There are fragments and donuts in a chest. After a match you sometimes get one for free.</p><div class="cases">
    ${chest('common', 'COMMON CHEST', '#b9c4cf', '750 to 1,875 fragments, up to 2,250 donuts.')}${chest('rare', 'RARE CHEST', '#b98cff', '2,625 to 6,000 fragments, 2,250 to 7,500 donuts, and in 5 of 100 a weapon.')}
    <section class="case" style="--tint:var(--w-gold)"><h3>ADMIN PASS</h3><p>Every weapon is yours for 10 minutes, the admin ones too.</p>${pass ? `<p class="have" data-no-i18n>${shopSay('Active: {n} min left', { n: Math.ceil(adminPassMsLeft() / 60000) || '∞' })}</p>` : ''}
      <div class="win-foot small"><button type="button" class="btn" id="buy-admin-pass" ${pass || ADMIN_PASS_COST > donutsOf() ? 'disabled' : ''}><span>BUY</span>${icon('donut')}${ADMIN_PASS_COST.toLocaleString('en-US')}</button></div></section></div>`;
  PVP_UI.on(body, 'open', async type => { if (await openChest(type)) renderShop(); });
  PVP_UI.on(body, 'chest', async type => { if (await buyChest(type)) renderShop(); });
  body.querySelector('#buy-admin-pass').onclick = async () => { if (await buyAdminPass()) renderShop(); };
}

// ── The wheel. Each part is as wide as its chance, and it stops at what the server gave. ──
const WHEEL_COST = 100;
const WHEEL_PARTS = [['credits', 45, '#ffc861', '60 to 180 donuts'], ['fragments', 35, '#8fb8ff', '12 to 30 fragments'], ['bigFragments', 14, '#7fdca6', '40 to 80 fragments'], ['smallRare', 5, '#ff7a59', '200 donuts or 100 fragments'], ['bigBundle', 1, '#c792ff', '400 donuts and 150 fragments, or a weapon']];
let wheelTurn = 0, wheelBusy = false;
function renderShopWheel(body) {
  const free = currentUser.freeSpinAvailable || currentUser.isAdmin; let from = 0;
  const parts = WHEEL_PARTS.map(([, share, color]) => `${color} ${from}% ${from += share}%`).join(', ');
  body.innerHTML = `<div class="wheel-side"><div class="wheel"><div id="wheel-visual" style="background:conic-gradient(${parts});transform:rotate(${wheelTurn}deg)"></div></div>
    <div><p class="win-note">One spin a day is free.</p><ul class="wheel-list">${WHEEL_PARTS.map(([, share, color, what]) => `<li style="--c:${color}"><span>${what}</span><small>${share}%</small></li>`).join('')}</ul>
      <p id="wheel-result" role="status"></p><button type="button" class="btn main" id="wheel-spin" ${free || donutsOf() >= WHEEL_COST ? '' : 'disabled'}>${free ? 'SPIN FOR FREE' : `<span>SPIN</span>${PVP_UI.icon('donut')}${WHEEL_COST}`}</button></div></div>`;
  const wheel = body.querySelector('#wheel-visual'), say = body.querySelector('#wheel-result'), button = body.querySelector('#wheel-spin');
  button.disabled ||= wheelBusy;
  button.onclick = async () => {
    wheelBusy = button.disabled = true; say.textContent = 'Spinning…';
    const won = await spinWheel();
    if (!won) { wheelBusy = false; if (wheel.isConnected) renderShop(); return; }
    const at = Math.max(0, WHEEL_PARTS.findIndex(p => p[0] === (won.kind === 'jackpot' ? 'bigBundle' : won.kind)));
    const before = WHEEL_PARTS.slice(0, at).reduce((sum, p) => sum + p[1], 0), stop = (before + WHEEL_PARTS[at][1] * (.2 + Math.random() * .6)) * 3.6;
    wheelTurn += 1800 + ((360 - stop - wheelTurn % 360) + 360) % 360;
    wheel.style.transform = `rotate(${wheelTurn}deg)`;
    setTimeout(() => {
      wheelBusy = false;
      if (wheel.isConnected && shopIsOpen()) { renderShop(); const el = document.getElementById('wheel-result'); if (el) el.textContent = prizeText({ ...won, weapon: won.weapon }); }
    }, 4100);
  };
}
const prizeText = p => shopSay('You won {what}!', { what: prizeList(p).join(' + ') });
const prizeList = p => [p.credits && shopSay('{n} donuts', { n: p.credits }), p.fragments && shopSay('{n} fragments', { n: p.fragments }), p.weapon && weaponDisplayName(p.weapon)].filter(Boolean);

// ── Donuts for real money ──
// Nothing is credited here: the server hands out a link to Stripe, the player pays there, and Stripe tells the server. Coming back
// with ?paid=… in the address proves nothing, it only makes the game ask for the balance again.
let PAYMENT_STATE = null;                                     // null: not asked yet; then { enabled, packs }
async function loadPaymentState() {
  try { PAYMENT_STATE = await (await fetch(SERVER.base + '/shop/payments')).json(); }
  catch (e) { PAYMENT_STATE = { enabled: false, packs: [] }; }
}
async function refreshBalance() {
  if (!currentUser || currentUser.guest || !await shopCall('inventory', {}, true)) return false;
  redrawShop(); return true;
}
function renderShopDonuts(body) {
  body.innerHTML = `<p class="win-note">Donuts for real money. They buy looks and unlock weapons; nothing here makes you harder to kill.</p><p><b>Ask whoever owns the card before you buy anything.</b></p>
    <div class="tiles">${(PAYMENT_STATE?.packs || []).map(p => `<button type="button" class="tile" data-pack="${p.id}"><b>${p.donuts.toLocaleString('en-US')} donuts</b><small>${p.name}</small><span class="cost can" data-no-i18n>${p.price}</span></button>`).join('')}</div>
    <p class="win-note">You pay at Stripe; this game never sees your card. Paid, and nothing came?</p><button type="button" class="btn" id="donut-refresh">REFRESH BALANCE</button>`;
  PVP_UI.on(body, 'pack', buyDonutPack);
  body.querySelector('#donut-refresh').onclick = refreshBalance;
}
async function buyDonutPack(packId) {
  if (currentUser?.guest) { alert('Guest profiles live on this device only. Make an account with a nickname and password first, or the donuts go nowhere.'); return; }
  const pack = PAYMENT_STATE?.packs?.find(p => p.id === packId);
  if (!currentUser || !pack) return;
  if (!await uiConfirm(shopSay('Buy {n} donuts for {p}?', { n: pack.donuts.toLocaleString('en-US'), p: pack.price }) + '\n\n' + shopSay('Ask whoever owns the card first — this is real money, and it is spent the moment you pay.')
      + '\n\n' + shopSay('You will be sent to Stripe to pay. Donuts land in your account a few seconds later.'))) return;
  const r = await shopCall('checkout', { packId });
  if (r?.url && !window.open(r.url, '_blank', 'noopener')) location.href = r.url;       // the new tab was blocked: go there in this one
}
// Back from Stripe: the donuts may come a second or two after the player, so ask a few times.
async function collectPaidDonuts() {
  const paid = new URLSearchParams(location.search).get('paid');
  if (!paid) return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  if (paid === 'cancelled') { alert('Payment cancelled. Nothing was charged.'); return; }
  const before = currentUser?.credits ?? 0;
  for (let i = 0; i < 6; i++) {
    await refreshBalance();
    const more = (currentUser?.credits ?? 0) - before;
    if (more > 0) { alert(shopSay('Thank you! {n} donuts added.', { n: more.toLocaleString('en-US') })); return; }
    await new Promise(r => setTimeout(r, 1500));
  }
  alert('Payment received, but the donuts have not shown up yet. They will — check your balance in a minute.');
}

// ── What a purchase asks and says ──
// One call to the shop of the server; whatever it says the account has now is taken over.
const ACCOUNT_KEYS = ['credits', 'fragments', 'chests', 'purchased', 'upgrades', 'skinInventory', 'skinCasePacks', 'adminPassExpiresAt'];
async function shopCall(what, body = {}, quiet = false) {
  const r = await authRequest('/shop/' + what, { username: currentUser.username, password: currentUser.password, ...body });
  if (!r || r.error) { if (!quiet) alert(r?.error || 'shop error'); return null; }
  for (const key of ACCOUNT_KEYS) if (r[key] != null) currentUser[key] = r[key];
  updateUserInfoBar();
  return r;
}
const notEnough = (need, have, unit) => { if (need <= have) return false; alert(shopSay(unit === 'fragments' ? 'You need {n} fragments and have {m}.' : 'You need {n} donuts and have {m}.', { n: need.toLocaleString('en-US'), m: have.toLocaleString('en-US') })); return true; };
const askToSpend = (text, vars) => uiConfirm(shopSay(text, vars));

async function buyWeapon(weaponId) {
  if (!currentUser) { alert('Log in first.'); return false; }
  if (currentUser.isAdmin || FREE_WEAPONS.has(weaponId) || currentUser.purchased?.includes(weaponId)) return true;
  const cost = shopCost(weaponId);
  if (cost == null || notEnough(cost, donutsOf())) return false;
  if (!await askToSpend('Buy {w} for {n} donuts?', { w: weaponDisplayName(weaponId), n: cost.toLocaleString('en-US') })) return false;
  return !!await shopCall('buy', { weaponId });
}
async function trialWeapon(weaponId) {
  if (!currentUser) { alert('Log in first.'); return false; }
  const cost = shopTrialCost(weaponId), free = currentUser.isAdmin || FREE_WEAPONS.has(weaponId) || currentUser.purchased?.includes(weaponId);
  if (!free) {
    if (cost == null || notEnough(cost, donutsOf())) return false;
    if (!await askToSpend('Try {w} for one match, for {n} donuts?', { w: weaponDisplayName(weaponId), n: cost.toLocaleString('en-US') })) return false;
    if (!await shopCall('trial', { weaponId })) return false;
  }
  trialingThisMatch.add(weaponId);
  return true;
}
async function unlockWithFragments(weaponId) {
  const cost = fragmentUnlockCost(weaponId);
  if (!currentUser || cost == null || notEnough(cost, fragmentsOf(), 'fragments')) return false;
  if (!await askToSpend('Unlock {w} for {n} fragments?', { w: weaponDisplayName(weaponId), n: cost.toLocaleString('en-US') })) return false;
  return !!await shopCall('unlock-fragments', { weaponId });
}
async function buyBundle(bundleId) {
  if (!currentUser) { alert('Log in first.'); return false; }
  const b = BUNDLES.find(x => x.id === bundleId);
  if (!b) return false;
  if (currentUser.isAdmin) return true;
  const names = [...b.items.filter(id => !isOwned(id)).map(weaponDisplayName), ...b.skins.filter(id => !ownsSkin(id)).map(id => catalogSkin(id)?.name || id)];
  if (!names.length) { alert('You already own every item and skin in this bundle!'); return false; }
  if (notEnough(b.price, donutsOf())) return false;
  if (!await uiConfirm(shopSay('Buy {w} for {n} donuts?', { w: b.name, n: b.price.toLocaleString('en-US') }) + '\n\n' + shopSay('New for you: {list}', { list: names.join(', ') }))) return false;
  if (!await shopCall('buy-bundle', { bundleId })) return false;
  alert(shopSay('Yours now: {list}', { list: names.join(', ') }));
  return true;
}
async function buyAdminPass() {
  if (!currentUser || adminPassActive() || notEnough(ADMIN_PASS_COST, donutsOf())) return false;
  if (!await askToSpend('Buy the Admin Pass for {n} donuts? Every weapon is yours for 10 minutes.', { n: ADMIN_PASS_COST.toLocaleString('en-US') })) return false;
  return !!await shopCall('admin-pass');
}
async function buyChest(type) {
  if (!currentUser || notEnough(CHEST_PRICES_CLIENT[type], donutsOf())) return false;
  if (!await askToSpend(type === 'rare' ? 'Buy a rare chest for {n} donuts?' : 'Buy a common chest for {n} donuts?', { n: CHEST_PRICES_CLIENT[type].toLocaleString('en-US') })) return false;
  return !!await shopCall('buy-chest', { type });
}
async function openChest(type) {
  if (!currentUser?.chests?.[type]) return false;
  const r = await shopCall('open-chest', { type });
  if (r) alert(shopSay('In the chest: {list}', { list: prizeList(r.drops).join(' + ') }));
  return !!r;
}
async function upgradeWeapon(weaponId, stat) {
  const level = getWeaponUpgrades(weaponId)[stat] || 0;
  if (!currentUser || level >= MAX_LEVELS_PER_STAT || notEnough(UPGRADE_COSTS_CLIENT[level], fragmentsOf(), 'fragments')) return false;
  return !!await shopCall('upgrade-weapon', { weaponId, stat });
}
async function spinWheel() {
  const r = currentUser && await shopCall('spin-wheel');
  if (!r) return null;
  const { credits_balance: credits, fragments_balance: fragments, purchased } = r.result;
  Object.assign(currentUser, { credits: credits ?? currentUser.credits, fragments: fragments ?? currentUser.fragments, purchased: purchased || currentUser.purchased, freeSpinAvailable: false });
  updateUserInfoBar();
  return r.result;
}
document.getElementById('open-shop-btn')?.addEventListener('click', openShop);
