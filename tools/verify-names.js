#!/usr/bin/env node
// One name, one meaning. The page's scripts share one global scope: two of them with a function of the same name load without a word, and the
// later one quietly takes the place of the other. Mines, C4 and fire bottles once did nothing at all because of that.
//   node tools/verify-names.js
const fs = require('fs'), path = require('path');
const pageFiles = require('./page-files'), PUBLIC = path.join(__dirname, '..', 'public'), where = new Map();
for (const file of pageFiles().all) {
  if (!/\.js$/.test(file) || /\.min\.js$|^vendor\/|^map-maker/.test(file)) continue;        // (map-maker.html is a page of its own)
  const found = [], open = [];
  (file === 'game.js' ? require('../game-source').join() : fs.readFileSync(path.join(PUBLIC, file), 'utf8')).split('\n').forEach((line, i) => {
    if (!line || /^\s/.test(line)) return;                                                  // the top of a file stands at the left margin
    // A part that is wrapped in (() => { … })() keeps its names to itself.
    if (line[0] === '}') { const from = open.pop(); if (/^\}\)(\(|\.call)/.test(line) && from) found.length = from.found; }
    const m = /^(?:async )?(function\*?|class|const|let|var) +([\w$]+)/.exec(line);
    if (m) found.push({ name: m[2], kind: m[1], line: i + 1 });
    if (/\{$/.test(line.replace(/\s*\/\/.*$/, '').trimEnd())) open.push({ found: found.length });
  });
  for (const f of found) where.set(f.name, [...(where.get(f.name) || []), { file, ...f }]);
}
const twice = [...where].filter(([, at]) => at.length > 1 && !at.every(a => a.kind === 'var'));
for (const [name, at] of twice) console.log(`✗ ${name}: ${at.map(a => a.file === 'game.js' ? require('../game-source').whereIs(a.line) : `${a.file}:${a.line}`).join('  ')}`);
if (twice.length) { console.log(`\n${twice.length} names mean two things; the one that is loaded last wins.`); process.exit(1); }
console.log(`names OK — ${where.size} names, each declared once`);
