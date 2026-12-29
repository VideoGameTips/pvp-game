// Somebody who runs the parkour course (public/parkour-map.js) without a picture: the whole game in Node, a clock of our own, keys pressed by a script.
//   const { run, race, ROUTES } = require('./parkour-run')();
//   race(ROUTES.main, { most, dt, max, log })  ->  { done, falls, fell: [[x, z] …], count, track }
//     most: they never get faster than that (m/s) · dt(n): how long picture n takes (60 a second without it) · log: say what happens
//   run('…')  asks the game something
// A route is a list of places [x, z, what is done there, the checkpoint this is the way on from]. jump: Space · slide: Shift · duck: Shift held in the air, for a roll.
const main = [
  [0, 84.5, 'jump', -1], [0, 62.9, 'slide'], [0, 52], [1.2, 43], [1.7, 26.5, 'jump', 0], [2.4, 19], [2.36, 5], [1, 0], [0, -4.6, 'jump'], [0, -9.5],
  [0, -26.6, 'jump', 1], [0, -44], [4, -53.4, '', 2], [9, -54], [30, -54], [34.2, -54, 'slide', 3], [41, -54], [43, -57.5], [43, -61.4, 'jump'], [43, -101],
  [43, -121.5, 'jump', 4], [43, -128], [43, -136.6, 'jump', 5], [43, -140, 'duck'], [43, -170],
];
const steam = main.filter(r => r[1] !== -26.6 && r[1] !== -44); steam.splice(steam.findIndex(r => r[1] === -9.5) + 1, 0, [3.4, -20.4], [5.2, -23.4], [5.2, -26], [5.2, -45]);
const ROUTES = {
  main,                                                      // the bars and the beam
  walls: [                                                   // along both blue walls instead
    [2.6, 98], [2.4, 84.5, 'jump', -1], [2, 62.9, 'slide'], [.6, 52], [1.5, 43], [1.8, 26.5, 'jump', 0], [2.4, 19], [2.36, 5], [0, 0], [-1.5, -4.6, 'jump'], [-1.5, -9.5], [-6.6, -20],
    [-7.3, -26.4, 'jump', 1], [-7.66, -43], [-4, -50], [3, -58.6, '', 2], [9.6, -59.7, 'jump'], [30, -60.05], [33.8, -58, 'slide', 3], [41, -56.5], [43, -58.5], [43, -61.4, 'jump'], [43, -101],
    [41.5, -121.5, 'jump', 4], [41.5, -128], [41.5, -136.6, 'jump', 5], [41.5, -140, 'duck'], [41.5, -170],
  ],
  side: [[2.6, 98], [2.4, 84.5, 'jump', -1], [1.6, 62.9, 'slide'], ...main.slice(2)],
  steam,                                                     // over the steam vent, if it blows just then
};

module.exports = () => {
  const run = require('./booted-game')(); let T = 1e7;
  Date.now = () => T; Object.defineProperty(performance, 'now', { value: () => T, configurable: true });
  run(`playSoundEvent = () => {}; flashScreen = () => {}; grantSpawnShield = () => {}; showAnnouncement = () => {}; spawnHitParticle = () => {}; 0`);
  run(`(() => { finishMap('parkour'); activeMapName = 'parkour'; wallColliders.length = 0; wallColliders.push(...MAP_COLLIDERS.parkour); gameStarted = true; inLobby = false; isDead = false; countdownActive = false; activeSlot = 'melee';
    selectedMeleeIdx = MELEE_ITEMS.findIndex(m => m.id === 'fists'); selectedModeConfig = GAME_MODE_CONFIGS.parkour; match = { type: 'parkour', cfg: GAME_MODE_CONFIGS.parkour, active: true, roundActive: true, ffaKills: {} }; PVP_PARKOUR.hud = PVP_PARKOUR.follow = () => {}; })()`);
  const usual = run('({ ...PVP_PARKOUR.RUN })'), frame = run('(dt) => { updateMovement(dt); MODE_RULES.parkour.tick(dt); }'), look = run('(yaw) => { euler.set(0, yaw, 0); camera.quaternion.setFromEuler(euler); }'), jump = run('() => doJump(false)'), key = run('(k, on) => { keys[k] = on; }');
  const state = run(`() => { const M = PVP_PARKOUR.me, p = camera.position; return { x: p.x, y: playerFeetY(), z: p.z, speed: M.speed, move: M.move?.kind || '', at: M.at, falls: M.falls, done: M.done, clock: M.clock, wall: !!window._wallRun }; }`);
  function race(route, { most = usual.best, dt = () => 1 / 60, max = 75, log = false } = {}) {
    run(`Object.assign(PVP_PARKOUR.RUN, { full: ${Math.min(usual.full, most)}, best: ${most} }); for (const k of Object.keys(keys)) keys[k] = false; keys.KeyW = true; MODE_RULES.parkour.start(); PVP_PARKOUR.go(); 0`);
    const fell = [], say = (s, what) => log && console.log(s.clock.toFixed(2).padStart(6), what.padEnd(14), `x ${s.x.toFixed(1)} y ${s.y.toFixed(1)} z ${s.z.toFixed(1)}  ${s.speed.toFixed(1)} m/s`); let i = 0, from = { x: 0, z: 102 }, shift = 0, was = {}, yaw = 0, s;
    for (let n = 0; ; n++) {
      s = state(); if (s.done || s.clock > max || s.falls > 5) break;
      if (s.falls !== (was.falls || 0)) { say(s, 'FELL'); fell.push([Math.round(was.x), Math.round(was.z)]); i = Math.max(0, route.findIndex(r => r[3] === s.at)); from = { x: s.x, z: s.z }; }
      while (route[i] && (s.x - route[i][0]) * (route[i][0] - from.x) + (s.z - route[i][1]) * (route[i][1] - from.z) >= 0) { const [x, z, what] = route[i++]; if (what) say(s, what); if (what === 'jump') jump(); else if (what === 'slide') shift = 4; else if (what === 'duck') shift = 90; from = { x, z }; }
      const [x, z] = route[i] || route.at(-1); let d = Math.atan2(-(x - s.x), -(z - s.z)) - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += Math.max(-.16, Math.min(.16, d)); if (s.move !== 'up') look(yaw);
      key('ShiftLeft', shift > 0); shift--; if (s.move && s.move !== was.move) say(s, s.move.toUpperCase()); if (s.wall !== was.wall && s.wall) say(s, 'WALL'); if (s.at !== was.at) say(s, 'checkpoint ' + (s.at + 1));
      was = s; const step = dt(n); T += step * 1000; frame(step);
    }
    run(`Object.assign(PVP_PARKOUR.RUN, ${JSON.stringify(usual)}); 0`);
    return { done: s.done, falls: s.falls, fell, at: s.at, count: run('({ ...PVP_PARKOUR.me.count })'), track: run('PVP_PARKOUR.me.track.map(q => [...q])') };
  }
  return { run, race, ROUTES };
};
module.exports.ROUTES = ROUTES;
