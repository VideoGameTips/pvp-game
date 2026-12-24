// 🎯 TODAY'S THREE GOALS: which there are, which three it is today, and what counts for each. Everybody has the same three, from midnight to midnight in
// Beijing. The page (daily.js) and the server (server.js, /shop/daily) read this one table; what a goal pays is decided by the server.
//
// A goal: [id, how many, what counts, English, Chinese, { in: only in these modes, slot: only with this slot, go: the mode its button starts }]
// What counts: match (one played to the end), win, modes (different ones), kills, weapons (different ones), one (kills in one match), life (kills in one
// life), hits, heads, minutes, and how far you got: floor, waves, gun; last: still in when so many are left. Every one can be done in ten minutes by
// somebody who is new. A new goal goes at the end of its list.
(function (root) {
  'use strict';
  const HILL = ['koth', 'koth_volcano', 'koth_islands', 'koth_hills'], TOWER = ['m4_tower', 'm4_tower_big', 'm4_tower_super'];
  const PARTY = ['piefight', 'gungame', 'rocket_rumble', 'roulette', 'juggernaut', 'dice_duel', 'oitc', 'sniper_only', 'speedrun'];
  const LISTS = [
    { pay: 50, goals: [                                              // easy, whatever you play
      ['play2', 2, 'match', 'Finish 2 matches', '玩完 2 局'],
      ['hits30', 30, 'hits', 'Hit enemies 30 times', '打中敌人 30 次'],
      ['minutes5', 5, 'minutes', 'Play matches for 5 minutes', '在比赛里玩 5 分钟'],
      ['kills5', 5, 'kills', 'Beat 5 enemies', '打倒 5 个敌人'],
      ['modes2', 2, 'modes', 'Finish 2 different kinds of matches', '玩完 2 种不同的玩法'],
      ['weapons2', 2, 'weapons', 'Beat enemies with 2 different weapons', '用 2 种不同的武器打倒敌人'],
      ['team1', 1, 'match', 'Finish a 5v5 match', '玩完一局 5v5', { in: ['5v5'], go: '5v5' }],
      ['ffa1', 1, 'match', 'Finish an FFA match', '玩完一局混战', { in: ['ffa5', 'ffa15'], go: 'ffa5' }],
    ] },
    { pay: 100, goals: [                                             // a little practice
      ['kills15', 15, 'kills', 'Beat 15 enemies', '打倒 15 个敌人'],
      ['second3', 3, 'kills', 'Beat 3 enemies with your second gun', '用副武器打倒 3 个敌人', { slot: 'secondary' }],
      ['heads5', 5, 'heads', 'Hit 5 heads', '打中 5 次头'],
      ['one8', 8, 'one', 'Beat 8 enemies in one match', '一局里打倒 8 个敌人'],
      ['melee2', 2, 'kills', 'Beat 2 enemies up close, without a gun', '用近战武器打倒 2 个敌人', { slot: 'melee' }],
      ['win1', 1, 'win', 'Win a match', '赢一局'],
      ['life3', 3, 'life', 'Beat 3 enemies in one life', '一条命打倒 3 个敌人'],
      ['hits80', 80, 'hits', 'Hit enemies 80 times', '打中敌人 80 次'],
    ] },
    { pay: 150, goals: [                                             // something else than usual
      ['floor5', 5, 'floor', 'Zombie Tower: get to floor 5', '丧尸塔：上到第 5 层', { in: ['zombies'], go: 'zombies' }],
      ['party1', 1, 'win', 'Win a party game', '派对玩法：赢一局', { in: PARTY, go: 'piefight' }],
      ['hill50', 50, 'last', 'King of the Hill: be one of the last 50', '山丘之王：撑到只剩 50 人', { in: HILL, go: 'koth' }],
      ['gun5', 5, 'gun', 'Gun Game: get to the 5th gun', '枪王之路：拿到第 5 把枪', { in: ['gungame'], go: 'gungame' }],
      ['farm2', 2, 'waves', 'Hold the Farm: beat 2 waves', '守农庄：打退 2 波丧尸', { in: ['laststand'], go: 'laststand' }],
      ['pie5', 5, 'kills', 'Pie Fight: beat 5 enemies', '奶油派大战：打倒 5 个敌人', { in: ['piefight'], go: 'piefight' }],
      ['tower8', 8, 'kills', 'M4 Tower: beat 8 enemies', 'M4 大楼：打倒 8 个敌人', { in: TOWER, go: 'm4_tower' }],
      ['rocket5', 5, 'kills', 'Rocket Rumble: beat 5 enemies', '火箭大乱斗：打倒 5 个敌人', { in: ['rocket_rumble'], go: 'rocket_rumble' }],
    ] },
  ].map(({ pay, goals }) => goals.map(([id, n, what, en, zh, more]) => ({ id, n, what, en, zh, pay, in: null, slot: null, go: null, ...more })));

  const dayOf = ms => Math.floor((ms + 8 * 3600_000) / 86400_000);   // Beijing keeps the same time all year
  const nextDayAt = ms => (dayOf(ms) + 1) * 86400_000 - 8 * 3600_000;
  // Eight days bring every goal of a list once; the next eight in another order beside each other, so that the same three do not come back together.
  const today = day => LISTS.map((list, i) => list[(day * [1, 3, 5][i] + Math.floor(day / list.length) * i) % list.length]);

  // What something that happened makes of a goal's count. `now`: the count so far (a list, where different ones count).
  //   { type: 'kill', mode, weapon, slot, one, life }     one: your kills in this match, life: in this life
  //   { type: 'over', mode, won }                         a match was played to the end
  //   { type: 'live', mode, minutes, hits, heads, floor, waves, gun, left }     since the last time (the first three), and how it stands (left: people still in, you too)
  function count(goal, now, e) {
    const w = goal.what;
    if (goal.in && !goal.in.includes(e.mode)) return now;
    const more = n => Math.min(goal.n, (now || 0) + (n > 0 ? n : 0)), best = n => Math.max(now || 0, Math.min(goal.n, n > 0 ? n : 0));
    const another = x => !x || (now || []).includes(x) || (now || []).length >= goal.n ? now : [...now || [], x];
    if (e.type === 'over') return w === 'match' || w === 'win' && e.won ? more(1) : w === 'modes' ? another(e.mode) : now;
    if (e.type === 'kill') {
      if (goal.slot && goal.slot !== e.slot) return now;
      return w === 'kills' ? more(1) : w === 'weapons' ? another(e.weapon) : w === 'one' ? best(e.one) : w === 'life' ? best(e.life) : now;
    }
    if (['minutes', 'hits', 'heads'].includes(w)) return more(e[w]);
    if (['floor', 'waves', 'gun'].includes(w)) return best(e[w]);
    return w === 'last' && e.left > 0 && e.left <= goal.n ? goal.n : now;
  }
  const have = now => Array.isArray(now) ? now.length : Math.floor((now || 0) + 1e-6);

  const api = { LISTS, dayOf, nextDayAt, today, count, have };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PVP_GOALS = api;
})(typeof window !== 'undefined' ? window : globalThis);
