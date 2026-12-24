#!/usr/bin/env node
// Everything the game says has its Chinese: the words of the page (index.html), what the scripts announce, ask and write into it, and what is
// written on the cards (weapons, gear, abilities, skins that are in the game, modes, maps). No browser: the page's own i18n.js looks each one up. ~3 s.
//   node tools/verify-chinese.js          node tools/verify-chinese.js --all      (every line that has none, not the first forty)
const fs = require('fs'), path = require('path'), vm = require('vm');
const game = require('../game-source');                                                       // (game.js may be one file or many)
const read = file => file === 'game.js' ? game.join() : fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');

// Left in English on purpose: the button of the other language, a model number (AK20, MP-40, SCAR-H), and what only the makers of the game see.
const STAYS = new Set(['English', '[map maker]']), MODEL_NUMBER = /^[A-Z0-9]{2,5}(-[A-Z0-9]{1,2})?$/;
const FOR_MAKERS = /^(admin|map-maker|map-builder|which-game|packs|render-)/;

function chinese() {
  const nothing = () => {}, listeners = { addEventListener: nothing }, window = { ...listeners, alert: nothing, confirm: nothing, prompt: nothing };
  const document = { ...listeners, documentElement: {}, body: { nodeType: 9 }, querySelectorAll: () => [], write: nothing, readyState: 'loading', currentScript: null };
  const page = vm.createContext({ window, document, navigator: { language: 'zh' }, localStorage: { getItem: () => 'zh', setItem: nothing }, MutationObserver: class { observe() {} }, NodeFilter: {}, CustomEvent: class {}, console });
  vm.runInContext(read('i18n.js'), page);
  page.I18N = window.I18N;
  const tables = fs.readdirSync(path.join(__dirname, '..', 'public')).filter(f => /^i18n-.*\.js$|-zh\.js$/.test(f));
  const keys = [], add = window.I18N.add;
  window.I18N.add = table => { keys.push(...Object.keys(table)); add(table); };
  for (const file of tables) vm.runInContext(read(file), page);
  // A feature in files of its own brings its words along: I18N.add({ 'English': '中文', … }) in that file. Read as text: what else the file does needs the game.
  for (const file of fs.readdirSync(path.join(__dirname, '..', 'public')).filter(f => f.endsWith('.js') && !tables.includes(f))) {
    const text = read(file), own = {}; if (!/I18N\??\.add\b/.test(text)) continue;
    for (const [, , en, , zh] of text.matchAll(/(['"])((?:(?!\1)[^\\\n]|\\.)+)\1\s*:\s*(['"])((?:(?!\3)[^\\\n]|\\.)*)\3/g)) if (/[\u4e00-\u9fff]/.test(zh)) own[en.replace(/\\(['"])/g, '$1')] = zh;
    window.I18N.add(own);
  }
  return { I18N: window.I18N, keys };
}

const { I18N, keys } = chinese(), missing = [];
const phrases = keys.map(k => k.replace(/\s+/g, ' '));
const plain = s => s.replace(/&amp;/g, '&').replace(/&middot;/g, '·').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const isWords = s => /[A-Za-z]{3,}/.test(s) && /[A-Za-z]{3,} [A-Za-z]|^[A-Z][a-z]{2,}[.!?…]?$|^[A-Z]{4,}[A-Z !?]*$/.test(s) && !/[<>{}=;]|^[.#]|px\b|rgba|\bvar\(|sans-serif|\.(png|webp|js)\b|https?:/.test(s);
const look = (where, text, as) => {
  const s = plain(String(text ?? ''));
  if (!/[A-Za-z]{2,}/.test(s) || STAYS.has(s)) return;
  const zh = as === 'ability' ? I18N.ability(s) : I18N.t(s);
  if (zh === s && I18N.exact(s) === s && !(as === 'piece' && phrases.some(k => k.includes(s)))) missing.push(where + ': ' + s);
};

// 1. the page
const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|textarea)[\s\S]*?<\/\1>/g, '').replace(/<head[\s\S]*?<\/head>/, '');
const skipped = html.replace(/<(\w+)[^>]*\bdata-no-i18n\b[^>]*>[^<]*<\/\1>/g, '');
for (const [, text] of skipped.matchAll(/>([^<>]+)</g)) if (isWords(plain(text))) look('index.html', text);
for (const [, , text] of skipped.matchAll(/\s(title|placeholder|aria-label)="([^"]+)"/g)) if (isWords(text)) look('index.html', text);

