#!/usr/bin/env node
// The table of what is done every frame (public/frame.js): the order, a step that breaks, a step that ends the frame, coming and going.
//   node tools/verify-frame.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const PUBLIC = path.join(__dirname, '..', 'public');
const said = [], page = { performance, console: { error: (...a) => said.push(a.join(' ')) } };
vm.createContext(page);
vm.runInContext(fs.readFileSync(path.join(PUBLIC, 'frame.js'), 'utf8') + ';Object.assign(globalThis, { eachFrame, offFrame, runFrame, FRAME_OVER, frameCosts, names: () => FRAME_STEPS.map(s => s.name).join(" ") });', page);
const { eachFrame, offFrame, runFrame, FRAME_OVER, names } = page, done = [], step = n => () => { done.push(n); }, frame = () => { done.length = 0; runFrame(0.016, 1000, true); return done.join(' '); };
eachFrame('early', step('early'), 'draw');                       // told before the one it stands in front of
eachFrame('move', step('move')); eachFrame('draw', step('draw'));
eachFrame('late', step('late'), 'draw'); eachFrame('first', step('first'), 'early');
assert.equal(names(), 'move first early late draw'); assert.equal(frame(), 'move first early late draw');
eachFrame('early', () => { throw new Error('broken'); });
assert.equal(frame(), 'move first late draw', 'one that breaks stops nobody'); frame(); assert.equal(said.length, 1, 'and says so once, not every frame');
eachFrame('early', dt => { assert.equal(dt, 0.016); return FRAME_OVER; }); assert.equal(frame(), 'move first', 'nothing after a step that ends the frame');
eachFrame('early', () => offFrame('late')); assert.equal(frame(), 'move first late draw'); assert.equal(frame(), 'move first draw', 'gone from the next frame on');
// In the game: nobody stands in front of a step that does not exist (it would be done after the picture).
const text = fs.readdirSync(PUBLIC).filter(f => f.endsWith('.js') && f !== 'game.js' && f !== 'frame.js').map(f => fs.readFileSync(path.join(PUBLIC, f), 'utf8')).concat(require('../game-source').join()).join('\n');
const all = new Set([...text.matchAll(/eachFrame\('([^']+)'/g)].map(m => m[1])), wanted = [...text.matchAll(/eachFrame\('[^']+',.*, ?'([^']+)'\);/g)].map(m => m[1]);
assert(all.size > 100 && wanted.length > 10);
assert.deepEqual(wanted.filter(n => !all.has(n)), [], 'a step to stand in front of that does not exist');
console.log(`frame OK — ${all.size} steps, ${wanted.length} of them from other files`);
