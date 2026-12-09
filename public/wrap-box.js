// 📦 The Wrap Box: one box deals one wrap for one weapon, and that weapon only. The server rolls it (server.js requires this
// file) and the page shows it (game.js). A box never deals a pair you already own.
(function (root) {
  'use strict';
  const ID = 'wrap_box';          // the unopened count lives in the account's skinCasePacks under this key
  const COST = 1000;
  const ODDS = { rare: 50, epic: 35, legendary: 15 };
  // The designer wraps: only a box gives them. (Ids match WEAPON_SKINS in game.js and collection-wraps.js.)
  const WRAPS = {
    contour: 'rare', carbon_weave: 'rare',
    oil_spill: 'epic', drought: 'epic', packet_loss: 'epic', undertow: 'epic', marbleheart: 'epic',
    lost_expedition: 'epic', verdigris: 'epic', arcade_fever: 'epic', breaking_news: 'epic',
    porcelain: 'legendary', counterfeit: 'legendary', celestial_atlas: 'legendary', cathedral: 'legendary',
    monarch: 'legendary', opalescent: 'legendary', prism_shift: 'legendary',
  };
  const isBoxWrap = wrap => Object.prototype.hasOwnProperty.call(WRAPS, wrap);
  const entry = (wrap, item) => 'wb__' + wrap + '__' + item;          // one line of skinInventory
  const parse = line => {
    const [tag, wrap, item] = String(line).split('__');
    return tag === 'wb' && isBoxWrap(wrap) && item ? { wrap, item } : null;
  };
  // items: the weapons, melees and utilities the account can use. Rarity first (by ODDS), then any pair of that rarity not owned yet.
  function roll(inventory, items, random = Math.random) {
    const have = new Set(inventory), groups = {};
    for (const [wrap, rarity] of Object.entries(WRAPS)) {
      for (const item of items) if (!have.has(entry(wrap, item))) (groups[rarity] ||= []).push({ wrap, item, rarity });
    }
    const open = Object.keys(ODDS).filter(r => groups[r]);
    if (!open.length) return null;
    let at = random() * open.reduce((sum, r) => sum + ODDS[r], 0);
    const rarity = open.find(r => (at -= ODDS[r]) < 0) || open[open.length - 1];
    return groups[rarity][Math.floor(random() * groups[rarity].length)];
  }
  const api = { ID, COST, ODDS, WRAPS, isBoxWrap, entry, parse, roll };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PVP_WRAP_BOX = api;
})(typeof window !== 'undefined' ? window : globalThis);
