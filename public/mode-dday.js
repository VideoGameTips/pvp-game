// ── D-Day mode ──────────────────────────────────────────────────────────────
// The Battlefield is 120 x 160: the defenders now hold the south trench line and the attackers start from the far north
// edge, so they cross the whole of no man's land (farmhouse, craters, hedgerows) instead of a 60 m strip of it. Fewer
// troopers, more ground: 12 + 12 + 26 where it used to be 20 + 20 + 50.
const DDAY_BUNKER_XS = [-22, -7, 7, 22];
const DDAY_BUNKER_Z  = 44;       // between the two sandbag rows of the south trench line
const DDAY_SPAWN_Z   = -70;      // the attackers' start (inside the north spawn zone)
const DDAY_SPREAD    = 96;       // how wide they line up
const DDAY_WAVES     = [12, 12, 26];

let ddayState = null, ddayGrenades = [];      // (the grenades that fall before the first wave)
MODE_RULES.dday = {
  teamMvp: true,
  botBack: bot => bot.team === 'ally',      // the gunners come back, the troops they stop do not
  back: () => ({ ms: 3000, place: MODE_RULES.dday.enter, shield: 3000 }),
  map: 'battlefield',
  enter() { camera.position.set(DDAY_BUNKER_XS[0], 1.65, DDAY_BUNKER_Z); faceToward(DDAY_BUNKER_XS[0], 0); },      // the first bunker is yours,
  botSpot: (i, team) => team === 'ally' && { x: DDAY_BUNKER_XS[i + 1] || 0, z: DDAY_BUNKER_Z },                          // the others are theirs
  init: () => initDDay(),
  start() { showAnnouncement('D-DAY', 'Defend the hill! Enemies incoming!', '#ff9944', 2800); inMatch(3000, () => startDDayPhase('grenades')); },
  kill: (id, killer) => onDDayKill(id, killer),
  tick(dt) { if (ddayGrenades.length) updateDDayGrenades(dt); },
  clean() {
    for (const g of ddayGrenades) scene.remove(g.mesh);
    ddayGrenades.length = 0;
  },
  bar() {
    const D = ddayState, left = ddayTroopsUp(), coming = DDAY_WAVES.slice(D.wavesSent).reduce((a, n) => a + n, 0);
    return [`WAVE ${D.wavesSent}/3`, D.wavesSent ? `${left} ENEMIES` : 'GET READY', coming ? `${coming} MORE COMING` : left ? 'LAST WAVE' : 'CLEAR!'];
  },
  score: () => `Waves survived: ${ddayState.wavesSent}/3  ·  Enemies killed: ${ddayState.totalKills}`,
};
const ddayTroopsUp = () => gameBots.reduce((n, b) => n + (b.team === 'enemy' && !b.dead ? 1 : 0), ddayState.landing);
function initDDay() {
  ddayState = { phase: 'prep', wavesSent: 0, totalKills: 0, landing: 0, guns: DDAY_WAVES.map(n => Array.from({ length: n }, () => randomPrimaryId())) };
  makeBotGuns(ddayState.guns.flat());
  for (const bot of gameBots) if (bot.team === 'ally') { bot.state = 'turret'; bot.weaponId = 'mg42'; }
  updateMatchHUD();
}

function startDDayPhase(phase) {
  if (!ddayState || !match || match.over) return;
  ddayState.phase = phase;
  if (phase === 'grenades') {
    spawnDDayGrenadeRain();
    showAnnouncement('INCOMING FIRE!', 'Grenade barrage — take cover!', '#ff4444', 3000);
    inMatch(5000, () => startDDayPhase('wave1'));
  } else if (phase === 'wave1') {
    ddayState.wavesSent = 1;
    showAnnouncement('WAVE 1', `${DDAY_WAVES[0]} troops charging the hill!`, '#ff9944', 2800);
    spawnDDayWave(DDAY_WAVES[0], 1);
    inMatch(10000, () => startDDayPhase('wave2'));
  } else if (phase === 'wave2') {
    ddayState.wavesSent = 2;
    showAnnouncement('WAVE 2', `${DDAY_WAVES[1]} more troops incoming!`, '#ff7722', 2800);
    spawnDDayWave(DDAY_WAVES[1], 2);
    inMatch(30000, () => startDDayPhase('wave3'));
  } else if (phase === 'wave3') {
    ddayState.wavesSent = 3;
    showAnnouncement('FINAL WAVE', `${DDAY_WAVES[2]} troops — HOLD THE LINE!`, '#ff2222', 3000);
    spawnDDayWave(DDAY_WAVES[2], 3);
    ddayState.phase = 'final';
  }
  updateMatchHUD();
}

const TROOPER_LOOKS = ['swat', 'shadow', 'recruit', 'cc_sweat', 'cc_ragebaiter', 'cc_sharpshooter'];
function spawnDDayWave(count, waveNum) {
  if (!match || match.over) return;
  const now = Date.now(), D = ddayState; D.landing = count;
  for (let i = 0; i < count; i++) inMatch(i * 50, () => {              // (one after the other: the whole wave at once stopped the picture)
    const x = (i / Math.max(count - 1, 1) - 0.5) * DDAY_SPREAD + (Math.random() - 0.5) * 3, z = DDAY_SPAWN_Z - Math.random() * 4;
    D.landing--; tellOfBots([newBot({ id: `dday_w${waveNum}_${i}_${now}`, name: `Trooper ${waveNum}-${i + 1}`, skin: TROOPER_LOOKS[(i + waveNum) % TROOPER_LOOKS.length], team: 'enemy', weaponId: D.guns[waveNum - 1][i],
      x, z, marchTo: DDAY_BUNKER_Z - 8, lastShot: now + Math.random() * 1500, tell: false })]);
  });
}

function onDDayKill(targetId) {
  const D = ddayState; if (!D || D.phase === 'done') return;
  if (resolveBot(targetId)?.team === 'enemy') { D.totalKills++; updateMatchHUD(); }
  const held = D.phase === 'final' && !ddayTroopsUp(), lost = !gameBots.some(b => b.team === 'ally' && !b.dead);
  if (!held && !lost) return;
  D.phase = 'done';
  inMatch(1500, () => {
    if (held) showAnnouncement('VICTORY!', 'The hill is defended! Operation successful!', '#4cff4c', 3000);
    else showAnnouncement('BUNKERS LOST', 'All gunners eliminated!', '#ff2222', 3000);
    inMatch(3100, () => endMatch(held ? 'ally' : 'enemy', held ? 'All enemy waves repelled' : 'All defenders eliminated'));
  });
}

function spawnDDayGrenadeRain() {
  const mat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
  ddayGrenades.length = 0;
  for (let i = 0; i < 45; i++) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), mat);
    const x  = (Math.random()-0.5) * 100;
    const gz = Math.random() * 130 - 66; // from the attackers' start to the defenders' line
    mesh.position.set(x, 22 + Math.random() * 12, gz);
    scene.add(mesh);
    ddayGrenades.push({
      mesh,
      vy: -(16 + Math.random() * 12),
      delay: Math.random() * 3.0,
    });
  }
}

function updateDDayGrenades(dt) {
  for (let i = ddayGrenades.length - 1; i >= 0; i--) {
    const g = ddayGrenades[i], at = g.mesh.position;
    if (g.delay > 0) { g.delay -= dt; continue; }
    at.y += g.vy * dt;
    if (at.y > 0.08) continue;
    scene.remove(g.mesh); ddayGrenades.splice(i, 1);
    spawnAbilityAOEFX(at.clone().setY(0.1), 1.6, 0xff6600);
  }
}
