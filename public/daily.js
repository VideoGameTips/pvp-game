// 🎯 TODAY'S GOALS on the page: the card on the mode screen, the same one on the results, a line at the side when one is done.
// Which goals there are and what counts: daily-goals.js. The game calls kill() for a kill of yours (contractsOnKill), over() at the end of a match
// (awardMatchCredits) and paint() when your account shows (updateUserInfoBar); everything else is looked up here, once a second.
//
// How far you are is kept on this device, for each account by itself (localStorage 'pvp_daily_v1:<name>', this day's only). What a goal pays, and that
// it pays once, is up to the server (/shop/daily). When the line is down a goal that is done waits, and is paid the next time.
(() => {
  'use strict';
  const G = window.PVP_GOALS, $ = id => document.getElementById(id), icon = window.PVP_ICON;
  I18N.add({
    ...Object.fromEntries(G.LISTS.flat().map(g => [g.en, g.zh])),
    "TODAY'S GOALS": '今日任务', 'New ones every day': '每天换新的', 'All done! New ones tomorrow.': '全部完成！明天有新的。', 'Goal done': '任务完成',
  });
  let who = null, day = 0, skew = 0, at = {}, paid = new Set(), asked = '', sending = null;
  let of = null, seen = null;                             // the match these numbers are of
  const now = () => Date.now() + skew, goals = () => G.today(day), done = g => paid.has(g.id) || G.have(at[g.id]) >= g.n;
  const key = () => 'pvp_daily_v1:' + who, pays = () => !!currentUser && !currentUser.isAdmin;
  const save = () => { try { localStorage.setItem(key(), JSON.stringify({ day, at })); } catch (e) {} };
  function read() {                                       // (before every change: the same account may play in another tab)
    try {
      const saved = JSON.parse(localStorage.getItem(key()) || 'null'), ok = saved?.day === day && saved.at && typeof saved.at === 'object';
      at = ok ? Object.fromEntries(Object.entries(saved.at).filter(([, v]) => v >= 0 && Number.isFinite(v) || Array.isArray(v))) : {};
    } catch (e) { at = {}; }
  }
  function sync() {                                       // somebody else, or midnight
    const name = currentUser?.username || '', date = G.dayOf(now());
    if (name === who && date === day) return;
    who = name; day = date; paid = new Set(); read();
  }

  // ── the server ──
  const ask = goal => authRequest('/shop/daily', { username: currentUser.username, password: currentUser.password, ...(goal ? { goal } : {}) });
  function heard(r, name) {
    if (!r?.ok || currentUser?.username !== name) return false;
    skew = r.now - Date.now(); sync();
    if (r.day === day) paid = new Set(r.paid);
    if (r.credits !== undefined && r.credits !== currentUser.credits) { currentUser.credits = r.credits; updateUserInfoBar(); }
    return true;
  }
  // Tells the server of every goal that is done and not paid yet, one after the other. fresh: those that were done just now, and are told of.
  function settle(fresh = []) {
    if (!pays()) { for (const g of fresh) say(g, 0); draw(); return; }
    sending = (sending || Promise.resolve()).then(async () => {
      const name = who, left = [...fresh];
      if (asked !== name + day) { if (heard(await ask(), name)) asked = name + day; }
      for (const g of goals()) {
        if (who !== name || !done(g) || paid.has(g.id)) continue;
        const r = await ask(g.id), new_ = left.includes(g);
        if (!heard(r, name)) { if (new_) say(g, 0); continue; }
        if (r.awarded || new_) say(g, r.awarded);
      }
      draw();
    }).catch(e => console.warn('[daily]', e));
  }
  function say(g, got) {
    if (match?.over) return;                              // (the results have the whole card)
    pushFeedLine(`${I18N.t('Goal done')} · ${I18N.t(g.en)}` + (got ? ` · ${I18N.t(`+${got} donuts`)}` : ''), '', '#8fe3ae', true, true);
    playSoundEvent('headshot', { volume: .8, minGap: 0, tier: 'blue' });
  }

  // ── what happens in a match ──
  function happened(e) {
    sync(); read();
    const fresh = []; let changed = false;
    for (const g of goals()) {
      if (done(g)) continue;
      const next = G.count(g, at[g.id], e);
      if (next === at[g.id] || next === undefined) continue;
      at[g.id] = next; changed = true;
      if (done(g)) fresh.push(g);
    }
    if (changed) save();
    if (fresh.length) settle(fresh);
  }
  const counts = () => _contractsCount() && !modeRules().own && !modeRules().practice;
  function look() {                                       // once a second, and at the end
    if (!match || !counts()) return;
    const S = match.stats || {}, t = performance.now();
    if (of !== match) { of = match; seen = { t, hits: S.hits || 0, heads: S.heads || 0, kills: 0, life: 0, deaths: match.deaths || 0 }; }
    const e = { type: 'live', mode: currentModeId(), minutes: match.active || match.over ? Math.min(2, (t - seen.t) / 1000) / 60 : 0, hits: (S.hits || 0) - seen.hits, heads: (S.heads || 0) - seen.heads,
      floor: match.zombie?.tower?.topFloor, waves: match.type === 'laststand' && lastStandState ? lastStandState.wave - 1 : 0, gun: (match.gunTier?.[myId] || 0) + 1 };
    if (match.type === 'br' && match.active && !match.cfg.squad && match.lives[myId] > 0) e.left = Object.values(match.lives).filter(n => n > 0).length;
    Object.assign(seen, { t, hits: S.hits || 0, heads: S.heads || 0 });
    happened(e);
  }
  const slotOf = id => { const w = WEAPONS.find(x => x.id === id); return w ? w.slot === 'secondary' ? 'secondary' : 'primary' : MELEE_ITEMS.some(x => x.id === id) ? 'melee' : 'support'; };
  function kill(weaponId) {
    if (!match || !counts()) return;
    if (of !== match) look();
    if (seen.deaths !== match.deaths) { seen.deaths = match.deaths; seen.life = 0; }
    seen.kills++; seen.life++;
    const weapon = contractWeaponKey(weaponId);
    happened({ type: 'kill', mode: currentModeId(), weapon, slot: slotOf(weapon), one: seen.kills, life: seen.life });
  }
  function over(m, won) {
    if (m && counts()) { look(); happened({ type: 'over', mode: currentModeId(), won }); }
    draw();
  }

  // ── the card ──
  const group = id => PVP_SETS.groups.some(g => g.modes.includes(id));
  const gameOf = id => PVP_SETS.isParty(id) ? 'party' : id.startsWith('koth') ? 'hill' : ['zombies', 'laststand'].includes(id) ? 'zombies' : 'arena';
  const link = id => { const game = gameOf(id); return new URL(document.baseURI).pathname.startsWith('/pvp/') ? `/${PVP_GAMES[game].slug}/` : `?game=${game}`; };      // (one of the other three games of this page)
  function row(g, withWay) {
    const n = done(g) ? g.n : G.have(at[g.id]), go = withWay && g.go && !done(g);
    const inside = `<i class="dg-mark">${icon(done(g) ? 'check' : g.go ? PVP_SETS.icon(g.go) : 'star')}</i><b>${g.en}</b>
      <span class="dg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${g.n}" aria-valuenow="${n}"><i style="width:${n / g.n * 100}%"></i></span><small data-no-i18n>${n}/${g.n}</small>
      ${pays() ? `<em data-no-i18n>${icon('donut')}${g.pay}</em>` : ''}`;
    const cls = `dg-goal${done(g) ? ' done' : ''}`;
    return !go ? `<div class="${cls}">${inside}</div>` : group(g.go) ? `<button type="button" class="${cls}" data-go="${g.go}">${inside}</button>` : `<a class="${cls}" href="${link(g.go)}">${inside}</a>`;
  }
  function place(id, after) {
    let el = $(id);
    if (!el) { el = document.createElement('section'); el.id = id; el.className = 'daily'; $(after).after(el); }
    return el;
  }
  function draw() {
    sync();
    const html = way => `<header><h3>TODAY'S GOALS</h3><small>${goals().every(done) ? 'All done! New ones tomorrow.' : 'New ones every day'}</small></header><div>${goals().map(g => row(g, way)).join('')}</div>`;
    for (const [id, after, way] of [['daily-card', 'mode-quick', true], ['match-over-daily', 'match-over-actions', false]]) {
      const el = place(id, after), text = html(way);
      if (el._text !== text) { el._text = text; el.innerHTML = text; }
    }
    // The results of a phone on its side: under the buttons there is no room, so it stands on top of the other column (which a match without a fight does not have).
    const card = $('match-over-daily'), more = $('match-over-more'), side = innerHeight <= 480 && more.style.display !== 'none';
    if (side !== (card.parentElement === more)) side ? more.prepend(card) : $('match-over-actions').after(card);
  }
  function paint() { if (currentUser && asked !== currentUser.username + G.dayOf(now())) settle(); draw(); }

  window.PVP_DAILY = { kill, over, paint };
  paint();
  $('daily-card').addEventListener('click', e => { const id = e.target.closest('[data-go]')?.dataset.go; if (id) selectMode(id); });
  setInterval(() => { try { if (inLiveMatch() && !document.hidden) look(); } catch (e) { console.warn('[daily]', e); } }, 1000);
})();
