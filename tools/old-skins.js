// The archived skins, for a check that still wants to look at one: archive/old-skins.js goes on top of the game that is open in `page`.
const path = require('path');
module.exports = async page => {
  await page.evaluate(() => { PVP_SHOP_CATALOG.showArchivedSkins = true; });
  await page.addScriptTag({ path: path.join(__dirname, '..', 'archive', 'old-skins.js') });
};
