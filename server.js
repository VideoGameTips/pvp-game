const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const net = require('net');
const { Server } = require('socket.io');
const createRadiation = require('./radiation-authority');
const createFlames = require('./flame-authority');
const createFlares = require('./flare-authority');
const createSupernova = require('./supernova-authority');
const createFieldUtilities = require('./field-utilities-server');
const createFriendRooms = require('./friend-rooms');
const createRaceQueue = require('./race-queue');
const WRAP_BOX = require('./public/wrap-box');
const BLACKOUT = require('./public/blackout-collection');
const SEWERUM = require('./public/sewerum-rules');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// The game is one unversioned bundle — index.html loads `game.js` with no
// version query — and it sits behind Cloudflare, whose default Browser Cache
// TTL for .js is FOUR HOURS when the origin sends no Cache-Control of its own.
// So every deploy was invisible to anyone who had already opened the page:
// the server had the new file, `curl` fetched the new file, and the browser
// went on running the old one. (.html is not in Cloudflare's default extension
// list, which is why index.html was always fresh and the scripts were not.)
//
// `no-cache` does not mean "do not cache" — it means revalidate before reuse.
// An unchanged file costs a 304 with no body; a changed one is picked up on
// the next load. ETag and Last-Modified are already being sent, so that is all
// it takes.
// ── 🧊 Cache-busting the bundle ─────────────────────────────────────────────
// The `no-cache` below is correct and arrives at the browser as
// `max-age=14400` anyway: Cloudflare's Browser Cache TTL is set to a fixed
// four hours and OVERRIDES the origin (verified — localhost:7780 answers
// `no-cache`, the edge answers `max-age=14400`). That is a dashboard toggle
// nothing in this repo can reach.
//
// A changed URL is a new cache entry whatever the TTL says. index.html is the
// one file Cloudflare does not cache (.html is not in its default extension
// list), so it is the one place a cache-buster can live: it is served from
// here with a build token on every script that actually changes. The two
// vendor bundles go by their own size: they never change and they are large.
//
// What was asked for by today's version never changes under that address, so it may be kept (keep(), below), also by Cloudflare's
// computers near the player. Until 2026-12-25 those asked this server about each of the ninety files before they gave it out: about
// a second for every one, for somebody far from it. Any other address is asked about each time, as before.
// Every script and style of the page is versioned (#81), a hand-written ?v= is replaced: a script without one paired a new game.js with up to
// four hours of yesterday's shop-catalog.js from the browser's own cache (max-age=14400).
const GAME = require('./game-source');
const VENDOR_JS = ['three.min.js', 'socket.io.min.js'];      // (and the styles: a new page with yesterday's look is as broken as with yesterday's script)
const SCRIPT_SRC = /(<(?:script\s+src|link\s+rel="stylesheet"\s+href)=")([^"?:]+\.(?:js|css))(?:\?v=[^"]*)?(")/g;
const PUBLIC_DIR = path.join(__dirname, 'public');
function buildToken() {                                       // every script and style there is (the game fetches some later, with the page's version), and the page itself
  let h = 2166136261;
  for (const f of new Set([...fs.readdirSync(PUBLIC_DIR).filter(f => /\.(js|css)$/.test(f) || f === 'index.html'), ...GAME.files()])) {
    try {
      const st = fs.statSync(path.join(PUBLIC_DIR, f));
      h = (Math.imul(h ^ st.size, 16777619) ^ Math.floor(st.mtimeMs)) >>> 0;
    } catch (e) { /* a file that is not there cannot have changed */ }
  }
  return h.toString(36);
}
let _indexToken = null, _indexHtml = null, _token = '', _tokenAt = 0;
const pageToken = () => { if (Date.now() - _tokenAt > 1000) { _token = buildToken(); _tokenAt = Date.now(); } return _token; };       // (a look at 170 files: once a second is enough)
const versionOf = file => VENDOR_JS.includes(file) ? fs.statSync(path.join(PUBLIC_DIR, file)).size.toString(36) : pageToken();
function keep(res, file) {
  const asked = res.req.query.v; let today = false; try { today = !!asked && asked === versionOf(file); } catch (e) { /* no such file */ }
  res.setHeader('Cache-Control', today ? 'public, max-age=31536000, immutable' : 'no-cache');
}
// One page, four games (public/which-game.js). On the site /outblast/ (the arena's own address), /hill/, /zombies/ and /party/ come here too (ops/Caddyfile over
// there): the last three with another head (the tab, a link shared in a chat, the search engines), all with their files from /pvp/, so that nothing is fetched twice.
// On your own computer there is no /pvp/: /?game=hill does the same there.
const ARENA = 'outblast', PAGES = {
  hill: ['King of the Hill — free 3D battle for 100 players in your browser', 'A free 3D battle in the browser: 100 players, three lives each, tanks and planes, and the last one alive wins. No download, no install.'],
  zombies: ['Zombie Tower — free 3D zombie shooter in your browser', 'A free 3D zombie game in the browser: climb 24 floors starting with your fists, or hold a farmhouse with your team. No download, no install.'],
  party: ['Party Brawl — free 3D party shooter in your browser', 'Silly 3D fights in the browser: cream pies, rockets, dice and one giant against ten hunters. No download, no install.'],
};
function pageOf(game, html) {
  if (!Object.hasOwn(PAGES, game)) return html;
  const [title, about] = PAGES[game], put = (text, what, now) => { const next = text.replace(what, now); if (next === text) console.warn('[page] nothing to replace for', game, what); return next; };
  html = put(html, /<title>[^<]*/, `<title>${title}`);
  for (const [name, text] of [['name="description"', about], ['property="og:title"', title], ['property="og:description"', about], ['property="og:url"', `https://sushigamelab.com/${game}/`], ['property="og:image"', 'https://sushigamelab.com/og-cover.png']]) html = put(html, new RegExp(`(<meta ${name} content=")[^"]*`), `$1${text}`);
  return put(html, /(<link rel="canonical" href=")[^"]*/, `$1https://sushigamelab.com/${game}/`);
}
app.get(['/', '/index.html', ...[ARENA, ...Object.keys(PAGES)].map(game => `/${game}/`)], (req, res, next) => {
  try {
    const tok = pageToken();
    if (tok !== _indexToken || _indexHtml === null) {
      // Build first, publish after. Claiming the token BEFORE the read meant one
      // transient failure — index.html mid-rsync, a momentary EACCES — left
      // _indexHtml at null while the token already matched, so every later
      // request skipped the rebuild and answered 200 with an empty body: a white
      // page for every visitor until a file's mtime moved or the process died.
      const page = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
      const html = page.replace(SCRIPT_SRC, (m, a, src, b) => `${a}${src}?v=${VENDOR_JS.includes(src) ? versionOf(src) : tok}${b}`);
      _indexHtml = html; _indexToken = tok;
    }
    res.setHeader('Cache-Control', 'no-cache');
    const own = req.path.length > 1 && req.path.slice(1, -1); let html = pageOf(own in PAGES ? own : req.query.game, _indexHtml);
    if (/^[A-Za-z]{4}$/.test(req.query.room)) html = html.replace(/(<meta property="og:title" content=")/, '$1来和我一起玩！Come and play with me! · ');      // (a friend's link, as a chat shows it)
    res.type('html').send(own === ARENA || own in PAGES ? html.replace('<head>', '<head>\n  <base href="/pvp/" />') : html);
  } catch (e) { next(); }      // fall through to the static handler
});

// The scripts, without their comments (game-source.js): a fifth less to download. game.js may be cut into the files of public/game/.
const _plain = new Map();              // name -> { mark: sizes and times of its files, text }
function plainScript(name) {
  const from = name === 'game.js' ? GAME.files() : [name], mark = from.map(f => { const st = fs.statSync(path.join(PUBLIC_DIR, f)); return st.size + '.' + Math.floor(st.mtimeMs); }).join('-');
  let kept = _plain.get(name);
  if (kept?.mark !== mark) _plain.set(name, kept = { mark, text: name === 'game.js' ? GAME.served() : GAME.withoutComments(fs.readFileSync(path.join(PUBLIC_DIR, name), 'utf8')) });
  return kept;
}
app.get(/^\/[\w-]+\.js$/, (req, res, next) => {          // (not three.min.js and the other vendor files: they have a dot more)
  try {
    const { text } = plainScript(req.path.slice(1)); keep(res, req.path.slice(1));
    res.type('js').send(text);           // (express names the version of a text by itself: an unchanged one is a 304)
  } catch (e) { next(); }                                  // no such file: the static handler says so
});
for (const f of [...fs.readdirSync(PUBLIC_DIR).filter(f => /^[\w-]+\.js$/.test(f)), 'game.js']) plainScript(f);      // now, and not while a match waits for it

app.use(express.static('public', {
  setHeaders(res, filePath) {
    if (/\.(js|css)$/i.test(filePath)) keep(res, path.basename(filePath));
    else res.setHeader('Cache-Control', /\.(html|json)$/i.test(filePath) ? 'no-cache' : 'public, max-age=14400, s-maxage=3600');      // (pictures and sounds: a browser has kept them four hours all along)
  },
}));
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));   // Stripe signs raw bytes

// CORS for /auth/* endpoints (allows file:// page to reach the server)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// What the game sends is text, numbers and yes or no; only these four are more than that. Anything else that arrives as a list or an
// object is refused here, once for every address below: a name in a list is the same account in one place and a new one in the next.
const NESTED = new Set(['record', 'saved', 'link', 'messages']);
app.use((req, res, next) => {
  if (req.path !== '/stripe/webhook' && Object.entries(req.body || {}).some(([key, value]) => value && typeof value === 'object' && !NESTED.has(key)))
    return res.status(400).json({ error: 'bad request' });
  next();
});

// ── 🚦 How often one address may try something ──────────────────────────────
// Everybody seems to come from this machine, where the site's proxy runs. So the address the proxy passes on is the one that counts,
// and only when it is the proxy that says it: anybody can write such a header. 'here' is this machine itself (the checks in tools/).
const THIS_MACHINE = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
function addressOf(headers, peer) {
  if (!THIS_MACHINE.has(peer)) return String(peer);
  const said = [headers['cf-connecting-ip'], String(headers['x-forwarded-for'] || '').split(',').pop()].map(a => String(a || '').trim());
  return said.find(a => net.isIP(a)) || 'here';
}
const addressOfReq = req => addressOf(req.headers, req.socket.remoteAddress);
const tries = new Map();              // `${what} ${address}` -> { n, until }
function triesOf(what, who) { const t = tries.get(`${what} ${who}`); return t && t.until > Date.now() ? t : { n: 0, until: 0 }; }
function countTry(what, who, minutes) { const t = triesOf(what, who); tries.set(`${what} ${who}`, { n: t.n + 1, until: t.until || Date.now() + minutes * 60000 }); }
setInterval(() => { for (const [key, t] of tries) if (t.until < Date.now()) tries.delete(key); }, 60000).unref();
// Checking a password takes a tenth of a second and every match waits for it, so wrong ones are not free. (A whole class may share one address.)
const WRONG_PASSWORDS = 40, NEW_ACCOUNTS = 100;
const tooManyWrong = who => who !== 'here' && triesOf('password', who).n >= WRONG_PASSWORDS;
const TOO_MANY_WRONG = 'Too many wrong passwords. Wait ten minutes and try again.';

// ── User accounts (passwords are bcrypt-hashed at rest) ────────────────────
// Nothing here ever writes a readable password to disk. Accounts created before
// this change stored one; the first successful login upgrades those records in
// place (see checkPassword), so no one gets locked out by the switch.
// Storage location is configurable via env var so we can point at a persistent
// volume on Railway. Without that, every redeploy wipes the file.
// Set DATA_DIR=/data in Railway, attach a volume mounted at /data.
const RANK = require('./public/rank-core.js');                 // the ladder and the rating maths (shared with the client)
const PRESTIGE_WRAP = require('./prestige-wraps');
const SUSHI = require('./sushi-login');                      // people already signed in on sushigamelab.com
const contentFilter = require('./content-filter');   // what chat and names may not contain (see that file)
const DATA_DIR = process.env.DATA_DIR || __dirname;
const USERS_FILE = path.join(DATA_DIR, 'users.json');
try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {}
console.log('[users] storage:', USERS_FILE);
let users = {};
try { users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8')); console.log('[users] loaded', Object.keys(users).length, 'accounts'); }
catch (e) { users = {}; console.log('[users] no existing file — starting fresh'); }
function saveUsers() {
  // Atomic write: write to .tmp then rename so a crash mid-write can't corrupt the file
  try {
    const tmp = USERS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(users, null, 2));
    fs.renameSync(tmp, USERS_FILE);
  } catch (e) { console.error('saveUsers:', e); }
}

// ── 🎨 Weapon-wrap submissions and weapon concepts ─────────────────────────────────────────────────────
// Anyone can paint a weapon wrap, but a wrap is only usable once an admin has approved it: it goes into this queue,
// and an approved one is sent to everybody (so they can see it on its owner's gun). Weapon CONCEPTS are plain text
// ideas for the admin to read. Both are kept in a file next to users.json.
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'wrap-submissions.json');
let submissions = { wraps: [], concepts: [] };
try { const s = JSON.parse(fs.readFileSync(SUBMISSIONS_FILE, 'utf-8')); submissions = { wraps: s.wraps || [], concepts: s.concepts || [] }; }
catch (e) { /* none yet */ }
function saveSubmissions() {
  try {
    const tmp = SUBMISSIONS_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(submissions, null, 2));
    fs.renameSync(tmp, SUBMISSIONS_FILE);
  } catch (e) { console.error('saveSubmissions:', e); }
}
const WRAP_HEX = /^#[0-9a-f]{6}$/i;
const WRAP_MOTIONS = new Set(['left', 'right', 'up', 'down', 'diag']);
function cleanWrapPx(px) {
  if (!Array.isArray(px) || px.length !== 256) return null;
  for (const c of px) if (typeof c !== 'string' || !WRAP_HEX.test(c)) return null;
  return px.map(c => c.toLowerCase());
}
const plainText = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
function approvedWrapList() {
  return submissions.wraps.filter(w => w.status === 'approved')
    .map(w => ({ id: w.id, name: w.name, px: w.px, motion: w.motion || null, by: w.owner }));
}

// ── 🔥 FFA Legend ───────────────────────────────────────────────────────────
// The FFA Legend skins unlock from FFA alone, and it is meant to take forever:
// a million damage dealt in FFA, or five thousand FFA wins -- whichever lands
// first. Damage is counted here, where each hit is already computed from the
// weapon table, so it cannot be claimed. Wins are decided on the client (bots
// run there), so a win report is only counted for a player actually in an FFA
// match that has run a while, who has landed a kill in it the server saw, and
// once per match.
const FFA_LEGEND_DAMAGE = 1000000;
const FFA_LEGEND_WINS = 5000;
const FFA_MODES = new Set(['ffa5', 'ffa15']);
const FRIENDLY_FIRE_FREE_FOR_ALL_MODES = new Set([
  'ffa5', 'ffa15', 'gungame', 'oitc', 'juggernaut', 'infection', 'sniper_only', 'speedrun', 'piefight',
  'dice_duel', 'roulette', 'rocket_rumble', 'zombies', 'squad3', 'squad4', 'koth', 'koth_volcano', 'koth_islands', 'koth_hills',
]);
const FFA_WIN_MIN_MS = 30000;
// 🧟 Skins that only the Zombie Tower gives out: the first time an account calls for the way out. Mirrors
// TOWER_MODEL_SKIN_IDS in public/game.js (gotcha #4). Not in any case pool or bundle. A real run is twenty-four floors up, a
// horde of 130 on the roof and twenty-four floors back down, so anything under five minutes did not happen.
const ZOMBIE_TOWER_SKIN_IDS = ['ak20_field_radio'];
const SEASON_SKIN_IDS = ['ak20_phoenix_reign'];                    // Season 1 Legend reward: given only by closeSeason(), never sold or dealt
const TOWER_WIN_MIN_MS = Number(process.env.TOWER_WIN_MIN_MS) || 5 * 60 * 1000;   // (the env override is for the test harness only)
let _saveSoonTimer = null;
function saveUsersSoon() {            // damage lands many times a second; the file need not
  if (_saveSoonTimer) return;
  _saveSoonTimer = setTimeout(() => { _saveSoonTimer = null; saveUsers(); }, 10000);
}
// ── ⭐ Level and win streak ────────────────────────────────────────────────────
// Cosmetic, shown in Lobby 13. XP is what a match was worth before the donut multiplier (5 a kill, 50 for a win, 20 for
// playing), so it measures what you did and not what donuts happen to cost. Level L starts at 50*L*(L-1) XP: level 2
// at 100, 3 at 300, 4 at 600, 10 at 4500. The streak is matches won in a row; losing ends it, a draw leaves it alone.
function levelOfXp(xp) { return Math.max(1, Math.floor((1 + Math.sqrt(1 + (xp || 0) / 12.5)) / 2)); }
function xpFloorOfLevel(level) { return 50 * level * (level - 1); }
function levelProgressOf(u) {
  const xp = Math.max(0, Math.floor(u.xp || 0)), level = levelOfXp(xp);
  return { xp, level, levelXp: xpFloorOfLevel(level), nextLevelXp: xpFloorOfLevel(level + 1),
           winStreak: u.winStreak || 0, bestStreak: u.bestStreak || 0 };
}
function ffaProgressOf(u) {
  return { ffaDamage: Math.floor(u.ffaDamage || 0), ffaWins: u.ffaWins || 0, ffaLegend: !!u.ffaLegend,
           ffaDamageGoal: FFA_LEGEND_DAMAGE, ffaWinsGoal: FFA_LEGEND_WINS };
}
function checkFfaLegend(u, socketId) {
  if (u.ffaLegend) return;
  if ((u.ffaDamage || 0) >= FFA_LEGEND_DAMAGE || (u.ffaWins || 0) >= FFA_LEGEND_WINS) {
    u.ffaLegend = true;
    saveUsers();
    if (socketId) io.to(socketId).emit('ffaLegendUnlocked', ffaProgressOf(u));
  }
}
// Called from the hit handlers with the damage that actually came off -- an
// instakill on a nearly dead target is worth what it took, not 9999.
function creditFfaDamage(p, dealt) {
  if (!p || p.isBot || !p.account || !FFA_MODES.has(p.matchMode) || !(dealt > 0)) return;
  const u = users[p.account];
  if (!u) return;
  u.ffaDamage = (u.ffaDamage || 0) + dealt;
  saveUsersSoon();
  const now = Date.now();
  if (!p._ffaProgAt || now - p._ffaProgAt > 3000) {
    p._ffaProgAt = now;
    io.to(p.id).emit('ffaProgress', ffaProgressOf(u));
  }
  checkFfaLegend(u, p.id);
}

function blocksFriendlyFire(shooter, target) {
  if (!shooter || !target || shooter.id === target.id) return false;
  if (!shooter.team || !target.team || shooter.team !== target.team) return false;
  if (!shooter.matchId || shooter.matchId !== target.matchId) return false;
  if (shooter.matchId === 'lobby' || shooter.matchId === HUB_MATCH) return true;
  const mode = shooter.matchMode || target.matchMode || '';
  return !FRIENDLY_FIRE_FREE_FOR_ALL_MODES.has(mode);
}

// ── Passwords ──────────────────────────────────────────────────────────────
// bcrypt is deliberately slow, which is what makes a stolen users.json useless
// — but that also makes it far too slow to run on every shop request, and this
// process is also serving a realtime shooter. So: bcrypt is the only thing that
// touches disk, and once a password has been verified for real, its SHA-256 is
// remembered in memory for the life of the process and used for the repeat
// checks. The cache holds a hash, never a password, and is never persisted.
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const BCRYPT_ROUNDS = 10;
const verifiedPasswords = new Map(); // username -> sha256(password) already bcrypt-verified

function hashPassword(pw) { return bcrypt.hashSync(String(pw), BCRYPT_ROUNDS); }
function fastKey(pw) { return crypto.createHash('sha256').update(String(pw)).digest('hex'); }

// The single place that decides whether a password is correct. `who`: the address that asks (addressOf).
function checkPassword(username, pw, who) {
  const u = users[username];
  if (!u || !pw) return false;
  if (isRetiredAdminCode(pw)) return false;   // an account made with the retired admin code does not open with it any more

  if (SUSHI.keyFits(u, pw)) return true;      // signed in with a Sushi ID: a key instead of a password

  const key = fastKey(pw);
  if (verifiedPasswords.get(username) === key) return true;
  if (tooManyWrong(who)) return false;        // (whoever is already known, just above, is not held up by it)
  const same = username + ' ' + fastKey(pw + u.passwordHash);
  if (triesOf('same', same).n) return false;  // the same wrong one once more (a page that still has the old password): not another guess, and no work

  let ok = false;
  if (u.passwordHash) {
    ok = bcrypt.compareSync(String(pw), u.passwordHash);
  } else if (typeof u.password === 'string') {
    // Legacy record from before hashing. Verify against the old plaintext once,
    // then convert it and drop the plaintext for good.
    ok = u.password === pw;
    if (ok) {
      u.passwordHash = hashPassword(pw);
      delete u.password;
      saveUsers();
      console.log('[auth] upgraded stored password to a hash for', username);
    }
  }
  if (ok) verifiedPasswords.set(username, key);
  else { countTry('password', who, 10); countTry('same', same, 10); }
  return ok;
}

// ── 🔐 How weak is too weak ────────────────────────────────────────────────
// Short rules a ten-year-old passes on the second try: eight characters, not
// one of the handful everyone picks, not your own name, not one key held down
// and not a straight run off the keyboard. No capital/symbol gymnastics --
// those produce Password1! written on a sticky note, which is worse than a
// long silly sentence. Guest accounts get 36 hex characters and sail through.
// Mirrors passwordProblem() in public/game.js (gotcha #4): that copy is for
// instant feedback in the form, this one is the rule that actually decides.
const WORST_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890',
  'qwertyui', 'qwerty123', 'iloveyou', 'princess', 'football', 'baseball',
  'letmein1', 'welcome1', 'monkey12', 'dragon12', 'sunshine', 'superman',
  'trustno1', 'starwars', 'whatever', 'computer', 'minecraft', 'fortnite',
  'roblox12', 'pokemon1', 'abcd1234', 'abc12345', 'admin123', 'administrator',
]);
function isKeyboardRun(p) {
  if (p.length < 4) return false;
  const step = p.charCodeAt(1) - p.charCodeAt(0);
  if (step !== 1 && step !== -1) return false;
  for (let i = 2; i < p.length; i++) if (p.charCodeAt(i) - p.charCodeAt(i - 1) !== step) return false;
  return true;
}
// Returns a sentence to show the player, or null when the password is fine.
function passwordProblem(pw, username) {
  const p = String(pw == null ? '' : pw);
  if (p.length < 8) return 'Password needs at least 8 characters.';
  if (p.length > 200) return 'Password is too long (200 characters max).';
  if (/^\s|\s$/.test(p)) return 'Password cannot start or end with a space.';
  if (WORST_PASSWORDS.has(p.toLowerCase())) return 'That is one of the most guessed passwords in the world. Pick another.';
  if (/^(.)\1+$/.test(p)) return 'That is one character held down. Pick something else.';
  if (isKeyboardRun(p)) return 'That is a straight run across the keyboard. Pick something else.';
  if (username && p.toLowerCase().includes(String(username).toLowerCase())) return 'Password cannot contain your username.';
  return null;
}
// Existing accounts are never locked out over this -- they are told, once, at
// login, and can change it from the menu whenever they like.
function isWeakPassword(pw, username) { return passwordProblem(pw, username) !== null; }

// ── 🛒 Shop: weapon costs + per-account credit balance ─────────────────────
// Authoritative cost table (server-side so clients can't cheat their balance).
// Mirrors the client-side WEAPON_COSTS table in game.js — keep them in sync.
// Admin items are NOT in this table (they're not purchasable; promo-only).
const WEAPON_COSTS = {
  bear_trap:320,
  vanguard:320, sentinel:540, enforcer:480, warden:650, longbow:950, spectre:420, outlaw:580, breach:380, guardian:85, ironclad:550, sidewinder:240, phantom:180,
  raptor:380, bulldog:300, tempest:220,
  asmg9:320,
  rad_pulse:600,
  // Primaries — ARs / SMGs
  ak20: 250, m4_commando: 400, m12: 500, energy_rifle: 440, mosquito: 300, riftmaker: 900, resonator: 280, afterimage: 220, volt_arc: 600, corkscrew: 560, thorncaster: 460, gravity_cannon: 520, mmg: 300, mp40: 200, p90: 350, vector: 300, burst: 280,
  // Primaries — Shotguns
  sg8: 220,
  // Primaries — Snipers / Marksman
  srx: 500, lever: 370,
  lancer: 460, rpg: 520, bazooka: 620,
  // Primaries — Special
  rpd: 450, paintball: 120, crossbow: 280,
  // Primaries — Heavy
  minigun: 600, grenade_launcher: 500, flamethrower: 420, chain_gun: 560,
  // Primaries — Sci-fi / energy
  railgun: 600, freeze_gun: 350, plasma_carbine: 420, arc_rifle: 400,
  arc_torrent: 460, prism_launcher: 420,  storm_cannon: 540, cyroclasm: 480,
  storm_bloom: 520,
  coilgun: 460,  painter_beam: 300, gravity_paint: 400,
  portal_launcher: 460,  traffic_controller: 320,
  // Primaries — Explosive / projectile
  boombow: 500, gravity_launcher: 480, harpoon_gun: 440, mortar_rifle: 480, swap_gun: 600, twin_burst: 240,
  firework_launcher: 360, shockwave_launcher: 460, airburst_projector: 360,
  pinball_launcher: 440, seismic_hammer: 480, glassmaker: 380,
  // Primaries — Tactical / precision / battle rifle
    m1_garand: 380, flechette: 380,
  burst_cannon: 480,  amr: 2000, air_rifle: 320,
  twin_ar: 440, swarm_rifle: 460, smart_smg: 380, switchblade_gun: 420,
  // Primaries — Joke / chaos
  potato_cannon: 220, sticker_blaster: 280, foam_cannon: 280,
  // Premium / P2W — ridiculously expensive on purpose

  // 🌌 Sci-fi P2W primaries
  event_horizon: 24000, storm_core: 20000, abs_zero: 22000, solar_lance: 26000, javelin_launcher: 32000,
   quantum_repeater: 28000, magnetar: 25000,
  nebula_mortar: 35000, prism_engine: 27000, void_harvester: 40000,
  // Secondaries
  revolver: 150, flare: 80, pistol: 60, shorty: 180, cycler: 140,
  hand_cannon: 260, throwing_knives: 120, taser: 200, traffic_cone: 160, cream_pie: 140, gunslinger: 220, akimbo: 280,
  machine_pistol: 220, gatecrasher: 280, sawed_off: 260, machine_revolver: 240,
  dart_gun: 160, laser_pointer: 120, continuum: 600,
  auto_revolver: 220, frost_blaster: 240, freeze_ray: 240,
  // Batch-4 secondaries
  snub_revolver: 140, duelist_pistol: 280, mauser: 200,
  nail_gun: 180, boomstick: 220, signal_pistol: 200, throwing_axes: 240,
   boomerang: 180, slingshot: 100, fission_disc: 480, supernova:150000,
  // 🌌 Sci-fi P2W secondaries
  pulse_needle: 12000,
  // Melees
  bat: 80, sabre: 140, frying_pan: 60, sledge: 360, spear: 200,
  katana: 360, baguette: 50, knife: 280, chainsaw: 1400, lightsabre: 1800,
  riot_shield: 220, screwdriver: 60, crowbar: 110, fire_axe: 420,
  nunchucks: 160, umbrella: 140, yoyo: 180, combat_axe: 380,
  shock_baton: 220, titan_hammer: 2400, vampire_blade: 2000, fists: 0,
  // Batch-4 melees
  brass_knuckles: 200, hatchet: 220, machete: 260, cane: 140, cricket_bat: 200,
  pipe: 160, wrench: 180, shovel: 280, golf_club: 200, tennis_racket: 100,
  trowel: 220, fire_poker: 200, meat_cleaver: 260, scythe: 420, chain_hammer: 300,
  // 🌌 Sci-fi P2W melees
  phase_blade: 18000, gravity_hammer: 22000, volt_whip: 17000,
  // Support / Utility
  frag: 120, medkit: 80, stim: 60, smoke: 70, blink_pearl: 280,
  ammo_fountain: 180, confetti_cannon: 100, moon_mine: 220, rubber_duck: 90,
  black_hole_seed: 2200, glitch_cube: 240, vampire_syringe: 200,
  adrenaline: 220, sewerum: 450, tripwire: 200, hologram: 240, magnet_mine: 220,
  bounce_pad: 140, hunter_drone: 460, emp_grenade: 240, sticky_charge: 320, satchel: 320,
  orbital_strike: 2500, guardian_drone: 380, nano_shield: 320, mini_turret: 340,
  air_grenade: 160, land_mine: 380, air_blaster: 260, grapple_hook: 300,
  // Batch-4 utilities
  flashbang_basic: 200, proximity_mine: 220, dynamite: 280, drone_strike: 340,
  healing_pulse: 200, teleport_beacon: 260, cloak: 280, berserker_serum: 240,
  taser_grenade: 220, ink_bomb: 140, siren: 200, caltrops: 180,
  // 🌌 Sci-fi P2W utilities
  nano_swarm: 20000, warp_beacon: 25000, stasis_mine: 18000,
  specter_drone: 30000, quantum_barrier: 21000,
  hamburger: 300,
  molotov: 180,
  heal_gun: 220, tesla_coil: 360, acid_grenade: 200, bee_jar: 240, firecracker: 90, firecrackers: 120,
};
const CURRENCY_NAME = 'donuts';
const CURRENCY_ICON = '🍩';
// 💰 One economy, one unit. A match pays 20-250 donuts -- 5 a kill, plus 50
// for a win or 20 for a loss, so about 85 for an ordinary game -- and every
// price table (weapons, bundles, chests, upgrades, abilities, the wheel) is
// written in those same units, then scaled by the two multipliers below.
// Both apply to WEAPON_COSTS (in place, once, right after the table) and to
// BUNDLES (same split by id), so a bundle's discount off its parts' sum
// never drifts even as these two numbers move.
// Andy's target, in matches of an ordinary game (~85 donuts each):
//   ez weapons (AK-20, SG8, ...)         ~10 matches
//   mid-grind (Chainsaw, AMR, Titan Hammer)  50-200 matches
//   P2W                                  1,000-3,000 matches, legitimately out of reach
// NORMAL_WEAPON_PRICE_MULT 1 -> 4 gets the AK to ~12 and the AMR to ~94 --
// one knob for the whole normal tier, so ez and mid-grind move together.
// WEAPON_PRICE_MULT 5 -> 7 puts every P2W item between 988 and 3,294.
const WEAPON_PRICE_MULT = 7;            // P2W items
const NORMAL_WEAPON_PRICE_MULT = 4;     // everything else: the table as written
const MATCH_REWARD_MULT = 1;
const SKIN_CASE_GEN1_COST = 1500;       // ~18 matches; the cheap rung under Gen 2
// The Donut Case is gone: a case with a pool of two is a vending machine, not a
// case. Both its skins draw with an animation, which is Gen 2's whole rule, so
// they moved there as its rarest tier (see GEN2_MYTHIC_SKIN_IDS).
const SKIN_CASE_GEN2_COST = 5000;       // ~59 matches. P2W is the absurd tier, not this
const SKIN_CASE_GEN3_COST = 8000;       // the newest skins (Gen 3)
// Balances saved under the old x400 rewards are rescaled once (ensureShopFields).
const ECONOMY_V = 2;
const OLD_MATCH_REWARD_MULT = 400;
const P2W_ITEM_IDS = new Set([
  'javelin_launcher',
  'event_horizon', 'storm_core', 'abs_zero', 'solar_lance', 'quantum_repeater',
  'magnetar', 'nebula_mortar', 'prism_engine', 'void_harvester',
  'pulse_needle', 'phase_blade', 'gravity_hammer', 'volt_whip',
  'nano_swarm', 'warp_beacon', 'stasis_mine', 'specter_drone', 'quantum_barrier',
]);
const GEN1_SKIN_IDS = [
  'ak20_twin_barrel', 'ak20_tracking_ar', 'ak20_swarm_rifle',
  'pistol_darker_handgun', 'pistol_slightly_bluish', 'revolver_rusty_cylinder',
  'ak20_cardboard_wrap', 'ak20_midnight_oil', 'sg8_duck_tape', 'sg8_confetti_shells',
  'srx_laser_pointer_taped', 'paintball_moldy_green', 'flamethrower_water_thrower',
  'crossbow_pool_noodle', 'minigun_arcade_cabinet', 'rpg_soda_bottle',
  'knife_dental_floss', 'bat_pool_noodle',
  // Realistic military model skins — gated behind Gen 1 cases too, unlike the
  // rest of MODEL_SKINS in public/game.js which stay free/always-equippable.
  'ak20_ak47_wood', 'ak20_polygon', 'burst_m4a1', 'burst_famas', 'flechette_bullpup', 'vector_mp5', 'vector_v2',
  'rpd_m249', 'rpd_classic', 'p90_tuna', 'lever_winchester94', 'pistol_m9', 'sg8_remington870',
  'srx_dragunov', 'revolver_python', 'grenade_launcher_mgl', 'flamethrower_m2',
  'ak20_aks74u', 'burst_scar_h', 'm4a1_arena_hk416', 'm1_garand_fal', 'srx_m24', 'srx_light50', 'ak20_aug', 'burst_g11',
  'akimbo_1911', 'akimbo_micro_uzi', 'machine_pistol_uzi',
];
// The donut weapons: the Glazer, Ring King, and twelve donut guns. No longer a
// case of their own -- this is Gen 2's rarest tier (GEN2_MYTHIC_SKIN_IDS), and an
// admin login grants them all. Mirrors DONUT_SKIN_IDS in public/game.js.
const DONUT_SKIN_IDS = [
  'revolver_donut', 'katana_donut',
  'ak20_donut', 'rpg_donut', 'machine_pistol_donut', 'pistol_donut',
  'sg8_donut', 'srx_donut', 'vector_donut', 'grenade_launcher_donut',
  'minigun_donut', 'mp40_donut', 'deagle_donut', 'shorty_donut',
];
// 🎬 Gen 2 — Entrances. One rule decides membership: if the skin plays an
// animation when you draw it, it is in this case. Unlike Gen 1, rarity here
// does something — the roll is weighted, so the Rainbow AK sits behind about
// thirty ordinary pulls while a balloon knife turns up early and often.
// Mirrors GEN2_MODEL_SKIN_IDS / GEN2_MELEE_MODEL_SKIN_IDS in public/game.js
// (gotcha #4): that list decides what the picker locks, this one what drops.
const GEN2_MYTHIC_SKIN_IDS = DONUT_SKIN_IDS;   // one list, so the two cannot drift apart
const GEN2_LEGENDARY_SKIN_IDS = [
  'duelist_checkmate',
  'javelin_thunderbird',
  'sg8_iron_maiden',
  'ak20_rainbow', 'railgun_oblivion', 'javelin_katyusha', 'rpg_siegebreaker', 'frag_spider',
];
const GEN2_RARE_SKIN_IDS = [
  'freeze_ray_absolute_zero','combat_axe_guillotine','nail_gun_factory_override','knife_mirror_dimension',
  'rpd_iron_centipede',
  'sledge_foundry',
  'continuum_hypercube',
  'p90_ppsh41', 'black_hole_sputnik',
  'railgun_crimson_protocol',
  'burst_trident_protocol',
  'm1_garand_iron_express',
  'swap_gun_paradox',
  'p90_megalodon',
  'chainsaw_iron_jaws',
  'grenade_launcher_industrial','grenade_launcher_sandstorm',
  'katana_event_horizon',
  'revolver_final_notice','vector_crimson',
  'ak20_hyperspace', 'ak20_blueprint', 'sg8_portal', 'vector_portal',
  'railgun_portal_detector', 'p90_quantum_scanner', 'freeze_hyperslush', 'firework_showman',
  'shorty_outlaw', 'snub_gunslinger', 'deagle_glitch', 'deagle_phantom', 'vector_glitch_exe', 'knife_hammer_sickle',
  'burst_cannon_phantom', 'plasma_carbine_fishbowl', 'paintball_fishbowl', 'coilgun_clockwork',
  'rpd_clockwork_belt', 'smart_smg_neon', 'p90_neon_sign', 'portal_launcher_constellation',
  'railgun_constellation', 'knife_hyperspace', 'knife_butterfly', 'knife_singularity',
  'lightsabre_singularity', 'katana_laser', 'katana_sakura', 'katana_thunder',
  'combat_axe_frost', 'shock_baton_thunder', 'spear_thunder',
  'minigun_stormwing',
  'katana_tidal_fang', 'frag_stopwatch',
  'akimbo_apex',
];
const GEN2_GOOD_SKIN_IDS = [
  'rpg_cardboard_calamity','minigun_budget_cuts','revolver_banana_split','ak20_missing_texture',
  'throwing_knives_moms_slipper','hand_cannon_certified_brick',
  'katana_tape_measure',
  'pistol_origami', 'xm7_bricks', 'vector_brick_labeler', 'shorty_buzzdraw', 'srx_8bit',
  'ak20_8bit', 'sg8_8bit', 'revolver_8bit', 'vector_8bit', 'shorty_8bit', 'knife_balloon',
  'bat_inflatable', 'frying_pan_pizza_cutter', 'sabre_balloon', 'knife_twin', 'chainsaw_newspaper',
  'machine_pistol_money_gun', 'sawed_off_baguette', 'freeze_gun_lava_lamp', 'cycler_smartphone',
];
// The Neon Rift series: seven Gen 2 skins that light up. Ordinary rarity, so they drop alongside the other 'rare' entrances.
GEN2_RARE_SKIN_IDS.push('ak20_cyberpunk', 'srx_cyberpunk', 'sg8_cyberpunk', 'vector_cyberpunk', 'pistol_cyberpunk', 'mp40_cyberpunk', 'revolver_cyberpunk');
GEN2_LEGENDARY_SKIN_IDS.push('pistol_electron');
GEN2_LEGENDARY_SKIN_IDS.push('crossbow_widowmaker');   // Widowmaker: the spider crossbow, and the web that shatters   // Electron: the unstable pistol that bursts apart on reload
GEN2_LEGENDARY_SKIN_IDS.push('throwing_knives_house_of_cards');   // House of Cards: razor playing cards, the Impossible Shuffle, the ace of spades
GEN2_LEGENDARY_SKIN_IDS.push('vector_neon_anarchy', 'vector_deadlock');   // NEON//ANARCHY: the lopsided hacker Vector, SYSTEM HIJACK
GEN2_LEGENDARY_SKIN_IDS.push('boombow_gravity_end');   // Gravity's End: the bow that bends space
GEN2_RARE_SKIN_IDS.push('harpoon_octopus');   // Octopus: the speargun that shoots tentacles
GEN2_RARE_SKIN_IDS.push('flamethrower_disco_inferno');   // DISCO INFERNO: the nightclub flamethrower
GEN2_LEGENDARY_SKIN_IDS.push('rpg_black_hole', 'hand_cannon_iron_judge', 'hand_cannon_broadside', 'sawed_off_double_trouble', 'grenade_launcher_orbital', 'minigun_redline');
GEN2_LEGENDARY_SKIN_IDS.push('moon_mine_eclipse');   // Eclipse Engine, the Moon Mine's skin
GEN2_GOOD_SKIN_IDS.push('lever_classic_garand');   // the old M1 Garand, as a skin of the merged Lever Rifle
GEN2_GOOD_SKIN_IDS.push('sawed_off_classic_shorty');   // the old Shorty pump, as a skin of the merged Shorty   // Black Hole Cannon
GEN2_RARE_SKIN_IDS.push('srx_absolute_zero', 'sg8_tectonic');   // Absolute Zero, Tectonic
GEN2_RARE_SKIN_IDS.push('taser_night_watch');   // Night Watch: the pocket stun brick
// 🟠🔴 The case's two newest top rarities, EPIC and MYTHIC (MODEL_SKINS rarity 'epic' / 'mythic' in public/game.js): the Midas Revolver (EPIC), the Frost Pistol (EPIC) and X!@&!@ (MYTHIC). Each has an entrance like every Gen 2 skin; what is new is how
// rare they are. (The donut guns above are this file's old "mythic" tier and still show as DONUT on the reel. The new MYTHIC is rarer than any single one of them.)
const GEN2_EPIC_SKIN_IDS = ['revolver_midas', 'pistol_frost', 'machine_pistol_overclocked', 'p90_ironclad'];
const GEN2_NEW_MYTHIC_SKIN_IDS = ['ak20_xerror', 'revolver_shatterpoint', 'scythe_soul_harvester'];
GEN2_GOOD_SKIN_IDS.push('combat_axe_stop_sign', 'medkit_donuts');   // STOP Sign axe, Emergency Donuts medkit
GEN2_LEGENDARY_SKIN_IDS.push('grapple_spider');   // Spider: the grapple that shoots webs
const GEN2_SKIN_IDS = [...GEN2_MYTHIC_SKIN_IDS, ...GEN2_NEW_MYTHIC_SKIN_IDS, ...GEN2_EPIC_SKIN_IDS, ...GEN2_LEGENDARY_SKIN_IDS, ...GEN2_RARE_SKIN_IDS, ...GEN2_GOOD_SKIN_IDS];
const GEN2_SKIN_WEIGHTS = {};
for (const id of GEN2_MYTHIC_SKIN_IDS) GEN2_SKIN_WEIGHTS[id] = 1;
for (const id of GEN2_LEGENDARY_SKIN_IDS) GEN2_SKIN_WEIGHTS[id] = 2;
for (const id of GEN2_RARE_SKIN_IDS) GEN2_SKIN_WEIGHTS[id] = 3;
for (const id of GEN2_GOOD_SKIN_IDS) GEN2_SKIN_WEIGHTS[id] = 6;
for (const id of GEN2_EPIC_SKIN_IDS) GEN2_SKIN_WEIGHTS[id] = 1.5;          // a bit rarer than the Rainbow AK (2) and half a rare skin (3)
for (const id of GEN2_NEW_MYTHIC_SKIN_IDS) GEN2_SKIN_WEIGHTS[id] = 0.5;    // half as likely as any one donut gun
// 🐉 Gen 3: the newest skins in a case of their own (mirrors GEN3_MODEL_SKIN_IDS in public/game.js). No skin is free:
// each one is dealt by this case and nowhere else.
const GEN3_LEGENDARY_SKIN_IDS = ['ak20_glitched_reality', 'srx_point_of_no_return', 'crossbow_seraphim', 'revolver_clockbreaker', 'minigun_puppetmaster', 'katana_fractured_reality', 'crossbow_chronos_engine', 'crossbow_fracture','railgun_penteract', 'chain_gun_clockwork_dragon', 'ak20_breach_protocol', 'scythe_deaths_head', 'mauser_phantom_circuit',
  'flamethrower_dragons_maw','crossbow_permafrost','chain_hammer_bonebreaker','minigun_iron_behemoth',
  'ak20_crimson_eclipse', 'srx_frostfall_sovereign', 'revolver_relic_six', 'scythe_bloodstorm', 'ak20_paper_kingdom',
  'revolver_sixth_dimension', 'sg8_twin_paradox', 'crossbow_axiom', 'ak20_phantom_protocol', 'minigun_iron_tempest', 'revolver_blackbox', 'javelin_ghost_lance', 'p90_zero_recoil',
  'revolver_broken_promise'];
