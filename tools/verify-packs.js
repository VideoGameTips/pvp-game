#!/usr/bin/env node
// What is fetched later (public/packs.js): every file is there, none is part of the page as well, and one that does not come can be asked for again.
//   node tools/verify-packs.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const PUBLIC = path.join(__dirname, '..', 'public'), html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
const asked = [], down = new Set();                     // a page of its own: it only notes which files are asked for, and says when one has come
const page = { URL, console, setTimeout, document: {
  querySelector: () => ({ getAttribute: () => 'game.js?v=abc' }), createElement: tag => ({ tag, remove() {} }),
  head: { append(el) { if (el.rel === 'preload') return; const url = el.src || el.href; asked.push(url); setImmediate(() => down.has(url.split('?')[0]) ? el.onerror() : el.onload()); } },
} };
vm.createContext(page);
vm.runInContext(fs.readFileSync(path.join(PUBLIC, 'packs.js'), 'utf8') + ';Object.assign(globalThis, { PACKS, MATCH_PACKS, WEAPON_PACKS, needPack, havePack, needFiles });', page);
(async () => {
  for (const [name, files] of Object.entries(page.PACKS)) for (const f of files) {
    assert(fs.existsSync(path.join(PUBLIC, f)), `${name}: there is no public/${f}`);
    assert(!new RegExp(`(src|href)="${f.replace(/[.]/g, '\\.')}["?]`).test(html), `${name}: ${f} is part of the page already`);
  }
  for (const name of [...Object.keys(page.MATCH_PACKS), ...Object.values(page.WEAPON_PACKS)]) assert(page.PACKS[name], `a match or a weapon asks for the pack ${name}, and there is none`);
  const items = require('../game-source').join();
  for (const id of Object.keys(page.WEAPON_PACKS)) assert(new RegExp(`\\bid: ?'${id}'`).test(items), `WEAPON_PACKS: there is no weapon ${id}`);
  const bar = [];
  await Promise.all([page.needPack('oldMaps', at => bar.push(at)), page.needPack('oldMaps')]);
  assert.deepEqual(asked, Array.from(page.PACKS.oldMaps, f => f + '?v=abc'), 'each file once, in order, with the version of the page');
  assert.equal(bar.at(-1), 1); assert(page.havePack('oldMaps') && !page.havePack('backrooms'));
  const [look, , second] = page.PACKS.backrooms;
  down.add(second);
  await assert.rejects(page.needPack('backrooms'), /could not load/); assert(!page.havePack('backrooms'));
  down.clear(); asked.length = 0;
  await page.needPack('backrooms'); assert(page.havePack('backrooms')); assert(!asked.some(u => u.startsWith(look)), 'what had come is not fetched again');
  console.log(`packs OK — ${Object.keys(page.PACKS).length} of them, ${new Set(Object.values(page.PACKS).flat()).size} files`);
})().catch(e => { console.error('✗', e.message); process.exit(1); });
