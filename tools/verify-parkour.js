#!/usr/bin/env node
// The parkour course can be run: every way over it, by somebody slow, on a slow computer and with uneven pictures; the steam blows when it should; the three
// rivals still stand on this course; a key a moment too early or too late counts; whom you race next. The whole game in Node, no browser. ~3 s.
const assert = require('assert/strict'), { run, race, ROUTES } = require('./parkour-run')(); let seed = 5; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647, best = run('({ ...PVP_PARKOUR.RUN })');
const through = (what, r, most) => { assert.ok(r.done, `${what}: does not get to the end, stops after checkpoint ${r.at + 1}, fell at ${JSON.stringify(r.fell)}`); assert.ok(r.done < most, `${what}: takes ${r.done.toFixed(1)} s, at most ${most}`); return r; };

// every way over the course, without a fall, and each with its own moves
const did = {}; for (const [name, route] of Object.entries(ROUTES)) { const r = through(name, race(route), 32); assert.equal(r.falls, 0, `${name}: fell at ${JSON.stringify(r.fell)}`); did[name] = r; }
assert.ok(did.main.count.swing === 2 && did.main.count.wire === 1 && did.main.count.board === 1 && did.main.count.roll === 1 && did.main.count.over >= 7, 'the bars, the wire, the board, the roll, the walls: ' + JSON.stringify(did.main.count));
assert.ok(!did.walls.count.swing && did.steam.count.board === 2 && did.steam.done < did.main.done - .5, 'the steam saves more than half a second');
assert.ok(did.steam.done > 27 && did.main.done < 30, `quicker than ever, or slower: ${did.main.done.toFixed(2)}, with the steam ${did.steam.done.toFixed(2)}`);
// somebody slow, a slow computer, uneven pictures
for (const most of [7, 8.6, 9.6]) for (const way of ['main', 'walls']) through(`${way}, never faster than ${most} m/s`, race(ROUTES[way], { most }), 46);
for (const [name, dt] of [['24 pictures a second', () => 1 / 24], ['30', () => 1 / 30], ['144', () => 1 / 144], ['uneven ones', () => dice() < .08 ? 1 / 12 : 1 / 60 + dice() / 60]]) for (const way of ['main', 'side']) through(`${way} at ${name}`, race(ROUTES[way], { dt }), 36);
// the vent throws you only while it blows
assert.deepEqual(run('(() => { const b = PVP_PARKOUR.boards.find(b => b.steam), M = PVP_PARKOUR.me, at = t => { M.clock = t; return PVP_PARKOUR.blows(b); }; return [at(0), at(b.steam.on - .01), at(b.steam.on + .01), at(b.steam.period - .01), at(b.steam.period * 3 + .1)]; })()'), [true, true, false, false, true]);

// the rivals: from the start to the finish, over roofs that are there
const rivals = run(`PVP_PARKOUR.rivals.map(r => ({ name: r.name, secs: r.track.length / 15, from: r.track[0], to: r.track.at(-1), astray: r.track.filter(([x, y, z, , does]) => !does && !wallColliders.some(b => x / 100 > b.min.x - .5 && x / 100 < b.max.x + .5 && z / 100 > b.min.z - .5 && z / 100 < b.max.z + .5 && Math.abs(b.max.y - y / 100) < .25)).length }))`);
assert.equal(rivals.length, 3); for (const r of rivals) { assert.ok(Math.hypot(r.from[0] / 100, r.from[2] / 100 - 102) < 1, r.name + ' does not begin on the start'); assert.ok(r.to[2] / 100 < run('PVP_PARKOUR.finish.z') + 1, r.name + ' does not get to the finish'); assert.ok(r.astray < 3, `${r.name} runs through the air ${r.astray} times: node tools/parkour-rivals.js`); }
assert.ok(rivals[0].secs > rivals[1].secs + 3 && rivals[1].secs > rivals[2].secs + 1, 'the slowest first: ' + rivals.map(r => r.secs.toFixed(1)));
// whom you race next: the slowest you have not beaten, then yourself
const next = best => run(`(() => { const C = PVP_PARKOUR, was = [C.me.best, C.own]; C.me.best = ${best}; C.own = ${best && best < rivals[2].secs ? "{ name: 'YOUR BEST', track: C.rivals[2].track }" : 'null'}; C.restart(); const who = C.against().name; [C.me.best, C.own] = was; return who; })()`);
assert.deepEqual([next(0), next(rivals[0].secs + 1), next(rivals[0].secs - .5), next(rivals[1].secs - .5), next(rivals[2].secs - .5)], [rivals[0].name, rivals[0].name, rivals[1].name, rivals[2].name, 'YOUR BEST']);

// A key pressed a moment too early counts. You drop a metre and a half onto the second roof, and a key is tapped so many pictures before your feet are there.
const step = run('(code, on) => { keys[code] = on; updateMovement(1 / 60); MODE_RULES.parkour.tick(1 / 60); return { ground: isPlayerGrounded(), slide: window._slideUntil > Date.now(), up: slamState?.vel || 0 }; }');
function drop(code, early) {
  const begin = () => run(`MODE_RULES.parkour.start(); PVP_PARKOUR.go(); window._slideUntil = 0; for (const k of Object.keys(keys)) keys[k] = false; keys.KeyW = true; PVP_PARKOUR.backTo({ x: 0, y: 16.9, z: 76.4, yaw: 0 }); PVP_PARKOUR.me.speed = 8; 0`);
  const was = Date.now, t0 = was(); let n = 0; Date.now = () => t0 + n * 1000 / 60;
  try {
    begin(); let lands = 0; for (n = 1; n < 60 && !lands; n++) if (step('KeyQ', false).ground) lands = n; assert.ok(lands > 12, 'it is a real drop: ' + lands);
    begin(); for (n = 1; n < lands + 12; n++) { const s = step(code, n >= lands - early && n < lands - early + 2); if (s.slide || n > lands && s.up > 5) return s.slide ? 'slide' : 'jump'; } return 'nothing';
  } finally { Date.now = was; }
}
assert.equal(drop('ShiftLeft', 7), 'slide', 'Shift just before the feet are down'); assert.equal(drop('Space', 6), 'jump', 'Space just before the feet are down'); assert.equal(drop('Space', 16), 'nothing', 'long before: that was another jump'); assert.equal(drop('KeyQ', 5), 'nothing', 'no key, no move');
console.log('PASS  parkour:', Object.entries(did).map(([n, r]) => `${n} ${r.done.toFixed(1)}`).join(', '), '· rivals', rivals.map(r => r.secs.toFixed(1)).join(', ')); process.exit(0);
