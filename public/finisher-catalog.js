// The two finisher packs from Andy's sheets: what is in them, how rare, and the price. Shared by the page and server.js
// (the one list both go by). The moves themselves are in finisher-packs.js.
(function (root) {
  'use strict';
  // [id, name, rarity, kill-feed word, colour, description]
  const PACKS = [
    { id: 'finisher_pack_1', name: 'Execution Premium', price: 2400, list: [
      ['fp1_rickroll', 'Rickrolled', 'epic', 'RICKROLLED', 0xff77dd, 'A giant screen drops in and they cannot help dancing to it.'],
      ['fp1_404', '404 Not Found', 'rare', '404', 0x55bbff, 'Glitches out until the body cannot be found.'],
      ['fp1_donut', 'Donutified', 'rare', 'DONUTIFIED', 0xff7ac0, 'Squeezed into one enormous sprinkled donut.'],
      ['fp1_ragequit', 'Rage Quit', 'rare', 'RAGE QUIT', 0xff4444, 'Shakes with rage while an error window says they left.'],
      ['fp1_disintegrate', 'Disintegration', 'epic', 'DISINTEGRATED', 0xcfc8ff, 'Blows away one white cube at a time.'],
      ['fp1_skill', 'Skill Issue', 'epic', 'SKILL ISSUE', 0xff2a2a, 'A rubber stamp the size of a car says it all.'],
      ['fp1_chicken', 'Chickenout', 'rare', 'CHICKENED OUT', 0xffffff, 'Turns into a chicken and runs for it.'],
      ['fp1_continued', 'To Be Continued', 'rare', 'TO BE CONTINUED', 0xbbbbbb, 'The picture freezes mid-fall. Find out next time.'],
      ['fp1_trash', 'Trash Day', 'rare', 'TAKEN OUT', 0x9aa6b0, 'Hops into the bin. The lid comes down.'],
      ['fp1_ascend', 'Ascension', 'epic', 'ASCENDED', 0xffe27a, 'A golden beam lifts them away.'],
      ['fp1_blackhole', 'Black Hole', 'epic', 'SWALLOWED', 0x9a4aff, 'Spirals into a black hole, rocks and all.'],
      ['fp1_uninstall', 'Uninstalled', 'legendary', 'UNINSTALLED', 0x55ff88, 'Uninstalling player... 100%.'],
      ['fp1_nuke', 'Nuclear', 'legendary', 'NUKED', 0xffaa33, 'A mushroom cloud, a shadow, nothing.'],
      ['fp1_freeze', 'Freezing', 'rare', 'ICED', 0x9fe8ff, 'Sealed in a block of ice that cracks apart.'],
      ['fp1_strike', 'Lightning Strike', 'epic', 'STRUCK', 0x77bbff, 'The sky picks them out.'],
      ['fp1_meteor', 'Meteor Strike', 'epic', 'FLATTENED', 0xff7a22, 'One very accurate rock.'],
      ['fp1_lasergrid', 'Laser Grid', 'rare', 'DICED', 0xff3344, 'A cage of lasers closes in.'],
      ['fp1_crush', 'Gravity Crush', 'epic', 'CRUSHED', 0xa070ff, 'Two slabs of rock meet in the middle.'],
      ['fp1_portal', 'Portal Delete', 'epic', 'DELETED', 0xcc55ff, 'Dragged through a portal that shuts behind them.'],
      ['fp1_clones', 'Cloned & Deleted', 'legendary', 'WRONG CLONE', 0x55ccff, 'Spot the real one. It has a red cross on it.'],
      ['fp1_rewind', 'Time Rewind', 'rare', 'REWOUND', 0x9fd0ff, 'Time runs backwards until there is nothing left.'],
      ['fp1_baguette', 'Baguette Strike', 'rare', 'BREADED', 0xe0a04a, 'Swatted by a loaf longer than they are.'],
      ['fp1_danceoff', 'Dance Off', 'epic', 'OUT-DANCED', 0xff55ee, 'One last spin on their head.'],
      ['fp1_hyperspace', 'Hyperspace', 'legendary', 'WARPED', 0x44aaff, 'Stretched thin and gone at light speed.'],
    ] },
    { id: 'finisher_pack_2', name: 'Total Humiliation', price: 2400, list: [
      ['fp2_anvil', 'Anvil Drop', 'rare', 'ANVILLED', 0xffc866, 'The classic.'],
      ['fp2_judgment', 'Lightning Judgment', 'epic', 'JUDGED', 0x55aaff, 'A pillar of lightning with a ruling.'],
      ['fp2_crate', 'Explosive Crate', 'rare', 'CRATED', 0xff5a33, 'A red crate lands beside them. It was full.'],
      ['fp2_uppercut', 'Teleport Uppercut', 'rare', 'UPPERCUT', 0xb070ff, 'Someone appears just long enough to send them flying.'],
      ['fp2_bonk', 'The Bonk', 'rare', 'BONKED', 0xffd23a, 'A mallet, then stars.'],
      ['fp2_comet', 'Comet Launch', 'epic', 'LAUNCHED', 0xffa044, 'Leaves the planet on a tail of fire.'],
      ['fp2_banish', 'Banished', 'epic', 'BANISHED', 0xaa55ff, 'Chained inside a circle and hauled away.'],
      ['fp2_card', 'Cardinated', 'rare', 'DRAW FOUR', 0xe53030, 'Hit by a +4. Nothing to play.'],
      ['fp2_vending', 'Vending Machine', 'rare', 'VENDED', 0x9a55ff, 'Stocked, bought and dispensed.'],
      ['fp2_sharknado', 'Sharknado', 'epic', 'CHOMPED', 0x44bbff, 'A waterspout with passengers.'],
      ['fp2_pixel', 'Pixelated', 'rare', 'PIXELATED', 0x88ccff, 'Resolution drops until they do.'],
      ['fp2_soup', 'Soupified', 'rare', 'SOUPED', 0xff8a22, 'Into the pot.'],
      ['fp2_party', 'Dance Party', 'epic', 'PARTIED', 0xff44cc, 'Speakers, disco ball, shades. No choice.'],
      ['fp2_puppet', 'String Puppet', 'rare', 'PUPPETEERED', 0xc89a55, 'Strung up, jerked about, cut loose.'],
      ['fp2_gacha', 'Gacha Pack', 'epic', 'COLLECTED', 0xff66aa, 'Comes out as a common.'],
      ['fp2_vaporize', 'Laser Vaporize', 'legendary', 'VAPORIZED', 0xff2233, 'Every laser in the building at once.'],
      ['fp2_statue', 'Ice Statue', 'rare', 'ON DISPLAY', 0xbfeaff, 'Crystals grow round them and leave a statue.'],
      ['fp2_book', 'Book Closed', 'rare', 'CASE CLOSED', 0xffc83a, 'The end of their chapter, loudly.'],
      ['fp2_ko', 'K.O. Counter', 'epic', 'K.O.', 0xff7a1a, 'Down for the count.'],
      ['fp2_meteors', 'Meteor Rain', 'epic', 'STARSTRUCK', 0xff6a1a, 'Not one rock this time.'],
      ['fp2_zoom', 'Camera Zoom', 'rare', 'CAUGHT', 0xffffff, '!! Everybody look at that face.'],
      ['fp2_toss', 'Portal Toss', 'epic', 'TOSSED', 0x9a55ff, 'In one portal, out the other, again and again.'],
      ['fp2_gold', 'Golden Statue', 'legendary', 'GILDED', 0xffd23a, 'Solid gold, on a plinth, with laurels.'],
      ['fp2_erased', 'Finale: Erased', 'legendary', 'ERASED', 0xffffff, 'Rubbed out of the picture, line by line.'],
    ] },
  ];
  const ids = PACKS.flatMap(p => p.list.map(f => f[0]));
  const packOf = id => PACKS.find(p => p.list.some(f => f[0] === id)) || null;
  const api = { PACKS, ids, packOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PVP_FINISHER_PACKS = api;
})(typeof window !== 'undefined' ? window : globalThis);