GEN3_LEGENDARY_SKIN_IDS.push('fists_cat_claws','p90_dragonling','srx_observatory','minigun_carnival','akimbo_finger_guns','katana_lightsaber');   // the Toy Box golds
// For admins only: in no case and no shop, and passed on to others from nobody else (ADMIN_MODEL_SKIN_IDS in the page)
const ADMIN_SKIN_IDS = new Set(['machine_pistol_neko', 'crossbow_neko', 'katana_neko', 'molotov_neko']);
const GEN3_RARE_SKIN_IDS = ['lever_remembrance', 'grenade_launcher_watermelon'];
const GEN3_EPIC_SKIN_IDS = ['revolver_deadeye','m1_garand_thunderclap','katana_glass_fang'];
const GEN3_MYTHIC_SKIN_IDS = ['javelin_origami_emperor', 'sg8_abyssal_sovereign', 'm1_garand_clockwork_requiem', 'minigun_hungry_garden','amr_event_horizon', 'm1_garand_paradox', 'srx_dead_frequency', 'hand_cannon_hourglass', 'rpg_false_sun',
  'p90_nullspace', 'rpg_leviathan', 'revolver_crown_of_thorns', 'lever_afterimage', 'spear_hollow_king', 'srx_glass_cathedral', 'srx_railbreaker', 'srx_antimatter'];
const GEN3_GOOD_SKIN_IDS = [
  'ak20_carrot47','srx_french_warfare','flamethrower_moms_hair_dryer','railgun_aa_battery',
  'crossbow_office_supplies','rpg_plunger_launcher','revolver_finger_guns','boombow_coat_hanger',
  'katana_school_supplies','sledge_bonk_stick','riot_shield_nope','frag_tactical_quack',
  'moon_mine_tactical_potato','freeze_ray_refrigerator','medkit_band_aid',
  'ak20_brick_blaster','sg8_double_trouble','crossbow_ballista','revolver_roulette','flamethrower_extinguisher','riot_shield_refrigerator',   // the Toy Box blues
];
// 🗳️ SKIN VOTE (server): the once-free skins brought back (mirrors public/game.js)
GEN3_GOOD_SKIN_IDS.push('ak20_emoticon','ak20_hacker','grenade_launcher_hacker','paintball_blackout','pistol_blaster','pistol_hacker','pistol_stealth_cipher','revolver_sheriff','rpg_nuke','rpg_water_balloon','srx_stealth_longwatch','combat_axe_hacker','fists_one_fist','fists_limitless','riot_shield_bin_lid','spear_trident','frag_hacker','grapple_fishing_rod','medkit_laptop','medkit_tablet','medkit_pizza');
const GEN3_SKIN_IDS = [...GEN3_MYTHIC_SKIN_IDS, ...GEN3_EPIC_SKIN_IDS, ...GEN3_LEGENDARY_SKIN_IDS, ...GEN3_RARE_SKIN_IDS, ...GEN3_GOOD_SKIN_IDS];
const GEN3_SKIN_WEIGHTS = {};
for (const id of GEN3_LEGENDARY_SKIN_IDS) GEN3_SKIN_WEIGHTS[id] = 2;
for (const id of GEN3_RARE_SKIN_IDS) GEN3_SKIN_WEIGHTS[id] = 3;
for (const id of GEN3_EPIC_SKIN_IDS) GEN3_SKIN_WEIGHTS[id] = 1.4;
for (const id of GEN3_MYTHIC_SKIN_IDS) GEN3_SKIN_WEIGHTS[id] = .75;
for (const id of GEN3_GOOD_SKIN_IDS) GEN3_SKIN_WEIGHTS[id] = 6;
// 🗄️ A skin belongs to its weapon. Once the weapon is archived (out of the shop, the loadouts and the chests) its skins go
// with it: no case drops them any more. Anyone who already pulled one keeps it (it is still in their inventory, and
// the admin still gets everything). Mirrors the skins of every `archived: true` item in public/game.js (gotcha #4);
// tools/verify-boot.js --archivedskins fails if the two lists ever differ.
const ARCHIVED_SKIN_IDS = new Set([
  'amr_cerberus','amr_long_boi','amr_event_horizon',
  'arc_rifle_jumper_cables', 'potato_cannon_crisp_tube', 'foam_cannon_extinguisher',
  'frost_blaster_window_ac', 'boomstick_binoculars', 'signal_pistol_bike_horn', 'amr_pool_net', 'glassmaker_squeegee',
  'painter_beam_roller', 'seismic_pogo_stick', 'traffic_stop_sign', 'switchblade_pocket_knife', 'flechette_bullpup',
  'firework_showman', 'plasma_carbine_fishbowl', 'coilgun_clockwork', 'smart_smg_neon',
  'portal_launcher_constellation', 'burst_cannon_phantom', 'lancer_fencing_foil', 'arc_torrent_cord_reel',
  'prism_launcher_kaleidoscope', 'shockwave_launcher_boombox', 'storm_cannon_vacuum', 'sticker_blaster_hole_punch',
  'nunchucks_sausage', 'fire_axe_guitar', 'crowbar_candy_cane', 'screwdriver_pencil', 'lightsabre_fluoro_tube',
  'titan_hammer_inflatable', 'vampire_blade_ketchup', 'umbrella_satellite_dish', 'yoyo_tea_bag',
  'shock_baton_tv_remote', 'volt_whip_fairy_lights', 'gravity_hammer_tenderizer', 'phase_blade_toy_sword',
  'lightsabre_singularity', 'shock_baton_thunder',
]);
// A case only deals skins that are still on sale: not a skin of an archived weapon, and not one of the archived old skins
// (public/shop-catalog.js). A case left with nothing in it is closed; unopened ones stay on the account.
const skinOnSale = id => !ARCHIVED_SKIN_IDS.has(id) && require('./public/shop-catalog.js').skinLive(id);
const CASE_CLOSED_TEXT = 'This case is closed: its skins are archived. Unopened cases are kept.';
const SKIN_CASES = {
  gen1_basic: { cost: SKIN_CASE_GEN1_COST, pool: GEN1_SKIN_IDS.filter(skinOnSale) },
  gen2_entrances: { cost: SKIN_CASE_GEN2_COST, pool: GEN2_SKIN_IDS.filter(skinOnSale), weights: GEN2_SKIN_WEIGHTS },
  gen3_clockwork: { cost: SKIN_CASE_GEN3_COST, pool: GEN3_SKIN_IDS.filter(skinOnSale), weights: GEN3_SKIN_WEIGHTS },
};
for (const id of Object.keys(WEAPON_COSTS)) {
  if (WEAPON_COSTS[id] > 0) WEAPON_COSTS[id] *= P2W_ITEM_IDS.has(id) ? WEAPON_PRICE_MULT : NORMAL_WEAPON_PRICE_MULT;
}

// Mirrors the `archived: true` flags on the same ids in public/game.js
// (gotcha #4) -- pulled from the shop, and from chest/wheel reward pools
// below, but still a valid purchase for anyone who already owns one.
const ARCHIVED_ITEM_IDS = new Set([
  'vanguard', 'sentinel', 'enforcer', 'warden', 'longbow', 'spectre', 'outlaw', 'breach', 'guardian', 'ironclad', 'sidewinder', 'phantom',   // the conventional twelve: waiting on balance
  'confetti_cannon',   // retired: nobody used it
  'm1_garand',   // merged into the Lever Rifle
  'machine_revolver',
  'bazooka',
  'amr',
  'shockwave_launcher',
  'storm_cannon',
  'prism_launcher',
  'foam_cannon',
  'airburst_projector',
  'glassmaker',
  'seismic_hammer',
  'painter_beam',
  'portal_launcher',
  'gravity_paint',
  'traffic_controller',
  'pinball_launcher',
  'event_horizon',
  'storm_core',
  'abs_zero',
  'solar_lance',
  'quantum_repeater',
  'magnetar',
  'nebula_mortar',
  'prism_engine',
  'void_harvester',
  'arc_torrent',
  'firework_launcher',
  'switchblade_gun',
  'flechette',
  'burst_cannon',
  'coilgun',
  'smart_smg',
  'plasma_carbine',
  'arc_rifle',
  'gravity_launcher',
  'potato_cannon',
  'sticker_blaster',
  'boomstick',
  'signal_pistol',
  'throwing_axes',
  'boomerang',
  'pulse_needle',
  'lightsabre',
  'screwdriver',
  'crowbar',
  'fire_axe',
  'nunchucks',
  'umbrella',
  'yoyo',
  'shock_baton',
  'titan_hammer',
  'vampire_blade',
  'phase_blade',
  'gravity_hammer',
  'volt_whip',
  'glitch_cube',
  'vampire_syringe',
  'tripwire',
  'hologram',
  'magnet_mine',
  'hunter_drone',
  'emp_grenade',
  'sticky_charge',
  'orbital_strike',
  'guardian_drone',
  'nano_shield',
  'air_grenade',
  'proximity_mine',
  'dynamite',
  'drone_strike',
  'healing_pulse',
  'teleport_beacon',
  'cloak',
  'berserker_serum',
  'taser_grenade',
  'ink_bomb',
  'siren',
  'caltrops',
  'nano_swarm',
  'warp_beacon',
  'stasis_mine',
  'specter_drone',
  'quantum_barrier',
  'hamburger',
  'heal_gun',
  'tesla_coil',
]);

const ADMIN_ITEM_IDS = new Set([
  'hellfire','omega_pistol',
  'gau19', 'mk44', 'xm7', 'barrett', 'm134', 'hkmp7', 'p90_spec',
  'desert_eagle', 'm1911', 'glock18', 'five_seven', 'chrono_pistol', 'phase_rifle',
  'karambit', 'bayonet', 'tomahawk', 'ots04', 'garrote',
  'c4', 'claymore', 'stun_grenade', 'thermite', 'predator_uav',
  'care_package', 'tac_nuke', 'antimatter_bomb', 'mega_nuke',
]);

function sanitizeBotWeaponId(id, ownerMode = '') {
  if (M4_TOWER_MODES.has(ownerMode)) return 'm4a1_arena';
  id = String(id || 'ak20');
  if (id === 'm4a1_arena' || id === 'harpoon_gun' || id === 'swap_gun') return 'ak20';
  if (ARCHIVED_ITEM_IDS.has(id) || ADMIN_ITEM_IDS.has(id)) return 'ak20';
  if (!Object.prototype.hasOwnProperty.call(WEAPON_DAMAGE, id)) return 'ak20';
  return id;
}

// The skin on the shooter's weapon, passed on with a hit and a kill so every screen can show what the skin does to its victim (the Hacker skins' flash and crash). Cosmetic only: nothing reads it here, and only a plain id gets through.
function cleanSkinId(v, p) { return typeof v === 'string' && /^[a-z0-9_]{1,48}$/.test(v) && (!ADMIN_SKIN_IDS.has(v) || users[p?.account]?.isAdmin) ? v : undefined; }      // p: whose it is

function cleanKillTags(tags) {
  if (!Array.isArray(tags)) tags = tags ? [tags] : [];
  const seen = new Set(), out = [];
  for (const raw of tags) {
    const tag = String(raw || '').toUpperCase().replace(/[^A-Z0-9 !-]/g, '').trim().slice(0, 18);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag); out.push(tag);
    if (out.length >= 3) break;
  }
  return out;
}

// Free starter loadout — every account has these unlocked from day 1.
const FREE_WEAPONS = new Set([
  'ak20', 'sg8',          // primaries
  'pistol', 'flare',      // secondaries
  'fists', 'frying_pan',  // melees (the knife reaches far and hits for 80: not free)
  'frag', 'medkit',       // utilities
]);

// ── 💼 Bundles — ~60% off the sum of individual prices ─────────────
// Keep in sync with public/game.js BUNDLES table.
const SHOP_CATALOG = require('./public/shop-catalog.js');
const FINISHER_PACKS = require('./public/finisher-catalog.js');   // the two finisher packs: what is in them and the price
SHOP_CATALOG.rebalance(WEAPON_COSTS, FREE_WEAPONS);
const BUNDLES = Object.fromEntries(SHOP_CATALOG.bundles.map(b=>[b.id,{...b,price:SHOP_CATALOG.price(b,WEAPON_COSTS,FREE_WEAPONS)}]));
for(const b of Object.values(BUNDLES)){
  if(b.items.length!==3 || b.items.some(id=>WEAPON_COSTS[id]==null || ARCHIVED_ITEM_IDS.has(id) || ADMIN_ITEM_IDS.has(id)))throw new Error('Invalid bundle weapons: '+b.id);
  if(b.skins.some(id=>![...GEN1_SKIN_IDS,...GEN2_SKIN_IDS,...SHOP_CATALOG.exclusiveSkins].includes(id)))throw new Error('Invalid bundle skins: '+b.id);
}

const STARTER_CREDITS = 500;       // a first weapon or two, not the shop
const TRIAL_DIVISOR = 20; // trial costs 1/20 of buy price (min 1)

const SKIN_SWAPS = { freeze_slushie: 'freeze_hyperslush', railgun_metal_detector: 'railgun_portal_detector', p90_barcode_scanner: 'p90_quantum_scanner', firework_champagne: 'firework_showman' };   // mirrors the client's
function ensureShopFields(u) {
  if (!u) return;
  if (typeof u.credits !== 'number') u.credits = STARTER_CREDITS;
  // A balance earned under the old x400 match rewards is worth 400 times what it
  // should be now. Scaled once, so an account keeps what it had in MATCHES of
  // earning -- never below a new player's starting purse -- and the old figure
  // is kept beside it, so this can be undone by hand if it ever needs to be.
  if (u.economyV !== ECONOMY_V) {
    if (!u.isAdmin && typeof u.credits === 'number') {
      u.creditsBeforeV2 = u.credits;
      u.credits = Math.max(STARTER_CREDITS, Math.ceil(u.credits / OLD_MATCH_REWARD_MULT));
    }
    u.economyV = ECONOMY_V;
  }
  if (!Array.isArray(u.purchased)) u.purchased = [];
  const machineRevolverItems={machine_revolver:'auto_revolver',machine_revolver_trigger:'auto_revolver_trigger',machine_revolver_dump:'auto_revolver_dump'};
  if(u.purchased.some(id=>Object.hasOwn(machineRevolverItems,id))){
    u.purchased=[...new Set(u.purchased.map(id=>Object.hasOwn(machineRevolverItems,id)?machineRevolverItems[id]:id))];
  }
  // The Shorty was merged into the Sawed-Off (which is called Shorty now). Whoever bought the old one owns the merged weapon, and keeps the old model as a skin.
  if (u.purchased.includes('shorty')) {
    u.purchased = u.purchased.filter(id => id !== 'shorty');
    if (!u.purchased.includes('sawed_off')) u.purchased.push('sawed_off');
    if (!Array.isArray(u.skinInventory)) u.skinInventory = [];
    if (!u.skinInventory.includes('sawed_off_classic_shorty')) u.skinInventory.push('sawed_off_classic_shorty');
  }
  // The M1 Garand was merged into the Lever Rifle. Whoever bought the Garand owns the Lever Rifle, and keeps the old model as a skin.
  if (u.purchased.includes('m1_garand')) {
    u.purchased = u.purchased.filter(id => id !== 'm1_garand');
    if (!u.purchased.includes('lever')) u.purchased.push('lever');
    if (!Array.isArray(u.skinInventory)) u.skinInventory = [];
    if (!u.skinInventory.includes('lever_classic_garand')) u.skinInventory.push('lever_classic_garand');
  }
  // The Freeze Ray moved from the secondaries to the utilities (id freeze_ray). Whoever bought it keeps it.
  if (u.purchased.includes('frost_blaster') && !u.purchased.includes('freeze_ray')) u.purchased.push('freeze_ray');
  if (typeof u.fragments !== 'number') u.fragments = 0;
  if (!u.chests) u.chests = { common: 0, rare: 0 };
  if (!u.upgrades) u.upgrades = {}; // { [weaponId]: { damage, mag, reload } }
  if(u.upgrades.machine_revolver){
    const merged=u.upgrades.auto_revolver ||= {},old=u.upgrades.machine_revolver;
    for(const stat of ['damage','mag','reload'])merged[stat]=Math.max(merged[stat]||0,old[stat]||0);
    delete u.upgrades.machine_revolver;
  }
  if (!Array.isArray(u.skinCases)) u.skinCases = [];
  if (!u.skinCasePacks || typeof u.skinCasePacks !== 'object') u.skinCasePacks = {};
  for (const caseId of Object.keys(SKIN_CASES)) {
    if (typeof u.skinCasePacks[caseId] !== 'number') u.skinCasePacks[caseId] = 0;
  }
  if (!Array.isArray(u.skinInventory)) u.skinInventory = [];
  // The Twin Knife was a weapon you could buy; it is a Gen 2 skin of the Knife now. Whoever bought it keeps it, as that skin.
  if (u.purchased.includes('twin_knife')) {
    u.purchased = u.purchased.filter(id => id !== 'twin_knife');
    if (!u.skinInventory.includes('knife_twin')) u.skinInventory.push('knife_twin');
  }
  // A skin deleted for being the same model as its twin: whoever owned it owns the twin now.
  for (const [gone, twin] of Object.entries(SKIN_SWAPS)) {
    if (!u.skinInventory.includes(gone)) continue;
    u.skinInventory = u.skinInventory.filter(id => id !== gone);
    if (!u.skinInventory.includes(twin)) u.skinInventory.push(twin);
  }
  if (!Array.isArray(u.paidOrders)) u.paidOrders = [];   // real-money receipts, for idempotency
  // The Donut Case was retired. Nobody loses a case they paid for: an unopened
  // one becomes a Gen 2 case, which is where its two skins live now.
  if (u.skinCasePacks.donut > 0) {
    u.skinCasePacks.gen2_entrances = (u.skinCasePacks.gen2_entrances || 0) + u.skinCasePacks.donut;
    u.skinCasePacks.donut = 0;
  }
  // Legacy migration: the previous build used skinCases:['gen1_basic'] to mean
  // "owns every Gen 1 skin." Preserve that instead of locking old buyers out.
  if (u.skinCases.includes('gen1_basic')) {
    for (const id of GEN1_SKIN_IDS) if (!u.skinInventory.includes(id)) u.skinInventory.push(id);
    u.skinCases = u.skinCases.filter(id => id !== 'gen1_basic');
  }
  if (!u.lastFreeSpinDate) u.lastFreeSpinDate = ''; // YYYY-MM-DD UTC
  if (typeof u.adminPassExpiresAt !== 'number') u.adminPassExpiresAt = 0; // 10-min trial of all admin items
}

const ADMIN_PASS_COST   = 30000;      // was 300; prices x100 (Andy)
const ADMIN_PASS_LENGTH_MS = 10 * 60 * 1000; // 10 minutes

// ── 📦 Chests, 🎡 wheel, ✨ upgrades ───────────────────────────────────
const CHEST_PRICES = { common: 12000, rare: 40000 };   // was 120 / 400; prices x100, rewards x75 (Andy)
// Fragment unlock = credit_price / 4, floor, with a 100-fragment minimum.
// So cheap weapons still cost ~100 frags but a 40k P2W item costs 10k.
const FRAGMENT_UNLOCK_MIN = 100;
function fragmentUnlockCost(weaponId) {
  const price = WEAPON_COSTS[weaponId];
  if (price == null) return null;
  return Math.max(FRAGMENT_UNLOCK_MIN, Math.floor(price / 4));
}
// Cost to buy the Nth level of any single stat (10 levels per stat now)
const UPGRADE_COSTS = [30, 60, 120, 240, 480, 800, 1200, 1800, 2500, 3500];
const UPGRADE_STATS = ['damage', 'mag', 'reload']; // pickable per level
const WHEEL_PAID_COST = 100;
const MAX_LEVELS_PER_STAT = 10; // per-stat cap; total across 3 stats can reach 30

function rand(min, max) { return min + Math.random() * (max - min); }
function ri(min, max) { return Math.floor(rand(min, max + 1)); }
function todayUTC() { return new Date().toISOString().slice(0, 10); }
function rollChestDrops(type) {
  if (type === 'common') {
    return { fragments: ri(750, 1875), credits: ri(0, 2250), weapon: null };
  }
  // rare
  const drops = { fragments: ri(2625, 6000), credits: ri(2250, 7500), weapon: null };
  if (Math.random() < 0.05) {
    const pool = Object.keys(WEAPON_COSTS).filter(id => !FREE_WEAPONS.has(id) && !ARCHIVED_ITEM_IDS.has(id));
    drops.weapon = pool[Math.floor(Math.random() * pool.length)];
  }
  return drops;
}
function rollWheel() {
  // Sum is 100. 0.3% jackpot at the top.
  const r = Math.random() * 100;
  if (r < 0.3) return { kind: 'jackpot' };          // random rare weapon (>=400 cost)
  if (r < 1.0) return { kind: 'bigBundle' };        // 400 donuts + 150 fragments
  if (r < 6.0) return { kind: 'smallRare' };        // 200 donuts OR 100 fragments
  if (r < 20.0) return { kind: 'bigFragments' };    // 40-80 fragments
  if (r < 55.0) return { kind: 'fragments' };       // 12-30 fragments
  return { kind: 'credits' };                       // 60-180 donuts
}

app.post('/shop/blackout', (req,res) => {
  const u=authedUser(req);
  if(!u)return res.status(401).json({error:'auth failed'});
  if(!u.isAdmin)return res.status(410).json({error:'The Blackout Collection is archived. Anything you own stays yours.'});
  const itemId=req.body?.itemId;
  if(itemId!=='all'&&!BLACKOUT.ids.includes(itemId))return res.status(400).json({error:'unknown Blackout item'});
  const requested=(itemId==='all'?BLACKOUT.ids:[itemId]).map(BLACKOUT.skinId);
  const inventory=new Set(u.skinInventory||[]),missing=requested.filter(id=>!inventory.has(id));
  const cost=u.isAdmin?0:missing.length*(itemId==='all'?BLACKOUT.BUNDLE_UNIT:BLACKOUT.ITEM_PRICE);
  if((u.credits||0)<cost)return res.status(402).json({error:'not enough donuts',cost,credits:u.credits});
  u.credits=(u.credits||0)-cost;u.skinInventory=[...inventory,...missing];saveUsers();
  res.json({ok:true,cost,skinInventory:u.skinInventory,credits:u.credits});
});

// 🛒 Shop wraps: bought once with donuts, then the account's for every weapon (stored in skinInventory like the other wraps). Mirrored in public/game.js (WEAPON_SKINS: shopWrap).
const SHOP_WRAPS = { crimson_fracture: 7500 };
// 🎬 A finisher pack: bought once with donuts, kept in skinInventory under the pack's id.
app.post('/shop/finisher-pack', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const pack = FINISHER_PACKS.PACKS.find(p => p.id === String(req.body?.packId || ''));
  if (!pack) return res.status(400).json({ error: 'unknown finisher pack' });
  if (!Array.isArray(u.skinInventory)) u.skinInventory = [];
  if (u.skinInventory.includes(pack.id)) return res.json({ ok: true, cost: 0, skinInventory: u.skinInventory, credits: u.credits });
  const cost = u.isAdmin ? 0 : pack.price;
  if ((u.credits || 0) < cost) return res.status(402).json({ error: 'not enough donuts', cost, credits: u.credits });
  u.credits = (u.credits || 0) - cost; u.skinInventory.push(pack.id); saveUsers();
  res.json({ ok: true, cost, skinInventory: u.skinInventory, credits: u.credits });
});

app.post('/shop/wrap', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const id = String(req.body?.itemId || ''), price = SHOP_WRAPS[id];
  if (!Object.prototype.hasOwnProperty.call(SHOP_WRAPS, id)) return res.status(400).json({ error: 'unknown wrap' });
  if (!Array.isArray(u.skinInventory)) u.skinInventory = [];
  if (u.skinInventory.includes(id)) return res.json({ ok: true, cost: 0, skinInventory: u.skinInventory, credits: u.credits });
  const cost = u.isAdmin ? 0 : price;
  if ((u.credits || 0) < cost) return res.status(402).json({ error: 'not enough donuts', cost, credits: u.credits });
  u.credits = (u.credits || 0) - cost; u.skinInventory.push(id); saveUsers();
  res.json({ ok: true, cost, skinInventory: u.skinInventory, credits: u.credits });
});

app.post('/shop/buy-chest', (req, res) => {
  const { type } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  if (!CHEST_PRICES[type]) return res.status(400).json({ error: 'unknown chest type' });
  const cost = CHEST_PRICES[type];
  if ((u.credits || 0) < cost) return res.status(402).json({ error: 'not enough donuts', credits: u.credits });
  u.credits -= cost;
  u.chests[type] = (u.chests[type] || 0) + 1;
  saveUsers();
  res.json({ ok: true, type, credits: u.credits, chests: u.chests });
});

app.post('/shop/open-chest', (req, res) => {
  const { type } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  if (!CHEST_PRICES[type]) return res.status(400).json({ error: 'unknown chest type' });
  if ((u.chests[type] || 0) <= 0) return res.status(400).json({ error: 'no chest of that type' });
  u.chests[type]--;
  const drops = rollChestDrops(type);
  u.fragments += drops.fragments;
  u.credits = (u.credits || 0) + drops.credits;
  if (drops.weapon && !u.purchased.includes(drops.weapon) && !FREE_WEAPONS.has(drops.weapon)) {
    u.purchased.push(drops.weapon);
  } else if (drops.weapon) {
    drops.weapon = null; // already owned — quietly drop
  }
  saveUsers();
  res.json({ ok: true, drops, credits: u.credits, fragments: u.fragments, chests: u.chests, purchased: u.purchased });
});

app.post('/shop/unlock-fragments', (req, res) => {
  const { weaponId } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  if (!canPurchase(weaponId)) return res.status(400).json({ error: 'not purchasable' });
  if (FREE_WEAPONS.has(weaponId) || u.purchased.includes(weaponId)) return res.json({ ok: true, already: true });
  const cost = fragmentUnlockCost(weaponId);
  if (cost == null) return res.status(400).json({ error: 'no fragment cost defined' });
  if ((u.fragments || 0) < cost) return res.status(402).json({ error: 'not enough fragments', fragments: u.fragments, cost });
  u.fragments -= cost;
  u.purchased.push(weaponId);
  saveUsers();
  res.json({ ok: true, weaponId, fragments: u.fragments, purchased: u.purchased, cost });
});

app.post('/shop/upgrade-weapon', (req, res) => {
  const { weaponId, stat } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  if (!UPGRADE_STATS.includes(stat)) return res.status(400).json({ error: 'invalid stat' });
  if (weaponId==='harpoon_gun') return res.status(400).json({ error: 'Harpoon Gun has fixed stats' });
  if (!u.purchased.includes(weaponId) && !FREE_WEAPONS.has(weaponId)) return res.status(400).json({ error: 'weapon not owned' });
  const up = u.upgrades[weaponId] || { damage: 0, mag: 0, reload: 0 };
  const currentLvl = up[stat] || 0;
  if (currentLvl >= MAX_LEVELS_PER_STAT) return res.status(400).json({ error: 'max level for that stat' });
  const cost = UPGRADE_COSTS[currentLvl]; // cost for the next level of THIS stat
  if ((u.fragments || 0) < cost) return res.status(402).json({ error: 'not enough fragments', fragments: u.fragments, cost });
  u.fragments -= cost;
  up[stat] = (up[stat] || 0) + 1;
  u.upgrades[weaponId] = up;
  saveUsers();
  res.json({ ok: true, weaponId, stat, upgrades: u.upgrades, fragments: u.fragments });
});

app.post('/shop/spin-wheel', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const today = todayUTC();
  let free = u.lastFreeSpinDate !== today;
  if (u.isAdmin) free = true; // admin: always free, never deducted
  if (!free && (u.credits || 0) < WHEEL_PAID_COST) return res.status(402).json({ error: 'not enough donuts', credits: u.credits });
  if (free && !u.isAdmin) u.lastFreeSpinDate = today;
  else if (!free) u.credits -= WHEEL_PAID_COST;
  const outcome = rollWheel();
  const result = { kind: outcome.kind, freeUsed: free, paidCost: free ? 0 : WHEEL_PAID_COST };
  switch (outcome.kind) {
    case 'credits':       result.credits = ri(60, 180); u.credits += result.credits; break;
    case 'fragments':     result.fragments = ri(12, 30); u.fragments += result.fragments; break;
    case 'bigFragments':  result.fragments = ri(40, 80); u.fragments += result.fragments; break;
    case 'smallRare':
      if (Math.random() < 0.5) { result.credits = 200; u.credits += 200; }
      else                     { result.fragments = 100; u.fragments += 100; }
      break;
    case 'bigBundle':     result.credits = 400; result.fragments = 150; u.credits += 400; u.fragments += 150; break;
    case 'jackpot': {
      const pool = Object.keys(WEAPON_COSTS).filter(id => WEAPON_COSTS[id] >= 400 && !u.purchased.includes(id) && !FREE_WEAPONS.has(id) && !ARCHIVED_ITEM_IDS.has(id));
      if (pool.length > 0) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        u.purchased.push(pick);
        result.weapon = pick;
      } else {
        // Already own all rares — fallback to a big bundle
        result.credits = 800; result.fragments = 200; u.credits += 800; u.fragments += 200; result.kind = 'bigBundle';
      }
      break;
    }
  }
  saveUsers();
  result.credits_balance = u.credits;
  result.fragments_balance = u.fragments;
  result.purchased = u.purchased;
  res.json({ ok: true, result });
});

app.post('/shop/admin-pass', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  if ((u.adminPassExpiresAt || 0) > Date.now()) {
    return res.json({ ok: true, already: true, adminPassExpiresAt: u.adminPassExpiresAt, credits: u.credits });
  }
  if (!u.isAdmin && (u.credits || 0) < ADMIN_PASS_COST) {
    return res.status(402).json({ error: 'not enough donuts', credits: u.credits, cost: ADMIN_PASS_COST });
  }
  if (!u.isAdmin) u.credits -= ADMIN_PASS_COST;
  u.adminPassExpiresAt = Date.now() + ADMIN_PASS_LENGTH_MS;
  saveUsers();
  res.json({ ok: true, adminPassExpiresAt: u.adminPassExpiresAt, credits: u.credits });
});

// Credentials come from the POST body, never from the query string. A web server
// logs the full URI of every request it serves, so `?password=...` writes the
// password into the access log in the clear, where it then sits in backups and
// log rotations. Nothing in public/ ever called the old GET form and the access
// logs contain no such request, so nothing leaked — this closes it before
// something starts using it.
app.post('/shop/inventory', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  res.json({ ok: true, credits: u.credits, fragments: u.fragments, chests: u.chests, upgrades: u.upgrades, skinCases: u.skinCases || [],
             skinCasePacks: u.skinCasePacks || {}, skinInventory: u.skinInventory || [],
             purchased: u.purchased, freeSpinAvailable: u.lastFreeSpinDate !== todayUTC() });
});

// Anything still pointed at the old GET form gets told why, rather than a bare
// 404. Deliberately reads no credentials off the query string.
app.get('/shop/inventory', (req, res) => {
  res.status(405).json({ error: 'use POST /shop/inventory with {username, password} in the body — a password in a URL ends up in server logs' });
});

function canPurchase(id) { return Object.prototype.hasOwnProperty.call(WEAPON_COSTS, id) && !ARCHIVED_ITEM_IDS.has(id); }
function trialCost(id) {
  const c = WEAPON_COSTS[id];
  return c == null ? null : Math.max(1, Math.ceil(c / TRIAL_DIVISOR));
}

app.get('/shop/catalog', (req, res) => {
  res.json({ costs: WEAPON_COSTS, tiers: SHOP_CATALOG.tiers, categories: Object.fromEntries(Object.keys(WEAPON_COSTS).map(id=>[id,SHOP_CATALOG.category(id)])), free: [...FREE_WEAPONS], starterCredits: STARTER_CREDITS, trialDivisor: TRIAL_DIVISOR });
});

function authedUser(req) {
  const { username, password } = req.body || {};
  const u = users[username];
  if (!checkPassword(username, password, addressOfReq(req))) return null;
  ensureShopFields(u);
  return u;
}

