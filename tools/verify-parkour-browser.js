#!/usr/bin/env node
// Parkour in the page: the card leads onto the roofs, the clock runs, roofs light up and say which stage comes, whoever wins may go on to the next level, whoever
// loses runs this one again, and the arena's own display is away.
// Then two pages that run alone are asked, both press R, and race for two rounds, every round on a course of its own that is the same on both, with the same score, until one has won and one has lost; and whoever is left
// alone by the other gets a win without a reward. A runner is put before the finish by hand, so nobody has to run the course here (verify-parkour.js does). ~35 s.
const assert = require('assert/strict'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
  const come = async name => {      // (the world is not drawn: two of them without a graphics card would take minutes)
    const page = await (await browser.newContext({ viewport: { width: 420, height: 260 } })).newPage(); page.on('pageerror', e => errors.push(`${name}: ${e.message}`)); await require('./open-game')(page); await require('./open-game').menusOnly(page, 2);
    await page.evaluate(name => { document.getElementById('name-input').value = name + (Math.random() * 1e5 | 0); startGame(); }, name); await page.waitForFunction(() => inLobby && gameStarted, null, { timeout: 25_000 }); return page;
  };
  const run = async page => { await page.evaluate(() => { teardownMatchWorld(); selectMode('parkour'); }); await page.waitForFunction(() => match?.type === 'parkour' && window.PVP_PARKOUR?.me.going, null, { timeout: 25_000 }); };
  const nearly = (page, back = 6) => page.evaluate(back => { const C = PVP_PARKOUR, f = C.finish; C.me.at = C.checkpoints.length - 1; C.backTo({ x: 0, y: f.y, z: f.z + back, yaw: 0 }); keys.KeyW = true; }, back);
  try {
    const [a, b] = await Promise.all(['Anna', 'Ben'].map(come));
    // alone
    await run(a); assert.ok(await a.evaluate(() => document.body.classList.contains('parkour') && getComputedStyle(document.getElementById('crosshair')).display === 'none' && !document.querySelector('#pk-ask:not([hidden])')), 'only what parkour needs is on the screen');
    await a.waitForFunction(() => PVP_PARKOUR.me.phase === 'run' && PVP_PARKOUR.me.clock > .3, null, { timeout: 20_000 }); await a.evaluate(() => { const c = PVP_PARKOUR.checkpoints[0]; PVP_PARKOUR.backTo({ x: c.x, y: c.y, z: c.z, yaw: 0 }); }); await a.waitForFunction(() => PVP_PARKOUR.me.at === 0 && PVP_PARKOUR.checkpoints[0].lamps[0].material.opacity > .7, null, { timeout: 9000 });
    const said = await a.evaluate(() => ({ stage: document.querySelector('#pk-stage b').textContent, small: document.querySelector('#pk-stage small').textContent, name: PVP_PARKOUR.course.row[1].name, of: PVP_PARKOUR.course.row.length, tip: document.getElementById('pk-note').textContent, tips: PVP_PARKOUR.course.row[1].tip, rival: PVP_PARKOUR.rival?.name, ticks: document.querySelectorAll('#pk-line u').length })); assert.deepEqual([said.stage, said.small, said.rival, said.ticks], [said.name, `2 / ${said.of}`, 'TUMBLE', said.of]); assert.ok(said.tips.includes(said.tip), JSON.stringify(said));
    // slower than the other one: this level again. Quicker: the next one, and it is kept
    for (const [clock, words, button, level] of [[500, /TUMBLE WINS/, /AGAIN/, 1], [20, /LEVEL 1 DONE/, /LEVEL 2/, 2]]) {
      await a.evaluate(t => { PVP_PARKOUR.me.clock = t; }, clock); await nearly(a); await a.waitForFunction(() => PVP_PARKOUR.me.done && !document.getElementById('pk-end').hidden, null, { timeout: 15_000 });
      const end = await a.evaluate(() => ({ said: document.getElementById('pk-end').innerText, time: JSON.parse(localStorage.getItem('pvp_parkour_times'))[1], kept: +localStorage.getItem('pvp_parkour_level') || 1, done: PVP_PARKOUR.me.done, seed: PVP_PARKOUR.course.seed })); assert.match(end.said, words); assert.match(end.said, button); assert.ok(end.said.includes(end.done.toFixed(2)) && Math.abs(end.time - end.done) < .02 && end.kept === level, JSON.stringify(end));
      await a.evaluate(() => { keys.KeyW = false; }); await a.waitForFunction(() => PVP_PARKOUR.me.after > .6, null, { timeout: 9000 }); await a.evaluate(() => PVP_PARKOUR.again()); await a.waitForFunction(() => PVP_PARKOUR.rival, null, { timeout: 9000 }); const now = await a.evaluate(() => [PVP_PARKOUR.me.level, PVP_PARKOUR.course.seed, PVP_PARKOUR.rival?.name]); assert.deepEqual([now[0], now[1] === end.seed, now[2]], [level, level === 1, level === 1 ? 'TUMBLE' : 'DASH']);
      await a.waitForFunction(() => PVP_PARKOUR.me.phase === 'run', null, { timeout: 20_000 });
    }
    // two who run alone
    await run(b); await Promise.all([a, b].map(p => p.waitForFunction(() => document.querySelector('#pk-ask:not([hidden])'), null, { timeout: 9000 }))); assert.match(await a.evaluate(() => document.getElementById('pk-ask').innerText), /Ben\d+/);
    for (const p of [a, b]) { await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true }))); await p.waitForTimeout(150); }
    await Promise.all([a, b].map(p => p.waitForFunction(() => PVP_PARKOUR.net.on && PVP_PARKOUR.net.round === 1, null, { timeout: 30_000 }))); assert.deepEqual(await a.evaluate(() => [mpHost(), PVP_PARKOUR.net.need, PVP_PARKOUR.net.ids.length]), [true, 3, 2]); for (const p of [a, b]) await p.evaluate(() => { PVP_PARKOUR.net.need = 2; });
    const who = await Promise.all([a, b].map(p => p.evaluate(() => myId))), courses = [];
    for (const round of [1, 2]) {
      await Promise.all([a, b].map(p => p.waitForFunction(n => PVP_PARKOUR.net.round === n && PVP_PARKOUR.me.phase === 'run', round, { timeout: 20_000 }))); const [mine, theirs] = await Promise.all([a, b].map(p => p.evaluate(() => { const C = PVP_PARKOUR, own = new Set(C.movers.map(m => m.box)); return [C.course.seed, C.course.row.map(s => s.id).join(' '), wallColliders.reduce((s, b) => own.has(b) ? s : s + b.min.x * 3 + b.max.y + b.max.z, 0).toFixed(2)].join(' | '); }))); assert.equal(mine, theirs, 'the same course on both'); courses.push(mine); await nearly(a, 4); await nearly(b, 14);
      const cards = await Promise.all([a, b].map(async p => { await p.waitForFunction(() => PVP_PARKOUR.net.card, null, { timeout: 15_000 }); return p.evaluate(() => ({ best: PVP_PARKOUR.net.card.best, wins: PVP_PARKOUR.net.wins, said: document.querySelector('#pk-end b').textContent, marks: document.querySelectorAll('#pk-score u .on').length })); }));
      assert.deepEqual(cards.map(c => c.best), [who[0], who[0]]); assert.deepEqual(cards[0].wins, cards[1].wins); assert.equal(cards[0].wins[who[0]], round); await a.waitForTimeout(250);
    }
    assert.notEqual(courses[0], courses[1], 'every round a course of its own');
    await Promise.all([a, b].map(p => p.waitForFunction(() => match?.over, null, { timeout: 12_000 }))); assert.deepEqual(await Promise.all([a, b].map(p => p.evaluate(() => document.getElementById('match-over-title').textContent))), ['VICTORY', 'DEFEAT']);
    // again, and one of them goes
    await Promise.all([a, b].map(run)); await Promise.all([a, b].map(p => p.waitForFunction(() => document.querySelector('#pk-ask:not([hidden])'), null, { timeout: 9000 }))); for (const p of [b, a]) { await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', bubbles: true }))); await p.waitForTimeout(150); }
    await Promise.all([a, b].map(p => p.waitForFunction(() => PVP_PARKOUR.net.on && PVP_PARKOUR.net.round === 1, null, { timeout: 30_000 }))); await a.evaluate(() => { teardownMatchWorld(); selectMode('lobby13'); }); await b.waitForFunction(() => match?.over && match.forfeit, null, { timeout: 12_000 }); assert.match(await b.evaluate(() => document.getElementById('match-over-sub').textContent), /left/);
    assert.ok(await a.evaluate(() => !document.body.classList.contains('parkour') && !document.querySelector('#pk-ask:not([hidden])') && sun.target.position.length() === 0), 'back in the lobby nothing of it is left'); assert.deepEqual(errors, []);
    console.log('PASS  parkour in the page, alone and against somebody');
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL', String(e.message || e).slice(0, 600)); process.exit(1); });
