// 🗺️ THE OLD MAPS: everything from before the maps were remade (ARCHIVED_MAP_IDS in game.js). No normal mode deals one, so this file is not
// part of the page: game.js fetches it (needMap) the first time somebody asks for one of these, which is the story campaign (13 of them are
// its missions), the Battle Simulator, a replay from long ago, or the admin's map builder. A map is drawn when it is asked for, not before.
//
// It runs in the same scope as game.js and fills the same tables (themes, layouts, scenery, gimmicks, music). OLD_MAPS[id] draws a map that
// does not come from a hand-built layout in _BESPOKE; buildOldMap(id), at the end, does the whole job for one.
// To bring one back for good: move what is filed under its id here into game.js, and add the id to NEW_MAP_IDS there and in server.js.
const OLD_MAPS = {};
Object.assign(MAP_NAMES, {
  blank: 'CLASSIC', cyber: 'CYBER ALLEY', space: 'SPACE STATION', super_arena: 'SUPER BIG ARENA', traffic_cone_republic: 'CONE REPUBLIC', grid_trenches: 'TRENCHES (WHITE GRID)',
  duel_crossroads: 'CROSSROADS', duel_pillars: 'PILLAR HALL', duel_platform: 'HIGH GROUND', duel_alley: 'BACK ALLEY', duel_cells: 'CELL BLOCK', duel_loft: 'MEZZANINE', duel_yard: 'CONTAINER YARD',
});

// RULE ONE, as for every map: from anywhere in one spawn you must not be able to see anywhere in the other (the same
// 15 x 15 sample rays as verify-boot --maps, at eye height). Every ray from one spawn rectangle (12 m wide) to the
// other crosses the centre line inside that width, so something solid at least that wide and taller than the eye
// (1.65 m) at the centre cuts them all: each layout has one, and it is not always a wall.
//
// 1. DUEL GRID: galleries. A windowed wall, a lane-splitter, an L bunker and crate stacks on the floor; down each
//    edge a ramp up onto a long gallery with a parapet, so you can fight from above the lane.
OLD_MAPS.duel_grid = () => buildDuelMap('duel_grid', {
  floor: '#222a40', fine: '#39466a', bold: '#6a80bc', wall: 0x3a4466, cover_: 0x77839e, tall: 0x5a6688, accent: 0x6aa0ff, sky: 0x10131c,
  cover: [
    [0, 0, 16, 3.6, 1.6, 'tall'],                 // the divider across the middle
    [-14, 0, 8, 1.2, 1.2, 'cover'],               // a low wall each side of it, so the middle is broken up
    [-24, -14, 2, 3.4, 1.4, 'tall'], [-8, -14, 2, 3.4, 1.4, 'tall'],            // a windowed wall: two piers,
    [-16, -14, 14, 1.0, 1.4, 'cover'], [-16, -14, 14, 0.9, 1.4, 'tall', 2.5],   // a sill and a lintel between them
    [10, -27, 1.4, 3.6, 20, 'tall'],              // a long wall splitting a lane
    [-26, -38, 3.4, 2.2, 3.4, 'hi'], [-26, -38, 2.2, 2.0, 2.2, 'cover', 2.2],   // a crate with a crate on it
    [22, -36, 10, 2.4, 1.4, 'cover'], [26.3, -41.2, 1.4, 2.4, 9, 'cover'],     // an L-shaped bunker
    [-8, -30, 7, 1.2, 1, 'cover'], [14, -47, 6, 1.0, 1, 'cover'],              // low walls to crouch behind
    [-28.3, -14.5, 0.4, 1.0, 14, 'cover', 2.5],   // the gallery's parapet
  ],
  ramps: [{ x: -31, z: -30, ux: 0, uz: 1, w: 6, rise: 2.5, run: 7.5, land: 16 }],
  // The whole map: a high wall across the middle (it is what keeps the two spawns from seeing each other), and high
  // walls that make the floor between the galleries into rooms with doors.
  macro: [
    [0, 0, 44, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-30, 14, 1.6, DUEL_HIGH_WALL, 20, 'tall'], [-50, -4, 18, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-16, 31, 14, DUEL_HIGH_WALL, 1.6, 'tall'], [-46, 32, 1.6, DUEL_HIGH_WALL, 14, 'tall'],
    [12, 66, 1.6, DUEL_HIGH_WALL, 26, 'tall'], [-38, 80, 22, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-12, 52, 8, 1.2, 1.2, 'cover'], [24, 20, 6, 1.0, 1, 'cover'], [-58, 14, 3.4, 2.2, 3.4, 'hi'],
    [0, 76, 22, DUEL_HIGH_WALL, 1.6, 'tall'], [-60, -30, 1.6, DUEL_HIGH_WALL, 22, 'tall'],   // a screen in front of each spawn; a long wall down the flank
    [-44, -58, 16, DUEL_HIGH_WALL, 1.6, 'tall'], [32, -50, 14, DUEL_HIGH_WALL, 1.6, 'tall'], [58, -84, 1.6, DUEL_HIGH_WALL, 14, 'tall'],
  ],
});

// 2. CROSSROADS: a bridge over the middle. Two staggered long walls (one with a window) make an S through the field;
//    in the centre a ramp each side carries you up and over a low wall on a deck, with a view down both lanes.
OLD_MAPS.duel_crossroads = () => buildDuelMap('duel_crossroads', {
  floor: '#2d241e', fine: '#4a3a2e', bold: '#9a7248', wall: 0x4a3a2c, cover_: 0x9a7a58, tall: 0x6c5440, accent: 0xffb060, sky: 0x17120e,
  cover: [
    [0, 0, 15, 2.4, 1.6, 'tall'],                 // under the bridge: cuts every starting sightline
    [0, 0, 16.2, 0.5, 5, 'tall', 2.5],            // the bridge deck itself, between the two landings
    [-30, -16, 12, 3.4, 1.2, 'tall'], [-9, -16, 6, 3.4, 1.2, 'tall'],           // the staggered wall, with a window:
    [-18, -16, 12, 1.0, 1.2, 'cover'], [-18, -16, 12, 0.9, 1.2, 'tall', 2.5],   // sill and lintel
    [0, 38, 1.2, 3.2, 14, 'tall'],                // a spine down each spawn's lane
    [26, 36, 5, 2.2, 5, 'cover'], [-28, 24, 3, 1.2, 3, 'hi'],                   // a block and a crate
    [-18, 32, 9, 1.4, 1.2, 'cover'], [-22.4, 35.2, 1.2, 1.4, 7.6, 'cover'],    // an L wall
    [14, 46, 6, 1.0, 1, 'cover'],
  ],
  ramps: [{ x: -27, z: 0, ux: 1, uz: 0, w: 5, rise: 3, run: 8, land: 11 }],
  // The whole map: a high wall across the middle and two long high walls that stagger across the floor like the two
  // in each quarter do (an S the length of the map), with doors at the ends of each.
  macro: [
    [0, 0, 36, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-26, -30, 56, DUEL_HIGH_WALL, 1.6, 'tall'],
    [34, -72, 1.6, DUEL_HIGH_WALL, 28, 'tall'], [-52, -14, 1.6, DUEL_HIGH_WALL, 18, 'tall'],
    [-8, -56, 16, DUEL_HIGH_WALL, 1.6, 'tall'], [-56, -86, 20, DUEL_HIGH_WALL, 1.6, 'tall'],
    [20, 14, 8, 1.2, 1.2, 'cover'], [-40, 12, 3.4, 2.4, 3.4, 'hi'],
    [0, 78, 20, DUEL_HIGH_WALL, 1.6, 'tall'], [-62, 42, 1.6, DUEL_HIGH_WALL, 24, 'tall'],   // a screen in front of each spawn; a long wall down the flank
    [26, 62, 18, DUEL_HIGH_WALL, 1.6, 'tall'], [-30, 90, 1.6, DUEL_HIGH_WALL, 16, 'tall'], [46, 34, 1.6, DUEL_HIGH_WALL, 14, 'tall'],
  ],
});

// 3. PILLAR HALL: colonnades with arches over them (the pillars are only the posts of the arches), a long alcove wall
//    and low rails; in each lane a raised stage reached by a broad ramp, with a rail along its front.
OLD_MAPS.duel_pillars = () => buildDuelMap('duel_pillars', {
  floor: '#1d2e2b', fine: '#305450', bold: '#52a89e', wall: 0x2f4a46, cover_: 0x5f8f88, tall: 0x4a7a74, accent: 0x66ffd8, sky: 0x0c1514,
  cover: [
    [0, 0, 15, 3.6, 1.4, 'tall'],                 // the hall's centre wall
    [-12, -4, 6, 1.0, 0.8, 'cover'],              // a low rail near it
    [-12, 14, 2.4, 5.5, 2.4, 'tall'], [12, 14, 2.4, 5.5, 2.4, 'tall'],         // two colonnades of two posts each...
    [-12, 30, 2.4, 5.5, 2.4, 'tall'], [12, 30, 2.4, 5.5, 2.4, 'tall'],
    [-12, 22, 2.4, 1.0, 13.6, 'tall', 3.4], [12, 22, 2.4, 1.0, 13.6, 'tall', 3.4],   // ...with an arch across each pair
    [-22, 40, 10, 3.2, 1.2, 'tall'],              // a long wall across the lane's far end
    [-31, -14, 1.4, 3.4, 16, 'tall'],             // a long wall down the left, an alcove behind it
    [-27, -26, 3, 1.4, 3, 'cover'],               // and a crate in the alcove
    [24, 44, 8, 2.2, 1.4, 'cover'], [27.3, 47, 1.4, 2.2, 6.4, 'cover'],        // an L bunker by the spawn
    [0, 22.3, 8, 1.0, 0.4, 'cover', 2.5],         // the stage's rail
  ],
  ramps: [{ x: 0, z: 42, ux: 0, uz: -1, w: 8, rise: 2.5, run: 8, land: 12 }],
  // The whole map: a high wall across the middle, then high walls that line the hall's side aisles and close the
  // gaps between the colonnades, so you pass from nave to aisle through doors.
  macro: [
    [0, 0, 40, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-34, -14, 22, DUEL_HIGH_WALL, 1.6, 'tall'], [-34, 14, 22, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-60, -48, 1.6, DUEL_HIGH_WALL, 26, 'tall'], [-24, -50, 1.6, DUEL_HIGH_WALL, 18, 'tall'],
    [-48, -78, 24, DUEL_HIGH_WALL, 1.6, 'tall'], [18, 66, 1.6, DUEL_HIGH_WALL, 22, 'tall'],
    [-50, 30, 8, 1.2, 1.2, 'cover'], [26, -16, 3.2, 2.2, 3.2, 'hi'],
    [0, 78, 24, DUEL_HIGH_WALL, 1.6, 'tall'], [-64, 8, 1.6, DUEL_HIGH_WALL, 26, 'tall'],   // a screen in front of each spawn; a long wall down the flank
    [44, -62, 16, DUEL_HIGH_WALL, 1.6, 'tall'], [-30, -34, 1.6, DUEL_HIGH_WALL, 14, 'tall'], [60, 92, 1.6, DUEL_HIGH_WALL, 14, 'tall'],
  ],
});

// 4. HIGH GROUND: a plateau in the middle with a ramp up each end and a wall along its top; a tower in each far
//    corner with its own ramp; a windowed wall and long walls on the floor between.
OLD_MAPS.duel_platform = () => buildDuelMap('duel_platform', {
  floor: '#271f35', fine: '#40335e', bold: '#9a74d0', wall: 0x3c2f55, cover_: 0x8c74b8, tall: 0x5f4a88, accent: 0xd08aff, sky: 0x120d1a,
  cover: [
    [0, 0, 24, 2.6, 16, 'hi'],                    // the plateau
    [0, 0, 14, 1.6, 1.0, 'tall', 2.6],            // a wall along its top: each side of it is a fight of its own
    [-28, -36, 8, 3.0, 8, 'tall'],                // a tower in the corner (its ramp is below)
    [-8, -28, 2, 3.2, 1.2, 'tall'], [8, -28, 2, 3.2, 1.2, 'tall'],             // a windowed wall: piers,
    [0, -28, 14, 1.0, 1.2, 'cover'], [0, -28, 14, 0.9, 1.2, 'tall', 2.5],      // sill and lintel
    [16, -14, 1.2, 3.4, 14, 'tall'],              // a long wall
    [-12, -20, 7, 1.2, 1, 'cover'], [14, -38, 6, 1.2, 1, 'cover'],             // low walls
    [-20, -46, 3.2, 2.0, 3.2, 'hi'],              // a crate
    [-28, -39.8, 8, 1.0, 0.4, 'cover', 3.0],      // the tower's parapet
  ],
  ramps: [
    { x: 0, z: -16, ux: 0, uz: 1, w: 8, rise: 2.6, run: 8, land: 0 },       // onto the plateau (its top is 2.6)
    { x: -28, z: -24, ux: 0, uz: -1, w: 5, rise: 3.0, run: 8, land: 0 },    // onto the tower (its top is 3.0)
  ],
  // The whole map: a high wall across the middle like a citadel's curtain wall, L-shaped high walls guarding its corners
  // and long high walls that cut the floor between the plateaus into approaches.
  macro: [
    [0, 0, 44, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-44, -16, 16, DUEL_HIGH_WALL, 1.6, 'tall'], [-51, -23, 1.6, DUEL_HIGH_WALL, 16, 'tall'],
    [-10, -52, 1.6, DUEL_HIGH_WALL, 20, 'tall'], [-52, -64, 22, DUEL_HIGH_WALL, 1.6, 'tall'],
    [30, -88, 1.6, DUEL_HIGH_WALL, 24, 'tall'], [-24, 20, 1.6, DUEL_HIGH_WALL, 14, 'tall'],
    [28, -14, 3.4, 2.0, 3.4, 'hi'], [-60, 6, 8, 1.2, 1.2, 'cover'],
    [0, 78, 22, DUEL_HIGH_WALL, 1.6, 'tall'], [-64, 30, 1.6, DUEL_HIGH_WALL, 24, 'tall'],   // a screen in front of each spawn; a long wall down the flank
    [40, -50, 16, DUEL_HIGH_WALL, 1.6, 'tall'], [-36, -90, 1.6, DUEL_HIGH_WALL, 16, 'tall'], [58, 20, 1.6, DUEL_HIGH_WALL, 16, 'tall'],
  ],
});

// The four above are 144 x 224 m: room for four, and far too much floor for two people to cross (that was the verdict
// on them for 1v1). These four are 56 x 88 m, the spawns 68 m apart, about ten seconds at a walk, and each is one
// piece of cover listed once and turned half a circle about the middle (so neither side has the better half), with
// a high wall across the middle that keeps the two starts out of each other's sight. Written straight in the map's own
// coordinates (x -28 to 28, z -44 to 44), as the "whole map" pieces of the big ones are.
const DUEL_SMALL = { w: 56, d: 88, spawnZ: 34, centre: [6, 8] };

// 5. BACK ALLEY: a corridor of high walls out of each start, and the fight in the lanes either side of the middle and
//    round the back of each start (the corridor walls stop short of the back wall).
OLD_MAPS.duel_alley = () => buildDuelMap('duel_alley', {
  ...DUEL_SMALL,
  floor: '#2a1a1d', fine: '#47282d', bold: '#b05560', wall: 0x4a2a30, cover_: 0xa06068, tall: 0x703e46, accent: 0xff5a5a, sky: 0x140a0c,
  cover: [], ramps: [],
  macro: [
    [0, 0, 22, DUEL_HIGH_WALL, 1.6, 'tall'],                                              // the wall between the starts
    [-10, -24, 1.6, DUEL_HIGH_WALL, 20, 'tall'], [10, -24, 1.6, DUEL_HIGH_WALL, 20, 'tall'],   // the corridor out of a start
    [-19, -7, 8, 1.2, 1.2, 'cover'], [19, -9, 3.4, 2.2, 3.4, 'hi'],                      // the lane by the middle
    [20, -18, 7, 2.2, 1.4, 'cover'], [23.3, -22.2, 1.4, 2.2, 7, 'cover'],                // an L bunker in one side pocket
    [-20, -30, 3.4, 2.2, 3.4, 'hi'], [-17, -38, 6, 1.2, 1.2, 'cover'],                   // a crate and a low wall in the other
    [0, -22, 6, 1.0, 1.0, 'cover'],                                                       // a low wall in the corridor
  ],
});

// 6. CELL BLOCK: a row of rooms in front of each start, each with a door; between the two rows, the yard, with a wall
//    with a window to shoot through.
OLD_MAPS.duel_cells = () => buildDuelMap('duel_cells', {
  ...DUEL_SMALL,
  floor: '#1c2a1a', fine: '#2f4a2c', bold: '#6aa850', wall: 0x2f4a2a, cover_: 0x6f9a60, tall: 0x4a7040, accent: 0x9aff5a, sky: 0x0b140a,
  cover: [], ramps: [],
  macro: [
    [0, 0, 22, DUEL_HIGH_WALL, 1.6, 'tall'],
    [-18, -24, 20, DUEL_HIGH_WALL, 1.6, 'tall'], [12, -24, 16, DUEL_HIGH_WALL, 1.6, 'tall'],     // the wall of the rooms, with two doors
    [-14, -37, 1.6, DUEL_HIGH_WALL, 14, 'tall'], [14, -37, 1.6, DUEL_HIGH_WALL, 14, 'tall'],     // between the rooms (a door at the front of each)
    [-21, -38, 3.4, 2.2, 3.4, 'hi'], [21, -38, 6, 1.2, 1.2, 'cover'], [0, -28, 6, 1.2, 1.2, 'cover'],   // what is in the rooms
    [-18, -10, 8, 1.2, 1.2, 'cover'], [18, -12, 3.4, 2.2, 3.4, 'hi'],                            // the yard
    [6, -15, 1.2, 3.4, 1.4, 'tall'], [14, -15, 1.2, 3.4, 1.4, 'tall'],                           // a windowed wall: two piers,
    [10, -15, 6.8, 1.0, 1.4, 'cover'], [10, -15, 6.8, 0.9, 1.4, 'tall', 2.5],                    // a sill and a lintel
  ],
});

// 7. MEZZANINE: a gallery along one side of each start's half, up a ramp from behind the other start, with a parapet;
//    on the floor a windowed wall, a crate stack, and a long wall.
OLD_MAPS.duel_loft = () => buildDuelMap('duel_loft', {
  ...DUEL_SMALL,
  floor: '#2e1a2e', fine: '#4a2c4a', bold: '#b868b0', wall: 0x4a2a4a, cover_: 0xa070a0, tall: 0x704070, accent: 0xff6ad0, sky: 0x140a14,
  cover: [], ramps: [],
  macro: [
    [0, 0, 22, DUEL_HIGH_WALL, 1.6, 'tall'],
    [22, -18, 12, 3.0, 30, 'hi'], [16.3, -18, 0.4, 1.0, 28, 'cover', 3.0],                       // the gallery and its parapet
    [-20, -24, 1.4, 3.4, 1.4, 'tall'], [-8, -24, 1.4, 3.4, 1.4, 'tall'],                         // a windowed wall: piers,
    [-14, -24, 10.6, 1.0, 1.4, 'cover'], [-14, -24, 10.6, 0.9, 1.4, 'tall', 2.5],                // a sill and a lintel
    [-12, -10, 3.4, 2.2, 3.4, 'hi'], [-12, -10, 2.2, 2.0, 2.2, 'cover', 2.2],                    // a crate with a crate on it
    [-6, -14, 7, 1.2, 1.2, 'cover'], [8, -30, 6, 1.2, 1.2, 'cover'],
    [-22, -12, 1.6, DUEL_HIGH_WALL, 12, 'tall'], [-14, -36, 10, DUEL_HIGH_WALL, 1.6, 'tall'],          // a long wall on the floor, and a screen behind the start
  ],
  macroRamps: [{ x: 22, z: -41, ux: 0, uz: 1, w: 6, rise: 3.0, run: 8, land: 0 }],
});

// 8. CONTAINER YARD: shipping containers (a double-high stack across the middle, a row and a short stack on the floor), a
//    loading dock up a ramp in one corner, crates, jersey barriers, and a high fence by each start.
OLD_MAPS.duel_yard = () => buildDuelMap('duel_yard', {
  ...DUEL_SMALL,
  floor: '#2a2814', fine: '#4a4624', bold: '#b0a040', wall: 0x4a4624, cover_: 0xa09858, tall: 0x706a38, accent: 0xffd84a, sky: 0x14130a,
  cover: [], ramps: [],
  macro: [
    [0, 0, 24, 5.2, 2.6, 'hi'],                                                          // two containers high, across the middle
    [-8, -26, 1.6, DUEL_HIGH_WALL, 12, 'tall'], [8, -39, 10, DUEL_HIGH_WALL, 1.6, 'tall'],   // a fence by the start, and one behind it
    [-14, -12, 12, 2.6, 2.6, 'hi'], [15, -15, 2.6, 2.6, 10, 'hi'],                       // single containers on the floor
    [22, -28, 10, 2.6, 14, 'hi'],                                                         // the loading dock (the ramp is on its other side)
    [-18, -30, 3.4, 2.2, 3.4, 'hi'], [-24, -22, 3.4, 2.2, 3.4, 'hi'],
    [-4, -18, 7, 1.2, 1.2, 'cover'], [8, -8, 6, 1.0, 1.0, 'cover'],
  ],
  macroRamps: [{ x: 22, z: -13, ux: 0, uz: -1, w: 6, rise: 2.6, run: 8, land: 0 }],
});

function _mechRing(group, x, z, r, color) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.35, r, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0.06, z); group.add(ring);
  return ring;
}

const _MECH_BASIC = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 });

function buildStormPierMap() {
  const m = 'storm_pier', G = MAP_GROUPS[m];
  addMapGround(m, 0x232b33, 0x2c353f);
  addOuterWalls(m, 0x1a2027);
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(18, 96), new THREE.MeshLambertMaterial({ color: 0x5b4630 }));
  deck.rotation.x = -Math.PI / 2; deck.position.y = 0.03; G.add(deck);
  for (let z = -46; z <= 46; z += 4) {
    const seam = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.12), new THREE.MeshBasicMaterial({ color: 0x2c2218 }));
    seam.rotation.x = -Math.PI / 2; seam.position.set(0, 0.04, z); G.add(seam);
  }
  // Shipping containers, in clusters that leave the four corners open for spawns.
  const cols = [0xa33b2b, 0x2f5f8f, 0xc8a22a, 0x3b7a4f, 0x7a4a8a];
  [[-22,-8,0],[-22,2,0],[-30,-24,1.57],[24,12,0],[24,22,0],[30,-18,1.57],
   [-8,-30,1.57],[10,32,1.57],[-14,22,0.4],[14,-24,-0.4],[-34,16,1.57],[34,2,1.57],
   [0,-14,0],[0,16,0]].forEach(([x, z, r], i) => addMapBox(m, x, 1.3, z, 6, 2.6, 2.4, cols[i % cols.length], r));
  // Lighthouse: the tall landmark in the middle, with a lamp that sweeps.
  addMapBox(m, 0, 7, 0, 5, 14, 5, 0xe8e4da);
  addMapBox(m, 0, 4, 0, 5.2, 1.6, 5.2, 0xc43b30);
  addMapBox(m, 0, 10, 0, 5.2, 1.6, 5.2, 0xc43b30);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 3), _MECH_BASIC(0xfff2a0));
  lamp.position.set(0, 15, 0); G.add(lamp);
  // Lightning rods: a strike inside RODS_PULL of one lands on the rod instead.
  const rods = [[-24,-24],[24,-24],[-24,24],[24,24]];
  rods.forEach(([x, z]) => {
    addMapBox(m, x, 4.5, z, 0.5, 9, 0.5, 0x8d97a3);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), _MECH_BASIC(0xffee66));
    tip.position.set(x, 9.3, z); G.add(tip);
  });
  // ⛈️ Containers (#66). A pier with 27 identical crates on it and nothing to
  // break a sightline: lightning was the only thing that made anything happen.
  //
  // Stacked containers, placed so every lightning rod has cover within a few
  // metres. The rod pulls the strike, the container next to it is where you
  // stand to survive it — which turns "the rods are safe" into a position worth
  // contesting rather than a free parking space.
  const C = [0xa33b2b, 0x2f5f8f, 0xc8a22a, 0x3b7a4f, 0x7a4a8a, 0x8a5a2a];
  const stack = (x, z, rot, n, i0) => {
    // STOP at the first refusal. addClearBox returns null when a box would be
    // buried, and the box above it is testing at a height where nothing else
    // reaches — so ignoring the null left a 6 m container hanging at y 2.6
    // over bare deck. Anything stacked has to inherit its support's fate.
    for (let k = 0; k < n; k++)
      if (!addClearBox(m, x + k * 0.35, 1.3 + k * 2.6, z + k * 0.3, 6.0, 2.6, 2.4, C[(i0 + k) % C.length], rot + k * 0.06)) break;
  };
  rods.forEach(([rx, rz], i) => {                       // cover beside every rod
    stack(rx + (rx < 0 ? 5.5 : -5.5), rz, i * 0.5, 2, i);
    // Pushed OUT to |z| 29 rather than in to 19: at 19 it sat exactly on the
    // foot of the gantry staircase and sealed three of its steps.
    addClearBox(m, rx, 1.3, rz + (rz < 0 ? -5.0 : 5.0), 2.4, 2.6, 5.0, C[(i + 3) % C.length], 0);
  });
  [[-14, -42, 0, 3], [14, 42, 0, 3], [-36, -2, 1.57, 2], [36, 2, 1.57, 2],
   [-6, 36, 0.3, 2], [6, -36, -0.3, 2], [-30, 34, 1.2, 1], [30, -34, -1.2, 1]]
    .forEach(([x, z, r, n], i) => stack(x, z, r, n, i + 2));
  // Gantry across the pier at 6 m: somewhere to shoot down from, and the only
  // way over the container wall the stacks just made.
  [-20, 20].forEach(z => {
    addMapBox(m, 0, 6.0, z, 26, 0.4, 3.0, 0x6b7480);
    [-1, 1].forEach(sd => addMapBox(m, 0, 6.75, z + sd * 1.3, 26, 1.1, 0.3, 0x6b7480));
    // k climbs as it comes IN toward the deck. Written the other way round it
    // put the tallest step 12 m out and a 0.575 m step at the deck edge, i.e.
    // a staircase to nowhere against a 6 m wall.
    [-1, 1].forEach(sd => { for (let k = 0; k < 11; k++) addClearBox(m, sd * (25 - k * 1.2), 0.3 + k * 0.55, z, 1.2, 0.55, 2.6, 0x5a626c); });
  });
  MAP_SPAWNS[m] = { ally: { x0: -7, x1: 7, z0: 40, z1: 46 }, enemy: { x0: -7, x1: 7, z0: -46, z1: -40 } };
  G._skyColor = 0x141b26;
  const RODS_PULL = 10;
  const S = { next: 3.5, strikes: [], hinted: false };
  const clearStrikes = () => { for (const k of S.strikes) { G.remove(k.ring); if (k.beam) G.remove(k.beam); } S.strikes.length = 0; };
  MAP_MECH[m] = {
    reset() { clearStrikes(); S.next = 3.5; S.hinted = false; },
    update(dt) {
      if (_mechCanHurt() && !S.hinted) { S.hinted = true; showAnnouncement('⛈️ STORM PIER', 'Red rings = lightning. Rods catch strikes nearby.', '#9fd8ff', 2600); }
      S.next -= dt;
      if (S.next <= 0 && _mechCanHurt()) {
        S.next = 1.1 + Math.random() * 0.7;
        const actors = [];
        if (!isDead) actors.push([camera.position.x, camera.position.z]);
        for (const b of gameBots) if (!b.dead) actors.push([b.x, b.z]);
        let x, z;
        if (actors.length && Math.random() < 0.7) {
          const a = actors[Math.floor(Math.random() * actors.length)];
          x = a[0] + (Math.random() - 0.5) * 6; z = a[1] + (Math.random() - 0.5) * 6;
        } else { x = (Math.random() - 0.5) * 80; z = (Math.random() - 0.5) * 80; }
        let r = 4.8, onRod = false, best = RODS_PULL;
        for (const [rx, rz] of rods) {
          const d = Math.hypot(rx - x, rz - z);
          if (d < best) { best = d; x = rx; z = rz; r = 2.2; onRod = true; }
        }
        S.strikes.push({ x, z, r, t: 0, fired: false, ring: _mechRing(G, x, z, r, onRod ? 0xffee66 : 0xff3322), beam: null });
      }
      for (let i = S.strikes.length - 1; i >= 0; i--) {
        const k = S.strikes[i];
        k.t += dt;
        if (!k.fired) {
          k.ring.material.opacity = 0.35 + 0.45 * Math.abs(Math.sin(k.t * 14));
          if (k.t >= 1.3) {
            k.fired = true;
            G.remove(k.ring);
            k.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 40, 8), _MECH_BASIC(0xffffff, 0.95));
            k.beam.position.set(k.x, 20, k.z); G.add(k.beam);
            const flash = new THREE.Vector3(k.x, 0.2, k.z);
            spawnAbilityAOEFX(flash, k.r, 0xdff4ff);
            playSoundEvent('emp_zap', { position: flash, volume: 0.7, minGap: 0 });
            if (!isDead && _mechCanHurt()) {
              if (camera.position.distanceTo(new THREE.Vector3(k.x, camera.position.y, k.z)) < 30) flashScreen('rgba(255,255,255,0.35)', 160);
              if (Math.hypot(camera.position.x - k.x, camera.position.z - k.z) < k.r && _mechFeetY() < 3) {
                _mechHurtPlayer(150, 'lightning_strike');
                applyBlastImpulse(flash, { radius: k.r + 2.5, power: 12 });
              }
            }
            for (const b of gameBots) if (!b.dead && Math.hypot(b.x - k.x, b.z - k.z) < k.r) _mechHurtBot(b, 150, 'lightning_strike');
          }
        } else if (k.t >= 1.55) {
          G.remove(k.beam); S.strikes.splice(i, 1);
        } else if (k.beam) k.beam.material.opacity = Math.max(0, 0.95 - (k.t - 1.3) * 4);
      }
    },
  };
}

OLD_MAPS.storm_pier = () => { registerMap('storm_pier'); buildStormPierMap(); };

function buildPinballArcadeMap() {
  const m = 'pinball_arcade', G = MAP_GROUPS[m];
  addMapGround(m, 0x140f26, 0xff2d95);
  addOuterWalls(m, 0x2a1850);
  const neon = [0xff3399, 0x33ddff, 0xffdd33];
  const bumpers = [];
  [[0,0],[-16,-14],[16,-14],[-16,14],[16,14],[0,-28],[0,28],[-30,0],[30,0]].forEach(([x, z], i) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 1.4, 20), _MECH_BASIC(neon[i % 3]));
    mesh.position.set(x, 0.7, z); G.add(mesh);
    mesh.updateMatrixWorld(true); MAP_COLLIDERS[m].push(new THREE.Box3().setFromObject(mesh));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.3, 20), _MECH_BASIC(0xffffff));
    cap.position.set(x, 1.5, z); G.add(cap);
    _mechRing(G, x, z, 2.7, neon[i % 3]);
    bumpers.push({ x, z, mesh, cap, cd: 0, pulse: 0 });
  });
  // Slingshot rails and drop-target posts, like the plastic bits on a real table.
  [[-8,-22,0.6],[8,-22,-0.6],[-8,22,-0.6],[8,22,0.6],[-24,-8,1.0],[24,8,1.0],[-24,8,-1.0],[24,-8,-1.0]]
    .forEach(([x, z, r], i) => addMapBox(m, x, 0.9, z, 7, 1.8, 0.8, neon[(i + 1) % 3], r));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    addMapBox(m, Math.cos(a) * 9, 1.1, Math.sin(a) * 9, 0.7, 2.2, 0.7, 0xffffff);
  }
  // Launch lanes in the corners: a yellow pad throws you across the table.
  [[-40,-40],[40,-40],[-40,40],[40,40]].forEach(([x, z]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.15, 24), _MECH_BASIC(0xffdd33));
    pad.position.set(x, 0.08, z); G.add(pad);
    MAP_GIMMICKS[m].jumpPads.push({ x, z, r: 2.2, vel: 24 });
  });
  G._skyColor = 0x0c0818;
  const botCd = {};
  MAP_MECH[m] = {
    reset() { for (const b of bumpers) { b.cd = 0; b.pulse = 0; b.mesh.scale.set(1, 1, 1); } for (const k in botCd) delete botCd[k]; },
    update(dt) {
      for (const b of bumpers) {
        b.cd = Math.max(0, b.cd - dt);
        b.pulse = Math.max(0, b.pulse - dt * 4);
        const s = 1 + b.pulse * 0.3; b.mesh.scale.set(s, 1, s); b.cap.scale.set(s, 1, s);
        if (!isDead && b.cd <= 0 && Math.hypot(camera.position.x - b.x, camera.position.z - b.z) < 2.7 && _mechFeetY() < 2.4) {
          b.cd = 0.45; b.pulse = 1;
          applyBlastImpulse(new THREE.Vector3(b.x, _mechFeetY() + 0.2, b.z), { radius: 6, power: 34 });
          flashScreen('rgba(255,255,255,0.12)', 120);
          playSoundEvent('click', { volume: 0.5, pitch: 0.6 + Math.random() * 0.4, minGap: 0 });
        }
        for (const bot of gameBots) {
          if (bot.dead || (botCd[bot.id] || 0) > 0) continue;
          const dx = bot.x - b.x, dz = bot.z - b.z, d = Math.hypot(dx, dz);
          if (d < 2.7 && (bot.y || 0) < 2) {
            botCd[bot.id] = 0.6; b.pulse = 1;
            const nx = d > 0.01 ? dx / d : 1, nz = d > 0.01 ? dz / d : 0;
            bot.x += nx * 3.2; bot.z += nz * 3.2;
            bot.yVel = 10; bot.y = bot.y || 0;
          }
        }
      }
      for (const id in botCd) botCd[id] = Math.max(0, botCd[id] - dt);
    },
  };
}

OLD_MAPS.pinball_arcade = () => { registerMap('pinball_arcade'); buildPinballArcadeMap(); };

function buildLaserVaultMap() {
  const m = 'laser_vault', G = MAP_GROUPS[m];
  addMapGround(m, 0x20242b, 0x0a6a85);
  addOuterWalls(m, 0x161a20);
  addMapBox(m, 0, 5, 0, 4, 10, 4, 0x3a4350);                       // the emitter hub
  [[-20,-20],[20,-20],[-20,20],[20,20],[-34,0],[34,0],[0,-34],[0,34],[-10,-30],[10,30],[-30,12],[30,-12]]
    .forEach(([x, z]) => addMapBox(m, x, 3, z, 2.4, 6, 2.4, 0x2d333c));
  [[-12,-10,0],[12,10,0],[-12,10,1.57],[12,-10,1.57]].forEach(([x, z, r]) => addMapBox(m, x, 0.6, z, 8, 1.2, 1, 0x39424e, r));
  const L = 30;
  // kind 'low' (red, hip height: jump it) and 'high' (cyan, head height: duck it)
  const arms = [];
  const addArm = (kind, a0, w) => {
    const piv = new THREE.Group();
    const y = kind === 'low' ? 0.45 : 1.6, col = kind === 'low' ? 0xff2a2a : 0x33e6ff;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(L, 0.2, 0.22), _MECH_BASIC(col));
    beam.position.set(L / 2 + 2, y, 0); piv.add(beam);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(L, 0.55, 0.9), _MECH_BASIC(col, 0.18));
    glow.position.set(L / 2 + 2, y, 0); piv.add(glow);
    G.add(piv);
    arms.push({ kind, a: a0, w, piv });
  };
  [0, 2.094, 4.189].forEach(a => addArm('low', a, 0.5));
  [1.047, 4.189].forEach(a => addArm('high', a, -0.38));
  // 🔴 Vault furniture (#66). It was 21 colliders in 10,000 m² — four pieces of
  // cover and twelve pillars, so the beams had nothing to sweep between and the
  // fight had nothing to fight over.
  //
  // Everything here is sized against the two beams, because that is what the
  // map is: the red one sweeps at 0.45 and you jump it, the cyan at 1.6 and you
  // duck it. A 1.1 m bullion rack is cover you can crouch behind AND the thing
  // that lets the cyan beam pass over you — so taking cover and surviving the
  // sweep become the same move, instead of two unrelated problems.
  const RACK = 0x2a313b, CASE = 0x3b444f, GOLD = 0x8a7230;
  for (let ring = 0; ring < 2; ring++) {
    const rad = 13 + ring * 11, count = 6 + ring * 4;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + ring * 0.3;
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      addMapBox(m, x, 0.55, z, 3.6, 1.1, 1.4, RACK, a);                       // duck under the cyan beam
      if (i % 2 === 0) addMapBox(m, x, 1.25, z, 1.2, 0.3, 1.2, GOLD, a);      // the bars on top
    }
  }
  // Display cases: tall enough to break a sightline, thin enough that the beams
  // still read through the room.
  [[-26,-8],[26,8],[-8,26],[8,-26],[-18,18],[18,-18]].forEach(([x, z], i) =>
    addMapBox(m, x, 0.9, z, 2.2, 1.8, 2.2, CASE, i * 0.5));
  // A gallery at 2.7. NOT a hiding place from the beams — the sweep's hit test
  // is `footY < 0.9` for the red one and `headY > 1.25` for the cyan, with no
  // ceiling on either, so height does not save you and claiming it would be a
  // lie. What it is, is the high ground: you can see over the racks from up
  // here, and you pay for it by being the most visible thing in the room while
  // the cyan arm still comes round.
  [-1, 1].forEach(sd => {
    addMapBox(m, sd * 16, 2.5, 0, 10, 0.4, 20, 0x39424e);
    // The -z rail is split, because that is where the stairs arrive. A full
    // rail there made the staircase a jump into a waist-high wall.
    [-1, 1].forEach(h => addMapBox(m, sd * 16 + h * 3.35, 3.25, -9.8, 3.3, 1.1, 0.4, RACK));
    addMapBox(m, sd * 16, 3.25, 9.8, 10, 1.1, 0.4, RACK);
    // Up the deck's own x line, climbing TOWARD it: the top step lands at
    // z -10.8, top 2.75, against a deck edge at z -10, top 2.7. The previous
    // two versions put the stairs out at x 22, which shares half a metre of x
    // with the deck and left 1.2 m of air at the top.
    for (let k = 0; k < 5; k++) addMapBox(m, sd * 16, 0.3 + k * 0.55, -16.4 + k * 1.4, 3.0, 0.55, 1.4, CASE);
  });
  // Partition walls, one each side of the vault floor. 10 of the 25
  // spawn-to-spawn lines (of 225 sampled pairs) were open across 80 m — the racks are 1.1 m and the
  // cases 1.8, so at 1.65 eye height a diagonal went straight through. These
  // are 2.8 and they break the diagonals without closing the room the beams
  // sweep. The gap is at x = ±6, opposite on each side, so crossing one
  // partition does not line you up with the gap in the other; written as
  // `half * 15` with the lintel at 0 it was dead centre on both, which is the
  // one place the emitter hub already blocks.
  [-1, 1].forEach(sd => {
    const gx = sd * 6;
    addMapBox(m, (-27 + gx - 3) / 2, 1.4, sd * 28, (gx - 3) + 27, 2.8, 1.2, 0x323a45);
    addMapBox(m, (gx + 3 + 27) / 2, 1.4, sd * 28, 27 - (gx + 3), 2.8, 1.2, 0x323a45);
    addMapBox(m, gx, 2.3, sd * 28, 7, 0.6, 1.2, 0x323a45);             // a lintel over the gap
  });
  MAP_SPAWNS[m] = { ally: { x0: -15, x1: 15, z0: 40, z1: 46 }, enemy: { x0: -15, x1: 15, z0: -46, z1: -40 } };
  G._skyColor = 0x0b0f14;
  const S = { cd: 0, botCd: {}, hinted: false };
  const hitArm = (x, z, ar, footY, headY) => {
    const c = Math.cos(ar.a), s = Math.sin(ar.a);
    const along = x * c + z * s, side = -x * s + z * c;
    if (along < 2.2 || along > L + 2 || Math.abs(side) > 0.6) return false;
    return ar.kind === 'low' ? footY < 0.9 : headY > 1.25;
  };
  MAP_MECH[m] = {
    reset() { S.cd = 0; S.botCd = {}; S.hinted = false; arms.forEach((ar, i) => { ar.a = [0, 2.094, 4.189, 1.047, 4.189][i]; ar.piv.rotation.y = -ar.a; }); },
    update(dt) {
      if (_mechCanHurt() && !S.hinted) { S.hinted = true; showAnnouncement('🔴 LASER VAULT', 'Jump the red beams. Duck the cyan ones.', '#ff6666', 2600); }
      S.cd = Math.max(0, S.cd - dt);
      for (const ar of arms) { ar.a += ar.w * dt; ar.piv.rotation.y = -ar.a; }
      if (_mechCanHurt() && S.cd <= 0) {
        const feet = _mechFeetY(), head = camera.position.y + 0.1;
        for (const ar of arms) if (hitArm(camera.position.x, camera.position.z, ar, feet, head)) {
          S.cd = 0.4; _mechHurtPlayer(75, 'laser'); flashScreen('rgba(255,40,40,0.25)', 140); break;
        }
      }
      for (const id in S.botCd) S.botCd[id] = Math.max(0, S.botCd[id] - dt);
      for (const bot of gameBots) {
        if (bot.dead || (S.botCd[bot.id] || 0) > 0) continue;
        for (const ar of arms) if (hitArm(bot.x, bot.z, ar, bot.y || 0, (bot.y || 0) + 1.6)) {
          S.botCd[bot.id] = 0.5; _mechHurtBot(bot, 75, 'laser'); break;
        }
      }
    },
  };
}

OLD_MAPS.laser_vault = () => { registerMap('laser_vault'); buildLaserVaultMap(); };

function buildCargoBeltsMap() {
  const m = 'cargo_belts', G = MAP_GROUPS[m];
  addMapGround(m, 0x363a3d, 0x2b2f32);
  addOuterWalls(m, 0x24272a);
  const LEN = 60, W = 5.5;
  const lanes = [{ z: -20, dir: 1 }, { z: 0, dir: -1 }, { z: 20, dir: 1 }];
  const SPEED = 8;
  lanes.forEach((ln, li) => {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.1, W), new THREE.MeshLambertMaterial({ color: 0x1d2024 }));
    belt.position.set(0, 0.05, ln.z); G.add(belt);
    ln.stripes = [];
    for (let i = 0; i < 12; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, W * 0.8), _MECH_BASIC(0xffcc22, 0.9));
      st.position.set(-LEN / 2 + i * (LEN / 12), 0.12, ln.z); G.add(st); ln.stripes.push(st);
    }
    // The shredder at the end of the lane: spinning drums and a damage zone.
    const ex = ln.dir * (LEN / 2 + 2.2);
    [-1, 1].forEach(sd => {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, W, 12), new THREE.MeshLambertMaterial({ color: 0xb23a2a }));
      drum.rotation.x = Math.PI / 2; drum.position.set(ex + sd * 0.9, 0.9, ln.z); G.add(drum);
      (ln.drums || (ln.drums = [])).push({ mesh: drum, sd });
    });
    MAP_GIMMICKS[m].damageZones.push({ x: ex, z: ln.z, r: 2.6, dps: 100, type: 'lava' });
  });
  // Crates on and between the lanes (they don't move; the belt carries you past them).
  [[-12,-20],[14,-20],[-6,0],[18,0],[-20,20],[8,20],[-30,-10],[30,10],[-2,-10],[4,10],[-26,10],[26,-10]]
    .forEach(([x, z], i) => addMapBox(m, x, 0.9, z, 2.2, 1.8, 2.2, i % 2 ? 0x8a6a3a : 0x6e5430));
  // Catwalks: stairs up from the gaps between lanes to a raised deck.
  const stairs = (sx, sz, dir) => {
    for (let i = 0; i < 5; i++) addMapBox(m, sx + dir * i * 1.6, 0.3 * (i + 1), sz, 1.6, 0.6 * (i + 1), 4, 0x7b8086);
  };
  addMapBox(m, 43, 2.8, 0, 8, 0.4, 32, 0x7b8086); stairs(31.4, -10, 1);
  addMapBox(m, -43, 2.8, 0, 8, 0.4, 32, 0x7b8086); stairs(-31.4, 10, -1);
  // 📦 Cargo (#66). Three belts, three shredders and 26 flat strips: the map had
  // zero colliders over 3.5 m, so you could see the whole floor from anywhere on
  // it and the belts just carried you into the open.
  //
  // The crates sit BESIDE the lanes, not on them — a crate on a belt would have
  // to move with it, and a 5 m/s wall of cover is a different map. Beside them
  // they do the work that matters: you can fight along a lane instead of only
  // riding it, and stepping off the belt is now a real option.
  const CRATE = 0x7a6238, CRATE2 = 0x4e6a7a, STEEL = 0x4a5158;
  lanes.forEach((ln, li) => {
    for (let k = -2; k <= 2; k++) {
      const x = k * 11 + (li - 1) * 3.5;
      [-1, 1].forEach(sd => {
        const z = ln.z + sd * (W / 2 + 2.2);
        const base = addClearBox(m, x, 1.0, z, 3.0, 2.0, 3.0, (k + li) % 2 ? CRATE : CRATE2, (k * 0.2));
        // only if the crate it rides on is actually there
        if (base && k % 2 === 0) addClearBox(m, x + 1.2, 2.6, z - 0.6, 2.2, 1.2, 2.2, CRATE2, 0.3);
      });
    }
  });
  // Stacks between the lanes, tall enough to cut the hall in half — the one
  // thing this map had none of.
  // Hand-picked coordinates on a map that already has twelve hand-picked
  // crates is how the last two attempts buried one. addClearBox decides.
  [[-34, -10], [-10, -10], [22, -10], [-34, 10], [-10, 10], [22, 10]].forEach(([x, z], i) => {
    addClearBox(m, x, 2.1, z, 4.2, 4.2, 4.2, i % 2 ? CRATE : CRATE2, i * 0.25);
    addClearBox(m, x + 2.6, 1.1, z + 2.4, 2.4, 2.2, 2.4, STEEL, i * 0.4);
  });
  // Racking across each end, with the gap off to one side and opposite on the
  // other. The spawns sit at z ±38…44 and the hall is open along x, so without
  // these 10 of 225 spawn-to-spawn lines ran the full 80 m — and the stacks
  // that used to break some of them were the ones addClearBox refused.
  [-1, 1].forEach(sd => {
    const gx = sd * 8;
    addClearBox(m, (-34 + gx - 3.5) / 2, 1.6, sd * 28, (gx - 3.5) + 34, 3.2, 1.6, 0x5a6168);
    addClearBox(m, ((gx + 3.5) + 34) / 2, 1.6, sd * 28, 34 - (gx + 3.5), 3.2, 1.6, 0x5a6168);
    addClearBox(m, gx, 2.9, sd * 28, 7, 0.6, 1.6, 0x5a6168);           // a lintel over the gap
  });
  // Catwalk cover: the deck was a bare plank, so being up there was only a way
  // to be shot from three sides at once. ON the decks — they are at x ±43,
  // z −16…16, top 3.0; the first version of this put six blocks at z ±31 and
  // y 5.2, which is 4.6 m above bare floor and 25 m from anything you can
  // stand on.
  [-1, 1].forEach(sd => [-11, 0, 11].forEach(z =>
    addMapBox(m, sd * 43, 3.6, z, 5.0, 1.2, 0.6, STEEL)));
  MAP_SPAWNS[m] = { ally: { x0: -15, x1: 15, z0: 38, z1: 44 }, enemy: { x0: -15, x1: 15, z0: -44, z1: -38 } };
  G._skyColor = 0x2a2d31;
  const onLane = (x, z, ln) => Math.abs(z - ln.z) < W / 2 && Math.abs(x) < LEN / 2;
  MAP_MECH[m] = {
    reset() {},
    update(dt) {
      for (const ln of lanes) {
        for (const st of ln.stripes) {
          st.position.x += ln.dir * SPEED * dt;
          if (st.position.x > LEN / 2) st.position.x -= LEN;
          if (st.position.x < -LEN / 2) st.position.x += LEN;
        }
        for (const d of ln.drums) d.mesh.rotation.y += d.sd * ln.dir * 9 * dt;
        if (!isDead && _mechFeetY() < 0.7 && onLane(camera.position.x, camera.position.z, ln)) camera.position.x += ln.dir * SPEED * dt;
        for (const bot of gameBots) if (!bot.dead && (bot.y || 0) < 0.5 && onLane(bot.x, bot.z, ln)) bot.x += ln.dir * SPEED * dt;
      }
    },
  };
}

OLD_MAPS.cargo_belts = () => { registerMap('cargo_belts'); buildCargoBeltsMap(); };

function buildGalePeaksMap() {
  const m = 'gale_peaks', G = MAP_GROUPS[m];
  addMapGround(m, 0x5f6b4a, null);
  addOuterWalls(m, 0x586070);
  // A ziggurat in the middle: 0.6 m steps, so it walks like a hill.
  [[34,0.6],[28,1.2],[22,1.8],[16,2.4],[10,3.0]].forEach(([s, top], i) =>
    addMapBox(m, 0, top / 2, 0, s, top, s, [0x8a8f7a, 0x81866f, 0x777c66, 0x6d725c, 0x9a9c86][i]));
  // Crags and boulders for cover, and tall corner cliffs to fight from the side of.
  [[-34,-34],[34,-34],[-34,34],[34,34]].forEach(([x, z]) => addMapBox(m, x, 4.5, z, 7, 9, 7, 0x6a6f78));
  [[-14,-30,4,2.4],[16,-32,5,2.8],[-30,-6,3,2],[32,12,4,2.4],[-18,32,5,2.6],[22,30,3,2],[-42,14,4,2.4],[42,-16,4,2.4],[-26,-44,3,2],[26,44,3,2]]
    .forEach(([x, z, s, h]) => addMapBox(m, x, h / 2, z, s, h, s, 0x7a7f88));
  // Updraft thermals.
  [[-30,30],[30,-30],[-30,-30],[30,30]].forEach(([x, z]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.1, 24), _MECH_BASIC(0xbfefff, 0.55));
    pad.position.set(x, 0.06, z); G.add(pad);
    MAP_GIMMICKS[m].jumpPads.push({ x, z, r: 2.4, vel: 16 });
  });
  // 💨 Wind breaks (#66). The peak was five bare terraces — a wedding cake you
  // shot each other across, 14 cover in 10,000 m².
  //
  // The wind is the map, so the cover is what you hide from the wind behind:
  // a low wall on each terrace, cut so there is a gap to be pushed through.
  // Shelter and cover are the same object, which is the point — leaving cover
  // on this map means the gust gets you.
  const STONE = 0x6e7363, SHELTER = 0x7f8472;
  // One wall per EDGE, not four points on a circle. The terraces are square, so
  // a circle of radius s/2 − 1.4 puts every shelter near 45°, which is inside
  // the next terrace up — all eight walls ended up two thirds buried, a 1.2 m
  // wall showing 0.3 m. Walls sit on the edge midpoints, where the terrace is
  // actually widest, and each is short enough to leave the corners open to run
  // through.
  [[34, 0.6], [28, 1.2], [22, 1.8], [16, 2.4], [10, 3.0]].forEach(([sz, top], ti) => {
    const r = sz / 2 - 1.3, len = Math.min(sz * 0.52, 7.0);
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([ex, ez], k) => {
      const alongX = ez !== 0;
      addMapBox(m, ex * r, top + 0.6, ez * r, alongX ? len : 1.1, 1.2, alongX ? 1.1 : len, SHELTER);
      // A stone at the CORNER of the same ring. Not inboard of the wall: the
      // standable ring is 3 m wide and the wall already takes 1.1 of it, so
      // anything pulled inboard is under the next step up — which is where the
      // last two versions of this line put it, twice, 0.6 m of a 0.9 m stone
      // buried. At the corner the ring is just as wide and nothing is above it.
      // Not on the summit: its ring is 3.7 m to the wall ends, so a 1.6 m stone
      // at the corner closes the very gap the walls are cut short to leave.
      if (k === 0 && ti < 4) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], q) =>
        addClearBox(m, sx * (r - 0.3), top + 0.45, sz * (r - 0.3), 1.6, 0.9, 1.6, STONE, (ti + q) * 0.3));
    });
  });
  // Boulders on the flat, so the run in from a corner tower is not a straight
  // line across open ground with a crosswind on it.
  // The last pair sits out at x ±28: at ±8 they landed inside the spawn
  // rectangle, and four of thirty sampled spawn points were inside a boulder.
  [[-24,-12],[-12,-26],[12,26],[24,12],[-26,14],[26,-14],[14,-28],[-14,28],
   [-40,-30],[40,30],[-40,30],[40,-30],[-28,-42],[28,42]].forEach(([x, z], i) =>
    addMapBox(m, x, 0.85, z, 3.4 + (i % 3), 1.7, 3.0 + (i % 2), STONE, i * 0.37));
  MAP_SPAWNS[m] = { ally: { x0: -15, x1: 15, z0: 40, z1: 46 }, enemy: { x0: -15, x1: 15, z0: -46, z1: -40 } };
  G._skyColor = 0x9ec7ee;
  // Wind streaks, only visible while a gust is coming or blowing.
  const streaks = [];
  // Seeded (#71): these are decorative and carry no collider, so they were not
  // a desync — but a map that hashes differently on every load makes "did this
  // change any geometry?" impossible to answer without faking Math.random.
  const _rs = _thRng('gale:streaks');
  for (let i = 0; i < 22; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(7, 0.05, 0.05), _MECH_BASIC(0xffffff, 0.5));
    st.position.set((_rs() - 0.5) * 100, 0.8 + _rs() * 6, (_rs() - 0.5) * 100);
    st.visible = false; G.add(st); streaks.push(st);
  }
  const DIRS = [[1,0,'east'],[-1,0,'west'],[0,1,'south'],[0,-1,'north'],[0.707,0.707,'south-east'],[-0.707,-0.707,'north-west']];
  const S = { phase: 'calm', t: 9, dir: DIRS[0] };
  const GUST = 9;
  MAP_MECH[m] = {
    reset() { S.phase = 'calm'; S.t = 9; streaks.forEach(s => { s.visible = false; }); },
    update(dt) {
      if (!_mechCanHurt() && S.phase === 'calm') return;
      S.t -= dt;
      if (S.phase === 'calm' && S.t <= 0) {
        S.phase = 'warn'; S.t = 2.5; S.dir = DIRS[Math.floor(Math.random() * DIRS.length)];
        showAnnouncement('💨 GUST', `Wind from the ${S.dir[2]} — brace!`, '#9fd8ff', 1800);
        for (const s of streaks) { s.visible = true; s.rotation.y = Math.atan2(-S.dir[1], S.dir[0]); }
      } else if (S.phase === 'warn' && S.t <= 0) { S.phase = 'gust'; S.t = 5;
      } else if (S.phase === 'gust' && S.t <= 0) {
        S.phase = 'calm'; S.t = 7 + Math.random() * 4; streaks.forEach(s => { s.visible = false; });
      }
      if (S.phase !== 'calm') {
        const speed = S.phase === 'gust' ? 42 : 12;
        for (const s of streaks) {
          s.position.x += S.dir[0] * speed * dt; s.position.z += S.dir[1] * speed * dt;
          if (s.position.x > 50) s.position.x -= 100; if (s.position.x < -50) s.position.x += 100;
          if (s.position.z > 50) s.position.z -= 100; if (s.position.z < -50) s.position.z += 100;
        }
      }
      if (S.phase === 'gust') {
        if (!isDead && _mechCanHurt()) _gimMe.push(S.dir[0] * GUST * dt, S.dir[1] * GUST * dt);
        for (const bot of gameBots) if (!bot.dead) _gimBot(bot).push(S.dir[0] * GUST * .8 * dt, S.dir[1] * GUST * .8 * dt);
      }
    },
  };
}

OLD_MAPS.gale_peaks = () => { registerMap('gale_peaks'); buildGalePeaksMap(); };

function buildMagmaRiseMap() {
  const m = 'magma_rise', G = MAP_GROUPS[m];
  addMapGround(m, 0x2b1a14, 0x4a2418);
  addOuterWalls(m, 0x1a100c);
  const ROCK = 0x4a3b32, HI = 0x6a5648, BASALT = 0x2e2420, CRUST = 0x3a2a22;

  // 🌋 The map is a timer: 13 s of floor, then 8 s of lava you survive by being
  // off it. Both halves have to be a gunfight, and they want opposite things —
  // which is why the cover comes in two kinds (#66).
  //
  // The islands are the lava answer, so they carry the REAL cover: a boulder at
  // the rim of each big one, centre left open to stand in. Before #66 they were
  // bare 0.8 m slabs, so the lava phase herded everyone onto twenty-five podiums
  // in the open and the fight became whoever aimed first.
  //
  // The spires are the floor answer. They are deliberately NARROW on top: a
  // standing jump clears 3.02 m, so nothing here can be made unclimbable and
  // trying would just be a lie. Instead the floor cover is climbable and a
  // terrible place to be — a 1.4 m square with nothing to hide behind — so the
  // islands stay the right answer when the floor goes.

  // ── Islands. Top at 0.8: above the 0.45 m the lava checks, one step up. ────
  const P = [[0,0,10],[-14,-12,6],[14,-12,6],[-14,12,6],[14,12,6],[0,-26,8],[0,26,8],[-28,0,8],[28,0,8],
             [-26,-26,6],[26,-26,6],[-26,26,6],[26,26,6],[-40,-14,5],[40,14,5],[-40,14,5],[40,-14,5],
             [-22,-41,5],[22,41,5],[-22,41,5],[22,-41,5],[-20,0,4],[20,0,4],[0,-12,4],[0,12,4]];
  P.forEach(([x, z, s], i) => addMapBox(m, x, 0.4, z, s, 0.8, s, i === 0 ? HI : ROCK));

  // Rim boulders on every island wide enough to still stand on with one there.
  // Sited on the side facing the middle, so an island covers you FROM the fight
  // and you have to give that up to shoot back.
  P.forEach(([x, z, s]) => {
    if (s < 5) return;
    const inward = Math.hypot(x, z) < 1 ? 1 : 1 / Math.hypot(x, z);
    const bx = x - x * inward * (s * 0.34), bz = z - z * inward * (s * 0.34);
    const w = Math.min(2.6, s * 0.42);
    addMapBox(m, x === 0 && z === 0 ? s * 0.3 : bx, 0.8 + 0.65, x === 0 && z === 0 ? s * 0.3 : bz,
              w, 1.3, w * 0.8, CRUST, (x + z) * 0.11);
    // ...and a second, lower one opposite — except on the centre island, whose
    // opposite side is the middle of the map, where the tower below goes.
    if (s >= 6 && !(x === 0 && z === 0)) {
      addMapBox(m, x + (x - bx) * 0.55, 0.8 + 0.45, z + (z - bz) * 0.55,
                w * 0.8, 0.9, w * 0.7, CRUST, (x - z) * 0.09);
    }
  });

  // ── Floor spires. Tall enough to break a sightline, too thin to fight from. ─
  const SP = [[-34,-33,1.5,2.8],[-19,-36,1.3,2.5],[-5,-33,1.6,3.1],[9,-37,1.4,2.6],[24,-34,1.5,2.9],[38,-31,1.3,2.4],
              [-37,-19,1.4,2.6],[-21,-20,1.7,3.2],[-6,-18,1.3,2.5],[8,-21,1.6,3.0],[23,-19,1.4,2.7],[36,-17,1.5,2.8],
              [-33,-4,1.6,3.0],[-16,-5,1.3,2.4],[16,5,1.3,2.4],[33,4,1.6,3.0],
              [-36,17,1.5,2.8],[-23,19,1.4,2.7],[-8,21,1.6,3.0],[6,18,1.3,2.5],[21,20,1.7,3.2],[37,19,1.4,2.6],
              [-38,31,1.3,2.4],[-24,34,1.5,2.9],[-9,37,1.4,2.6],[5,33,1.6,3.1],[19,36,1.3,2.5],[34,33,1.5,2.8]];
  SP.forEach(([x, z, w, h], i) => {
    addMapBox(m, x, h / 2, z, w, h, w * 0.85, i % 3 ? BASALT : ROCK, (x * 0.07 + z * 0.05));
    // A broken cap, offset and turned, on two out of three. Without it
    // twenty-eight identical blocks read as chess pieces rather than as rock,
    // and a repeated silhouette is also harder to range by eye in a fight.
    if (i % 3) addMapBox(m, x + w * 0.22, h + 0.3, z - w * 0.18, w * 0.72, 0.6, w * 0.6,
                         i % 3 === 1 ? ROCK : CRUST, (x * 0.13 - z * 0.09));
    // A glowing crack at the foot of every other one: the floor has to read as
    // the thing that is about to kill you even while it is safe.
    if (i % 2 === 0) {
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.6, w * 1.7), new THREE.MeshBasicMaterial({ color: 0xff5a1e, transparent: true, opacity: 0.5 }));
      crack.rotation.set(-Math.PI / 2, 0, x * 0.3); crack.position.set(x, 0.03, z); G.add(crack);
    }
  });

  // ── Two flank ridges, broken into jumps. ──────────────────────────────────
  // A continuous safe path along the edge would be a free pass through the lava
  // phase, so each is three 24 m segments with a 4 m gap — crossable, but you
  // commit to a jump in the open to do it.
  // x ±46, not ±43: at 43 the ridge overlapped the islands at (±40, ±14), whose
  // 0.8 m tops bridged both 4 m gaps end to end — a continuous lava-proof walk
  // down each flank, which is the one thing this is not meant to be.
  [-46, 46].forEach(x => {
    [-28, 0, 28].forEach(z => {
      addClearBox(m, x, 0.5, z, 6, 1.0, 24, ROCK);      // 24 deep, 28 apart → a 4 m gap
      addClearBox(m, x + (x < 0 ? 2.2 : -2.2), 1.0 + 0.6, z - 2.5, 1.4, 1.2, 3.2, CRUST);   // cover on the ridge
    });
  });

  // ── The middle: worth taking, and the only two-storey thing on the map. ───
  addMapBox(m, 0, 1.1, 0, 7, 0.6, 7, HI);                       // step onto the centre island
  addMapBox(m, 0, 2.0, 0, 5, 1.2, 5, HI);                       // the top, at 2.6
  [[-1.8, -1.8], [1.8, 1.8]].forEach(([bx, bz]) =>
    addMapBox(m, bx, 2.6 + 0.55, bz, 2.0, 1.1, 2.0, CRUST, 0.4));   // cover up there
  // Stairs up from two sides only, so the high ground has a cost to reach.
  for (let i = 0; i < 4; i++) {
    addMapBox(m,  6 + i * 1.5, 0.8 + 0.5 * (i + 1) - 0.25, 0, 1.5, 0.5, 4, HI);
    addMapBox(m, -6 - i * 1.5, 0.8 + 0.5 * (i + 1) - 0.25, 0, 1.5, 0.5, 4, HI);
  }
  addMapBox(m,  14, 3.1, 0, 5, 0.4, 5, HI);
  addMapBox(m, -14, 3.1, 0, 5, 0.4, 5, HI);
  [[14, 0], [-14, 0]].forEach(([px, pz]) =>
    addMapBox(m, px, 3.3 + 0.6, pz + 1.9, 4.2, 1.2, 1.0, CRUST));    // a lip on each perch

  const lava = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), _MECH_BASIC(0xff4a10, 0.0));
  lava.rotation.x = -Math.PI / 2; lava.position.y = 0.2; lava.visible = false; G.add(lava);
  // Where the two sides start. Without this the fallback drops everyone at
  // z = ±(38..46) with no regard for what is there — two of those points were
  // inside a spire. Named rectangles also mean protectThemedMapSpawns' rule
  // applies by hand: the lines between them are broken (3 of 25 open), which
  // on an 80 m map is what stops spawn-sniping.
  MAP_SPAWNS[m] = { ally: { x0: -15, x1: 15, z0: 40, z1: 46 }, enemy: { x0: -15, x1: 15, z0: -46, z1: -40 } };
  G._skyColor = 0x2a0d08;
  const S = { phase: 'safe', t: 12, tick: 0, hinted: false };
  const setPhase = (ph, t) => { S.phase = ph; S.t = t; };
  MAP_MECH[m] = {
    reset() { setPhase('safe', 12); S.hinted = false; lava.visible = false; },
    update(dt) {
      if (!_mechCanHurt() && S.phase === 'safe') return;
      S.t -= dt;
      if (S.phase === 'safe' && S.t <= 0) {
        setPhase('warn', 3);
        showAnnouncement('🌋 LAVA RISING', 'Get off the floor — stand on the rock!', '#ff7733', 2200);
        lava.visible = true;
      } else if (S.phase === 'warn' && S.t <= 0) setPhase('lava', 11);
      else if (S.phase === 'lava' && S.t <= 0) { setPhase('safe', 9); lava.visible = false; }
      if (S.phase === 'warn') lava.material.opacity = 0.18 + 0.14 * Math.abs(Math.sin(S.t * 8));
      if (S.phase === 'lava') lava.material.opacity = 0.62 + 0.1 * Math.sin(performance.now() / 160);
      if (S.phase === 'lava') {
        S.tick += dt;
        if (S.tick >= 0.5) {
          S.tick = 0;
          if (!isDead && _mechFeetY() < 0.45) _mechHurtPlayer(30, 'lava');
          for (const bot of gameBots) if (!bot.dead && (bot.y || 0) < 0.45) _mechHurtBot(bot, 30, 'lava');
        }
      }
    },
  };
}

OLD_MAPS.magma_rise = () => { registerMap('magma_rise'); buildMagmaRiseMap(); };

function addGridConceptGround(name, size = 140) {
  const group = MAP_GROUPS[name];
  setMapBounds(name, size, size);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshLambertMaterial({ color: 0xffffff })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  const grid = new THREE.GridHelper(size, size / 2, 0xb8c0c8, 0xd5dbe2);
  grid.position.y = 0.012;
  group.add(grid);
}

function addGridPerimeter(name, half = 64, height = 12) {
  const wall = 0xf4f4f4;
  addMapBox(name, 0, height / 2, -half, half * 2 + 4, height, 2.8, wall);
  addMapBox(name, 0, height / 2,  half, half * 2 + 4, height, 2.8, wall);
  addMapBox(name, -half, height / 2, 0, 2.8, height, half * 2 + 4, wall);
  addMapBox(name,  half, height / 2, 0, 2.8, height, half * 2 + 4, wall);
}

const _GRID_SPOTS = [[-24, -12], [-24, 12], [-14, -30], [-14, 30], [-34, -8], [-34, 8], [-8, -24], [-8, 24],
                     [-40, -18], [-40, 18], [-20, -40], [-20, 40], [-30, -30], [-30, 30], [-12, -12], [-12, 12]];

const _GRID_DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];

function addGridRamps(name, s) {
  // Bigger than the first pass: a proper rooftop-height climb, wide enough that
  // a fight can happen ON the ramp, not just cross it.
  const rise = 4.5, width = 6, land = 3.5, clear = 1.6;
  const rectFor = (x, z, ux, uz) => {
    const a0 = -clear, a1 = rise + land + clear, half = width / 2 + clear;
    const p = [x + ux * a0, z + uz * a0], q = [x + ux * a1, z + uz * a1];
    return Math.abs(ux) > 0.5
      ? { minX: Math.min(p[0], q[0]), maxX: Math.max(p[0], q[0]), minZ: z - half, maxZ: z + half }
      : { minX: x - half, maxX: x + half, minZ: Math.min(p[1], q[1]), maxZ: Math.max(p[1], q[1]) };
  };
  const free = (r) => _gridSpotFree(name, r);
  for (const [sx, sz] of _GRID_SPOTS) for (const [ux, uz] of _GRID_DIRS) {
    const x = sx * s, z = sz * s;
    if (!free(rectFor(x, z, ux, uz)) || !free(rectFor(-x, -z, -ux, -uz))) continue;
    const opts = { width, rise, landing: land, color: 0xe9cfa6, landColor: 0xf3e3c6, lipColor: 0xffd76a };
    addRamp(name, x, z, ux, uz, opts);
    addRamp(name, -x, -z, -ux, -uz, opts);
    return true;
  }
  return false;
}

// 🧗 A staircase of short, DISCRETE platforms -- not a ramp you walk up, a
// climb you jump: each one is taller than the last by less than a jump's
// apex, spaced a short hop apart, so clearing the whole thing takes as many
// jumps as steps. Ends on a proper landing, elevated well above the map.
function addGridLedges(name, s) {
  const steps = 4, stepH = 1.15, gap = 2.4, w = 3.2, depth = 2.4, clear = 1.4;
  const total = gap * (steps + 1);
  const rectFor = (x, z, ux, uz) => {
    const half = w / 2 + clear;
    const p = [x, z], q = [x + ux * total, z + uz * total];
    return Math.abs(ux) > 0.5
      ? { minX: Math.min(p[0], q[0]) - clear, maxX: Math.max(p[0], q[0]) + clear, minZ: z - half, maxZ: z + half }
      : { minX: x - half, maxX: x + half, minZ: Math.min(p[1], q[1]) - clear, maxZ: Math.max(p[1], q[1]) + clear };
  };
  const free = (r) => _gridSpotFree(name, r);
  for (const [sx, sz] of _GRID_SPOTS) for (const [ux, uz] of _GRID_DIRS) {
    const x = sx * s, z = sz * s;
    if (!free(rectFor(x, z, ux, uz)) || !free(rectFor(-x, -z, -ux, -uz))) continue;
    const place = (px, pz, pux, puz) => {
      let h = stepH;
      for (let i = 0; i < steps; i++) {
        const cx = px + pux * gap * (i + 1), cz = pz + puz * gap * (i + 1);
        const top = i === steps - 1;
        addMapBox(name, cx, h / 2, cz, top ? w * 1.4 : w, h, top ? depth * 1.6 : depth,
                  top ? 0xffd76a : 0xe9cfa6);
        h += stepH;
      }
    };
    place(x, z, ux, uz);
    place(-x, -z, -ux, -uz);
    return true;
  }
  return false;
}

// 🛝🛝 The ramp field. The two ramps and the ledge climb above were all these maps had to get about on; this adds a lot more, all of them built out of
// triangles (the ramps), squares and rectangles (decks and landings) and trapezoids (a hill: up a ramp, along a flat top, down a ramp):
//   · short low ramps up onto the nearest cover,
//   · TRAPEZOID HILLS: a ramp, a flat top and a ramp down the other side,
//   · DECKS: a raised square with a ramp up to it from two sides,
//   · one long gentle ramp for running up at speed.
// Every one is placed twice, 180 degrees apart, so neither team has the better one, and only where the ground is really clear.
function addGridRampField(name, half, s) {
  const free = r => _gridSpotFree(name, r);
  const strip = (x, z, ux, uz, len, w, clear = 1.5) => {
    const a0 = -clear, a1 = len + clear, h = w / 2 + clear, p = [x + ux * a0, z + uz * a0], q = [x + ux * a1, z + uz * a1];
    return Math.abs(ux) > 0.5
      ? { minX: Math.min(p[0], q[0]), maxX: Math.max(p[0], q[0]), minZ: z - h, maxZ: z + h }
      : { minX: x - h, maxX: x + h, minZ: Math.min(p[1], q[1]), maxZ: Math.max(p[1], q[1]) };
  };
  const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const placeStrip = (cands, len, w, build, max) => {
    let n = 0;
    for (const [cx, cz] of cands) {
      if (n >= max) break;
      const x = cx * s, z = cz * s;
      for (const [ux, uz] of dirs) {
        if (!free(strip(x, z, ux, uz, len, w)) || !free(strip(-x, -z, -ux, -uz, len, w))) continue;
        build(x, z, ux, uz); build(-x, -z, -ux, -uz); n++; break;
      }
    }
    return n;
  };
  let made = 0;
  // the hills first (they are the biggest), then the decks, the long ramp, and the little ones to fill in
  made += placeStrip([[-22, -8], [-22, 8], [-40, -24], [-40, 24], [-12, -30], [-12, 30]], 14, 6, (x, z, ux, uz) => {
    addRamp(name, x, z, ux, uz, { width: 6, rise: 3.5, landing: 7, color: 0xdcc39b, landColor: 0xf3e3c6, lipColor: 0xf3e3c6 });
    addRamp(name, x + ux * 14, z + uz * 14, -ux, -uz, { width: 6, rise: 3.5, landing: 0, color: 0xdcc39b });
  }, 2);
  made += placeStrip([[-34, -30], [-34, 30], [-16, -44], [-16, 44]], 18, 8, (x, z, ux, uz) => {
    addRamp(name, x, z, ux, uz, { width: 8, rise: 3, run: 14, landing: 4, color: 0xf0d9b0, landColor: 0xf7ebd0, lipColor: 0xffd76a });
  }, 1);
  // decks: a 9 m square, 3.2 m up, with a ramp onto it from two sides
  const DECK = 9, H = 3.2;
  const deckRects = (cx, cz, sg) => [
    { minX: sg * cx - DECK / 2 - 1.5, maxX: sg * cx + DECK / 2 + 1.5, minZ: sg * cz - DECK / 2 - 1.5, maxZ: sg * cz + DECK / 2 + 1.5 },
    strip(sg * cx, sg * (cz - DECK / 2 - H), 0, sg, H, 4), strip(sg * (cx + DECK / 2 + H), sg * cz, -sg, 0, H, 4)];
  let decks = 0;
  for (const [cx0, cz0] of [[-24, -26], [-24, 26], [-44, -12], [-44, 12], [-10, -46], [-10, 46]]) {
    if (decks >= 2) break;
    const cx = cx0 * s, cz = cz0 * s;
    if (![1, -1].every(sg => deckRects(cx, cz, sg).every(free))) continue;
    for (const sg of [1, -1]) {
      addMapBox(name, sg * cx, H / 2, sg * cz, DECK, H, DECK, 0xf3e3c6);
      addRamp(name, sg * cx, sg * (cz - DECK / 2 - H), 0, sg, { width: 4, rise: H, landing: 0, color: 0xe9cfa6 });
      addRamp(name, sg * (cx + DECK / 2 + H), sg * cz, -sg, 0, { width: 4, rise: H, landing: 0, color: 0xe9cfa6 });
    }
    decks++; made++;
  }
  made += placeStrip([[-18, -20], [-18, 20], [-30, -2], [-46, -6], [-46, 6], [-10, -38], [-10, 38], [-36, -40], [-36, 40]], 5, 4, (x, z, ux, uz) => {
    addRamp(name, x, z, ux, uz, { width: 4, rise: 2.5, landing: 2.5, color: 0xe9cfa6, landColor: 0xf3e3c6, lipColor: 0xffd76a });
  }, 3);
  return made;
}

// 🧱 The archetypes above give a map its SHAPE; this gives it its CLUTTER.
// They were open floors with a handful of set-piece walls -- everywhere else
// was bare. Scatters a wide grid of candidate cover across the WHOLE play
// area (skipping the middle, where the archetype's own centrepiece and the
// ramp/ledge climb live) and drops a wall wherever the spot is actually clear,
// varying size so some pieces are full walls and some are low enough to see
// and shoot over. Built once at boot like the rest of the map, so the layout
// is fixed for that server run, not re-rolled mid-match.
function addGridClutter(name, half, s, boost = 0) {
  const sizes = [[3.2, 3.4, 3.0], [4.6, 5.4, 3.6], [2.4, 2.0, 2.4], [6.2, 6.6, 3.2], [3.6, 4.6, 5.2], [2.8, 3.0, 2.8]];
  const tints = [0xf7f7f7, 0xeef1f4, 0xffffff, 0xe4e9ee];
  // boost (0-1.5, the big/super-big arenas) packs the grid tighter and skips
  // fewer slots, so a bigger footprint reads as MORE cover, not thinner cover.
  const step = Math.max(7, 12.5 - boost * 2.6) * s, margin = 9 * s, centerClear = 15 * s;
  let placed = 0;
  for (let gx = -half + margin; gx <= half - margin; gx += step) {
    for (let gz = -half + margin; gz <= half - margin; gz += step) {
      if (Math.hypot(gx, gz) < centerClear) continue;           // leave the archetype's own centrepiece alone
      if (Math.random() < Math.max(0.05, 0.26 - boost * 0.14)) continue; // some open lanes, or this reads as a maze
      const x = gx + (Math.random() * 2 - 1) * step * 0.32;
      const z = gz + (Math.random() * 2 - 1) * step * 0.32;
      const [w, hh, d] = sizes[Math.floor(Math.random() * sizes.length)];
      const rSel = Math.random();
      const rot = rSel < 0.34 ? 0 : rSel < 0.67 ? Math.PI / 2 : Math.PI / 4;
      const ww = w * s, dd = d * s;
      const rect = { minX: x - ww / 2 - 1, maxX: x + ww / 2 + 1, minZ: z - dd / 2 - 1, maxZ: z + dd / 2 + 1 };
      if (!_gridSpotFree(name, rect)) continue;
      addMapBox(name, x, hh / 2, z, ww, hh, dd, tints[Math.floor(Math.random() * tints.length)], rot);
      placed++;
    }
  }
  return placed;
}

Object.assign(MAP_THEMES, {
  neon_tokyo: Object.assign(_T(0x444950, 0x343940, 0x666a74, 0x404650, 0x71534c, 0x505962, 0xffb048, 0x28d9cd, 0x111b2b, 'urban', []), { keep: true, customDetail: true }),
  blank:        _T(0xb9bec2, 0x9aa0a6, 0xdfe3e6, 0xc9cfd4, 0xaab2b8, 0xe9edf0, 0xf2c14e, 0x4a90d9, 0xa5b6c4, 'industrial', ['crates', 'barrels']),
  urban: Object.assign(_T(0x4a4d52, 0x3d4044, 0x8a6f5d, 0x6f7b86, 0x5a5f66, 0x9a9a98, 0x969a98, 0x6a7d84, 0x8fa2b4, 'urban', ['cars', 'crates', 'barrels']), { keep: true }),
  warehouse: Object.assign(_T(0x6d6a64, 0x57544f, 0x6f7d86, 0x8a6a46, 0x7a5a38, 0x8d8f91, 0x818b91, 0x697b83, 0x8fa2b4, 'industrial', ['crates', 'crates', 'barrels']), { keep: true }),
  forest: Object.assign(_T(0x4d6b35, 0x3f5a2b, 0x6b5a45, 0x56693a, 0x6b6b5f, 0x8a7352, 0x718366, 0x455a3d, 0xa8d3e8, 'nature', ['trees', 'trees', 'rocks', 'logs']), { keep: true }),
  vietnam: Object.assign(_T(0x5a6b3a, 0x4a5a2e, 0x7d6a45, 0x5a6a38, 0x6a5a3a, 0x8a7a54, 0xb8a05a, 0xc8402a, 0xb8c8a0, 'nature', ['trees', 'sandbags', 'crates']), { keep: true }),
  volcano: Object.assign(_T(0x2a1f1c, 0x4a1f10, 0x3a2b26, 0x4a3028, 0x2f2522, 0x5a4036, 0xff7a2a, 0xff4a12, 0x3a1208, 'fire', ['rocks', 'rocks']), { keep: true }),
  cyber: Object.assign(_T(0x10141f, 0x1a8aa8, 0x1b2338, 0x242b45, 0x2a3355, 0x1d2840, 0x00e5ff, 0xff2bd6, 0x0b0e1c, 'neon', ['crates', 'pylons'], 0x66f0ff), { keep: true }),
  desert: Object.assign(_T(0xd2b27a, 0xbd9d64, 0xc9a46c, 0xb58a55, 0x9d7a4a, 0xdcc08a, 0xe8d3a0, 0x2f8f8a, 0xcfe3f2, 'desert', ['pyramids', 'crates', 'rocks']), { keep: true }),
  tundra: Object.assign(_T(0xe8f0f5, 0xc4d4de, 0xb9ccd9, 0x9fb6c6, 0xc9d8e2, 0xdbe7ef, 0xffffff, 0x3a8fd0, 0xdde9f2, 'ice', ['iceblocks', 'rocks']), { keep: true }),
  space: Object.assign(_T(0x14182a, 0x2a3a66, 0x2c3550, 0x3a4666, 0x4a5678, 0x232c48, 0x6ad5ff, 0xa56bff, 0x05060f, 'space', ['pods', 'crates'], 0x9ae6ff), { keep: true }),
  airport: Object.assign(_T(0x6e7378, 0x5a5f64, 0xc4c9cf, 0xa6adb5, 0x888f97, 0xd0d4d8, 0xf2b01e, 0x2a6fc9, 0xa8cfee, 'industrial', ['crates', 'cars']), { keep: true }),
  trenches: Object.assign(_T(0x6b5a3f, 0x57492f, 0x7a6a4a, 0x5f5238, 0x5a4a30, 0x8a7a58, 0xa89a6a, 0xb23a2e, 0x8a8f86, 'nature', ['sandbags', 'sandbags', 'crates']), { keep: true }),
  chernobyl: Object.assign(_T(0x5a6054, 0x474d42, 0x8a8f86, 0x6f766a, 0x5a6252, 0x9a9f94, 0xc8d23a, 0x6fe03a, 0x8a9482, 'industrial', ['barrels', 'crates', 'rocks'], 0xb8ff7a), { keep: true }),
  refinery: Object.assign(_T(0x4f4a42, 0x3d3933, 0x6a6a6a, 0x8a4a2f, 0x555049, 0x808080, 0xe2a21e, 0xd8452a, 0x7a8590, 'industrial', ['barrels', 'barrels', 'crates']), { keep: true }),
  skydock: Object.assign(_T(0x5a6c7c, 0x485a6a, 0x7a8c9c, 0x5f7384, 0x4e6678, 0x93a5b4, 0xf0c24a, 0x2a9ad8, 0xb4d6f0, 'industrial', ['crates', 'pods']), { keep: true }),
  sewer: Object.assign(_T(0x3e4a3c, 0x2f3a2e, 0x56604f, 0x44503f, 0x4a5442, 0x66705e, 0x8ab04a, 0x6fd06a, 0x1c241c, 'industrial', ['barrels', 'crates'], 0xb8e878), { keep: true }),
  gravity_lab: Object.assign(_T(0xdde3ee, 0xaab4c8, 0xe9eef7, 0xc8d2e4, 0x8c9cc0, 0xf3f6fb, 0x6a7cff, 0x7a4aff, 0x2a3050, 'space', ['pods', 'pylons'], 0xcfd8ff), { keep: true }),
  glassworks: Object.assign(_T(0xaec4c9, 0x8fa8ae, 0xcfe0e4, 0xa8c4cc, 0x88a8b0, 0xe2eef0, 0xffffff, 0x2ab8c8, 0xbfdfe8, 'ice', ['iceblocks', 'crates']), { keep: true }),
  carrier: Object.assign(_T(0x5a6168, 0x474d53, 0x7a828a, 0x6a7078, 0x555c63, 0x8a9299, 0xf2c24a, 0xc8402a, 0x7fa6c9, 'industrial', ['crates', 'barrels']), { keep: true }),
  overgrowth: Object.assign(_T(0x3f5a30, 0x314a24, 0x6a6f5a, 0x4f6a3a, 0x5a6f40, 0x7a7a5c, 0xa0c860, 0xf0a0c0, 0x9ccf9a, 'nature', ['trees', 'trees', 'rocks']), { keep: true }),
  orbital_station: Object.assign(_T(0x9aa4b0, 0x7c8794, 0xd0d6de, 0xaab4c0, 0x7a8696, 0xdfe4ea, 0xff8a3a, 0x2ab0ff, 0x05070d, 'space', ['pods', 'crates'], 0xbfe8ff), { keep: true }),
  foundry: Object.assign(_T(0x3e3a36, 0x2d2a27, 0x5a4a40, 0x6a5a50, 0x4a3f38, 0x70645a, 0xff8a2a, 0xff5a12, 0x2a1a12, 'fire', ['barrels', 'crates']), { keep: true }),
  carnival: Object.assign(_T(0xcdb08a, 0xb69a74, 0xd8483a, 0xf2c93a, 0x3a8fd0, 0xf5ead0, 0xffffff, 0xff4aa0, 0xf0b0d0, 'carnival', ['crates', 'cones']), { keep: true }),
  biosphere: Object.assign(_T(0x7aa060, 0x628a4a, 0xc8e0d8, 0xa0c8b8, 0x6a8a5a, 0xe0eee8, 0xffffff, 0x4ac88a, 0xbfe8f0, 'nature', ['trees', 'rocks']), { keep: true }),
  lockdown: Object.assign(_T(0x3a3d40, 0x2c2e30, 0x555a5e, 0x6a6f74, 0x4a4e52, 0x7a7f84, 0xe8c43a, 0xd03a2a, 0x1a1c20, 'industrial', ['crates', 'barrels']), { keep: true }),
  studio: Object.assign(_T(0x2a2a30, 0x45454f, 0x3a3a46, 0x56485a, 0x6a5846, 0x4a4a56, 0xffd24a, 0xd0302a, 0x15151c, 'neon', ['crates', 'pylons'], 0xffe08a), { keep: true }),
  temple: Object.assign(_T(0xc4b48a, 0xa89868, 0xb89a62, 0x9a8050, 0x8a7248, 0xd8c898, 0xe8c24a, 0x3a8a70, 0xb8d8c0, 'desert', ['pyramids', 'rocks']), { keep: true }),
  holiday: Object.assign(_T(0xf4f8fa, 0xc8d8e0, 0xc4332e, 0x2f7a4a, 0xe8d8c0, 0xf8f0e0, 0xffd24a, 0xffffff, 0xb8c8d8, 'carnival', ['iceblocks', 'crates']), { keep: true }),
  labyrinth: Object.assign(_T(0x6a6f66, 0x555a52, 0x7a7e72, 0x65695e, 0x595d52, 0x8a8e82, 0xa8b090, 0x6a9a5a, 0x8a9a8a, 'nature', ['rocks', 'trees']), { keep: true }),
  arena: Object.assign(_T(0xc2a86a, 0xa88e52, 0x9a9a98, 0x7a7a78, 0x8a7048, 0xd0c090, 0xd8b048, 0xb02a2a, 0xa8c8e8, 'desert', ['pyramids', 'crates']), { keep: true }),
  opera: Object.assign(_T(0x5a2a34, 0x44202a, 0x7a2e3c, 0x5a2a34, 0x3a2a30, 0x8a6a3a, 0xe8c050, 0xe8c050, 0x1a1015, 'urban', ['crates', 'pylons']), { keep: true }),
  doomsday: Object.assign(_T(0x4a4036, 0x3a322a, 0x5a4a3a, 0x6a5a4a, 0x4a3e32, 0x6a5e50, 0xe8742a, 0xe03a1a, 0x4a2a1a, 'fire', ['rocks', 'barrels']), { keep: true }),
  train: Object.assign(_T(0x5a5a56, 0x484844, 0x4a5a6a, 0x7a4a3a, 0x555a60, 0x7a7a76, 0xe8c43a, 0x2a7ac8, 0x9ab4c8, 'industrial', ['crates', 'barrels']), { keep: true }),
  dreamscape: Object.assign(_T(0xb6a0d8, 0x9a84c4, 0xd8c4f0, 0xf0b8d8, 0x8ab8f0, 0xf0e0ff, 0xffffff, 0xff9ad0, 0xd0b8f0, 'neon', ['iceblocks', 'pylons'], 0xfff0ff), { keep: true }),
  pearl_harbor: Object.assign(_T(0x8a8a7a, 0x76766a, 0x7a8a96, 0x5a6a76, 0x6a6a5a, 0xa09a86, 0xd8c88a, 0xb02a2a, 0x9ac8e8, 'industrial', ['crates', 'barrels', 'sandbags']), { keep: true }),
  titanic:      Object.assign(_T(0x8a6a46, 0x745838, 0xc8b890, 0x3a3f4a, 0x6a5238, 0xd8c8a0, 0xe8c860, 0xa02a2a, 0x7aa0c0, 'urban', []), { keep: true }),
  supermarket: Object.assign(_T(0xd8d4c8, 0xbab6aa, 0xe8e0c8, 0x7ac0a0, 0xc86a3a, 0xf0ece0, 0xffd24a, 0xd03a3a, 0xd8e4ec, 'urban', ['crates', 'cones']), { keep: true }),
  pyongyang: Object.assign(_T(0x8a8a84, 0x74746e, 0xb04040, 0x8a9aa8, 0x7a7a74, 0xb8b8b0, 0xe8c850, 0xc02a2a, 0xa8b8c4, 'urban', ['cars', 'crates']), { keep: true }),
  traffic_cone_republic: Object.assign(_T(0x6a6a6e, 0x55555a, 0xe8782a, 0xf4f4f0, 0xe8782a, 0x9a9aa0, 0xffffff, 0xe8782a, 0xb8c8d8, 'carnival', ['cones', 'cones', 'cars']), { keep: true }),
  flying_moai: Object.assign(_T(0x7a8a7a, 0x667666, 0x7a756a, 0x6a655a, 0x5a564c, 0x948e80, 0xb0a890, 0x3a9a8a, 0x9ad0e8, 'desert', ['rocks', 'pyramids']), { keep: true }),
  big_arena: Object.assign(_T(0x6b7058, 0x575c46, 0x8a8f7a, 0x6f745e, 0x5f654f, 0x959a84, 0xe0b83a, 0xc8402a, 0xa0c0d8, 'industrial', ['crates', 'sandbags', 'cars']), { keep: true }),
  big_harbor: Object.assign(_T(0x7c8082, 0x6c7073, 0x8a8d8e, 0x5e6468, 0x6a6f74, 0x8a6a42, 0xe0a82a, 0xc7502d, 0x8cc2ea, 'industrial', []), { keep: true }),
  super_arena: Object.assign(_T(0x58606a, 0x464d56, 0x7a848e, 0x5f6a75, 0x4a535c, 0x8a949e, 0x6ad0ff, 0xff6a3a, 0x8ab0d0, 'space', ['pods', 'crates', 'pylons']), { keep: true }),
});

Object.assign(_TH_BUILDINGS, {
  urban: 9, desert: 7, airport: 5, warehouse: 4, pyongyang: 7, supermarket: 4, titanic: 4, temple: 5, carrier: 3, pearl_harbor: 5, opera: 4, train: 4,
  refinery: 4, chernobyl: 5, skydock: 4, lockdown: 4, studio: 4, arena: 4, flying_moai: 3, carnival: 5, holiday: 5, traffic_cone_republic: 5,
  cyber: 5, space: 4, orbital_station: 4, tundra: 4, glassworks: 4, sewer: 3, foundry: 4, doomsday: 5, dreamscape: 5, gravity_lab: 4, big_arena: 9,
  super_arena: 14,
});

// open ground
_ap('desert', { ground: 'sand', amp: 0.14, mottle: [0.93, 0.82, 0.66], clutter: { n: 240, parts: [['rock', [0xa88c66, 0x8a7556, 0xb9a07a], 0.4], ['tuft', [0xb8a35a, 0x9a8a48], 0.35], ['shrub', [0x8a8452, 0x7a7448], 0.15], ['drift', 0xe2c88e, 0.1]] }, relief: 18, shape: 'dune', fog: [60, 200], zen: 0x6fa8dc, sun: _SUN, cloud: _CL(6), fx: ['sand'], haze: 0.5, gusty: 1, snd: { wind: 0.5, windF: 650, hiss: 0.05, hissF: 5000, ev: [['hawk', 16, 36, 0.5], ['bird', 20, 40, 0.3]] } });

_ap('temple', { ground: 'sand', amp: 0.12, mottle: [0.92, 0.84, 0.7], clutter: { n: 200, parts: [['rock', [0xb0a07c, 0x8a7a58], 0.45], ['tuft', [0xa8a458, 0x8a9248], 0.4], ['shrub', 0x7a8a48, 0.15]] }, relief: 12, shape: 'dune', fog: [60, 190], zen: 0x7ab8d4, sun: _SUN, cloud: _CL(6), fx: ['sand'], haze: 0.25, gusty: 0.6, snd: { wind: 0.32, windF: 560, insect: 0.04, ev: [['bird', 8, 20, 0.4], ['hawk', 28, 60, 0.4]] } });

_ap('arena', { ground: 'sand', amp: 0.08, mottle: [0.9, 0.84, 0.7], clutter: { n: 120, parts: [['rock', 0x9a8a68, 0.5], ['tuft', 0xa89a58, 0.3], ['rubble', 0xb0a888, 0.2]] }, fog: [60, 190], zen: 0x7ab2e0, sun: _SUN, cloud: _CL(5), fx: ['dustgold', 'sand'], gusty: 0.5, snd: { wind: 0.2, windF: 500, crowd: 0.1, ev: [['cheer', 12, 30, 0.55], ['bird', 20, 40, 0.3]] } });

_ap('carnival', { ground: 'dirt', amp: 0.07, mottle: [0.9, 0.84, 0.74], clutter: { n: 120, parts: [['scrap', [0xd8483a, 0xf2c93a, 0x3a8fd0], 0.4], ['rock', 0xa88c66, 0.3], ['tuft', 0xa8a458, 0.3]] }, fog: [60, 190], zen: 0x7ab0e0, sun: _SUN, cloud: _CL(7), fx: ['confetti', 'dust'], gusty: 0.3, snd: { wind: 0.1, crowd: 0.1, ev: [['bells', 8, 18, 0.4], ['chime', 14, 30, 0.3], ['cheer', 25, 50, 0.35]] } });

_ap('flying_moai', { ground: 'grass', amp: 0.12, mottle: [0.85, 0.95, 0.8], clutter: { n: 200, parts: [['tuft', [0x7a9a58, 0x8aa868], 0.5], ['rock', [0x7a756a, 0x6a655a], 0.35], ['shrub', 0x5a7a40, 0.15]] }, relief: 14, shape: 'hill', fog: [60, 190], zen: 0x6ab0e4, sun: _SUN, cloud: _CL(9), fx: ['pollen', 'mist'], gusty: 0.6, snd: { wind: 0.3, windF: 500, waves: 0.22, ev: [['gull', 8, 20, 0.45]] } });

_ap('trenches', { ground: 'mud', amp: 0.18, mottle: [0.8, 0.82, 0.7], clutter: { n: 260, parts: [['rubble', [0x5a4a34, 0x7a6a50], 0.4], ['rock', 0x6a5a44, 0.3], ['scrap', 0x4a4a46, 0.2], ['tuft', 0x6a6a38, 0.1]] }, relief: 6, shape: 'hill', fog: [50, 150], zen: 0x6a7a86, cloud: _CL(16, 0x9a9e9a), fx: ['ash'], gusty: 0.7, snd: { wind: 0.34, windF: 420, rumble: 0.1, ev: [['boom', 7, 18, 0.6], ['gun', 5, 12, 0.45]] } });

_ap('forest', { ground: 'grass', amp: 0.14, mottle: [0.82, 0.94, 0.78], clutter: { n: 340, parts: [['tuft', [0x5a8a3a, 0x6a9a44, 0x4a7a32], 0.55], ['shrub', [0x3f6a2c, 0x4a7a34], 0.2], ['rock', [0x7a7a6a, 0x6a6a5c], 0.15], ['scrap', [0x8a6a3a, 0x6a4a2a], 0.1]] }, relief: 14, shape: 'hill', fog: [50, 170], zen: 0x6fb0e0, sun: _SUN, cloud: _CL(8), fx: ['leaves', 'pollen'], gusty: 0.45, snd: { wind: 0.25, windF: 900, insect: 0.04, ev: [['bird', 2, 6, 0.5], ['bird', 4, 10, 0.4]] } });

_ap('overgrowth', { ground: 'grass', amp: 0.14, mottle: [0.8, 0.96, 0.76], clutter: { n: 340, parts: [['tuft', [0x5a8a3a, 0x6a9a44, 0x7aa84e], 0.55], ['shrub', [0x3f6a2c, 0x4a7a34], 0.25], ['rock', 0x6a7a62, 0.2]] }, relief: 12, shape: 'hill', fog: [50, 170], zen: 0x70b8d8, sun: _SUN, cloud: _CL(7), fx: ['pollen', 'leaves'], gusty: 0.3, snd: { wind: 0.18, windF: 800, insect: 0.06, ev: [['bird', 3, 8, 0.5], ['drip', 6, 14, 0.3]] } });

_ap('vietnam', { ground: 'mud', amp: 0.16, mottle: [0.8, 0.9, 0.72], clutter: { n: 320, parts: [['tuft', [0x5a8a3a, 0x4a7a32], 0.5], ['shrub', 0x3f6a2c, 0.2], ['rock', 0x6a6a58, 0.15], ['rubble', 0x6a5a44, 0.15]] }, relief: 22, shape: 'hill', fog: [40, 150], zen: 0x78948c, cloud: _CL(16, 0xa8b0a8), fx: ['rain'], gusty: 0.5, snd: { rain: 0.35, wind: 0.15, windF: 600, insect: 0.06, ev: [['heli', 22, 48, 0.55], ['bird', 8, 20, 0.35], ['thunder', 40, 90, 0.5]] } });

_ap('biosphere', { ground: 'grass', amp: 0.1, mottle: [0.85, 0.95, 0.8], clutter: { n: 240, parts: [['tuft', [0x6a9a48, 0x7aa856], 0.6], ['shrub', 0x4a7a38, 0.25], ['rock', 0x8a9a8a, 0.15]] }, fog: [60, 190], zen: 0x8ad0e8, sun: _SUN, cloud: _CL(6), fx: ['pollen', 'mist'], gusty: 0.2, snd: { wind: 0.1, insect: 0.05, ev: [['bird', 3, 8, 0.45], ['drip', 6, 12, 0.3]] } });

_ap('big_arena', { ground: 'dirt', amp: 0.1, mottle: [0.88, 0.92, 0.78], clutter: { n: 240, parts: [['tuft', 0x7a8a48, 0.4], ['rock', 0x7a7a68, 0.3], ['rubble', 0x7a6a54, 0.3]] }, relief: 6, shape: 'hill', fog: [60, 180], zen: 0x76a8d6, sun: _SUN, cloud: _CL(8), fx: ['dust'], gusty: 0.4, snd: { wind: 0.22, windF: 560, ev: [['gun', 12, 30, 0.35], ['bird', 8, 20, 0.35]] } });

// cold
_ap('tundra', { ground: 'snow', amp: 0.16, mottle: [0.9, 0.95, 1], clutter: { n: 260, parts: [['drift', [0xffffff, 0xe8f0f6], 0.5], ['rock', [0x8a929a, 0x7a828a], 0.3], ['tuft', 0xc8c2a8, 0.2]] }, relief: 22, shape: 'hill', fog: [50, 170], zen: 0xa0bedc, sun: _SUNLOW, cloud: _CL(10, 0xeef2f6), fx: ['snow'], haze: 0.45, gusty: 1, snd: { wind: 0.6, windF: 420, howl: 0.05, ev: [['creak', 14, 30, 0.35]] } });

_ap('holiday', { ground: 'snow', amp: 0.1, mottle: [0.92, 0.95, 1], clutter: { n: 200, parts: [['drift', [0xffffff, 0xeef4fa], 0.6], ['rock', 0x9aa2aa, 0.2], ['scrap', [0xc4332e, 0x2f7a4a], 0.2]] }, relief: 8, shape: 'hill', fog: [60, 180], zen: 0x86a6d0, sun: _SUNLOW, cloud: _CL(8, 0xf0f4f8), fx: ['snowsoft'], gusty: 0.3, snd: { wind: 0.15, windF: 400, ev: [['bells', 10, 22, 0.4]] } });

// fire
_ap('volcano', { ground: 'rock', amp: 0.08, mottle: [0.9, 0.95, 1], clutter: { n: 90, parts: [['rock', [0x30363d, 0x414953, 0x282e34], 0.7], ['rubble', 0x30363d, 0.3]] }, fog: [95, 230], zen: 0x39414d, fx: ['ash', 'embers'], gusty: 0.5, snd: { rumble: 0.34, hiss: 0.05, ev: [['boom', 10, 24, 0.55], ['crackle', 2, 6, 0.4]] } });

_ap('doomsday', { ground: 'rock', amp: 0.12, mottle: [0.85, 0.75, 0.68], clutter: { n: 240, parts: [['rubble', [0x3a322a, 0x5a4a3a], 0.5], ['rock', 0x4a4036, 0.3], ['scrap', 0x2a2420, 0.2]] }, fog: [40, 150], zen: 0x2a1208, fx: ['ash', 'embers'], gusty: 0.8, snd: { rumble: 0.3, wind: 0.3, windF: 380, ev: [['boom', 5, 12, 0.6], ['siren', 35, 70, 0.3]] } });

_ap('foundry', { ground: 'metal', amp: 0, clutter: { n: 120, parts: [['scrap', [0x3a3430, 0x5a4a40], 0.6], ['rubble', 0x4a3f38, 0.4]] }, fx: ['sparks', 'embers'], snd: { rumble: 0.25, hiss: 0.07, hissF: 4000, hum: [60, 0.05], ev: [['hammer', 4, 10, 0.5], ['crackle', 3, 8, 0.4]] } });

// industry, ruin
_ap('refinery', { ground: 'concrete', amp: 0.04, mottle: [0.88, 0.86, 0.82], clutter: { n: 160, parts: [['scrap', [0x5a5f66, 0x8a4a2f], 0.5], ['rubble', 0x6a6a6a, 0.3], ['rock', 0x5a554c, 0.2]] }, fog: [50, 160], zen: 0x6a7480, cloud: _CL(10, 0x9a9a98), fx: ['dust'], gusty: 0.3, snd: { hum: [60, 0.07], rumble: 0.15, hiss: 0.06, ev: [['clank', 6, 14, 0.5], ['siren', 40, 80, 0.3]] } });

_ap('chernobyl', { ground: 'concrete', amp: 0.06, mottle: [0.86, 0.9, 0.8], clutter: { n: 260, parts: [['rubble', [0x6a6f64, 0x8a8f86], 0.45], ['tuft', [0x7a8a4a, 0x6a7a3c], 0.3], ['rock', 0x6a6f64, 0.15], ['scrap', 0x5a6054, 0.1]] }, relief: 6, shape: 'hill', fog: [50, 160], zen: 0x6a7a68, cloud: _CL(14, 0xaab0a4), fx: ['rad', 'dust'], gusty: 0.4, snd: { wind: 0.2, windF: 450, hum: [50, 0.04], ev: [['geiger', 1.5, 5, 0.5], ['crow', 25, 50, 0.4]] } });

_ap('urban', { ground: 'asphalt', amp: 0.03, mottle: [0.9, 0.9, 0.92], clutter: { n: 220, parts: [['rubble', [0x6a6a68, 0x8a7a6a], 0.4], ['scrap', [0xcfcac0, 0x8a8a86], 0.4], ['rock', 0x6a6a6a, 0.2]] }, fog: [60, 190], zen: 0x7aa0c8, sun: _SUN, cloud: _CL(8), fx: ['dust'], gusty: 0.4, snd: { city: 0.12, wind: 0.1, windF: 500, ev: [['siren', 18, 45, 0.35], ['honk', 8, 20, 0.35], ['bird', 14, 30, 0.3]] } });

_ap('pyongyang', { ground: 'asphalt', amp: 0.03, mottle: [0.92, 0.92, 0.9], clutter: { n: 160, parts: [['scrap', [0xcfcac0, 0xb8b8b0], 0.5], ['rubble', 0x8a8a84, 0.3], ['rock', 0x7a7a74, 0.2]] }, fog: [60, 190], zen: 0x86a4c0, sun: _SUN, cloud: _CL(8), fx: ['dust'], gusty: 0.3, snd: { city: 0.1, wind: 0.1, windF: 500, ev: [['crow', 14, 30, 0.35], ['honk', 20, 45, 0.3]] } });

_ap('traffic_cone_republic', { ground: 'asphalt', amp: 0.03, mottle: [0.9, 0.9, 0.92], clutter: { n: 200, parts: [['scrap', [0xe8782a, 0xf4f4f0], 0.5], ['rubble', 0x7a7a7e, 0.3], ['rock', 0x6a6a6e, 0.2]] }, fog: [60, 190], zen: 0x7aa4cc, sun: _SUN, cloud: _CL(8), fx: ['dust'], gusty: 0.3, snd: { city: 0.1, wind: 0.1, windF: 500, ev: [['honk', 4, 10, 0.4], ['siren', 30, 60, 0.3]] } });

_ap('airport', { ground: 'asphalt', amp: 0.03, mottle: [0.9, 0.9, 0.92], clutter: { n: 160, parts: [['scrap', [0xf2b01e, 0xd0d4d8], 0.5], ['rubble', 0x7a7f84, 0.3], ['tuft', 0x7a8a4a, 0.2]] }, fog: [60, 200], zen: 0x6a9ed8, sun: _SUN, cloud: _CL(10), fx: ['dust'], gusty: 0.5, snd: { wind: 0.25, windF: 520, hum: [50, 0.04], ev: [['jet', 18, 40, 0.5], ['ding', 30, 60, 0.3]] } });

_ap('train', { ground: 'dirt', amp: 0.06, mottle: [0.86, 0.86, 0.84], clutter: { n: 220, parts: [['rock', [0x7a7a76, 0x5a5a56], 0.5], ['scrap', 0x5a4a38, 0.3], ['tuft', 0x7a8a4a, 0.2]] }, fog: [60, 190], zen: 0x7a9ab4, sun: _SUN, cloud: _CL(8), fx: ['dust'], gusty: 0.4, snd: { wind: 0.25, windF: 500, rumble: 0.06, ev: [['rails', 12, 25, 0.4], ['horn', 30, 70, 0.4]] } });

// sea
_ap('carrier', { ground: 'metal', amp: 0, fog: [60, 200], zen: 0x5a90c8, sun: _SUN, cloud: _CL(10), fx: ['spray'], gusty: 0.6, snd: { waves: 0.35, wind: 0.35, windF: 520, rumble: 0.08, ev: [['gull', 8, 18, 0.45], ['clank', 12, 25, 0.4]] } });

_ap('pearl_harbor', { ground: 'concrete', amp: 0.03, mottle: [0.9, 0.9, 0.86], clutter: { n: 120, parts: [['scrap', [0x8a7a5a, 0x6a6a5a], 0.5], ['rubble', 0x7a7a6a, 0.5]] }, fog: [60, 200], zen: 0x6aa2d4, sun: _SUN, cloud: _CL(9), fx: ['spray'], gusty: 0.5, snd: { waves: 0.3, wind: 0.25, windF: 520, ev: [['gull', 8, 16, 0.45], ['horn', 40, 80, 0.4], ['jet', 25, 50, 0.3]] } });

_ap('titanic', { ground: 'wood', amp: 0, fog: [60, 200], zen: 0x6a98c4, sun: _SUNLOW, cloud: _CL(8, 0xe8ecf0), fx: ['spray'], gusty: 0.5, snd: { waves: 0.35, wind: 0.3, windF: 480, ev: [['creak', 6, 14, 0.4], ['gull', 15, 30, 0.4], ['horn', 45, 90, 0.4]] } });

_ap('skydock', { ground: 'metal', amp: 0, fog: [50, 200], zen: 0x5a90d0, sun: _SUN, cloud: _CL(14), fx: ['mist'], haze: 0.2, gusty: 0.8, snd: { wind: 0.55, windF: 420, hum: [55, 0.06], rumble: 0.1, ev: [['jet', 15, 35, 0.45]] } });

// indoors and underground
_ap('warehouse', { ground: 'concrete', amp: 0.03, mottle: [0.88, 0.86, 0.82], clutter: { n: 140, parts: [['scrap', [0x8a6a3a, 0x6a6a64], 0.5], ['rubble', 0x6a6a64, 0.5]] }, fx: ['dust'], snd: { hum: [60, 0.06], rumble: 0.08, ev: [['creak', 8, 20, 0.4], ['drip', 6, 14, 0.3], ['pigeon', 20, 40, 0.4]] } });

_ap('supermarket', { ground: 'tile', amp: 0, fx: ['dust'], snd: { hum: [120, 0.05], rumble: 0.04, ev: [['ding', 20, 45, 0.25]] } });

_ap('sewer', { ground: 'concrete', amp: 0.04, mottle: [0.75, 0.9, 0.7], clutter: { n: 160, parts: [['rubble', 0x4a5442, 0.5], ['scrap', 0x3a3a34, 0.5]] }, fx: ['mist'], snd: { rumble: 0.1, hiss: 0.03, ev: [['drip', 1.2, 3.5, 0.45], ['squeak', 10, 25, 0.35], ['clank', 12, 30, 0.35]] } });

_ap('lockdown', { ground: 'concrete', amp: 0.02, mottle: [0.9, 0.9, 0.9], fx: ['dust'], snd: { hum: [60, 0.08], rumble: 0.06, ev: [['alarm', 12, 24, 0.35], ['clank', 15, 35, 0.3]] } });

_ap('glassworks', { ground: 'tile', amp: 0, fx: ['glints'], snd: { hum: [60, 0.05], hiss: 0.04, ev: [['chime', 5, 12, 0.3], ['crackle', 10, 22, 0.3]] } });

_ap('labyrinth', { ground: 'rock', amp: 0.06, mottle: [0.9, 0.92, 0.86], clutter: { n: 160, parts: [['rubble', [0x6a6f66, 0x555a52], 0.6], ['tuft', 0x6a8a4a, 0.4]] }, fx: ['dust'], gusty: 0.4, snd: { wind: 0.3, windF: 300, rumble: 0.08, ev: [['drip', 5, 12, 0.35], ['creak', 15, 30, 0.35]] } });

_ap('opera', { ground: 'wood', amp: 0, fx: ['dustgold'], snd: { hum: [60, 0.04], ev: [['creak', 12, 26, 0.3], ['applause', 40, 80, 0.3]] } });

_ap('studio', { ground: 'concrete', amp: 0, fx: ['dust'], snd: { hum: [60, 0.08], ev: [['thump', 10, 22, 0.35]] } });

// the far side of reality
_ap('cyber', { ground: 'asphalt', amp: 0, mottle: [0.7, 0.8, 1], fx: ['rain', 'neon'], snd: { rain: 0.3, hum: [60, 0.06], pad: 0.05, ev: [['glitch', 4, 10, 0.4], ['siren', 25, 60, 0.3]] } });

_ap('space', { ground: 'metal', amp: 0, fx: ['stardust'], snd: { pad: 0.07, hum: [50, 0.05], ev: [['beep', 6, 14, 0.3]] } });

_ap('orbital_station', { ground: 'metal', amp: 0, fx: ['dust'], snd: { pad: 0.04, hum: [60, 0.08], ev: [['beep', 5, 12, 0.3]] } });

_ap('gravity_lab', { ground: 'tile', amp: 0, fx: ['glints'], snd: { pad: 0.05, hum: [60, 0.06], ev: [['beep', 5, 12, 0.3]] } });

_ap('big_harbor', { fog: [70, 260], zen: 0x6aa2d4, sun: _SUN, cloud: _CL(9), fx: ['spray'], gusty: 0.5, snd: { waves: 0.35, wind: 0.25, windF: 520, ev: [['gull', 8, 16, 0.45], ['horn', 40, 80, 0.4]] } });

_ap('super_arena', { ground: 'metal', amp: 0, fx: ['dust'], snd: { hum: [60, 0.06], ev: [['beep', 8, 18, 0.25]] } });

_ap('dreamscape', { ground: 'snow', amp: 0.08, mottle: [1, 0.86, 1], fog: [60, 190], zen: 0x8a6ad0, sun: [0.9, 0.5, 0xffc8f0], cloud: _CL(10, 0xffe8ff), fx: ['glints', 'pollen'], gusty: 0.2, snd: { pad: 0.06, wind: 0.08, ev: [['chime', 2, 6, 0.35]] } });

_ap('neon_tokyo', { ground:'asphalt', amp:.025, tile:5, mottle:[.84,.9,1], fog:[38,150], zen:0x101b30, fx:['rain'], snd:{rain:.22,city:.18,hum:[60,.03],ev:[['honk',20,40,.18]]} });

Object.assign(_SCN, {
  space(K) {
    K.stars(520, 0xffffff);
    const pl = K.mesh(new THREE.IcosahedronGeometry(58, 1), K.flat(0x4a6fa8), -140, 80, -190);
    K.mesh(new THREE.IcosahedronGeometry(59, 0), K.flat(0x4c8a58), -140, 80, -190).scale.set(1, 0.6, 1);
    const ring = K.mesh(new THREE.TorusGeometry(96, 3.4, 3, 30), K.flat(0xc8b08a), -140, 80, -190); ring.rotation.set(1.25, 0.3, 0);
    K.mesh(new THREE.IcosahedronGeometry(14, 0), K.flat(0xb8b8c0), 150, 60, -120);
    K.floaters(16, () => { const g = new THREE.Group(); const r = 1.5 + K.rnd() * 3; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), K.flat(0x5a5f6a)); m.scale.set(1, 0.7, 0.9); g.add(m); return g; });
    K.anim((dt) => { pl.rotation.y += dt * 0.02; });
  },
  orbital_station(K) {
    K.stars(420, 0xdfeaff);
    const pl = K.mesh(new THREE.IcosahedronGeometry(170, 1), K.flat(0x2a5f9a), 0, -210, -120);
    K.mesh(new THREE.IcosahedronGeometry(171, 0), K.flat(0x3f8a5a), 0, -210, -120).scale.set(1, 0.55, 1);
    const station = new THREE.Group(); station.position.set(0, 26, 0); K.group.add(station);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(K.half + 56, 5, 4, 36), K.flat(0x9aa4b0)); rg.rotation.x = Math.PI / 2; station.add(rg);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, d = K.half + 56; const w = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 1.2), K.glow(0xbfe8ff)); w.position.set(Math.cos(a) * d, 4.2, Math.sin(a) * d); w.rotation.y = -a; station.add(w); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, sp = new THREE.Mesh(new THREE.BoxGeometry(6, 6, K.half + 52), K.flat(0x7a8696)); sp.position.set(Math.cos(a) * (K.half / 2 + 26), 0, Math.sin(a) * (K.half / 2 + 26)); sp.rotation.y = -a + Math.PI / 2; station.add(sp); }
    K.anim((dt) => { station.rotation.y += dt * 0.05; pl.rotation.y += dt * 0.01; });
  },
  tundra(K) {
    K.ground(0xdde7ee);
    K.around(9, 55, (x, z, a, i) => { const R = 38 + K.rnd() * 36, H = 60 + K.rnd() * 70;
      const g = new THREE.Group(); g.position.set(x, 0, z);
      K.mesh(new THREE.CylinderGeometry(R * 0.1, R, H, 6), K.flat(0x9fb6c6), 0, H / 2, 0, g);
      K.mesh(new THREE.CylinderGeometry(R * 0.04, R * 0.38, H * 0.34, 6), K.flat(0xf4f8fb), 0, H * 0.84, 0, g); K.group.add(g); });
    const auroras = [[0x4affb0, -120, 90], [0xa070ff, 40, 110], [0x4affb0, 160, 80]].map(([c, x, y], i) => K.mesh(new THREE.PlaneGeometry(260, 60, 1, 1), K.veil(c, 0.22), x, y, -230 + i * 25));
    const flakes = 700, pos = new Float32Array(flakes * 3);
    for (let i = 0; i < flakes; i++) { pos[i * 3] = (K.rnd() - 0.5) * 190; pos[i * 3 + 1] = K.rnd() * 60; pos[i * 3 + 2] = (K.rnd() - 0.5) * 190; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(fg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false })); K.group.add(snow);
    K.anim((dt, t) => { auroras.forEach((a, i) => { a.material.opacity = 0.16 + 0.1 * Math.sin(t * 0.5 + i * 2); a.scale.x = 1 + 0.08 * Math.sin(t * 0.3 + i); });
      const p = fg.attributes.position; for (let i = 0; i < flakes; i++) { let y = p.getY(i) - dt * 3.2; if (y < 0) y += 60; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t + i) * dt * 0.4); } p.needsUpdate = true; });
  },
  desert(K) {
    K.ground(0xd9bb84);
    K.around(3, 62, (x, z, a, i) => { const R = 62 + i * 8; const m = K.mesh(new THREE.ConeGeometry(R, R * 0.95, 4, 1), K.flat(i % 2 ? 0xc79a58 : 0xd2a965), x, R * 0.475, z); m.rotation.y = Math.PI / 4 + a; });
    K.around(10, 44, (x, z) => { const r = 24 + K.rnd() * 30; const d = K.mesh(new THREE.IcosahedronGeometry(r, 0), K.flat(0xe0c28a), x, -r * 0.7, z); d.scale.set(1.6, 0.6, 1.2); d.rotation.y = K.rnd() * 3; });
    const sun = K.mesh(new THREE.CylinderGeometry(26, 26, 2, 12), K.glow(0xfff0b0), 120, 150, -260); sun.rotation.x = Math.PI / 2;
    K.mesh(new THREE.CylinderGeometry(40, 40, 1, 12), K.veil(0xffe08a, 0.25), 120, 150, -262).rotation.x = Math.PI / 2;
  },
  forest(K) {
    K.ground(0x3a5a2c);
    K.around(16, 38, (x, z) => { const h = 70 + K.rnd() * 60, r = 4 + K.rnd() * 3, g = new THREE.Group(); g.position.set(x, 0, z);
      K.mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 7), K.flat(0x4a3626), 0, h / 2, 0, g);
      for (let k = 0; k < 3; k++) K.mesh(new THREE.IcosahedronGeometry(r * (6 - k), 0), K.flat(k % 2 ? 0x2f5a2a : 0x3a6a30), (K.rnd() - 0.5) * 6, h + k * r * 2.5, (K.rnd() - 0.5) * 6, g);
      K.group.add(g); });
    const flies = []; for (let i = 0; i < 70; i++) { const f = K.mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), K.glow(0xd8ff7a, true), (K.rnd() * 2 - 1) * K.half, 1.5 + K.rnd() * 8, (K.rnd() * 2 - 1) * K.half); f.userData = { ph: K.rnd() * 6, y0: f.position.y }; flies.push(f); }
    K.anim((dt, t) => { for (const f of flies) { f.position.y = f.userData.y0 + Math.sin(t * 0.8 + f.userData.ph) * 1.2; f.position.x += Math.sin(t * 0.5 + f.userData.ph) * dt * 0.8; f.visible = Math.sin(t * 2 + f.userData.ph * 3) > -0.3; } });
  },
  cyber(K) {
    K.ground(0x080a14);
    K.around(26, 60, (x, z, a, i) => { const w = 14 + K.rnd() * 18, h = 40 + K.rnd() * 90, g = new THREE.Group(); g.position.set(x, 0, z);
      K.mesh(new THREE.BoxGeometry(w, h, w), K.flat(0x141a2e), 0, h / 2, 0, g);
      for (let k = 0; k < 6; k++) K.mesh(new THREE.BoxGeometry(w + 0.3, 0.8, w + 0.3), K.glow(k % 2 ? 0x00e5ff : 0xff2bd6), 0, 6 + k * (h - 10) / 6, 0, g);
      K.mesh(new THREE.BoxGeometry(1, 14, 1), K.glow(0x00e5ff), 0, h + 7, 0, g); K.group.add(g); });
    const rings = [0x00e5ff, 0xff2bd6, 0x00e5ff].map((c, i) => { const r = K.mesh(new THREE.TorusGeometry(40 + i * 18, 0.7, 4, 40), K.glow(c), 0, 60 + i * 12, 0); r.rotation.x = Math.PI / 2; return r; });
    K.anim((dt, t) => { rings.forEach((r, i) => { r.rotation.z += dt * (0.2 + i * 0.1) * (i % 2 ? -1 : 1); r.rotation.x = Math.PI / 2 + 0.12 * Math.sin(t * 0.4 + i); }); });
  },
  carnival(K) {
    K.ground(0xc6a97e);
    const wheel = new THREE.Group(); wheel.position.set(-K.half - 62, 40, -30); K.group.add(wheel);
    K.mesh(new THREE.TorusGeometry(36, 1.3, 4, 24), K.flat(0xf2f2f2), 0, 0, 0, wheel);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const sp = K.mesh(new THREE.BoxGeometry(72, 0.5, 0.5), K.flat(0xd8483a), 0, 0, 0, wheel); sp.rotation.z = a;
      const gon = K.mesh(new THREE.BoxGeometry(5, 4, 4), K.flat([0xd8483a, 0xf2c93a, 0x3a8fd0, 0xff4aa0][i % 4]), Math.cos(a) * 36, Math.sin(a) * 36, 0, wheel); gon.userData.keep = a; }
    const stand = K.mesh(new THREE.BoxGeometry(3, 44, 3), K.flat(0xb8b8c0), -K.half - 62, 20, -34); stand.rotation.z = 0.2; K.mesh(new THREE.BoxGeometry(3, 44, 3), K.flat(0xb8b8c0), -K.half - 62, 20, -26).rotation.z = -0.2;
    K.around(7, 40, (x, z, a, i) => { const R = 12 + K.rnd() * 6; const t = K.mesh(new THREE.ConeGeometry(R, R * 1.1, 8), K.flat(i % 2 ? 0xd8483a : 0x3a8fd0), x, R * 0.9, z); K.mesh(new THREE.CylinderGeometry(R, R, R * 0.7, 8), K.flat(0xf2ead0), x, R * 0.35, z); K.mesh(new THREE.BoxGeometry(0.4, 5, 0.4), K.glow(0xffd24a), x, R * 1.5 + 2, z); });
    K.anim((dt) => { wheel.rotation.z += dt * 0.12; wheel.children.forEach(c => { if (c.userData.keep != null) c.rotation.z -= dt * 0.12; }); });
  },
  temple(K) {
    K.ground(0xc9b88c);
    const flames = [];
    K.around(4, 58, (x, z, a, i) => { const g = new THREE.Group(); g.position.set(x, 0, z); const W = 70 - i * 4;
      for (let k = 0; k < 6; k++) K.mesh(new THREE.BoxGeometry(W - k * 10, 9, W - k * 10), K.flat(k % 2 ? 0xb89a62 : 0xa88a54), 0, 4.5 + k * 9, 0, g);
      K.mesh(new THREE.BoxGeometry(12, 10, 12), K.flat(0x8a7248), 0, 59, 0, g);
      const fl = K.mesh(new THREE.ConeGeometry(3, 8, 5), K.glow(0xffa030), 0, 68, 0, g); flames.push(fl); K.group.add(g); });
    K.around(12, 30, (x, z, a) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a;
      K.mesh(new THREE.BoxGeometry(5, 18, 5), K.flat(0x8a8576), 0, 9, 0, g); K.mesh(new THREE.BoxGeometry(6, 5, 6), K.flat(0x9a9586), 0, 20.5, 0, g); K.mesh(new THREE.BoxGeometry(2, 1.2, 1.6), K.flat(0x6a6556), 0, 20.5, 3.3, g); K.group.add(g); });
    K.anim((dt, t) => flames.forEach((f, i) => { f.scale.set(1 + 0.12 * Math.sin(t * 7 + i), 1 + 0.25 * Math.sin(t * 9 + i * 2), 1 + 0.12 * Math.sin(t * 7 + i)); }));
  },
  flying_moai(K) {
    K.ground(0x7a8a7a);
    K.floaters(12, () => { const g = new THREE.Group(), s = 1.2 + K.rnd() * 0.9;
      K.mesh(new THREE.BoxGeometry(4 * s, 9 * s, 4 * s), K.flat(0x7d756a), 0, 0, 0, g); K.mesh(new THREE.BoxGeometry(4.6 * s, 1.4 * s, 2 * s), K.flat(0x6a655a), 0, 1.6 * s, 2.2 * s, g);
      K.mesh(new THREE.BoxGeometry(1.2 * s, 3.4 * s, 1.4 * s), K.flat(0x948e80), 0, -0.4 * s, 2.4 * s, g); K.mesh(new THREE.BoxGeometry(2.6 * s, 1 * s, 0.6 * s), K.flat(0x5a564c), 0, -2.6 * s, 2.0 * s, g);
      K.mesh(new THREE.ConeGeometry(3.4 * s, 5 * s, 6), K.flat(0x5a564c), 0, -7 * s, 0, g).rotation.x = Math.PI; g.rotation.y = K.rnd() * 6; return g; }, { y0: 16, y1: 30, reach: 40, spin: 0.15 });
    K.around(5, 50, (x, z) => { const r = 30 + K.rnd() * 20; K.mesh(new THREE.ConeGeometry(r, r * 1.6, 6), K.flat(0x6a7a68), x, r * 0.8, z); });
  },
  dreamscape(K) {
    K.stars(240, 0xffffff, 2.6);
    ['#ff7a9a', '#ffb86a', '#ffe66a', '#8aff9a', '#6ac8ff', '#9a8aff', '#d28aff'].forEach((c, i) => { const r = K.mesh(new THREE.TorusGeometry(150 - i * 5, 2.8, 3, 30, Math.PI), K.veil(parseInt(c.slice(1), 16), 0.7), 0, -2, -230); r.rotation.z = 0; });
    K.floaters(14, () => { const g = new THREE.Group(), r = 5 + K.rnd() * 9;
      K.mesh(new THREE.CylinderGeometry(r, r * 0.9, 1.6, 8), K.flat(0xb8e8a0), 0, 0, 0, g); K.mesh(new THREE.ConeGeometry(r * 0.9, r * 1.1, 8), K.flat(0xd8b8f0), 0, -r * 0.55 - 0.8, 0, g).rotation.x = Math.PI;
      for (let k = 0; k < 3; k++) K.mesh(new THREE.ConeGeometry(0.9 + K.rnd(), 3 + K.rnd() * 2, 5), K.flat(0xff9ad0), (K.rnd() - 0.5) * r, 2.4, (K.rnd() - 0.5) * r, g); return g; }, { y0: 14, y1: 40, reach: 60, spin: 0.08 });
    K.floaters(18, () => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) K.mesh(new THREE.BoxGeometry(6 + K.rnd() * 6, 3, 4 + K.rnd() * 4), K.flat(0xfff6ff), (k - 1.5) * 4, (K.rnd() - 0.5), (K.rnd() - 0.5) * 3, g); return g; }, { y0: 24, y1: 40, reach: 120, spin: 0.02 });
  },
  chernobyl(K) {
    K.ground(0x58604f);
    const steam = [];
    K.around(4, 52, (x, z, a, i) => { const g = new THREE.Group(); g.position.set(x, 0, z);
      K.mesh(new THREE.CylinderGeometry(15, 24, 70, 10, 1, true), K.flat(0x8a8f86), 0, 35, 0, g).material.side = THREE.DoubleSide;
      K.mesh(new THREE.CylinderGeometry(15.4, 15.4, 2, 10), K.flat(0x3a3f36), 0, 70, 0, g);
      for (let k = 0; k < 3; k++) { const s = K.mesh(new THREE.BoxGeometry(14, 10, 14), K.veil(0xcfd6cc, 0.5), (K.rnd() - 0.5) * 4, 76 + k * 16, (K.rnd() - 0.5) * 4, g); s.userData = { y0: s.position.y, ph: k * 2 }; steam.push(s); } K.group.add(g); });
    const rx = new THREE.Group(); rx.position.set(0, 0, -K.half - 70); K.group.add(rx);
    K.mesh(new THREE.BoxGeometry(80, 30, 50), K.flat(0x6a6f64), 0, 15, 0, rx); K.mesh(new THREE.BoxGeometry(34, 14, 30), K.flat(0x4a4f46), 10, 36, 0, rx); const core = K.mesh(new THREE.BoxGeometry(18, 2, 18), K.glow(0x7aff3a), 10, 44, 0, rx);
    K.anim((dt, t) => { for (const s of steam) { const k = ((t * 3 + s.userData.ph * 5) % 30) / 30; s.position.y = s.userData.y0 + k * 18; s.material.opacity = 0.5 * (1 - k); } core.scale.y = 1 + 0.4 * Math.sin(t * 3); });
  },
  refinery(K) {
    K.ground(0x4a463f);
    const flames = [];
    K.around(6, 50, (x, z, a, i) => { const h = 55 + K.rnd() * 25, g = new THREE.Group(); g.position.set(x, 0, z);
      K.mesh(new THREE.CylinderGeometry(1.4, 2.2, h, 6), K.flat(0x5a5f66), 0, h / 2, 0, g); K.mesh(new THREE.BoxGeometry(8, 0.8, 0.8), K.flat(0x5a5f66), 0, h * 0.6, 0, g);
      const f = K.mesh(new THREE.ConeGeometry(3, 11, 5), K.glow(0xff7a1a), 0, h + 5.5, 0, g); flames.push(f); K.group.add(g); });
    K.around(10, 36, (x, z) => { const r = 9 + K.rnd() * 7, h = 12 + K.rnd() * 10; K.mesh(new THREE.CylinderGeometry(r, r, h, 10), K.flat(0xb8b2a4), x, h / 2, z); K.mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 1.2, 10), K.flat(0xd8452a), x, h * 0.6, z); });
    K.anim((dt, t) => flames.forEach((f, i) => { f.scale.set(1 + 0.15 * Math.sin(t * 8 + i), 1 + 0.35 * Math.sin(t * 11 + i * 3), 1 + 0.15 * Math.sin(t * 8 + i)); }));
  },
  airport(K) {
    K.ground(0x6a6f74);
    const jet = () => { const g = new THREE.Group(); K.mesh(new THREE.CylinderGeometry(3, 3, 44, 8), K.flat(0xf2f4f6), 0, 0, 0, g).rotation.x = Math.PI / 2; K.mesh(new THREE.ConeGeometry(3, 8, 8), K.flat(0xf2f4f6), 0, 0, -26, g).rotation.x = -Math.PI / 2;
      K.mesh(new THREE.BoxGeometry(60, 0.8, 9), K.flat(0xd8dce0), 0, -0.6, 4, g); K.mesh(new THREE.BoxGeometry(18, 0.6, 5), K.flat(0xd8dce0), 0, 0.4, 21, g); K.mesh(new THREE.BoxGeometry(0.8, 9, 6), K.flat(0x2a6fc9), 0, 4.5, 20, g); return g; };
    const fly = jet(); fly.scale.setScalar(1.4); fly.position.set(-400, 90, -40);
    // The jet is built nose to -z but flies along +x, which had it crossing the sky broadside. Turn the nose to +x.
    fly.rotation.y = -Math.PI / 2; K.group.add(fly);
    K.anim((dt) => { fly.position.x += dt * 38; if (fly.position.x > 400) fly.position.x = -400; fly.position.y = 90 + Math.sin(fly.position.x * 0.01) * 4; });
  },
  doomsday(K) {
    K.ground(0x3e342b);
    K.around(22, 56, (x, z, a, i) => { const w = 12 + K.rnd() * 14, h = 30 + K.rnd() * 70, g = new THREE.Group(); g.position.set(x, 0, z);
      K.mesh(new THREE.BoxGeometry(w, h, w), K.flat(0x2a2420), 0, h / 2, 0, g);
      K.mesh(new THREE.BoxGeometry(w * 0.6, h * 0.25, w * 0.6), K.flat(0x1a1612), w * 0.2, h + h * 0.1, 0, g).rotation.z = 0.4;
      for (let k = 0; k < 4; k++) K.mesh(new THREE.BoxGeometry(2, 2.4, w + 0.2), K.glow(0xff7a2a), (K.rnd() - 0.5) * (w - 3), 5 + K.rnd() * (h - 12), 0, g); K.group.add(g); });
    const sunD = K.mesh(new THREE.CylinderGeometry(44, 44, 2, 14), K.glow(0xd8420a), -60, 70, -300); sunD.rotation.x = Math.PI / 2;
    const met = []; for (let i = 0; i < 9; i++) { const g = new THREE.Group(); K.mesh(new THREE.IcosahedronGeometry(3 + K.rnd() * 3, 0), K.glow(0xffa030), 0, 0, 0, g);
      for (let k = 1; k < 6; k++) K.mesh(new THREE.BoxGeometry(2.2 - k * 0.3, 2.2 - k * 0.3, 7), K.glow(0xff5a12), -k * 3, k * 2.2, 0, g).rotation.y = 0.5; g.userData = { ph: K.rnd() * 10 }; K.group.add(g); met.push(g); }
    K.anim((dt, t) => { met.forEach((g, i) => { const k = ((t * 0.12 + g.userData.ph) % 1); g.position.set(-260 + k * 520, 190 - k * 170, -120 - i * 20 + Math.sin(i) * 60); }); });
  },
  titanic(K) {
    K.ground(0x24506a);
    K.around(8, 70, (x, z) => { const r = 14 + K.rnd() * 20; K.mesh(new THREE.ConeGeometry(r, r * 1.2, 5), K.flat(0xdff0f8), x, r * 0.5, z); });
  },
});

// 🚢 Titanic: a ship. Open decks fore and aft with room to move, a long superstructure between them -- cabin
// corridors, a dining saloon and a grand hall inside, an upper deck over the top with funnels, lifeboats and a
// wheelhouse -- reached by the grand staircase or four stairs up the outside.
function buildTitanicLayout() {
  const name = 'titanic', K = _bkBegin(name, 46, 150, 0x8c6c46);
  const hull = 0x2a303a, cream = 0xe4dcc8, wall = 0xd0c4a8, wood = 0x7a5230, deck2 = 0x9a7a52, stairC = 0x6a4a2a, buff = 0xd8a050, boat = 0xe8e2d0;
  const H = 4.2, TOP = 4.6;
  // hull rails: low enough to see over from the upper deck, too high to vault
  K.wz(-55, 75, -22.6, 0.8, 0, 3.6, hull); K.wz(-55, 75, 22.6, 0.8, 0, 3.6, hull); K.wx(-23, 23, 74.6, 0.8, 0, 3.6, hull);
  for (const sgn of [-1, 1]) {
    const dx = -sgn * 22.6, dz = -19.6, L = Math.hypot(dx, dz), th = Math.atan2(dx, dz);
    K.box(sgn * 11.3, 0, -64.8, 0.8, 3.6, L, hull, th);
  }
  // the superstructure
  const doorsZ = [-28, -14, 0, 13, 25], winsZ = [-21, -7, 7, 19, 31];
  const side = [...doorsZ.map(z => K.door(z)), ...winsZ.map(z => K.win(z))];
  K.wz(-34, 34, -12.6, 0.8, 0, H, cream, side); K.wz(-34, 34, 12.6, 0.8, 0, H, cream, side);
  K.wx(-12.2, 12.2, -33.6, 0.8, 0, H, cream, [K.door(0), K.win(-7), K.win(7)]); K.wx(-12.2, 12.2, 33.6, 0.8, 0, H, cream, [K.door(0), K.win(-7), K.win(7)]);
  // inside: the fore saloon, the grand hall, the cabin corridor
  K.wx(-12.2, 12.2, -9, 0.8, 0, H, wall, [K.door(-6, 4), K.door(6, 4)]);
  K.wx(-12.2, 12.2, 10.4, 0.8, 0, H, wall, [K.door(-7.5, 3), K.door(7.5, 3)]);
  K.wz(10.8, 33.2, -1.7, 0.6, 0, H, wall, [13.4, 19, 25, 30.6].map(z => K.door(z, 2.6, 3.4)));
  K.wz(10.8, 33.2, 1.7, 0.6, 0, H, wall, [13.4, 19, 25, 30.6].map(z => K.door(z, 2.6, 3.4)));
  for (const z of [16, 22, 28]) { K.wx(-12.2, -2, z, 0.5, 0, H, wall); K.wx(2, 12.2, z, 0.5, 0, H, wall); }
  for (const [x, z] of [[-5, -16], [5, -16], [-5, -27], [5, -27], [-8, -4.5], [8, -4.5], [-8, 5], [8, 5]]) K.box(x, 0, z, 1.4, H, 1.4, wall);
  for (const z of [-14, -22, -29]) for (const x of [-8.5, 8.5]) K.box(x, 0, z, 1.6, 1.0, 7, wood);           // saloon tables
  K.box(0, 0, -21, 1.6, 1.1, 10, wood);                                                                          // buffet
  for (const [x, z] of [[-9.5, 0], [9.5, 0], [-7, 6], [7, 6]]) K.box(x, 0, z, 2.6, 0.8, 1.2, wood);              // sofas
  for (const x of [-7, 7]) for (const z of [13.4, 19, 25, 30.6]) K.box(x, 0, z + 1.4, 3, 0.9, 1.2, wood);            // bunks
  // the upper deck, with the stairwell cut out of it
  K.slab(-13, 13, -34, -4.5, TOP, 0.4, deck2); K.slab(-13, 13, 9.2, 34, TOP, 0.4, deck2);
  K.slab(-13, -3.6, -4.5, 9.2, TOP, 0.4, deck2); K.slab(3.6, 13, -4.5, 9.2, TOP, 0.4, deck2);
  K.stairs(0, -4, 'S', TOP, 6, stairC, 0, 1.15, TOP / 12);   // up from the hall, to the aft end of the upper deck
  const railGap = [-19.5, 19.5].map(z => ({ at: z, w: 4.4, sill: 0, top: 9 }));
  K.wz(-34, 34, -12.7, 0.3, TOP, 1.1, boat, railGap); K.wz(-34, 34, 12.7, 0.3, TOP, 1.1, boat, railGap);
  K.wx(-12.6, 12.6, 33.8, 0.3, TOP, 1.1, boat); K.wx(-12.6, 12.6, -33.8, 0.3, TOP, 1.1, boat);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                                                          // four stairs up the outside
    K.stairs(sx * 16, sz * 33.4, sz > 0 ? 'N' : 'S', TOP, 3, stairC, 0, 1.15, TOP / 12);
    K.slab(sx > 0 ? 13 : -18, sx > 0 ? 18 : -13, sz > 0 ? 16.4 : -21.2, sz > 0 ? 21.2 : -16.4, TOP, 0.4, deck2);
  }
  for (const z of [-22, -12, 15, 26]) { K.box(0, TOP, z, 7, 14, 7, buff); K.box(0, TOP + 14, z, 7.3, 3, 7.3, 0x1a1a1a); }   // funnels
  K.room(-8, 8, -33.4, -27, TOP, 3.6, cream, { s: [K.door(0, 3.4, 3)], n: [K.win(-4, 3, 1.2, 2.6), K.win(4, 3, 1.2, 2.6)] });     // the wheelhouse
  K.box(0, TOP + 3.6, -30.2, 17, 0.4, 7, deck2);
  for (const z of [-12, 18]) for (const sx of [-1, 1]) K.box(sx * 9, TOP, z, 2.4, 2.2, 7, boat);                  // lifeboats on top
  // along the walkways
  for (const sx of [-1, 1]) {
    for (const z of [-12, 14]) K.box(sx * 19.5, 0, z, 2.6, 2.4, 7.5, boat);
    for (const z of [-5, 0, 5, 20, -22]) K.box(sx * 15.6, 0, z, 1.2, 0.6, 2.4, wood);                            // deck chairs
  }
  // fore and aft decks: crates, winches, cranes, lifeboats
  const crates = (x, z) => { K.box(x, 0, z, 2.4, 2.2, 2.4, 0x8a6a3a); K.box(x + 2.8, 0, z + 0.6, 2, 1.8, 2, 0x7a5a30); K.box(x + 0.4, 2.2, z, 1.8, 1.6, 1.8, 0x7a5a30, 0.3); };
  [[-14, 40], [8, 43], [-6, 67], [12, 64], [-16, 56]].forEach(([x, z]) => crates(x, z));
  [[-12, -42], [6, -43], [-5, -66], [10, -52]].forEach(([x, z]) => crates(x, z));
  for (const z of [40, 52, 68, -40, -50]) { K.box(-19, 0, z, 3, 3.4, 3, 0x5a5f66); K.box(19, 0, z + 3, 3, 3.4, 3, 0x5a5f66); }   // winches along the rails
  for (const z of [58, -56]) for (const sx of [-1, 1]) K.box(sx * 17, 0, z, 2.6, 2.4, 8, boat);
  K.box(0, 0, 68, 1.4, 6.5, 1.4, 0x3a3f46); K.box(0, 6.5, 68, 1.4, 0.6, 9, 0x3a3f46);                              // a crane post
  K.box(0, 0, -64, 4, 1.4, 4, 0x3a3f46); K.box(0, 0, -64.0, 1.4, 4.2, 1.4, 0x3a3f46);                              // the capstan
  MAP_SPAWNS[name] = { ally: { x0: -11, x1: 11, z0: 44, z1: 60 }, enemy: { x0: -8, x1: 8, z0: -62, z1: -46 } };
  MAP_GROUPS[name]._skyColor = 0x7aa0c0;
}

Object.assign(_BESPOKE, {
  titanic: buildTitanicLayout, forest: buildForestLayout, vietnam: buildVietnamLayout, desert: buildDesertLayout, tundra: buildTundraLayout,
  trenches: buildTrenchesLayout, overgrowth: buildOvergrowthLayout, holiday: buildHolidayLayout, labyrinth: buildLabyrinthLayout,
});

function _bkCar(K, x, z, rot, c) { K.box(x, 0, z, 2.3, 1.2, 4.6, c, rot); K.box(x, 1.2, z, 2.0, 0.9, 2.6, 0x2a3038, rot); }
function _bkTruck(K, x, z, rot, c) {                                                       // a delivery truck / bus: cab and body
  const cs = Math.cos(rot), sn = Math.sin(rot), at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  let p = at(0, 2.2); K.box(p[0], 0.5, p[1], 2.6, 3.0, 6.4, c, rot); p = at(0, -2.6); K.box(p[0], 0.5, p[1], 2.4, 1.8, 2.2, 0x2a3038, rot);
}

// 🏭 Warehouse: a long hall. Rack aisles and crossings on the floor, a two-storey office in the middle, catwalks
// round both walls joined to it by bridges, loading docks at each end. The main hall is open to the sky.
function buildNeonTokyoLayout() {
  const name='neon_tokyo',K=_bkBegin(name,96,112,0x444950),G=MAP_GROUPS[name];
  K.perim(18,0x303842);
  const detail=_thBuf(),glow=_thBuf();
  const deco=(x,y,z,w,h,d,c,lit=false)=>_thBox(lit?glow:detail,_TH_WORLD,x,y,z,w,h,d,c);
  const neon=[0xff6654,0x36e0d3,0xffc249,0xe978bb];
  const labels=['ラーメン','カラオケ','ゲーム','寿司','ホテル','東京'];
  const sign=(x,y,z,rot,index,vertical=true)=>{
    const color=neon[index%neon.length],text=labels[index%labels.length];
    const tex=surfTex('tokyo-sign:'+index%labels.length+':'+vertical,256,(ctx,s)=>{
      ctx.fillStyle='#151a22';ctx.fillRect(0,0,s,s);
      ctx.strokeStyle='#'+color.toString(16).padStart(6,'0');ctx.lineWidth=9;ctx.strokeRect(5,5,s-10,s-10);
      ctx.fillStyle=ctx.strokeStyle;ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;
      if(vertical){ctx.font='bold 47px sans-serif';[...text].forEach((c,i,a)=>ctx.fillText(c,s/2,30+(i+.5)*(s-60)/a.length));}
      else{ctx.font='bold 48px sans-serif';ctx.fillText(text,s/2,s*.45);ctx.font='20px sans-serif';ctx.fillText('OPEN 24H',s/2,s*.77);}
    });
    const m=new THREE.Mesh(new THREE.PlaneGeometry(vertical?1.6:4.2,vertical?5:1.7),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
    m.position.set(x,y,z);m.rotation.y=rot;m.userData.tokyoSign=true;m.userData.glowColor=color;G.add(m);
  };
  // Tall shop backs frame three connected street routes; dressing is batched separately.
  for(const sx of [-1,1])for(let i=0;i<4;i++){
    const z=-36+i*24,h=16+(i%3)*3,c=[0x5b626c,0x605958,0x4c5c64,0x68696a][i];
    K.box(sx*38,0,z,18,h,18,c);
    deco(sx*28.8,3,z,.45,1.1,16,neon[i],true);
    for(let f=0;f<4;f++)for(let w=-2;w<=2;w++)deco(sx*28.9,6+f*3,z+w*2.8,.08,1.35,1.5,(w+f+i)%3===0?0x263444:0xffd6a0,(w+f+i)%3!==0);
    sign(sx*28.6,9,z-5,-sx*Math.PI/2,i);
    deco(sx*28.6,1.7,z,.15,2.4,4.5,0x1c2830);
    for(let n=-2;n<=2;n++)deco(sx*28.45,1.7,z+n*.85,.1,2.2,.05,0x9aabb4);
    deco(sx*29.7,h+.4,z,3,.8,5,0x373d44);
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x0=sx>0?8:-24,x1=sx>0?24:-8,z0=sz>0?10:-32,z1=sz>0?32:-10;
    const doors={n:[K.door(sx*16)],s:[K.door(sx*16)]};
    doors[sx>0?'w':'e']=[K.door(sz*21,4)];
    K.room(x0,x1,z0,z1,0,4.2,sx===sz?0x796559:0x586b70,doors);
    K.slab(x0,x1,z0,z1,4.6,.4,0x48505b);
    const opening=[{at:sx*11,w:4,sill:0,top:2}];
    K.wx(x0,x1,z0+.15,.3,4.6,.9,0x687782,opening);K.wx(x0,x1,z1-.15,.3,4.6,.9,0x687782,opening);
    K.wz(z0,z1,sx*8.15,.3,4.6,.9,0x687782);
    K.box(sx*18,0,sz*25,5,1.1,1,0x4e3532);
    // Setback upper floors leave a connected, playable balcony below the windows.
    K.box(sx*19.5,4.6,sz*21,8,10,17,0x4e5865);
    for(const y of [7,10,13])for(const z of [sz*16,sz*21,sz*26])deco(sx*15.4,y,z,.1,1.3,2.2,0xffc789,true);
    sign(sx*7.8,6.6,sz*23,-sx*Math.PI/2,sx+sz+5);
    for(const z of [sz*16,sz*27]){
      sign(sx*6.3,8.4,z,0,sx+sz+(z>0?7:8));
      deco(sx*7.1,11,z,2.2,.12,.12,0x6f7b83);
      deco(sx*7.8,10.5,z,.14,1.2,.14,0x6f7b83);
    }
    sign(sx*16,3.65,sz*9.5,sz>0?Math.PI:0,sx+sz+6,false);
    deco(sx*7.4,3.5,sz*19,1.5,.22,9,0x7c363a);
    for(let n=0;n<5;n++)deco(sx*7.4,3.64,sz*(15+n*1.6),1.5,.04,.65,0xcdbb99);
    for(const z of [sz*14,sz*27]){deco(sx*24.4,5.5,z,.8,.9,1.3,0xa5adb1);deco(sx*24.85,5.5,z,.05,.6,.85,0x303b44);}
    deco(sx*24.5,7.4,sz*29,.12,14.8,.12,0x798790);
    addGridLadder(name,sx*11,sz*8.8,sz>0?Math.PI:0,0,4.6,1.25);
    K.poi('shop balcony',sx*11,sz*16,4.6);
  }
  // Central arcade is an actual room; its roof links all four shop balconies.
  K.room(-6,6,-6,6,0,4.2,0x6d5965,{n:[K.door(0,4)],s:[K.door(0,4)],e:[K.door(0,4)],w:[K.door(0,4)]});
  K.slab(-6,6,-6,6,4.6,.4,0x555c64);
  for(const sx of [-1,1]){
    K.slab(sx>0?6:-13,sx>0?13:-6,-1.7,1.7,4.6,.35,0x485663);
    for(const sz of [-1,1]){
      K.slab(sx>0?9:-13,sx>0?13:-9,sz>0?1.5:-10,sz>0?10:-1.5,4.6,.35,0x485663);
      K.box(sx*12.9,4.6,sz*5.7,.14,1,8.3,0x6c7f8a);
    }
    for(const z of [-1.6,1.6])K.box(sx*9.5,4.6,z,7,1,.14,0x71818c);
  }
  for(const sz of [-1,1]){
    sign(0,3.35,sz*6.05,sz>0?0:Math.PI,2,false);
    // Both spawn courts have full-height screens with two flanking exits.
    K.box(0,0,sz*38,17,9,5,0x414b57);
    sign(0,4.5,sz*35.4,sz>0?Math.PI:0,5,false);
    for(const sx of [-1,1]){K.box(sx*16,0,sz*43,4,1.4,2,0x67675f);deco(sx*16,1.52,sz*43,3.4,.24,1.4,0x375c43);}
    for(let x=-20;x<=20;x+=5)deco(x,.018,sz*34,2.8,.02,2,0xc0bba5);
    for(let x=-6;x<=6;x+=3){
      const lantern=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.6,10),new THREE.MeshBasicMaterial({color:0xffa45a}));lantern.position.set(x,5.5,sz*29);G.add(lantern);
      deco(x,6.1,sz*29,.025,.6,.025,0x7a7167);
    }
    deco(0,6.4,sz*29,14,.04,.04,0x615a5c);
  }
  for(const z of [-27,27])deco(0,15,z,80,.05,.05,0x272d33);
  for(const z of [-1.5,1.5])deco(0,18,z,94,.35,.3,0x454e59);
  for(const x of [-26,26]){K.box(x,0,0,.8,17.8,.8,0x4b545e);deco(x,18,0,3,.4,4,0x78808a);}
  for(const [x,z,c] of [[-7,20,0xff684c],[7,-20,0x39cfc9],[-27,-24,0xe770ba],[27,24,0xffbc66]]){
    const light=new THREE.PointLight(c,1.5,19,1.6);light.position.set(x,4,z);G.add(light);
  }
  _thMesh(G,detail,false);_thMesh(G,glow,true);
  MAP_SPAWNS[name]={ally:{x0:-7,x1:7,z0:47,z1:52},enemy:{x0:-7,x1:7,z0:-52,z1:-47}};
  G.userData.identityRefined=true;
  G._skyColor=0x111b2b;
}

_BESPOKE.neon_tokyo=buildNeonTokyoLayout;

MAP_THEMES.sky_arena = Object.assign(_T(0xf3f0e8, 0xe4e0d6, 0xf4f2ec, 0xe4e0d6, 0xe4e0d6, 0xf3f0e8, 0xe2b84a, 0x58c8ff, 0xdcecff, 'industrial', []), { keep: true, customDetail: true });

MAP_THEMES.shipyard = Object.assign(_T(0x8c8f91, 0x7a7e82, 0x8a8d8e, 0x5e6468, 0x6a6f74, 0x8a6a42, 0xe0a82a, 0xc7502d, 0x9fb4c4, 'industrial', []), { keep: true, customDetail: true });

MAP_THEMES.battleground = Object.assign(_T(0x3b3e44, 0x2c2f34, 0x4a4e55, 0x33363b, 0x4a4e55, 0x3b3e44, 0xff2a2a, 0xff3a3a, 0x0e0f13, 'industrial', []), { keep: true, customDetail: true });

const _IRR = { crystals: [], beams: [], ship: null };

// The sounds of a yard at work (the ambience engine's own kind of event: see _AEV)
Object.assign(_AFAR, { crane: 1500, grind: 2600, weld: 3200, rivet: 3600, chain: 3000 });

Object.assign(_AEV, {
  rivet(c, t, o) { const n = 6 + ((Math.random() * 6) | 0); let at = t; for (let k = 0; k < n; k++) { playFilteredNoise(c, at, 0.05, o, 0.75, 'bandpass', 1500, 1.2, 0.001, 1.5); playTone(c, at, 0.04, o, 190, 120, 0.25, 'square'); at += 0.055; } },
  weld(c, t, o) { playFilteredNoise(c, t, 1.4, o, 0.28, 'highpass', 3500, 0.7, 0.05, 1.2); _AEV.crackle(c, t, o); },
  grind(c, t, o) { playFilteredNoise(c, t, 1.6, o, 0.35, 'bandpass', 2600, 2.2, 0.15, 0.6); _aTone(c, t, 1.6, o, 'sawtooth', 780, 1250, 0.12, 0.2, 0.7); },
  crane(c, t, o) { _aTone(c, t, 3.2, o, 'sawtooth', 120, 175, 0.22, 0.8, 0.6); _aTone(c, t, 3.2, o, 'square', 60, 88, 0.12, 0.8, 0.6); _AEV.clank(c, t + 3.3, o); _AEV.thump(c, t + 3.4, o); },
  chain(c, t, o) { for (let k = 0; k < 14; k++) playFilteredNoise(c, t + k * 0.07 + Math.random() * 0.03, 0.04, o, 0.35 * Math.sin(Math.PI * (k + 1) / 15), 'bandpass', 3200 + Math.random() * 1200, 1.5, 0.001, 1.4); },
});

_ap('sky_arena', { ground: 'tile', amp: 0, fog: [90, 380], zen: 0x9fd0ff, sun: [1.0, 0.7, 0xfff0c4], cloud: _CL(16, 0xffffff), fx: ['dustgold', 'glints'], gusty: 0.15,
  snd: { wind: 0.07, windF: 900, ev: [['chime', 7, 16, 0.35], ['bells', 26, 52, 0.28]] } });

_ap('shipyard', { ground: 'concrete', amp: 0.03, mottle: [0.92, 0.92, 0.9], fog: [70, 280], zen: 0x7fa6c8, sun: _SUN, cloud: _CL(9, 0xdfe6ec), fx: ['spray'], gusty: 0.5,
  snd: { waves: 0.3, wind: 0.2, windF: 480, rumble: 0.12, hum: [50, 0.03],
         ev: [['hammer', 2.5, 6, 0.5], ['clank', 3, 8, 0.45], ['rivet', 6, 13, 0.4], ['weld', 7, 15, 0.35], ['grind', 12, 26, 0.3], ['crane', 16, 30, 0.55],
              ['chain', 10, 22, 0.4], ['beep', 9, 20, 0.3], ['horn', 45, 90, 0.5], ['gull', 9, 18, 0.4]] } });

_ap('battleground', { ground: 'concrete', amp: 0, fog: [60, 240], zen: 0x14161c, sun: [0.35, 0.5, 0xc8d0ff], cloud: _CL(0, 0x303640), fx: ['dust'], gusty: 0,
  snd: { crowd: 0.12, hum: [60, 0.04], ev: [['cheer', 18, 40, 0.45], ['applause', 40, 80, 0.3], ['horn', 30, 70, 0.3]] } });

// What the four open-air maps below share: decoration that is only looked at goes into two buffers, plain and lit, and is baked at the end.
function _trimKit(G) {
  const detail = _thBuf(), glow = _thBuf();
  return {
    detail, glow,
    deco: (x0, x1, y0, y1, z0, z1, c, lit = false) => _thBox(lit ? glow : detail, _TH_WORLD, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c),
    light(x, y, z, c, power, reach, fade = 1.6) { const l = new THREE.PointLight(c, power, reach, fade); l.position.set(x, y, z); G.add(l); },
    done(sky) { _thMesh(G, detail, false); _thMesh(G, glow, true); G.userData.identityRefined = true; G._skyColor = sky; },
  };
}
function buildSkyArenaLayout() {
  const name = 'sky_arena', K = _bkBegin(name, 140, 200, 0xf3f0e8), G = MAP_GROUPS[name];
  G.remove(G.children[G.children.length - 1]);                       // the one sheet of ground _bkBegin laid: this floor is a cross
  const C = { marble: 0xffffff, marble2: 0xf2f5fb, cream: 0xffffff, gold: 0xf0c24a, goldD: 0xc9971f, blue: 0x58c8ff, blueD: 0x2f86d6, shade: 0xe4eaf4 };
  const floor = [], { deco, light, done } = _trimKit(G);
  const tile = surfTex('sky-marble', 256, (ctx, s) => {
    ctx.fillStyle = '#f5f2ea'; ctx.fillRect(0, 0, s, s);
    const r = _rng(7);
    ctx.strokeStyle = 'rgba(190,198,218,0.4)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) { ctx.beginPath(); let x = r() * s, y = 0; ctx.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 60; y += s / 6; ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.strokeStyle = '#e2b84a'; ctx.lineWidth = 5; ctx.strokeRect(0, 0, s, s);                          // a gold seam round every tile
    ctx.strokeStyle = 'rgba(88,200,255,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(9, 9, s - 18, s - 18);   // and a thread of blue inside it
  });
  const plane = (x0, x1, z0, z1) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 8, uv.getY(i) * (z1 - z0) / 8);      // one tile every 8 m
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tile }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); G.add(m); floor.push({ x0, x1, z0, z1 });
  };
  const ARMS = [[-16, 16, -96, 96], [-64, 64, -16, 16]];                // the long arm (north-south) and the crossbar (east-west)
  for (const [x0, x1, z0, z1] of ARMS) {
    plane(x0, x1, z0, z1);
    deco(x0, x1, -3, 0, z0, z1, C.shade); deco(x0 + 3, x1 - 3, -9, -3, z0 + 6, z1 - 6, 0xc2cbdc); deco(x0 + 7, x1 - 7, -17, -9, z0 + 14, z1 - 14, 0xaab5ca);   // an island, not a table
  }
  // the outline of the cross, one run at a time: a gold trim, a low marble rail, and a thread of blue light inside it
  const EDGES = [[-16, -16, 16, 96], [16, 16, 16, 96], [-16, -16, -96, -16], [16, 16, -96, -16], [-16, 16, 96, 96], [-16, 16, -96, -96],
                 [16, 64, -16, -16], [-64, -16, -16, -16], [16, 64, 16, 16], [-64, -16, 16, 16], [64, 64, -16, 16], [-64, -64, -16, 16]];
  for (const [x0, x1, z0, z1] of EDGES) {
    if (z0 === z1) { K.wx(x0, x1, z0, 0.4, 0, 1.1, C.cream); deco(x0 - 0.2, x1 + 0.2, 1.1, 1.3, z0 - 0.35, z0 + 0.35, C.gold); deco(x0, x1, 0.03, 0.08, z0 + (z0 > 0 ? -1.4 : 1.4) - 0.15, z0 + (z0 > 0 ? -1.4 : 1.4) + 0.15, C.blue, true); }
    else { K.wz(z0, z1, x0, 0.4, 0, 1.1, C.cream); deco(x0 - 0.35, x0 + 0.35, 1.1, 1.3, z0 - 0.2, z1 + 0.2, C.gold); deco(x0 + (x0 > 0 ? -1.4 : 1.4) - 0.15, x0 + (x0 > 0 ? -1.4 : 1.4) + 0.15, 0.03, 0.08, z0, z1, C.blue, true); }
  }
  deco(-0.5, 0.5, 0.02, 0.06, -96, 96, C.gold); deco(-64, 64, 0.02, 0.06, -0.5, 0.5, C.gold);          // the gold lines down the middle of each arm
  for (const [r0, r1, c, lit] of [[11.4, 12.2, C.gold, false], [12.6, 12.95, C.blue, true]]) {          // two rings round the hub
    const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 56), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; G.add(ring);
  }
  // the hub: a dais with a stair up every side, four gold pillars on it, a crystal over it, and a ring of columns round it
  K.mound(-9, 9, -9, 9, 2.4, C.cream, ['n', 's', 'e', 'w'], 0.4, 1.0, 4);
  deco(-9.3, 9.3, 2.4, 2.43, -9.3, 9.3, C.gold);   // a thin gold plate: trim, not a step
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.box(sx * 7, 2.4, sz * 7, 1.6, 7, 1.6, C.cream); deco(sx * 7 - 1.0, sx * 7 + 1.0, 8.4, 9.0, sz * 7 - 1.0, sz * 7 + 1.0, C.gold); deco(sx * 7 - 0.95, sx * 7 + 0.95, 3.0, 3.5, sz * 7 - 0.95, sz * 7 + 0.95, C.gold); }
  const crystal = (x, y, z, s) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), new THREE.MeshBasicMaterial({ color: C.blue }));
    m.scale.y = 1.7; m.position.set(x, y, z); G.add(m); _IRR.crystals.push(m); return m;
  };
  _IRR.crystals.length = 0;
  crystal(0, 7.2, 0, 1.9);
  for (const [x, z] of [[12.5, 12.5], [-12.5, 12.5], [12.5, -12.5], [-12.5, -12.5], [12.5, 6.5], [-12.5, 6.5], [12.5, -6.5], [-12.5, -6.5], [6.5, 12.5], [-6.5, 12.5], [6.5, -12.5], [-6.5, -12.5]]) {
    K.box(x, 0, z, 1.6, 8, 1.6, C.cream); deco(x - 1.0, x + 1.0, 8.0, 8.6, z - 1.0, z + 1.0, C.gold); deco(x - 0.95, x + 0.95, 0, 0.5, z - 0.95, z + 0.95, C.gold);
  }
  // the gate towers: a room to walk into, a deck on its roof reached by a stair outside, and a spire climbing out of it with a crystal at the top
  const TOWERS = [[-11, 40, 'e', 'S'], [11, 62, 'w', 'N'], [11, -40, 'w', 'N'], [-11, -62, 'e', 'S'],        // along the long arm
                  [30, 11, 'n', 'W'], [50, -11, 's', 'E'], [-30, -11, 's', 'E'], [-50, 11, 'n', 'W']];       // along the crossbar
  for (const [cx, cz, door, stairs] of TOWERS) {
    const x0 = cx - 5, x1 = cx + 5, z0 = cz - 5, z1 = cz + 5, H = 36, d = {};
    d[door] = [K.door(door === 'n' || door === 's' ? cx : cz, 3.2, 3.4)];
    K.room(x0, x1, z0, z1, 0, 4.4, C.cream, d, 0.8);
    K.slab(x0, x1, z0, z1, 4.8, 0.4, C.marble2);                                                   // the roof deck
    K.box(cx, 4.8, cz, 3.6, H - 4.8, 3.6, C.marble);                                               // the spire's core
    deco(x0 - 0.1, x1 + 0.1, 0, 0.5, z0 - 0.1, z1 + 0.1, C.gold); deco(x0 - 0.1, x1 + 0.1, 4.2, 4.8, z0 - 0.1, z1 + 0.1, C.gold);
    for (const y of [9, 16, 23, 30]) deco(cx - 2.1, cx + 2.1, y, y + 0.5, cz - 2.1, cz + 2.1, C.gold);
    for (const y of [10, 18, 26]) for (const [ox, oz, wx, wz] of [[0, 1.82, 1.1, 0.08], [0, -1.82, 1.1, 0.08], [1.82, 0, 0.08, 1.1], [-1.82, 0, 0.08, 1.1]]) deco(cx + ox - wx / 2, cx + ox + wx / 2, y, y + 2.6, cz + oz - wz / 2, cz + oz + wz / 2, C.blue, true);
    deco(cx - 2.4, cx + 2.4, H, H + 0.9, cz - 2.4, cz + 2.4, C.gold); crystal(cx, H + 3.6, cz, 1.3);
    // a rail round the deck, open where the stair arrives
    const alongZ = stairs === 'S' || stairs === 'N', lat = -Math.sign(alongZ ? cx : cz) * 2;       // the stair sits 2 m off the tower's middle, towards the middle of the arm
    const gap = [{ at: (alongZ ? cx : cz) + lat, w: 3.4, sill: 0, top: 9 }];
    if (stairs !== 'S') K.wx(x0, x1, z1 - 0.2, 0.3, 4.8, 1.1, C.cream); else K.wx(x0, x1, z1 - 0.2, 0.3, 4.8, 1.1, C.cream, gap);
    if (stairs !== 'N') K.wx(x0, x1, z0 + 0.2, 0.3, 4.8, 1.1, C.cream); else K.wx(x0, x1, z0 + 0.2, 0.3, 4.8, 1.1, C.cream, gap);
    if (stairs !== 'E') K.wz(z0, z1, x1 - 0.2, 0.3, 4.8, 1.1, C.cream); else K.wz(z0, z1, x1 - 0.2, 0.3, 4.8, 1.1, C.cream, gap);
    if (stairs !== 'W') K.wz(z0, z1, x0 + 0.2, 0.3, 4.8, 1.1, C.cream); else K.wz(z0, z1, x0 + 0.2, 0.3, 4.8, 1.1, C.cream, gap);
    const n = 10, depth = 0.8, run = (n - 0.5) * depth;
    if (stairs === 'S') K.stairs(cx + lat, z1 + run, 'N', 4.8, 3, C.cream, 0, depth, 0.48);
    else if (stairs === 'N') K.stairs(cx + lat, z0 - run, 'S', 4.8, 3, C.cream, 0, depth, 0.48);
    else if (stairs === 'E') K.stairs(x1 + run, cz + lat, 'W', 4.8, 3, C.cream, 0, depth, 0.48);
    else K.stairs(x0 - run, cz + lat, 'E', 4.8, 3, C.cream, 0, depth, 0.48);
    K.poi('tower deck', cx + 3.4, cz, 4.8);
  }
  // columns down the arms, cloud benches to shoot over, and a screen in front of each spawn
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (const z of [22, 31, 52, 71, 80]) { const x = sx * 12.5, zz = sz * z; K.box(x, 0, zz, 1.6, 7, 1.6, C.cream); deco(x - 1.0, x + 1.0, 7.0, 7.5, zz - 1.0, zz + 1.0, C.gold); }
    for (const x of [22, 40, 58]) { const xx = sx * x, z = sz * 12.5; K.box(xx, 0, z, 1.6, 7, 1.6, C.cream); deco(xx - 1.0, xx + 1.0, 7.0, 7.5, z - 1.0, z + 1.0, C.gold); }
  }
  for (const [x, z] of [[0, 28], [5, 50], [-6, 70], [0, -28], [-5, -50], [6, -70], [28, 0], [52, 0], [-28, 0], [-52, 0]]) {
    const wide = Math.abs(z) > Math.abs(x) ? [5.5, 1.4] : [1.4, 5.5];
    K.box(x, 0, z, wide[0], 1.2, wide[1], C.marble2); deco(x - wide[0] / 2 - 0.1, x + wide[0] / 2 + 0.1, 1.2, 1.25, z - wide[1] / 2 - 0.1, z + wide[1] / 2 + 0.1, C.gold);
  }
  for (const sz of [-1, 1]) {
    K.box(0, 0, sz * 76, 20, 9, 2, C.cream); deco(-10.5, 10.5, 9, 9.6, sz * 76 - 1.3, sz * 76 + 1.3, C.gold);
    for (const f of [-1.03, 1.03]) deco(-8, 8, 4, 4.5, sz * 76 + f - 0.04, sz * 76 + f + 0.04, C.blue, true);
    for (const sx of [-1, 1]) K.box(sx * 13, 0, sz * 84, 1.4, 5, 1.4, C.marble2);                  // two pillars to mark the way out of the spawn
  }
  // light: cool blue round the hub, warm gold at the ends
  for (const [x, y, z, c, i, r] of [[8, 5, 8, 0x66ccff, 1.4, 22], [-8, 5, -8, 0x66ccff, 1.4, 22], [8, 5, -8, 0x66ccff, 1.4, 22], [-8, 5, 8, 0x66ccff, 1.4, 22], [0, 7, 88, 0xffd27a, 1.3, 26], [0, 7, -88, 0xffd27a, 1.3, 26]]) light(x, y, z, c, i, r);
  K.spawn({ x0: -9, x1: 9, z0: 86, z1: 94 }, { x0: -9, x1: 9, z0: -94, z1: -86 });
  K.poi('hub dais', 0, 0, 2.4);
  MAP_BOT_BOUNDS[name] = { halfX: 64, halfZ: 96 };
  MAP_VOID[name] = { halfX: 70, halfZ: 100, rects: floor, killY: -36, far: 140 };
  done(0xdcecff);
}

_BESPOKE.sky_arena = buildSkyArenaLayout;

_SCN.sky_arena = (K) => {
  // the sea of cloud below (three layers, each a little further down and a little warmer), the sun, beams of light, and spires far off
  for (const [y, c, a] of [[-24, 0xffffff, 0.94], [-46, 0xffe9bb, 0.78], [-86, 0xbcd6ff, 0.92]]) K.mesh(new THREE.PlaneGeometry(2600, 2600), K.veil(c, a), 0, y, 0).rotation.x = -Math.PI / 2;
  K.around(26, 40, (x, z, a, i) => {
    const g = new THREE.Group(); g.position.set(x, -34 + K.rnd() * 30, z);
    for (let k = 0; k < 5; k++) { const r = 14 + K.rnd() * 20; K.mesh(new THREE.IcosahedronGeometry(r, 0), K.glow(k % 2 ? 0xffffff : 0xf1f6ff), (k - 2) * 14 + K.rnd() * 8, K.rnd() * 6, (K.rnd() - 0.5) * 20, g).scale.y = 0.55; }
    K.group.add(g);
  });
  K.around(16, 52, (x, z, a, i) => {                                   // spires of white and gold standing in the clouds
    const h = 70 + K.rnd() * 90, w = 8 + K.rnd() * 6, g = new THREE.Group(); g.position.set(x, -40, z);
    K.mesh(new THREE.BoxGeometry(w, h, w), K.glow(0xf4f6fb), 0, h / 2, 0, g);
    for (let k = 1; k < 6; k++) K.mesh(new THREE.BoxGeometry(w + 0.8, 1.4, w + 0.8), K.glow(0xf0c24a), 0, k * h / 6, 0, g);
    K.mesh(new THREE.ConeGeometry(w * 0.7, w * 1.6, 4), K.glow(0xf0c24a), 0, h + w * 0.8, 0, g).rotation.y = Math.PI / 4;
    K.mesh(new THREE.OctahedronGeometry(w * 0.28, 0), K.glow(0x58c8ff), 0, h + w * 1.9, 0, g);
    for (let k = 0; k < 4; k++) { const wn = K.mesh(new THREE.BoxGeometry(w * 0.2, 5, w + 0.2), K.glow(0x7fd4ff), 0, 12 + k * (h - 24) / 4, 0, g); wn.scale.z = 0.98; }
    K.group.add(g);
  });
  const sun = K.mesh(new THREE.CylinderGeometry(34, 34, 2, 28), K.glow(0xfff4c8), -170, 210, -330); sun.rotation.x = Math.PI / 2;
  K.mesh(new THREE.CylinderGeometry(70, 70, 1, 28), K.veil(0xfff0b0, 0.22), -170, 210, -332).rotation.x = Math.PI / 2;
  const beams = [];
  for (const [x, z] of [[-110, -70], [120, 40], [-60, 150], [90, -150], [0, -190], [170, 160]]) {
    const b = K.mesh(new THREE.CylinderGeometry(5, 14, 340, 18, 1, true), K.veil(0xfff0b0, 0.16), x, 100, z); beams.push(b);
  }
  K.anim((dt, t) => {
    for (const c of _IRR.crystals) { c.rotation.y += dt * 0.7; c.position.y += Math.sin(t * 1.4 + c.position.x) * dt * 0.12; }
    beams.forEach((b, i) => { b.material.opacity = 0.11 + 0.07 * Math.sin(t * 0.5 + i * 1.7); });
  });
};

function buildShipyardLayout() {
  const name = 'shipyard', K = _bkBegin(name, 180, 212, 0x8c8f91), G = MAP_GROUPS[name];
  G.remove(G.children[G.children.length - 1]);
  const rnd = _thRng(name + ':layout');
  const C = { conc: 0x8c8f91, conc2: 0x7a7e82, wet: 0x565c61, steel: 0x4a5560, dark: 0x2a2f35, yellow: 0xe0a82a, hull: 0x3a4650, red: 0x8a2a22, white: 0xe2e0d6, rust: 0x8a5a3a, rail: 0xb8c0c4 };
  const BOX = [0xb5382a, 0x2a5a9a, 0x3a7a4a, 0xd8a02a, 0x7a7e84, 0xd8d2c0, 0x2a8a8a, 0xc8602a, 0x6a3a7a];
  const floor = [], { deco, done } = _trimKit(G);
  const slabTex = surfTex('shipyard-concrete', 256, (ctx, s) => {
    ctx.fillStyle = '#6f7275'; ctx.fillRect(0, 0, s, s);
    const r = _rng(11);
    for (let i = 0; i < 700; i++) { const v = 88 + (r() * 36) | 0; ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 4) + ',0.35)'; ctx.fillRect(r() * s, r() * s, 2 + r() * 3, 2 + r() * 3); }
    ctx.strokeStyle = 'rgba(40,44,48,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, s, s);                  // the joints between the slabs
    ctx.strokeStyle = 'rgba(40,44,48,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s); ctx.stroke();
  });
  const plane = (x0, x1, z0, z1) => {
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 10, uv.getY(i) * (z1 - z0) / 10);
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: slabTex, color: 0x9a9da1 }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); G.add(m); floor.push({ x0, x1, z0, z1 });
  };
  const YARDS = [[-84, 30, -100, -24], [-30, 84, 24, 100], [-30, 30, -24, 24]];            // north yard, south yard, and the causeway between them
  for (const [x0, x1, z0, z1] of YARDS) { plane(x0, x1, z0, z1); deco(x0, x1, -1.6, -0.02, z0, z1, C.wet); }   // the quay face runs down to the water
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshPhongMaterial({ color: 0x1f6a94, shininess: 70, specular: 0x7fb0d0 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -1.6; sea.userData.keepOutside = true; G.add(sea);
  // everything below is made for the south half (z > 0) and then turned through 180 degrees for the north: x, z -> -x, -z
  const half = (s) => {
    const X = (x) => s * x, Z = (z) => s * z;
    const bx = (x, y0, z, w, h, d, c, rot = 0) => K.box(X(x), y0, Z(z), w, h, d, c, rot);
    const dc = (x0, x1, y0, y1, z0, z1, c, lit = false) => { const a = [X(x0), X(x1)].sort((p, q) => p - q), b = [Z(z0), Z(z1)].sort((p, q) => p - q); deco(a[0], a[1], y0, y1, b[0], b[1], c, lit); };
    // a container: hollow ones have a door end that is open; open = +1 (the +x end) or -1; they turn with the half
    const container = (cx, cz, hollow, open, color, y0 = 0) => {
      const L = 12, W = 2.6, H = 2.6, t = 0.28;
      if (!hollow) { bx(cx, y0, cz, L, H, W, color); return; }
      bx(cx, y0, cz - W / 2 + t / 2, L, H, t, color); bx(cx, y0, cz + W / 2 - t / 2, L, H, t, color);
      bx(cx, y0 + H - t, cz, L, t, W, color); bx(cx - open * (L / 2 - t / 2), y0, cz, t, H, W - 2 * t, color);
      dc(cx - L / 2 + 0.2, cx + L / 2 - 0.2, y0 + H - 0.02, y0 + H + 0.04, cz - 0.1, cz + 0.1, C.dark);
    };
    const ladder = (x, z, nz, y1) => addGridLadder(name, X(x), Z(z), s * nz > 0 ? 0 : Math.PI, 0, y1, 1.15);   // a ladder on a face looking along z
    const wx = (x0, x1, z, t, y0, h, c, open) => { const a = [X(x0), X(x1)].sort((p, q) => p - q); return K.wx(a[0], a[1], Z(z), t, y0, h, c, (open || []).map(o => ({ ...o, at: X(o.at) }))); };
    const wz = (z0, z1, x, t, y0, h, c, open) => { const a = [Z(z0), Z(z1)].sort((p, q) => p - q); return K.wz(a[0], a[1], X(x), t, y0, h, c, (open || []).map(o => ({ ...o, at: Z(o.at) }))); };
    // ── the home yard (south, z > 24): the way in from the causeway, two fields of containers with a lane between, a warehouse, the spawn
    // the fields are cells of containers in rows, the same in both halves: made once, placed twice
    for (const f of FIELDS) for (const c of f) {
      container(c.x, c.z, c.hollow, c.open, c.color);
      if (c.two) {
        bx(c.x, 2.6, c.z, 12, 2.6, 2.6, c.color2);
        ladder(c.x + (c.lx || 3.5), c.z + 1.4, 1, 5.2);
      }
    }
    // the warehouse in the corner: doors north and east, shelves inside, a roof you can see over
    {
      const wx0 = -26, wx1 = -2, wz0 = 76, wz1 = 96;
      const xs = [X(wx0), X(wx1)].sort((p, q) => p - q), zs = [Z(wz0), Z(wz1)].sort((p, q) => p - q), d = {};
      const nSide = s > 0 ? 'n' : 's', eSide = s > 0 ? 'e' : 'w';
      d[nSide] = [K.door(X(-14), 5, 5)]; d[eSide] = [K.door(Z(86), 5, 5)];
      K.room(xs[0], xs[1], zs[0], zs[1], 0, 7, C.conc2, d, 0.9);
      K.slab(xs[0], xs[1], zs[0], zs[1], 7.4, 0.4, C.steel);
      for (const z of [80, 86, 92]) for (const x of [-22, -16, -8]) bx(x, 0, z, 2.2, 2.4, 1.6, C.rust);
      dc(wx0 + 0.2, wx1 - 0.2, 7.4, 7.7, wz0 + 0.2, wz0 + 0.6, C.yellow);
      K.poi('warehouse', X(-14), Z(86), 0);
    }
    // the spawn: a pocket in the corner with a screen across it, hazard stripes on the screen
    bx(52, 0, 82, 44, 8, 2, C.steel);
    for (let x = 31; x <= 73; x += 3) { dc(x, x + 1.5, 0, 8, 80.96, 81.0, C.yellow); dc(x, x + 1.5, 0, 8, 83.0, 83.04, C.yellow); }
    for (const x of [33, 75]) bx(x, 0, 90, 1.2, 3.4, 1.2, C.dark);                      // posts either side of the pocket, clear of the spawn
    // a pair of cranes' worth of crates against the east end, and some barrels by the warehouse
    for (const [x, z] of [[78, 60], [80, 48]]) { bx(x, 0, z, 3, 1.4, 3, C.rust); }
    for (const [x, z] of [[-20, 74], [-1, 72], [26, 78]]) addExplosiveBarrel(name, X(x), Z(z), 0xcc4422);
    // the ship moored in this half's inlet (south: x < -30): a hull with the bow stepped in, a house at the stern, cargo, rails, two stairs from the quay
    const hx0 = -52, hx1 = -30;
    bx(-41, -1.6, 66, 22, 4.8, 54, C.hull); bx(-41, 2.4, 66, 22.4, 0.8, 54.4, C.red);
    bx(-41, -1.6, 94.5, 18, 4.8, 5, C.hull); bx(-41, -1.6, 98.5, 10, 4.8, 3, C.hull);                 // the stern steps in
    bx(-41, -1.6, 37.5, 18, 4.8, 5, C.hull); bx(-41, -1.6, 34, 10, 4.8, 3, C.hull);                   // ...and so does the bow
    dc(-51.7, -30.3, 3.2, 3.24, 38, 98, 0x66737f); dc(-51.7, -50.6, 3.24, 3.27, 38, 98, C.yellow); dc(-31.4, -30.3, 3.24, 3.27, 38, 98, C.yellow);   // a lighter deck, a yellow line along each edge
    bx(-41, 3.2, 90, 14, 7, 8, C.white); bx(-41, 10.2, 90, 12, 0.5, 7, C.steel); dc(-47, -35, 6, 8, 85.9, 86.0, 0x6fd0ff, true);
    for (const [x, z, n] of [[-34.5, 52, 1], [-34.5, 64, 2], [-47, 56, 2], [-47, 70, 1]]) for (let i = 0; i < n; i++) bx(x, 3.2 + i * 2.6, z, 2.6, 2.6, 12, BOX[(Math.floor(Math.abs(x + z)) + i) % BOX.length]);
    wz(36, 100, hx1 - 0.15, 0.3, 3.2, 1.1, C.rail, [{ at: 46, w: 4, sill: 0, top: 9 }, { at: 68, w: 4, sill: 0, top: 9 }]);   // the rail on the quay side, open where a stair arrives
    wz(36, 100, hx0 + 0.15, 0.3, 3.2, 1.1, C.rail);                                                                              // and on the open-water side
    for (const z of [46, 68]) { K.stairs(X(-22.5), Z(z), s > 0 ? 'W' : 'E', 3.2, 3, C.steel, 0, 1.0, 0.4); K.poi('ship deck', X(-38), Z(z), 3.2); }
  };
  // fields of containers: made once with this map's own random numbers, placed in both halves
  const FIELDS = [];
  for (const [x0, x1, z0, z1] of [[-18, 22, 40, 68], [36, 80, 34, 74]]) {
    const cells = []; let ri = 0;
    for (let z = z0 + 1.3; z <= z1 - 1.3; z += 4.0, ri++) {
      if (ri % 3 === 2) continue;                                                                    // a wider aisle across the field every third row
      for (let x = x0 + 6; x <= x1 - 6 + 0.01; x += 14) {
        const r = rnd(); if (r < 0.10) continue;
        cells.push({ x, z, hollow: r < 0.56, open: rnd() < 0.5 ? 1 : -1, two: r > 0.80, color: BOX[Math.floor(rnd() * BOX.length)], color2: BOX[Math.floor(rnd() * BOX.length)], lx: rnd() < 0.5 ? 3.5 : -3.5 });
      }
    }
    FIELDS.push(cells);
  }
  half(1); half(-1);
  // the edge of the water: a rail along every run of quay (not where a ship lies against it), bollards between, a yellow line behind
  const QUAY = [[-84, 30, -100, -100], [30, 30, -32.5, -24], [30, 30, -24, 24], [30, 84, 24, 24], [84, 84, 24, 100], [-30, 84, 100, 100], [-30, -30, 24, 32.5], [-30, -30, -24, 24], [-84, -30, -24, -24], [-84, -84, -100, -24]];
  for (const [x0, x1, z0, z1] of QUAY) {
    if (z0 === z1) {
      const zi = z0 + (z0 > 0 ? -0.2 : 0.2), zl = z0 + (z0 > 0 ? -1.3 : 1.0), zb = z0 + (z0 > 0 ? -1.6 : 1.6);
      K.wx(x0, x1, zi, 0.3, 0, 1.1, C.rail); deco(x0, x1, 0.02, 0.05, zl, zl + 0.3, C.yellow);
      for (let x = x0 + 8; x < x1; x += 14) K.box(x, 0, zb, 0.7, 0.8, 0.7, C.dark);
    } else {
      const xi = x0 + (x0 > 0 ? -0.2 : 0.2), xl = x0 + (x0 > 0 ? -1.3 : 1.0), xb = x0 + (x0 > 0 ? -1.6 : 1.6);
      K.wz(z0, z1, xi, 0.3, 0, 1.1, C.rail); deco(xl, xl + 0.3, 0.02, 0.05, z0, z1, C.yellow);
      for (let z = z0 + 8; z < z1; z += 14) K.box(xb, 0, z, 0.7, 0.8, 0.7, C.dark);
    }
  }
  // the tower crane at the middle of the causeway: a plinth, a mast, a jib that turns and a hook that carries a container (all moving parts are for the eye: nothing of them is solid)
  for (let z = -22; z < 22; z += 4) for (const x of [-14, 0, 14]) deco(x - 0.12, x + 0.12, 0.02, 0.05, z, z + 2, C.white);        // a dashed lane line down the causeway
  for (let i = 0; i < 12; i++) { const a = i * 0.6 - 3.6; deco(-5.4, 5.4, 0.03, 0.06, a - 0.15, a + 0.15, i % 2 ? C.dark : C.yellow); }
  K.box(0, 0, 0, 9, 1.2, 9, C.conc2); K.box(0, 1.2, 0, 4.4, 33, 4.4, C.yellow);
  for (const y of [6, 12, 18, 24, 30]) deco(-2.6, 2.6, y, y + 0.5, -2.6, 2.6, C.dark);
  deco(-3.2, 3.2, 34.2, 38.4, -3.2, 3.2, C.yellow);                                                // the cab
  deco(-3.25, 3.25, 35.2, 37.4, 2.0, 3.3, 0x6fd0ff, true);
  const jib = new THREE.Group(); jib.position.set(0, 35, 0); G.add(jib);
  const part = (w, h, d, x, y, z, c, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); (parent || jib).add(m); return m; };
  part(48, 1.4, 1.8, 10, 3.6, 0, C.yellow); part(48, 0.5, 0.5, 10, 5.4, 0, C.dark); part(7, 3, 3.4, -12, 3.2, 0, C.steel); part(2.2, 2.2, 2.2, -15.5, 3.2, 0, C.red);
  const trolley = part(2.6, 1.0, 2.2, 14, 2.6, 0, C.dark), cable = part(0.14, 1, 0.14, 14, 2, 0, C.dark), block = part(1.6, 1.2, 1.6, 14, 0, 0, C.red);
  const load = part(12, 2.6, 2.6, 14, -2, 0, 0xb5382a);
  _IRR.ship = { jib, trolley, cable, block, load };
  K.poi('crane plinth', 6, 0, 0);
  K.spawn({ x0: 38, x1: 70, z0: 88, z1: 96 }, { x0: -70, x1: -38, z0: -96, z1: -88 });
  MAP_BOT_BOUNDS[name] = { halfX: 84, halfZ: 100 };
  MAP_VOID[name] = { halfX: 90, halfZ: 106, rects: floor, killY: -8, far: 120 };
  done(0x9fb4c4);
}

_BESPOKE.shipyard = buildShipyardLayout;

_SCN.shipyard = (K) => {
  // the sea runs on to the horizon; far off, cranes along a distant quay and a ship's hull on the slip; one working crane's jib turns beyond the yard
  K.around(8, 90, (x, z, a, i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a;
    K.mesh(new THREE.BoxGeometry(5, 46, 5), K.flat(0xe0a82a), 0, 23, 0, g); K.mesh(new THREE.BoxGeometry(70, 3, 3), K.flat(0xe0a82a), 18, 48, 0, g);
    K.mesh(new THREE.BoxGeometry(10, 5, 6), K.flat(0x4a5560), -22, 48, 0, g); K.group.add(g);
  });
  K.around(8, 70, (x, z, a, i) => { const L = 90 + K.rnd() * 60; K.mesh(new THREE.BoxGeometry(L, 14, 22), K.flat(i % 2 ? 0x2a3139 : 0x8a2a22), x, 2, z).rotation.y = a; });
  K.anim((dt, t) => {
    const S = _IRR.ship; if (!S) return;
    S.jib.rotation.y = 1.05 * Math.sin(t * 0.09) + 0.45 * Math.sin(t * 0.031 + 1.3);              // the jib swings slowly about the mast
    const tx = 14 + 10 * Math.sin(t * 0.16 + 1.0), len = 16.5 + 4.5 * Math.sin(t * 0.21);          // the trolley runs along the jib, the hook goes up and down
    S.trolley.position.x = tx; S.cable.scale.y = len; S.cable.position.set(tx, 2.1 - len / 2, 0);
    S.block.position.set(tx, 2.1 - len - 0.4, 0); S.load.position.set(tx, 2.1 - len - 2.4, 0);
    S.load.rotation.y = 0.12 * Math.sin(t * 0.7);                                                  // and the load turns a little on its cable
  });
};

// The league's badge and the screens it sits on. A pro arena has an identity, not a word: OUTBLAST, the WORLD FINAL, a crest
// (an eight-sided badge, two crossed swords, a star), and a scoreboard hung over the stage that is live: the kills of each team and the clock.
function _bgCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy?.() || 1);
  if ('colorSpace' in t && THREE.SRGBColorSpace !== undefined) t.colorSpace = THREE.SRGBColorSpace;
  else if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
  return { tex: t, canvas: c, g, w, h, draw };
}

function _bgPoly(g, cx, cy, r, n, rot = Math.PI / 8) { g.beginPath(); for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }

function _bgCrest(g, cx, cy, R) {
  g.save();
  g.fillStyle = '#ff2a2a'; _bgPoly(g, cx, cy, R, 8); g.fill();                                           // the red rim
  g.fillStyle = '#e8eaee'; _bgPoly(g, cx, cy, R * 0.93, 8); g.fill();                                    // a white keyline
  const grad = g.createLinearGradient(cx, cy - R, cx, cy + R); grad.addColorStop(0, '#2a2d34'); grad.addColorStop(1, '#0b0c10');
  g.fillStyle = grad; _bgPoly(g, cx, cy, R * 0.88, 8); g.fill();                                          // the dark field
  g.strokeStyle = 'rgba(255,42,42,0.55)'; g.lineWidth = R * 0.025; _bgPoly(g, cx, cy, R * 0.78, 8); g.stroke();
  for (const sg of [-1, 1]) {                                                                             // two crossed swords
    g.save(); g.translate(cx, cy + R * 0.02); g.rotate(sg * 0.74);
    g.fillStyle = '#f4f6fa'; g.beginPath(); g.moveTo(0, -R * 0.7); g.lineTo(R * 0.075, -R * 0.55); g.lineTo(R * 0.075, R * 0.34); g.lineTo(-R * 0.075, R * 0.34); g.lineTo(-R * 0.075, -R * 0.55); g.closePath(); g.fill();
    g.fillStyle = '#b7bcc6'; g.fillRect(-R * 0.012, -R * 0.62, R * 0.024, R * 0.94);                      // the fuller down the blade
    g.fillStyle = '#9aa0ab'; g.fillRect(-R * 0.23, R * 0.34, R * 0.46, R * 0.075);                         // the guard
    g.fillStyle = '#8a8f99'; g.fillRect(-R * 0.04, R * 0.415, R * 0.08, R * 0.19);                         // the grip
    g.fillStyle = '#e8eaee'; g.beginPath(); g.arc(0, R * 0.65, R * 0.065, 0, 6.3); g.fill();               // the pommel
    g.restore();
  }
  g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(cx, cy, R * 0.3, 0, 6.3); g.fill();                       // the star on a red disc where they cross
  g.strokeStyle = '#e8eaee'; g.lineWidth = R * 0.035; g.stroke();
  g.fillStyle = '#ffffff'; g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * 0.115 : R * 0.25; g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  g.closePath(); g.fill();
  g.restore();
}

const _BG_FONT = '"Arial Black", Impact, "Helvetica Neue", sans-serif';

// the live scoreboard: OUTBLAST and the crest along the top, HOME and AWAY kills either side, the clock under the crest
function _bgDrawBoard(g, w, h, st) {
  const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#1b0c10'); grad.addColorStop(0.5, '#0d0e13'); grad.addColorStop(1, '#08090c');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,42,42,0.16)';                                                                   // slashes of light behind the numbers
  for (const [x, wd] of [[40, 70], [150, 26], [w - 110, 70], [w - 176, 26]]) { g.beginPath(); g.moveTo(x, h * 0.2); g.lineTo(x + wd, h * 0.2); g.lineTo(x + wd - 90, h * 0.84); g.lineTo(x - 90, h * 0.84); g.closePath(); g.fill(); }
  g.fillStyle = '#e8eaee'; g.font = '900 38px ' + _BG_FONT; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('OUTBLAST', 28, 38);
  g.textAlign = 'right'; g.fillStyle = '#ff2a2a'; g.fillText('WORLD FINAL', w - 28, 38);
  g.fillStyle = '#ffffff'; g.fillRect(0, 74, w, 3);
  _bgCrest(g, w / 2, 214, 74);
  g.textAlign = 'center';
  g.fillStyle = '#e8eaee'; g.font = '900 34px ' + _BG_FONT; g.fillText('HOME', w * 0.245, 128); g.fillStyle = '#ff5a5a'; g.fillText('AWAY', w * 0.755, 128);
  g.fillStyle = '#ffffff'; g.font = '900 196px ' + _BG_FONT; g.fillText(String(st.home), w * 0.245, 258); g.fillText(String(st.away), w * 0.755, 258);
  g.fillStyle = '#ffd24a'; g.font = 'bold 60px monospace'; g.fillText(st.clock, w / 2, 340);
  g.fillStyle = st.live ? '#ff2a2a' : '#7a7f87'; g.fillRect(0, h - 74, w, 74);
  g.fillStyle = '#ffffff'; g.font = '900 34px ' + _BG_FONT; g.fillText(st.ticker, w / 2, h - 36);
}

// the hero screen over each tunnel: the crest and the final
function _bgDrawHero(g, w, h) {
  const grad = g.createLinearGradient(0, 0, w, h); grad.addColorStop(0, '#220b0f'); grad.addColorStop(0.55, '#0c0d11'); grad.addColorStop(1, '#14161c');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,42,42,0.22)';
  for (let i = 0; i < 7; i++) { const x = w * 0.38 + i * 150; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 48, 0); g.lineTo(x - 130, h); g.lineTo(x - 178, h); g.closePath(); g.fill(); }
  _bgCrest(g, h * 0.52, h * 0.5, h * 0.4);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = '#ff2a2a'; g.font = '900 54px ' + _BG_FONT; g.fillText('OUTBLAST', h * 1.02, h * 0.2);
  g.fillStyle = '#ffffff'; g.font = '900 168px ' + _BG_FONT; g.fillText('WORLD', h * 1.0, h * 0.47); g.fillText('FINAL', h * 1.0, h * 0.77);
  g.fillStyle = '#ff2a2a'; g.fillRect(0, h - 22, w, 22); g.fillRect(0, 0, w, 10);
}

function buildBattlegroundLayout() {
  const name = 'battleground', K = _bkBegin(name, 140, 190, 0x5a5f68), G = MAP_GROUPS[name];
  const C = { floor: 0x3b3e44, wall: 0x4a4e55, dark: 0x2a2d32, grey: 0x7a7f87, white: 0xe8eaee, red: 0xff2a2a, redD: 0x8a1a1a };
  const { deco, light, done } = _trimKit(G);
  K.perim(16, C.wall, 0.8);
  // markings: white lines, a centre circle, red light let into the floor
  deco(-52, 52, 0.02, 0.05, -0.25, 0.25, C.white); deco(-52, 52, 0.02, 0.05, 59.8, 60.2, C.white); deco(-52, 52, 0.02, 0.05, -60.2, -59.8, C.white);
  deco(-52.2, -51.8, 0.02, 0.05, -80, 80, C.white); deco(51.8, 52.2, 0.02, 0.05, -80, 80, C.white);
  for (const x of [-20, 20]) deco(x - 0.12, x + 0.12, 0.03, 0.07, -80, 80, C.red, true);
  for (const z of [-1.2, 1.2]) deco(-52, 52, 0.03, 0.07, z - 0.08, z + 0.08, C.red, true);
  for (const [r0, r1, c, lit] of [[19.6, 20.2, C.white, false], [21.2, 21.5, C.red, true]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; G.add(ring);
  }
  // the stands on the long sides: a solid skirt you cannot climb, rows of seats above it (for the eye), a strip of red light at the foot of every row
  for (const sx of [-1, 1]) {
    K.box(sx * 61.6, 0, 0, 15.2, 5.2, 130, 0x33363b);
    for (let i = 0; i < 6; i++) {
      const x0 = sx > 0 ? 54 + i * 2.4 : -69.2, x1 = sx > 0 ? 69.2 : -54 - i * 2.4, y0 = 5.2 + i * 1.2;
      deco(x0, x1, y0, y0 + 1.2, -65, 65, i % 2 ? 0x3c4047 : 0x555a62);
      const fx = sx > 0 ? x0 : x1;
      deco(fx - (sx > 0 ? 0.05 : 0.1), fx + (sx > 0 ? 0.1 : 0.05), y0 + 0.1, y0 + 0.3, -65, 65, C.red, true);
    }
    for (let z = -64; z < 64; z += 4) deco(sx * 53.85 - 0.15, sx * 53.85 + 0.15, 0.3, 1.4, z, z + 2, z % 8 === 0 ? C.red : C.white, true);   // the LED boards along the foot of the stands
    deco(sx * 54 - 0.4, sx * 54 + 0.4, 5.2, 6.4, -65, 65, 0xdfe3ea);                                                                          // a white barrier along the first row
  }
  // the centre stage: a stair up each side, four pylons with red light, a ring of light overhead and the board hung over it
  K.mound(-13, 13, -13, 13, 3.0, 0xc4c9d1, ['n', 's', 'e', 'w'], 0.4, 1.0, 5);
  deco(-13.2, 13.2, 3.0, 3.1, -13.2, -12.8, C.red, true); deco(-13.2, 13.2, 3.0, 3.1, 12.8, 13.2, C.red, true); deco(-13.2, -12.8, 3.0, 3.1, -13, 13, C.red, true); deco(12.8, 13.2, 3.0, 3.1, -13, 13, C.red, true);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.box(sx * 11, 3.0, sz * 11, 2, 9, 2, 0xe2e5ea); for (const y of [5, 8]) deco(sx * 11 - 1.05, sx * 11 + 1.05, y, y + 0.3, sz * 11 - 1.05, sz * 11 + 1.05, C.red, true); }
  const ringLight = new THREE.Mesh(new THREE.TorusGeometry(10, 0.35, 8, 56), new THREE.MeshBasicMaterial({ color: C.red })); ringLight.rotation.x = Math.PI / 2; ringLight.position.y = 14; G.add(ringLight);
  // the scoreboard hung over the stage: one live screen on all four faces (updated about once a second from the match), a bezel of red light round it
  const boardLive = _bgCanvas(1024, 512, (g, w, h) => _bgDrawBoard(g, w, h, { home: 0, away: 0, clock: '--:--', live: false, ticker: 'WORLD FINAL  ·  GET READY' }));
  const hero = _bgCanvas(1024, 512, _bgDrawHero);
  const bm = new THREE.MeshBasicMaterial({ map: boardLive.tex }), dm = new THREE.MeshBasicMaterial({ color: 0x15171b });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), [bm, bm, dm, dm, bm, bm]); cube.position.set(0, 19, 0); G.add(cube);
  for (const y of [15.9, 22.1]) for (const [w, d] of [[12.3, 0.16], [0.16, 12.3]]) for (const sg of [-1, 1]) deco(-w / 2 + (w < 1 ? sg * 6.1 : 0), w / 2 + (w < 1 ? sg * 6.1 : 0), y - 0.08, y + 0.08, -d / 2 + (d < 1 ? sg * 6.1 : 0), d / 2 + (d < 1 ? sg * 6.1 : 0), C.red, true);
  deco(-3.6, 3.6, 14.9, 15.9, -3.6, 3.6, 0x15171b);                                                       // the under-skirt with the cameras and speakers in it
  const boardRef = { canvas: boardLive, last: '' };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) deco(sx * 5.9 - 0.05, sx * 5.9 + 0.05, 20, 30, sz * 5.9 - 0.05, sz * 5.9 + 0.05, 0x20242a);
  // the roof's trusses, high up, with red spots (light for the eye; nothing here is solid)
  for (const z of [-60, -30, 0, 30, 60]) { deco(-68, 68, 17.6, 18.2, z - 0.3, z + 0.3, 0x2c3037); for (let x = -60; x <= 60; x += 12) deco(x - 0.6, x + 0.6, 17.0, 17.6, z - 0.6, z + 0.6, C.red, true); }
  for (const x of [-40, 0, 40]) deco(x - 0.3, x + 0.3, 17.6, 18.2, -90, 90, 0x2c3037);
  // a bunker in every quarter (a block with a stair up and a rail round its top), pillars to stand behind, low barriers to shoot over
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = sx * 34 - 7, x1 = sx * 34 + 7, z0 = sz * 42 - 5, z1 = sz * 42 + 5;
    K.mound(x0, x1, z0, z1, 4.6, 0x7a808a, [sz > 0 ? 'n' : 's'], 0.4, 1.0, 4);
    K.wx(x0, x1, z0 + 0.2, 0.3, 4.6, 1.1, C.white, sz > 0 ? [{ at: sx * 34, w: 4.4, sill: 0, top: 9 }] : undefined);
    K.wx(x0, x1, z1 - 0.2, 0.3, 4.6, 1.1, C.white, sz < 0 ? [{ at: sx * 34, w: 4.4, sill: 0, top: 9 }] : undefined);
    K.wz(z0, z1, x0 + 0.2, 0.3, 4.6, 1.1, C.white); K.wz(z0, z1, x1 - 0.2, 0.3, 4.6, 1.1, C.white);
    deco(x0, x1, 4.6, 4.75, z0 - 0.05, z0 + 0.1, C.red, true); deco(x0, x1, 4.6, 4.75, z1 - 0.1, z1 + 0.05, C.red, true);
    K.poi('bunker top', sx * 34, sz * 42, 4.6);
    for (const [px, pz] of [[26, 16], [44, 26], [12, 44]]) {
      K.box(sx * px, 0, sz * pz, 3, 8, 3, 0xaab0ba);
      for (const y of [2.2, 5.5]) deco(sx * px - 1.55, sx * px + 1.55, y, y + 0.3, sz * pz - 1.55, sz * pz + 1.55, C.red, true);
    }
    for (const [bx0, bz0, along] of [[10, 30, 'x'], [24, 52, 'z'], [5, 56, 'x']]) {
      const w = along === 'x' ? 8 : 1.2, d = along === 'x' ? 1.2 : 8;
      K.box(sx * bx0, 0, sz * bz0, w, 1.3, d, 0xdfe3ea); deco(sx * bx0 - w / 2, sx * bx0 + w / 2, 1.3, 1.4, sz * bz0 - d / 2, sz * bz0 + d / 2, C.red, true);
    }
  }
  // the two team tunnels: a screen across each, a wall either side, a roof over the spawn and red light inside
  for (const sz of [-1, 1]) {
    K.box(0, 0, sz * 70, 28, 9, 2, 0x353a41);
    for (const [face, team] of [[sz, true], [-sz, false]]) {                                           // a sign on each face of the screen: the team's name for the ones who start here, the crest for the field
      const sign = _bgCanvas(1024, 250, (g, w, h) => {
        g.fillStyle = '#0c0d11'; g.fillRect(0, 0, w, h); g.fillStyle = sz > 0 ? '#e8eaee' : '#ff2a2a'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
        _bgCrest(g, 150, h / 2, 100); g.textBaseline = 'middle'; g.textAlign = 'left';
        g.fillStyle = '#ffffff'; g.font = '900 ' + (team ? 150 : 104) + 'px ' + _BG_FONT; g.fillText(team ? (sz > 0 ? 'HOME' : 'AWAY') : 'OUTBLAST', 290, h * 0.43);
        g.fillStyle = sz > 0 ? '#9ab4ff' : '#ff5a5a'; g.font = '900 40px ' + _BG_FONT; g.fillText(team ? 'OUTBLAST  ·  WORLD FINAL' : 'THE WORLD FINAL  ·  LIVE', 292, h * 0.8);
      });
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.4), new THREE.MeshBasicMaterial({ map: sign.tex }));
      sg.position.set(0, 3.7, sz * 70 + face * 1.06); sg.rotation.y = face > 0 ? 0 : Math.PI; sg.userData.mapGlow = true; G.add(sg);
    }
    for (const f of [-1.03, 1.03]) { deco(-13, 13, 6.2, 6.6, sz * 70 + f - 0.04, sz * 70 + f + 0.04, C.red, true); deco(-13, 13, 1.0, 1.2, sz * 70 + f - 0.04, sz * 70 + f + 0.04, C.red, true); }
    for (const sx of [-1, 1]) K.wz(sz > 0 ? 72 : -94, sz > 0 ? 94 : -72, sx * 20, 0.8, 0, 7, C.wall);
    K.slab(-20, 20, sz > 0 ? 72 : -94, sz > 0 ? 94 : -72, 7.4, 0.4, 0x2a2d32);
    const bs = new THREE.Mesh(new THREE.PlaneGeometry(30, 15), new THREE.MeshBasicMaterial({ map: hero.tex }));          // the big screen over the tunnel
    bs.position.set(0, 12.5, sz * 94.1); bs.rotation.y = sz > 0 ? Math.PI : 0; G.add(bs);
    deco(-20, 20, 7.5, 7.7, sz * 72 - 0.2, sz * 72 + 0.2, C.red, true);
    for (const x of [-10, 0, 10]) deco(x - 0.4, x + 0.4, 6.88, 6.98, sz * 83 - 6, sz * 83 + 6, C.red, true);
  }
  // ── more of an arena: a crowd, banners, painted floors, pyro, confetti, moving spots, sponsors (all for the eye; the only solid thing added is the trophy's pedestal)
  _IRR.battle = { crowd: [], flames: [], beams: [], confetti: null, flags: [], board: boardRef };
  {
    const rc = _thRng(name + ':crowd'), mkTex = (key, w, h, draw) => surfTex(key, w, (ctx, s) => { draw(ctx, s); });
    // the crowd: a body and a head in every seat, in the colours of the two teams; a fifth of them are on their feet with their arms up and do the wave
    const SHIRT = [0xd8402e, 0xd8402e, 0xe8eaee, 0xe8eaee, 0x20242a, 0x7a7f87, 0xff8a3a, 0x2a78c8], SKIN = [0xf1c9a5, 0xe0ac86, 0xc68642, 0x8d5524, 0x6b3f1e, 0xffdbac], JEANS = [0x2a3a5a, 0x1c1e22, 0x3a3f46];
    const sit = _thBuf(), SLOT = 8, SLOTS = 16;
    for (const sx of [-1, 1]) for (let sl = 0; sl < SLOTS; sl++) {
      const z0 = -64 + sl * SLOT, up = _thBuf();
      for (let i = 0; i < 6; i++) {
        const x0 = sx > 0 ? 54 + i * 2.4 : -69.2, x1 = sx > 0 ? 69.2 : -54 - i * 2.4, xc = sx > 0 ? x0 + 1.15 : x1 - 1.15, top = 5.2 + (i + 1) * 1.2;
        for (let z = z0 + 0.6; z < z0 + SLOT - 0.3; z += 1.15) {
          if (rc() < 0.16) continue;                                           // an empty seat
          const shirt = SHIRT[(rc() * SHIRT.length) | 0], skin = SKIN[(rc() * SKIN.length) | 0], jeans = JEANS[(rc() * JEANS.length) | 0], zz = z + (rc() - 0.5) * 0.22, standing = rc() < 0.22;
          if (standing) {
            _thBox(up, _TH_WORLD, xc, top + 0.28, zz, 0.4, 0.56, 0.3, jeans); _thBox(up, _TH_WORLD, xc, top + 0.84, zz, 0.46, 0.6, 0.34, shirt); _thBox(up, _TH_WORLD, xc, top + 1.33, zz, 0.27, 0.3, 0.27, skin);
            for (const a of [-1, 1]) _thBox(up, _TH_WORLD, xc, top + 1.42, zz + a * 0.3, 0.11, 0.62, 0.11, skin);       // both arms up
          } else {
            _thBox(sit, _TH_WORLD, xc, top + 0.42, zz, 0.46, 0.56, 0.34, shirt); _thBox(sit, _TH_WORLD, xc, top + 0.88, zz, 0.27, 0.3, 0.27, skin);
            _thBox(sit, _TH_WORLD, xc - sx * 0.3, top + 0.2, zz, 0.34, 0.2, 0.3, jeans);                              // knees towards the pitch
          }
        }
      }
      const grp = new THREE.Group(); _thMesh(grp, up, false); G.add(grp); _IRR.battle.crowd.push({ grp, z: z0 + SLOT / 2, sx });
    }
    _thMesh(G, sit, false);
    // banners hung on the walls above the stands, each its own colours
    const banner = (label, bg, fg, sub) => mkTex('bg-banner-' + label, 256, 256, (ctx, s) => {
      ctx.fillStyle = bg; ctx.fillRect(0, 0, s, s); ctx.fillStyle = fg; ctx.fillRect(0, 0, s, 16); ctx.fillRect(0, s - 16, s, 16);
      ctx.fillRect(s * 0.05, s * 0.14, 6, s * 0.72); ctx.fillRect(s * 0.95 - 6, s * 0.14, 6, s * 0.72);
      ctx.save(); ctx.translate(s / 2, s / 2); ctx.scale(0.57, 1); ctx.fillStyle = fg; ctx.font = 'bold ' + Math.floor(s * 0.3) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, -s * 0.06);
      ctx.font = 'bold ' + Math.floor(s * 0.11) + 'px monospace'; ctx.fillText(sub, 0, s * 0.27); ctx.restore();
    });
    const BAN = [banner('HOME', '#e8eaee', '#c8202a', 'WORLD FINAL'), banner('AWAY', '#8a1a1a', '#e8eaee', 'WORLD FINAL'), banner('FINAL', '#15171b', '#ff2a2a', 'ROUND 7'), banner('LIVE', '#c8202a', '#ffffff', 'ON AIR')];
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
      const z = -52 + i * 20.8, p = new THREE.Mesh(new THREE.PlaneGeometry(7, 4), new THREE.MeshBasicMaterial({ map: BAN[(i + (sx > 0 ? 1 : 0)) % 4], side: THREE.DoubleSide }));
      p.position.set(sx * 69.12, 13.8, z); p.rotation.y = -sx * Math.PI / 2; p.userData.mapGlow = true; G.add(p);
      deco(sx * 69.0 - 0.1, sx * 69.0 + 0.1, 15.8, 16.0, z - 3.8, z + 3.8, 0x2c3037); deco(sx * 69.0 - 0.1, sx * 69.0 + 0.1, 11.7, 11.9, z - 3.8, z + 3.8, 0x2c3037);
    }
    // the floor: the two ends in their own colours with the names painted in, a logo on the stage, chevrons out of each tunnel
    const painted = (key, w, d, x, y, z, draw, rotY = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: mkTex(key, 512, 512, draw), transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = rotY; m.position.set(x, y, z); m.userData.mapGlow = true; G.add(m); return m;
    };
    for (const sz of [-1, 1]) {
      deco(-20, 20, 0.012, 0.02, sz > 0 ? 56 : -78, sz > 0 ? 78 : -56, sz > 0 ? 0x2a3446 : 0x3a1418);
      painted('bg-end-' + sz, 30, 12, 0, 0.035, sz * 66, (ctx, s) => { ctx.clearRect(0, 0, s, s); ctx.fillStyle = sz > 0 ? 'rgba(232,234,238,0.9)' : 'rgba(255,60,60,0.9)'; ctx.font = 'bold ' + Math.floor(s * 0.36) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(s / 2, s / 2); ctx.scale(0.4, 1); ctx.fillText(sz > 0 ? 'HOME' : 'AWAY', 0, 0); ctx.restore(); }, sz > 0 ? 0 : Math.PI);
      for (let k = 0; k < 4; k++) { const z = sz * (52 - k * 3.2); deco(-3.2, -2.6, 0.03, 0.06, z - 0.9, z + 0.9, C.red, true); deco(2.6, 3.2, 0.03, 0.06, z - 0.9, z + 0.9, C.red, true); deco(-2.6, 2.6, 0.03, 0.06, z - sz * 0.9 - 0.12, z - sz * 0.9 + 0.12, C.red, true); }
    }
    painted('bg-logo', 24, 24, 0, 3.04, 0, (ctx, s) => {                                                   // the stage: the league's crest inside two rings
      ctx.clearRect(0, 0, s, s); ctx.strokeStyle = '#ff2a2a'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.485, 0, 6.3); ctx.stroke();
      ctx.lineWidth = s * 0.008; ctx.strokeStyle = '#e8eaee'; ctx.beginPath(); ctx.arc(s / 2, s / 2, s * 0.455, 0, 6.3); ctx.stroke();
      _bgCrest(ctx, s / 2, s / 2, s * 0.4);
      ctx.fillStyle = '#e8eaee'; ctx.font = '900 ' + Math.floor(s * 0.05) + 'px ' + _BG_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('OUTBLAST  ·  WORLD FINAL', s / 2, s * 0.935);
    });
    // the trophy on the stage: a pedestal to stand behind, and a cup of gold that shines
    K.box(0, 3.0, 0, 2.2, 1.2, 2.2, 0x1a1c20); deco(-1.15, 1.15, 4.2, 4.28, -1.15, 1.15, C.red, true);
    for (const [w, h, y, c, lit] of [[1.3, 0.16, 4.28, 0xf2c030, true], [0.34, 0.9, 4.44, 0xf2c030, true], [0.9, 0.3, 5.34, 0xf2c030, true], [1.15, 0.45, 5.64, 0xffd24a, true], [1.3, 0.2, 6.09, 0xffe07a, true]]) deco(-w / 2, w / 2, y, y + h, -w / 2, w / 2, c, lit);
    for (const a of [-1, 1]) { deco(a * 0.78 - 0.07, a * 0.78 + 0.07, 5.5, 6.0, -0.07, 0.07, 0xf2c030, true); }
    // pyro: a column of flame on each stage pylon and at the foot of each stand, flickering (the scenery moves them)
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.85 }), coreMat = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9 });
    for (const [x, y, z, s] of [[-11, 12, -11, 1], [11, 12, -11, 1], [-11, 12, 11, 1], [11, 12, 11, 1], [-50, 1.4, -58, 0.7], [50, 1.4, -58, 0.7], [-50, 1.4, 58, 0.7], [50, 1.4, 58, 0.7]]) {
      const f = new THREE.Group(); f.position.set(x, y, z);
      const a = new THREE.Mesh(new THREE.ConeGeometry(0.55 * s, 2.6 * s, 8), flameMat); a.position.y = 1.3 * s; const b = new THREE.Mesh(new THREE.ConeGeometry(0.28 * s, 1.7 * s, 8), coreMat); b.position.y = 0.85 * s;
      a.userData.mapGlow = b.userData.mapGlow = true; f.add(a); f.add(b); G.add(f); _IRR.battle.flames.push({ g: f, ph: rc() * 6.28 });
      deco(x - 0.5 * s, x + 0.5 * s, y - 0.3, y, z - 0.5 * s, z + 0.5 * s, 0x20242a);                              // the nozzle
    }
    // confetti cannons and the confetti: two cannons at the edge of the stage, a burst every while
    for (const sx of [-1, 1]) deco(sx * 14 - 0.5, sx * 14 + 0.5, 0, 0.9, -0.5, 0.5, 0x20242a);
    {
      const N = 360, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), cc = [0xff2a2a, 0xe8eaee, 0xffd24a, 0x2a78c8, 0xff8a3a];
      for (let i = 0; i < N; i++) { const c = new THREE.Color(cc[i % cc.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.34, vertexColors: true, sizeAttenuation: true })); pts.frustumCulled = false; pts.visible = false; pts.userData.mapGlow = true; G.add(pts);
      _IRR.battle.confetti = { pts, pos, vel, N, t: 0, next: 6 };
    }
    // the moving spots: six beams hung from the roof, sweeping over the pitch
    for (const [x, z, c] of [[-40, -30, 0xff4a4a], [40, -30, 0xdfe8ff], [-40, 30, 0xdfe8ff], [40, 30, 0xff4a4a], [0, -52, 0xff4a4a], [0, 52, 0xdfe8ff]]) {
      const piv = new THREE.Group(); piv.position.set(x, 16.8, z);
      const mat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }); mat.fog = false;
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 3.2, 26, 12, 1, true), mat); beam.position.y = -13; beam.userData.mapGlow = true; piv.add(beam);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 1.1), new THREE.MeshBasicMaterial({ color: c })); lamp.userData.mapGlow = true; piv.add(lamp);
      G.add(piv); _IRR.battle.beams.push({ piv, ph: rc() * 6.28, sp: 0.5 + rc() * 0.4 });
    }
    // sponsors along the end walls, and a neon line round them
    const sponsor = (label, bg, fg) => mkTex('bg-sp-' + label, 512, 512, (ctx, s) => { ctx.fillStyle = bg; ctx.fillRect(0, 0, s, s); ctx.fillStyle = fg; ctx.fillRect(0, 0, s, 20); ctx.fillRect(0, s - 20, s, 20); ctx.font = 'bold ' + Math.floor(s * 0.3) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.translate(s / 2, s / 2); ctx.scale(0.24, 1); ctx.fillText(label, 0, 0); });
    const SP = [sponsor('IRON TIDE', '#10151c', '#4fd0ff'), sponsor('TACO ENERGY', '#c8202a', '#ffe9a0'), sponsor('OUTBLAST', '#15171b', '#ff3a2a'), sponsor('HEADSHOT', '#e8eaee', '#101216'), sponsor('SUSHI LAB', '#1a2a2e', '#7affd2'), sponsor('BOUNCE BRAWL', '#2a1a40', '#ffd24a')];
    for (const sz of [-1, 1]) for (const [x, i] of [[-55, 0], [-35, 1], [35, 2], [55, 3]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: SP[(i + (sz > 0 ? 2 : 0)) % 6] })); p.position.set(x, 9, sz * 94.12); p.rotation.y = sz > 0 ? Math.PI : 0; p.userData.mapGlow = true; G.add(p);
      deco(x - 7.2, x + 7.2, 7.3, 7.4, sz * 94.14 - 0.05, sz * 94.14 + 0.05, C.red, true); deco(x - 7.2, x + 7.2, 10.6, 10.7, sz * 94.14 - 0.05, sz * 94.14 + 0.05, C.red, true);
    }
    for (const sz of [-1, 1]) for (let x = -64; x <= 64; x += 8) if (Math.abs(x) > 22) deco(x - 0.08, x + 0.08, 1, 15.5, sz * 94.15 - 0.03, sz * 94.15 + 0.03, C.red, true);
    // speaker stacks hung at the corners of the stands, and the cameras: one on a crane over each end
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * 66, z = sz * 66; deco(x - 1.4, x + 1.4, 13, 17, z - 1.0, z + 1.0, 0x15171b); for (const y of [13.9, 15.3, 16.6]) deco(x - 1.1, x + 1.1, y, y + 0.6, z - 1.02 * 1, z + 1.02, 0x2c3037); deco(x - 0.05, x + 0.05, 17, 18, z - 0.05, z + 0.05, 0x2c3037); }
    for (const sz of [-1, 1]) { const z = sz * 78; deco(-0.25, 0.25, 0, 3.4, z - 0.25, z + 0.25, 0x2c3037); deco(-1.6, 1.6, 3.4, 3.6, z - 0.12, z + 0.12, 0x2c3037); deco(-0.5, 0.5, 3.0, 3.6, z - 0.4, z + 0.4, 0x15171b); deco(-0.2, 0.2, 3.1, 3.5, z - sz * 0.46, z - sz * 0.4, C.red, true); }
  }
  for (const [x, y, z, i, r] of [[0, 12, 0, 2.2, 40], [-30, 9, -40, 1.8, 34], [30, 9, -40, 1.8, 34], [-30, 9, 40, 1.8, 34], [30, 9, 40, 1.8, 34], [0, 5.5, 84, 1.6, 22], [0, 5.5, -84, 1.6, 22]]) light(x, y, z, x === 0 && y === 12 ? 0xfff0f0 : 0xff2a2a, i, r, 1.5);
  K.spawn({ x0: -10, x1: 10, z0: 78, z1: 86 }, { x0: -10, x1: 10, z0: -86, z1: -78 });
  K.poi('centre stage', 5, 5, 3.0);                                  // (the trophy's pedestal stands in the very middle)
  done(0x0e0f13);
}

_BESPOKE.battleground = buildBattlegroundLayout;

_SCN.battleground = (K) => {
  // night over the arena: a black ground outside, stars, floodlight towers at the corners, two searchlights sweeping the sky
  K.ground(0x0d0e11);
  K.stars(520, 0xffffff, 2.0);
  const lights = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * 96, 0, sz * 124);
    K.mesh(new THREE.BoxGeometry(2, 60, 2), K.flat(0x2a2d32), 0, 30, 0, g);
    K.mesh(new THREE.BoxGeometry(14, 4, 2), K.glow(0xffffff), 0, 60, 0, g).rotation.y = Math.atan2(sx, sz);
    const beam = K.mesh(new THREE.CylinderGeometry(1.5, 9, 220, 12, 1, true), K.veil(0xff4a4a, 0.14), 0, 150, 0, g); beam.rotation.z = 0.22 * sx; lights.push(beam);
    K.group.add(g);
  }
  K.anim((dt, t) => {
    lights.forEach((b, i) => { b.rotation.x = 0.28 * Math.sin(t * 0.5 + i * 1.6); b.material.opacity = 0.1 + 0.06 * Math.sin(t * 0.9 + i); });
    const B = _IRR.battle; if (!B) return;
    const bd = B.board;                                                                                  // the scoreboard: redrawn when the score or the clock changes
    if (bd) {
      let st = { home: 0, away: 0, clock: '--:--', live: false, ticker: 'WORLD FINAL  ·  GET READY' };
      try {
        if (match && match.teamKills) {
          const goal = match.cfg && match.cfg.killGoal;
          st = { home: match.teamKills.ally, away: match.teamKills.enemy, clock: formatMatchTime(matchTimeUnlimited() ? Infinity : match.timeLeft), live: true,
                 ticker: goal ? 'WORLD FINAL  ·  FIRST TO ' + goal + ' KILLS' : 'WORLD FINAL  ·  LIVE' };
        }
      } catch (e) {}
      const key = [st.home, st.away, st.clock, st.live].join('|');
      if (key !== bd.last) { bd.last = key; _bgDrawBoard(bd.canvas.g, bd.canvas.w, bd.canvas.h, st); bd.canvas.tex.needsUpdate = true; }
    }
    for (const c of B.crowd) c.grp.position.y = 0.34 * Math.max(0, Math.sin(t * 2.6 - c.z * 0.085 + (c.sx > 0 ? 0 : 1.9)));           // the wave runs down both stands, the ones on their feet bob in turn
    for (const f of B.flames) { const k = 0.8 + 0.35 * Math.sin(t * 13 + f.ph) * Math.sin(t * 7.3 + f.ph * 2); f.g.scale.set(0.9 + 0.1 * Math.sin(t * 9 + f.ph), k, 0.9 + 0.1 * Math.cos(t * 8 + f.ph)); }
    for (const b of B.beams) { b.piv.rotation.x = 0.55 * Math.sin(t * b.sp + b.ph); b.piv.rotation.z = 0.55 * Math.cos(t * b.sp * 0.73 + b.ph * 1.3); }
    const C = B.confetti; if (C) {                                                                                                       // a burst out of both cannons every twenty seconds
      C.next -= dt;
      if (C.next <= 0 && !C.pts.visible) {
        C.pts.visible = true; C.t = 0;
        for (let i = 0; i < C.N; i++) { const side = i % 2 ? 1 : -1; C.pos[i * 3] = side * 14; C.pos[i * 3 + 1] = 1; C.pos[i * 3 + 2] = (Math.random() - 0.5) * 2; C.vel[i * 3] = -side * (3 + Math.random() * 7); C.vel[i * 3 + 1] = 12 + Math.random() * 12; C.vel[i * 3 + 2] = (Math.random() - 0.5) * 10; }
      }
      if (C.pts.visible) {
        C.t += dt; const a = C.pos, v = C.vel;
        for (let i = 0; i < C.N; i++) { v[i * 3 + 1] -= 7 * dt; v[i * 3] *= 0.995; a[i * 3] += v[i * 3] * dt + Math.sin(C.t * 3 + i) * dt * 1.5; a[i * 3 + 1] = Math.max(0.05, a[i * 3 + 1] + v[i * 3 + 1] * dt); a[i * 3 + 2] += v[i * 3 + 2] * dt; if (a[i * 3 + 1] <= 0.06) { v[i * 3 + 1] = 0; v[i * 3] *= 0.8; v[i * 3 + 2] *= 0.8; } else if (v[i * 3 + 1] < -1.2) v[i * 3 + 1] = -1.2; }
        C.pts.geometry.attributes.position.needsUpdate = true;
        if (C.t > 11) { C.pts.visible = false; C.next = 20; }
      }
    }
  });
};

MAP_THEMES.atoll = Object.assign(_T(0xe9d6a2, 0xd9c08a, 0xe9d6a2, 0xc9a86a, 0xd9c08a, 0xe9d6a2, 0xf2c030, 0x20b8b0, 0xbfe6ff, 'industrial', []), { keep: true, customDetail: true });

_IRR.atoll = { beam: null, waves: [] };

Object.assign(_AFAR, { parrot: 1400, steeldrum: 1800, coconut: 900 });

Object.assign(_AEV, {
  parrot(c, t, o) { for (let k = 0; k < 3; k++) _aTone(c, t + k * 0.17, 0.15, o, 'sawtooth', 1700 + Math.random() * 700, 900 + Math.random() * 400, 0.22, 0.01, 0.05); _aTone(c, t + 0.62, 0.34, o, 'square', 1200, 2100, 0.1, 0.02, 0.12); },
  steeldrum(c, t, o) { const N = [392, 440, 523, 587, 659, 784]; let at = t; for (let k = 0; k < 5; k++) { const f = N[(Math.random() * N.length) | 0]; playTone(c, at, 0.55, o, f, f * 0.997, 0.34, 'sine'); playTone(c, at, 0.3, o, f * 2, f * 2, 0.14, 'sine'); at += 0.26 + Math.random() * 0.1; } },
  coconut(c, t, o) { playTone(c, t, 0.12, o, 190, 95, 0.5, 'sine'); playFilteredNoise(c, t, 0.06, o, 0.35, 'lowpass', 900, 0.8, 0.002, 1.4); },
});

_ap('atoll', { ground: 'sand', amp: 0.02, mottle: [0.95, 0.9, 0.78], fog: [90, 340], zen: 0x4fb0ee, sun: [0.95, 0.42, 0xffd49c], cloud: _CL(11, 0xffffff), fx: ['spray', 'glints'], gusty: 0.45,
  snd: { waves: 0.4, wind: 0.14, windF: 520, ev: [['gull', 7, 16, 0.45], ['parrot', 11, 26, 0.4], ['steeldrum', 24, 50, 0.33], ['coconut', 14, 32, 0.3], ['bird', 16, 34, 0.25]] } });

// six places that had no ambience at all get some (only the sound: the look of each is left as it was)
_ap('storm_pier', { gusty: 0.8, snd: { waves: 0.42, wind: 0.42, windF: 620, rain: 0.1, ev: [['thunder', 8, 20, 0.55], ['gull', 14, 28, 0.35], ['creak', 7, 16, 0.4], ['horn', 40, 80, 0.4]] } });

_ap('pinball_arcade', { snd: { hum: [55, 0.04], ev: [['beep', 2.5, 7, 0.4], ['chime', 6, 14, 0.35], ['ding', 3, 9, 0.35], ['glitch', 10, 24, 0.3]] } });

_ap('laser_vault', { snd: { hum: [48, 0.05], ev: [['beep', 5, 12, 0.3], ['clank', 14, 30, 0.3], ['glitch', 18, 40, 0.25]] } });

_ap('cargo_belts', { snd: { rumble: 0.16, hum: [50, 0.04], ev: [['clank', 3, 8, 0.42], ['chain', 6, 15, 0.35], ['beep', 8, 18, 0.3], ['rails', 16, 34, 0.35]] } });

_ap('gale_peaks', { gusty: 1.2, snd: { wind: 0.62, windF: 700, ev: [['hawk', 14, 32, 0.45], ['bird', 24, 50, 0.2]] } });

_ap('magma_rise', { snd: { rumble: 0.24, hiss: 0.05, hissF: 4000, ev: [['crackle', 4, 10, 0.4], ['thump', 9, 20, 0.45], ['boom', 25, 55, 0.4]] } });

const ATOLL_SPAWN = { ally: { x0: -66, x1: -50, z0: -82, z1: -74 }, enemy: { x0: 50, x1: 66, z0: 74, z1: 82 } };

function buildAtollLayout() {
  const name = 'atoll', K = _bkBegin(name, 232, 172, 0xe4d0a0), G = MAP_GROUPS[name];
  G.remove(G.children[G.children.length - 1]);                       // the one sheet of ground _bkBegin laid: this is a ring
  const rnd = _thRng(name + ':layout');
  const C = { sand: 0xe9d6a2, sand2: 0xd9c08a, wet: 0xb89c68, foam: 0xe6faf6, wood: 0x9a6a3c, wood2: 0x7a4e2a, wood3: 0xb98450, thatch: 0xcfa84c, thatch2: 0xa8832e, bamboo: 0xd9c47c, bamboo2: 0xb59a4e,
              palm: 0x2f9a45, palm2: 0x1f7a38, palm3: 0x48b858, trunk: 0xa07848, rock: 0x6c7076, rock2: 0x585d62, white: 0xf4f0e6, red: 0xd8402e, blue: 0x2a78c8, teal: 0x20b8b0,
              yellow: 0xf2c030, dark: 0x2a2e33, coral: 0xff7a6a, lantern: 0xffc860, grass: 0x58a848, pink: 0xff6fa8, rope: 0xc8b078, grey: 0xcfd6dc };
  const floor = [], { detail, glow, deco, light, done } = _trimKit(G);
  const dbox = (h, lx, ly, lz, sx, sy, sz, c, lit = false) => _thBox(lit ? glow : detail, h, lx, ly, lz, sx, sy, sz, c);   // a decor box on a host that is turned about the vertical
  const hostAt = (x, y, z, yaw) => ({ position: { x, y, z }, rotation: { y: yaw || 0 } });
  const rectAt = (x, z) => ATOLL_LAND.find(r => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]);
  const isLand = (x, z) => !!rectAt(x, z);
  const landAround = (x, z, m) => ['sand'].every(k => { const a = rectAt(x - m, z), b = rectAt(x + m, z), c = rectAt(x, z - m), d = rectAt(x, z + m); return a && b && c && d && [a, b, c, d].every(r => r[4] === k); });
  const occupied = [];                                               // [x0, x1, z0, z1] in the half's own terms: where a palm must not grow
  const occupy = (x0, x1, z0, z1, pad = 1.5) => occupied.push([Math.min(x0, x1) - pad, Math.max(x0, x1) + pad, Math.min(z0, z1) - pad, Math.max(z0, z1) + pad]);
  const free = (x, z, m = 1) => !occupied.some(o => x >= o[0] - m && x <= o[1] + m && z >= o[2] - m && z <= o[3] + m);

  // ── textures: sand with ripples and shells, planks with grain and nails, water with lines of light
  const sandTex = surfTex('atoll-sand', 256, (ctx, s) => {
    ctx.fillStyle = '#dcbb7c'; ctx.fillRect(0, 0, s, s);
    const r = _rng(5);
    for (let i = 0; i < 1400; i++) { const v = r() < 0.5 ? 'rgba(160,126,70,' : 'rgba(255,240,200,'; ctx.fillStyle = v + (0.1 + r() * 0.22).toFixed(2) + ')'; ctx.fillRect(r() * s, r() * s, 1 + r() * 2.4, 1 + r() * 2.4); }
    ctx.strokeStyle = 'rgba(150,114,60,0.26)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); const y = 20 + i * 34 + r() * 8; ctx.moveTo(0, y); for (let x = 0; x <= s; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * 5); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 3 ? '#f6e8d4' : '#f2c4b4'; ctx.beginPath(); ctx.arc(r() * s, r() * s, 1.6 + r() * 1.4, 0, 6.3); ctx.fill(); }
  });
  const woodTex = surfTex('atoll-planks', 256, (ctx, s) => {
    ctx.fillStyle = '#946438'; ctx.fillRect(0, 0, s, s);
    const r = _rng(9), n = 8, w = s / n;
    for (let i = 0; i < n; i++) {
      const sh = (r() * 26 - 13) | 0; ctx.fillStyle = 'rgb(' + (148 + sh) + ',' + (100 + sh) + ',' + (58 + sh) + ')'; ctx.fillRect(i * w + 1, 0, w - 2, s);
      ctx.strokeStyle = 'rgba(60,34,16,0.35)'; ctx.lineWidth = 1; for (let k = 0; k < 7; k++) { const x = i * w + 3 + r() * (w - 6); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (r() - 0.5) * 6, s); ctx.stroke(); }
      ctx.fillStyle = 'rgba(40,24,10,0.65)'; for (const y of [10, s / 2, s - 10]) { ctx.fillRect(i * w + 3, y, 2, 2); ctx.fillRect(i * w + w - 5, y, 2, 2); }
    }
    ctx.strokeStyle = 'rgba(30,16,6,0.6)'; ctx.lineWidth = 2; for (let i = 0; i <= n; i++) { ctx.beginPath(); ctx.moveTo(i * w, 0); ctx.lineTo(i * w, s); ctx.stroke(); }
  });
  const waveTex = surfTex('atoll-waves', 256, (ctx, s) => {
    ctx.fillStyle = '#3cc9c4'; ctx.fillRect(0, 0, s, s);
    const r = _rng(21);
    for (let i = 0; i < 16; i++) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.1 + r() * 0.18).toFixed(2) + ')'; ctx.lineWidth = 1.5 + r() * 2; ctx.beginPath(); const y = r() * s; ctx.moveTo(0, y); for (let x = 0; x <= s; x += 14) ctx.lineTo(x, y + Math.sin(x * 0.07 + i * 2) * 6); ctx.stroke(); }
    for (let i = 0; i < 60; i++) { ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(r() * s, r() * s, 3 + r() * 6, 1.5); }
  });
  const MATS = { wood: new THREE.MeshLambertMaterial({ map: woodTex }), sand: new THREE.MeshLambertMaterial({ map: sandTex, color: 0xf6e0b0 }) };   // one material each, so the planes can be merged
  for (const [x0, x1, z0, z1, kind] of ATOLL_LAND) {
    const tile = kind === 'wood' ? 4 : 8;
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / tile, uv.getY(i) * (z1 - z0) / tile);
    const m = new THREE.Mesh(geo, MATS[kind]);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); G.add(m); floor.push({ x0, x1, z0, z1 });
  }

  // ── the water: a deep sea out to the horizon, the pale lagoon over it, both moving (the textures slide: see the scenery)
  const wmat = (tint, rep) => { const t = waveTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.needsUpdate = true; _IRR.atoll.waves.push(t); return new THREE.MeshPhongMaterial({ color: tint, map: t, shininess: 90, specular: 0xbfeaff }); };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), wmat(0x2f88cc, 120));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -1.4; sea.userData.keepOutside = true; G.add(sea);
  const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(112, 112), wmat(0xaaf4ea, 9));
  lagoon.rotation.x = -Math.PI / 2; lagoon.position.y = -1.37; G.add(lagoon);
  // every shore: the face the land drops by, wet sand along the top of it, and foam where the water laps
  for (const [x0, x1, z0, z1, kind] of ATOLL_LAND) {
    const wood = kind === 'wood';
    for (const [ax, bx_, az, bz, nx, nz] of [[x0, x1, z0, z0, 0, -1], [x0, x1, z1, z1, 0, 1], [x0, x0, z0, z1, -1, 0], [x1, x1, z0, z1, 1, 0]]) {
      const len = Math.hypot(bx_ - ax, bz - az), n = Math.max(1, Math.round(len / 2)), step = len / n, hs = step / 2 + 0.02;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, px = ax + (bx_ - ax) * t, pz = az + (bz - az) * t;
        if (isLand(px + nx * 0.8, pz + nz * 0.8)) continue;                             // more land there: not a shore
        const cx = px + nx * 0.15, cz = pz + nz * 0.15;
        deco(cx - (nx ? 0.18 : hs), cx + (nx ? 0.18 : hs), -1.45, 0.0, cz - (nz ? 0.18 : hs), cz + (nz ? 0.18 : hs), wood ? C.wood2 : C.sand2);
        if (!wood) { const wx = px - nx * 1.0, wz = pz - nz * 1.0; deco(wx - (nx ? 0.9 : hs), wx + (nx ? 0.9 : hs), 0.012, 0.03, wz - (nz ? 0.9 : hs), wz + (nz ? 0.9 : hs), C.wet); }
        const fx = px + nx * 0.7, fz = pz + nz * 0.7;
        deco(fx - (nx ? 0.35 : hs), fx + (nx ? 0.35 : hs), -1.37, -1.33, fz - (nz ? 0.35 : hs), fz + (nz ? 0.35 : hs), C.foam);
      }
    }
  }

  // ── what stands on it. Everything in half() is made for the half z > 0 and then turned through 180 degrees for the other: x, z -> -x, -z
  const lights = [];
  const half = (sx) => {
    const X = (x) => sx * x, Z = (z) => sx * z, mn = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const FL = { N: 'S', S: 'N', E: 'W', W: 'E', n: 's', s: 'n', e: 'w', w: 'e' };
    const bx = (x, y0, z, w, h, d, c, rot = 0) => K.box(X(x), y0, Z(z), w, h, d, c, rot);
    const dc = (x0, x1, y0, y1, z0, z1, c, lit = false) => { const a = mn(X(x0), X(x1)), b = mn(Z(z0), Z(z1)); deco(a[0], a[1], y0, y1, b[0], b[1], c, lit); };
    const wxs = (x0, x1, z, t, y0, h, c, open) => { const a = mn(X(x0), X(x1)); return K.wx(a[0], a[1], Z(z), t, y0, h, c, (open || []).map(o => ({ ...o, at: X(o.at) }))); };
    const wzs = (z0, z1, x, t, y0, h, c, open) => { const a = mn(Z(z0), Z(z1)); return K.wz(a[0], a[1], X(x), t, y0, h, c, (open || []).map(o => ({ ...o, at: Z(o.at) }))); };
    const slab = (x0, x1, z0, z1, top, th, c) => { const a = mn(X(x0), X(x1)), b = mn(Z(z0), Z(z1)); K.slab(a[0], a[1], b[0], b[1], top, th, c); };
    const stairs = (x, z, dir, rise, width, c, depth = 0.95, stepH = 0.45) => K.stairs(X(x), Z(z), sx > 0 ? dir : FL[dir], rise, width, c, 0, depth, stepH);
    const ladder = (x, z, nx, nz, y1) => addGridLadder(name, X(x), Z(z), Math.atan2(sx * nx, sx * nz), 0, y1, 1.15);   // (nx, nz): the way the ladder faces
    const room = (x0, x1, z0, z1, h, c, doors) => {                    // doors: { n: [..], s: [..], e: [..], w: [..] } in this half's terms (n is -z)
      const a = mn(X(x0), X(x1)), b = mn(Z(z0), Z(z1)), d = {};
      for (const k of Object.keys(doors)) d[sx > 0 ? k : FL[k]] = doors[k].map(o => ({ ...o, at: (k === 'n' || k === 's') ? X(o.at) : Z(o.at) }));
      K.room(a[0], a[1], b[0], b[1], 0, h, c, d);
    };
    const palm = (x, z, lean = 0.3) => {                                // a trunk to take cover behind, and a crown of fronds
      const ox = X(x), oz = Z(z), yaw = rnd() * 6.28, H = 6.4 + rnd() * 2.4;
      K.box(ox, 0, oz, 0.9, H, 0.9, C.trunk);
      const h = hostAt(ox, 0, oz, yaw);
      for (let i = 0; i < 4; i++) dbox(h, lean * 0.08 * i, (i + 0.5) * H / 4, 0, 1.0 - i * 0.08, H / 4 + 0.02, 1.0 - i * 0.08, i % 2 ? 0x7a5230 : C.trunk);
      dbox(h, lean * 0.4, H - 0.2, 0, 1.3, 0.7, 1.3, C.palm2);
      for (let k = 0; k < 7; k++) {
        const a = k * 0.898 + rnd() * 0.3, ch = hostAt(ox + lean * 0.4, H, oz, yaw + a);
        dbox(ch, 1.7, 0.1, 0, 3.4, 0.12, 1.2, k % 2 ? C.palm : C.palm3); dbox(ch, 4.1, -0.45, 0, 2.6, 0.1, 0.9, C.palm2); dbox(ch, 5.9, -1.1, 0, 1.4, 0.08, 0.5, C.palm);
      }
      if (rnd() < 0.7) { const ch = hostAt(ox, H - 0.4, oz, yaw); dbox(ch, 0.5, 0, 0.3, 0.4, 0.4, 0.4, 0x6a4a2a); dbox(ch, -0.4, 0, -0.2, 0.4, 0.4, 0.4, 0x6a4a2a); }
      occupy(x, x, z, z, 1.4);
    };
    const umbrella = (x, z, c1, c2) => {
      const ox = X(x), oz = Z(z); deco(ox - 0.06, ox + 0.06, 0, 2.6, oz - 0.06, oz + 0.06, C.white);
      for (let i = 0; i < 4; i++) deco(ox - 1.7 + i * 0.85, ox - 0.85 + i * 0.85, 2.5, 2.7, oz - 1.7, oz + 1.7, i % 2 ? c1 : c2);
      deco(ox - 1.2, ox + 1.2, 2.7, 2.85, oz - 1.2, oz + 1.2, c2); occupy(x, x, z, z, 1.8);
    };
    const lamp = (x, z, h = 3.6) => { deco(X(x) - 0.1, X(x) + 0.1, 0, h, Z(z) - 0.1, Z(z) + 0.1, C.wood2); deco(X(x) - 0.28, X(x) + 0.28, h, h + 0.5, Z(z) - 0.28, Z(z) + 0.28, C.lantern, true); };
    const crate = (x, z, rot, s = 2.2, c = 0x8a6a3a) => { bx(x, 0, z, s, s * 0.9, s, c, rot); dc(x - s / 2 - 0.02, x + s / 2 + 0.02, s * 0.42, s * 0.5, z - s / 2 - 0.02, z + s / 2 + 0.02, C.wood2); occupy(x, x, z, z, s); };
    const barrel = (x, z, c = 0xcc4422) => { addExplosiveBarrel(name, X(x), Z(z), c); occupy(x, x, z, z, 1); };
    const tikiWall = (x0, x1, z, th = 1.2, h = 3.4) => {               // a screen: bamboo posts, a rail along the top, red and yellow bands, a carved face now and then
      bx((x0 + x1) / 2, 0, z, x1 - x0, h, th, C.wood2);
      dc(x0 - 0.1, x1 + 0.1, h, h + 0.35, z - th / 2 - 0.1, z + th / 2 + 0.1, C.bamboo);
      for (const f of [-1, 1]) {
        for (let x = x0 + 0.8; x < x1; x += 1.6) dc(x - 0.22, x + 0.22, 0, h + 0.9, z + f * (th / 2 + 0.02), z + f * (th / 2 + 0.12), C.bamboo2);
        dc(x0, x1, h * 0.55, h * 0.62, z + f * (th / 2 + 0.04), z + f * (th / 2 + 0.14), C.red); dc(x0, x1, h * 0.62, h * 0.68, z + f * (th / 2 + 0.04), z + f * (th / 2 + 0.14), C.yellow);
      }
      for (let x = x0 + 4; x < x1 - 2; x += 8) { dc(x - 0.7, x + 0.7, 1.2, 2.8, z - th / 2 - 0.2, z - th / 2 - 0.1, C.dark); dc(x - 0.4, x - 0.15, 2.0, 2.3, z - th / 2 - 0.22, z - th / 2 - 0.12, C.yellow, true); dc(x + 0.15, x + 0.4, 2.0, 2.3, z - th / 2 - 0.22, z - th / 2 - 0.12, C.yellow, true); }
      occupy(x0, x1, z - th / 2, z + th / 2, 1.2);
    };
    const thatch = (x0, x1, z0, z1, top) => {                          // a roof you can stand on, with an overhang and a ridge so it reads as thatch
      slab(x0, x1, z0, z1, top, 0.4, C.thatch);
      dc(x0 - 0.7, x1 + 0.7, top - 0.5, top - 0.3, z0 - 0.7, z1 + 0.7, C.thatch2); dc(x0 - 0.3, x1 + 0.3, top, top + 0.12, z0 - 0.3, z1 + 0.3, C.thatch2);
      for (let x = x0 - 0.6; x < x1 + 0.6; x += 1.1) { dc(x, x + 0.5, top - 0.9, top - 0.5, z0 - 0.7, z0 - 0.6, C.thatch2); dc(x, x + 0.5, top - 0.9, top - 0.5, z1 + 0.6, z1 + 0.7, C.thatch2); }
    };
    const hut = (x0, x1, z0, z1, doors, c = C.bamboo, h = 3.2) => {
      room(x0, x1, z0, z1, h, c, doors); thatch(x0, x1, z0, z1, h + 0.6); occupy(x0, x1, z0, z1, 1.5);
      for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.3) { dc(x, x + 0.16, 0, h, z0 - 0.04, z0 + 0.02, C.bamboo2); dc(x, x + 0.16, 0, h, z1 - 0.02, z1 + 0.04, C.bamboo2); }
      for (let z = z0 + 0.6; z < z1 - 0.3; z += 1.3) { dc(x0 - 0.04, x0 + 0.02, 0, h, z, z + 0.16, C.bamboo2); dc(x1 - 0.02, x1 + 0.04, 0, h, z, z + 0.16, C.bamboo2); }
      dc(x0 - 0.06, x1 + 0.06, h - 0.35, h - 0.2, z0 - 0.06, z0 + 0.0, C.thatch2); dc(x0 - 0.06, x1 + 0.06, h - 0.35, h - 0.2, z1, z1 + 0.06, C.thatch2);
    };
    const rock = (x, z, w, h, d, rot) => {
      const c = rnd() < 0.5 ? C.rock : C.rock2;
      bx(x, 0, z, w, h, d, c, rot);
      const hh = hostAt(X(x), 0, Z(z), rot * sx + 0.6);                  // rough lumps on and round it, solid like the core
      for (const [lx, ly, lz, bw, bh, bd] of [[w * 0.12, h + 0.25, d * 0.1, w * 0.62, 0.55, d * 0.6], [-w * 0.38, h * 0.32, d * 0.25, w * 0.36, h * 0.7, d * 0.5], [w * 0.4, h * 0.25, -d * 0.2, w * 0.4, h * 0.55, d * 0.46]]) {
        const cs = Math.cos(hh.rotation.y), sn = Math.sin(hh.rotation.y), px = hh.position.x + lx * cs + lz * sn, pz = hh.position.z - lx * sn + lz * cs;
        const ex = (Math.abs(cs) * bw + Math.abs(sn) * bd) * 0.44, ez = (Math.abs(sn) * bw + Math.abs(cs) * bd) * 0.44;
        MAP_COLLIDERS[name].push(new THREE.Box3(new THREE.Vector3(px - ex, ly - bh / 2, pz - ez), new THREE.Vector3(px + ex, ly + bh / 2, pz + ez)));
      }
      dbox(hh, w * 0.12, h + 0.25, d * 0.1, w * 0.62, 0.55, d * 0.6, C.rock); dbox(hh, -w * 0.38, h * 0.32, d * 0.25, w * 0.36, h * 0.7, d * 0.5, C.rock2); dbox(hh, w * 0.4, h * 0.25, -d * 0.2, w * 0.4, h * 0.55, d * 0.46, c);
      dbox(hh, 0, h * 0.5, d * 0.52, w * 0.7, h * 0.35, 0.18, 0x7a7e84);
      occupy(x, x, z, z, Math.max(w, d) / 2);
    };
    const bush = (x, z, sz = 1) => { const h = hostAt(X(x), 0, Z(z), rnd() * 6.28); for (let i = 0; i < 4; i++) dbox(h, (rnd() - 0.5) * sz, 0.35 * sz + i * 0.05, (rnd() - 0.5) * sz, (0.7 + rnd() * 0.6) * sz, (0.55 + rnd() * 0.4) * sz, (0.7 + rnd() * 0.6) * sz, i % 2 ? C.palm2 : C.grass); if (rnd() < 0.5) dbox(h, 0.2, 0.75 * sz, 0.1, 0.18, 0.18, 0.18, C.pink); };

    // ── the south strip (z 52 → 84), from the west: the spit and its wreck, the boat shed, a grove, the fire pit, the tiki bar, the court, the spawn
    {                                                                   // the wreck on the spit: a keel, ribs, a mast with a torn sail, a chest of gold
      bx(-99, 0, 68, 18, 0.9, 4.4, C.wood2);
      for (const z of [65.6, 70.4]) bx(-99, 0.9, z, 17, 1.7, 0.5, C.wood);
      for (let x = -106; x <= -92; x += 2.6) for (const z of [65.4, 70.6]) bx(x, 0.9, z, 0.5, 3.4, 0.5, C.wood2);
      bx(-107.4, 0.9, 68, 0.6, 2.4, 4.4, C.wood2);
      bx(-100, 0.9, 68, 0.9, 7.6, 0.9, C.wood2);
      dc(-102.4, -97.6, 5.4, 5.7, 67.8, 68.2, C.bamboo2); dc(-102.2, -97.8, 2.6, 5.3, 67.92, 68.08, C.white); dc(-102.2, -99.4, 2.2, 2.6, 67.92, 68.08, C.white);
      bx(-95, 0, 68, 1.6, 0.9, 1.0, 0x6a4a1c); dc(-95.9, -94.1, 0.9, 1.0, 67.4, 68.6, C.yellow); dc(-95.2, -94.8, 0.5, 0.75, 67.95, 68.05, C.yellow, true);
      rock(-104, 74, 2.6, 1.6, 2.2, 0.4); rock(-92, 62, 2.6, 1.6, 2.2, 1.2); rock(-86, 72, 2.4, 1.4, 2.0, 2.0);
      occupy(-108, -90, 63, 73, 2); K.poi('shipwreck', X(-97), Z(68), 0.9);
    }
    {                                                                   // the boat shed: a wide front, a thatched roof you reach by a ladder, two rowboats inside
      hut(-58, -40, 60, 72, { n: [K.door(-49, 14, 3)], e: [K.door(66, 2.8, 2.8)] });
      for (const [x, z, yaw] of [[-52, 66, 0.1], [-46, 67, -0.12]]) { bx(x, 0, z, 5.2, 0.9, 1.9, C.red, yaw); dc(x - 2.2, x + 2.2, 0.9, 0.96, z - 0.6, z + 0.6, C.wood3); }
      for (const x of [-56, -52, -48, -44, -41]) dc(x, x + 0.4, 2.0, 2.4, 71.6, 71.64, C.rope);
      ladder(-58.1, 66, -1, 0, 3.8); K.poi('boat shed', X(-49), Z(66), 0);
    }
    {                                                                   // the fire pit and its logs
      for (let i = 0; i < 9; i++) { const a = i * 0.698, x = Math.cos(a) * 2.3, z = 62 + Math.sin(a) * 2.3; bx(x, 0, z, 1.0, 0.7, 1.0, i % 2 ? C.rock : C.rock2, a); }
      dc(-1.3, 1.3, 0.05, 0.5, 60.7, 63.3, 0xff7a1a, true); dc(-0.7, 0.7, 0.5, 1.3, 61.3, 62.7, 0xffc040, true);
      dc(-1.6, 1.6, 0.2, 0.5, 61.8, 62.2, C.wood2); dc(-0.2, 0.2, 0.2, 0.5, 60.4, 63.6, C.wood2);
      for (const [x, z, w, d] of [[0, 57, 4.4, 0.8], [0, 67, 4.4, 0.8], [-5.4, 62, 0.8, 4.4], [5.4, 62, 0.8, 4.4]]) { bx(x, 0, z, w, 0.55, d, C.wood); dc(x - w / 2, x + w / 2, 0.55, 0.6, z - d / 2, z + d / 2, C.wood3); }
      lights.push([X(0), 2.6, Z(62), 0xff9a40, 1.5, 22]); occupy(-7, 7, 55, 69, 1); K.poi('fire pit', X(0), Z(65.4), 0);
    }
    {                                                                   // the tiki bar: a counter across a wide window, a thatched roof, bottles glowing behind, stools out in front
      room(14, 30, 58, 70, 3.4, C.bamboo, { n: [K.door(21, 8, 2.4)], e: [K.door(64, 2.6, 2.8)], s: [K.win(22, 5, 1.3, 2.6)] });
      thatch(14, 30, 58, 70, 4.0);
      bx(21, 0, 59.6, 8.4, 1.1, 0.9, C.wood); dc(16.6, 25.4, 1.1, 1.18, 59.1, 60.1, C.wood3);
      for (const x of [17.6, 19.8, 22, 24.2, 26.4]) bx(x, 0, 56.6, 0.7, 0.8, 0.7, C.red);
      for (const [x, c] of [[16, C.teal], [17.4, C.pink], [18.8, C.yellow], [20.2, C.teal], [21.6, C.pink], [23, C.yellow], [24.4, C.teal], [25.8, C.pink], [27.2, C.yellow]]) dc(x, x + 0.4, 1.5, 2.3, 69.2, 69.5, c, true);
      dc(15.2, 28.8, 1.3, 1.45, 69.1, 69.5, C.wood2);
      dc(20, 23, 4.5, 5.3, 57.2, 57.4, C.dark); dc(20.2, 22.8, 4.6, 5.2, 57.16, 57.22, C.yellow, true); dc(20.1, 20.35, 4.0, 4.5, 57.2, 57.4, C.wood2); dc(22.65, 22.9, 4.0, 4.5, 57.2, 57.4, C.wood2);   // the sign
      lamp(13, 56); lamp(31, 56); lights.push([X(22), 3.4, Z(60), 0xffb050, 1.3, 20]);
      occupy(12, 32, 55, 71, 1.5); K.poi('tiki bar', X(22), Z(64), 0);
    }
    {                                                                   // the volleyball court: lines in the sand, two posts, a net you can see across
      for (const [x0, x1, z0, z1] of [[36, 52, 56, 56.3], [36, 52, 69.7, 70], [36, 36.3, 56, 70], [51.7, 52, 56, 70], [43.9, 44.1, 56, 70]]) dc(x0, x1, 0.03, 0.06, z0, z1, C.white);
      for (const z of [55.6, 70.4]) bx(44, 0, z, 0.3, 2.5, 0.3, C.wood);
      dc(43.96, 44.04, 1.1, 2.4, 56, 70, C.white); dc(43.94, 44.06, 2.3, 2.4, 55.6, 70.4, C.red);
      umbrella(54, 60, C.red, C.white); umbrella(34, 66, C.teal, C.white);
      for (const [x, z] of [[33.4, 58.6], [33.4, 61.4]]) { bx(x, 0, z, 0.9, 0.4, 2.2, C.white); dc(x - 0.45, x + 0.45, 0.4, 0.5, z - 1.1, z + 1.1, C.blue); }
      occupy(34, 54, 54, 72, 0.5);
    }
    {                                                                   // the spawn pocket in the corner: a screen across the front, a bamboo wall on the side with a gap to get out by, a fence along the water
      tikiWall(46, 71, 71, 1.4, 3.6);
      wzs(72, 84, 48, 1.2, 0, 3.4, C.wood2, [{ at: 78.5, w: 4.4, sill: 0, top: 3.6 }]);
      for (let z = 73; z < 84; z += 1.6) dc(47.3, 47.7, 0, 4.2, z, z + 0.4, C.bamboo2);
      wzs(70, 84, 69.8, 0.3, 0, 1.3, C.bamboo);                          // the fence along the notch
      for (let z = 70.4; z < 84; z += 1.6) dc(69.5, 70.1, 0, 1.7, z, z + 0.3, C.bamboo2);
      umbrella(53, 80, C.yellow, C.coral); umbrella(63, 80, C.coral, C.yellow);
      lamp(67, 76, 3.4); lamp(55, 83, 3.4);
      rock(60, 60, 3.4, 3.2, 3.0, 0.3); rock(65, 64, 3.2, 2.6, 2.8, 1.3); rock(57, 64.5, 3.0, 2.2, 2.6, 2.2); bx(62, 3.2, 62, 2.4, 1.6, 2.2, C.rock2, 0.5);
      occupy(44, 72, 52, 84, 0);
    }
    // ── the east strip, upper half (x 52 → 84, z 0 → 52): the rock, the lifeguard tower, the nets, a stranded boat, cargo
    {
      bx(69, 0, 17, 14, 5.4, 14, C.rock);                                // the rock: a stair up its south face, a flag and a palm on top
      dc(61.7, 76.3, 0, 2.2, 9.7, 24.3, C.rock2); dc(62.4, 75.6, 4.4, 5.5, 10.4, 23.6, C.grass);
      for (const [x, z] of [[62.5, 17], [76.5, 17], [69, 9.5], [66, 24.5], [72.5, 24.5]]) dc(x - 0.9, x + 0.9, 2.2, 3.6, z - 0.9, z + 0.9, C.rock);
      stairs(69, 34.925, 'N', 5.4, 3.4, C.rock, 0.95, 0.45);
      dc(72.9, 73.1, 5.4, 9.4, 12.9, 13.1, C.white); dc(73.1, 75.4, 8.2, 9.3, 12.95, 13.05, C.red);
      occupy(60, 78, 8, 36, 1); K.poi('the rock', X(69), Z(17), 5.4);
    }
    {                                                                   // the lifeguard tower: stilts, a deck, a canopy, a stair up from the south
      for (const [x, z] of [[56.4, 34.4], [61.6, 34.4], [56.4, 39.6], [61.6, 39.6]]) bx(x, 0, z, 0.5, 4.2, 0.5, C.white);
      for (let y = 0.6; y < 4; y += 1.2) dc(56.15, 61.85, y, y + 0.3, 34.15, 34.65, C.red);
      slab(56, 62, 34, 40, 4.5, 0.3, C.white);
      wxs(56, 62, 34.15, 0.25, 4.5, 1.0, C.red); wxs(56, 62, 39.85, 0.25, 4.5, 1.0, C.white, [{ at: 59, w: 3.4, sill: 0, top: 3 }]); wzs(34, 40, 56.15, 0.25, 4.5, 1.0, C.white);
      wzs(34, 40, 61.7, 0.3, 4.5, 2.3, C.white, [K.win(37, 3, 0.7, 2.0)]);
      for (const [x, z] of [[56.2, 34.2], [61.8, 34.2], [56.2, 39.8], [61.8, 39.8]]) dc(x - 0.12, x + 0.12, 4.5, 7.0, z - 0.12, z + 0.12, C.red);
      for (let i = 0; i < 6; i++) dc(55.4 + i * 1.2, 56.6 + i * 1.2, 7.0, 7.25, 33.4, 40.6, i % 2 ? C.white : C.red);
      stairs(59, 48.4, 'N', 4.5, 3, C.wood, 0.95, 0.45);
      occupy(54, 64, 32, 50, 1); K.poi('lifeguard tower', X(59), Z(37), 4.5);
    }
    {                                                                   // nets drying on a frame, a stranded boat, cargo
      for (const x of [72.5, 76, 79.5]) bx(x, 0, 31, 0.35, 2.6, 0.35, C.wood2);
      dc(72.4, 79.7, 2.4, 2.6, 30.9, 31.1, C.wood2);
      for (let x = 72.9; x < 79.4; x += 0.7) dc(x, x + 0.5, 0.8, 2.4, 30.97, 31.03, 0x6aa0a0);
      for (const x of [73.4, 75.2, 77.6]) dc(x, x + 0.5, 1.2, 1.4, 30.9, 31.1, C.coral);
      bx(80, 0, 42, 6, 0.9, 2.2, C.blue, 0.35); dc(78.2, 81.8, 0.9, 0.96, 41.5, 42.5, C.wood3, false); dc(77.4, 78.1, 0.9, 1.6, 40.6, 40.9, C.wood);
      crate(57, 6, 0.2); crate(59.6, 5.6, -0.3); crate(57.6, 8.6, 0.1, 1.8, 0x7a5a30); barrel(64, 6.5); barrel(65.8, 7.8, 0x2a7a8a);
      occupy(70, 84, 28, 46, 1); occupy(54, 68, 3, 10, 0.5);
    }
    // ── the west strip, upper half (x -84 → -52, z 0 → 52): a row of cabanas on a boardwalk, picnic tables, a stone arch, a windsock
    {
      for (const [z0, z1] of [[6, 16], [21, 31], [36, 46]]) {
        const zc = (z0 + z1) / 2;
        hut(-82, -72, z0, z1, { e: [K.door(zc, 2.8, 2.8)], n: [K.win(-77, 2.2, 1.1, 2.4)], s: [K.win(-77, 2.2, 1.1, 2.4)] }, z0 === 21 ? C.bamboo2 : C.bamboo);
        dc(-72, -69.6, 0, 0.35, z0 + 1, z1 - 1, C.wood3); dc(-71.9, -71.6, 0.35, 2.2, z0 + 1.1, z0 + 1.4, C.wood2); dc(-71.9, -71.6, 0.35, 2.2, z1 - 1.4, z1 - 1.1, C.wood2);
        dc(-72.4, -69.2, 2.2, 2.45, z0 + 1, z1 - 1, C.red);                                   // an awning over the porch
        dc(-71.2, -70.4, 1.0, 1.5, zc - 0.2, zc + 0.2, C.dark);                                // a sign by the door
        lamp(-69.2, z0 + 0.6, 3.0);
      }
      dc(-69, -64, 0.03, 0.08, 4, 50, C.wood3); for (let z = 4; z < 50; z += 2) dc(-69, -64, 0.08, 0.1, z, z + 0.06, C.wood2);
      for (const z of [11, 26, 41]) { bx(-61, 0, z, 3.2, 0.9, 1.3, C.wood); dc(-62.6, -59.4, 0.9, 0.98, z - 0.65, z + 0.65, C.wood3); for (const f of [-1, 1]) dc(-62.4, -59.6, 0, 0.5, z + f * 1.1 - 0.2, z + f * 1.1 + 0.2, C.wood2); occupy(-63, -59, z - 2, z + 2, 0.5); }
      bx(-56.4, 0, 21.2, 2.4, 4.2, 2.4, C.rock); bx(-56.4, 0, 26.8, 2.4, 4.2, 2.4, C.rock2); bx(-56.4, 4.2, 24, 2.8, 1.4, 8.6, C.rock); dc(-57.4, -55.4, 5.6, 5.9, 20.6, 27.4, C.grass);
      occupy(-58, -54.5, 19.5, 28.5, 1); K.poi('stone arch', X(-56.4), Z(24), 0);
      dc(-61.1, -60.9, 0, 5.6, 50.4, 50.6, C.wood2); dc(-60.9, -58.6, 5.0, 5.55, 50.45, 50.55, C.red); dc(-58.6, -57.0, 5.1, 5.5, 50.45, 50.55, C.white);
      occupy(-84, -69, 4, 48, 0);
    }
    // ── the docks and the sandbar: the south one, then the jetty out to the islet
    {                                                                   // the sandbar and the hut on it, with a beacon
      hut(26, 34, 29, 37, { s: [K.door(30, 2.8, 2.8)], w: [K.win(33, 2, 1.1, 2.3)] }, C.white, 3.0);
      bx(30, 3.6, 33, 0.9, 5.2, 0.9, C.white); dc(29.55, 30.45, 5.0, 5.4, 32.55, 33.45, C.red); dc(29.4, 30.6, 8.8, 9.6, 32.4, 33.6, C.lantern, true); dc(29.2, 30.8, 9.6, 9.8, 32.2, 33.8, C.red);
      bx(37, 0, 28.5, 4.4, 0.8, 1.6, C.coral, 0.6); dc(35.2, 38.8, 0.8, 0.86, 27.9, 29.1, C.wood3);
      occupy(22, 40, 26, 52, 0.5); K.poi('sandbar hut', X(28), Z(33), 0);
    }
    {                                                                   // the south jetty: planks, posts with lamps, a string of lights, cargo to take cover behind
      for (let z = 19; z < 52; z += 3) for (const x of [-5.15, 5.15]) dc(x - 0.17, x + 0.17, -1.4, 1.5, z, z + 0.34, C.wood2);
      for (const z of [24, 38, 50]) for (const x of [-4.8, 4.8]) lamp(x, z, 3.0);
      for (let z = 24; z < 50; z += 1.2) { const sag = Math.sin((z - 24) % 14 / 14 * Math.PI) * 0.5; dc(-4.84, -4.76, 3.0 - sag, 3.04 - sag, z, z + 1.2, C.rope); dc(-0.1, 0.1, 3.3 - sag, 3.5 - sag, z, z + 0.2, z % 2.4 < 1.2 ? C.lantern : C.pink, true); dc(4.76, 4.84, 3.0 - sag, 3.04 - sag, z, z + 1.2, C.rope); }
      crate(-2.4, 34, 0.1); crate(2.6, 36.8, -0.2); crate(-2.6, 41, 0.3, 1.8, 0x7a5a30); barrel(3.2, 30); barrel(-3.4, 45.4, 0x2a7a8a);
      dc(-1, 1, 0.02, 0.08, 20, 24, C.rope); K.poi('jetty', X(0), Z(35), 0);
    }
    // ── the islet, the half z > 0: palms, benches, lamps, an anchor, a stack of crates
    {
      palm(13, 12, 0.4); palm(-13, 12, -0.4);
      for (const x of [-13, 13]) { bx(x, 0, 4, 0.8, 0.5, 3.4, C.wood); dc(x - 0.4, x + 0.4, 0.5, 0.56, 2.3, 5.7, C.wood3); }
      lamp(15.6, 15.6, 3.4); lamp(-15.6, 15.6, 3.4);
      crate(13.4, 15.4, 0.3, 1.8); crate(-14, 15.6, -0.2, 2.0);
      dc(10.8, 11.6, 0.02, 0.5, 6.6, 7.0, C.dark); dc(10.8, 12.4, 0.02, 0.12, 6.4, 7.2, C.dark);
      occupy(-18, 18, 0, 18, 0);
    }
    // ── the grove: the rest of the palms where there is room for them, never on the piers or the spawn, never in the way
    {
      let n = 0;
      for (let i = 0; i < 600 && n < 16; i++) {
        const x = (rnd() * 2 - 1) * 82, z = 2 + rnd() * 82;
        const ax = X(x), az = Z(z);
        if (!landAround(ax, az, 3.2) || !free(x, z, 2.2)) continue;
        if (x > 40 && z > 68) continue;
        palm(x, z, (rnd() - 0.5) * 0.8); n++;
      }
      for (let i = 0, k = 0; i < 900 && k < 70; i++) {                     // small things on the sand: shrubs in clumps, driftwood, shells, starfish, coral bits
        const x = (rnd() * 2 - 1) * 82, z = 2 + rnd() * 82;
        if (!landAround(X(x), Z(z), 2.0) || !free(x, z, 0.6)) continue;
        if (x > 40 && z > 68) continue;
        const r = rnd(); k++;
        if (r < 0.28) { bush(x, z, 1 + rnd() * 0.8); for (let j = 0; j < 2; j++) bush(x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4, 0.7); }
        else if (r < 0.5) { const hh = hostAt(X(x), 0, Z(z), rnd() * 6.28); dbox(hh, 0, 0.22, 0, 2.2 + rnd() * 2.2, 0.38, 0.4, 0x8a7a6a); dbox(hh, 0.4, 0.5, 0.1, 0.9, 0.25, 0.25, 0x7a6a5a); }
        else if (r < 0.75) { const hh = hostAt(X(x), 0, Z(z), rnd() * 6.28); for (let j = 0; j < 3; j++) dbox(hh, (rnd() - 0.5) * 1.6, 0.05, (rnd() - 0.5) * 1.6, 0.34, 0.1, 0.26, j % 2 ? C.white : C.pink); }
        else if (r < 0.9) { const hh = hostAt(X(x), 0, Z(z), rnd() * 6.28); dbox(hh, 0, 0.04, 0, 0.9, 0.07, 0.2, C.coral); dbox(hh, 0, 0.045, 0, 0.2, 0.07, 0.9, C.coral); }
        else { const hh = hostAt(X(x), 0, Z(z), rnd() * 6.28); dbox(hh, 0, 0.3, 0, 0.5, 0.6, 0.5, C.coral); dbox(hh, 0.3, 0.2, 0.2, 0.4, 0.4, 0.4, 0xff9a8a); dbox(hh, -0.3, 0.25, -0.1, 0.4, 0.5, 0.4, C.pink); }
      }
      // a hammock slung between two of them by the boat shed
      dc(-36.4, -30.2, 1.2, 1.3, 60, 61, C.pink); dc(-36.6, -36.3, 0, 3.4, 60.2, 60.5, C.trunk); dc(-30.3, -30.0, 0, 3.4, 60.2, 60.5, C.trunk);
    }
  };
  half(1); half(-1);

  // ── the middle, once: the lighthouse on the islet, in a keeper's house you can walk round the inside of and climb over the roof of
  K.room(-9, 9, -9, 9, 0, 4.4, C.white, { n: [K.door(0, 3.6, 3.4)], s: [K.door(0, 3.6, 3.4)], e: [K.door(0, 3.6, 3.4)], w: [K.door(0, 3.6, 3.4)] }, 0.8);
  K.slab(-9, 9, -9, 9, 4.8, 0.4, C.grey);
  K.box(0, 0, 0, 6.4, 4.8, 6.4, C.white);
  K.box(0, 4.8, 0, 6.0, 21.2, 6.0, C.white);                          // the tower, standing on every line between the spawns
  for (let i = 0; i < 5; i++) deco(-3.35, 3.35, 4.8 + i * 4.2, 4.8 + (i + 1) * 4.2 - 0.02, -3.35, 3.35, i % 2 ? C.white : C.red);
  deco(-3.5, 3.5, 4.8, 5.2, -3.5, 3.5, C.dark);
  for (const [dx, dz, w, d] of [[0, 3.04, 1.0, 0.1], [0, -3.04, 1.0, 0.1], [3.04, 0, 0.1, 1.0], [-3.04, 0, 0.1, 1.0]]) for (const y of [9, 14, 19]) deco(dx - w / 2, dx + w / 2, y, y + 1.6, dz - d / 2, dz + d / 2, C.dark);
  deco(-4.6, 4.6, 24.8, 25.3, -4.6, 4.6, C.dark); deco(-4.2, 4.2, 25.3, 25.6, -4.2, 4.2, C.red);              // the gallery of the lantern room
  deco(-2.6, 2.6, 25.6, 28.4, -2.6, 2.6, 0xfff0b0, true);                                                  // the lantern itself
  for (const [dx, dz] of [[-2.7, -2.7], [2.7, -2.7], [-2.7, 2.7], [2.7, 2.7]]) deco(dx - 0.14, dx + 0.14, 25.6, 28.4, dz - 0.14, dz + 0.14, C.dark);
  for (let i = 0; i < 5; i++) deco(-3.0 + i * 0.5, 3.0 - i * 0.5, 28.4 + i * 0.7, 29.1 + i * 0.7, -3.0 + i * 0.5, 3.0 - i * 0.5, C.red);
  deco(-0.1, 0.1, 31.9, 34.0, -0.1, 0.1, C.dark);
  K.stairs(0, 17.55, 'N', 4.8, 3.4, C.grey, 0, 0.9, 0.48); K.stairs(0, -17.55, 'S', 4.8, 3.4, C.grey, 0, 0.9, 0.48);
  K.wx(-9, 9, 8.85, 0.3, 4.8, 1.1, C.white, [{ at: 0, w: 3.6, sill: 0, top: 3 }]); K.wx(-9, 9, -8.85, 0.3, 4.8, 1.1, C.white, [{ at: 0, w: 3.6, sill: 0, top: 3 }]);
  K.wz(-9, 9, 8.85, 0.3, 4.8, 1.1, C.white); K.wz(-9, 9, -8.85, 0.3, 4.8, 1.1, C.white);
  deco(-9.2, 9.2, 4.2, 4.8, -9.2, 9.2, C.red);                                                              // a red band round the top of the house
  for (const [x, z] of [[-9.2, -9.2], [9.2, -9.2], [-9.2, 9.2], [9.2, 9.2]]) deco(x - 0.5, x + 0.5, 0, 4.8, z - 0.5, z + 0.5, C.grey);
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) deco(sx * 5 - 0.4, sx * 5 + 0.4, 4.8, 5.3, sz * 5 - 0.4, sz * 5 + 0.4, C.dark); }
  K.poi('lighthouse deck', 6, 6, 4.8);
  lights.push([0, 26.5, 0, 0xffe6a0, 1.7, 70]);
  // the beam: a long soft cone out of the lantern, turned by the scenery
  {
    const grp = new THREE.Group(); grp.position.set(0, 27, 0);
    for (const dir of [1, -1]) for (const L of [150, 115, 85, 58, 36]) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }); mat.fog = false;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.4, L * 0.085, L, 16, 1, true), mat); cone.rotation.z = dir * Math.PI / 2; cone.position.x = dir * L / 2; grp.add(cone);
    }
    G.add(grp); _IRR.atoll.beam = grp;
  }
  // the docks: a walk out into the lagoon, a wide end with a house on it, a ladder to its roof, cargo and a davit; one to the east, one to the west
  for (const s of [1, -1]) {
    const hx0 = s > 0 ? 35.2 : -40.8, hx1 = s > 0 ? 40.8 : -35.2;
    K.room(hx0, hx1, -3, 3, 0, 3.2, C.red, { [s > 0 ? 'e' : 'w']: [K.door(0, 2.6, 2.8)], [s > 0 ? 'w' : 'e']: [K.win(0, 2.4, 1.1, 2.4)], n: [K.win((hx0 + hx1) / 2, 2.2, 1.1, 2.4)] }, 0.7);
    K.slab(hx0, hx1, -3, 3, 3.8, 0.4, C.white); deco(hx0 - 0.5, hx1 + 0.5, 3.5, 3.7, -3.5, 3.5, C.thatch2);
    addGridLadder(name, (hx0 + hx1) / 2, -3.1, Math.PI, 0, 3.8, 1.15);
    for (let x = Math.min(s * 42, s * 52); x < Math.max(s * 42, s * 52) - 1; x += 3) for (const z of [-4.15, 4.15]) deco(x, x + 0.34, -1.4, 1.6, z - 0.17, z + 0.17, C.wood2);
    for (const z of [-8.15, 8.15]) for (let x = Math.min(s * 34, s * 42); x < Math.max(s * 34, s * 42); x += 2.6) deco(x, x + 0.34, -1.4, 1.5, z - 0.17, z + 0.17, C.wood2);
    K.box(s * 38, 0, -6.4, 2.2, 2.0, 2.2, 0x8a6a3a, 0.2); K.box(s * 38, 0, 6.4, 2.2, 2.0, 2.2, 0x7a5a30, -0.15); K.box(s * 40.4, 0, 6.8, 1.8, 1.6, 1.8, 0x8a6a3a, 0.4);
    addExplosiveBarrel(name, s * 36, -6.6, 0xcc4422); addExplosiveBarrel(name, s * 36.2, 6.6, 0x2a7a8a);
    K.box(s * 44, 0, -3.6, 0.6, 5.2, 0.6, C.wood2); deco(s * 44 - 0.3, s * 44 + 0.3, 5.0, 5.3, -3.6, -1.2, C.wood2); deco(s * 44 - 0.04, s * 44 + 0.04, 2.2, 5.0, -1.3, -1.2, C.rope);
    for (const x of [s * 46.5, s * 49.5]) for (const z of [-3.8, 3.8]) deco(x - 0.2, x + 0.2, 0, 2.4, z - 0.2, z + 0.2, C.wood2, false);
    // a dinghy tied up beside the walk (nothing to stand on: it is for the eye)
    const bt = hostAt(s * 46, -1.2, s > 0 ? 7.2 : -7.2, 0.05 * s);
    dbox(bt, 0, 0.35, 0, 5.4, 0.7, 2.0, C.blue); dbox(bt, 0, 0.72, 0, 5.0, 0.06, 1.6, C.wood3); dbox(bt, 0, 0.75, -1.0, 5.4, 0.3, 0.1, C.white); dbox(bt, 0, 0.75, 1.0, 5.4, 0.3, 0.1, C.white);
    deco(s * 42 - 0.2, s * 42 + 0.2, 0, 3.4, 5.4, 5.8, C.wood2); deco(s * 42 - 0.2, s * 42 + 0.2, 3.4, 3.9, 5.2, 6.0, C.lantern, true);
    lights.push([s * 38, 4.6, 0, 0xffc070, 1.1, 20]);
    K.poi(s > 0 ? 'east dock' : 'west dock', s * 38, 0, 0);
  }
  for (const [bx0, bz0] of [[-30, -10], [-44, 22], [-12, 30], [30, 12], [44, -22], [12, -30], [-24, -44], [24, 44], [-60, -96], [60, 96], [118, -30], [-118, 30]]) {    // buoys, bobbing in place (they are for the eye)
    deco(bx0 - 0.4, bx0 + 0.4, -1.5, -0.8, bz0 - 0.4, bz0 + 0.4, C.red); deco(bx0 - 0.42, bx0 + 0.42, -1.1, -0.95, bz0 - 0.42, bz0 + 0.42, C.white); deco(bx0 - 0.05, bx0 + 0.05, -0.8, 0.5, bz0 - 0.05, bz0 + 0.05, C.dark); deco(bx0 - 0.15, bx0 + 0.15, 0.5, 0.8, bz0 - 0.15, bz0 + 0.15, C.yellow, true);
  }
  for (const [rx, rz] of [[-30, 34], [30, -34]]) {                                                              // a diving raft: planks on barrels, a ladder
    deco(rx - 3, rx + 3, -1.6, -0.9, rz - 3, rz + 3, C.blue); deco(rx - 3.2, rx + 3.2, -0.9, -0.75, rz - 3.2, rz + 3.2, C.wood3); deco(rx + 3.2, rx + 3.4, -1.6, 0.3, rz - 0.6, rz - 0.4, C.grey); deco(rx + 3.2, rx + 3.4, -1.6, 0.3, rz + 0.4, rz + 0.6, C.grey); deco(rx + 3.2, rx + 3.4, 0.1, 0.3, rz - 0.6, rz + 0.6, C.grey);
  }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, rr = 128 + rnd() * 40, x = Math.cos(a) * rr * 1.1, z = Math.sin(a) * rr * 0.8; deco(x - 2, x + 2, -1.6, -1.1 + rnd() * 0.4, z - 2, z + 2, i % 2 ? 0xd8a070 : 0xc8e0e0); }   // a reef round the outside, just under the surface
  for (const [x, y, z, c, i, r] of lights) light(x, y, z, c, i, r);
  K.spawn(ATOLL_SPAWN.ally, ATOLL_SPAWN.enemy);
  MAP_BOT_BOUNDS[name] = { halfX: 110, halfZ: 84 };
  MAP_VOID[name] = { halfX: 116, halfZ: 90, rects: floor, killY: -6, far: 160 };
  done(0x7fc4f0);
}

_BESPOKE.atoll = buildAtollLayout;

_SCN.atoll = (K) => {
  // the sea to the horizon; far off, a ring of islands (one of them with a smoking cone), a sailboat, the sun low and warm, gulls circling the lighthouse
  const isle = (x, z, r, h, c, cone) => {
    const g = new THREE.Group(); g.position.set(x, -2, z);
    const base = K.mesh(new THREE.CylinderGeometry(r, r * 1.5, 8, 9), K.flat(0xd8c288), 0, 3, 0, g); base.scale.y = 0.7;
    K.mesh(new THREE.ConeGeometry(r * 0.78, h, 8), K.flat(c), 0, 6 + h / 2 - 1, 0, g);
    if (cone) { K.mesh(new THREE.CylinderGeometry(r * 0.1, r * 0.2, 1.2, 8), K.glow(0xff7a2a), 0, 6 + h - 0.8, 0, g); K.mesh(new THREE.SphereGeometry(r * 0.35, 8, 6), K.veil(0xcfcfd4, 0.5), 0, 6 + h + 2.6, 0, g); }
    for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.4; K.mesh(new THREE.BoxGeometry(1.2, 6, 1.2), K.flat(0x3a6a34), Math.cos(a) * r * 0.9, 9, Math.sin(a) * r * 0.9, g); K.mesh(new THREE.BoxGeometry(5, 0.4, 1.4), K.flat(0x2f9a45), Math.cos(a) * r * 0.9, 12.2, Math.sin(a) * r * 0.9, g); }
    K.group.add(g);
  };
  isle(-300, -260, 34, 46, 0x4a7a3a, false); isle(330, -220, 28, 38, 0x3d6e34, false); isle(-380, 150, 40, 70, 0x5a4a44, true);
  isle(120, 400, 30, 40, 0x4a7a3a, false); isle(-120, -420, 22, 28, 0x3d6e34, false); isle(430, 190, 18, 22, 0x4a7a3a, false);
  const sunPos = [300, 165, -215];                                      // where the sky's own glow is (azimuth 0.95, 24 degrees up): the disc sits in it
  K.mesh(new THREE.CircleGeometry(26, 28), K.glow(0xfff2d0), ...sunPos).lookAt(0, 0, 0);
  const sail = new THREE.Group(); sail.position.set(210, -1.4, 250);
  K.mesh(new THREE.BoxGeometry(18, 3, 5), K.flat(0xf4f0e6), 0, 1.5, 0, sail); K.mesh(new THREE.BoxGeometry(18.4, 0.8, 5.4), K.flat(0xd8402e), 0, 2.4, 0, sail);
  K.mesh(new THREE.BoxGeometry(0.5, 22, 0.5), K.flat(0x7a4e2a), 0, 12, 0, sail); K.mesh(new THREE.BoxGeometry(0.2, 18, 9), K.flat(0xfff6e4), 0, 12, 1.0, sail);
  K.group.add(sail);
  const birds = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); K.mesh(new THREE.BoxGeometry(1.6, 0.1, 0.4), K.flat(0xf2f2f2), -0.7, 0, 0, g).rotation.z = 0.35; K.mesh(new THREE.BoxGeometry(1.6, 0.1, 0.4), K.flat(0xf2f2f2), 0.7, 0, 0, g).rotation.z = -0.35;
    g.userData = { r: 30 + K.rnd() * 60, y: 34 + K.rnd() * 26, sp: 0.18 + K.rnd() * 0.16, ph: K.rnd() * 6.28 }; K.group.add(g); birds.push(g);
  }
  K.anim((dt, t) => {
    const A = _IRR.atoll;
    A.waves.forEach((w, i) => { w.offset.x += dt * (0.006 + i * 0.004); w.offset.y += dt * 0.004; });
    if (A.beam) A.beam.rotation.y += dt * 0.55;
    sail.position.y = -1.4 + Math.sin(t * 0.5) * 0.25; sail.rotation.z = Math.sin(t * 0.4) * 0.03;
    birds.forEach((g, i) => { const u = g.userData, a = t * u.sp + u.ph; g.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 0.7 + i) * 2, Math.sin(a) * u.r); g.rotation.y = -a; g.children[0].rotation.z = 0.35 + Math.sin(t * 6 + i) * 0.35; g.children[1].rotation.z = -0.35 - Math.sin(t * 6 + i) * 0.35; });
  });
};

Object.assign(MUSIC_FOR_MAP, {
  atoll: 'tropic', sky_arena: 'heaven', dreamscape: 'heaven', shipyard: 'industry', battleground: 'arena', neon_tokyo: 'neon', cyber: 'neon',
  space: 'drift', orbital_station: 'drift', gravity_lab: 'drift', blank: 'groove', urban: 'groove', duel_grid: 'groove', duel_crossroads: 'groove',
  duel_pillars: 'groove', duel_platform: 'groove', duel_alley: 'groove', duel_cells: 'groove', duel_loft: 'groove', duel_yard: 'groove',
  warehouse: 'industry', refinery: 'industry', cargo_belts: 'industry', volcano: 'forge', magma_rise: 'forge', foundry: 'forge', forest: 'jungle',
  vietnam: 'jungle', overgrowth: 'jungle', biosphere: 'jungle', flying_moai: 'jungle', desert: 'frontier', temple: 'frontier', arena: 'frontier',
  train: 'frontier', tundra: 'frost', holiday: 'sleigh', chernobyl: 'dread', sewer: 'dread', labyrinth: 'dread', doomsday: 'dread', lockdown: 'dread',
  laser_vault: 'dread', trenches: 'march', pearl_harbor: 'march', carrier: 'march', pyongyang: 'march', carnival: 'circus', pinball_arcade: 'circus',
  traffic_cone_republic: 'circus', opera: 'lounge', studio: 'lounge', titanic: 'lounge', supermarket: 'lounge', glassworks: 'lounge',
  airport: 'lounge', skydock: 'storm', storm_pier: 'storm', big_harbor: 'storm', gale_peaks: 'storm', big_arena: 'arena', super_arena: 'arena',
});

function buildWarehouseLayout() {
  const name = 'warehouse', K = _bkBegin(name, 100, 120, 0x6d6a64);
  const wallC = 0x6f7d86, rackC = 0x8a5a2a, rackB = 0x3a5a8a, off = 0xb8b2a4, TOP = 4.6;
  K.wx(-50, 50, -59.6, 0.8, 0, 10, wallC); K.wx(-50, 50, 59.6, 0.8, 0, 10, wallC); K.wz(-60, 60, -49.6, 0.8, 0, 10, wallC); K.wz(-60, 60, 49.6, 0.8, 0, 10, wallC);
  for (const x of [-40, -28, -16, 16, 28, 40]) for (const [z0, z1] of [[-34, -18], [-13, 13], [18, 34]]) {   // rack rows
    K.box(x, 0, (z0 + z1) / 2, 3.2, 4.0, z1 - z0, x % 24 === 16 || x === -40 ? rackC : rackB).userData.warehouseRack=true;
  }
  // the office
  K.room(-9, 9, -14, 14, 0, 4.2, off, { n: [K.door(0)], s: [K.door(0)], w: [K.door(-7), K.door(7)], e: [K.door(-7), K.door(7)] });
  K.wx(-8.2, 8.2, 0, 0.6, 0, 4.2, off, [K.door(4, 3)]);
  K.stairs(-6.5, -12, 'S', TOP, 3, 0x5a5048, 0, 1.0, TOP / 11);
  _bkSlabHole(K, -9, 9, -14, 14, TOP, 0.4, 0x9a9488, { x0: -8.2, x1: -4.8, z0: -12.6, z1: -0.4 });
  K.wx(-9, 9, -13.85, 0.3, TOP, 1.1, 0x6a6a6a); K.wx(-9, 9, 13.85, 0.3, TOP, 1.1, 0x6a6a6a);
  const bridgeGap = [{ at: 0, w: 4, sill: 0, top: 9 }];                                                // where the bridges come in
  K.wz(-14, 14, -8.85, 0.3, TOP, 1.1, 0x6a6a6a, bridgeGap); K.wz(-14, 14, 8.85, 0.3, TOP, 1.1, 0x6a6a6a, bridgeGap);
  K.box(4, TOP, 6, 3, 1.1, 1.2, 0x7a5a38); K.box(-3, TOP, 8, 1.6, 1.0, 3, 0x7a5a38);
  // catwalks and the bridges to the office
  for (const sx of [-1, 1]) {
    K.slab(sx > 0 ? 44.5 : -49.2, sx > 0 ? 49.2 : -44.5, -31.5, 31.5, TOP, 0.4, 0x7a7e82);
    K.wz(-31.5, 31.5, sx * 44.7, 0.3, TOP, 1.1, 0x4a4a4a);
    K.stairs(sx * 47, -44, 'S', TOP, 3, 0x5a5048, 0, 1.0, TOP / 13);
    K.stairs(sx * 47, 44, 'N', TOP, 3, 0x5a5048, 0, 1.0, TOP / 13);
    K.slab(sx > 0 ? 9 : -44.5, sx > 0 ? 44.5 : -9, -1.6, 1.6, TOP, 0.4, 0x7a7e82);
    K.wx(sx > 0 ? 9 : -44.5, sx > 0 ? 44.5 : -9, -1.55, 0.3, TOP, 1.1, 0x4a4a4a); K.wx(sx > 0 ? 9 : -44.5, sx > 0 ? 44.5 : -9, 1.55, 0.3, TOP, 1.1, 0x4a4a4a);
  }
  // floor cover and the docks
  [[-22, -26], [22, 26], [-34, 6], [34, -6], [10, -30], [-10, 30], [0, -20], [0, 22]].forEach(([x, z], i) => { K.box(x, 0, z, 2.4, 2.0, 2.4, 0x8a6a3a); K.box(x + 2.8, 0, z + 0.4, 2, 1.5, 2, 0x7a5a30); if (i % 2) K.box(x, 2.0, z, 1.6, 1.4, 1.6, 0x7a5a30, 0.4); });
  const cont = (x, z, rot, c) => K.box(x, 0, z, 2.6, 2.6, 6.2, c, rot);
  [[-44, 41, 0, 0xb83a2a], [-38, 41, 0, 0x2a5aa8], [38, 41, 0, 0xd88a2a], [44, 41, 0, 0x3a8a4a], [-44, -41, 0, 0x2a5aa8], [-38, -41, 0, 0xb83a2a], [38, -41, 0, 0x3a8a4a], [44, -41, 0, 0xd88a2a]].forEach(([x, z, r, c]) => cont(x, z, r, c));
  for (const z of [-51, 51]) for (const x of [-32, -20, 20, 32]) K.box(x, 0, z + (z > 0 ? 3.6 : -3.6), 5, 1.2, 1.4, 0x5a5f66);   // dock benches
  MAP_SPAWNS[name] = { ally: { x0: -14, x1: 14, z0: 47, z1: 57 }, enemy: { x0: -14, x1: 14, z0: -57, z1: -47 } };
  MAP_GROUPS[name]._skyColor = 0x8fa2b4;
}

// 🏙️ Urban: two streets crossing at a plaza, four blocks of buildings you can walk through and climb to the roof.
function buildUrbanLayout() {
  const name = 'urban', K = _bkBegin(name, 150, 150, 0x4a4d52);
  const brick = 0x8a6f5d, blue = 0x6f7b86, sand = 0xb8a888, wallC = 0x5a5f66;
  K.wx(-75, 75, -74.6, 0.8, 0, 9, wallC); K.wx(-75, 75, 74.6, 0.8, 0, 9, wallC); K.wz(-75, 75, -74.6, 0.8, 0, 9, wallC); K.wz(-75, 75, 74.6, 0.8, 0, 9, wallC);
  // four blocks: a tall building on the corner nearest the plaza, a shop further out, an alley wall and a yard
  const block = (sx, sz, k) => {
    const X = (a, b) => sx > 0 ? [a, b] : [-b, -a], Z = (a, b) => sz > 0 ? [a, b] : [-b, -a];
    const [ax0, ax1] = X(14, 40), [az0, az1] = Z(14, 34);
    _bkBuilding(K, ax0, ax1, az0, az1, { floors: 2, color: k % 2 ? brick : blue, doors: ['n', 's', 'e', 'w'] });
    const [bx0, bx1] = X(48, 64), [bz0, bz1] = Z(16, 30);
    _bkBuilding(K, bx0, bx1, bz0, bz1, { floors: 1, color: k % 2 ? sand : brick, doors: ['w', 'e'] });
    const [cx0, cx1] = X(16, 34), [cz0, cz1] = Z(42, 56);
    _bkBuilding(K, cx0, cx1, cz0, cz1, { floors: 1, color: k % 2 ? blue : sand, doors: ['n', 's'] });
    const [dx0, dx1] = X(44, 66), [dz0, dz1] = Z(42, 54);
    K.box((dx0 + dx1) / 2, 0, (dz0 + dz1) / 2, dx1 - dx0, 2.6, 1.2, wallC); K.box(X(52, 52)[0], 0, Z(48, 48)[0], 1.4, 1.4, 6, 0x5a4a3a);
  };
  block(1, 1, 0); block(-1, 1, 1); block(1, -1, 1); block(-1, -1, 0);
  // the plaza: a fountain, planters and a kiosk
  K.box(0, 0, 0, 8, 0.9, 8, 0x8a8a84); K.box(0, 0.9, 0, 3, 2.2, 3, 0x9a9a94);
  for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) K.box(x, 0, z, 3, 1.1, 3, 0x5a6a3a);
  K.room(-4, 4, 10.5, 15, 0, 3.2, 0xd8a050, { n: [K.door(0, 2.6, 2.8)], s: [K.win(0, 2.4, 1.1, 2.2)] });
  // cars and barricades along the roads
  const car = (x, z, r, c) => _bkCar(K, x, z, r, c);
  [[-5, -30, 0, 0xb83a2a], [5, 38, 0, 0x2a5aa8], [-4, 24, 0.2, 0xd8c8a0], [4, -42, -0.2, 0x3a8a4a], [-40, 4, 1.57, 0xb83a2a], [44, -5, 1.57, 0xd88a2a], [-28, -4, 1.4, 0x2a5aa8], [30, 5, 1.7, 0x5a5f66]].forEach(([x, z, r, c]) => car(x, z, r, c));
  for (const [x, z, r] of [[-8, 52, 0], [8, 52, 0], [-8, -52, 0], [8, -52, 0]]) K.box(x, 0, z, 9, 1.2, 1.2, 0xc8a850, r);   // jersey barriers
  for (const z of [64, -64]) for (const x of [-26, 26]) K.box(x, 0, z, 6, 1.6, 2, 0x6a7a5a);
  _bkTruck(K, -22, 60, 0.3, 0xe8e2d0); _bkTruck(K, 22, -60, -0.3, 0xd8a050);
  MAP_SPAWNS[name] = { ally: { x0: -18, x1: 18, z0: 58, z1: 70 }, enemy: { x0: -18, x1: 18, z0: -70, z1: -58 } };
  MAP_GROUPS[name]._skyColor = 0x8fa2b4;
}

// ✈️ Airport: a two-storey terminal with an atrium across the middle, an apron with parked jets on each side
// of it, a hangar with a jet inside, and a control tower.
function buildAirportLayout() {
  const name = 'airport', K = _bkBegin(name, 160, 140, 0x6e7378);
  const glass = 0xbfd8e8, wallC = 0xc4c9cf, TOP = 4.6, roofC = 0x8a9299;
  K.wx(-80, 80, -69.6, 0.8, 0, 8, 0x8a9096); K.wx(-80, 80, 69.6, 0.8, 0, 8, 0x8a9096); K.wz(-70, 70, -79.6, 0.8, 0, 8, 0x8a9096); K.wz(-70, 70, 79.6, 0.8, 0, 8, 0x8a9096);
  // the terminal: ground floor, atrium hole, a walkway round it, roof
  const tx0 = -48, tx1 = 48, tz0 = -14, tz1 = 14;
  const doors = [-36, -18, 0, 18, 36].map(x => K.door(x, 4, 3.6)), wins = [-27, -9, 9, 27, -45, 45].map(x => K.win(x, 3, 1.1, 3));
  K.wx(tx0, tx1, tz0 + 0.4, 0.8, 0, 4.2, wallC, [...doors, ...wins]); K.wx(tx0, tx1, tz1 - 0.4, 0.8, 0, 4.2, wallC, [...doors, ...wins]);
  K.wz(tz0 + 0.8, tz1 - 0.8, tx0 + 0.4, 0.8, 0, 4.2, wallC, [K.door(0, 3.4)]); K.wz(tz0 + 0.8, tz1 - 0.8, tx1 - 0.4, 0.8, 0, 4.2, wallC, [K.door(0, 3.4)]);
  const hole = { x0: -21, x1: 21, z0: -8, z1: 8 };
  _bkSlabHole(K, tx0, tx1, tz0, tz1, TOP, 0.4, 0x9a9ea4, hole);
  K.wx(hole.x0, hole.x1, hole.z0 + 0.15, 0.3, TOP, 1.1, 0x4a4a4a); K.wx(hole.x0, hole.x1, hole.z1 - 0.15, 0.3, TOP, 1.1, 0x4a4a4a);
  const gap = [{ at: 0, w: 4, sill: 0, top: 9 }];
  K.wz(hole.z0, hole.z1, hole.x0 + 0.15, 0.3, TOP, 1.1, 0x4a4a4a, gap); K.wz(hole.z0, hole.z1, hole.x1 - 0.15, 0.3, TOP, 1.1, 0x4a4a4a, gap);
  K.stairs(-9.5, 0, 'W', TOP, 3.4, 0x6a6e74, 0, 1.0, TOP / 12); K.stairs(9.5, 0, 'E', TOP, 3.4, 0x6a6e74, 0, 1.0, TOP / 12);   // up from the middle of the atrium to the walkway
  K.wx(tx0, tx1, tz0 + 0.15, 0.3, TOP, 1.0, roofC); K.wx(tx0, tx1, tz1 - 0.15, 0.3, TOP, 1.0, roofC); K.wz(tz0, tz1, tx0 + 0.15, 0.3, TOP, 1.0, roofC); K.wz(tz0, tz1, tx1 - 0.15, 0.3, TOP, 1.0, roofC);
  // check-in desks, a security lane, shops on the ground floor
  for (const x of [-40, -33, -26]) K.box(x, 0, -3, 1.4, 1.1, 7, 0x4a5a6a);
  for (const x of [26, 33, 40]) K.box(x, 0, 3, 1.4, 1.1, 7, 0x4a5a6a);
  K.room(-46, -34, 4.5, 12.5, 0, 4.2, 0xd8c8a0, { n: [K.door(-40, 3)] }); K.room(34, 46, -12.5, -4.5, 0, 4.2, 0xa8c8d8, { s: [K.door(40, 3)] });
  for (const x of [-12, 12]) K.box(x, 0, 11, 6, 1.0, 1.4, 0x5a5f66);
  // the apron: parked jets and ground vehicles
  const jet = (x, z, rot) => {
    const cs = Math.cos(rot), sn = Math.sin(rot), at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    let p = at(0, 0); K.box(p[0], 0, p[1], 5, 5, 34, 0xe8ecf0, rot);
    p = at(0, 3); K.box(p[0], 0, p[1], 32, 1.2, 8, 0xd0d4d8, rot);
    p = at(0, 16); K.box(p[0], 0, p[1], 12, 1.0, 4, 0xd0d4d8, rot); K.box(p[0], 5, p[1], 1, 5, 6, 0x2a6fc9, rot);
  };
  [[-50, 38, 0.2], [50, 38, -0.2], [-52, -40, 3.3], [52, -40, 3.0], [-18, 46, 1.57], [18, -46, 1.57]].forEach(([x, z, r]) => jet(x, z, r));
  for (const [x, z] of [[-30, 28], [30, -28], [-8, -32], [8, 32], [-64, 4], [64, -4]]) { K.box(x, 0, z, 2.2, 1.8, 3.8, 0xe8c030); K.box(x + 3.4, 0, z, 2.6, 1.4, 1.6, 0x5a5f66); }
  for (const [x, z] of [[-42, 56], [42, 56], [-42, -56], [42, -56]]) K.box(x, 0, z, 7, 2.4, 2.4, 0x8a8f94);          // baggage trains
  // the hangar, with a jet inside
  K.room(-78, -56, 24, 54, 0, 8, 0x7a8590, { n: [K.door(-67, 5, 5)], e: [K.door(39, 5, 5)], s: [K.door(-67, 5, 5)] }, 1);
  K.slab(-78, -56, 24, 54, 8.4, 0.4, 0x4a5058);
  { const cs = 1, p = [-67, 39]; K.box(p[0], 0, p[1], 5, 4, 22, 0xe8ecf0); K.box(p[0], 0, p[1] - 2, 20, 1.1, 6, 0xd0d4d8); }
  // the control tower, with a room at its foot
  K.room(56, 70, 22, 34, 0, 4.2, 0xc4c9cf, { w: [K.door(28, 3.4)], n: [K.door(63, 3.4)] });
  K.box(63, 0, 28, 6, 26, 6, 0xc4c9cf); K.box(63, 26, 28, 11, 4, 11, 0x2a6fc9);
  MAP_SPAWNS[name] = { ally: { x0: -34, x1: 34, z0: 64, z1: 67.5 }, enemy: { x0: -34, x1: 34, z0: -67.5, z1: -64 } };
  MAP_GROUPS[name]._skyColor = 0xa8cfee;
}

// 🚆 Train: a station. Two trains of walk-through carriages down the middle with platforms either side, a roof on
// pillars, and a footbridge across the top reached by a stair from each platform.
function buildTrainLayout() {
  const name = 'train', K = _bkBegin(name, 80, 150, 0x5a5a56);
  const carC = [0x4a5a6a, 0x7a4a3a], TOP = 4.6, plat = 0x7a7a76;
  K.wx(-40, 40, -74.6, 0.8, 0, 9, 0x4a4a46); K.wx(-40, 40, 74.6, 0.8, 0, 9, 0x4a4a46); K.wz(-75, 75, -39.6, 0.8, 0, 9, 0x4a4a46); K.wz(-75, 75, 39.6, 0.8, 0, 9, 0x4a4a46);
  // platforms
  for (const sx of [-1, 1]) {
    K.slab(sx > 0 ? 20 : -39, sx > 0 ? 39 : -20, -60, 60, 0.6, 0.6, plat);
    K.stairs(sx * 32, 61.35, 'N', 0.6, 6, plat, 0, 0.9, 0.3); K.stairs(sx * 32, -61.35, 'S', 0.6, 6, plat, 0, 0.9, 0.3);
    for (let i = 0; i < 6; i++) { const z = -50 + i * 20; K.box(sx * 33, 0.6, z, 1.4, 1.5, 4.0, 0x5a5048); }       // benches / kiosks
    K.box(sx * 21, 0.6, -57, 1.2, 1.4, 1.2, 0xc8a850);
  }
  // the roof, on pillars
  K.slab(-40, 40, -60, 60, 9.4, 0.4, 0x2a2d30);
  for (const x of [-26, -20, 20, 26]) for (let z = -54; z <= 54; z += 18) if (Math.abs(z) > 9) K.box(x, 0, z, 1.2, 9.4, 1.2, 0x3a3d40);   // none where the footbridge crosses
  // two trains, four carriages each
  const car = (cx, cz, c) => {
    const x0 = cx - 4.5, x1 = cx + 4.5, z0 = cz - 11, z1 = cz + 11, H = 4.2;
    K.wx(x0, x1, z0 + 0.3, 0.6, 0, H, c, [K.door(cx, 3, 3.4)]); K.wx(x0, x1, z1 - 0.3, 0.6, 0, H, c, [K.door(cx, 3, 3.4)]);
    K.wz(z0, z1, x0 + 0.3, 0.6, 0, H, c, [K.door(cz, 3.4), K.win(cz - 7), K.win(cz + 7), K.win(cz - 3.6), K.win(cz + 3.6)]);
    K.wz(z0, z1, x1 - 0.3, 0.6, 0, H, c, [K.door(cz, 3.4), K.win(cz - 7), K.win(cz + 7), K.win(cz - 3.6), K.win(cz + 3.6)]);
    K.slab(x0, x1, z0, z1, TOP, 0.4, 0x2a2d30);
    for (const sx of [-1, 1]) for (let k = -2; k <= 2; k++) if (k !== 0) K.box(cx + sx * 3.2, 0, cz + k * 3.4, 1.4, 1.0, 1.6, 0x5a3a2a);   // seats
  };
  [-8.5, 8.5].forEach((cx, ti) => [-39, -13, 13, 39].forEach(cz => car(cx, cz, carC[ti])));
  // the footbridge, and a stair up it from each platform end
  K.slab(-33, 33, -2, 2, 7.0, 0.4, 0x4a4e52);
  K.wx(-33, 33, -1.85, 0.3, 7.0, 1.1, 0x3a3a3a); K.wx(-33, 33, 1.85, 0.3, 7.0, 1.1, 0x3a3a3a);
  for (const sx of [-1, 1]) {
    K.stairs(sx * 31, 18, 'N', 6.4, 3, 0x5a5048, 0.6, 0.95, 6.4 / 16);
    K.slab(sx * 31 - 2.5, sx * 31 + 2.5, -4, 3.3, 7.0, 0.4, 0x4a4e52);
  }
  // cover at the two ends
  for (const z of [-58, 58]) { K.box(-6, 0, z, 6, 1.4, 1.4, 0x5a5f66); K.box(6, 0, z, 6, 1.4, 1.4, 0x5a5f66); }
  for (const z of [-62, 62]) for (const x of [-26, 0, 26]) K.box(x, 0, z, 5, 1.5, 2, 0x6a5a3a);
  MAP_SPAWNS[name] = { ally: { x0: -28, x1: 28, z0: 64, z1: 72 }, enemy: { x0: -28, x1: 28, z0: -72, z1: -64 } };
  MAP_GROUPS[name]._skyColor = 0x9ab4c8;
}

// 🛒 Supermarket: a store with aisles, checkouts, a deli island, a freezer, a stock room and an office with a
// mezzanine; a car park outside the front doors and loading docks behind the back ones.
function buildSupermarketLayout() {
  const name = 'supermarket', K = _bkBegin(name, 100, 130, 0xb8b4a8);
  const wallC = 0xe8e0c8, shelf = 0xc86a3a, shelf2 = 0x3a8a6a, TOP = 4.6;
  K.wx(-50, 50, -64.6, 0.8, 0, 9, 0x8a8a84); K.wx(-50, 50, 64.6, 0.8, 0, 9, 0x8a8a84); K.wz(-65, 65, -49.6, 0.8, 0, 9, 0x8a8a84); K.wz(-65, 65, 49.6, 0.8, 0, 9, 0x8a8a84);
  // the store: z -46 .. 38, x -44 .. 44
  const sx0 = -44, sx1 = 44, sz0 = -46, sz1 = 38;
  K.wx(sx0, sx1, sz1 - 0.4, 0.8, 0, 6.4, wallC, [K.door(-12, 6, 4), K.door(12, 6, 4), K.win(-34, 6, 1.2, 4), K.win(34, 6, 1.2, 4)]);
  K.wx(sx0, sx1, sz0 + 0.4, 0.8, 0, 6.4, wallC, [K.door(-28, 6, 4), K.door(28, 6, 4), K.door(0, 4, 3.6)]);
  K.wz(sz0 + 0.8, sz1 - 0.8, sx0 + 0.4, 0.8, 0, 6.4, wallC, [K.door(0, 3.4)]); K.wz(sz0 + 0.8, sz1 - 0.8, sx1 - 0.4, 0.8, 0, 6.4, wallC, [K.door(-8, 3.4)]);
  K.slab(sx0, sx1, sz0, sz1, 6.8, 0.4, 0xd8d0b8);
  // aisles of shelving, with crossings
  for (const x of [-36, -28, -20, -12, 12, 20, 28, 36]) for (const [z0, z1] of [[-30, -10], [-4, 14]]) K.box(x, 0, (z0 + z1) / 2, 1.6, 2.2, z1 - z0, Math.abs(x) % 16 < 8 ? shelf : shelf2);
  // checkouts across the front, the deli island and the produce stands
  for (const x of [-32, -22, -12, 12, 22, 32]) { K.box(x, 0, 28, 1.4, 1.1, 4, 0x4a5a6a); K.box(x, 0, 24.4, 0.5, 2.6, 0.5, 0xd03a3a); }
  K.box(0, 0, 4, 12, 1.2, 5, 0xe8d8b0); K.box(0, 1.2, 4, 10, 0.9, 3.4, 0xb8e8f8);
  for (const [x, z] of [[-6, 24], [6, 24], [-6, -20], [6, -20]]) K.box(x, 0, z, 4, 1.0, 2.4, 0x5a8a3a);
  // the freezer room (west) and the stock room across the back
  K.room(-44, -30, -46, -34, 0, 4.2, 0xaad0e0, { e: [K.door(-40, 3, 3.4)], s: [K.door(-37, 3, 3.4)] });
  K.wx(-30, sx1, -38, 0.8, 0, 4.2, 0xb8b2a4, [K.door(-20, 5), K.door(0, 5), K.door(20, 5)]);
  for (const x of [-14, -6, 6, 14, 26, 34]) K.box(x, 0, -43, 3, 3.6, 5, 0x7a5a38);                       // pallet racks
  // the office, with a mezzanine and stairs
  K.room(30, 44, -36, -14, 0, 4.2, 0xcfc8b4, { w: [K.door(-18, 3)], s: [K.door(37, 3), K.win(32.5)] });
  _bkSlabHole(K, 30, 44, -36, -14, TOP, 0.4, 0xaaa496, { x0: 31, x1: 34.4, z0: -34, z1: -22.2 });
  K.stairs(32.7, -33.2, 'S', TOP, 3, 0x6a5a48, 0, 0.95, TOP / 12);                                           // up to the office mezzanine
  K.wx(30, 44, -14.15, 0.3, TOP, 1.1, 0x6a6a6a); K.box(40, TOP, -18, 2.4, 1.0, 1.2, 0x7a5a38);
  // outside: cars and carts in front, docks behind
  const car = (x, z, r, c) => _bkCar(K, x, z, r, c);
  [[-30, 48, 0, 0xb83a2a], [-8, 48.5, 0, 0x2a5aa8], [10, 46, 0.2, 0xd8c8a0], [32, 50, 0, 0x3a8a4a], [-36, 60, 0, 0x5a5f66], [36, 61, 0, 0xd88a2a]].forEach(([x, z, r, c]) => car(x, z, r, c));
  for (const x of [-40, -16, 16, 40]) K.box(x, 0, 43, 3.2, 1.1, 8, 0x8a8f94);                            // trolley bays
  for (const [x, z] of [[-40, -57], [-28, -59], [28, -57], [40, -59]]) { K.box(x, 0, z, 2.6, 2.6, 6.2, [0xb83a2a, 0x2a5aa8, 0xd88a2a, 0x3a8a4a][Math.abs(x / 6 | 0) % 4]); }
  _bkTruck(K, -14, -50, 0, 0xe8e2d0); _bkTruck(K, 14, -50, 0, 0xd8a050);
  MAP_SPAWNS[name] = { ally: { x0: -24, x1: 24, z0: 54, z1: 62 }, enemy: { x0: -20, x1: 20, z0: -62, z1: -56 } };
  MAP_GROUPS[name]._skyColor = 0xd8e4ec;
}

Object.assign(_BESPOKE, { warehouse: buildWarehouseLayout, urban: buildUrbanLayout, airport: buildAirportLayout, train: buildTrainLayout, supermarket: buildSupermarketLayout });

// 🌲 Forest: dense trees and logs with a clearing at each end, a rock outcrop, a ranger's cabin, and a pair of
// treehouses on a rope bridge over the middle.
function buildForestLayout() {
  const name = 'forest', K = _bkBegin(name, 140, 140, 0x4d6b35);
  K.perim(8, 0x5a5a50);
  const keep = [[-30, 30, 54, 70], [-30, 30, -70, -54], [-12, 12, -26, 26], [-36, -18, -12, 12], [-22, -10, -52, 4], [-22, 22, -6, 6], [10, 22, -4, 54], [-22, -10, -56, -28], [10, 22, 28, 56]];
  _bkScatter(name, 34, { x0: -62, x1: 62, z0: -52, z1: 52, gap: 5 }, keep, (x, z, i, rnd) => {
    const r = 1 + rnd() * 0.6, h = 8 + rnd() * 3;
    K.box(x, 0, z, 1.8 * r, h, 1.8 * r, 0x4a3626);
    K.box(x, h - 1, z, 6 + rnd() * 2, 3, 6 + rnd() * 2, i % 2 ? 0x2f5a2a : 0x3a6a30);
    if (i % 3 === 0) K.box(x + 3.6, 0, z + 1, 6.4, 1.1, 1.1, 0x5a4430, 0.4);          // a fallen log
  });
  K.poi('clearing', 0, 60, 0); K.poi('clearing', 0, -60, 0);
  // boulders you can climb: five steps
  const boulders = (x, z) => { [[8, 0.45], [6.4, 0.9], [4.8, 1.35], [3.2, 1.8]].forEach(([w, top], i) => K.box(x, 0, z, w, top, w, i % 2 ? 0x7a7a72 : 0x6a6a64, i * 0.3)); };
  boulders(-46, 8); boulders(46, -8); boulders(40, 30); boulders(-40, -30);
  // the ranger's cabin
  K.hut(-34, -22, -8, 8, 0x7a5a38, 'e', 3.4, 0x4a3a28);
  K.box(-20, 0, -5, 2.4, 1.0, 5, 0x5a4430);
  // the treehouses: two decks at 4.6, a bridge between, a stair up to each
  const deck = (x, z) => {
    for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) K.box(x + dx, 0, z + dz, 1.2, 4.2, 1.2, 0x4a3626);
    K.slab(x - 4.5, x + 4.5, z - 4.5, z + 4.5, 4.6, 0.4, 0x8a6a3a);
    K.wz(z - 4.5, z + 4.5, x - 4.35, 0.3, 4.6, 1.1, 0x5a4430); K.wz(z - 4.5, z + 4.5, x + 4.35, 0.3, 4.6, 1.1, 0x5a4430);   // rails on the sides; the ends are open, for the stair and the bridge
    K.box(x, 4.6, z, 2.4, 1.2, 2.4, 0x5a4430);
  };
  deck(-16, -34); deck(16, 34);
  K.stairs(-16, -50, 'S', 4.6, 3, 0x6a5038, 0, 1.0, 4.6 / 12);          // up to the first deck from the north
  K.stairs(16, 50, 'N', 4.6, 3, 0x6a5038, 0, 1.0, 4.6 / 12);
  K.slab(-17.5, -14.5, -29.5, 1.5, 4.6, 0.3, 0x8a6a3a);                    // the rope bridge: down from one deck, across the middle, up to the other
  K.slab(-17.5, 17.5, -1.5, 1.5, 4.6, 0.3, 0x8a6a3a);
  K.slab(14.5, 17.5, -1.5, 29.5, 4.6, 0.3, 0x8a6a3a);
  K.poi('bridge', 0, 0, 4.6);
  K.spawn({ x0: -26, x1: 26, z0: 56, z1: 66 }, { x0: -26, x1: 26, z0: -66, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0xa8d3e8;
}

// 🌴 Vietnam: a jungle village. A longhouse in the middle, huts on stilts-and-thatch round it, rice paddy berms in
// front of each landing zone, a roofed tunnel under the middle, and a watchtower.
function buildVietnamLayout() {
  const name = 'vietnam', K = _bkBegin(name, 140, 140, 0x5a6b3a);
  K.perim(8, 0x4a5a30);
  const thatch = 0x8a7a44, bamboo = 0x9a8a54;
  // rice paddies: low berms in front of each spawn, with gaps
  for (const sz of [1, -1]) for (const z of [sz * 40, sz * 48]) for (const [x0, x1] of [[-58, -34], [-26, -6], [6, 26], [34, 58]]) K.box((x0 + x1) / 2, 0, z, x1 - x0, 0.9, 0.7, 0x4a5a2a);
  // the longhouse
  K.room(-14, 14, -6, 6, 0, 3.6, bamboo, { w: [K.door(0, 3.4)], e: [K.door(0, 3.4)], n: [K.win(-8), K.win(8)], s: [K.win(-8), K.win(8)] });
  K.slab(-14, 14, -6, 6, 4.0, 0.4, thatch); K.box(0, 0, 0, 1.2, 1.1, 8, 0x5a4430);
  // huts round it
  [[-34, -18], [-34, 18], [34, -18], [34, 18], [-20, 30], [20, -30], [-48, 0], [48, 0]].forEach(([x, z], i) => K.hut(x - 5, x + 5, z - 4, z + 4, bamboo, ['n', 's', 'e', 'w'][i % 4], 3.2, thatch));
  // the tunnel: a roofed corridor under the middle, entered from both ends
  K.room(-30, 30, 14, 20, 0, 3, 0x5a4a32, { w: [K.door(17, 3.4, 2.8)], e: [K.door(17, 3.4, 2.8)], n: [K.door(-10, 3, 2.8), K.door(10, 3, 2.8)], s: [K.door(0, 3, 2.8)] });
  K.slab(-30, 30, 14, 20, 3.4, 0.4, 0x4a3a28);
  K.room(-30, 30, -20, -14, 0, 3, 0x5a4a32, { w: [K.door(-17, 3.4, 2.8)], e: [K.door(-17, 3.4, 2.8)], s: [K.door(-10, 3, 2.8), K.door(10, 3, 2.8)], n: [K.door(0, 3, 2.8)] });
  K.slab(-30, 30, -20, -14, 3.4, 0.4, 0x4a3a28);
  K.poi('tunnel', 0, 17, 0); K.poi('tunnel', 0, -17, 0);
  // the watchtower
  for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) K.box(-40 + dx, 0, 44 + dz, 0.9, 4.2, 0.9, 0x5a4430);
  K.slab(-43.5, -36.5, 40.5, 47.5, 4.6, 0.4, 0x8a7a54); K.stairs(-40, 59, 'N', 4.6, 3, 0x6a5038, 0, 1.0, 4.6 / 12);
  K.wx(-43.5, -36.5, 40.65, 0.3, 4.6, 1.1, 0x5a4430); K.wz(40.5, 47.5, -43.35, 0.3, 4.6, 1.1, 0x5a4430); K.wz(40.5, 47.5, -36.65, 0.3, 4.6, 1.1, 0x5a4430);
  // jungle: trees
  _bkScatter(name, 22, { x0: -60, x1: 60, z0: -34, z1: 34, gap: 6 }, [[-36, 36, -24, 24], [-34, 34, 10, 24], [-34, 34, -24, -10]], (x, z, i, rnd) => { K.box(x, 0, z, 1.6, 9, 1.6, 0x4a3626); K.box(x, 8, z, 7, 3, 7, 0x2f5a2a); });
  K.spawn({ x0: -26, x1: 26, z0: 56, z1: 66 }, { x0: -26, x1: 26, z0: -66, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0xb8c8a0;
}

// 🏜️ Desert: an adobe village round a market square with a well, a ruined fort on one flank, a stepped pyramid on
// the other, dunes to cross between.
function buildDesertLayout() {
  const name = 'desert', K = _bkBegin(name, 150, 150, 0xd9bb84);
  K.perim(8, 0xc9a46c);
  const adobe = 0xc79a58, adobe2 = 0xb58a55;
  // the village: buildings on either side of the market street
  [[-30, -26, 0], [-30, 26, 1], [30, -26, 1], [30, 26, 0]].forEach(([cx, cz, k]) => _bkBuilding(K, cx - 9, cx + 9, cz - 8, cz + 8, { floors: k ? 2 : 1, color: k ? adobe : adobe2, roof: 0xa88a58, doors: ['n', 's', 'e', 'w'] }));
  // the market: poles and awnings you can walk under, stalls, the well
  for (const x of [-12, 12]) for (const z of [-10, 10]) K.box(x, 0, z, 0.8, 3.4, 0.8, 0x6a4a2a);
  K.slab(-13, 13, -11, 11, 3.8, 0.3, 0xd8483a);
  for (const [x, z] of [[-8, 0], [8, 0], [0, -7], [0, 7]]) K.box(x, 0, z, 3, 1.0, 1.4, 0x7a5a38);
  K.box(0, 0, 0, 3, 1.0, 3, 0x9a9a90); K.box(0, 1.0, 0, 1.6, 1.2, 1.6, 0x8a8a80);
  K.poi('market', 4.5, 3.5, 0);
  // the fort (east side)
  const fx0 = 40, fx1 = 66, fz0 = -12, fz1 = 12;
  K.wx(fx0, fx1, fz0 + 0.6, 1.2, 0, 5, adobe2, [K.door(53, 5, 4)]); K.wx(fx0, fx1, fz1 - 0.6, 1.2, 0, 5, adobe2, [K.door(53, 5, 4)]);
  K.wz(fz0, fz1, fx0 + 0.6, 1.2, 0, 5, adobe2, [K.door(0, 5, 4)]); K.wz(fz0, fz1, fx1 - 0.6, 1.2, 0, 5, adobe2, [K.door(-6, 4, 4)]);
  for (const [x, z] of [[fx0 + 2.5, fz0 + 2.5], [fx1 - 2.5, fz0 + 2.5], [fx0 + 2.5, fz1 - 2.5], [fx1 - 2.5, fz1 - 2.5]]) K.mound(x - 2.5, x + 2.5, z - 2.5, z + 2.5, 6.6, adobe, []);
  K.box(53, 0, 0, 4, 1.4, 4, 0x8a8478);
  // the pyramid (west)
  [20, 18, 16, 14, 12, 10, 8, 6].forEach((w, i) => K.box(-60, 0, 0, w, 0.5 * (i + 1), w, i % 2 ? 0xc79a58 : 0xd2a965));
  // dunes: stepped mounds
  [[-8, -46], [14, 44], [-44, 46], [44, -46], [-6, 46], [10, -46]].forEach(([x, z], i) => { [[11, 0.45], [8, 0.9], [5, 1.35]].forEach(([w, top], k) => K.box(x, 0, z, w, top, w * 0.8, 0xe0c28a, i * 0.4 + k * 0.2)); });
  for (const [x, z] of [[-20, 52], [22, 54], [-22, -52], [20, -54]]) K.sandbags(x, z, 5);
  K.spawn({ x0: -28, x1: 28, z0: 60, z1: 70 }, { x0: -28, x1: 28, z0: -70, z1: -60 });
  MAP_GROUPS[name]._skyColor = 0xcfe3f2;
}

// ❄️ Tundra: a research station: huts linked by roofed walkways round a two-floor hall, a radio mast on a pad, ice
// walls and snow mounds across the open ground.
function buildTundraLayout() {
  const name = 'tundra', K = _bkBegin(name, 140, 140, 0xdde7ee);
  K.perim(8, 0xb9ccd9);
  const pre = 0xcfd8e0, ice = 0xa8d0e8;
  _bkBuilding(K, -14, 14, -12, 12, { floors: 2, color: 0xe8eef2, roof: 0x8a9aa8, doors: ['n', 's', 'e', 'w'] });
  // four huts on a cross, joined to the hall by roofed walkways
  K.hut(-44, -30, -6, 6, pre, 'ew', 3.4, 0x7a8a98); K.hut(30, 44, -6, 6, pre, 'ew', 3.4, 0x7a8a98);
  K.hut(-6, 6, -44, -30, pre, 'ns', 3.4, 0x7a8a98); K.hut(-6, 6, 30, 44, pre, 'ns', 3.4, 0x7a8a98);
  for (const [x0, x1] of [[-30, -14], [14, 30]]) { K.wx(x0, x1, -2.6, 0.5, 0, 3.2, pre); K.wx(x0, x1, 2.6, 0.5, 0, 3.2, pre); K.slab(x0, x1, -3, 3, 3.6, 0.4, 0x7a8a98); }
  for (const [z0, z1] of [[-30, -12], [12, 30]]) { K.wz(z0, z1, -2.6, 0.5, 0, 3.2, pre); K.wz(z0, z1, 2.6, 0.5, 0, 3.2, pre); K.slab(-3, 3, z0, z1, 3.6, 0.4, 0x7a8a98); }
  K.poi('walkway', -22, 0, 0); K.poi('walkway', 22, 0, 0); K.poi('walkway', 0, -22, 0); K.poi('walkway', 0, 22, 0);
  // the radio mast on a pad with a stair
  K.mound(-52, -42, 38, 48, 2.0, 0x9aaab8, ['s'], 0.4, 1.0, 3); K.box(-47, 2, 43, 1.2, 14, 1.2, 0x5a6068);
  // ice walls and snow mounds
  for (const [x, z, w, d] of [[-24, 44, 14, 2.2], [24, -44, 14, 2.2], [24, 44, 2.2, 14], [-24, -44, 2.2, 14], [-56, 22, 2.2, 14], [56, -22, 2.2, 14]]) K.box(x, 0, z, w, 3.6, d, ice);
  [[-30, 24], [30, -24], [48, 26], [-48, -26], [10, 52], [-10, -52]].forEach(([x, z], i) => { [[9, 0.45], [6.5, 0.9], [4, 1.35]].forEach(([w, top], k) => K.box(x, 0, z, w, top, w * 0.8, 0xf4f8fb, i * 0.3 + k * 0.2)); });
  K.spawn({ x0: -28, x1: 28, z0: 56, z1: 66 }, { x0: -28, x1: 28, z0: -66, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0xdde9f2;
}

// 🪵 Trenches: a long thin map. Each side has a trench system behind a wall of sandbags, then a cratered, wired
// no-man's-land, and a ruined chapel in the middle you can fight through.
function buildTrenchesLayout() {
  const name = 'trenches', K = _bkBegin(name, 110, 180, 0x6b5a3f);
  K.perim(6, 0x5a4a30);
  const bag = 0xb9a57a, plank = 0x6a5236;
  for (const sz of [1, -1]) {
    // front parapet with gaps, a trench behind it (walls both sides), cross-traverses, dugouts
    const zf = sz * 44, zb = sz * 54;
    for (const [x0, x1] of [[-50, -36], [-30, -14], [-8, 8], [14, 30], [36, 50]]) K.box((x0 + x1) / 2, 0, zf, x1 - x0, 1.5, 1.4, bag);
    for (const [x0, x1] of [[-50, -26], [-20, 20], [26, 50]]) K.box((x0 + x1) / 2, 0, zb, x1 - x0, 1.5, 1.2, plank);
    for (const x of [-34, -10, 12, 34]) K.box(x, 0, sz * 49, 1.2, 1.5, 9, plank);
    K.hut(-12, 12, Math.min(sz * 66, sz * 74), Math.max(sz * 66, sz * 74), 0x5a4a38, sz > 0 ? 'n' : 's', 3.2, 0x3a2a1c);
    K.hut(-46, -34, sz * 62 > 0 ? 58 : -70, sz * 62 > 0 ? 70 : -58, 0x5a4a38, sz > 0 ? 'e' : 'e', 3.2, 0x3a2a1c);
    K.hut(34, 46, sz * 62 > 0 ? 58 : -70, sz * 62 > 0 ? 70 : -58, 0x5a4a38, 'w', 3.2, 0x3a2a1c);
  }
  // no man's land: craters and wire
  _bkScatter(name, 18, { x0: -48, x1: 48, z0: -34, z1: 34, gap: 6 }, [[-22, 22, -22, 22]], (x, z, i) => { K.box(x, 0, z, 7, 0.5, 6, 0x4a4030, i * 0.5); K.box(x, 0.5, z, 3.6, 0.4, 3, 0x4a4030, i * 0.5); });
  for (const sz of [1, -1]) for (const [x0, x1] of [[-46, -30], [-18, -2], [10, 26], [34, 48]]) K.box((x0 + x1) / 2, 0, sz * 26, x1 - x0, 1.0, 0.25, 0x3a3a3a);   // wire
  // the chapel
  K.room(-10, 10, -16, 16, 0, 5.6, 0x8a8478, { n: [K.door(0, 4, 4.4)], s: [K.door(0, 4, 4.4)], w: [K.win(-8, 2.4, 1.4, 3.6), K.win(8, 2.4, 1.4, 3.6), K.door(0, 3, 3.6)], e: [K.win(-8, 2.4, 1.4, 3.6), K.win(8, 2.4, 1.4, 3.6)] });
  for (const z of [-10, -4, 2, 8]) { K.box(-4.5, 0, z, 2.2, 0.9, 1.0, 0x5a4a38); K.box(4.5, 0, z, 2.2, 0.9, 1.0, 0x5a4a38); }   // pews
  K.box(0, 0, -13, 4, 1.2, 1.4, 0x9a9488);
  K.poi('chapel', 0, 0, 0);
  K.spawn({ x0: -34, x1: 34, z0: 76, z1: 84 }, { x0: -34, x1: 34, z0: -84, z1: -76 });
  MAP_GROUPS[name]._skyColor = 0x8a8f86;
}

// 🌿 Overgrowth: a ruined town the jungle has taken. Roofless shells with breaches for doors, rubble heaps, a
// collapsed tower to climb, and trees growing through all of it.
function buildOvergrowthLayout() {
  const name = 'overgrowth', K = _bkBegin(name, 140, 140, 0x3f5a30);
  K.perim(8, 0x5a6048);
  const stone = 0x6a6f5a, moss = 0x56693a;
  const shell = (x0, x1, z0, z1, k) => {
    const big = (a, b) => [K.door((a + b) / 2, 5, 3.0), K.door(a + (b - a) * 0.15, 3.4, 2.4), K.door(b - (b - a) * 0.15, 3.4, 2.4)];
    K.wx(x0, x1, z0 + 0.4, 0.8, 0, 3.6, k ? stone : moss, big(x0, x1)); K.wx(x0, x1, z1 - 0.4, 0.8, 0, 3.6, k ? moss : stone, big(x0, x1));
    K.wz(z0 + 0.8, z1 - 0.8, x0 + 0.4, 0.8, 0, 3.6, stone, [K.door((z0 + z1) / 2, 5, 3.0)]); K.wz(z0 + 0.8, z1 - 0.8, x1 - 0.4, 0.8, 0, 3.6, moss, [K.door((z0 + z1) / 2, 5, 3.0)]);
    K.box((x0 + x1) / 2 + 2, 0, (z0 + z1) / 2, 2.2, 1.1, 1.4, 0x5a4a38);
    K.poi('ruin', x0 + 3.5, (z0 + z1) / 2 - 3, 0);
  };
  [[-52, -36, -34, -18], [-30, -12, -32, -16], [14, 32, -34, -18], [38, 54, -30, -14], [-54, -38, 18, 34], [-28, -10, 16, 32], [12, 30, 18, 34], [36, 52, 16, 32]].forEach((r, i) => shell(r[0], r[1], r[2], r[3], i % 2));
  // the collapsed tower: a rubble ramp of tiers up to a broken top, with stairs on two sides
  K.mound(-9, 9, -9, 9, 4.6, 0x6a6558, ['n', 's']); K.box(-3, 4.6, -3, 5, 1.6, 5, 0x5a5448, 0.3); K.box(4, 4.6, 3, 3, 2.2, 3, 0x5a5448);
  _bkScatter(name, 16, { x0: -62, x1: 62, z0: -56, z1: 56, gap: 5 }, [[-14, 14, -14, 14], [-30, 30, 58, 70], [-30, 30, -70, -58]], (x, z, i, rnd) => { K.box(x, 0, z, 3 + rnd() * 3, 1.2 + rnd(), 3 + rnd() * 2, 0x5a5a4a, rnd() * 3); });
  _bkScatter(name, 12, { x0: -60, x1: 60, z0: -54, z1: 54, gap: 6, salt: 1 }, [[-16, 16, -16, 16]], (x, z, i, rnd) => { K.box(x, 0, z, 2, 9, 2, 0x4a3626); K.box(x, 8, z, 8, 3.4, 8, 0x2f5a2a); });
  K.spawn({ x0: -28, x1: 28, z0: 58, z1: 68 }, { x0: -28, x1: 28, z0: -68, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0x9ccf9a;
}

// 🎄 Holiday: a snowy village around a huge tree. Cottages and a toy workshop, snowmen, gift stacks, an ice rink
// with rails, a sleigh.
function buildHolidayLayout() {
  const name = 'holiday', K = _bkBegin(name, 130, 130, 0xf4f8fa);
  K.perim(7, 0xc4d4e0);
  const red = 0xc4332e, green = 0x2f7a4a, cream = 0xe8d8c0;
  // the tree: four green tiers and a gold star, solid cover with stairs up the first tier
  K.box(0, 0, 0, 3, 9, 3, 0x5a3a24);
  [[16, 0.5], [13, 1.0], [10, 1.5], [7, 2.0], [4.4, 2.5]].forEach(([w, top], i) => K.box(0, 0, 0, w, top, w, i % 2 ? 0x2f7a4a : 0x246a3e, i * 0.3));
  K.box(0, 9, 0, 1.4, 1.4, 1.4, 0xf2c93a);
  // cottages
  [[-34, -20, 0], [-34, 20, 1], [34, -20, 1], [34, 20, 0], [-20, 44, 1], [20, -44, 0]].forEach(([cx, cz, k]) => _bkBuilding(K, cx - 8, cx + 8, cz - 6, cz + 6, { floors: 1, color: k ? red : cream, roof: k ? 0x2f7a4a : 0x8a3a2a, doors: ['n', 's'] }));
  // the toy workshop: two floors
  _bkBuilding(K, 40, 60, -8, 14, { floors: 2, color: green, roof: 0xc4332e, doors: ['w', 'n', 's'] });
  // the ice rink: a ring of low rails with openings
  for (const [x0, x1, z] of [[-22, -6, -14], [6, 22, -14], [-22, -6, 14], [6, 22, 14]]) K.box((x0 + x1) / 2, 0, z, x1 - x0, 1.0, 0.4, 0xd8e8f4);
  for (const [z0, z1, x] of [[-14, -4, -22], [4, 14, -22], [-14, -4, 22], [4, 14, 22]]) K.box(x, 0, (z0 + z1) / 2, 0.4, 1.0, z1 - z0, 0xd8e8f4);
  // snowmen, gifts, a sleigh
  for (const [x, z] of [[-46, 6], [28, -36], [-10, -38], [12, 38], [-50, -40], [52, 40]]) { K.box(x, 0, z, 3.4, 2.2, 3.4, 0xffffff); K.box(x, 2.2, z, 2.4, 1.6, 2.4, 0xffffff); K.box(x, 3.8, z, 1.5, 1.2, 1.5, 0xffffff); }
  [[-26, -50, red], [24, 50, green], [-52, 30, 0xf2c93a], [50, -32, 0x3a8fd0], [8, -26, red], [-8, 26, green]].forEach(([x, z, c], i) => { K.box(x, 0, z, 2.6, 2.2, 2.6, c, i * 0.4); K.box(x + 2.4, 0, z + 1, 2, 1.6, 2, i % 2 ? red : 0xf2c93a, 0.2); });
  K.box(-46, 0, -12, 6, 1.2, 2.4, red); K.box(-48.6, 1.2, -12, 1.6, 1.6, 2.4, red);
  K.spawn({ x0: -26, x1: 26, z0: 52, z1: 60 }, { x0: -26, x1: 26, z0: -60, z1: -52 });
  MAP_GROUPS[name]._skyColor = 0xb8c8d8;
}

// 🌀 Labyrinth: a stone maze of twelve-metre cells, loops cut through it so nothing is a dead end for long, an
// open plaza in the middle and an open row of cells at each end for the teams.
function buildLabyrinthLayout() {
  const name = 'labyrinth', K = _bkBegin(name, 120, 120, 0x6a6f66);
  K.perim(6, 0x4a4e44);
  const N = 9, S = 12, o = -N * S / 2, rnd = _thRng('labyrinth:maze'), wallC = 0x7a7e72;
  const right = [], down = [], seen = [];
  for (let i = 0; i < N; i++) { right.push(new Array(N).fill(true)); down.push(new Array(N).fill(true)); seen.push(new Array(N).fill(false)); }
  const stack = [[4, 0]]; seen[0][4] = true;                     // [col, row]; carve a spanning tree
  while (stack.length) {
    const [c, r] = stack[stack.length - 1], opts = [];
    if (c > 0 && !seen[r][c - 1]) opts.push([c - 1, r, 'L']); if (c < N - 1 && !seen[r][c + 1]) opts.push([c + 1, r, 'R']);
    if (r > 0 && !seen[r - 1][c]) opts.push([c, r - 1, 'U']); if (r < N - 1 && !seen[r + 1][c]) opts.push([c, r + 1, 'D']);
    if (!opts.length) { stack.pop(); continue; }
    const [nc, nr, d] = opts[Math.floor(rnd() * opts.length)]; seen[nr][nc] = true;
    if (d === 'R') right[r][c] = false; else if (d === 'L') right[r][nc] = false; else if (d === 'D') down[r][c] = false; else down[nr][c] = false;
    stack.push([nc, nr]);
  }
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {          // loops: knock out a third of the walls that remain
    if (c < N - 1 && right[r][c] && rnd() < 0.34) right[r][c] = false;
    if (r < N - 1 && down[r][c] && rnd() < 0.34) down[r][c] = false;
  }
  for (const r of [0, N - 1]) for (let c = 2; c <= 6; c++) { if (c < 6) right[r][c] = false; }    // open the end rows
  for (const r of [0, 1, N - 2, N - 1]) for (let c = 2; c <= 6; c++) if (r < N - 1 && (r === 0 || r === N - 2)) down[r][c] = (c === 2 || c === 6) ? down[r][c] : false;
  for (let r = 3; r <= 5; r++) for (let c = 3; c <= 5; r === 5 && c === 5 ? c++ : c++) { if (c < 5) right[r][c] = false; if (r < 5) down[r][c] = false; }   // the plaza
  const T = 1.2, H = 5;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const x0 = o + c * S, z0 = o + r * S;
    if (c < N - 1 && right[r][c]) K.box(x0 + S, 0, z0 + S / 2, T, H, S + T, wallC);
    if (r < N - 1 && down[r][c]) K.box(x0 + S / 2, 0, z0 + S, S + T, H, T, wallC);
  }
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) K.box(x, 0, z, 2, 3.4, 2, 0x8a8e82);   // the plaza's pillars
  K.box(0, 0, 0, 4, 1.0, 4, 0x6a6e62);
  K.poi('plaza', 0, 2.5, 0);
  K.spawn({ x0: -24, x1: 24, z0: 46, z1: 52 }, { x0: -24, x1: 24, z0: -52, z1: -46 });
  MAP_GROUPS[name]._skyColor = 0x8a9a8a;
}

function _bkRoof(K, h, c) { K.slab(-K.hx, K.hx, -K.hz, K.hz, h + 0.4, 0.4, c); }

// 🌐 Cyber: a data campus. A three-floor tower in the middle, four server halls round it, rows of lit racks, and
// holo-billboards on legs to fight round.
function buildCyberLayout() {
  const name = 'cyber', K = _bkBegin(name, 130, 130, 0x10141f);
  K.perim(9, 0x1b2338);
  const glass = 0x242b45, rack = 0x2a3355;
  _bkBuilding(K, -18, 18, -16, 16, { floors: 3, color: glass, roof: 0x1a2a40, doors: ['n', 's', 'e', 'w'] });
  [[-46, -30], [46, -30], [-46, 30], [46, 30]].forEach(([cx, cz]) => {
    K.room(cx - 10, cx + 10, cz - 8, cz + 8, 0, 4.2, 0x1b2338, { n: [K.door(cx, 3.6)], s: [K.door(cx, 3.6)], e: [K.door(cz, 3.6)], w: [K.door(cz, 3.6)] });
    K.slab(cx - 10, cx + 10, cz - 8, cz + 8, 4.6, 0.4, 0x141a2e);
    for (const dx of [-4, 4]) K.box(cx + dx, 0, cz, 1.6, 3.0, 9, rack);             // racks inside
  });
  for (const x of [-26, 26]) for (const [z0, z1] of [[-52, -38], [-4, 4], [38, 52]]) K.box(x, 0, (z0 + z1) / 2, 2.2, 2.6, z1 - z0, rack);
  for (const [x, z] of [[-10, -44], [10, 44], [-10, 44], [10, -44], [0, -26], [0, 26]]) { K.box(x - 2.5, 0, z, 0.6, 2.2, 0.6, 0x3a4570); K.box(x + 2.5, 0, z, 0.6, 2.2, 0.6, 0x3a4570); K.box(x, 2.2, z, 6, 3.4, 0.4, 0x6a2bd6); }   // holo billboards
  for (const [x, z] of [[-56, 0], [56, 0], [-36, -56], [36, 56], [-36, 56], [36, -56]]) K.box(x, 0, z, 3, 2.2, 3, rack);
  K.poi('tower', 0, 0, 0);
  K.spawn({ x0: -24, x1: 24, z0: 52, z1: 60 }, { x0: -24, x1: 24, z0: -60, z1: -52 });
  MAP_GROUPS[name]._skyColor = 0x0b0e1c;
}

// 🛰️ Space: a cargo station, roofed. A docking bay at each end, a hub in the middle, cargo rooms with gantries on
// either side, wide corridors between.
function buildSpaceLayout() {
  const name = 'space', K = _bkBegin(name, 110, 160, 0x232c48);
  const hull = 0x3a4666, deck = 0x4a5678, H = 7.2;
  K.perim(H, hull);
  _bkRoof(K, H, 0x1a2036);
  // docking bays at each end, open to the corridor system through wide doors
  for (const sz of [1, -1]) {
    const z0 = sz > 0 ? 44 : -76, z1 = sz > 0 ? 76 : -44, wallZ = sz > 0 ? z0 : z1;
    K.wx(-50, 50, wallZ + (sz > 0 ? 0.4 : -0.4), 0.8, 0, H, hull, [K.door(0, 10, 4.4), K.door(-34, 5, 4.2), K.door(34, 5, 4.2)]);
    for (const x of [-22, 22]) K.box(x, 0, sz * 60, 8, 2.4, 3, deck);                // cargo cradles
    for (const x of [-36, 36]) { K.box(x, 0, sz * 52, 3, 2.2, 3, 0x7a8696); K.box(x + 3, 0, sz * 52 + 1, 2.4, 1.6, 2.4, 0x6a7686); }
  }
  // the hub
  K.room(-16, 16, -16, 16, 0, H, deck, { n: [K.door(0, 8, 4.4)], s: [K.door(0, 8, 4.4)], e: [K.door(0, 6, 4.4)], w: [K.door(0, 6, 4.4)] });
  for (const [x, z] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) K.box(x, 0, z, 2, H, 2, hull);
  K.box(0, 0, 0, 5, 1.0, 5, 0x6a7a9a);
  // cargo rooms with a gantry
  for (const sx of [-1, 1]) {
    const x0 = sx > 0 ? 24 : -52, x1 = sx > 0 ? 52 : -24;
    K.room(x0, x1, -18, 18, 0, H, deck, { [sx > 0 ? 'w' : 'e']: [K.door(0, 6, 4.4)], n: [K.door((x0 + x1) / 2, 4, 4.2)], s: [K.door((x0 + x1) / 2, 4, 4.2)] });
    K.slab(x0 + 1, x1 - 1, 5.5, 17.2, 4.4, 0.4, 0x6a7686);                            // the gantry: a deck along the south side ...
    K.stairs((x0 + x1) / 2, -6, 'S', 4.4, 3, 0x5a6676, 0, 1.0, 4.4 / 12);              // ... up from the middle of the room
    K.wx(x0 + 1, x1 - 1, 5.65, 0.3, 4.4, 1.0, 0x3a3f46, [{ at: (x0 + x1) / 2, w: 4, sill: 0, top: 9 }]);
    for (const [dx, dz] of [[-6, -10], [6, -10], [-8, 1], [8, 2]]) K.box((x0 + x1) / 2 + dx, 0, dz, 3, 2.4, 3, 0x7a8696);
  }
  // corridor cover
  for (const [x, z] of [[-9, -34], [9, -34], [-9, 34], [9, 34], [-9, -52], [9, 52]]) K.box(x, 0, z, 3.4, 1.4, 1.6, 0x6a7686);
  K.spawn({ x0: -24, x1: 24, z0: 62, z1: 72 }, { x0: -24, x1: 24, z0: -72, z1: -62 });
  MAP_GROUPS[name]._skyColor = 0x05060f;
}

// 🛸 Orbital station: a ring corridor round a reactor hall. The ring has windows to the void, spokes join it to the
// hall, and the reactor has a catwalk round it.
function buildOrbitalLayout() {
  const name = 'orbital_station', K = _bkBegin(name, 130, 130, 0x9aa4b0);
  const hull = 0xd0d6de, inner = 0xaab4c0, H = 7.2;
  K.perim(H, hull);
  _bkRoof(K, H, 0x7a8696);
  // the inner wall of the ring: x/z = +-50 square, with a door in the middle of each side and windows on the way
  const doors = (len) => [K.door(0, 6, 4.4), K.win(-len * 0.3, 5, 1.0, 3.6), K.win(len * 0.3, 5, 1.0, 3.6)];
  K.wx(-50, 50, -49.6, 0.8, 0, H, inner, doors(100)); K.wx(-50, 50, 49.6, 0.8, 0, H, inner, doors(100));
  K.wz(-50, 50, -49.6, 0.8, 0, H, inner, doors(100)); K.wz(-50, 50, 49.6, 0.8, 0, H, inner, doors(100));
  // the ring itself: pillars and crates in the corridor
  for (const [x, z] of [[-56, -56], [56, -56], [-56, 56], [56, 56]]) K.box(x, 0, z, 4, H, 4, hull);
  for (const [x, z] of [[-56, -26], [-56, 26], [56, -26], [56, 26], [-26, -56], [26, -56], [-26, 56], [26, 56]]) { K.box(x, 0, z, 2.6, 2.2, 2.6, 0x7a8696); }
  // the reactor: a block with a catwalk round it at 4.4, four stairs, rails
  K.box(0, 0, 0, 14, 4.2, 14, 0x5a6676); K.box(0, 4.2, 0, 8, 2.8, 8, 0x2ab0ff);
  K.slab(-16, 16, -16, 16, 4.4, 0.4, 0x8a96a6);
  // (the catwalk is the slab minus the reactor, which stands through it)
  for (const [dx, dz, dir] of [[0, 27.5, 'N'], [0, -27.5, 'S'], [27.5, 0, 'W'], [-27.5, 0, 'E']]) {
    // stairs rise toward the catwalk edge at 16
    K.stairs(dx, dz, dir, 4.4, 3, 0x6a7686, 0, 1.0, 4.4 / 12);
  }
  K.wx(-16, 16, -15.85, 0.3, 4.4, 1.0, 0x3a3f46, [{ at: 0, w: 4, sill: 0, top: 9 }]); K.wx(-16, 16, 15.85, 0.3, 4.4, 1.0, 0x3a3f46, [{ at: 0, w: 4, sill: 0, top: 9 }]);
  K.wz(-16, 16, -15.85, 0.3, 4.4, 1.0, 0x3a3f46, [{ at: 0, w: 4, sill: 0, top: 9 }]); K.wz(-16, 16, 15.85, 0.3, 4.4, 1.0, 0x3a3f46, [{ at: 0, w: 4, sill: 0, top: 9 }]);
  for (const [x, z] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) { K.box(x, 0, z, 6, 1.1, 6, 0x6a7686); K.box(x, 1.1, z, 3, 1.6, 3, 0x5a6676); }
  K.spawn({ x0: -24, x1: 24, z0: 52, z1: 60 }, { x0: -24, x1: 24, z0: -60, z1: -52 });
  MAP_GROUPS[name]._skyColor = 0x05070d;
}

// 🧪 Gravity lab: a grid of lab modules with open corridors between, a raised stage in the centre module.
function buildGravityLabLayout() {
  const name = 'gravity_lab', K = _bkBegin(name, 130, 130, 0xdde3ee);
  K.perim(7, 0xe9eef7);
  const wall = 0xc8d2e4, H = 4.2;
  const cols = [[-52, -20], [-14, 14], [20, 52]], rows = [[-50, -20], [-14, 14], [20, 50]];
  rows.forEach((rz, r) => cols.forEach((cx, c) => {
    const x0 = cx[0], x1 = cx[1], z0 = rz[0], z1 = rz[1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    K.room(x0, x1, z0, z1, 0, H, wall, { n: [K.door(mx, 4.4)], s: [K.door(mx, 4.4)], w: [K.door(mz, 4.4)], e: [K.door(mz, 4.4)] });
    K.slab(x0, x1, z0, z1, H + 0.4, 0.4, 0x8c9cc0);
    if (r === 1 && c === 1) return;
    for (const dx of [-5, 5]) K.box(mx + dx, 0, mz, 1.4, 1.0, (z1 - z0) * 0.4, 0x7a8ab0);        // benches
    K.box(mx, 0, mz - 6, 2.4, 2.2, 2.4, 0x6a7aa0);
  }));
  // the centre module: a stage with a stair on each side
  K.mound(-6, 6, -6, 6, 2.0, 0x9aa8d0, ['n', 's', 'e', 'w'], 0.4, 1.0, 3);
  // open yard cover between the modules
  for (const [x, z] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) K.box(x, 0, z, 3, 2.2, 3, 0x7a8ab0);
  for (const x of [-34, 0, 34]) for (const z of [-17, 17]) K.box(x, 0, z, 6, 1.1, 1.2, 0x7a8ab0);
  K.spawn({ x0: -32, x1: 32, z0: 54, z1: 60 }, { x0: -32, x1: 32, z0: -60, z1: -54 });
  MAP_GROUPS[name]._skyColor = 0x2a3050;
}

// 🏺 Glassworks: a factory in three bays. Furnaces in the middle bay, glass racks in the end bays, partition walls
// with big windows to shoot through, mezzanines down both sides.
function buildGlassworksLayout() {
  const name = 'glassworks', K = _bkBegin(name, 130, 140, 0xaec4c9);
  K.perim(9, 0xcfe0e4);
  const wall = 0xa8c4cc, TOP = 4.6;
  for (const z of [-26, 26]) {
    const open = [K.door(-40, 4.4), K.door(0, 4.4), K.door(40, 4.4), ...[-22, -10, 10, 22, -52, 52].map(x => K.win(x, 6, 0.9, 3.4))];
    K.wx(-62, 62, z, 0.8, 0, 6, wall, open);
  }
  // the furnaces
  for (const [x, z] of [[-34, -8], [34, 8], [-34, 10], [34, -10]]) { K.box(x, 0, z, 10, 3.2, 8, 0x8a4a3a); K.box(x, 3.2, z, 6, 1.0, 5, 0xff7a2a); K.box(x + (x > 0 ? 3 : -3), 0, z, 2.2, 9, 2.2, 0x6a5a52); }
  for (const x of [-12, 0, 12]) K.box(x, 0, 0, 1.4, 1.0, 38, 0x6a6a6a);                    // conveyors
  // glass racks in the end bays
  for (const sz of [-1, 1]) for (const x of [-44, -30, -16, 16, 30, 44]) K.box(x, 0, sz * 40, 0.7, 3.2, 9, 0x9ad8e8);
  // mezzanines down both walls
  for (const sx of [-1, 1]) {
    K.slab(sx > 0 ? 50 : -61, sx > 0 ? 61 : -50, -46, 46, TOP, 0.4, 0x8a9aa0);
    K.wz(-46, 46, sx * 50.2, 0.3, TOP, 1.0, 0x4a5258);
    K.stairs(sx * 55.5, -56, 'S', TOP, 3, 0x6a7278, 0, 1.0, TOP / 12); K.stairs(sx * 55.5, 56, 'N', TOP, 3, 0x6a7278, 0, 1.0, TOP / 12);
  }
  for (const [x, z] of [[-22, -50], [22, 50], [0, -34], [0, 34], [-6, 18], [6, -18]]) K.crate(x, z, 0x8a6a3a);
  K.spawn({ x0: -28, x1: 28, z0: 58, z1: 66 }, { x0: -28, x1: 28, z0: -66, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0xbfdfe8;
}

// 🎬 Studio: three sets on one backlot -- a western street, a soundstage with a scaffold catwalk, a sci-fi corridor set.
function buildStudioLayout() {
  const name = 'studio', K = _bkBegin(name, 130, 130, 0x2a2a30);
  K.perim(8, 0x3a3a46);
  const western = [0x9a6a3a, 0x8a5a2a, 0xb08a52, 0x7a4a2a];
  // the western street: facades down both sides of x = -44
  [[-56, -44], [-56, -22], [-56, 0], [-56, 22], [-32, -44], [-32, -22], [-32, 0], [-32, 22]].forEach(([cx, cz], i) => {
    _bkBuilding(K, cx - 6, cx + 6, cz - 8, cz + 8, { floors: i % 3 === 0 ? 2 : 1, color: western[i % 4], roof: 0x5a3a22, doors: [cx < -44 ? 'e' : 'w'] });
  });
  // the soundstage: a big room with a scaffold ring above
  K.room(-20, 22, -18, 18, 0, 8, 0x56485a, { n: [K.door(0, 6, 5)], s: [K.door(0, 6, 5)], w: [K.door(0, 6, 5)], e: [K.door(0, 6, 5)] }, 1);
  K.slab(-20, 22, -18, 18, 8.4, 0.4, 0x3a3040);
  K.slab(-19, 21, -17, -13, 4.6, 0.4, 0x7a7a82); K.slab(-19, 21, 13, 17, 4.6, 0.4, 0x7a7a82);     // the scaffold: a deck along each long side
  K.stairs(-14, -1.5, 'N', 4.6, 3, 0x6a6a72, 0, 1.0, 4.6 / 12);
  K.stairs(16, 1.5, 'S', 4.6, 3, 0x6a6a72, 0, 1.0, 4.6 / 12);
  K.wx(-19, 21, -12.85, 0.3, 4.6, 1.0, 0x3a3a3a, [{ at: -14, w: 4, sill: 0, top: 9 }]); K.wx(-19, 21, 12.85, 0.3, 4.6, 1.0, 0x3a3a3a, [{ at: 16, w: 4, sill: 0, top: 9 }]);
  K.box(1, 0, 0, 6, 1.2, 3, 0x9a8a5a); K.box(-8, 0, 5, 1.4, 6, 1.4, 0x3a3a3a); K.box(8, 0, -5, 1.4, 6, 1.4, 0x3a3a3a);   // a dolly, light stands
  // the sci-fi set: rooms in a 2 x 2 with corridors between
  for (const [cx, cz] of [[38, -26], [38, 26], [54, -26], [54, 26]]) {
    K.room(cx - 7, cx + 7, cz - 10, cz + 10, 0, 4.2, 0x6a7a8a, { n: [K.door(cx, 3.4)], s: [K.door(cx, 3.4)], w: [K.door(cz, 3.4)], e: [K.door(cz, 3.4)] });
    K.slab(cx - 7, cx + 7, cz - 10, cz + 10, 4.6, 0.4, 0x4a5a6a);
    K.box(cx, 0, cz, 3, 1.1, 3, 0x2ab0d8);
  }
  // backlot cover
  for (const [x, z] of [[0, -40], [0, 40], [-40, 52], [40, -52], [30, 0], [-4, 26], [4, -26]]) K.crate(x, z, 0x6a5a46);
  K.box(-38, 0, 46, 8, 1.2, 1.2, 0x6a5a46); K.box(38, 0, -46, 8, 1.2, 1.2, 0x6a5a46);
  K.spawn({ x0: -28, x1: 28, z0: 52, z1: 60 }, { x0: -28, x1: 28, z0: -60, z1: -52 });
  MAP_GROUPS[name]._skyColor = 0x15151c;
}

// 🔒 Lockdown: a prison. A two-floor cellblock round a central atrium with a balcony, a yard with watchtowers, a
// cafeteria and a guard house.
function buildLockdownLayout() {
  const name = 'lockdown', K = _bkBegin(name, 110, 140, 0x3a3d40);
  K.perim(9, 0x555a5e);
  const cellC = 0x6a6f74, TOP = 4.6;
  // the cellblock: x -22..22, z -34..34. Cells (4 x 6) down both long sides on two floors, atrium between.
  K.wx(-22, 22, -33.6, 0.8, 0, 9.4, cellC, [K.door(0, 5, 4)]); K.wx(-22, 22, 33.6, 0.8, 0, 9.4, cellC, [K.door(0, 5, 4)]);
  K.wz(-34, 34, -21.6, 0.8, 0, 9.4, cellC, [K.door(-18, 3.4), K.door(18, 3.4)]); K.wz(-34, 34, 21.6, 0.8, 0, 9.4, cellC, [K.door(-18, 3.4), K.door(18, 3.4)]);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z0 = -32 + i * 8, ix0 = sx > 0 ? 9 : -21, ix1 = sx > 0 ? 21 : -9;
      K.wx(ix0, ix1, z0, 0.4, 0, 4.2, cellC);                                                  // cell partitions
      K.box(sx * 17.5, 0, z0 + 4, 1.2, 0.8, 3, 0x4a4e52);                                      // a bunk
    }
    K.wz(-32, 32, sx * 9, 0.5, 0, 4.2, cellC, Array.from({ length: 8 }, (_, i) => K.door(-28 + i * 8, 2.6, 3.4)));   // the cell fronts, a door each
    // the upper floor: cell roofs are the gallery, with a balcony along the atrium and rails
    K.slab(sx > 0 ? 9 : -21.4, sx > 0 ? 21.4 : -9, -33.2, 33.2, TOP, 0.4, 0x7a7e82);
    K.wz(-32, 32, sx * 9.2, 0.3, TOP, 1.1, 0x3a3a3a, [{ at: sx > 0 ? 12 : -12, w: 4, sill: 0, top: 9 }]);   // (the east stair is at z 12, the west at -12)
  }
  // stairs from the atrium floor up to the gallery on both sides, at the two ends
  K.stairs(1.5, -12, 'W', TOP, 3, 0x5a5f64, 0, 1.0, TOP / 12);                  // up to the west gallery
  K.stairs(-1.5, 12, 'E', TOP, 3, 0x5a5f64, 0, 1.0, TOP / 12);                  // and the east one
  // (the atrium is open to the roof; a skylight slab runs overhead)
  K.slab(-22, 22, -34, 34, 9.4, 0.4, 0x2a2d30);
  // yard cover, watchtowers
  for (const [x, z] of [[-36, -10], [36, 10], [-36, 22], [36, -22], [-42, -44], [42, 44]]) K.box(x, 0, z, 6, 1.2, 1.2, 0x7a7e82);
  for (const [x, z] of [[-44, -46], [44, 46]]) {
    K.mound(x - 3, x + 3, z - 3, z + 3, 4.6, 0x6a6f74, [x < 0 ? 's' : 'n']);
  }
  K.room(-52, -34, 0, 14, 0, 4.2, 0x5a5f64, { e: [K.door(7, 3.4)], n: [K.door(-43, 3.4)] }); K.slab(-52, -34, 0, 14, 4.6, 0.4, 0x4a4f54);       // the cafeteria
  K.room(34, 50, -14, 0, 0, 4.2, 0x5a5f64, { w: [K.door(-7, 3.4)], s: [K.door(42, 3.4)] }); K.slab(34, 50, -14, 0, 4.6, 0.4, 0x4a4f54);          // the guard house
  K.box(-43, 0, 8, 2.6, 0.9, 7, 0x4a4e52);
  K.spawn({ x0: -24, x1: 24, z0: 50, z1: 62 }, { x0: -24, x1: 24, z0: -62, z1: -50 });
  MAP_GROUPS[name]._skyColor = 0x1a1c20;
}

// 🎭 Opera: an auditorium of stepped rows rising from a stage, balconies down both sides with box seats, a grand
// lobby and staircase at the front, rehearsal rooms behind the stage.
function buildOperaLayout() {
  const name = 'opera', K = _bkBegin(name, 130, 140, 0x5a2a34);
  K.perim(10, 0x7a2e3c);
  const wall = 0x7a2e3c, gold = 0xe8c050, TOP = 4.6;
  _bkRoof(K, 10, 0x3a1a22);
  // the hall: x -36..36, z -34..30. Stage at the north end, rows rising to the south.
  K.wx(-36, 36, -34.4, 0.8, 0, 10, wall, [K.door(-24, 5, 4), K.door(24, 5, 4)]);          // stage-left / stage-right doors to the rehearsal wing
  K.wz(-34, 30, -35.6, 0.8, 0, 10, wall, [K.door(-12, 4, 4), K.door(12, 4, 4)]); K.wz(-34, 30, 35.6, 0.8, 0, 10, wall, [K.door(-12, 4, 4), K.door(12, 4, 4)]);
  K.wx(-36, 36, 29.6, 0.8, 0, 10, wall, [K.door(-14, 6, 4.4), K.door(0, 8, 4.4), K.door(14, 6, 4.4)]);
  K.mound(-20, 20, -33.6, -24, 1.2, 0x8a6a3a, ['s'], 0.4, 1.0, 5);                          // the stage
  for (const x of [-12, 12]) K.mound(x - 2, x + 2, -33, -29, 1.2, 0x8a6a3a, []);
  for (let i = 0; i < 8; i++) { K.box(0, 0, -12 + i * 3.4, 40, 0.45 * (i + 1), 3.4, 0x6a3a44); for (const sx of [-1, 1]) K.box(sx * 13, 0.45 * (i + 1), -12 + i * 3.4, 12, 0.6, 1.0, gold); }   // stepped rows, a seat block on each
  K.box(-9, 0, -22, 8, 1.0, 3, 0x3a1a22); K.box(9, 0, -22, 8, 1.0, 3, 0x3a1a22);              // the orchestra pit rail, open in the middle for the stage stairs
  // balconies along both walls, with box seats
  for (const sx of [-1, 1]) {
    K.slab(sx > 0 ? 28 : -35.2, sx > 0 ? 35.2 : -28, -30, 26, TOP, 0.4, 0x8a4a54);
    K.wz(-30, 26, sx * 28.2, 0.3, TOP, 1.1, gold, [{ at: 20, w: 4, sill: 0, top: 9 }]);
    K.stairs(sx * 16.5, 20, sx > 0 ? 'E' : 'W', TOP, 3, 0x6a3a44, 0, 1.0, TOP / 12);   // up the side of the hall to the balcony
  }
  // the lobby, the grand staircase to a foyer
  K.room(-36, 36, 30, 52, 0, 10, 0x6a2a34, { n: [K.door(-14, 6, 4.4), K.door(0, 8, 4.4), K.door(14, 6, 4.4)], s: [K.door(-10, 6, 4.4), K.door(10, 6, 4.4)] }, 1);
  K.slab(-36, 36, 30, 52, 10.4, 0.4, 0x3a1a22);
  K.slab(-36, 36, 44, 51, TOP, 0.4, 0x8a4a54);
  K.stairs(0, 32.5, 'S', TOP, 8, 0xa87a5a, 0, 1.0, TOP / 12);
  K.wx(-36, 36, 44.15, 0.3, TOP, 1.1, gold, [{ at: 0, w: 9, sill: 0, top: 9 }]);
  for (const x of [-26, 26]) K.box(x, 0, 38, 2, 5, 2, gold);
  // the rehearsal wing behind the stage
  K.room(-52, -38, -62, -36, 0, 4.2, 0x6a2a34, { e: [K.door(-45, 3.4)], s: [K.door(-45, 3.4)] }); K.slab(-52, -38, -62, -36, 4.6, 0.4, 0x3a1a22);
  K.room(38, 52, -62, -36, 0, 4.2, 0x6a2a34, { w: [K.door(-45, 3.4)], s: [K.door(45, 3.4)] }); K.slab(38, 52, -62, -36, 4.6, 0.4, 0x3a1a22);
  for (const x of [-12, 0, 12]) K.crate(x, -52, 0x4a2a2a);
  K.spawn({ x0: -24, x1: 24, z0: 56, z1: 66 }, { x0: -24, x1: 24, z0: -66, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0x1a1015;
}

// 🐀 Sewer: rock blocks with big chambers cut into them, and tunnels between. A main tunnel the length of the map,
// two cross tunnels, an acid pool in each chamber.
function buildSewerLayout() {
  const name = 'sewer', K = _bkBegin(name, 110, 150, 0x3e4a3c);
  K.perim(5.4, 0x44503f);
  const rock = 0x56604f, H = 5.4;
  _bkRoof(K, H, 0x2a3328);
  // six blocks: x bands [-50,-4] and [4,50], z bands [-54,-33], [-27,27], [33,54]
  const xs = [[-50, -4], [4, 50]], zs = [[-54, -33], [-27, 27], [33, 54]];
  zs.forEach((zb, r) => xs.forEach((xb, c) => {
    const mx = (xb[0] + xb[1]) / 2, mz = (zb[0] + zb[1]) / 2, inner = c === 0 ? 1 : -1;
    const o = {};
    o[c === 0 ? 'e' : 'w'] = [K.door(mz, 5, 4.4)];                                      // onto the main tunnel
    if (r === 1) { o.n = [K.door(mx, 5, 4.4)]; o.s = [K.door(mx, 5, 4.4)]; }               // onto the cross tunnels
    else { o[r === 0 ? 's' : 'n'] = [K.door(mx, 5, 4.4)]; }
    K.room(xb[0], xb[1], zb[0], zb[1], 0, H, rock, o, 1.2);
    if (r === 1) {                                                                      // the big chambers: an acid pool, pillars, a ledge
      K.pool(mx, mz, 6, 'acid', 0x6fd06a);
      for (const [dx, dz] of [[-12, -14], [12, -14], [-12, 14], [12, 14]]) K.box(mx + dx, 0, mz + dz, 2.4, H, 2.4, 0x6a745e);
      K.mound(xb[0] + 1.4, xb[0] + 9, mz - 4, mz + 4, 1.0, 0x66705e, []);
    } else {
      for (const dx of [-12, 0, 12]) K.box(mx + dx, 0, mz, 2.0, 2.0, 2.0, 0x66705e);
    }
  }));
  K.pool(0, 0, 2.6, 'acid', 0x6fd06a);
  for (const z of [-30, 30]) for (const x of [-20, 20]) K.box(x, 0, z, 1.6, 1.4, 1.6, 0x66705e);
  K.spawn({ x0: -20, x1: 20, z0: 58, z1: 70 }, { x0: -20, x1: 20, z0: -70, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0x1c241c;
}

Object.assign(_BESPOKE, { cyber: buildCyberLayout, space: buildSpaceLayout, orbital_station: buildOrbitalLayout, gravity_lab: buildGravityLabLayout, glassworks: buildGlassworksLayout,
  studio: buildStudioLayout, lockdown: buildLockdownLayout, opera: buildOperaLayout, sewer: buildSewerLayout });

// A reactor-style core: a block with a catwalk round it at `top`, a stair up on each side. (hx, hz) is the catwalk's
// half-size; the block stands through it.
function _bkCore(K, cx, cz, hx, hz, top, blockW, blockH, c, glow) {
  K.box(cx, 0, cz, blockW, top - 0.2, blockW, c); K.box(cx, top - 0.2, cz, blockW * 0.6, blockH, blockW * 0.6, glow);
  K.slab(cx - hx, cx + hx, cz - hz, cz + hz, top, 0.4, 0x8a8f94);
  const gap = [{ at: 0, w: 4, sill: 0, top: 9 }];
  K.wx(cx - hx, cx + hx, cz - hz + 0.15, 0.3, top, 1.0, 0x3a3f46, [{ at: cx, w: 4, sill: 0, top: 9 }]); K.wx(cx - hx, cx + hx, cz + hz - 0.15, 0.3, top, 1.0, 0x3a3f46, [{ at: cx, w: 4, sill: 0, top: 9 }]);
  K.wz(cz - hz, cz + hz, cx - hx + 0.15, 0.3, top, 1.0, 0x3a3f46, [{ at: cz, w: 4, sill: 0, top: 9 }]); K.wz(cz - hz, cz + hz, cx + hx - 0.15, 0.3, top, 1.0, 0x3a3f46, [{ at: cz, w: 4, sill: 0, top: 9 }]);
  const n = 12, d = 1.0, L = (n - 1) * d + 0.5;
  K.stairs(cx, cz + hz + L, 'N', top, 3, 0x6a7078, 0, d, top / n); K.stairs(cx, cz - hz - L, 'S', top, 3, 0x6a7078, 0, d, top / n);
  K.stairs(cx + hx + L, cz, 'W', top, 3, 0x6a7078, 0, d, top / n); K.stairs(cx - hx - L, cz, 'E', top, 3, 0x6a7078, 0, d, top / n);
}

// ☢️ Chernobyl: a reactor hall with a core and a catwalk, two cooling-tower shells, two apartment blocks, a bunker.
function buildChernobylLayout() {
  const name = 'chernobyl', K = _bkBegin(name, 140, 140, 0x58604f);
  K.perim(8, 0x6f766a);
  const conc = 0x8a8f86;
  K.room(-34, 34, -32, 32, 0, 9, conc, { n: [K.door(0, 6, 4.4), K.door(-20, 4, 4.4), K.door(20, 4, 4.4)], s: [K.door(0, 6, 4.4), K.door(-20, 4, 4.4), K.door(20, 4, 4.4)], w: [K.door(0, 6, 4.4)], e: [K.door(0, 6, 4.4)] }, 1.2);
  K.slab(-34, 34, -32, 32, 9.4, 0.4, 0x4a4f46);
  _bkCore(K, 0, 0, 14, 14, 4.6, 12, 3.2, 0x5a6254, 0x7aff3a);
  for (const [x, z] of [[-26, -24], [26, -24], [-26, 24], [26, 24]]) K.box(x, 0, z, 3, 9, 3, 0x6f766a);
  for (const [x, z] of [[-22, 10], [22, -10], [8, -26]]) K.crate(x, z, 0x6a6a5a);
  // the cooling-tower shells
  for (const [cx, cz] of [[-52, -42], [52, 42]]) {
    K.wx(cx - 12, cx + 12, cz - 11.4, 1.2, 0, 10, 0x7a7f76, [K.door(cx, 5, 4.4)]); K.wx(cx - 12, cx + 12, cz + 11.4, 1.2, 0, 10, 0x7a7f76, [K.door(cx, 5, 4.4)]);
    K.wz(cz - 12, cz + 12, cx - 11.4, 1.2, 0, 10, 0x7a7f76, [K.door(cz, 5, 4.4)]); K.wz(cz - 12, cz + 12, cx + 11.4, 1.2, 0, 10, 0x7a7f76, [K.door(cz, 5, 4.4)]);
    K.box(cx, 0, cz, 4, 1.2, 4, 0x5a5f56); K.poi('tower shell', cx + 6, cz + 6, 0);
  }
  // two apartment blocks
  _bkBuilding(K, 42, 64, -30, -12, { floors: 3, color: 0x7a8074, roof: 0x4a4f46, doors: ['w', 's'] });
  _bkBuilding(K, -64, -42, 12, 30, { floors: 3, color: 0x7a8074, roof: 0x4a4f46, doors: ['e', 'n'] });
  K.hut(-8, 8, -52, -42, 0x6a6f64, 'ns', 3.4, 0x3a3f36); K.hut(-8, 8, 42, 52, 0x6a6f64, 'ns', 3.4, 0x3a3f36);
  // barrels, containers, a wrecked truck
  for (const [x, z] of [[-40, 6], [40, -6], [-14, 40], [14, -40], [-44, -20], [44, 20]]) { K.box(x, 0, z, 1.2, 1.6, 1.2, 0x6a7a3a); K.box(x + 1.5, 0, z + 0.4, 1.2, 1.6, 1.2, 0x5a5f66); K.box(x + 0.6, 0, z + 1.8, 1.2, 1.6, 1.2, 0x6a7a3a); }
  K.pool(-18, -46, 2.4, 'acid', 0x7aff3a); K.pool(18, 46, 2.4, 'acid', 0x7aff3a);
  K.spawn({ x0: -26, x1: 26, z0: 58, z1: 66 }, { x0: -26, x1: 26, z0: -66, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0x8a9482;
}

// 🛢️ Refinery: a control building in the middle, a tank farm, columns, and pipe racks you can walk under and along.
function buildRefineryLayout() {
  const name = 'refinery', K = _bkBegin(name, 140, 140, 0x4f4a42);
  K.perim(8, 0x6a6a6a);
  _bkBuilding(K, -13, 13, -9, 9, { floors: 2, color: 0x8a8a84, roof: 0x5a5a56, doors: ['n', 's', 'e', 'w'] });
  // tanks: solid, with a stair up one side to the roof
  [[-42, -26], [42, 26], [-42, 26], [42, -26]].forEach(([x, z], i) => K.mound(x - 7, x + 7, z - 7, z + 7, 4.6, i % 2 ? 0xb8b2a4 : 0xa8a294, [x < 0 ? 'e' : 'w']));
  // pipe racks: a walkway on pillars at 4.6 along each side of the middle, stairs at both ends
  for (const z of [-40, 40]) {
    for (let x = -50; x <= 50; x += 12.5) K.box(x, 0, z, 1.0, 4.2, 1.0, 0x5a5f66);
    K.slab(-52, 52, z - 1.5, z + 1.5, 4.6, 0.4, 0x7a7e82);
    K.wx(-52, 52, z - 1.35, 0.3, 4.6, 1.0, 0x3a3a3a); K.wx(-52, 52, z + 1.35, 0.3, 4.6, 1.0, 0x3a3a3a);
    K.stairs(63.5, z, 'W', 4.6, 3, 0x6a7078, 0, 1.0, 4.6 / 12); K.stairs(-63.5, z, 'E', 4.6, 3, 0x6a7078, 0, 1.0, 4.6 / 12);
  }
  // distillation columns and the flare
  for (const [x, z] of [[-22, -22], [22, 22], [-22, 22], [22, -22], [0, -26], [0, 26]]) { K.box(x, 0, z, 4.4, 14, 4.4, 0x8a8a84); K.box(x, 3, z, 5.4, 0.6, 5.4, 0xd8452a); K.box(x, 8, z, 5.4, 0.6, 5.4, 0xd8452a); }
  K.box(-58, 0, 0, 1.6, 30, 1.6, 0x5a5f66); K.box(58, 0, 0, 1.6, 30, 1.6, 0x5a5f66);
  for (const [x, z] of [[-30, 0], [30, 0], [12, -52], [-12, 52], [-12, -20], [12, 20]]) K.crate(x, z, 0x7a6a4a);
  K.hut(-6, 6, -56, -48, 0x7a7a74, 'ns', 3.4, 0x4a4a46); K.hut(-6, 6, 48, 56, 0x7a7a74, 'ns', 3.4, 0x4a4a46);
  K.spawn({ x0: -26, x1: 26, z0: 58, z1: 66 }, { x0: -26, x1: 26, z0: -66, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0x7a8590;
}

// 🔥 Foundry: a casting hall with a glowing pit at its heart and rings of catwalk round it, crucible racks, a slag
// floor with pools you have to go round.
function buildFoundryLayout() {
  const name = 'foundry', K = _bkBegin(name, 140, 140, 0x3e3a36);
  K.perim(9, 0x5a4a40);
  const steel = 0x6a5a50;
  K.room(-36, 36, -30, 30, 0, 9, steel, { n: [K.door(0, 6, 4.4), K.door(-24, 4, 4.4), K.door(24, 4, 4.4)], s: [K.door(0, 6, 4.4), K.door(-24, 4, 4.4), K.door(24, 4, 4.4)], w: [K.door(0, 6, 4.4), K.door(-18, 4, 4.4), K.door(18, 4, 4.4)], e: [K.door(0, 6, 4.4), K.door(-18, 4, 4.4), K.door(18, 4, 4.4)] }, 1.2);
  K.slab(-36, 36, -30, 30, 9.4, 0.4, 0x2a2420);
  K.pool(0, 0, 7, 'lava', 0xff6a1a);                                                    // the pit
  K.box(0, 0, -9.5, 18, 1.2, 1.2, 0x4a3f38); K.box(0, 0, 9.5, 18, 1.2, 1.2, 0x4a3f38); K.box(-9.5, 0, 0, 1.2, 1.2, 18, 0x4a3f38); K.box(9.5, 0, 0, 1.2, 1.2, 18, 0x4a3f38);   // a low kerb round it
  // catwalks across the hall at 4.6 along both long sides, reached by stairs at the ends
  for (const sz of [-1, 1]) {
    K.slab(-32, 32, sz * 24 - 2, sz * 24 + 2, 4.6, 0.4, 0x7a6a5a);
    K.wx(-32, 32, sz * 24 - sz * 1.85, 0.3, 4.6, 1.0, 0x3a3a3a, [{ at: -31.5, w: 4, sill: 0, top: 9 }]);
    K.stairs(-31.5, sz * 10.5, sz > 0 ? 'S' : 'N', 4.6, 3, 0x6a5a50, 0, 1.0, 4.6 / 12);          // up from the hall floor to the near end of the catwalk
  }
  // crucibles and ladles
  for (const [x, z] of [[-24, -12], [24, 12], [-24, 12], [24, -12]]) { K.box(x, 0, z, 5, 3.4, 5, 0x5a4a40); K.box(x, 3.4, z, 3, 1.0, 3, 0xff8a2a); }
  for (const x of [-12, 12]) K.box(x, 0, -17, 1.4, 6, 1.4, 0x4a3f38);
  // the yard: slag heaps, pools, scrap
  K.pool(-52, 40, 4, 'lava', 0xff6a1a); K.pool(52, -40, 4, 'lava', 0xff6a1a); K.pool(-48, -44, 3, 'lava', 0xff6a1a); K.pool(50, 44, 3, 'lava', 0xff6a1a);
  for (const [x, z] of [[-52, 12], [52, -12], [-44, -20], [44, 20], [-14, 46], [14, -46], [-60, -40], [60, 40]]) { K.box(x, 0, z, 7, 1.0, 6, 0x3a3430, x * 0.1); K.box(x, 1.0, z, 4, 0.9, 3.4, 0x3a3430, x * 0.1); }
  for (const [x, z] of [[-30, 50], [30, -50], [-4, 44], [4, -44]]) K.crate(x, z, 0x5a4a40);
  K.spawn({ x0: -26, x1: 26, z0: 58, z1: 66 }, { x0: -26, x1: 26, z0: -66, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0x2a1a12;
}

// ⚓ Carrier: a flight deck. An island of three floors, a hangar amidships with aircraft inside, parked jets and
// tugs on the deck, with the two teams at the bow and the stern.
function buildCarrierLayout() {
  const name = 'carrier', K = _bkBegin(name, 70, 170, 0x5a6168);
  K.perim(3.6, 0x3a4048);
  const gray = 0x7a828a;
  // the island, on the starboard side
  _bkBuilding(K, 16, 32, -14, 14, { floors: 3, color: 0x8a929a, roof: 0x5a626a, doors: ['w', 'n', 's'] });
  K.box(24, 13.8, 0, 3, 5, 3, 0x5a626a); K.box(24, 18.8, 0, 8, 1.4, 5, 0x2a6fc9);
  // the hangar amidships: a roofed bay with its great doors open at both sides
  K.room(-30, 10, -22, 22, 0, 6, gray, { n: [K.door(-10, 10, 5), K.door(-26, 5, 4.4)], s: [K.door(-10, 10, 5), K.door(-26, 5, 4.4)], w: [K.door(0, 6, 4.4)], e: [K.door(0, 6, 4.4)] }, 1);
  K.slab(-30, 10, -22, 22, 6.4, 0.4, 0x4a5058);
  const jet = (x, z, r, c) => { const cs = Math.cos(r), sn = Math.sin(r), at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    let p = at(0, 0); K.box(p[0], 0, p[1], 3, 2.6, 15, c, r); p = at(0, 1); K.box(p[0], 0, p[1], 14, 0.9, 4, c, r); p = at(0, 6.5); K.box(p[0], 0, p[1], 5.5, 0.8, 2.2, c, r); K.box(p[0], 0, p[1], 0.6, 4, 2.4, c, r); };
  jet(-18, -2, 0, 0x6a7280); jet(-4, 8, 0.1, 0x6a7280);
  [[-22, 40, 0.3], [10, 56, -0.2], [-14, -42, 3.3], [8, -60, 2.9], [-8, 24, 0], [-24, -30, 0.2]].forEach(([x, z, r], i) => { if (Math.abs(z) > 30 || x < -30 || x > 12) jet(x, z, r, i % 2 ? 0x6a7280 : 0x7a8290); });
  for (const [x, z] of [[-26, 64], [24, 66], [-24, -66], [26, -64], [0, 30], [0, -30]]) K.box(x, 0, z, 3.4, 1.6, 2.2, 0xe8c030);        // tugs
  for (const [x, z] of [[-30, 20], [30, -20]]) K.crate(x, z, 0x5a6168);
  K.box(0, 0, 70, 12, 1.2, 1.2, 0x8a929a); K.box(0, 0, -70, 12, 1.2, 1.2, 0x8a929a);                                                  // jet-blast deflectors
  K.spawn({ x0: -22, x1: 22, z0: 74, z1: 82 }, { x0: -22, x1: 22, z0: -82, z1: -74 });
  MAP_GROUPS[name]._skyColor = 0x7fa6c9;
}

// 🌊 Pearl Harbor: a dock and a battleship. The ship's deck is two metres up with a stair on to it, a superstructure
// and turrets; the dock has warehouses, cranes and tanks to fight round and through.
function buildPearlHarborLayout() {
  const name = 'pearl_harbor', K = _bkBegin(name, 160, 170, 0x8a8a7a);
  K.perim(7, 0x7a8a96);
  const hull = 0x5a6a76;
  // the battleship, moored along the east side
  K.box(26, 0, 0, 20, 3.2, 100, hull);                                                      // hull and main deck, y = 3.2
  K.box(26, 3.2, -20, 6, 1.6, 6, 0x4a5a66); K.box(26, 3.2, 20, 6, 1.6, 6, 0x4a5a66); K.box(26, 3.2, 38, 6, 1.6, 6, 0x4a5a66);   // turrets (the barrels: the long boxes)
  K.box(26, 4.0, -26, 1.0, 1.0, 10, 0x3a4650); K.box(26, 4.0, 14, 1.0, 1.0, 10, 0x3a4650);
  _bkBuilding(K, 20, 32, -8, 8, { floors: 2, color: 0x6a7a86, roof: 0x4a5a66, doors: ['w', 'n', 's'], base: 3.2 });          // the superstructure, on the deck
  for (const z of [-36, 0, 30]) K.stairs(8.5, z, 'E', 3.2, 3, 0x6a7078, 0, 1.0, 3.2 / 8);                                          // gangways up from the quay
  // the quay: warehouses, cranes, tanks, crates
  K.room(-48, -30, -44, -22, 0, 5.4, 0x8a8478, { e: [K.door(-33, 5, 4.4)], s: [K.door(-39, 4, 4.4)] }); K.slab(-48, -30, -44, -22, 5.8, 0.4, 0x5a5448);
  K.room(-48, -30, 22, 44, 0, 5.4, 0x8a8478, { e: [K.door(33, 5, 4.4)], n: [K.door(-39, 4, 4.4)] }); K.slab(-48, -30, 22, 44, 5.8, 0.4, 0x5a5448);
  K.room(-12, 4, -8, 8, 0, 4.2, 0x7a8286, { n: [K.door(-4, 3.4)], s: [K.door(-4, 3.4)], e: [K.door(0, 3.4)], w: [K.door(0, 3.4)] }); K.slab(-12, 4, -8, 8, 4.6, 0.4, 0x4a5256);
  for (const [x, z] of [[-14, -40], [-14, 40]]) { K.box(x - 2, 0, z, 0.8, 12, 0.8, 0xc8402a); K.box(x + 2, 0, z, 0.8, 12, 0.8, 0xc8402a); K.box(x, 11, z, 5, 0.8, 0.8, 0xc8402a); K.box(x + 6, 11, z, 12, 0.6, 0.6, 0xc8402a); }   // dock cranes
  K.mound(-24, -10, -20, -6, 4.6, 0xb8b2a4, ['e']); K.mound(-24, -10, 6, 20, 4.6, 0xa8a294, ['e']);                                         // fuel tanks
  for (const [x, z] of [[-20, 0], [-6, -26], [-6, 26], [4, -50], [4, 50], [-26, 52], [-26, -52], [10, 14], [10, -14]]) K.crate(x, z, 0x7a6a4a);
  // An escort destroyer alongside the western quay, with two independent gangways.
  K.box(-66, 0, 0, 18, 2.4, 90, 0x394e5b);
  _bkBuilding(K, -72, -60, -9, 9, { floors: 2, color: 0x7f929d, roof: 0x3b505e, doors: ['n', 's', 'e', 'w'], base: 2.4 });
  for (const z of [-17, 17]) K.stairs(-51.5, z, 'W', 2.4, 4, 0x71838b, 0, 1, 0.4);
  for (const z of [-30, 30]) {
    K.box(-66, 2.4, z, 7, 1.8, 7, 0x596e7a);
    for (const x of [-67.5, -64.5]) K.box(x, 3.4, z + Math.sign(z) * 4, 0.7, 0.7, 9, 0x293f4b);
  }
  K.box(-66, 11.6, 0, 1, 8, 1, 0x394e5b);
  K.box(-66, 17.6, 0, 10, 0.6, 0.6, 0x394e5b);
  for (const x of [-74.7, -57.3]) K.wz(-45, 45, x, 0.3, 2.4, 1.1, 0xb3c2ca, [-17, 17].map(at => ({ at, w: 5, sill: 0, top: 2 })));
  for (const z of [-43, 43]) K.box(-66, 2.4, z, 4, 1.2, 2, 0x526674);
  K.poi('escort deck', -66, 17, 2.4);
  K.spawn({ x0: -34, x1: 6, z0: 64, z1: 78 }, { x0: -34, x1: 6, z0: -78, z1: -64 });
  MAP_GROUPS[name]._skyColor = 0x9ac8e8;
}

// 🎈 Skydock: an airship moored between two towers. The airship's hull floats three metres up -- you can run under
// it -- towers have three floors and are joined by a high catwalk, with hangars at each end.
function buildSkydockLayout() {
  const name = 'skydock', K = _bkBegin(name, 130, 150, 0x5a6c7c);
  K.perim(8, 0x7a8c9c);
  K.box(0, 3.2, 0, 14, 9, 60, 0xd8d2c0); K.box(0, 2.4, -6, 7, 1.2, 14, 0x6a4a3a); K.box(0, 5.5, -33, 5, 5, 5, 0xc8c2b0); K.box(0, 5.5, 33, 5, 5, 5, 0xc8c2b0);   // the airship
  // two mooring towers, three floors, joined at the roof by a catwalk
  _bkBuilding(K, -40, -22, -12, 12, { floors: 3, color: 0x7a8c9c, roof: 0x4a5c6c, doors: ['e', 'n', 's'], gaps: { e: [0] } });
  _bkBuilding(K, 22, 40, -12, 12, { floors: 3, color: 0x7a8c9c, roof: 0x4a5c6c, doors: ['w', 'n', 's'], gaps: { w: [0] } });
  K.slab(-22, 22, -1.6, 1.6, 13.8, 0.4, 0x6a7c8c); K.wx(-22, 22, -1.45, 0.3, 13.8, 1.1, 0x3a3a3a); K.wx(-22, 22, 1.45, 0.3, 13.8, 1.1, 0x3a3a3a);
  K.poi('catwalk', 0, 0, 13.8);
  // hangars
  for (const sz of [-1, 1]) {
    const z0 = sz > 0 ? 40 : -56, z1 = sz > 0 ? 56 : -40;
    K.room(-30, 30, z0, z1, 0, 7, 0x6a7c8c, { [sz > 0 ? 'n' : 's']: [K.door(0, 12, 5.4), K.door(-22, 5, 4.4), K.door(22, 5, 4.4)], [sz > 0 ? 's' : 'n']: [K.door(0, 8, 5)] }, 1);
    K.slab(-30, 30, z0, z1, 7.4, 0.4, 0x3a4c5c);
    for (const x of [-16, 16]) K.box(x, 0, sz * 48, 5, 2.4, 3, 0x7a8696);
  }
  for (const [x, z] of [[-14, -26], [14, 26], [-14, 26], [14, -26], [-50, 10], [50, -10]]) K.crate(x, z, 0x8a7a5a);
  for (const x of [-56, 56]) K.box(x, 0, 0, 3, 8, 12, 0x5a6c7c);
  K.spawn({ x0: -22, x1: 22, z0: 62, z1: 70 }, { x0: -22, x1: 22, z0: -70, z1: -62 });
  MAP_GROUPS[name]._skyColor = 0xb4d6f0;
}

// 💥 Doomsday: a wrecked city round a missile silo. A collapsed highway you can walk along, shells of buildings,
// a command bunker entered from the street, rubble.
function buildDoomsdayLayout() {
  const name = 'doomsday', K = _bkBegin(name, 140, 140, 0x4a4036);
  K.perim(8, 0x5a4a3a);
  const rub = 0x5a4a3a, burnt = 0x2a2420;
  // the silo: a ring wall with four gaps, the hatch in the middle, a stair up onto the rim
  K.wx(-12, 12, -11.6, 1.2, 0, 3.6, 0x6a6258, [K.door(0, 5, 3)]); K.wx(-12, 12, 11.6, 1.2, 0, 3.6, 0x6a6258, [K.door(0, 5, 3)]);
  K.wz(-12, 12, -11.6, 1.2, 0, 3.6, 0x6a6258, [K.door(0, 5, 3)]); K.wz(-12, 12, 11.6, 1.2, 0, 3.6, 0x6a6258, [K.door(0, 5, 3)]);
  K.box(0, 0, 0, 10, 0.8, 10, 0x3a3a3a); K.box(0, 0.8, 0, 5, 0.6, 5, 0xd8420a);
  // the collapsed highway: a raised road slab along z, with ramps at each end and gaps (cars as cover)
  K.slab(-32, -26, -52, 52, 4.6, 0.6, 0x4a4a4c);
  K.wz(-52, 52, -32.15, 0.3, 4.6, 1.0, 0x6a6a6a); K.wz(-52, 52, -25.85, 0.3, 4.6, 1.0, 0x6a6a6a);
  for (let z = -48; z <= 48; z += 12) K.box(-29, 0, z, 1.6, 4.0, 1.6, 0x5a5a5a);
  K.stairs(-29, 63.5, 'N', 4.6, 3, 0x5a5a5c, 0, 1.0, 4.6 / 12); K.stairs(-29, -63.5, 'S', 4.6, 3, 0x5a5a5c, 0, 1.0, 4.6 / 12);
  K.box(-29, 4.6, -10, 2.4, 1.2, 4.6, 0x7a3a2a); K.box(-28, 4.6, 24, 2.4, 1.2, 4.6, 0x3a4a6a);
  // shells of buildings: three walls and an open side, tall, burnt
  const shell = (x0, x1, z0, z1, open) => {
    if (open !== 'n') K.wx(x0, x1, z0 + 0.5, 1.0, 0, 7, burnt, [K.door((x0 + x1) / 2, 5, 3.4)]);
    if (open !== 's') K.wx(x0, x1, z1 - 0.5, 1.0, 0, 7, burnt, [K.door((x0 + x1) / 2, 5, 3.4)]);
    if (open !== 'w') K.wz(z0 + 1, z1 - 1, x0 + 0.5, 1.0, 0, 7, burnt, [K.win((z0 + z1) / 2, 3, 1.3, 3.6)]);
    if (open !== 'e') K.wz(z0 + 1, z1 - 1, x1 - 0.5, 1.0, 0, 7, burnt, [K.win((z0 + z1) / 2, 3, 1.3, 3.6)]);
    K.box((x0 + x1) / 2, 0, (z0 + z1) / 2 + 1, 2.4, 1.2, 1.4, rub); K.poi('shell', x0 + 3, (z0 + z1) / 2 - 3, 0);
  };
  shell(14, 34, -44, -26, 'w'); shell(40, 60, -20, -2, 'w'); shell(14, 34, 26, 44, 'e'); shell(40, 60, 10, 28, 'n');
  shell(-62, -42, -46, -30, 'e'); shell(-62, -42, 32, 48, 'e');
  // the command bunker (south-east), entered by a stair-less ramp of steps
  K.room(38, 58, 36, 52, 0, 4.2, 0x6a6a62, { n: [K.door(48, 4, 3.6)], w: [K.door(44, 3.4, 3.4)] }); K.slab(38, 58, 36, 52, 4.6, 0.4, 0x4a4a42);
  K.box(48, 0, 44, 8, 1.1, 2, 0x5a5a52);
  // rubble heaps and burnt cars
  _bkScatter(name, 16, { x0: -58, x1: 58, z0: -52, z1: 52, gap: 6 }, [[-14, 14, -14, 14], [-36, -22, -56, 56], [-30, 30, 58, 70], [-30, 30, -70, -58], [12, 62, -46, -0], [10, 62, 8, 30], [36, 60, 34, 54]], (x, z, i, rnd) => { K.box(x, 0, z, 3 + rnd() * 4, 1.1 + rnd() * 1.2, 3 + rnd() * 3, rub, rnd() * 3); });
  K.spawn({ x0: -22, x1: 22, z0: 58, z1: 66 }, { x0: -22, x1: 22, z0: -66, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0x4a2a1a;
}

// 🌋 Volcano: obsidian ridges and lava pools across a black plain, a caldera in the middle you climb in rings, rock
// arches to cross, a shrine on the south rim.
function buildVolcanoLayout() {
  if (window.PVP_VOLCANO) return PVP_VOLCANO.build();
  const name = 'volcano', K = _bkBegin(name, 140, 140, 0x180f0d);
  K.perim(14, 0x120c0b);
  const obs = 0x111010, ash = 0x251c19, rim = 0x3a2118, ember = 0xff6a1a;
  const safe = [
    { x: 0, z: 61, w: 58, d: 18, rot: 0 }, { x: 0, z: -61, w: 58, d: 18, rot: 0 },
    { x: -61, z: 0, w: 18, d: 58, rot: 0 }, { x: 61, z: 0, w: 18, d: 58, rot: 0 },
    { x: -33, z: 33, w: 38, d: 20, rot: -0.35 }, { x: 33, z: -33, w: 38, d: 20, rot: -0.35 },
    { x: -33, z: -33, w: 38, d: 20, rot: 0.35 }, { x: 33, z: 33, w: 38, d: 20, rot: 0.35 },
    { x: 0, z: 0, w: 41, d: 41, rot: 0 },
    { x: -42, z: 0, w: 32, d: 8, rot: 0.12 }, { x: 42, z: 0, w: 32, d: 8, rot: 0.12 },
    { x: 0, z: -42, w: 8, d: 32, rot: -0.12 }, { x: 0, z: 42, w: 8, d: 32, rot: -0.12 },
  ];

  // The floor reads as molten first, arena second: safe play happens on black
  // rock plates and ridges, with high-damage lava filling the dead space.
  K.lavaSheet(0, 0, 134, 134, 28, safe, 0xff3a0a);
  K.lavaPaint(0, 35, 22, 18, ember, 0);
  K.lavaPaint(0, -35, 22, 18, ember, 0);
  K.lavaPaint(-35, 0, 18, 22, ember, 0);
  K.lavaPaint(35, 0, 18, 22, ember, 0);
  K.lavaPaint(-56, -34, 18, 20, 0xff5412, 0.14);
  K.lavaPaint(56, 34, 18, 20, 0xff5412, 0.14);
  K.lavaPaint(-56, 34, 18, 20, 0xff7a1a, -0.14);
  K.lavaPaint(56, -34, 18, 20, 0xff7a1a, -0.14);
  K.lavaPaint(0, 18, 42, 8, 0xff5a12, 0);
  K.lavaPaint(0, -18, 42, 8, 0xff5a12, 0);

  // Safe obsidian islands. They are low and chunky so nothing visually fights
  // the theme, but they give readable routes across the lava.
  const plate = (x, z, w, d, rot = 0) => {
    K.box(x, 0, z, w, 0.34, d, obs, rot);
    K.box(x, 0.34, z, w * 0.82, 0.18, d * 0.82, ash, rot);
  };
  [
    [0, 61, 54, 16, 0], [0, -61, 54, 16, 0],
    [-61, 0, 16, 54, 0], [61, 0, 16, 54, 0],
    [-31, 31, 28, 14, -0.35], [31, -31, 28, 14, -0.35],
    [-31, -31, 28, 14, 0.35], [31, 31, 28, 14, 0.35],
  ].forEach(p => plate(...p));

  // Central caldera: climbed in black rings, with a real hot crater.
  [[32, 0.7], [27, 1.4], [22, 2.1], [17, 2.8]].forEach(([w, top], i) => K.box(0, 0, 0, w, top, w, i % 2 ? rim : obs, i * 0.18));
  K.box(0, 2.8, 0, 10, 0.3, 10, 0x120b09); K.pool(0, 0, 5.6, 'lava', ember);

  // Black basalt pillars: the map's cover language is volcanic rock, not crates.
  for (const [x, z, h, w] of [
    [-48, -8, 10, 3.0], [48, 8, 10, 3.0], [-18, -44, 8, 2.6], [18, 44, 8, 2.6],
    [-44, 44, 12, 3.4], [44, -44, 12, 3.4], [-16, 18, 7, 2.4], [16, -18, 7, 2.4],
    [-58, 24, 9, 2.6], [58, -24, 9, 2.6],
  ]) {
    K.box(x, 0, z, w, h, w, obs, (x + z) * 0.04);
    K.box(x, h, z, w * 0.72, 1.2, w * 0.72, 0x070606, (x - z) * 0.03);
  }

  // A few narrow ridges for rotations; no off-theme props.
  for (const [x, z, w, d, rot] of [[-40, 0, 26, 2.6, 0.12], [40, 0, 26, 2.6, 0.12], [0, -40, 2.6, 26, -0.12], [0, 40, 2.6, 26, -0.12]]) {
    K.box(x, 0, z, w, 2.4, d, obs, rot);
    K.box(x, 2.4, z, w * 0.72, 0.8, d * 0.72, 0x0b0909, rot);
  }
  // Bright cracks make the "lava everywhere except the route" read instantly.
  const rnd = _thRng('volcano:cracks:v2');
  for (let i = 0; i < 36; i++) {
    const x = (rnd() * 2 - 1) * 62, z = (rnd() * 2 - 1) * 62;
    if (safe.some(r => _pointInRotRect(x, z, r))) continue;
    K.lavaPaint(x, z, 5 + rnd() * 16, 0.34 + rnd() * 0.42, rnd() < 0.5 ? 0xff7a1a : 0xff3a0a, rnd() * Math.PI, 0.72);
  }
  for (const z of [-69, 69]) {
    K.lavaPaint(-36, z, 22, 1.8, 0xff7a1a, 0);
    K.lavaPaint(36, z, 22, 1.8, 0xff7a1a, 0);
  }

  K.spawn({ x0: -26, x1: 26, z0: 60, z1: 66 }, { x0: -26, x1: 26, z0: -66, z1: -60 });
  MAP_GROUPS[name]._skyColor = 0x2a0804;
}

// 🎡 Carnival: a midway. A carousel with a ring of posts under a canopy, a haunted house to go through, a big top with a
// ring in the middle, game booths down the lanes, a ferris wheel's base platform.
function buildCarnivalLayout() {
  const name = 'carnival', K = _bkBegin(name, 140, 140, 0xcdb08a);
  K.perim(7, 0xd8483a);
  const red = 0xd8483a, blue = 0x3a8fd0, yellow = 0xf2c93a, cream = 0xf5ead0;
  // the carousel: eight posts in a ring, a canopy overhead at 4.2 you can walk under, a platform in the middle
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K.box(Math.cos(a) * 9, 0, Math.sin(a) * 9, 0.8, 3.8, 0.8, i % 2 ? red : yellow); }
  K.slab(-11, 11, -11, 11, 4.2, 0.4, red);
  K.box(0, 0, 0, 6, 0.6, 6, 0x8a6a3a); K.box(0, 0.6, 0, 1.2, 3.2, 1.2, 0xe8d8b0);
  // the haunted house: two floors, doors on three sides
  _bkBuilding(K, -50, -28, -20, 4, { floors: 2, color: 0x4a3a52, roof: 0x2a1a32, doors: ['e', 's', 'n'] });
  // the big top: a room with a ring in the middle and a gallery of seats
  K.room(26, 56, -22, 14, 0, 7, blue, { w: [K.door(-4, 6, 5.2)], s: [K.door(41, 6, 5.2)], n: [K.door(41, 6, 5.2)] }, 1);
  K.slab(26, 56, -22, 14, 7.4, 0.4, red);
  K.box(41, 0, -4, 10, 0.8, 10, 0x8a6a3a);
  for (const z of [-17, 9]) K.box(41, 0, z, 18, 1.0, 1.6, yellow);
  // booths down the lanes
  for (const [x, z] of [[-24, 36], [-10, 36], [10, 36], [24, 36], [-24, -36], [-10, -36], [10, -36], [24, -36]]) { K.room(x - 4, x + 4, z - 3, z + 3, 0, 3.4, [red, blue, yellow][Math.abs(x / 7 | 0) % 3], { [z > 0 ? 'n' : 's']: [K.door(x, 3, 2.8)] }); K.slab(x - 4.6, x + 4.6, z - 3.6, z + 3.6, 3.8, 0.4, cream); }
  // the ferris wheel's platform and a stair
  K.mound(-62, -46, 24, 40, 2.4, 0x8a8a84, ['e', 'n'], 0.4, 1.0, 3);
  for (const [x, z] of [[-24, 8], [20, 20], [-14, -12], [12, -28], [46, 28], [-40, -38], [48, -46]]) K.crate(x, z, [red, blue, yellow][Math.abs(x | 0) % 3]);
  K.spawn({ x0: -26, x1: 26, z0: 54, z1: 62 }, { x0: -26, x1: 26, z0: -62, z1: -54 });
  MAP_GROUPS[name]._skyColor = 0xf0b0d0;
}

Object.assign(_BESPOKE, { chernobyl: buildChernobylLayout, refinery: buildRefineryLayout, foundry: buildFoundryLayout, carrier: buildCarrierLayout, pearl_harbor: buildPearlHarborLayout,
  skydock: buildSkydockLayout, doomsday: buildDoomsdayLayout, volcano: buildVolcanoLayout, carnival: buildCarnivalLayout });

// Tiers of half-metre steps, each narrower than the one below: a pyramid you can simply walk up.
function _bkSteps(K, cx, cz, widths, c1, c2, step = 0.5) { widths.forEach((w, i) => K.box(cx, 0, cz, w, step * (i + 1), w, i % 2 ? c2 : c1)); }

// 🏛️ Temple: a walled court with a gate on each side, a stepped pyramid with a shrine on top, a hall of columns,
// statues down the processional way, shrines at the corners.
function buildTempleLayout() {
  const name = 'temple', K = _bkBegin(name, 130, 150, 0xc4b48a);
  K.perim(8, 0xb89a62);
  const stone = 0xb89a62, dark = 0x9a8050;
  // the court wall, with a gate in the middle of each side
  K.wx(-50, 50, -49.4, 1.2, 0, 5, stone, [K.door(0, 9, 4.4)]); K.wx(-50, 50, 49.4, 1.2, 0, 5, stone, [K.door(0, 9, 4.4)]);
  K.wz(-50, 50, -49.4, 1.2, 0, 5, stone, [K.door(0, 9, 4.4)]); K.wz(-50, 50, 49.4, 1.2, 0, 5, stone, [K.door(0, 9, 4.4)]);
  // the pyramid
  _bkSteps(K, 0, 0, [34, 31, 28, 25, 22, 19, 16, 13], stone, dark);
  K.room(-3.5, 3.5, -3.5, 3.5, 4.0, 3.2, 0xd8c898, { s: [K.door(0, 3, 2.7)], n: [K.door(0, 3, 2.7)] }); K.slab(-3.5, 3.5, -3.5, 3.5, 7.6, 0.4, 0x8a7248);
  K.poi('summit', 0, 0, 4.0);
  // the hall of columns (north-west) and a second (south-east)
  for (const [cx, cz] of [[-30, -30], [30, 30]]) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) K.box(cx - 9 + i * 6, 0, cz - 6 + j * 6, 2, 8, 2, dark);
    K.slab(cx - 12, cx + 12, cz - 9, cz + 9, 8.4, 0.4, 0x7a6644);
  }
  // shrines at the other two corners
  K.hut(26, 38, -38, -26, 0xd8c898, 'sw', 3.6, 0x8a7248); K.hut(-38, -26, 26, 38, 0xd8c898, 'ne', 3.6, 0x8a7248);
  // statues down the way in
  for (const z of [-22, 22]) for (const x of [-9, 9]) { K.box(x, 0, z, 3, 1.4, 3, stone); K.box(x, 1.4, z, 1.8, 4.2, 1.8, dark); }
  for (const [x, z] of [[-18, 0], [18, 0], [0, -20], [0, 20]]) K.crate(x, z, 0xb89a62);
  K.spawn({ x0: -26, x1: 26, z0: 58, z1: 68 }, { x0: -26, x1: 26, z0: -68, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0xb8d8c0;
}

// 🏟️ Arena: a sand floor ringed by terraces of seats that you can climb, a gate through the stands on each side, ruined
// columns and an altar in the middle.
function buildArenaLayout() {
  const name = 'arena', K = _bkBegin(name, 130, 130, 0xc2a86a);
  K.perim(9, 0x9a9a98);
  const seat = 0x8a8478, seat2 = 0x7a7468;
  // terraces on all four sides: 8 steps of half a metre, each 2.5 deep, from 28 out to 48, with a gate 10 wide in the middle
  for (let i = 0; i < 8; i++) {
    const top = 0.5 * (i + 1), a = 28 + i * 2.5, b = 28 + (i + 1) * 2.5, col = i % 2 ? seat : seat2, m = (a + b) / 2;
    for (const s of [-1, 1]) for (const [z0, z1] of [[-28, -5], [5, 28]]) {
      K.box(s * m, 0, (z0 + z1) / 2, b - a, top, z1 - z0, col);                 // east and west
      K.box((z0 + z1) / 2, 0, s * m, z1 - z0, top, b - a, col);                 // north and south
    }
  }
  // (the corners are open: the floor runs out through them to the ring road behind the stands)
  K.box(0, 0, 0, 5, 1.0, 5, 0x8a8478); K.box(0, 1.0, 0, 3, 0.6, 3, 0xd8b048);
  for (const [x, z] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) { K.box(x, 0, z, 2.6, 7, 2.6, 0x9a9a98); K.box(x + 1.5, 0, z + 1, 2.2, 2.4, 2.2, 0x8a8a88, 0.4); }
  for (const [x, z] of [[-20, 0], [20, 0], [0, -22], [0, 22]]) K.box(x, 0, z, 6, 1.1, 1.4, 0x8a8478);
  // gatehouses outside the stands at north and south
  K.hut(-10, 10, 54, 60, 0x9a9a98, 'ns', 3.6, 0x6a6a68); K.hut(-10, 10, -60, -54, 0x9a9a98, 'ns', 3.6, 0x6a6a68);
  K.spawn({ x0: -26, x1: 26, z0: 50, z1: 53 }, { x0: -26, x1: 26, z0: -53, z1: -50 });
  MAP_GROUPS[name]._skyColor = 0xa8c8e8;
}

// 🌿 Biosphere: a greenhouse. A two-floor lab in the middle, rings of garden beds, four great trees, a raised walkway round
// the lab with a stair at each corner.
function buildBiosphereLayout() {
  const name = 'biosphere', K = _bkBegin(name, 130, 130, 0x7aa060);
  K.perim(8, 0xc8e0d8);
  _bkBuilding(K, -14, 14, -12, 12, { floors: 2, color: 0xe0eee8, roof: 0x6a9a7a, doors: ['n', 's', 'e', 'w'] });
  // the walkway: a ring of slab at 4.6 round the lab at 26 out, with stairs up at the four corners
  const T = 4.6;
  K.slab(-30, 30, -30, -24, T, 0.4, 0x9ab8a8); K.slab(-30, 30, 24, 30, T, 0.4, 0x9ab8a8); K.slab(-30, -24, -24, 24, T, 0.4, 0x9ab8a8); K.slab(24, 30, -24, 24, T, 0.4, 0x9ab8a8);
  const sg = [-27, 27].map(x => ({ at: x, w: 4, sill: 0, top: 9 }));
  K.wx(-30, 30, -29.85, 0.3, T, 1.0, 0x6a8a7a, sg); K.wx(-30, 30, 29.85, 0.3, T, 1.0, 0x6a8a7a, sg); K.wz(-30, 30, -29.85, 0.3, T, 1.0, 0x6a8a7a); K.wz(-30, 30, 29.85, 0.3, T, 1.0, 0x6a8a7a);
  K.wx(-24, 24, -24.15, 0.3, T, 1.0, 0x6a8a7a, [{ at: 0, w: 5, sill: 0, top: 9 }]); K.wx(-24, 24, 24.15, 0.3, T, 1.0, 0x6a8a7a, [{ at: 0, w: 5, sill: 0, top: 9 }]);
  K.wz(-24, 24, -24.15, 0.3, T, 1.0, 0x6a8a7a, [{ at: 0, w: 5, sill: 0, top: 9 }]); K.wz(-24, 24, 24.15, 0.3, T, 1.0, 0x6a8a7a, [{ at: 0, w: 5, sill: 0, top: 9 }]);
  for (const sx of [-1, 1]) { K.stairs(sx * 27, 41.5, 'N', T, 3, 0x7a9a8a, 0, 1.0, T / 12); K.stairs(sx * 27, -41.5, 'S', T, 3, 0x7a9a8a, 0, 1.0, T / 12); }
  // beds in two rings, and four great trees
  for (const [x0, x1, z] of [[-50, -34, -14], [34, 50, 14], [-50, -34, 14], [34, 50, -14], [-14, 14, -42], [-14, 14, 42]]) K.box((x0 + x1) / 2, 0, z, x1 - x0, 1.1, 2.4, 0x4a7a3a);
  for (const [x, z] of [[-44, -44], [44, 44], [-44, 44], [44, -44]]) { K.box(x, 0, z, 3, 9, 3, 0x5a4430); K.box(x, 8, z, 12, 3.6, 12, 0x3a7a3a); }
  K.hut(-6, 6, -56, -48, 0xe0eee8, 'ns', 3.4, 0x6a9a7a); K.hut(-6, 6, 48, 56, 0xe0eee8, 'ns', 3.4, 0x6a9a7a);
  for (const [x, z] of [[-20, 40], [20, -40], [-40, 6], [40, -6], [8, 34], [-8, -34]]) K.crate(x, z, 0x8a6a3a);
  K.spawn({ x0: -26, x1: 26, z0: 58, z1: 62 }, { x0: -26, x1: 26, z0: -62, z1: -58 });
  MAP_GROUPS[name]._skyColor = 0xbfe8f0;
}

// 💭 Dreamscape: tiers of impossible platforms. Four islands at different heights with stairs between them, floating
// blocks to run under, and giant chess pieces for cover.
function buildDreamscapeLayout() {
  const name = 'dreamscape', K = _bkBegin(name, 130, 130, 0xb6a0d8);
  K.perim(8, 0xd8c4f0);
  const pink = 0xf0b8d8, blue = 0x8ab8f0, mint = 0xb8f0d0, gold = 0xf0e0a0;
  // the central stack: tiers of steps up to a ring, with a stair each side
  _bkSteps(K, 0, 0, [22, 18, 14, 10], pink, blue);
  // four islands at 2.3, 4.6: slabs on posts, each with a stair up from the ground and a bridge to the next
  const isle = (cx, cz, top, c) => { for (const [dx, dz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) K.box(cx + dx, 0, cz + dz, 1.2, top - 0.4, 1.2, 0xd8c4f0); K.slab(cx - 8, cx + 8, cz - 8, cz + 8, top, 0.4, c); K.wx(cx - 8, cx + 8, cz - 7.85, 0.3, top, 1.0, 0xffffff, [{ at: cx, w: 5, sill: 0, top: 9 }]); K.wx(cx - 8, cx + 8, cz + 7.85, 0.3, top, 1.0, 0xffffff, [{ at: cx, w: 5, sill: 0, top: 9 }]); };
  isle(-36, -30, 4.6, mint); isle(36, 30, 4.6, mint); isle(36, -30, 2.3, gold); isle(-36, 30, 2.3, gold);
  K.stairs(-36, -49.5, 'S', 4.6, 3, 0xd8c4f0, 0, 1.0, 4.6 / 12); K.stairs(36, 49.5, 'N', 4.6, 3, 0xd8c4f0, 0, 1.0, 4.6 / 12);
  K.stairs(36, -43.5, 'S', 2.3, 3, 0xd8c4f0, 0, 1.0, 2.3 / 6); K.stairs(-36, 43.5, 'N', 2.3, 3, 0xd8c4f0, 0, 1.0, 2.3 / 6);
  // floating blocks, high enough to run under
  for (const [x, z, w] of [[-14, 34, 10], [14, -34, 10], [-52, 0, 8], [52, 0, 8], [0, 52, 12], [0, -52, 12]]) K.box(x, 3.2, z, w, 2.2, w * 0.7, pink);
  // chess pieces
  const pawn = (x, z, c) => { K.box(x, 0, z, 3.4, 1.0, 3.4, c); K.box(x, 1.0, z, 2.0, 3.0, 2.0, c); K.box(x, 4.0, z, 2.8, 1.4, 2.8, c); };
  [[-20, 0, 0xffffff], [20, 0, 0x2a2a3a], [0, -24, 0xffffff], [0, 24, 0x2a2a3a], [-52, -44, 0x2a2a3a], [52, 44, 0xffffff]].forEach(([x, z, c]) => pawn(x, z, c));
  K.spawn({ x0: -26, x1: 26, z0: 56, z1: 62 }, { x0: -26, x1: 26, z0: -62, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0xd0b8f0;
}

// 🏛️ Pyongyang: a parade square. A stepped plinth and statue at the head, colonnades down both sides of the avenue, two
// ministries, tribunes, flagpoles.
function buildPyongyangLayout() {
  const name = 'pyongyang', K = _bkBegin(name, 140, 140, 0x8a8a84);
  K.perim(8, 0xa0a09a);
  const red = 0xb04040, cream = 0xc8c2b0, grey = 0x8a9aa8;
  _bkSteps(K, 0, -34, [24, 20, 16, 12], cream, 0xb8b2a0, 0.5); K.box(0, 2.0, -34, 5, 14, 5, 0xd8b048);
  // two ministries and two colonnades
  _bkBuilding(K, -58, -34, -20, 4, { floors: 3, color: grey, roof: 0x5a6a78, doors: ['e', 's'] });
  _bkBuilding(K, 34, 58, -20, 4, { floors: 3, color: grey, roof: 0x5a6a78, doors: ['w', 's'] });
  for (const sx of [-1, 1]) {
    for (let z = 8; z <= 44; z += 9) { K.box(sx * 22, 0, z, 1.6, 7, 1.6, cream); K.box(sx * 40, 0, z, 1.6, 7, 1.6, cream); }
    K.slab(sx > 0 ? 21 : -41, sx > 0 ? 41 : -21, 6, 46, 7.4, 0.4, red);
  }
  // tribunes: steps at the south end facing the plinth
  for (let i = 0; i < 5; i++) K.box(0, 0, 56 - i * 2.2, 44 - i * 2, 0.5 * (i + 1), 2.2, i % 2 ? 0xa0a09a : 0x9a9a94);
  // flagpoles, planters, a kiosk
  for (const [x, z] of [[-14, -4], [14, -4], [-14, 20], [14, 20], [-30, 8], [30, 8]]) { K.box(x, 0, z, 0.6, 12, 0.6, 0x6a6a6a); K.box(x + 1.4, 9, z, 2.4, 1.6, 0.2, red); }
  for (const [x, z] of [[-8, 12], [8, 12], [-8, 30], [8, 30], [0, 2]]) K.box(x, 0, z, 3.2, 1.1, 3.2, 0x5a7a4a);
  K.hut(-30, -20, -40, -28, cream, 'e', 3.4, 0x7a7a74); K.hut(20, 30, -40, -28, cream, 'w', 3.4, 0x7a7a74);
  K.spawn({ x0: -26, x1: 26, z0: 60, z1: 66 }, { x0: -26, x1: 26, z0: -66, z1: -60 });
  MAP_GROUPS[name]._skyColor = 0xa8b8c4;
}

// 🚧 Traffic Cone Republic: giant cones in rows that make slaloms and lanes, barriers, toll booths, a roundabout, a
// flyover to cross by, a cone fortress.
function buildTrafficConeLayout() {
  const name = 'traffic_cone_republic', K = _bkBegin(name, 140, 140, 0x6a6a6e);
  K.perim(7, 0xe8782a);
  const orange = 0xe8782a, white = 0xf4f4f0;
  const cone = (x, z, s = 1) => { K.box(x, 0, z, 4.4 * s, 0.6, 4.4 * s, 0x3a3a3e); K.box(x, 0.6, z, 3.4 * s, 1.4, 3.4 * s, orange); K.box(x, 2.0, z, 2.6 * s, 1.4, 2.6 * s, white); K.box(x, 3.4, z, 1.8 * s, 1.4 * s + 0.6, 1.8 * s, orange); };
  // slalom rows between the spawns and the middle
  for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) cone(sx * (12 + i * 3) , sz * (24 + i * 6), 1);
  for (const sz of [-1, 1]) for (let i = 0; i < 5; i++) { cone(-40 + i * 5, sz * (44 + (i % 2) * 5)); cone(40 - i * 5, sz * (44 + (i % 2) * 5)); }
  // the roundabout
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cone(Math.cos(a) * 14, Math.sin(a) * 14, 0.8); }
  K.box(0, 0, 0, 5, 1.0, 5, white); K.box(0, 1.0, 0, 3, 3.4, 3, orange);
  // barriers
  for (const [x, z, w, d] of [[-30, -10, 14, 1.2], [30, 10, 14, 1.2], [-30, 12, 14, 1.2], [30, -12, 14, 1.2], [0, -34, 1.2, 12], [0, 34, 1.2, 12]]) { K.box(x, 0, z, w, 1.4, d, white); K.box(x, 0.6, z, w + 0.04, 0.4, d + 0.04, orange); }
  // toll booths: a room each side of a lane at the middle crossing
  K.hut(-52, -44, -4, 4, white, 'e', 3.2, orange); K.hut(44, 52, -4, 4, white, 'w', 3.2, orange);
  // the flyover: a slab at 4.6 along x across the middle, stairs at both ends
  K.slab(-44, 44, -22, -17, 4.6, 0.6, 0x5a5a5e); K.wx(-44, 44, -22.15, 0.3, 4.6, 1.0, white); K.wx(-44, 44, -16.85, 0.3, 4.6, 1.0, white);
  for (let x = -40; x <= 40; x += 16) K.box(x, 0, -19.5, 2.4, 4.0, 2.4, 0x7a7a7e);
  K.stairs(-55.5, -19.5, 'E', 4.6, 3, 0x5a5a5e, 0, 1.0, 4.6 / 12); K.stairs(55.5, -19.5, 'W', 4.6, 3, 0x5a5a5e, 0, 1.0, 4.6 / 12);
  // the cone fortress
  K.room(24, 42, 30, 46, 0, 4.4, white, { w: [K.door(38, 3.4, 3.6)], n: [K.door(33, 3.4, 3.6)] }); K.slab(24, 42, 30, 46, 4.8, 0.4, orange);
  for (const [x, z] of [[24, 30], [42, 30], [24, 46], [42, 46]]) cone(x, z, 0.9);
  K.spawn({ x0: -26, x1: 26, z0: 56, z1: 64 }, { x0: -26, x1: 26, z0: -64, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0xb8c8d8;
}

// 🗿 Flying Moai: a great stepped platform with a row of giant heads, terraces to either side with more, stone paths,
// small shrines.
function buildMoaiLayout() {
  const name = 'flying_moai', K = _bkBegin(name, 130, 130, 0x7a8a7a);
  K.perim(8, 0x7a756a);
  const stone = 0x7d756a, dark = 0x5a564c, light = 0x948e80;
  const head = (x, z, s = 1, rot = 0, y0 = 0) => { const cs = Math.cos(rot), sn = Math.sin(rot); const at = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    let p = at(0, 0); K.box(p[0], y0, p[1], 4 * s, 10 * s, 4 * s, stone, rot); p = at(0, 2.2 * s); K.box(p[0], y0 + 6.2 * s, p[1], 4.6 * s, 1.4 * s, 1.0 * s, dark, rot); p = at(0, 2.2 * s); K.box(p[0], y0 + 3.0 * s, p[1], 1.2 * s, 3.2 * s, 1.0 * s, light, rot); };
  // the big ahu: four tiers, with five heads along the top
  _bkSteps(K, 0, -20, [48, 44, 40, 36], 0x8a8478, 0x7a7468);
  [-14, -7, 0, 7, 14].forEach(x => head(x, -20, 0.8, 0, 2.0));
  // side terraces
  _bkSteps(K, -44, 14, [20, 16, 12], 0x8a8478, 0x7a7468); head(-44, 14, 0.7, 0.8, 1.5);
  _bkSteps(K, 44, 14, [20, 16, 12], 0x8a8478, 0x7a7468); head(44, 14, 0.7, -0.8, 1.5);
  // heads standing about as cover
  for (const [x, z, r] of [[-20, 26, 0.5], [20, 26, -0.5], [-8, 6, 0.2], [8, 6, -0.2], [-52, -34, 0.6], [52, -34, -0.6], [-30, 50, 0], [30, -50, 3.14]]) head(x, z, 0.55, r);
  K.hut(-6, 6, 40, 48, light, 'ns', 3.4, dark); K.hut(-6, 6, -52, -44, light, 'ns', 3.4, dark);
  for (const [x, z] of [[-26, 0], [26, 0], [-10, 38], [10, -40], [-36, -8], [36, -8]]) K.crate(x, z, 0x7a7468);
  K.spawn({ x0: -26, x1: 26, z0: 54, z1: 62 }, { x0: -26, x1: 26, z0: -62, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0x9ad0e8;
}

// 🏰 Big arena: a fortress. Four corner keeps of three floors, curtain walls between them with gates, a keep in the
// courtyard, a bunker and crates in the open.
function buildBigArenaLayout() {
  const name = 'big_arena', K = _bkBegin(name, 200, 200, 0x6b7058);
  K.perim(9, 0x8a8f7a);
  const stone = 0x8a8f7a;
  // curtain walls 8 high, 3 thick, with a gate in the middle of each
  K.wx(-80, 80, -80, 3, 0, 8, stone, [K.door(0, 10, 6)]); K.wx(-80, 80, 80, 3, 0, 8, stone, [K.door(0, 10, 6)]);
  K.wz(-80, 80, -80, 3, 0, 8, stone, [K.door(0, 10, 6)]); K.wz(-80, 80, 80, 3, 0, 8, stone, [K.door(0, 10, 6)]);
  // corner keeps
  [[-66, -66, 'e', 's'], [66, -66, 'w', 's'], [-66, 66, 'e', 'n'], [66, 66, 'w', 'n']].forEach(([cx, cz, d1, d2]) => _bkBuilding(K, cx - 12, cx + 12, cz - 12, cz + 12, { floors: 3, color: 0x7a8068, roof: 0x4a4f3c, doors: [d1, d2] }));
  // the central keep, a bunker, and cover
  _bkBuilding(K, -16, 16, -14, 14, { floors: 2, color: 0x7a8068, roof: 0x4a4f3c, doors: ['n', 's', 'e', 'w'] });
  K.hut(40, 54, -10, 6, 0x6a6e58, 'w', 3.6, 0x3a3e2c); K.hut(-54, -40, -6, 10, 0x6a6e58, 'e', 3.6, 0x3a3e2c);
  K.mound(-34, -22, 28, 40, 4.6, 0x8a8f7a, ['s']); K.mound(22, 34, -40, -28, 4.6, 0x8a8f7a, ['n']);
  for (const [x, z] of [[-40, 0], [40, 0], [-20, -44], [20, 44], [-24, 24], [24, -24], [-60, 20], [60, -20], [0, -50], [0, 50]]) { K.crate(x, z, 0x7a6a4a); K.crate(x + 3, z + 1, 0x6a5a3a); }
  for (const [x, z] of [[-30, -22], [30, 22], [-30, 56], [30, -56]]) K.sandbags(x, z, 8);
  K.spawn({ x0: -34, x1: 34, z0: 86, z1: 94 }, { x0: -34, x1: 34, z0: -94, z1: -86 });
  MAP_GROUPS[name]._skyColor = 0xa0c0d8;
}

// 🏙️ Super arena: a city of nine blocks. Buildings of one to three floors in every block, a four-floor tower at the
// crossroads, streets between with cars.
function buildSuperArenaLayout() {
  const name = 'super_arena', K = _bkBegin(name, 260, 260, 0x58606a);
  K.perim(10, 0x7a848e);
  const rnd = _thRng('super_arena:city'), tints = [0x7a848e, 0x8a7a6a, 0x6a7a86, 0x9a9488, 0x7a8a7a];
  for (const bx of [-85, 0, 85]) for (const bz of [-85, 0, 85]) {
    if (bx === 0 && bz === 0) { _bkBuilding(K, -18, 18, -14, 14, { floors: 4, color: 0x6a7a86, roof: 0x3a4a56, doors: ['n', 's', 'e', 'w'] }); continue; }
    for (const [ox, oz] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) {
      if (rnd() < 0.2) { K.crate(bx + ox, bz + oz, 0x7a6a4a); K.crate(bx + ox + 3, bz + oz + 1, 0x6a5a3a); continue; }
      const w = 14 + Math.floor(rnd() * 8), d = 12 + Math.floor(rnd() * 6), fl = 1 + Math.floor(rnd() * 3);
      _bkBuilding(K, bx + ox - w / 2, bx + ox + w / 2, bz + oz - d / 2, bz + oz + d / 2, { floors: fl, color: tints[Math.floor(rnd() * tints.length)], roof: 0x4a525a, doors: ['n', 's', 'e', 'w'] });
    }
  }
  // cars and barriers along the streets
  const car = (x, z, r, c) => _bkCar(K, x, z, r, c);
  [[-45, -85, 1.57, 0xb83a2a], [45, 85, 1.57, 0x2a5aa8], [-85, 45, 0, 0xd88a2a], [85, -45, 0, 0x3a8a4a], [-45, 0, 1.57, 0x5a5f66], [45, 0, 1.57, 0xd8c8a0], [0, -45, 0, 0xb83a2a], [0, 45, 0, 0x2a5aa8], [-45, -40, 0.4, 0x3a8a4a], [45, 40, -0.4, 0xd88a2a]].forEach(([x, z, r, c]) => car(x, z, r, c));
  for (const [x, z] of [[-28, 112], [28, 112], [-28, -112], [28, -112]]) K.box(x, 0, z, 10, 1.4, 1.4, 0xc8a850);
  K.spawn({ x0: -34, x1: 34, z0: 116, z1: 124 }, { x0: -34, x1: 34, z0: -124, z1: -116 });
  MAP_GROUPS[name]._skyColor = 0x8ab0d0;
}

// A sea channel 60 m wide down the middle of a 300 x 240 map, a quay on each side with a team's spawn behind it, and
// three ways across: the deck of a ship moored in the channel (a ramp up to it from each quay), the piers that reach
// out from both sides and stop short of each other, and the jib of a tower crane. The sea is not floor. Step off a
// quay or a pier and you fall; under the sea level you are gone (MAP_VOID: the floor is the union of `rects`, so the
// harbour is islands of ground, and everything standing over the water -- the ship, the gangways -- is a collider).
//
// Built for half the map and turned 180 degrees for the other half, so the two sides are the same for the two teams.
// Floors are 6 m apart here (5.6 m of air), because 4.2 was too low to fight in.
function _hbBuilding(K, x0, x1, z0, z1, o = {}) {
  const floors = o.floors || 1, TOPH = 6.0, WH = 5.6, c = o.color || 0xd8d0bc, rc = o.roof || 0x8a8478, doors = o.doors || ['s'], B = o.base || 0, gaps = o.gaps || {};
  const W = x1 - x0, D = z1 - z0, steps = 12, d = Math.min(1.1, (D - 4) / steps);
  const west0 = !(doors.includes('w') && !doors.includes('e'));
  for (let f = 0; f < floors; f++) {
    const y0 = B + f * TOPH;
    const along = (len, lo, door) => door
      ? [K.door(lo + len / 2, 3.6, 4.2), K.win(lo + len * 0.2, 2.4, 1.3, 3.4), K.win(lo + len * 0.8, 2.4, 1.3, 3.4)]
      : [K.win(lo + len * 0.25, 2.4, 1.3, 3.4), K.win(lo + len * 0.75, 2.4, 1.3, 3.4)];
    K.wx(x0, x1, z0 + 0.4, 0.8, y0, WH, c, along(W, x0, f === 0 && doors.includes('n')));
    K.wx(x0, x1, z1 - 0.4, 0.8, y0, WH, c, along(W, x0, f === 0 && doors.includes('s')));
    K.wz(z0 + 0.8, z1 - 0.8, x0 + 0.4, 0.8, y0, WH, c, along(D - 1.6, z0 + 0.8, f === 0 && doors.includes('w') && !west0));
    K.wz(z0 + 0.8, z1 - 0.8, x1 - 0.4, 0.8, y0, WH, c, along(D - 1.6, z0 + 0.8, f === 0 && doors.includes('e')));
    const west = (f % 2 === 0) === west0, sx = west ? x0 + 2.6 : x1 - 2.6, foot = west ? z0 + 3.2 : z1 - 3.2, dir = west ? 'S' : 'N';
    K.stairs(sx, foot, dir, TOPH, 3.2, 0x6a5a48, y0, d, TOPH / steps);
    const run = (steps - 1) * d + 0.6;
    const hole = { x0: sx - 1.7, x1: sx + 1.7, z0: west ? foot - 0.55 : foot - run, z1: west ? foot + run : foot + 0.55 };
    _bkSlabHole(K, x0, x1, z0, z1, B + (f + 1) * TOPH, 0.4, f === floors - 1 ? rc : 0x9a8a72, hole);
    K.box(x0 + W * 0.6, y0, (z0 + z1) / 2, 2.8, 1.0, 1.3, 0x7a5a38);
    K.box(x0 + W * 0.45, y0, z0 + D * 0.3, 1.5, 1.5, 1.5, 0x8a6a3a, 0.3);
  }
  const top = B + floors * TOPH, gap = (list) => (list || []).map(v => ({ at: v, w: 4, sill: 0, top: 9 }));
  K.wx(x0, x1, z0 + 0.15, 0.3, top, 1.0, rc, gap(gaps.n)); K.wx(x0, x1, z1 - 0.15, 0.3, top, 1.0, rc, gap(gaps.s));
  K.wz(z0, z1, x0 + 0.15, 0.3, top, 1.0, rc, gap(gaps.w)); K.wz(z0, z1, x1 - 0.15, 0.3, top, 1.0, rc, gap(gaps.e));
}

function buildBigHarborLayout() {
  const name = 'big_harbor', K = _bkBegin(name, 300, 240, 0x7c8082), G = MAP_GROUPS[name];
  G.remove(G.children[G.children.length - 1]);        // the one sheet of ground _bkBegin laid: the sea runs through the middle
  const rnd = _thRng(name + ':layout');
  const C = { quay: 0x8a8d8e, wet: 0x5e6468, plank: 0x8a6a42, steel: 0x4c5662, dark: 0x2b3038, red: 0x7a201c, hull: 0x2a3139, white: 0xdedcd2,
              yellow: 0xe0a82a, orange: 0xc7502d, wall: 0x9a9890, roofC: 0x4a4e52, rust: 0x8a5a3a, rail: 0xb8c0c4 };
  const BOX = [0xb5382a, 0x2a5a9a, 0x3a7a4a, 0xd8a02a, 0x7a7e84, 0x8a4a2a, 0xe8e0c8, 0x5a3a7a, 0x2a8a8a];
  const floor = [];
  const plane = (x0, x1, z0, z1, color, rect = true, y = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshLambertMaterial({ color }));
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); G.add(m);
    if (rect) floor.push({ x0, x1, z0, z1 });
  };
  const deco = (x0, x1, y0, y1, z0, z1, color) => {   // for the eye only
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.MeshLambertMaterial({ color }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.userData.mapStatic = true; G.add(m);
  };
  // the sea: below the quay, drawn out to the horizon
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshPhongMaterial({ color: 0x1f6a94, shininess: 70, specular: 0x7fb0d0 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -1.6; sea.userData.keepOutside = true; G.add(sea);

  // ── one side of the harbour: south, z > 0. sz is +1 for it and -1 for the same thing turned round for the other team ──
  const side = (sz) => {
    const fx = sz, R = { n: 's', s: 'n', e: 'w', w: 'e' }, doorsOf = (l) => (sz > 0 ? l : l.map(d => R[d]));
    const r = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const bx = (x, y0, z, w, h, d, c, rot = 0) => K.box(fx * x, y0, sz * z, w, h, d, c, rot);
    const wx = (x0, x1, z, t, y0, h, c, open) => { const [a, b] = r(fx * x0, fx * x1); return K.wx(a, b, sz * z, t, y0, h, c, (open || []).map(o => ({ ...o, at: fx * o.at }))); };
    const wz = (z0, z1, x, t, y0, h, c, open) => { const [a, b] = r(sz * z0, sz * z1); return K.wz(a, b, fx * x, t, y0, h, c, (open || []).map(o => ({ ...o, at: sz * o.at }))); };
    const slab = (x0, x1, z0, z1, top, th, c) => { const [a, b] = r(fx * x0, fx * x1), [e, f] = r(sz * z0, sz * z1); return K.slab(a, b, e, f, top, th, c); };
    const pl = (x0, x1, z0, z1, c, rect = true, y = 0) => { const [a, b] = r(fx * x0, fx * x1), [e, f] = r(sz * z0, sz * z1); plane(a, b, e, f, c, rect, y); };
    const dc = (x0, x1, y0, y1, z0, z1, c) => { const [a, b] = r(fx * x0, fx * x1), [e, f] = r(sz * z0, sz * z1); deco(a, b, y0, y1, e, f, c); };
    const building = (x0, x1, z0, z1, o) => { const [a, b] = r(fx * x0, fx * x1), [e, f] = r(sz * z0, sz * z1); _hbBuilding(K, a, b, e, f, { ...o, doors: doorsOf(o.doors || ['s']) }); };
    const frame = (x, z, ux, uz) => _osFrame(K, fx * x, sz * z, ux * sz, uz * sz);
    const P = { main: C.yellow, acc: C.white, conc: C.quay, dark: C.dark, rock: C.wet };

    // the quay: ground, a darker lip, the face down to the water, bollards
    pl(-150, 150, 30, 120, C.quay); pl(-150, 150, 30, 33, C.wet, false, 0.02);
    dc(-150, 150, -1.6, 0, 29.4, 30, C.wet); dc(-150.6, -150, -1.6, 0, 29.4, 120, C.wet); dc(150, 150.6, -1.6, 0, 29.4, 120, C.wet);
    for (let x = -144; x <= 144; x += 12) if (Math.abs(Math.abs(x) - 26) > 5) bx(x, 0, 31.6, 0.7, 0.8, 0.7, C.dark);
    // two piers reaching out into the channel, planks, a bollard each 8 m, a tug moored to each
    for (const [px0, px1] of [[-100, -86], [48, 62]]) {
      pl(px0, px1, -14, 30, C.plank);
      dc(px0 - 0.5, px0, -1.6, 0, -14, 30, C.wet); dc(px1, px1 + 0.5, -1.6, 0, -14, 30, C.wet); dc(px0 - 0.5, px1 + 0.5, -1.6, 0, -14.5, -14, C.wet);
      for (let z = -10; z <= 26; z += 8) { bx(px0 + 0.8, 0, z, 0.6, 0.8, 0.6, C.dark); bx(px1 - 0.8, 0, z, 0.6, 0.8, 0.6, C.dark); }
      bx((px0 + px1) / 2, 0, -12, 6, 1.0, 1.2, C.rust);                                           // a stack of pallets at the tip
      const tx = px1 + 3.5;                                                                         // the tug
      bx(tx, -1.2, 6, 5, 2.6, 15, 0x28506e); bx(tx, 1.4, 9, 3.6, 2.4, 5.5, C.white); bx(tx, 3.8, 9, 3.0, 0.4, 4.6, C.red);
    }
    // the container terminal, west: a block of stacks, two with a stair on to them, and a gantry crane over the aisle
    const stacks = [];
    for (let row = 0; row < 5; row++) for (let col = 0; col < 6; col++) {
      const x = -140 + col * 14.5, z = 74 + row * 5.6;
      const r = rnd();
      if (r < 0.18 || (x > -111 && x < -80 && z > 76 && z < 99)) continue;                       // (the stack you can climb stands there)
      stacks.push([x, z, 1 + Math.floor(rnd() * 3)]);
    }
    for (const [x, z, n] of stacks) for (let i = 0; i < n; i++) bx(x + (i ? (rnd() - 0.5) * 0.5 : 0), i * 2.6, z, 12, 2.6, 2.6, BOX[Math.floor(rnd() * BOX.length)]);
    for (let col = 2; col < 5; col++) if (rnd() < 0.8) { const n = 1 + Math.floor(rnd() * 2); for (let i = 0; i < n; i++) bx(-134 + col * 14.5, i * 2.6, 40, 12, 2.6, 2.6, BOX[Math.floor(rnd() * BOX.length)]); }
    { const F = frame(-98, 86, 0, -1); _OS_KITS.stack(F, P); }                                      // a stack you can climb, at the back
    {                                                                                                // the gantry crane: four legs and a walk across the top
      const X = -92, Z = 58, F = frame(X, Z, -1, 0), top = 13.6;
      for (const a of [-14, 14]) for (const b of [-6, 6]) F.box(a - 0.8, a + 0.8, b - 0.8, b + 0.8, 0, top, C.yellow);
      for (const b of [-6, 6]) F.box(-15.6, 15.6, b - 1.2, b + 1.2, top - 0.6, 0.6, C.yellow);
      for (const a of [-14, 14]) F.box(a - 1.2, a + 1.2, -6, 6, top - 0.6, 0.6, C.yellow);
      F.deco(-4, 4, -1.2, 1.2, top, 2.0, C.orange);                                                 // the trolley
      F.deco(-0.2, 0.2, -0.2, 0.2, top - 8, 7.6, C.dark); F.deco(-1.2, 1.2, -1.2, 1.2, top - 9.6, 1.6, C.red);   // hook line and block
      _osClimb(F, { u0: -17, v0: 8.0, levels: 3, rise: top / 3, c: C.dark, lc: C.yellow,
        attach: k => (k === 2 ? { u0: -15.6, u1: 15.6, vEdge: 7.2 } : null) });
      { const [px, pz] = F.W(0, -6); K.poi('gantry', px, pz, top); }
    }
    // the harbour master: three floors, the radar on the roof
    building(-14, 14, 50, 72, { floors: 3, color: C.white, roof: 0x7a2a22, doors: ['n', 's', 'e', 'w'] });
    bx(0, 18.4, 61, 0.4, 6, 0.4, C.dark); bx(0, 22.6, 61, 5, 0.3, 0.8, C.dark);
    for (const x of [-34, 34]) { bx(x, 0, 62, 14, 5.6, 8, C.wall); slab(x - 7, x + 7, 58, 66, 6.0, 0.4, C.roofC); }   // two sheds
    // the warehouses, east: 40 x 26, a mezzanine each side and a bridge across, the roof by a stair outside
    const warehouse = (x0, x1, z0, z1, tint) => {
      const cx = (x0 + x1) / 2, H = 9;
      wx(x0, x1, z0 + 0.4, 0.8, 0, H, tint, [K.door(cx - 8, 6, 5.2), K.door(cx + 8, 6, 5.2), K.win(cx - 18, 2.4, 4.6, 7.4), K.win(cx + 18, 2.4, 4.6, 7.4)]);
      wx(x0, x1, z1 - 0.4, 0.8, 0, H, tint, [K.door(cx, 7, 5.6), K.win(cx - 16, 2.4, 4.6, 7.4), K.win(cx + 16, 2.4, 4.6, 7.4)]);
      wz(z0 + 0.8, z1 - 0.8, x0 + 0.4, 0.8, 0, H, tint, [K.door((z0 + z1) / 2, 5, 4.6)]);
      wz(z0 + 0.8, z1 - 0.8, x1 - 0.4, 0.8, 0, H, tint, [K.door((z0 + z1) / 2, 5, 4.6)]);
      slab(x0, x1, z0, z1, H + 0.4, 0.4, C.roofC);
      slab(x0 + 0.8, x1 - 0.8, z0 + 0.8, z0 + 6, 5.0, 0.4, C.steel); slab(x0 + 0.8, x1 - 0.8, z1 - 6, z1 - 0.8, 5.0, 0.4, C.steel);
      slab(cx - 1.6, cx + 1.6, z0 + 6, z1 - 6, 5.0, 0.4, C.steel);                               // the bridge across the hall
      wx(x0 + 0.8, x1 - 0.8, z0 + 6.15, 0.3, 5.0, 1.1, C.rail); wx(x0 + 0.8, x1 - 0.8, z1 - 6.15, 0.3, 5.0, 1.1, C.rail);
      K.stairs(fx * (x0 + 3), sz * (z0 + 14.5), sz > 0 ? 'N' : 'S', 5.0, 3, C.steel, 0, 0.9, 0.5);
      K.stairs(fx * (x1 - 3), sz * (z1 - 14.5), sz > 0 ? 'S' : 'N', 5.0, 3, C.steel, 0, 0.9, 0.5);
      for (const x of [cx - 12, cx + 12]) for (const z of [(z0 + z1) / 2 - 2, (z0 + z1) / 2 + 2]) bx(x, 0, z, 3, 3.4, 8, C.rust);
      const F = frame(cx, (z0 + z1) / 2, 1, 0);                                                    // the roof, by two flights on the south wall
      _osClimb(F, { u0: -8, v0: (z1 - z0) / 2 + 0.4, levels: 2, rise: (H + 0.4) / 2, c: C.steel, lc: C.quay,
        attach: k => (k === 1 ? { u0: -(x1 - x0) / 2, u1: (x1 - x0) / 2, vEdge: (z1 - z0) / 2 } : null) });
    };
    warehouse(52, 92, 46, 72, 0x8a8478); warehouse(104, 144, 46, 72, 0x7a828a);
    // the tank farm behind them, tanks joined at the top by a catwalk with a stair up
    for (const x of [64, 96, 128]) { bx(x, 0, 96, 16, 11, 12, C.quay); dc(x - 7, x + 7, 11, 11.8, 91, 101, C.wet); }
    for (const x of [80, 112]) slab(x - 8, x + 8, 94.8, 97.2, 11.0, 0.4, C.rail);
    { const F = frame(96, 96, 1, 0); _osClimb(F, { u0: -8, v0: 6.6, levels: 2, rise: 5.5, c: C.steel, lc: C.quay, attach: k => (k === 1 ? { u0: -8, u1: 8, vEdge: 6 } : null) }); }
    for (const [x, z] of [[58, 84], [70, 108], [90, 84], [122, 84], [140, 100]]) addExplosiveBarrel(name, fx * x, sz * z, 0xcc4422);
    // the rail yard behind the harbour master: cars in two rows with gaps
    for (const z of [82, 89]) for (let x = -58; x <= 42; x += 17) { if (rnd() < 0.2) continue; bx(x + rnd() * 2, 0.6, z, 14, 3.2, 3, BOX[Math.floor(rnd() * BOX.length)]); bx(x, 0, z, 12, 0.6, 2.2, C.dark); }
    // spawn: two screens in front of it, a row of crates behind
    wx(-32, -10, 97, 1.2, 0, 3.8, C.wall); wx(10, 32, 97, 1.2, 0, 3.8, C.wall);
    for (const x of [-26, -8, 8, 26]) bx(x, 0, 118, 3, 1.4, 1.4, C.rust);
    // the tower crane at the quay's edge, its jib out over the water (the same one as the outskirts have)
    { const F = frame(-58, 42, 0, -1); _OS_KITS.crane(F, P); }
    // the lighthouse: the west end of the quay, the whole map to look over
    { const F = frame(-136, 38, 1, 0); _OS_KITS.spire(F, { main: C.white, acc: C.red, conc: C.quay, dark: C.dark, rock: C.wet }); }
    // the tanker: moored along the east end of the quay, a stair on to her from the quay, a catwalk down her middle
    const tx0 = 102, tx1 = 148;
    bx((tx0 + tx1) / 2, -1.6, 20.5, tx1 - tx0, 4.8, 17, C.hull); bx((tx0 + tx1) / 2, -1.6, 20.5, tx1 - tx0, 2.0, 17.4, C.red);
    bx(tx0 - 3.5, -1.6, 20.5, 8, 4.8, 9, C.hull);
    bx(142, 3.2, 20.5, 12, 0.6, 15, C.steel);
    building(134, 147, 14, 27, { floors: 2, base: 3.2, color: C.white, roof: C.red, doors: ['n', 's', 'w'] });
    for (const [x, z] of [[116, 15.5], [116, 25.5], [124, 25.5]]) bx(x, 3.2, z, 8, 2.6, 7, 0x6a6e72);   // the tanks' domes, either side of the catwalk
    slab(106, 130, 19.2, 21.8, 5.0, 0.4, C.rail);                                                 // the catwalk
    K.stairs(fx * 104.4, sz * 20.5, sz > 0 ? 'E' : 'W', 1.8, 2.4, C.steel, 3.2, 0.9, 0.45);       // up to it from the deck's bow end
    for (const x of [108, 130]) K.stairs(fx * x, sz * 34.5, sz > 0 ? 'N' : 'S', 3.2, 3, C.steel, 0, 1.0, 3.2 / 7);   // her gangways
    // a few things to stand behind along the quay
    for (const [x, z] of [[-60, 40], [-20, 40], [22, 40], [40, 46], [-46, 50], [4, 44]]) { bx(x, 0, z, 2.4, 2.2, 2.4, C.rust); bx(x + 2.8, 0, z + 0.8, 2, 1.8, 2, 0x6a5a3a); }
  };
  side(1); side(-1);

  // ── the ship in the channel: the same at both ends, a house amidships ──
  K.box(0, -1.6, 0, 126, 2.4, 18.4, C.red); K.box(0, 0.8, 0, 126, 3.2, 18, C.hull);
  for (const s of [-1, 1]) { K.box(s * 67, -1.6, 0, 8, 5.6, 11, C.hull); K.box(s * 73.5, -1.6, 0, 5, 5.6, 5, C.hull); }
  const rampXs = [-26, 26];
  K.wx(-63, 63, -8.85, 0.3, 4.0, 1.1, C.rail, rampXs.map(x => ({ at: x, w: 7, sill: 0, top: 9 }))); K.wx(-63, 63, 8.85, 0.3, 4.0, 1.1, C.rail, rampXs.map(x => ({ at: x, w: 7, sill: 0, top: 9 })));
  _hbBuilding(K, -12, 12, -8, 8, { floors: 3, base: 4.0, color: C.white, roof: C.red, doors: ['n', 's', 'e', 'w'] });
  K.box(0, 22.0, 0, 5, 6, 5, C.red); K.box(0, 27.2, 0, 5.4, 0.8, 5.4, C.dark);                       // the funnel
  for (const s of [-1, 1]) {
    for (const x of [18, 32, 46, 58]) for (const z of [-5.2, 5.2]) {
      if (rnd() < 0.15) continue;
      const n = 1 + Math.floor(rnd() * 2);
      for (let i = 0; i < n; i++) K.box(s * x, 4.0 + i * 2.6, z, 12, 2.6, 2.6, BOX[Math.floor(rnd() * BOX.length)]);
    }
    K.box(s * 40, 4.0, 7.6, 0.8, 9, 0.8, C.yellow); K.box(s * 40 + s * 4, 12.4, 7.6, 9, 0.5, 0.6, C.yellow);   // a deck crane
  }
  // the ramps from both quays, up to the deck: nothing in the channel is floor, so these are what you walk on
  for (const x of rampXs) {
    addRamp(name, x, 30, 0, -1, { width: 5, rise: 4.0, run: 21, landing: 0, color: 0x6a6e72, lipColor: 0x6a6e72 });
    addRamp(name, x, -30, 0, 1, { width: 5, rise: 4.0, run: 21, landing: 0, color: 0x6a6e72, lipColor: 0x6a6e72 });
  }
  K.poi('ship deck', 40, 0, 4.0);
  // everything up there is meant to be stood on
  for (const c of MAP_COLLIDERS[name]) if (c.max.y > 14) c.tall = true;
  K.spawn({ x0: -34, x1: 34, z0: 104, z1: 114 }, { x0: -34, x1: 34, z0: -114, z1: -104 });
  MAP_BOT_BOUNDS[name] = { halfX: 150, halfZ: 120 };
  MAP_VOID[name] = { halfX: 150, halfZ: 120, rects: floor, killY: -6, far: 90 };
  MAP_GROUPS[name]._skyColor = 0x8cc2ea;
}

Object.assign(_BESPOKE, { temple: buildTempleLayout, arena: buildArenaLayout, biosphere: buildBiosphereLayout, dreamscape: buildDreamscapeLayout, pyongyang: buildPyongyangLayout,
  traffic_cone_republic: buildTrafficConeLayout, flying_moai: buildMoaiLayout, big_arena: buildBigArenaLayout, super_arena: buildSuperArenaLayout, big_harbor: buildBigHarborLayout });

function buildForestIdentityLayout() {
  const name = 'forest', K = _bkBegin(name, 140, 140, 0x304c28);
  K.perim(11, 0x364632);
  const tree = (x, z, h = 12) => {
    K.box(x, 0, z, 2.8, h, 2.8, 0x493526).userData.realTree=true;
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(6.5, 9, 7), new THREE.MeshLambertMaterial({ color: 0x245d36 }));
    mesh.position.set(x, h + 1, z); MAP_GROUPS[name].add(mesh);
    const top = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7, 7), new THREE.MeshLambertMaterial({ color: 0x387c45 }));
    top.position.set(x, h + 6, z); MAP_GROUPS[name].add(top);
  };
  // Tree lines form three winding routes; the clearings and bridge approaches stay open.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (const [x, z, h] of [[27, 17, 13], [31, 30, 15], [37, 43, 12], [49, 17, 14], [53, 32, 16], [59, 46, 13], [59, 2, 15]]) tree(sx * x, sz * z, h);
    K.box(sx * 21, 0, sz * 43, 18, 3.8, 4, 0x465441, sx * sz * 0.22);
    K.box(sx * 44, 0, sz * 9, 14, 1.1, 2.6, 0x60432e, sx * sz * 0.25);
    K.box(sx * 44, 1.1, sz * 9, 11, 0.8, 2.1, 0x493526, sx * sz * 0.25);
  }
  for (const sz of [-1, 1]) {
    K.box(0, 0, sz * 49, 18, 5, 5, 0x465441);
    K.mound(-8, 8, sz > 0 ? 20 : -30, sz > 0 ? 30 : -20, 3.2, 0x59644c, ['e', 'w'], 0.4, 0.8, 4);
  }
  K.slab(-8, 8, -20, 20, 3.2, 0.4, 0x78563a);
  for (const x of [-7.8, 7.8]) {
    K.wz(-20, 20, x, 0.3, 3.2, 1.1, 0x493526);
    for (const z of [-17, 0, 17]) K.box(x, 0, z, 0.8, 3.2, 0.8, 0x493526);
  }
  K.hut(-60, -44, -8, 8, 0x78563a, 'ew', 4.2, 0x344c32);
  K.hut(44, 60, -8, 8, 0x78563a, 'ew', 4.2, 0x344c32);
  K.spawn({ x0: -24, x1: 24, z0: 57, z1: 65 }, { x0: -24, x1: 24, z0: -65, z1: -57 });
  K.poi('forest bridge', 0, 0, 3.2);
  MAP_GROUPS[name]._skyColor = 0xb2d0c4;
}

function buildDesertIdentityLayout() {
  const name = 'desert', K = _bkBegin(name, 150, 150, 0xe0bc73);
  K.perim(12, 0xa66e3c);
  const sandstone = 0xc28b4c, pale = 0xe9c887;
  // A canyon splits into a sheltered ruin route, a middle passage and a high ridge.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    K.box(sx * 22, 0, sz * 30, 10, 10, 26, sandstone);
    K.box(sx * 22, 10, sz * 30, 8, 1.6, 24, pale);
    K.box(sx * 52, 0, sz * 26, 10, 8, 20, sandstone);
    K.box(sx * 52, 8, sz * 26, 8, 1.5, 18, pale);
    K.box(sx * 19, 0, sz * 51, 24, 5.6, 4, sandstone);
    for (let i = 0; i < 5; i++) K.box(sx * 60, 0, sz * 48, 24 - i * 3, (i + 1) * 0.4, 18 - i * 2, pale);
  }
  K.room(-12, 12, -14, 14, 0, 7, sandstone, { n: [K.door(0, 6, 5)], s: [K.door(0, 6, 5)], e: [K.door(0, 5, 4)], w: [K.door(0, 5, 4)] }, 1.5);
  for (const x of [-9, 9]) for (const z of [-11, 11]) K.box(x, 7, z, 3, 2, 3, pale);
  K.box(0, 0, 0, 4.5, 1.2, 4.5, 0xa66e3c);
  for (const sx of [-1, 1]) {
    K.mound(sx > 0 ? 34 : -44, sx > 0 ? 44 : -34, -12, 12, 3.2, sandstone, ['n', 's'], 0.4, 0.9, 5);
    K.box(sx * 39, 3.2, 0, 7, 1.3, 3, pale);
    for (const z of [-8, 8]) { K.box(sx * 63, 0, z, 3, 6, 3, pale); K.box(sx * 63, 6, z, 4, 0.6, 4, sandstone); }
    K.box(sx * 63, 6.6, 0, 4, 1.0, 20, sandstone);
  }
  K.spawn({ x0: -26, x1: 26, z0: 61, z1: 69 }, { x0: -26, x1: 26, z0: -69, z1: -61 });
  K.poi('canyon courtyard', 0, 7, 0);
  MAP_GROUPS[name]._skyColor = 0xe9d7b2;
}

function buildTundraIdentityLayout() {
  const name = 'tundra', K = _bkBegin(name, 140, 140, 0xeaf2f7);
  K.perim(12, 0x9abfd4);
  const ice = 0x7db6d2, snow = 0xf4fafc;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    K.box(sx * 25, 0, sz * 28, 12, 7, 24, ice);
    K.box(sx * 25, 7, sz * 28, 12.4, 0.7, 24.4, snow);
    K.box(sx * 20, 0, sz * 47, 21, 4.8, 4, ice);
    K.box(sx * 51, 0, sz * 28, 9, 4.8, 13, ice);
    K.box(sx * 51, 4.8, sz * 28, 9.4, 0.7, 13.4, snow);
    for (let i = 0; i < 4; i++) K.box(sx * 50, 0, sz * 47, 17 - i * 3, (i + 1) * 0.4, 14 - i * 2, snow);
  }
  _bkBuilding(K, -13, 13, -12, 12, { floors: 2, color: 0xd7e2e8, roof: 0x496578, doors: ['n', 's', 'e', 'w'] });
  for (const sx of [-1, 1]) {
    K.hut(sx > 0 ? 43 : -59, sx > 0 ? 59 : -43, -8, 8, 0xd7e2e8, 'ew', 4.2, 0x496578);
    K.mound(sx > 0 ? 30 : -38, sx > 0 ? 38 : -30, -8, 8, 2.4, ice, ['n', 's'], 0.4, 0.9, 4);
    K.box(sx * 34, 2.4, 0, 4, 1.1, 5, snow);
  }
  K.spawn({ x0: -24, x1: 24, z0: 56, z1: 65 }, { x0: -24, x1: 24, z0: -65, z1: -56 });
  MAP_GROUPS[name]._skyColor = 0xc6dfec;
}

Object.assign(_BESPOKE, { forest: buildForestIdentityLayout, desert: buildDesertIdentityLayout, tundra: buildTundraIdentityLayout });

// ⬜ Graybox maps: sixteen plain layouts for 1v1 up to 5v5, written as cells (X, Y, Z): ground is Y 0, a full block is one cell, a half block is half a
// cell high, and a ramp climbs one layer over its own cell (a longer ramp is a longer run). X is the long way: it becomes the map's z, and the two
// spawns sit at the two ends of it. Nothing is dressed: blocks, ramps and the white grid, and nothing else. One layer is 2 m high (it was 1: the walls, blocks and ramps inside were made twice as high, nothing wider); a cell is 1.5 to 2.8 m
// across, chosen per size so the walk from one spawn to the other takes 5 to 7 seconds (walking is about 6.7 m/s).
// b = [x0, y0, z0, x1, y1, z1] blocks (inclusive) · h = [x, y, z] half blocks · r = [x0, y0, z0, x1, y1, z1, dir] ramps (N S E W: the way they climb).
const _GB_CELL = { tiny: 2.8, small: 2.2, medium: 1.8, large: 1.5 }, _GB_LAYER = 2;

const _GB_SPEC = {
  gb_duel_yard: { size: 'tiny', n: [16, 12],
    sp: [[-2.8,3.2,18.4,21.4], [-7.8,-1.8,-21.4,-18.4]],
    b: [[2,1,2,6,1,2],[9,1,2,13,1,2],[2,1,9,6,1,9],[9,1,9,13,1,9],[6,1,5,9,1,6],[6,2,5,9,2,6],[3,1,4,5,1,4],[10,1,7,12,1,7]],
    h: [[4,1,7],[11,1,4]],
    r: [[3,1,5,3,1,5,'N'],[12,1,6,12,1,6,'S']] },
  gb_split_cover: { size: 'tiny', n: [16, 12],
    sp: [[-5.8,2.2,18.4,21.4], [4.2,12.2,-21.4,-18.4]],
    b: [[3,1,2,7,1,2],[8,1,9,12,1,9],[5,1,4,7,1,6],[9,1,6,11,1,8],[2,1,5,3,1,7],[12,1,4,13,1,6],[5,2,4,7,2,6],[9,2,6,11,2,8]],
    h: [[8,1,3],[7,1,8]],
    r: [[4,1,5,4,1,5,'E'],[12,1,7,12,1,7,'W']] },
  gb_boxyard: { size: 'tiny', n: [20, 14],
    sp: [[-3.6,4.4,24,27], [-3.6,4.4,-27,-24]],
    b: [[3,1,2,8,1,2],[11,1,2,16,1,2],[4,1,5,7,1,7],[12,1,7,15,1,9],[8,1,9,10,1,11],[4,2,5,7,2,7],[12,2,7,15,2,9],[3,1,11,6,1,11],[13,1,11,17,1,11]],
    h: [[9,1,4],[11,1,10]],
    r: [[4,1,8,7,1,8,'N'],[12,1,6,15,1,6,'S']] },
  gb_l_block: { size: 'tiny', n: [20, 14],
    sp: [[-10.6,-2.6,24,27], [4.4,12.4,-27,-24]],
    b: [[4,1,3,14,1,3],[4,1,4,4,1,10],[7,1,7,10,1,9],[12,1,8,15,1,10],[7,2,7,10,2,9],[2,1,5,3,1,8],[16,1,4,17,1,9]],
    h: [[6,1,10],[13,1,5]],
    r: [[6,1,7,6,1,7,'E'],[11,1,8,11,1,8,'W']] },
  gb_center_ramp: { size: 'small', n: [22, 16],
    sp: [[-8.6,-0.6,20.2,23.2], [-2.6,5.4,-23.2,-20.2]],
    b: [[3,1,3,8,1,3],[13,1,3,18,1,3],[7,1,7,14,1,9],[7,2,7,14,2,9],[9,1,12,12,1,13],[9,2,12,12,2,13],[3,1,12,6,1,12],[15,1,12,19,1,12]],
    h: [[5,1,6],[16,1,10]],
    r: [[5,1,7,6,1,9,'E'],[15,1,7,16,1,9,'W']] },
  gb_ring_walk: { size: 'small', n: [22, 16],
    sp: [[-3.6,4.4,20.2,23.2], [-3.6,4.4,-23.2,-20.2]],
    b: [[4,1,3,17,1,4],[4,1,11,17,1,12],[4,1,5,5,1,10],[16,1,5,17,1,10],[9,1,6,12,1,9],[9,2,6,12,2,9],[4,2,3,17,2,4],[4,2,11,17,2,12],[4,2,5,5,2,10],[16,2,5,17,2,10]],
    h: [[7,1,7],[14,1,8]],
    r: [[6,1,5,6,1,5,'N'],[15,1,10,15,1,10,'S']] },
  gb_overpass: { size: 'small', n: [22, 16],
    sp: [[-10.6,-2.6,20.2,23.2], [-2.6,5.4,-23.2,-20.2]],
    b: [[4,1,3,9,1,3],[12,1,12,18,1,12],[5,3,7,17,3,8],[6,1,7,6,2,8],[11,1,7,11,2,8],[16,1,7,16,2,8],[8,1,11,10,1,13],[8,2,11,10,2,13]],
    h: [[4,1,10],[18,1,5]],
    r: [[4,1,7,4,1,7,'E'],[5,2,7,5,2,7,'E'],[18,1,8,18,1,8,'W'],[17,2,8,17,2,8,'W']] },
  gb_crossroads: { size: 'small', n: [22, 16],
    sp: [[-3.6,4.4,20.2,23.2], [-3.6,4.4,-23.2,-20.2]],
    b: [[10,1,3,11,1,12],[4,1,7,17,1,8],[10,2,3,11,2,12],[4,2,7,17,2,8],[5,1,4,7,1,6],[14,1,9,16,1,11]],
    h: [[7,1,10],[14,1,5]],
    r: [[8,1,7,8,1,7,'E'],[13,1,8,13,1,8,'W'],[10,1,6,10,1,6,'S'],[11,1,9,11,1,9,'N']] },
  gb_factory: { size: 'medium', n: [28, 20],
    sp: [[1,9,21.2,24.2], [-4,4,-24.2,-21.2]],
    b: [[4,1,3,11,1,3],[16,1,3,23,1,3],[6,1,6,10,1,9],[17,1,11,21,1,14],[12,1,5,15,1,7],[10,1,14,13,1,17],[6,2,6,10,2,9],[17,2,11,21,2,14],[5,1,10,12,1,11],[15,1,8,23,1,9]],
    h: [[13,1,12],[15,1,15]],
    r: [[5,1,12,8,1,12,'N'],[20,1,10,23,1,10,'S']] },
  gb_arc_hall: { size: 'medium', n: [28, 20],
    sp: [[-3,3,21.2,24.2], [11,17,-24.2,-21.2]],
    b: [[4,1,3,11,1,3],[16,1,3,23,1,3],[6,1,9,21,1,10],[6,3,9,21,3,10],[6,1,9,6,2,10],[21,1,9,21,2,10],[12,1,14,16,1,17],[12,2,14,16,2,17],[8,1,5,11,1,7]],
    h: [[5,1,14],[22,1,6]],
    r: [[4,1,9,4,1,9,'E'],[5,2,9,5,2,9,'E'],[23,1,10,23,1,10,'W'],[22,2,10,22,2,10,'W']] },
  gb_terrace: { size: 'medium', n: [28, 20],
    sp: [[-4,4,21.2,24.2], [-4,4,-24.2,-21.2]],
    b: [[4,1,4,11,1,8],[4,2,4,11,2,8],[11,1,8,19,1,12],[11,2,8,19,2,12],[11,3,8,19,3,12],[19,1,12,24,1,17],[19,2,12,24,2,17],[19,3,12,24,3,17],[19,4,12,24,4,17]],
    h: [[7,1,12],[15,1,5]],
    r: [[4,1,9,8,1,9,'N'],[12,3,7,16,3,7,'S'],[19,4,11,22,4,11,'S']] },
  gb_cargo: { size: 'medium', n: [28, 20],
    sp: [[-3,5,21.2,24.2], [-9,-1,-24.2,-21.2]],
    b: [[5,1,4,9,1,7],[13,1,5,17,1,8],[19,1,12,23,1,16],[7,1,13,11,1,17],[5,2,4,9,2,7],[19,2,12,23,2,16],[5,3,9,23,3,10],[6,1,9,6,2,10],[13,1,9,13,2,10],[21,1,9,21,2,10]],
    h: [[12,1,12],[17,1,15]],
    r: [[4,1,9,4,1,9,'E'],[5,2,9,5,2,9,'E'],[24,1,10,24,1,10,'W'],[23,2,10,23,2,10,'W']] },
  gb_three_lanes: { size: 'large', n: [36, 24],
    sp: [[-1,7,23,26], [-8,0,-26,-23]],
    b: [[4,1,6,15,1,6],[20,1,6,31,1,6],[4,1,17,15,1,17],[20,1,17,31,1,17],[16,1,10,19,1,14],[16,2,10,19,2,14],[16,3,10,19,3,14],[7,1,10,11,1,13],[24,1,10,28,1,13],[5,1,3,13,1,5],[5,2,3,13,2,5],[22,1,18,30,1,20],[22,2,18,30,2,20]],
    h: [[13,1,12],[22,1,12]],
    r: [[5,1,6,13,1,6,'N'],[22,1,17,30,1,17,'S']] },
  gb_dual_bridge: { size: 'large', n: [36, 24],
    sp: [[-5,3,23,26], [-3,5,-26,-23]],
    b: [[5,3,7,30,3,8],[5,3,16,30,3,17],[7,1,7,7,2,8],[17,1,7,17,2,8],[28,1,7,28,2,8],[7,1,16,7,2,17],[17,1,16,17,2,17],[28,1,16,28,2,17],[16,1,10,20,1,14],[16,2,10,20,2,14],[8,1,11,12,1,13],[24,1,11,28,1,13]],
    h: [[13,1,5],[23,1,19]],
    r: [[4,1,7,4,1,7,'E'],[5,2,7,5,2,7,'E'],[31,1,8,31,1,8,'W'],[30,2,8,30,2,8,'W'],[4,1,16,4,1,16,'E'],[5,2,16,5,2,16,'E'],[31,1,17,31,1,17,'W'],[30,2,17,30,2,17,'W']] },
  gb_pentagon: { size: 'large', n: [36, 28],
    sp: [[-2,6,23,26], [-18,-10,-26,-23]],
    b: [[10,1,3,25,1,3],[4,1,9,5,1,19],[30,1,9,31,1,19],[10,1,24,25,1,24],[15,1,11,20,1,16],[15,2,11,20,2,16],[15,3,11,20,3,16],[7,1,6,12,1,8],[23,1,6,28,1,8],[7,1,19,12,1,21],[23,1,19,28,1,21],[7,2,6,12,2,8],[23,2,19,28,2,21]],
    h: [[12,1,13],[23,1,14]],
    r: [[7,1,9,12,1,9,'N'],[23,1,18,28,1,18,'S']] },
  gb_hub: { size: 'large', n: [36, 28],
    sp: [[-4,4,23,26], [-4,4,-26,-23]],
    b: [[15,1,10,21,1,17],[15,2,10,21,2,17],[15,3,10,21,3,17],[15,4,10,21,4,17],[15,4,4,21,4,9],[15,4,18,21,4,23],[5,4,12,14,4,15],[22,4,12,31,4,15],[8,1,6,12,1,10],[24,1,18,28,1,22],[8,2,6,12,2,10],[24,2,18,28,2,22]],
    h: [[11,1,18],[25,1,9]],
    r: [[15,1,3,21,1,3,'S'],[15,2,4,21,2,4,'S'],[15,3,5,21,3,5,'S'],[15,1,24,21,1,24,'N'],[15,2,23,21,2,23,'N'],[15,3,22,21,3,22,'N']] },
};

function _gbBuild(id, S) {
  const s = _GB_CELL[S.size], HV = _GB_LAYER, [NX, NZ] = S.n, W = NZ * s, D = NX * s;
  buildDuelMap(id, { w: W, d: D, spawnZ: D / 2 - 2.6, ...GRID_LOOK, cover: [], ramps: [], macro: [], macroRamps: [] });
  const ex = X => (X - NX / 2) * s, ez = Z => (Z - NZ / 2) * s;          // a cell boundary, in metres (spec X -> map z, spec Z -> map x)
  const block = (x0, y0, z0, x1, y1, z1, hy) => {
    const top = hy != null ? (y0 - 1) * HV + hy : y1 * HV, bot = (y0 - 1) * HV;
    addMapBox(id, (ez(z0 - 1) + ez(z1)) / 2, (bot + top) / 2, (ex(x0 - 1) + ex(x1)) / 2, ez(z1) - ez(z0 - 1), top - bot, ex(x1) - ex(x0 - 1), GRID_LOOK.cover_);
  };
  for (const [x0, y0, z0, x1, y1, z1] of S.b) block(x0, y0, z0, x1, y1, z1);
  for (const [x, y, z] of S.h) block(x, y, z, x, y, z, HV / 2);
  // where each side starts: the clear spots (found by search, for each map) at the ends where the two spawns cannot see each other; the pads are moved to match
  const sp = S.sp, G = MAP_GROUPS[id];
  MAP_SPAWNS[id] = { ally: { x0: sp[0][0], x1: sp[0][1], z0: sp[0][2], z1: sp[0][3] }, enemy: { x0: sp[1][0], x1: sp[1][1], z0: sp[1][2], z1: sp[1][3] } };
  const pads = G.children.filter(m => m.isMesh && m.geometry.type === 'BoxGeometry' && m.material.transparent && Math.abs(m.geometry.parameters.width - 14) < 0.01);
  [sp[0], sp[1]].forEach((r, i) => { const p = pads[i]; if (p) { p.position.set((r[0] + r[1]) / 2, 0.03, (r[2] + r[3]) / 2); p.scale.set((r[1] - r[0]) / 14, 1, (r[3] - r[2]) / 5); } });
  // ramps: a ramp on the layer above one that ends where it starts is the same ramp (a staircase of cells), so those join into one long climb
  const DIRS = { N: [-1, 0, 'Z', -1], S: [1, 0, 'Z', 1], E: [0, 1, 'X', 1], W: [0, -1, 'X', -1] };
  const pieces = S.r.map(([x0, y0, z0, x1, y1, z1, d]) => ({ x0, x1, z0, z1, k: y0, d }));
  const along = p => (DIRS[p.d][2] === 'X' ? [p.x0, p.x1] : [p.z0, p.z1]), across = p => (DIRS[p.d][2] === 'X' ? [p.z0, p.z1] : [p.x0, p.x1]);
  const sgn = p => DIRS[p.d][3];
  const next = p => pieces.find(q => q.d === p.d && q.k === p.k + 1 && across(q).join() === across(p).join() && (sgn(p) > 0 ? along(q)[0] === along(p)[1] + 1 : along(q)[1] === along(p)[0] - 1));
  const hasPrev = p => pieces.some(q => next(q) === p);
  for (const p of pieces) {
    if (hasPrev(p)) continue;
    let q = p, len = along(p)[1] - along(p)[0] + 1, top = p.k;
    while ((q = next(q))) { len += along(q)[1] - along(q)[0] + 1; top = q.k; }
    const [a0, a1] = along(p), [c0, c1] = across(p), start = sgn(p) > 0 ? a0 - 1 : a1;     // the cell boundary the climb starts from
    const wM = (DIRS[p.d][2] === 'X' ? ez(c1) - ez(c0 - 1) : ex(c1) - ex(c0 - 1)), mid = DIRS[p.d][2] === 'X' ? (ez(c0 - 1) + ez(c1)) / 2 : (ex(c0 - 1) + ex(c1)) / 2;
    const ux2 = DIRS[p.d][2] === 'Z' ? sgn(p) : 0, uz2 = DIRS[p.d][2] === 'X' ? sgn(p) : 0;   // (spec Z is the map's x, spec X its z)
    const fx = DIRS[p.d][2] === 'Z' ? ez(start) : mid, fz = DIRS[p.d][2] === 'X' ? ex(start) : mid;
    const y0 = (p.k - 1) * HV, rise = (top - p.k + 1) * HV, run = len * s;
    if (y0 <= 0) addRamp(id, fx, fz, ux2, uz2, { width: wM, rise, run, landing: 0, color: GRID_LOOK.cover_, landColor: GRID_LOOK.tall, lipColor: GRID_LOOK.accent });
    else _gbRampUp(id, fx, fz, ux2, uz2, wM, y0, rise, run, GRID_LOOK.cover_);
  }
}

const CONCEPT_ENTRY_WIDTH = 3.6, CONCEPT_ENTRY_HEIGHT = 3.2;
// The way out of a spawn. X coordinates at the positive-Z end; mirror them unless the cover calls for different exits.
const CONCEPT_ENTRY_OFFSETS = {
  split_plaza: [-4],
  warehouse_box: [1],
  shift_maze: [-1.75],
  atrium: [-2.55, 2.55],
  multi_level_yard: [-3.2, 3.2],
  three_lanes: [-2.55, 2.55],
  fortress_keep: [-3.2, 3.2],
};

function buildWhiteConcept(name, w, d, cut, layout, screenInset, options = {}) {
  setMapBounds(name, w, d);
  const group = MAP_GROUPS[name], hx = w / 2, hz = d / 2;
  const outline = cut ? [[-hx+cut,-hz],[hx-cut,-hz],[hx,-hz+cut],[hx,hz-cut],[hx-cut,hz],[-hx+cut,hz],[-hx,hz-cut],[-hx,-hz+cut]]
    : [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]];
  const shape = new THREE.Shape(outline.map(([x,z]) => new THREE.Vector2(x,-z)));
  const geo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/4,pos.getZ(i)/4);
  const floor = new THREE.Mesh(geo, CONCEPT_WHITE); floor.receiveShadow = true; group.add(floor);
  MAP_VOID[name] = { halfX:hx, halfZ:hz, killY:-9, far:12,
    inside:(x,z)=>Math.abs(x)<=hx && Math.abs(z)<=hz && Math.abs(x)+Math.abs(z)<=hx+hz-cut+1e-6 };
  const box = (x,z,width,depth,top,bottom=0,angle=0,surface=null) =>
    addMapBox(name,x,(top+bottom)/2,z,width,top-bottom,depth,0xffffff,angle,1,surface);
  for (let i=0;i<outline.length;i++) {
    const [x,z]=outline[i], [u,v]=outline[(i+1)%outline.length];
    box((x+u)/2,(z+v)/2,Math.hypot(u-x,v-z)+.75,1.2,10,0,Math.atan2(z-v,u-x));
  }
  const spawnX=Math.floor(w*.17), spawnZ=hz-2.15;
  MAP_SPAWNS[name]={ ally:{x0:-spawnX,x1:spawnX,z0:spawnZ-.55,z1:spawnZ+.55},
    enemy:{x0:-spawnX,x1:spawnX,z0:-spawnZ-.55,z1:-spawnZ+.55} };
  const screenZ = hz-screenInset, screenHalf = spawnX+1.4;
  const entries = group._spawnEntries = [];
  const entryWall = (x,z,width,depth,top) => {
    const offsets = CONCEPT_ENTRY_OFFSETS[name] || [0];
    const centers = z>0 ? offsets : offsets.map(a=>-a).sort((a,b)=>a-b);
    const headroom = Math.min(CONCEPT_ENTRY_HEIGHT,top-.4);
    let start = x-width/2;
    for (const c of centers) {
      const end = c-CONCEPT_ENTRY_WIDTH/2;
      box((start+end)/2,z,end-start,depth,headroom);
      start = c+CONCEPT_ENTRY_WIDTH/2;
    }
    const end = x+width/2;
    box((start+end)/2,z,end-start,depth,headroom);
    box(x,z,width,depth,top,headroom);
    entries.push({z,depth,centers,headroom});
  };
  const layoutBox = (x,z,width,depth,top,bottom=0,surface=null) => {
    // Some blueprints already have a full-width wall here. Cut that wall instead
    // of adding a separate screen in front of it.
    if (options.spawnScreens!==false && !bottom && depth<=2.16 && top>=3 &&
        Math.abs(Math.abs(z)-screenZ)<=2.2 && width/2-Math.abs(x)>=screenHalf) {
      entryWall(x,z,width,depth,top);
    } else box(x,z,width,depth,top,bottom,0,surface);
  };

  layout({box:layoutBox,ramp:(...at)=>gridRamp(name,...at)});
  for (const side of options.spawnScreens===false ? [] : [-1,1]) {
    if (!entries.some(e=>Math.sign(e.z)===side)) entryWall(0,side*screenZ,2*screenHalf,1.2,5.8);
  }
  _gridDress(name,CONCEPT_WHITE);
  for(const mesh of group.children) if(mesh!==floor && mesh.visible) mesh.castShadow=mesh.receiveShadow=true;
  Object.assign(group, CONCEPT_LOOK);
}

// The concept sheets use inclusive X/Z rectangles. Their long X axis is game Z so both
// teams can use the existing opposite-end spawn system. A raised tile is a thin
// slab on the first tier, leaving standing headroom below it.
const CONCEPT_LEVEL = 2.25, CONCEPT_DECK = CONCEPT_LEVEL + .5;

function buildConceptBlueprint(name,nx,nz,cut,draw,screenInset=7.2) {
  const tile=2.15, X=x=>(x-(nx-1)/2)*tile, Z=z=>(z-(nz-1)/2)*tile;
  buildWhiteConcept(name,nz*tile,nx*tile,cut,({box,ramp})=>{
    const rect=(x0,x1,z0,z1,top,base=0,surface=null)=>box(Z((z0+z1)/2),X((x0+x1)/2),(z1-z0+1)*tile,(x1-x0+1)*tile,top,base,surface);
    const blocks=rows=>rows.forEach(([x0,x1,z0,z1,h=1])=>rect(x0,x1,z0,z1,h*CONCEPT_LEVEL));
    const rim=(x0,x1,z0,z1,left,right,h,side=[[z0+1,z1-1]])=>{
      for(const z of [z0,z1])blocks([[x0,left,z,z,h],[right,x1,z,z,h]]);
      for(const x of [x0,x1])for(const [a,b] of side)blocks([[x,x,a,b,h]]);
    };
    const deck=(x0,x1,z0,z1,posts=[],top=CONCEPT_DECK)=>{
      rect(x0,x1,z0,z1,top,top-.5,'metal');
      for(const p of posts)rect(...p,top-.5);
    };
    const slope=(x0,x1,z0,z1,axis,run=1.45,rise=CONCEPT_LEVEL)=>{
      const dx=axis==='E'?1:axis==='W'?-1:0,dz=axis==='S'?1:axis==='N'?-1:0;
      const lx=dx>0?x1+.5:dx<0?x0-.5:(x0+x1)/2;
      const lz=dz>0?z1+.5:dz<0?z0-.5:(z0+z1)/2;
      ramp(Z(lz-dz*run),X(lx-dx*run),dz,dx,run*tile,rise,(dx?z1-z0+1:x1-x0+1)*tile);
    };
    draw({blocks,rim,deck,slope});
  },screenInset);
}

OLD_MAPS.corner_yard = () => buildConceptBlueprint('corner_yard',22,16,1.2,({blocks,rim,slope})=>{
  rim(2,19,2,13,8,13,2,[[3,6],[9,12]]);
  blocks([[9,12,6,9,2],[4,6,4,5],[15,17,10,11],[4,6,10,11],[15,17,4,5],
    [7,8,7,8,.5],[13,14,7,8,.5]]);
  slope(4,6,6,6,'N');slope(15,17,9,9,'S');
});

OLD_MAPS.split_plaza = () => buildConceptBlueprint('split_plaza',22,16,1.2,({blocks,slope})=>{
  blocks([[2,4,2,2,2],[8,8,2,2,2],[13,19,2,2,2],[2,8,13,13,2],[13,13,13,13,2],[17,19,13,13,2],
    [2,2,3,12,2],[19,19,3,12,2]]);
  blocks([[10,11,3,6,2],[10,11,9,12,2],[4,8,7,8,2],[13,17,7,8,2],
    [5,7,4,5],[14,16,10,11],[8,9,4,4,.5],[12,13,11,11,.5]]);
  // Gates in the inner rim keep these ramp feet reachable from the flanks.
  slope(5,7,3,3,'S');slope(14,16,12,12,'N');
});

OLD_MAPS.warehouse_box = () => buildConceptBlueprint('warehouse_box',22,16,0,({blocks,rim,slope})=>{
  rim(2,19,2,13,8,13,3,[[3,5],[10,12]]);
  blocks([[5,8,4,5,2],[13,16,10,11,2],[9,12,6,9,2],[4,5,8,9],
    [15,17,6,7],[10,11,11,11],[6,6,10,10,.5],[14,14,5,5,.5]]);
  // Narrow the two ramp mouths to keep a walkable aisle beside the low cover.
  slope(7,8,6,6,'N',2.15,2*CONCEPT_LEVEL);slope(13,14,9,9,'S',2.15,2*CONCEPT_LEVEL);
},6.8);

OLD_MAPS.overlook = () => buildConceptBlueprint('overlook',22,16,1.2,({blocks,rim,deck,slope})=>{
  rim(2,19,2,13,8,13,2,[[3,5],[10,12]]);
  blocks([[5,7,6,9],[14,16,6,9],[9,12,4,5,2],[9,12,10,11,2],[8,9,6,6,.5],[12,13,9,9,.5]]);
  deck(5,16,7,8);
  slope(5,7,5,5,'S');slope(14,16,10,10,'N');
},6.8);

OLD_MAPS.bridgeworks = () => buildConceptBlueprint('bridgeworks',28,20,0,({blocks,rim,deck,slope})=>{
  rim(3,24,3,16,11,16,2);
  blocks([[5,8,5,7],[19,22,12,14],[11,15,12,14,2],[9,11,5,6],[17,19,13,14],
    [9,10,12,12,.5],[17,18,7,7,.5]]);
  deck(6,21,9,10,[[6,6,9,10],[13,13,9,10],[21,21,9,10]]);
  slope(5,5,9,10,'E',1.25,CONCEPT_DECK);slope(22,22,9,10,'W',1.25,CONCEPT_DECK);
});

OLD_MAPS.courtyard = () => buildConceptBlueprint('courtyard',28,20,7,({blocks,rim,slope})=>{
  rim(3,24,3,16,10,17,2,[[4,7],[12,15]]);
  blocks([[12,15,8,11,3],[5,8,5,7],[19,22,12,14],[10,11,5,6,2],[16,17,13,14,2],
    [7,9,12,13],[18,20,6,7],[10,11,11,11,.5],[16,17,8,8,.5]]);
  slope(5,8,8,8,'N');slope(19,22,11,11,'S');
});

OLD_MAPS.double_ramp = () => buildConceptBlueprint('double_ramp',28,20,3,({blocks,rim,deck,slope})=>{
  rim(3,24,3,16,11,16,2);
  blocks([[7,9,7,12],[18,20,7,12],[11,13,5,7,2],[14,16,12,14,2],
    [5,7,12,14],[20,22,5,7],[10,12,11,11,.5],[15,17,8,8,.5]]);
  deck(6,21,9,10,[[6,6,9,10],[13,13,9,10],[21,21,9,10]]);
  slope(5,5,9,10,'E',1.25,CONCEPT_DECK);slope(22,22,9,10,'W',1.25,CONCEPT_DECK);
});

OLD_MAPS.atrium = () => buildConceptBlueprint('atrium',28,20,4,({blocks,rim,deck,slope})=>{
  rim(3,24,3,16,10,17,2);
  blocks([[11,16,8,11],[6,8,5,7],[19,21,12,14],[6,8,12,14],[19,21,5,7],[9,10,5,5,.5],[17,18,14,14,.5]]);
  deck(11,16,8,11);
  deck(8,10,9,10,[[8,8,9,10]]);deck(17,19,9,10,[[19,19,9,10]]);
  deck(12,15,5,7,[[12,12,5,5],[15,15,5,5]]);deck(12,15,12,14,[[12,12,14,14],[15,15,14,14]]);
  // Move the four ramp feet out of the hub footprint to the ends of its arms.
  slope(7,7,9,10,'E',1.4,CONCEPT_DECK);slope(20,20,9,10,'W',1.4,CONCEPT_DECK);
  slope(13,14,4,4,'S',1.4,CONCEPT_DECK);slope(13,14,15,15,'N',1.4,CONCEPT_DECK);
});

OLD_MAPS.three_lanes = () => buildConceptBlueprint('three_lanes',40,28,0,({blocks,rim,slope})=>{
  rim(3,36,3,24,16,23,2);
  for(const z of [9,18])blocks([[5,14,z,z,2],[19,20,z,z,2],[25,34,z,z,2]]);
  blocks([[17,22,12,15,2],[8,11,12,15],[28,31,12,15],[7,12,5,7],[27,32,20,22],
    [7,12,20,22],[27,32,5,7],[15,16,5,7],[23,24,20,22],[14,16,13,14,.5],
    [23,25,13,14,.5],[18,21,6,6,.5],[18,21,21,21,.5]]);
  // Enter the shelves from the side so the lane dividers do not block the ramp feet.
  slope(6,6,5,7,'E');slope(33,33,20,22,'W');
});

OLD_MAPS.central_tower = () => buildConceptBlueprint('central_tower',40,28,5,({blocks,rim,deck,slope})=>{
  rim(3,36,3,24,15,24,2);
  blocks([[6,10,6,9],[29,33,18,21],[6,10,18,21],[29,33,6,9],
    [12,14,7,9,2],[25,27,18,20,2],[13,15,18,18,.5],[24,26,9,9,.5]]);
  const top=4*CONCEPT_LEVEL;
  deck(16,23,10,17,[[16,17,10,11],[22,23,10,11],[16,17,16,17],[22,23,16,17]],top);
  deck(18,21,5,22,[[18,18,6,6],[21,21,21,21],[18,18,12,12],[21,21,15,15]]);
  // The east/west bridges climb to the roof; the lower deck passes through the tower.
  slope(15,15,13,14,'E',8.65,top);slope(24,24,13,14,'W',8.65,top);
  slope(18,21,4,4,'S',1.4,CONCEPT_DECK);slope(18,21,23,23,'N',1.4,CONCEPT_DECK);
});

OLD_MAPS.crossroads = () => buildConceptBlueprint('crossroads',40,28,4,({blocks,rim,deck,slope})=>{
  rim(3,36,3,24,15,24,2);
  blocks([[6,10,11,14],[29,33,13,16],[15,17,5,7],[22,24,20,22],
    [5,8,5,7],[31,34,20,22],[12,14,13,14,.5],[25,27,13,14,.5],[18,21,6,7,.5],[18,21,20,21,.5]]);
  deck(17,22,11,16,[[17,17,11,11],[22,22,11,11],[17,17,16,16],[22,22,16,16]]);
  for(const [lo,hi,px,c0,c1] of [[9,16,9,15,16],[23,30,30,23,24]]) {
    deck(lo,hi,7,10,[[px,px,7,10]]);deck(lo,hi,17,20,[[px,px,17,20]]);
    deck(c0,c1,11,12,[[c0,c0,11,11]]);deck(c0,c1,15,16,[[c1,c1,16,16]]);
  }
  for(const [a,b] of [[8,9],[18,19]]){
    slope(8,8,a,b,'E',1.3,CONCEPT_DECK);slope(31,31,a,b,'W',1.3,CONCEPT_DECK);
  }
});

OLD_MAPS.ring_fortress = () => buildConceptBlueprint('ring_fortress',40,30,8,({blocks,rim,deck,slope})=>{
  rim(5,34,3,26,15,24,2,[]);
  blocks([[3,3,5,12,2],[3,3,17,24,2],[36,36,5,12,2],[36,36,17,24,2],
    [6,13,6,6],[26,33,6,6],[6,13,23,23],[26,33,23,23],
    [6,6,7,12],[6,6,17,22],[33,33,7,12],[33,33,17,22],
    [10,12,10,12],[27,29,17,19],[10,12,17,19],[27,29,10,12],[15,17,5,7],[22,24,22,24],
    [14,16,19,20,.5],[23,25,9,10,.5],[8,10,16,16,.5],[29,31,13,13,.5]]);
  deck(17,22,12,17,[[17,17,12,12],[22,22,12,12],[17,17,17,17],[22,22,17,17]]);
  deck(13,16,13,16,[[13,13,13,13],[13,13,16,16]]);deck(23,26,13,16,[[26,26,13,13],[26,26,16,16]]);
  deck(18,21,8,11,[[18,18,8,8],[21,21,8,8]]);deck(18,21,18,21,[[18,18,21,21],[21,21,21,21]]);
  slope(12,12,14,15,'E',1.4,CONCEPT_DECK);slope(27,27,14,15,'W',1.4,CONCEPT_DECK);
  slope(19,20,7,7,'S',1.4,CONCEPT_DECK);slope(19,20,22,22,'N',1.4,CONCEPT_DECK);
});

// Screenshot D: the named mechanisms are static geometry. Long ramps replace
// the draft's stacked ramp tiles where those tiles would intersect each other.
OLD_MAPS.shift_maze = () => buildConceptBlueprint('shift_maze',24,18,1.2,({blocks,rim,slope})=>{
  rim(2,21,2,15,9,14,3,[[3,6],[11,14]]);
  blocks([[5,5,4,10,2],[5,10,10,10,2],[9,14,5,5,2],[14,14,5,11,2],
    [10,18,13,13,2],[18,18,8,13,2],[8,10,7,8],[13,15,10,11],[4,6,12,12,.5],[17,19,4,4,.5],
    [4,4,7,7],[19,19,10,10]]);
  slope(4,4,8,8,'N');slope(19,19,9,9,'S');
});

OLD_MAPS.launch_pad = () => buildConceptBlueprint('launch_pad',24,18,2,({blocks,slope})=>{
  for(const z of [2,15])blocks([[3,4,z,z,2],[8,9,z,z,2],[14,15,z,z,2],[19,20,z,z,2]]);
  blocks([[4,9,4,6,2],[14,19,4,6,2],[4,9,11,13,2],[14,19,11,13,2],[10,13,8,9],
    [10,13,5,5,.5],[10,13,12,12,.5]]);
  for(const x of [5,16]){
    slope(x,x+2,3,3,'S',2.15,2*CONCEPT_LEVEL);
    slope(x,x+2,14,14,'N',2.15,2*CONCEPT_LEVEL);
  }
});

OLD_MAPS.rotator = () => buildConceptBlueprint('rotator',24,18,5,({blocks,rim,slope})=>{
  rim(3,20,3,14,9,14,2,[[4,7],[10,13]]);
  blocks([[9,14,6,11,2],[10,13,7,10,3],[6,8,5,6],[15,17,11,12],[6,8,11,12],[15,17,5,6],
    [5,7,10,10,.5],[16,18,7,7,.5]]);
  slope(8,8,8,8,'E',2.65,2*CONCEPT_LEVEL);slope(15,15,9,9,'W',2.65,2*CONCEPT_LEVEL);
});

OLD_MAPS.low_grav = () => buildConceptBlueprint('low_grav',24,18,1.2,({blocks,deck,slope})=>{
  for(const z of [2,15])blocks([[2,4,z,z,2],[8,9,z,z,2],[14,15,z,z,2],[19,21,z,z,2]]);
  for(const x of [2,21])blocks([[x,x,3,6,2],[x,x,11,14,2]]);
  blocks([[5,8,6,7,2],[15,18,10,11,2],[10,13,4,5,2],[10,13,12,13,2],[5,7,11,11,.5],[16,18,5,5,.5]]);
  const top=3*CONCEPT_LEVEL;
  deck(8,15,7,10,[[8,8,7,8],[15,15,9,10]],top);
  slope(7,7,8,9,'E',3.4,top);slope(16,16,8,9,'W',3.4,top);
});

OLD_MAPS.multi_level_yard = () => buildConceptBlueprint('multi_level_yard',32,24,2,({blocks,rim,deck,slope})=>{
  rim(3,28,3,20,12,19,3,[[4,7],[16,19]]);
  blocks([[6,10,6,9,2],[21,25,14,17,2],[12,15,7,9],[16,19,14,16],[7,10,13,15],[22,25,8,10],
    [13,15,17,18,.5],[17,19,5,6,.5],[5,11,5,5,2],[20,26,18,18,2]]);
  const top=3*CONCEPT_LEVEL, middle=2*CONCEPT_LEVEL;
  deck(8,23,11,12,[[8,8,11,12],[16,16,11,12],[23,23,11,12]],top);
  deck(6,8,10,10,[[6,6,10,10]],middle);
  deck(23,25,13,13,[[25,25,13,13]],middle);
  slope(7,7,11,12,'E',2.95,top);slope(24,24,11,12,'W',2.95,top);
},4.1);

OLD_MAPS.reactor_core = () => buildConceptBlueprint('reactor_core',32,24,6,({blocks,deck,slope})=>{
  blocks([[5,12,3,3,3],[19,26,3,3,3],[5,12,20,20,3],[19,26,20,20,3],[3,3,7,16,3],[28,28,7,16,3],
    [13,18,9,14,3],[7,10,7,9],[21,24,15,17],[7,10,15,17],[21,24,7,9],[11,12,11,12,.5],[19,20,11,12,.5]]);
  deck(8,23,5,6,[[8,8,5,6],[23,23,5,6]]);
  deck(8,23,17,18,[[8,8,17,18],[23,23,17,18]]);
  deck(6,7,5,18,[[6,6,5,5],[6,6,11,11],[6,6,18,18]]);
  deck(24,25,5,18,[[25,25,5,5],[25,25,12,12],[25,25,18,18]]);
  slope(13,15,4,4,'S',1.35,CONCEPT_DECK);slope(16,18,19,19,'N',1.35,CONCEPT_DECK);
  slope(5,5,10,13,'E',1.15,CONCEPT_DECK);slope(26,26,10,13,'W',1.15,CONCEPT_DECK);
});

OLD_MAPS.grid_trenches = () => buildConceptBlueprint('grid_trenches',32,24,1.2,({blocks,rim,slope})=>{
  rim(3,28,3,20,12,19,2,[]);
  blocks([[5,12,6,7,2],[12,13,8,11,2],[13,20,11,12,2],[20,21,13,16,2],[21,25,16,17,2],
    [6,11,13,14],[22,24,7,8],[9,13,17,18],[18,22,5,6],[15,17,5,8,2],[15,17,15,18,2],
    [7,10,10,10,.5],[22,25,13,13,.5],[14,18,13,13,.5],[7,10,9,9],[22,24,14,14]]);
  slope(4,6,9,9,'E',1.65);slope(25,27,14,14,'W',1.65);
},5.6);

OLD_MAPS.skybridge = () => buildConceptBlueprint('skybridge',32,24,3,({blocks,rim,deck,slope})=>{
  rim(3,28,3,20,11,20,3);
  blocks([[12,15,15,17],[17,20,6,8],[11,13,5,6,.5],[19,21,18,19,.5]]);
  const top=4*CONCEPT_LEVEL, middle=3*CONCEPT_LEVEL;
  deck(7,24,10,13,[[7,7,10,13],[24,24,10,13],[15,15,11,12]],top);
  deck(6,6,8,13,[[6,6,8,8],[6,6,12,13]],middle);
  deck(25,25,10,15,[[25,25,10,11],[25,25,15,15]],middle);
  slope(7,9,9,9,'S',5,top);slope(22,24,14,14,'N',5,top);
});

OLD_MAPS.industrial_complex = () => buildConceptBlueprint('industrial_complex',44,32,3,({blocks,rim,deck,slope})=>{
  rim(3,40,3,28,16,27,3);
  blocks([[6,13,6,11,4],[30,37,20,25,4],[8,14,20,25,3],[29,35,6,11,3],
    [18,25,12,18,2],[19,23,5,8,2],[20,24,23,26,2],[15,17,7,9,.5],[26,28,22,24,.5],[18,21,20,21,.5]]);
  const top=4*CONCEPT_LEVEL, middle=3*CONCEPT_LEVEL;
  deck(12,31,14,16,[[12,12,14,16],[21,21,14,16],[31,31,14,16]],top);
  deck(10,17,12,13,[[10,10,12,12],[17,17,13,13]],middle);
  deck(26,33,17,19,[[26,26,17,17],[33,33,19,19]],middle);
  slope(11,11,14,16,'E',4.8,top);slope(32,32,14,16,'W',4.8,top);
});

OLD_MAPS.canyon_ridge = () => buildConceptBlueprint('canyon_ridge',44,32,6,({blocks,rim,deck,slope})=>{
  rim(3,40,3,28,15,28,4,[]);
  for(const [a,b] of [[3,6],[37,40]])blocks([[a,b,4,12,4],[a,b,19,27,4]]);
  blocks([[8,13,5,10,3],[30,35,21,26,3],[8,13,21,26,3],[30,35,5,10,3],
    [17,20,12,18,3],[23,26,12,18,3],[15,17,7,9,.5],[26,28,22,24,.5]]);
  const top=4*CONCEPT_LEVEL;
  deck(10,33,15,15,[[10,10,15,15],[21,21,15,15],[33,33,15,15]],top);
  deck(8,14,11,14,[[8,8,12,12],[14,14,13,13]],3*CONCEPT_LEVEL);
  deck(29,35,16,20,[[29,29,18,18],[35,35,19,19]],3*CONCEPT_LEVEL);
  slope(9,9,15,15,'E',4.8,top);slope(34,34,15,15,'W',4.8,top);
});

OLD_MAPS.fortress_keep = () => buildConceptBlueprint('fortress_keep',44,32,5,({blocks,rim,deck,slope})=>{
  rim(4,39,4,27,17,26,4,[[5,13],[18,26]]);
  blocks([[5,9,5,9,6],[34,38,5,9,6],[5,9,22,26,6],[34,38,22,26,6],
    [17,26,11,20,5],[19,24,9,10,3],[19,24,21,22,3],[11,14,8,10,.5],[29,32,21,23,.5]]);
  const top=5*CONCEPT_LEVEL;
  deck(11,16,14,17,[[11,11,14,17],[16,16,14,14],[16,16,17,17]],top);
  deck(27,32,14,17,[[32,32,14,17],[27,27,14,14],[27,27,17,17]],top);
  slope(10,10,14,17,'E',5.7,top);slope(33,33,14,17,'W',5.7,top);
},4.1);

OLD_MAPS.space_dock = () => buildConceptBlueprint('space_dock',44,32,4,({blocks,rim,deck,slope})=>{
  rim(3,40,3,28,16,27,3);
  blocks([[6,12,6,10,3],[31,37,21,25,3],[7,13,21,25,2],[30,36,6,10,2],[17,26,12,17,2],
    [18,22,5,8,2],[21,25,22,26,2],[14,16,7,9,.5],[27,29,22,24,.5],[18,21,20,21,.5]]);
  const top=4*CONCEPT_LEVEL,middle=3*CONCEPT_LEVEL;
  deck(10,33,14,16,[[10,10,14,16],[21,21,14,16],[33,33,14,16]],top);
  deck(7,14,11,13,[[7,7,11,13],[14,14,11,11],[14,14,13,13]],middle);
  deck(29,36,17,20,[[29,29,17,17],[29,29,20,20],[36,36,17,20]],middle);
  slope(9,9,14,16,'E',4.8,top);slope(34,34,14,16,'W',4.8,top);
});

// ✨ Finishing the four duel arenas. buildDuelMap lays the arena out in plain boxes (that is what makes a layout a short
// list); this dresses what it laid, from the boxes themselves, so a new layout gets the same finish for free and no
// layout line changes: a cap and a lit band on every high wall, a lit edge on every piece of cover, lit rails along each
// ramp, the border in panels and pilasters, a frame and chevrons on each spawn pad, nested squares at the centre, and a
// skyline beyond the border so the arena stands somewhere. All of it is decoration (no colliders, nothing to shoot or
// stand on), batched into two meshes (one lit, one unlit) so the whole finish costs two draw calls.
const _DUEL_LOOK = {
  //                  lit band            skyline body  horizon        zenith     mote colours                 how the far towers are built
  duel_grid:      { glow: 0x6aa0ff, sky: 0x232b44, hor: 0x1b2440, zen: 0x05070f, motes: [0x6aa0ff, 0xbad4ff], tower: 'pylon' },
  duel_crossroads:{ glow: 0xffb060, sky: 0x3a2c22, hor: 0x2d2018, zen: 0x0a0705, motes: [0xffb060, 0xffe0b0], tower: 'stack' },
  duel_pillars:   { glow: 0x66ffd8, sky: 0x1f3a36, hor: 0x143028, zen: 0x040a09, motes: [0x66ffd8, 0xc8fff0], tower: 'column' },
  duel_platform:  { glow: 0xd08aff, sky: 0x33264d, hor: 0x241a3a, zen: 0x07040d, motes: [0xd08aff, 0xecd0ff], tower: 'ziggurat' },
  duel_alley:     { glow: 0xff5a5a, sky: 0x3a2024, hor: 0x2c161a, zen: 0x0a0405, motes: [0xff5a5a, 0xffc0b8], tower: 'stack' },
  duel_cells:     { glow: 0x9aff5a, sky: 0x24381c, hor: 0x1a2a14, zen: 0x060a04, motes: [0x9aff5a, 0xe0ffc8], tower: 'column' },
  duel_loft:      { glow: 0xff6ad0, sky: 0x40204a, hor: 0x2e1636, zen: 0x0b040d, motes: [0xff6ad0, 0xffc8ee], tower: 'pylon' },
  duel_yard:      { glow: 0xffd84a, sky: 0x3a3418, hor: 0x2c2812, zen: 0x0a0903, motes: [0xffd84a, 0xfff0b0], tower: 'ziggurat' },
};

for (const id of DUEL_MAP_IDS) {
  const L = _DUEL_LOOK[id];
  ATMO_FX['motes_' + id] = Object.assign({}, ATMO_FX.dustgold, { col: L.motes, n: 130, h: 10 });
  _ap(id, { fog: [90, 560], zen: L.zen, fx: ['motes_' + id], gusty: 0.1, snd: {} });
}

// 🧱 The six 10v10 maps, V2 BLUEPRINTS. Written in the sheet's own coordinates: X east, Z south, Y up, one unit one metre, a cuboid [x1..x2, y1..y2, z1..z2] fills every cell in it, and layer y
// spans (y-1) to y metres above the ground (layer 1 sits on the floor). Buildings are hollow shells (walls, a roof, openings cut for doors and windows); nothing is filled solid.
// Differences from the sheet, all so that the engine can play it: the engine's ground is one plane at 0, so the LOWEST walkable level of a map is 0 (on Fracture Canyon that is the cliff top and
// the bridges are ground, on Titan Carrier it is the hangar floor with the flight deck 12 m above it); a ramp can only start on that ground; building floors are flush with the street (no 1 m
// plinth, which bots cannot step onto); upper floors are reached by a real ramp, and the floors above 14 m that the sheet adds (tower tops, keep roof) are left out.
const _sbRects = (rect, holes) => {                         // rect [a1,a2,b1,b2] (inclusive) minus holes -> the pieces left
  let out = [rect];
  for (const h of holes) {
    const next = [];
    for (const r of out) {
      const a1 = Math.max(r[0], h[0]), a2 = Math.min(r[1], h[1]), b1 = Math.max(r[2], h[2]), b2 = Math.min(r[3], h[3]);
      if (a1 > a2 || b1 > b2) { next.push(r); continue; }
      if (r[0] < a1) next.push([r[0], a1 - 1, r[2], r[3]]);
      if (a2 < r[1]) next.push([a2 + 1, r[1], r[2], r[3]]);
      if (r[2] < b1) next.push([a1, a2, r[2], b1 - 1]);
      if (b2 < r[3]) next.push([a1, a2, b2 + 1, r[3]]);
    }
    out = next;
  }
  return out;
};
function buildOldSheet(name, W, D, o, layout) {
  buildBlueprintMap(name, W, D, o, ({ rects, ramp }) => {
    const group = MAP_GROUPS[name], hx = W / 2, hz = D / 2, gx = x => x - hx, gz = z => z - hz;             // sheet X -> game x, sheet Z -> game z
    // the primitives the layouts are written with
    const C = (x1, x2, y1, y2, z1, z2) => addMapBox(name, gx((x1 + x2 + 1) / 2), (y1 - 1 + y2) / 2, gz((z1 + z2 + 1) / 2), x2 - x1 + 1, y2 - y1 + 1, z2 - z1 + 1, 0xffffff);
    const vis = (x1, x2, y0, y1, z1, z2, color = 0xffffff) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x2 - x1 + 1, y1 - y0, z2 - z1 + 1), new THREE.MeshLambertMaterial({ color })); m.position.set(gx((x1 + x2 + 1) / 2), (y0 + y1) / 2, gz((z1 + z2 + 1) / 2)); group.add(m); return m; };   // looks, no collision
    const plane = (x1, x2, z1, z2, y, color, opacity = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1 + 1, z2 - z1 + 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity })); m.position.set(gx((x1 + x2 + 1) / 2), y, gz((z1 + z2 + 1) / 2)); group.add(m); return m; };
    const wallXY = (x1, x2, y1, y2, z1, z2, holes = []) => { for (const r of _sbRects([x1, x2, y1, y2], holes)) C(r[0], r[1], r[2], r[3], z1, z2); };   // a wall running along X: holes are [x1,x2,y1,y2]
    const wallZY = (x1, x2, y1, y2, z1, z2, holes = []) => { for (const r of _sbRects([z1, z2, y1, y2], holes)) C(x1, x2, r[2], r[3], r[0], r[1]); };   // a wall running along Z: holes are [z1,z2,y1,y2]
    const slab = (x1, x2, y, z1, z2, holes = []) => { for (const r of _sbRects([x1, x2, z1, z2], holes)) C(r[0], r[1], y, y, r[2], r[3]); };           // a floor or roof: holes are [x1,x2,z1,z2]
    // a hollow building: four walls of thickness 1, layers y1..y2; openings [side, a, b, ya, yb] (side N S E W; a..b along that wall; ya..yb in layers)
    const shell = (x1, x2, z1, z2, y1, y2, openings = []) => {
      const hs = side => openings.filter(p => p[0] === side).map(p => [p[1], p[2], p[3], p[4]]);
      wallXY(x1, x2, y1, y2, z1, z1, hs('N')); wallXY(x1, x2, y1, y2, z2, z2, hs('S'));
      if (z2 - z1 > 1) { wallZY(x1, x1, y1, y2, z1 + 1, z2 - 1, hs('W')); wallZY(x2, x2, y1, y2, z1 + 1, z2 - 1, hs('E')); }
    };
    const door = (side, a, b, h = 4) => [side, a, b, 1, h];
    layout({ C, vis, plane, wallXY, wallZY, slab, shell, door, ramp, rects, W, D });
    // a wall round the whole map (the void maps keep their drop, the wall only stops the world ending at the sheet's edge)
    if (o.border) { const T = 1.2, H = 12; for (const [x, z, w, d] of [[0, -hz - T / 2, W + 2 * T, T], [0, hz + T / 2, W + 2 * T, T], [-hx - T / 2, 0, T, D], [hx + T / 2, 0, T, D]]) addMapBox(name, x, H / 2 - 1, z, w, H + 1, d, 0xffffff); }
  });
}
OLD_MAPS.iron_harbor = () => buildOldSheet('iron_harbor', 120, 80, {
  rects: [[0, 51, 0, 79], [68, 119, 0, 79], [52, 67, 18, 23], [52, 67, 37, 42], [52, 67, 56, 61]],     // both banks, and the three bridges across the channel (x 52..67)
  killY: -12, border: true, spawnA: [23, 4, 7, 2], spawnB: [96, 76, 7, 2],
}, ({ C, plane, slab, shell, door, ramp }) => {
  plane(52, 67, 0, 79, -3, 0x6fa8dc, 0.65);                                       // the water, 3 m down: nothing to stand on
  const warehouse = (x1, x2, z1, z2, openings) => { shell(x1, x2, z1, z2, 1, 12, openings); slab(x1, x2, 13, z1, z2); };
  warehouse(8, 38, 10, 29, [door('S', 20, 23), door('E', 17, 20)]);               // west A
  warehouse(8, 38, 49, 69, [door('N', 20, 23), door('E', 57, 60)]);               // west B
  warehouse(81, 111, 10, 29, [door('S', 94, 97), door('W', 17, 20)]);             // east A
  warehouse(81, 111, 49, 69, [door('N', 94, 97), door('W', 57, 60)]);             // east B
  ramp(6, 29, 'N', 16, 13, 4);                                                    // up to west A's roof, along its outside wall
  C(40, 48, 1, 3, 35, 44);                                                        // cover by the west dock
  for (const [x1, x2, z1, z2] of [[49, 57, 18, 18], [62, 70, 18, 18], [49, 57, 23, 23], [62, 70, 23, 23]]) C(x1, x2, 1, 1, z1, z2);   // north bridge rails, broken in the middle
  C(49, 70, 1, 1, 56, 56); C(49, 70, 1, 1, 61, 61);                               // the south bridge's low rails (the centre bridge has none)
  for (const [x1, x2, z1, z2] of [[15, 21, 34, 40], [28, 35, 39, 45], [84, 91, 34, 40], [98, 104, 39, 45]]) C(x1, x2, 1, 4, z1, z2);   // containers
  C(43, 47, 1, 2, 9, 14); C(72, 76, 1, 2, 65, 70);
  C(43, 45, 1, 12, 24, 26); C(74, 76, 1, 12, 24, 26); C(43, 76, 13, 13, 24, 26); // the gantry crane: two legs and a beam over the channel
  C(10, 35, 1, 3, 7, 9); C(84, 109, 1, 3, 70, 72);                                // the spawn shields
});

OLD_MAPS.siegebreaker = () => buildOldSheet('siegebreaker', 112, 88, {
  border: true, spawnA: [55, 4, 8, 2], spawnB: [55, 83, 8, 2],
}, ({ C, shell, slab, wallXY, wallZY, door, ramp }) => {
  wallXY(25, 86, 1, 10, 12, 15, [[52, 59, 1, 6]]); wallXY(25, 86, 1, 10, 72, 75, [[52, 59, 1, 6]]);      // north and south walls (gates x 52..59)
  wallZY(15, 18, 1, 10, 22, 65, [[39, 45, 1, 6]]); wallZY(93, 96, 1, 10, 22, 65, [[39, 45, 1, 6]]);        // west and east walls (breaches z 39..45)
  for (let x = 26; x <= 84; x += 4) { C(x, x + 1, 11, 12, 12, 15); C(x, x + 1, 11, 12, 72, 75); }          // battlements
  for (let z = 23; z <= 63; z += 4) { C(15, 18, 11, 12, z, z + 1); C(93, 96, 11, 12, z, z + 1); }
  // a corner tower: a shell with a ground door out and a door into the courtyard, a first floor 8 m up reached by a ramp up the inside wall, a roof
  const tower = (x1, x2, z1, z2, openings, rampX, rampDir, footZ) => {
    shell(x1, x2, z1, z2, 1, 15, openings); slab(x1, x2, 16, z1, z2);
    const inX1 = rampX === 'W' ? x1 + 1 : x2 - 2, run = 9;
    slab(x1 + 1, x2 - 1, 8, z1 + 1, z2 - 1, [[inX1, inX1 + 1, footZ - run, footZ - 1]]);
    ramp(inX1 + 1, footZ, rampDir, run, 8, 2);
  };
  tower(10, 24, 7, 21, [door('E', 17, 19), door('N', 16, 18)], 'W', 'N', 18);
  tower(87, 101, 7, 21, [door('W', 17, 19), door('N', 93, 95)], 'E', 'N', 18);
  tower(10, 24, 66, 80, [door('E', 68, 70), door('S', 16, 18)], 'W', 'N', 77);
  tower(87, 101, 66, 80, [door('W', 68, 70), door('S', 93, 95)], 'E', 'N', 77);
  // the keep: a hollow shell with four doors, an upper floor 9 m up reached by a ramp along its north wall, and a roof
  shell(40, 71, 30, 57, 1, 16, [door('N', 53, 58, 5), door('S', 53, 58, 5), door('W', 42, 45, 5), door('E', 42, 45, 5)]);
  slab(40, 71, 17, 30, 57);
  slab(41, 70, 9, 31, 56, [[44, 55, 31, 33]]);
  ramp(44, 32.5, 'E', 12, 9, 3);
  C(48, 63, 1, 6, 43, 44);                                                        // a screen wall inside, so the north and south doors do not line up end to end
  for (const [x1, x2, z1, z2] of [[28, 38, 27, 30], [73, 83, 57, 60], [28, 38, 57, 60], [73, 83, 27, 30]]) C(x1, x2, 1, 3, z1, z2);   // inner low walls
  C(31, 35, 1, 3, 39, 43); C(77, 81, 1, 3, 44, 48);                               // supply crates
});

OLD_MAPS.dead_city = () => buildOldSheet('dead_city', 128, 96, {
  border: true, spawnA: [16, 3, 10, 2], spawnB: [111, 92, 10, 2],
}, ({ C, shell, slab, door, ramp }) => {
  // [x1, x2, z1, z2, wall top, second-floor height, roof layer]
  const blocks = [[8, 27, 7, 33, 17, 10, 18], [32, 51, 7, 33, 12, 8, 13], [76, 95, 7, 33, 15, 9, 16], [100, 119, 7, 33, 20, 11, 21],
                  [8, 27, 61, 88, 13, 8, 14], [32, 51, 61, 88, 19, 10, 20], [76, 95, 61, 88, 17, 10, 18], [100, 119, 61, 88, 12, 8, 13]];
  for (const [x1, x2, z1, z2, top, f2, roof] of blocks) {
    const west = x1 < 64, north = z1 < 48, xc = (x1 + x2) >> 1, zc = (z1 + z2) >> 1;
    const doors = [west ? door('E', zc - 2, zc + 1) : door('W', zc - 2, zc + 1), north ? door('S', xc - 2, xc + 1) : door('N', xc - 2, xc + 1)];
    const ops = doors.slice();
    for (const yr of [[5, 6], [f2 + 3, f2 + 4]]) for (const side of ['N', 'S', 'E', 'W']) {                  // 2 x 2 windows every six cells
      const [lo, hi] = side === 'N' || side === 'S' ? [x1 + 3, x2 - 3] : [z1 + 3, z2 - 3];
      for (let p = lo; p <= hi; p += 6) {
        if (doors.some(d => d[0] === side && yr[0] <= d[4] && p <= d[2] + 1 && p + 1 >= d[1] - 1)) continue;
        ops.push([side, p, p + 1, yr[0], yr[1]]);
      }
    }
    shell(x1, x2, z1, z2, 1, top, ops); slab(x1, x2, roof, z1, z2);
    // the second floor, and the ramp up to it along the inside wall away from the street door
    const run = Math.ceil(f2 * 1.45), rx = west ? x1 + 1 : x2 - 3, footZ = north ? z2 - 3 : z1 + 4, dir = north ? 'N' : 'S';
    const zA = north ? footZ - run : footZ, zB = north ? footZ - 1 : footZ + run - 1;        // the ramp's rows: the floor starts right where its top ends
    slab(x1 + 1, x2 - 1, f2, z1 + 1, z2 - 1, [[rx, rx + 2, zA, zB]]);
    ramp(rx + 1.5, footZ, dir, run, f2, 3);
  }
  C(48, 54, 1, 2, 45, 48); C(73, 79, 1, 2, 48, 51);                               // barricades in the cross street
  C(60, 66, 1, 3, 32, 37); C(60, 66, 1, 3, 59, 64);                               // wrecked vehicles on the main road
});

// The cliff tops are the engine's ground (0). The canyon between them has NO floor: the only ground there is the three bridges, and the kill plane is 31 m below the cliff tops.
// The sheet's lower ledges and the stairs cut down to them are left out (a ledge nobody could climb back from is a trap).
OLD_MAPS.fracture_canyon = () => buildOldSheet('fracture_canyon', 128, 88, {
  rects: [[0, 43, 0, 87], [84, 127, 0, 87], [44, 83, 13, 19], [44, 83, 39, 47], [44, 83, 68, 74]],
  killY: -31, border: true, spawnA: [13, 43, 7, 7], spawnB: [115, 43, 6, 7],
}, ({ C, vis, wallXY }) => {
  vis(0, 43, -31, -0.05, 0, 87, 0xd4dae2); vis(84, 127, -31, -0.05, 0, 87, 0xd4dae2);        // the cliffs, going down out of sight
  for (const [z1, z2] of [[13, 19], [39, 47], [68, 74]]) vis(44, 83, -1.2, -0.05, z1, z2, 0xc9d1db);       // the bridge decks
  // rails: the north bridge both sides; the centre bridge broken at x 60..66 on its north side; the south bridge only on its north side
  C(44, 83, 1, 2, 13, 13); C(44, 83, 1, 2, 19, 19);
  C(44, 59, 1, 2, 39, 39); C(67, 83, 1, 2, 39, 39); C(44, 83, 1, 2, 47, 47);
  C(44, 83, 1, 2, 68, 68);
  for (const [x1, x2, z1, z2, h] of [[8, 18, 10, 20, 5], [21, 32, 37, 48, 4], [8, 18, 67, 77, 5], [109, 119, 10, 20, 5], [96, 107, 37, 48, 4], [109, 119, 67, 77, 5]]) C(x1, x2, 1, h, z1, z2);   // cliff-top cover
  C(33, 43, 1, 6, 30, 36); C(84, 94, 1, 6, 51, 57);                               // the two sniper overlooks, with their edges exposed
  C(34, 35, 1, 5, 28, 58); C(92, 93, 1, 5, 28, 58);                               // a screen between each spawn and the canyon, so the starts cannot see each other across it
});

// The pit has no floor: it is a drop onto lava, which kills at -5.
OLD_MAPS.megaforge = () => buildOldSheet('megaforge', 112, 96, {
  rects: [[0, 44, 0, 95], [67, 111, 0, 95], [45, 66, 0, 39], [45, 66, 56, 95]],
  killY: -5, border: true, spawnA: [55, 2.5, 6, 1.5], spawnB: [55, 93.5, 6, 1.5],
}, ({ C, plane, wallXY, wallZY, slab, shell, door, ramp }) => {
  plane(45, 66, 40, 55, -4.9, 0xff6a1a);                                          // the lava
  wallXY(8, 103, 1, 13, 7, 10, [[50, 61, 1, 6]]); wallXY(8, 103, 1, 13, 85, 88, [[50, 61, 1, 6]]);     // the factory walls, doors north and south
  wallZY(8, 11, 1, 13, 11, 84, [[43, 49, 1, 6]]); wallZY(100, 103, 1, 13, 11, 84, [[43, 49, 1, 6]]);   // ...and service doors west and east
  const hall = (x1, x2, z1, z2, openings) => {
    shell(x1, x2, z1, z2, 1, 13, openings);
    const sx = x1 + ((x2 - x1) >> 1) - 3, sz = z1 + ((z2 - z1) >> 1) - 3;
    slab(x1, x2, 14, z1, z2, [[sx, sx + 5, sz, sz + 5]]);                            // a roof with a skylight
    C(x1 + 4, x1 + 9, 1, 3, z1 + 5, z1 + 9); C(x2 - 9, x2 - 4, 1, 3, z2 - 9, z2 - 5);   // machines inside
  };
  hall(15, 42, 15, 38, [door('E', 24, 27), door('S', 26, 29)]);
  hall(69, 96, 15, 38, [door('W', 24, 27), door('S', 82, 85)]);
  hall(15, 42, 57, 80, [door('E', 68, 71), door('N', 26, 29)]);
  hall(69, 96, 57, 80, [door('W', 68, 71), door('N', 82, 85)]);
  wallXY(44, 67, 1, 2, 39, 39, [[53, 56, 1, 2]]); wallXY(44, 67, 1, 2, 56, 56, [[53, 56, 1, 2]]);      // the pit's rim, with a gap at each side
  wallZY(44, 44, 1, 2, 39, 56, [[46, 49, 1, 2]]); wallZY(67, 67, 1, 2, 39, 56, [[46, 49, 1, 2]]);
  C(40, 72, 10, 10, 25, 29); C(40, 72, 10, 10, 66, 70); C(51, 55, 10, 10, 29, 66); C(18, 94, 8, 8, 46, 49);   // the catwalks
  for (const [x, z] of [[40, 25], [55, 25], [71, 25], [40, 68], [55, 68], [71, 68]]) C(x, x + 1, 1, 9, z, z + 1);   // their posts
  C(30, 31, 1, 7, 47, 48); C(80, 81, 1, 7, 47, 48);                                // posts under the long catwalk
  C(41, 71, 11, 11, 25, 25); C(41, 71, 11, 11, 29, 29); C(41, 71, 11, 11, 66, 66); C(41, 71, 11, 11, 70, 70);  // rails on the upper catwalks
  ramp(15, 43, 'E', 11, 8, 6); ramp(97, 53, 'W', 11, 8, 6);                        // up to the long catwalk, beside it at its two ends
  for (let i = 0; i < 4; i++) { C(20 + 6 * i, 21 + 6 * i, 1, 3, 44, 45); C(73 + 6 * i, 74 + 6 * i, 1, 3, 51, 52); }   // machine blocks on the conveyor lanes
  C(53, 58, 1, 5, 5, 6); C(53, 58, 1, 5, 89, 90);                                  // blast shields in front of each start, narrower than the door so there is room round them
});

// Nothing outside the hull is floor: step off it and you fall. The engine's ground is the hangar floor; the flight deck is 12 m above it, reached by the two stairwell ramps. Both teams start in
// their own hangar (the sheet puts them on the deck, but the engine spawns everyone at ground level).
OLD_MAPS.titan_carrier = () => buildOldSheet('titan_carrier', 144, 80, {
  rects: [[12, 131, 12, 67], [35, 108, 4, 11], [35, 108, 68, 75]], killY: -16, spawnA: [29, 39, 6, 6], spawnB: [114, 39, 6, 6],
}, ({ C, vis, plane, wallXY, wallZY, slab, shell, door, ramp }) => {
  plane(-30, 173, -30, 110, -7, 0x5b8fc4, 0.8);                                   // the sea
  // the hull: walls round the outline, below the deck
  wallXY(12, 34, 1, 11, 12, 12); wallXY(109, 131, 1, 11, 12, 12); wallXY(12, 34, 1, 11, 67, 67); wallXY(109, 131, 1, 11, 67, 67);
  wallZY(12, 12, 1, 11, 13, 66); wallZY(131, 131, 1, 11, 13, 66);
  wallXY(35, 108, 1, 11, 4, 4); wallZY(35, 35, 1, 11, 5, 11); wallZY(108, 108, 1, 11, 5, 11);                    // the bow
  wallXY(35, 108, 1, 11, 75, 75); wallZY(35, 35, 1, 11, 68, 74); wallZY(108, 108, 1, 11, 68, 74);                // the stern
  vis(12, 131, -7, -0.05, 12, 67, 0x9aa7b8); vis(35, 108, -7, -0.05, 4, 11, 0x9aa7b8); vis(35, 108, -7, -0.05, 68, 75, 0x9aa7b8);   // the hull going down into the sea
  // the flight deck at 12, with the two stairwell openings
  slab(12, 131, 12, 12, 67, [[32, 38, 24, 29], [108, 114, 50, 55]]); slab(35, 108, 12, 4, 11); slab(35, 108, 12, 68, 75);
  C(32, 38, 13, 13, 24, 24); C(32, 38, 13, 13, 29, 29); C(32, 32, 13, 13, 24, 29);                                // rails round the opening, open on the ramp's side
  C(108, 114, 13, 13, 50, 50); C(108, 114, 13, 13, 55, 55); C(114, 114, 13, 13, 50, 55);
  // the hangars, the corridor between them, and the ramps up to the deck
  shell(20, 62, 20, 60, 1, 11, [door('E', 34, 39)]);
  shell(82, 123, 20, 60, 1, 11, [door('W', 42, 47)]);
  wallXY(63, 81, 1, 11, 28, 28); wallXY(63, 81, 1, 11, 51, 51);
  ramp(27, 27, 'E', 12, 12, 6);                                                   // from hangar A up through the west stairwell
  ramp(120, 53, 'W', 12, 12, 6);                                                  // from hangar B up through the east stairwell
  for (const [x1, x2, z1, z2] of [[24, 30, 17, 23], [39, 45, 55, 61], [82, 88, 17, 23], [115, 121, 55, 61]]) C(x1, x2, 13, 15, z1, z2);   // aircraft crates on the deck
  // the island: a hollow tower on the deck with a door on its south face
  shell(61, 86, 8, 27, 13, 33, [['S', 72, 75, 13, 16]]); slab(61, 86, 34, 8, 27);
});

function _duelMix(a, b, t) {
  const ch = (h, s) => (h >> s) & 255;
  return ((Math.round(ch(a, 16) + (ch(b, 16) - ch(a, 16)) * t) << 16) | (Math.round(ch(a, 8) + (ch(b, 8) - ch(a, 8)) * t) << 8) | Math.round(ch(a, 0) + (ch(b, 0) - ch(a, 0)) * t));
}

function _duelFinish(name) {
  const G = MAP_GROUPS[name], o = G && G._duelOpts, L = _DUEL_LOOK[name];
  if (!G || !o || !L || G._duelFinished) return;
  G._duelFinished = true;
  const body = _thBuf(), lit = _thBuf(), rnd = _thRng(name + ':finish');
  const B = (x, y, z, w, h, d, hex) => _thBox(body, _TH_WORLD, x, y, z, w, h, d, hex);
  const Lt = (x, y, z, w, h, d, hex) => _thBox(lit, _TH_WORLD, x, y, z, w, h, d, hex);
  const dim = _duelMix(L.glow, o.wall, 0.55), dark = _duelMix(o.wall, 0x000000, 0.45), faint = _duelMix(L.glow, o.wall, 0.78);
  const DW = G._duelSize.w, DD = G._duelSize.d, SZ = G._duelSize.spawnZ, HX = DW / 2, HZ = DD / 2, T = 1, WH = 10;
  // The border: a dark skirt, pilasters every 12 m with a lit slit between each pair, and two lit lines (one a third of the
  // way up, one along the very top). Along z (the long sides) and along x (the short ends) are the same walls turned.
  const border = (alongZ, sgn) => {
    const len = alongZ ? DD : DW, face = (alongZ ? HX : HZ) * sgn;
    const put = (u, y, su, sy, ss, hex, lighted) => {            // u runs along the wall, the wall's face is `face`
      const f = face - sgn * ss / 2;
      (lighted ? Lt : B)(alongZ ? f : u, y, alongZ ? u : f, alongZ ? ss : su, sy, alongZ ? su : ss, hex);
    };
    put(0, 0.3, len, 0.6, 0.5, dark, false);
    put(0, 3.4, len - 0.4, 0.22, 0.12, L.glow, true);
    put(0, WH - 0.15, len, 0.3, 0.5, dim, true);
    for (let u = -len / 2 + 6; u < len / 2; u += 12) {
      put(u, WH / 2 - 0.1, 1.3, WH - 0.2, 0.5, dark, false);
      if (u + 12 < len / 2) { put(u + 6, 6.6, 0.5, 3.4, 0.14, faint, true); put(u + 6, 1.9, 0.5, 1.8, 0.14, faint, true); }
    }
  };
  border(true, 1); border(true, -1); border(false, 1); border(false, -1);
  // Walls and cover: what buildDuelMap put in the group, read back (the hidden step boxes under a ramp, and the spawn pads,
  // are not tall enough, or not visible, and are left alone).
  for (const m of G.children) {
    const gp = m.isMesh && m.geometry && m.geometry.type === 'BoxGeometry' && m.geometry.parameters;
    if (!gp || !m.visible || gp.height < 0.2 || m.userData.themeDecor) continue;
    const { width: w, height: h, depth: d } = gp, x = m.position.x, z = m.position.z, y = m.position.y, top = y + h / 2, base = y - h / 2;
    const alongX = w >= d, len = alongX ? w : d, thick = alongX ? d : w;
    if (h >= 5 && thick <= 2.4) {                                // a high wall: a cap, a skirt, a lit band near the top, a faint one low down
      B(x, top + 0.15, z, w + 0.3, 0.3, d + 0.3, dim);
      if (base < 0.1) B(x, 0.25, z, w + 0.3, 0.5, d + 0.3, dark);
      for (const [yy, hh, hex] of [[top - 0.8, 0.18, L.glow], [1.2, 0.1, faint]]) for (const sg of [-1, 1]) {
        const o2 = thick / 2 + 0.03;
        if (alongX) Lt(x, yy, z + sg * o2, len - 0.4, hh, 0.06, hex); else Lt(x + sg * o2, yy, z, 0.06, hh, len - 0.4, hex);
      }
    } else {                                                     // cover: the top edge lit, so it reads at a distance
      Lt(x, top + 0.04, z, w + 0.06, 0.08, d + 0.06, base < 0.1 && h < 1.6 ? dim : L.glow);
    }
  }
  // Ramps: a lit rail up each edge, stepped finely enough to read as a slope.
  for (const r of MAP_RAMPS[name] || []) {
    const px = -r.uz, pz = r.ux, STEP = 0.4;
    for (let s = STEP / 2; s < r.run; s += STEP) for (const sg of [-1, 1]) {
      const cx = r.x0 + r.ux * s + px * sg * (r.halfW + 0.05), cz = r.z0 + r.uz * s + pz * sg * (r.halfW + 0.05), cy = s * r.tan + 0.06;
      Lt(cx, cy, cz, Math.abs(r.ux) > 0.5 ? STEP : 0.14, 0.12, Math.abs(r.uz) > 0.5 ? STEP : 0.14, L.glow);
    }
  }
  // Each spawn pad: a lit frame, and chevrons on the floor in front of it pointing the way to the middle.
  for (const [sz, col] of [[SZ, 0x6a9aff], [-SZ, 0xff6a6a]]) {
    const dir = -Math.sign(sz);
    for (const [cx, cz, w, d] of [[0, sz - 2.6, 14.6, 0.3], [0, sz + 2.6, 14.6, 0.3], [-7.15, sz, 0.3, 5.5], [7.15, sz, 0.3, 5.5]]) Lt(cx, 0.03, cz, w, 0.06, d, col);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) {
      const dz = sz + dir * (6 + k * 3.2 + i * 0.6);
      for (const sg of [-1, 1]) Lt(sg * i * 0.6, 0.03, dz, 0.5, 0.06, 0.5, _duelMix(col, 0x000000, 0.45 + 0.17 * k));
    }
  }
  // The centre of the map: two squares inlaid in the floor, with a tick at each corner.
  for (const half of o.centre || [13, 17]) {
    for (const sg of [-1, 1]) { Lt(0, 0.03, sg * half, half * 2 + 0.3, 0.06, 0.3, dim); Lt(sg * half, 0.03, 0, 0.3, 0.06, half * 2, dim); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) Lt(sx * (half + 1.6), 0.03, sz * (half + 1.6), 1.2, 0.06, 1.2, L.glow);
  }
  // The skyline: far enough out that the border hides it from beside the wall and the middle of the map sees it standing
  // above. What it is made of is the map's own (pylons, stacks, columns, stepped pyramids).
  const tower = {
    pylon(x, z, k) {
      const w = 5 + rnd() * 5, h = 55 + rnd() * 80;
      B(x, h / 2, z, w, h, w, L.sky);
      for (let i = 1; i <= 5; i++) Lt(x, h * i / 6, z, w + 0.5, 0.7 + rnd() * 0.5, w + 0.5, i % 2 ? L.glow : dim);
      Lt(x, h + 1.2, z, 1.4, 2.4, 1.4, 0xffffff);
    },
    stack(x, z, k) {
      const w = 9 + rnd() * 5, h = 50 + rnd() * 60;
      B(x, h / 2, z, w, h, w, L.sky); B(x, h + 0.8, z, w + 1.6, 1.6, w + 1.6, dark);
      Lt(x, h - 3, z, w + 0.4, 1.2, w + 0.4, L.glow);
      for (let i = 0; i < 4; i++) Lt(x + (rnd() - 0.5) * w * 0.7, 8 + rnd() * (h - 24), z + (w / 2 + 0.1) * (rnd() < 0.5 ? -1 : 1), 1.6, 0.9, 0.2, dim);
      Lt(x, h + 3, z, 1.6, 2.4, 1.6, 0xff5a3a);
      B(x + w * 1.4, 7, z + w * 0.3, w * 1.6, 14, w * 1.2, _duelMix(L.sky, 0x000000, 0.25));        // a low shed at its foot
    },
    column(x, z, k) {
      const w = 6 + rnd() * 3, h = 60 + rnd() * 70;
      B(x, h / 2, z, w, h, w, L.sky); B(x, 1.5, z, w + 4, 3, w + 4, dark); B(x, h + 1.5, z, w + 5, 3, w + 5, dark);
      Lt(x, h - 0.8, z, w + 5.2, 0.6, w + 5.2, L.glow);
      for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) Lt(x + sx * (w / 2 + 0.05), h / 2 + 4, z + sz * (w / 2 + 0.05), sx ? 0.1 : 0.7, h - 12, sz ? 0.1 : 0.7, faint);
    },
    ziggurat(x, z, k) {
      const w = 22 + rnd() * 14, tiers = 3 + Math.floor(rnd() * 3), th = 14 + rnd() * 8;
      for (let i = 0; i < tiers; i++) {
        const ww = w * (1 - i / (tiers + 0.6)), yy = th * i;
        B(x, yy + th / 2, z, ww, th, ww, i % 2 ? _duelMix(L.sky, 0x000000, 0.2) : L.sky);
        Lt(x, yy + th - 0.25, z, ww + 0.4, 0.5, ww + 0.4, i === tiers - 1 ? L.glow : dim);
      }
      Lt(x, th * tiers + 2, z, 2.4, 4, 2.4, L.glow);
    },
  }[L.tower];
  const ringN = 38;
  for (let i = 0; i < ringN; i++) {
    const a = (i + rnd() * 0.7) / ringN * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // out along the ray from the middle, past the border (the arena is a rectangle, so find where the ray leaves it)
    const edge = Math.min(Math.abs(c) > 1e-6 ? HX / Math.abs(c) : 1e9, Math.abs(s) > 1e-6 ? HZ / Math.abs(s) : 1e9);
    const r = edge + 70 + rnd() * 170;
    tower(c * r, s * r, i);
  }
  _thMesh(G, body, false); _thMesh(G, lit, true);
  // the ground the arena stands on, out to the horizon (the floor texture stops at the border)
  const far = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), new THREE.MeshLambertMaterial({ color: _duelMix(o.wall, 0x000000, 0.55) }));
  far.rotation.x = -Math.PI / 2; far.position.y = -0.08; far.userData.themeDecor = true; G.add(far);
  G._skyColor = L.hor;
}

Object.assign(EGG_LINES, {
  urban: ["dave's pizza -> 2 blocks", 'rent is due', '@arrow'],
  warehouse: ['forklift license: revoked', 'box 7 is empty', '@smile'],
  forest: ['bear was here (very polite)', 'tree 14 = best tree', '@heart'],
  vietnam: ['gone fishing', 'mind the mud', '@tally'],
  volcano: ['too hot for the cat', 'lava is just a floor, hot'],
  cyber: ['0xC0FFEE', 'wake up', '@smile'],
  desert: ['pyramid #3 is hollow', 'the camel had the right idea', '@x'],
  tundra: ["ice fishing champ '19", 'yellow snow: no', '@star'],
  space: ['no sound here. ask me how i know', 'mind the gaps', '@star'],
  airport: ['gate 7 cancelled', 'lost: 1 left shoe', '@arrow'],
  trenches: ['home by christmas', 'mail call: nothing', '@tally'],
  chernobyl: ['day 4017. nobody came', 'green is not a colour', '@tally'],
  refinery: ['valve 9: DO NOT', 'smells like victory', '@x'],
  skydock: ['wind 40 knots. vibes 100', 'parked here 3 days', '@arrow'],
  sewer: ['the turtles say hi', 'watch your step', '@smile'],
  gravity_lab: ['weight: ?', 'up is a suggestion', '@arrow'],
  glassworks: ['handle with care', 'ironically', '@heart'],
  carrier: ['swab the deck (again)', 'fish: yes', '@stick'],
  overgrowth: ['nature wins', 'plant 3 needs water', '@heart'],
  orbital_station: ['oxygen: yes', 'houston: ???', '@star'],
  foundry: ['break room is closed', 'hot', '@x'],
  carnival: ['height requirement: 1 pickle', 'win a goldfish', '@smile'],
  biosphere: ['photosynthesis: ok', 'ferns > you', '@heart'],
  lockdown: ['door 3 is stuck again', 'day 12', '@tally'],
  studio: ['quiet on set', 'take 47', '@star'],
  temple: ['no running. (run)', 'the cat is sacred', '@cat'],
  holiday: ['naughty list: you', 'cookies ->', '@arrow'],
  labyrinth: ['you are here (probably)', 'left? no, the other left', '@arrow'],
  arena: ['ladies and gentlemen: nothing', 'gift shop ->', '@crown'],
  opera: ['intermission', 'bravo (sarcastic)', '@star'],
  doomsday: ['it was fine yesterday', 'bring snacks', '@x'],
  train: ['delayed 40 min', 'mind the gap', '@arrow'],
  dreamscape: ['you left the stove on', 'this is not a dream (it is)', '@star'],
  pearl_harbor: ['shore leave ends 1800', 'port side = the left one', '@arrow'],
  titanic: ['deck chairs: all accounted for', 'orchestra on break', '@star'],
  supermarket: ['aisle 5 is lava', 'out of: eggs', '@arrow'],
  pyongyang: ['photo day', 'smile', '@star'],
  traffic_cone_republic: ['cone count: 4,812', 'the cone knows', '@cone'],
  flying_moai: ['stone: very fine', 'do not stare back', '@cat'],
  big_arena: ['bring a friend', 'seat 12B: view blocked', '@crown'],
  super_arena: ['tier 2 is tier 1 with extras', 'not a drill (a drill)', '@star'],
});

Object.assign(OUTSKIRTS, {
  //            m: metres of ground past the old edge (0: none, just no wall) | kit: what stands in each of the eight
  //            places, clockwise from the north-west | pal: the paint
  urban:        { m: 34, kit: ['frame', 'crane', 'skeleton', 'tower', 'crane', 'spire', 'stack', 'tower'],
                  pal: { main: 0xe0a82a, acc: 0xd8d8d0, conc: 0x8f8f89, dark: 0x3b3f46, rock: 0x6f6a60 } },
  desert:       { m: 34, kit: ['mesa', 'spire', 'mesa', 'stack', 'mesa', 'tower', 'spire', 'frame'],
                  pal: { main: 0x7a5a38, acc: 0xc8a050, conc: 0xb8a27a, dark: 0x4a3826, rock: 0xc2a272 } },
  forest:       { m: 34, kit: ['tower', 'mesa', 'spire', 'tower', 'mesa', 'tower', 'spire', 'tower'],
                  pal: { main: 0x8a6238, acc: 0xa07a48, conc: 0x8a8a80, dark: 0x5a4028, rock: 0x6e6a5c } },
  tundra:       { m: 34, kit: ['mesa', 'spire', 'mesa', 'crane', 'mesa', 'tower', 'spire', 'mesa'],
                  pal: { main: 0xcfd5db, acc: 0xcc4433, conc: 0xaeb8c0, dark: 0x3e4650, rock: 0xdbe6ee } },
  airport:      { m: 34, kit: ['tower', 'crane', 'spire', 'frame', 'stack', 'tower', 'crane', 'skeleton'],
                  pal: { main: 0xe4e4e0, acc: 0xd2452d, conc: 0xa0a09a, dark: 0x44484e, rock: 0x7b7a70 } },
  refinery:     { m: 34, kit: ['spire', 'crane', 'frame', 'stack', 'spire', 'crane', 'skeleton', 'stack'],
                  pal: { main: 0xc7502d, acc: 0xe6d8a8, conc: 0x7d8286, dark: 0x30343a, rock: 0x6a6258 } },
  pearl_harbor: { m: 34, kit: ['crane', 'stack', 'crane', 'spire', 'stack', 'crane', 'tower', 'stack'],
                  pal: { main: 0xcc3b2a, acc: 0xe8e0c8, conc: 0x8d9094, dark: 0x2e353d, rock: 0x6b6f72 } },
  vietnam:      { m: 34, kit: ['tower', 'mesa', 'spire', 'frame', 'tower', 'mesa', 'spire', 'stack'],
                  pal: { main: 0x8c7a44, acc: 0x6a7a3a, conc: 0x7d7a60, dark: 0x4a4026, rock: 0x6a6a52 } },
  volcano:      { m: 34, kit: ['spire', 'mesa', 'mesa', 'spire', 'mesa', 'tower', 'mesa', 'spire'],
                  pal: { main: 0x4a3830, acc: 0xff6a1a, conc: 0x4a3a34, dark: 0x1e1614, rock: 0x3a2c28 } },
  cyber:        { m: 34, kit: ['spire', 'skeleton', 'tower', 'spire', 'skeleton', 'tower', 'spire', 'skeleton'],
                  pal: { main: 0x4a5ca0, acc: 0x00e5ff, conc: 0x39466e, dark: 0x141a30, rock: 0x252d4a } },
  trenches:     { m: 34, kit: ['tower', 'mesa', 'tower', 'mesa', 'spire', 'mesa', 'frame', 'mesa'],
                  pal: { main: 0x6a5a3a, acc: 0x8a7a50, conc: 0x7a7a6a, dark: 0x4a4030, rock: 0x6a5e48 } },
  chernobyl:    { m: 34, kit: ['skeleton', 'tower', 'frame', 'spire', 'skeleton', 'tower', 'frame', 'spire'],
                  pal: { main: 0x8a9482, acc: 0xd0a020, conc: 0x7a8078, dark: 0x3a403a, rock: 0x6a7062 } },
  skydock:      { m: 34, kit: ['crane', 'spire', 'tower', 'spire', 'crane', 'tower', 'spire', 'crane'],
                  pal: { main: 0xe6e6ee, acc: 0x3a8fd0, conc: 0xb0b8c4, dark: 0x3a4452, rock: 0x8a96a4 } },
  glassworks:   { m: 34, kit: ['frame', 'spire', 'stack', 'tower', 'skeleton', 'spire', 'stack', 'tower'],
                  pal: { main: 0xa8d0e0, acc: 0xffffff, conc: 0xc8d8e0, dark: 0x4a6070, rock: 0x90a8b4 } },
  overgrowth:   { m: 34, kit: ['tower', 'mesa', 'spire', 'mesa', 'tower', 'mesa', 'spire', 'mesa'],
                  pal: { main: 0x6a5a38, acc: 0x5a8a3a, conc: 0x7a8a6a, dark: 0x3a4a2a, rock: 0x6a7a58 } },
  foundry:      { m: 34, kit: ['crane', 'frame', 'stack', 'spire', 'crane', 'skeleton', 'stack', 'spire'],
                  pal: { main: 0xb8501c, acc: 0xe8a030, conc: 0x6a6560, dark: 0x2a2826, rock: 0x5a5048 } },
  carnival:     { m: 34, kit: ['tower', 'spire', 'stack', 'tower', 'spire', 'stack', 'tower', 'spire'],
                  pal: { main: 0xe84a8a, acc: 0xf2c93a, conc: 0xf0e0c8, dark: 0x4a2a5a, rock: 0x9a5ab0 } },
  biosphere:    { m: 34, kit: ['spire', 'mesa', 'tower', 'mesa', 'spire', 'mesa', 'tower', 'mesa'],
                  pal: { main: 0xc8e0d0, acc: 0x58c878, conc: 0xb0c8b8, dark: 0x3a5a48, rock: 0x7aa088 } },
  temple:       { m: 34, kit: ['spire', 'mesa', 'spire', 'mesa', 'spire', 'mesa', 'spire', 'mesa'],
                  pal: { main: 0xc8b080, acc: 0xd8a838, conc: 0xb8a070, dark: 0x6a5a38, rock: 0xa8946a } },
  holiday:      { m: 34, kit: ['tower', 'spire', 'stack', 'tower', 'spire', 'stack', 'tower', 'spire'],
                  pal: { main: 0xd83a3a, acc: 0x3a8a4a, conc: 0xe8e8f0, dark: 0x2a5a3a, rock: 0xc8d8e8 } },
  arena:        { m: 34, kit: ['spire', 'stack', 'spire', 'frame', 'spire', 'stack', 'spire', 'frame'],
                  pal: { main: 0xb8c0cc, acc: 0xe8b830, conc: 0x9aa0aa, dark: 0x3a404a, rock: 0x7a808a } },
  doomsday:     { m: 34, kit: ['skeleton', 'mesa', 'spire', 'frame', 'skeleton', 'mesa', 'spire', 'frame'],
                  pal: { main: 0x5a4a3a, acc: 0xc86a28, conc: 0x6a625a, dark: 0x2a2420, rock: 0x5a4e44 } },
  dreamscape:   { m: 34, kit: ['spire', 'spire', 'tower', 'spire', 'spire', 'tower', 'spire', 'spire'],
                  pal: { main: 0xf0c8ff, acc: 0x80e0ff, conc: 0xe0d0f0, dark: 0x7a5aa0, rock: 0xc0a8e0 } },
  pyongyang:    { m: 34, kit: ['skeleton', 'tower', 'spire', 'frame', 'skeleton', 'tower', 'spire', 'stack'],
                  pal: { main: 0xb0b8c4, acc: 0xc83a3a, conc: 0x9aa0a8, dark: 0x3a4048, rock: 0x7a828c } },
  traffic_cone_republic: { m: 34, kit: ['tower', 'stack', 'spire', 'frame', 'tower', 'stack', 'spire', 'frame'],
                  pal: { main: 0xe8782a, acc: 0xf0f0f0, conc: 0xa8a8a0, dark: 0x3a3a3a, rock: 0x8a8a82 } },
  flying_moai:  { m: 34, kit: ['spire', 'mesa', 'spire', 'mesa', 'spire', 'mesa', 'spire', 'mesa'],
                  pal: { main: 0x8a9298, acc: 0x58a8c8, conc: 0x7a828a, dark: 0x3a4248, rock: 0x6a747c } },
  big_arena:    { m: 40, kit: ['spire', 'stack', 'skeleton', 'crane', 'spire', 'stack', 'skeleton', 'crane'],
                  pal: { main: 0xc0c8d4, acc: 0xe8b830, conc: 0x9aa0aa, dark: 0x3a404a, rock: 0x7a808a } },
  super_arena:  { m: 40, kit: ['spire', 'skeleton', 'spire', 'crane', 'spire', 'skeleton', 'spire', 'crane'],
                  pal: { main: 0xb8c4d4, acc: 0xff8a2a, conc: 0x8e96a4, dark: 0x30363f, rock: 0x727a88 } },
  train:        { m: 34, kit: ['crane', 'stack', 'tower', 'frame', 'crane', 'stack', 'spire', 'frame'],
                  pal: { main: 0x8a6a3a, acc: 0xc8a050, conc: 0x8a8a84, dark: 0x3a3a3c, rock: 0x6a6a64 } },
  // a ship has no ground to carry on: the rails go and the edge of the deck is the edge
  carrier:      { m: 0, kit: [], pal: { main: 0x7a828a, acc: 0xd2452d, conc: 0x9aa0a6, dark: 0x3a4048, rock: 0x6a707a } },
});

// A car, a bus: a body, a cabin with dark glass, four wheels, lamps. Nose is +z, origin on the ground, centre of the car.
function _gimVehicle(color, o = {}) {
  const len = o.len || 4.6, wid = o.wid || 2.0, hgt = o.h || 0.85, g = new THREE.Group(), glass = _gimLam(0x1c2630);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(wid, hgt, len), _gimLam(color), 0, 0.35 + hgt / 2, 0);
  if (o.bus) {
    add(new THREE.BoxGeometry(wid + 0.05, 0.9, len - 0.8), glass, 0, 0.35 + hgt + 0.45, 0);
    add(new THREE.BoxGeometry(wid, 0.12, len - 0.2), _gimLam(0xe8e8e0), 0, 0.35 + hgt + 0.95, 0);
  } else {
    add(new THREE.BoxGeometry(wid - 0.15, 0.7, len * 0.5), glass, 0, 0.35 + hgt + 0.35, -len * 0.05);
    add(new THREE.BoxGeometry(wid - 0.4, 0.1, len * 0.42), _gimLam(color), 0, 0.35 + hgt + 0.74, -len * 0.05);
  }
  const wheel = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 10), wm = _gimLam(0x15171a);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = add(wheel, wm, sx * (wid / 2 - 0.02), 0.38, sz * len * 0.32); w.rotation.z = Math.PI / 2; }
  const lamp = _gimBasic(0xfff3b0), tail = _gimBasic(0xff2a1a);
  for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(0.3, 0.18, 0.06), lamp, sx * (wid / 2 - 0.3), 0.55, len / 2 + 0.02); add(new THREE.BoxGeometry(0.3, 0.16, 0.06), tail, sx * (wid / 2 - 0.3), 0.58, -len / 2 - 0.02); }
  return g;
}

// Flames: a few tapering cones that flicker. Returns { group, tick(t) }.
function _gimFlame(r, h, seed = 0) {
  const g = new THREE.Group(), cones = [];
  const cols = [0xff4a12, 0xff8a1e, 0xffd23a];
  for (let i = 0; i < 5; i++) {
    const rr = r * (0.5 + 0.5 * ((i * 37 + seed * 11) % 10) / 10) * (i < 3 ? 1 : 0.55), hh = h * (0.55 + 0.45 * ((i * 53 + seed * 7) % 10) / 10);
    const m = new THREE.Mesh(new THREE.ConeGeometry(rr, hh, 6), _gimBasic(cols[i % 3], 0.85));
    const a = i * 2.4 + seed;
    m.position.set(Math.cos(a) * r * 0.45 * (i > 0), hh / 2, Math.sin(a) * r * 0.45 * (i > 0));
    m.userData = { h0: hh, ph: i * 1.7 + seed };
    g.add(m); cones.push(m);
  }
  return { group: g, tick(t) { for (const c of cones) { const s = 0.8 + 0.35 * Math.abs(Math.sin(t * 9 + c.userData.ph)); c.scale.set(1, s, 1); c.position.y = c.userData.h0 * s / 2; } } };
}

// If the same actor stands in the same hazard every frame, hurt it on a beat instead of every frame.
function _gimBeat(map, key, dt, every) {
  const isMap = map instanceof Map, t = (isMap ? (map.get(key) || 0) : (map[key] || 0)) + dt;
  const fire = t >= every, v = fire ? t % every : t;
  if (isMap) map.set(key, v); else map[key] = v;
  return fire;
}

const _lkMats = new Map();

function _lkL(c) { let m = _lkMats.get(c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, flatShading: true }); _lkMats.set(c, m); } return m; }

const _lkB = (c, o = 1) => _gimBasic(c, o);

// a part: geometry, colour (or a material), position, optional rotation
function _lkPart(g, geo, c, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, typeof c === 'number' ? _lkL(c) : c);
  m.position.set(x, y, z); if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  if (typeof c === 'number') m.userData.mapStatic = true;
  g.add(m); return m;
}

const _lkBox = (g, w, h, d, c, x, y, z, ry = 0) => _lkPart(g, new THREE.BoxGeometry(w, h, d), c, x, y, z, 0, ry, 0);

const _lkCyl = (g, rt, rb, h, c, x, y, z, seg = 10) => _lkPart(g, new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, z);

const _lkCone = (g, r, h, c, x, y, z, seg = 7) => _lkPart(g, new THREE.ConeGeometry(r, h, seg), c, x, y, z);

const _lkSph = (g, r, c, x, y, z, seg = 8) => _lkPart(g, new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2)), c, x, y, z);

function lkLamp(h = 5.2, post = 0x3a3d40, lamp = 0xfff0b0) { const g = new THREE.Group(); _lkBox(g, 0.28, h, 0.28, post, 0, h / 2, 0); _lkBox(g, 1.2, 0.18, 0.18, post, 0.5, h, 0); _lkPart(g, new THREE.BoxGeometry(0.55, 0.16, 0.34), _lkB(lamp), 1.05, h - 0.12, 0); return g; }

function lkTrafficLight(c = 0x2a2d30) { const g = new THREE.Group(); _lkBox(g, 0.24, 4.6, 0.24, c, 0, 2.3, 0); _lkBox(g, 0.5, 1.4, 0.4, 0x1c1e20, 0, 4.5, 0); for (const [i, col] of [[0, 0xff2a1a], [1, 0xffc01a], [2, 0x2aff4a]]) _lkPart(g, new THREE.BoxGeometry(0.3, 0.3, 0.1), _lkB(col, i === 2 ? 0.95 : 0.35), 0, 4.95 - i * 0.45, 0.22); return g; }

function lkHydrant(c = 0xc82a1a) { const g = new THREE.Group(); g.userData.stand = true; _lkCyl(g, 0.22, 0.26, 0.8, c, 0, 0.4, 0, 8); _lkCyl(g, 0.3, 0.3, 0.12, c, 0, 0.85, 0, 8); _lkBox(g, 0.7, 0.18, 0.18, c, 0, 0.55, 0); return g; }

function lkBench(c = 0x7a5a30) { const g = new THREE.Group(); _lkBox(g, 2.0, 0.12, 0.55, c, 0, 0.5, 0); _lkBox(g, 2.0, 0.55, 0.1, c, 0, 0.85, -0.25); for (const sx of [-0.85, 0.85]) _lkBox(g, 0.1, 0.5, 0.5, 0x2a2d30, sx, 0.25, 0); return g; }

function lkBin(c = 0x3a6a3a) { const g = new THREE.Group(); g.userData.stand = true; _lkCyl(g, 0.38, 0.32, 0.95, c, 0, 0.48, 0, 8); _lkCyl(g, 0.4, 0.4, 0.1, 0x2a2d30, 0, 1.0, 0, 8); return g; }

function lkBusStop() { const g = new THREE.Group(); _lkBox(g, 3.6, 0.14, 1.5, 0x2a6a8a, 0, 2.6, 0); for (const sx of [-1.7, 1.7]) _lkBox(g, 0.1, 2.6, 0.1, 0x3a3d40, sx, 1.3, -0.65); _lkPart(g, new THREE.BoxGeometry(3.4, 1.9, 0.06), _lkB(0x9fd8f0, 0.35), 0, 1.5, -0.7); _lkBox(g, 2.2, 0.1, 0.5, 0x7a5a30, 0, 0.5, -0.3); _lkBox(g, 0.5, 2.2, 0.08, 0xd8a020, 2.2, 1.1, 0.2); return g; }

function lkKiosk(c = 0xd8a050, roof = 0xc82a1a) { const g = new THREE.Group(); _lkBox(g, 2.6, 2.3, 2.0, c, 0, 1.15, 0); _lkBox(g, 3.1, 0.2, 2.5, roof, 0, 2.4, 0); _lkPart(g, new THREE.BoxGeometry(1.8, 0.9, 0.06), _lkB(0x20303a), 0, 1.5, 1.02); _lkBox(g, 2.0, 0.1, 0.5, 0x6a4a28, 0, 1.0, 1.2); return g; }

function lkPhone(c = 0xc82a1a) { const g = new THREE.Group(); _lkBox(g, 0.95, 2.4, 0.95, c, 0, 1.2, 0); _lkPart(g, new THREE.BoxGeometry(0.7, 1.3, 0.06), _lkB(0xcfe8f0, 0.5), 0, 1.35, 0.5); _lkBox(g, 1.05, 0.15, 1.05, 0x2a2d30, 0, 2.45, 0); return g; }

function lkBillboard(panel = 0xe8d8a0, frame = 0x3a3d40, w = 7, h = 3.4, hz = 7) { const g = new THREE.Group(); _lkBox(g, 0.4, hz, 0.4, frame, -w * 0.3, hz / 2, 0); _lkBox(g, 0.4, hz, 0.4, frame, w * 0.3, hz / 2, 0); _lkBox(g, w + 0.4, h + 0.4, 0.3, frame, 0, hz + h / 2, 0); _lkPart(g, new THREE.BoxGeometry(w, h, 0.34), _lkL(panel), 0, hz + h / 2, 0); for (let k = 0; k < 3; k++) _lkBox(g, w * 0.7 - k * 1.2, 0.34, 0.38, [0xc82a1a, 0x2a5aa8, 0x2a2d30][k], 0, hz + h * (0.7 - k * 0.3), 0); return g; }

function lkPlanter(leaf = 0x3a7a2a, box = 0x8a8a84) { const g = new THREE.Group(); _lkBox(g, 2.0, 0.7, 2.0, box, 0, 0.35, 0); _lkBox(g, 1.7, 0.1, 1.7, 0x4a3a28, 0, 0.72, 0); _lkCyl(g, 0.12, 0.16, 1.7, 0x5a3a22, 0, 1.5, 0, 6); _lkSph(g, 1.0, leaf, 0, 2.7, 0, 7); return g; }

function lkCrosswalk(len = 8, w = 3.4, c = 0xe8e6d8) { const g = new THREE.Group(), p = []; for (let k = 0; k < Math.floor(len / 0.9); k++) p.push([0.45, 0.02, w, -len / 2 + 0.45 + k * 0.9, 0.05, 0]); _lkFlat(g, p, _lkB(c, 0.9)); return g; }

function lkLine(len, w = 0.2, c = 0xe8e6d8, o = 0.9) { const g = new THREE.Group(); _lkPart(g, new THREE.BoxGeometry(len, 0.02, w), _lkB(c, o), 0, 0.05, 0); return g; }

function lkHazard(len = 8, w = 0.8) { const g = new THREE.Group(), a = [], b = []; const n = Math.floor(len / 0.9); for (let k = 0; k < n; k++) (k % 2 ? b : a).push([0.9, 0.02, w, -len / 2 + 0.45 + k * 0.9, 0.05, 0]); _lkFlat(g, a, _lkB(0xe6b422, 0.95)); _lkFlat(g, b, _lkB(0x1c1c1c, 0.95)); return g; }

function lkForklift(c = 0xe6a31c) { const g = new THREE.Group(); _lkBox(g, 1.5, 0.9, 2.4, c, 0, 0.75, 0); _lkBox(g, 1.3, 1.3, 1.2, 0x2a2d30, 0, 1.7, -0.3); _lkBox(g, 1.5, 0.1, 1.5, c, 0, 2.4, -0.3); for (const sx of [-0.6, 0.6]) { _lkBox(g, 0.08, 2.4, 0.08, 0x3a3d40, sx, 1.3, 1.25); _lkBox(g, 0.12, 0.08, 1.4, 0x6a6e74, sx, 0.2, 1.9); } for (const sx of [-0.7, 0.7]) for (const sz of [-0.8, 0.8]) _lkCyl(g, 0.36, 0.36, 0.3, 0x15171a, sx, 0.36, sz, 8).rotation.z = Math.PI / 2; return g; }

function lkPallets(n = 3, c = 0x9a7a4a, box = 0x7a5a30) { const g = new THREE.Group(); for (let k = 0; k < n; k++) { _lkBox(g, 1.4, 0.16, 1.2, c, (k % 2) * 0.1, 0.1 + k * 0.62, 0); _lkBox(g, 1.2, 0.42, 1.0, box, (k % 2) * 0.1, 0.4 + k * 0.62, 0); } return g; }

function lkDrums(n = 3, cols = [0x2a5aa8, 0xc82a1a, 0x3a8a4a]) { const g = new THREE.Group(); g.userData.stand = true; for (let k = 0; k < n; k++) { const a = k * 2.1, r = k ? 0.7 : 0; _lkCyl(g, 0.34, 0.34, 0.95, cols[k % cols.length], Math.cos(a) * r, 0.48, Math.sin(a) * r, 8); _lkCyl(g, 0.36, 0.36, 0.06, 0x2a2d30, Math.cos(a) * r, 0.96, Math.sin(a) * r, 8); } return g; }

function lkPipeRack(len = 8, h = 3.2, c = 0x6a7078, pipe = 0xc8a02a) { const g = new THREE.Group(); for (const sx of [-len / 2, 0, len / 2]) { _lkBox(g, 0.25, h, 0.25, c, sx, h / 2, -0.6); _lkBox(g, 0.25, h, 0.25, c, sx, h / 2, 0.6); _lkBox(g, 0.25, 0.25, 1.45, c, sx, h, 0); } for (let k = 0; k < 3; k++) _lkPart(g, new THREE.CylinderGeometry(0.2, 0.2, len, 8), k === 1 ? pipe : c, 0, h + 0.3, -0.5 + k * 0.5).rotation.z = Math.PI / 2; return g; }

function lkTank(r = 3, h = 6, c = 0xb8bcc0, band = 0xc82a1a) { const g = new THREE.Group(); _lkCyl(g, r, r, h, c, 0, h / 2, 0, 16); _lkCyl(g, r + 0.05, r + 0.05, 0.5, band, 0, h * 0.6, 0, 16); _lkCyl(g, r * 0.9, r, 0.5, c, 0, h + 0.25, 0, 16); _lkBox(g, 0.5, h + 0.6, 0.15, 0x3a3d40, r + 0.05, (h + 0.6) / 2, 0); return g; }

function lkSphereTank(r = 3.4, c = 0xd8dcdf) { const g = new THREE.Group(); _lkSph(g, r, c, 0, r + 1.6, 0, 14); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78; _lkCyl(g, 0.16, 0.16, r + 1.8, 0x6a7078, Math.cos(a) * r * 0.72, (r + 1.8) / 2, Math.sin(a) * r * 0.72, 6); } _lkBox(g, r * 2.2, 0.15, 0.15, 0x6a7078, 0, r + 1.6, 0); return g; }

function lkGenerator(c = 0x3a8a4a) { const g = new THREE.Group(); _lkBox(g, 2.2, 1.4, 1.1, c, 0, 0.8, 0); _lkBox(g, 0.5, 0.6, 0.5, 0x2a2d30, 0.7, 1.7, 0); _lkBox(g, 2.4, 0.12, 1.3, 0x2a2d30, 0, 0.1, 0); return g; }

function lkMast(h = 12, head = 0xfff6c0) { const g = new THREE.Group(); _lkBox(g, 0.34, h, 0.34, 0x4a4e54, 0, h / 2, 0); for (let k = 0; k < 4; k++) _lkPart(g, new THREE.BoxGeometry(0.6, 0.4, 0.3), _lkB(head), (k % 2 ? 0.55 : -0.55), h - 0.3 - Math.floor(k / 2) * 0.5, 0.25); _lkBox(g, 1.6, 0.12, 0.12, 0x4a4e54, 0, h - 0.1, 0); return g; }

function lkFlare(h = 24) { const g = new THREE.Group(); _lkBox(g, 0.7, h, 0.7, 0x8a8e94, 0, h / 2, 0); for (let y = 4; y < h; y += 4) _lkBox(g, 1.2, 0.12, 0.12, 0x6a6e74, 0, y, 0); return g; }

function lkDumpster(c = 0x2a6a3a) { const g = new THREE.Group(); _lkBox(g, 2.4, 1.3, 1.3, c, 0, 0.8, 0); _lkBox(g, 2.5, 0.12, 1.4, 0x2a2d30, 0, 1.5, 0); for (const sx of [-0.9, 0.9]) _lkCyl(g, 0.16, 0.16, 0.14, 0x15171a, sx, 0.16, 0.5, 6); return g; }

function lkCrateStack(c = 0x8a6a3a, n = 3) { const g = new THREE.Group(); const k = [[0, 0, 0, 1.6], [1.7, 0, 0.2, 1.4], [0.6, 1.6, 0.1, 1.3], [-1.5, 0, 0.3, 1.2]]; for (let i = 0; i < Math.min(n + 1, 4); i++) { const [x, y, z, s] = k[i]; _lkBox(g, s, s, s, i % 2 ? c : (c - 0x101010), x, y + s / 2, z); _lkBox(g, s + 0.04, 0.12, s + 0.04, 0x3a2a18, x, y + s / 2, z); } return g; }

function lkLog(len = 4, r = 0.4, c = 0x6a4a2a) { const g = new THREE.Group(); g.userData.stand = true; _lkPart(g, new THREE.CylinderGeometry(r, r, len, 8), c, 0, r, 0).rotation.z = Math.PI / 2; _lkPart(g, new THREE.CircleGeometry(r * 0.8, 8), _lkB(0xc8a870), len / 2 + 0.01, r, 0).rotation.y = Math.PI / 2; return g; }

function lkLogPile(c = 0x6a4a2a) { const g = new THREE.Group(); for (const [x, y, z] of [[0, 0.4, -0.5], [0, 0.4, 0.5], [0, 1.1, 0]]) { const l = _lkPart(g, new THREE.CylinderGeometry(0.4, 0.4, 3.4, 8), c, x, y, z); l.rotation.x = Math.PI / 2; } return g; }

function lkStump(c = 0x5a3a22) { const g = new THREE.Group(); g.userData.stand = true; _lkCyl(g, 0.55, 0.7, 0.8, c, 0, 0.4, 0, 8); _lkPart(g, new THREE.CircleGeometry(0.55, 8), _lkB(0xc8a870), 0, 0.81, 0).rotation.x = -Math.PI / 2; return g; }

function lkTent(c = 0xc8a050) { const g = new THREE.Group(); _lkPart(g, new THREE.ConeGeometry(1.9, 2.2, 4), c, 0, 1.1, 0).rotation.y = Math.PI / 4; _lkBox(g, 0.7, 1.3, 0.05, 0x1c1c1c, 0, 0.65, 1.31); return g; }

function lkCamp() { const g = new THREE.Group(); const t = lkTent(0x6a8a4a); t.position.set(-2.4, 0, -1); g.add(t); const t2 = lkTent(0xc8a050); t2.position.set(2.4, 0, -1.3); t2.rotation.y = 0.6; g.add(t2); const f = lkFire(); f.position.set(0, 0, 1.2); g.add(f); for (const a of [0.4, 2.2, 4.0]) { const l = lkLog(1.4, 0.25); l.position.set(Math.cos(a) * 1.4, 0, 1.2 + Math.sin(a) * 1.4); l.rotation.y = a + 1.57; g.add(l); } return g; }

function lkFire(r = 0.6) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const a = k * 1.25; _lkPart(g, new THREE.CylinderGeometry(0.1, 0.1, 1.0, 5), 0x4a3018, Math.cos(a) * 0.35, 0.3, Math.sin(a) * 0.35).rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); } _lkPart(g, new THREE.ConeGeometry(r * 0.55, 1.3, 6), _lkB(0xff7a1a, 0.9), 0, 0.8, 0); _lkPart(g, new THREE.ConeGeometry(r * 0.3, 0.9, 5), _lkB(0xffd23a, 0.95), 0, 0.7, 0); return g; }

function lkBoulder(c = 0x7a756a, s = 1.4) { const g = new THREE.Group(); g.userData.stand = true; const m = _lkPart(g, new THREE.IcosahedronGeometry(s, 0), c, 0, s * 0.55, 0); m.scale.set(1, 0.75, 0.9); return g; }

function lkSign(c = 0xd8c8a0, post = 0x5a3a22) { const g = new THREE.Group(); _lkBox(g, 0.14, 2.0, 0.14, post, 0, 1.0, 0); _lkBox(g, 1.3, 0.55, 0.1, c, 0, 1.8, 0); _lkBox(g, 1.0, 0.45, 0.1, c, 0.2, 1.2, 0); return g; }

function lkDeadTree(c = 0x2a2420) { const g = new THREE.Group(); _lkCyl(g, 0.16, 0.3, 4.2, c, 0, 2.1, 0, 5); for (const [y, a, l] of [[2.6, 0.9, 1.6], [3.3, -1.0, 1.3], [1.8, 2.4, 1.2]]) _lkPart(g, new THREE.CylinderGeometry(0.06, 0.1, l, 4), c, Math.cos(a) * l * 0.35, y, Math.sin(a) * l * 0.35).rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); return g; }

function lkPalm(trunk = 0x8a6a3a, leaf = 0x3a8a3a) { const g = new THREE.Group(); for (let k = 0; k < 4; k++) _lkCyl(g, 0.22 - k * 0.02, 0.27 - k * 0.02, 1.4, trunk, k * 0.12, 0.7 + k * 1.35, 0, 6); for (let k = 0; k < 6; k++) { const a = k * 1.047; _lkPart(g, new THREE.BoxGeometry(0.4, 0.06, 2.4), leaf, Math.cos(a) * 1.0 + 0.4, 5.5, Math.sin(a) * 1.0).rotation.set(0, -a + 1.57, 0.35); } return g; }

function lkBamboo(n = 5, c = 0x7aa84a) { const g = new THREE.Group(); for (let k = 0; k < n; k++) { const a = k * 2.4, r = 0.3 + (k % 3) * 0.35, h = 5.5 + (k % 3) * 1.2; _lkCyl(g, 0.09, 0.11, h, c, Math.cos(a) * r, h / 2, Math.sin(a) * r, 5); _lkCyl(g, 0.12, 0.12, 0.08, 0x4a6a2a, Math.cos(a) * r, h * 0.4, Math.sin(a) * r, 5); } return g; }

function lkSnowman() { const g = new THREE.Group(); g.userData.stand = true; _lkSph(g, 0.9, 0xf6f8fa, 0, 0.85, 0, 8); _lkSph(g, 0.65, 0xf6f8fa, 0, 1.95, 0, 8); _lkSph(g, 0.45, 0xf6f8fa, 0, 2.8, 0, 8); _lkCone(g, 0.08, 0.5, 0xe8781a, 0, 2.8, 0.45, 5).rotation.x = Math.PI / 2; _lkBox(g, 0.5, 0.35, 0.5, 0x1c1c20, 0, 3.4, 0); _lkBox(g, 0.7, 0.06, 0.7, 0x1c1c20, 0, 3.25, 0); return g; }

function lkSnowPine(h = 6) { const g = new THREE.Group(); _lkCyl(g, 0.22, 0.3, 1.4, 0x5a3a22, 0, 0.7, 0, 6); for (let k = 0; k < 3; k++) { _lkCone(g, 2.0 - k * 0.5, 2.4, 0x2a5a3a, 0, 2.0 + k * 1.3, 0, 7); _lkCone(g, 1.4 - k * 0.4, 1.0, 0xf6f8fa, 0, 2.7 + k * 1.3, 0, 7); } return g; }

function lkHedgehog(c = 0x5a5f66) { const g = new THREE.Group(); for (const r of [[0.7, 0, 0], [0, 0.7, 0], [0, 0, 0.7]]) _lkBox(g, 1.8, 0.14, 0.14, c, 0, 0.7, 0).rotation.set(r[0], r[1], r[2] + 0.0); _lkBox(g, 0.14, 1.8, 0.14, c, 0, 0.7, 0); return g; }

function lkWire(len = 6, c = 0x6a6e74) { const g = new THREE.Group(); for (let k = 0; k < Math.floor(len / 1.2); k++) { const x = -len / 2 + 0.6 + k * 1.2; _lkBox(g, 0.1, 1.0, 0.1, 0x4a3a28, x, 0.5, 0); _lkPart(g, new THREE.TorusGeometry(0.42, 0.04, 4, 10), c, x + 0.6, 0.6, 0).rotation.y = 0.4; } _lkBox(g, len, 0.04, 0.04, c, 0, 0.9, 0); _lkBox(g, len, 0.04, 0.04, c, 0, 0.45, 0); return g; }

function lkJeep(c = 0x5a6a3a) { const g = new THREE.Group(); _lkBox(g, 1.9, 0.8, 3.6, c, 0, 0.75, 0); _lkBox(g, 1.7, 0.9, 1.4, c, 0, 1.45, -0.4); _lkPart(g, new THREE.BoxGeometry(1.5, 0.6, 0.05), _lkB(0x1c2a30), 0, 1.55, 0.32); for (const sx of [-0.95, 0.95]) for (const sz of [-1.1, 1.1]) _lkCyl(g, 0.45, 0.45, 0.35, 0x15171a, sx, 0.45, sz, 8).rotation.z = Math.PI / 2; _lkBox(g, 0.3, 0.3, 0.3, 0x2a2d30, 0, 1.25, -1.8); return g; }

function lkTruck(c = 0x4a5a3a, bed = 0x6a5a3a) { const g = new THREE.Group(); _lkBox(g, 2.4, 1.6, 1.8, c, 0, 1.4, 2.2); _lkBox(g, 2.5, 0.2, 5.0, 0x2a2d30, 0, 0.7, -0.6); _lkBox(g, 2.4, 1.8, 4.6, bed, 0, 1.8, -0.8); for (const sx of [-1.2, 1.2]) for (const sz of [-2.8, -0.8, 2.2]) _lkCyl(g, 0.55, 0.55, 0.4, 0x15171a, sx, 0.55, sz, 8).rotation.z = Math.PI / 2; return g; }

function lkWreck(c = 0x4a3a30) { const g = _gimVehicle(c, {}); g.traverse(m => { if (m.isMesh) m.userData.mapStatic = true; }); g.rotation.z = 0.12; g.position.y = -0.05; const w = new THREE.Group(); w.add(g); return w; }

function lkJet(c = 0x7a828a) { const g = new THREE.Group(); _lkBox(g, 1.4, 1.1, 9, c, 0, 1.3, 0); _lkCone(g, 0.55, 3, 0x2a2d30, 0, 1.3, 5.9, 6).rotation.x = Math.PI / 2; _lkBox(g, 8.5, 0.16, 2.6, c, 0, 1.2, -0.6); _lkBox(g, 3.2, 0.14, 1.4, c, 0, 1.4, -3.7); for (const sx of [-0.7, 0.7]) _lkBox(g, 0.12, 1.6, 1.6, c, sx, 2.1, -3.7); _lkBox(g, 0.9, 0.5, 2.2, 0x1c2a34, 0, 2.0, 1.6); for (const sx of [-1, 1]) _lkCyl(g, 0.07, 0.07, 0.8, 0x2a2d30, sx * 0.9, 0.4, 1.0, 5); return g; }

function lkHelipad(r = 6, c = 0x3a3d40) { const g = new THREE.Group(); _lkPart(g, new THREE.CircleGeometry(r, 24), _lkL(c), 0, 0.04, 0).rotation.x = -Math.PI / 2; _lkPart(g, new THREE.RingGeometry(r - 0.5, r - 0.2, 28), _lkB(0xe8e6d8), 0, 0.06, 0).rotation.x = -Math.PI / 2; for (const sx of [-1, 1]) _lkPart(g, new THREE.BoxGeometry(0.5, 0.02, r * 0.9), _lkB(0xe8e6d8), sx * r * 0.28, 0.07, 0); _lkPart(g, new THREE.BoxGeometry(r * 0.56, 0.02, 0.5), _lkB(0xe8e6d8), 0, 0.07, 0); return g; }

function lkFlag(c = 0xc82a1a, h = 9) { const g = new THREE.Group(); _lkBox(g, 0.18, h, 0.18, 0xb8bcc0, 0, h / 2, 0); _lkBox(g, 2.4, 1.5, 0.06, c, 1.3, h - 0.9, 0); return g; }

function lkDish(c = 0xd8dcdf) { const g = new THREE.Group(); _lkBox(g, 0.5, 2.4, 0.5, 0x6a6e74, 0, 1.2, 0); const d = _lkPart(g, new THREE.SphereGeometry(2.2, 12, 5, 0, 6.283, 0, 1.0), c, 0, 3.2, 0); d.rotation.x = -0.9; _lkBox(g, 0.1, 1.6, 0.1, 0x6a6e74, 0, 4.3, 0.9); return g; }

function lkConsole(c = 0x2a3a4a, glow = 0x33ddff) { const g = new THREE.Group(); _lkBox(g, 2.0, 1.0, 0.9, c, 0, 0.5, 0); _lkBox(g, 2.0, 0.7, 0.12, c, 0, 1.3, -0.35); _lkPart(g, new THREE.BoxGeometry(1.7, 0.5, 0.06), _lkB(glow, 0.9), 0, 1.32, -0.27); return g; }

function lkPod(c = 0x8aa0b0, glow = 0x66ddff) { const g = new THREE.Group(); _lkBox(g, 1.4, 0.4, 2.8, c, 0, 0.2, 0); _lkPart(g, new THREE.CylinderGeometry(0.62, 0.62, 2.4, 10, 1, true, 0, 3.14), _lkB(glow, 0.4), 0, 0.75, 0).rotation.set(0, 0, 1.571); _lkBox(g, 1.4, 0.2, 2.8, c, 0, 1.45, 0); return g; }

function lkTesla(c = 0x3a4a5a) { const g = new THREE.Group(); _lkCyl(g, 0.9, 1.1, 0.5, c, 0, 0.25, 0, 10); _lkCyl(g, 0.3, 0.5, 3.4, c, 0, 2.2, 0, 8); _lkPart(g, new THREE.TorusGeometry(0.9, 0.18, 6, 14), _lkB(0xb08cff, 0.9), 0, 4.2, 0).rotation.x = Math.PI / 2; _lkSph(g, 0.5, 0xb08cff, 0, 4.2, 0, 8).material = _lkB(0xe0ccff); return g; }

function lkBrazier(flame = true) { const g = new THREE.Group(); _lkCyl(g, 0.12, 0.2, 1.2, 0x3a3228, 0, 0.6, 0, 6); _lkCyl(g, 0.5, 0.3, 0.35, 0x4a4238, 0, 1.35, 0, 8); if (flame) { _lkPart(g, new THREE.ConeGeometry(0.34, 1.0, 6), _lkB(0xff7a1a, 0.9), 0, 1.95, 0); _lkPart(g, new THREE.ConeGeometry(0.18, 0.7, 5), _lkB(0xffd23a, 0.95), 0, 1.85, 0); } return g; }

function lkStatue(c = 0x9a948a, base = 0x6a645a) { const g = new THREE.Group(); _lkBox(g, 1.5, 0.8, 1.5, base, 0, 0.4, 0); _lkBox(g, 0.9, 1.6, 0.6, c, 0, 1.6, 0); _lkBox(g, 0.5, 0.5, 0.5, c, 0, 2.65, 0); _lkBox(g, 0.25, 1.3, 0.25, c, 0.62, 1.7, 0); _lkBox(g, 0.25, 1.1, 0.25, c, -0.62, 1.7, 0); return g; }

function lkBanner(c = 0xa81c1c, h = 5.5) { const g = new THREE.Group(); _lkBox(g, 1.5, 0.12, 0.12, 0x3a3228, 0, h, 0); _lkBox(g, 1.3, h * 0.55, 0.05, c, 0, h - h * 0.28, 0); _lkBox(g, 0.7, 0.4, 0.06, 0xd8b030, 0, h - h * 0.15, 0.04); return g; }

function lkObelisk(c = 0x8a8478) { const g = new THREE.Group(); _lkBox(g, 1.6, 0.6, 1.6, c - 0x101010, 0, 0.3, 0); _lkCyl(g, 0.45, 0.8, 5, c, 0, 3.1, 0, 4).rotation.y = Math.PI / 4; _lkCone(g, 0.45, 0.9, 0xd8b030, 0, 6.05, 0, 4).rotation.y = Math.PI / 4; return g; }

function lkStall(c1 = 0xc82a1a, c2 = 0xf2f0e8) { const g = new THREE.Group(); g.userData.stand = true; _lkBox(g, 3.4, 1.0, 1.6, 0x7a5a30, 0, 0.5, 0); for (const sx of [-1.6, 1.6]) _lkBox(g, 0.12, 2.6, 0.12, 0x5a3a22, sx, 1.3, -0.7); for (let k = 0; k < 6; k++) _lkBox(g, 0.58, 0.1, 2.1, k % 2 ? c2 : c1, -1.45 + k * 0.58, 2.7, -0.1); _lkBox(g, 3.4, 0.9, 0.1, 0x5a3a22, 0, 1.7, -0.75); return g; }

function lkBalloons(n = 5) { const g = new THREE.Group(); _lkBox(g, 0.1, 1.4, 0.1, 0x5a3a22, 0, 0.7, 0); const cols = [0xff3c5c, 0xffd23a, 0x3ca8ff, 0x5aff7a, 0xc86aff]; for (let k = 0; k < n; k++) { const a = k * 1.3; _lkSph(g, 0.5, cols[k % 5], Math.cos(a) * 0.7, 2.6 + (k % 3) * 0.6, Math.sin(a) * 0.7, 7); } return g; }

function lkGoal(c = 0xf0f0f0) { const g = new THREE.Group(); for (const sx of [-3.6, 3.6]) _lkBox(g, 0.2, 2.6, 0.2, c, sx, 1.3, 0); _lkBox(g, 7.4, 0.2, 0.2, c, 0, 2.6, 0); for (let k = -3; k <= 3; k++) _lkPart(g, new THREE.BoxGeometry(0.04, 2.5, 1.8), _lkB(0xffffff, 0.2), k, 1.3, -0.9); return g; }

function lkFloodlight(h = 16) { const g = lkMast(h, 0xfffbe0); return g; }

function lkLightStand(c = 0x2a2d30) { const g = new THREE.Group(); for (const a of [0, 2.1, 4.2]) _lkBox(g, 0.06, 2.8, 0.06, c, Math.cos(a) * 0.5, 1.4, Math.sin(a) * 0.5).rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); _lkBox(g, 0.9, 0.9, 0.5, c, 0, 3.0, 0); _lkPart(g, new THREE.BoxGeometry(0.75, 0.75, 0.06), _lkB(0xfff6d8), 0, 3.0, 0.28); return g; }

function lkChair(c = 0x3a2a20) { const g = new THREE.Group(); _lkBox(g, 0.8, 0.1, 0.8, c, 0, 0.55, 0); _lkBox(g, 0.8, 0.9, 0.08, c, 0, 1.05, -0.4); for (const sx of [-0.35, 0.35]) for (const sz of [-0.35, 0.35]) _lkBox(g, 0.06, 0.55, 0.06, 0x1c1c1c, sx, 0.27, sz); return g; }

function lkGift(c = 0xd82a2a, rib = 0xe8c84a) { const g = new THREE.Group(); g.userData.stand = true; _lkBox(g, 0.9, 0.9, 0.9, c, 0, 0.45, 0); _lkBox(g, 0.96, 0.96, 0.16, rib, 0, 0.45, 0); _lkBox(g, 0.16, 0.96, 0.96, rib, 0, 0.45, 0); return g; }

function lkCandy() { const g = new THREE.Group(); const h = 4.4; for (let k = 0; k < 9; k++) _lkBox(g, 0.28, h / 9, 0.28, k % 2 ? 0xf6f6f6 : 0xd8202a, 0, h / 9 * (k + 0.5), 0); _lkCyl(g, 0.14, 0.14, 0.9, 0xd8202a, 0.4, h + 0.0, 0, 6).rotation.z = 1.4; return g; }

function lkSeats(rows = 3, cols = 6, c = 0x8a1c1c) { const g = new THREE.Group(); for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { _lkBox(g, 0.75, 0.2, 0.7, c, k * 0.85, 0.5 + r * 0.35, -r * 1.0); _lkBox(g, 0.75, 0.7, 0.12, c, k * 0.85, 0.95 + r * 0.35, -r * 1.0 - 0.32); } return g; }

function lkShelf(len = 6, cols = [0xd82a2a, 0x2a8ad8, 0xe8c82a, 0x3aa84a, 0xe8e8e0]) { const g = new THREE.Group(); _lkBox(g, len, 0.1, 0.9, 0x6a6e74, 0, 0.6, 0); _lkBox(g, len, 0.1, 0.9, 0x6a6e74, 0, 1.4, 0); _lkBox(g, len, 0.1, 0.9, 0x6a6e74, 0, 2.2, 0); for (let r = 0; r < 3; r++) for (let k = 0; k < Math.floor(len / 0.5); k++) _lkBox(g, 0.4, 0.5 + (k % 3) * 0.08, 0.5, cols[(k + r * 2) % cols.length], -len / 2 + 0.3 + k * 0.5, 0.9 + r * 0.8, 0); return g; }

function lkSignHang(c = 0xd82a2a, w = 2.2) { const g = new THREE.Group(); _lkBox(g, w, 0.7, 0.1, c, 0, 0, 0); _lkBox(g, 0.05, 0.9, 0.05, 0x3a3d40, -w * 0.4, 0.7, 0); _lkBox(g, 0.05, 0.9, 0.05, 0x3a3d40, w * 0.4, 0.7, 0); return g; }

function lkTorch(c = 0x4a4238) { const g = new THREE.Group(); _lkBox(g, 0.14, 0.9, 0.14, c, 0, 0, 0); _lkPart(g, new THREE.ConeGeometry(0.2, 0.55, 5), _lkB(0xff7a1a, 0.9), 0, 0.65, 0); return g; }

function lkCone(c = 0xe8782a) { const g = new THREE.Group(); _lkBox(g, 0.55, 0.06, 0.55, 0x2a2d30, 0, 0.03, 0); _lkCone(g, 0.22, 0.7, c, 0, 0.4, 0, 8); _lkCyl(g, 0.17, 0.2, 0.12, 0xf4f4f0, 0, 0.4, 0, 8); return g; }

function lkBarricade(c1 = 0xf4f4f0, c2 = 0xe8782a) { const g = new THREE.Group(); _lkBox(g, 2.4, 0.18, 0.12, c2, 0, 0.95, 0); _lkBox(g, 2.4, 0.18, 0.12, c1, 0, 0.7, 0); for (const sx of [-1.0, 1.0]) _lkBox(g, 0.1, 1.1, 0.1, 0x3a3d40, sx, 0.55, 0); return g; }

function lkHuey(c = 0x4a5a3a) { const g = new THREE.Group(); _lkBox(g, 2.2, 1.9, 4.6, c, 0, 1.5, 0); _lkBox(g, 1.5, 1.0, 1.6, c - 0x0a0a0a, 0, 1.6, 2.7); _lkPart(g, new THREE.BoxGeometry(1.7, 0.9, 0.05), _lkB(0x1c2a30), 0, 1.9, 3.5); _lkBox(g, 0.6, 0.6, 5.2, c, 0, 1.9, -4.7); _lkBox(g, 0.15, 1.8, 0.8, c, 0, 2.7, -7.2); for (const sx of [-1.2, 1.2]) _lkBox(g, 0.1, 0.1, 4.4, 0x2a2d30, sx, 0.25, 0.3); _lkBox(g, 0.4, 0.5, 0.4, 0x2a2d30, 0, 2.6, 0); const blade = _lkBox(g, 9.5, 0.06, 0.45, 0x1c1c1c, 0, 2.9, 0); blade.rotation.set(0.0, 0.5, 0.18); _lkBox(g, 0.5, 0.06, 4.0, 0x1c1c1c, 3.2, 2.2, -2).rotation.y = 0.4; g.rotation.z = 0.14; const w = new THREE.Group(); w.add(g); return w; }

function lkSandbags(len = 6, h = 3) { const g = new THREE.Group(); const cols = [0xb8a070, 0xa89060, 0xc0a878]; for (let r = 0; r < h; r++) for (let k = 0; k < Math.floor(len / 0.9); k++) _lkBox(g, 0.85, 0.34, 0.5, cols[(k + r) % 3], -len / 2 + 0.45 + k * 0.9 + (r % 2) * 0.45, 0.2 + r * 0.34, 0, 0); return g; }

function lkNeonBoard(c = 0x33f0ff, w = 5, h = 2.6) { const g = new THREE.Group(); _lkBox(g, 0.25, 5, 0.25, 0x15171a, -w * 0.4, 2.5, 0); _lkBox(g, 0.25, 5, 0.25, 0x15171a, w * 0.4, 2.5, 0); _lkBox(g, w + 0.4, h + 0.4, 0.2, 0x0a0c10, 0, 5 + h / 2, 0); _lkPart(g, new THREE.BoxGeometry(w, h, 0.24), _lkB(c, 0.92), 0, 5 + h / 2, 0); for (let k = 0; k < 3; k++) _lkBox(g, w * (0.8 - k * 0.2), 0.22, 0.28, 0x0a0c10, 0, 5 + h * (0.75 - k * 0.25), 0); return g; }

function lkHover(c = 0xff3cc8, glow = 0x33f0ff) { const g = _gimVehicle(c, { len: 4.4, wid: 1.9, h: 0.7 }); g.traverse(m => { if (m.isMesh) { m.position.y += 0.6; if (m.material && m.material.isMeshLambertMaterial) m.userData.mapStatic = true; } }); const h = new THREE.Group(); h.add(g); _lkPart(h, new THREE.CircleGeometry(1.6, 12), _lkB(glow, 0.35), 0, 0.06, 0).rotation.x = -Math.PI / 2; return h; }

function lkCactus(c = 0x3a7a3a) { const g = new THREE.Group(); _lkCyl(g, 0.3, 0.34, 3.2, c, 0, 1.6, 0, 6); _lkCyl(g, 0.2, 0.22, 1.3, c, 0.7, 1.9, 0, 6); _lkBox(g, 0.75, 0.2, 0.2, c, 0.35, 1.45, 0); _lkCyl(g, 0.18, 0.2, 1.0, c, -0.6, 1.6, 0, 6); _lkBox(g, 0.65, 0.2, 0.2, c, -0.3, 1.2, 0); return g; }

function lkFerris(r = 9, c = 0xd8d8d0) { const g = new THREE.Group(); const hub = r + 1.5; for (const sz of [-0.9, 0.9]) { const ring = _lkPart(g, new THREE.TorusGeometry(r, 0.12, 5, 28), c, 0, hub, sz); } for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; _lkBox(g, r * 2, 0.1, 0.1, c, 0, hub, 0).rotation.z = a; } const cols = [0xd82a2a, 0xe8c82a, 0x2a8ad8, 0x3aa84a]; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; _lkBox(g, 1.2, 1.0, 1.3, cols[k % 4], Math.cos(a) * r, hub + Math.sin(a) * r - 0.5, 0); } for (const sz of [-1.6, 1.6]) { _lkBox(g, 0.4, hub + 0.6, 0.4, 0x6a6e74, 0, (hub + 0.6) / 2, sz).rotation.z = 0; } _lkCyl(g, 0.5, 0.5, 3.4, 0x6a6e74, 0, hub, 0, 8).rotation.x = Math.PI / 2; return g; }

function lkFurnace(glow = 0xff6a1a) { const g = new THREE.Group(); _lkBox(g, 4.2, 4.2, 3.4, 0x3a3228, 0, 2.1, 0); _lkPart(g, new THREE.BoxGeometry(2.0, 1.5, 0.12), _lkB(glow, 0.95), 0, 1.8, 1.72); _lkBox(g, 2.4, 0.4, 0.8, 0x2a2420, 0, 0.9, 2.0); _lkCyl(g, 0.5, 0.7, 3.6, 0x4a4238, 1.4, 6, -0.4, 8); return g; }

function lkIngots(c = 0xb8bcc0) { const g = new THREE.Group(); for (let r = 0; r < 3; r++) for (let k = 0; k < 3 - r; k++) _lkBox(g, 1.0, 0.4, 0.6, r % 2 ? c : c - 0x181818, (k - (2 - r) / 2) * 1.05, 0.2 + r * 0.42, 0); return g; }

function lkChimney(h = 16) { const g = new THREE.Group(); _lkCyl(g, 1.0, 1.7, h, 0x7a5a48, 0, h / 2, 0, 10); for (const y of [h * 0.35, h * 0.7]) _lkCyl(g, 1.45 - y / h * 0.6, 1.45 - y / h * 0.6, 0.35, 0x2a2420, 0, y, 0, 10); return g; }

function lkAnvil() { const g = new THREE.Group(); _lkBox(g, 0.8, 0.8, 0.8, 0x5a3a22, 0, 0.4, 0); _lkBox(g, 0.5, 0.3, 1.6, 0x3a3d40, 0, 0.95, 0); _lkBox(g, 0.4, 0.14, 0.9, 0x3a3d40, 0, 1.17, 0.3); return g; }

function lkCart(c = 0x7a5a30) { const g = new THREE.Group(); _lkBox(g, 2.0, 0.9, 3.0, c, 0, 1.0, 0); for (const sx of [-1.05, 1.05]) _lkCyl(g, 0.6, 0.6, 0.14, 0x4a3018, sx, 0.62, 0, 10).rotation.z = Math.PI / 2; _lkBox(g, 0.12, 0.12, 2.2, 0x4a3018, 0, 0.9, 2.2); for (let k = 0; k < 6; k++) _lkSph(g, 0.4, 0xd8c070, (k % 3 - 1) * 0.6, 1.7, (Math.floor(k / 3) - 0.5) * 1.0, 5); return g; }

function lkCatapult() { const g = new THREE.Group(); _lkBox(g, 2.4, 0.4, 4.0, 0x5a3a22, 0, 0.5, 0); for (const sx of [-1, 1]) _lkBox(g, 0.3, 2.6, 0.3, 0x5a3a22, sx, 1.7, 0.4).rotation.x = 0.0; _lkBox(g, 0.2, 0.2, 4.6, 0x4a3018, 0, 3.0, -0.6).rotation.x = -0.45; _lkBox(g, 1.0, 0.4, 1.0, 0x3a2a18, 0, 4.3, -2.7); for (const sx of [-1.3, 1.3]) _lkCyl(g, 0.5, 0.5, 0.2, 0x3a2a18, sx, 0.5, 0, 8).rotation.z = Math.PI / 2; return g; }

function lkWell(c = 0x8a8478) { const g = new THREE.Group(); _lkCyl(g, 1.1, 1.1, 1.0, c, 0, 0.5, 0, 10); _lkPart(g, new THREE.CircleGeometry(0.85, 10), _lkB(0x0a1a2a), 0, 1.02, 0).rotation.x = -Math.PI / 2; for (const sx of [-1, 1]) _lkBox(g, 0.18, 2.4, 0.18, 0x5a3a22, sx * 1.0, 1.7, 0); _lkBox(g, 2.4, 0.15, 1.4, 0x6a4a28, 0, 3.0, 0); return g; }

function lkLifeboat(c = 0xf2f0e8, trim = 0xd8602a) { const g = new THREE.Group(); _lkBox(g, 2.0, 1.0, 6.4, c, 0, 1.4, 0); _lkBox(g, 2.1, 0.3, 6.6, trim, 0, 1.95, 0); _lkBox(g, 1.6, 0.4, 6.0, 0x5a3a22, 0, 0.7, 0); for (const sz of [-2.2, 2.2]) _lkBox(g, 0.12, 2.0, 0.12, 0x3a3d40, 1.1, 1.5, sz); return g; }

function lkDeckChair(c = 0x8a5a2a) { const g = new THREE.Group(); _lkBox(g, 0.7, 0.08, 1.5, 0xe8e0c8, 0, 0.5, 0.1).rotation.x = 0.0; _lkBox(g, 0.7, 0.9, 0.08, 0xe8e0c8, 0, 0.9, -0.75).rotation.x = -0.4; for (const sx of [-0.35, 0.35]) _lkBox(g, 0.06, 0.6, 1.5, c, sx, 0.3, 0.1); return g; }

function lkMoaiSmall(c = 0x7d756a, s = 1) { const g = new THREE.Group(); _lkBox(g, 1.4 * s, 3.4 * s, 1.2 * s, c, 0, 1.7 * s, 0); _lkBox(g, 1.6 * s, 0.5 * s, 0.5 * s, c - 0x1a1a1a, 0, 2.5 * s, 0.5 * s); _lkBox(g, 0.5 * s, 1.0 * s, 0.4 * s, c, 0, 1.9 * s, 0.7 * s); _lkBox(g, 1.9 * s, 0.5 * s, 1.6 * s, c - 0x101010, 0, 0.25 * s, 0); return g; }

function lkTentMil(c = 0x5a6a3a) { const g = new THREE.Group(); _lkBox(g, 4.2, 2.0, 6.0, c, 0, 1.0, 0); _lkPart(g, new THREE.CylinderGeometry(2.1, 2.1, 6.0, 4, 1, false, 0, 6.283), c + 0x0a0a0a, 0, 2.0, 0).rotation.set(Math.PI / 2, 0, Math.PI / 4); _lkBox(g, 1.3, 1.6, 0.06, 0x1c1c1c, 0, 0.8, 3.02); return g; }

function lkRubble(c = 0x7a7670) { const g = new THREE.Group(); g.userData.stand = true; for (let k = 0; k < 7; k++) { const a = k * 1.4, r = (k % 3) * 0.7, s = 0.5 + (k % 4) * 0.35; _lkBox(g, s, s * 0.8, s * 1.1, c - (k % 2) * 0x101010, Math.cos(a) * r, s * 0.35, Math.sin(a) * r, a); } return g; }

function lkBurnBarrel(flame = true) { const g = new THREE.Group(); _lkCyl(g, 0.38, 0.38, 1.0, 0x4a3a30, 0, 0.5, 0, 8); if (flame) { _lkPart(g, new THREE.ConeGeometry(0.3, 1.0, 6), _lkB(0xff7a1a, 0.9), 0, 1.4, 0); _lkPart(g, new THREE.ConeGeometry(0.16, 0.7, 5), _lkB(0xffd23a, 0.95), 0, 1.3, 0); } return g; }

function lkSolar(c = 0x1c3a6a) { const g = new THREE.Group(); _lkBox(g, 0.3, 2.0, 0.3, 0x8a8e94, 0, 1.0, 0); const p = _lkBox(g, 6.0, 0.12, 3.0, c, 0, 2.3, 0); p.rotation.x = -0.5; for (let k = -2; k <= 2; k++) _lkBox(g, 0.05, 0.14, 3.0, 0xb8bcc0, k * 1.0, 2.31, 0).rotation.x = -0.5; return g; }

function lkSandPile(c = 0xd8c07a, r = 2.2) { const g = new THREE.Group(); _lkCone(g, r, r * 0.8, c, 0, r * 0.4, 0, 9); return g; }

function lkAAGun(c = 0x5a6a3a) { const g = new THREE.Group(); _lkCyl(g, 1.4, 1.6, 0.5, c, 0, 0.25, 0, 10); _lkBox(g, 1.2, 1.0, 1.2, c, 0, 1.0, 0); for (const sx of [-0.35, 0.35]) _lkBox(g, 0.14, 0.14, 3.2, 0x2a2d30, sx, 1.7, 1.2).rotation.x = -0.5; return g; }

function lkWindsock() { const g = new THREE.Group(); _lkBox(g, 0.15, 6, 0.15, 0xb8bcc0, 0, 3, 0); for (let k = 0; k < 4; k++) _lkCyl(g, 0.5 - k * 0.1, 0.6 - k * 0.1, 0.7, k % 2 ? 0xf2f0e8 : 0xe8601a, 0.4 + k * 0.65, 6, 0, 8).rotation.z = Math.PI / 2; return g; }

function lkClockPost() { const g = new THREE.Group(); _lkBox(g, 0.3, 4.2, 0.3, 0x2a2d30, 0, 2.1, 0); _lkCyl(g, 0.8, 0.8, 0.25, 0xf2f0e8, 0, 4.7, 0, 16).rotation.x = Math.PI / 2; _lkBox(g, 0.08, 0.6, 0.1, 0x1c1c1c, 0, 4.9, 0.15); _lkBox(g, 0.5, 0.08, 0.1, 0x1c1c1c, 0.2, 4.7, 0.15); return g; }

function lkDoor(c = 0x8a3a2a, frame = 0xd8c8a0) { const g = new THREE.Group(); _lkBox(g, 2.0, 3.4, 0.25, frame, 0, 1.7, 0); _lkBox(g, 1.6, 3.0, 0.3, c, 0, 1.5, 0); _lkSph(g, 0.1, 0xd8b030, 0.5, 1.5, 0.2, 5); return g; }

function lkChessPawn(c = 0xe8e0d0) { const g = new THREE.Group(); _lkCyl(g, 1.2, 1.4, 0.5, c, 0, 0.25, 0, 10); _lkCyl(g, 0.5, 1.0, 3.0, c, 0, 2.0, 0, 10); _lkCyl(g, 1.0, 0.7, 0.3, c, 0, 3.6, 0, 10); _lkSph(g, 0.9, c, 0, 4.4, 0, 8); return g; }

function lkPopcorn() { const g = new THREE.Group(); _lkBox(g, 1.6, 1.0, 1.2, 0xd82a2a, 0, 0.5, 0); _lkBox(g, 1.5, 0.9, 1.0, 0xf6f6f0, 0, 1.55, 0); for (let k = 0; k < 6; k++) _lkSph(g, 0.22, 0xfff0b0, (k % 3 - 1) * 0.4, 2.1, (Math.floor(k / 3) - 0.5) * 0.4, 5); _lkCyl(g, 0.28, 0.28, 0.3, 0x15171a, 0.9, 0.3, 0.7, 6).rotation.z = Math.PI / 2; return g; }

function lkFlowerBed(cols = [0xff4a6a, 0xffd23a, 0xff8ad8]) { const g = new THREE.Group(); _lkBox(g, 3.2, 0.4, 3.2, 0x6a4a2a, 0, 0.2, 0); for (let k = 0; k < 10; k++) _lkSph(g, 0.2, cols[k % 3], -1.2 + (k % 4) * 0.8, 0.6, -1.0 + Math.floor(k / 4) * 1.0, 5); return g; }

function lkCrater(r = 3) { const g = new THREE.Group(); _lkPart(g, new THREE.CircleGeometry(r, 14), _lkB(0x1c1812, 0.85), 0, 0.045, 0).rotation.x = -Math.PI / 2; _lkPart(g, new THREE.RingGeometry(r, r + 0.5, 14), _lkB(0x3a3228, 0.8), 0, 0.05, 0).rotation.x = -Math.PI / 2; return g; }

function lkSteam(h = 6) { const g = new THREE.Group(); _lkCyl(g, 0.5, 0.7, 0.4, 0x2a2420, 0, 0.2, 0, 8); _lkPart(g, new THREE.CylinderGeometry(0.4, 1.2, h, 8, 1, true), _lkB(0xe8e8e8, 0.22), 0, h / 2 + 0.4, 0); return g; }

function lkPaddy(w = 10, d = 6) { const g = new THREE.Group(); _lkPart(g, new THREE.PlaneGeometry(w, d), _lkB(0x6a9a5a, 0.95), 0, 0.04, 0).rotation.x = -Math.PI / 2; _lkPart(g, new THREE.PlaneGeometry(w - 1.2, d - 1.2), _lkB(0x4a8aa0, 0.55), 0, 0.05, 0).rotation.x = -Math.PI / 2; for (let k = 0; k < 8; k++) _lkBox(g, 0.08, 0.5, 0.08, 0x7aa84a, -w / 2 + 1 + (k * (w - 2) / 7), 0.3, ((k * 7) % 5 - 2) * 0.5); return g; }

function lkLuggage() { const g = new THREE.Group(); _lkBox(g, 2.4, 0.1, 1.2, 0x3a3d40, 0, 0.55, 0); for (const sx of [-0.9, 0.9]) _lkCyl(g, 0.12, 0.12, 0.1, 0x15171a, sx, 0.15, 0.4, 6); for (let k = 0; k < 4; k++) _lkBox(g, 0.6, 0.45, 0.4, [0x2a5aa8, 0xc82a1a, 0x3a3d40, 0x8a5a2a][k], -0.8 + k * 0.55, 0.85, 0); return g; }

function lkFuelTruck(c = 0xe8e8e0) { const g = new THREE.Group(); _lkBox(g, 2.4, 1.8, 1.8, 0x2a6aa8, 0, 1.4, 2.4); _lkPart(g, new THREE.CylinderGeometry(1.2, 1.2, 5.0, 14), c, 0, 2.0, -0.8).rotation.x = Math.PI / 2; _lkBox(g, 2.5, 0.2, 5.4, 0x2a2d30, 0, 0.7, -0.6); _lkBox(g, 2.4, 0.4, 1.0, 0xc82a1a, 0, 2.0, -0.8); for (const sx of [-1.2, 1.2]) for (const sz of [-2.8, -0.8, 2.4]) _lkCyl(g, 0.55, 0.55, 0.4, 0x15171a, sx, 0.55, sz, 8).rotation.z = Math.PI / 2; return g; }

function lkRoadSign(c = 0xf2c81a) { const g = new THREE.Group(); _lkBox(g, 0.1, 2.0, 0.1, 0x6a6e74, 0, 1.0, 0); const d = _lkBox(g, 0.9, 0.9, 0.08, c, 0, 2.1, 0); d.rotation.z = Math.PI / 4; _lkBox(g, 0.4, 0.08, 0.1, 0x1c1c1c, 0, 2.1, 0.05); return g; }

function lkArrowBoard() { const g = new THREE.Group(); _lkBox(g, 0.18, 1.6, 0.18, 0x3a3d40, 0, 0.8, 0); _lkBox(g, 2.6, 1.3, 0.2, 0x1c1c1c, 0, 2.2, 0); for (let k = 0; k < 5; k++) _lkPart(g, new THREE.BoxGeometry(0.28, 0.28, 0.1), _lkB(0xffb21a), -0.8 + k * 0.4, 2.2, 0.14); return g; }

function lkTreeBroad(leaf = 0x3a7a2a, trunk = 0x5a3a22, s = 1) { const g = new THREE.Group(); _lkCyl(g, 0.35 * s, 0.5 * s, 3.4 * s, trunk, 0, 1.7 * s, 0, 7); _lkSph(g, 2.2 * s, leaf, 0, 4.6 * s, 0, 8); _lkSph(g, 1.5 * s, leaf + 0x0a1408, 1.4 * s, 3.9 * s, 0.6 * s, 7); return g; }

function lkVineCurtain(h = 5) { const g = new THREE.Group(); for (let k = 0; k < 7; k++) _lkBox(g, 0.18, h - (k % 3) * 0.9, 0.12, k % 2 ? 0x2f6a1f : 0x3d8a2a, -1.5 + k * 0.5, h / 2 + (k % 3) * 0.45, 0); return g; }

function lkLaundry() { const g = new THREE.Group(); _lkBox(g, 1.4, 0.9, 1.0, 0x6a8aa8, 0, 0.75, 0); _lkBox(g, 1.3, 0.2, 0.9, 0xe8e8e0, 0, 1.3, 0); for (const sx of [-0.6, 0.6]) _lkCyl(g, 0.12, 0.12, 0.1, 0x15171a, sx, 0.15, 0, 6); return g; }

function lkHoop() { const g = new THREE.Group(); _lkBox(g, 0.2, 3.4, 0.2, 0x3a3d40, 0, 1.7, 0); _lkBox(g, 1.6, 1.0, 0.1, 0xf2f0e8, 0, 3.3, 0.3); _lkPart(g, new THREE.TorusGeometry(0.4, 0.04, 5, 12), _lkB(0xe8601a), 0, 3.0, 0.8).rotation.x = Math.PI / 2; return g; }

function lkCamDolly() { const g = new THREE.Group(); _lkBox(g, 1.4, 0.2, 1.4, 0x2a2d30, 0, 0.5, 0); for (const sx of [-0.55, 0.55]) for (const sz of [-0.55, 0.55]) _lkCyl(g, 0.16, 0.16, 0.14, 0x15171a, sx, 0.2, sz, 6); _lkBox(g, 0.18, 1.2, 0.18, 0x6a6e74, 0, 1.2, 0); _lkBox(g, 0.7, 0.55, 1.1, 0x1c1c20, 0, 1.95, 0); _lkPart(g, new THREE.CylinderGeometry(0.2, 0.2, 0.4, 8), _lkB(0x9fd8f0), 0, 1.95, 0.7).rotation.x = Math.PI / 2; return g; }

function lkOnAir() { const g = new THREE.Group(); _lkBox(g, 2.4, 0.9, 0.2, 0x1c1c20, 0, 5.2, 0); _lkPart(g, new THREE.BoxGeometry(2.0, 0.6, 0.24), _lkB(0xff2a1a, 0.95), 0, 5.2, 0); _lkBox(g, 0.12, 5, 0.12, 0x3a3d40, -1, 2.5, 0); _lkBox(g, 0.12, 5, 0.12, 0x3a3d40, 1, 2.5, 0); return g; }

function lkPiano() { const g = new THREE.Group(); _lkBox(g, 1.6, 0.18, 2.4, 0x15171a, 0, 1.0, 0); _lkBox(g, 1.4, 0.8, 1.0, 0x15171a, 0, 0.6, -0.7); for (const [x, z] of [[-0.7, 1.0], [0.7, 1.0], [0, -1.1]]) _lkBox(g, 0.12, 1.0, 0.12, 0x15171a, x, 0.5, z); _lkBox(g, 1.3, 0.04, 0.5, 0xf2f0e8, 0, 1.12, 1.0); return g; }

function lkCurtain(w = 8, h = 6, c = 0x8a1c1c) { const g = new THREE.Group(); for (let k = 0; k < Math.floor(w / 0.7); k++) _lkBox(g, 0.62, h - (k % 2) * 0.2, 0.3, k % 2 ? c : c - 0x180808, -w / 2 + 0.35 + k * 0.7, h / 2, 0); _lkBox(g, w + 0.4, 0.4, 0.5, 0xd8b030, 0, h + 0.1, 0); return g; }

function lkTicketGate() { const g = new THREE.Group(); _lkBox(g, 0.5, 1.2, 1.0, 0x6a7078, 0, 0.6, 0); _lkBox(g, 0.4, 0.15, 0.4, 0x2a2d30, 0, 1.25, 0.2); _lkPart(g, new THREE.BoxGeometry(0.3, 0.14, 0.08), _lkB(0x33ff88), 0, 1.0, 0.52); return g; }

function lkCatenary(h = 7.5) { const g = new THREE.Group(); _lkBox(g, 0.3, h, 0.3, 0x6a6e74, 0, h / 2, 0); _lkBox(g, 4.0, 0.2, 0.2, 0x6a6e74, 0, h, 0); _lkBox(g, 4.0, 0.06, 0.06, 0x2a2d30, 0, h - 0.7, 0); return g; }

// The classic arena had nothing to fight over but the middle. Now there is a seat in it: stand in the gold ring and you
// heal, which is a reason to be there and a reason to be shot. It moves every 40 seconds, so the fight moves with it.
GIM_LABELS.hotseat = 'was caught in the hot seat';

GIM.blank = (X) => {
  const seats = X.spots(4, { r: 3.4, sep: 18, maxR: 36, near: [0, 0] });
  if (seats.length < 2) return;
  X.dbg(seats);
  const PERIOD = 40, R = 4.2;
  const marks = seats.map(s => {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); X.G.add(g);
    const add = (m) => { g.add(m); return m; };
    const disc = add(new THREE.Mesh(new THREE.CircleGeometry(R, 32), _gimBasic(0xffd24a, 0.28))); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.05;
    const ring = add(new THREE.Mesh(new THREE.RingGeometry(R - 0.3, R, 40), _gimBasic(0xffe27a, 0.95))); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07;
    const beam = add(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 9, 10, 1, true), _gimBasic(0xffe27a, 0.35))); beam.position.y = 4.5;
    for (let k = 0; k < 2; k++) {                                     // a plus: the universal "this heals"
      const bar = add(new THREE.Mesh(new THREE.BoxGeometry(k ? 0.45 : 1.6, 0.04, k ? 1.6 : 0.45), _gimBasic(0xffffff, 0.9))); bar.position.y = 0.09;
    }
    return { g, ring, beam, disc };
  });
  let active = 0, last = -1;
  const beat = new Map();
  X.onReset(() => { active = 0; last = -1; });
  X.on((dt, A, t) => {
    active = Math.floor(t / PERIOD) % seats.length;
    if (active !== last) {
      if (last >= 0) X.announce('🪑 HOT SEAT', 'The healing ring moved', '#ffd24a');
      last = active;
      marks.forEach((m, i) => { m.g.visible = true; const on = i === active; m.disc.visible = on; m.beam.visible = on; m.ring.material.opacity = on ? 0.95 : 0.22; });
    }
    const pulse = 0.75 + 0.25 * Math.sin(t * 4);
    marks[active].ring.material.opacity = pulse;
    const s = seats[active];
    for (const a of A) if (X.near(a, s.x, s.z, R, 2.4) && _gimBeat(beat, a.id, dt, 0.25)) a.heal(6);   // 24 hp/s
  });
};

// A warehouse has an overhead crane. This one works: every so often it rolls to a spot on the floor, a red ring marks it,
// and it puts a crate there from 8 metres up. It hurts if you are under it -- and it stays, so the floor you fought over
// a minute ago is not the floor you are fighting over now.
GIM_LABELS.crane = 'was flattened by a crate';

GIM.warehouse = (X) => {
  const b = X.arena(), Y = 9.4, rx = b.halfX - 1.4;
  const spots = X.spots(10, { r: 2.4, sep: 11, edge: 7, h: 2.6 });
  if (spots.length < 3) return;
  X.dbg(spots);
  const steel = _gimLam(0xe2b422), dark = _gimLam(0x8d949c);
  // two rails the length of the building, the bridge across them, the trolley on the bridge, and the hook
  for (const sx of [-1, 1]) X.mesh(new THREE.BoxGeometry(0.6, 0.6, b.halfZ * 2 - 4), dark, sx * rx, Y, 0);
  const bridge = new THREE.Group(); X.G.add(bridge);
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); bridge.add(m); return m; };
  part(new THREE.BoxGeometry(rx * 2, 0.9, 1.3), steel, 0, Y + 0.7, 0);
  part(new THREE.BoxGeometry(rx * 2, 0.25, 0.3), dark, 0, Y + 1.25, 0.55);
  for (const sx of [-1, 1]) part(new THREE.BoxGeometry(1.2, 1.1, 2.6), dark, sx * rx, Y + 0.3, 0);
  const trolley = new THREE.Group(); bridge.add(trolley);
  const tm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 2.0), dark); tm.position.y = Y + 0.1; trolley.add(tm);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), dark); trolley.add(cable);
  const hook = new THREE.Group(); trolley.add(hook);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.7), steel); hook.add(hm);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), _gimLam(0x2a5aa8)); crate.position.y = -1.55; hook.add(crate);
  const cols = [0xb83a2a, 0x2a5aa8, 0xd88a2a, 0x3a8a4a, 0x7a5a30];
  let S = { phase: 'idle', t: 6, target: null, n: 0, last: null };
  const fallen = [];
  const warn = X.ring(0, 0, 2.7, 0xff3322, 0.9, 0.35, 0.08); warn.visible = false;
  // the hook hangs Y - 0.7 up; `drop` lets it down. Cable runs from just under the trolley to the top of the hook.
  const setHook = (drop) => {
    hook.position.y = Y - 0.7 - drop;
    const top = Y - 0.3, len = Math.max(0.1, top - (hook.position.y + 0.25));
    cable.scale.y = len; cable.position.y = top - len / 2;
  };
  const home = () => { bridge.position.z = 0; trolley.position.x = 0; setHook(0); crate.visible = true; hook.visible = true; };
  X.hint('🏗️ CRANE DROP', 'A red ring is where the crane puts the next crate. Do not be under it.', '#ffb347');
  X.onReset(() => { for (const f of fallen) { X.G.remove(f.mesh); X.dropCollider(f.col); } fallen.length = 0; S = { phase: 'idle', t: 6, target: null, n: 0, last: null }; warn.visible = false; home(); });
  home();
  X.on((dt, A, t) => {
    S.t -= dt;
    if (S.phase === 'idle') {
      if (S.t <= 0) {
        // Not random: the crates change the floor everybody fights on, so every copy of the game has to put the same one in
        // the same place. A fixed walk through the spots, stepped on by a prime.
        let tgt = spots[(S.n * 7 + 3) % spots.length];
        if (tgt === S.last) tgt = spots[(S.n * 7 + 4) % spots.length];
        S.target = tgt; S.last = tgt; S.phase = 'travel'; S.t = 2.1; S.from = { z: bridge.position.z, x: trolley.position.x };
        warn.position.set(tgt.x, 0.08, tgt.z); warn.visible = true;
      }
    } else if (S.phase === 'travel') {
      const k = Math.min(1, 1 - S.t / 2.1), e = k * k * (3 - 2 * k);
      bridge.position.z = S.from.z + (S.target.z - S.from.z) * e;
      trolley.position.x = S.from.x + (S.target.x - S.from.x) * e;
      warn.material.opacity = 0.35 + 0.55 * Math.abs(Math.sin(t * 12));
      if (S.t <= 0) { S.phase = 'lower'; S.t = 0.35; }
    } else if (S.phase === 'lower') {
      setHook((1 - S.t / 0.35) * (Y - 3.55));
      if (S.t <= 0) {
        S.phase = 'rise'; S.t = 1.3; warn.visible = false;
        const tx = S.target.x, tz = S.target.z;
        for (const a of A) if (a.y < 3.2 && Math.hypot(a.x - tx, a.z - tz) < 2.9) {
          a.hurt(150, 'crane'); a.lift(7); a.push(a.x - tx || 0.3, a.z - tz || 0.3);
          if (a.me) X.flash('rgba(255,240,200,0.4)', 220);
        }
        X.fx(tx, 0.3, tz, 3.4, 0xd8c8a0); X.sound('explosion', tx, tz, 0.55);
        // leave the crate on the floor as cover; the oldest one goes after three
        const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), _gimLam(cols[S.n++ % cols.length]));
        m.position.set(tx, 1.3, tz); m.rotation.y = (S.n % 5) * 0.17; X.G.add(m);
        const col = X.addCollider(m); fallen.push({ mesh: m, col });
        if (fallen.length > 3) { const o = fallen.shift(); X.G.remove(o.mesh); X.dropCollider(o.col); }
        crate.visible = false;
      }
    } else if (S.phase === 'rise') {
      setHook((S.t / 1.3) * (Y - 3.55));
      if (S.t <= 0) { S.phase = 'idle'; S.t = 8; crate.visible = true; home(); }
    }
  });
};

// A pine forest burns. A fire starts somewhere in the clearings and walks: every few seconds it jumps a few metres on, so
// the cover you were behind is the next thing to burn. Smoke first, then flame -- and it is gone again in half a minute.
GIM_LABELS.wildfire = 'burned in the wildfire';

GIM.forest = (X) => {
  const spots = X.spots(12, { r: 4.5, sep: 10, edge: 10, open: true, h: 3.2 });
  if (spots.length < 4) return;
  const fires = [], scars = [], burnT = new Map();
  X.dbg(spots, () => fires.map(f => ({ x: f.x, z: f.z })));
  let S = { next: 12, hops: 0, front: null, dir: 0 };
  const mkFire = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const fl = [];
    for (let i = 0; i < 4; i++) {
      const f = _gimFlame(1.2, 3.2 + (i % 2), i + x), a = i * 1.57 + 0.5;
      f.group.position.set(Math.cos(a) * 1.8, 0, Math.sin(a) * 1.8); g.add(f.group); fl.push(f);
    }
    const core = _gimFlame(1.7, 4.6, z); g.add(core.group); fl.push(core);
    const smoke = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 2.6, 12, 8, 1, true), _gimBasic(0x3a3633, 0.32)); smoke.position.y = 9; g.add(smoke);
    X.G.add(g);
    const scar = X.disc(x, z, 4.4, 0x15110d, 0.7, 0.045); scars.push({ m: scar, t: 40 });
    const zn = X.zone('avoid', { x, z, r: 4.4 });                      // bots of any skill keep out of it
    fires.push({ g, fl, t: 0, life: 18, x, z, zn });
    X.sound('fire_sizzle', x, z, 0.7);
  };
  X.hint('🔥 WILDFIRE', 'Fires start in the forest and spread. Smoke means move.', '#ff7a2a');
  X.onReset(() => { for (const f of fires) { X.G.remove(f.g); X.removeZone('avoid', f.zn); } fires.length = 0; for (const s of scars) X.G.remove(s.m); scars.length = 0; S = { next: 12, hops: 0, front: null, dir: 0 }; });
  X.on((dt, A, t) => {
    S.next -= dt;
    if (S.next <= 0) {
      if (!S.front) {                                                  // a new fire, somewhere with room
        const s = spots[Math.floor(Math.random() * spots.length)];
        mkFire(s.x, s.z); S.front = { x: s.x, z: s.z }; S.hops = 0; S.dir = Math.random() * 6.28; S.next = 3;
        X.announce('🔥 WILDFIRE', 'A fire has started', '#ff7a2a');
      } else if (S.hops < 5) {                                          // and it walks
        S.hops++; S.dir += (Math.random() - 0.5) * 1.1;
        let nx = S.front.x + Math.cos(S.dir) * 7.5, nz = S.front.z + Math.sin(S.dir) * 7.5;
        if (!X.free(nx, nz, 2.5, { open: true, h: 3 })) {              // blocked by a tree or a wall: take the nearest clearing
          let bd = 1e9; for (const s of spots) { const d = Math.hypot(s.x - nx, s.z - nz); if (d < bd) { bd = d; nx = s.x; nz = s.z; } }
        }
        mkFire(nx, nz); S.front = { x: nx, z: nz }; S.next = S.hops >= 5 ? 16 + Math.random() * 6 : 3;
        if (S.hops >= 5) S.front = null;
      }
    }
    for (let i = fires.length - 1; i >= 0; i--) {
      const f = fires[i]; f.t += dt;
      for (const fl of f.fl) fl.tick(t);
      const k = f.t / f.life, sc = k < 0.1 ? k / 0.1 : (k > 0.8 ? Math.max(0.05, (1 - k) / 0.2) : 1);
      f.g.scale.setScalar(sc);
      if (f.t >= f.life) { X.G.remove(f.g); X.removeZone('avoid', f.zn); fires.splice(i, 1); }
    }
    if (_gimBeat(burnT, 'f', dt, 0.5)) for (const f of fires) {
      if (f.t < 1.0 || f.t > f.life - 1.5) continue;                   // still catching / dying down
      for (const a of A) if (a.y < 3 && Math.hypot(a.x - f.x, a.z - f.z) < 4.3) a.hurt(15, 'wildfire');
    }
    for (let i = scars.length - 1; i >= 0; i--) { const s = scars[i]; s.t -= dt; if (s.t < 8) s.m.material.opacity = Math.max(0, 0.7 * s.t / 8); if (s.t <= 0) { X.G.remove(s.m); scars.splice(i, 1); } }
  });
};

// A jungle you cannot see into is a jungle with traps in it. A few patches of leaf litter are not what they look like:
// step on one and the cover gives way -- stakes, a bad ankle, and a second and a half you spend not going anywhere.
// A few bamboo tips show at the edge for anyone who looks. It re-sets after twenty seconds.
GIM_LABELS.punji = 'was impaled on a punji stake';

GIM.vietnam = (X) => {
  const spots = X.spots(8, { r: 1.7, pairs: true, sep: 11, maxR: 44, edge: 8 });
  if (!spots.length) return;
  X.dbg(spots);
  const pits = spots.map((s, i) => {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); X.G.add(g);
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(1.45, 14), _gimBasic(i % 2 ? 0x4c6a2c : 0x5a5a2a, 1)); leaf.rotation.x = -Math.PI / 2; leaf.position.y = 0.045; g.add(leaf);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.35, 14), _gimBasic(0x120e08, 1)); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.05; hole.visible = false; g.add(hole);
    const tips = [], stakes = [];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26 + i, r = 1.15;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34, 4), _gimBasic(0xc9b86a)); tip.position.set(Math.cos(a) * r, 0.17, Math.sin(a) * r); g.add(tip); tips.push(tip);
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.0, 5), _gimBasic(0xd8c680)); st.position.set(Math.cos(a) * 0.7 * (k % 2 ? 0.6 : 1), 0.5, Math.sin(a) * 0.7 * (k % 2 ? 0.6 : 1)); st.visible = false; g.add(st); stakes.push(st);
    }
    return { x: s.x, z: s.z, leaf, hole, tips, stakes, open: 0 };
  });
  const setOpen = (p, o) => { p.open = o; p.leaf.visible = !o; p.hole.visible = !!o; p.stakes.forEach(s => { s.visible = !!o; }); p.tips.forEach(s => { s.visible = !o; }); };
  X.hint('🪤 PUNJI PITS', 'Some leaf litter is hiding a pit. Bamboo tips give it away.', '#9bd66b');
  X.onReset(() => pits.forEach(p => setOpen(p, 0)));
  X.on((dt, A) => {
    for (const p of pits) {
      if (p.open > 0) { p.open -= dt; if (p.open <= 0) setOpen(p, 0); continue; }
      for (const a of A) {
        if (a.y > 0.7 || Math.hypot(a.x - p.x, a.z - p.z) > 1.25) continue;
        setOpen(p, 12);
        a.hurt(85, 'punji'); a.root(1800);
        if (a.me) X.flash('rgba(200,30,20,0.35)', 260);
        X.sound('melee_blade', p.x, p.z, 0.8); X.fx(p.x, 0.3, p.z, 2.0, 0x8a6a3a);
        break;
      }
    }
  });
};

// The lava pools sit still; the ground between them does not. Six vents bubble for a second and a half -- a ring, steam --
// then throw a column of boiling water twelve metres up. Good for getting onto a ledge. Bad for standing on a vent.
GIM_LABELS.geyser = 'was boiled by a geyser';

GIM.volcano = (X) => {
  if (X.G.userData.authoredVolcano) PVP_VOLCANO.animate(X);
  const spots = X.G.userData.authoredVolcano ? X.G.userData.ventSpots : X.spots(10, { r: 2.2, pairs: true, sep: 14, maxR: 85, edge: 10 });
  if (!spots.length) return;
  X.dbg(spots);
  const vents = spots.map((s, i) => {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); X.G.add(g);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, 0.4, 14), _gimLam(0x1c1512)); rim.position.y = 0.2; g.add(rim);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.5, 16), _gimBasic(0xff6a1a, 0.9)); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.42; g.add(glow);
    const warn = new THREE.Mesh(new THREE.RingGeometry(2.1, 2.55, 28), _gimBasic(0xffcc55, 0.9)); warn.rotation.x = -Math.PI / 2; warn.position.y = 0.45; warn.visible = false; g.add(warn);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.7, 14, 12, 1, true), _gimBasic(0xfff1c8, 0.55)); col.position.y = 7; col.visible = false; g.add(col);
    const steam = []; for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5), _gimBasic(0xe8e8e8, 0.5)); p.visible = false; g.add(p); steam.push(p); }
    return { x: s.x, z: s.z, g, glow, warn, col, steam, phase: 'idle', t: 4 + i * 1.7, hit: new Set() };
  });
  X.hint('🌋 GEYSERS', 'A bubbling ring means the vent is about to blow. Ride it or leave it.', '#ffb347');
  X.onReset(() => vents.forEach((v, i) => { v.phase = 'idle'; v.t = 4 + i * 1.7; v.warn.visible = false; v.col.visible = false; v.steam.forEach(p => { p.visible = false; }); }));
  X.on((dt, A, t) => {
    for (const v of vents) {
      v.t -= dt;
      if (v.phase === 'idle' && v.t <= 0) { v.phase = 'warn'; v.t = X.G.userData.authoredVolcano ? 2.6 : 1.6; v.warn.visible = true; }
      else if (v.phase === 'warn') {
        v.warn.material.opacity = 0.4 + 0.5 * Math.abs(Math.sin(t * 14));
        v.steam.forEach((p, k) => { p.visible = true; const u = ((t * 1.3 + k * 0.27) % 1); p.position.set(Math.cos(k * 1.6) * 0.8, 0.6 + u * 3.2, Math.sin(k * 1.6) * 0.8); p.scale.setScalar(0.5 + u); p.material.opacity = 0.5 * (1 - u); });
        if (v.t <= 0) { v.phase = 'blow'; v.t = 1.15; v.warn.visible = false; v.col.visible = true; v.steam.forEach(p => { p.visible = false; }); v.hit.clear(); X.sound('explosion', v.x, v.z, 0.5); X.fx(v.x, 0.5, v.z, 3.2, 0xfff1c8); }
      } else if (v.phase === 'blow') {
        v.col.material.opacity = 0.55 * Math.min(1, v.t / 0.4 + 0.2);
        for (const a of A) {
          const d = Math.hypot(a.x - v.x, a.z - v.z);
          if (d > 2.6 || a.y > 12) continue;
          if (!v.hit.has(a.id)) { v.hit.add(a.id); a.hurt(65, 'geyser'); if (a.me) X.flash('rgba(255,255,255,0.35)', 200); }
          a.lift(22);
          if (d > 0.01) a.push(((a.x - v.x) / d) * 2.4 * dt, ((a.z - v.z) / d) * 2.4 * dt);
        }
        if (v.t <= 0) { v.phase = 'idle'; v.t = 4 + Math.random() * 3; v.col.visible = false; }
      }
    }
  });
};

// Cyber Alley is supposed to have pads that throw you across it. Six lanes of chevrons: step on one and you are fired
// twenty-four metres toward the middle, over whatever is in the way. Not a jump pad -- you do not steer it, you pick where
// you want to be and you go.
GIM.cyber = (X) => {
  const spots = X.spots(6, { r: 1.9, pairs: true, sep: 13, minR: 14, maxR: 46, edge: 9 });
  if (!spots.length) return;
  X.dbg(spots);
  const colors = [0x33f0ff, 0xff3cc8, 0xb8ff3c];
  const pads = spots.map((s, i) => {
    const L = Math.hypot(s.x, s.z) || 1, ux = -s.x / L, uz = -s.z / L;          // toward the middle
    const c = colors[i % colors.length], yaw = Math.atan2(ux, uz);
    X.disc(s.x, s.z, 1.8, c, 0.35, 0.06); X.ring(s.x, s.z, 1.8, c, 0.95, 0.22, 0.08);
    for (let k = 0; k < 3; k++) {                                              // chevrons point where it throws you
      const px = s.x + ux * (0.5 + k * 0.55), pz = s.z + uz * (0.5 + k * 0.55);
      for (const sd of [-1, 1]) { const m = X.mesh(new THREE.BoxGeometry(0.9, 0.03, 0.14), _gimBasic(0xffffff, 0.95), px - uz * sd * 0.3, 0.1, pz + ux * sd * 0.3); m.rotation.y = yaw + sd * 0.7; }
    }
    const tx = s.x + ux * 24, tz = s.z + uz * 24;
    X.ring(tx, tz, 1.3, c, 0.5, 0.15, 0.06);                                    // where it puts you down
    return { x: s.x, z: s.z, ux, uz, c };
  });
  const cd = new Map();
  X.hint('⚡ NEON LAUNCHERS', 'Step on a chevron pad and it fires you toward the middle.', '#33f0ff');
  X.onReset(() => cd.clear());
  X.on((dt, A) => {
    for (const k of cd.keys()) { const v = cd.get(k) - dt; if (v <= 0) cd.delete(k); else cd.set(k, v); }
    for (const p of pads) for (const a of A) {
      if (a.y > 1.2 || Math.hypot(a.x - p.x, a.z - p.z) > 1.8 || cd.has(a.id)) continue;
      cd.set(a.id, 1.4);
      a.lift(16); X.carry(a, p.ux * 22, p.uz * 22, 1.1);
      if (a.me) X.flash('rgba(60,240,255,0.22)', 220);
      X.sound('air_launch', p.x, p.z, 0.6);
    }
  });
};

// Between the dunes there are pits where the sand is wrong: darker, ringed, slowly turning. Walk in and you drag at about a
// third of your speed -- and if you are still in it after a few seconds the sand takes you. It never hurts to go round.
GIM_LABELS.quicksand = 'was swallowed by quicksand';

GIM.desert = (X) => {
  const spots = X.spots(6, { r: 4.6, pairs: true, sep: 20, maxR: 88, edge: 10 });
  if (!spots.length) return;
  X.dbg(spots);
  const R = 4.2;
  const pits = spots.map((s, i) => {
    X.disc(s.x, s.z, R, 0x86693a, 0.96, 0.05);
    const rings = [];
    for (let k = 0; k < 3; k++) {
      const rr = R - 0.5 - k * 1.15, m = X.ring(s.x, s.z, rr, k % 2 ? 0xc9a96a : 0x5e4825, 0.85, 0.28, 0.065 + k * 0.004);
      rings.push(m);
    }
    // a bleached rib cage and a hat half under: the sand has done this before
    const bone = _gimBasic(0xe8e0c8);
    for (let k = 0; k < 3; k++) { const rib = X.mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), bone, s.x + (k - 1) * 0.5 + 1.2, 0.22, s.z - 0.6); rib.rotation.z = (k - 1) * 0.35; }
    return { x: s.x, z: s.z, rings };
  });
  const sunk = new Map();
  X.hint('🏜️ QUICKSAND', 'The dark ringed patches pull you under. Go round.', '#e0b060');
  X.onReset(() => sunk.clear());
  X.on((dt, A, t) => {
    pits.forEach((p, i) => p.rings.forEach((r, k) => { r.rotation.z = t * (k % 2 ? -0.35 : 0.5); }));
    for (const a of A) {
      let inPit = false;
      if (a.y < 0.9) for (const p of pits) if (Math.hypot(a.x - p.x, a.z - p.z) < R - 0.2) { inPit = true; break; }
      const key = a.id;
      if (inPit) {
        a.slow(0.27);
        const s = (sunk.get(key) || 0) + dt; sunk.set(key, s);
        if (s > 2.5 && _gimBeat(sunk, key + ':b', dt, 0.5)) a.hurt(20, 'quicksand');
      } else if (sunk.has(key)) { const s = sunk.get(key) - dt * 2; if (s <= 0) { sunk.delete(key); sunk.delete(key + ':b'); } else sunk.set(key, s); }
    }
  });
};

// Blue ice sheets on the flat: you can slide across them, and you can stand on them -- for about two and a half seconds.
// Stand on one and it spiders, then it goes, and what is under it is not the ground. It freezes over again after nine.
GIM_LABELS.thinice = 'fell through the ice';

GIM.tundra = (X) => {
  const spots = X.spots(6, { r: 5.4, pairs: true, sep: 22, maxR: 88, edge: 10 });
  if (!spots.length) return;
  X.dbg(spots);
  const R = 5;
  const sheets = spots.map((s, i) => {
    const ice = X.disc(s.x, s.z, R, 0xbfe6ff, 0.78, 0.055);
    const rim = X.ring(s.x, s.z, R, 0xf0fbff, 0.9, 0.3, 0.06);
    const cracks = [];
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + i, len = 2.2 + (k % 3) * 0.8;
      const c = X.mesh(new THREE.BoxGeometry(len, 0.02, 0.07), _gimBasic(0x1c3f66, 0.9), s.x + Math.cos(a) * len / 2, 0.075, s.z + Math.sin(a) * len / 2);
      c.rotation.y = -a; c.visible = false; cracks.push(c);
    }
    const zone = X.zone('iceZones', { x: s.x, z: s.z, r: R });
    return { x: s.x, z: s.z, ice, rim, cracks, zone, state: 'ice', stress: 0, t: 0 };
  });
  const setState = (sh, st) => {
    sh.state = st;
    if (st === 'water') { X.removeZone('iceZones', sh.zone); sh.ice.material.color.setHex(0x16395e); sh.ice.material.opacity = 0.92; sh.rim.visible = false; sh.cracks.forEach(c => { c.visible = false; }); sh.t = 9; }
    else { X.zone('iceZones', sh.zone); sh.ice.material.color.setHex(0xbfe6ff); sh.ice.material.opacity = 0.78; sh.rim.visible = true; sh.stress = 0; }
  };
  X.hint('❄️ THIN ICE', 'The pale sheets crack if you stand on them. Do not stop.', '#9fd8ff');
  X.onReset(() => sheets.forEach(sh => { if (sh.state !== 'ice') setState(sh, 'ice'); sh.stress = 0; sh.cracks.forEach(c => { c.visible = false; }); }));
  X.on((dt, A) => {
    for (const sh of sheets) {
      let n = 0;
      for (const a of A) if (a.y < 0.9 && Math.hypot(a.x - sh.x, a.z - sh.z) < R - 0.3) {
        n++;
        if (sh.state === 'water') { a.slow(0.4); if (_gimBeat(sh, 'w' + a.id, dt, 0.5)) a.hurt(14, 'thinice'); }
      }
      if (sh.state === 'ice') {
        sh.stress = n ? sh.stress + dt : Math.max(0, sh.stress - dt * 0.6);
        const k = sh.stress / 2.5;
        sh.cracks.forEach((c, i) => { c.visible = k > 0.25 + i * 0.1; });
        if (sh.stress >= 2.5) {
          setState(sh, 'water');
          X.fx(sh.x, 0.3, sh.z, R, 0xbfe6ff); X.sound('freeze_shatter', sh.x, sh.z, 0.8);
          for (const a of A) if (a.y < 0.9 && Math.hypot(a.x - sh.x, a.z - sh.z) < R) { a.hurt(45, 'thinice'); if (a.me) X.flash('rgba(120,190,255,0.4)', 260); }
        }
      } else {
        sh.t -= dt;
        if (sh.t <= 0) setState(sh, 'ice');
      }
    }
  });
};

// "Low gravity zones, jump higher" is on the card and was not in the map. Six violet domes on the deck plates: inside one
// you fall at a third of the weight, so a jump is a flight -- over the cover, onto the catwalk, out of a line of fire.
GIM.space = (X) => {
  const spots = X.spots(6, { r: 5.4, pairs: true, sep: 16, edge: 8 });
  if (!spots.length) return;
  X.dbg(spots);
  const R = 8;
  const domes = spots.map((s, i) => {
    X.zone('lowGravZones', { x: s.x, z: s.z, r: R });
    X.disc(s.x, s.z, R, 0x8a3cff, 0.16, 0.05); X.ring(s.x, s.z, R, 0xc08cff, 0.9, 0.28, 0.07);
    const wall = X.mesh(new THREE.CylinderGeometry(R, R, 7.5, 24, 1, true), _gimBasic(0xa05cff, 0.1), s.x, 3.75, s.z);
    const bits = [];
    for (let k = 0; k < 5; k++) {                               // things that have stopped falling
      const m = X.mesh(new THREE.BoxGeometry(0.5 + (k % 2) * 0.3, 0.5, 0.5), _gimLam(k % 2 ? 0x8fa0b8 : 0xc86a3a), s.x, 2, s.z);
      bits.push({ m, a: k * 1.26 + i, r: 1.2 + (k % 3) * 1.3, y: 1.6 + (k % 4) * 1.1, sp: 0.25 + (k % 3) * 0.12 });
    }
    return { s, bits };
  });
  X.hint('🌌 LOW GRAVITY', 'Violet domes: you fall slowly. Jump.', '#c08cff');
  X.on((dt, A, t) => {
    for (const d of domes) for (const b of d.bits) {
      const a = b.a + t * b.sp;
      b.m.position.set(d.s.x + Math.cos(a) * b.r, b.y + Math.sin(t * 0.8 + b.a) * 0.35, d.s.z + Math.sin(a) * b.r);
      b.m.rotation.set(t * 0.4 + b.a, t * 0.3, 0);
    }
  });
};

// The oil slicks were supposed to make you slide. They do -- and they burn. Put a bullet in one (or a flare, or a barrel
// going up next to it) and the whole pool lights, and the fire walks to the next pool if it is close. Fight on the
// slicks and you slide; fight near them and you are one shot from standing in a furnace.
GIM_LABELS.oilfire = 'burned in an oil fire';

GIM.refinery = (X) => {
  const spots = X.spots(7, { r: 4.6, pairs: true, sep: 17, maxR: 88, edge: 10 });
  if (!spots.length) return;
  X.dbg(spots);
  const R = 4.3;
  const pools = spots.map((s, i) => {
    const disc = X.disc(s.x, s.z, R, 0x0a0a0e, 0.93, 0.05);
    const sheen = X.ring(s.x, s.z, R * 0.6, 0x5a7aa8, 0.28, 0.9, 0.055);
    const zone = X.zone('oilZones', { x: s.x, z: s.z, r: R });
    return { x: s.x, z: s.z, disc, sheen, zone, state: 'oil', t: 0, flames: null, fuse: 0 };
  });
  const ignite = (p) => {
    if (p.state !== 'oil') return;
    p.state = 'burn'; p.t = 18;
    X.removeZone('oilZones', p.zone);
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z);
    const fl = [];
    for (let k = 0; k < 7; k++) { const f = _gimFlame(1.1, 2.6 + (k % 3) * 0.6, k + p.x); const a = k * 0.9, r = k ? R * 0.62 : 0; f.group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(f.group); fl.push(f); }
    X.G.add(g); p.flames = { g, fl };
    p.zn = X.zone('avoid', { x: p.x, z: p.z, r: R });
    p.disc.material.color.setHex(0x2a1006);
    X.sound('fire_sizzle', p.x, p.z, 0.8);
  };
  const out = (p) => {
    p.state = 'dry'; p.t = 22; X.G.remove(p.flames.g); p.flames = null; X.removeZone('avoid', p.zn);
    p.disc.material.color.setHex(0x1a0f08); p.disc.material.opacity = 0.7;
  };
  X.dbg(spots, null, () => { const p = pools[0]; localBullets.push({ mesh: { position: { x: p.x, y: 1, z: p.z } }, weaponId: 'x' }); setTimeout && 0; });
  X.hint('🛢️ OIL FIRE', 'Oil slicks make you slide. Shoot one and it burns.', '#ff8a2a');
  X.onReset(() => pools.forEach(p => {
    if (p.flames) { X.G.remove(p.flames.g); X.removeZone('avoid', p.zn); p.flames = null; }
    if (p.state !== 'oil') X.zone('oilZones', p.zone);
    p.state = 'oil'; p.fuse = 0; p.disc.material.color.setHex(0x0a0a0e); p.disc.material.opacity = 0.93;
  }));
  X.on((dt, A, t) => {
    // what lights them: a bullet in the pool, a burn zone (thermite, flare, molotov) on it, or a fire beside it
    for (const p of pools) if (p.state === 'oil') {
      for (const b of localBullets) {
        const q = b.mesh.position;
        if (q.y < 1.8 && Math.hypot(q.x - p.x, q.z - p.z) < R) { ignite(p); break; }
      }
      if (p.state === 'oil') for (const z of burnZones) if (Math.hypot(z.x - p.x, z.z - p.z) < R + z.radius) { ignite(p); break; }
    }
    for (const p of pools) {
      if (p.state === 'burn') {
        p.t -= dt;
        for (const f of p.flames.fl) f.tick(t);
        for (const q of pools) if (q.state === 'oil' && Math.hypot(q.x - p.x, q.z - p.z) < R * 2 + 3.5) { q.fuse += dt; if (q.fuse > .8) ignite(q); }
        if (_gimBeat(p, 'dmg', dt, 0.5)) for (const a of A) if (a.y < 3 && Math.hypot(a.x - p.x, a.z - p.z) < R) a.hurt(20, 'oilfire');
        if (p.t <= 0) out(p);
      } else if (p.state === 'dry') {
        p.t -= dt;
        if (p.t <= 0) { p.state = 'oil'; p.fuse = 0; p.disc.material.color.setHex(0x0a0a0e); p.disc.material.opacity = 0.93; X.zone('oilZones', p.zone); }
      }
    }
  });
};

GIM.skydock = (X) => {
  let site = X.spots(1, { r: 7, near: [0, 0], edge: 14, open: true, h: 3, sep: 1 })[0] || X.spots(1, { r: 5, near: [0, 0], edge: 14, open: true, sep: 1 })[0];
  if (!site) return;
  const pads = X.spots(6, { r: 2.2, pairs: true, sep: 18, maxR: 80, edge: 10, avoid: [[site.x, site.z]] });
  X.dbg([{ x: site.x + 3, z: site.z }].concat(pads));
  const BLAST = 9;
  pads.forEach(p => {
    X.zone('jumpPads', { x: p.x, z: p.z, r: 2.0, vel: 17 });
    X.disc(p.x, p.z, 2.0, 0xffd23a, 0.45, 0.06); X.ring(p.x, p.z, 2.0, 0xffffff, 0.95, 0.22, 0.08);
    for (let k = 0; k < 3; k++) X.mesh(new THREE.BoxGeometry(0.9, 0.04, 0.16), _gimBasic(0xffffff, 0.9), p.x, 0.1 + k * 0.0, p.z).rotation.y = 0.78 * (k ? (k === 1 ? 1 : -1) : 0);
  });
  // the pad, the ring, the rocket and its tower
  X.disc(site.x, site.z, BLAST - 1, 0x2a2c30, 0.95, 0.045);
  const warn = X.ring(site.x, site.z, BLAST - 0.5, 0xff2a1a, 0.9, 0.5, 0.07);
  for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; X.mesh(new THREE.BoxGeometry(1.4, 0.03, 0.4), _gimBasic(k % 2 ? 0xffd23a : 0x222222, 0.95), site.x + Math.cos(a) * (BLAST - 3), 0.07, site.z + Math.sin(a) * (BLAST - 3)).rotation.y = -a + 1.57; }
  const rocket = new THREE.Group(); rocket.position.set(site.x, 0, site.z); X.G.add(rocket);
  const rp = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); rocket.add(m); return m; };
  rp(new THREE.CylinderGeometry(1.1, 1.3, 16, 12), _gimLam(0xeceeee), 0, 9, 0);
  rp(new THREE.ConeGeometry(1.1, 3.4, 12), _gimLam(0xc82a1a), 0, 18.7, 0);
  rp(new THREE.CylinderGeometry(1.12, 1.12, 1.4, 12), _gimLam(0x1c1c20), 0, 12, 0);
  for (let k = 0; k < 4; k++) { const a = k * 1.571; const f = rp(new THREE.BoxGeometry(0.2, 3.4, 1.8), _gimLam(0xc82a1a), Math.cos(a) * 1.6, 2.6, Math.sin(a) * 1.6); f.rotation.y = -a; }
  const tower = new THREE.Group(); tower.position.set(site.x + 3.2, 0, site.z); X.G.add(tower);
  for (const z of [-0.6, 0.6]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 17, 0.3), _gimLam(0xb8bcc2)); m.position.set(0, 8.5, z); tower.add(m); }
  for (let y = 2; y < 17; y += 3) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 1.4), _gimLam(0xb8bcc2)); m.position.set(0, y, 0); tower.add(m); }
  const flame = _gimFlame(2.2, 9, 3); flame.group.position.y = 0; flame.group.visible = false; X.G.add(flame.group); flame.group.position.set(site.x, 0, site.z);
  let S = { phase: 'idle', t: 26, up: 0, last: -1 };
  const reset = () => { S = { phase: 'idle', t: 26, up: 0, last: -1 }; rocket.visible = true; rocket.position.y = 0; rocket.scale.setScalar(1); flame.group.visible = false; warn.visible = false; };
  X.hint('🚀 LAUNCH COUNTDOWN', 'When the siren goes the pad is a furnace. Use the pads to get up.', '#ff6a3a');
  X.onReset(reset); reset();
  X.on((dt, A, t) => {
    S.t -= dt;
    if (S.phase === 'idle') {
      warn.visible = false;
      if (S.t <= 0) { S.phase = 'count'; S.t = 8; S.last = 9; X.announce('🚀 LAUNCH IN 8', 'Get off the pad', '#ff6a3a'); }
    } else if (S.phase === 'count') {
      warn.visible = true; warn.material.opacity = 0.35 + 0.55 * Math.abs(Math.sin(t * (4 + (8 - S.t) * 2)));
      rocket.position.x = site.x + Math.sin(t * 60) * 0.03 * (8 - S.t) / 8;
      const n = Math.ceil(S.t);
      if (n !== S.last && n <= 5 && n > 0) { S.last = n; X.announce('T-' + n, '', '#ff3a2a'); X.sound('radar_ping', site.x, site.z, 0.8); }
      if (S.t <= 0) { S.phase = 'burn'; S.t = 3.4; flame.group.visible = true; X.fx(site.x, 0.5, site.z, BLAST, 0xffa030); X.sound('explosion', site.x, site.z, 1.0); X.flash('rgba(255,200,120,0.25)', 200); }
    } else if (S.phase === 'burn') {
      const k = 1 - S.t / 3.4;
      rocket.position.y = k * k * 70; flame.tick(t);
      flame.group.scale.setScalar(1 + k * 0.6);
      warn.material.opacity = 0.9;
      for (const a of A) {
        const d = Math.hypot(a.x - site.x, a.z - site.z);
        if (d > BLAST || a.y > 4) continue;
        if (_gimBeat(S, 'b' + a.id, dt, 0.25)) a.hurt(30, 'rocket');
        a.push(((a.x - site.x) / (d || 1)) * 7 * dt, ((a.z - site.z) / (d || 1)) * 7 * dt);
      }
      if (S.t <= 0) { S.phase = 'cool'; S.t = 9; rocket.position.x = site.x; rocket.visible = false; flame.group.visible = false; warn.visible = false; }
    } else if (S.phase === 'cool') {
      if (S.t <= 0) { S.phase = 'rise'; S.t = 4; rocket.visible = true; rocket.position.y = -18; }
    } else if (S.phase === 'rise') {
      rocket.position.y = -18 * (S.t / 4);                           // a new one comes up out of the pad
      if (S.t <= 0) { rocket.position.y = 0; S.phase = 'idle'; S.t = 20 + Math.random() * 6; }
    }
  });
};

GIM.gravity_lab = (X) => {
  const spots = X.spots(3, { r: 3.2, sep: 26, maxR: 48, edge: 10 });
  if (spots.length < 2) return;
  X.dbg(spots.map(s => ({ x: s.x + 5, z: s.z })));
  const RP = 18, RC = 2.1;
  const wells = spots.map((s, i) => {
    X.disc(s.x, s.z, RP, 0x7a3cff, 0.07, 0.05); X.ring(s.x, s.z, RP, 0x9a6cff, 0.4, 0.2, 0.06); X.ring(s.x, s.z, RC + 0.6, 0xff4aff, 0.8, 0.3, 0.07);
    const g = new THREE.Group(); g.position.set(s.x, 2.4, s.z); X.G.add(g);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 10), _gimBasic(0x050008)); g.add(core);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.12, 6, 28), _gimBasic(0xb06cff, 0.9)); r1.rotation.x = 1.2; g.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.08, 6, 28), _gimBasic(0x4ad8ff, 0.8)); r2.rotation.x = 1.9; r2.rotation.y = 0.6; g.add(r2);
    return { x: s.x, z: s.z, g, r1, r2, surge: 0, next: 8 + i * 4 };
  });
  X.hint('🌀 GRAVITY WELLS', 'Singularities pull everything in. Do not touch the middle.', '#b06cff');
  X.onReset(() => wells.forEach((w, i) => { w.surge = 0; w.next = 8 + i * 4; }));
  X.on((dt, A, t) => {
    for (const w of wells) {
      w.next -= dt; if (w.next <= 0) { w.surge = 3; w.next = 12 + Math.random() * 3; }
      if (w.surge > 0) w.surge -= dt;
      const boost = w.surge > 0 ? 1.9 : 1;
      w.r1.rotation.z += dt * (2 + boost); w.r2.rotation.z -= dt * (1.4 + boost);
      w.g.scale.setScalar(1 + (boost - 1) * 0.25 + Math.sin(t * 3) * 0.04);
      for (const a of A) {
        const dx = w.x - a.x, dz = w.z - a.z, d = Math.hypot(dx, dz);
        if (d > RP || a.y > 7) continue;
        const f = (1 - d / RP), pull = (2 + 8 * f * f) * boost;
        a.push((dx / (d || 1)) * pull * dt, (dz / (d || 1)) * pull * dt);
        if (d < RC && _gimBeat(w, 'c' + a.id, dt, 0.25)) a.hurt(30, 'singularity');
      }
    }
  });
};

// Sheets of glass stand about the works the way they stand in a real one: racked, upright, waiting for a truck. They stop
// shots from nowhere -- they are made to be shot. Break one and it is a floor of shards for ten seconds that you will not
// run across. The cover you remove is also the ground you lose.
GIM_LABELS.shards = 'was cut to pieces by glass';

GIM.glassworks = (X) => {
  const spots = X.spots(16, { r: 2.4, sep: 9, maxR: 86, edge: 10 });
  if (spots.length < 4) return;
  X.dbg(spots.slice(0, 6));
  const shards = [];
  const mat = new THREE.MeshLambertMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.38, flatShading: true });
  spots.forEach((s, i) => {
    const rot = (i % 2 ? Math.PI / 2 : 0) + (i % 4 === 1 ? 0.35 : 0);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 0.18), mat);
    pane.position.set(s.x, 1.3, s.z); pane.rotation.y = rot; X.G.add(pane);
    for (const sy of [-1, 1]) { const fr = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.12, 0.26), _gimLam(0x3a4a58)); fr.position.set(0, sy * 1.3, 0); pane.add(fr); }
    for (const sx of [-1, 1]) { const fr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.26), _gimLam(0x3a4a58)); fr.position.set(sx * 1.9, 0, 0); pane.add(fr); }
    X.destructible(pane, 25, 'glass', () => {
      const d = X.disc(s.x, s.z, 2.4, 0xcdeeff, 0.55, 0.055);
      const spikes = [];
      for (let k = 0; k < 9; k++) { const a = k * 0.7 + i, r = 0.4 + (k % 4) * 0.5; const sp = X.mesh(new THREE.ConeGeometry(0.1, 0.32, 4), _gimBasic(0xe8f8ff, 0.9), s.x + Math.cos(a) * r, 0.16, s.z + Math.sin(a) * r); sp.rotation.set(0.3 * (k % 3 - 1), a, 0.3); spikes.push(sp); }
      const zn = X.zone('avoid', { x: s.x, z: s.z, r: 2.2 });
      shards.push({ x: s.x, z: s.z, t: 10, d, spikes, zn });
    });
  });
  X.dbg(spots.slice(0, 6), null, () => { for (const d of mapDestructibles) if (d.mapName === X.name && d.hp > 0) damageDestructible(d, 30, {}); });
  X.hint('🪟 SHATTER', 'Shoot the glass sheets: they break into shards that cut.', '#9fdcff');
  const clear = (sh) => { X.G.remove(sh.d); sh.spikes.forEach(m => X.G.remove(m)); X.removeZone('avoid', sh.zn); };
  X.onReset(() => { shards.forEach(clear); shards.length = 0; });
  X.on((dt, A) => {
    for (let i = shards.length - 1; i >= 0; i--) {
      const sh = shards[i]; sh.t -= dt;
      for (const a of A) if (a.y < 0.6 && Math.hypot(a.x - sh.x, a.z - sh.z) < 2.3) { a.slow(0.45); if (_gimBeat(sh, a.id, dt, 0.5)) a.hurt(16, 'shards'); }
      if (sh.t <= 0) { clear(sh); shards.splice(i, 1); }
    }
  });
};

// A flat deck is the one thing a ship at sea is not. The deck rolls: the horizon tips in the view and everything
// that is not holding on drifts to the low side, slowly, then back. Nothing hurts you except the edge.
GIM.carrier = (X) => {
  X.dbg([{ x: 0, z: 0 }]);
  const AMP = 0.05;
  X.hint('🌊 ROLLING SEA', 'The deck rolls. Everything drifts to the low side. Mind the edge.', '#7fc8ff');
  X.onReset(() => { _gimRollState.v = 0; });
  X.on((dt, A, t) => {
    const th = AMP * Math.sin(t * 0.55) + 0.012 * Math.sin(t * 1.31 + 1.0);
    _gimV.set(0, 0, -1).applyQuaternion(camera.quaternion);          // which way you are facing decides how much of the roll you see
    _gimRollState.map = X.name; _gimRollState.v = -th * _gimV.z;
    const drift = (th / AMP) * 4.5 * dt;
    for (const a of A) if (!a.airborne) a.push(drift, 0);
  });
};

// The city is being taken back. Where the vines are thick they take hold of anything that walks in: a second and a half of
// being rooted to the street. Each patch has a heart -- shoot it and the patch dies back for half a minute.
GIM_LABELS.vines = 'was strangled by vines';

GIM.overgrowth = (X) => {
  const spots = X.spots(8, { r: 3.2, pairs: true, sep: 14, maxR: 88, edge: 10 });
  if (!spots.length) return;
  X.dbg(spots);
  const R = 2.7;
  const patches = spots.map((s, i) => {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); X.G.add(g);
    const base = new THREE.Mesh(new THREE.CircleGeometry(R + 0.4, 18), _gimBasic(0x1f3d17, 0.9)); base.rotation.x = -Math.PI / 2; base.position.y = 0.05; g.add(base);
    const tend = [];
    for (let k = 0; k < 9; k++) {
      const a = k * 0.7 + i, len = 1.8 + (k % 3) * 0.7;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, len), _gimLam(k % 2 ? 0x2f6a1f : 0x3d8a2a));
      m.position.set(Math.cos(a) * len * 0.45, 0.35, Math.sin(a) * len * 0.45); m.rotation.y = -a + 1.57; m.userData = { a, len, ph: k };
      g.add(m); tend.push(m);
    }
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.62, 8, 6), _gimLam(0x4a7a2a)); heart.position.set(s.x, 0.62, s.z); X.G.add(heart);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 5), _gimBasic(0xff4a9a)); bloom.position.y = 0.55; heart.add(bloom);
    const P = { x: s.x, z: s.z, g, tend, heart, dead: 0, cd: new Map() };
    P.dest = X.destructible(heart, 30, 'vine', () => { P.dead = 28; g.visible = false; });
    return P;
  });
  X.hint('🌿 STRANGLER VINES', 'Dark green patches grab you. Shoot the bulb in the middle.', '#7fdc5a');
  X.onReset(() => patches.forEach(p => { p.dead = 0; p.g.visible = true; p.cd.clear(); }));
  X.on((dt, A, t) => {
    for (const p of patches) {
      if (p.dead > 0) {
        p.dead -= dt;
        if (p.dead <= 0) { p.g.visible = true; p.dest.hp = p.dest.maxHp; p.dest.mesh.visible = true; if (!wallColliders.includes(p.dest.colliderRef) && activeMapName === X.name) wallColliders.push(p.dest.colliderRef); }
        continue;
      }
      p.tend.forEach(m => { m.rotation.x = Math.sin(t * 1.6 + m.userData.ph) * 0.35; });
      for (const [k, v] of p.cd) { if (v - dt <= 0) p.cd.delete(k); else p.cd.set(k, v - dt); }
      for (const a of A) {
        if (a.y > 0.9 || p.cd.has(a.id) || Math.hypot(a.x - p.x, a.z - p.z) > R) continue;
        p.cd.set(a.id, 4.0);
        a.root(2000); a.hurt(35, 'vines');
        if (a.me) X.flash('rgba(40,120,30,0.35)', 240);
      }
    }
  });
};

// The carousel in the middle of the fair turns, and it takes everyone standing on it round with it -- sightlines sliding
// past, the fair going by -- for about four seconds. Then it throws you off, which is what carousels do.
GIM.carnival = (X) => {
  const s = X.spots(1, { r: 8, near: [0, 0], edge: 14, sep: 1, h: 2.4 })[0] || X.spots(1, { r: 6, near: [0, 0], edge: 14, sep: 1 })[0];
  if (!s) return;
  X.dbg([{ x: s.x + 3, z: s.z }]);
  const R = 6.2, W = 1.1;
  const base = X.disc(s.x, s.z, R + 0.6, 0x5a4a6a, 0.95, 0.05);
  const spin = new THREE.Group(); spin.position.set(s.x, 0, s.z); X.G.add(spin);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); spin.add(m); return m; };
  const deck = add(new THREE.CylinderGeometry(R, R, 0.2, 28), _gimLam(0xd8a0c8), 0, 0.12, 0);
  add(new THREE.CylinderGeometry(0.4, 0.4, 5, 10), _gimLam(0xe8d8a0), 0, 2.6, 0);
  add(new THREE.ConeGeometry(R + 0.9, 1.8, 16), _gimLam(0xc83a3a), 0, 5.9, 0);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2, x = Math.cos(a) * (R - 1.4), z = Math.sin(a) * (R - 1.4);
    add(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 6), _gimLam(0xe8d8a0), x, 2.5, z);
    const h = new THREE.Group(); h.position.set(x, 1.5 + (k % 2) * 0.3, z); h.rotation.y = -a; spin.add(h);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 1.3), _gimLam(k % 2 ? 0xf0f0e8 : 0x5a3a22)); h.add(hb);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.4), _gimLam(k % 2 ? 0xf0f0e8 : 0x5a3a22)); hh.position.set(0, 0.45, 0.65); h.add(hh);
  }
  const ride = new Map();
  X.hint('🎠 CAROUSEL', 'The carousel carries you round, then throws you off.', '#ff9ad8');
  X.onReset(() => ride.clear());
  X.on((dt, A, t) => {
    spin.rotation.y += W * dt;
    const cs = Math.cos(W * dt), sn = Math.sin(W * dt);
    for (const a of A) {
      const rx = a.x - s.x, rz = a.z - s.z, on = a.y < 1.4 && Math.hypot(rx, rz) < R;
      if (!on) { if (ride.has(a.id)) ride.delete(a.id); continue; }
      // rotate the actor's offset by the turn the deck made: positive spin.rotation.y moves +x toward -z in three.js
      const nx = rx * cs + rz * sn, nz = -rx * sn + rz * cs;
      a.push(nx - rx, nz - rz);
      const r = (ride.get(a.id) || 0) + dt; ride.set(a.id, r);
      if (r > 3.2) {
        ride.delete(a.id);
        const d = Math.hypot(rx, rz) || 1;
        a.push(rx / d * 6.5, rz / d * 6.5); a.lift(10);
        if (a.me) X.flash('rgba(255,160,220,0.3)', 200);
      }
    }
  });
};

// It is a film set, so there are fog machines. Every so often one of them lets go and the middle of a set goes white for
// ten seconds -- cover that is not a wall, and a place to be that nobody can see you in. It thins out and is gone.
GIM.studio = (X) => {
  const spots = X.spots(6, { r: 4.4, pairs: true, sep: 16, maxR: 62, edge: 8 });
  if (!spots.length) return;
  const vents = spots.map((s, i) => {
    X.mesh(new THREE.BoxGeometry(1.2, 0.9, 1.6), _gimLam(0x23262a), s.x, 0.45, s.z);
    X.mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 8), _gimLam(0x6a7078), s.x, 1.1, s.z).rotation.x = 0.4;
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.visible = false; X.G.add(g);
    const puffs = [];
    for (let k = 0; k < 9; k++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), _gimBasic(0xeef2f4, 0.78));
      const a = k * 0.7, r = (k % 3) * 1.8; p.position.set(Math.cos(a) * r, 1.2 + (k % 4) * 0.55, Math.sin(a) * r); p.userData = { r0: 3.2 + (k % 3) * 0.7 }; g.add(p); puffs.push(p);
    }
    return { x: s.x, z: s.z, g, puffs, t: 6 + i * 3.1, phase: 'idle', k: 0 };
  });
  X.hint('🎥 FOG MACHINES', 'The vents let go now and then. You cannot see into the fog.', '#dfe8ee');
  X.onReset(() => vents.forEach((v, i) => { v.phase = 'idle'; v.t = 6 + i * 3.1; v.g.visible = false; }));
  X.on((dt, A, t) => {
    for (const v of vents) {
      v.t -= dt;
      if (v.phase === 'idle' && v.t <= 0) { v.phase = 'grow'; v.t = 2.5; v.g.visible = true; v.k = 0; X.sound('smoke_hiss', v.x, v.z, 0.7); }
      else if (v.phase === 'grow') { v.k = 1 - v.t / 2.5; if (v.t <= 0) { v.phase = 'hold'; v.t = 14; v.k = 1; } }
      else if (v.phase === 'hold') { if (v.t <= 0) { v.phase = 'fade'; v.t = 3.5; } }
      else if (v.phase === 'fade') { v.k = v.t / 3.5; if (v.t <= 0) { v.phase = 'idle'; v.t = 10 + Math.random() * 6; v.g.visible = false; } }
      if (v.g.visible) {
        const k = Math.max(0.02, v.k);
        v.puffs.forEach((p, n) => { const s = p.userData.r0 * k * (1 + Math.sin(t * 0.8 + n) * 0.06); p.scale.setScalar(s); p.material.opacity = 0.78 * Math.min(1, k * 1.4); });
      }
    }
  });
};

GIM.holiday = (X) => {
  const b = X.arena();
  const sleigh = new THREE.Group(); sleigh.visible = false; X.G.add(sleigh);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); sleigh.add(m); return m; };
  add(new THREE.BoxGeometry(2.6, 1.0, 1.5), _gimLam(0xc01c28), 0, 0, 0);
  add(new THREE.BoxGeometry(1.0, 1.0, 1.4), _gimLam(0xc01c28), -0.9, 0.9, 0);
  add(new THREE.BoxGeometry(3.4, 0.12, 0.14), _gimLam(0xd8c870), 0, -0.7, 0.6); add(new THREE.BoxGeometry(3.4, 0.12, 0.14), _gimLam(0xd8c870), 0, -0.7, -0.6);
  add(new THREE.BoxGeometry(0.9, 0.8, 0.5), _gimLam(0xf0e8d8), 0.3, 0.8, 0);
  for (const k of [0, 1]) { add(new THREE.BoxGeometry(1.1, 0.8, 0.5), _gimLam(0x6a4a2a), 2.4 + k * 1.7, -0.1, 0.4); add(new THREE.BoxGeometry(1.1, 0.8, 0.5), _gimLam(0x6a4a2a), 2.4 + k * 1.7, -0.1, -0.4); }
  add(new THREE.BoxGeometry(0.3, 0.3, 0.3), _gimBasic(0xff2a2a), 5.9, 0.3, 0);
  const S = { phase: 'idle', t: 14, z: 0, dir: 1, drops: [], s: 0, n: 0 };
  const gift = (x, z, bad) => {
    const g = new THREE.Group(); g.position.y = 0.45;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), _gimLam(bad ? 0x16161a : [0xd82a2a, 0x2a8a3a, 0x2a5ad8][S.n++ % 3])); g.add(box);
    const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.96, 0.18), _gimLam(bad ? 0xc82a2a : 0xe8c84a)); g.add(rib1);
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.96, 0.96), _gimLam(bad ? 0xc82a2a : 0xe8c84a)); g.add(rib2);
    X.pickup(x, z, g, 1.5, (a) => {
      if (bad) {
        a.hurt(65, 'coal'); a.push(a.x - x || 0.3, a.z - z || 0.3); a.lift(7);
        X.fx(x, 0.5, z, 2.6, 0x333333); X.sound('explosion', x, z, 0.55);
      } else { a.heal(90); a.boost(8000); X.fx(x, 0.5, z, 2.2, 0xffe27a); X.sound('heal', x, z, 0.6); }
      return true;
    }, 30);
  };
  X.hint('🎁 SLEIGH RUN', 'Presents fall every forty seconds. Wrapped is good. Black is coal.', '#ff6a6a');
  X.onReset(() => { S.phase = 'idle'; S.t = 14; sleigh.visible = false; S.drops.length = 0; });
  X.on((dt, A, t) => {
    S.t -= dt;
    if (S.phase === 'idle' && S.t <= 0) {
      S.phase = 'fly'; S.dir = S.n++ % 2 ? -1 : 1; S.z = (Math.random() * 2 - 1) * Math.min(40, b.halfZ - 20); S.s = -b.halfX - 8;
      S.drops = []; for (let i = 0; i < 12; i++) S.drops.push({ at: -b.halfX * 0.7 + i * (b.halfX * 1.4 / 11), done: false });
      sleigh.visible = true; sleigh.rotation.y = S.dir > 0 ? 0 : Math.PI;
      X.announce('🎁 SLEIGH RUN', 'Listen for the bells', '#ff6a6a'); X.sound('radar_ping', 0, S.z, 0.5);
    } else if (S.phase === 'fly') {
      S.s += 20 * dt;
      const px = S.dir > 0 ? S.s : -S.s;
      sleigh.position.set(px, 26 + Math.sin(t * 2) * 0.6, S.z);
      for (const d of S.drops) if (!d.done && S.s >= d.at) {
        d.done = true;
        const gx = px + (Math.random() - 0.5) * 6, gz = S.z + (Math.random() - 0.5) * 24;
        if (X.free(gx, gz, 1.2, { open: false, h: 1.8 }) && X.reachable(gx, gz)) gift(gx, gz, Math.random() < 0.33);
      }
      if (S.s > b.halfX + 12) { S.phase = 'idle'; S.t = 36 + Math.random() * 8; sleigh.visible = false; }
    }
  });
};

// A maze that stays the same is a maze you learn. These do not: eight walls come up out of the floor where the passages
// were, stand for a while, and go back down. The route you memorised is the route that is not there any more.
GIM.labyrinth = (X) => {
  const N = 9, S = 12, o = -N * S / 2, H = 5, T = 1.2;
  const cols = MAP_COLLIDERS[X.name];
  const solidAt = (x, z) => cols.some(c => c.max.y > 2.5 && c.min.y < 1 && x > c.min.x - 0.2 && x < c.max.x + 0.2 && z > c.min.z - 0.2 && z < c.max.z + 0.2);
  const cand = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (r === 0 || r === N - 1) continue;
    if (r >= 3 && r <= 5 && c >= 3 && c <= 5) continue;
    const x0 = o + c * S, z0 = o + r * S;
    if (c < N - 1) { const x = x0 + S, z = z0 + S / 2; if (![-4, 0, 4].some(d => solidAt(x, z + d))) cand.push({ x, z, rot: 0 }); }
    if (r < N - 1) { const x = x0 + S / 2, z = z0 + S; if (![-4, 0, 4].some(d => solidAt(x + d, z))) cand.push({ x, z, rot: 1 }); }
  }
  // opposite pairs, so both teams get the same maze
  const picks = [], used = new Set(), key = (g) => Math.round(g.x) + ',' + Math.round(g.z);
  const rnd = X.rnd;
  for (let k = 0; k < 400 && picks.length < 8; k++) {
    const g = cand[Math.floor(rnd() * cand.length)], m = cand.find(q => Math.abs(q.x + g.x) < 0.1 && Math.abs(q.z + g.z) < 0.1 && q.rot === g.rot);
    if (!g || !m || used.has(key(g)) || used.has(key(m)) || key(g) === key(m)) continue;
    used.add(key(g)); used.add(key(m)); picks.push(g, m);
  }
  if (!picks.length) return;
  const mat = _gimLam(0x8a8e82);
  const gates = picks.map((g, i) => {
    const w = g.rot ? S + T : T, d = g.rot ? T : S + T;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), mat); m.position.set(g.x, -H / 2, g.z); X.G.add(m);
    m.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m); cols.push(box); if (activeMapName === X.name) wallColliders.push(box);
    const strip = X.mesh(new THREE.BoxGeometry(w, 0.03, d), _gimBasic(0xff6a2a, 0.0), g.x, 0.06, g.z);
    return { g, m, box, strip, k: 0, up: false, t: 7 + (i % 4) * 4, w, d, state: 'down' };
  });
  const place = (G) => {
    const y = -H / 2 + H * G.k;
    G.m.position.y = y;
    G.box.min.set(G.g.x - G.w / 2, y - H / 2, G.g.z - G.d / 2); G.box.max.set(G.g.x + G.w / 2, G.k <= 0.001 ? 0 : y + H / 2, G.g.z + G.d / 2);
  };
  gates.forEach(place);
  X.hint('🌀 SHIFTING WALLS', 'Walls rise out of the floor where the passages were. Orange floor = it is coming.', '#ff8a4a');
  X.onReset(() => gates.forEach((G, i) => { G.k = 0; G.state = 'down'; G.t = 7 + (i % 4) * 4; G.strip.material.opacity = 0; place(G); }));
  X.on((dt, A, t) => {
    for (const G of gates) {
      G.t -= dt;
      if (G.state === 'down' && G.t <= 0) { G.state = 'warn'; G.t = 1.6; }
      else if (G.state === 'warn') {
        G.strip.material.opacity = 0.25 + 0.5 * Math.abs(Math.sin(t * 12));
        if (G.t <= 0) { G.state = 'rise'; G.t = 1.2; G.strip.material.opacity = 0; X.sound('blackhole_collapse', G.g.x, G.g.z, 0.5); }
      } else if (G.state === 'rise') {
        G.k = Math.min(1, 1 - G.t / 1.2); place(G);
        if (G.t <= 0) { G.k = 1; G.state = 'up'; G.t = 9 + (gates.indexOf(G) % 3); place(G); }
      } else if (G.state === 'up' && G.t <= 0) { G.state = 'sink'; G.t = 1.4; }
      else if (G.state === 'sink') {
        G.k = Math.max(0, G.t / 1.4); place(G);
        if (G.t <= 0) { G.k = 0; G.state = 'down'; G.t = 5 + (gates.indexOf(G) % 4); place(G); }
      }
    }
  });
};

// A stadium has a pitch, and a pitch has sprinklers. They come on during the match. The grass around each head is wet --
// you slide -- and the arm goes round, and what it hits it shoves. Nobody dies of a sprinkler. Everybody ends up
// somewhere they did not mean to.
GIM.arena = (X) => {
  const spots = X.spots(4, { r: 2.0, pairs: true, sep: 30, maxR: 70, edge: 12 });
  if (!spots.length) return;
  X.dbg(spots.map(s => ({ x: s.x + 3, z: s.z })));
  const LEN = 14, WET = 15;
  const heads = spots.map((s, i) => {
    X.disc(s.x, s.z, WET, 0x3a8a4a, 0.22, 0.045);
    X.zone('oilZones', { x: s.x, z: s.z, r: WET - 1.2 });
    X.mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.7, 8), _gimLam(0x6a7078), s.x, 0.35, s.z);
    const arm = new THREE.Group(); arm.position.set(s.x, 0.8, s.z); X.G.add(arm);
    for (const sd of [0, 1]) {
      const j = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.5, 0.5), _gimBasic(0xa8d8ff, 0.5)); j.position.x = (sd ? -1 : 1) * LEN / 2; arm.add(j);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.5, 6, 5), _gimBasic(0xe8f6ff, 0.8)); tip.position.x = (sd ? -1 : 1) * LEN; arm.add(tip);
    }
    return { x: s.x, z: s.z, arm, a: i * 1.3, w: (i % 2 ? -1 : 1) * 1.15 };
  });
  X.hint('🌊 SPRINKLERS', 'The pitch is wet and the jets shove. Nobody dies of it.', '#a8d8ff');
  X.on((dt, A, t) => {
    for (const h of heads) {
      h.a += h.w * dt; h.arm.rotation.y = -h.a;
      const cx = Math.cos(h.a), cz = Math.sin(h.a);
      for (const a of A) {
        if (a.y > 1.7) continue;
        const rx = a.x - h.x, rz = a.z - h.z, along = rx * cx + rz * cz;
        if (Math.abs(along) > LEN + 0.5) continue;
        const perp = -rx * cz + rz * cx;
        if (Math.abs(perp) > 1.0) continue;
        const sgn = h.w > 0 ? 1 : -1;
        a.push(-cz * sgn * 16 * dt, cx * sgn * 16 * dt);
      }
    }
  });
};

// Floating stairs and impossible shapes, and not one door that goes where it should. Three pairs of rings stand on the
// ground: walk into one and you step out of the other, on the far side of the map -- and whoever is chasing you has to
// work out which.
GIM.dreamscape = (X) => {
  const spots = X.spots(8, { r: 2.2, pairs: true, sep: 18, minR: 12, maxR: 80, edge: 10 });
  if (spots.length < 2) return;
  X.dbg(spots);
  const cols = [0x33f0ff, 0xff3cc8, 0xffe23c, 0xa5ff55];
  const portals = [];
  for (let i = 0; i + 1 < spots.length; i += 2) {
    const c = cols[(i / 2) % cols.length], a = spots[i], b = spots[i + 1];
    for (const [p, q] of [[a, b], [b, a]]) {
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z); X.G.add(g);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.14, 8, 24), _gimBasic(c, 0.95)); ring.position.y = 1.9; ring.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); g.add(ring);
      const film = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), _gimBasic(c, 0.28)); film.position.y = 1.9; film.rotation.y = ring.rotation.y; g.add(film);
      const pad = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), _gimBasic(c, 0.3)); pad.rotation.x = -Math.PI / 2; pad.position.y = 0.05; g.add(pad);
      portals.push({ x: p.x, z: p.z, to: q, ring, film });
    }
  }
  const cd = new Map();
  X.hint('🌌 PORTALS', 'Step into a ring and come out of its twin.', '#33f0ff');
  X.onReset(() => cd.clear());
  X.on((dt, A, t) => {
    portals.forEach((p, i) => { p.ring.rotation.z = t * 0.8 * (i % 2 ? 1 : -1); p.film.material.opacity = 0.22 + 0.12 * Math.sin(t * 3 + i); });
    for (const k of cd.keys()) { const v = cd.get(k) - dt; if (v <= 0) cd.delete(k); else cd.set(k, v); }
    for (const p of portals) for (const a of A) {
      if (a.y > 1.8 || cd.has(a.id) || Math.hypot(a.x - p.x, a.z - p.z) > 1.6) continue;
      cd.set(a.id, 0.9);
      a.teleport(p.to.x, p.to.z);
      if (a.me) X.flash('rgba(200,150,255,0.45)', 240);
      X.fx(p.to.x, 1, p.to.z, 2.4, 0xc08cff); X.sound('blink', p.to.x, p.to.z, 0.7);
    }
  });
};

GIM.pearl_harbor = (X) => {
  const b = X.arena();
  const plane = new THREE.Group(); plane.visible = false; X.G.add(plane);
  const pa = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); plane.add(m); return m; };
  pa(new THREE.BoxGeometry(1.4, 1.2, 9), _gimLam(0x4a6a3a), 0, 0, 0);
  pa(new THREE.BoxGeometry(14, 0.3, 2.6), _gimLam(0x4a6a3a), 0, 0, 0.4);
  pa(new THREE.BoxGeometry(4.4, 0.25, 1.6), _gimLam(0x4a6a3a), 0, 0.1, -3.8);
  pa(new THREE.BoxGeometry(0.2, 1.8, 1.4), _gimLam(0x4a6a3a), 0, 0.9, -3.8);
  for (const side of [-1,1]) pa(new THREE.CircleGeometry(0.4, 12), _gimBasic(0xd8201c), side*3.8, 0.35, 0.4).rotation.x = -Math.PI / 2;
  const planes=[plane,plane.clone(true),plane.clone(true)];
  planes.slice(1).forEach(p=>X.G.add(p));
  const bombs=[],scars=[],N=9,GAP=9,STEP=.24,LANES=[-13,0,13],RADIUS=5.5;
  const spawns=_mdSpawnRects(X.name,RADIUS+3);
  const safeTarget=(x,z)=>Math.abs(x)<=b.halfX-RADIUS-3 && Math.abs(z)<=b.halfZ-RADIUS-3 && !spawns.some(r=>x>=r.x0 && x<=r.x1 && z>=r.z0 && z<=r.z1);
  const probes=[];
  for(const z of LANES)for(let i=0;i<N;i++){
    const x=(i-(N-1)/2)*GAP;
    if(safeTarget(x,z) && !(MAP_COLLIDERS[X.name] || []).some(c=>c.max.y>.2 && c.min.x<x && c.max.x>x && c.min.z<z && c.max.z>z))probes.push({x,z});
  }
  X.dbg(probes);
  const bombGeo=new THREE.CylinderGeometry(.18,.22,.8,8),bombMat=_gimLam(0x292d24);
  let S={phase:'idle',t:12,n:0,dir:null,p0:null,el:0};
  const removeMark=m=>{X.G.remove(m);m.geometry.dispose();m.material.dispose();};
  const clear=()=>{
    for(const q of bombs){if(!q.done)removeMark(q.ring);X.G.remove(q.mesh);}
    bombs.length=0;for(const s of scars)removeMark(s);scars.length=0;planes.forEach(p=>{p.visible=false;});
  };
  X.hint('✈️ AIR RAID','Bomber formation inbound.','#ff5a3a');
  X.onReset(()=>{clear();S={phase:'idle',t:12,n:0,dir:null,p0:null,el:0};});
  X.on((dt,A,t)=>{
    S.t-=dt;
    if(S.phase==='idle' && S.t<=0){
      const first=S.n===0,ang=first?0:[0,Math.PI/2,Math.PI/4,-Math.PI/4][S.n%4];S.n++;
      const dx=Math.cos(ang),dz=Math.sin(ang),span=(N-1)*GAP;
      const cx=first?0:(X.rnd()-.5)*24,cz=first?0:(X.rnd()-.5)*24;
      S.dir={dx,dz};S.p0={x:cx-dx*span/2,z:cz-dz*span/2};
      LANES.forEach((offset,lane)=>{
        for(let i=0;i<N;i++){
          const x=S.p0.x+dx*GAP*i-dz*offset,z=S.p0.z+dz*GAP*i+dx*offset;
          if(!safeTarget(x,z))continue;
          const ring=X.ring(x,z,RADIUS,0xff2a1a,.9,.4,.09);
          const mesh=new THREE.Mesh(bombGeo,bombMat);mesh.position.set(x,38,z);mesh.visible=false;X.G.add(mesh);
          bombs.push({x,z,ring,mesh,at:2.2+i*STEP+lane*.45,done:false});
        }
        planes[lane].visible=true;planes[lane].rotation.y=Math.atan2(dx,dz);
      });
      S.phase='raid';S.el=0;
      X.announce('✈️ AIR RAID','Bomber formation inbound.','#ff5a3a');X.sound('siren_loop',cx,cz,.8);
    }else if(S.phase==='raid'){
      S.el+=dt;
      planes.forEach((p,lane)=>{
        const f=GAP/STEP*(S.el-1.2-lane*.45),offset=LANES[lane];
        p.position.set(S.p0.x+S.dir.dx*f-S.dir.dz*offset,44+lane*2,S.p0.z+S.dir.dz*f+S.dir.dx*offset);
      });
      for(const q of bombs){
        if(q.done)continue;
        q.ring.material.opacity=.4+.5*Math.abs(Math.sin(t*14));
        q.mesh.visible=S.el>=q.at-1;q.mesh.position.y=Math.max(.4,(q.at-S.el)*38);
        if(S.el<q.at)continue;
        q.done=true;removeMark(q.ring);X.G.remove(q.mesh);
        X.fx(q.x,.5,q.z,RADIUS,0xffa030);X.sound('explosion',q.x,q.z,.9);
        scars.push(X.disc(q.x,q.z,3.2,0x1a1410,.55,.05));
        if(scars.length>54)removeMark(scars.shift());
        for(const a of A){
          const d=Math.hypot(a.x-q.x,a.z-q.z);
          if(d>RADIUS || a.y>3.5)continue;
          const roof=wallColliders.some(c=>c.min.y>a.y+1.7 && c.min.x<a.x && c.max.x>a.x && c.min.z<a.z && c.max.z>a.z);
          if(roof)continue;
          a.hurt(d<2.8?140:80,'bomb');a.push(a.x-q.x || .2,a.z-q.z || .2);a.lift(9);
          if(a.me)X.flash('rgba(255,180,90,0.45)',280);
        }
      }
      if(bombs.every(q=>q.done) && S.el>5.5){
        S.phase='idle';S.t=14+X.rnd()*6;planes.forEach(p=>{p.visible=false;});bombs.length=0;
      }
    }
  });
};

// She is going down. From the first minute there is water on the lowest deck and it does not stop coming: ankle deep,
// then knee, then waist. Wading is slow and cold, and the fight climbs the ship ahead of the water.
GIM_LABELS.flooded = 'drowned in the flooding';

GIM.titanic = (X) => {
  const b = MAP_BOUNDS[X.name];
  X.dbg([{ x: 0, z: 0 }]);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(b.halfX * 2, b.halfZ * 2), _gimBasic(0x0d3a5c, 0.62)); water.rotation.x = -Math.PI / 2; water.position.y = 0.04; water.visible = false; X.G.add(water);
  const beat = new Map();
  let lvl = 0;
  X.hint('🧊 TAKING WATER', 'The water is rising. Wading is slow and cold. Go up.', '#5ab8ff');
  X.onReset(() => { lvl = 0; water.visible = false; beat.clear(); });
  X.on((dt, A, t) => {
    lvl = Math.min(2.2, lvl + dt * 0.018);                                  // lower decks become dangerous within a round
    if (lvl < 0.05) { water.visible = false; return; }
    water.visible = true; water.position.y = lvl + Math.sin(t * 1.4) * 0.02;
    for (const a of A) {
      if (a.y > lvl - 0.05 || a.airborne) continue;
      a.slow(Math.max(0.3, 1 - lvl * 0.55));
      if (lvl > 0.6 && _gimBeat(beat, a.id, dt, 1.0)) a.hurt(8 + lvl * 4, 'flooded');
    }
  });
};

// The store is full of trolleys and nobody is pushing them. Down the long aisles they come, unattended, at a fair speed,
// rattling. They do not do much damage. They do move you six metres sideways, which in a place this narrow is the
// same thing.
GIM_LABELS.cart = 'was run down by a shopping trolley';

GIM.supermarket = (X) => {
  const b = X.arena(), lanes = [];
  for (let off = -b.halfX + 12; off <= b.halfX - 12 && lanes.length < 4; off += 5) {
    const ln = X.lane(off, -b.halfZ + 6, off, b.halfZ - 6, 26, { w: 1.2 });
    if (ln && !lanes.some(q => Math.abs(q.x0 - ln.x0) < 9)) lanes.push(ln);
  }
  if (!lanes.length) return;
  X.dbg(lanes.map(l => ({ x: (l.x0 + l.x1) / 2, z: (l.z0 + l.z1) / 2 })));
  const mk = () => {
    const g = new THREE.Group(); X.G.add(g);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const wire = _gimBasic(0xc8ccd0, 0.55), steel = _gimLam(0x8a9096);
    add(new THREE.BoxGeometry(0.9, 0.08, 1.3), steel, 0, 0.5, 0);
    for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.55, 1.3), wire, sx * 0.45, 0.8, 0);
    for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.9, 0.55, 0.05), wire, 0, 0.8, sz * 0.65);
    add(new THREE.BoxGeometry(0.9, 0.06, 0.06), steel, 0, 1.15, -0.7);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 6), _gimLam(0x15171a), sx * 0.35, 0.1, sz * 0.5).rotation.z = Math.PI / 2;
    add(new THREE.BoxGeometry(0.55, 0.3, 0.4), _gimLam(0xd8a040), 0, 0.72, 0.2);
    return g;
  };
  const carts = [];
  lanes.forEach((ln, li) => {
    const L = ln.len, dx = (ln.x1 - ln.x0) / L, dz = (ln.z1 - ln.z0) / L;
    for (let k = 0; k < 2; k++) { const g = mk(); g.rotation.y = Math.atan2(dx, dz); g.visible = false; carts.push({ g, ln, dx, dz, s: -999, t: 4 + li * 3 + k * 7, dir: k ? -1 : 1, v: 11 + li }); }
  });
  const cd = new Map();
  X.hint('🛒 CART RUSH', 'Loose trolleys run the long aisles. They shove, they do not kill.', '#e8c84a');
  X.onReset(() => { cd.clear(); carts.forEach((c, i) => { c.s = -999; c.t = 4 + i * 3; c.g.visible = false; }); });
  X.on((dt, A, t) => {
    for (const k of cd.keys()) { const v = cd.get(k) - dt; if (v <= 0) cd.delete(k); else cd.set(k, v); }
    for (const c of carts) {
      if (c.s === -999) {
        c.t -= dt;
        if (c.t <= 0) { c.s = c.dir > 0 ? 0 : c.ln.len; c.g.visible = true; c.g.rotation.y = Math.atan2(c.dx * c.dir, c.dz * c.dir); X.sound('click', c.ln.x0, c.ln.z0, 0.6); }
        continue;
      }
      c.s += c.dir * c.v * dt;
      const x = c.ln.x0 + c.dx * c.s, z = c.ln.z0 + c.dz * c.s;
      c.g.position.set(x, 0, z); c.g.rotation.z = Math.sin(t * 22) * 0.015;
      for (const a of A) {
        if (a.y > 1.4 || Math.hypot(a.x - x, a.z - z) > 1.25 || cd.has(a.id + c.dir + c.ln.x0)) continue;
        cd.set(a.id + c.dir + c.ln.x0, 1.2);
        const side = ((a.x - x) * -c.dz + (a.z - z) * c.dx) >= 0 ? 1 : -1;
        a.hurt(55, 'cart'); a.push(-c.dz * side * 7.5, c.dx * side * 7.5); a.lift(6);
        if (a.me) X.flash('rgba(220,200,120,0.3)', 180);
      }
      if (c.s > c.ln.len + 3 || c.s < -3) { c.s = -999; c.t = 6 + Math.random() * 5; c.g.visible = false; }
    }
  });
};

GIM.neon_tokyo = (X) => {
  const machines=[];
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const g=new THREE.Group();
    _lkBox(g,1.25,2.45,1,sz>0?0xad3b36:0xd7dcda,0,1.225,0);
    _lkPart(g,new THREE.BoxGeometry(.9,1.35,.04),_lkB(0xb9e8ed),-.08,1.55,.52);
    for(let r=0;r<3;r++)for(let c=0;c<4;c++)_lkBox(g,.13,.22,.05,[0xff6948,0x50c5d5,0xf3d16e,0x80bb62][c],-.4+c*.22,1.12+r*.38,.56);
    _lkBox(g,.75,.18,.08,0x182631,0,.4,.54);
    _lkPart(g,new THREE.BoxGeometry(.08,.1,.04),_lkB(0x6aff9a),.47,1.1,.54);
    X.put(g,sx*26.1,sz*15,-sx*Math.PI/2,true);
    const ring=X.ring(sx*25.1,sz*15,1.7,0x5de6c9,.4,.08,.03);
    machines.push({x:sx*25.1,z:sz*15,ring,ready:0});
  }
  X.dbg(machines.map(m=>({x:m.x,z:m.z})));
  X.hint('NIGHT MARKET','Lit vending machines restore 60 health and some ammo. Each machine recharges in 18 seconds.','#5de6c9');
  X.onReset(()=>machines.forEach(m=>{m.ready=0;}));
  X.on((dt,A,t)=>{
    for(const m of machines){
      m.ready=Math.max(0,m.ready-dt);m.ring.material.opacity=m.ready>0?.08:.35+.15*Math.sin(t*3);
      if(m.ready>0)continue;
      for(const a of A){
        if(a.y>1.4 || Math.hypot(a.x-m.x,a.z-m.z)>1.7)continue;
        a.heal(60);a.refill(.25);m.ready=18;X.sound('heal',m.x,m.z,.4);X.fx(m.x,1,m.z,1.6,0x5de6c9);break;
      }
    }
  });
};

GIM.pyongyang = (X) => {
  const towers = X.spots(4, { r: 1.8, pairs: true, sep: 36, maxR: 70, edge: 12 });
  if (towers.length < 2) return;
  X.dbg(towers.map(s => ({ x: s.x + 30, z: s.z })));
  const R = 7.5, ORB = 30, DAMAGE = 100, HIT_GAP = 1.5;
  const arena = X.arena(), hitAt = new Map();
  const lamps = towers.map((s, i) => {
    X.mesh(new THREE.BoxGeometry(0.7, 11, 0.7), _gimLam(0x5a5f66), s.x, 5.5, s.z);
    X.mesh(new THREE.BoxGeometry(1.8, 1.0, 1.8), _gimLam(0x2a2d30), s.x, 11.4, s.z);
    const spot = X.disc(s.x + ORB, s.z, R, 0xfff6c0, 0.38, 0.06);
    const rim = X.ring(s.x + ORB, s.z, R, 0xffffff, 0.8, 0.25, 0.07);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1), _gimBasic(0xfff6c0, 0.22)); X.G.add(beam);
    return { x: s.x, z: s.z, a0: i * 1.7, a: i * 1.7, w: (i % 2 ? -1 : 1) * 0.38, spot, rim, beam };
  });
  X.hint('🔦 SEARCHLIGHTS', 'Live-fire perimeter.', '#fff6c0');
  X.onReset(() => { hitAt.clear(); lamps.forEach(l => { l.a = l.a0; }); });
  X.on((dt, A, t) => {
    for (const l of lamps) {
      l.a += l.w * dt;
      const sx = Math.max(-arena.halfX + R + 2, Math.min(arena.halfX - R - 2, l.x + Math.cos(l.a) * ORB));
      const sz = Math.max(-arena.halfZ + R + 2, Math.min(arena.halfZ - R - 2, l.z + Math.sin(l.a) * ORB));
      l.spot.position.set(sx, 0.06, sz); l.rim.position.set(sx, 0.07, sz);
      const len = Math.hypot(sx - l.x, sz - l.z, 11.4);
      l.beam.position.set((l.x + sx) / 2, 5.7, (l.z + sz) / 2);
      l.beam.scale.z = len; l.beam.lookAt(sx, 0, sz);
      for (const a of A) {
        if (a.y < 0 || a.y >= 3.5 || Math.hypot(a.x - sx, a.z - sz) >= R || t < (hitAt.get(a.id) ?? -Infinity)) continue;
        hitAt.set(a.id, t + HIT_GAP);
        a.hurt(DAMAGE, 'shell');
        if (a.me) { X.sound('radar_ping', a.x, a.z, 0.9); X.flash('rgba(255,235,160,0.3)', 180); }
      }
    }
  });
};

// The republic charges. Four toll gates stand across the lanes: walk through one and it takes ten of your health and
// gives you the road -- a surge of speed for five seconds. Everyone else can see the gates too, and knows what you paid.
GIM_LABELS.toll = 'could not afford the toll';

GIM.traffic_cone_republic = (X) => {
  const spots = X.spots(6, { r: 3.0, pairs: true, sep: 18, maxR: 85, edge: 9 });
  if (!spots.length) return;
  X.dbg(spots);
  const orange = 0xe8782a, white = 0xf4f4f0;
  const gates = spots.map((s, i) => {
    const yaw = (i % 2 ? Math.PI / 2 : 0);
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = yaw; X.G.add(g);
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(0.9, 3.2, 0.9), _gimLam(white), sx * 2.4, 1.6, 0); add(new THREE.BoxGeometry(1.0, 0.5, 1.0), _gimLam(orange), sx * 2.4, 3.3, 0); }
    add(new THREE.BoxGeometry(5.8, 0.9, 0.5), _gimLam(orange), 0, 3.4, 0);
    add(new THREE.BoxGeometry(5.0, 0.55, 0.12), _gimBasic(0xfff08a), 0, 3.4, 0.3);
    const arm = add(new THREE.BoxGeometry(4.0, 0.16, 0.16), _gimLam(0xd82a2a), 0, 1.0, 0);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), _gimBasic(0xffd24a, 0.35)); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.06, 0); g.add(pad);
    return { x: s.x, z: s.z, g, arm, pad, flash: 0 };
  });
  const cd = new Map();
  X.hint('🚧 TOLL LANES', 'Walk through a gate: it takes 10 health and gives you 8 seconds of speed.', '#ffd24a');
  X.onReset(() => cd.clear());
  X.on((dt, A, t) => {
    for (const k of cd.keys()) { const v = cd.get(k) - dt; if (v <= 0) cd.delete(k); else cd.set(k, v); }
    for (const G of gates) {
      G.flash = Math.max(0, G.flash - dt * 3); G.arm.position.y = 1.0 + G.flash * 1.6; G.pad.material.opacity = 0.3 + 0.2 * Math.sin(t * 3) + G.flash * 0.4;
      for (const a of A) {
        if (a.y > 1.8 || cd.has(a.id) || Math.hypot(a.x - G.x, a.z - G.z) > 1.7) continue;
        cd.set(a.id, 3.5);
        a.hurt(10, 'toll'); a.boost(8000); G.flash = 1;
        if (a.me) { X.flash('rgba(255,210,70,0.25)', 200); }
        X.sound('click', G.x, G.z, 0.8);
      }
    }
  });
};

// A fortress built for 2v2 and 3v3 has one thing worth fighting over. Every forty seconds a crate comes down on a
// parachute somewhere inside the walls -- smoke so you can see it from the keep -- and whoever opens it first is fully
// healed with a full magazine. It is out in the open on purpose.
GIM.big_arena = (X) => {
  const spots = X.spots(10, { r: 2.4, sep: 24, maxR: 70, edge: 14, open: true, h: 3 });
  if (spots.length < 3) return;
  let S = { t: 18, drop: null, last: null, n: 0 };
  const smoke = [];
  const clear = () => { if (S.drop) { X.G.remove(S.drop.g); if (S.drop.pk) { S.drop.pk.life = 0; } } S.drop = null; smoke.forEach(m => X.G.remove(m)); smoke.length = 0; };
  X.hint('🪂 AIRDROP', 'Full resupply inbound.', '#7fdc8a');
  X.onReset(() => { clear(); S = { t: 18, drop: null, last: null, n: 0 }; });
  X.on((dt, A, t) => {
    S.t -= dt;
    if (!S.drop && S.t <= 0) {
      let s; do { s = spots[Math.floor(Math.random() * spots.length)]; } while (s === S.last && spots.length > 1);
      S.last = s;
      const g = new THREE.Group(); g.position.set(s.x, 0, s.z); X.G.add(g);
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.2, 1.5), _gimLam(0x3a6a3a)); crate.position.y = 30; g.add(crate);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.3), _gimBasic(0xffffff)); cross.position.set(0, 0.62, 0); crate.add(cross);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 1.0), _gimBasic(0xffffff)); cross2.position.set(0, 0.62, 0); crate.add(cross2);
      const chute = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), _gimBasic(0xf0f0e0, 0.9)); chute.position.y = 3.2; crate.add(chute);
      const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.7, 24, 8, 1, true), _gimBasic(0xff4a3a, 0.4)); flare.position.y = 12; g.add(flare); smoke.push(flare);
      S.drop = { g, crate, chute, x: s.x, z: s.z, y: 30, landed: false, pk: null };
      X.announce('🪂 AIRDROP', 'A crate is coming down', '#7fdc8a'); X.sound('air_drop', s.x, s.z, 0.8);
    } else if (S.drop && !S.drop.landed) {
      S.drop.y = Math.max(0.6, S.drop.y - 7 * dt); S.drop.crate.position.y = S.drop.y; S.drop.crate.rotation.y += dt * 0.4;
      if (S.drop.y <= 0.6) {
        S.drop.landed = true; S.drop.chute.visible = false;
        const d = S.drop;
        d.pk = { x: d.x, z: d.z, life: 45 };
        X.sound('explosion', d.x, d.z, 0.4);
      }
    } else if (S.drop && S.drop.landed) {
      const d = S.drop; d.pk.life -= dt;
      let taken = false;
      for (const a of A) if (a.y < 2.4 && Math.hypot(a.x - d.x, a.z - d.z) < 2.0) {
        a.heal(1000); a.refill(1); a.boost(6000); X.fx(d.x, 0.8, d.z, 3.0, 0x7fdc8a); X.sound('heal', d.x, d.z, 0.8);
        if (a.me) { X.flash('rgba(120,255,160,0.3)', 260); showAnnouncement('🪂 AIRDROP', 'Full health, full magazine', '#7fdc8a', 1600); }
        taken = true; break;
      }
      if (taken || d.pk.life <= 0) { clear(); S.t = 18 + Math.random() * 6; }
    }
  });
};

GIM.super_arena = (X) => {
  const spots = X.spots(24, { r: 1.4, sep: 8, maxR: 62, edge: 14 });
  if (spots.length < 4) return;
  X.dbg(spots.slice(0, 6));
  const mines = spots.map((s, i) => {
    const g = new THREE.Group(); g.position.set(s.x, 0, s.z); X.G.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.16, 12), _gimLam(0x2a2d24)); body.position.y = 0.09; g.add(body);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), _gimBasic(0xff2a1a)); led.position.y = 0.24; g.add(led);
    const zn = X.zone('avoid', { x: s.x, z: s.z, r: 1.7 });
    return { x: s.x, z: s.z, g, led, zn, state: 'armed', t: 0 };
  });
  X.hint('💣 NO MAN\'S LAND', 'The red lights are mines. Walk round them — or do not.', '#ff5a3a');
  X.onReset(() => mines.forEach(m => { m.state = 'armed'; m.g.visible = true; m.t = 0; X.zone('avoid', m.zn); }));
  X.on((dt, A, t) => {
    for (const m of mines) {
      if (m.state === 'armed') {
        m.led.visible = Math.sin(t * 6 + m.x) > -0.3;
        for (const a of A) if (a.y < 0.5 && Math.hypot(a.x - m.x, a.z - m.z) < 1.0) { m.state = 'fuse'; m.t = 0.7; X.sound('click', m.x, m.z, 0.8); break; }
      } else if (m.state === 'fuse') {
        m.t -= dt; m.led.visible = Math.sin(t * 40) > 0;
        if (m.t <= 0) {
          m.state = 'gone'; m.t = 24; m.g.visible = false; X.removeZone('avoid', m.zn);
          X.fx(m.x, 0.4, m.z, 4.2, 0xffa030); X.sound('explosion', m.x, m.z, 0.9);
          for (const a of A) {
            const d = Math.hypot(a.x - m.x, a.z - m.z);
            if (d < 3.8 && a.y < 3) { a.hurt(d < 1.8 ? 150 : 90, 'mine'); a.push(a.x - m.x || 0.2, a.z - m.z || 0.2); a.lift(10); if (a.me) X.flash('rgba(255,180,90,0.45)', 260); }
          }
        }
      } else if (m.state === 'gone') {
        m.t -= dt;
        if (m.t <= 0) { m.state = 'armed'; m.g.visible = true; X.zone('avoid', m.zn); }
      }
    }
  });
};

// Two trains stand at the platforms and the middle track is clear, and it is not. Every half minute a signal goes red at
// both ends, the horn sounds twice, and the express comes through at forty metres a second without stopping. It does not
// slow down for anyone standing between the trains.
GIM_LABELS.express = 'was hit by the express';

GIM.train = (X) => {
  const b = X.arena();
  const ln = X.lane(0, -b.halfZ + 3, 0, b.halfZ - 3, 60, { w: 2.2, h: 2.4, spawns: true });
  if (!ln) return;
  X.dbg([{ x: 0, z: (ln.z0 + ln.z1) / 2 }]);
  const z0 = ln.z0, z1 = ln.z1, span = z1 - z0;
  const train = new THREE.Group(); train.visible = false; X.G.add(train);
  const LEN = 80;
  const loco = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.6, 12), _gimLam(0xb8201c)); loco.position.set(0, 2.2, 0); train.add(loco);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.0), _gimLam(0x2a2d30)); nose.position.set(0, 1.8, 6.8); train.add(nose);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.2), _gimBasic(0xfff6c0)); lamp.position.set(0, 2.6, 7.9); train.add(lamp);
  for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.4, 11), _gimLam(k % 2 ? 0x4a5a6a : 0x5a6a7a)); c.position.set(0, 2.1, -(k + 1) * 11.6); train.add(c);
    const w = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.7, 9), _gimBasic(0x1c2630)); w.position.set(0, 2.9, -(k + 1) * 11.6); train.add(w); }
  const lamps = [z0 - 1.5, z1 + 1.5].map(z => { const m = X.mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), _gimBasic(0x330000), 0, 5.2, z); X.mesh(new THREE.BoxGeometry(0.25, 5.2, 0.25), _gimLam(0x3a3d40), 0, 2.6, z); return m; });
  const stripes = [];
  for (let s = 2; s < span; s += 4) { const m = X.mesh(new THREE.BoxGeometry(3.2, 0.02, 0.9), _gimBasic(0xffd24a, 0.0), 0, 0.05, z0 + s); stripes.push(m); }
  let S = { phase: 'idle', t: 16, z: 0, dir: 1, n: 0, cd: new Map() };
  X.hint('🚂 THE EXPRESS', 'When the signals go red the express comes through the middle. Stay off the track.', '#ff6a3a');
  X.onReset(() => { S = { phase: 'idle', t: 16, z: 0, dir: 1, n: 0, cd: new Map() }; train.visible = false; lamps.forEach(l => l.material.color.setHex(0x330000)); stripes.forEach(m => { m.material.opacity = 0; }); });
  X.on((dt, A, t) => {
    S.t -= dt;
    if (S.phase === 'idle' && S.t <= 0) { S.phase = 'warn'; S.t = 4.0; S.dir = S.n++ % 2 ? -1 : 1; X.announce('🚂 EXPRESS', 'Clear the middle track!', '#ff6a3a'); }
    else if (S.phase === 'warn') {
      const f = Math.sin(t * 8) > 0;
      lamps.forEach(l => l.material.color.setHex(f ? 0xff2a1a : 0x330000)); stripes.forEach((m, i) => { m.material.opacity = f ? 0.8 : 0.15; });
      if (Math.floor(S.t * 2) !== Math.floor((S.t + dt) * 2) && S.t > 0.5) X.sound('radar_ping', 0, (z0 + z1) / 2, 0.9);
      if (S.t <= 0) { S.phase = 'run'; S.z = S.dir > 0 ? z0 - 10 : z1 + 10; train.visible = true; train.rotation.y = S.dir > 0 ? 0 : Math.PI; S.cd.clear(); X.sound('air_launch', 0, S.z, 1.0); }
    } else if (S.phase === 'run') {
      S.z += S.dir * 40 * dt; train.position.set(0, 0, S.z);
      const head = S.z + S.dir * 8, tail = S.z - S.dir * (LEN - 10);
      const lo = Math.min(head, tail), hi = Math.max(head, tail);
      for (const a of A) {
        if (a.y > 4.4 || Math.abs(a.x) > 2.4 || a.z < lo || a.z > hi || (S.cd.get(a.id) || 0) > t) continue;
        S.cd.set(a.id, t + 2.5);
        a.hurt(280, 'express'); a.push(a.x >= 0 ? 8 : -8, 0); a.lift(9);
        if (a.me) X.flash('rgba(255,255,255,0.5)', 300);
      }
      if ((S.dir > 0 && S.z - (LEN) > z1 + 6) || (S.dir < 0 && S.z + LEN < z0 - 6)) {
        S.phase = 'idle'; S.t = 14 + Math.random() * 6; train.visible = false; lamps.forEach(l => l.material.color.setHex(0x330000)); stripes.forEach(m => { m.material.opacity = 0; });
      }
    }
  });
};

// Restore the remaining maps' gameplay, not just their old advertised scenery.
GIM.trenches = X => {
  const spots=X.spots(4,{r:1.8,sep:18,pairs:true,maxR:65});
  for (const s of spots) {   // four mortars, to look at
    const g=new THREE.Group();
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.7,.95,.25,10),_gimLam(0x49503d));base.position.y=.125;g.add(base);
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,1.4,10),_gimLam(0x242a23));tube.position.y=.9;tube.rotation.x=-.5;g.add(tube);
    X.put(g,s.x,s.z,s.z>0?0:Math.PI,true);
  }
};

GIM.airport = X => {
  const spots=X.spots(2,{r:3,sep:22,pairs:true,maxR:55});
  X.dbg(spots);
  const rings=spots.map(s=>X.ring(s.x,s.z,5,0xe8bc38,.2));
  spots.forEach((s,i)=>{
    const engine=X.mesh(new THREE.CylinderGeometry(.65,.9,2,12),_gimLam(0x6a7078),s.x+(i%2?1.8:-1.8),1,s.z);
    engine.rotation.z=Math.PI/2;X.addCollider(engine);
    X.mesh(new THREE.BoxGeometry(2.4,.25,1.8),_gimLam(0x3c4148),engine.position.x,.125,s.z);
  });
  X.on((dt,A,t)=>{
    const phase=t%16,active=phase>=4 && phase<9;
    rings.forEach(r=>{r.material.opacity=active?.85:phase<4?.25+.2*Math.sin(t*6):.12;});
    spots.forEach((s,i)=>{if(active)for(const a of A)if(X.near(a,s.x,s.z,5,2.5))a.push((i%2?-1:1)*13*dt,0);});
  });
};

GIM.chernobyl = X => {
  const spots=X.spots(4,{r:2.5,sep:20,maxR:70});X.dbg(spots);
  const rings=spots.map(s=>X.ring(s.x,s.z,6,0x92cf38,.15));
  const gas=spots.map(s=>{X.mesh(new THREE.CylinderGeometry(.9,.9,.12,12),_gimLam(0x41463d),s.x,.08,s.z);return X.mesh(new THREE.CylinderGeometry(.4,1.2,2.5,10,1,true),_gimBasic(0xa5d54a,.12),s.x,1.3,s.z);});
  const cd=new Map();X.onReset(()=>cd.clear());
  X.on((dt,A,t)=>{
    const active=t%18>=4 && t%18<10;
    rings.forEach(r=>{r.material.opacity=active?.8:.15;});
    gas.forEach(g=>{g.material.opacity=active?.28:.04;});
    if(active)for(const s of spots)for(const a of A)if(X.near(a,s.x,s.z,6,2.2) && _gimBeat(cd,a.id,dt,.5))a.hurt(9,'chernobyl_gas');
  });
};

GIM.orbital_station = X => {
  const spots=X.spots(2,{r:2,sep:20,pairs:true,maxR:40});X.dbg(spots.map(s=>({x:s.x+3,z:s.z})));
  const rings=spots.map(s=>X.ring(s.x,s.z,7,0x68d5ff,.25));
  spots.forEach(s=>{for(let i=-2;i<=2;i++)X.mesh(new THREE.BoxGeometry(1.6,.06,.10),_gimLam(0x60798b),s.x,.07,s.z+i*.3);});
  X.on((dt,A,t)=>{
    const active=t%20>=4 && t%20<12;
    rings.forEach(r=>{r.material.opacity=active?.8:.2;});
    if(active)for(const s of spots)for(const a of A){
      const dx=s.x-a.x,dz=s.z-a.z,d=Math.hypot(dx,dz);
      if(d<7 && d>.2 && a.y<4){a.push(dx/d*5*dt,dz/d*5*dt);if(d<1.1)a.lift(8);}
    }
  });
};

GIM.biosphere = X => {
  const spots=X.spots(4,{r:2,sep:16,maxR:50});X.dbg(spots);
  const colors=[0x64ad47,0xe8b85a,0x9ddbec,0xb8cc99],cd=new Map();
  const patches=spots.map(s=>X.disc(s.x,s.z,4,colors[0],.22));
  spots.forEach(s=>X.mesh(new THREE.CylinderGeometry(.6,.6,.16,10),_gimLam(0x798f7a),s.x,.08,s.z));
  X.onReset(()=>cd.clear());
  X.on((dt,A,t)=>{
    const climate=Math.floor(t/16)%4;
    patches.forEach(p=>p.material.color.setHex(colors[climate]));
    for(const s of spots)for(const a of A)if(X.near(a,s.x,s.z,4,2.2)){
      if(climate===0)a.heal(4*dt);
      else if(climate===1)a.push(3*dt,0);
      else if(climate===2)a.slow(.55);
      else if(_gimBeat(cd,a.id,dt,1.8))a.lift(10);
    }
  });
};

GIM.lockdown = X => {
  const spots=X.spots(3,{r:2,sep:18,maxR:50});X.dbg(spots);
  const cd=new Map(),rings=spots.map(s=>X.ring(s.x,s.z,5,0xd83832,.35));
  const scanners=spots.map(s=>{const m=X.mesh(new THREE.BoxGeometry(.12,.06,4.5),_gimBasic(0xe33229,.65),s.x,.10,s.z);return m;});
  X.onReset(()=>cd.clear());
  X.on((dt,A,t)=>{
    const active=t%12>=3 && t%12<7;
    rings.forEach(r=>{r.material.opacity=active?.8:.15;});
    scanners.forEach(m=>{m.rotation.y=t*1.5;m.visible=active || t%12<3;});
    if(active)for(const s of spots)for(const a of A)if(X.near(a,s.x,s.z,5,2) && _gimBeat(cd,a.id,dt,2.5)){
      a.root(450);X.sound('radar_ping',s.x,s.z,.45);
    }
  });
};

GIM.opera = X => {
  const spots=X.spots(2,{r:2,sep:18,pairs:true,maxR:35});X.dbg(spots.map(s=>({x:s.x+4,z:s.z})));
  const rings=spots.map(s=>X.ring(s.x,s.z,1,0xe2bb57,.1)),hit=new Set();
  spots.forEach(s=>{const drum=X.mesh(new THREE.CylinderGeometry(.65,.6,.7,12),_gimLam(0x6e2b32),s.x,.35,s.z);X.addCollider(drum);X.mesh(new THREE.CylinderGeometry(.66,.66,.05,12),_gimLam(0xd9c49a),s.x,.73,s.z);});
  X.onReset(()=>hit.clear());let last=-1;
  X.on((dt,A,t)=>{
    const cycle=Math.floor(t/15),phase=t%15;
    if(cycle!==last){last=cycle;hit.clear();}
    const radius=phase<3?1:1+(phase-3)*5,active=phase>=3 && phase<5.5;
    spots.forEach((s,i)=>{
      rings[i].scale.setScalar(active?radius:1);rings[i].material.opacity=active?.9:phase<3?.3:.05;
      if(active)for(const a of A){const key=i+':'+a.id;if(a.y<.8 && Math.abs(Math.hypot(a.x-s.x,a.z-s.z)-radius)<.8 && !hit.has(key)){hit.add(key);a.hurt(25,'shockwave');a.lift(5);}}
    });
  });
};

GIM.doomsday = X => {
  const spots=X.spots(5,{r:3,sep:18,open:true,maxR:60});X.dbg(spots);
  if(!spots.length)return;
  const rings=spots.map(s=>X.ring(s.x,s.z,3.5,0xff622d,0));
  const meteor=X.mesh(new THREE.IcosahedronGeometry(1.2,0),_gimLam(0x483629),0,35,0);
  X.onReset(()=>{previousImpact=-1;meteor.visible=false;rings.forEach(r=>{r.material.opacity=0;});});
  let previousImpact=-1;
  X.on((dt,A,t)=>{
    const cycle=Math.floor(t/12),phase=t%12,index=cycle%spots.length,s=spots[index];
    rings.forEach((r,i)=>{r.material.opacity=i===index && phase<4?.25+.4*Math.abs(Math.sin(t*6)):0;});
    meteor.visible=phase<4;meteor.position.set(s.x,phase<3?32:Math.max(.5,32*(4-phase)),s.z);
    if(phase>=4 && previousImpact!==cycle){previousImpact=cycle;
      X.fx(s.x,.5,s.z,3.5,0xff6329);X.sound('explosion',s.x,s.z,.8);
      for(const a of A)if(X.near(a,s.x,s.z,3.5,4)){a.hurt(80,'meteor');a.lift(6);}
    }
  });
};

LOOK.blank = (X) => {                                         // a training ground: floodlit, lined, cones out
  const b = X.arena();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) X.tryPut(lkFloodlight(15), sx * (b.halfX - 12), sz * (b.halfZ - 12), 0, 1.2, true);
  const ring = X.ring(0, 0, 11, 0xe8e6d8, 0.75, 0.35, 0.06); X.ring(0, 0, 1.2, 0xe8e6d8, 0.75, 1.2, 0.06);
  X.put(lkLine(b.halfX * 2 - 20, 0.35, 0xe8e6d8, 0.7), 0, 0, 0);
  for (const sz of [-1, 1]) X.put(lkLine(40, 0.3, 0xe6b422, 0.8), 0, sz * 22, 0);
  X.scatter((i) => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const c = lkCone(); c.position.set(k * 1.0, 0, (k % 2) * 0.6); g.add(c); } return g; }, 6, { r: 1.4, sep: 22 });
  X.scatter(() => lkPallets(2, 0x6a6e74, 0x4a5560), 4, { r: 1.2, sep: 24, solid: true });
};

LOOK.urban = (X) => {                                         // an avenue with its furniture: lamps, lights, zebras, a bus stop
  const side = (x, z) => ({ x, z });
  for (const z of [-46, -32, -20, 20, 32, 46]) for (const sx of [-1, 1]) X.tryPut(lkLamp(5.4), sx * 13.4, z, sx > 0 ? Math.PI : 0, 0.5, true);
  for (const x of [-46, -32, -20, 20, 32, 46]) for (const sz of [-1, 1]) X.tryPut(lkLamp(5.4), x, sz * 13.4, sz > 0 ? -Math.PI / 2 : Math.PI / 2, 0.5, true);
  X.put(lkCrosswalk(26, 3.2), 0, 17.5, 0); X.put(lkCrosswalk(26, 3.2), 0, -17.5, 0);
  { const g = lkCrosswalk(26, 3.2); X.put(g, 17.5, 0, Math.PI / 2); const h = lkCrosswalk(26, 3.2); X.put(h, -17.5, 0, Math.PI / 2); }
  for (const [x, z] of [[12.5, 12.5], [-12.5, 12.5], [12.5, -12.5], [-12.5, -12.5]]) X.tryPut(lkTrafficLight(), x, z, Math.atan2(-x, -z), 0.5, true);
  X.scatter(() => lkHydrant(), 5, { r: 0.5, sep: 20, maxR: 70 });
  X.scatter(() => lkBench(), 5, { r: 1.2, sep: 16, maxR: 60 });
  X.scatter(() => lkBin(), 6, { r: 0.5, sep: 14, maxR: 70 });
  X.scatter(() => lkBusStop(), 2, { r: 2.0, sep: 40, maxR: 62, solid: true });
  X.scatter(() => lkPhone(), 2, { r: 0.7, sep: 40, maxR: 60, solid: true });
  X.scatter(() => lkKiosk(), 1, { r: 1.9, sep: 40, maxR: 55, solid: true });
  X.scatter(() => lkPlanter(), 4, { r: 1.3, sep: 22, maxR: 64, solid: true });
  X.scatter(() => lkBillboard(0xd8c8a0), 2, { r: 3.4, sep: 60, minR: 30, maxR: 70, solid: true });
};

LOOK.warehouse = (X) => {                                     // a working floor: forklifts, pallets, painted aisles, a generator
  for (const x of [-34, -22, 22, 34]) X.put(lkLine(60, 0.28, 0xe6b422, 0.85), x, 0, Math.PI / 2);
  for (const z of [-15.5, 15.5]) X.put(lkLine(78, 0.28, 0xe6b422, 0.85), 0, z, 0);
  X.scatter((i) => lkForklift(i % 2 ? 0xe6a31c : 0xd8601a), 3, { r: 1.7, sep: 22, solid: true });
  X.scatter((i) => lkPallets(2 + (i % 3), 0x9a7a4a, [0x7a5a30, 0x6a8a9a, 0xa89060][i % 3]), 9, { r: 1.2, sep: 11, solid: true });
  X.scatter((i) => lkDrums(3 + (i % 2)), 5, { r: 1.2, sep: 16, solid: true });
  X.scatter(() => lkGenerator(), 2, { r: 1.5, sep: 30, solid: true });
  X.scatter(() => lkDumpster(0x3a5a4a), 2, { r: 1.6, sep: 40, solid: true });
};

LOOK.forest = (X) => {                                        // a forest somebody lives in: camps, logs, stumps, signposts
  X.scatter(() => lkCamp(), 2, { r: 4.0, sep: 50, maxR: 70, h: 3 });
  X.scatter((i) => lkLog(3 + (i % 3), 0.4), 10, { r: 1.8, sep: 12, solid: true });
  X.scatter(() => lkStump(), 12, { r: 0.8, sep: 9 });
  X.scatter(() => lkBoulder(0x6e7468, 1.2 + X.rnd() * 0.9), 8, { r: 1.6, sep: 14, solid: true });
  X.scatter(() => lkSign(), 4, { r: 0.8, sep: 36 });
  X.scatter(() => lkLogPile(), 3, { r: 2.0, sep: 40, solid: true });
  X.scatter(() => lkDeadTree(0x3a2e22), 4, { r: 0.8, sep: 22, solid: true });
};

LOOK.vietnam = (X) => {                                       // a firebase gone quiet: a Huey in the grass, paddies, bamboo
  X.scatter(() => lkHuey(), 1, { r: 5.0, sep: 1, maxR: 60, solid: true, h: 3.6 });
  X.scatter(() => lkPaddy(11, 6), 4, { r: 3.8, sep: 22, maxR: 75 });
  X.scatter((i) => lkBamboo(5 + (i % 3)), 14, { r: 1.2, sep: 11 });
  X.scatter((i) => lkSandbags(4 + (i % 3) * 1.5, 3), 5, { r: 2.2, sep: 20, solid: true });
  X.scatter(() => lkDrums(2, [0x4a5a3a, 0x6a5a3a]), 4, { r: 1.0, sep: 25, solid: true });
  X.scatter(() => lkFlag(0xd8201c, 8), 1, { r: 0.6, sep: 1, maxR: 30 });
  X.scatter(() => lkSign(0xc8b890), 3, { r: 0.8, sep: 40 });
};

LOOK.volcano = (X) => {                                       // scorched: black stumps, steam, boulders of cooled rock
  if (X.G.userData.authoredVolcano) return;
  X.scatter(() => lkDeadTree(0x15100c), 12, { r: 0.8, sep: 12, solid: true });
  X.scatter(() => lkSteam(7), 6, { r: 1.2, sep: 26, maxR: 85 });
  X.scatter(() => lkBoulder(0x2a2420, 1.5 + X.rnd()), 10, { r: 2.0, sep: 14, solid: true });
  X.scatter(() => lkCrater(3.2), 5, { r: 3.4, sep: 24, maxR: 85 });
};

LOOK.cyber = (X) => {                                         // neon street: vending machines, hover cars, holo boards, a ramen bar
  const cols = [0x33f0ff, 0xff3cc8, 0xb8ff3c];
  X.scatter((i) => lkNeonBoard(cols[i % 3]), 5, { r: 3.0, sep: 34, maxR: 85, solid: true });
  X.scatter((i) => lkConsole(0x1a1030, cols[i % 3]), 8, { r: 1.2, sep: 16, solid: true });
  X.scatter((i) => lkHover(cols[(i + 1) % 3], cols[i % 3]), 4, { r: 2.4, sep: 28, solid: true });
  X.scatter(() => lkStall(0xff3cc8, 0x33f0ff), 3, { r: 2.2, sep: 34, solid: true });
  X.scatter((i) => lkMast(10, cols[i % 3]), 6, { r: 0.6, sep: 20, solid: true });
};

LOOK.desert = (X) => {                                        // a caravan stop: palms at the wells, bazaar awnings, cairns
  X.scatter(() => lkPalm(), 12, { r: 1.2, sep: 14 });
  X.scatter((i) => lkStall(i % 2 ? 0xc8601a : 0xd8b050, 0xf2ead8), 4, { r: 2.2, sep: 28, solid: true });
  X.scatter(() => lkWell(0xb8a070), 2, { r: 1.6, sep: 50, solid: true });
  X.scatter(() => lkBoulder(0xb8a070, 1.3), 8, { r: 1.6, sep: 14, solid: true });
  X.scatter(() => lkCart(), 2, { r: 2.0, sep: 44, solid: true });
  X.scatter(() => lkCactus(), 8, { r: 0.8, sep: 16 });
  X.scatter(() => lkBanner(0xc8601a, 5), 4, { r: 0.8, sep: 30, solid: true });
};

LOOK.tundra = (X) => {                                        // a research camp in the snow: snowmen, a mast, a sled, drums
  X.scatter(() => lkSnowPine(6), 14, { r: 1.8, sep: 11 });
  X.scatter(() => lkSnowman(), 5, { r: 1.0, sep: 24 });
  X.scatter(() => lkMast(14, 0xfff0d0), 1, { r: 0.8, sep: 1, maxR: 50, solid: true });
  X.scatter(() => lkDrums(3, [0xc83a1a, 0xe8a31c, 0xc83a1a]), 4, { r: 1.2, sep: 28, solid: true });
  X.scatter(() => lkCrater(1.4), 4, { r: 1.6, sep: 26 });                     // the ice-fishing holes
  X.scatter(() => lkBoulder(0xe8eef2, 1.5), 6, { r: 1.8, sep: 18, solid: true });
  X.scatter(() => lkSandbags(3, 2), 2, { r: 1.5, sep: 40 });
};

LOOK.space = (X) => {                                         // the deck of a station: consoles, cryo pods, hatch markings
  X.scatter((i) => lkConsole(0x2a3a4a, i % 2 ? 0x33ddff : 0xffb33a), 10, { r: 1.2, sep: 12, solid: true });
  X.scatter(() => lkPod(), 4, { r: 1.8, sep: 26, solid: true });
  X.scatter(() => { const g = new THREE.Group(); _lkPart(g, new THREE.RingGeometry(1.6, 2.0, 6), _lkB(0xffd23a, 0.8), 0, 0.06, 0).rotation.x = -Math.PI / 2; return g; }, 5, { r: 2.0, sep: 24 });
  X.scatter(() => lkTesla(0x3a4a5a), 2, { r: 1.2, sep: 40, solid: true });
};

LOOK.airport = (X) => {                                       // the apron: trolleys, a fuel truck, a windsock, taxi lines
  X.scatter(() => lkLuggage(), 6, { r: 1.4, sep: 16, solid: true });
  X.scatter(() => lkFuelTruck(), 2, { r: 3.0, sep: 50, solid: true });
  X.scatter(() => lkWindsock(), 1, { r: 0.6, sep: 1 });
  X.scatter(() => lkLine(26, 0.4, 0xf2c81a, 0.85), 3, { r: 0.4, sep: 30, rot: 0 });
  X.scatter(() => lkTrafficLight(0x6a6e74), 3, { r: 0.5, sep: 40 });
  X.scatter(() => lkBarricade(), 6, { r: 1.4, sep: 20, solid: true });
};

LOOK.trenches = (X) => {                                      // no man's land: craters, dead trees, wire, a field gun
  X.scatter(() => lkCrater(2.6 + X.rnd() * 1.6), 14, { r: 3.0, sep: 12, maxR: 100 });
  X.scatter(() => lkDeadTree(), 10, { r: 0.8, sep: 16, solid: true });
  X.scatter(() => lkWire(6), 8, { r: 3.0, sep: 18 });
  X.scatter(() => lkCrateStack(0x6a5a3a, 2), 6, { r: 2.0, sep: 22, solid: true });
  X.scatter(() => lkAAGun(0x5a5a46), 2, { r: 1.8, sep: 50, solid: true });
  X.scatter(() => lkCart(0x5a4a30), 2, { r: 2.0, sep: 40, solid: true });
  X.scatter(() => lkHedgehog(), 6, { r: 1.2, sep: 20, solid: true });
};

LOOK.chernobyl = (X) => {                                     // the zone: a stopped wheel, rusted buses, hazard signs
  X.scatter(() => lkFerris(8.5, 0xc8c8c0), 1, { r: 3.4, sep: 1, minR: 30, maxR: 80, solid: true, h: 3 });
  X.scatter((i) => lkWreck([0x6a4a30, 0x4a5a4a, 0x7a6a40][i % 3]), 5, { r: 2.4, sep: 22, solid: true });
  X.scatter(() => lkSign(0xf2c81a, 0x3a3d40), 8, { r: 0.8, sep: 22 });
  X.scatter(() => lkDrums(3, [0xd8c81a, 0x4a4a46, 0xd8c81a]), 6, { r: 1.2, sep: 20, solid: true });
  X.scatter(() => lkBarricade(0xf4f4f0, 0xc82a1a), 6, { r: 1.4, sep: 24, solid: true });
  X.scatter(() => lkFlag(0xa81c1c, 7), 2, { r: 0.6, sep: 60 });
};

LOOK.refinery = (X) => {                                      // a flare over the plant, tank farm, pipe racks, loading bay
  const fl = X.scatter(() => lkFlare(26), 1, { r: 1.0, sep: 1, minR: 30, maxR: 85, solid: true })[0];
  if (fl) { const f = _gimFlame(1.2, 4.4, 5); f.group.position.set(fl.x, 26.2, fl.z); X.G.add(f.group); X.on((dt, A, t) => f.tick(t)); }
  X.scatter((i) => lkTank(3.2 + (i % 2), 5.5 + (i % 2) * 1.5, 0xb8bcc0, 0xc82a1a), 3, { r: 4.4, sep: 40, solid: true, h: 3 });
  X.scatter(() => lkSphereTank(3.0), 2, { r: 3.6, sep: 50, solid: true, h: 3 });
  X.scatter(() => lkPipeRack(9, 3.4), 4, { r: 4.0, sep: 30, solid: true });
  X.scatter(() => lkFuelTruck(0xd8dcdf), 2, { r: 3.0, sep: 50, solid: true });
  X.scatter(() => lkLine(18, 0.4, 0xe6b422, 0.8), 3, { r: 0.4, sep: 30 });
};

LOOK.skydock = (X) => {                                       // a range: dishes, tanks, mast lights, hazard markings
  X.scatter(() => lkDish(), 3, { r: 2.4, sep: 40, solid: true, h: 3 });
  X.scatter(() => lkSphereTank(2.6, 0xe8ecef), 2, { r: 3.2, sep: 50, solid: true, h: 3 });
  X.scatter((i) => lkMast(12, i % 2 ? 0xfff6c0 : 0xff6a3a), 5, { r: 0.6, sep: 26, solid: true });
  X.scatter(() => lkHazard(10, 0.9), 4, { r: 0.6, sep: 26 });
  X.scatter(() => lkGenerator(0xd8dcdf), 3, { r: 1.5, sep: 34, solid: true });
  X.scatter(() => lkWindsock(), 1, { r: 0.6, sep: 1 });
};

LOOK.sewer = (X) => {                                         // a drain: barrels afloat, caged lamps, pipes, grates
  X.scatter(() => lkDrums(2, [0x4a5a3a, 0x6a5a3a]), 5, { r: 1.2, sep: 14, solid: true });
  X.scatter(() => lkMast(4.2, 0xffd860), 8, { r: 0.5, sep: 12, solid: true });
  X.scatter(() => lkPipeRack(7, 2.4, 0x5a6a60, 0x7a6a3a), 3, { r: 3.2, sep: 28, solid: true });
  X.scatter(() => lkCrateStack(0x5a4a38, 2), 3, { r: 2.0, sep: 24, solid: true });
  X.scatter(() => lkRubble(0x5a5e56), 5, { r: 1.5, sep: 16 });
};

LOOK.gravity_lab = (X) => {                                   // an experiment gone ahead: tesla coils, floating cubes, rigs
  X.scatter(() => lkTesla(), 3, { r: 1.4, sep: 28, solid: true });
  X.scatter((i) => { const g = new THREE.Group(); const c = _lkBox(g, 0.9, 0.9, 0.9, [0xc8d8e8, 0xb08cff, 0x33ddff][i % 3], 0, 2.4 + (i % 4) * 0.6, 0); c.rotation.set(0.5, i, 0.3); return g; }, 10, { r: 1.0, sep: 12 });
  X.scatter((i) => lkConsole(0x1c2a3a, i % 2 ? 0xb08cff : 0x33ddff), 6, { r: 1.2, sep: 18, solid: true });
  X.scatter(() => lkCrateStack(0xc8ccd0, 2), 3, { r: 2.0, sep: 26, solid: true });
};

LOOK.glassworks = (X) => {                                    // a works: furnaces, sand heaps, racked sheets, a ladle cart
  X.scatter(() => lkFurnace(), 2, { r: 3.0, sep: 50, solid: true, h: 3 });
  X.scatter(() => lkSandPile(0xd8c07a, 2.4), 3, { r: 2.6, sep: 26, solid: true });
  X.scatter(() => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) _lkPart(g, new THREE.BoxGeometry(0.1, 2.4, 1.8), _lkB(0x9fdcff, 0.4), -1.0 + k * 0.7, 1.4, 0).rotation.z = 0.2; _lkBox(g, 3.2, 0.2, 2.2, 0x3a3d40, 0, 0.12, 0); return g; }, 4, { r: 2.2, sep: 24, solid: true });
  X.scatter(() => lkDrums(3, [0x6a7078, 0x3a3d40]), 4, { r: 1.2, sep: 24, solid: true });
  X.scatter(() => lkCart(0x4a4a46), 1, { r: 2.2, sep: 1, solid: true });
};

LOOK.carrier = (X) => {                                       // a flight deck: parked jets, a centreline, wires, tractors
  const b = X.arena();
  X.put(lkLine(b.halfZ * 2 - 16, 0.4, 0xf2c81a, 0.9), 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) X.put(lkLine(b.halfZ * 2 - 20, 0.25, 0xe8e6d8, 0.8), sx * (b.halfX - 6), 0, Math.PI / 2);
  for (const z of [-24, -18, -12]) X.put(lkLine(b.halfX * 2 - 10, 0.1, 0x2a2d30, 0.9), 0, z, 0);              // arrestor wires
  X.scatter((i) => lkJet(i % 2 ? 0x7a828a : 0x5a626a), 5, { r: 4.6, sep: 28, solid: true, h: 3 });
  X.scatter(() => lkTruck(0xd8c81a, 0xd8c81a), 2, { r: 3.2, sep: 40, solid: true });
  X.scatter(() => lkCrateStack(0xe8e8e0, 1), 4, { r: 1.8, sep: 22, solid: true });
  X.scatter(() => lkWindsock(), 1, { r: 0.6, sep: 1 });
};

LOOK.overgrowth = (X) => {                                    // taken back: wrecks with moss, trees through the road, vines
  X.scatter(() => { const g = lkWreck(0x5a5a52); const m = _lkBox(g, 1.8, 0.2, 3.4, 0x3a6a2a, 0, 1.55, 0); return g; }, 6, { r: 2.4, sep: 20, solid: true });
  X.scatter(() => lkTreeBroad(0x3a7a2a, 0x4a3422, 1.4), 7, { r: 2.6, sep: 20, solid: true, h: 3 });
  X.scatter(() => lkVineCurtain(5.5), 8, { r: 1.4, sep: 18 });
  X.scatter(() => lkFlowerBed([0xff6a8a, 0xffe23a, 0xc8a0ff]), 7, { r: 1.8, sep: 16 });
  X.scatter(() => lkLamp(5.2, 0x4a5a3a, 0x8a9a6a), 4, { r: 0.5, sep: 30, solid: true });
  X.scatter(() => lkRubble(0x6a6e60), 6, { r: 1.5, sep: 16 });
};

LOOK.orbital_station = (X) => {
  X.scatter((i) => lkConsole(0x2a3a4a, i % 2 ? 0x33ddff : 0x7aff9a), 8, { r: 1.2, sep: 14, solid: true });
  X.scatter(() => lkSolar(), 3, { r: 3.4, sep: 30, solid: true });
  X.scatter(() => lkPod(0xb8c4d0, 0xffb33a), 3, { r: 1.8, sep: 26, solid: true });
  X.scatter(() => lkCrateStack(0xc8ccd0, 2), 3, { r: 2.0, sep: 22, solid: true });
};

LOOK.foundry = (X) => {                                       // heavy industry: ingots, a chimney, anvils, a crucible cart
  X.scatter(() => lkIngots(), 7, { r: 1.6, sep: 16, solid: true });
  X.scatter(() => lkChimney(18), 2, { r: 2.2, sep: 60, minR: 30, solid: true, h: 3 });
  X.scatter(() => lkAnvil(), 4, { r: 1.2, sep: 24, solid: true });
  X.scatter(() => lkCart(0x3a3a3e), 2, { r: 2.0, sep: 40, solid: true });
  X.scatter(() => lkDrums(3, [0xd8601a, 0x3a3d40]), 4, { r: 1.2, sep: 22, solid: true });
  X.scatter(() => lkHazard(10, 0.9), 4, { r: 0.6, sep: 24 });
};

LOOK.carnival = (X) => {                                      // a fair: striped stalls, balloons, popcorn, an entrance arch
  X.scatter((i) => lkStall(i % 2 ? 0xd82a2a : 0x2a6ad8, 0xf6f4ea), 8, { r: 2.4, sep: 18, solid: true });
  X.scatter(() => lkBalloons(5 + (X.rnd() * 3 | 0)), 8, { r: 0.8, sep: 16 });
  X.scatter(() => lkPopcorn(), 3, { r: 1.2, sep: 30, solid: true });
  X.scatter(() => lkLamp(4.6, 0x6a2a8a, 0xffd23a), 8, { r: 0.5, sep: 18, solid: true });
  X.scatter(() => lkBench(0xd8a02a), 4, { r: 1.2, sep: 22 });
  X.scatter(() => lkBin(0xd82a2a), 4, { r: 0.5, sep: 20 });
};

LOOK.biosphere = (X) => {                                     // four climates under glass: palms, cacti, snowpines, rocks
  const mk = (x, z) => x < 0 ? (z > 0 ? lkPalm() : lkSnowPine(5)) : (z > 0 ? lkCactus() : lkBoulder(0x6a5a46, 1.2));
  for (let i = 0; i < 24; i++) {
    const s = X.spots(1, { r: 1.8, sep: 1, edge: 10 })[0]; if (!s) break;
    X.put(mk(s.x, s.z), s.x, s.z, X.rnd() * 6.28, false);
  }
  X.scatter(() => lkBench(0x6a5a3a), 4, { r: 1.2, sep: 30 });
  X.scatter(() => lkConsole(0x1c3a2a, 0x7aff9a), 4, { r: 1.2, sep: 30, solid: true });
};

LOOK.lockdown = (X) => {                                      // a yard: hoops, laundry, wire, floodlights
  X.scatter(() => lkHoop(), 2, { r: 1.2, sep: 20, solid: true });
  X.scatter(() => lkLaundry(), 3, { r: 1.2, sep: 20, solid: true });
  X.scatter(() => lkMast(9, 0xfffbe0), 4, { r: 0.6, sep: 26, solid: true });
  X.scatter(() => lkWire(8, 0x8a8e94), 5, { r: 3.0, sep: 18 });
  X.scatter(() => lkBench(0x6a6e74), 4, { r: 1.2, sep: 18 });
};

LOOK.studio = (X) => {                                        // a soundstage: lamps on stands, chairs, a dolly, an ON AIR sign
  X.scatter(() => lkLightStand(), 10, { r: 0.8, sep: 12, solid: true });
  X.scatter(() => lkChair(), 6, { r: 0.7, sep: 16 });
  X.scatter(() => lkCamDolly(), 2, { r: 1.2, sep: 40, solid: true });
  X.scatter(() => lkOnAir(), 1, { r: 1.4, sep: 1, solid: true, h: 3 });
  X.scatter((i) => lkCrateStack(i % 2 ? 0x3a3a46 : 0x8a6a3a, 2), 4, { r: 2.0, sep: 22, solid: true });
  X.scatter(() => lkCactus(), 3, { r: 0.8, sep: 30 });
};

LOOK.temple = (X) => {                                        // a shrine: braziers lit, guardians, banners, obelisks
  X.scatter(() => lkBrazier(true), 12, { r: 0.8, sep: 12, solid: true });
  X.scatter(() => lkStatue(), 6, { r: 1.2, sep: 20, solid: true });
  X.scatter((i) => lkBanner(i % 2 ? 0xa81c1c : 0x1c4a8a, 5.5), 6, { r: 0.8, sep: 22, solid: true });
  X.scatter(() => lkObelisk(), 3, { r: 1.2, sep: 34, solid: true, h: 3 });
  X.scatter(() => lkRubble(0x8a8478), 6, { r: 1.5, sep: 16 });
};

LOOK.holiday = (X) => {                                       // a Christmas village: snowmen, candy canes, presents, pines
  X.scatter(() => lkSnowman(), 7, { r: 1.0, sep: 18 });
  X.scatter(() => lkCandy(), 12, { r: 0.4, sep: 14, solid: true });
  X.scatter((i) => lkGift([0xd82a2a, 0x2a8a3a, 0x2a5ad8][i % 3], 0xe8c84a), 8, { r: 0.8, sep: 16 });
  X.scatter(() => lkSnowPine(6), 10, { r: 1.8, sep: 16, solid: true });
  X.scatter(() => lkLamp(4.6, 0x8a1c1c, 0xffd860), 8, { r: 0.5, sep: 20, solid: true });
  X.scatter(() => lkBench(0x6a3a22), 4, { r: 1.2, sep: 26 });
};

LOOK.labyrinth = (X) => {                                     // a ruin: torches in the passages, statues at the turnings
  X.scatter(() => lkBrazier(true), 14, { r: 0.8, sep: 12, solid: true });
  X.scatter(() => lkStatue(0x8a9484, 0x5a645a), 4, { r: 1.2, sep: 30, solid: true });
  X.scatter(() => lkRubble(0x7a7e72), 8, { r: 1.5, sep: 16 });
};

LOOK.arena = (X) => {                                         // a stadium: pitch markings, goals, floodlights, a scoreboard
  const b = X.arena();
  X.ring(0, 0, 11, 0xf4f4f0, 0.85, 0.35, 0.06); X.ring(0, 0, 0.9, 0xf4f4f0, 0.85, 0.9, 0.06);
  X.put(lkLine(b.halfX * 1.7, 0.35, 0xf4f4f0, 0.85), 0, 0, 0);
  for (const sz of [-1, 1]) {
    X.put(lkLine(40, 0.35, 0xf4f4f0, 0.85), 0, sz * (b.halfZ - 22), 0);
    X.put(lkLine(18, 0.35, 0xf4f4f0, 0.85), -20, sz * (b.halfZ - 31), Math.PI / 2); X.put(lkLine(18, 0.35, 0xf4f4f0, 0.85), 20, sz * (b.halfZ - 31), Math.PI / 2);
    X.tryPut(lkGoal(), 0, sz * (b.halfZ - 16), 0, 3.0, false);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) X.tryPut(lkFloodlight(18), sx * (b.halfX - 14), sz * (b.halfZ - 14), 0, 1.2, true);
  X.scatter(() => lkBench(0xd8601a), 4, { r: 1.2, sep: 40, minR: 30 });
};

LOOK.opera = (X) => {                                         // the house: stalls of seats, a piano, curtains
  X.scatter(() => lkSeats(3, 6), 8, { r: 3.0, sep: 12, solid: true });
  X.scatter(() => lkPiano(), 1, { r: 1.6, sep: 1, solid: true });
  X.scatter(() => lkCurtain(8, 6), 2, { r: 4.0, sep: 30, solid: true, h: 3 });
  X.scatter(() => lkLamp(4.2, 0xb8902a, 0xffe8a0), 6, { r: 0.5, sep: 14, solid: true });
};

LOOK.doomsday = (X) => {                                      // the morning after: burnt wrecks, rubble, barrel fires
  X.scatter((i) => lkWreck(0x2a2420), 6, { r: 2.4, sep: 20, solid: true });
  X.scatter(() => lkRubble(0x6a6660), 10, { r: 1.5, sep: 14 });
  X.scatter(() => lkBurnBarrel(true), 7, { r: 0.6, sep: 18, solid: true });
  X.scatter(() => lkLamp(5.2, 0x3a3228, 0x6a5a3a), 4, { r: 0.5, sep: 30 });
  X.scatter(() => lkDeadTree(0x1c1814), 4, { r: 0.8, sep: 26, solid: true });
};

LOOK.train = (X) => {                                         // a terminal: clock, signals, luggage, gates, masts
  X.scatter(() => lkClockPost(), 2, { r: 0.8, sep: 40, solid: true });
  X.scatter(() => lkLuggage(), 6, { r: 1.4, sep: 18, solid: true });
  X.scatter(() => lkTicketGate(), 6, { r: 0.8, sep: 12, solid: true });
  X.scatter(() => lkCatenary(7.5), 8, { r: 0.6, sep: 20, solid: true });
  X.scatter((i) => lkMast(5, i % 2 ? 0xff2a1a : 0x2aff4a), 4, { r: 0.5, sep: 30, solid: true });
};

LOOK.dreamscape = (X) => {                                    // a dream: doors that go nowhere, pawns, balloons, a clock
  X.scatter((i) => lkDoor([0x8a3a2a, 0x2a5a8a, 0xd8a02a][i % 3]), 7, { r: 1.4, sep: 22, solid: true });
  X.scatter(() => lkChessPawn(), 4, { r: 1.5, sep: 30, solid: true });
  X.scatter(() => lkBalloons(7), 8, { r: 0.8, sep: 20 });
  X.scatter(() => lkClockPost(), 3, { r: 0.8, sep: 40, solid: true });
};

LOOK.pearl_harbor = (X) => {                                    // Oahu: palms, tank farm, AA guns, flags, jeeps
  X.scatter(() => lkPalm(), 10, { r: 1.2, sep: 14 });
  X.scatter(() => lkTank(3.4, 6, 0xc8ccd0, 0x6a6e74), 3, { r: 4.4, sep: 40, solid: true, h: 3 });
  X.scatter(() => lkAAGun(), 4, { r: 1.8, sep: 36, solid: true });
  X.scatter(() => lkFlag(0xf2f2f2, 10), 3, { r: 0.6, sep: 50 });
  X.scatter(() => lkJeep(0x5a6a3a), 3, { r: 2.2, sep: 36, solid: true });
  X.scatter(() => lkSandbags(5, 3), 4, { r: 2.2, sep: 28, solid: true });
  X.scatter(() => lkCrateStack(0x5a6a3a, 3), 4, { r: 2.0, sep: 24, solid: true });
};

LOOK.titanic = (X) => {                                       // a liner: deck chairs, lifeboats on davits, bollards
  X.scatter(() => lkDeckChair(), 10, { r: 1.0, sep: 9 });
  X.scatter(() => lkLifeboat(), 4, { r: 3.4, sep: 26, solid: true, h: 3 });
  X.scatter(() => lkDrums(1, [0x2a2d30]), 6, { r: 0.8, sep: 16 });
  X.scatter(() => lkLamp(3.8, 0xb8902a, 0xffe8a0), 6, { r: 0.5, sep: 20, solid: true });
};

LOOK.supermarket = (X) => {                                   // a store: stocked shelving, hung signs, basket stacks, freezers
  X.scatter((i) => lkShelf(5, i % 2 ? [0xd82a2a, 0xe8c82a, 0xe8e8e0] : [0x2a8ad8, 0x3aa84a, 0xe8e8e0]), 12, { r: 3.0, sep: 9, solid: true });
  X.scatter((i) => lkSignHang([0xd82a2a, 0xe8c82a, 0x2a8ad8][i % 3]), 8, { r: 1.0, sep: 14 });
  X.scatter(() => { const g = new THREE.Group(); for (let k = 0; k < 4; k++) _lkBox(g, 0.7, 0.3, 0.5, [0xd82a2a, 0x2a6ad8][k % 2], 0, 0.25 + k * 0.3, 0); return g; }, 4, { r: 0.8, sep: 22, solid: true });
  X.scatter(() => { const g = new THREE.Group(); _lkBox(g, 2.8, 1.0, 1.2, 0xe8f0f4, 0, 0.5, 0); _lkPart(g, new THREE.BoxGeometry(2.6, 0.06, 1.0), _lkB(0xbfe8f4, 0.6), 0, 1.02, 0); return g; }, 3, { r: 1.8, sep: 26, solid: true });
};

LOOK.pyongyang = (X) => {                                     // the capital: flags, billboards, flower beds, stands
  X.scatter(() => lkFlag(0xc81c1c, 11), 8, { r: 0.6, sep: 20, solid: true });
  X.scatter(() => lkBillboard(0xc81c1c, 0x3a3d40, 8, 3.6, 4), 4, { r: 3.6, sep: 40, minR: 20, solid: true });
  X.scatter(() => lkFlowerBed([0xff4a6a, 0xffd23a, 0xffffff]), 6, { r: 1.8, sep: 24 });
  X.scatter(() => lkSeats(3, 10, 0x8a1c1c), 2, { r: 5.0, sep: 60, solid: true });
  X.scatter(() => lkLamp(6, 0x6a6e74, 0xfff0b0), 6, { r: 0.5, sep: 24, solid: true });
};

LOOK.traffic_cone_republic = (X) => {                           // the republic: cones in their hundreds, barricades, signs
  for (const sz of [-1, 1]) for (let i = 0; i < 16; i++) { const c = lkCone(); X.tryPut(c, -24 + i * 3.2, sz * 31, 0, 0.3, false); }
  for (let i = 0; i < 14; i++) { const c = lkCone(); X.tryPut(c, 56 + (i % 2) * 1.2, -30 + i * 4.2, 0, 0.3, false); X.tryPut(lkCone(), -56 - (i % 2) * 1.2, -30 + i * 4.2, 0, 0.3, false); }
  X.scatter(() => lkBarricade(), 8, { r: 1.4, sep: 16, solid: true });
  X.scatter(() => lkRoadSign(), 8, { r: 0.7, sep: 20, solid: true });
  X.scatter(() => lkArrowBoard(), 2, { r: 1.6, sep: 50, solid: true });
  X.scatter(() => lkLamp(5.6, 0xe8782a, 0xfff0b0), 6, { r: 0.5, sep: 26, solid: true });
};

LOOK.flying_moai = (X) => {                                   // an island of stone: small moai, tiki torches, palms
  X.scatter((i) => lkMoaiSmall(0x7d756a, 0.7 + (i % 3) * 0.2), 8, { r: 1.6, sep: 16, solid: true });
  X.scatter(() => lkTorch(0x5a3a22), 10, { r: 0.4, sep: 14, solid: true });
  X.scatter(() => lkPalm(0x8a6a3a, 0x3a9a8a), 7, { r: 1.2, sep: 18 });
  X.scatter(() => lkBoulder(0x948e80, 1.4), 6, { r: 1.6, sep: 18, solid: true });
};

LOOK.big_arena = (X) => {                                     // a fortress yard: banners, braziers, carts, wells, a catapult
  X.scatter((i) => lkBanner(i % 2 ? 0xa81c1c : 0x1c4a8a, 6), 8, { r: 0.8, sep: 26, solid: true });
  X.scatter(() => lkBrazier(true), 10, { r: 0.8, sep: 20, solid: true });
  X.scatter(() => lkCart(), 3, { r: 2.0, sep: 40, solid: true });
  X.scatter(() => lkWell(), 2, { r: 1.6, sep: 60, solid: true });
  X.scatter(() => lkCatapult(), 2, { r: 2.6, sep: 70, solid: true });
  X.scatter(() => lkCrateStack(0x7a6a4a, 2), 4, { r: 2.0, sep: 30, solid: true });
};

LOOK.super_arena = (X) => {                                   // two bases: tents, masts, flags, helipads, trucks, drums
  X.scatter(() => lkTentMil(), 8, { r: 3.4, sep: 22, solid: true });
  X.scatter(() => lkMast(18, 0xff3a2a), 3, { r: 0.6, sep: 70, solid: true });
  X.scatter(() => lkFlag(0x2a5aa8, 12), 2, { r: 0.6, sep: 100, solid: true });
  X.scatter(() => lkHelipad(6), 2, { r: 6.2, sep: 80 });
  X.scatter(() => lkJeep(0x5a6a3a), 4, { r: 2.2, sep: 34, solid: true });
  X.scatter(() => lkTruck(), 2, { r: 3.4, sep: 60, solid: true });
  X.scatter(() => lkDrums(3, [0x4a5a3a, 0x6a5a3a]), 6, { r: 1.2, sep: 24, solid: true });
  X.scatter(() => lkHedgehog(), 8, { r: 1.2, sep: 20, solid: true });
};

Object.assign(WEAR_MAP_TWEAK, {
  trenches: { grime: 1.2, scorch: 2.4, rubble: 1.4 }, pearl_harbor: { scorch: 2, grime: 1.1 },
  chernobyl: { grime: 1.2, crack: 1.3, rubble: 1.3, tint: 'moss' }, doomsday: { scorch: 2, rubble: 1.5, crack: 1.3 },
  lockdown: { grime: 1.15, scorch: 1.6 }, labyrinth: { grime: 1.2, tint: 'moss', crack: 1.3 }, sewer: { grime: 1.3, stain: 1.4, tint: 'moss' },
  foundry: { scorch: 1.4 }, refinery: { stain: 1.3, scorch: 1.3 }, urban: { scorch: 1.5 }, overgrowth: { tint: 'moss', grime: 1.2 },
  biosphere: { grime: .7, crack: .6 }, temple: { crack: 1.3, rubble: 1.2 }, vietnam: { scorch: 1.8, tint: 'moss' }, forest: { tint: 'moss' },
  big_arena: { scorch: 1.4, rubble: 1.2 }, super_arena: { scorch: 1.2 },
  glassworks: { grime: .8, crack: 1.3 },
});

Object.assign(WEAR_UNTHEMED, {
  storm_pier: 'industrial', cargo_belts: 'industrial', laser_vault: 'space', gale_peaks: 'nature', magma_rise: 'fire',
});

// The sixteen sketches (gb_…): blocks on a numbered grid.
for (const id of GB_MAP_IDS) OLD_MAPS[id] = () => { _gbBuild(id, _GB_SPEC[id]); _gridDress(id); };

// The oldest of them all, CLASSIC: a pale floor, a diamond in the middle, low walls round it, and a walled pocket at each start.
OLD_MAPS.blank = () => {
  const name = 'blank', size = 172, half = size / 2 - 6, s = 1.15, white = 0xffffff, soft = 0xf7f7f7, pale = 0xe8edf2, dice = Math.random;
  registerMap(name);
  Math.random = _thRng('grid:' + name);   // the clutter is scattered with dice, and has to lie in the same places on every machine
  try {
    addGridConceptGround(name, size);
    addGridPerimeter(name, half, 12);
    const wall = (x, z, w, d, turn = 0, h = 7.2, color = white) => addMapBox(name, x * s, h / 2, z * s, w * s, h, d * s, color, turn);
    for (const side of [-1, 1]) {   // two ways out of each start, and no line of sight from one to the other
      const x = side * (half / s - 14);
      wall(x, 0, 3.4, 32, 0, 8.4, soft);
      wall(x + side * 9, -15, 18, 3.2, 0, 7.6, soft); wall(x + side * 9, 15, 18, 3.2, 0, 7.6, soft);
      wall(x - side * 12, 0, 3.2, 18, 0, 6.8);
    }
    wall(0, 0, 14, 14, Math.PI / 4, 5.8, pale);
    for (const [x, z] of [[-30, -24], [30, 24], [-30, 24], [30, -24]]) wall(x, z, 17, 5.5, 0, 4.8);
    for (const [x, z] of [[0, -38], [0, 38], [-44, 0], [44, 0]]) wall(x, z, z ? 28 : 4.5, z ? 4.5 : 28, 0, 4.2, soft);
    for (const [x, z] of [[-18, 0], [18, 0], [0, -18], [0, 18]]) wall(x, z, z ? 18 : 4, z ? 4 : 18, 0, 6.6);
    addGridRamps(name, s);
    addGridLedges(name, s);
    addGridRampField(name, half, s);
    addGridClutter(name, half, s);
    for (const [side, color] of [[-1, 0xe9f2ff], [1, 0xffeeee]]) addMapBox(name, side * (half / s - 10) * s, 0.04, 0, 7 * s, 0.08, 24 * s, color);
  } finally { Math.random = dice; }
};

// Two of them do something of their own while you play.
const OLD_MAP_EFFECTS = {
  // DOOMSDAY: every couple of seconds a block comes down somewhere. Within three metres it takes 120 off a bot, and you are dead.
  doomsday() {
    const shape = [new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshLambertMaterial({ color: 0x6a4a3a })];
    let wait = 2; const blocks = [], drop = b => { b.mesh.removeFromParent(); blocks.splice(blocks.indexOf(b), 1); };
    return {
      reset() { while (blocks.length) drop(blocks[0]); wait = 2; },
      update(dt) {
        wait -= dt;
        if (wait <= 0) {
          wait = 1.5 + Math.random() * 1.5;
          const mesh = new THREE.Mesh(...shape);
          mesh.position.set((Math.random() - 0.5) * 60, 25, (Math.random() - 0.5) * 60);
          MAP_GROUPS.doomsday.add(mesh); blocks.push({ mesh, vy: 0, lies: 0 });
        }
        for (const b of blocks.slice()) {
          if (b.lies) { if ((b.lies += dt) > 4) drop(b); continue; }
          const p = b.mesh.position; b.vy -= 28 * dt; p.y += b.vy * dt; b.mesh.rotation.x += dt * 2; b.mesh.rotation.y += dt * 3;
          if (p.y > 0.75) continue;
          p.y = 0.75; b.lies = 0.001;
          if (!isDead && Math.hypot(camera.position.x - p.x, camera.position.z - p.z) < 3) applyBotDamageToPlayer('debris', null);
          for (const bot of gameBots) if (!bot.dead && Math.hypot(bot.x - p.x, bot.z - p.z) < 3) {
            bot.hp -= 120;
            const body = remoteMeshes[bot.id]; if (body) { trackTotalDamage(bot.id, 120, body); spawnHitParticle(body.position.clone().setY(1)); }
            if (bot.hp <= 0) killBotByHazard(bot, 'debris');
          }
        }
      },
    };
  },
  // BIOSPHERE: jungle, desert, frost and clear sky take turns, seven and a half seconds each.
  biosphere() {
    const skies = [0x4a8a3a, 0xddbb66, 0xddeeff, 0x88aacc]; let t = 0, now = -1;
    return {
      reset() { t = 0; now = -1; },
      update(dt) { t = (t + dt) % 30; const i = Math.floor(t / 7.5); if (i !== now) { now = i; scene.background?.setHex?.(skies[i]); } },
    };
  },
};

// Puts one of them on the list. Its steps, when it is built (map-loader.js), are those of the game's own maps: layout, theme (houses, props, scenery), flat shading,
// one surface over everything. What a map gets the first time it is PLAYED (upgradeOldMap: gimmicks, cover, wear) comes after that, as for every map.
function buildOldMap(id) {
  if (MAP_GROUPS[id] || !(OLD_MAPS[id] || _BESPOKE[id])) return;
  registerMap(id);
  MAP_GROUPS[id]._old = true;
  planMap(id, () => OLD_MAPS[id]?.(), () => themeOldMap(id),
    () => { if (DUEL_ONLY_MAPS.has(id)) _duelFinish(id); },
    () => {
      if (!OLD_MAP_EFFECTS[id]) return;
      const before = MAP_MECH[id], own = OLD_MAP_EFFECTS[id]();
      MAP_MECH[id] = { reset() { before?.reset(); own.reset(); }, update(dt) { before?.update(dt); own.update(dt); } };
    },
    () => { flatShadeMap(MAP_GROUPS[id]); weatherMapGroup(MAP_GROUPS[id]); });
}

// ── 🧱 Cover that refuses to be placed inside something else (#66) ──────────
// Every one of the mechanic maps grew by hand, and hand-picked coordinates
// checked against hand-picked neighbours is exactly how a 1.2 m wall ends up
// showing 0.3 m of itself, a container swallows a crate whole, and a staircase
// gets sealed by the cover added three lines later. All three happened.
//
// MAP_COLLIDERS already holds everything placed so far on this map, so the
// check is cheap and it is the same test an audit would run afterwards: if the
// new box would lose (or take) more than 45% of the smaller volume, it is not
// placed at all. Returning null rather than nudging is deliberate — a piece of
// cover that cannot go where the layout wants it is better absent than moved
// somewhere nobody designed.
function addClearBox(mapName, x, y, z, w, h, d, color, rotY = 0) {
  const cols = MAP_COLLIDERS[mapName] || [];
  // A turned box's axis-aligned extent is wider than the box; test with that.
  const sn = rotY ? Math.abs(Math.sin(rotY)) : 0, cs = rotY ? Math.abs(Math.cos(rotY)) : 1;
  const ex = (w / 2) * cs + (d / 2) * sn, ez = (w / 2) * sn + (d / 2) * cs, ey = h / 2;
  const nx0 = x - ex, nx1 = x + ex, ny0 = y - ey, ny1 = y + ey, nz0 = z - ez, nz1 = z + ez;
  const vol = (nx1 - nx0) * (ny1 - ny0) * (nz1 - nz0);
  for (const b of cols) {
    const ox = Math.min(nx1, b.max.x) - Math.max(nx0, b.min.x);
    if (ox <= 0) continue;
    const oy = Math.min(ny1, b.max.y) - Math.max(ny0, b.min.y);
    if (oy <= 0) continue;
    const oz = Math.min(nz1, b.max.z) - Math.max(nz0, b.min.z);
    if (oz <= 0) continue;
    const bv = (b.max.x - b.min.x) * (b.max.y - b.min.y) * (b.max.z - b.min.z);
    if (ox * oy * oz > 0.45 * Math.min(vol, bv)) return null;
  }
  return addMapBox(mapName, x, y, z, w, h, d, color, rotY);
}
function buildOilBarrel(){
  const g=new THREE.Group();g.name='oil-barrel';
  const paint=new THREE.MeshPhongMaterial({color:0x932f24,specular:0x757575,shininess:38});
  const steel=new THREE.MeshPhongMaterial({color:0x3f454b,specular:0xb9c4cf,shininess:85});
  const lid=new THREE.MeshPhongMaterial({color:0x677078,specular:0xaab2bc,shininess:65});
  const part=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m;};
  part(new THREE.CylinderGeometry(.585,.585,1.32,12),paint,0,.69,0);
  for(const y of [.065,.39,.99,1.335]){
    const hoop=part(new THREE.TorusGeometry(.591,.034,4,12),steel,0,y,0);hoop.rotation.x=Math.PI/2;
  }
  part(new THREE.CylinderGeometry(.565,.565,.035,12),lid,0,1.365,0);
  part(new THREE.CylinderGeometry(.078,.078,.038,6),steel,.23,1.399,.12);
  part(new THREE.BoxGeometry(.09,.012,.014),lid,.23,1.422,.12);
  part(new THREE.CylinderGeometry(.039,.039,.026,6),steel,-.25,1.393,-.16);
  const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');
  c.fillStyle='#ddd9c6';c.fillRect(0,0,256,256);c.fillStyle='#21262b';c.fillRect(8,8,240,240);c.fillStyle='#e9b83b';
  c.beginPath();c.moveTo(128,20);c.lineTo(216,108);c.lineTo(128,196);c.lineTo(40,108);c.closePath();c.fill();
  c.fillStyle='#21262b';c.beginPath();c.moveTo(128,48);c.bezierCurveTo(148,80,173,96,157,129);c.bezierCurveTo(145,157,109,158,98,132);c.bezierCurveTo(82,107,112,88,110,73);c.lineTo(128,96);c.closePath();c.fill();
  c.fillStyle='#eee9da';c.font='bold 37px Arial';c.textAlign='center';c.fillText('OIL',128,236);
  const texture=new THREE.CanvasTexture(cv);texture.colorSpace=THREE.SRGBColorSpace;
  part(new THREE.CylinderGeometry(.598,.598,.65,8,1,true,-.56,1.12),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}),0,.72,0);
  return g;
}
function addExplosiveBarrel(mapName, x, z, color = 0xb52b20, kind = 'barrel') {
  const barrel = kind === 'oil' ? buildOilBarrel() : new THREE.Group();
  if (kind !== 'oil') {
  const body = new THREE.Mesh(kind === 'crate' ? new THREE.BoxGeometry(1.4, 1.4, 1.4) : new THREE.CylinderGeometry(0.62, 0.62, 1.25, 14), new THREE.MeshLambertMaterial({ color }));
  body.position.y = 0.72;
  barrel.add(body);
  const bandMat = new THREE.MeshBasicMaterial({ color: 0xffcc33 });
  [-0.34, 0.34].forEach(y => {
    const band = new THREE.Mesh(kind === 'crate' ? new THREE.BoxGeometry(1.44, 0.1, 1.44) : new THREE.TorusGeometry(0.63, 0.035, 5, 14), bandMat);
    if (kind !== 'crate') band.rotation.x = Math.PI / 2;
    band.position.y = 0.72 + y;
    barrel.add(band);
  });
  const label = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.025), bandMat);
  label.position.set(0, 0.74, kind === 'crate' ? 0.715 : 0.63);
  label.rotation.z = Math.PI / 4; barrel.add(label);
  }
  barrel.position.set(x, 0, z);
  MAP_GROUPS[mapName].add(barrel);
  barrel.updateMatrixWorld(true);
  const collider=new THREE.Box3().setFromObject(barrel);
  collider.surfaceKind=kind==='crate'?'wood':'metal';
  MAP_COLLIDERS[mapName].push(collider);
  const dest = {
    mesh: barrel, hp: 60, maxHp: 60, type: 'explosive_barrel', mapName,
    propId: `${mapName}:${x}:${z}`, kind,
    colliderRef: MAP_COLLIDERS[mapName][MAP_COLLIDERS[mapName].length - 1],
    onDestroy: opts => detonateMapProp(mapName, new THREE.Vector3(x, 0.8, z), opts),
  };
  mapDestructibles.push(dest); return dest;
}
function detonateMapProp(mapName, origin, opts = {}) {
  if (mapName !== activeMapName) return;
  spawnExplosion(origin);
  spawnAbilityAOEFX(origin, 7, 0xff7722);
  playSoundEvent('explosion', { position: origin, volume: 1, minGap: 60 });
  if (!opts.remote) {
    for (const [pid, mesh] of Object.entries(remoteMeshes)) {
      const target = mesh.position.clone(); target.y += 1;
      const damage = mapBlastDamage(origin, target);
      if (damage) emitHit(pid, `barrel_${myId}_${Date.now()}_${origin.x}_${origin.z}_${pid}`, 'explosive_barrel', target, false, { damageOverride: damage });
    }
  }
  // PvP victims receive the shooter's normal hit event; never subtract twice on the relay.
  if (!opts.remote && opts.ownerId !== myId) {
    const damage = mapBlastDamage(origin, camera.position);
    if (damage) applyBotDamageToPlayer('explosive_barrel', opts.ownerId || null, damage);
  }
  for (const dest of mapDestructibles) {
    if (dest.mapName !== mapName || dest.hp <= 0 || (!dest.structureKind && dest.type !== 'explosive_barrel')) continue;
    const target = dest.colliderRef ? dest.colliderRef.clampPoint(origin,new THREE.Vector3()) : dest.mesh.position.clone().add(new THREE.Vector3(0,.8,0));
    const damage = mapBlastDamage(origin, target, dest.colliderRef);
    if (damage) damageDestructible(dest, damage, {...opts,weaponId:'explosive_barrel'});
  }
}

// ── Generated layouts (white grid concepts) ───────────────────────────────
// 🛝 Every grid map gets a pair of 45-degree ramps, 180 degrees apart so neither
// team has the better one. Each archetype fills its middle differently, so the
// spot is searched for rather than fixed: the first place in a fixed order of
// candidates where the ramp, its landing and a body's width around them are
// clear of every wall, and the mirrored twin is too.
// A rectangle clear check shared by the ramp and ledge placers below: no
// collider taller than a curb anywhere inside it.
function _gridSpotFree(name, r) {
  return !MAP_COLLIDERS[name].some(b => b.max.y > 0.2 && b.max.x > r.minX && b.min.x < r.maxX && b.max.z > r.minZ && b.min.z < r.maxZ);
}
