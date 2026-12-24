// The archived skins, for a check that still wants to look at one: archive/old-guns.js and archive/old-skins.js go on top of the game that is open in `page`.
const path = require('path');
module.exports = async page => {
  await page.evaluate(() => { PVP_SHOP_CATALOG.showArchivedSkins = true; });
  for (const file of ['old-guns.js', 'old-skins.js']) await page.addScriptTag({ path: path.join(__dirname, '..', 'archive', file) });
};
