#!/usr/bin/env node
// What is fetched later (public/packs.js, and the maps of public/map-list.js): every file is there, none is part of the page as well, and one that does
// not come can be asked for again. And no map is forgotten: the list, the files that draw the maps and the server all speak of the same ones.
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
// The maps these files know how to draw. They are run in a world where every other name is a thing that can be called, read and gone through, and does nothing.
function plannedBy(source) {
  const drawn = new Set(), note = id => { drawn.add(id); };
  const nothing = new Proxy(function () {}, { get: (_, key) => key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? function* () {} : key === Symbol.unscopables ? undefined : nothing,
    set: () => true, has: () => true, apply: () => nothing, construct: () => nothing });
  const names = { planMap: note, planOwnMap: note, Math, Object, Array, Set, Map, WeakMap, Number, String, Infinity, NaN, undefined, console };
  const world = new Proxy(names, { has: () => true, get: (_, key) => key === Symbol.unscopables ? undefined : key in names ? names[key] : nothing, set: () => true });
  new Function('world', 'with (world) {\n' + source + '\n}')(world);
  return drawn;
}
function maps() {
  const { MAP_LIST, MODE_MAPS } = require(path.join(PUBLIC, 'map-list.js')), read = f => fs.readFileSync(path.join(PUBLIC, f), 'utf8');
  const same = (a, b, what) => assert.deepEqual([...a].sort(), [...b].sort(), what);
  for (const [id, { files }] of Object.entries({ ...MAP_LIST, ...MODE_MAPS })) {
    assert(files?.length, `${id}: map-list.js names no files for it`);
    for (const f of files) {
      assert(fs.existsSync(path.join(PUBLIC, f)), `${id}: there is no public/${f}`);
      assert(!html.includes(`<script src="${f}`), `${id}: ${f} is part of the page already`);
    }
    const drawn = plannedBy(files.map(read).join('\n;\n'));
    assert(drawn.has(id), `${id}: none of its files (${files.join(', ')}) draws it`);
    for (const other of drawn) assert(MAP_LIST[other] || MODE_MAPS[other], `${other}: ${files.join(' or ')} draws it, but it is not in map-list.js`);
  }
  // The server deals and checks maps by lists of its own.
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), at = server.indexOf('const MAP_IDS = ['), end = server.indexOf('\n}', server.indexOf('function mapPoolFor(', at)) + 2;
  const theirs = vm.runInNewContext(server.slice(at, end) + '\n({ NEW_MAP_IDS, MAP_IDS, FIVE_NEW_MAP_IDS, big: mapPoolFor("10v10"), pools: ["1v1", "2v2", "3v3", "5v5"].map(mapPoolFor) })');
  const ids = Object.keys(MAP_LIST), hill = /HILL_MAPS = new Set\((\[[^\]]*\])\)/.exec(read('map-loader.js'))[1];                     // (King of the Hill picks its own: no vote deals them)
  const inPool = p => ids.filter(id => MAP_LIST[id].pools?.includes(p) && !hill.includes(`'${id}'`));
  same(theirs.NEW_MAP_IDS.filter(id => !MAP_LIST[id]), [], 'server.js deals maps the page does not have');
  same(theirs.FIVE_NEW_MAP_IDS, inPool('5v5'), 'the 5v5 maps of server.js and of map-list.js');
  same(theirs.big, inPool('10v10'), 'the 10v10 maps of server.js and of map-list.js');
  console.log(`maps OK — ${ids.length} on the cards, ${Object.keys(MODE_MAPS).length} of a mode; not on the server's list: ${ids.filter(id => !theirs.MAP_IDS.includes(id)).join(', ') || 'none'}`);
}
(async () => {
  for (const [name, files] of Object.entries(page.PACKS)) for (const f of files) {
    assert(fs.existsSync(path.join(PUBLIC, f)), `${name}: there is no public/${f}`);
    assert(!new RegExp(`(src|href)="${f.replace(/[.]/g, '\\.')}["?]`).test(html), `${name}: ${f} is part of the page already`);
  }
  for (const name of [...Object.keys(page.MATCH_PACKS), ...Object.values(page.WEAPON_PACKS)]) assert(page.PACKS[name], `a match or a weapon asks for the pack ${name}, and there is none`);
  const items = require('../game-source').join();
  for (const id of Object.keys(page.WEAPON_PACKS)) assert(new RegExp(`\\bid: ?'${id}'`).test(items), `WEAPON_PACKS: there is no weapon ${id}`);
  maps();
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
