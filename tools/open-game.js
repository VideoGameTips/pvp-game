// Opens the game in `page` for a check, and comes back when it can be looked at: connected, the guns and skins fetched, and the packs named as well.
//   await require('./open-game')(page, 'battle_simulator', 'mode_boss');
module.exports = async (page, ...packs) => {
  // Until then the lobby is drawn four times a second instead of sixty: a check's browser draws without a graphics card, and that is where its time goes.
  await page.addInitScript(() => {
    const real = window.requestAnimationFrame;
    const slow = window.requestAnimationFrame = go => setTimeout(() => real.call(window, go), 250);
    window._drawAgain = () => { if (window.requestAnimationFrame === slow) window.requestAnimationFrame = real; };
  });
  await page.goto(process.env.PVP_TEST_URL || 'http://localhost:3001/', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForFunction(() => typeof needPack === 'function' && typeof myId !== 'undefined' && !!myId && typeof PVP_EASY !== 'undefined', null, { timeout: 60_000 });
  await page.evaluate(async names => { for (const name of names) await needPack(name); }, ['guns', 'skins', ...packs]);
  await page.evaluate(() => _drawAgain());
};
