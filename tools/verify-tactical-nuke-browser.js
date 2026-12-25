#!/usr/bin/env node
// The Tactical Nuke, on the page and on the server. It comes down where you look, up a hillside too; everybody sees a ring with a wall of light, reads the seconds (RUN for whoever
// stands in it) and hears the siren; the cloud is one stroke of simulated fire, climbs forty metres and is gone after eleven seconds; inside the ring everybody and every vehicle is
// dead, outside nobody; the side that dropped it is spared; no tank saves a player. ~8 s.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// ── the server: who is told, who gets the fallout, and that armour does not help ──
{
  const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8'), handlers = {}, sent = [], sick = [], later = [];
  const person = (id, x, more) => ({ id, account: id, matchId: 'm', x, y: 1, z: 0, hp: 300, dead: false, kills: 0, deaths: 0, ...more });
  const players = { self: person('self', 60), near: person('near', 24), far: person('far', 26), else: person('else', 26, { matchId: 'other' }) };
  const context = { players, users: {}, HUB_MATCH: 'hub', PRESTIGE_WRAP: { ownsPrestigeWrap: () => true, IDS: {} }, WEAPON_DAMAGE: {}, console, Date, Math, Number, String, Object,
    socket: { id: 'self', on: (name, fn) => { handlers[name] = fn; }, emit() {} }, io: { to: id => ({ emit: (event, data) => sent.push({ to: id, event, data }) }) }, setTimeout: (fn, ms) => later.push([fn, ms]),
    emitToMatch: (room, event, data) => sent.push({ to: 'all', event, data }), emitToMatchExcept: (room, id, event, data) => sent.push({ to: 'others', event, data }), radiation: { apply: t => sick.push(t.id) },
    hellfireWeapon: () => false, blocksFriendlyFire: () => false, validJavelinHit: () => true, validFissionHit: () => true, tryDeflectPlayerHit: () => false, serverHitDamage: d => ({ tac_nuke: 500 })[d.weapon] || 100, shielded: () => false, creditFfaDamage() {}, flames: { contact: () => true } };
  vm.createContext(context); vm.runInContext(source.match(/^const (?:near|text|shown) = .*$/gm).join('\n'), context);
  for (const fn of ['cleanSkinId', 'cleanKillTags']) { const at = source.indexOf(`function ${fn}(`); vm.runInContext(source.slice(at, source.indexOf('\n}\n', at) + 3), context); }
  for (const from of ['const TAC_NUKE_RADIUS', "socket.on('hit',"]) { const at = source.indexOf(from); assert(at > 0, from + ' is not in server.js'); vm.runInContext(source.slice(at, source.indexOf('\n  });', at) + 6), context); }
  handlers.tacNuke({ x: 'here', z: 0 }); handlers.tacNuke(null); assert.equal(sent.length, 0, 'nonsense is passed on');
  handlers.tacNuke({ x: 0, z: 0, delay: 5000 }); handlers.tacNuke({ x: 0, z: 0, delay: 5000 });
  assert.deepEqual(sent.map(s => [s.to, s.event, s.data.ownerId]), [['others', 'tacNuke', 'self']], 'the others are told once, and who it was'); assert.equal(later[0][1], 5000);
  later[0][0](); assert.deepEqual(sick, ['self', 'far'], 'fallout is for this match, outside the ring (radiation.apply leaves out the side that dropped it)');
  players.near._veh = { i: 0, hp: 2500, at: Date.now() }; handlers.hit({ targetId: 'near', weapon: 'ak20', bulletId: 'a' }); assert.equal(players.near.hp, 300, 'a tank stops bullets');
  handlers.hit({ targetId: 'near', weapon: 'tac_nuke', bulletId: 'b' }); assert(players.near.dead, 'a tank stops the nuke');
}

