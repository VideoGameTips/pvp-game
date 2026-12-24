// The designer wraps: names, colours and finish. How each is painted is in wrap-drawings.js, which comes with the guns (packs.js).
(() => {
  'use strict';
  const catalog = [];
  const looks = {};
  function add(id, name, rarity, c, metal, rough, pat, options = {}) {
    const [body, accent] = c;
    const sw = c.slice(0, 2).map(color => '#' + color.toString(16).padStart(6, '0'));
    catalog.push({ id, name, rarity, body, accent, sw });
    looks[id] = { pat, c, metal, rough, noSwap: true, ...options };
  }

  add('monarch', 'Monarch', 'legendary', [0x0a1538, 0x286fdf], .24, .29, 'monarchWing', { foil: 'monarch' });
  add('undertow', 'Undertow', 'epic', [0xf1e1bc, 0x1d3868], .08, .48, 'woodcutWaves');
  add('marbleheart', 'Marbleheart', 'epic', [0xf9f6f4, 0xc49181], .10, .17, 'marbleRose');
  add('opalescent', 'Opalescent', 'legendary', [0xf3f2ec, 0x82dabc], .12, .19, 'opalFlecks', { foil: 'opal' });
  for (const [id, name, colors, number, team] of [
    ['pole_position','Pole Position / Apex',[0xb31f2e,0xf7eee0,0x261b26],'07','APEX'],
    ['pole_position_slipstream','Pole Position / Slipstream',[0x1656a6,0xffb737,0x101b30],'24','SLIPSTREAM'],
    ['pole_position_endurance','Pole Position / Endurance',[0x13796e,0xf5d8a5,0x102a33],'63','ENDURANCE'],
  ]) add(id, name, 'rare', colors, .22, .37, 'raceLivery', { number, team });
  add('carbon_weave', 'Carbon Weave', 'rare', [0x20242b,0xb69555], .53, .26, 'goldTwill', { foil: 'twill' });
  add('lost_expedition', 'Lost Expedition', 'epic', [0xd5b783,0x594431], .02, .64, 'parchmentChart');
  add('prism_shift', 'Prism Shift', 'legendary', [0xe884b2,0x958dea], .44, .19, 'dichroicFacets', { foil: 'prism' });
  add('verdigris', 'Verdigris', 'epic', [0xbf7650,0x388d82], .60, .36, 'weatheredCopper');
  add('arcade_fever', 'Arcade Fever', 'epic', [0x211434,0xff50ae], .08, .67, 'arcadeCarpet');
  add('breaking_news', 'Breaking News', 'epic', [0xe9e6df,0x292828], .02, .63, 'newsprint');

  // the ones you earn: each is painted by the drawing of its own name
  function prestige(id, name, requirement, colors, metal, rough, unavailable = false) {
    const key = 'prestige_' + id;
    add(key, name, 'legendary', colors, metal, rough, key);
    Object.assign(catalog.at(-1), { prestige: requirement, unavailable });
  }
  prestige('untouchable', 'Untouchable', 'Win 25 ranked PvP matches in a row.', [0xeeeae3,0x202228], .05, .78);
  prestige('against_all_odds', 'Against All Odds', 'Win a real 1v5 clutch. Requires a five-player elimination mode.', [0x282b30,0xc4cbd2], .34, .43, true);
  prestige('legends_mark', "Legend's Mark", 'Reach Legend rank.', [0x181d29,0xd9bc79], .45, .25);
  prestige('deadeye', 'Deadeye', 'Land 1,000 PvP headshot eliminations with one weapon.', [0x172825,0xdab17d], .20, .46);
  prestige('first_hundred', 'The First Hundred', 'Earn one of the first 100 Legend places.', [0x16364b,0xb7e2db], .32, .38);
  prestige('worldbreaker', 'Worldbreaker', 'Finish a ranked season at #1.', [0xf7f5ed,0xb68d42], .32, .23);

  window.PVP_COLLECTION_WRAPS = { catalog, looks };
})();
