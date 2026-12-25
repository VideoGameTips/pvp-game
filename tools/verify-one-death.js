#!/usr/bin/env node
// One death is one death. A death reaches a page twice (played out there, then the server's echo of it) and a body can be hit twice at the
// same moment; nobody may get two kills for it. And whoever is up again can die again at once. Starts its own server. ~4 s.
const assert = require('node:assert/strict'), { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { io } = require('socket.io-client');
const PORT = 4800 + Math.floor(Math.random() * 90), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pvp-one-death-'));
const sleep = ms => new Promise(go => setTimeout(go, ms));

// The server: three hits that kill the same body, then the one who died says so as well.
async function onTheServer() {
  const server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA }, stdio: 'ignore' });
  const [shooter, target] = [0, 1].map(() => io('http://localhost:' + PORT, { transports: ['websocket'], reconnectionDelay: 100, reconnectionDelayMax: 200 }));
  try {
    const deaths = [], hits = [];
    let ids = 0; for (const s of [shooter, target]) s.on('init', () => ids++);
    for (let i = 0; i < 100 && ids < 2; i++) await sleep(100);
    assert.equal(ids, 2, 'the server did not start');
    for (const s of [shooter, target]) { const joined = new Promise(go => s.once('matchRoster', go)); s.emit('enterMatch', { matchId: 'one-death', mode: 'ffa' }); await joined; s.emit('move', { x: 0, y: 2, z: 0, rotX: 0, rotY: 0 }); }
    shooter.on('playerDied', d => deaths.push(d)); shooter.on('playerHit', d => hits.push(d));
    for (let n = 0; n < 60 && !deaths.length; n++) { shooter.emit('hit', { targetId: target.id, weapon: 'asmg9', bulletId: 'one-' + n }); await sleep(25); }
    assert.equal(deaths.length, 1, 'nobody died');
    for (let n = 0; n < 3; n++) shooter.emit('hit', { targetId: target.id, weapon: 'asmg9', bulletId: 'after-' + n });
    target.emit('iDied', { killerId: shooter.id, weapon: 'asmg9' });
    await sleep(400);
    assert.equal(deaths.length, 1, `one death was told ${deaths.length} times`);
    // Somebody whose own screen says so first: the others hear of it, and the word is marked, so that he does not die of it again when it comes back late.
    shooter.emit('iDied', { killerId: target.id, weapon: 'ak20' });
    for (let i = 0; i < 40 && deaths.length < 2; i++) await sleep(25);
    assert.deepEqual([deaths[1]?.targetId, deaths[1]?.killerId, deaths[1]?.told, deaths[0].told], [shooter.id, target.id, true, undefined], 'my own word is not marked as mine');
  } finally { shooter.close(); target.close(); server.kill(); fs.rmSync(DATA, { recursive: true, force: true }); }
}

// The page: its own list of who killed whom, in a free-for-all, a team match and a race.
function onThePage() {
  const run = require('./booted-game')(), page = fs.readFileSync(path.join(__dirname, '../public/game/online.js'), 'utf8'), at = page.indexOf("socket.on('playerDied', ") + "socket.on('playerDied', ".length;
  run('globalThis.heardOfADeath = ' + page.slice(at, page.indexOf('\n});', at) + 2) + '; 0');
  const rows = JSON.parse(run(`(() => {
    const out = [];
    myId = 'me'; players.me = { id: 'me', name: 'Me', hp: 100, team: 'ally' };
    for (const id of ['ffa5', '3v3', '5v5']) {
      const cfg = GAME_MODE_CONFIGS[id];
      selectedModeConfig = cfg; isDead = false;
      initMatch(); resetMatchRivals(); match.active = match.roundActive = true; countdownActive = false;
      const foe = 'foe', mate = 'mate';
      gameBots.length = 0;
      for (const [who, team] of [[foe, 'enemy'], [mate, 'ally']]) { const b = { id: who, name: who, team, x: 5, y: 0, z: 5, hp: 100, weaponId: 'ak20' }; gameBots.push(b); players[who] = { id: who, name: who, team, hp: 100, isBot: true }; }
      const line = () => [matchScore[myId] || 0, matchDeaths[foe] || 0, matchScore[foe] || 0, match.deaths];
      _diedAt.clear();
      onEntityDied(foe, myId); onEntityDied(foe, myId); const first = line();
      onEntityDied(myId, foe); onEntityDied(myId, foe); const mine = line();
      botUp(gameBots[0], { x: 5, z: 5 }); onEntityDied(foe, myId); const again = line();
      // Up again, and now my own word for the death before comes back from the server: nothing happens. From anybody else it is a death.
      isDead = false; _diedAt.clear(); Object.assign(players.me, { hp: 300, dead: false });
      heardOfADeath({ targetId: 'me', killerId: foe, weapon: 'ak20', told: true });
      const late = [match.deaths, players.me.hp, players.me.dead, isDead];
      out.push({ id, first, mine, again, late });
    }
    return JSON.stringify(out);
  })()`));
  for (const { id, first, mine, again, late } of rows) {
    assert.deepEqual(late, [1, 300, false, false], `${id}: my own word came back late, and I am [deaths, health, dead, dead] ${late}`);
    assert.deepEqual(first, [1, 1, 0, 0], `${id}: an enemy who fell once counts as [my kills, their deaths, their kills, my deaths] ${first}`);
    assert.deepEqual(mine, [1, 1, 1, 1], `${id}: my one death counts as ${mine}`);
    assert.deepEqual(again, [2, 2, 1, 1], `${id}: somebody who came back and fell again counts as ${again}`);
  }
}

(async () => {
  await onTheServer(); onThePage();
  console.log('One death: told once by the server, counted once on the page, and the next life counts again');
  process.exit(0);
})().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
