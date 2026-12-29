// Which ways to play there are, in which group, what PLAY starts and which kits are ready to use: all of it is this one table.
// The groups are the menu of the arena: a picture for each, on the first screen and on the mode screen, and PLAY starts what belongs to the one that is
// open. Three of them are also games of their own (/hill/, /zombies/, /party/: window.PVP_GAME, which-game.js); there it is that one group, no menu.
// The rules of a mode are in GAME_MODE_CONFIGS (game.js). This file is there before game.js, which wires the cards.
(() => {
  'use strict';
  // id: [name, what you do there, icon (icons.js)]
  const MODES = {
    '1v1': ['1v1', 'You against one', 'duel'], '2v2': ['2v2', '1 teammate, 2 enemies', 'team'], '3v3': ['3v3', '2 teammates, 3 enemies', 'team'],
    '5v5': ['5v5', '4 teammates, 5 enemies', 'team'], '10v10': ['10v10', 'The big team fight', 'team'],
    ffa5: ['FFA · 5 Bots', 'Everyone for themselves', 'ffa'], ffa15: ['FFA · 15 Bots', 'Everyone for themselves, and crowded', 'ffa'],
    m4_tower: ['M4 TOWER', 'Same rifle for all, first to 99', 'building'], m4_tower_big: ['BIG TOWER', 'Three floors, first to 99', 'building'], m4_tower_super: ['SUPER TOWER', 'Four floors, first to 99', 'building'],
    koth: ['KING OF THE HILL', '100 fighters, 3 lives each. Last one alive wins', 'mountain'], koth_volcano: ['VOLCANO ISLAND', 'The lava rises. Last of 100 alive wins', 'volcano'],
    koth_islands: ['ISLAND WAR', 'Planes and bases. Last of 100 alive wins', 'island'], koth_hills: ['HILL COUNTRY', 'Tanks and jeeps. Last of 100 alive wins', 'hills'],
    squad3: ['SQUAD HILL · 3s', 'Squads of 3. Back in while a mate lives', 'crown'], squad4: ['SQUAD HILL · 4s', 'Squads of 4. Back in while a mate lives', 'crown'],
    frontlines: ['FRONTLINES', 'Push the enemy back, line by line', 'flag'], base_raid: ['BASE RAID', 'Storm a guarded base with your team', 'castle'], dday: ['D-DAY', 'Hold the hill for 3 waves', 'boat'],
    zombies: ['ZOMBIE TOWER', 'Climb 24 floors, starting with your fists', 'zombie'], laststand: ['HOLD THE FARM', 'Zombies from all sides, 3 teammates beside you', 'farm'], infection: ['INFECTION', 'One bite and you are one of them', 'virus'],
    boss: ['BOSS FIGHT', 'You against a giant robot', 'robot'], boss_core: ['BOSS: THE CORE', 'Rings, shockwaves and beams', 'core'], boss_arsenal: ['BOSS: THE ARSENAL', 'A boss with every weapon there is', 'rocket'],
    underworld: ['UNDERWORLD', 'A story in 16 missions', 'book'], backrooms: ['BACKROOMS', 'Find the way out, level by level', 'door'],
    party_cup: ['PARTY CUP', 'Five games in a row, then the podium', 'crown'],
    gungame: ['GUN GAME', 'Every kill gives you the next gun', 'gun'], piefight: ['PIE FIGHT', 'Nothing but cream pies', 'pie'], roulette: ['WEAPON ROULETTE', 'A new random gun every 20 s', 'swap'],
    rocket_rumble: ['ROCKET RUMBLE', 'Rockets only. Fly on your own blast', 'rocket'], dice_duel: ['DICE DUEL', 'Roll a die for your weapon', 'dice'], juggernaut: ['JUGGERNAUT', 'One giant against ten hunters', 'shield'],
    oitc: ['ONE IN THE CHAMBER', 'One bullet. One hit. Make it count', 'bullet'], sniper_only: ['SNIPER ONLY', 'Everyone has the same sniper rifle', 'scope'], speedrun: ['SPEEDRUN', '20 bots, as fast as you can', 'timer'],
    parkour: ['PARKOUR', 'Race over the rooftops. No guns', 'climb'], obby: ['OBBY', 'Jump the course. It never ends', 'climb'], wave_dash: ['WAVE DASH', 'Fly between the spikes', 'wave'],
    range: ['SHOOTING RANGE', 'Try any gun. Nobody shoots back', 'target'], aim_trainer: ['AIM TRAINER', 'Hit the moving targets', 'scope'],
    battle_simulator: ['BATTLE SIMULATOR', 'Place two armies and watch', 'map'], lobby13: ['THE NEXUS', 'The lobby: walk about, meet people', 'home'],
  };
  // quick: what PLAY starts while this group is open (first: something bigger than one match, that begins with that mode).
  // starter: the same mode for somebody's first matches, with fewer and weaker bots and a goal within reach.
  const STARTER = { matches: 3, allies: 3, enemies: 3, killGoal: 30, timeLimit: 240, botHp: 200, difficulty: 'easy' };
  // game: which of the four games of this page the group is, for the wins and the boards of the site.
  const GROUPS = {
    fight: { game: 'arena', name: 'BATTLE', about: 'Teams and duels', quick: { mode: '5v5', starter: STARTER, starterMaps: ['rail_yard', 'forge', 'citadel', 'alleys'] },
      modes: ['5v5', '1v1', 'ffa5', '3v3', '2v2', '10v10', 'ffa15', 'm4_tower', 'm4_tower_big', 'm4_tower_super'] },
    big: { game: 'hill', name: 'KING OF THE HILL', about: '100 fighters and tanks', quick: { mode: 'koth' },
      modes: ['koth', 'koth_hills', 'koth_islands', 'koth_volcano', 'squad3', 'squad4', 'frontlines', 'base_raid', 'dday'] },
    zombies: { game: 'zombies', name: 'ZOMBIE TOWER', about: 'Zombies and giant bosses', quick: { mode: 'zombies' },
      modes: ['zombies', 'laststand', 'infection', 'boss', 'boss_core', 'boss_arsenal', 'underworld', 'backrooms'] },
    party: { game: 'party', name: 'PARTY BRAWL', about: 'Pies, rockets, dice', quick: { mode: 'piefight', first: 'party_cup' },
      modes: ['party_cup', 'parkour', 'piefight', 'gungame', 'rocket_rumble', 'roulette', 'juggernaut', 'dice_duel', 'oitc', 'sniper_only', 'speedrun', 'obby', 'wave_dash'] },
    practice: { game: 'arena', name: 'PRACTICE', about: 'Try any gun', quick: { mode: 'range', first: 'range' },
      modes: ['range', 'aim_trainer', 'battle_simulator', 'lobby13'] },
  };
  // Ready kits: in every slot the first thing of the list that the player owns. The last of each list everybody has from the start.
  const KITS = [
    { id: 'all', name: 'ALL-ROUND', about: 'Good everywhere. Start with this one', icon: 'star', p: ['ak20'], s: ['pistol'], m: ['frying_pan'], u: ['frag'] },
    { id: 'near', name: 'UP CLOSE', about: 'Run at them. Strongest right in front of you', icon: 'bolt', p: ['sg8'], s: ['pistol'], m: ['frying_pan'], u: ['medkit'] },
    { id: 'far', name: 'FROM FAR', about: 'Stay back, aim, one shot at a time', icon: 'scope', p: ['srx', 'lever', 'ak20'], s: ['flare'], m: ['fists'], u: ['medkit'] },
    { id: 'fast', name: 'FAST', about: 'Light things, quick feet', icon: 'timer', p: ['vector', 'mp40', 'p90'], s: ['pistol'], m: ['fists'], u: ['adrenaline', 'frag'] },      // (shown to whoever owns one of the three)
  ];

  window.I18N?.add?.({ 'PARTY CUP': '派对杯', 'Five games in a row, then the podium': '五个小游戏连着打，最后上领奖台' });      // (on the first screen, before the cup's own words are here)

  const alone = !!window.PVP_GAME && window.PVP_GAME !== 'arena', groups = Object.entries(GROUPS).map(([id, g]) => ({ id, ...g })).filter(g => !alone || g.game === window.PVP_GAME);
  window.PVP_SETS = {
    groups, kits: KITS, modes: MODES,
    label: id => MODES[id]?.[0] || String(id || '').toUpperCase(),
    icon: id => MODES[id]?.[2] || 'play',
    gameOf: id => Object.values(GROUPS).find(g => g.modes.includes(id))?.game || 'arena',
    isParty: id => GROUPS.party.modes.includes(id),
    arena: new URL(document.baseURI).pathname.startsWith('/pvp/') ? '/outblast/' : '?game=arena',      // the address of the game with the menu
  };

  // The menu and the cards of the mode screen. (A mode is a button: it can be reached with the keyboard too.)
  const icon = window.PVP_ICON || (() => '');
  const tabs = document.getElementById('mode-tabs'), lists = document.getElementById('mode-lists');
  if (!tabs || !lists) return;
  tabs.hidden = groups.length < 2;
  tabs.innerHTML = groups.map((g, i) => `<button type="button" class="mode-tab menu-card${i ? '' : ' on'}" role="tab" aria-selected="${!i}" data-group="${g.id}"><b>${g.name}</b><span>${g.about}</span></button>`).join('');
  lists.innerHTML = groups.map((g, i) => `<div class="mode-group" data-group="${g.id}"${i ? ' hidden' : ''}>` + g.modes.filter(id => id !== g.quick.first).map(id => {      // (that one is the big button already)
    const [name, about, ico] = MODES[id];
    return `<button type="button" class="mode-card" data-mode="${id}">${icon(ico)}<b>${name}</b><span>${about}</span></button>`;
  }).join('') + '</div>').join('');

  // One of the three by itself: the way to the arena, where all of it is.
  const more = document.getElementById('other-games');
  if (!more || !alone) return;
  more.hidden = false;
  more.innerHTML = `<h2>MORE GAMES</h2><div><a href="${window.PVP_SETS.arena}"><img src="start-arena.webp" alt="" loading="lazy"><b>OUTBLAST</b><span>Every way to play, in one menu</span></a></div>`;
})();
