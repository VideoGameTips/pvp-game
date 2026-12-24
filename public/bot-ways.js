// WHERE BOTS WALK: round the walls, up the stairs, behind cover, to a high place; and where they go when nobody is in sight.
//
//   botNavPoint(bot, to)        the next point on the way to `to` over the floor (null: straight on)
//   askWay(bot, find, then)     a way through every level of the map, stairs and ramps included, worked out a little each frame (runWays)
//   walkWay(bot, way, now)      along such a way: the next point, 'there', or null when it does not get on
//   findBotCover(bot, target)   a spot behind something nearby
//   botQuest(bot, now)          nobody in sight, nobody remembered: where to look for somebody
//   botStrategy(bot, …)         a plan of many seconds: climb to a high place that sees them and hold it, or come from the side

const _NAV_STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

// ── What bots do not walk into: lava, acid, fire, traffic ─────────────────────────────────────────────────────────────
const botHazards = () => [...(activeMapGimmicks?.damageZones || []), ...(activeMapGimmicks?.avoid || [])];
const zoneReach = z => z.w && z.d ? Math.hypot(z.w, z.d) / 2 : z.r || z.radius || 2;
function inZone(z, x, y, pad) {          // (y: the other coordinate of the floor)
  const dx = x - z.x, dz = y - z.z;
  if (!(z.w && z.d)) return Math.hypot(dx, dz) < zoneReach(z) + pad;
  const a = -(z.rot || 0), cs = Math.cos(a), sn = Math.sin(a);
  return Math.abs(dx * cs - dz * sn) < z.w / 2 + pad && Math.abs(dx * sn + dz * cs) < z.d / 2 + pad;
}

