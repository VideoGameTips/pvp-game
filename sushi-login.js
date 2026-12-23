// Sushi ID: somebody who is signed in on sushigamelab.com does not sign in again here.
//
// The game and the site share a domain, so the browser already sends the site's session cookie
// along. It is passed on, alone, to the account service on this same machine, which says who that is.
// Kept here: the account's anonymous id (users[name].sushiId) and nothing else about the person.
//
// Every shop and socket call in this game carries a username and a password. Rather than change all of
// them, a Sushi sign-in is given a random key that works where the password goes. Only its hash is
// stored; it lasts 30 days and the browser asks for a new one on every visit.
const crypto = require('crypto');

const KEY_PREFIX = 'sushi_', KEY_DAYS = 30, KEYS_PER_ACCOUNT = 8;
const hash = text => crypto.createHash('sha256').update(String(text)).digest('hex');
const fresh = (entry, now) => entry && now - entry.at < KEY_DAYS * 864e5;

const isKey = pw => typeof pw === 'string' && pw.startsWith(KEY_PREFIX);

function newKey(user, now = Date.now()) {
  const key = KEY_PREFIX + crypto.randomBytes(32).toString('base64url');
  user.sushiKeys = [...(user.sushiKeys || []).filter(e => fresh(e, now)), { k: hash(key), at: now }].slice(-KEYS_PER_ACCOUNT);
  return key;
}
function keyFits(user, pw, now = Date.now()) {
  if (!user || !user.sushiId || !isKey(pw)) return false;
  const k = hash(pw);
  return (user.sushiKeys || []).some(e => e.k === k && fresh(e, now));
}

// Who is signed in on the site: { up, user: { id, displayName } | null }. `up` is false when the
// account service does not answer; the game then works exactly as it does without it.
async function whoIs(cookieHeader, service) {
  const m = /(?:^|;\s*)sgl_session=([^;\s]+)/.exec(String(cookieHeader || ''));
  try {
    const r = await fetch(service + '/sushi-api/auth/me', {
      headers: m ? { cookie: 'sgl_session=' + m[1] } : {}, redirect: 'error', signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) return { up: false, user: null };
    const { user } = await r.json();
    return { up: true, user: user && user.id ? { id: String(user.id), displayName: String(user.displayName || '') } : null };
  } catch (e) { return { up: false, user: null }; }
}

// "Flying Whale 21746" -> "FlyingWhale21746": names here have at most 16 characters and are unique.
function freeName(displayName, taken, unfit) {
  const digits = n => String(crypto.randomInt(10 ** (n - 1), 10 ** n));
  let base = String(displayName).replace(/\s+/g, '');
  if (base.length < 2 || unfit(base)) base = 'Player' + digits(4);
  if (!taken(base.slice(0, 16)) && !unfit(base.slice(0, 16))) return base.slice(0, 16);
  for (let i = 0; i < 50; i++) {
    const name = (i < 25 ? base.slice(0, 12) : 'Player') + digits(i < 25 ? 4 : 6);
    if (!taken(name) && !unfit(name)) return name;
  }
  return null;
}

module.exports = { newKey, keyFits, whoIs, freeName };
