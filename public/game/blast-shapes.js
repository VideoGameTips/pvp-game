// ── How far each explosion reaches, and in what shape ────────────────────────────────────────────
// Not every one is a ball: splinters fly low, a shell throws the ground straight up, a claymore only fires forwards. (What they look like: blast-kinds.js.) What it costs at its heart stands in the
// tables of damage; towards its edge that sinks to `rim` of it.
//   r           how far it reaches, in metres           full   so far it costs all of it
//   up, down    how high above it, and how far below, it still reaches somebody (their feet, their head). Without them it is a ball
//   arc         only forwards, so many radians to each side
//   lift, push  how hard it throws the bots it reaches, up and away: metres a second at its heart
//   lumps       n burning lumps fly out of it, come down in a ring `far` [from, to] metres away and go off there once more: r, and share, of what the heart costs
const BLAST_SHAPES = {
  frag:             { r: 7, full: 2.5, rim: .45, up: 1.35, down: 3, push: 4 },                            // flat and wide: jump, and it goes away under you
  mortar_rifle:     { r: 8, full: 2.4, rim: .5, up: 10, down: 2.5, lift: 11 },                            // wide now (8 m, 60 at its heart), and ten metres high
  grenade_launcher: { r: 4.4, full: 2, rim: .6, push: 5, lumps: { n: 8, far: [5.2, 7], r: 1.6, share: .4 } },
  rpg:              { r: 5, full: 5, rim: 1 },                                                            // (as it always was)
  javelin_launcher: { r: 5, full: 5, rim: 1 },
  boombow:          { r: 4.5, full: 4.5, rim: 1 },
  moon_mine:        { r: 6, full: 2, rim: .6, lift: 9 },
  land_mine:        { r: 2.9, full: 2.9, rim: 1, up: 8, down: 1.5 },
  claymore:         { r: 9, full: 3, rim: .45, up: 1.7, down: 1.5, arc: .62, push: 10 },                  // a fan
  satchel:          { r: 8.5, full: 1.5, rim: .2, up: 2.4, down: 3, push: 15, lift: 5 },                  // a wave along the ground
  c4:               { r: 5.5, full: 2.5, rim: .5, push: 8, lift: 6 },
};
// How hard the blast `id` at `at` hits somebody whose feet are at x, feet, z: 1 at its heart, 0 outside. dir: where it points ({ x, z }, one metre long)
function blastShare(id, at, x, feet, z, dir) {
  const B = BLAST_SHAPES[id]; if (!B) return 0;
  const dx = x - at.x, dz = z - at.z, flat = Math.hypot(dx, dz), d = B.up === undefined ? Math.hypot(flat, feet + 1 - at.y) : flat;
  if (d > B.r || B.up !== undefined && (feet - at.y > B.up || at.y - feet - 1.8 > B.down)) return 0;
  if (B.arc !== undefined && dir && flat > .7 && (dx * dir.x + dz * dir.z) / flat < Math.cos(B.arc)) return 0;
  return d <= B.full ? 1 : 1 - (1 - B.rim) * (d - B.full) / (B.r - B.full);
}
// It throws a bot of mine (or of whoever is the host)
function blastThrows(id, pid, at, share) {
  const { lift = 0, push = 0 } = BLAST_SHAPES[id] || {}, bot = (lift || push) && resolveBot(pid); if (!bot || bot.dead || bot.boss || bot._driving) return;
  const dx = bot.x - at.x, dz = bot.z - at.z, d = Math.hypot(dx, dz) || 1; bot.y = bot.y || 0; if (lift) bot.yVel = Math.max(bot.yVel || 0, lift * share);
  if (push) { bot.kbVX = (bot.kbVX || 0) + dx / d * push * share; bot.kbVZ = (bot.kbVZ || 0) + dz / d * push * share; } bot._ringoutKiller = myId; bot._ringoutKillerUntil = Date.now() + 4500;
}
// Whom my blast reaches is hurt and thrown. weaponId: what the hits are called. skip: who has had the shell itself
function blastHits(id, at, weaponId, { dir, skip = null, shot = `blast_${myId}_${Date.now()}`, skinId, clear = blastReaches } = {}) {
  const most = getClientWeaponDamage(weaponId); let n = 0;
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (pid === skip || pid === myId || !mesh.visible || players[pid]?.dead || friendlyFireBlocked(pid, myId)) continue;
    const { x, y, z } = mesh.position, share = blastShare(id, at, x, y, z, dir); if (!share || !clear(at, mesh)) continue;
    const dummy = TRAINING_DUMMIES.find(d => d.id === pid), target = new THREE.Vector3(x, y + 1, z), damage = Math.max(1, Math.round(most * share)); blastThrows(id, pid, at, share); n++;
    if (dummy) handleDummyHit(dummy, mesh, { damage, weaponId }, target); else emitHit(pid, `${shot}_${pid}`, weaponId, target, false, { damageOverride: damage, skinId }); spawnHitParticle(target);
  }
  return n;
}
// The lumps of one blast: the same on every screen, for their dice begin with the place. { x, y, z: where it lands, secs: when, vx, vy, vz: how it sets out } (they fall at 16 metres a second, every second)
function blastLumps(id, at) {
  const L = BLAST_SHAPES[id]?.lumps, out = []; if (!L) return out; let n = Math.imul(Math.round(at.x) * 73856093 ^ Math.round(at.z) * 19349663, 1) >>> 0 || 7; const dice = () => (n = n * 16807 % 2147483647) / 2147483647; dice(); const turn = dice() * 6.2832;
  for (let i = 0; i < L.n; i++) {
    const a = turn + (i + (dice() - .5) * .5) / L.n * 6.2832, secs = .62 + .26 * dice(); let far = L.far[0] + (L.far[1] - L.far[0]) * dice(); const cx = Math.cos(a), cz = Math.sin(a);
    while (far > .8 && !openLine(at.x, at.y + 1, at.z, at.x + cx * far, at.y + 1, at.z + cz * far)) far -= .5;            // (it stops at a wall)
    const x = at.x + cx * far, z = at.z + cz * far, ground = getGroundEyeY(x, z, at.y + 1.5 + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT, y = ground > -1000 ? ground : at.y - 3; out.push({ x, y, z, secs, vx: cx * far / secs, vy: (y - at.y + 8 * secs * secs) / secs, vz: cz * far / secs });
  }
  return out;
}
