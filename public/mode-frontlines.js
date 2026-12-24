// ── Frontlines mode ───────────────────────────────────────────────────────
// frontlineState.z tracks the current battle-line position (-38…+38).
// Ally kills push it negative (toward enemy base); enemy kills push it positive.
const FL_WIN  = -36;  // ally wins when frontlineZ <= this
const FL_LOSE =  36;  // enemy wins when frontlineZ >= this
const FL_PUSH =  2.5; // units per kill
const flBotSpot = bot => { const side = gameBots.filter(b => b.team === bot.team); return botSideSpawn(side.indexOf(bot), Math.max(side.length, 3), bot.team); };
let frontlineState = null;
MODE_RULES.frontlines = {
  teamMvp: true,
  botBack: () => false,
  back: () => ({ ms: 3000, place: teamSpawn(24, 38), shield: 3000 }),
  init: () => initFrontlines(),
  start() { showAnnouncement('FRONTLINES', 'Push the battle line to their base!', '#4cff4c', 2800); },
  kill: (id, killer) => onFrontlinesKill(id, killer),
  clean() { document.getElementById('frontline-hud').style.display = 'none'; },
  bar: () => [`ALLY ${flOurs()}%`, modeName(), `${100 - flOurs()}% ENEMY`],
  score: () => `Your kills: ${Math.max(0, myKills - match.killsAtStart)}`,
};

function initFrontlines() {
  frontlineState = { z: 0 };
  document.getElementById('frontline-hud').style.display = 'block';
  updateFrontlineHUD();
}

const flOurs = () => Math.max(0, Math.min(100, Math.round((FL_LOSE - frontlineState.z) / (FL_LOSE - FL_WIN) * 100)));      // how much of the ground is ours, in %: 100 wins
function updateFrontlineHUD() { document.getElementById('frontline-hud').style.setProperty('--ours', flOurs() + '%'); }

function onFrontlinesKill(targetId) {
  const F = frontlineState; if (!F || F.done) return;
  // The line moves against the side of whoever fell (a fall off the map too).
  const ours = targetId === myId || (resolveBot(targetId) || players[targetId])?.team === 'ally';
  F.z = Math.max(-38, Math.min(38, F.z + (ours ? FL_PUSH : -FL_PUSH)));
  updateMatchHUD(); updateFrontlineHUD();
  F.done = F.z <= FL_WIN ? 'ally' : F.z >= FL_LOSE ? 'enemy' : null;
  if (F.done === 'ally') showAnnouncement('BASE CAPTURED!', 'Your team pushed to the enemy base!', '#4cff4c', 3000);
  else if (F.done) showAnnouncement('BASE LOST!', 'Enemy pushed through to your base!', '#ff5555', 3000);
  if (F.done) inMatch(3100, () => endMatch(F.done, F.done === 'ally' ? 'FRONTLINE REACHED ENEMY BASE' : 'FRONTLINE REACHED YOUR BASE'));
  else if (targetId !== myId) botUpIn(3000, targetId, flBotSpot);
}
