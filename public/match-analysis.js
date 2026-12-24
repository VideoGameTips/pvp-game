// ── 📊 MATCH ANALYSIS ────────────────────────────────────────────────────────────────────────────────────────────────
// Every match keeps its own tally (on match.stats): shots (a shotgun blast is its pellets), real hits, headshots, damage
// dealt and taken, kills, and all of it per weapon. When the match ends it is boiled down to one line, saved with your
// sensitivity and field of view (the last 60 matches, on this device), and an ANALYSIS button on the results screen opens
// the report: this match against your average of the last ten, what changed and in which direction, your weapons, and the
// answer to "did the new sensitivity actually help": your results grouped by sensitivity. Settings -> Match analysis opens
// the latest report any time. Nothing here touches your account or ranked points, and nothing is sent anywhere.
const MATCH_HISTORY_KEY = 'pvp_match_history', MATCH_HISTORY_CAP = 60, MATCH_BASELINE = 10;
function matchHistory() { try { const v = JSON.parse(localStorage.getItem(MATCH_HISTORY_KEY) || '[]'); return Array.isArray(v) ? v.filter(m => m && typeof m === 'object') : []; } catch (e) { return []; } }
function saveMatchHistory(list) { while (list.length > MATCH_HISTORY_CAP) list.shift(); try { localStorage.setItem(MATCH_HISTORY_KEY, JSON.stringify(list)); } catch (e) {} }
function matchMetrics(m) {
  return { acc: m.shots > 0 ? Math.min(1, m.hits / m.shots) : null, hs: m.hits > 0 ? m.heads / m.hits : null, dpm: m.secs > 0 ? m.damage / (m.secs / 60) : null,
    kd: m.kills / Math.max(1, m.deaths), taken: m.taken, kills: m.kills, deaths: m.deaths, damage: m.damage };
}
// metric -> [label, format, higher is better?]
const MATCH_METRICS = { acc: ['ACCURACY', v => Math.round(v * 100) + '%', true, 0.02], hs: ['HEADSHOTS', v => Math.round(v * 100) + '%', true, 0.02], dpm: ['DAMAGE / MIN', v => Math.round(v), true, 5],
  kd: ['K/D', v => v.toFixed(2), true, 0.1], damage: ['DAMAGE DEALT', v => Math.round(v), true, 20], taken: ['DAMAGE TAKEN', v => Math.round(v), false, 20], kills: ['KILLS', v => Math.round(v), true, 0.5], deaths: ['DEATHS', v => Math.round(v), false, 0.5] };
