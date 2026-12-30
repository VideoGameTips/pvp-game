#!/usr/bin/env node
// Every parkour course can be run, and none by itself. The robot (public/parkour-robot.js) runs each stage, the levels and courses dealt at random, quick and slow, on slow
// computers and with uneven pictures. And the other way round: whoever leaves out a leap between the last walls falls, whoever lets go of a bar too early falls, whoever
// does not let go hangs there, and there is no second jump in the air. The same number is the same course for everybody. The whole game in Node, no browser. ~12 s.
const assert = require('assert/strict'), { run, race } = require('./parkour-run')(); let seed = 5; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647, t0 = Date.now(); let ran = 0, fell = 0;
const through = (what, plan, how, most = 1) => { const r = race(plan, how); ran++; fell += r.falls; assert.ok(r.done, `${what} (${r.row.join(' ')}): cannot be run, stops after roof ${r.at + 1}, fell at ${JSON.stringify(r.fell)}`); assert.ok(r.falls <= most, `${what} (${r.row.join(' ')}): fell ${r.falls} times, ${JSON.stringify(r.fell)}`); return r; };

// every stage, cool and hot, quick and slow
const stages = run('PVP_PARKOUR.STAGES.map(s => s.id)'); assert.ok(stages.length >= 14 && new Set(stages).size === stages.length);
for (const id of stages) for (const hot of [0, 1]) for (const most of [8, 10.6, 11.4]) through(`${id}, heat ${hot}, ${most} m/s`, { seed: 's' + most, hot, only: [id] }, { most, max: 60 });
// the levels: the first twenty without a fall, and somebody to race on every one of them, who can be beaten
const level = run('n => PVP_PARKOUR.level(n)'), times = []; for (let n = 1; n <= 45; n++) { const r = through('level ' + n, level(n), { most: 11.4 }, n > 20 ? 3 : 0); if (n <= 20) times.push(r.done); }
for (const n of [1, 2, 5, 8, 10, 14, 20, 30]) { const [secs, own] = run(`(() => { const C = PVP_PARKOUR, was = C.me.level; C.me.level = ${n}; C.me.going = true; C.rival = null; C.restart(); C.findRival(true); C.me.level = was; return [C.rival?.secs, C.rival?.best]; })()`); assert.ok(secs > own * 1.03 && secs < own * 1.6, `level ${n}: the rival takes ${secs}, the best there is ${own}`); }
// what is dealt against real people, round by round
const HOW = run('n => PVP_PARKOUR.net ? PVP_PARKOUR.net.HOW(n) : null'); for (let k = 0; k < 60; k++) through('a race', { seed: 'race' + k, ...HOW(1 + k % 5) }, { most: 10 }, 3);
// slow computers, uneven pictures, somebody slow to see
for (const [name, dt] of [['24 pictures a second', () => 1 / 24], ['30', () => 1 / 30], ['144', () => 1 / 144], ['uneven ones', () => dice() < .08 ? 1 / 14 : 1 / 60 + dice() / 60]]) for (let k = 0; k < 8; k++) through(name, { seed: 'pc' + k, hot: .5, hard: [1, 3, 3] }, { most: 10.8, dt }, 4);
for (let k = 0; k < 8; k++) through('slow to see', { seed: 'eyes' + k, hot: .4, hard: [1, 3, 3] }, { most: 9.2, slow: .5 }, 3);
assert.ok(fell < ran * .15, `${fell} falls in ${ran} runs: something has become a matter of luck`);

// nobody gets there by themselves: the leaps between the last walls, one left out at a time
for (const hot of [0, 1]) { const way = run(`(() => { const C = PVP_PARKOUR; C.build(C.deal('walls', { hot: ${hot}, only: [] })); return C.course.way; })()`), leaps = way.map((w, i) => w.act === 'jump' ? i : -1).filter(i => i >= 0).slice(0, 5); assert.equal(leaps.length, 5);
  for (const i of leaps) { const r = race({ seed: 'walls', hot, only: [] }, { max: 14, way: way.map((w, k) => k === i ? { ...w, act: '' } : w) }); assert.ok(r.falls, `the walls, heat ${hot}: without the leap at ${way[i].z.toFixed(0)} you get there as well`); } }
// and nobody has to steer like a robot there: whoever keeps looking straight on gets there, and whoever looks at the wall they want to get to
for (const hot of [.1, .5]) for (const [who, look] of [['looks straight on', '() => camera.position.x'], ['looks at the next wall', 'Math.sign(w.x) * 3.4']]) { const [done, falls] = run(`(() => { const C = PVP_PARKOUR; C.build(C.deal('look', { hot: ${hot}, only: [] })); const way = C.course.way.map((w, i, all) => i === 1 ? { ...w, x: Math.sign(w.x) * 2.1 } : i > 1 && i < all.length - 3 ? { ...w, x: ${look} } : w), r = C.robot.run({ way, most: 10.6, max: 25 }); return [r.done, r.falls]; })()`); assert.ok(done && !falls, `the walls, heat ${hot}: whoever ${who} falls ${falls} times`); }
assert.ok(race({ seed: 'b', only: ['bars'] }, { max: 14, grip: .2 }).falls, 'let go of the bar too early, and you fall'); { const r = race({ seed: 'b', only: ['bars'] }, { max: 14, grip: 9 }); assert.ok(!r.falls && !r.done && r.count.swing === 1, 'whoever does not let go hangs there: ' + JSON.stringify([r.falls, r.count])); }
// one jump, not two
assert.ok(run(`(() => { const C = PVP_PARKOUR; let up = null; const adv = C.advance; C.advance = dt => { adv(dt); if (up === null && slamState?.vel < 2 && slamState.vel > -4) { const was = slamState.vel; doJump(false); up = slamState.vel - was; } }; C.build(C.deal('one', { only: ['chimneys'] })); C.robot.run({ max: 6 }); C.advance = adv; return up; })()`) === 0, 'no second jump in the air');

