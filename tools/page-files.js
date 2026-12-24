// What the page is made of, read from public/index.html: no tool keeps a list of its own, so a new file is named once, in the page.
//   require('./page-files')        { before, after }: the scripts ahead of game.js and behind it, in the page's order; all: every file of the page
//   node tools/page-files.js       all of them, one a line (tools/build-itch.sh packs these)
const fs = require('fs'), path = require('path');
const PUBLIC = path.join(__dirname, '..', 'public');
function pageFiles(dir = PUBLIC) {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script[^>]*\ssrc="([^"?]+\.js)/g)].map(m => m[1]), at = scripts.indexOf('game.js');
  const others = [...html.matchAll(/<link[^>]*\shref="([^"?:]+\.css)/g)].map(m => m[1]);
  // Fetched by the game itself, when they are needed: the packs (public/packs.js names them), the maps (public/map-list.js), the ragdolls' physics, music. And the pages beside the game.
  const packs = fs.readFileSync(path.join(dir, 'packs.js'), 'utf8'), table = packs.slice(packs.indexOf('const IN_HAND = ['), packs.indexOf('\n};') + 3);
  const words = new Function('return ' + /const WORDS = (\[[^\]]*\])/.exec(fs.readFileSync(path.join(dir, 'i18n.js'), 'utf8'))[1])();       // the Chinese, only for those who read it
  const { MAP_LIST, MODE_MAPS } = require(path.join(dir, 'map-list.js')), maps = [...Object.values(MAP_LIST), ...Object.values(MODE_MAPS)].flatMap(m => m.files);
  const later = words.concat(maps, Object.values(new Function(table + 'return PACKS;')()).flat(), ['vendor/cannon-es.js', 'vendor/cannon-es.LICENSE', 'music/deathmatch-bed.mp3', 'music/deathmatch-finale.mp3', 'start-arena.webp', 'start-hill.webp', 'start-zombies.webp', 'start-party.webp',
    'map-maker.html', 'map-maker.js', 'wiki.html', 'stats.html', 'weapon-stats.json']);
  return { before: scripts.slice(0, at), after: scripts.slice(at + 1), all: [...new Set(['index.html', ...scripts, ...others, ...later])] };
}
module.exports = pageFiles;
if (require.main === module) console.log(pageFiles(process.argv[2]).all.join('\n'));
