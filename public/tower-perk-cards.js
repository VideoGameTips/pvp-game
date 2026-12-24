// The three cards of the tower (tower-perks.js says what they do): the picture stops, you press 1, 2 or 3, or tap one; after eight seconds the middle one is
// yours. What you have taken stands in small signs at the left, and once more at the end. The words of it, in Chinese, are here too.
const PERK_WAIT_S = 8;
const PERK_SIGNS = {      // drawn like the signs of icons.js: lines in a square of 24
  sharp: 'M12 3l4.5 7v10h-9V10zM7.500 15.500h9M12 3v4', hands: 'M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 3.500V8H15M12 8.500V12l2.500 1.500',
  feet: 'M4 14.500l4-7 3 2.500c1 2 3 3 6 3.200 2 .2 3 1.300 3 3.300H4zM2.500 9H5M1.500 12h2.500M4 19h16', coat: 'M8.500 4L4 7l1 13h4.500V9M15.500 4L20 7l-1 13h-4.500V9M8.500 4L12 7l3.500-3M9.500 20h5M12 7v13',
  arms: 'M5 19.500c-1-5 .5-9 2-14.500l4 .5-.5 3.500H8.500M8.500 12c4-2.500 10-1.500 11.500 3 .5 2.500-1 4.500-3.500 4.500H5M12 14.500c1.500-1 3-1 4 0', rest: 'M12 20C6 16 3.500 12.500 3.500 9a4.300 4.300 0 0 1 8.500-1.500A4.300 4.300 0 0 1 20.500 9c0 3.500-2.500 7-8.500 11zM12 10v5M9.500 12.500h5',
  trigger: 'M13.500 2.500L5 13.500h6l-1.500 8L18.500 10h-6z', pierce: 'M2.500 12h19M17 7.500l4.500 4.500-4.500 4.500M7 5.500v4M7 14.500v4M12 5.500v4M12 14.500v4',
  fire: 'M12 21c-4 0-6.500-2.700-6.500-6.300C5.500 10 10 8.500 10.500 3c4 2 8 6.500 8 11.700 0 3.600-2.500 6.300-6.500 6.300zM12 21c-1.800 0-2.800-1.300-2.800-3 0-2 1.800-2.800 2.500-5 2 1.500 3.200 3 3.200 5s-1.100 3-2.900 3z',
  frost: 'M12 2.500v19M3.800 7.200l16.400 9.600M20.200 7.200L3.800 16.800M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500', blast: 'M12 2.500l2 5 5-2.500-2 5 5 2-5 2 2 5-5-2.500-2 5-2-5-5 2.500 2-5-5-2 5-2-2-5 5 2.500zM12 10.500v3M10.500 12h3',
  drink: 'M12 3c3.500 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2.500-6.500 6-11zM12 11.500v5M9.500 14h5', bubble: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM7 11a5.200 5.200 0 0 1 4-4M17 14.500a5.500 5.500 0 0 1-2 2.300',
  bolt: 'M9 2.500L4.500 10H9l-1.500 6.500L14 8.500H9.500L12 2.500zM17 9l-2.500 4.500H17l-1.500 5 5-6.500h-3l1.500-3zM8 21.500h8', drone: 'M8 10.500h8v5H8zM12 15.500V18M8 11.500L4.500 8M16 11.500L19.500 8M2 7.500h5.500M16.500 7.500H22M10.500 13h.01M13.500 13h.01',
  last: 'M12 21V8M12 8L7 13M12 8l5 5M4 7.500a9 9 0 0 1 16 0',
};
const perkSign = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PERK_SIGNS[id]}"/></svg>`;
let _perkCards = null;               // the three on the table, while they are
const perkCardsOpen = () => !!_perkCards;

function perkCardsShow(deal) {
  if (!deal.length || _perkCards) return;
  const el = document.createElement('div'), touch = isTouchUI();
  el.id = 'perk-pick'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('data-no-i18n', '');
  el.innerHTML = `<h2>${I18N.t('Take one')}</h2><div class="three">${deal.map((p, i) => {
    const had = perkHas(p.id), friend = (p.goes || []).concat(PERKS.filter(q => q.goes?.includes(p.id)).map(q => q.id)).find(perkHas);
    const more = had ? I18N.t('Now {a}, then {b}', { a: p.by[had - 1], b: p.by[had] }) : friend ? I18N.t('Goes with: {name}', { name: I18N.t(perkById(friend).name) }) : '';
    return `<button type="button" class="r${p.rare}">${touch ? '' : `<kbd>${i + 1}</kbd>`}${perkSign(p.id)}<span><b>${I18N.t(p.name)}</b><em>${I18N.t(p.say, { n: p.by[had] })}</em><small>${more}</small></span><i>${p.by.map((_, k) => `<u class="${k < had ? 'had' : k === had ? 'new' : ''}"></u>`).join('')}</i></button>`;
  }).join('')}</div><p>${I18N.t(touch ? 'Tap a card' : 'Press 1, 2 or 3, or click')}</p><div class="left"><i></i></div>`;
  document.body.append(el);
  _perkCards = { el, deal, left: PERK_WAIT_S, bar: el.querySelector('.left i'), shown: performance.now(), locked: pointerLocked };
  el.querySelectorAll('button').forEach((b, i) => bindTap(b, () => perkCardsPick(i)));
  for (const kind of ['mousedown', 'touchstart', 'touchmove', 'touchend', 'click', 'wheel']) el.addEventListener(kind, e => e.stopPropagation(), { passive: true });
  shooting = false; if (isADS) setADS(false);
  if (match.zombie) match.zombie.storyLock = true;            // (you stand still as well)
  if (pointerLocked) releasePointer();
  playSoundEvent('draw', { volume: 0.5, minGap: 0 });
  window.addEventListener('keydown', perkCardsKey, true);
  eachFrame('perk-cards', dt => {
    const c = _perkCards; if (!c) return;
    if (!anyDialogOpen()) c.left -= dt;
    c.bar.style.transform = `scaleX(${Math.max(0, c.left / PERK_WAIT_S)})`;
    if (c.left <= 0) perkCardsPick(Math.min(1, c.deal.length - 1), true);
  });
}
function perkCardsKey(e) {
  if (e.metaKey || e.ctrlKey || e.altKey || anyDialogOpen()) return;
  e.stopImmediatePropagation();                                // (a 1 is a card now, not a weapon)
  const i = ['1', '2', '3'].indexOf(e.key); if (i < 0 || e.repeat) return;
  e.preventDefault(); perkCardsPick(i);
}
function perkCardsPick(i, late) {
  const c = _perkCards; if (!c || !c.deal[i] || (!late && performance.now() - c.shown < 350)) return;      // (a finger that was still shooting takes nothing)
  perkCardsShut(); perkTake(c.deal[i]);
  if (c.locked) requestPointerLockSafe();
}
function perkCardsShut() {
  const c = _perkCards; if (!c) return;
  _perkCards = null; offFrame('perk-cards'); window.removeEventListener('keydown', perkCardsKey, true); c.el.remove();
  if (match?.zombie) match.zombie.storyLock = false;
}

