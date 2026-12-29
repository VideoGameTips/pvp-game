#!/usr/bin/env node
// The Water Balloon Launcher (public/water.js, looks-skins.js). It bursts into water, not into fire, and hurts like the rocket it is. The water is up at once, much of it white, down again in a second and a half, and leaves a
// puddle that dries. The balloon one sees in front is the one that flies, and its rags have the same colour. In the hand the water runs to and fro, the shot empties the rubber fingers and a reload fills a new balloon. '8 s.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ headless: true }), issues = [];
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } }); page.on('pageerror', e => issues.push('error on the page: ' + e.message)); page.on('console', m => { if (/shader error|webglprogram/i.test(m.text())) issues.push('the graphics card does not take it: ' + m.text().slice(0, 300)); });
    await require('./open-game')(page); await page.evaluate(() => needPack('skins')); await page.waitForFunction(() => PVP_BLAST.ready && window.PVP_WATER && typeof buildRPGWaterBalloonLauncher === 'function', null, { timeout: 30_000 }).catch(() => issues.push('the water did not come'));
    issues.push(...await page.evaluate(async () => {
      const issues = [], is = (ok, what) => { if (!ok) issues.push(what); }, V = (x, y, z) => new THREE.Vector3(x, y, z), W = PVP_WATER, sounds = [], hits = [], specks = []; let fires = 0;
      runFrame = () => {}; playSoundEvent = name => { sounds.push(name); }; emitHit = (id, shot, weapon, at, head, more) => { hits.push([id, more?.damageOverride ?? getClientWeaponDamage(weapon)]); }; const emit = socket.emit; socket.emit = () => socket;
      { const b = PVP_BLAST.burst, a = PVP_SPECKS.add; PVP_BLAST.burst = (...x) => { fires++; return b(...x); }; PVP_SPECKS.add = (shape, o) => { specks.push([shape, o.color]); return a(shape, o); }; }
      MAP_TERRAIN[activeMapName] = undefined; delete MAP_RAMPS[activeMapName]; wallColliders.length = 0; mapDestructibles.length = 0; floorExistsAt = () => true; isDead = false; gameStarted = true; inLobby = false; countdownActive = false; pilotedVehicle = null; match = null;
      for (const id in remoteMeshes) { scene.remove(remoteMeshes[id]); delete remoteMeshes[id]; } gameBots.splice(0); for (const o of scene.children) if (!/^(blasts)?$/.test(o.name) || o.isGroup) o.visible = false; camera.children.forEach(o => { o.visible = false; });
      camera.position.set(0, 1.65, 0); euler.set(0, 0, 0); camera.quaternion.setFromEuler(euler); camera.updateMatrixWorld(true); scene.background = new THREE.Color(0x7fa8d8);
      const go = secs => { for (let i = 0; i < secs * 60; i++) { W.tick(1 / 60); PVP_SPECKS.tick(1 / 60); } }, gl = renderer.getContext(), wide = gl.drawingBufferWidth, high = gl.drawingBufferHeight;
      const look = () => { renderer.render(scene, camera); const px = new Uint8Array(wide * high * 4); gl.readPixels(0, 0, wide, high, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
      W.ready(); go(.2); look(); go(.2); const plain = look();
      // what of the picture is not as it was: how much (in a hundredth of all), how much of that is white, how high up it goes (0 the bottom, 1 the top)
      const seen = () => { const now = look(); let n = 0, white = 0, top = 0; for (let i = 0; i < now.length; i += 4) if (Math.abs(now[i] - plain[i]) + Math.abs(now[i + 1] - plain[i + 1]) + Math.abs(now[i + 2] - plain[i + 2]) > 36) { n++; if (Math.min(now[i], now[i + 1], now[i + 2]) > 200) white++; top = Math.max(top, (i / 4 / wide | 0) / high); } return { much: n / wide / high * 100, white: white / Math.max(1, n) * 100, top }; };

      const skin = skinLookById('rpg_water_balloon'); is(skin.projectile === 'water_balloon' && skin.boom === BOOM_THEMES.splash, 'the skin no longer throws balloons that burst into water');
      // one flies, in the colour of the one that stood in front, and the next one is another
      const color = W.COLORS[W.mine], shot = makeBulletMesh(0x55bbff, .15, 'rpg', true, skin); scene.add(shot); shot.position.set(0, 1.5, -3); go(.05); shot.position.set(0, 1, -8.6); go(.05);
      is(shot._alignToDir && new THREE.Color(color).convertLinearToSRGB().equals(shot.children[0].material.uniforms.color.value), 'another balloon flies than the one in front'); is(W.COLORS[W.mine] !== color, 'the next one has the same colour'); is(specks.some(s => s[0] === 'bead'), 'it loses no drops'); scene.remove(shot);
      const put = list => { for (const id in remoteMeshes) delete remoteMeshes[id]; for (const id in list) { const mesh = remoteMeshes[id] = new THREE.Group(); mesh.position.set(...list[id]); players[id] = { id, isBot: true, hp: 300 }; } }, foes = { near: [1, 0, -9], four: [-4, 0, -9], six: [6, 0, -9] };
      const cost = how => { hits.length = 0; put(foes); rocketExplode(V(0, .25, -9), 'rpg', null, how); return JSON.stringify(hits); }, usual = cost({}); fires = 0; sounds.length = specks.length = 0; PVP_BLAST.clear(); PVP_SPECKS.clear();
      const wet = cost({ skinLook: skin }); is(wet === usual && hits.length === 2, `it hurts otherwise than the rocket: ${wet}, not ${usual}`); is(!fires, 'there is fire'); is(sounds.join() === 'water_burst', 'it sounds like ' + sounds); is(specks.filter(s => s[0] === 'chip' && s[1] === color).length >= 11, 'the rags have another colour than the balloon');
      // up at once and white, and down again
      go(.3); const up = seen(); is(up.much > 9 && up.top > .72, `after three tenths of a second it covers ${up.much.toFixed(1)} % and reaches ${up.top.toFixed(2)}`); is(up.white > 15 && up.white < 80, `${up.white.toFixed(0)} % of it is white`); is(gl.getError() === 0, 'the graphics card complains');
      go(1.35); const down = seen(); is(down.top < .5, `after a second and a half water still hangs at ${down.top.toFixed(2)}`); is(down.much > 2, 'there is no puddle'); go(8.6); const dry = seen(); is(dry.much < .1, `${dry.much.toFixed(1)} % is still wet after ten seconds`);
      for (let i = 0; i < 10; i++) W.burst(V(i - 5, .2, -9), 1, 0); is(W.slots.length === 4, `ten at once are ${W.slots.length}`); W.clear(); is(seen().much < .1 || (PVP_SPECKS.clear(), seen().much < .1), 'it cannot be cleared away');
      W.burst(V(0, 6, -9), 1, 0); go(.25); is(seen().much > 3 && !W.slots.some(s => s.pool.visible), 'high up in the air it does not burst, or leaves a puddle there'); W.clear();
      // in the hand
      const g = buildRPGWaterBalloonLauncher(), loaded = g.getObjectByName('loaded'); let tank = null; g.traverse(o => { if (o.material?.uniforms?.level) tank = o.material.uniforms; }); camera.add(g); g.updateMatrixWorld(true); let clock = 0; const hold = secs => { for (let i = 0; i < secs * 60; i++) g._tick(1 / 60, clock += 1 / 60); };
      hold(1); is(loaded.visible && loaded.scale.x > .1 && tank.up.value.y > .99, 'at rest there is no fat balloon, or the water stands askew'); euler.y += .5; hold(.05); const askew = Math.abs(tank.up.value.x); is(askew > .03, `the water does not care when you turn (${askew.toFixed(3)})`); hold(5); is(Math.abs(tank.up.value.x) < .01, 'it never comes to rest');
      g._flash.visible = true; hold(.04); g._flash.visible = false; g._reloadDur = 2000; g._reloadStart = Date.now() - 40; hold(.05); is(!loaded.visible, 'after the shot the balloon is still there'); g._reloadStart = Date.now() - 900; hold(.05); const half = loaded.scale.x; g._reloadStart = Date.now() - 1700; hold(.05); is(half > .05 && half < .1 && loaded.scale.x > .1, `it does not swell: ${half.toFixed(3)}, ${loaded.scale.x.toFixed(3)}`);
      is(g._sightLine && g._flash && !/undefined|NaN/.test([loaded.scale.x, tank.level.value, ...tank.up.value.toArray()].join()), 'something of it is not a number'); camera.remove(g); socket.emit = emit; return issues;
    }));
  } finally { await browser.close(); }
  if (issues.length) { console.error('FAIL\n' + issues.map(i => '  · ' + i).join('\n')); process.exit(1); }
  console.log('Water balloons: OK. Water instead of fire, up at once and white, down in a second and a half, a puddle that dries; the balloon in front is the one that flies.');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