// Career records are cumulative per browser. Retrying a save (including an
// unload save) must not add the same match twice or roll back newer counters.
app.post('/profile/career', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const { device, record } = req.body;
  if (typeof device !== 'string' || !/^[a-f0-9]{32}$/.test(device) || !record || typeof record !== 'object') return res.status(400).json({error:'invalid career record'});
  const count = value => Number.isFinite(value) ? Math.max(0, Math.min(1e10, value)) : 0;
  const totals = ['seconds','wins','losses','draws','kills','hillWins','zombiesWins','partyWins'];      // (public/player-record.js has the same list)
  const devices = u.careerDevices ||= {};
  if (!devices[device] && Object.keys(devices).length >= 64) return res.status(400).json({error:'too many career devices'});
  const previous = devices[device], now = Date.now();
  const stamp = value => Number.isFinite(value) ? Math.max(0,Math.min(now,value)) : 0;
  const incoming = {since:stamp(record.since)||now, lastResult:stamp(record.lastResult), streak:count(record.streak), best:count(record.best), weapons:{}};
  for (const key of totals) incoming[key]=count(record[key]);
  for (const [id, use] of Object.entries(record.weapons || {}).slice(0,512)) {
    if (/^[a-z0-9_]{1,48}$/.test(id) && !['constructor','prototype','__proto__'].includes(id) && use) incoming.weapons[id]={seconds:count(use.seconds),kills:count(use.kills)};
  }
  if (previous) {
    for (const key of [...totals,'best']) incoming[key]=Math.max(incoming[key],previous[key]||0);
    incoming.since=Math.min(incoming.since,previous.since);
    if (previous.lastResult>incoming.lastResult) { incoming.lastResult=previous.lastResult;incoming.streak=previous.streak; }
    for (const [id,use] of Object.entries(previous.weapons)) {
      if (!incoming.weapons[id] && Object.keys(incoming.weapons).length>=512) break;
      const next=incoming.weapons[id] ||= {seconds:0,kills:0};
      next.seconds=Math.max(next.seconds,use.seconds);next.kills=Math.max(next.kills,use.kills);
    }
  }
  if (JSON.stringify(previous)!==JSON.stringify(incoming)) { devices[device]=incoming;saveUsers(); }
  const others={since:now,best:0,streak:0,lastResult:0,weapons:{}};
  for (const field of totals) others[field]=0;
  for (const [key, other] of Object.entries(devices)) {
    if (key===device) continue;
    for (const field of totals) others[field]+=other[field]||0;
    others.since=Math.min(others.since,other.since);others.best=Math.max(others.best,other.best);
    if (other.lastResult>=others.lastResult) { others.lastResult=other.lastResult;others.streak=other.streak; }
    for (const [id,use] of Object.entries(other.weapons)) {
      const sum=others.weapons[id] ||= {seconds:0,kills:0};sum.seconds+=use.seconds;sum.kills+=use.kills;
    }
  }
  res.json({ok:true,record:incoming,others});
});


// 🎛️ Ability marketplace — mirrors ABILITY_OPTIONS in public/game.js.
// Prices live on the server because credits do; the client table is display only.
// Generated from that table — if you add an ability there, add it here too
// (gotcha #4: client and server tables must mirror).
const ABILITY_COSTS = {
  crossbow_charge:             220,
  crossbow_quickdraw:          180,
  crossbow_firework:           300,
  boombow_quickdraw:           200,
  boombow_cluster:             340,
  ak20_focus:                  200,
  ak20_slug:                   260,
  sg8_dragon:                  280,
  sg8_slug:                    220,
  srx_hold:                    240,
  srx_pierce:                  320,
  pistol_akimbo:               120,
  pistol_quick:                100,
  minigun_spin:                300,
  burst_focus:                 150,
  burst_slug:                  200,
  lever_focus:                 200,
  lever_slug:                  250,
  railgun_focus:               330,
  railgun_slug:                420,
  m1_garand_focus:             210,
  m1_garand_slug:              270,
  switchblade_gun_focus:       230,
  switchblade_gun_slug:        290,
  flechette_focus:             210,
  flechette_slug:              270,
  coilgun_focus:               250,
  coilgun_slug:                320,
  air_rifle_focus:             180,
  air_rifle_slug:              220,
  twin_ar_focus:               240,
  twin_ar_slug:                310,
  swarm_rifle_focus:           250,
  swarm_rifle_slug:            320,
  airburst_projector_focus:    200,
  airburst_projector_slug:     250,
  seismic_hammer_focus:        260,
  seismic_hammer_slug:         340,
  event_horizon_focus:         900,
  event_horizon_slug:          900,
  quantum_repeater_focus:      900,
  quantum_repeater_slug:       900,
  xm7_focus:                   140,
  xm7_slug:                    180,
  lancer_focus:                250,
  lancer_slug:                 320,
  mp40_trigger:                110,
  mp40_control:                120,
  p90_trigger:                 190,
  p90_control:                 210,
  vector_trigger:              170,
  vector_control:              180,
  smart_smg_trigger:           210,
  smart_smg_control:           230,
  hkmp7_trigger:               140,
  hkmp7_control:               150,
  p90_spec_trigger:            140,
  p90_spec_control:            150,
  amr_hold:                    900,
  amr_pierce:                  900,
  barrett_hold:                130,
  barrett_pierce:              180,
  rpd_suppress:                250,
  rpd_spin:                    320,
  burst_cannon_suppress:       260,
  burst_cannon_spin:           340,
  magnetar_suppress:           900,
  magnetar_spin:               900,
  gau19_suppress:              140,
  gau19_spin:                  180,
  mk44_suppress:               140,
  mk44_spin:                   180,
  m134_suppress:               140,
  m134_spin:                   180,
  mg42_suppress:               140,
  mg42_spin:                   180,
  grenade_launcher_cluster:    350,
  grenade_launcher_airburst:   380,
  gravity_launcher_cluster:    340,
  gravity_launcher_airburst:   360,
  potato_cannon_cluster:       150,
  potato_cannon_airburst:      170,
  mortar_rifle_cluster:        340,
  mortar_rifle_airburst:       360,
  firework_launcher_cluster:   250,
  firework_launcher_airburst:  270,
  shockwave_launcher_cluster:  320,
  shockwave_launcher_airburst: 350,
  storm_cannon_cluster:        380,
  storm_cannon_airburst:       410,
  pinball_launcher_cluster:    310,
  pinball_launcher_airburst:   330,
  nebula_mortar_cluster:       900,
  nebula_mortar_airburst:      900,
  rpg_salvo:                   360,
  rpg_shaped:                  390,
  revolver_fan:                90,
  revolver_quick:              80,
  flare_fan:                   80,
  flare_quick:                 80,
  hand_cannon_fan:             160,
  hand_cannon_quick:           130,
  snub_revolver_fan:           80,
  snub_revolver_quick:         80,
  duelist_pistol_fan:          170,
  duelist_pistol_quick:        140,
  mauser_fan:                  120,
  mauser_quick:                100,
  signal_pistol_fan:           120,
  signal_pistol_quick:         100,
  desert_eagle_fan:            150,
  desert_eagle_quick:          130,
  m1911_fan:                   150,
  m1911_quick:                 130,
  five_seven_fan:              150,
  five_seven_quick:            130,
  cycler_trigger:              80,
  cycler_dump:                 80,
  machine_pistol_trigger:      120,
  machine_pistol_dump:         130,
  laser_pointer_trigger:       80,
  laser_pointer_dump:          80,
  auto_revolver_trigger:       120,
  auto_revolver_dump:          130,
  nail_gun_trigger:            100,
  nail_gun_dump:               110,
  pulse_needle_trigger:        900,
  pulse_needle_dump:           900,
  glock18_trigger:             140,
  glock18_dump:                150,
  shorty_double:               100,
  shorty_slug:                 120,
  sawed_off_double:            140,
  sawed_off_slug:              170,
  boomstick_double:            120,
  boomstick_slug:              140,
  throwing_knives_triple:      80,
  throwing_knives_heavy:       80,
  throwing_axes_triple:        140,
  throwing_axes_heavy:         130,
  boomerang_triple:            110,
  boomerang_heavy:             100,
  traffic_cone_triple:         100,
  traffic_cone_heavy:          90,
  cream_pie_triple:            80,
  cream_pie_heavy:             80,
  dart_gun_charge:             110,
  dart_gun_quick:              90,
  plasma_carbine_over:         250,
  plasma_carbine_lens:         290,
  prism_launcher_over:         250,
  prism_launcher_lens:         290,
  painter_beam_over:           180,
  painter_beam_lens:           210,
  portal_launcher_over:        280,
  portal_launcher_lens:        320,
  traffic_controller_over:     190,
  traffic_controller_lens:     220,
  solar_lance_over:            900,
  solar_lance_lens:            900,
  prism_engine_over:           900,
  prism_engine_lens:           900,
  void_harvester_over:         900,
  void_harvester_lens:         900,
  taser_overload:              130,
  taser_chain:                 120,
  arc_rifle_overload:          260,
  arc_rifle_chain:             240,
  arc_torrent_overload:        300,
  arc_torrent_chain:           280,
  storm_core_overload:         900,
  storm_core_chain:            900,
  sticker_blaster_splatter:    150,
  sticker_blaster_sticky:      180,
  foam_cannon_splatter:        150,
  foam_cannon_sticky:          180,
  glassmaker_splatter:         210,
  glassmaker_sticky:           250,
  gravity_paint_splatter:      220,
  gravity_paint_sticky:        260,
  freeze_gun_deep:             210,
  freeze_gun_nova:             240,
  frost_blaster_deep:          140,
  frost_blaster_nova:          170,
  abs_zero_deep:               900,
  abs_zero_nova:               900,
  flamethrower_backdraft:      270,
  flamethrower_pressure:       250,
  slingshot_heavy:             80,
  slingshot_triple:            80,
  paintball_splatter:          80,
  paintball_sticky:            80,
};

app.post('/shop/buy', (req, res) => {
  const { weaponId } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  if (!canPurchase(weaponId)) return res.status(400).json({ error: 'item not purchasable (admin items are promo-only)' });
  if (FREE_WEAPONS.has(weaponId)) return res.json({ ok: true, already: true, credits: u.credits, purchased: u.purchased });
  if (u.purchased.includes(weaponId)) return res.json({ ok: true, already: true, credits: u.credits, purchased: u.purchased });
  const cost = WEAPON_COSTS[weaponId];
  if ((u.credits || 0) < cost) return res.status(402).json({ error: 'not enough donuts', credits: u.credits, cost });
  u.credits -= cost;
  u.purchased.push(weaponId);
  saveUsers();
  res.json({ ok: true, weaponId, cost, credits: u.credits, purchased: u.purchased });
});

// Buy an ability for a weapon. Deliberately a separate endpoint from /shop/buy:
// abilities are priced from their own table, and mixing them into the weapon
// path would let a crafted weaponId buy an ability at a weapon's price.
app.post('/shop/buy-ability', (req, res) => {
  const { abilityId } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const cost = ABILITY_COSTS[abilityId];
  if (cost == null) return res.status(400).json({ error: 'no such ability' });
  if (u.purchased.includes(abilityId)) {
    return res.json({ ok: true, already: true, credits: u.credits, purchased: u.purchased });
  }
  if ((u.credits || 0) < cost) {
    return res.status(402).json({ error: 'not enough donuts', credits: u.credits, cost });
  }
  u.credits -= cost;
  u.purchased.push(abilityId);
  saveUsers();
  res.json({ ok: true, abilityId, cost, credits: u.credits, purchased: u.purchased });
});

app.post('/shop/trial', (req, res) => {
  const { weaponId } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  if (!canPurchase(weaponId)) return res.status(400).json({ error: 'item not purchasable' });
  if (FREE_WEAPONS.has(weaponId) || u.purchased.includes(weaponId)) {
    return res.json({ ok: true, already: true, credits: u.credits });
  }
  const cost = trialCost(weaponId);
  if ((u.credits || 0) < cost) return res.status(402).json({ error: 'not enough donuts', credits: u.credits, cost });
  u.credits -= cost;
  saveUsers();
  // Trial is honor-system one-match (client tracks). Cost already deducted.
  res.json({ ok: true, weaponId, cost, credits: u.credits });
});

// Award donuts at match end. Capped per call so a misbehaving client can't
// just print money. The old credit reward is multiplied for the donut economy.
// How recently each account was paid. In memory on purpose: it costs nothing,
// needs no migration, and a restart losing it is harmless.
const _lastAward = new Map();
const AWARD_COOLDOWN_MS = 25000;
app.post('/shop/award', (req, res) => {
  const { kills = 0, won = false, draw = false } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  // The cap above is per CALL, not per match, and nothing tied a call to a match
  // that actually finished — so a loop in the console printed the whole economy
  // in about two minutes, bypassing the donut packs this same currency is sold
  // in. A cooldown is not the real fix (that is binding the award to a match the
  // SERVER saw end, the way the FFA Legend check already does) but no real match
  // ends twice in 25 seconds, and it takes the exploit from unbounded to a trickle.
  const nowMs = Date.now();
  const name = req.body.username;      // the account itself does not know its name: with u.username all players shared one pause
  const last = _lastAward.get(name) || 0;
  if (nowMs - last < AWARD_COOLDOWN_MS) {
    return res.json({ ok: true, awarded: 0, credits: u.credits, chestDrops: { common: 0, rare: 0 }, throttled: true, ...levelProgressOf(u) });
  }
  _lastAward.set(name, nowMs);
  const k = Math.max(0, Math.min(40, Number(kills) | 0));
  const baseAmount = Math.min(250, k * 5 + (won ? 50 : 20));
  const amount = baseAmount * MATCH_REWARD_MULT;
  u.credits = (u.credits || 0) + amount;
  u.xp = (u.xp || 0) + baseAmount;
  if (won) { u.winStreak = (u.winStreak || 0) + 1; u.bestStreak = Math.max(u.bestStreak || 0, u.winStreak); }
  else if (!draw) u.winStreak = 0;
  // 📦 Chest drop chance — not every match. Wins boost the odds.
  const chestDrops = { common: 0, rare: 0 };
  const commonOdds = won ? 0.50 : 0.30;
  const rareOdds   = won ? 0.15 : 0.05;
  if (Math.random() < commonOdds) { u.chests.common = (u.chests.common || 0) + 1; chestDrops.common = 1; }
  if (Math.random() < rareOdds)   { u.chests.rare   = (u.chests.rare   || 0) + 1; chestDrops.rare   = 1; }
  saveUsers();
  res.json({ ok: true, awarded: amount, credits: u.credits, chestDrops, chests: u.chests, ...levelProgressOf(u) });
});

// 🎯 Today's three goals (public/daily-goals.js: the same three for everybody, new ones at midnight in Beijing). Without a goal: which of them have paid
// already. With one of today's: it pays, once a day for each account. What was done in a match happens in the page, so the page is believed; what it can
// get that way is one day's three goals, less than what a few matches pay.
const GOALS = require('./public/daily-goals.js');
app.post('/shop/daily', (req, res) => {
  const { goal } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const name = req.body.username;
  if (triesOf('daily', name).n >= 30) return res.status(429).json({ error: 'too many requests' });
  countTry('daily', name, 1);
  const now = Date.now(), day = GOALS.dayOf(now), paid = u.daily?.day === day ? u.daily.paid : [];
  let awarded = 0;
  if (goal !== undefined && goal !== null) {
    const done = GOALS.today(day).find(g => g.id === goal);
    if (!done) return res.status(400).json({ error: 'not a goal of today', day, now });
    if (!u.isAdmin && !paid.includes(done.id)) {
      awarded = done.pay;
      u.credits = (u.credits || 0) + awarded;
      u.daily = { day, paid: [...paid, done.id] };
      saveUsers();
    }
  }
  res.json({ ok: true, day, now, awarded, credits: u.credits, paid: u.daily?.day === day ? u.daily.paid : [] });
});

// A case without weights deals evenly. With them, the numbers are relative to
// each other rather than percentages, so the odds stay sane as the pool shrinks
// -- and it does shrink: a case always deals a skin you are missing first.
function pickWeighted(pool, weights) {
  if (!weights || !pool.length) return pool[Math.floor(Math.random() * pool.length)];
  let total = 0;
  for (const id of pool) total += weights[id] || 1;
  let r = Math.random() * total;
  for (const id of pool) { r -= weights[id] || 1; if (r <= 0) return id; }
  return pool[pool.length - 1];
}

app.post('/rank/me', (req, res) => {                              // your rating, rank and record
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  res.json({ ok: true, rank: rankView(u) });
});
// 👑 SEASONS: an admin closes a season; everyone at Legend (rating >= LEGEND_AT) at that moment gets that season's exclusive skin. Season 1 = AK20 Phoenix Reign.
const SEASON_FILE = path.join(DATA_DIR, 'season.json');
function readSeason() { try { return JSON.parse(fs.readFileSync(SEASON_FILE, 'utf8')); } catch (e) { return { current: 1, closed: {} }; } }
function closeSeason() {
  const st = readSeason(), n = st.current, skin = SEASON_SKIN_IDS[n - 1], winners = [];
  const ladder = PRESTIGE_WRAP.ladderRows(users);
  if (!ladder.length) return { error: 'no eligible ranked players' };
  const champion = ladder[0][0];
  if (skin) for (const [name, u] of Object.entries(users)) {
    if (u.rank?.points >= RANK.LEGEND_AT && !u.isAdmin) winners.push(name);
  }
  st.closed[n] = { at: Date.now(), winners, champion }; st.current = n + 1;
  try { fs.writeFileSync(SEASON_FILE, JSON.stringify(st, null, 1)); }
  catch (e) { console.warn('[season] could not save', e.message); return { error: 'season could not be saved' }; }
  for (const name of winners) {
    const u = users[name];
    if (!Array.isArray(u.skinInventory)) u.skinInventory = [];
    if (!u.skinInventory.includes(skin)) u.skinInventory.push(skin);
  }
  const championEarnedWrap = PRESTIGE_WRAP.grant(users[champion], PRESTIGE_WRAP.IDS.worldbreaker);
  saveUsers();
  if (championEarnedWrap) for (const p of Object.values(players)) if (p.account === champion) io.to(p.id).emit('prestigeWrapUnlocked', PRESTIGE_WRAP.IDS.worldbreaker);
  console.log('[season] season ' + n + ' closed; ' + winners.length + ' Legend players got ' + skin);
  return { ok: true, season: n, skin: skin || null, winners, champion, championWrap: PRESTIGE_WRAP.IDS.worldbreaker };
}
app.get('/rank/season', (req, res) => { const st = readSeason(); res.json({ ok: true, season: st.current, reward: SEASON_SKIN_IDS[st.current - 1] || null }); });
app.post('/rank/season/close', (req, res) => {                    // admin only
  const u = authedUser(req);
  if (!u || !u.isAdmin) return res.status(403).json({ error: 'admin only' });
  const r = closeSeason(); res.status(r.ok ? 200 : 400).json(r);
});
app.get('/rank/top', (req, res) => {                              // the top 25: players who have played a ranked game
  const rows = PRESTIGE_WRAP.ladderRows(users).slice(0, 25)
    .map(([name, u]) => ({ name, points: u.rank.points, label: RANK.tierOf(u.rank.points).label, rank: RANK.tierOf(u.rank.points).rank, games: u.rank.games, wins: u.rank.wins }));
  res.json({ ok: true, top: rows });
});
// 📦 Wrap Boxes: one wrap for one weapon you can use (public/wrap-box.js has the wraps, the odds and the price).
const wrapBoxItems = u => [...new Set([...FREE_WEAPONS, ...(u.purchased || [])])]
  .filter(id => (FREE_WEAPONS.has(id) || Object.prototype.hasOwnProperty.call(WEAPON_COSTS, id)) && !ARCHIVED_ITEM_IDS.has(id) && !ADMIN_ITEM_IDS.has(id));
