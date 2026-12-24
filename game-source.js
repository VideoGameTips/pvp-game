// Where the text of the game comes from. public/game.js may be one file, or be cut into the files of public/game/: then files.json there
// names them in order, and the game still runs as ONE script joined from them. One script, because its parts lean on each other from the
// first line on: a function may be used above the file it stands in, and no message from the server can arrive between two of them.
// server.js, tools/build-itch.sh and the checks in tools/ all ask here, so nobody else has to know whether it is cut.
//
//   node game-source.js              prints the whole script
//   node game-source.js --served     prints what players download: the same without comments. With a commit behind it (--served HEAD): as it stands there
//   node game-source.js 51234        says which file line 51234 of it stands in (an error in the browser names that line)
const fs = require('fs'), path = require('path');
const PUBLIC = path.join(__dirname, 'public');

const list = dir => path.join(dir, 'game', 'files.json');
const parts = (dir = PUBLIC) => fs.existsSync(list(dir)) ? JSON.parse(fs.readFileSync(list(dir), 'utf8')).map(part => ({ ...part, path: 'game/' + part.file })) : [{ path: 'game.js' }];
const files = (dir = PUBLIC) => [...parts(dir).map(part => part.path), ...(fs.existsSync(list(dir)) ? ['game/files.json'] : [])];
const read = (part, dir) => fs.readFileSync(path.join(dir, part.path), 'utf8');
const join = (dir = PUBLIC) => parts(dir).map(part => read(part, dir)).join('');

function whereIs(line, dir = PUBLIC) {
  for (const part of parts(dir)) {
    const lines = read(part, dir).split('\n').length - 1;
    if (line <= lines) return `public/${part.path}:${line}`;
    line -= lines;
  }
  return null;
}

// What players download: a script without its comments, a fifth less to wait for. Lines stay where they are, so whereIs() still counts right.
// A quote or a pattern that does not end on its line means this function lost its way: then the text is sent as it is.
const BEFORE_A_PATTERN = /(?:^|[=([{,;:!&|?+\-*%<>~^}\n]|\b(?:return|typeof|case|in|of|delete|void|throw|new|else|do|await|yield))$/;
function withoutComments(text) {
  const out = [];
  let from = 0, last = '';                                 // last: the end of the code before `from`, without blanks
  const inTemplate = [];                                   // how many { are open in each `${ … }` we are inside of
  const keep = to => { const piece = text.slice(from, to).replace(/[ \t]+$/, ''), solid = piece.trimEnd(); out.push(piece); if (solid) last = solid.slice(-12); };
  const endOf = (i, quote) => {                            // the place after a quoted text or a pattern that begins at i
    for (let square = false, k = i + 1; k < text.length; k++) {
      const c = text[k];
      if (c === '\\') { k++; continue; }
      if (c === '\n') break;
      if (quote === '/' && (c === '[' || c === ']')) square = c === '[';
      else if (c === quote && !square) return k + 1;
    }
    throw new Error('no end');
  };
  const template = i => {                                  // on from here to the end of a `…`, or to the next ${ in it
    for (let k = i; k < text.length; k++) {
      if (text[k] === '\\') k++;
      else if (text[k] === '`') return k + 1;
      else if (text[k] === '$' && text[k + 1] === '{') { inTemplate.push(0); return k + 2; }
    }
    throw new Error('no end');
  };
  try {
    for (let i = 0; i < text.length;) {
      const c = text[i], next = text[i + 1];
      if (c === '"' || c === "'") i = endOf(i, c);
      else if (c === '`') i = template(i + 1);
      else if (c === '{' && inTemplate.length) { inTemplate[inTemplate.length - 1]++; i++; }
      else if (c === '}' && inTemplate.length) { if (inTemplate[inTemplate.length - 1]-- === 0) { inTemplate.pop(); i = template(i + 1); } else i++; }
      else if (c === '/' && next === '/') { keep(i); i = text.indexOf('\n', i); if (i < 0) i = text.length; from = i; }
      else if (c === '/' && next === '*') { keep(i); const end = text.indexOf('*/', i) + 2; if (end < 2) throw new Error('no end'); out.push(text.slice(i, end).replace(/[^\n]+/g, '') || ' '); i = from = end; }
      else if (c === '/') { const before = text.slice(Math.max(from, i - 40), i).trimEnd().slice(-12) || last; i = BEFORE_A_PATTERN.test(before) ? endOf(i, '/') : i + 1; }
      else i++;
    }
  } catch { return text; }
  return out.join('') + text.slice(from);
}
const served = (dir = PUBLIC) => parts(dir).map(part => withoutComments(read(part, dir))).join('');

module.exports = { files, join, served, whereIs, withoutComments };
if (require.main === module) {
  const [, , what, commit] = process.argv, line = Number(what);
  let dir = PUBLIC;
  if (commit) {      // that commit's public/, in a folder of its own (the working copy may hold unsaved work of somebody else)
    const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pvp-')); dir = path.join(tmp, 'public');
    process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
    require('child_process').execFileSync('tar', ['-x', '-C', tmp], { input: require('child_process').execFileSync('git', ['archive', commit, 'public'], { cwd: __dirname, maxBuffer: 1e9 }) });
  }
  process.stdout.write(line ? whereIs(line) + '\n' : what === '--served' ? served(dir) : join(what || PUBLIC));      // (a folder: tools/build-itch.sh packs another checkout)
}
