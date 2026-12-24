// The guide's lists, made from the game's own tables when the page opens, so they are never old: the ways to play (game-sets.js),
// what everything costs and does (weapon-stats.json, written by  node tools/verify-boot.js --dump-stats).
(async () => {
  const $ = id => document.getElementById(id), n = v => v.toLocaleString('en-US');
  const { groups, modes } = PVP_SETS;
  $('mode-tables').innerHTML = groups.map(g => `<h3>${g.name}</h3><div class="table"><table>${g.modes.map(id => `<tr><td><b>${modes[id][0]}</b></td><td>${modes[id][1]}</td></tr>`).join('')}</table></div>`).join('');
  const d = await (await fetch('weapon-stats.json')).json(), shop = list => list.filter(x => x.price != null).sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  const count = { weapons: 0, modes: groups.reduce((sum, g) => sum + g.modes.length, 0) - 1, bundles: d.bundles.length };           // (the lobby is not one)
  const price = x => `<td class="num">${x.price ? n(x.price) : 'Free'}</td>`, name = x => { const t = PVP_SHOP_CATALOG.tiers[x.tier]; return `<td><span class="dot" style="background:${t.color}"></span><b data-no-i18n>${x.name}</b></td><td>${x.type}</td>`; };
  const table = (id, head, list, cells) => { count.weapons += list.length; $(id).innerHTML = `<div class="table"><table><tr>${head.map((h, i) => `<th${i > 1 ? ' class="num"' : ''}>${h}</th>`).join('')}</tr>${list.map(x => `<tr>${name(x)}${cells(x).map(c => `<td class="num">${c}</td>`).join('')}${price(x)}</tr>`).join('')}</table></div>`; };
  const gun = g => [g.damage + (g.pellets > 1 ? ' × ' + g.pellets : ''), g.noReload ? '∞' : g.magazine, g.shotsPerSec.toFixed(1)], guns = ['Name', 'Kind', 'Damage', 'Magazine', 'Shots a second', 'Donuts'];
  table('list-primary', guns, shop(d.guns.filter(g => g.slot === 'primary')), gun);
  table('list-secondary', guns, shop(d.guns.filter(g => g.slot === 'secondary')), gun);
  table('list-melee', ['Name', 'Kind', 'Damage', 'Reach', 'Swings a second', 'Donuts'], shop(d.melees), m => [m.damage, m.reachM + ' m', m.swingsPerSec.toFixed(1)]);
  table('list-utility', ['Name', 'Kind', 'Damage', 'Heals', 'Uses', 'Donuts'], shop(d.utilities), u => [u.damage || '–', u.heal || '–', u.comesBackSec ? 'Again after ' + u.comesBackSec + ' s' : u.uses]);
  $('list-bundles').innerHTML = `<div class="table"><table><tr><th>Pack</th><th>What is in it</th><th class="num">Donuts</th></tr>${d.bundles.map(b => `<tr><td><b data-no-i18n>${b.name}</b></td><td data-no-i18n>${b.items.join(' · ')}</td><td class="num">${n(b.price)}</td></tr>`).join('')}</table></div>`;
  $('counts').innerHTML = [[count.weapons, 'Weapons and items'], [count.modes, 'Ways to play'], [count.bundles, 'Packs']].map(([many, what]) => `<div class="stat-box"><b>${many}</b><span>${what}</span></div>`).join('');
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();          // the lists have pushed it down
})();
