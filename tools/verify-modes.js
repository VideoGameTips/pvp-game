#!/usr/bin/env node
// Every mode of the arena from its card to its end: it begins, you die once (and it counts once), you come back, it is won or lost,
// the results come up, and the lobby afterwards is the lobby you left. Errors on the page count as well.
//   node tools/verify-modes.js [mode ...]        node tools/verify-modes.js --part 2/3     (check.js runs the three parts side by side)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const openGame = require('./open-game');

const FASTER = 3;                                           // the page's clock: nobody here waits for a countdown at its own speed
const NO_END = new Set(['range', 'aim_trainer', 'obby', 'parkour', 'lobby13', 'wave_dash']);      // you leave these when you like
const NO_DEATH = new Set(['range', 'aim_trainer', 'lobby13', 'wave_dash']);

// What the page is given: a hand that ends a life or a match by the mode's own rules.
function helpers() {
  const T = window.T = {
    foes: () => gameBots.filter(b => !b.dead && b.team !== 'ally' && !b.friendly),
    kill(b, by = myId) {
      if (!b || b.dead) return;
      _diedAt.delete(b.id); b.hp = 0; b.dead = true;
      if (players[b.id]) Object.assign(players[b.id], { hp: 0, dead: true });
      onEntityDied(b.id, by);
    },
    killAll: () => T.foes().forEach(b => T.kill(b)),
    die() {
      const by = match?.boss?.bot || T.foes()[0];
      for (let n = 0; n < 40 && !isDead && players[myId]; n++) {
        spawnShieldUntil = 0; players[myId].hp = Math.min(players[myId].hp, 5);
        applyBotDamageToPlayer('ak20', by?.id || null, by ? undefined : 25);
      }
      return isDead;
    },
    // One step short of the win, and then that step.
    end() {
      const m = match, kind = m?.arcade || m?.type;
      if (!m || m.over || (m.active === false && kind !== 'boss')) return;
      const lastLife = b => { m.lives[b.id] = Math.min(m.lives[b.id] ?? 1, 1); };
      const ways = {
        elim() { if (m.roundActive) { m.roundWins.ally = m.cfg.winsNeeded - 1; T.killAll(); } },
        race() { m.teamKills.ally = m.cfg.killGoal - 1; T.kill(T.foes()[0]); },
        frontlines() { frontlineState.z = -35; T.kill(T.foes()[0]); },
        boss() { if (m.boss?.bot) { m.boss.phase = 3; T.kill(m.boss.bot); } },
        laststand() { gameBots.filter(b => b.team === 'ally' && !b.zombie).forEach(b => T.kill(b, T.foes()[0]?.id)); T.die(); },
        dday() { if (ddayState) ddayState.bunkerHP = 0; ways.laststand(); },
        br() { gameBots.forEach(b => { if (!m.cfg.squad || b.team !== 'ally') lastLife(b); }); T.killAll(); },
        jugg() {
          if (m.jugg.phase !== 'fight') return;
          const mine = m.jugg.id === myId; m.jugg.wins[mine ? 'jugg' : 'hunters'] = m.cfg.winsNeeded - 1;
          if (mine) T.killAll(); else T.kill(resolveBot(m.jugg.id));
        },
        gungame() { for (let n = 0; n < 40 && !m.over; n++) gameBots.forEach(b => { b.dead = false; T.kill(b); }); },
        infect() { gameBots.forEach(b => T.kill(b)); m.timeLeft = Math.min(m.timeLeft, .3); },
        dice() { for (const who in m.dice?.wins || {}) m.dice.wins[who] = 99; T.killAll(); },
        zombie() { m.zombie.storyLock = false; T.die(); },
        speedrun: T.killAll,
        time() { m.ffaKills[myId] = 99; m.timeLeft = Math.min(m.timeLeft, .3); },
      };
      (ways[kind] || (m.cfg.timeLimit ? ways.time : T.killAll))();
    },
    // Whatever stands between the card and the match: the loadout, the room, the map vote.
    press() {
      const once = e => { if (e && e.getClientRects().length && !e.dataset.pressed) { e.dataset.pressed = 1; e.click(); return true; } };
      return once(document.getElementById('loadout-ready-btn')) || once(document.getElementById('lobby-ready')) || once(document.querySelector('#mp-cards > *'));
    },
    seen: id => getComputedStyle(document.getElementById(id)).display !== 'none',
    guns: () => WEAPONS.map(w => [w.damage, w.mag, w.fireRate]).join(),
  };
}