(async () => {
  const browser = await chromium.launch({ headless: true }), issues = [];
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } }); page.on('pageerror', e => issues.push('error on the page: ' + e.message));
    await require('./open-game')(page, 'war');
    await page.waitForFunction(() => PVP_BLAST.ready, null, { timeout: 20_000 }).catch(() => issues.push('the pictures of the fire did not come'));
    issues.push(...await page.evaluate(async () => {
      const issues = [], is = (ok, what) => { if (!ok) issues.push(what); }, wait = ms => new Promise(go => setTimeout(go, ms)), heard = [], hits = [], shown = () => document.getElementById('nuke-count')?.innerText.replace(/\s+/g, ' ') || '';
      playSoundEvent = name => { heard.push(name); }; emitHit = (id, shot, weapon) => { hits.push(id + ' ' + weapon); }; getMapBoundsRect = () => ({ halfX: 500, halfZ: 500 }); I18N.setLang('en');
      // where it comes down
      const land = MAP_TERRAIN[activeMapName], stood = [camera.position.clone(), camera.quaternion.clone()], look = (y, down) => { camera.position.set(0, y, 0); camera.quaternion.setFromEuler(new THREE.Euler(-down, 0, 0)); return -groundAimedAt(12, 90, 45).z; };
      const about = (got, want, what) => is(Math.abs(got - want) < 2.2, `${what}: it comes down ${got.toFixed(1)} m away instead of ${want}`);
      MAP_TERRAIN[activeMapName] = undefined; about(look(1.65, Math.atan(1.65 / 30)), 30, 'on a floor'); about(look(1.65, -.3), 45, 'at the sky');
      MAP_TERRAIN[activeMapName] = (x, z) => Math.max(0, (-z - 15) * .5); about(look(1.65, 0), 18.3, 'at a hillside'); MAP_TERRAIN[activeMapName] = () => 20; about(look(21.65, Math.atan(1.65 / 30)), 30, 'up on a hill'); about(look(21.65, -.3), 45, 'from a hill at the sky');
      MAP_TERRAIN[activeMapName] = undefined; camera.position.set(0, 1.65, 10); camera.quaternion.set(0, 0, 0, 1);
      // somebody else's: the ring, the seconds, the siren, the bomb
      warnTacNuke(0, 0, 5000, 0, 'somebody'); const ring = orbitalMarkers[0]; updateCalledIn(.02); is(ring.mesh.children.length === 1 && ring.mesh.children[0].geometry.parameters.radiusTop === 25, 'the ring has no wall of light');
      is(/^5 .*RUN/i.test(shown()), `in the ring it says "${shown()}"`); is(heard.includes('nuke_siren'), 'whoever did not drop it hears no siren'); camera.position.z = 40; updateCalledIn(.02); is(/^5/.test(shown()) && !/RUN/i.test(shown()), `outside the ring it says "${shown()}"`);
      ring.fireAt = Date.now() + 1300; updateCalledIn(.02); is(/^2/.test(shown()), `with 1.3 s left it says "${shown()}"`); is(scene.getObjectByName('nuke-bomb') && heard.includes('nuke_fall'), 'no bomb falls');
      // it goes off
      const drawn = () => scene.children.find(o => o.name === 'blasts'), go = secs => { for (let i = 0; i < secs * 20; i++) { PVP_BLAST.tick(.05); PVP_SPECKS.tick(.05); } }, top = () => { const a = drawn().geometry.attributes.place.array; let y = 0; for (let i = 0; i < drawn().geometry.instanceCount; i++) y = Math.max(y, a[i * 4 + 1]); return y; };
      ring.fireAt = 0; updateCalledIn(.02); is(!orbitalMarkers.length && !shown(), 'the ring or the seconds stay'); is(!hits.length, 'the hits come from somebody who did not drop it'); go(.3); const early = top();
      is(PVP_BLAST.count > 120 && drawn().geometry.instanceCount === PVP_BLAST.count, `${PVP_BLAST.count} balls, ${drawn().geometry.instanceCount} drawn`); is(scene.children.filter(o => o.name === 'blasts').length === 1, 'more than one stroke');
      for (let i = 0; i < 30; i++) spawnExplosion(new THREE.Vector3(i % 5, 1, -6)); go(.1); is(PVP_BLAST.count > 240 && PVP_BLAST.count <= 216 + 64, `with thirty grenades in it: ${PVP_BLAST.count} balls`);
      go(4); is(early < 22 && top() > 36, `it climbs from ${early.toFixed(0)} to ${top().toFixed(0)} metres`);
      const { place, dye } = drawn().geometry.attributes, white = [], rest = []; for (let i = 0; i < drawn().geometry.instanceCount; i++) (dye.getW(i) === 2 ? white : rest).push([Math.hypot(place.getX(i), place.getZ(i)), place.getY(i)]);
      const rings = [white.filter(b => b[1] > 25), white.filter(b => b[1] <= 25)], cap = Math.max(...rest.filter(b => b[1] > 25).map(b => b[0])); is(rings.every(r => r.length > 20 && Math.max(...r.map(b => b[0])) - Math.min(...r.map(b => b[0])) < 3), `the white rings are not round: ${rings.map(r => r.length)}`); is(rings[0][0]?.[0] > cap, `the wide ring (${rings[0][0]?.[0].toFixed(0)} m) is hidden in the cap (${cap.toFixed(0)} m)`); go(4); is(PVP_BLAST.count > 100, 'the smoke is gone too soon'); is(!Array.from({ length: drawn().geometry.instanceCount }, (_, i) => dye.getW(i)).includes(2), 'the white rings stay as long as the smoke'); go(3.2); is(PVP_BLAST.count === 0, `${PVP_BLAST.count} balls are left after eleven seconds`);
      // mine: who dies, and in what
      const body = (id, x, z) => { const m = remoteMeshes[id] = new THREE.Group(); m.position.set(x, 0, z); return m; }; for (const id in remoteMeshes) if (!TRAINING_DUMMIES.some(d => d.id === id)) delete remoteMeshes[id];
      body('inside', 24, 0); body('outside', 26, 0); body('mate', 5, 5); const blocked = friendlyFireBlocked; friendlyFireBlocked = id => id === 'mate';
      const tank = (x, y = 0, more = {}) => { const v = { i: 900, kind: 'tank', hp: 2500, dead: false, guns: [], g: new THREE.Group(), x, y, z: 0, yaw: 0, pitch: 0, roll: 0, box: new THREE.Box3(new THREE.Vector3(x - 1, y, -1), new THREE.Vector3(x + 1, y + 2, 1)), ...more }; PVP_VEHICLES.fleet.push(v); return v; };
      const near = tank(20), away = tank(30), above = tank(10, 90), theirs = tank(8, 0, { bot: { body: { id: 'mate' } } }); wallColliders.push(new THREE.Box3(new THREE.Vector3(9, 0, -9), new THREE.Vector3(10, 9, 9)));      // (a wall in between)
      camera.position.set(0, 1.65, 3); warnTacNuke(0, 0, 5000, 500); updateCalledIn(.02); is(/^5/.test(shown()) && !/RUN/i.test(shown()), `whoever dropped it reads "${shown()}"`); orbitalMarkers[0].fireAt = 0; updateCalledIn(.02);
      is(hits.join() === 'inside tac_nuke', `hit: ${hits.join() || 'nobody'}`); is(near.dead && !away.dead && !above.dead && !theirs.dead, `vehicles gone: in the ring ${near.dead}, outside ${away.dead}, ninety metres up ${above.dead}, of our side ${theirs.dead}`);
      wallColliders.pop(); PVP_VEHICLES.fleet.length -= 4; friendlyFireBlocked = blocked; for (const id of ['inside', 'outside', 'mate']) delete remoteMeshes[id]; PVP_BLAST.clear();
      // the pictures are not here: the plain mushroom, larger
      const real = PVP_BLAST.nuke, plain = spawnMushroomCloud; let old = 0; PVP_BLAST.nuke = () => false; spawnMushroomCloud = (at, big) => { old = big; }; detonateTacNuke({ x: 0, z: 0, radius: 25, ownerId: 'somebody', damage: 0 }); is(old > 2, 'without the pictures there is no cloud at all'); PVP_BLAST.nuke = real; spawnMushroomCloud = plain;
      heard.length = 0; await wait(700); is(heard.includes('nuke_boom') && heard.filter(n => n === 'explosion').length >= 3, `the bang is not heard: ${heard.join() || 'nothing'}`);
      // a match that ends takes the seconds with it
      warnTacNuke(0, 0, 5000, 0, 'somebody'); updateCalledIn(.02); clearDeployed(); updateCalledIn(.02); is(!shown(), 'the seconds are still there after the match');
      // what you hold: a box with two hands on it
      const i = SUPPORT_ITEMS.findIndex(s => s.id === 'tac_nuke'), box = supportModels[i]; is(!!box && !!box._hands && !box._hands.single, 'it is not held with both hands');
      MAP_TERRAIN[activeMapName] = land; camera.position.copy(stood[0]); camera.quaternion.copy(stood[1]); await wait(60); return issues;
    }));
  } finally { await browser.close(); }
  console.log(issues.length ? 'NUKE FAILED\n  ' + issues.join('\n  ') : 'nuke OK — lands where you look, everybody is warned, one stroke of real fire, dead inside the ring also in a tank, nobody outside it'); process.exit(issues.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
