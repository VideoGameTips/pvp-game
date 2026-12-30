#!/usr/bin/env node
// The game as an older iPad opens it (Safari 15): without the things public/older-safari.js brings along. PLAY begins a match, and what is painted with round
// corners is built. It is still Chrome: how Safari draws and scrolls is not seen here, only what is missing. ~15 s.
const assert = require('assert/strict'), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const URL = process.env.PVP_TEST_URL || 'http://localhost:3001/';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
  const older = async () => {
    const page = await browser.newPage({ viewport: { width: 820, height: 1180 }, hasTouch: true }); page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      const list = Object.getPrototypeOf(Int8Array).prototype;
      for (const [thing, ...names] of [[CanvasRenderingContext2D.prototype, 'roundRect'], [Path2D.prototype, 'roundRect'], [AbortSignal, 'timeout', 'any'], [Object, 'hasOwn', 'groupBy'], [String.prototype, 'at'], [list, 'at', 'findLast', 'toSorted'],
        [Array.prototype, 'at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with'], [Promise, 'withResolvers'], [window, 'requestIdleCallback', 'cancelIdleCallback', 'structuredClone', 'OffscreenCanvas']]) for (const name of names) delete thing[name];
    });
    return page;
  };
  try {
    const page = await older(); await require('./open-game')(page);
    const built = await page.evaluate(async () => { const out = {}; for (const id of ['zombie_tower', 'boss_arena', 'obby', 'parkour']) { try { await needMap(id); out[id] = MAP_GROUPS[id].children.length > 3; } catch (e) { out[id] = e.message; } } return out; });
    assert.deepEqual(built, { zombie_tower: true, boss_arena: true, obby: true, parkour: true }); await page.close();
    const first = await older(); await require('./open-game').ownMouse(first); await first.goto(URL, { waitUntil: 'load', timeout: 60_000 });
    await first.waitForFunction(() => typeof startGame === 'function' && !!myId, null, { timeout: 40_000 }); await first.click('#play-btn');
    await first.waitForFunction(() => gameStarted && !!match && !inLobby, null, { timeout: 40_000 });
    assert.deepEqual(errors, []); console.log('PASS  older Safari');
  } finally { await browser.close(); }
})().catch(e => { console.error('FAIL', String(e.message || e).slice(0, 400)); process.exit(1); });