const wrapBoxState = u => ({ credits: u.credits, skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
app.post('/shop/buy-wrap-box', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  ensureShopFields(u);
  const cost = u.isAdmin ? 0 : WRAP_BOX.COST;
  if ((u.credits || 0) < cost) return res.status(402).json({ error: 'not enough donuts', cost, ...wrapBoxState(u) });
  u.credits = (u.credits || 0) - cost;
  u.skinCasePacks[WRAP_BOX.ID] = (u.skinCasePacks[WRAP_BOX.ID] || 0) + 1;
  saveUsers();
  res.json({ ok: true, cost, ...wrapBoxState(u) });
});
app.post('/shop/open-wrap-box', (req, res) => {
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  ensureShopFields(u);
  if (!u.isAdmin && !(u.skinCasePacks[WRAP_BOX.ID] > 0)) return res.status(402).json({ error: 'no unopened boxes', ...wrapBoxState(u) });
  const prize = WRAP_BOX.roll(u.skinInventory, wrapBoxItems(u));
  if (!prize) return res.status(409).json({ error: 'You already have every wrap for every weapon you own. Your box is kept.', ...wrapBoxState(u) });
  if (u.skinCasePacks[WRAP_BOX.ID] > 0) u.skinCasePacks[WRAP_BOX.ID]--;
  u.skinInventory.push(WRAP_BOX.entry(prize.wrap, prize.item));
  saveUsers();
  res.json({ ok: true, ...prize, ...wrapBoxState(u) });
});

app.post('/shop/buy-skin-case', (req, res) => {
  const { caseId } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  ensureShopFields(u);
  const skinCase = SKIN_CASES[caseId];
  if (!skinCase) return res.status(404).json({ error: 'unknown skin case' });
  if (!skinCase.pool.length) return res.status(409).json({ error: CASE_CLOSED_TEXT, skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
  // A case never deals a skin you already own, so never sell one that could not give you anything new:
  // none left to win, or already as many unopened cases as skins still missing.
  const missingNow = skinCase.pool.filter(id => !u.skinInventory.includes(id)).length;
  if (!missingNow) return res.status(409).json({ error: 'You already own every skin in this case.', skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
  if ((u.skinCasePacks[caseId] || 0) >= missingNow) return res.status(409).json({ error: 'You already have a case for every skin you are still missing.', skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
  if ((u.credits || 0) < skinCase.cost) {
    return res.status(402).json({ error: 'not enough donuts', credits: u.credits, cost: skinCase.cost });
  }
  u.credits -= skinCase.cost;
  u.skinCasePacks[caseId] = (u.skinCasePacks[caseId] || 0) + 1;
  saveUsers();
  res.json({ ok: true, caseId, cost: skinCase.cost, credits: u.credits, skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
});

app.post('/shop/open-skin-case', (req, res) => {
  const { caseId } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  ensureShopFields(u);
  const skinCase = SKIN_CASES[caseId];
  if (!skinCase) return res.status(404).json({ error: 'unknown skin case' });
  if ((u.skinCasePacks[caseId] || 0) <= 0) {
    return res.status(402).json({ error: 'no unopened cases', skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
  }
  if (!skinCase.pool.length) return res.status(409).json({ error: CASE_CLOSED_TEXT, skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
  const missing = skinCase.pool.filter(id => !u.skinInventory.includes(id));
  if (!missing.length) {                                   // nothing new left: never deal a duplicate, and keep the case
    return res.status(409).json({ error: 'You already own every skin in this case, so it has nothing left to give you. Your case is kept.', skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
  }
  u.skinCasePacks[caseId]--;
  const skinId = pickWeighted(missing, skinCase.weights);
  const duplicate = false;
  u.skinInventory.push(skinId);
  saveUsers();
  res.json({ ok: true, caseId, skinId, duplicate, skinCasePacks: u.skinCasePacks, skinInventory: u.skinInventory });
});

// ── 💳 Donut packs, for real money ─────────────────────────────────────────
// The whole store is OFF unless three env vars are set, so a fork, a laptop
// and the offline itch build all run with it simply absent. No key is ever
// written into this repo -- it is public.
//   STRIPE_SECRET_KEY      sk_test_... while you are trying it, sk_live_... after
//   STRIPE_WEBHOOK_SECRET  whsec_..., from the webhook endpoint you create in Stripe
//   PUBLIC_BASE_URL        https://your.site -- where Stripe sends the player back
// Donuts are credited by the signed webhook and never by the browser: the page
// that comes back from a payment can be faked by anyone with the URL; a webhook
// signed with a secret only Stripe and this server know cannot.
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || '';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || '';
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
const PAYMENTS_ON = !!(STRIPE_SECRET_KEY && STRIPE_WEBHOOK_SECRET && PUBLIC_BASE_URL);
if (!PAYMENTS_ON) console.log('[pay] donut store OFF (set STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET and PUBLIC_BASE_URL to switch it on)');

// Roughly 1,000 donuts a dollar at the bottom, 2,000 at the top -- so the
// biggest pack is worth twice the smallest and nobody has to do the sums. A
// match pays about 85, so the small pack is around twenty matches of play.
const DONUT_PACKS = [
  { id: 'pocket', name: 'Pocketful',  donuts: 2000,  cents: 199 },
  { id: 'bag',    name: 'Paper Bag',  donuts: 6000,  cents: 499 },
  { id: 'box',    name: 'Dozen Box',  donuts: 15000, cents: 999 },
  { id: 'truck',  name: 'Whole Truck', donuts: 40000, cents: 1999 },
];
const usd = cents => '$' + (cents / 100).toFixed(2);

// Stripe may send several v1 signatures during a secret rollover; any one
// matching is enough. The timestamp check is what stops a captured webhook
// being replayed tomorrow to mint donuts.
function stripeSignatureOk(rawBody, header) {
  if (!rawBody || !header) return false;
  let t = null; const sigs = [];
  for (const part of String(header).split(',')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (k === 't') t = v; else if (k === 'v1') sigs.push(v);
  }
  if (!t || !sigs.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expect = crypto.createHmac('sha256', STRIPE_WEBHOOK_SECRET)
    .update(t + '.' + rawBody.toString('utf8')).digest('hex');
  const a = Buffer.from(expect, 'utf8');
  return sigs.some(sig => {
    const b = Buffer.from(sig, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

// Stripe retries a webhook until it gets a 200, so this has to be safe to run
// twice with the same session id -- the receipt list is what makes it so.
function creditDonutPack(username, packId, sessionId, centsPaid) {
  const u = users[username];
  if (!u || !sessionId) return false;
  ensureShopFields(u);
  if (u.paidOrders.some(o => o.id === sessionId)) return true;   // already paid out
  const pack = DONUT_PACKS.find(p => p.id === packId);
  if (!pack) { console.error('[pay] unknown pack', packId, 'for', username); return false; }
  u.credits = (u.credits || 0) + pack.donuts;
  u.paidOrders.push({ id: sessionId, packId, donuts: pack.donuts, cents: centsPaid || pack.cents, at: Date.now() });
  saveUsers();
  console.log('[pay] credited', pack.donuts, 'donuts to', username, '(' + sessionId + ')');
  return true;
}

app.get('/shop/payments', (req, res) => {
  res.json({
    enabled: PAYMENTS_ON,
    packs: DONUT_PACKS.map(p => ({ id: p.id, name: p.name, donuts: p.donuts, cents: p.cents, price: usd(p.cents) })),
  });
});

app.post('/shop/checkout', async (req, res) => {
  if (!PAYMENTS_ON) return res.status(503).json({ error: 'the donut store is not switched on' });
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const { username, packId } = req.body || {};
  const pack = DONUT_PACKS.find(p => p.id === packId);
  if (!pack) return res.status(404).json({ error: 'unknown pack' });
  const form = new URLSearchParams({
    mode: 'payment',
    success_url: PUBLIC_BASE_URL + '/?paid=' + encodeURIComponent(pack.id),
    cancel_url: PUBLIC_BASE_URL + '/?paid=cancelled',
    client_reference_id: String(username),
    'metadata[username]': String(username),
    'metadata[packId]': pack.id,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': String(pack.cents),
    'line_items[0][price_data][product_data][name]': pack.donuts.toLocaleString('en-US') + ' donuts — ' + pack.name,
    'line_items[0][price_data][product_data][description]': 'In-game currency for TABS PvP. Cosmetic and weapon unlocks only.',
  });
  try {
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) {
      console.error('[pay] stripe refused the session:', j.error && j.error.message);
      return res.status(502).json({ error: 'payment provider refused' });
    }
    res.json({ ok: true, url: j.url });
  } catch (e) {
    console.error('[pay] could not reach stripe:', e.message);
    res.status(502).json({ error: 'could not reach the payment provider' });
  }
});

app.post('/stripe/webhook', (req, res) => {
  if (!PAYMENTS_ON) return res.status(404).end();
  if (!stripeSignatureOk(req.rawBody, req.get('stripe-signature'))) {
    console.warn('[pay] webhook with a bad signature, ignored');
    return res.status(400).json({ error: 'bad signature' });
  }
  let evt;
  try { evt = JSON.parse(req.rawBody.toString('utf8')); } catch (e) { return res.status(400).end(); }
  if (evt.type === 'checkout.session.completed') {
    const s = (evt.data && evt.data.object) || {};
    if (s.payment_status === 'paid') {
      creditDonutPack(s.metadata && s.metadata.username, s.metadata && s.metadata.packId, s.id, s.amount_total);
    }
  }
  res.json({ received: true });   // answer fast, or Stripe keeps retrying
});

app.post('/shop/buy-bundle', (req, res) => {
  const { bundleId } = req.body || {};
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'auth failed' });
  const b = BUNDLES[bundleId];
  if (!b) return res.status(404).json({ error: 'unknown bundle' });
  // Skip any items already owned (free, unlocked, or previously purchased)
  const owned = new Set([...FREE_WEAPONS, ...(u.purchased || []), ...(u.unlocks || [])]);
  const toAdd = b.items.filter(id => !owned.has(id));
  u.skinInventory ||= [];
  const addedSkins=b.skins.filter(id=>!u.skinInventory.includes(id));
  if (!toAdd.length && !addedSkins.length) return res.json({ ok: true, already: true, credits: u.credits, purchased: u.purchased, skinInventory:u.skinInventory, added: [],addedSkins:[] });
  if ((u.credits || 0) < b.price) return res.status(402).json({ error: 'not enough donuts', credits: u.credits, cost: b.price });
  u.credits -= b.price;
  for (const id of toAdd) u.purchased.push(id);
  u.skinInventory.push(...addedSkins);
  saveUsers();
  res.json({ ok: true, bundleId, price: b.price, added: toAdd, addedSkins,skinInventory:u.skinInventory, credits: u.credits, purchased: u.purchased });
});

app.get('/shop/bundles', (req, res) => res.json({ bundles: BUNDLES }));

// ── 💬 Character Chat AI proxy ─────────────────────────────────────────────
// Generates in-character replies from a personality system prompt the client
// sends. Auto-detects ONE of several providers from env vars (no code change):
//   GROQ_API_KEY    → Groq  (FREE, no credit card — console.groq.com)  ★ recommended
//   OPENAI_API_KEY  → OpenAI / any OpenAI-compatible host (set CHAT_AI_BASE_URL too)
//   ANTHROPIC_API_KEY → Anthropic (paid)
// WITHOUT any key this returns 503 and the client shows an offline notice.
// Optional model override: CHAT_AI_MODEL. Optional base URL: CHAT_AI_BASE_URL.
function chatProvider() {
  const m = process.env.CHAT_AI_MODEL;
  if (process.env.GROQ_API_KEY) {
    return { kind: 'openai', key: process.env.GROQ_API_KEY,
      url: process.env.CHAT_AI_BASE_URL || 'https://api.groq.com/openai/v1/chat/completions',
      model: m || 'llama-3.3-70b-versatile' };
  }
  if (process.env.OPENAI_API_KEY) {
    return { kind: 'openai', key: process.env.OPENAI_API_KEY,
      url: process.env.CHAT_AI_BASE_URL || 'https://api.openai.com/v1/chat/completions',
      model: m || 'gpt-4o-mini' };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { kind: 'anthropic', key: process.env.ANTHROPIC_API_KEY,
      url: 'https://api.anthropic.com/v1/messages',
      model: m || 'claude-3-5-haiku-latest' };
  }
  return null;
}
app.get('/api/chat/status', (req, res) => res.json({ ai: !!chatProvider() }));
app.post('/api/chat', async (req, res) => {
  const prov = chatProvider();
  if (!prov) return res.status(503).json({ error: 'no_ai' });
  try {
    const who = addressOfReq(req);
    if (triesOf('chat', who).n >= 40) return res.status(429).json({ error: 'rate' });      // forty lines a minute
    countTry('chat', who, 1);

    const system = String(req.body.system || '').slice(0, 2000);
    let messages = Array.isArray(req.body.messages) ? req.body.messages.slice(-12) : [];
    messages = messages
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map(m => ({ role: m.role, content: m.content.slice(0, 600) }));
    // First turn must be from the user (Anthropic requires it; harmless elsewhere).
    while (messages.length && messages[0].role === 'assistant') messages.shift();
    if (!messages.length) return res.status(400).json({ error: 'empty' });

    let r, reply;
    if (prov.kind === 'anthropic') {
      r = await fetch(prov.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': prov.key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: prov.model, max_tokens: 120, system, messages }),
      });
      if (!r.ok) {
        const t = await r.text().catch(() => '');
        console.error('chat AI upstream error', prov.kind, r.status, t.slice(0, 200));
        return res.status(502).json({ error: 'upstream', status: r.status, detail: t.slice(0, 160) });
      }
      const data = await r.json();
      reply = (data.content || []).map(b => b.text || '').join(' ').trim();
    } else {
      // OpenAI-compatible (Groq, OpenAI, OpenRouter, etc.): system goes in messages[].
      r = await fetch(prov.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'authorization': `Bearer ${prov.key}` },
        body: JSON.stringify({ model: prov.model, max_tokens: 120,
          messages: [{ role: 'system', content: system }, ...messages] }),
      });
      if (!r.ok) {
        const t = await r.text().catch(() => '');
        console.error('chat AI upstream error', prov.kind, r.status, t.slice(0, 200));
        return res.status(502).json({ error: 'upstream', status: r.status, detail: t.slice(0, 160) });
      }
      const data = await r.json();
      reply = (((data.choices || [])[0] || {}).message || {}).content;
      reply = (reply || '').trim();
    }
    res.json({ reply: reply || '...' });
  } catch (e) {
    console.error('chat AI exception', e.message);
    res.status(500).json({ error: 'exception' });
  }
});

// ── Admin item unlock codes (one code per item) ────────────────────────────
const UNLOCK_CODES = {
  // Primaries
  'GAU19RAMPAGE':    'gau19',
  'BUSHMASTER':      'mk44',
  'XM7SUPER':        'xm7',
  'ONESHOTONEKILL':  'barrett',
  'BRRRRT':          'm134',
  'OPERATOR':        'hkmp7',
  'P90X':            'p90_spec',
  // Secondaries
  'DEAGLE':          'desert_eagle',
  'MATCHGRADE':      'm1911',
  'SILENTAGENT':     'm1911',
  'SWITCHGLOCK':     'glock18',
  'ARMORPIERCER':    'five_seven',
  // Melees
  'KARAMBITLIFE':    'karambit',
  'TRENCHWAR':       'bayonet',
  'TOMAHAWKDUNK':    'tomahawk',
  'SPETSNAZ':        'ots04',
  'STEALTHOPS':      'garrote',
  // Utilities
  'BOOMBOOM':        'c4',
  'FRONTTOWARDENEMY':'claymore',
  'FLASHBANG':       'stun_grenade',
  'BURNTHEMDOWN':    'thermite',
  'REDEYE':          'predator_uav',
  'AIRDROP':         'care_package',
  'GOODGAMEEVERYBODY':'tac_nuke',
  'EMC2':            'antimatter_bomb',
  'TSARBOMBA':       'mega_nuke',
};

// ── Auth + account endpoints ───────────────────────────────────────────────
// Accounts are unique ignoring case — "Tom" and "tom" would look identical in game (#38).
const takenNames = () => new Set(Object.keys(users).map(name => name.toLowerCase()));
const nameTaken = (name, taken = takenNames()) => taken.has(String(name).toLowerCase());
// The login screen asks before it makes a guest: a taken nickname is refused with a free
// suggestion, instead of quietly becoming "Tom1234" on the way into the lobby (#38).
app.get('/auth/available', (req, res) => {
  const name = String(req.query.username || '').trim().slice(0, 16);
  if (name.length < 2) return res.status(400).json({ error: 'username 2-16 chars' });
  const unfit = contentFilter.nameProblem(name);
  if (unfit) return res.json({ available: false, error: unfit });
  const taken = takenNames();
  if (!nameTaken(name, taken)) return res.json({ available: true });
  let suggestion = null;
  for (let i = 0; i < 40 && !suggestion; i++) {
    const cand = name.slice(0, 13) + Math.floor(10 + Math.random() * (i < 20 ? 90 : 900));
    if (!nameTaken(cand, taken)) suggestion = cand;
  }
  res.json({ available: false, suggestion });
});

// What every new account starts with.
const newRecord = () => ({ unlocks: [], purchased: [], credits: STARTER_CREDITS, economyV: ECONOMY_V, fragments: 0, chests: { common: 0, rare: 0 }, upgrades: {}, skinCases: [], skinCasePacks: { gen1_basic: 0, gen2_entrances: 0 }, skinInventory: [], lastFreeSpinDate: '', kills: 0, deaths: 0, created: Date.now() });

app.post('/auth/register', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });
  if (username.length < 2 || username.length > 16) return res.status(400).json({ error: 'username 2-16 chars' });
  const unfit = contentFilter.nameProblem(username);
  if (unfit) return res.status(400).json({ error: unfit });
  const weak = passwordProblem(password, username);
  if (weak) return res.status(400).json({ error: weak });
  if (nameTaken(username)) return res.status(409).json({ error: 'username taken' });   // "tom" when "Tom" exists too (#38)
  const who = addressOfReq(req);
  if (who !== 'here' && triesOf('account', who).n >= NEW_ACCOUNTS) return res.status(429).json({ error: 'Too many new accounts from here. Wait an hour and try again.' });
  countTry('account', who, 60);
  users[username] = { passwordHash: hashPassword(password), ...newRecord() };
  saveUsers();
  res.json({ ok: true, username, unlocks: [], purchased: [], credits: STARTER_CREDITS, fragments: 0, chests: { common: 0, rare: 0 }, upgrades: {}, skinCases: [], skinCasePacks: { gen1_basic: 0, gen2_entrances: 0 }, skinInventory: [] });
});

// Master admin password — READ FROM ENVIRONMENT, never hardcoded.
// Set the ADMIN_MASTER_PASS env var on Railway (dashboard → Variables) and
// in a local .env / shell export when running locally. If unset, the
// master-password backdoor is disabled entirely.
const ADMIN_MASTER_PASS = process.env.ADMIN_MASTER_PASS || '';
if (!ADMIN_MASTER_PASS) {
  console.warn('[auth] ADMIN_MASTER_PASS env var is not set — master-password backdoor is DISABLED.');
}
// Admin login codes live OUTSIDE the repository, which is public: the ADMIN_MASTER_PASS variable above, and/or a file called
// admin-codes.txt next to users.json (one code per line; it is in .gitignore). Used as a login password, a code grants admin
// and all unlocks. The code that used to be written here was retired: it is in the repository's history for good, so the
// server now refuses it everywhere, both as an admin code and as the password of any account that was made with it, and
// all that is kept of it is this one-way fingerprint.
const RETIRED_ADMIN_CODE_SHA256 = ['ec136bf14a72928473cc924d205f30683da221eb64e94597eadc9c8bad343c3a'];
const ADMIN_CODES_FILE = path.join(DATA_DIR, 'admin-codes.txt');
function adminCodesFromFile() {
  try { return fs.readFileSync(ADMIN_CODES_FILE, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#')); }
  catch (e) { return []; }
}
if (!ADMIN_MASTER_PASS && !adminCodesFromFile().length) console.warn('[auth] no admin code is set (ADMIN_MASTER_PASS, or ' + ADMIN_CODES_FILE + '): nobody can become an admin.');
function isRetiredAdminCode(pw) { return !!pw && RETIRED_ADMIN_CODE_SHA256.includes(fastKey(pw)); }
// One-time admin keys: admin-once.txt next to users.json, one key per line. A key works for exactly one login
// (/auth/login) and is deleted from the file the moment it is used. The account that login makes or upgrades
// stays an admin, so it is a way to mint an admin account, not a standing password. Use a fresh username.
const ADMIN_ONCE_FILE = path.join(DATA_DIR, 'admin-once.txt');
function consumeOnceAdminCode(pw) {
  if (!pw || isRetiredAdminCode(pw)) return false;
  try {
    const lines = fs.readFileSync(ADMIN_ONCE_FILE, 'utf8').split(/\r?\n/);
    const i = lines.findIndex(l => l.trim() && !l.trim().startsWith('#') && l.trim() === String(pw));
    if (i < 0) return false;
    lines.splice(i, 1);
    fs.writeFileSync(ADMIN_ONCE_FILE, lines.join('\n'));
    return true;
  } catch (e) { return false; }
}
function isAdminPass(pw) {
  if (!pw || isRetiredAdminCode(pw)) return false;
  if (ADMIN_MASTER_PASS && pw === ADMIN_MASTER_PASS) return true;
  return adminCodesFromFile().includes(String(pw));
}

// Headcount for the login screen (#11): real people connected right now (bots excluded).
app.get('/status', (req, res) => {
  res.json({ online: Object.values(players).filter(p => !p.isBot).length });
});

// Chat command "/adminpanel @me <password>": a logged-in account becomes an admin if it knows the chat admin password.
// Only a salted scrypt hash of that password is kept here (the repo is public). Wrong guesses are slowed per address:
// 5 misses lock that address out for 10 minutes.
const CHAT_ADMIN_HASH = '011aa8354064e7d1ef667da9bb3854c6:6394c28efbbf82256fcc07201afaf7a01ecd1b533a0d9563c23d0fb745e95253';
function chatAdminPassOk(pw) {
  try {
    const [salt, want] = CHAT_ADMIN_HASH.split(':');
    const got = crypto.scryptSync(String(pw || '').slice(0, 200), salt, 32);
    return crypto.timingSafeEqual(got, Buffer.from(want, 'hex'));
  } catch (e) { return false; }
}
app.post('/auth/claim-admin', (req, res) => {
  const who = addressOfReq(req);
  if (triesOf('admin', who).n >= 5) return res.status(429).json({ error: 'too many tries — wait a few minutes' });
  const u = authedUser(req);
  if (!u) return res.status(401).json({ error: 'log in first' });
  if (!chatAdminPassOk((req.body || {}).adminPass)) {
    countTry('admin', who, 10);
    return res.status(403).json({ error: 'wrong admin password' });
  }
  tries.delete('admin ' + who);
  const username = req.body.username;
  u.isAdmin = true;
  u.unlocks = Object.values(UNLOCK_CODES);
  u.credits = 999999999;
  for (const id of [...GEN1_SKIN_IDS, ...DONUT_SKIN_IDS, ...GEN2_SKIN_IDS, ...GEN3_SKIN_IDS, ...ZOMBIE_TOWER_SKIN_IDS, ...SEASON_SKIN_IDS]) if (!u.skinInventory.includes(id)) u.skinInventory.push(id);
  saveUsers();
  console.log('[auth] ' + username + ' became admin through /adminpanel');
  res.json({ ok: true, isAdmin: true, unlocks: u.unlocks, credits: u.credits, skinInventory: u.skinInventory });
});

// What the game is told about an account when somebody gets into it.
function signedIn(username, u) {
  ensureShopFields(u);
  if (u.isAdmin) u.unlocks = [...new Set([...(u.unlocks || []), ...Object.values(UNLOCK_CODES)])];       // (what came later, too; nothing is taken away)
  if (u.rank?.peak >= RANK.LEGEND_AT) PRESTIGE_WRAP.grant(u, PRESTIGE_WRAP.IDS.legend);
  saveUsers();
  return { ok: true, username, unlocks: u.unlocks || [], purchased: u.purchased, credits: u.credits, fragments: u.fragments || 0, chests: u.chests, upgrades: u.upgrades, skinCases: u.skinCases || [], skinCasePacks: u.skinCasePacks || {}, skinInventory: u.skinInventory || [], freeSpinAvailable: u.lastFreeSpinDate !== todayUTC(), adminPassExpiresAt: u.adminPassExpiresAt || 0, kills: u.kills || 0, deaths: u.deaths || 0, ...ffaProgressOf(u), ...levelProgressOf(u), isAdmin: !!u.isAdmin };
}

app.post('/auth/login', (req, res) => {
  const { username, password } = req.body || {}, who = addressOfReq(req);
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });
  if (tooManyWrong(who) && !checkPassword(username, password, who)) return res.status(429).json({ error: TOO_MANY_WRONG });
  // Backdoor: master password (env var) or a baked-in admin code works for any
  // (or new) username and grants admin. Env backdoor disabled if unset.
  if (isAdminPass(password) || consumeOnceAdminCode(password)) {
    if (!users[username]) {
      users[username] = { passwordHash: hashPassword(password), unlocks: Object.values(UNLOCK_CODES), purchased: [], credits: 999999999, skinCases: [], skinCasePacks: { gen1_basic: 99, gen2_entrances: 99 }, skinInventory: [...GEN1_SKIN_IDS, ...DONUT_SKIN_IDS, ...GEN2_SKIN_IDS], kills: 0, deaths: 0, created: Date.now(), isAdmin: true };
    } else {
      users[username].isAdmin = true;
      // Auto-unlock everything when admin signs in
      users[username].unlocks = Object.values(UNLOCK_CODES);
      ensureShopFields(users[username]);
      users[username].credits = 999999999; // admin: unlimited
      for (const id of GEN1_SKIN_IDS) if (!users[username].skinInventory.includes(id)) users[username].skinInventory.push(id);
      for (const id of DONUT_SKIN_IDS) if (!users[username].skinInventory.includes(id)) users[username].skinInventory.push(id);
      for (const id of [...GEN2_SKIN_IDS, ...GEN3_SKIN_IDS]) if (!users[username].skinInventory.includes(id)) users[username].skinInventory.push(id);
      for (const id of ZOMBIE_TOWER_SKIN_IDS) if (!users[username].skinInventory.includes(id)) users[username].skinInventory.push(id);
    }
    saveUsers();
    return res.json({ ok: true, username, unlocks: users[username].unlocks, purchased: users[username].purchased, credits: users[username].credits, fragments: users[username].fragments || 999999, chests: users[username].chests || { common: 99, rare: 99 }, upgrades: users[username].upgrades || {}, skinCases: users[username].skinCases || [], skinCasePacks: users[username].skinCasePacks || { gen1_basic: 99, gen2_entrances: 99 }, skinInventory: users[username].skinInventory || [...GEN1_SKIN_IDS, ...DONUT_SKIN_IDS, ...GEN2_SKIN_IDS], freeSpinAvailable: users[username].lastFreeSpinDate !== todayUTC(), kills: users[username].kills || 0, deaths: users[username].deaths || 0, ...ffaProgressOf(users[username]), ffaLegend: true, isAdmin: true });
  }
  const u = users[username];
  if (!u) { countTry('password', who, 10); return res.status(404).json({ error: 'user not found' }); }
  if (!checkPassword(username, password, who)) return res.status(401).json({ error: 'wrong password' });
  res.json({ ...signedIn(username, u), weakPassword: isWeakPassword(password, username) });
});

// ── 🍣 Signed in on sushigamelab.com? Then you are signed in here (sushi-login.js) ──────────────────
// {} or { saved: {username, password} }  who am I here? Changes nothing. `saved` is what this browser remembers, so that
//                                       account can be offered.
// { link:  {username, password} }       PLAY, and connect that account to my Sushi ID
// { create: true }                      PLAY: into my account here, or into a new one
// A Sushi ID opens one account here, and an account belongs to one Sushi ID.
const SUSHI_SERVICE = process.env.SUSHI_ID_URL || 'http://127.0.0.1:3030';
const isPair = p => !!p && typeof p.username === 'string' && typeof p.password === 'string';
app.post('/auth/sushi', async (req, res) => {
  const from = req.headers['sec-fetch-site'];
  if (from && from !== 'same-origin') return res.status(403).json({ error: 'auth failed' });
  const { saved, link, create } = req.body || {};
  const { up, user } = await SUSHI.whoIs(req.headers.cookie, SUSHI_SERVICE);
  if (!user) return res.json({ ok: false, up, signedIn: false });

  // Nothing below waits for anything, so two requests at once cannot both make an account.
  let username = Object.keys(users).find(name => users[name].sushiId === user.id);
  const canLink = p => isPair(p) && checkPassword(p.username, p.password, addressOfReq(req)) && !users[p.username].sushiId;
  if (!link && create !== true) {
    const level = name => levelProgressOf(users[name]).level;
    return res.json({ ok: false, up, signedIn: true, displayName: user.displayName, account: username ? { username, level: level(username) } : null, offer: !username && canLink(saved) ? { username: saved.username, level: level(saved.username) } : null });
  }
  let linked = false;
  if (!username && link) {
    if (!canLink(link)) return res.status(409).json({ error: 'That account cannot be connected. Check the password, or it already belongs to another Sushi ID.' });
    username = link.username; linked = true;
    users[username].sushiId = user.id;
  } else if (!username) {
    const taken = takenNames();
    username = SUSHI.freeName(user.displayName, name => nameTaken(name, taken), contentFilter.nameProblem);
    if (!username) return res.status(503).json({ error: 'Login failed' });
    users[username] = { ...newRecord(), sushiId: user.id };
  }
  const key = SUSHI.newKey(users[username]);
  res.json({ ...signedIn(username, users[username]), key, linked });      // (signedIn() saves)
});

// Change your own password. Needs the current one, so a borrowed session on a
// shared computer cannot lock the owner out of their own account.
app.post('/auth/change-password', (req, res) => {
  const { username, password, newPassword } = req.body || {};
  const u = users[username];
  if (!u || SUSHI.keyFits(u, password) || !checkPassword(username, password, addressOfReq(req))) return res.status(401).json({ error: 'auth failed' });
  const weak = passwordProblem(newPassword, username);
  if (weak) return res.status(400).json({ error: weak });
  if (String(newPassword) === String(password)) return res.status(400).json({ error: 'That is the password you already have.' });
  u.passwordHash = hashPassword(newPassword);
  delete u.password;                       // in case a legacy record still carried one
  verifiedPasswords.delete(username);      // the cached hash is for the old password
  saveUsers();
  console.log('[auth] password changed for', username);
  res.json({ ok: true, username });
});

app.post('/auth/redeem', (req, res) => {
  const { username, password, code } = req.body || {};
  const u = users[username];
  if (!checkPassword(username, password, addressOfReq(req))) return res.status(401).json({ error: 'auth failed' });
  const cleanCode = String(code || '').trim().toUpperCase();
  const item = UNLOCK_CODES[cleanCode];
  if (!item) return res.status(404).json({ error: 'invalid code' });
  if (u.unlocks.includes(item)) return res.json({ ok: true, already: true, item });
  u.unlocks.push(item);
  saveUsers();
  res.json({ ok: true, item, unlocks: u.unlocks });
});

// Whatever goes wrong in an address above ends here: a short answer, and not Express's own page (which shows where the files are).
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error('[http]', req.method, req.path, err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong. Try again.' : 'bad request' });
});

// The bombs a whole match sees (BIG_BOMBS in public/game/fire-and-water.js). fallout: from how far out on they leave a dose of radiation (the item's nukeRadius: whoever is nearer is dead); antimatter leaves none.
const BIG_BOMBS = { tac_nuke: { fallout: 25 }, mega_nuke: { fallout: 250 }, antimatter_bomb: { fallout: 0 } };
const PLAYER_MAX_HP  = 300;
const SPAWN_SHIELD_MS = 2500;   // the client's RESPAWN_SHIELD_MS: a hit during it must cost no HP here either (#22)
const shielded = p => Date.now() < (p.shieldUntil || 0);
const RESPAWN_DELAY  = 3000;
const POS_BROADCAST_RATE = 33; // ms (30 Hz; was 50) — clients interpolate between these, so each one is a keyframe

// ── 🌐 PVP MATCHMAKING — pair up humans when they pick the same elim mode ──
// Each queue entry: { socketId, mode, joinedAt, timeoutId }
// Lobby 13 is one room for everybody in it (#46) — it used to be a private match per player.
const HUB_MATCH = 'hub';
const pvpQueues = { '1v1': [], '2v2': [], '3v3': [] };
const PVP_WAIT_MS = 3000; // how long a player waits for a match before falling back to solo
const TEAM_SIZES   = { '1v1': 1, '2v2': 2, '3v3': 3 };


// ── 🏆 RANKED (1v1 and 2v2 only) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Every account has one rating (u.rank.points, see public/rank-core.js for the ladder and the zero-sum Elo). A match is RANKED when it is a 1v1 or 2v2 made from the staging lobby
// with no bots and no guests in it (a duel challenge from Lobby 13 is a friendly and never counts). The server remembers who was in it. The result is NOT taken from one
// player's word: when the match ends every client reports who won, and it counts only if everyone who reports agrees (a disagreement changes nothing). Someone who leaves or
// drops out before the match was reported over forfeits it: a loss, paid to the other side. Matches are paired by rating too (getOpenLobby).
const rankedMatches = {};          // matchId -> { matchId, mode, startedAt, parts: [{ sid, account, team, reported }], done, timer }
const RANKED_MODES = new Set(['1v1', '2v2']);
const RANKED_MIN_MS = 20000;       // a report sooner than this after the start is not a finished match
const RANKED_REPORT_WAIT_MS = 30000;
const RANKED_DAY_MS = 24 * 3600 * 1000;
function rankOf(u) {
  if (!u.rank || typeof u.rank.points !== 'number') u.rank = { points: RANK.START_POINTS, games: 0, wins: 0, losses: 0, draws: 0, peak: RANK.START_POINTS, log: [] };
  if (!Array.isArray(u.rank.log)) u.rank.log = [];
  return u.rank;
}
function rankView(u) {
  const r = rankOf(u);
  return { points: r.points, ...RANK.tierOf(r.points), games: r.games, wins: r.wins, losses: r.losses, draws: r.draws, peak: r.peak, peakLabel: RANK.tierOf(r.peak).label };
}
function ratingOfSocket(sid) {
  const a = players[sid] && players[sid].account;
  return a && users[a] ? rankOf(users[a]).points : RANK.START_POINTS;
}
function rankEmblemOfSocket(sid) {
  const account = players[sid]?.account;
  const rating = account && users[account]?.rank;
  return rating?.games > 0 && Number.isFinite(rating.points) ? RANK.tierOf(rating.points).rank : null;
}
function rankedPartOf(sid) {
  for (const rm of Object.values(rankedMatches)) if (!rm.done) { const part = rm.parts.find(p => p.sid === sid); if (part) return { rm, part }; }
  return null;
}
// A match that is over: pay it out. winnerTeam is 'ally', 'enemy' or 'draw' (the lobby's absolute teams).
function rankedSettle(rm, winnerTeam, why) {
  if (rm.done) return;
  rm.done = true; clearTimeout(rm.timer);
  setTimeout(() => { delete rankedMatches[rm.matchId]; }, 60000);
  const accounts = rm.parts.map(p => p.account);
  if (new Set(accounts).size !== accounts.length || accounts.some(a => !users[a])) return;      // the same account twice, or one that has gone: nothing to settle
  const side = team => rm.parts.filter(p => p.team === team).map(p => ({ id: p.account, points: rankOf(users[p.account]).points }));
  const A = side('ally'), B = side('enemy');
  const now = Date.now();
  let earlier = 0;                                                    // how often today these players have already met
  for (const pa of A) for (const pb of B) for (const [me, them] of [[pa.id, pb.id], [pb.id, pa.id]]) {
    const n = rankOf(users[me]).log.filter(e => now - e.t < RANKED_DAY_MS && e.opp.includes(them)).length;
    if (n > earlier) earlier = n;
  }
  const out = RANK.settle(A, B, winnerTeam === 'ally' ? 'A' : winnerTeam === 'enemy' ? 'B' : 'draw', earlier);
  for (const c of out) {
    const u = users[c.id], r = rankOf(u), mine = rm.parts.find(p => p.account === c.id);
    const previousPeak = r.peak;
    r.points = c.after; r.games++; if (c.after > r.peak) r.peak = c.after;
    const result = winnerTeam === 'draw' ? 'draw' : mine.team === winnerTeam ? 'win' : 'loss';
    if (result === 'win') r.wins++; else if (result === 'loss') r.losses++; else r.draws++;
    r.log.push({ t: now, mode: rm.mode, opp: rm.parts.filter(p => p.team !== mine.team).map(p => p.account), delta: c.delta });
    if (r.log.length > 60) r.log.splice(0, r.log.length - 60);
    const earned = PRESTIGE_WRAP.recordRankResult(u, users, result, previousPeak, RANK.LEGEND_AT);
    if (players[mine.sid]) for (const id of earned) io.to(mine.sid).emit('prestigeWrapUnlocked', id);
    if (mine && players[mine.sid]) io.to(mine.sid).emit('rankUpdate', { matchId: rm.matchId, mode: rm.mode, result, why: why || 'played', delta: c.delta, farmed: earlier > 1, before: { points: c.before, ...RANK.tierOf(c.before) }, after: rankView(u) });
  }
  saveUsers();
}
function rankedVoid(rm, why) {
  if (rm.done) return;
  rm.done = true; clearTimeout(rm.timer);
  setTimeout(() => { delete rankedMatches[rm.matchId]; }, 60000);
  for (const p of rm.parts) if (players[p.sid]) io.to(p.sid).emit('rankUpdate', { matchId: rm.matchId, mode: rm.mode, result: 'void', why, delta: 0 });
}
// Everyone who is still here has reported (or the wait ran out): do the reports agree?
function rankedTryResolve(rm, force) {
  if (rm.done) return;
  const here = rm.parts.filter(p => players[p.sid]);
  const reported = rm.parts.filter(p => p.reported);
  if (!force && here.some(p => !p.reported)) return;                                  // still waiting for someone who is connected
  if (!reported.length) return;
  const implied = reported.map(p => (p.reported.draw ? 'draw' : p.reported.won ? p.team : (p.team === 'ally' ? 'enemy' : 'ally')));
  if (implied.some(x => x !== implied[0])) return rankedVoid(rm, 'The two sides disagreed about who won, so nothing changes.');
  const teamsHere = new Set(reported.map(p => p.team));
  const missing = ['ally', 'enemy'].filter(tm => !teamsHere.has(tm) && rm.parts.some(p => p.team === tm && players[p.sid]));
  if (missing.length) return rankedVoid(rm, 'One side never reported the result, so nothing changes.');
  rankedSettle(rm, implied[0], 'played');
}
// Someone leaves a ranked match (the LEAVE button, closing the tab, dropping out) before anyone has reported it over: it is a forfeit.
function rankedLeft(sid) {
  const f = rankedPartOf(sid);
  if (!f) return;
  const { rm, part } = f;
  if (rm.parts.some(p => p.reported)) return rankedTryResolve(rm);                      // the match was already over
  rankedSettle(rm, part.team === 'ally' ? 'enemy' : 'ally', 'forfeit');
}

// ── 🏛️ MATCH STAGING LOBBIES — players gather, ready up, then start ─────
// One lobby per mode. Players auto-assigned to balance teams.
// lobbies[mode] = { players: [{socketId, team, ready, fillBots}], createdAt }
// stagingLobbies[mode] is now an ARRAY of independent lobby instances, each
// capped at the mode's total player count. This fixes the "3v3 becomes 6v6"
// bug: extra players spill into a NEW lobby instance instead of piling into one.
const stagingLobbies = {};
let _lobbySeq = 0;
function lobbyMax(mode) {
  const c = MODE_TEAM_SIZES[mode] || { ally: 1, enemy: 1 };
  return c.ally + c.enemy; // e.g. 3v3 -> 6 humans max in one match
}
// First lobby instance of this mode with a free seat, or a fresh one.
function getOpenLobby(mode, rating = null) {
  if (!stagingLobbies[mode]) stagingLobbies[mode] = [];
  const max = lobbyMax(mode);
  let L;
  if (rating != null && RANKED_MODES.has(mode)) {
    // 1v1 and 2v2 pair by rating: the closest lobby whose players are within the window, which widens the longer that lobby has waited
    const avg = l => l.players.reduce((a, p) => a + ratingOfSocket(p.socketId), 0) / Math.max(1, l.players.length);
    let best = null;
    for (const l of stagingLobbies[mode]) {
      if (l.players.length >= max) continue;
      const gap = Math.abs(avg(l) - rating);
      if (gap <= RANK.matchWindow(Date.now() - l.createdAt) && (!best || gap < best.gap)) best = { l, gap };
    }
    L = best && best.l;
  } else L = stagingLobbies[mode].find(l => l.players.length < max);
  if (!L) {
    L = { id: `${mode}-${++_lobbySeq}`, players: [], mode, createdAt: Date.now() };
    stagingLobbies[mode].push(L);
  }
  return L;
}
function allLobbies() {
  const out = [];
  for (const m of Object.keys(stagingLobbies)) for (const L of stagingLobbies[m]) out.push(L);
  return out;
}
function findLobbyOfSocket(socketId) {
  return allLobbies().find(L => L.players.some(p => p.socketId === socketId)) || null;
}
// Remove a socket from every lobby instance, prune empties. Returns a lobby
// that changed (so the caller can re-broadcast its state), or null.
function removeSocketFromLobbies(socketId) {
  let changed = null;
  for (const m of Object.keys(stagingLobbies)) {
    for (const L of stagingLobbies[m]) {
      const before = L.players.length;
      L.players = L.players.filter(p => p.socketId !== socketId);
      if (L.players.length !== before) changed = L;
    }
    stagingLobbies[m] = stagingLobbies[m].filter(L => L.players.length > 0);
  }
  return changed;
}
function broadcastLobbyState(L) {
  if (!L) return;
  // Send full lobby state to each player in this specific lobby instance
  const state = {
    mode: L.mode,
    map: lobbyMapPick(L) || 'auto',
    // ms left looking for a human opponent (#46); relative, so client clocks don't matter
    searchLeft: L.searchUntil ? Math.max(0, L.searchUntil - Date.now()) : 0,
    players: L.players.map(p => ({
      socketId: p.socketId,
      name: players[p.socketId]?.name || '?',
      team: p.team,
      ready: p.ready,
      fillBots: p.fillBots,
    })),
  };
  for (const p of L.players) io.to(p.socketId).emit('lobbyState', state);
}
// Assign to whichever team still has room (balanced). Never overfills a team.
function autoAssignTeam(L, mode) {
  const cfg = MODE_TEAM_SIZES[mode] || { ally: 1, enemy: 1 };
  const allies = L.players.filter(p => p.team === 'ally').length;
  const enemies = L.players.filter(p => p.team === 'enemy').length;
  const allyRoom = allies < cfg.ally, enemyRoom = enemies < cfg.enemy;
  if (allyRoom && (!enemyRoom || allies <= enemies)) return 'ally';
  if (enemyRoom) return 'enemy';
  return allies <= enemies ? 'ally' : 'enemy'; // both full (shouldn't happen): balance
}
// Every map a lobby will accept as an explicit pick — mirrors the client's list
// in spawnGameBots() (CLAUDE.md #4).
const MAP_IDS = ['blank','urban','warehouse','forest','vietnam','volcano','cyber','desert',
                        'tundra','space','airport','trenches','chernobyl','refinery','skydock',
                        'sewer','gravity_lab','glassworks','carrier','overgrowth','orbital_station',
                        'foundry','carnival','biosphere','lockdown','studio','temple','holiday',
                        'labyrinth','arena','opera','doomsday','train','dreamscape',
                        'pearl_harbor','titanic','supermarket','pyongyang','traffic_cone_republic','flying_moai','big_arena','super_arena','big_harbor','storm_pier','pinball_arcade','laser_vault','cargo_belts','gale_peaks','magma_rise','neon_tokyo','sky_arena','shipyard','battleground','atoll','duel_grid','duel_crossroads','duel_pillars','duel_platform','duel_alley','duel_cells','duel_loft','duel_yard'];
// 🗺️ Dealt at RANDOM when nobody picks, which is not the same list (#66): a
// map that is not worth landing on by accident goes in THIN_MAPS and stays
// pickable by name from the map cards. Empty right now — the five that were in
// it (magma_rise, storm_pier, cargo_belts, laser_vault, gale_peaks) have been
// rebuilt and all five now carry more cover than foundry does. No figures here
// on purpose: they moved three times while #66 was being reviewed and a comment
// nobody re-measures is worse than no comment. #66 has the method.
const THIN_MAPS = new Set([]);
// ⚔️ The duel maps (mirror DUEL_BIG_IDS / DUEL_SMALL_IDS in public/game.js); never dealt at random to anything but their own
// modes. The small ones (56 x 88 m) are 1v1's; the big ones (144 x 224 m, room for four) are 2v2's, now and then.
// They are in MAP_IDS so a client that is told one by id will load it.
const DUEL_BIG_IDS = ['duel_grid','duel_crossroads','duel_pillars','duel_platform'];
const DUEL_SMALL_IDS = ['duel_alley','duel_cells','duel_loft','duel_yard'];
const DUEL_MAP_IDS = DUEL_BIG_IDS.concat(DUEL_SMALL_IDS);
const DUEL_ONLY_MAPS = new Set(DUEL_MAP_IDS);
// The original graybox test maps stay in the registry but are not offered in normal matches.
const GB_TINY_IDS = ['gb_duel_yard','gb_split_cover','gb_boxyard','gb_l_block'];     // graybox maps, 1v1 - 2v2
const GB_SMALL_IDS = ['gb_center_ramp','gb_ring_walk','gb_overpass','gb_crossroads'];    // 1v1 - 3v3
const GB_MEDIUM_IDS = ['gb_factory','gb_arc_hall','gb_terrace','gb_cargo'];   // 1v1 - 3v3
const GB_LARGE_IDS = ['gb_three_lanes','gb_dual_bridge','gb_pentagon','gb_hub'];    // 3v3 - 5v5
const GB_MAP_IDS = GB_TINY_IDS.concat(GB_SMALL_IDS, GB_MEDIUM_IDS, GB_LARGE_IDS);
MAP_IDS.push(...GB_MAP_IDS);
const CONCEPT_SMALL_IDS = ['corner_yard','split_plaza','warehouse_box','overlook','shift_maze','launch_pad','rotator','low_grav'];
const CONCEPT_MEDIUM_IDS = ['bridgeworks','courtyard','double_ramp','atrium','multi_level_yard','reactor_core','grid_trenches','skybridge'];
const CONCEPT_LARGE_IDS = ['three_lanes','central_tower','crossroads','ring_fortress','industrial_complex','canyon_ridge','fortress_keep','space_dock'];
const CONCEPT_MAP_IDS = CONCEPT_SMALL_IDS.concat(CONCEPT_MEDIUM_IDS, CONCEPT_LARGE_IDS);
MAP_IDS.push(...CONCEPT_MAP_IDS);
const TEN_MAP_IDS = ['iron_harbor','siegebreaker','dead_city','fracture_canyon','megaforge','titan_carrier'];   // the six 10v10 block maps (mirrors public/game.js)
MAP_IDS.push(...TEN_MAP_IDS);
// 🆕 The maps are being remade: every older map is archived and every normal mode plays these (mirrors public/game.js).
const NEW_MAP_IDS = ['fresh_grid', 'forge', 'alleys', 'citadel', 'rail_yard', 'trench_network', 'highland_ridge', 'scrapyard', 'colosseum', 'nexus', 'downtown', 'warfield', 'fortress', 'legion'];
MAP_IDS.push(...NEW_MAP_IDS);
const CONCEPT_PACK_IDS = ['dockyard', 'summit', 'ruins', 'wasteland'];
const FIVE_NEW_MAP_IDS = [];   // 5v5-specific maps
NEW_MAP_IDS.push(...CONCEPT_PACK_IDS);
MAP_IDS.push(...CONCEPT_PACK_IDS);
NEW_MAP_IDS.push('gridlocked'); MAP_IDS.push('gridlocked');   // the hex pillar map (public/hex-pillars.js), dealt like the other regular maps
NEW_MAP_IDS.push('foundry_core', 'sky_dockyard'); MAP_IDS.push('foundry_core', 'sky_dockyard');   // Foundry and Skydock (public/core-maps.js), regular maps too
NEW_MAP_IDS.push('alpha', 'big_alpha', 'ascend', 'siege'); MAP_IDS.push('alpha', 'big_alpha', 'ascend', 'siege');   // more of public/core-maps.js
FIVE_NEW_MAP_IDS.push('big_alpha');   // the large one is dealt to 5v5 and 10v10 only (and see the 10v10 list in mapPoolFor)
NEW_MAP_IDS.push('aftermath', 'infinity'); MAP_IDS.push('aftermath', 'infinity');   // large maps with a look of their own (public/story-maps.js)
NEW_MAP_IDS.push('octagon', 'octagon_fort'); MAP_IDS.push('octagon', 'octagon_fort');   // the eight-sided arenas (public/octagon-maps.js)
FIVE_NEW_MAP_IDS.push('aftermath', 'infinity');
NEW_MAP_IDS.push('vastlands'); MAP_IDS.push('vastlands');   // Vastlands, the huge open country (public/vast-maps.js): King of the Hill only, so no team mode deals it
NEW_MAP_IDS.push('bastion_reach'); MAP_IDS.push('bastion_reach');
NEW_MAP_IDS.push('crossshift_v2', 'crossshift_s2'); MAP_IDS.push('crossshift_v2', 'crossshift_s2');   // Crossshift (public/crossshift-maps.js)
NEW_MAP_IDS.push('super_flank'); MAP_IDS.push('super_flank');   // Super Flank (public/crossshift-maps.js)
const GRID_MAP_IDS = CONCEPT_MAP_IDS.concat(TEN_MAP_IDS, GB_MAP_IDS, NEW_MAP_IDS);
const ARCHIVED_MAP_IDS = new Set(MAP_IDS.filter(m => !NEW_MAP_IDS.includes(m)));
const LOBBY_MAP_POOL = MAP_IDS.filter(m => !THIN_MAPS.has(m) && !DUEL_ONLY_MAPS.has(m) && !GRID_MAP_IDS.includes(m));   // the OLD maps (only 5v5 and 10v10 still deal them)
// A map for the mode: 1v1 draws from the small duel maps, everything else from the main pool.
// 2v2 draws from the main pool AND the big duel arenas (144 x 224 m: room for four), so they are on its vote
// screen and a draw lands on one about three times in ten (DUEL_SHARE_2V2, mirrored in public/game.js).
const DUEL_SHARE_2V2 = 0.3;
function mapPoolFor(mode) {
  // Mirrors public/game.js mapPoolForMode.
  const big = ['bastion_reach', 'trench_network', 'highland_ridge', 'scrapyard', 'colosseum', 'nexus', 'downtown', 'warfield', 'fortress', 'legion', 'dockyard', 'summit', 'ruins', 'wasteland', 'big_alpha', 'aftermath', 'infinity'];   // 10v10's own maps
  if (mode === '10v10') return big;
  const rest = NEW_MAP_IDS.filter(m => !big.includes(m) && !FIVE_NEW_MAP_IDS.includes(m) && m !== 'vastlands');
  if (mode === '5v5') return rest.concat(FIVE_NEW_MAP_IDS);
  // 1v1, 2v2 and 3v3 share one pool: the main maps and the 3v3 pack together (Andy). Mirrors public/game.js.
  return (mode === '1v1' || mode === '2v2' || mode === '3v3') ? rest.concat(NEW_MAP_IDS.filter(m => /^v3_/.test(m))) : rest;
}
function randomMapFor(mode) {
  const pool = mapPoolFor(mode);
  return pool[Math.floor(Math.random() * pool.length)];
}
// The lobby plays the map of the first player (in join order) who picked a specific one.
function lobbyMapPick(L) {
  return L.players.find(p => p.map && !GB_MAP_IDS.includes(p.map))?.map || null;
}
// 🔎 1v1 looks for a person before it settles for a bot (#46). It used to start the
// moment everyone *in the lobby* was ready — alone, that is just you — so whoever
// picked 1v1 next always landed in a fresh lobby and two people never met.
const HUMAN_SEARCH_MS = 15000;
const HUMAN_SEARCH_MODES = new Set(['1v1', '2v2', '3v3', '5v5', '10v10', 'm4_tower']);   // team modes too (#48)
// People who could still pick a mode in the next few seconds: signed in, not in a match.
// (A page open on the login screen is online too, but it isn't coming.)
function idleHumansBesides(L) {
  const here = new Set(L.players.map(p => p.socketId));
  return Object.values(players).filter(p => !p.isBot && p.account && !here.has(p.id)
    && (p.matchId === 'lobby' || p.matchId === HUB_MATCH)).length;
}
function stopLobbySearch(L) {
  if (L.searchTimer) clearTimeout(L.searchTimer);
  L.searchTimer = null;
  L.searchUntil = 0;
}
// `now`: stop looking and start with bots (the PLAY A BOT NOW button, or the search ran out).
function checkLobbyStart(L, { now = false } = {}) {
  if (!L || L.players.length === 0) return;
  const mode = L.mode;
  // Hard cap: never start a match with more humans than the mode allows.
  if (L.players.length > lobbyMax(mode)) L.players = L.players.slice(0, lobbyMax(mode));
  const allReady = L.players.every(p => p.ready);
  if (!allReady) {
    if (L.searchUntil) { stopLobbySearch(L); broadcastLobbyState(L); }
    return;
  }
  const short = L.players.length < lobbyMax(mode);
  if (short && !now && HUMAN_SEARCH_MODES.has(mode) && L.players.every(p => p.fillBots) && idleHumansBesides(L) > 0) {
    if (!L.searchUntil) {
      L.searchUntil = Date.now() + HUMAN_SEARCH_MS;
      L.searchTimer = setTimeout(() => {
        L.searchTimer = null;
        if ((stagingLobbies[mode] || []).includes(L)) checkLobbyStart(L, { now: true });
      }, HUMAN_SEARCH_MS);
      broadcastLobbyState(L);
    }
    return;
  }
  stopLobbySearch(L);
  startLobbyMatch(L);
}
// Everyone is ready — start the match. `extra` rides along on lobbyStart.
function startLobbyMatch(L, extra = {}) {
  const mode = L.mode;
  // 🗺️ The opponents are known by now (people, or bots about to be), so THIS is when the map is picked: by a vote
  // of everyone in the lobby, from a picture of each map. There is no picking before the search.
  if (!extra.pickedMap && !MAP_VOTE_SKIP.has(mode) && !M4_TOWER_MODES.has(mode) && beginMapPick(L, extra)) return;
  const { pickedMap, ...lobbyExtra } = extra;
  const fillBots = L.players.every(p => p.fillBots);
  const cfg = MODE_TEAM_SIZES[mode] || { ally: 1, enemy: 1 };
  // Count humans per team
  const allyHumans = L.players.filter(p => p.team === 'ally').length;
  const enemyHumans = L.players.filter(p => p.team === 'enemy').length;
  // Compute bot fill counts
  const allyBots = fillBots ? Math.max(0, cfg.ally - allyHumans) : 0;
  const enemyBots = fillBots ? Math.max(0, cfg.enemy - enemyHumans) : 0;
  // Shared match ID for everyone
  const matchId = `lobby-${mode}-${Date.now()}`;
  // 🗺️ Server picks the map ONCE so all players load the same one: the lobby's pick if someone
  // chose a map (#17 — the picker used to be ignored here), else random.
  const mapId = M4_TOWER_MODES.has(mode)
    ? mode   // each tower mode is also the name of its map
    : (pickedMap && mapPoolFor(mode).includes(pickedMap)) ? pickedMap
    : ((p => (p && (mode === '1v1' || mode === '2v2' || !DUEL_ONLY_MAPS.has(p))) ? p : null)(lobbyMapPick(L))
        || randomMapFor(mode));
  // 🏆 Ranked: a 1v1 or 2v2 from the staging lobby with only signed-in people in it (no bots, no guests, no duel challenge).
  let rm = null;
  if (RANKED_MODES.has(mode) && !lobbyExtra.duel && allyBots === 0 && enemyBots === 0 && L.players.length === lobbyMax(mode)
      && L.players.every(p => players[p.socketId] && players[p.socketId].account && users[players[p.socketId].account])) {
    rm = { matchId, mode, startedAt: Date.now(), parts: L.players.map(p => ({ sid: p.socketId, account: players[p.socketId].account, team: p.team, reported: null })), done: false, timer: null };
    rankedMatches[matchId] = rm;
  }
  // Designate the first player as host (they spawn the bots if any)
  const host = L.players[0];
  for (const p of L.players) {
    if (players[p.socketId]) {
      players[p.socketId].team = p.team;
      players[p.socketId]._structureHostId = host?.socketId;
      players[p.socketId]._structureMapId = mapId;
    }
    io.to(p.socketId).emit('lobbyStart', {
      mode, matchId, mapId, team: p.team, isHost: p.socketId === host?.socketId, hostId: host?.socketId || null,
      allyBots, enemyBots, mvpRank: rankEmblemOfSocket(p.socketId),
      opponents: L.players.filter(o => o.socketId !== p.socketId).map(o => ({ socketId: o.socketId, team: o.team, name: players[o.socketId]?.name || '',
        rating: rm ? ratingOfSocket(o.socketId) : null, mvpRank: rankEmblemOfSocket(o.socketId) })),
      ranked: !!rm,
      ...lobbyExtra,
    });
  }
  // Remove this lobby instance now that it has launched
  stagingLobbies[mode] = (stagingLobbies[mode] || []).filter(x => x !== L);
}

// ── 🗺️ The map vote ──────────────────────────────────────────────────────────
// It used to be chosen on the mode screen, before anyone was found, and only 1v1 had a vote at all. Now every lobby
// match asks once the people are known: each human votes for a map from a picture of it (a screenshot, see
// tools/render-map-previews.js), the most votes plays, and a tie is a coin flip between the tied maps. 1v1 votes among
// the four duel maps; everything else among the whole pool. A bot opponent in a 1v1 votes too: its client looks at
// a picture of each map and sends the bot's choice along with yours. In every other mode bots do not vote.
const MAP_PICK_MS = 15000, MAP_PICK_BIG_MS = 25000, MAP_PICK_REVEAL_MS = 2600;
const EMOTES_ARCHIVED = false;     // emotes are on; only the ones listed in the move handler get through (see public/game.js EMOTES)
const MAP_VOTE_SKIP = new Set(['koth_hills', 'koth_islands', 'koth_volcano', 'koth']);   // plays its own arena (the M4 tower modes too, see M4_TOWER_MODES)
const mapPicks = {};   // id → { id, L, extra, options, votes, botVote, sids, vsBot, done, closing, timer }
let _mapPickSeq = 0;
function beginMapPick(L, extra) {
  const sids = L.players.map(p => p.socketId).filter(sid => players[sid]);
  if (!sids.length) return false;
  const options = mapPoolFor(L.mode).slice();
  if (options.length < 2) return false;   // one map: nothing to vote on
  const ms = options.length > 8 ? MAP_PICK_BIG_MS : MAP_PICK_MS;
  const pick = { id: `pick-${++_mapPickSeq}`, L, extra, options, votes: {}, botVote: null, sids, vsBot: L.mode === '1v1' && sids.length < 2, done: false, closing: false, timer: null };
  // Off the open list: nobody else can walk into a lobby that is already choosing its map.
  stagingLobbies[L.mode] = (stagingLobbies[L.mode] || []).filter(x => x !== L);
  mapPicks[pick.id] = pick;
  for (const sid of sids) {
    players[sid]._mapPickId = pick.id;
    const others = sids.filter(o => o !== sid).map(o => players[o].name || '?');
    io.to(sid).emit('mapPickStart', {
      pickId: pick.id, options: pick.options, ms, mode: L.mode,
      team: (L.players.find(p => p.socketId === sid) || {}).team || 'ally',
      vs: others.length === 1 && L.mode === '1v1' ? { name: others[0] } : null,   // null: it is a bot (1v1) or nobody in particular
      others,                                                                      // everyone else who is voting
      vsBot: pick.vsBot,
    });
  }
  pick.timer = setTimeout(() => resolveMapPick(pick), ms);
  return true;
}
function resolveMapPick(pick) {
  if (pick.done) return;
  pick.done = true; clearTimeout(pick.timer); delete mapPicks[pick.id];
  // Only those still here and still choosing (someone may have left, or closed the tab).
  const sids = pick.sids.filter(sid => players[sid] && players[sid]._mapPickId === pick.id);
  for (const sid of pick.sids) if (players[sid]) delete players[sid]._mapPickId;
  if (!sids.length) return;
  const rand = list => list[Math.floor(Math.random() * list.length)];
  const picks = [];
  for (const sid of sids) if (pick.votes[sid]) picks.push({ name: players[sid].name || '?', mapId: pick.votes[sid] });
  if (pick.vsBot) picks.push({ name: 'BOT', mapId: pick.botVote || rand(pick.options), bot: true });
  // The most votes wins; maps with the same count are a coin flip (two different votes: a flip between them).
  const tally = {};
  for (const x of picks) tally[x.mapId] = (tally[x.mapId] || 0) + 1;
  const top = Math.max(0, ...Object.values(tally));
  const winners = top ? Object.keys(tally).filter(m => tally[m] === top) : [];
  const mapId = winners.length ? rand(winners) : randomMapFor(pick.L.mode);
  const L = pick.L;
  L.players = L.players.filter(p => sids.includes(p.socketId));
  for (const sid of sids) io.to(sid).emit('mapPickResult', { mapId, picks, coin: winners.length > 1, tally });
  // Show the result for a moment, then go. Anyone who vanished meanwhile is replaced by a bot.
  setTimeout(() => {
    L.players = L.players.filter(p => players[p.socketId]);
    if (!L.players.length) return;
    if (L.players.length < 2) for (const p of L.players) p.fillBots = true;
    startLobbyMatch(L, { ...pick.extra, pickedMap: mapId });
  }, MAP_PICK_REVEAL_MS);
}
// Leave the vote (the LEAVE button, or the socket going away): whoever is left plays on against a bot.
function leaveMapPick(socketId) {
  const me = players[socketId];
  const pick = me && me._mapPickId && mapPicks[me._mapPickId];
  if (!pick || pick.done) return false;
  delete me._mapPickId;
  resolveMapPick(pick);
  return true;
}

// ── ⚔️ Challenge a real player from Lobby 13 (#46) ──────────────────────────
// Everyone in Lobby 13 shares the HUB_MATCH room, so the ⚔️ DUEL panel can list
// the real people standing there. A challenge is between two players who are both
// in the hub, lasts DUEL_INVITE_MS, and nobody is in more than one at a time.
const DUEL_INVITE_MS = 20000;
// Every challenge is a pop-up on the other player's screen, so after a "no" the same
// challenger waits before asking the same player again.
const DUEL_ASK_AGAIN_MS = 10000;
const duelNoAt = new Map();   // `${from}>${to}` → when they said no
const duelInvites = {};   // inviteId → { id, from, to, timer }
let _duelSeq = 0;
function duelInviteOf(socketId) {
  return Object.values(duelInvites).find(i => i.from === socketId || i.to === socketId) || null;
}
// reason: declined | timeout | cancelled | gone | busy — both sides are told.
function endDuelInvite(inv, reason) {
  if (!inv || !duelInvites[inv.id]) return;
  clearTimeout(inv.timer);
  delete duelInvites[inv.id];
  if (reason === 'declined') duelNoAt.set(`${inv.from}>${inv.to}`, Date.now());
  for (const sid of [inv.from, inv.to]) io.to(sid).emit('duelClosed', { inviteId: inv.id, reason });
}
function endDuelInvitesOf(socketId, reason) {
  for (const inv of Object.values(duelInvites)) {
    if (inv.from === socketId || inv.to === socketId) endDuelInvite(inv, reason);
  }
}
function forgetDuelNos(socketId) {
  for (const k of duelNoAt.keys()) if (k.startsWith(socketId + '>') || k.endsWith('>' + socketId)) duelNoAt.delete(k);
}
// Team sizes per mode (used to determine how many bots to fill)
const MODE_TEAM_SIZES = {
  'underworld': { ally: 1, enemy: 0 },
  '1v1': { ally: 1, enemy: 1 },
  '2v2': { ally: 2, enemy: 2 },
  '3v3': { ally: 3, enemy: 3 },
  'squad3': { ally: 1, enemy: 98 },   // 33 squads of three (solo vs bots; squads are kept by public/squad-mode.js)
  'squad4': { ally: 1, enemy: 99 },   // 25 squads of four
  '5v5': { ally: 5, enemy: 5 },
  '10v10': { ally: 10, enemy: 10 },
  'm4_tower': { ally: 5, enemy: 5 }, 'm4_tower_big': { ally: 5, enemy: 5 }, 'm4_tower_super': { ally: 5, enemy: 5 },
  'ffa5':  { ally: 1, enemy: 5 },
  'ffa15': { ally: 1, enemy: 15 },
  'koth':  { ally: 1, enemy: 99 },   // 100 fighters
  'koth_volcano': { ally: 1, enemy: 99 },
  'koth_islands': { ally: 1, enemy: 99 },
  'koth_hills': { ally: 1, enemy: 99 },
  // 🎮 Arcade
  'gungame':     { ally: 1, enemy: 7 },
  'oitc':        { ally: 1, enemy: 5 },
  'juggernaut':  { ally: 1, enemy: 10 },   // one of the eleven is the juggernaut each round (a bot or you), the other ten hunt him
  'infection':   { ally: 1, enemy: 5 },
  'sniper_only': { ally: 1, enemy: 5 },
  'speedrun':    { ally: 1, enemy: 20 },
  'piefight':    { ally: 1, enemy: 7 },
  'dice_duel':   { ally: 1, enemy: 1 },
  'roulette':    { ally: 1, enemy: 5 },
  'rocket_rumble': { ally: 1, enemy: 5 },
  'zombies':     { ally: 1, enemy: 0 },
  'parkour':     { ally: 1, enemy: 1 },
};

function flushPvpSolo(socketId) {
  // Player's timeout expired — start solo with bots
  for (const mode of Object.keys(pvpQueues)) {
    const idx = pvpQueues[mode].findIndex(e => e.socketId === socketId);
    if (idx >= 0) {
      const entry = pvpQueues[mode][idx];
      pvpQueues[mode].splice(idx, 1);
      io.to(socketId).emit('pvpResult', { mode, paired: false, team: 'ally', opponents: [] });
      return;
    }
  }
}

function tryPairPvpQueue(mode) {
  const q = pvpQueues[mode];
  if (q.length < 2) return; // need at least 2 humans to pair
  // Pair the oldest 2
  const [a, b] = q.splice(0, 2);
  if (a.timeoutId) clearTimeout(a.timeoutId);
  if (b.timeoutId) clearTimeout(b.timeoutId);
  // Team assignment
  let teamA, teamB;
  if (mode === '1v1') {
    // 1v1: forced opposite teams (no other way to make a game)
    teamA = 'ally'; teamB = 'enemy';
  } else {
    // 2v2/3v3: random — could be same team or opposite
    if (Math.random() < 0.5) { teamA = 'ally'; teamB = 'enemy'; }
    else { teamA = Math.random() < 0.5 ? 'ally' : 'enemy'; teamB = teamA; }
  }
  // 🗺️ Server picks ONE map for both players so they don't diverge
  const mapId = randomMapFor(mode);
  io.to(a.socketId).emit('pvpResult', {
    mode, paired: true, team: teamA, mapId,
    opponents: [{ socketId: b.socketId, team: teamB }],
    isHost: true,
  });
  io.to(b.socketId).emit('pvpResult', {
    mode, paired: true, team: teamB, mapId,
    opponents: [{ socketId: a.socketId, team: teamA }],
    isHost: false,
  });
}

// Weapon damage table (must match client WEAPONS array)
// Headshot multipliers, mirroring headshotMult in WEAPONS[] (CLAUDE.md gotcha
// #4). Anything not listed is the x2 every weapon has always had.
const WEAPON_HS_MULT = { supernova: 1, m4a1_arena: 1, flamethrower: 1, fission_disc: 1, riftmaker: 1.5, resonator: 1, afterimage: 1.5, mmg: 1.5, paintball: 1, mosquito: 1.25, volt_arc: 1, corkscrew: 1, thorncaster: 1, m12: 1, energy_rifle: 1, gravity_cannon: 1, frost_blaster: 1, rad_pulse:1, ak20: 2.333, flechette: 4, storm_bloom: 1, javelin_launcher: 1 };
const WEAPON_DAMAGE = {
  flashbang_basic:0,
  bear_trap:35,
  rad_pulse:18, rad_pulse_dot:6,
  // Damage-over-time ticks arrive as their own weapon ids, one tick a second.
  flame_burn: 7,flamethrower_burn:3,flare_burn: 5,
  caustic_burn: 12,
  // The sci-fi block. These were absent because they had been deleted from
  // WEAPONS entirely when the earlier mirror sweep ran, so the sweep could not
  // see them — a missing weapon hides its own missing damage entry.
event_horizon: 75,
  storm_core: 55,
  abs_zero: 35,
  solar_lance: 12,
  quantum_repeater: 50,
  magnetar: 90,
  nebula_mortar: 110,
  prism_engine: 22,
  void_harvester: 130,
  pulse_needle: 14,
  // Mirrored from WEAPONS[] in public/game.js — CLAUDE.md gotcha #4. Without an
  // entry here the server falls back to || 25, so these ten all dealt 25 in PvP
  // regardless of what the game told the player.
  snub_revolver: 48,
  duelist_pistol: 90,
  mauser: 36,
  nail_gun: 27,
  boomstick: 35,
  signal_pistol: 70,
  throwing_axes: 70,
  boomerang: 35, fission_disc: 65, supernova:480,
  // Vehicle and manned-gun rounds (public/vehicles.js GUNS)
  vh_mg: 40, vh_minigun: 16, vh_gl: 60, vh_gl_splash: 50, vh_autocannon: 75, vh_avenger: 55, vh_rockets: 120, vh_rockets_splash: 80, vh_torpedo: 320, vh_torpedo_splash: 200,
  vh_missile: 250, vh_missile_splash: 160, vh_rail: 220, vh_cannon: 320, vh_cannon_splash: 180, vh_howitzer: 350, vh_howitzer_splash: 220,
  vh_fieldgun: 999, vh_fieldgun_splash: 999, vh_flak: 35, vh_ram: 100,
  vh_p51: 22, vh_hvar: 90, vh_hvar_splash: 60, vh_bomb: 500, vh_bomb_splash: 350, vh_ac105: 350, vh_ac105_splash: 240, vh_bofors: 90, vh_bofors_splash: 50,
  traffic_cone: 38,
  cream_pie: 34,
  slingshot: 9,   // mirrors WEAPONS[] in public/game.js — see CLAUDE.md gotcha #4
  // Primaries
  ak20: 20, m4_commando: 28, m12: 15, energy_rifle: 45, mosquito: 12, riftmaker: 34, resonator: 55, afterimage: 28, volt_arc: 18, corkscrew: 50, thorncaster: 32, thorncaster_ab: 40, gravity_cannon: 13, gravity_cannon_splash: 20, gravity_cannon_c1: 7,  sg8: 24,
  srx: 120, rpd: 10, mp40: 20, p90: 10,
  paintball: 60, burst: 47, lever: 105,
  vanguard: 32, sentinel: 85, enforcer: 56, warden: 23, longbow: 165, spectre: 21, outlaw: 28, breach: 22,
  guardian: 42, ironclad: 125, sidewinder: 26, phantom: 35,
  raptor: 13, bulldog: 34, tempest: 17,
  vector: 15, mmg: 20, asmg9: 16, crossbow: 100, flamethrower: 10,
  grenade_launcher: 120, railgun: 200, minigun: 18, chain_gun: 25, javelin_launcher: 90,
  freeze_gun: 13, boombow: 200, boombow_c1: 212,
  // Secondaries
  revolver: 83, flare: 0, pistol: 20, shorty: 30, cycler: 8,
  hand_cannon: 105, throwing_knives: 45, taser: 10,
  gatecrasher: 5, gatecrasher_slug: 40, gatecrasher_beam: 40,
  cyroclasm: 20, cyroclasm_laser: 10, continuum: 30,
  hellfire:8, hellfire_burn:7, hellfire_pool:10, omega_pistol:9999,
  storm_bloom: 10, storm_bloom_ball: 100, storm_bloom_aura: 10,
  // Ability shots
  sg100_ab: 140, lever_ab: 150, crossbow_ab: 220, crossbow_c1: 140,
  sg8_wave: 20,
  railgun_ab: 330, boombow_ab: 252, cycler_ab: 32,
  hand_cannon_ab: 175,
  // ⚔️ Lancer (single-shot blade rifle) + its bayonet-charge hit
  lancer: 95, lancer_blade: 50,
  // 🔥 Molotov burn ticks
  molotov_burn: 10, molotov_fire: 5,
  // 🚀 Rocket launchers + area splash
  rpg: 180, bazooka: 140, rpg_splash: 70, bazooka_splash: 85, javelin_launcher_splash: 70,
  // 💣 launcher area splash — mirrors the client table (60% of the direct hit)
  grenade_launcher_splash: 75, gravity_launcher_splash: 45, potato_cannon_splash: 36, mortar_rifle_splash: 72, firework_launcher_splash: 30, shockwave_launcher_splash: 29, storm_cannon_splash: 42, pinball_launcher_splash: 36, nebula_mortar_splash: 66,
  // 🪖 M4A1
  m4a1_arena: 50,

  // ⚡ Tesla Coil zap · 🧪 acid pool · 🐝 bee sting
  tesla_coil: 16, acid_pool: 8, bee_sting: 5, mini_turret: 15, gunslinger: 14, akimbo: 24,
  // MG
  mg42: 15,
  // Melee
  bat: 50, sabre: 45, frying_pan: 100, sledge: 70, spear: 50,
  spear_throw: 85, pickle: 22, shield_charge: 60, knife_instakill: 999, bat_crowd_clear: 100, fists_uppercut: 50, zombie_claw: 30, sledge_hop: 20, sledge_spin: 40, fists_cross: 35, axe_upper: 45, axe_airwhirl: 50, axe_chop: 70,
  sabre_slash: 40, sabre_rise: 55, bat_swing: 32, bat_back: 38, bat_homerun: 70, pan_clang: 22, pan_dong: 50, shield_bash: 25, spear_thrust: 40, spear_sweep: 38, spear_skewer: 65,
  trowel: 40, chainsaw: 45, katana: 65, knife: 80, lightsabre: 72, scythe: 58, chain_hammer: 85,
  riot_shield: 18, baguette: 28, screwdriver: 20,
  // cane and shovel were missing here entirely — every hit with either one
  // fell through to the (WEAPON_DAMAGE[x] || 25) fallback, dealing 25 no
  // matter what the client showed. gravity_hammer had the same gap (its P2W
  // buyers were quietly getting a 25-damage weapon instead of the advertised
  // 110).
  cane: 30, shovel: 55, gravity_hammer: 110,
  // Support
  frag: 80, smoke: 0, confetti_cannon: 8, moon_mine: 65,
  rubber_duck: 18, black_hole_seed: 52, glitch_cube: 42, firecracker: 75, firecrackers: 5,
  // ── NEW PRIMARIES ──────────────────────────────────────────────────────
    m1_garand: 117, plasma_carbine: 18, arc_rifle: 22,
  gravity_launcher: 75, potato_cannon: 60, sticker_blaster: 8,
  harpoon_gun: 95, mortar_rifle: 85, phase_rifle: 22, phase_rifle_ph: 22, chrono_pistol: 34, swap_gun: 0, twin_burst: 48,
  arc_torrent: 5, firework_launcher: 50, switchblade_gun: 50, switchblade_charged: 100,
  jeep_gun: 22, chernobyl_gas: 1,
  // 3rd-batch primaries
  flechette: 16,  burst_cannon: 40,
  coilgun: 92, smart_smg: 9, amr: 180, air_rifle: 51, shockwave_launcher: 48, twin_ar: 20,
  // 3rd-batch ability shots
  coilgun_ab: 220, needle_storm: 16, vent_burst: 30, dragon_breath: 4,
  // 3rd-batch secondaries
  machine_revolver: 36,  emp_burst: 25,
  // 3rd-batch melees
  combat_axe: 78, combat_axe_throw: 120, shock_baton: 32,
  // 3rd-batch supports
  hunter_drone: 100, emp_grenade: 25, sticky_charge: 120, satchel: 140,
  // 😈 P2W batch
  swarm_rifle: 11,  storm_cannon: 70,
   auto_revolver: 42,
  titan_hammer: 95, vampire_blade: 52,
  orbital_strike: 250, guardian_drone: 14, nano_shield: 0,
  thunderstorm: 60,
  // Lazy weapons
  frost_blaster: 25, freeze_ray: 25, air_grenade: 15, land_mine: 298, frost_freeze: 9999,
  // 🪖 ADMIN — Military OP weapons (unlock codes required)
  gau19: 50, mk44: 25, xm7: 60, barrett: 250, m134: 15, hkmp7: 30, p90_spec: 22,
  desert_eagle: 65, m1911: 50,  glock18: 30, five_seven: 40,
  karambit: 80, bayonet: 100, tomahawk: 120, tomahawk_throw: 180, ots04: 90, garrote: 9999,
  c4: 200, claymore: 250, stun_grenade: 10, thermite: 8, predator_uav: 0,
  care_package: 0, tac_nuke: 500, antimatter_bomb: 999, mega_nuke: 999,
  // 🔬 Tech / Physics batch
  prism_launcher: 38, foam_cannon: 18, airburst_projector: 22, glassmaker: 28,
   seismic_hammer: 70, painter_beam: 6, portal_launcher: 10,
   gravity_paint: 4, traffic_controller: 4, pinball_launcher: 60,
  hyper_disc: 80,
  lava: 12,
  fists: 50,
  // NEW SECONDARIES
  machine_pistol: 20, sawed_off: 35, dart_gun: 38, laser_pointer: 6,
  // NEW MELEES
  crowbar: 32, fire_axe: 85, nunchucks: 22, umbrella: 18, yoyo: 30,
  // NEW ABILITY SHOTS
  m1_garand_ab: 150, plasma_storm: 35, arc_overload: 70,
  singularity: 90, rotten_potato: 40, sticker_bomb: 35,
  chain_pull: 60, airburst: 95, toxin_dart: 30, blind_flash: 0,
  // NEW SUPPORTS
  tripwire: 60, magnet_mine: 40,
};

const DAMAGE_OVERRIDE_CAPS = { afterimage: 130, riftmaker: 90, firecrackers: 40,
  cyroclasm_laser: 200,
  sg8: 84, paintball: 108,        // Slug Shell and Sticky Shot: what their words promise
};
WEAPON_DAMAGE.explosive_barrel = 100;

function canUseHellfire(p) { return !!(p && !p.isBot && users[p.account]?.isAdmin); }
function hellfireWeapon(id) { return typeof id==='string' && id.startsWith('hellfire'); }
// ── 🧊 Cold: the Freeze Ray (id 'frost_blaster') and the Cyroclasm's Cryo Dump ────────────────────────────────────────
// Each throws a ball of ice that goes off somewhere ('iceBurst') and hits everybody round it. Whom it hits is FROZEN for `ms`: their own client holds them still (the 'frozen' event), and here everything
// but the Freeze Ray hits them FREEZE.shatter times as hard. They can break out sooner ('iceBreak'), though not before FREEZE.leastMs; after that nobody can freeze them for FREEZE.immuneMs.
// speed, radius: how far a ball can have come, and whom it can reach from there (the page's numbers: `iceBall` in weapons.js and bullets.js).
const COLD = {
  frost_blaster:   { ms: 3000, speed: 15, radius: 5 },
  cyroclasm_laser: { ms: 2500, speed: 17, radius: 8 },
};
const FREEZE = { immuneMs: 5000, leastMs: 1000, shatter: 1.5 };
const coldOf = weapon => Object.hasOwn(COLD, weapon) ? COLD[weapon] : null;
function isFrozen(t) { return (t._frozenUntil || 0) > Date.now() && t._frozenDeaths === t.deaths; }
function coldHit(shooter, target, weapon) {
  const C = coldOf(weapon), now = Date.now(); if (!C || target.dead || now < (target._freezeImmuneUntil || 0)) return;
  Object.assign(target, { _frozenAt: now, _frozenUntil: now + C.ms, _frozenDeaths: target.deaths, _freezeImmuneUntil: now + C.ms + FREEZE.immuneMs });
  emitToMatch(target.matchId, 'frozen', { targetId: target.id, shooterId: shooter.id, ms: C.ms });
}
// A real player's hit with ice is one of a ball that they threw and that went off near there, and each ball hits everybody once. (A bot's owner speaks for the bot.)
function validIceHit(data, shooter, target) {
  const C = coldOf(data.weapon); if (!C || shooter.isBot) return true;
  const shot = shooter._counterShots?.get(String(data.bulletId || '').split('#')[0]), at = shot?.burst;
  if (!at || coldOf(shot.weapon) !== C || Date.now() - at.at > 1500 || dist3(at, target) > C.radius + 4 || at.hits.has(target.id)) return false;
  at.hits.add(target.id); return true;
}
const BOSS_PHASE_MULT = { 1: 0.8, 2: 1, 3: 0.5 }, BOSS_SHIELD_MULT = 0.05;
const BOSS_HIT_CAP = 450;   // the Warden has 12,000 health: nothing takes a quarter of it at once
const DEFLECT_GUARDS = { katana: { duration: 1000, cooldown: 4000, extend: 100, maxExtend: 2000 }, tennis_racket: { duration: 2000, cooldown: 8000, extend: 0, maxExtend: 0 } };
const DEFLECTABLE_WEAPONS = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, 'public/weapon-stats.json'), 'utf8')).guns
  .filter(w => !/Rocket|Explosive|Indirect|Mortar|Launcher|Flame/i.test(w.type) && !['boombow','hellfire'].includes(w.id)).map(w => w.id));
function tryDeflectPlayerHit(data, shooter, target, damage) {
  const now = Date.now();
  const guard = target._deflectGuard;           // only while a Deflect ability is on (the 'deflectGuard' event opens it for a window): a katana held idle returns nothing
  const katana = !!guard && guard.weapon === 'katana';   // while it IS on, the katana's return is the blunt one: it sends back a round that ignores defences too, and it goes through a shield
  if (!guard || now >= guard.until || target.weaponId !== guard.weapon || !DEFLECTABLE_WEAPONS.has(data.weapon) || (!katana && data.weapon==='gatecrasher') || damage <= 0) return false;
  const key = `${shooter.id}:${data.bulletId || ''}`;
  if (data.bulletId && guard.hits.has(key)) return true;
  if (guard.hits.size >= 200) guard.hits.clear();
  if (data.bulletId) guard.hits.add(key);
  const config = DEFLECT_GUARDS[guard.weapon];
  if (now - guard.lastExtend >= 60 && guard.extendLeft > 0) {
    const extra = Math.min(config.extend, guard.extendLeft);guard.until += extra;guard.extendLeft -= extra;guard.lastExtend = now;
  }
  emitToMatch(target.matchId, 'projectileDeflected', { defenderId: target.id, shooterId: shooter.id, bulletId: data.bulletId, weapon: data.weapon, remainingMs: guard.until-now, extendLeft: guard.extendLeft });
  if (!katana && shielded(shooter)) return true;
  const hpBefore = shooter.hp;
  applySewerumDamage(shooter, damage);
  creditFfaDamage(target, hpBefore - shooter.hp);
  emitToMatch(target.matchId, 'playerHit', { targetId: shooter.id, hp: shooter.hp, environmentSeq: shooter.environmentSeq || 0,
    bulletId: `reflected_${data.bulletId || now}`, shooterId: target.id, weapon: data.weapon, headshot: false, reflected: true, dealt: hpBefore - shooter.hp });
  if (shooter.hp <= 0) {
    shooter.dead = true;shooter.deaths++;target.kills++;target.matchKills = (target.matchKills || 0) + 1;
    emitToMatch(target.matchId, 'playerDied', { targetId: shooter.id, killerId: target.id, weapon: data.weapon, headshot: false, reflected: true });
  }
  return true;
}
function serverHitDamage(data, shooter, target) {
  if(shooter?.id&&shooter.id===target?.id)return 0;
  if(data?.weapon==='flamethrower')return 10;
  const dmg = serverHitDamageBase(data, shooter, target);
  if (data?.weapon !== 'frost_blaster' && dmg > 0 && isFrozen(target)) { data._shattered = true; return Math.round(dmg * FREEZE.shatter); }
  return dmg;
}
function serverHitDamageBase(data, shooter, target) {
  if(shooter?.id&&shooter.id===target?.id)return 0;
  if(data?.weapon==='omega_pistol'){
    if(!canUseHellfire(shooter)||!shooter._omegaPermit||Date.now()>shooter._omegaPermit)return 0;
    shooter._omegaPermit=0;return target.hp;
  }
  if(hellfireWeapon(data?.weapon)&&!canUseHellfire(shooter))return 0;
  const weapon = data?.weapon;
  if(weapon==='energy_rifle'&&!data.reflectedDamage)return data.ricochetCount===2?200:WEAPON_DAMAGE.energy_rifle;
  if(weapon==='flamethrower')return 10;
  if (weapon === 'fission_disc') return 65;
  if (weapon === 'javelin_launcher' || weapon === 'javelin_launcher_splash') return WEAPON_DAMAGE[weapon];
  const base = WEAPON_DAMAGE[weapon] || 25;
  const wallScale = data?.wallPenetrated && ['gatecrasher', 'gatecrasher_slug', 'gatecrasher_beam', 'phase_rifle_ph'].includes(weapon) ? .5 : 1;
  const tableDmg = Math.round(base * falloffMultiplier(weapon, dist3(shooter, target)) * wallScale);
  const override = Number(data?.damageOverride);
  if (Number.isFinite(override)) {
    const headMax = data?.instakill ? 999 : Math.max(tableDmg, base) * (WEAPON_HS_MULT[weapon] || 2);
    const hardMax = Math.max(1, Math.min(999, Math.max(DAMAGE_OVERRIDE_CAPS[weapon] || 0, Math.ceil(headMax * 1.6 + 4)))) * wallScale;
    return Math.max(0, Math.min(hardMax, Math.round(override)));
  }
  if (data?.headshot) return (data?.instakill && !target.boss) ? target.hp : Math.round(tableDmg * (WEAPON_HS_MULT[weapon] || 2));
  return tableDmg;
}

// Damage drop-off by range — the server is authoritative for real PvP hits,
// so these named curves and explicit overrides must mirror public/game.js.
const FALLOFF_POINTBLANK = { near: 7,  far: 18,  min: 0.02 };
const FALLOFF_FLAME      = { near: 5,  far: 13,  min: 0.08 };
const FALLOFF_SMG        = { near: 11, far: 36,  min: 0.24 };
const FALLOFF_MACHINEPISTOL = { near: 8, far: 28, min: 0.18 };
const FALLOFF_AKIMBO = { near: 10, far: 32, min: 0.30 };   // mirrors public/game.js
const FALLOFF_AR         = { near: 28, far: 70,  min: 0.55 };
const FALLOFF_ARENA_AR   = { near: 34, far: 82,  min: 0.78 };
const FALLOFF_LMG        = { near: 22, far: 65,  min: 0.48 };
const FALLOFF_MINIGUN    = { near: 12, far: 40,  min: 0.25 };
const FALLOFF_SIDEARM    = { near: 18, far: 50,  min: 0.45 };
const FALLOFF_HEAVY_PISTOL = { near: 32, far: 82, min: 0.70 };
const FALLOFF_MARKSMAN   = { near: 42, far: 100, min: 0.78 };
const FALLOFF_SNIPER     = { near: 60, far: 135, min: 0.92 };
const FALLOFF_ENERGY     = { near: 24, far: 64,  min: 0.58 };
const FALLOFF_PAINT      = { near: 14, far: 34,  min: 0.25 };
const FALLOFF_NONE       = { near: 9999, far: 9999, min: 1 };
const WEAPON_FALLOFF = {
  sg8: FALLOFF_POINTBLANK, shorty: FALLOFF_POINTBLANK, sawed_off: FALLOFF_POINTBLANK, boomstick: FALLOFF_POINTBLANK, storm_bloom: FALLOFF_POINTBLANK,
  flamethrower: FALLOFF_NONE,
  mp40: FALLOFF_SMG, p90: { ...FALLOFF_SMG, min: 0.50 }, mmg: FALLOFF_SMG, vector: { near: 14, far: 44, min: 0.32 }, smart_smg: FALLOFF_SMG, swarm_rifle: FALLOFF_SMG, painter_beam: FALLOFF_SMG, prism_engine: FALLOFF_SMG, p90_spec: FALLOFF_SMG,
  vanguard: FALLOFF_AR, sentinel: FALLOFF_MARKSMAN, enforcer: { near: 32, far: 78, min: 0.65 }, warden: FALLOFF_LMG, longbow: FALLOFF_SNIPER,
  spectre: { near: 12, far: 40, min: 0.28 }, outlaw: FALLOFF_POINTBLANK, breach: FALLOFF_POINTBLANK,
  guardian: FALLOFF_SIDEARM, ironclad: FALLOFF_HEAVY_PISTOL, sidewinder: FALLOFF_SIDEARM, phantom: FALLOFF_SIDEARM,
  raptor: { near: 10, far: 34, min: 0.22 }, bulldog: { near: 34, far: 80, min: 0.72 }, tempest: FALLOFF_MACHINEPISTOL,
  machine_pistol: FALLOFF_MACHINEPISTOL, asmg9: FALLOFF_MACHINEPISTOL, glock18: FALLOFF_MACHINEPISTOL, machine_revolver: FALLOFF_MACHINEPISTOL,
  rpd: FALLOFF_LMG, mg42: FALLOFF_LMG, chain_gun: FALLOFF_LMG, gau19: FALLOFF_LMG, mk44: FALLOFF_LMG, cycler: FALLOFF_LMG,
  minigun: FALLOFF_MINIGUN, m134: FALLOFF_MINIGUN,
  ak20: FALLOFF_AR, m4_commando: FALLOFF_AR, m12: { near: 5, far: 15, min: 0.02 }, energy_rifle: FALLOFF_NONE, mosquito: FALLOFF_NONE, riftmaker: FALLOFF_NONE, resonator: { near: 8, far: 24, min: 0.25 }, afterimage: FALLOFF_NONE, volt_arc: FALLOFF_NONE, corkscrew: FALLOFF_NONE, thorncaster: FALLOFF_NONE, gravity_cannon: FALLOFF_NONE, burst: { near: 31, far: 76, min: 0.68 }, cyroclasm: FALLOFF_AR, freeze_gun: FALLOFF_AR, plasma_carbine: FALLOFF_AR, arc_rifle: FALLOFF_AR, flechette: FALLOFF_AR, burst_cannon: FALLOFF_AR, twin_ar: FALLOFF_AR, glassmaker: FALLOFF_AR, auto_revolver: FALLOFF_AR, xm7: { near: 38, far: 96, min: 0.72 }, hkmp7: FALLOFF_SMG, m4a1_arena: FALLOFF_ARENA_AR,
  paintball: FALLOFF_PAINT, nail_gun: FALLOFF_PAINT, sticker_blaster: FALLOFF_PAINT,
  srx: FALLOFF_SNIPER, railgun: FALLOFF_SNIPER, coilgun: FALLOFF_SNIPER, amr: FALLOFF_SNIPER, barrett: FALLOFF_SNIPER,
  lever: FALLOFF_MARKSMAN, m1_garand: FALLOFF_MARKSMAN, air_rifle: FALLOFF_MARKSMAN, harpoon_gun: FALLOFF_SNIPER,
  revolver: FALLOFF_HEAVY_PISTOL, hand_cannon: FALLOFF_HEAVY_PISTOL, duelist_pistol: FALLOFF_HEAVY_PISTOL, desert_eagle: FALLOFF_HEAVY_PISTOL, m1911: FALLOFF_HEAVY_PISTOL, gunslinger: FALLOFF_POINTBLANK, akimbo: FALLOFF_AKIMBO,
  pistol: FALLOFF_SIDEARM, five_seven: FALLOFF_SIDEARM, twin_burst: FALLOFF_SIDEARM, mauser: FALLOFF_SIDEARM, snub_revolver: FALLOFF_SIDEARM, throwing_knives: FALLOFF_SIDEARM, taser: FALLOFF_SIDEARM, gatecrasher: FALLOFF_SIDEARM,
  gatecrasher_slug: FALLOFF_MARKSMAN, gatecrasher_beam: FALLOFF_NONE, continuum: FALLOFF_HEAVY_PISTOL, phase_rifle: FALLOFF_AR, phase_rifle_ph: FALLOFF_AR, chrono_pistol: FALLOFF_SIDEARM, lancer: FALLOFF_MARKSMAN, laser_pointer: { near: 20, far: 90, min: 0.85 },
  event_horizon: FALLOFF_ENERGY, storm_core: FALLOFF_ENERGY, abs_zero: FALLOFF_ENERGY, quantum_repeater: FALLOFF_ENERGY, pulse_needle: FALLOFF_ENERGY, magnetar: FALLOFF_MARKSMAN, void_harvester: FALLOFF_MARKSMAN, solar_lance: FALLOFF_LMG, arc_torrent: FALLOFF_LMG, slingshot: FALLOFF_LMG,
  crossbow: FALLOFF_NONE, grenade_launcher: FALLOFF_NONE, boombow: FALLOFF_NONE, flare: FALLOFF_NONE, gravity_launcher: FALLOFF_NONE, potato_cannon: FALLOFF_NONE, mortar_rifle: FALLOFF_NONE, firework_launcher: FALLOFF_NONE, seismic_hammer: FALLOFF_NONE, signal_pistol: FALLOFF_NONE, throwing_axes: FALLOFF_NONE, nebula_mortar: FALLOFF_NONE, rpg: FALLOFF_NONE, bazooka: FALLOFF_NONE, cyroclasm_laser: FALLOFF_NONE, storm_bloom_ball: FALLOFF_NONE, storm_bloom_aura: FALLOFF_NONE, javelin_launcher: FALLOFF_NONE,
  switchblade_gun: FALLOFF_SIDEARM, shockwave_launcher: FALLOFF_SIDEARM, storm_cannon: FALLOFF_SIDEARM, prism_launcher: FALLOFF_SIDEARM, foam_cannon: FALLOFF_SIDEARM, portal_launcher: FALLOFF_SIDEARM, traffic_controller: FALLOFF_SIDEARM, pinball_launcher: FALLOFF_SIDEARM, dart_gun: FALLOFF_SIDEARM, boomerang: FALLOFF_SIDEARM, traffic_cone: FALLOFF_SIDEARM, cream_pie: FALLOFF_SIDEARM,
  airburst_projector: FALLOFF_AR, gravity_paint: FALLOFF_AR, frost_blaster: FALLOFF_NONE, fission_disc:FALLOFF_NONE,
};
function dist3(a, b) {
  const dx = a.x - b.x, dy = (a.y || 0) - (b.y || 0), dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
function falloffMultiplier(weaponId, dist) {
  if(weaponId==='rad_pulse'||weaponId==='rad_pulse_dot')return 1;
  const f = WEAPON_FALLOFF[weaponId];
  if (!f || dist == null) return 1;
  if (dist <= f.near) return 1;
  if (dist >= f.far) return f.min;
  const t = (dist - f.near) / (f.far - f.near);
  return 1 - t * (1 - f.min);
}

const players = Object.create(null);     // by socket id, and bots by the id their owner gave them: no prototype, so no name in it but these
const mapStructureStates = new Map();
const STRUCTURE_HP = {wood:500,support:900,wall:3000};
function mapStructureRoom(player, mapName) {
  if (!player?.matchId || player.matchId==='lobby' || player.matchId===HUB_MATCH ||
      !LOBBY_MAP_POOL.includes(mapName) || (player._structureMapId && player._structureMapId!==mapName)) return null;
  let state=mapStructureStates.get(player.matchId);
  if (!state) {
    state={mapName,round:1,hostId:player._structureHostId || player.id,hp:{}};
    mapStructureStates.set(player.matchId,state);
  }
  return state.mapName===mapName ? state : null;
}
function clearEmptyStructureRoom(matchId) {
  if (!Object.values(players).some(p=>!p.isBot && p.matchId===matchId)) mapStructureStates.delete(matchId);
}

// ── Spawn helpers ──────────────────────────────────────────────────────────
const SPAWN_POINTS = [
  {x:0,z:0},{x:10,z:10},{x:-10,z:-10},{x:10,z:-10},{x:-10,z:10},
  {x:20,z:0},{x:-20,z:0},{x:0,z:20},{x:0,z:-20},
];
let spawnIdx = 0;
function nextSpawn() {
  const s = SPAWN_POINTS[spawnIdx % SPAWN_POINTS.length];
  spawnIdx++;
  return { x: s.x, y: 1, z: s.z };
}

// Big Tower / Super Tower reuse the M4 Tower rules (100 HP) on a taller map; the client
// already plays them at 100, so the server must too or hits and deaths desync.
const M4_TOWER_MODES = new Set(['m4_tower', 'm4_tower_big', 'm4_tower_super']);
const MOST_BOTS = 400;             // of one player at a time. The biggest modes have 99, the zombies on the roof come 130 at once
const botHealth = (hp, mode) => M4_TOWER_MODES.has(mode) ? 100 : Number.isFinite(hp) && hp > 0 ? Math.min(hp, 1e6) : PLAYER_MAX_HP;
// Full health where it is not the usual one. (The boss fights are played alone, so MODE_TEAM_SIZES does not have them; in this table the server knows them too, and
// that the robot in them is a boss: nothing kills it at a stroke, and its shield holds.)
const MODE_HP = { m4_tower: 100, m4_tower_big: 100, m4_tower_super: 100, boss: 400, boss_core: 400, boss_hydra: 400, boss_arsenal: 400 };
function maxHpForMode(mode) { return MODE_HP[mode] || PLAYER_MAX_HP; }
// 🛡️ The juggernaut round: the one chosen (a bot, or a real player) carries a boss's health. The client says when that is
// you; it only counts in the Juggernaut mode, and only as exactly this much.
const JUGG_HP = 15000;
function maxHpFor(p) {
  return (p && p.matchMode === 'juggernaut' && p.bossMax) ? p.bossMax : maxHpForMode(p && p.matchMode);
}

// 🎨 A hand-painted skin, as the client encodes it: { p: [palette of 'rrggbb'], d: base64 of 2816 palette indexes
// (eleven 16x16 faces), h: hand colour, f: boot colour }. Returned as the same string if it is exactly that and nothing
// else, null otherwise -- it goes to every client in the match, so it is held to a strict shape and a small size.
// The finishers a player may pick (mirrors FINISHERS in public/game.js; tools/verify-boot.js --finisher checks they match).
const FINISHER_IDS = new Set(['launch', 'spin', 'shatter', 'confetti', 'lightning', 'collapse', 'raincloud', 'moonwalk', 'backflip', 'helicopter', 'balloon', 'freeze', 'tumbleweed', 'rocket', 'ghost', 'sink', 'disco']);
for (const id of FINISHER_PACKS.ids) FINISHER_IDS.add(id);
// A pack's finisher shows only on an account that owns the pack (or an admin's).
function mayUseFinisher(p, id) {
  const pack = FINISHER_PACKS.packOf(id), u = p && p.account && users[p.account];
  return !pack || !!(u && (u.isAdmin || (u.skinInventory || []).includes(pack.id)));
}
function mayWearPaintedSkin(p) { return !!(p && !p.isBot && p.account && users[p.account] && users[p.account].isAdmin); }
function cleanSkinData(v) {
  try {
    if (typeof v !== 'string' || v.length > 8000) return null;
    const o = JSON.parse(v), hex6 = /^[0-9a-f]{6}$/;
    if (!o || !Array.isArray(o.p) || o.p.length < 1 || o.p.length > 255) return null;
    if (!o.p.every(c => typeof c === 'string' && hex6.test(c))) return null;
    if (typeof o.d !== 'string' || o.d.length > 4200 || !/^[A-Za-z0-9+/]+=*$/.test(o.d)) return null;
    if (Buffer.from(o.d, 'base64').length !== 11 * 256) return null;
    if (typeof o.h !== 'string' || typeof o.f !== 'string' || !hex6.test(o.h) || !hex6.test(o.f)) return null;
    return JSON.stringify({ p: o.p, d: o.d, h: o.h, f: o.f });
  } catch (e) { return null; }
}

const HAIR_STYLE_IDS=new Set(['pixel_spikes','pixel_curtains','pixel_afro','pixel_mohawk','pixel_sidepart','spiky','crop','buzz','messy','swoop','curls','tail','none']);
function cleanHairChoice(v){
  return v && HAIR_STYLE_IDS.has(v.style) && typeof v.color==='string' && /^[0-9a-f]{6}$/i.test(v.color)
    ? {style:v.style,color:v.color.toLowerCase()}:null;
}
function createPlayer(id, name) {
  const spawn = nextSpawn();
  return {
    id, name: name || `Player${Object.keys(players).length + 1}`,
    x: spawn.x, y: spawn.y, z: spawn.z,
    rotY: 0, rotX: 0,
    hp: PLAYER_MAX_HP, dead: false,
    kills: 0, deaths: 0,
    lastShot: 0, isBot: false,
    skin: 'default', isAdmin: false, finisher: 'auto', // 🎭 cosmetic skin + crown marker, and how this player finishes people
    skinData: null,                   // 🎨 a hand-painted skin (see cleanSkinData): palette + one byte per pixel
    hair: null,
    weaponId: null,                   // 🔫 what everyone else draws in their hands
    matchId: 'lobby', // 🌐 lobby = idle / mode-select. Set to a unique match ID when in a real match.
  };
}

// Get all players (humans + bots) currently in the same match as `id`
function playersInSameMatch(id) {
  const p = players[id];
  if (!p) return [];
  return Object.values(players).filter(x => x.matchId === p.matchId);
}
// Get socket IDs (non-bot only) of humans in the same match as `id`
function socketIdsInMatch(matchId) {
  return Object.values(players)
    .filter(p => !p.isBot && p.matchId === matchId)
    .map(p => p.id);
}
// What everybody else is told about a player: not the name of the account, and nothing the server only keeps for itself (_...).
const shown = p => Object.fromEntries(Object.entries(p).filter(([key]) => key[0] !== '_' && key !== 'account'));
// Helper: emit an event ONLY to humans in the same match
function emitToMatch(matchId, event, data) {
  for (const sid of socketIdsInMatch(matchId)) io.to(sid).emit(event, data);
}
// Same, but skip one socket — used when announcing a player's own arrival or
// departure, which that player must not receive about themselves.
const VEHICLE_HP = { sub: 1400, hover: 700, hatch: 600, bike: 220, snow: 280, jeep: 600, tank: 2500, heli: 900, gunheli: 1400, jet: 1000, a10: 1800, osprey: 1600, f22: 900, su35: 1050, mig31: 1000, p51: 550, harrier: 900, ac130: 3000, b2: 1100, b1b: 1600, howitzer: 700, cannon: 550, aagun: 450, mgnest: 350 };   // mirrors KINDS in public/vehicles.js
function emitToMatchExcept(matchId, exceptId, event, data) {
  for (const sid of socketIdsInMatch(matchId)) {
    if (sid !== exceptId) io.to(sid).emit(event, data);
  }
}
function sendSewerumState(player, accepted) {
  emitToMatch(player.matchId, 'sewerumState', { targetId: player.id, accepted,
    revision: player._sewerumRevision = (player._sewerumRevision || 0) + 1, ...SEWERUM.snapshot(player) });
}
function applySewerumDamage(player, amount) {
  const hadShield = SEWERUM.tick(player).shield > 0;
  const result = SEWERUM.damage(player, amount);
  if (hadShield) sendSewerumState(player);
  return result;
}
function broadcastAdminMatchTime(matchId) {
  const unlimited = Object.values(players).some(p => !p.isBot && p.matchId === matchId
    && p._adminUnlimitedTime && users[p.account]?.isAdmin);
  emitToMatch(matchId, 'matchTimeSetting', { unlimited });
}
// Hand a socket the authoritative list of who is in its match RIGHT NOW.
// Changing matchId used to be silent, which meant a client kept every body it
// had already been told about: walk from the lobby into a match and the lobby
// crowd — and anyone from a previous match — came with you, standing frozen
// (position updates are match-scoped, so they never moved again). The client
// treats this list as the truth and drops everyone not on it.
function sendMatchRoster(socketId) {
  const p = players[socketId];
  if (!p) return;
  const roster = {};
  for (const [pid, other] of Object.entries(players)) {
    if (pid !== socketId && other.matchId === p.matchId) roster[pid] = shown(other);
  }
  io.to(socketId).emit('matchRoster', { matchId: p.matchId, players: roster, mvpRank: rankEmblemOfSocket(socketId) });
}
// Move a player between matches, telling everyone who needs to know. Both sides
// matter: the match being left has to be told this player is gone or their body
// stands there forever, and the match being joined has to be told they arrived.
function movePlayerToMatch(socketId, newMatchId) {
  const p = players[socketId];
  if (!p) return;
  const prev = p.matchId;
  if (prev === newMatchId) { sendMatchRoster(socketId); broadcastAdminMatchTime(newMatchId); return; }
  p._satchelIds = new Set();
  SEWERUM.reset(p);
  p._harpoons?.clear();
  delete p._javelinFlight;
  delete p._fissionFlight;
  delete p._flameBlastAt;
  // 1. Their bots stay behind — deleted, not carried. Bots belong to the match they
  //    were spawned for and the client sends spawnBots again for every match it
  //    starts, so carrying them only ever brought frozen bodies along: Lobby 13's
  //    37-strong cast stood around in every match after it (#46).
  for (const [id, b] of Object.entries(players)) {
    if (b.isBot && b.ownerId === socketId) { emitToMatch(b.matchId, 'playerLeft', id); delete players[id]; }
  }
  // 2. Everyone left behind loses sight of this player.
  emitToMatchExcept(prev, socketId, 'playerLeft', socketId);
  if (prev === HUB_MATCH) endDuelInvitesOf(socketId, 'gone');   // a challenge only stands inside the hub
  // 3. Actually move, and the match being joined gains them.
  p.matchId = newMatchId;
  if (newMatchId==='lobby' || newMatchId===HUB_MATCH) {
    delete p._structureHostId; delete p._structureMapId;
  }
  clearEmptyStructureRoom(prev);
  emitToMatchExcept(newMatchId, socketId, 'playerJoined', shown(p));
  // 4. And the mover gets a clean slate of who is actually here.
  sendMatchRoster(socketId);
  broadcastAdminMatchTime(prev);
  broadcastAdminMatchTime(newMatchId);
  FRIENDS.moved(socketId);
}


// ── Position broadcast — each client only sees players in their own match ─
// Nobody is told about themselves or about their own bots: their client moves those itself and never looks (a match against
// ninety-nine bots used to bring every one of them back thirty times a second).
setInterval(() => {
  const rooms = new Map();             // the name of a match -> who is in it (a Map: that name comes from a client)
  for (const p of Object.values(players)) { if (!rooms.has(p.matchId)) rooms.set(p.matchId, []); rooms.get(p.matchId).push(p); }
  for (const room of rooms.values()) {
    const at = room.map(p => ({ x: p.x, y: p.y, z: p.z, rotY: p.rotY, rotX: p.rotX, at: p.at, wall: p.wall || undefined, does: p.does || undefined,
      emote: !p.dead && Date.now() < p.emoteUntil ? p.emote : null }));
    for (const me of room) {
      if (me.isBot) continue;
      const others = {};
      room.forEach((p, i) => { if (p !== me && p.ownerId !== me.id) others[p.id] = at[i]; });
      if (Object.keys(others).length) io.to(me.id).emit('posUpdate', others);
    }
  }
}, POS_BROADCAST_RATE);

function respawnBot(bot) {
  radiation.clear(bot);
  flames.clear(bot);
  flares.clear(bot);
  fieldUtilities.reset(bot);
  const s = nextSpawn();
  Object.assign(bot, { x: s.x, y: s.y, z: s.z, hp: bot.maxHp || maxHpForMode(bot.matchMode), dead: false });
}

// ── Rooms for friends (friend-rooms.js) ────────────────────────────────────
// The people of a room go straight into a match of their own: no search, no vote, and never a ranked one.
const FRIENDS = createFriendRooms({ io, players, addressOf, triesOf, countTry,
  isIdle: p => !p || p.matchId === 'lobby' || p.matchId === HUB_MATCH,
  start({ mode, map = null }, people, extra) {
    for (const { socketId } of people) {
      const left = removeSocketFromLobbies(socketId);
      if (left) broadcastLobbyState(left);
      leaveMapPick(socketId); endDuelInvitesOf(socketId, 'gone');
    }
    startLobbyMatch({ id: `room-${++_lobbySeq}`, mode, createdAt: Date.now(), players: people.map(p => ({ ...p, ready: true, fillBots: false, map })) },
      { duel: true, pickedMap: map || randomMapFor(mode), ...extra });
  },
});

// ── Races between two who ran the parkour course alone (race-queue.js) ─────
const RACES = createRaceQueue({ io, players, start(ids) {
  startLobbyMatch({ id: `race-${++_lobbySeq}`, mode: 'parkour', createdAt: Date.now(), players: ids.map((socketId, i) => ({ socketId, team: i ? 'enemy' : 'ally', ready: true, fillBots: false, map: 'parkour' })) },
    { race: true, pickedMap: 'parkour' });
} });

// ── Socket connections ─────────────────────────────────────────────────────
const radiation=createRadiation({players,emit:emitToMatch,credit:creditFfaDamage,blocked:blocksFriendlyFire,hub:HUB_MATCH,damage:applySewerumDamage,
  onDeath:target=>{
    if(!target.isBot)return;
    const match=target.matchId;
    setTimeout(()=>{
      if(players[target.id]!==target||!target.dead||target.matchId!==match||target.matchMode==='underworld')return;
      respawnBot(target);emitToMatch(match,'playerRespawned',{...shown(target),autoRespawn:true});
    },3000);
  }});
setInterval(()=>radiation.update(),100);
const flames=createFlames({players,emit:emitToMatch,blocked:blocksFriendlyFire,credit:creditFfaDamage,hub:HUB_MATCH,damage:applySewerumDamage,
  onDeath:target=>{if(target.isBot)setTimeout(()=>{if(players[target.id]===target&&target.dead){respawnBot(target);emitToMatch(target.matchId,'playerRespawned',{...shown(target),autoRespawn:true});}},3000);}});
setInterval(()=>flames.update(),50);
const flares=createFlares({players,emit:emitToMatch,blocked:blocksFriendlyFire,damage:applySewerumDamage,credit:creditFfaDamage,hub:HUB_MATCH,
  onDeath:target=>{if(target.isBot)setTimeout(()=>{if(players[target.id]===target&&target.dead&&target.matchMode!=='underworld'){respawnBot(target);emitToMatch(target.matchId,'playerRespawned',{...target,autoRespawn:true});}},3000);}});
setInterval(()=>flares.update(),50);
const supernova=createSupernova({players,emit:emitToMatch,reply:(id,event,data)=>io.to(id).emit(event,data),blocked:blocksFriendlyFire,
  damage:applySewerumDamage,credit:creditFfaDamage,weaponDamage:WEAPON_DAMAGE,hub:HUB_MATCH,
  onDeath:target=>{if(target.isBot){const room=target.matchId;setTimeout(()=>{if(players[target.id]===target&&target.dead&&target.matchId===room&&target.matchMode!=='underworld'){respawnBot(target);emitToMatch(room,'playerRespawned',{...target,autoRespawn:true});}},3000);}}});
setInterval(()=>supernova.update(),50);
const fieldUtilities=createFieldUtilities({io,players,emit:emitToMatch,blocked:blocksFriendlyFire,hub:HUB_MATCH,
  weaponDamage:WEAPON_DAMAGE,
  canUse:(p,id)=>p.isBot||users[p.account]?.isAdmin||users[p.account]?.purchased?.includes(id)||FREE_WEAPONS.has(id),
  damage:(target,owner,amount,weapon)=>{
    if(target.id===owner.id)return;
    const before=target.hp;applySewerumDamage(target,amount);creditFfaDamage(owner,before-target.hp);
    emitToMatch(target.matchId,'playerHit',{targetId:target.id,hp:target.hp,dealt:before-target.hp,
      shooterId:owner.id,weapon,periodic:true,environmentSeq:target.environmentSeq||0,bulletId:'trap_'+target.id+'_'+Date.now()});
    if(target.hp>0)return;
    target.dead=true;target.deaths=(target.deaths||0)+1;
    owner.kills=(owner.kills||0)+1;owner.matchKills=(owner.matchKills||0)+1;
    emitToMatch(target.matchId,'playerDied',{targetId:target.id,killerId:owner.id,weapon});
    if(target.isBot){
      const match=target.matchId;
      setTimeout(()=>{
        if(players[target.id]!==target||!target.dead||target.matchId!==match||target.matchMode==='underworld')return;
        respawnBot(target);emitToMatch(match,'playerRespawned',{...shown(target),autoRespawn:true});
      },3000);
    }
  }});
// These tables are asked with names that come from clients. Without a prototype they know their own names and no others.
for (const table of [users, WEAPON_COSTS, CHEST_PRICES, SKIN_CASES, BUNDLES, SHOP_WRAPS, ABILITY_COSTS, UNLOCK_CODES, WEAPON_DAMAGE, WEAPON_HS_MULT, WEAPON_FALLOFF,
  DAMAGE_OVERRIDE_CAPS, MODE_TEAM_SIZES, MODE_HP, VEHICLE_HP, pvpQueues, stagingLobbies, rankedMatches, mapPicks, duelInvites]) Object.setPrototypeOf(table, null);
const near = v => Number.isFinite(v) && Math.abs(v) < 10000;               // a place, a direction or an angle that can be
const text = (v, most) => typeof v === 'string' ? v.slice(0, most) : undefined;
// A client can send anything. A message its handler cannot read is dropped by itself: the match goes on, and the log hears of it once a minute.
const _oddMessages = new Map();
io.use((socket, next) => {
  const listen = socket.on.bind(socket);
  socket.on = (name, handler) => listen(name, (...said) => {
    try { return handler(...said); } catch (e) {
      if (Date.now() - (_oddMessages.get(name) || 0) > 60000) { _oddMessages.set(name, Date.now()); console.warn('[socket] a "' + name + '" that could not be read:', e.message); }
    }
  });
  next();
});
io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);
  players[socket.id] = createPlayer(socket.id);

  // Init: only send players in the SAME match (new player starts in 'lobby')
  const sameMatchPlayers = {};
  for (const [pid, p] of Object.entries(players)) {
    if (p.matchId === players[socket.id].matchId) sameMatchPlayers[pid] = shown(p);
  }
  socket.emit('init', { id: socket.id, players: sameMatchPlayers });
  // Tell others in the lobby that a new player arrived
  emitToMatch('lobby', 'playerJoined', shown(players[socket.id]));
  FRIENDS.attach(socket);
  RACES.attach(socket);

  // The in-game name is the account's, proven with the credentials the client already holds — it
  // used to be any string the client sent, so one account on two devices (or anyone with a console)
  // could put two identical names in the lobby. One live session per account: an older one — another
  // device, or this phone's own ghost after a network drop — is told and disconnected (#38).
  socket.on('setName', (data) => {
    const p = players[socket.id];
    if (!p) return;
    const username = (data && typeof data === 'object') ? String(data.username || '') : '';
    const who = addressOf(socket.handshake.headers, socket.handshake.address);
    const ok = username && users[username] && (checkPassword(username, data.password, who) || !tooManyWrong(who) && isAdminPass(data.password));
    if (!ok) { socket.emit('nameRefused'); return; }
    for (const [sid, other] of Object.entries(players)) {
      if (sid === socket.id || other.isBot || other.account !== username) continue;
      io.to(sid).emit('sessionReplaced');
      const old = io.sockets.sockets.get(sid);
      if (old) setTimeout(() => old.disconnect(true), 400);   // let the notice land first
    }
    if (p.account !== username) {
      p._adminInfiniteAmmo = false;
      p._adminUnlimitedTime = false;
    }
    p.account = username;
    p.name = contentFilter.safeDisplayName(username.slice(0, 16));   // an old account with a name that would not be allowed now is shown as PlayerNNNN
    broadcastAdminMatchTime(p.matchId);
  });

  // 🎭 Cosmetic skin + admin crown marker (purely visual; client-trusted — repo is public/hobby)
  socket.on('setSkin', (data) => {
    const p = players[socket.id];
    if (!p) return;
    // One broadcast every 300 ms at most: a painted skin is a few KB, and this is a button someone can hold down.
    const now = Date.now();
    if (p._skinAt && now - p._skinAt < 300) return;
    p._skinAt = now;
    p.skin = String((data && data.skin) || 'default').slice(0, 24);
    p.isAdmin = !!(data && data.isAdmin && users[p.account]?.isAdmin);     // the crown: said by the client, and true
    // A painted skin arrives as 'px_...' plus its picture. The id alone means nothing to anyone else, so one without a
    // well-formed picture is worn as the default. And a painted skin is a picture of whatever its painter chose, put on
    // every screen in the match (children's included): it is not taken from just any client. Only an admin account, as the
    // SERVER knows it, may wear one; for anybody else it is the default skin, whatever the client says it is.
    p.skinData = /^px_/.test(p.skin) && mayWearPaintedSkin(p) ? cleanSkinData(data && data.skinData) : null;
    p.hair=cleanHairChoice(data?.hair);
    p.finisher = FINISHER_IDS.has(data && data.finisher) && mayUseFinisher(p, data.finisher) ? data.finisher : 'auto';   // how this player finishes people (a name the clients know, or automatic)
    if (/^px_/.test(p.skin) && !p.skinData) p.skin = 'default';
    // Tell everyone in the same match so they can re-skin this player's mesh
    emitToMatch(p.matchId, 'skinChanged', { id: socket.id, skin: p.skin, isAdmin: p.isAdmin, skinData: p.skinData, hair:p.hair, finisher: p.finisher });
  });

  // 🎨 What wrap this player has on. Anyone in the match sees it on their gun. A painted wrap ('ap_...') has to be one
  // an admin approved AND this account's own; everything else is a name the clients already know.
  socket.on('setWrap', (data) => {
    const p = players[socket.id];
    if (!p) return;
    const now = Date.now();
    if (p._wrapAt && now - p._wrapAt < 250) return;
    p._wrapAt = now;
    let id = String((data && data.wrap) || 'default').slice(0, 40);
    if (!/^[a-z0-9_]{1,40}$/.test(id)) id = 'default';
    if (PRESTIGE_WRAP.isPrestigeWrap(id) && !PRESTIGE_WRAP.ownsPrestigeWrap(users[p.account], id)) id = 'default';
    if(BLACKOUT.valid.has(id)&&!users[p.account]?.isAdmin&&!users[p.account]?.skinInventory?.includes(id))id='default';
    if(WRAP_BOX.isBoxWrap(id)&&!users[p.account]?.isAdmin&&!users[p.account]?.skinInventory?.some(line=>WRAP_BOX.parse(line)?.wrap===id))id='default';   // a box wrap you never pulled
    if (Object.prototype.hasOwnProperty.call(SHOP_WRAPS, id) && !users[p.account]?.isAdmin && !users[p.account]?.skinInventory?.includes(id)) id = 'default';      // a shop wrap you have not bought
    if (/^ap_/.test(id)) {
      const w = submissions.wraps.find(x => x.id === id && x.status === 'approved');
      if (!w || (w.owner !== p.account && !users[p.account]?.isAdmin)) id = 'default';
    }
    p.wrap = id === 'default' ? null : id;
    emitToMatch(p.matchId, 'playerWrap', { id: socket.id, wrap: p.wrap });
  });

  // 📈 The client's ping readout (🎛 PRESETS & DISPLAY): answer at once, and it times the round trip.
  socket.on('pingCheck', (cb) => { if (typeof cb === 'function') cb(); });

  // 👁 How this player is looking (first / second / third person), so whoever they kill can watch through the same view.
  socket.on('setView', (data) => {
    const p = players[socket.id];
    if (!p) return;
    const mode = data && (data.mode === 'third' || data.mode === 'second') ? data.mode : 'first';
    if (p.view === mode) return;
    p.view = mode;
    emitToMatch(p.matchId, 'playerView', { id: socket.id, view: mode });
  });

  // The wraps that are approved, for everybody, and this account's own submissions.
  socket.on('getWraps', () => {
    const p = players[socket.id];
    socket.emit('approvedWraps', approvedWrapList());
    if (p && p.account) {
      socket.emit('myWraps', submissions.wraps.filter(w => w.owner === p.account)
        .map(w => ({ id: w.id, name: w.name, status: w.status, px: w.px, motion: w.motion || null, t: w.t })));
    }
  });
  socket.on('submitWrap', (data) => {
    const p = players[socket.id];
    const fail = error => socket.emit('wrapSubmitResult', { ok: false, error });
    if (!p || !p.account) return fail('Sign in to submit a wrap.');
    const now = Date.now();
    if (p._subAt && now - p._subAt < 8000) return fail('Slow down: one submission every few seconds.');
    p._subAt = now;
    const px = cleanWrapPx(data && data.px);
    if (!px) return fail('That wrap is not a 16 x 16 picture.');
    const name = plainText(data && data.name, 20) || 'My Wrap';
    const motion = WRAP_MOTIONS.has(data && data.motion) ? data.motion : null;
    const mine = submissions.wraps.filter(w => w.owner === p.account);
    if (mine.filter(w => w.status === 'pending').length >= 5) return fail('You already have 5 waiting for approval.');
    if (mine.length >= 40) return fail('You have submitted a lot of wraps already.');
    const admin = !!users[p.account]?.isAdmin;                    // an admin's own wraps need nobody's say-so
    const rec = { id: 'ap_' + Math.random().toString(36).slice(2, 10), owner: p.account, name, px, motion,
                  status: admin ? 'approved' : 'pending', t: now };
    submissions.wraps.push(rec);
    saveSubmissions();
    socket.emit('wrapSubmitResult', { ok: true, id: rec.id, status: rec.status });
    if (rec.status === 'approved') io.emit('approvedWraps', approvedWrapList());
    else for (const q of Object.values(players)) if (!q.isBot && q.account && users[q.account]?.isAdmin) io.to(q.id).emit('wrapQueueDirty');
  });
  socket.on('submitConcept', (data) => {
    const p = players[socket.id];
    const fail = error => socket.emit('conceptResult', { ok: false, error });
    if (!p || !p.account) return fail('Sign in to send a weapon idea.');
    const now = Date.now();
    if (p._conceptAt && now - p._conceptAt < 20000) return fail('One idea every twenty seconds.');
    const title = plainText(data && data.title, 40), text = plainText(data && data.text, 600);
    if (title.length < 3 || text.length < 10) return fail('Give it a title and a few sentences.');
    if (submissions.concepts.filter(c => c.owner === p.account).length >= 30) return fail('You have sent a lot of ideas already.');
    p._conceptAt = now;
    submissions.concepts.push({ id: 'wc_' + Math.random().toString(36).slice(2, 10), owner: p.account, title, text, status: 'new', t: now });
    saveSubmissions();
    socket.emit('conceptResult', { ok: true });
    for (const q of Object.values(players)) if (!q.isBot && q.account && users[q.account]?.isAdmin) io.to(q.id).emit('wrapQueueDirty');
  });
  // Admin only: the queue, and the decision.
  socket.on('adminWrapQueue', () => {
    const p = players[socket.id];
    if (!p || !users[p.account]?.isAdmin) return;
    socket.emit('wrapQueue', {
      wraps: submissions.wraps.filter(w => w.status === 'pending'),
      concepts: submissions.concepts.filter(c => c.status === 'new').slice(-60),
    });
  });
  socket.on('adminWrapDecision', (data) => {
    const p = players[socket.id];
    if (!p || !users[p.account]?.isAdmin || !data) return;
    const w = submissions.wraps.find(x => x.id === data.id);
    if (!w || w.status !== 'pending') return;
    w.status = data.approve ? 'approved' : 'rejected';
    w.decidedBy = p.account; w.decidedAt = Date.now();
    saveSubmissions();
    io.emit('approvedWraps', approvedWrapList());
    for (const q of Object.values(players)) if (!q.isBot && q.account === w.owner) io.to(q.id).emit('wrapDecision', { id: w.id, name: w.name, status: w.status });
    socket.emit('wrapQueue', { wraps: submissions.wraps.filter(x => x.status === 'pending'), concepts: submissions.concepts.filter(c => c.status === 'new').slice(-60) });
  });
  socket.on('adminConceptDone', (data) => {
    const p = players[socket.id];
    if (!p || !users[p.account]?.isAdmin || !data) return;
    const c = submissions.concepts.find(x => x.id === data.id);
    if (!c) return;
    c.status = 'read'; saveSubmissions();
    socket.emit('wrapQueue', { wraps: submissions.wraps.filter(x => x.status === 'pending'), concepts: submissions.concepts.filter(c2 => c2.status === 'new').slice(-60) });
  });

  // 🔫 What this player is holding. Cosmetic and client-trusted exactly like
  // setSkin above: damage comes from WEAPON_DAMAGE on a hit, never from this.
  // Without it a human opponent is drawn empty-handed in the two-handed carry
  // pose — measured in a live duel, holdsGun false and zero gun meshes — because
  // only a bot's weaponId ever reached the other client.
  socket.on('setWeapon', (data) => {
    const p = players[socket.id];
    if (!p) return;
    const id = data && data.weaponId;
    if(hellfireWeapon(id)&&!canUseHellfire(p))return;
    if(id==='omega_pistol'&&!canUseHellfire(p))return;
    p.weaponId = id ? String(id).slice(0, 32) : null;
    if (p._deflectGuard?.weapon !== p.weaponId) p._deflectGuard = null;
    // The skin on it: cosmetic like the weapon id, so only a plain id is passed on (others look it up by weapon + id).
    p.weaponSkin = p.weaponId && cleanSkinId(data.skin, p) || null;
    if (SEASON_SKIN_IDS.includes(p.weaponSkin)) {
      const account = users[p.account];
      if (p.weaponId !== 'ak20' || !(account?.isAdmin || account?.skinInventory?.includes(p.weaponSkin))) p.weaponSkin = null;
    }
    emitToMatch(p.matchId, 'weaponChanged', { id: socket.id, weaponId: p.weaponId, skin: p.weaponSkin });
  });

  socket.on('deflectGuard', data => {
    const p = players[socket.id], config = Object.hasOwn(DEFLECT_GUARDS,data?.weapon) ? DEFLECT_GUARDS[data.weapon] : null, now = Date.now();
    if (!p || p.dead || p.matchId === HUB_MATCH || !config || p.weaponId !== data.weapon || now < (p._nextDeflectAt || 0)) return;
    p._nextDeflectAt = now + config.cooldown;
    p._deflectGuard = { weapon: data.weapon, until: now + config.duration, extendLeft: config.maxExtend, lastExtend: -Infinity, hits: new Set() };
    emitToMatchExcept(p.matchId, socket.id, 'deflectState', { id: socket.id, weapon: data.weapon, ms: config.duration });   // the others see the blade glow while it holds
  });

  // 🎭 Sound bait: a burst of fake gunfire or a run of fake footsteps thrown to a spot near the player. Only the OPPONENTS hear it (a teammate is not fooled), at most one every 4 s.
  socket.on('soundBait', data => {
    const p = players[socket.id], now = Date.now();
    if (!p || p.dead || !data || p.matchId === HUB_MATCH || now - (p._baitAt || 0) < 4000) return;
    const kind = data.kind === 'shot' ? 'shot' : data.kind === 'steps' ? 'steps' : null, x = Number(data.x), y = Number(data.y), z = Number(data.z);
    if (!kind || ![x, y, z].every(Number.isFinite) || Math.hypot(x - p.x, z - p.z) > 55) return;
    p._baitAt = now;
    const weapon = typeof data.weapon === 'string' && /^[a-z0-9_]{1,32}$/.test(data.weapon) ? data.weapon : 'ak20';
    const out = { from: socket.id, kind, weapon, x, y, z, ang: Number.isFinite(Number(data.ang)) ? Number(data.ang) : 0 };
    for (const sid of socketIdsInMatch(p.matchId)) { const q = players[sid]; if (sid === socket.id || !q || q.isBot || blocksFriendlyFire(p, q)) continue; io.to(sid).emit('soundBait', out); }
  });

  // 🔭 A scoped weapon raised (the SR-X, the crossbow): everyone else in the match gets a glint off the glass. Rate limited, and only for a scoped weapon in hand.
  socket.on('scopeState', data => {
    const p = players[socket.id], now = Date.now();
    if (!p || p.matchId === HUB_MATCH || !data) return;
    if (data.on === false) {                                // off the glass: the held glint goes out
      if (p._scoped) { p._scoped = false; emitToMatchExcept(p.matchId, socket.id, 'scopeState', { id: socket.id, on: false }); }
      return;
    }
    if (p.dead || data.on !== true || !/^(srx|crossbow|sentinel|longbow|barrett)(_|$)/.test(p.weaponId || '') || now - (p._scopeAt || 0) < 250) return;
    p._scopeAt = now;
    p._scoped = true;
    emitToMatchExcept(p.matchId, socket.id, 'scopeState', { id: socket.id, on: true });
  });

  // ── 🌐 PvP matchmaking: player wants to find others playing the same elim mode ──
  socket.on('joinPvpLobby', (data) => {
    const mode = data && data.mode;
    if (!mode || !pvpQueues[mode]) return;
    // Remove from any existing queues first (in case they double-pressed)
    for (const m of Object.keys(pvpQueues)) {
      const i = pvpQueues[m].findIndex(e => e.socketId === socket.id);
      if (i >= 0) {
        if (pvpQueues[m][i].timeoutId) clearTimeout(pvpQueues[m][i].timeoutId);
        pvpQueues[m].splice(i, 1);
      }
    }
    const entry = { socketId: socket.id, mode, joinedAt: Date.now(), timeoutId: null };
    pvpQueues[mode].push(entry);
    // Try immediate pairing
    tryPairPvpQueue(mode);
    // If still in queue (no pairing yet), set timeout to fall back to solo
    if (pvpQueues[mode].includes(entry)) {
      entry.timeoutId = setTimeout(() => flushPvpSolo(socket.id), PVP_WAIT_MS);
    }
  });
  socket.on('leavePvpLobby', () => {
    for (const m of Object.keys(pvpQueues)) {
      const i = pvpQueues[m].findIndex(e => e.socketId === socket.id);
      if (i >= 0) {
        if (pvpQueues[m][i].timeoutId) clearTimeout(pvpQueues[m][i].timeoutId);
        pvpQueues[m].splice(i, 1);
      }
    }
  });

  // Quick-chat: relay to the current match, not every connected tab (rate-limited)
  socket.on('chatLine', (data) => {
    const p = players[socket.id];
    if (!p) return;
    data = data && typeof data === 'object' ? data : {};
    const now = Date.now();
    if (p._lastChatAt && now - p._lastChatAt < 800) return; // throttle to ~1/0.8s
    p._lastChatAt = now;
    // Everything here is what a (possibly modified) client says it is, so it is cleaned HERE, not in the browser: the text is
    // filtered, the colour has to be a plain hex colour, and the emoji slot cannot carry letters.
    const text = contentFilter.cleanChat(String(data.text || '').slice(0, 60));
    if (!text) return;
    const emoji = String(data.emoji || '').slice(0, 4);
    const payload = {
      id: socket.id,
      text,
      color: /^#[0-9a-fA-F]{3,8}$/.test(String(data.color || '')) ? String(data.color) : '#fff',
      emoji: /[a-z0-9]/i.test(emoji) || contentFilter.isBlocked(emoji) ? '' : emoji,
    };
    if (p.matchId) emitToMatchExcept(p.matchId, socket.id, 'chatLine', payload);
    else socket.broadcast.emit('chatLine', payload);
  });

  socket.on('move', (data) => {
    const p = players[socket.id];
    if (!p || p.dead) return;
    if(Date.now()<(p._swapIgnoreMoveUntil||0))return;
    if(Date.now()<(p._fieldRootUntil||0))return;
    if (!data || ![data.x, data.y, data.z, data.rotY, data.rotX].every(near)) return;
    p.x = data.x; p.y = data.y; p.z = data.z;
    p.rotY = data.rotY; p.rotX = data.rotX; p.wall = [1, 2, 3, 4].includes(data.wall) ? data.wall : 0; p.does = [1, 2, 3, 4].includes(data.does) ? data.does : 0;      // (running along a wall, and which way it faces; a parkour move)
    p.at = Date.now();   // when this position was true — clients interpolate on this, not on when the broadcast happened to fire
    const emoteDurations = { wave: 3500, nod: 3000, shake: 3000, salute: 2500, point: 3500, shrug: 3500, clap: 3500, sit: 20000, lie_down: 20000,
      cheer: 4000, laugh: 4000, thumbs_up: 3000, take_l: 6000,
      victory: 4500, shuffle: 6000, backflip: 1600, dab: 2500, facepalm: 3500, bow: 3000, heart: 3500, jumping_jacks: 5000, katana_combo: 5200, emo_laugh: 8100, storm: 10700, void_portal: 10900 };   // (public/game.js EMOTES; the breakdance is archived)
    const emote = !EMOTES_ARCHIVED && Object.prototype.hasOwnProperty.call(emoteDurations, data.emote) ? data.emote : null;   // (archived: nobody emotes)
    if (emote !== p.emote) p.emoteUntil = emote ? Date.now() + emoteDurations[emote] : 0;
    p.emote = emote;
  });

  socket.on('shoot', (data = {}) => {
    const p = players[socket.id];
    if (!p || p.dead || !data || ![data.x, data.y, data.z, data.dx, data.dy, data.dz].every(near)) return;
    const now = Date.now();
    const w = text(data.weapon, 40) || 'ak20';
    if(w==='supernova')return; // Its charge/launch authority owns the projectile and blast.
    if(w==='fission_disc') {
      const old=p._fissionFlight;
      if(p.weaponId!==w||typeof data.projectileId!=='string'||!data.projectileId.startsWith(`local_${p.id}_fission_`)||data.projectileId.length>150||
        ![data.x,data.y,data.z,data.dx,data.dy,data.dz].every(Number.isFinite)||Math.hypot(data.x-p.x,data.y-p.y,data.z-p.z)>5||
        Math.abs(Math.hypot(data.dx,data.dy,data.dz)-1)>.02||
        old&&(old.caught?now-old.lastAt<300:now-old.at<8000))return;
      p._fissionFlight={id:data.projectileId,at:now,lastAt:now,x:data.x,y:data.y,z:data.z,
        px:data.x,py:data.y,pz:data.z,distance:0,returning:false,hits:new Set(),matchId:p.matchId};
    }
    const tetherShot=w==='harpoon_gun'||w==='swap_gun';
    const trackedShot=tetherShot;
    if(trackedShot && (p.weaponId!==w||p.matchId==='lobby'||p.matchId===HUB_MATCH||
      (w==='harpoon_gun'&&(p._harpoons?.size>=3||p._harpoons?.has(data.projectileId)))||typeof data.projectileId!=='string'||!data.projectileId.startsWith(`local_${p.id}_`)||data.projectileId.length>=150||
      ![data.x,data.y,data.z,data.dx,data.dy,data.dz].every(Number.isFinite)||Math.hypot(data.x-p.x,data.y-p.y,data.z-p.z)>5||Math.hypot(data.dx,data.dy,data.dz)<.01))return;
    if(hellfireWeapon(w)&&!canUseHellfire(p))return;
    if(w==='omega_pistol'&&(!canUseHellfire(p)||p._omegaSpent))return;
    const minInterval = 15; // generous server-side rate limit
    const batch = w === 'traffic_cone' && data.coneBatch;
    const validBatch = batch && typeof batch.id === 'string' && batch.id.startsWith(`local_${p.id}_`)
      && batch.id.length < 130 && Number.isInteger(batch.count) && batch.count >= 1 && batch.count <= 4
      && Number.isInteger(batch.index) && batch.index >= 0 && batch.index < batch.count
      && data.projectileId === `${batch.id}_${batch.index}`;
    const continuingBatch = validBatch && p._coneBatch?.id === batch.id && p._coneBatch.count === batch.count
      && now - p._coneBatch.at < 100 && !p._coneBatch.indices.has(batch.index);
    // a Gravity Cannon volley is five shots in one tick: the rest of it is let through (five at most, in a tenth of a second)
    const gcVolley = w === 'gravity_cannon' && typeof data.volley === 'string' && data.volley.length < 80;
    const gcContinue = gcVolley && p._gcVolley && p._gcVolley.id === data.volley && now - p._gcVolley.at < 120 && p._gcVolley.n < 5;
    if (now - p.lastShot < minInterval && !continuingBatch && !gcContinue) return;
    if (w === 'javelin_launcher') {
      if (typeof data.projectileId !== 'string' || !data.projectileId.startsWith(`local_${p.id}_javelin_`) ||
          data.projectileId.length >= 150 || ![data.x, data.y, data.z].every(Number.isFinite) ||
          Math.hypot(data.x - p.x, data.y - p.y, data.z - p.z) > 5) return;
      const previous = p._javelinFlight;
      if (previous && (now - previous.at < 1400 || !previous.exploded && now - previous.at < 8000)) return;
      p._javelinFlight = { id: data.projectileId, at: now, lastAt: now, x: data.x, y: data.y, z: data.z, hits: new Set() };
    }
    if (batch) {
      if (!validBatch || batch.index !== 0 && !continuingBatch) return;
      if (batch.index === 0) p._coneBatch = { id: batch.id, count: batch.count, at: now, indices: new Set() };
      p._coneBatch.indices.add(batch.index);
    }
    if(w==='omega_pistol'){p._omegaSpent=true;p._omegaPermit=now+1200;}
    if (w === 'spear_throw' && data.spear === true) { const left = p._spearsLeft ?? 5; if (left <= 0) return; p._spearsLeft = left - 1; }   // five spears a life; the client keeps the same count (the Hatchet and Tomahawk throw the same projectile and are not counted)
    if (gcVolley) { if (gcContinue) p._gcVolley.n++; else p._gcVolley = { id: data.volley, at: now, n: 1 }; }
    p.lastShot = now;
    let projectileId = w === 'javelin_launcher' || w === 'fission_disc' || w === 'flare' && typeof data.projectileId==='string' && data.projectileId.length<180 ? data.projectileId : `${socket.id}_${now}_${Math.random()}`;
    if ((w === 'rpg' || w === 'traffic_cone' || trackedShot || coldOf(w)) && typeof data.projectileId === 'string'
        && data.projectileId.startsWith(`local_${p.id}_`) && data.projectileId.length < 150
        && [data.x, data.y, data.z, data.dx, data.dy, data.dz].every(Number.isFinite)) {
      projectileId = data.projectileId;
      if (!p._counterShots) p._counterShots = new Map();
      for (const [id, shot] of p._counterShots) if (now - shot.at > (coldOf(shot.weapon) ? 7000 : 2500)) p._counterShots.delete(id);
      if (p._counterShots.size < 150) p._counterShots.set(projectileId, { weapon: w, at: now, matchId: p.matchId,
        x: data.x, y: data.y, z: data.z, dx: data.dx, dy: data.dy, dz: data.dz });
      if(w==='harpoon_gun')(p._harpoons ||= new Map()).set(projectileId,null);
    }
    supernova.recordShot(p,data);
    emitToMatch(p.matchId, 'bulletFired', {
      id: projectileId,
      ownerId: socket.id,
      x: data.x, y: data.y, z: data.z,
      dx: data.dx, dy: data.dy, dz: data.dz,
      weapon: w,
      fragFuseMs: w === 'frag' && Number.isFinite(data.fragFuseMs) ? Math.max(0, Math.min(3000, data.fragFuseMs)) : undefined,
      // The skin on the gun, so everyone sees its round and its burst. Cosmetic only (nothing here reads it), and only a plain id is passed on.
      skin: cleanSkinId(data.skin, p),
      arc: w === 'volt_arc' && Array.isArray(data.arc) && data.arc.length <= 4 && data.arc.every(a => Array.isArray(a) && a.length <= 180 && a.every(Number.isFinite)) ? data.arc : undefined,   // the lightning they drew (drawing only)
    });
  });

  socket.on('fissionFlight', data => {
    const p=players[socket.id],f=p?._fissionFlight,now=Date.now();
    if(!data||!f||p.dead||f.caught||f.id!==data.id||p.matchId!==f.matchId||now-f.at>8000||
      ![data.x,data.y,data.z,data.dx,data.dy,data.dz].every(Number.isFinite))return;
    const distance=Math.hypot(data.x-f.x,data.y-f.y,data.z-f.z);
    if(distance>4+90*(now-f.lastAt)/1000||f.distance+distance>4+90*(now-f.at)/1000)return;
    if(!f.returning&&!data.returning&&f.distance+distance>36)return;
    if(data.caught&&(!data.returning||Math.hypot(data.x-p.x,data.y-p.y,data.z-p.z)>4))return;
    if(data.returning&&!f.returning){f.returning=true;f.hits.clear();}
    Object.assign(f,{px:f.x,py:f.y,pz:f.z,x:data.x,y:data.y,z:data.z,lastAt:now,distance:f.distance+distance,caught:!!data.caught});
    emitToMatchExcept(p.matchId,p.id,'fissionFlight',{id:f.id,x:f.x,y:f.y,z:f.z,dx:data.dx,dy:data.dy,dz:data.dz,returning:f.returning,caught:f.caught});
  });
  function validFissionHit(data,shooter,target) {
    if(data.weapon!=='fission_disc')return true;
    const f=shooter._fissionFlight,now=Date.now();
    if(!f||f.caught||shooter.dead||now-f.lastAt>500||f.matchId!==shooter.matchId||f.hits.has(target.id)||
      data.bulletId!==`${f.id}:${f.returning?'return':'out'}:${target.id}`)return false;
    const dx=f.x-f.px,dy=f.y-f.py,dz=f.z-f.pz,len=dx*dx+dy*dy+dz*dz;
    const t=len?Math.max(0,Math.min(1,((target.x-f.px)*dx+(target.y-f.py)*dy+(target.z-f.pz)*dz)/len)):0;
    if(Math.hypot(target.x-f.px-t*dx,target.z-f.pz-t*dz)>2||Math.abs(target.y-f.py-t*dy)>2.5)return false;
    data.headshot=false;data.instakill=false;data.fatal=false;data.damageOverride=65;
    f.hits.add(target.id);return true;
  }

  socket.on('javelinFlight', data => {
    const p = players[socket.id], flight = p?._javelinFlight;
    if (!data || !flight || flight.id !== data.id || flight.exploded) return;
    const now = Date.now(), { id, x, y, z, dx, dy, dz, speed } = data;
    const exploded = data.exploded === true;
    if (now - flight.at > 8200 || ![x, y, z].every(Number.isFinite) ||
        Math.hypot(x - flight.x, y - flight.y, z - flight.z) > 10 + .1 * (now - flight.lastAt)) return;
    if (!exploded && (now - flight.lastAt < 40 || ![dx, dy, dz, speed].every(Number.isFinite) ||
        Math.hypot(dx, dy, dz) < .9 || Math.hypot(dx, dy, dz) > 1.1 || speed < 0 || speed > 100)) return;
    Object.assign(flight, { x, y, z, lastAt: now, exploded });
    emitToMatchExcept(p.matchId, socket.id, 'javelinFlight', { id, x, y, z, dx, dy, dz, speed, exploded });
  });

  function validJavelinHit(data, shooter, target) {
    if (shooter.isBot || data.weapon !== 'javelin_launcher' && data.weapon !== 'javelin_launcher_splash') return true;
    const flight = shooter._javelinFlight, direct = data.weapon === 'javelin_launcher';
    if (!flight?.exploded || flight.id !== data.bulletId || Date.now() - flight.lastAt > 600 ||
        target.id === shooter.id || flight.hits.has(target.id) || direct && flight.directHit) return false;
    const distance = Math.hypot(flight.x - target.x, flight.y - target.y, flight.z - target.z);
    if (!Number.isFinite(distance) || distance > (direct ? 3 : 7)) return false; // allow for body height and net interpolation
    flight.hits.add(target.id);
    if (direct) flight.directHit = true;
    return true;
  }

  // 🧊 A ball of ice went off: where, as far as it can have come, and only once. The others let theirs go off there too.
  socket.on('iceBurst', data => {
    const p = players[socket.id], shot = p?._counterShots?.get(data?.id), C = shot && coldOf(shot.weapon), now = Date.now();
    if (!C || shot.burst || shot.matchId !== p.matchId || ![data.x, data.y, data.z].every(near) || dist3(shot, data) > 5 + C.speed * (now - shot.at + 500) / 1000) return;
    shot.burst = { x: data.x, y: data.y, z: data.z, at: now, hits: new Set() };
    const n = Array.isArray(data.n) && data.n.length === 3 && data.n.every(v => Number.isFinite(v) && Math.abs(v) <= 1.01) ? data.n : undefined;
    emitToMatchExcept(p.matchId, socket.id, 'iceBurst', { id: data.id, x: data.x, y: data.y, z: data.z, n });
  });
  socket.on('iceBreak', () => {                          // they tapped themselves out of the ice
    const p = players[socket.id], now = Date.now(); if (!p || p.dead || !isFrozen(p) || now - p._frozenAt < FREEZE.leastMs) return;
    p._frozenUntil = now; p._freezeImmuneUntil = now + FREEZE.immuneMs; emitToMatchExcept(p.matchId, socket.id, 'thawed', { targetId: p.id });
  });

  socket.on('projectileIntercept', data => {
    const p = players[socket.id], owner = players[data?.rocketOwnerId];
    if (!p || !owner || p.matchId !== owner.matchId || p.matchId === HUB_MATCH) return;
    const cone = p._counterShots?.get(data.coneId), rocket = owner._counterShots?.get(data.rocketId);
    if (cone?.weapon !== 'traffic_cone' || rocket?.weapon !== 'rpg') return;
    if (cone.matchId !== p.matchId || rocket.matchId !== p.matchId) return;
    const now = Date.now();
    if (now - cone.at > 2500 || now - rocket.at > 2500 || ![data.x, data.y, data.z].every(Number.isFinite)) return;
    if ([cone, rocket].some(s => {
      const x = data.x-s.x, y = data.y-s.y, z = data.z-s.z, len = Math.hypot(s.dx, s.dy, s.dz);
      if (len < .001) return true;
      const along = (x*s.dx + y*s.dy + z*s.dz) / len;
      return along < -1 || along > 500 || Math.hypot(x-s.dx/len*along, y-s.dy/len*along, z-s.dz/len*along) > 1.5;
    })) return;
    p._counterShots.delete(data.coneId); owner._counterShots.delete(data.rocketId);
    emitToMatch(p.matchId, 'projectileIntercept', { coneId: data.coneId, rocketId: data.rocketId,
      ownerId: owner.id, x: data.x, y: data.y, z: data.z });
  });
  function tetherTarget(p,id){
    const target=players[id];
    return target&&target!==p&&!target.dead&&!target.boss&&target.matchId===p.matchId&&!blocksFriendlyFire(p,target)?target:null;
  }
  function shotNear(p,id,weapon,point,tolerance){
    const shot=p?._counterShots?.get(id);
    if(!shot||p.dead||shot.weapon!==weapon||shot.matchId!==p.matchId||Date.now()-shot.at>2000||![point.x,point.y,point.z].every(Number.isFinite))return false;
    const dx=point.x-shot.x,dy=point.y-shot.y,dz=point.z-shot.z,len=Math.hypot(shot.dx,shot.dy,shot.dz);
    const along=(dx*shot.dx+dy*shot.dy+dz*shot.dz)/len;
    return along>=-1&&along<=(weapon==='harpoon_gun'?62:44)&&Math.hypot(dx-shot.dx*along/len,dy-shot.dy*along/len,dz-shot.dz*along/len)<=tolerance;
  }
  socket.on('swapGunHit',data=>{
    const p=players[socket.id],target=p&&tetherTarget(p,data?.targetId);
    if(!target||shielded(target)||!shotNear(p,data.id,'swap_gun',target,2.6))return;
    p._counterShots.delete(data.id);
    const a={id:p.id,x:target.x,y:target.y,z:target.z,fromBot:!!target.isBot};
    const b={id:target.id,x:p.x,y:p.y,z:p.z,fromBot:false};
    const until=Date.now()+150;
    Object.assign(p,{x:a.x,y:a.y+(a.fromBot ? .65 : 0),z:a.z,_swapIgnoreMoveUntil:until});
    Object.assign(target,{x:b.x,y:b.y-(target.isBot ? .65 : 0),z:b.z,_swapIgnoreMoveUntil:until});
    emitToMatch(p.matchId,'weaponSwap',{positions:[a,b]});
  });
  socket.on('harpoonLatch',data=>{
    const p=players[socket.id];
    if(!p||!data||p._harpoons?.get(data.id)!==null||!shotNear(p,data.id,'harpoon_gun',data,.8))return;
    const target=tetherTarget(p,data.targetId),point={x:data.x,y:data.y,z:data.z};
    if(data.targetId&&(!target||dist3(target,point)>3.4))return;
    const tether={id:data.id,point,targetId:target?.id,offset:target?{x:point.x-target.x,y:point.y-target.y,z:point.z-target.z}:null,tripped:new Set()};
    p._harpoons.set(data.id,tether);
    emitToMatch(p.matchId,'harpoonState',{id:data.id,ownerId:p.id,point,targetId:target?.id});
    pullHarpoonTarget(p,tether,target);
  });
  socket.on('harpoonRecall',data=>{
    const p=players[socket.id];if(!p||!data?.id||!p._harpoons?.delete(data.id))return;
    p._counterShots?.delete(data.id);
    emitToMatch(p.matchId,'harpoonState',{id:data.id,ownerId:p.id});
  });
  // The hit itself yanks them once. The winch (R) then drags them all the way to the shooter, so it sends WHERE to, not just which way.
  function pullHarpoonTarget(p,h,target,winch){
    const now=Date.now();
    if(!target||p.dead||now<(h.nextReel||0)||dist3(p,target)>72||shielded(target))return;
    h.nextReel=now+400;const to=target.isBot?target.ownerId:target.id,botId=target.isBot?target.id:undefined;
    if(winch)return io.to(to).emit('harpoonHaul',{botId,x:p.x,y:p.y-1.65,z:p.z});
    const dx=p.x-target.x,dz=p.z-target.z,len=Math.hypot(dx,dz)||1;
    io.to(to).emit('grapplePulled',{botId,x:dx/len,z:dz/len,force:34,harpoon:true});
  }
  socket.on('harpoonReel',data=>{
    const p=players[socket.id],h=p?._harpoons?.get(data?.id);
    if(h&&p.weaponId==='harpoon_gun')pullHarpoonTarget(p,h,tetherTarget(p,h.targetId),true);
  });
  socket.on('harpoonTrip',data=>{
    const p=players[socket.id],h=p?._harpoons?.get(data?.id),target=p&&tetherTarget(p,data?.targetId);
    if(!h||!target||p.dead||h.id!==data.id||target.id===h.targetId||h.tripped.has(target.id)||shielded(target))return;
    const end=h.targetId&&tetherTarget(p,h.targetId),q=end?{x:end.x+h.offset.x,y:end.y+h.offset.y,z:end.z+h.offset.z}:h.point;
    const sy=p.y-.4,dx=q.x-p.x,dy=q.y-sy,dz=q.z-p.z,den=dx*dx+dy*dy+dz*dz;
    if(den<.04||den>72**2)return;
    const ty=target.y-(target.isBot ? .35 : 1),t=Math.max(0,Math.min(1,((target.x-p.x)*dx+(ty-sy)*dy+(target.z-p.z)*dz)/den));
    if(Math.hypot(target.x-p.x-t*dx,ty-sy-t*dy,target.z-p.z-t*dz)>1.4)return;
    h.tripped.add(target.id);emitToMatch(p.matchId,'harpoonTripped',{id:target.id});
  });

  // 🌀 Riftmaker: the thrown core. Only relayed; the thrower's client does the healing (healSelf) and the extra damage.
  socket.on('riftCore', data => {
    const p = players[socket.id];
    if (!p || p.dead || !data || Date.now() - (p._riftAt || 0) < 2000) return;
    const values = ['x', 'y', 'z', 'dx', 'dy', 'dz'].map(k => data[k]);
    if (!values.every(Number.isFinite) || values.some(v => Math.abs(v) > 10000)) return;
    const length = Math.hypot(data.dx, data.dy, data.dz);
    if (length < .5 || length > 1.5) return;
    p._riftAt = Date.now();
    emitToMatch(p.matchId, 'riftCore', { ownerId: p.id, x: data.x, y: data.y, z: data.z, dx: data.dx / length, dy: data.dy / length, dz: data.dz / length });
  });

  socket.on('hellfireCore', data => {
    const p=players[socket.id];
    if(!canUseHellfire(p)||p.dead||!data)return;
    const values=['x','y','z','dx','dy','dz'].map(k=>data[k]);
    if(!values.every(Number.isFinite)||values.some(v=>Math.abs(v)>10000))return;
    const length=Math.hypot(data.dx,data.dy,data.dz);
    if(length<.5||length>1.5)return;
    const remaining=p._hellfireCores??3;if(remaining<=0)return;
    p._hellfireCores=remaining-1;
    emitToMatch(p.matchId,'hellfireCore',{ownerId:p.id,remaining:p._hellfireCores,
      x:data.x,y:data.y,z:data.z,dx:data.dx/length,dy:data.dy/length,dz:data.dz/length});
  });

  // 🕳️ Black Hole Seed: the thrower's client simulates and damages; everyone else only needs to see it and be pulled.
  // Swap Gun portals: the shooter opens one on a wall; the others only draw it (each client moves its own player through it).
  socket.on('swapPortal', data => {
    const p = players[socket.id];
    if (!p || p.dead || !p.matchId || p.matchId === 'lobby' || p.matchId === HUB_MATCH || p.weaponId !== 'swap_gun' || !data) return;
    const ny = Number.isFinite(data.ny) ? data.ny : 0;
    const v = [data.x, data.y, data.z, data.nx, data.nz];
    if (!v.every(Number.isFinite) || Math.abs(data.nx) > 1.01 || Math.abs(data.nz) > 1.01 || Math.abs(ny) > 1.01) return;
    if (Math.hypot(data.x - p.x, data.z - p.z) > 60) return;                 // a swap shot flies 42 m
    const now = Date.now();
    if (now - (p._swapPortalAt || 0) < 300) return;
    p._swapPortalAt = now;
    emitToMatchExcept(p.matchId, p.id, 'swapPortal', { ownerId: p.id, x: data.x, y: data.y, z: data.z, nx: data.nx, ny, nz: data.nz });
  });

  socket.on('blackHole', data => {
    const p = players[socket.id];
    if (!p || p.dead || !p.matchId || !data) return;
    const v = [data.x, data.y, data.z];
    if (!v.every(Number.isFinite) || v.some(n => Math.abs(n) > 10000)) return;
    const now = Date.now();
    if (now - (p._blackHoleAt || 0) < 3000) return;
    p._blackHoleAt = now;
    emitToMatch(p.matchId, 'blackHole', { ownerId: p.id, x: data.x, y: data.y, z: data.z, sputnik: data.sputnik === true });
  });

  // Destructible identities are deterministic; relay only inside the shooter's match.
  socket.on('mapPropDestroyed', (data) => {
    const p = players[socket.id];
    if (!p || p.dead || !p.matchId || !data) return;
    const mapName = String(data.mapName || ''), propId = String(data.propId || '');
    if (!/^[a-z0-9_]{1,40}$/.test(mapName) || !propId.startsWith(mapName + ':') || propId.length > 80 || !/^[a-z0-9_]+:-?\d+(?:\.\d+)?:-?\d+(?:\.\d+)?$/.test(propId)) return;
    const now = Date.now();
    if (!p._propWindow || now - p._propWindow > 1000) { p._propWindow = now; p._propCount = 0; }
    if (++p._propCount > 32) return;
    emitToMatchExcept(p.matchId, socket.id, 'mapPropDestroyed', { mapName, propId, ownerId: socket.id });
  });
  socket.on('mapStructureSync', data => {
    const p=players[socket.id], round=Number(data?.round);
    if (!Number.isSafeInteger(round) || round<1 || round>10000) return;
    const state=mapStructureRoom(p,String(data?.mapName || ''));
    if(!state) return;
    if(round>state.round && socket.id===state.hostId) {
      state.round=round;state.hp={};
      emitToMatch(p.matchId,'mapStructureState',{mapName:state.mapName,round,reset:true,hp:{}});
    } else socket.emit('mapStructureState',{mapName:state.mapName,round:state.round,reset:true,hp:state.hp});
  });
  socket.on('mapStructureHit', data => {
    const p=players[socket.id];
    if(!p || p.dead) return;
    const state=mapStructureRoom(p,String(data?.mapName || ''));
    const id=String(data?.structureId || ''), parsed=/^(wood|support|wall):(\d{1,3})$/.exec(id);
    const damage=Number(data?.damage), maxDamage=WEAPON_DAMAGE[String(data?.weaponId || '')];
    if(!state || data?.round!==state.round || !parsed || Number(parsed[2])>=64 || !Number.isFinite(damage) || damage<=0 || !Number.isFinite(maxDamage) || maxDamage<=0 || damage>maxDamage) return;
    const now=Date.now();
    if(!p._structureWindow || now-p._structureWindow>1000){p._structureWindow=now;p._structureHits=0;}
    if(++p._structureHits>240) return;
    const hp=state.hp[id] ?? STRUCTURE_HP[parsed[1]];
    if(hp<=0) return;
    state.hp[id]=Math.max(0,hp-damage);
    emitToMatch(p.matchId,'mapStructureState',{mapName:state.mapName,round:state.round,hp:{[id]:state.hp[id]}});
  });

  socket.on('flameAirBlast', data=>{
    const p=players[socket.id],now=Date.now();
    if(!p||p.dead||p.weaponId!=='flamethrower'||p.matchId==='lobby'||p.matchId===HUB_MATCH||!data||
      ![data.dx,data.dy,data.dz].every(Number.isFinite)||!Array.isArray(data.targets)||data.targets.length>64||now-(p._flameBlastAt||0)<4000)return;
    const length=Math.hypot(data.dx,data.dy,data.dz);if(length<.9||length>1.1)return;
    p._flameBlastAt=now;
    const dx=data.dx/length,dy=data.dy/length,dz=data.dz/length;
    for(const id of new Set(data.targets)){
      const target=players[id];
      if(!target||target===p||target.dead||target.matchId!==p.matchId||blocksFriendlyFire(p,target))continue;
      const x=target.x-p.x,y=(target.y||0)-(p.y||0),z=target.z-p.z,dist=Math.hypot(x,y,z);
      if(dist<.05||dist>9.75||(x*dx+y*dy+z*dz)/dist<.55)continue;
      const force=28*(.4+.6*Math.max(0,1-dist/9));
      io.to(target.isBot?target.ownerId:target.id).emit('airBlasted',{
        ...(target.isBot?{botId:target.id}:{}),shooterId:p.id,flameImpulse:{x:dx*force,y:dy*force,z:dz*force}});
    }
    emitToMatchExcept(p.matchId,p.id,'flameAirPuff',{x:p.x,y:p.y,z:p.z,dx,dy,dz});
  });

  socket.on('airBlast', (data) => {
    const shooter = players[socket.id];
    const target = players[String(data?.targetId || '')];
    const crowdClear = data?.weapon === 'bat_crowd_clear';
    const comboLaunch = data?.weapon === 'combo_launch' && canUseHellfire(shooter);   // a melee combo's launch (the sledge's spin sends you both ~9 m up): far harder than a blast, and the combos are archived for everyone but admin
    if (!shooter || shooter.dead || !target || target.dead || (target.isBot && !crowdClear && !comboLaunch)) return;
    if (shooter.matchId !== target.matchId) return;
    if (blocksFriendlyFire(shooter, target)) return;
    const dx = Number(data?.x) || 0;
    const dz = Number(data?.z) || 0;
    const len = Math.hypot(dx, dz);
    if (!Number.isFinite(len) || len < 0.01) return;
    const dist = dist3(shooter, target);
    if (dist > (crowdClear ? 5 : 15)) return;
    io.to(target.isBot ? target.ownerId : target.id).emit('airBlasted', {
      ...(target.isBot ? { botId:target.id } : {}),
      shooterId: shooter.id,
      x: Math.max(-1, Math.min(1, dx / len)),
      z: Math.max(-1, Math.min(1, dz / len)),
      y: Math.max(0, Math.min(comboLaunch ? 24 : 14, Number(data?.y) || 0)),
      force: Math.max(0, Math.min(comboLaunch ? 46 : 34, Number(data?.force) || 0)),
      ...(comboLaunch ? { big: true } : {}),
    });
  });

  socket.on('grapplePull', (data) => {
    const shooter = players[socket.id];
    const target = players[String(data?.targetId || '')];
    const chainMaul = data?.weapon === 'chain_hammer';
    if (!shooter || shooter.dead || !target || target.dead || (target.isBot && !chainMaul)) return;
    if (shooter.matchId !== target.matchId) return;
    if (blocksFriendlyFire(shooter, target)) return;
    const dx = Number(data?.x) || 0;
    const dz = Number(data?.z) || 0;
    const len = Math.hypot(dx, dz);
    if (!Number.isFinite(len) || len < 0.01) return;
    const dist = dist3(shooter, target);
    if (dist > (chainMaul ? 12 : 38)) return;
    io.to(target.isBot ? target.ownerId : target.id).emit('grapplePulled', {
      ...(target.isBot ? { botId: target.id } : {}),
      shooterId: shooter.id,
      x: Math.max(-1, Math.min(1, dx / len)),
      z: Math.max(-1, Math.min(1, dz / len)),
      force: Math.max(0, Math.min(26, Number(data?.force) || 0)),
    });
  });

  // ☢️ The whole match sees a Tactical Nuke. The dropper's client deals the hits; this only tells everybody else where the cloud goes up.
  socket.on('trowelWall', d => {                        // 🧱 the Trowel's brick wall: the others build the same one
    const p = players[socket.id];
    if (!p || p.dead || !p.matchId || p.matchId === 'lobby' || !d || !['x', 'z', 'eye', 'yaw'].every(k => Number.isFinite(d[k]) && Math.abs(d[k]) < 10000)) return;
    if (!Number.isInteger(d.mask) || d.mask < 1 || d.mask > 0x3ffff || !Number.isInteger(d.seq) || Date.now() - (p._wallAt || 0) < 4000) return;
    p._wallAt = Date.now();
    emitToMatchExcept(p.matchId, socket.id, 'trowelWall', { id: socket.id, x: d.x, z: d.z, eye: d.eye, yaw: d.yaw, mask: d.mask, seq: d.seq });
  });
  socket.on('trowelHit', d => {                         // knocked loose with a Trowel, or frozen: the others do the same to their copy
    const p = players[socket.id];
    if (!p || p.dead || !p.matchId || p.matchId === 'lobby' || !d || typeof d.owner !== 'string' || d.owner.length > 40 || !Number.isInteger(d.seq)) return;
    if (d.op === 'loose' ? d.dir !== 1 && d.dir !== -1 : d.op !== 'freeze' || !Number.isFinite(d.t) || d.t < 0 || d.t > 60) return;
    if (Date.now() - (p._wallHitAt || 0) < 100) return;
    p._wallHitAt = Date.now();
    emitToMatchExcept(p.matchId, socket.id, 'trowelHit', { owner: d.owner, seq: d.seq, op: d.op, dir: d.dir, t: d.t });
  });
  socket.on('hwacha', data => {                          // 🏹 admin hwacha: the others draw the cart (its arrows are ordinary 'shoot's)
    const p = players[socket.id];
    if (!p || !p.matchId || p.matchId === 'lobby' || !data || !users[p.account]?.isAdmin) return;
    if (data.on === true && !['x', 'y', 'z', 'yaw'].every(k => Number.isFinite(data[k]) && Math.abs(data[k]) < 10000)) return;
    emitToMatchExcept(p.matchId, socket.id, 'hwacha', { id: socket.id, on: data.on === true, x: data.x, y: data.y, z: data.z, yaw: data.yaw });
  });
  socket.on('vehState', d => {                          // vehicles and manned guns: relay where it is; remember its armour
    const p = players[socket.id];
    if (!p || !p.matchId || p.matchId === 'lobby' || !d) return;
    const full = VEHICLE_HP[d.kind];
    if (!full || !Number.isInteger(d.i) || d.i < 0 || d.i > 199 || !['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'ty', 'tp', 'hp'].every(k => Number.isFinite(d[k]) && Math.abs(d[k]) < 10000)) return;
    const on = d.on === true && !p.dead;
    if (!on) p._veh = null;
    else if (p._veh && p._veh.i === d.i) p._veh.at = Date.now();
    else p._veh = { i: d.i, hp: Math.max(0, Math.min(full, d.hp)), at: Date.now() };
    emitToMatchExcept(p.matchId, socket.id, 'vehState', { id: socket.id, i: d.i, kind: d.kind, on, x: d.x, y: d.y, z: d.z, yaw: d.yaw, pitch: d.pitch, roll: d.roll,
      ty: d.ty, tp: d.tp, gun: typeof d.gun === 'string' ? d.gun.slice(0, 24) : '', hp: d.hp, dead: d.dead === true,
      cruise: d.kind === 'osprey' && d.cruise === true, tilt: d.kind === 'osprey' && Number.isFinite(d.tilt) ? Math.max(0, Math.min(1, d.tilt)) : 0 });
  });
  socket.on('heliState', data => {                       // 🚁 admin gunship: the others draw a helicopter round its pilot
    const p = players[socket.id];
    if (!p || !p.matchId || p.matchId === 'lobby' || !data || !users[p.account]?.isAdmin) return;
    if (data.on === true && Date.now() - (p._heliAt || 0) < 500) return;
    p._heliAt = Date.now();
    emitToMatchExcept(p.matchId, socket.id, 'heliState', { id: socket.id, on: data.on === true });
  });

  socket.on('tacNuke', data => {
    const p = players[socket.id];
    if (!p || !p.matchId || p.matchId === 'lobby' || p.matchId === HUB_MATCH || !data) return;
    if (![data.x, data.z].every(v => Number.isFinite(v) && Math.abs(v) < 1000) || Date.now() - (p._nukeAt || 0) < 3000) return;
    p._nukeAt = Date.now();
    const delay = Math.max(0, Math.min(10000, Number(data.delay) || 5000)), match = p.matchId, { x, z } = data, weapon = Object.hasOwn(BIG_BOMBS, data.weapon) ? data.weapon : 'tac_nuke', { fallout } = BIG_BOMBS[weapon];
    emitToMatchExcept(match, socket.id, 'tacNuke', { x, z, delay, weapon, ownerId: socket.id });
    if (!fallout) return;
    // ☢️ Inside the ring the dropper's own hits kill. Everyone farther out takes a dose of radiation (radiation.apply skips the dropper's team).
    setTimeout(() => {
      if (players[socket.id] !== p || p.matchId !== match) return;
      for (const t of Object.values(players)) if (t.matchId === match && !shielded(t) && Math.hypot(t.x - x, t.z - z) > fallout) radiation.apply(t, p);
    }, delay);
  });

  socket.on('satchelEvent', data => {
    const p = players[socket.id];
    if (!p || !p.matchId || p.matchId === HUB_MATCH || !data) return;
    if (!p._satchelIds) p._satchelIds = new Set();
    if (data.action === 'clear') {
      p._satchelIds.clear();
      emitToMatchExcept(p.matchId, socket.id, 'satchelEvent', { action:'clear', ownerId:p.id });
      return;
    }
    if (p.dead && data.action !== 'stick') return;
    if (data.action === 'throw') {
      const coords = [data.x,data.y,data.z,data.dx,data.dy,data.dz];
      if (!coords.every(Number.isFinite) || Math.hypot(data.x-p.x,data.y-p.y,data.z-p.z) > 3) return;
      const len = Math.hypot(data.dx,data.dy,data.dz), id = String(data.id || '');
      const unlimited = !!(users[p.account]?.isAdmin && p._adminInfiniteAmmo);
      if (len < .01 || id.length > 100 || !id.startsWith(`satchel_${socket.id}_`) || (!unlimited && p._satchelIds.size >= 3)) return;   // three out at a time (the client's `uses`)
      const now = Date.now();
      if (now - (p._satchelThrownAt || 0) < 800) return;
      p._satchelThrownAt = now; p._satchelIds.add(id);
      emitToMatchExcept(p.matchId, socket.id, 'satchelEvent', { action:'throw', ownerId:p.id, id,
        x:data.x,y:data.y,z:data.z,dx:data.dx/len,dy:data.dy/len,dz:data.dz/len });
    } else if (data.action === 'stick' && p._satchelIds.has(data.id)) {
      const rotation = data.rotation;
      if (![data.x,data.y,data.z,rotation?.x,rotation?.y,rotation?.z,rotation?.w].every(Number.isFinite)) return;
      const qLength = Math.hypot(rotation.x,rotation.y,rotation.z,rotation.w);
      if (qLength < .01 || qLength > 2) return;
      const targetId = data.targetId ? String(data.targetId) : null;
      if (targetId) {
        const target = players[targetId], offset = data.offset;
        if (!target || target.dead || target.matchId !== p.matchId || blocksFriendlyFire(p,target)) return;
        if (![offset?.x,offset?.y,offset?.z].every(Number.isFinite) || Math.hypot(offset.x,offset.y,offset.z) > 3) return;
        if (Math.hypot(data.x-target.x,data.y-(target.y||0),data.z-target.z) > 4) return;
      }
      emitToMatchExcept(p.matchId,socket.id,'satchelEvent',{ action:'stick',ownerId:p.id,id:data.id,
        x:data.x,y:data.y,z:data.z,targetId,part:data.part === 'shield' ? 'shield' : 'body',offset:targetId ? data.offset : null,
        rotation:{ x:rotation.x/qLength,y:rotation.y/qLength,z:rotation.z/qLength,w:rotation.w/qLength } });
    } else if (data.action === 'detonate' && p._satchelIds.size) {
      p._satchelIds.clear();
      emitToMatchExcept(p.matchId, socket.id, 'satchelEvent', { action:'detonate', ownerId:p.id });
    }
  });

  // 🔱 Throw Spear: a spear that lands stays, and everyone has to see it and bump into it. The thrower's client works out where it
  // ended; this checks that it is a plausible spear of theirs and tells the rest. (It may land after its owner has died: still theirs.)
  socket.on('spearPlant', data => {
    const p = players[socket.id];
    if (!p || !p.matchId || p.matchId === HUB_MATCH || !data) return;
    const v = [data.x, data.y, data.z, data.dx, data.dy, data.dz, data.floorY];
    if (!v.every(Number.isFinite) || v.slice(0, 3).some(n => Math.abs(n) > 10000)) return;
    const len = Math.hypot(data.dx, data.dy, data.dz), id = String(data.id || '');
    if (len < .01 || id.length > 100 || !id.startsWith(`spear_${socket.id}_`)) return;
    const now = Date.now();
    if (now - (p._spearPlantedAt || 0) < 150) return;
    p._spearPlantedAt = now;
    emitToMatchExcept(p.matchId, socket.id, 'spearPlant', { ownerId: p.id, id, x: data.x, y: data.y, z: data.z,
      dx: data.dx / len, dy: data.dy / len, dz: data.dz / len, floorY: data.floorY, trident: data.trident === true });
  });

  socket.on('hit', (data) => {
    if (!data || typeof data !== 'object') return;
    data.weapon = text(data.weapon, 48); data.bulletId = text(data.bulletId, 160);      // (both are passed on to the others)
    if(data.weapon==='supernova')return;
    if(data.weapon==='flare'||data.weapon==='flare_burn')return;
    if(data.weapon==='flamethrower_burn')return;
    if(data.weapon==='rad_pulse_dot')return;
    if(data.weapon==='swap_gun')return;
    const target  = players[data.targetId];
    const shooter = players[socket.id];
    if(hellfireWeapon(data.weapon)&&!canUseHellfire(shooter))return;
    if(data.weapon==='omega_pistol'&&(!canUseHellfire(shooter)||!shooter._omegaPermit||Date.now()>shooter._omegaPermit))return;
    if (!target || !shooter || target.dead || target.isBot) return;
    if(target.id===shooter.id)return;
    // airBlast and grapplePull both have this line; the two handlers that
    // actually deal gunfire did not. blocksFriendlyFire is not a substitute —
    // it returns false (allow) when the two are in different matches, so a
    // stranger could shoot into someone else's private duel from the menu.
    if (shooter.matchId !== target.matchId) return;
    if (blocksFriendlyFire(shooter, target)) return;
    if (!validJavelinHit(data, shooter, target)) return;
    if (!validFissionHit(data, shooter, target)) return;
    if (!validIceHit(data, shooter, target)) return;
    if(data.weapon==='flamethrower'){data.headshot=false;data.instakill=false;}
    const dmg = serverHitDamage(data, shooter, target);
    if (tryDeflectPlayerHit(data, shooter, target, dmg)) return;
    if (shielded(target)) {
      socket.emit('damageGuarded', {targetId:target.id,bulletId:data.bulletId});
      return;
    }
    // In a vehicle: the armour takes it (their screen keeps the count) until this side has seen it used up
    if (target._veh && Date.now() - target._veh.at < 3000 && target._veh.hp > 0 && (!Object.hasOwn(BIG_BOMBS, data.weapon) || dmg < 400)) {      // (no armour is thick enough for the big bombs; their shock wave, farther out, is for the armour)
      target._veh.hp -= dmg;
      io.to(target.id).emit('vehicleHit', { dmg, shooterId: socket.id });
      return;
    }
    coldHit(shooter, target, data.weapon);
    if(data.weapon==='flamethrower'&&!flames.contact(target,shooter))return;
    const hpBefore = target.hp;
    applySewerumDamage(target, dmg);
    if(data.weapon==='rad_pulse'&&dmg>0)radiation.apply(target,shooter);
    creditFfaDamage(shooter, hpBefore - target.hp);
    // shooterId: the victim's screen points an arc at whoever fired (#36)
    const killTags = cleanKillTags(data.tags);
    emitToMatch(target.matchId, 'playerHit', { targetId: target.id, hp: target.hp, dealt: hpBefore - target.hp, environmentSeq: target.environmentSeq || 0, bulletId: data.bulletId, shooterId: socket.id, weapon: data.weapon, headshot: !!data.headshot, shattered: !!data._shattered, tags: killTags, skin: cleanSkinId(data.skin, shooter) });
    if (target.hp <= 0) {
      target.dead = true; target.deaths++; shooter.kills++;
      shooter.matchKills = (shooter.matchKills || 0) + 1;
      const account = users[shooter.account];
      if (data.headshot === true && data.bulletId && hpBefore > 0 && account && !account.isAdmin && users[target.account] && shooter.account !== target.account &&
          shooter.matchMode && shooter.matchId !== HUB_MATCH && shooter.matchId !== 'lobby' && Object.hasOwn(WEAPON_DAMAGE, data.weapon) &&
          !PRESTIGE_WRAP.ownsPrestigeWrap(account, PRESTIGE_WRAP.IDS.deadeye)) {
        if (PRESTIGE_WRAP.recordHeadshot(account, data.weapon)) {
          saveUsers();
          io.to(socket.id).emit('prestigeWrapUnlocked', PRESTIGE_WRAP.IDS.deadeye);
        } else saveUsersSoon();
      }
      emitToMatch(target.matchId, 'playerDied', { targetId: target.id, killerId: socket.id, weapon: data.weapon, headshot: !!data.headshot, tags: killTags, skin: cleanSkinId(data.skin, shooter) });
      // Respawn is triggered by the client sending 'readyRespawn' after loadout selection
    }
  });

  // Allow hitting bots (client detected)
  socket.on('hitBot', (data) => {
    if(data?.weapon==='supernova')return;
    if (!data || typeof data !== 'object') return;
    data.weapon = text(data.weapon, 48); data.bulletId = text(data.bulletId, 160);
    if(data.weapon==='flare'||data.weapon==='flare_burn')return;
    if(data.weapon==='flamethrower_burn')return;
    if(data.weapon==='rad_pulse_dot')return;
    if(data.weapon==='swap_gun')return;
    const bot     = players[data.botId];
    const requestedKiller = data.killerId ? players[data.killerId] : null;
    const shooter = requestedKiller && requestedKiller.isBot && requestedKiller.ownerId === socket.id
      ? requestedKiller
      : players[socket.id];
    if (!bot || !bot.isBot || bot.dead || !shooter) return;
    if(bot.id===shooter.id)return;
    if(hellfireWeapon(data.weapon)&&!canUseHellfire(shooter))return;
    if(data.weapon==='omega_pistol'&&(!canUseHellfire(shooter)||!shooter._omegaPermit||Date.now()>shooter._omegaPermit))return;
    if (shooter.matchId !== bot.matchId) return;
    if (blocksFriendlyFire(shooter, bot)) return;
    if (!validJavelinHit(data, shooter, bot)) return;
    if (!validFissionHit(data, shooter, bot)) return;
    if (!validIceHit(data, shooter, bot)) return;
    if(data.weapon==='flamethrower'){data.headshot=false;data.instakill=false;data.fatal=false;}
    let dmg = serverHitDamage(data, shooter, bot);
    coldHit(shooter, bot, data.weapon);
    // The shooter's client already saw this bot die (#48). Client and server work damage out
    // differently (their own tables, zone bonuses, positions), and with other real players in
    // the match a kill that stays on one screen leaves a frozen, unkillable bot on everyone else's.
    if (data.fatal && data.instakill && !bot.boss) dmg = bot.hp;
    if (bot.boss && !(data.reflectedDamage && shooter.weaponId==='katana')) {
      dmg = Math.min(dmg, BOSS_HIT_CAP);
      // How hard it is to hurt depends on the phase it is in (its health when the hit lands): the last one is by far the toughest. And while it is deflecting (the client says so with 'bossShield') almost nothing gets through.
      const frac = bot.bossMax > 0 ? bot.hp / bot.bossMax : 1;
      dmg = dmg * (frac > 0.66 ? BOSS_PHASE_MULT[1] : frac > 0.33 ? BOSS_PHASE_MULT[2] : BOSS_PHASE_MULT[3]);
      if (Date.now() < (bot.bossShieldUntil || 0)) dmg *= BOSS_SHIELD_MULT;
      dmg = dmg > 0 ? Math.max(1, Math.round(dmg)) : 0;
    }
    if(data.weapon==='flamethrower'&&!flames.contact(bot,shooter))return;
    const botHpBefore = bot.hp;
    bot.hp = Math.max(0, bot.hp - dmg);
    if(data.weapon==='rad_pulse'&&dmg>0)radiation.apply(bot,shooter);
    // Only what the PLAYER dealt counts -- not a friendly bot they own.
    if (shooter === players[socket.id]) creditFfaDamage(shooter, botHpBefore - bot.hp);
    // shooterId: the host must not count another player's kill of its bot as its own (#48)
    const killTags = cleanKillTags(data.tags);
    emitToMatch(bot.matchId, 'playerHit', { targetId: bot.id, hp: bot.hp, dealt: botHpBefore - bot.hp, bulletId: data.bulletId, shooterId: shooter.id, weapon: data.weapon, headshot: !!data.headshot, reflected: !!data.reflectedDamage, shattered: !!data._shattered, tags: killTags, skin: cleanSkinId(data.skin, shooter) });
    if (bot.hp <= 0) {
      bot.dead = true; bot.deaths++; shooter.kills++;
      if (shooter === players[socket.id]) shooter.matchKills = (shooter.matchKills || 0) + 1;
      emitToMatch(bot.matchId, 'playerDied', { targetId: bot.id, killerId: shooter.id, weapon: data.weapon, headshot: !!data.headshot, tags: killTags, skin: cleanSkinId(data.skin, shooter) });
      setTimeout(() => {
        if (!bot.dead) return; // already respawned via forceRespawnBot (elim round restart)
        if (bot.matchMode === 'underworld') return;
        respawnBot(bot);
        // autoRespawn flag — client ignores this for elim modes
        emitToMatch(bot.matchId, 'playerRespawned', { ...shown(bot), autoRespawn: true });
      }, RESPAWN_DELAY);
    }
  });

  // ── 👥 Several real players in a team match (#48) ─────────────────────
  // A death the client settled itself: a bot's bullet, a hazard. The client and the server
  // work bot damage out differently, so the server can think you're alive when your own
  // screen already says you're dead — and then nobody else ever hears of it.
  socket.on('iDied', (data) => {
    const p = players[socket.id];
    if (!p || p.dead) return;
    const k = players[String(data?.killerId || '')];
    const killer = k && k.id !== p.id && k.matchId === p.matchId ? k : null;
    p.hp = 0; p.dead = true; p.deaths++;
    if (killer) killer.kills++;
    const weapon = typeof data?.weapon === 'string' ? data.weapon.slice(0, 64) : null;
    const causeRaw = typeof data?.cause === 'string' ? data.cause : '';
    const cause = causeRaw === 'fall' || causeRaw === 'ringout' ? causeRaw : null;
    emitToMatch(p.matchId, 'playerDied', { targetId: p.id, killerId: killer ? killer.id : null, weapon, cause, tags: cleanKillTags(data?.tags), headshot: !!data?.headshot, told: true });      // (told: whoever died said so, and has long since seen to it)
  });
  // The host's bots' shots, for the other players' clients to fly through their own hitbox
  // test (the one the host runs on itself) — so a dodge counts on the dodger's screen.
  socket.on('botShots', (shots) => {
    const me = players[socket.id];
    if (!me || !Array.isArray(shots)) return;
    const num = v => (Number.isFinite(+v) ? +v : null);
    const out = [];
    for (const s of shots.slice(0, 60)) {
      const b = s && players[s.id];
      if (!b || !b.isBot || b.ownerId !== socket.id || b.dead) continue;
      const o = (s.o || []).map(num), d = (s.d || []).map(num);
      if (o.length !== 3 || d.length !== 3 || o.includes(null) || d.includes(null)) continue;
      supernova.recordShot(b,{x:o[0],y:o[1],z:o[2],dx:d[0],dy:d[1],dz:d[2],weapon:s.w});
      out.push({ id: b.id, o, d, w: String(s.w || '').slice(0, 32), s: Math.min(1000, Math.max(10, num(s.s) || 120)) });
    }
    if (out.length) emitToMatchExcept(me.matchId, socket.id, 'botShots', out);
  });
  // The host's word on the match — a round, the team score, the end. Relayed as-is to
  // the rest of the room with who sent it; clients only take it from their match's host.
  socket.on('adminTestSettings', data => {
    const p = players[socket.id];
    if (!p || !users[p.account]?.isAdmin || !data) return;
    p._adminInfiniteAmmo = data.infiniteAmmo === true;
    p._adminUnlimitedTime = data.unlimitedTime === true;
    broadcastAdminMatchTime(p.matchId);
  });

  socket.on('matchEvent', (evt) => {
    const me = players[socket.id];
    if (!me || me.matchId === 'lobby' || me.matchId === HUB_MATCH) return;   // matches only, not the menus or the hub
    if (!evt || typeof evt !== 'object') return;
    // A final replay includes two actors' position samples; ordinary score events stay small.
    const maxBytes = evt.t === 'end' ? 16384 : 2000;
    if (JSON.stringify(evt).length > maxBytes) return;
    if (evt.finale && (!Array.isArray(evt.finale.frames) || evt.finale.frames.length > 11)) return;
    emitToMatchExcept(me.matchId, socket.id, 'matchEvent', { from: socket.id, evt });
  });

  socket.on('environmentDamage', (data) => {
    const p = players[socket.id];
    if (!p || p.dead || p.matchMode === 'range' || p.matchId === 'lobby' || p.matchId === HUB_MATCH) return;
    if (!data || data.sourceId===p.id || !Number.isSafeInteger(data.seq) || data.seq <= (p.environmentSeq || 0)) return;
    if (data.matchId != null && data.matchId !== p.matchId) return;
    if (!Number.isFinite(data.amount) || data.amount <= 0 || data.amount > maxHpForMode(p.matchMode) + SEWERUM.capacity) return;
    p.environmentSeq = data.seq;
    applySewerumDamage(p, data.amount);
    emitToMatch(p.matchId, 'playerHit', { targetId:p.id,hp:p.hp,environmentSeq:p.environmentSeq,healthEvent:'environment',bulletId:null });
    if (p.hp <= 0) {
      p.dead = true; p.deaths++;
      const weapon = typeof data.source === 'string' ? data.source.slice(0,64) : 'hazard';
      emitToMatch(p.matchId,'playerDied',{targetId:p.id,killerId:null,weapon});
    }
  });

  socket.on('useSewerum', () => {
    const p = players[socket.id];
    if (!p || p.dead || !p.matchId || p.matchId === 'lobby' || p.matchId === HUB_MATCH) return;
    const account = users[p.account];
    const allowed = account?.isAdmin || account?.purchased?.includes('sewerum') || p.matchMode === 'range';
    const unlimited = !!(account?.isAdmin && p._adminInfiniteAmmo);
    const accepted = !!allowed && SEWERUM.activate(p, Date.now(), unlimited);
    sendSewerumState(p, accepted);
  });

  socket.on('healSelf', (data) => {
    const p = players[socket.id];
    if (!p || p.dead) return;
    const amount = Math.max(0, Math.min(150, Number(data.amount) || 0));
    p.hp = Math.min(maxHpFor(p), p.hp + amount);
    emitToMatch(p.matchId, 'playerHit', { targetId: p.id, hp: p.hp, environmentSeq: p.environmentSeq || 0, healthEvent: 'heal', bulletId: null });
  });

  // You are the juggernaut this round (hp = 15000), or you are not (0). Only inside a Juggernaut match.
  socket.on('setBossHp', (data = {}) => {
    const p = players[socket.id];
    if (!p || p.matchMode !== 'juggernaut') return;
    p.bossMax = Number(data.hp) === JUGG_HP ? JUGG_HP : 0;
    p.hp = maxHpFor(p);
    emitToMatch(p.matchId, 'playerHit', { targetId: p.id, hp: p.hp, environmentSeq: p.environmentSeq || 0, healthEvent: 'heal', bulletId: null });
  });

  socket.on('readyRespawn', (data = {}) => {
    const p = players[socket.id];
    // Against bots alone the page plays a fall or a trap out by itself (tellServerIDied): you are back, so your health is too. It used to stay
    // at what the last life had left, and the first hit after a fall could finish you.
    if (!p || !p.dead && Object.values(players).some(o => o !== p && !o.isBot && o.matchId === p.matchId)) return;
    radiation.clear(p);
    flames.clear(p);
    flares.clear(p);
    SEWERUM.reset(p);
    fieldUtilities.reset(p);
    p._harpoons?.clear();
    delete p._javelinFlight;
    delete p._fissionFlight;
    delete p._flameBlastAt;
    p._omegaSpent=false;p._omegaPermit=0;
    const s = nextSpawn();
    const x = near(data?.x) ? data.x : s.x;
    const z = near(data?.z) ? data.z : s.z;
    // The same spawn shield the client shows (grantSpawnShield caps it at 1.5 s), kept here so hits
    // during it cost no HP — the server used to take it anyway and kill players showing full health (#22).
    Object.assign(p, { x, y: s.y, z, hp: maxHpFor(p), dead: false, _hellfireCores:3, _spearsLeft:5, shieldUntil: Date.now() + SPAWN_SHIELD_MS });
    emitToMatch(p.matchId, 'playerRespawned', { ...shown(p), clientSpawn: near(data?.x) && near(data?.z) });
  });

  socket.on('resetSelf', (data = {}) => {
    const p = players[socket.id];
    if (!p) return;
    radiation.clear(p);                      // radiation never carries into the next round
    SEWERUM.reset(p);
    flames.clear(p);
    flares.clear(p);
    fieldUtilities.reset(p);
    p._harpoons?.clear();
    delete p._javelinFlight;
    delete p._fissionFlight;
    delete p._flameBlastAt;
    p._omegaSpent=false;p._omegaPermit=0;
    const x = near(data?.x) ? data.x : p.x;
    const z = near(data?.z) ? data.z : p.z;
    // A reset (a new round) is a respawn too, and gets the same protection as readyRespawn.
    Object.assign(p, { x, y: 1, z, hp: maxHpFor(p), dead: false, _hellfireCores:3, _spearsLeft:5, shieldUntil: Date.now() + SPAWN_SHIELD_MS });
    emitToMatch(p.matchId, 'playerRespawned', { ...shown(p), forcedReset: true });
  });

  // ── 🏛️ Match staging lobby handlers ────────────────────────────────────
  socket.on('joinStagingLobby', (data) => {
    const mode = String(data?.mode || '');
    if (!MODE_TEAM_SIZES[mode]) { socket.emit('lobbyError', { error: 'unknown mode' }); return; }
    // Remove from any other staging lobby first
    removeSocketFromLobbies(socket.id);
    const L = getOpenLobby(mode, RANKED_MODES.has(mode) ? ratingOfSocket(socket.id) : null);
    // Already in this lobby?
    if (L.players.some(p => p.socketId === socket.id)) return;
    const team = autoAssignTeam(L, mode);
    const map = MAP_IDS.includes(data?.map) && !GB_MAP_IDS.includes(data.map) ? data.map : null;
    L.players.push({ socketId: socket.id, team, ready: false, fillBots: true, map });
    broadcastLobbyState(L);
  });
  socket.on('mapPickVote', (data) => {
    const me = players[socket.id];
    const pick = me && me._mapPickId && mapPicks[me._mapPickId];
    if (!pick || pick.done || pick.votes[socket.id]) return;   // a vote is locked in
    const mapId = String(data?.mapId || '');
    if (!pick.options.includes(mapId)) return;
    pick.votes[socket.id] = mapId;
    if (pick.vsBot) { const b = String(data?.botMapId || ''); if (pick.options.includes(b)) pick.botVote = b; }
    for (const sid of pick.sids) if (sid !== socket.id) io.to(sid).emit('mapPickLocked', { name: me.name || '?' });
    // Everyone is in: settle it in a moment (a bot is given a beat to be seen deciding).
    if (!pick.closing && pick.sids.every(sid => players[sid] && pick.votes[sid])) {
      pick.closing = true;
      setTimeout(() => resolveMapPick(pick), pick.vsBot ? 1800 : 500);
    }
  });
  socket.on('leaveMapPick', () => { leaveMapPick(socket.id); });
  socket.on('leaveStagingLobby', () => {
    const L = removeSocketFromLobbies(socket.id);
    if (L) broadcastLobbyState(L);
  });
  socket.on('setLobbyReady', (data) => {
    const ready = !!data?.ready;
    const fillBots = data?.fillBots !== false; // default true
    const L = findLobbyOfSocket(socket.id);
    if (!L) return;
    const p = L.players.find(x => x.socketId === socket.id);
    if (!p) return;
    p.ready = ready;
    p.fillBots = fillBots;
    broadcastLobbyState(L);
    checkLobbyStart(L, { now: !!data?.now });   // now: PLAY A BOT NOW — stop looking for a person
  });
  socket.on('switchLobbyTeam', () => {
    const L = findLobbyOfSocket(socket.id);
    if (!L) return;
    const p = L.players.find(x => x.socketId === socket.id);
    if (!p) return;
    const cfg = MODE_TEAM_SIZES[L.mode] || { ally: 1, enemy: 1 };
    const target = p.team === 'ally' ? 'enemy' : 'ally';
    // Respect the team cap — don't allow stacking beyond the mode size
    const targetCount = L.players.filter(x => x !== p && x.team === target).length;
    if (targetCount < (target === 'ally' ? cfg.ally : cfg.enemy)) {
      p.team = target;
      broadcastLobbyState(L);
    }
  });

  // ── ⚔️ Challenge a real player in Lobby 13 (#46) ──────────────────────
  socket.on('duelInvite', (data) => {
    const me = players[socket.id];
    const them = players[String(data?.targetId || '')];
    const refuse = reason => socket.emit('duelClosed', { inviteId: null, reason });
    if (!me || !them || them.isBot || them.id === socket.id) return refuse('gone');
    if (me.matchId !== HUB_MATCH || them.matchId !== HUB_MATCH) return refuse('gone');
    if (duelInviteOf(socket.id) || duelInviteOf(them.id)) return refuse('busy');
    if (Date.now() - (duelNoAt.get(`${socket.id}>${them.id}`) || 0) < DUEL_ASK_AGAIN_MS) return refuse('declined');
    const inv = { id: `duel-${++_duelSeq}`, from: socket.id, to: them.id };
    inv.timer = setTimeout(() => endDuelInvite(inv, 'timeout'), DUEL_INVITE_MS);
    duelInvites[inv.id] = inv;
    socket.emit('duelPending', { inviteId: inv.id, toName: them.name, expiresIn: DUEL_INVITE_MS });
    io.to(them.id).emit('duelInvited', { inviteId: inv.id, fromName: me.name, expiresIn: DUEL_INVITE_MS });
  });
  socket.on('duelCancel', () => {
    const inv = duelInviteOf(socket.id);
    if (inv && inv.from === socket.id) endDuelInvite(inv, 'cancelled');
  });
  socket.on('duelAnswer', (data) => {
    const inv = duelInvites[String(data?.inviteId || '')];
    if (!inv || inv.to !== socket.id) {
      socket.emit('duelClosed', { inviteId: data?.inviteId || null, reason: 'timeout' });
      return;
    }
    if (!data.accept) { endDuelInvite(inv, 'declined'); return; }
    const a = players[inv.from], b = players[inv.to];
    if (!a || !b || a.matchId !== HUB_MATCH || b.matchId !== HUB_MATCH) { endDuelInvite(inv, 'gone'); return; }
    clearTimeout(inv.timer);
    delete duelInvites[inv.id];
    // Straight into a 1v1 of their own: both ready, no bots, never in the lobby list, so
    // nobody else can walk into it.
    for (const sid of [a.id, b.id]) { const left = removeSocketFromLobbies(sid); if (left) broadcastLobbyState(left); }
    startLobbyMatch({
      id: `1v1-duel-${++_lobbySeq}`, mode: '1v1', createdAt: Date.now(),
      players: [
        { socketId: a.id, team: 'ally',  ready: true, fillBots: false, map: null },
        { socketId: b.id, team: 'enemy', ready: true, fillBots: false, map: null },
      ],
    }, { duel: true });
  });

  // ── 🌐 Match isolation: enter/leave a private match ─────────────────────
  socket.on('enterMatch', (data) => {
    const p = players[socket.id];
    if (!p) return;
    if (data?.mode === 'underworld') p.team = 'ally';
    const matchId = typeof data?.matchId === 'string' && /^[\w:.-]+$/.test(data.matchId) ? data.matchId.slice(0, 64) : `match-${socket.id}`;
    if (/^match-/.test(matchId)) p.team = null;      // alone against bots: the side of the last match among people is over (its bots could not be hurt by whoever had been on theirs)
    // Announces the move in both directions and hands this socket a fresh
    // roster; see movePlayerToMatch.
    movePlayerToMatch(socket.id, matchId);
    // The mode, for FFA Legend progress. Only known modes; anything else counts as none.
    const mode = String(data?.mode || '');
    p.matchMode = MODE_TEAM_SIZES[mode] || MODE_HP[mode] ? mode : null;
    p.matchStart = Date.now(); p.matchKills = 0; p.ffaWinClaimed = false; p.towerWinClaimed = false; p.bossMax = 0;   // (no juggernaut health carried in from the last match)
  });
  socket.on('ffaWin', () => {
    const p = players[socket.id];
    if (!p || !p.account || p.ffaWinClaimed || !FFA_MODES.has(p.matchMode)) return;
    if (Date.now() - (p.matchStart || 0) < FFA_WIN_MIN_MS || (p.matchKills || 0) < 1) return;
    const u = users[p.account];
    if (!u) return;
    p.ffaWinClaimed = true;
    u.ffaWins = (u.ffaWins || 0) + 1;
    saveUsers();
    socket.emit('ffaProgress', ffaProgressOf(u));
    checkFfaLegend(u, socket.id);
  });
  socket.on('zombieTowerWin', () => {
    const p = players[socket.id];
    if (!p || !p.account || p.towerWinClaimed || p.matchMode !== 'zombies') return;
    if (Date.now() - (p.matchStart || 0) < TOWER_WIN_MIN_MS) return;
    const u = users[p.account];
    if (!u) return;
    p.towerWinClaimed = true;
    if (!Array.isArray(u.skinInventory)) u.skinInventory = [];
    u.zombieTowerWins = (u.zombieTowerWins || 0) + 1;
    let isNew = false;
    for (const id of ZOMBIE_TOWER_SKIN_IDS) if (!u.skinInventory.includes(id)) { u.skinInventory.push(id); isNew = true; }
    saveUsers();
    socket.emit('towerSkinUnlocked', { skinId: ZOMBIE_TOWER_SKIN_IDS[0], isNew, wins: u.zombieTowerWins, skinInventory: u.skinInventory });
  });
  socket.on('rankedReport', (data) => {                               // a client says how the ranked match it was in ended
    const rm = rankedMatches[String((data && data.matchId) || '')];
    const part = rm && !rm.done && rm.parts.find(x => x.sid === socket.id);
    if (!part || part.reported || Date.now() - rm.startedAt < RANKED_MIN_MS) return;
    part.reported = { won: !!(data && data.won), draw: !!(data && data.draw) };
    if (!rm.timer) rm.timer = setTimeout(() => rankedTryResolve(rm, true), RANKED_REPORT_WAIT_MS);
    rankedTryResolve(rm);
  });
  socket.on('leaveMatch', () => {
    const p = players[socket.id];
    if (!p) return;
    rankedLeft(socket.id);
    p.matchMode = null;
    // Remove this player's bots entirely when leaving (they're not needed in the
    // lobby). Tell the match they were in before deleting them, or their bodies
    // stay standing there for everyone else.
    for (const [id, other] of Object.entries(players)) {
      if (other.isBot && other.ownerId === socket.id) {
        emitToMatch(other.matchId, 'playerLeft', id);
        delete players[id];
      }
    }
    movePlayerToMatch(socket.id, 'lobby');
  });

  socket.on('spawnBots', (botList) => {
    if (!Array.isArray(botList)) return;              // a non-array threw on the for..of
    const ownerPlayer = players[socket.id];
    const ownerMatchId = ownerPlayer ? ownerPlayer.matchId : 'lobby';
    const ownerMode = ownerPlayer?.matchMode || '';
    let mine = Object.values(players).filter(p => p.ownerId === socket.id).length;
    for (const b of botList.slice(0, 64)) {
      if (!b || typeof b !== 'object' || typeof b.id !== 'string' || !/^(?!__)[\w:.-]{1,80}$/.test(b.id)) continue;
      // The key comes from the client, and this was the one place that wrote
      // players[] without checking what was already there. Writing over a real
      // person's record made them invisible to every emitToMatch, undamageable,
      // and deletable by the attacker — indistinguishable from a disconnect.
      // Every other bot handler already checks isBot + ownerId.
      const existing = players[b.id];
      if (existing && (!existing.isBot || existing.ownerId !== socket.id)) continue;
      if (!existing && ++mine > MOST_BOTS) break;
      // Use client-provided spawn position if given, otherwise fall back to nextSpawn
      const spawn = near(b.spawnX) && near(b.spawnZ) ? { x: b.spawnX, y: 1, z: b.spawnZ } : nextSpawn();
      const botWeaponId = sanitizeBotWeaponId(b.weaponId, ownerMode);
      const botHp = botHealth(b.hp, ownerMode);
      players[b.id] = {
        id: b.id, name: contentFilter.safeDisplayName(plainText(b.name, 32) || 'Bot'), isBot: true, team: text(b.team, 16),      // (a name everybody in the match reads)
        weaponId: botWeaponId, ownerId: socket.id, skin: String(b.skin || 'default').slice(0, 24),
        x: spawn.x, y: spawn.y, z: spawn.z,
        rotY: 0, rotX: 0,
        hp: botHp, maxHp: botHp, dead: false, kills: 0, deaths: 0, lastShot: 0,      // (maxHp: what it comes back with)
        matchId: ownerMatchId, // bots inherit their owner's match
        matchMode: ownerMode,
        boss: b.boss === true && /^boss/.test(ownerMode), bossMax: (b.boss === true && /^boss/.test(ownerMode)) ? botHp : 0,   // 🤖 THE WARDEN: no instakill, and no single hit above BOSS_HIT_CAP
      };
      emitToMatch(ownerMatchId, 'playerJoined', shown(players[b.id]));
    }
  });

  // 🛡️ A boss is deflecting: for these few milliseconds almost no damage gets through (see hitBot). Only the owner of the boss can say so.
  socket.on('bossShield', (d) => {
    const b = d && players[d.id];
    if (!b || !b.isBot || !b.boss || b.ownerId !== socket.id) return;
    b.bossShieldUntil = Date.now() + Math.max(0, Math.min(6000, Number(d.ms) || 0));
  });

  // 🧹 The client has stopped simulating these bots — reclaim them.
  // Without this, spawnBots only ever ADDED: bots accumulated for the whole
  // session and were reclaimed solely on leaveMatch/disconnect. The leftovers
  // still had bodies on every client in the match but no simulator, so they
  // stood frozen, ignored gravity and could not be damaged.
  socket.on('despawnBots', (ids) => {
    if (!Array.isArray(ids)) return;
    for (const id of ids.slice(0, 200)) {
      const b = players[id];
      if (!b || !b.isBot || b.ownerId !== socket.id) continue;   // only your own
      emitToMatch(b.matchId, 'playerLeft', id);
      delete players[id];
    }
  });

  socket.on('botMove', (moves) => {
    if (!Array.isArray(moves)) return;        // a non-array threw on the for..of
    for (const m of moves.slice(0, MOST_BOTS)) {
      if (!m || typeof m !== 'object' || ![m.x, m.z, m.rotY].every(near)) continue;
      const bot = players[m.id];
      if (bot && bot.isBot && bot.ownerId === socket.id && !(Date.now()<bot._swapIgnoreMoveUntil) && !(Date.now()<bot._fieldRootUntil)) {
        bot.x = m.x; bot.y = near(m.y) ? m.y-.65 : 1; bot.z = m.z;
        bot.rotY = m.rotY; bot.rotX = 0; bot.at = Date.now();
      }
    }
  });

  socket.on('flameDouse', data=>{
    const p=players[socket.id],target=players[data?.targetId];
    if(p&&target&&(target.id===p.id||target.isBot&&target.ownerId===p.id))flames.clear(target);
  });
  socket.on('flareEvent', data=>flares.event(players[socket.id],data));
  socket.on('supernovaEvent', data=>{
    const p=players[socket.id];
    if(!supernova.event(p,data)&&p)io.to(p.id).emit('supernovaState',{phase:'denied',requestId:data?.id});
  });
  socket.on('botHitMe', (data) => {
    if(!data||data.weapon==='swap_gun')return;
    data.weapon = text(data.weapon, 48);
    if(data.weapon==='flare'||data.weapon==='flare_burn')return;
    if(data.weapon==='flamethrower_burn')return;
    if(data.weapon==='rad_pulse_dot')return;
    const player = players[socket.id];
    const bot    = players[data.botId];
    const reflected = Number.isFinite(data.reflectedDamage) && bot?.ownerId===socket.id;
    if (!player || player.dead || !bot || !bot.isBot || (!reflected && shielded(player))) return;
    if (blocksFriendlyFire(bot, player)) return;
    if(data.weapon==='flamethrower'&&!reflected&&!flames.contact(player,bot))return;
    let dmg = Math.round((WEAPON_DAMAGE[data.weapon] || 25) * (data.headshot ? (WEAPON_HS_MULT[data.weapon] || 2) : 1) * falloffMultiplier(data.weapon, dist3(bot, player)));
    if (reflected) dmg=Math.max(0,Math.min(9999,Math.round(data.reflectedDamage)));
    if(data.weapon==='energy_rifle'&&!reflected)dmg=data.ricochetCount===2?200:WEAPON_DAMAGE.energy_rifle;
    if(data.weapon==='flamethrower'&&!reflected)dmg=10;
    if (data.share > 0 && data.share < 1) dmg = Math.round(dmg * data.share);      // (a boss on an easy level: MODE_RULES.boss.softer)
    if (data.wallPenetrated && ['gatecrasher', 'gatecrasher_slug', 'gatecrasher_beam', 'phase_rifle_ph'].includes(data.weapon)) dmg = Math.round(dmg * .5);
    applySewerumDamage(player, dmg);
    if(data.weapon==='rad_pulse'&&dmg>0&&!reflected&&bot.matchId===player.matchId)radiation.apply(player,bot);
    if (!reflected && player.hp > 0 && bot.matchId === player.matchId) coldHit(bot, player, data.weapon);
    emitToMatch(player.matchId, 'playerHit', { targetId: player.id, hp: player.hp, environmentSeq: player.environmentSeq || 0, bulletId: null, shooterId: bot.id, weapon: data.weapon, headshot: !!data.headshot, reflected, damage: dmg });
    if (player.hp <= 0) {
      player.dead = true; player.deaths++;
      bot.kills++;
      emitToMatch(player.matchId, 'playerDied', { targetId: player.id, killerId: bot.id, weapon: data.weapon, headshot: !!data.headshot });
    }
  });

  socket.on('forceRespawnBot', (data) => {
    const bot = data && players[data.id || data.botId];
    if (!bot || !bot.isBot || bot.ownerId !== socket.id) return;
    radiation.clear(bot);
    flames.clear(bot);
    flares.clear(bot);
    fieldUtilities.reset(bot);
    const hp = botHealth(data.hp, bot.matchMode);
    if (near(data.x) && near(data.z)) {
      Object.assign(bot, { x: data.x, y: 1, z: data.z, hp, dead: false });
    } else {
      respawnBot(bot);
      bot.hp = hp;
    }
    if (data.weaponId) bot.weaponId = sanitizeBotWeaponId(data.weaponId, bot.matchMode);
    emitToMatch(bot.matchId, 'playerRespawned', shown(bot));
  });

  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    rankedLeft(socket.id);
    const leavingPlayer = players[socket.id];
    const leavingMatch = leavingPlayer ? leavingPlayer.matchId : 'lobby';
    // Clean up any PvP queue entries
    for (const m of Object.keys(pvpQueues)) {
      const i = pvpQueues[m].findIndex(e => e.socketId === socket.id);
      if (i >= 0) {
        if (pvpQueues[m][i].timeoutId) clearTimeout(pvpQueues[m][i].timeoutId);
        pvpQueues[m].splice(i, 1);
      }
    }
    leaveMapPick(socket.id);   // a map vote in progress carries on without them
    // Clean up any staging lobby memberships
    const _leftLobby = removeSocketFromLobbies(socket.id);
    if (_leftLobby) broadcastLobbyState(_leftLobby);
    endDuelInvitesOf(socket.id, 'gone');
    forgetDuelNos(socket.id);
    FRIENDS.gone(socket.id);
    RACES.gone(socket.id);
    delete players[socket.id];
    clearEmptyStructureRoom(leavingMatch);
    broadcastAdminMatchTime(leavingMatch);
    emitToMatch(leavingMatch, 'playerLeft', socket.id);
    // Remove bots owned by this client
    for (const [id, p] of Object.entries(players)) {
      if (p.isBot && p.ownerId === socket.id) {
        const botMatch = p.matchId;
        delete players[id];
        emitToMatch(botMatch, 'playerLeft', id);
      }
    }
  });
});

const PORT = process.env.PORT || 3001;
// A message that cannot be read is dropped where it arrives (io.use, above). This is the net under everything else, the timers too: one
// thing that throws must not take every player in every match with it. (Saved soon and not at once: it may go on throwing.)
process.on('uncaughtException', (err) => {
  console.error('[fatal] uncaught, staying up:', err && err.stack || err);
  saveUsersSoon();
});
process.on('unhandledRejection', (err) => {
  console.error('[fatal] unhandled rejection, staying up:', err && err.stack || err);
});

// Told to stop (every launch does it): what saveUsersSoon was still holding is written first.
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { if (_saveSoonTimer) saveUsers(); process.exit(0); });

server.listen(PORT, '0.0.0.0', () => {
  console.log(`PVP server running on http://0.0.0.0:${PORT}`);
});
