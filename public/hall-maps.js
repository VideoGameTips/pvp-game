// FRESH GRID, FORGE, ALLEYS, CITADEL and RAIL YARD: the first five of the new maps (map-list.js says what each is; map-decor.js, forge-decor.js and
// alleys-decor.js give them their looks).

// FRESH GRID: an open proving ground. It was a blank floor while the maps were being remade: nowhere to hide and nothing to climb.
// Now rows of containers, four platforms with ramps and a low stand in the middle; [x, z, width, height, depth, tone], each with its twin across the middle.
planOwnMap('fresh_grid', () => {
  const both = list => list.flatMap(([x, ...rest]) => [[x, ...rest], [-x, ...rest]]);
  buildDuelMap('fresh_grid', { w: 100, d: 140, spawnZ: 66, ...GRID_LOOK, cover: [], ramps: [],
    macro: [
      [0, 58, 18, 3.4, 1.2, 'tall'], ...both([[20, 58, 6, 2.4, 2.4, 'low'], [38, 60, 2.4, 2.4, 6, 'low']]),       // what hides the pads
      [0, 0, 12, 1.4, 12, 'tall'], [0, 13, 6, 1.4, 2, 'low'], [13, 0, 2, 1.4, 6, 'low'],                          // the stand in the middle
      ...both([[27, 30, 12, 2.7, 12, 'tall'], [27, 30, 2.4, 2.4, 2.4, 'low', 2.7]]),                              // the four platforms, a crate on each
      ...both([[9, 27, 6, 2.4, 2.4, 'low'], [9, 42, 2.4, 2.4, 6, 'low'], [42, 40, 6, 2.4, 2.4, 'low'], [42, 16, 2.4, 2.4, 6, 'low'], [17, 47, 2.4, 1.4, 2.4, 'low']]),
      [27, 0, 2.4, 2.4, 6, 'low'], [40, 0, 6, 1.4, 2.4, 'low'], ...both([[18, 12, 1.2, 4, 8, 'tall']]),
    ],
    macroRamps: [27, -27].flatMap(x => [{ x, z: 16.5, ux: 0, uz: 1, w: 5, rise: 2.7, run: 7.5 }, { x, z: 43.5, ux: 0, uz: -1, w: 5, rise: 2.7, run: 7.5 }]) });
  _gridDress('fresh_grid');
});

