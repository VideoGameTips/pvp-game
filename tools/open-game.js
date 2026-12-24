// Opens the game in `page` for a check, and comes back when it can be looked at: connected, the guns and skins fetched, and the packs named as well.
//   await require('./open-game')(page, 'battle_simulator', 'mode_boss');
// Opened a second time, the page is loaded again, with everything the browser remembers of it.
const opened = new WeakSet();
// There is one mouse on this computer, also for a browser nobody sees: a game that asks for it (pointer lock) pulls it away from whoever is sitting
// here. So a page that is being checked only believes that it has the mouse. Whoever opens a page without open-game.js: await ownMouse(page) first.
function __fakeLock() {
  let held = null; const say = () => document.dispatchEvent(new Event('pointerlockchange'));
  Element.prototype.requestPointerLock = function () { held = this; queueMicrotask(say); return Promise.resolve(); };
  Document.prototype.exitPointerLock = function () { if (held) { held = null; queueMicrotask(say); } };
  Object.defineProperty(Document.prototype, 'pointerLockElement', { configurable: true, get: () => held });
}
const ownMouse = page => page.addInitScript(__fakeLock);
module.exports = async (page, ...packs) => {
  // Until then the lobby is drawn four times a second instead of sixty: a check's browser draws without a graphics card, and that is where its time goes.
  if (!opened.has(page)) await ownMouse(page);
  if (!opened.has(page)) await page.addInitScript(() => {
    const real = window.requestAnimationFrame;
    const slow = window.requestAnimationFrame = go => setTimeout(() => real.call(window, go), 250);
    window._drawAgain = () => { if (window.requestAnimationFrame === slow) window.requestAnimationFrame = real; };
  });
  opened.add(page);
  await page.goto(process.env.PVP_TEST_URL || 'http://localhost:3001/', { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForFunction(() => typeof needPack === 'function' && typeof myId !== 'undefined' && !!myId && typeof PVP_EASY !== 'undefined', null, { timeout: 60_000 });
  await page.evaluate(async names => { for (const name of names) await needPack(name); }, ['guns', 'skins', ...packs]);
  await page.evaluate(() => _drawAgain());
};
module.exports.ownMouse = ownMouse;
// For a check that only looks at the menus: the world behind them is not drawn any more, and of the pictures of guns
// and skins only the first few are really made (the rest show the last of those).
module.exports.menusOnly = (page, pictures = 6) => page.evaluate(pictures => {
  const draw = renderer.render, icon = _renderWeaponIcon;
  let last = null;
  renderer.render = function (what, ...rest) { if (what !== scene) return draw.call(this, what, ...rest); };
  _renderWeaponIcon = (...of) => pictures-- > 0 ? last = icon(...of) || last : last;
}, pictures);
