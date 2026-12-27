#!/usr/bin/env node
// The Antimatter Bomb, from the hand to the last light in the sky. One bottle at a time stands on the ground; what you hold then is its keypad, which takes X283K and nothing else, from a keyboard (you can still
// walk) and from fingers, and says whether you are too close. Then three seconds in which everybody is dragged to it, and nothing is left within 35 metres: whoever set it off neither, their own side is spared.
// The shock wave ends at 110 metres. Afterwards nothing of it is left on the graphics card or in the light. What the server does with it: verify-tactical-nuke-browser.js. ~10 s.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

// Who was an admin before it existed has it from the next time they come in; nobody else gets anything by that.
{
  const server = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8'), cut = (from, to) => { const i = server.indexOf(from); assert(i > 0, from + ' is not in server.js'); return server.slice(i, server.indexOf(to, i) + to.length); };
  const context = { ensureShopFields() {}, saveUsers() {}, RANK: { LEGEND_AT: 1 }, PRESTIGE_WRAP: { grant() {}, IDS: {} }, todayUTC: () => '', ffaProgressOf: () => ({}), levelProgressOf: () => ({}) };
  vm.runInNewContext(cut('const UNLOCK_CODES = {', '\n};') + cut('function signedIn(', '\n}\n') + 'this.come = signedIn;', context);
  const old = context.come('a', { isAdmin: true, unlocks: ['c4', 'from_long_ago'] }).unlocks; assert(old.includes('antimatter_bomb'), 'an admin of old does not get it'); assert(old.includes('from_long_ago') && old.filter(id => id === 'c4').length === 1, 'an admin loses something, or has it twice'); assert.deepEqual([...context.come('b', { unlocks: ['c4'] }).unlocks], ['c4'], 'somebody who is no admin gets it');
}

