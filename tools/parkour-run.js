#!/usr/bin/env node
// Runs over the parkour courses without a browser: the whole game in Node, and the robot of public/parkour-robot.js in it.
//   node tools/parkour-run.js trains [m/s] [heat 0 to 1]    one stage with the last walls behind it, and what the robot does on the way (for whoever builds a stage)
//   node tools/parkour-run.js pick                          the courses of the first twenty levels: the letters for PICKED in public/parkour.js (after a change of the stages)
// As a module: require('./parkour-run')() -> { run, race }.   race({ seed, hot, hard, only }, { most, slow, rough, dt, … }) -> what the robot says, and the course (row)
module.exports = () => {
  const run = require('./booted-game')();
  run(`playSoundEvent = flashScreen = grantSpawnShield = showAnnouncement = spawnHitParticle = () => {}; finishMap('parkour'); activeMapName = 'parkour'; gameStarted = true; inLobby = isDead = countdownActive = false; activeSlot = 'melee'; selectedMeleeIdx = MELEE_ITEMS.findIndex(m => m.id === 'fists');
    selectedModeConfig = GAME_MODE_CONFIGS.parkour; match = { type: 'parkour', cfg: GAME_MODE_CONFIGS.parkour, active: true, roundActive: true, ffaKills: {} }; 0`);
  const race = run(`(plan, how = {}) => { const C = PVP_PARKOUR; C.build(C.deal(plan.seed, plan)); const r = C.robot.run(how); return { ...r, row: C.course.row.map(s => s.id) }; }`);
  return { run, race };
};
if (require.main === module) {
  const { run, race } = module.exports(), [what, most = 11, hot = .5] = process.argv.slice(2), clean = plan => [11.4, 9].every(most => { const r = race(plan, { most }); return r.done && !r.falls; });
  if (what === 'pick') {
    const FIRST = ['vents', 'climb', 'bars', 'climb', 'vents', 'bars', 'climb', 'bars'], HARDER = ['trains', 'decks', 'chimneys'], level = run('n => PVP_PARKOUR.level(n)'), deal = run('(seed, how) => PVP_PARKOUR.deal(seed, how).row.map(s => s.id).filter(id => id !== "walls")'); let letters = '', one = [], two = [];
    for (let n = 1; n <= 20; n++) {
      const all = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].map(c => [c, deal(`level ${n}${c}`, level(n))]).filter(([, row]) => (!FIRST[n - 1] || row[0] === FIRST[n - 1]) && (n > 1 || !row.some(id => HARDER.includes(id))))
        .map(([c, row]) => [row.reduce((s, id, i) => s + 2 * one.includes(id) + two.includes(id) + 3 * (one[i] === id) + (two[i] === id), 0), c, row]).sort((a, b) => a[0] - b[0]), got = all.find(([, c]) => clean({ ...level(n), seed: `level ${n}${c}` }));
      if (!got) throw new Error('no course for level ' + n); letters += got[1]; two = one; one = got[2]; console.log(String(n).padStart(2), got[1], one.join(' '));
    }
    console.log(letters);
  } else {
    const r = race({ seed: 'try', hot: +hot, only: [what] }, { most: +most, max: 60, log: (t, said, p, feet, M) => { const [from, high] = run('i => [PVP_PARKOUR.course.starts[i], PVP_PARKOUR.course.tops[i]]')(Math.min(M.at + 1, 2)); console.log(t.toFixed(2).padStart(6), String(said).padEnd(12), `x ${p.x.toFixed(1)}  f ${(from - p.z).toFixed(1)}  h ${(feet - high).toFixed(1)}  ${M.speed.toFixed(1)} m/s`); } });
    console.log(r.done ? `through in ${r.done.toFixed(1)} s, falls ${r.falls}` : 'does not get through', JSON.stringify(r.fell));
  }
  process.exit(0);
}