const _avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
// This match against the average of the (up to) ten before it; the result of each metric says how much it moved, and whether that is good.
function analyzeMatch(cur, past, window = MATCH_BASELINE) {
  const base = past.slice(-window), cm = matchMetrics(cur), bm = base.map(matchMetrics), rows = [];
  for (const [key, [label, fmt, higherBetter, eps]] of Object.entries(MATCH_METRICS)) {
    const v = cm[key], vals = bm.map(m => m[key]).filter(x => x != null), b = _avg(vals);
    const diff = v != null && b != null ? v - b : null;
    rows.push({ key, label, value: v, base: b, diff, fmt, better: diff == null || Math.abs(diff) < eps ? null : (diff > 0) === higherBetter });
  }
  const notes = [], R = k => rows.find(r => r.key === k);
  if (!base.length) notes.push('This is the first match on record here. From the next one on, each report compares it with your average.');
  else {
    const a = R('acc'); if (a.diff != null && a.better !== null) notes.push(`Accuracy ${Math.round(a.value * 100)}%: ${Math.round(Math.abs(a.diff) * 100)} points ${a.diff > 0 ? 'above' : 'below'} your average of ${Math.round(a.base * 100)}% over ${base.length} match${base.length > 1 ? 'es' : ''}.`);
    const h = R('hs'); if (h.diff != null && h.better !== null) notes.push(`Headshot rate ${Math.round(h.value * 100)}%, ${h.diff > 0 ? 'up' : 'down'} ${Math.round(Math.abs(h.diff) * 100)} points on your average.`);
    const d = R('dpm'); if (d.diff != null && d.better !== null) notes.push(`You dealt ${Math.round(d.value)} damage a minute, ${d.diff > 0 ? 'more' : 'less'} than your usual ${Math.round(d.base)}.`);
    const t = R('taken'); if (t.diff != null && t.better !== null && t.base > 0) notes.push(`You took ${t.diff > 0 ? 'more' : 'less'} damage than usual (${Math.round(t.value)} against ${Math.round(t.base)}).`);
  }
  const used = cur.top.filter(w => w[1] >= 15 && w[2] > 0).sort((x, y) => y[2] / y[1] - x[2] / x[1])[0];
  if (used) notes.push(`Most accurate weapon: ${weaponDisplayName(used[0])} (${Math.round(used[2] / used[1] * 100)}% over ${used[1]} shots).`);
  const dmg = cur.top[0]; if (dmg && dmg[4] > 0) notes.push(`Most damage: ${weaponDisplayName(dmg[0])} with ${dmg[4]}${dmg[5] ? ' and ' + dmg[5] + ' kill' + (dmg[5] > 1 ? 's' : '') : ''}.`);
  const sens = sensitivityGroups([...past, cur]), me = sens.find(g => g.sens === Math.round(cur.sens * 20) / 20), others = sens.filter(g => g !== me && g.n >= 2).sort((x, y) => y.n - x.n)[0];
  let sensNote = null;
  if (me && me.n >= 2 && others && me.acc != null && others.acc != null) {
    const d = me.acc - others.acc, few = Math.min(me.n, others.n) < 4;
    sensNote = Math.abs(d) < 0.02 ? `At ${me.sens.toFixed(2)}× (${me.n} matches) your accuracy is about the same as at ${others.sens.toFixed(2)}× (${others.n} matches): ${Math.round(me.acc * 100)}% against ${Math.round(others.acc * 100)}%.`
      : `At ${me.sens.toFixed(2)}× (${me.n} matches) your accuracy averages ${Math.round(me.acc * 100)}%, ${d > 0 ? 'better' : 'worse'} than ${Math.round(others.acc * 100)}% at ${others.sens.toFixed(2)}× (${others.n} matches).` + (few ? ' Only a few matches so far: take it as a hint, not an answer.' : '');
  } else if (me && me.n < 2) sensNote = `This is your first match at ${me.sens.toFixed(2)}×. Play a few more and the report can say whether it helped.`;
  if (sensNote) notes.push(sensNote);
  return { rows, notes, base: base.length, sens };
}
// Matches grouped by sensitivity (to the nearest 0.05): how many, and the averages.
function sensitivityGroups(list) {
  const g = {};
  for (const m of list) { const k = Math.round((m.sens || 1) * 20) / 20, o = g[k] || (g[k] = { sens: k, n: 0, acc: [], hs: [], dpm: [] }), mm = matchMetrics(m); o.n++; if (mm.acc != null) o.acc.push(mm.acc); if (mm.hs != null) o.hs.push(mm.hs); if (mm.dpm != null) o.dpm.push(mm.dpm); }
  return Object.values(g).map(o => ({ sens: o.sens, n: o.n, acc: _avg(o.acc), hs: _avg(o.hs), dpm: _avg(o.dpm) })).sort((a, b) => a.sens - b.sens);
}
// The match that has just ended is kept, and its report is behind a button under the result.
function keepMatch(m) {
  const list = matchHistory(); list.push(m); saveMatchHistory(list);
  if (document.getElementById('match-analysis-btn')) return;
  const b = document.createElement('button'); b.id = 'match-analysis-btn'; b.className = 'btn'; b.textContent = 'MATCH ANALYSIS';
  b.addEventListener('click', openMatchAnalysis);
  document.getElementById('match-over-actions').after(b);
}
// What your last match says about how you play.
function openMatchAnalysis() {
  try { releasePointer(); } catch (e) {}
  const { open, table } = _ui(), all = matchHistory(), cur = all[all.length - 1];
  if (!cur) { open('match-analysis-panel', 'MATCH ANALYSIS', '<p class="win-note">No matches on record yet. Finish a match (a few shots at least) and its report appears here and on the results screen.</p>', { back: openSettingsHub }); return; }
  const A = analyzeMatch(cur, all.slice(0, -1)), day = t => new Date(t).toLocaleDateString(I18N.lang === 'zh' ? 'zh-CN' : 'en', { month: 'short', day: 'numeric' }), pct = v => v == null ? '–' : _pct(v), n = v => v == null ? '–' : Math.round(v), mode = m => I18N.t(String(m.mode).toUpperCase());
  const mark = r => r.better === null ? '–' : `<b class="${r.better ? 'good' : 'bad'}">${r.better ? '▲' : '▼'}</b>`;
  const panel = open('match-analysis-panel', 'MATCH ANALYSIS', `
    <p class="win-note">${[mode(cur), cur.map || '', Math.floor(cur.secs / 60) + ':' + String(cur.secs % 60).padStart(2, '0'), day(cur.t), cur.win === 1 ? 'WIN' : cur.win === 0 ? 'LOSS' : 'DRAW'].filter(Boolean).join(' · ')}</p>
    <h3>WHAT STANDS OUT</h3><ul class="win-list">${A.notes.map(x => `<li>${x}</li>`).join('')}</ul>
    <h3>${'THIS MATCH AGAINST YOUR LAST ' + (A.base || 0) + ' ' + (A.base === 1 ? 'MATCH' : 'MATCHES')}</h3>
    ${table(['', 'THIS MATCH', 'YOUR AVERAGE', ''], A.rows.map(r => [r.label, `<b>${r.value == null ? '–' : r.fmt(r.value)}</b>`, r.base == null ? '–' : r.fmt(r.base), mark(r)]))}
    ${cur.top.length ? '<h3>WEAPONS</h3>' + table(['WEAPON', 'SHOTS', 'HITS', 'ACC', 'HS', 'DMG', 'KILLS'], cur.top.map(w => [weaponDisplayName(w[0]), w[1], w[2], pct(w[1] ? Math.min(1, w[2] / w[1]) : 0), pct(w[2] ? w[3] / w[2] : 0), w[4], w[5]])) : ''}
    <h3>YOUR RESULTS BY SENSITIVITY</h3>${table(['SENS', 'MATCHES', 'ACC', 'HS', 'DMG/MIN'], A.sens.map(g => [_times(g.sens), g.n, pct(g.acc), pct(g.hs), n(g.dpm)]), A.sens.findIndex(g => g.sens === Math.round(cur.sens * 20) / 20))}
    <h3>RECENT MATCHES</h3>${table(['DAY', 'MODE', '', 'ACCURACY', 'HS', 'DMG/MIN', 'K/D', 'SENS'], all.slice(-10).reverse().map(m => { const x = matchMetrics(m); return [day(m.t), mode(m), m.win === 1 ? 'WIN' : m.win === 0 ? 'LOSS' : '–', pct(x.acc), pct(x.hs), n(x.dpm), m.kills + '/' + m.deaths, _times(m.sens || 1)]; }), 0)}
    <div class="win-foot"><button class="btn main" data-do="aim">AIM LAB</button><button class="btn" data-do="clear">CLEAR HISTORY</button></div>`, { wide: true, back: openSettingsHub });
  _ui().on(panel, 'do', what => { if (what === 'aim') return withPack('aimLab', () => openAimLab()); try { localStorage.removeItem(MATCH_HISTORY_KEY); } catch (e) {} openMatchAnalysis(); });
}
