#!/usr/bin/env node
// An explosion on the page: the simulated one (public/blast.js) is there in time, is drawn in one stroke however many there are, leaves its mark on the ground
// and is gone again; a skin has the same fire in its own colours, the nuke a mushroom, the balloon water, the gear and the clock stand before the fire; its bits
// bounce on the ground; and as long as the pictures are not here, the old ones are drawn. ~8 s.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ headless: true }), issues = [];
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } }); page.on('pageerror', e => issues.push('error on the page: ' + e.message));
    await require('./open-game')(page);
    await page.waitForFunction(() => PVP_BLAST.ready, null, { timeout: 20_000 }).catch(() => issues.push('the pictures of the blast did not come'));
    issues.push(...await page.evaluate(async () => {
      const issues = [], is = (ok, what) => { if (!ok) issues.push(what); }, wait = ms => new Promise(go => setTimeout(go, ms)), at = (x = 0) => { const v = new THREE.Vector3(0, -.8, -9).applyQuaternion(camera.quaternion).add(camera.position); v.x += x; return v; };
      const drawn = () => scene.children.find(o => o.name === 'blasts'), balls = () => { let n = 0; scene.traverse(o => { if (/^(Sphere|Cylinder|Torus|Ring|Circle)Geometry$/.test(o.geometry?.type) && o.material.transparent && !o.isInstancedMesh && o.visible) n++; }); return n; }, pushed = applyBlastImpulse; let shoves = 0;
      const go = secs => { for (let i = 0; i < secs * 25; i++) { PVP_BLAST.tick(.04); PVP_SPECKS.tick(.04); } };      // (nobody plays: the clock is ours)
      applyBlastImpulse = () => { shoves++; }; playSoundEvent = () => {}; go(.2); const before = balls();
      const { width, height } = drawn().material.uniforms.blast.value.image; is(width === 1728 && height === 864, `the sheet is ${width} x ${height}: blast.js reads 2 x 6 x 6 pictures of 144`);
      spawnExplosion(at()); is(shoves === 1, 'it does not shove anybody'); is(balls() === before, 'the old fireball is drawn as well'); is(PVP_BLAST.count >= 2, 'no ball of fire');
      go(.25); is(drawn().visible && drawn().geometry.instanceCount >= 2, 'it is not drawn: ' + drawn().geometry.instanceCount);
      for (let i = 0; i < 120; i++) spawnExplosion(at(i % 9 - 4)); is(PVP_BLAST.count === 280, `a hundred and twenty at once are ${PVP_BLAST.count} balls, 280 are the most`);
      go(.12); is(drawn().geometry.instanceCount === 280, 'not all of them are drawn'); is(scene.children.filter(o => o.name === 'blasts').length === 1, 'more than one stroke');
      const last = PVP_SPECKS.count?.('burnt'); is(last === undefined || last > 0, 'no mark on the ground');
      go(4); is(PVP_BLAST.count === 0 && !drawn().visible, `${PVP_BLAST.count} balls are still there after four seconds`);
      // the skins: the same fire, in their colours
      const dye = () => [...drawn().geometry.attributes.dye.array.slice(0, 4)], spare = (o, key) => ({ ...o, [key]: false }), top = () => { const a = drawn().geometry.attributes.place.array; let y = -1e9; for (let i = 0; i < drawn().geometry.instanceCount; i++) y = Math.max(y, a[i * 4 + 1]); return y; };
      spawnExplosion(at()); go(.1); is(dye()[3] === 0, 'the plain fire is painted'); go(4);
      for (const [name, boom] of Object.entries(BOOM_THEMES)) {
        if (boom.splash || boom.melon) { spawnExplosion(at(), boom); is(!PVP_BLAST.count && PVP_WATER.slots.some(s => s.t < 1) && (!boom.melon || PVP_MELON.count > 20), name + ' does not burst as what it is'); PVP_WATER.clear(); PVP_MELON.clear(); continue; }      // (water and melons: checks of their own)
        spawnExplosion(at(), spare(spare(boom, 'orbital'), 'eclipse')); go(.1); const [fire, core, smoke, own] = dye(), n = PVP_BLAST.count; is(n >= 2 && (own === 0 || own === 2 || fire === boom.fire && core === boom.core && smoke === boom.smoke), `${name}: the fire has the wrong colours: ${dye().map(c => c.toString(16))}`);
        is(own === (['orbital', 'nuke'].includes(name) ? 0 : 1), `${name}: painted ${own}`); is(boom.stopwatch || balls() === before, `${name}: something of the old burst is drawn as well`);
        if (boom.mushroom) { is(n >= 15, 'the mushroom has ' + n + ' balls'); const from = top(); go(1.4); is(top() - from > 5, `the mushroom climbs ${(top() - from).toFixed(1)} metres`); }
        if (boom.stopwatch) { let behind = 0; scene.traverse(o => { if (o.name === 'stopwatch-blast') o.traverse(q => { if (q.material && q.renderOrder <= drawn().renderOrder) behind++; }); }); is(behind === 0, `${behind} parts of the clock are behind the fire`); }
        go(4); is(PVP_BLAST.count === 0, name + ': does not go away');
      }
      spawnExplosion(at(), { gear: true, ring: 0xffba48 }); go(.1); const gear = scene.children.find(o => o.name === 'industrial-gear-blast'); is(gear && gear.renderOrder > drawn().renderOrder && PVP_BLAST.count >= 2, 'the gear does not stand before a fire'); go(4);
      for (const s of MODEL_SKINS) {      // and every gun that bursts, as somebody else fires it
        const w = WEAPONS.find(x => x.id === s.weapon), look = skinLookById(s.id); if (!w || !_SKIN_EXPLOSIVE.has(projectileKind(w.id, w)) || !look?.boom || look.boom.sound) continue;
        rocketExplode(at(), w.id, null, { damageRemotes: false, skinLook: look }); go(.1); is(PVP_BLAST.count >= 2, s.id + ' bursts without a fire'); go(4);
      }
      // the bits: they come to rest on the ground, they do not fall through it
      const floor = getGroundEyeY(at().x, at().z, 3) - PLAYER_EYE_HEIGHT, chips = scene.children.filter(o => o.isInstancedMesh && o.geometry.type === 'BoxGeometry' && o.count !== undefined && o.geometry.attributes.fade), lowest = () => { let y = 1e9; for (const c of chips) for (let i = 0; i < c.count; i++) y = Math.min(y, c.instanceMatrix.array[i * 16 + 13]); return y; };
      throwBoomBits(at(), BOOM_THEMES.glaze, floor); go(1.2); is(lowest() > floor && lowest() < floor + .2, `after a second the lowest sprinkle is ${(lowest() - floor).toFixed(2)} m above the ground`); go(3); await wait(1600);
      // no pictures: as it was
      const real = PVP_BLAST.burst; PVP_BLAST.burst = () => false; spawnExplosion(at()); is(balls() === before + 3, 'without the pictures there is no explosion at all'); spawnExplosion(at(), BOOM_THEMES.nuke); is(balls() === before + 3 + 3 + 1 + 5, `without the pictures the nuke is ${balls() - before - 3} pieces, not 9`); PVP_BLAST.burst = real;
      applyBlastImpulse = pushed; return issues;
    }));
  } finally { await browser.close(); }
  console.log(issues.length ? 'BLAST FAILED\n  ' + issues.join('\n  ') : 'blast OK — drawn in one stroke, never more than 280 balls, gone after four seconds, every skin in its own colours, bits lie on the ground'); process.exit(issues.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