// 2. the scripts: what is written in quotes on a line that speaks to the player
const SPEAKS = /showBotSpeech|showAnnouncement|pushFeedLine|showInteract|showMsg|alert\(|uiConfirm|uiPrompt|textContent|innerText|innerHTML|PVP_UI\.open|<button|<div|<p\b|<span|<small|<h[1-4]|title=|placeholder/;
const { before, after, all } = require('./page-files')();
const scripts = new Set([...before, ...after, 'game.js', ...all].filter(f => f.endsWith('.js') && !/^i18n|-zh\.js$|^vendor|\.min\.js$|^sushi/.test(f) && !FOR_MAKERS.test(f)));
for (const file of scripts) read(file).replace(/^[ \t]*\/\/.*$/gm, '').split('\n').forEach((line, i) => {
  if (!SPEAKS.test(line)) return;
  for (const [, one, two] of line.matchAll(/'((?:[^'\\\n]|\\.){4,}?)'|"((?:[^"\\\n]|\\.){4,}?)"/g)) {
    const text = (one ?? two).replace(/\\n/g, ' ').replace(/\\(['"])/g, '$1').replace(/\\u([0-9a-f]{4})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    if (isWords(text) && !/^[a-z][a-z -]*$/.test(text)) look(file === 'game.js' ? game.whereIs(i + 1) : `public/${file}:${i + 1}`, text, 'piece');      // (small letters only: the name of a style; a piece of a sentence: the whole one is in the tables)
  }
});

// 3. the cards
const run = require('./booted-game')();
const cards = JSON.parse(run(`(() => {
  const out = [], say = (where, text, as) => { if (text) out.push([where, text, as]); };
  for (const [what, list] of [['weapon', WEAPONS], ['melee', MELEE_ITEMS], ['utility', SUPPORT_ITEMS]]) for (const x of list) if (!x.archived && !x.adminItem && !x.prototype) {
    say(what, x.name); say(what + ' ' + x.id, x.type); say(what + ' ' + x.id, x.desc);
    if (x.ability) { say(what + ' ' + x.id, x.ability.name, 'ability'); say(what + ' ' + x.id, x.ability.desc); }
  }
  for (const list of [MODEL_SKINS, MELEE_MODEL_SKINS, SUPPORT_MODEL_SKINS]) for (const s of list) if (skinIsLive(s.id)) { say('skin', s.name); say('skin ' + s.id, s.blurb); }
  for (const [id, cfg] of Object.entries(GAME_MODE_CONFIGS)) if (!ARCHIVED_MODES.has(id)) { say('mode ' + id, cfg.label || cfg.name); say('mode ' + id, cfg.desc || cfg.sub); }
  for (const id of new Set(['1v1', '5v5', '10v10', 'ffa5'].flatMap(mapPoolForMode))) { say('map ' + id, mapCardLabel(id)); say('map ' + id, MAP_LIST[id]?.desc); }
  return JSON.stringify(out);
})()`));
for (const [where, text, as] of cards) if (!/^(weapon|skin)$/.test(where) || !MODEL_NUMBER.test(text)) look(where, text, as);

const list = [...new Set(missing)];
if (list.length) {
  const shown = process.argv.includes('--all') ? list : list.slice(0, 40);
  console.log(`✗ ${list.length} without Chinese (put them in public/i18n-words.js, -names.js or -texts.js)\n   ` + shown.join('\n   '));
  process.exit(1);
}
console.log(`Chinese: the page, ${scripts.size} scripts and ${cards.length} lines on the cards all have theirs`);
process.exit(0);
