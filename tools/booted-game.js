// The whole game without a browser: runs what verify-boot.js runs (every script and pack but the archived guns and skins, on stand-ins for the page) and gives back run(code),
// which works in the game's own scope:   const run = require('./booted-game')(); run('WEAPONS.length')
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = () => {
  const boot = fs.readFileSync(path.join(__dirname, 'verify-boot.js'), 'utf8');
  const head = boot.slice(boot.indexOf('\n'), boot.indexOf('\nif (ok && process.argv.includes('));
  const ok = vm.runInThisContext('(function (require, __dirname, process) {' + head + '\nreturn ok;\n})')(require, __dirname, { argv: ['--only-living'], env: process.env, exit: process.exit });
  if (!ok) throw new Error('the game did not boot: run node tools/verify-boot.js');
  return code => vm.runInThisContext(code);
};
