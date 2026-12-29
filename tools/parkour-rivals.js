#!/usr/bin/env node
// Writes public/parkour-rivals.js: the three you race against when you are alone on the parkour course. They are real runs: a script presses the keys, the game does
// the rest (parkour-run.js), and none of the three may get faster than so much. Run it again whenever the course or the moves have changed.
const fs = require('fs'), path = require('path'), { race, ROUTES } = require('./parkour-run')(), out = [];
for (const [name, skin, route, speeds] of [['TUMBLE', 'ember', 'walls', [7.4, 7.2, 7.6]], ['DASH', 'pixel', 'side', [9, 8.8, 9.2, 9.4]], ['BLINK', 'nova', 'walls', [11.4]]]) {
  const best = speeds.map(most => ({ most, ...race(ROUTES[route], { most }) })).find(r => r.done && !r.falls); if (!best) throw new Error(name + ' did not get through without a fall');
  console.log(name.padEnd(7), best.done.toFixed(2), 's, at most', best.most, 'm/s'); out.push(`{ name: '${name}', skin: '${skin}', track: ${JSON.stringify(best.track)} }`);
}
const file = path.join(__dirname, '../public/parkour-rivals.js');
fs.writeFileSync(file, '// 🏃 PARKOUR: three runs to race against, the slowest first. Real ones: tools/parkour-rivals.js pressed the keys, the game did the rest. 15 places a second: x, y, z in cm,\n// where it looks, and what the body does there (DOES in parkour.js).\nwindow.PVP_PARKOUR.rivals = [\n' + out.join(',\n') + ',\n];\n');
console.log((fs.statSync(file).size / 1024).toFixed(0), 'KB'); process.exit(0);