// ── 1. The floor ──────────────────────────────────────────────────────────────────────────────────────────────────────
// A coarse grid of what can be walked, made again when the walls change (cover that breaks). For each place somebody wants to get to there is one
// field: how many cells it is from everywhere. Bots with the same goal share it, and the last sixteen are kept. A route goes down the numbers, cut
// short to the farthest point in plain sight. Whoever is up on something, or cannot get there on the flat, is not helped here (null).
const _botNav = { map: null, sig: '', cell: 1.5, W: 0, H: 0, x0: 0, z0: 0, blocked: null, builtAt: 0, goal: -1, dist: null, fields: new Map() };
let _navFills = 0;                       // fields made this frame: never more than two
let BOT_NAV_ON = true;                   // (a switch for tools/verify-boot.js)
function _botNavGrid() {
  const now = performance.now(), sig = activeMapName + ':' + wallColliders.length;
  if (_botNav.blocked && (_botNav.sig === sig || (_botNav.map === activeMapName && now - _botNav.builtAt < 1500))) return _botNav;
  const b = getMapBoundsRect(), group = MAP_GROUPS[activeMapName];
  // 1.5 m cells wherever that is affordable (about 300 x 300 m), coarser beyond: with 2.4 m a thin wall can lie between two cell centres.
  let cell = group?._navCell || 1.5;     // (a map of narrow winding trenches asks for finer cells)
  while ((b.halfX * 2 / cell) * (b.halfZ * 2 / cell) > 40000 && cell < 6) cell += 0.25;
  const W = Math.ceil(b.halfX * 2 / cell), H = Math.ceil(b.halfZ * 2 / cell), x0 = -b.halfX, z0 = -b.halfZ;
  if (W < 4 || H < 4 || W * H > 45000) return null;
  const blocked = new Uint8Array(W * H), R = 0.55;      // R: how far off a wall the middle of a cell has to be; a 2 m corridor stays open
  const cells = (minX, maxX, minZ, maxZ, visit) => {
    const i0 = Math.max(0, Math.floor((minX - x0) / cell)), i1 = Math.min(W - 1, Math.floor((maxX - x0) / cell));
    const j0 = Math.max(0, Math.floor((minZ - z0) / cell)), j1 = Math.min(H - 1, Math.floor((maxZ - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (visit(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell)) blocked[j * W + i] = 1;
  };
  // What stops a body is anything taller than a kerb at body height; what is overhead (a lintel, a bridge deck) does not.
  for (const { min, max } of wallColliders) {
    if (max.y <= 0.3 || min.y >= 1.7) continue;
    cells(min.x - R, max.x + R, min.z - R, max.z + R, (x, z) => x > min.x - R && x < max.x + R && z > min.z - R && z < max.z + R);
    cells(min.x, max.x, min.z, max.z, () => true);      // and every cell the wall itself stands in: a thin one never falls between them
  }
  const all = visit => cells(-b.halfX, b.halfX - 0.01, -b.halfZ, b.halfZ - 0.01, visit);
  if (group?._gridConcept || MAP_VOID[activeMapName]) all((x, z) => !floorExistsAt(x, z));
  for (const z of botHazards()) if (!z.safeRects?.length) { const r = zoneReach(z) + 1.2; cells(z.x - r, z.x + r, z.z - r, z.z + r, (x, y) => inZone(z, x, y, 1.2)); }
  if (group?.userData.authoredVolcano && window.PVP_VOLCANO) all((x, z) => !PVP_VOLCANO.safeAt(x, z, 0.85));
  Object.assign(_botNav, { map: activeMapName, sig, cell, W, H, x0, z0, blocked, builtAt: now, goal: -1, dist: null, fields: new Map() });
  return _botNav;
}
const navCell = (g, x, z) => { const i = Math.floor((x - g.x0) / g.cell), j = Math.floor((z - g.z0) / g.cell); return i < 0 || j < 0 || i >= g.W || j >= g.H ? -1 : j * g.W + i; };
const navSpot = (g, k) => ({ x: g.x0 + (k % g.W + 0.5) * g.cell, z: g.z0 + (Math.floor(k / g.W) + 0.5) * g.cell });
// The cells round k that can be gone to from there, no corner cut: visit(cell).
function navNext(g, k, visit) {
  const { W, H, blocked } = g, i = k % W, j = (k - i) / W;
  for (const [di, dj] of _NAV_STEPS) {
    const x = i + di, y = j + dj;
    if (x < 0 || y < 0 || x >= W || y >= H || blocked[y * W + x]) continue;
    if (di && dj && (blocked[j * W + x] || blocked[y * W + i])) continue;
    visit(y * W + x);
  }
}
// Can it be walked in a straight line? The last step and a half does not count: who stands at a wall stands in a shut cell.
function navStraight(g, x, z, tx, tz, near = 1.5) {
  const far = Math.hypot(tx - x, tz - z);
  for (let d = 0.25; d < far - near; d += 0.25) if (g.blocked[navCell(g, x + (tx - x) * d / far, z + (tz - z) * d / far)]) return false;
  return true;
}
let _navQueue = new Int32Array(0);
function _botNavFill(g, goal) {
  const n = g.W * g.H, dist = new Int16Array(n).fill(-1), { W, H, blocked } = g;
  if (_navQueue.length < n) _navQueue = new Int32Array(n);
  let head = 0, tail = 0; const q = _navQueue;
  dist[goal] = 0; q[tail++] = goal;
  while (head < tail) {                  // (navNext written out: this is the one place where it is asked for 40,000 cells at a time)
    const k = q[head++], i = k % W, j = (k - i) / W, d = dist[k] + 1;
    for (let s = 0; s < 8; s++) {
      const di = _NAV_STEPS[s][0], dj = _NAV_STEPS[s][1], x = i + di, y = j + dj;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const m = y * W + x;
      if (dist[m] >= 0 || blocked[m] || (di && dj && (blocked[j * W + x] || blocked[y * W + i]))) continue;
      dist[m] = d; q[tail++] = m;
    }
  }
  g.dist = dist; g.goal = goal;
  return dist;
}
// The field to `goal`: a kept one if there is one, or one to a cell just beside it while the bot is still far off. null: later, enough of them this frame.
function _botNavField(g, goal, far) {
  let dist = g.fields.get(goal);
  if (!dist && far) {
    const i = goal % g.W, j = (goal - i) / g.W;
    for (const [k, d] of g.fields) if (Math.abs(k % g.W - i) <= 2 && Math.abs(Math.floor(k / g.W) - j) <= 2 && d[goal] >= 0 && d[goal] <= 3) { dist = d; goal = k; break; }
  }
  if (!dist) {
    if (_navFills >= 2) return null;
    _navFills++;
    dist = _botNavFill(g, goal);
  } else g.fields.delete(goal);
  g.fields.set(goal, dist);              // the one used last stands last
  if (g.fields.size > 16) g.fields.delete(g.fields.keys().next().value);
  return dist;
}
// The nearest free cell to a place, within `reach` cells; `ok` may refuse one.
function navFree(g, k, reach, ok) {
  if (k < 0) return -1;
  const i0 = k % g.W, j0 = (k - i0) / g.W, at = navSpot(g, k);
  if (!g.blocked[k] && (!ok || ok(k, at))) return k;
  for (let r = 1; r <= reach; r++) {
    let best = -1, bestD = Infinity;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const x = i0 + di, y = j0 + dj;
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r || x < 0 || y < 0 || x >= g.W || y >= g.H) continue;
      const m = y * g.W + x, d = Math.hypot(di, dj);
      if (!g.blocked[m] && d < bestD && (!ok || ok(m, navSpot(g, m)))) { best = m; bestD = d; }
    }
    if (best >= 0) return best;
  }
  return -1;
}
const _volcano = () => MAP_GROUPS[activeMapName]?.userData.authoredVolcano && window.PVP_VOLCANO;
// At the knee and at the chest: a crate it can see over stops it, and so does a bar it could see under. `wide`: a body's width, or a corner catches a shoulder.
function botCanWalk(ax, az, bx, bz, wide) {
  const clear = (x1, z1, x2, z2) => hasLineOfSight(x1, z1, x2, z2, 0.4) && hasLineOfSight(x1, z1, x2, z2, 1.2) && (!_volcano() || PVP_VOLCANO.lineSafe(x1, z1, x2, z2));
  if (!clear(ax, az, bx, bz)) return false;
  if (!wide) return true;
  const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * 0.45, nz = (bx - ax) / l * 0.45;
  return clear(ax + nx, az + nz, bx + nx, bz + nz) && clear(ax - nx, az - nz, bx - nx, bz - nz);
}
function botNavPoint(bot, target) {
  if (!BOT_NAV_ON || (bot.y || 0) > 0.6 || !target) return null;
  const now = performance.now();
  // Does the route work? Under two metres in three seconds: caught on something the grid does not know. Then cell by cell for a while.
  if (!bot._navPosT || now - bot._navPosT > 3000) {
    if (bot._navPosT && bot._navWp && Math.hypot(bot.x - bot._navPosX, bot.z - bot._navPosZ) < 2) { bot._navCareful = now + 4000; bot._navWp = null; }
    bot._navPosT = now; bot._navPosX = bot.x; bot._navPosZ = bot.z;
  }
  const old = bot._navWp;
  if (old && now - old.t < 140 && Math.hypot(old.x - bot.x, old.z - bot.z) > 0.9) return old;
  if (!old && bot._navClearUntil > now) return null;                                  // straight on a moment ago: still so
  if (botCanWalk(bot.x, bot.z, target.x, target.z, true)) { bot._navWp = null; bot._navClearUntil = now + 120; return null; }
  const g = _botNavGrid();
  if (!g) return null;
  const goal = navFree(g, navCell(g, target.x, target.z), 4), here = navCell(g, bot.x, bot.z);
  if (goal < 0 || here < 0) return null;
  const dist = _botNavField(g, goal, Math.hypot(target.x - bot.x, target.z - bot.z) > 9);
  if (!dist) return old || null;
  let k = here, best = null;
  if (dist[here] < 0) {
    // In a cell the grid calls blocked (pressed against a wall): to the one near it that is best for the route, if it can really be walked to.
    const i0 = here % g.W, j0 = (here - i0) / g.W, outs = [];
    for (let j = Math.max(0, j0 - 3); j <= Math.min(g.H - 1, j0 + 3); j++) for (let i = Math.max(0, i0 - 3); i <= Math.min(g.W - 1, i0 + 3); i++) {
      const m = j * g.W + i, at = navSpot(g, m);
      if (dist[m] >= 0) outs.push({ ...at, t: now, far: dist[m] * g.cell + Math.hypot(at.x - bot.x, at.z - bot.z) * 1.2 });
    }
    return bot._navWp = outs.sort((a, b) => a.far - b.far).find(at => botCanWalk(bot.x, bot.z, at.x, at.z)) || null;
  }
  for (let step = 0; step < 14; step++) {
    let next = -1, d = dist[k];
    navNext(g, k, m => { if (dist[m] >= 0 && dist[m] < d) { d = dist[m]; next = m; } });
    if (next < 0) break;
    const at = navSpot(g, k = next);
    if (step && (now < (bot._navCareful || 0) || !botCanWalk(bot.x, bot.z, at.x, at.z, true))) break;
    best = { ...at, t: now };
    if (!d) break;
  }
  return bot._navWp = best;
}

// ── 2. Every level: floors, decks, roofs ──────────────────────────────────────────────────────────────────────────────
// Every cell has the surfaces a person can stand on. Two beside each other join if one is at most a step above the other, or at most two metres
// below it, with room for a head: the same as the bots' own feet do it (botGroundYAt), so a way is only ever made of steps they can take.
let BOT_STRATEGY_ON = true;              // (a switch for tools/verify-boot.js)
const _bhNav = { map: null, ok: false }, _bhClaims = [];      // claims { x, z, y, until, id }: high places somebody is going to or holding
function botHighNav() {
  const name = activeMapName;
  if (_bhNav.map === name) return _bhNav.ok ? _bhNav : null;
  _bhNav.map = name; _bhNav.ok = false; dropWays();
  const b = MAP_BOUNDS[name], all = MAP_COLLIDERS[name], ramps = MAP_RAMPS[name] || [];
  if (!b || !all?.length || MAP_TERRAIN[name]) return null;              // (hills have no levels)
  const R = 0.38, HEAD = 1.8;            // R: how far from a box a body still counts as standing on it
  let CELL = 0.75;                       // fine enough that a stair tread is under a cell's middle every time
  while (CELL < 1.5 && (2 * b.halfX / CELL) * (2 * b.halfZ / CELL) > 160000) CELL += 0.25;
  const nx = Math.ceil(2 * b.halfX / CELL), nz = Math.ceil(2 * b.halfZ / CELL), x0 = -b.halfX, z0 = -b.halfZ;
  if (nx * nz > 170000) return null;
  const none = [], idx = new Array(nx * nz).fill(none), voids = !!MAP_VOID[name], zones = botHazards().filter(z => !z.safeRects?.length);
  const put = (minX, maxX, minZ, maxZ, what) => {
    const i0 = Math.max(0, Math.floor((minX - R - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((maxX + R - x0) / CELL));
    const j0 = Math.max(0, Math.floor((minZ - R - z0) / CELL)), j1 = Math.min(nz - 1, Math.floor((maxZ + R - z0) / CELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * nz + j; if (idx[k] === none) idx[k] = []; idx[k].push(what); }
  };
  for (const c of all) if (!(c.max.y - c.min.y > 11 && Math.max(c.max.x - c.min.x, c.max.z - c.min.z) > 100)) put(c.min.x, c.max.x, c.min.z, c.max.z, c);      // (not the walls round the map)
  const over = (c, x, z) => x >= c.min.x - R && x <= c.max.x + R && z >= c.min.z - R && z <= c.max.z + R;
  const groundAt = (i, j, from) => {
    const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, fits = y => y <= from + 1.05 && from - y <= 2;
    let g = 0;
    for (const r of ramps) { const y = rampSurfaceAt(r, x, z); if (y != null && y > g && fits(y)) g = y; }
    for (const c of idx[i * nz + j]) if (c.max.y > g && fits(c.max.y) && _standable(c) && over(c, x, z)) g = c.max.y;
    return g;
  };
  const clear = (i, j, y) => {
    const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
    if (y < 0.05 && (voids && !floorExistsAt(x, z) || zones.some(s => inZone(s, x, z, 0.6)))) return false;
    for (const c of idx[i * nz + j]) if (c.max.y > y + 0.05 && c.min.y < y + HEAD && over(c, x, z)) return false;
    return true;
  };
  Object.assign(_bhNav, { ok: true, nx, nz, x0, z0, CELL, groundAt, clear });
  return _bhNav;
}
// Outward from where the bot stands, the nearest first; `aim` {x, z, y}: toward that place first, and done when it is reached. Stops every forty
// steps to be gone on with later. Gives { at, prev, order, last } — the places as [i, j, y, metres], and where each was come to from.
function* _bhSearch(nav, bot, cap, aim) {
  const { nx, nz, x0, z0, CELL, groundAt, clear } = nav, si = Math.floor((bot.x - x0) / CELL), sj = Math.floor((bot.z - z0) / CELL);
  if (si < 0 || sj < 0 || si >= nx || sj >= nz) return null;
  const at = [[si, sj, Math.max(0, bot.y || 0), 0]], prev = [-1], key = (i, j, y) => (i * nz + j) * 1000 + Math.round(y * 10), seen = new Set([key(...at[0])]);
  const left = aim ? p => Math.hypot(x0 + (p[0] + 0.5) * CELL - aim.x, z0 + (p[1] + 0.5) * CELL - aim.z) + Math.abs(p[2] - aim.y) * 1.5 : () => 0;
  const shelves = []; let low = 0, waiting = 0, nearest = 0, nearestD = left(at[0]);      // places waiting for their turn, on a shelf for each metre
  const wait = n => { const s = aim ? Math.floor(at[n][3] + left(at[n])) : 0; (shelves[s] ||= []).push(n); if (s < low) low = s; waiting++; };
  if (aim) wait(0);
  for (let h = 0; aim ? waiting : h < at.length; h++) {
    if (at.length > cap) break;
    if (h % 40 === 39) yield;
    let n = h;
    if (aim) { while (!shelves[low]?.length) low++; n = shelves[low].pop(); waiting--; }
    const [i, j, y, d] = at[n];
    if (aim) { const l = left(at[n]); if (l < nearestD) { nearestD = l; nearest = n; } if (l < 1.6) break; }
    for (const [di, dj] of _NAV_STEPS) {
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      const ny = groundAt(ni, nj, y), k = key(ni, nj, ny);
      if (seen.has(k) || !clear(ni, nj, ny) || (di && dj && (!clear(ni, j, y) || !clear(i, nj, y)))) continue;
      seen.add(k); prev.push(n); at.push([ni, nj, ny, d + (di && dj ? 1.41 : 1) * CELL]);
      if (aim) wait(at.length - 1);
    }
  }
  return { at, prev, last: nearest };
}
function _bhPath(nav, res, n) {
  const out = [];
  for (; n !== -1; n = res.prev[n]) out.push({ x: nav.x0 + (res.at[n][0] + 0.5) * nav.CELL, z: nav.z0 + (res.at[n][1] + 0.5) * nav.CELL, y: res.at[n][2] });
  return out.reverse();
}
// One search at a time, a little of it each frame: a whole one at once held up the picture for up to a tenth of a second.
const _wayJobs = [];
const askWay = (bot, find, then) => !_wayJobs.some(j => j.bot === bot) && !!_wayJobs.push({ bot, find, then });      // (one for each bot at a time: false, ask again)
function dropWays() { _wayJobs.length = 0; }
function runWays(ms = 1.5) {
  const end = performance.now() + ms;
  while (_wayJobs.length && performance.now() <= end) {
    const job = _wayJobs[0], r = job.bot.dead ? { done: true } : job.find.next();
    if (r.done) { _wayJobs.shift(); if (!job.bot.dead) job.then(r.value || null); }
  }
}
const allAtOnce = find => { for (;;) { const r = find.next(); if (r.done) return r.value; } };
function* wayTo(bot, aim) {
  const nav = botHighNav(), res = nav && (yield* _bhSearch(nav, bot, 30000, aim));
  if (!res || res.last === 0) return null;
  return newWay(bot, _bhPath(nav, res, res.last), nav.CELL * 0.6);
}
const newWay = (bot, path, reach) => ({ path, i: 1, reach, progAt: 0, progX: bot.x, progZ: bot.z });
function walkWay(bot, way, now) {
  const off = p => Math.hypot(p.x - bot.x, p.z - bot.z), level = p => Math.abs(p.y - (bot.y || 0)) < 1.1, { path } = way, end = path.length - 1;
  while (way.i < end && off(path[way.i]) < way.reach && level(path[way.i])) way.i++;
  const wp = path[Math.min(way.i, end)];
  if (way.i >= end && off(wp) < 1 && level(wp)) return 'there';
  if (!way.progAt) way.progAt = now;
  if (now - way.progAt > 2500) {         // two seconds' walk should be eight metres or so
    if (Math.hypot(bot.x - way.progX, bot.z - way.progZ) < 2) return null;
    way.progAt = now; way.progX = bot.x; way.progZ = bot.z;
  }
  return wp;
}

// ── 3. Cover ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// Tactical destinations must fit this map, also where it is not square or has water in it.
function botMapRepositionPoint(bot, wantedX, wantedZ) {
  const bounds = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect();
  const x = THREE.MathUtils.clamp(wantedX, -bounds.halfX + .9, bounds.halfX - .9), z = THREE.MathUtils.clamp(wantedZ, -bounds.halfZ + .9, bounds.halfZ - .9);
  const distance = Math.hypot(x - bot.x, z - bot.z);
  if (distance > Math.hypot(wantedX - bot.x, wantedZ - bot.z) + .01) return null;
  if (MAP_VOID[activeMapName]) {
    const steps = Math.max(1, Math.ceil(distance));
    let y = bot.y || 0;
    for (let i = 1; i <= steps; i++) {
      const px = bot.x + (x - bot.x) * i / steps, pz = bot.z + (z - bot.z) * i / steps;
      y = botGroundYAt(px, pz, y, 1.05, 2.2);
      if (!floorExistsAt(px, pz) && y < .4) return null;
    }
  }
  return { x, z };
}
// A spot on the far side of a wall or a crate nearby. The nearest that really hides, that can be walked to and that nobody of the same side is in; if
// none does all of that, the nearest there is.
function findBotCover(bot, target) {
  const from = target?.isPlayer ? camera.position : target || bot, bb = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect(), spots = [];
  for (const { min, max } of wallColliders) {
    const w = max.x - min.x, d = max.z - min.z;
    if ((w < 1.5 && d < 1.5) || w > 40 || d > 40 || max.y < (bot.y || 0) + 1.1 || min.y > (bot.y || 0) + 1) continue;      // (too small, a wall round the map, or not at his height)
    const cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2, off = Math.hypot(cx - bot.x, cz - bot.z);
    if (off > 20 || off < 0.5) continue;
    const tx = from.x - cx, tz = from.z - cz, l = Math.hypot(tx, tz) || 1;
    const x = THREE.MathUtils.clamp(cx - tx / l * (w / 2 + 1), -bb.halfX + 2, bb.halfX - 2), z = THREE.MathUtils.clamp(cz - tz / l * (d / 2 + 1), -bb.halfZ + 2, bb.halfZ - 2);
    spots.push({ x, z, far: off * 0.7 + Math.hypot(x - bot.x, z - bot.z) * 0.3 });
  }
  spots.sort((a, b) => a.far - b.far);
  const good = spots.slice(0, 7).find(p => !hasLineOfSight(from.x, from.z, p.x, p.z) && hasLineOfSight(bot.x, bot.z, p.x, p.z, 0.4)
    && !gameBots.some(b => b !== bot && !b.dead && b.team === bot.team && b.coverPt && Math.hypot(b.coverPt.x - p.x, b.coverPt.z - p.z) < 1.5));
  return good || spots[0] || null;
}

// ── 4. Nobody in sight: go and look ───────────────────────────────────────────────────────────────────────────────────
// A bot that sees nobody and remembers nobody goes where somebody is likely to be: where a shot was heard, else about where the nearest opponent is,
// and the fewer are left the better the guess. The first walk of a life goes a little round the side, so that a team does not come in a line.
// It is a target like a remembered one (_phantom): never shot at, and forgotten the moment somebody is in sight.
const botSideOf = bot => (bot._side ||= Math.random() < 0.5 ? -1 : 1);
function botQuest(bot, now) {
  const q = bot._quest;
  if (q && now < q.until) {
    if (Math.hypot(q.x - bot.x, q.z - bot.z) > q.near) return q;
    bot._lookUntil = now + (q.lane || q.few ? 0 : botManners(bot).look * (0.6 + Math.random() * 0.8));      // there: a look round, then on
  }
  bot._quest = null;
  if (now < (bot._lookUntil || 0)) return null;
  const own = bot._errand || modeRules().botGoal?.(bot), foes = own ? [] : botFoes(bot), few = foes.length <= 2 || humansOut();
  let to = own, best = Infinity;
  for (const f of foes) {
    const d = Math.hypot(f.x - bot.x, f.z - bot.z) - (botHeard(bot, f, now) ? 30 : 0) + (few ? 0 : Math.random() * 14) + (f.isPlayer && bot.difficulty === 'easy' ? 25 : 0);
    if (d < best) { best = d; to = f; }
  }
  if (!to) to = { x: 0, z: 0 };
  const far = Math.hypot(to.x - bot.x, to.z - bot.z), miss = bot._errand ? .5 : own ? 2 : few ? 1.5 : botHeard(bot, to, now) ? 4 : Math.min(14, 3 + far * 0.2);
  let x = to.x + (Math.random() - 0.5) * 2 * miss, z = to.z + (Math.random() - 0.5) * 2 * miss, lane = false;
  if (!bot._walkedOut && !own && !few && far > 26) {
    const out = Math.min(18, far * 0.35) * botSideOf(bot) * (0.3 + Math.random() * 0.7);
    x = (bot.x + to.x) / 2 - (to.z - bot.z) / far * out; z = (bot.z + to.z) / 2 + (to.x - bot.x) / far * out; lane = true;
  }
  bot._walkedOut = true;
  const g = _botNavGrid(), k = g ? navFree(g, navCell(g, THREE.MathUtils.clamp(x, g.x0 + 1, -g.x0 - 1), THREE.MathUtils.clamp(z, g.z0 + 1, -g.z0 - 1)), 6) : -1;
  if (k >= 0 && !bot._errand) ({ x, z } = navSpot(g, k));      // (an errand is to a place that is known to be free)
  return bot._quest = { x, z, y: to.botRef?.y || 0, isPlayer: false, _phantom: true, quest: true, few, lane, near: lane ? 5 : 2, until: now + (few ? 2500 : 6000 + Math.random() * 5000) };
}
// For one that is hunted and does not fight back: of eight ways to run, the one that ends farthest from all who are after it.
function botKeepsAway(bot, hunts) {
  const hunters = gameBots.filter(b => !b.dead && hunts(b)), bb = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect(), edge = (v, half) => THREE.MathUtils.clamp(v, 3 - half, half - 3);
  if (!hunters.length) return null;
  const ways = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ x: edge(bot.x + 18 * Math.sin(k * Math.PI / 4), bb.halfX), z: edge(bot.z + 18 * Math.cos(k * Math.PI / 4), bb.halfZ) }));
  for (const w of ways) w.safe = Math.min(...hunters.map(b => Math.hypot(b.x - w.x, b.z - w.z))) + (hasLineOfSight(bot.x, bot.z, w.x, w.z, 0.6) ? 4 : 0);
  return ways.reduce((a, b) => b.safe > a.safe ? b : a);
}
// Somebody who fired in the last seconds, near enough to be heard.
function botHeard(bot, foe, now) {
  const at = foe.isPlayer ? lastShot : foe.botRef?.lastShot;
  return at > 0 && now - at < 3500 && now >= at && Math.hypot(foe.x - bot.x, foe.z - bot.z) < 55;
}
// Nobody who is really playing is up any more: the bots are to get it over with.
const humansOut = () => isDead && !!match && match.type !== 'ffa' && !remoteHumanTargets().length;

// ── 5. A plan ─────────────────────────────────────────────────────────────────────────────────────────────────────────
//   perch   climb to high ground that sees the enemy and hold it for a while, shooting down
//   flank   where there is none worth taking, walk round to the side of the enemy, to ground that sees them
// Dropped the moment it is no good idea any more: badly hurt, the enemy upon you, or no getting on.
function* _planFor(bot, target, now) {
  const nav = botHighNav(), res = nav && (yield* _bhSearch(nav, bot, 26000));
  if (!res) return null;
  const type = WEAPONS.find(x => x.id === bot.weaponId)?.type || '', short = /SMG|Secondary|Shotgun/i.test(type);
  const sniper = /Sniper|Marksman/i.test(type) || bot.personality === 'sniper', lo = sniper ? 22 : short ? 8 : 12, hi = sniper ? 52 : short ? 22 : 38, mid = (lo + hi) / 2;
  const ty = target.isPlayer ? camera.position.y - 0.4 : target.y || 0, ax = target.x - bot.x, az = target.z - bot.z, cands = [];
  for (let n = 0; n < res.at.length; n++) {
    const [i, j, y, d] = res.at[n];
    if (d < 5) continue;
    const x = nav.x0 + (i + 0.5) * nav.CELL, z = nav.z0 + (j + 0.5) * nav.CELL, bx = x - target.x, bz = z - target.z, range = Math.hypot(bx, bz);
    if (range < lo * 0.7 || range > hi * 1.25) continue;
    let kind, worth = -Math.abs(range - mid) * 0.12 + Math.random() * 2.5;
    if (y >= 2.4 && y - ty >= 1.6) { kind = 'perch'; worth += Math.min(y - ty, 8) * 2.2 - d * 0.05; }
    else {                                                    // well off to the side of the line from the bot to the enemy, but not right behind them
      const cos = (ax * bx + az * bz) / (Math.hypot(ax, az) * range || 1);
      if (y >= 1 || (bot.y || 0) >= 1 || d <= 8 || cos > 0.2 || cos < -0.8) continue;
      kind = 'flank'; worth -= d * 0.04 + Math.abs(cos + 0.3) * 3;
    }
    if (!_bhClaims.some(c => c.id !== bot.id && now < c.until && Math.hypot(c.x - x, c.z - z) < 5 && Math.abs(c.y - y) < 2)) cands.push({ n, x, z, y, d, kind, worth });
  }
  yield;
  cands.sort((a, b) => b.worth - a.worth);
  const failed = [];
  for (const c of cands) {                                    // the best first; does it see the enemy, and does the way there not lead past his feet?
    if (failed.length >= 16) break;
    if (failed.some(f => Math.hypot(f.x - c.x, f.z - c.z) < 3.5 && Math.abs(f.y - c.y) < 1.5)) continue;
    const path = hasLineOfSight(c.x, c.z, target.x, target.z, c.y + 1.5, ty + 1.3) && _bhPath(nav, res, c.n);
    if (!path || path.some(p => Math.hypot(p.x - target.x, p.z - target.z) < 9)) { failed.push(c); continue; }
    const long = sniper || bot.personality === 'camper', holdFor = c.kind === 'flank' ? 3500 + Math.random() * 2500 : long ? 14000 + Math.random() * 10000 : 7000 + Math.random() * 6000;
    const plan = { ...newWay(bot, path, nav.CELL * 0.6), kind: c.kind, goal: c, holding: false, giveUp: now + 9000 + c.d * 450, holdFor };
    for (let i = _bhClaims.length - 1; i >= 0; i--) if (_bhClaims[i].until < now) _bhClaims.splice(i, 1);      // (those of bots that are gone)
    _bhClaims.push({ x: c.x, z: c.z, y: c.y, until: plan.giveUp + holdFor, id: bot.id });
    return plan;
  }
  return null;
}
const botPlanFor = (bot, target, now) => allAtOnce(_planFor(bot, target, now));
function botDropPlan(bot, cool) {
  bot.plan = null; bot._planAt = Math.max(bot._planAt || 0, Date.now() + cool);
  for (let i = _bhClaims.length - 1; i >= 0; i--) if (_bhClaims[i].id === bot.id) _bhClaims.splice(i, 1);
}
// Once for each bot and frame. The step to take, already times dt, or null: the plan has nothing to say.
function botStrategy(bot, target, dt, now) {
  if (!BOT_STRATEGY_ON || !target || bot.zombie || bot._lobbyVisitor || bot.state === 'cover' || bot.marchTo != null || match?.type === 'range' || inLobby) {
    if (bot.plan) botDropPlan(bot, 2500);
    return null;
  }
  const level = bot.difficulty || 'medium', dist = Math.hypot(target.x - bot.x, target.z - bot.z), P = bot.plan, max = bot.maxHp || 300;
  const drop = cool => { botDropPlan(bot, cool); return null; };
  if (!P) {
    if (level === 'easy' || now < (bot._planAt || 0)) return null;
    bot._planAt = now + 3500 + Math.random() * 4500;
    const eager = { expert: 0.8, hard: 0.65 }[level] || 0.4, nature = { sniper: 1.5, camper: 1.5, tactician: 1.15, aggressor: 0.45 }[bot.personality] || 1;
    if (Math.random() > eager * nature || dist < 11 || bot.hp < max * 0.45 || !botHighNav()) return null;
    askWay(bot, _planFor(bot, { ...target }, now), plan => { bot.plan = plan; });
    return null;
  }
  if (bot.hp < max * 0.28 || (now > P.giveUp && !P.holding)) return drop(6000);
  if (P.holding) return now > P.holdUntil || dist < 5 ? drop(3000) : { x: 0, z: 0, hold: true };
  if (dist < 7) return drop(5000);
  const wp = walkWay(bot, P, now);
  if (!wp) return drop(7000);
  if (wp === 'there') { P.holding = true; P.holdUntil = now + P.holdFor; return { x: 0, z: 0, hold: true }; }
  const dx = wp.x - bot.x, dz = wp.z - bot.z, l = Math.hypot(dx, dz) || 1;
  return { x: dx / l * 8.5 * dt, z: dz / l * 8.5 * dt };
}