// ── FORGE, ALLEYS, CITADEL, RAIL YARD ── four walled halls on a 1 m grid, W across and D long, drawn from the middle (x across, z from
// spawn to spawn). corners: the outline from the middle of the north side to the middle of the east side; the other three quarters mirror it.
// ground: the floor, as rows of squares [x0, x1, z0, z1]. draw() gets block(x, z, w, d, top, base), deck (a floor at `up`, with `under` of
// headroom below it), wall(x, z, span, axis, gap) with a doorway in its middle, and ramp(x, z, dir, run, width) up to the decks.
function hallMap(id, W, D, { corners, ground, wallTop, up, under, spawnHalf = 2, pois, note }, draw) {
  planOwnMap(id, () => {
    const quarter = (sx, sz) => corners.map(([x, z]) => [sx * x, sz * z]), doors = [];
    const outline = [...quarter(1, 1), ...quarter(1, -1).reverse(), ...quarter(-1, -1), ...quarter(-1, 1).reverse()];
    outline.unshift(outline.pop());
    buildBlueprintMap(id, W, D, { rects: ground, spawnA: [W / 2, 2, spawnHalf, 0.6], spawnB: [W / 2, D - 2, spawnHalf, 0.6] }, sheet => {
      const block = (x, z, w, d, top, base = 0) => addMapBox(id, x, (top + base) / 2, z, w, top - base, d, 0xffffff);
      outline.forEach(([x, z], i) => {
        const [u, v] = outline[(i + 1) % outline.length];
        block((x + u) / 2, (z + v) / 2, Math.abs(u - x) + 0.5, Math.abs(v - z) + 0.5, wallTop);
      });
      draw({ block, deck: (x, z, w, d) => block(x, z, w, d, up, under),
        wall: (x, z, span, axis, gap) => doors.push(openWall(block, x, z, span, axis, { gap, thick: 1, top: under, headroom: under > 4 ? 3.5 : 3 })),
        ramp: (x, z, dir, run, width) => sheet.ramp(W / 2 + x, D / 2 + z, dir, run, up, width) });
    });
    MAP_POIS[id] = pois;
    MAP_GROUPS[id].userData[note] = { grid: 1, outline, doors, upperY: up, underpass: under };
  });
}
const BOTH = [-1, 1];
hallMap('forge', 32, 32, {
  corners: [[3, -16], [3, -13], [7, -13], [7, -12], [10, -12], [10, -10], [12, -10], [12, -7], [13, -7], [13, -3], [16, -3]],
  ground: [[13, 18, 0, 2], [9, 22, 3, 3], [6, 25, 4, 5], [4, 27, 6, 8], [3, 28, 9, 12], [0, 31, 13, 18], [3, 28, 19, 22], [4, 27, 23, 25], [6, 25, 26, 27], [9, 22, 28, 28], [13, 18, 29, 31]],
  wallTop: 6, up: 4, under: 3.5, note: 'forge',
  pois: [['Central platform', 0, 3, 4], ['West ring', -9.5, 0, 4], ['East ring', 9.5, 0, 4], ['North approach', 0, -10, 0], ['South approach', 0, 10, 0]],
}, ({ block, deck, ramp }) => {
  deck(0, 0, 8, 8);
  block(0, 0, 3, 3, 3.5);
  for (const x of [-1.5, 1.5]) block(x, 0, 1, 4, 12, 4);               // a hollow tower on a central platform you can walk on
  block(0, 0, 2, 4, 6, 4); block(0, 0, 2, 4, 12, 10);
  for (const side of BOTH) {
    deck(0, side * 9.5, 16, 3); deck(side * 9.5, 0, 3, 16);
    deck(0, side * 6, 3, 4); deck(side * 6, 0, 4, 3);
    block(side * 2, -side * 7, 2, 1, 2);
    for (const end of BOTH) {
      deck(side * 9, end * 9, 2, 2);
      block(side * 9, end * 9, 1, 1, 3.5);
      block(side * 4.5, end * 10, 2, 2, 1.5);
      ramp(side * 6, end, end > 0 ? 'S' : 'N', 7, 3);
    }
  }
});
hallMap('alleys', 28, 40, {
  corners: [[4, -20], [4, -17], [14, -17]],
  ground: [[10, 17, 0, 2], [0, 27, 3, 36], [10, 17, 37, 39]],
  wallTop: 6, up: 4, under: 3.5, note: 'alleys',
  pois: [['West outer lane', -12, 0, 0], ['East outer lane', 12, 0, 0], ['West roof crossing', -6.5, 0, 4], ['East roof crossing', 6.5, 0, 4], ['North bridge', 0, -8, 4], ['South bridge', 0, 8, 4]],
}, ({ block, deck, wall, ramp }) => {
  for (const side of BOTH) for (const end of BOTH) {
    const x = side * 6.5, z = end * 8;
    for (const edge of BOTH) { wall(x, z + edge * 5, 7, 'x', 3); wall(x + edge * 3.5, z, 10, 'z', 3); }
    deck(x, z, 7.5, 10.5);
    block(side * 10, -end * 15, 1.5, 1, 1.5);
    ramp(-side * 1.25, end * (side === end ? 11 : 5), side > 0 ? 'E' : 'W', 4, 2);      // (offset: opposite ramps must not meet in the main alley)
  }
  for (const side of BOTH) { deck(0, side * 8, 6.5, 3.5); deck(side * 6.5, 0, 3.5, 6.5); }
  block(0, 0, 4, 3, 2.5);
});
hallMap('citadel', 40, 48, {
  corners: [[4, -24], [4, -21], [8, -21], [8, -19], [12, -19], [12, -17], [17, -17], [17, -4], [20, -4]],
  ground: [[16, 23, 0, 2], [12, 27, 3, 4], [8, 31, 5, 6], [3, 36, 7, 19], [0, 39, 20, 27], [3, 36, 28, 40], [8, 31, 41, 42], [12, 27, 43, 44], [16, 23, 45, 47]],
  wallTop: 7, up: 5, under: 4.5, note: 'citadel',
  pois: [['Keep roof', 0, 3, 5], ['West battlement', -11, 0, 5], ['East battlement', 11, 0, 5], ['North approach', 0, -17, 0], ['South approach', 0, 17, 0]],
}, ({ block, deck, wall, ramp }) => {
  for (const side of BOTH) {
    wall(0, side * 5, 12, 'x', 4); wall(side * 6, 0, 10, 'z', 4);
    ramp(side * 11.25, side * 3.5, side > 0 ? 'W' : 'E', 5, 2);         // (the climb to the keep's roof passes below the side catwalk)
    deck(side * 11, 0, 3, 18.5);
    for (const end of BOTH) {
      const x = side * 11, z = end * 12;
      wall(x, z - 3, 6, 'x', 3); wall(x, z + 3, 6, 'x', 3); wall(x + side * 3, z, 6, 'z', 3);
      block(x - side * 3, z, 1, 6, 4.5);                                // no door on this face: it carries the tower's ramp
      deck(x, z, 6.5, 6.5);
      ramp(side * 0.75, z, side > 0 ? 'E' : 'W', 7, 2.5);
      for (const dx of [-2, 2]) for (const dz of [-2, 2]) block(x + dx, z + dz, 1, 1, 6.5, 5);
      block(side * 6, end * 17, 2, 2, 1.5);
    }
  }
  deck(0, 0, 12.5, 10.5);
  block(0, 0, 4, 2, 2.5);
  for (const x of [-4, 4]) for (const z of [-3, 3]) block(x, z, 1, 1, 7, 5);
});
hallMap('rail_yard', 32, 56, {
  corners: [[6, -28], [6, -25], [13, -25], [13, -7], [16, -7]],
  ground: [[10, 21, 0, 2], [3, 28, 3, 20], [0, 31, 21, 34], [3, 28, 35, 52], [10, 21, 53, 55]],
  wallTop: 7, up: 4.5, under: 4, spawnHalf: 2.5, note: 'railYard',
  pois: [['Gantry crossing', 0, 0, 4.5], ['West loading platform', -9.5, 0, 4.5], ['East loading platform', 9.5, 0, 4.5], ['West track lane', -6.75, 0, 0], ['East track lane', 6.75, 0, 0]],
}, ({ block, deck, ramp }) => {
  for (const x of [-8, 0, 8]) for (const edge of BOTH) block(x + edge * 0.75, 0, 0.25, 44, 0.25);          // three tracks
  for (const side of BOTH) {
    deck(side * 9.5, 0, 4, 32);
    for (const end of BOTH) {
      block(side * 4.5, end * 9.5, 3, 7, 2);
      block(side * 11, end * 12, 0.75, 0.75, 4);
      ramp(side * 9.5, end * 23, end > 0 ? 'N' : 'S', 7, 3);
    }
    block(side * 11, -side * 6, 1.5, 2, 1);
    block(side * 12, 0, 1, 1, 8);
  }
  block(0, 0, 5, 3, 2);                                                 // (low enough to stand on below the crossings)
  for (const z of [-10, 0, 10]) deck(0, z, 23, 3);
  block(0, 0, 25, 1.5, 8.5, 8);
});
