// public/walls-near.js gives the same answers as a look at every wall: thousands of places and lines, also after walls were moved, taken out and put in.
//   node tools/verify-walls.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const g = vm.createContext({ Math, Map, Set, Float64Array, eachFrame() {} });
vm.runInContext(`let activeMapName = 'a'; const wallColliders = [];` + fs.readFileSync(path.join(__dirname, '..', 'public', 'walls-near.js'), 'utf8')
  + ';this.G = { wallColliders, wallsAt, wallsAlong, lookAtWalls, map: n => { activeMapName = n; } };', g);
const { wallColliders, wallsAt, wallsAlong, lookAtWalls, map } = g.G, R = a => (Math.random() - 0.5) * 2 * a;
const wall = () => { const x = R(100), z = R(100), w = Math.random() < 0.03 ? 300 : Math.random() * 8, d = Math.random() * 8; return { min: { x: x - w, y: 0, z: z - d }, max: { x: x + w, y: 3, z: z + d } }; };
const holds = (b, x, z, r) => x >= b.min.x - r && x <= b.max.x + r && z >= b.min.z - r && z <= b.max.z + r;
function crosses(b, x1, z1, x2, z2) {
  let from = 0, to = 1;
  for (const [p, d, lo, hi] of [[x1, x2 - x1, b.min.x, b.max.x], [z1, z2 - z1, b.min.z, b.max.z]]) {
    if (!d) { if (p < lo || p > hi) return false; continue; }
    const a = (lo - p) / d, c = (hi - p) / d; from = Math.max(from, Math.min(a, c)); to = Math.min(to, Math.max(a, c));
  }
  return from <= to;
}
let asked = 0;
function look(n) {
  for (let i = 0; i < n; i++) {
    const x1 = R(130), z1 = R(130), straight = Math.random(), x2 = straight < 0.1 ? x1 : x1 + R(90), z2 = straight > 0.9 ? z1 : z1 + R(90), at = wallsAt(x1, z1), along = new Set(wallsAlong(x1, z1, x2, z2));
    if (along.size !== wallsAlong(x1, z1, x2, z2).length) throw Error('a wall twice on one line');
    for (const b of wallColliders) {
      if (holds(b, x1, z1, 0.5) && !at.includes(b)) throw Error('a wall is missing at ' + [x1, z1]);
      if (crosses(b, x1, z1, x2, z2) && !along.has(b)) throw Error('a wall is missing on the line ' + [x1, z1, x2, z2]);
    }
    asked++;
  }
}
wallColliders.push(...Array.from({ length: 600 }, wall)); look(2000);
for (let i = 0; i < 20; i++) {
  const lift = wallColliders[i * 7]; for (const end of ['min', 'max']) { lift[end].x += 20; lift[end].z -= 15; } lookAtWalls(); look(60);                    // moved
  const [out] = wallColliders.splice(i * 5 + 3, 1); look(60); wallColliders.push(out); look(60);                                                        // broken, and there again
  wallColliders[i * 11] = wall(); lookAtWalls(); look(60);                                                                                              // another one in its place
}
map('b'); wallColliders.length = 0; if (wallsAt(0, 0).length || wallsAlong(-50, 0, 50, 0).length) throw Error('walls of the map before'); wallColliders.push(wall(), wall()); look(300);
console.log(`walls OK — ${asked} places and lines, none forgotten`);
