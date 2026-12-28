// One page, four games. On sushigamelab.com /outblast/ is the arena with all of it in its menu (called PVP Arena until 2026-12-28: /pvp/ still opens it, and its
// files and its boards are still called that); /hill/, /zombies/ and /party/ are three parts of that menu as
// games of their own, each with its name and picture on the first screen and its boards on the site. (The site shows only the arena, for now.) They share this page, its files (the
// server says <base href="/pvp/"> in them, so nothing is fetched twice) and the accounts. Anywhere else, or with ?game=all, everything is in one game.
// ?game=hill does the same as the address /hill/: for trying it on your own computer.  Read before everything else.
(() => {
  'use strict';
  const GAMES = {                     // slug: what the site calls it (its boards, and its address where there is no other: `at`)
    arena: { slug: 'pvp', at: 'outblast', name: 'OUTBLAST', line: 'Free 3D arena shooter · no download' },
    hill: { slug: 'hill', name: 'KING OF THE HILL', line: '100 fighters, tanks and planes. Last one alive wins' },
    zombies: { slug: 'zombies', name: 'ZOMBIE TOWER', line: '24 floors full of zombies. How high do you get?' },
    party: { slug: 'party', name: 'PARTY BRAWL', line: 'Pies, rockets, dice: silly fights with friends' },
  };
  const path = location.pathname.split('/')[1], asked = new URLSearchParams(location.search).get('game');
  const is = id => Object.hasOwn(GAMES, id), id = is(asked) ? asked : asked ? null : path === 'pvp' || path === GAMES.arena.at ? 'arena' : path !== 'arena' && is(path) ? path : null;
  if (id) document.documentElement.dataset.game = id;      // (its picture: start-screen.css)
  window.PVP_GAME = id;
  window.PVP_GAMES = GAMES;
})();