(async () => {
  const browser = await chromium.launch({ headless: true }), issues = [];
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } }); page.on('pageerror', e => issues.push('error on the page: ' + e.message));
    await require('./open-game')(page, 'war');
    await page.waitForFunction(() => PVP_BLAST.ready, null, { timeout: 20_000 }).catch(() => issues.push('the pictures of the fire did not come'));
    issues.push(...await page.evaluate(async () => {
      const issues = [], is = (ok, what) => { if (!ok) issues.push(what); }, wait = ms => new Promise(go => setTimeout(go, ms)), item = SUPPORT_ITEMS.find(s => s.id === 'antimatter_bomb'), heard = [], hits = [], sent = [], self = [], said = [];
      // the page's clock stands still and is put forward by hand, so that a slow computer sees the same; of the game only the steps that belong to the bomb are done (it stands in the menu)
      runFrame = () => {};                                             // (the page's own pictures would now and then do a step in between)
      let ahead = 0; { const now = performance.now(), date = Date.now(); performance.now = () => now + ahead; Date.now = () => date + ahead; } const pause = async () => { await wait(800); ahead += 800; await frame(.02); };      // (as long as the pad says yes or no)
      // (copies of the picture, for what is bent: how many are alive)
      let copies = 0; { const F = THREE.FramebufferTexture; THREE.FramebufferTexture = class extends F { constructor(...a) { super(...a); copies++; this.addEventListener('dispose', () => { copies--; }); } }; }
      const spot = [0, 0], frame = async dt => { pointerLocked = true; activeSlot = 'support'; camera.position.set(spot[0], 1.65, spot[1]); for (const s of FRAME_STEPS) if (['antimatter-pad', 'called in'].includes(s.name)) s.fn(dt, performance.now()); PVP_BLAST.tick(dt); PVP_SPECKS.tick(dt); await new Promise(go => requestAnimationFrame(go)); };
      const later = async (secs, step = .1) => { for (let left = secs; left > 0; left -= step) { ahead += Math.min(step, left) * 1000; await frame(Math.min(step, left)); } await frame(.01); };
      playSoundEvent = name => { heard.push(name); }; emitHit = (id, shot, weapon, at, head, more) => { hits.push([id, weapon, more?.damageOverride]); }; const emit = socket.emit; socket.emit = function (name, data) { if (name === 'tacNuke' || name === 'shoot') { sent.push([name, data]); return this; } return emit.apply(this, arguments); };
      applyBotDamageToPlayer = (weapon, by, n) => { self.push([weapon, n]); }; const announce = showAnnouncement; showAnnouncement = (...a) => { said.push(a[0]); return announce(...a); }; getMapBoundsRect = () => ({ halfX: 500, halfZ: 500 }); I18N.setLang('en'); MAP_TERRAIN[activeMapName] = undefined; wallColliders.length = 0;
      await needPack('antimatter'); is(item && WEAPON_PACKS[item.id] === 'antimatter', 'its file is not fetched for whoever holds it'); is(item.adminItem, 'everybody has it');
      selectedSupportIdx = SUPPORT_ITEMS.indexOf(item); isDead = false; gameStarted = true; inLobby = false; countdownActive = false; pilotedVehicle = null; euler.set(0, 0, 0); await frame(.02);
      const pad = () => document.getElementById('antimatter-pad'), text = () => pad()?.innerText.replace(/\s+/g, ' ') || 'closed', press = (key, code) => { const e = new KeyboardEvent('keydown', { key, code: code || (/\d/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase()), bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; };
      // in the hand, and on the ground
      const held = supportModels[selectedSupportIdx]; is(!!held?._hands && !held._hands.single, 'it is not held with both hands'); PVP_ANTIMATTER.pad(); is(!pad() && said.includes('PUT THE BOMB DOWN FIRST'), 'the pad opens without a bomb');
      deployItem(item); const first = myAntimatter(); spot[0] = 5; await frame(.02); deployItem(item); is(DEPLOYED.filter(d => d.item === item).length === 1 && myAntimatter() !== first, `${DEPLOYED.filter(d => d.item === item).length} of my bombs are out`); is(sent.filter(s => s[0] === 'shoot' && s[1].weapon === item.id).length === 2, 'the others are not told that it is there');
      theirItem({ weapon: item.id, ownerId: 'somebody', x: 200, y: 0, z: 200, dx: 0, dy: 0, dz: 1 }); is(DEPLOYED.filter(d => d.item === item).length === 2 && myAntimatter().ownerId === myId, "somebody else's is not seen, or taken for mine");
      const at = { x: myAntimatter().x, z: myAntimatter().z }, away = d => { spot[0] = at.x + d; spot[1] = at.z; };
      // the pad
      activateAbility(); await frame(.02); is(/TOO CLOSE/.test(text()), `next to it the pad says "${text()}"`); away(60); await frame(.02); is(/60 m away · safe/.test(text()), `sixty metres away it says "${text()}"`);
      const slot = activeSlot; for (const key of ['x', '2', '8', '3']) is(press(key), `the game gets the ${key} too`); is(activeSlot === slot && PVP_ANTIMATTER.typed === 4, `typed: ${PVP_ANTIMATTER.typed}, in the hand: ${activeSlot}`); is(!press('w'), 'you cannot walk while you type'); keys.KeyW = false;
      press('j'); is(pad().classList.contains('no') && !orbitalMarkers.length, 'a wrong code is taken'); await pause(); is(PVP_ANTIMATTER.typed === 0 && heard.includes('pad_no'), 'after a wrong code it does not start again'); press('5'); press('Backspace', 'Backspace'); is(PVP_ANTIMATTER.typed === 0, 'nothing can be taken back');
      press('e'); is(!pad(), 'E does not close it'); activateAbility(); isDead = true; await frame(.02); is(!pad(), 'it stays open for the dead'); isDead = false;
      document.body.classList.add('touch-ui'); activateAbility(); await frame(.02); const small = [...pad().querySelectorAll('div button')].filter(b => b.offsetWidth < 38 || b.offsetHeight < 38); is(pad().querySelectorAll('div button').length === 15 && !small.length, 'the keys are too small for fingers'); for (const c of 'X283') pad().querySelector(`[data-key="${c}"]`).click(); is(!orbitalMarkers.length, 'it goes off too soon');
      // it falls in on itself
      const squad = gameBots.splice(0), blocked = friendlyFireBlocked, alone = mine => { for (const id in remoteMeshes) if (!mine.includes(id) && !TRAINING_DUMMIES.some(d => d.id === id)) delete remoteMeshes[id]; }; alone([]);      // (other checks play on the same server at the same time: whoever of them walks in is none of ours)
      friendlyFireBlocked = id => id === 'mate';
      const people = [['b10', 10, 0], ['b34', 0, 34], ['b36', 0, -36], ['b80', -80, 0], ['b120', 120, 0], ['mate', -12, 0]].map(([id, x, z]) => { const m = remoteMeshes[id] = new THREE.Group(); m.position.set(at.x + x, 0, at.z + z); const b = { id, x: at.x + x, z: at.z + z, y: 0, hp: 300, dead: false }; gameBots.push(b); return b; }), one = id => people.find(b => b.id === id);
      const before = scene.children.length; pad().querySelector('[data-key="K"]').click(); is(pad().classList.contains('yes') && heard.includes('pad_yes'), 'the right code is not taken'); const o = orbitalMarkers[0]; is(o?.radius === 35 && o.weapon === item.id && o.damage === 999, `it is set off as ${JSON.stringify([o?.radius, o?.weapon, o?.damage])}`);
      is(JSON.stringify(sent.find(s => s[0] === 'tacNuke')?.[1]) === JSON.stringify({ x: at.x, z: at.z, delay: 3000, weapon: item.id }), 'the others are not told that it goes off'); away(20); await frame(.02); is(/RUN/i.test(document.getElementById('nuke-count')?.innerText || ''), 'whoever set it off is not told to run'); document.body.classList.remove('touch-ui');
      await pause(); await later(.9); is(!pad(), 'the pad stays open'); is(!myAntimatter() && DEPLOYED.some(d => d.ownerId === 'somebody'), 'the bottle still stands there, or a wrong one is gone'); is(PVP_BLAST.gust.w < -.3 && Object.hasOwn(scene, 'onBeforeRender'), 'neither grass nor light go towards it'); is(one('b10').kbVX < -5 && Math.abs(one('b80').kbVX || 0) < .01, `dragged: at ten metres ${one('b10').kbVX}, at eighty ${one('b80').kbVX}`); is(_extVel.x < -.5, `twenty metres away I am not dragged (${_extVel.x})`);
      // and goes off
      alone(people.map(b => b.id)); hits.length = 0; o.fireAt = 0; updateCalledIn(.02); const dead = hits.filter(h => !h[2]).map(h => h[0]).sort().join(); is(dead === 'b10,b34', `killed: ${dead || 'nobody'}`); is(hits.every(h => h[1] === item.id), 'by something else'); is(self.some(h => h[0] === item.id && h[1] > 900), 'twenty metres away I live'); is(heard.includes('antimatter_fall'), 'it falls in without a sound');
      const strokes = scene.children.length; is(strokes > before + 5, 'there is hardly anything to be seen'); is(!document.getElementById('flashbang-blind') || document.getElementById('flashbang-blind').style.display === 'none', 'whoever set it off is blinded'); is(document.querySelectorAll('#nuke-flash').length === 1, 'no flash'); hits.length = 0; away(300);
      await later(2.2); const wave = Object.fromEntries(hits.map(h => [h[0], h[2]])); is(wave.b36 > wave.b80 && wave.b80 > 25 && wave.b36 <= 200 && !wave.b120 && !wave.mate, `the shock wave costs ${JSON.stringify(wave)}`); is(heard.includes('antimatter_boom'), 'it goes off without a sound');
      // nothing of it stays
      const light = () => [sun.intensity, mapAmbient.intensity, mapSkyFill.intensity].join(), day = light(); renderer.render(scene, camera); is(light() === day, 'its light stays on after the picture'); const left = () => scene.children.filter(o => /antimatter|shock-wave|on-the-ground/.test(o.name)).length; renderer.render(scene, camera); is(left() > 5, `only ${left()} things are seen of it`); await later(28, .25); renderer.render(scene, camera);
      is(!Object.hasOwn(scene, 'onBeforeRender') && !orbitalMarkers.length && !nukeWaves.length && !(PVP_BLAST.gust.w), 'light, ring, wave or wind are still there'); is(!PVP_BLAST.count, `${PVP_BLAST.count} balls of fire are left`);
      is(!left() && !copies, `half a minute later there are still ${left()} things of it and ${copies} copies of the picture`);
      // too far away for the pull; somebody else's hurts nobody from here
      self.length = hits.length = 0; away(20); await frame(.02); detonateTacNuke({ x: at.x, z: at.z, radius: 35, ownerId: 'somebody', damage: 0, weapon: item.id, kind: BIG_BOMBS[item.id] }); is(!self.length && !hits.length, "somebody else's is dealt from my screen"); clearDeployed(); is(!DEPLOYED.length, 'a bottle is left after the match');
      // the match ends while the pad is open; and what is typed into a field belongs there
      deployItem(item); activateAbility(); const field = document.body.appendChild(document.createElement('input')), into = new KeyboardEvent('keydown', { key: 'x', code: 'KeyX', bubbles: true, cancelable: true }); field.dispatchEvent(into); is(!!pad() && !PVP_ANTIMATTER.typed, 'the pad takes what is typed into a field'); field.remove(); clearDeployed(); is(!pad(), 'the pad stays on the screen after the match');
      // the match ends while it is still falling in on itself
      await later(30, .25); warnTacNuke(at.x, at.z, 3000, 0, 'somebody', item.id); await later(1.5); renderer.render(scene, camera); is(PVP_BLAST.gust.w < -.3 && copies > 0, 'the second one does not fall in on itself'); matchEpoch++; clearDeployed(); await later(.3); renderer.render(scene, camera); is(!left() && !copies && !PVP_BLAST.gust.w && !Object.hasOwn(scene, 'onBeforeRender') && !document.getElementById('nuke-count'), `after the match there is still something of it: ${[left(), copies, PVP_BLAST.gust.w]}`);
      friendlyFireBlocked = blocked; gameBots.splice(0, 99, ...squad); return issues;
    }));
  } finally { await browser.close(); }
  console.log(issues.length ? 'ANTIMATTER FAILED\n  ' + issues.join('\n  ') : 'antimatter OK — one bottle, a pad that takes X283K from keys and fingers, three seconds of falling in, nothing left within 35 metres, whoever set it off neither, and afterwards nothing of it stays'); process.exit(issues.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