(async () => {
  const args = process.argv.slice(2), at = args.indexOf('--part'), [part, parts] = at < 0 ? [1, 1] : args.splice(at, 2)[1].split('/').map(Number);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const bad = []; let said = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 600 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(faster => {
      const now = performance.now.bind(performance), day = Date.now, from = day(), wait = window.setTimeout, again = window.setInterval, frame = window.requestAnimationFrame;
      performance.now = () => now() * faster; Date.now = () => Math.round(from + (day() - from) * faster);
      window.setTimeout = (go, ms = 0, ...rest) => wait(go, ms / faster, ...rest); window.setInterval = (go, ms = 0, ...rest) => again(go, ms / faster, ...rest);
      window.requestAnimationFrame = go => frame.call(window, t => go(t * faster));
    }, FASTER);
    await openGame(page);
    await openGame.menusOnly(page, 2);
    await page.evaluate(helpers);
    await page.evaluate(() => { requestPointerLockSafe = () => {}; document.getElementById('name-input').value = 'ModeCheck'; startGame(); });
    const until = (what, ms = 15000) => page.waitForFunction(what, null, { timeout: ms, polling: 60 }).then(() => true, () => false);
    await until(() => inLobby && gameStarted && !!currentUser);
    const every = await page.evaluate(() => Object.entries(GAME_MODE_CONFIGS).filter(([id, cfg]) => cfg.type !== 'campaign' && !ARCHIVED_MODES.has(id)).map(([id]) => id));
    const list = args.length ? args : every.filter((_, i) => i % parts === part - 1), guns = await page.evaluate(() => T.guns());
    for (const id of list) {
      const began = Date.now(), notes = [], is = (ok, what) => { if (!ok) notes.push(what); return ok; };
      try {
        errors.length = 0;
        await page.evaluate(id => { document.querySelectorAll('[data-pressed]').forEach(e => delete e.dataset.pressed); teardownMatchWorld(); selectMode(id); }, id);
        let begun = false;
        for (const last = Date.now() + 45000; !begun && Date.now() < last;) {
          begun = await page.evaluate(id => { T.press(); return id === 'lobby13' ? inLobby : gameStarted && !inLobby && !!match && match.active !== false && !countdownActive; }, id);
          if (!begun) await page.waitForTimeout(80);
        }
        if (!is(begun, 'did not begin: ' + await page.evaluate(() => JSON.stringify({ gameStarted, inLobby, countdownActive, active: match?.active, type: match?.type, mode: selectedModeConfig?.id, map: activeMapName, open: [...document.querySelectorAll('.win, .screen, dialog')].filter(e => e.getClientRects().length).map(e => e.id || e.className) })))) throw null;
        if (id === 'zombies') await page.evaluate(() => { try { zombieStorySkip(); } catch {} });
        if (!NO_DEATH.has(id)) {
          const before = await page.evaluate(() => match.deaths);
          is(await page.evaluate(() => isDead || T.die()), 'you cannot die');
          const back = () => until(() => !isDead || !match || match.over, 8000);
          await page.evaluate(() => { if ((match?.type === 'elim' || match?.arcade === 'jugg') && isDead) T.killAll(); });       // (you wait for the next round there: this one is over now)
          is(await back() || await back(), 'you did not come back');
          const now = await page.evaluate(() => match && !match.over && !['zombie'].includes(match.arcade || match.type) ? match.deaths : null);
          is(now === null || now <= before + 1, `one death counted ${now - before} times`);
          is(!await page.evaluate(() => !isDead && T.seen('death-screen')), 'alive with the death screen on');
        }
        if (!NO_END.has(id)) {
          for (let n = 0; n < 60 && !await page.evaluate(() => { T.end(); return !match || match.over; }); n++) await page.waitForTimeout(250);
          is(await until(() => match?.over, 1500), 'it does not end');
          is(await until(() => T.seen('match-over-screen'), 4000), 'no results');
          is(await page.evaluate(() => document.getElementById('match-over-title').innerText.trim()), 'the results do not say who won');
          is(await until(() => !T.seen('death-screen'), 2000), 'the death screen lies over the results');
        }
        await page.evaluate(() => { T.fought = gameBots.map(b => b.id); teardownMatchWorld(); selectMode('lobby13'); });
        is(await until(() => inLobby && !isDead, 8000), 'you are not alive in the lobby');
        await until(() => !Object.keys(remoteMeshes).some(id => !players[id]), 4000);
        const left = await page.evaluate(() => ({ bots: gameBots.filter(b => T.fought.includes(b.id)).length, bodies: Object.keys(remoteMeshes).filter(i => !players[i]), guns: T.guns(), over: T.seen('match-over-screen'), death: T.seen('death-screen') }));
        is(!left.bots, `${left.bots} bots of the match are left in the lobby`); is(!left.bodies.length, `${left.bodies.length} bodies nobody belongs to (${left.bodies.slice(0, 3)})`); is(left.guns === guns, 'the guns are not what they were');
        is(!left.over && !left.death, 'the results or the death screen are still up in the lobby');
      } catch (e) { if (e) notes.push('stopped: ' + String(e.message).split('\n')[0].slice(0, 200)); }
      if (errors.length) notes.push('error on the page: ' + [...new Set(errors)].slice(0, 3).join(' ;; ').slice(0, 300));
      said++; if (notes.length) bad.push(id);
      console.log(`${notes.length ? '✗' : '✓'} ${id} (${((Date.now() - began) / 1000).toFixed(1)} s)${notes.length ? '  ' + notes.join(' · ') : ''}`);
    }
  } finally { await browser.close(); }
  console.log(`${said - bad.length} of ${said} modes begin, end and let you go`);
  process.exit(bad.length || !said ? 1 : 0);
})().catch(e => { console.error('✗ ' + (e.stack || e)); process.exit(1); });
