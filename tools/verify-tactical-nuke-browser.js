#!/usr/bin/env node
// The Tactical Nuke, on the page and on the server. It comes down where you look, up a hillside too; everybody sees a ring with a wall of light, reads the seconds (RUN for whoever
// stands in it) and hears the siren; the cloud is one stroke of simulated fire, climbs forty metres and is gone after eleven seconds; inside the ring everybody and every vehicle is
// dead, outside nobody; the side that dropped it is spared; no tank saves a player. One white flash, and for three seconds it is the only light there is. Its shock wave reaches people one
// after the other, throws and hurts them the less the farther out they are (75 m), turns over light vehicles, and leaves nothing behind. The Mega Nuke is the same, ten times as large. ~12 s.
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
    hellfireWeapon: () => false, blocksFriendlyFire: () => false, validJavelinHit: () => true, validFissionHit: () => true, validIceHit: () => true, coldHit() {}, tryDeflectPlayerHit: () => false, serverHitDamage: d => d.damageOverride || ({ tac_nuke: 500 })[d.weapon] || 100, shielded: () => false, creditFfaDamage() {}, flames: { contact: () => true } };
  vm.createContext(context); vm.runInContext(source.match(/^const (?:near|text|shown|ADMIN_SKIN_IDS) = .*$/gm).join('\n'), context);
  for (const fn of ['cleanSkinId', 'cleanKillTags']) { const at = source.indexOf(`function ${fn}(`); vm.runInContext(source.slice(at, source.indexOf('\n}\n', at) + 3), context); }
  vm.runInContext(source.match(/^const BIG_BOMBS = .*$/m)[0], context);
  for (const from of ["socket.on('tacNuke',", "socket.on('hit',"]) { const at = source.indexOf(from); assert(at > 0, from + ' is not in server.js'); vm.runInContext(source.slice(at, source.indexOf('\n  });', at) + 6), context); }
  handlers.tacNuke({ x: 'here', z: 0 }); handlers.tacNuke(null); assert.equal(sent.length, 0, 'nonsense is passed on');
  handlers.tacNuke({ x: 0, z: 0, delay: 5000 }); handlers.tacNuke({ x: 0, z: 0, delay: 5000 });
  assert.deepEqual(sent.map(s => [s.to, s.event, s.data.ownerId]), [['others', 'tacNuke', 'self']], 'the others are told once, and who it was'); assert.equal(later[0][1], 5000);
  later[0][0](); assert.deepEqual(sick, ['self', 'far'], 'fallout is for this match, outside the ring (radiation.apply leaves out the side that dropped it)');
  // the Antimatter Bomb goes the same way: they hear which one it is, it leaves no fallout, no tank stops it. Nothing else is passed on as a weapon
  const again = (weapon, wait = 4000) => { players.self._nukeAt -= wait; sent.length = 0; handlers.tacNuke({ x: 0, z: 0, delay: 3000, weapon }); return sent[0]?.data.weapon; }, rang = later.length;
  assert.equal(again('antimatter_bomb'), 'antimatter_bomb', 'the others are not told that it is antimatter'); assert.equal(later.length, rang, 'antimatter leaves fallout'); assert.equal(again('<b>'), 'tac_nuke', 'anything is passed on as a weapon'); assert.equal(again('constructor'), 'tac_nuke', 'a word of the language is taken for a bomb');
  // the Mega Nuke's fallout begins where its ring ends, 250 metres out
  sick.length = 0; players.far.dead = false; players.far.x = 240; players.near.x = 260; assert.equal(again('mega_nuke'), 'mega_nuke'); later.at(-1)[0](); assert.deepEqual(sick, ['near'], 'the fallout of the Mega Nuke is for ' + sick); players.near.x = 24; players.far.x = 26;
  players.far._veh = { i: 1, hp: 2500, at: Date.now() }; handlers.hit({ targetId: 'far', weapon: 'antimatter_bomb', bulletId: 'c', damageOverride: 999 }); assert(players.far.dead, 'a tank stops antimatter');
  players.near._veh = { i: 0, hp: 2500, at: Date.now() }; handlers.hit({ targetId: 'near', weapon: 'ak20', bulletId: 'a' }); assert.equal(players.near.hp, 300, 'a tank stops bullets');
  handlers.hit({ targetId: 'near', weapon: 'tac_nuke', bulletId: 'w', damageOverride: 160 }); assert(players.near.hp === 300 && players.near._veh.hp === 2240, 'the shock wave is for the armour, not for who sits behind it');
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
      runFrame = () => {}; let ahead = 0; { const now = performance.now(), date = Date.now(); performance.now = () => now + ahead; Date.now = () => date + ahead; }      // (the page's clock stands still and is put forward by hand: a slow computer sees the same)
      const later = async secs => { for (let left = secs; left > 0; left -= .1) { ahead += Math.min(.1, left) * 1000; await new Promise(go => requestAnimationFrame(go)); } };
      // (copies of the picture, for what is bent: how many are alive)
      let copies = 0; { const F = THREE.FramebufferTexture; THREE.FramebufferTexture = class extends F { constructor(...a) { super(...a); copies++; this.addEventListener('dispose', () => { copies--; }); } }; }
      playSoundEvent = name => { heard.push(name); }; emitHit = (id, shot, weapon, at, head, more) => { hits.push(id + ' ' + weapon + (more ? ' ' + more.damageOverride : '')); }; getMapBoundsRect = () => ({ halfX: 500, halfZ: 500 }); I18N.setLang('en');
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
      for (let i = 0; i < 30; i++) spawnExplosion(new THREE.Vector3(i % 5, 1, -6)); go(.1); is(PVP_BLAST.count > 330 && PVP_BLAST.count <= 312 + 280, `with thirty grenades in it: ${PVP_BLAST.count} balls`);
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
      // the flash: everybody's screen is white, once, and clears; the light of it is put on for a picture and taken off again
      const sheet = () => document.querySelectorAll('#nuke-flash'), pale = () => +(sheet()[0]?.style.opacity || 0), light = () => [sun.intensity, mapAmbient.intensity, mapSkyFill.intensity, ...sun.position.toArray(), sun.color.getHex(), scene.background?.getHex?.()].join(); PVP_BLAST.clear(); nukeWaves.length = 0; await later(3);
      sheet().forEach(e => e.remove()); renderer.render(scene, camera); const day = light(), bang = (x, z, more = {}) => detonateTacNuke({ x, z, radius: 25, ownerId: myId, damage: 0, fireAt: 1, ...more }); let shone = 0;
      camera.position.set(0, 1.65, 60); bang(0, 0); await later(.12); is(sheet().length === 1 && pale() > .95, `whoever dropped it sees no white flash (${pale()})`); is(Object.hasOwn(scene, 'onBeforeRender'), 'the nuke gives no light'); { const was = scene.onBeforeRender; scene.onBeforeRender = (...a) => { was(...a); shone = Math.max(shone, sun.intensity); }; }
      renderer.render(scene, camera); is(shone > 5, `its light is only ${shone}`); is(light() === day, 'the light of it stays on after the picture'); is(!!scene.getObjectByName('shock-wave') && copies === 1, `there is no shock wave to be seen (${copies} copies of the picture)`);
      const settings = GAMEPLAY_SETTINGS.screenFx; GAMEPLAY_SETTINGS.screenFx = 0; sheet()[0].remove(); nukeFlash(); is(!sheet().length, 'the screen effects are off, and it still flashes'); GAMEPLAY_SETTINGS.screenFx = settings; is(PVP_BLAST.seenFrom(60) === 1 && PVP_BLAST.seenFrom(300) === .5 && PVP_BLAST.seenFrom(2000) === .25, 'from far away it is as bright as next to it');
      // the shock wave: it comes one after the other, throws and hurts less the farther out, a third behind a wall, never our own side, nobody beyond 75 metres
      nukeWaves.length = 0; hits.length = 0; for (const id in remoteMeshes) if (!TRAINING_DUMMIES.some(d => d.id === id)) delete remoteMeshes[id]; const squad = gameBots.splice(0), people = [['w30', 30, 0], ['w50', 0, 50], ['w70', -70, 0], ['w90', 90, 0], ['walled', 0, -30], ['mate', -30, 0]].map(([id, x, z]) => { body(id, x, z); const b = { id, x, z, y: 0, hp: 300, dead: false }; gameBots.push(b); return b; }), at_ = id => people.find(b => b.id === id);
      friendlyFireBlocked = id => id === 'mate'; wallColliders.push(new THREE.Box3(new THREE.Vector3(-9, 0, -21), new THREE.Vector3(9, 14, -20))); const jeep = tank(0, 0, { kind: 'jeep', hp: 600, i: 901, z: 41 }), heavy = tank(41), far = tank(80); let over = 0; const crashed = PVP_VEHICLES.crash; camera.position.set(0, 1.65, 44); _extVel.x = _extVel.z = 0; slamState = null; isDead = false; pilotedVehicle = null;
      const told = nukeWaves.length; nukeWaves.push({ x: 0, y: .5, z: 0, from: Date.now() - 700, radius: 25, ownerId: myId, damage: 500, weapon: 'tac_nuke', kind: BIG_BOMBS.tac_nuke, epoch: matchEpoch, had: new Set() }); const w = nukeWaves[told], after = secs => { w.from = Date.now() - secs * 1000; nukeWave(Date.now()); }, thrown = id => Math.hypot(at_(id).kbVX || 0, at_(id).kbVZ || 0);
      after(.7); is(thrown('w30') > 30 && !thrown('w50') && _extVel.z === 0, `after .7 s: thrown ${['w30', 'w50'].map(thrown)}`); is(at_('w30').kbVX > 0, 'thrown towards it'); after(1); is(_extVel.z > 8 && _extVel.z < 30 && slamState?.vel > 3, `I am thrown back ${_extVel.z} m/s`); after(2); after(2.2);
      const hurt = Object.fromEntries(hits.map(h => h.split(' ')).map(([id, , n]) => [id, +n])); is(hurt.w30 > hurt.w50 && hurt.w50 > hurt.w70 && hurt.w70 >= 20 && hurt.w30 <= 160 && !hurt.w90, `hurt: ${JSON.stringify(hurt)}`); is(hurt.walled < hurt.w30 * .5, `behind a wall it costs ${hurt.walled}`); is(!hurt.mate && thrown('mate') < thrown('w30') * .75, 'our own side is hurt by it, or thrown as far'); is(!thrown('w90'), 'it throws people ninety metres away');
      is(new Set(hits).size === hits.length, `somebody is hit twice: ${hits}`); is(jeep.tumble || jeep.dead, 'a jeep stays where it is'); is(!heavy.dead && !heavy.tumble && heavy.hp < 2000, `a tank 41 m away has ${heavy.hp} left`); is(far.hp === 2500, 'a tank 80 m away is hurt');
      after(4); is(!nukeWaves.length, 'the wave never ends'); wallColliders.pop(); PVP_VEHICLES.fleet.length -= 3; friendlyFireBlocked = blocked; for (const b of people) delete remoteMeshes[b.id]; gameBots.splice(0, 99, ...squad); _extVel.x = _extVel.z = 0; slamState = null;
      // the Mega Nuke, ten times as large: from the middle outwards nobody is left within 250 metres, and that is not done in one picture; its wave ends at 750; its cloud is as high as a mountain, and a small map is seen far enough for it
      { PVP_BLAST.clear(); PVP_SPECKS.clear(); nukeWaves.length = 0; hits.length = 0; for (const id in remoteMeshes) if (!TRAINING_DUMMIES.some(d => d.id === id)) delete remoteMeshes[id]; for (const [id, x, z] of [['m30', 30, 0], ['m200', 200, 0], ['m245', 0, 245], ['m300', -300, 0], ['m700', 0, -700], ['m800', 800, 0], ['mate', 60, 0]]) body(id, x, z);
        friendlyFireBlocked = id => id === 'mate'; const was = camera.far = 200, truck = tank(150), away = tank(260), burnt = () => hits.filter(h => h.endsWith('mega_nuke')).map(h => h.split(' ')[0]).join(), run = secs => { for (let i = 0; i < secs * 20; i++) { ahead += 50; nukeWave(Date.now()); PVP_BLAST.tick(.05); PVP_SPECKS.tick(.05); } };
        camera.position.set(0, 1.65, 480); detonateTacNuke({ x: 0, z: 0, radius: SUPPORT_ITEMS.find(s => s.id === 'mega_nuke').nukeRadius, ownerId: myId, damage: 999, weapon: 'mega_nuke', kind: BIG_BOMBS.mega_nuke }); is(burnt() === 'm30', `at once it kills ${burnt() || 'nobody'}`); is(camera.far > 2000, `one sees only ${camera.far} metres far`);
        run(.5); is(burnt() === 'm30,m200,m245', `the Mega Nuke kills ${burnt()}`); is(truck.dead && !away.dead, `vehicles: at 150 metres ${truck.dead}, at 260 ${away.dead}`); run(4); const cost = Object.fromEntries(hits.filter(h => / \d+$/.test(h)).map(h => [h.split(' ')[0], +h.split(' ')[2]])); is(cost.m300 > cost.m700 && cost.m700 >= 20 && cost.m300 <= 200 && !cost.m800 && !cost.mate, `its wave costs ${JSON.stringify(cost)}`);
        run(5); is(top() > 300, `its cloud is ${top().toFixed(0)} metres high`); await later(30); is(camera.far === was, `afterwards one sees ${camera.far} metres far instead of ${was}`); PVP_BLAST.clear(); nukeWaves.length = 0; PVP_VEHICLES.fleet.length -= 2; friendlyFireBlocked = blocked; camera.position.set(0, 1.65, 60); }
      // grass and trees bow to it
      { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, 4, .2).translate(0, 2, 0), PVP_BLAST.bows(new THREE.MeshLambertMaterial(), .05), 1); m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = false; scene.add(m); renderer.render(scene, camera); is(renderer.info.programs.some(p => /bows/.test(p.cacheKey)) && !renderer.getContext().getError(), 'the paint of the trees does not compile'); scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); }
      // the pictures are not here: the plain mushroom, larger
      const real = PVP_BLAST.nuke, plain = spawnMushroomCloud; let old = 0; PVP_BLAST.nuke = () => false; spawnMushroomCloud = (at, big) => { old = big; }; detonateTacNuke({ x: 0, z: 0, radius: 25, ownerId: 'somebody', damage: 0 }); is(old > 2, 'without the pictures there is no cloud at all'); PVP_BLAST.nuke = real; spawnMushroomCloud = plain;
      nukeWaves.length = 0; heard.length = 0; await wait(700); is(heard.includes('nuke_boom') && heard.filter(n => n === 'explosion').length >= 3, `the bang is not heard: ${heard.join() || 'nothing'}`);
      await later(4); PVP_BLAST.clear(); PVP_SPECKS.clear(); renderer.render(scene, camera); is(!sheet().length && !scene.getObjectByName('shock-wave') && !Object.hasOwn(scene, 'onBeforeRender') && light() === day, 'flash, wave or light are still there after three and a half seconds'); is(!copies, `${copies} copies of the picture are never thrown away`);
      // a match that ends takes the seconds with it
      warnTacNuke(0, 0, 5000, 0, 'somebody'); updateCalledIn(.02); clearDeployed(); updateCalledIn(.02); is(!shown(), 'the seconds are still there after the match');
      // what you hold: a box with two hands on it
      const i = SUPPORT_ITEMS.findIndex(s => s.id === 'tac_nuke'), box = supportModels[i]; is(!!box && !!box._hands && !box._hands.single, 'it is not held with both hands');
      MAP_TERRAIN[activeMapName] = land; camera.position.copy(stood[0]); camera.quaternion.copy(stood[1]); await wait(60); return issues;
    }));
  } finally { await browser.close(); }
  console.log(issues.length ? 'NUKE FAILED\n  ' + issues.join('\n  ') : 'nuke OK — lands where you look, everybody is warned, one stroke of real fire, dead inside the ring also in a tank; one flash, one shock wave that throws and hurts less the farther out, and nothing of it stays; the Mega Nuke does the same ten times as large'); process.exit(issues.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