// the same number: the same course, whatever was there before; another number: another one; and nothing of the old one stays
const print = plan => run(`(plan => { const C = PVP_PARKOUR; C.build(C.deal(plan.seed, plan)); const own = new Set(C.movers.map(m => m.box)); return [C.course.row.map(s => s.id).join(' '), wallColliders.length, MAP_GROUPS.parkour.children.length, wallColliders.reduce((s, b) => own.has(b) ? s : s + b.min.x * 3 + b.max.y * 7 + b.max.z, 0).toFixed(3), C.bars.length + C.zips.length + C.boards.length + C.checkpoints.length].join(' | '); })`)(plan);
const first = print({ seed: 'abc', hot: .3 }), others = Array.from({ length: 12 }, (_, i) => print({ seed: 'x' + i, hot: .3 })); assert.equal(print({ seed: 'abc', hot: .3 }), first); assert.ok(new Set(others.map(o => o.split(' | ')[0])).size > 9, 'twelve numbers, hardly twice the same'); assert.equal(new Set(others.map(o => o.split(' | ')[2])).size, 1, 'the old course is gone when the new one stands');
assert.ok(others.every(o => /walls$/.test(o.split(' | ')[0])), 'the walls are always the last');

// the street has room for the longest course: no house of the town stands where it goes (they are only drawn, nobody would bump into them)
const longest = run(`(() => { const C = PVP_PARKOUR; let far = 0; for (let n = 1; n < 40; n++) { const { row } = C.deal(C.level(n).seed, C.level(n)); far = Math.max(far, row.reduce((s, x) => s + (x.long || 42), -127)); } return far + 21; })()`);
const inTheWay = run(`(far => { let n = 0; const course = MAP_GROUPS.parkour.children.find(c => c.name === 'course'); MAP_GROUPS.parkour.traverse(m => { for (let o = m; o; o = o.parent) if (o === course) return; const p = m.isMesh && !m.isInstancedMesh && m.geometry.attributes.position; if (!p) return; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 8 && p.getY(i) > 7 && p.getY(i) < 40 && p.getZ(i) > -126 && p.getZ(i) < far) n++; }); return n; })`)(longest); assert.equal(inTheWay, 0, `something of the town stands on the course (it goes up to z ${longest})`);

// A key pressed a moment too early counts. You drop a metre and a half onto a roof, and a key is tapped so many pictures before your feet are there.
run(`(() => { const C = PVP_PARKOUR; C.hud = C.follow = null; C.build(C.deal('key', { only: ['arms'] })); return 0; })()`); const step = run('(code, on) => { keys[code] = on; updateMovement(1 / 60); MODE_RULES.parkour.tick(1 / 60); return { ground: isPlayerGrounded(), slide: window._slideUntil > Date.now(), up: slamState?.vel || 0 }; }');
function drop(code, early) {
  const begin = () => run(`(() => { const C = PVP_PARKOUR; C.me.going = true; C.begin(); C.go(); window._slideUntil = 0; for (const k of Object.keys(keys)) keys[k] = false; keys.KeyW = true; C.backTo({ x: 0, y: C.course.tops[0] + 1.4, z: C.course.starts[0] + 14, yaw: 0 }); C.me.speed = 8; return 0; })()`);
  const was = Date.now, t0 = was(); let n = 0; Date.now = () => t0 + n * 1000 / 60;
  try {
    begin(); let lands = 0; for (n = 1; n < 60 && !lands; n++) if (step('KeyQ', false).ground) lands = n; assert.ok(lands > 12, 'it is a real drop: ' + lands);
    begin(); for (n = 1; n < lands + 12; n++) { const s = step(code, n >= lands - early && n < lands - early + 2); if (s.slide || n > lands && s.up > 5) return s.slide ? 'slide' : 'jump'; } return 'nothing';
  } finally { Date.now = was; }
}
assert.equal(drop('ShiftLeft', 7), 'slide', 'Shift just before the feet are down'); assert.equal(drop('Space', 6), 'jump', 'Space just before the feet are down'); assert.equal(drop('Space', 16), 'nothing', 'long before: that was another jump'); assert.equal(drop('KeyQ', 5), 'nothing', 'no key, no move');
console.log(`PASS  parkour: ${ran} runs over ${stages.length} stages, ${fell} falls; levels ${Math.min(...times).toFixed(0)} to ${Math.max(...times).toFixed(0)} s; ${((Date.now() - t0) / 1000).toFixed(1)} s`); process.exit(0);
