// THE WALLS NEARBY. wallColliders holds every wall of the map, up to two thousand of them; who asks for the floor under a foot or for what stands
// between two people needs a handful. They are kept here by squares of ground, so that nobody goes through all of them a few hundred times a frame.
//
//   wallsAt(x, z)                 the walls that are within a metre of there, and perhaps a few more: look at each as before
//   wallsAlong(x1, z1, x2, z2)    those along a line over the ground. One list, used again by the next one who asks: be done with it by then
//
// wallColliders stays what it was: anybody may put a wall in, take one out or move one. That is noticed at the next question (one more, one less) or
// at the start of the next frame (lookAtWalls: a wall that moves is from then on in every list).
const _walls = { of: null, n: -1, first: null, last: null, list: [], at: new Float64Array(0), squares: new Map(), all: [], moving: new Set(), stamp: 0 };
const WALL_SQUARE = 6, WALL_REACH = 1.1;      // metres; the reach is more than anybody's radius
const _wallKey = (i, j) => i * 100003 + j;
function _sortWalls() {
  const W = _walls, n = wallColliders.length, sq = v => Math.floor(v / WALL_SQUARE);
  if (W.of !== activeMapName) W.moving.clear();
  Object.assign(W, { of: activeMapName, n, first: wallColliders[0], last: wallColliders[n - 1], list: wallColliders.slice(), at: new Float64Array(n * 4), squares: new Map(), all: [] });
  const placed = [];
  W.list.forEach((box, k) => {
    const { min, max } = box;
    W.at.set([min.x, max.x, min.z, max.z], k * 4);
    const i0 = sq(min.x - WALL_REACH), i1 = sq(max.x + WALL_REACH), j0 = sq(min.z - WALL_REACH), j1 = sq(max.z + WALL_REACH);
    if (W.moving.has(box) || !((i1 - i0 + 1) * (j1 - j0 + 1) <= 600)) W.all.push(box);      // (it moves, or it is as big as the map)
    else placed.push([box, i0, i1, j0, j1]);
  });
  for (const [box, i0, i1, j0, j1] of placed) for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = _wallKey(i, j), here = W.squares.get(k);
    if (here) here.push(box); else W.squares.set(k, [...W.all, box]);
  }
}
function lookAtWalls() {
  const W = _walls, n = wallColliders.length;
  let same = W.of === activeMapName && W.n === n;
  for (let k = 0; same && k < n; k++) if (W.list[k] !== wallColliders[k]) same = false;
  if (same) for (let k = 0, a = 0; k < n; k++, a += 4) {
    const { min, max } = W.list[k];
    if (min.x === W.at[a] && max.x === W.at[a + 1] && min.z === W.at[a + 2] && max.z === W.at[a + 3]) continue;
    if (!W.moving.has(W.list[k])) { W.moving.add(W.list[k]); same = false; }
  }
  if (!same) _sortWalls();
}
function _wallsKnown() {
  const W = _walls, n = wallColliders.length;
  if (W.n !== n || W.of !== activeMapName || W.first !== wallColliders[0] || W.last !== wallColliders[n - 1]) _sortWalls();
  return W;
}
function wallsAt(x, z) {
  const W = _wallsKnown();
  return W.squares.get(_wallKey(Math.floor(x / WALL_SQUARE), Math.floor(z / WALL_SQUARE))) || W.all;
}
const _wallsOnLine = [];
function wallsAlong(x1, z1, x2, z2) {
  const W = _wallsKnown(), out = _wallsOnLine, stamp = ++W.stamp;
  out.length = 0;
  for (const box of W.all) out.push(box);
  let i = Math.floor(x1 / WALL_SQUARE), j = Math.floor(z1 / WALL_SQUARE);
  const dx = x2 - x1, dz = z2 - z1, si = Math.sign(dx), sj = Math.sign(dz), stepX = Math.abs(WALL_SQUARE / dx), stepZ = Math.abs(WALL_SQUARE / dz);
  let nextX = si ? ((i + (si > 0)) * WALL_SQUARE - x1) / dx : Infinity, nextZ = sj ? ((j + (sj > 0)) * WALL_SQUARE - z1) / dz : Infinity;      // how far along the line (0 to 1) the next square begins
  for (;;) {
    const here = W.squares.get(_wallKey(i, j));
    if (here) for (let k = W.all.length; k < here.length; k++) { const box = here[k]; if (box._onLine !== stamp) { box._onLine = stamp; out.push(box); } }
    if (!(Math.min(nextX, nextZ) <= 1)) return out;
    if (nextX < nextZ) { i += si; nextX += stepX; } else { j += sj; nextZ += stepZ; }
  }
}
eachFrame('walls', lookAtWalls, 'smoke-blind');
