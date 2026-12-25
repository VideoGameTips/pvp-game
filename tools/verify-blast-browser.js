#!/usr/bin/env node
// An explosion on the page: the simulated one (public/blast.js) is there in time, is drawn in one stroke however many there are, leaves its mark on the ground
// and is gone again; a skin keeps the burst of its own; and as long as the pictures are not here, the old one is drawn. ~8 s.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ headless: true }), issues = [];
  try {
    const page = await browser.newPage({ viewport: { width: 900, height: 600 } }); page.on('pageerror', e => issues.push('error on the page: ' + e.message));
    await require('./open-game')(page);
    await page.waitForFunction(() => PVP_BLAST.ready, null, { timeout: 20_000 }).catch(() => issues.push('the pictures of the blast did not come'));
    issues.push(...await page.evaluate(async () => {
      const issues = [], is = (ok, what) => { if (!ok) issues.push(what); }, wait = ms => new Promise(go => setTimeout(go, ms)), at = (x = 0) => { const v = new THREE.Vector3(0, -.8, -9).applyQuaternion(camera.quaternion).add(camera.position); v.x += x; return v; };
      const drawn = () => scene.children.find(o => o.name === 'blasts'), balls = () => scene.children.filter(o => o.geometry?.type === 'SphereGeometry' && o.material.transparent).length, pushed = applyBlastImpulse; let shoves = 0;
      const go = secs => { for (let i = 0; i < secs * 25; i++) { PVP_BLAST.tick(.04); PVP_SPECKS.tick(.04); } };      // (nobody plays: the clock is ours)
      applyBlastImpulse = () => { shoves++; }; playSoundEvent = () => {}; go(.2); const before = balls();
      const { width, height } = drawn().material.uniforms.blast.value.image; is(width === 1728 && height === 864, `the sheet is ${width} x ${height}: blast.js reads 2 x 6 x 6 pictures of 144`);
      spawnExplosion(at()); is(shoves === 1, 'it does not shove anybody'); is(balls() === before, 'the old fireball is drawn as well'); is(PVP_BLAST.count >= 2, 'no ball of fire');
      go(.25); is(drawn().visible && drawn().geometry.instanceCount >= 2, 'it is not drawn: ' + drawn().geometry.instanceCount);
      for (let i = 0; i < 60; i++) spawnExplosion(at(i % 9 - 4)); is(PVP_BLAST.count === 64, `sixty at once are ${PVP_BLAST.count} balls, 64 are the most`);
      go(.12); is(drawn().geometry.instanceCount === 64, 'not all of them are drawn'); is(scene.children.filter(o => o.name === 'blasts').length === 1, 'more than one stroke');
      const last = PVP_SPECKS.count?.('burnt'); is(last === undefined || last > 0, 'no mark on the ground');
      spawnExplosion(at(), BOOM_THEMES.glaze); is(balls() === before + 3, 'the burst of a skin is not its own any more');
      go(3); await wait(1500); is(PVP_BLAST.count === 0 && !drawn().visible, `${PVP_BLAST.count} balls are still there after three seconds`); is(balls() === before, 'the burst of the skin stays');
      const real = PVP_BLAST.burst; PVP_BLAST.burst = () => false; spawnExplosion(at()); is(balls() === before + 3, 'without the pictures there is no explosion at all'); PVP_BLAST.burst = real;
      applyBlastImpulse = pushed; return issues;
    }));
  } finally { await browser.close(); }
  console.log(issues.length ? 'BLAST FAILED\n  ' + issues.join('\n  ') : 'blast OK — drawn in one stroke, never more than 64 balls, gone after three seconds, skins keep their own'); process.exit(issues.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