// What you have: a sign for each, how often you took it, and what is left of the bubble.
const perkSignList = () => perkRun.order.map(id => { const p = perkById(id), n = id === 'bubble' ? perkRun.ward : perkHas(id);
  return `<li class="r${p.rare}${id === 'last' && perkRun.usedLast || id === 'bubble' && !n ? ' out' : ''}" title="${I18N.t(p.name)}">${perkSign(id)}${n > 1 || id === 'bubble' ? `<b>${n}</b>` : ''}</li>`; }).join('');
let _perkList = null;
function perkListDraw() {
  _perkList ||= Object.assign(document.createElement('ul'), { id: 'perk-list' });
  _perkList.setAttribute('data-no-i18n', '');
  if (!_perkList.isConnected) document.getElementById('hud').append(_perkList);
  _perkList.innerHTML = perkRun ? perkSignList() : '';
}
// At the end: under the score, all you took on this climb. (The next score is written over it.)
function perksSaid() {
  if (!perkRun?.order.length) return;
  const row = document.createElement('div'); row.className = 'perk-said'; row.setAttribute('data-no-i18n', '');
  row.innerHTML = `<p>${I18N.t('This time you took:')}</p><ul>${perkRun.order.map(id => { const p = perkById(id), n = perkHas(id); return `<li class="r${p.rare}">${perkSign(id)}<span>${I18N.t(p.name)}${n > 1 ? ` <u>×${n}</u>` : ''}</span></li>`; }).join('')}</ul>`;
  setTimeout(() => document.getElementById('match-over-score').append(row));
}

I18N.add({
  'Take one': '选一个强化', 'Press 1, 2 or 3, or click': '按 1、2、3，或者用鼠标点', 'Tap a card': '点一张卡', 'Now {a}, then {b}': '现在 {a}，选了变 {b}', 'Goes with: {name}': '和「{name}」是一对', 'This time you took:': '这次你选了：',
  'Sharp Rounds': '磨尖子弹', 'All you hit with hurts {n}% more': '打什么都多疼 {n}%',
  'Quick Hands': '手脚麻利', 'You reload {n}% faster': '换弹快 {n}%',
  'Light Feet': '跑得快', 'You run {n}% faster': '跑步快 {n}%',
  'Thick Coat': '厚棉袄', 'Claws hurt you {n}% less': '被抓到少疼 {n}%',
  'Strong Arms': '大力气', 'Fists and blades hit {n}% harder': '拳头和刀棍重 {n}%',
  'Good Rest': '好好歇歇', 'A cleared floor gives you {n} more health': '每清一层，多回 {n} 血',
  'Fast Trigger': '打得快', 'You shoot and swing {n}% faster': '开枪、挥刀都快 {n}%',
  'Right Through': '穿透弹', 'Bullets fly on and hit {n} more behind': '子弹穿过去，再打中后面 {n} 个',
  'Fire Rounds': '火焰弹', 'What you hit burns: {n} damage in 3 seconds': '打中就着火，3 秒烧掉 {n} 血',
  'Frost Rounds': '冰冻弹', 'What you hit is slow for {n} s': '打中就变慢，慢 {n} 秒',
  'Bursting Heads': '爆头会炸', 'A headshot kill bursts: {n} damage all around': '爆头打倒会炸开，旁边的都掉 {n} 血',
  'Second Wind': '越打越有劲', 'Every 10 you beat give you {n} health': '每打倒 10 个，回 {n} 血',
  'Bubble': '泡泡盾', 'On every new floor the first {n} claws do nothing': '每到新的一层，先挡住 {n} 下',
  'Lightning': '闪电链', 'Every 3 s your hit jumps to 3 more: {n} damage each': '每 3 秒一次，闪电跳到旁边 3 个，各掉 {n} 血',
  'Little Helper': '小帮手', 'Flies with you and shoots: {n} of them': '{n} 架小飞机跟着你，帮你开枪',
  'One More Chance': '再来一次', 'You would fall, but you stand up with half your health. Once': '要倒下的时候，带着一半血再站起来。只有一次',
  'ONE MORE CHANCE': '再来一次', 'Back on your feet': '你又站起来了',
});
