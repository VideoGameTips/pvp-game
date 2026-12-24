// After your own death: who got you, with what, and when you are back. One card for every mode and every way to die (afterMyDeath, mode-rules.js).
let deathCardClock = 0;
// Ids that are not a thing of the game themselves: a move with one ('axe_chop'), its splash, its fire. What the player held is what counts.
const HIT_BY = { axe: 'combat_axe', pan: 'frying_pan', shield: 'riot_shield', bee: 'bee_jar', sticker: 'sticker_blaster', rotten: 'potato_cannon', acid: 'acid_grenade', gatecrasher_beam: 'gatecrasher', flame: 'flamethrower', caustic: 'glassmaker' };
function hitBy(id) {      // → the id of the weapon, melee or item, or null
  for (let s = String(id || ''); s; s = s.slice(0, Math.max(0, s.lastIndexOf('_')))) {
    const real = HIT_BY[s] || s;
    if (_itemName(real)) return real;
  }
  return null;
}
function showDeathCard(killerId, way) {
  const card = document.getElementById('down-card'), T = window.I18N?.t || (s => s);
  if (!card) return;
  hideDeathCard();
  resetKillChain();
  const note = _killInfo[myId], info = note && performance.now() - note.t < 4000 ? note : {}, other = killerId && killerId !== myId;
  const name = other && (players[killerId]?.name || 'Enemy'), who = players[killerId]?.isBot ? T(name) : name;
  card.querySelector('b').textContent = other ? T('{who} got you', { who }) : info.cause === 'fall' ? T('You fell') : info.weapon ? T('You got yourself') : T('You are down');
  // The second line: the weapon with its picture, a headshot, how far away, and what was special about the shot.
  const line = card.querySelector('span'), item = hitBy(info.weapon), facts = [];
  line.textContent = '';
  if (item) {
    const picture = weaponIconURL(item, killerId === myId);
    if (picture) { const im = document.createElement('img'); im.src = picture; im.alt = ''; line.append(im); }
    facts.push(T(_itemName(item)));
  } else if (info.weapon && window.PVP_VEHICLES?.weaponName(info.weapon)) facts.push(T(window.PVP_VEHICLES.weaponName(info.weapon)));
  if (info.cause === 'hazard' && info.label) facts.push(T(info.label));
  if (info.head) facts.push(T('Headshot'));
  const at = other && !resolveBot(killerId)?.zombie && remoteMeshes[killerId]?.position, from = KILLER_VIEW.active ? KILLER_VIEW.savedPos : camera.position;      // (by now you may be looking through their eyes)
  if (at) facts.push(Math.round(Math.hypot(from.x - at.x, from.z - at.z)) + ' m');
  for (const tag of (info.tags || []).slice(0, 2)) if (!/^(FELL|HEADSHOT)$/i.test(tag)) facts.push(T(tag));
  line.append(facts.join(' · '));
  // The third: what happens next.
  const next = document.getElementById('death-msg'), dim = document.getElementById('death-screen'), t0 = performance.now(), stays = way.ms || way.pick || way.text;
  const say = () => {
    const t = performance.now() - t0;
    if (!isDead || !match || match.over || isLoadoutOpen() || (!stays && t > 4500)) { hideDeathCard(); return; }
    next.textContent = way.ms ? T('Back in {n} s', { n: Math.max(1, Math.ceil((way.ms - t) / 1000)) }) + (way.lives ? ' · ' + (way.lives === 1 ? T('1 life left') : T('{n} lives left', { n: way.lives })) : '')
      : way.pick ? T('Back soon. You can change your gear') : way.text ? T(way.text) : way.nextRound ? T('You are back next round') : way.watch ? T('No lives left. See who wins') : '';
    // Grey behind it, but not over somebody else's eyes.
    dim.style.display = stays && !KILLCAM.active && !KILLER_VIEW.active ? 'block' : 'none';
  };
  const change = document.getElementById('down-change');
  change.hidden = !way.change;
  change.innerHTML = T('Change gear') + ' <kbd>L</kbd>';
  card.hidden = false;
  say();
  if (!card.hidden) deathCardClock = setInterval(say, 200);
}
function hideDeathCard() {
  clearInterval(deathCardClock);
  const card = document.getElementById('down-card');
  if (card) card.hidden = true;
  document.getElementById('death-screen').style.display = 'none';
}
// Down, watching, or the match is over: your hands, your gun and your buttons are off the screen (body.at-rest, match.css). Asked once a frame.
let _atRest = false;
function atRest() {
  const rest = gameStarted && !!(isDead || spectatorState || match?.over);
  if (rest !== _atRest) document.body.classList.toggle('at-rest', _atRest = rest);
  return rest;
}
