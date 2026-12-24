// 🏆 RANKED, the client half: the twelve badges, the ladder panel, the rank card on the match-over screen, and telling the server how a ranked match ended.
// The ratings themselves live on the server (public/rank-core.js is the shared ladder). Only 1v1 and 2v2 against real, signed-in players are ranked.
(function () {
  const R = window.PVP_RANK;
  if (!R || typeof socket === 'undefined') return;

  // Every rank builds around the same shield and diamond. The silhouette earns its layers before it earns a crown.
  const LOOK = [ // shadow, metal, edge, jewel
    ['#543124', '#9c6149', '#d09674', '#d9ab92'], // Copper
    ['#533327', '#ad793b', '#efbe75', '#f6cd8a'], // Bronze
    ['#33424b', '#84939b', '#d9e4ea', '#f0f5fa'], // Silver
    ['#715020', '#c79839', '#ffe09a', '#fff0b1'], // Gold
    ['#214450', '#779da5', '#e0ffff', '#91f3e1'], // Platinum
    ['#38244b', '#8360ae', '#e0b7f3', '#e8a8ff'], // Amethyst
    ['#172e58', '#3673b6', '#9bcfff', '#79d4ff'], // Sapphire
    ['#101016', '#272730', '#92919f', '#ff5474'], // Obsidian
    ['#253d52', '#7ab0c6', '#e6fcff', '#c2f6ff'], // Diamond
    ['#47213e', '#ad4e7d', '#ffc1dc', '#ffe5ed'], // Master
    ['#471c28', '#a4243c', '#ffb0a6', '#ffe3c6'], // Grandmaster
    ['#695032', '#b58a41', '#ffebae', '#fff8dc'], // Legend
  ];
  function badge(rank, size = 96) {
    rank = Math.max(0, Math.min(LOOK.length - 1, Math.trunc(rank) || 0));
    const c = document.createElement('canvas'); c.width = c.height = size;
    c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d'), [dark, metal, edge, jewel] = LOOK[rank];
    const obsidian = rank === 7, legend = rank === LOOK.length - 1;
    g.scale(size / 100, size / 100); g.lineJoin = 'round'; g.lineCap = 'round';
    const path = (pts, fill, stroke, width = 1, close = true) => {
      g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
    };
    const alloy = (top, bottom) => {
      const q = g.createLinearGradient(24, top, 76, bottom);
      q.addColorStop(0, edge); q.addColorStop(.46, metal); q.addColorStop(1, dark); return q;
    };
    const shield = (w, y, bottom) => [[50,y],[50+w,y+11],[50+w,y+35],[50+w*.72,bottom-12],[50,bottom],[50-w*.72,bottom-12],[50-w,y+35],[50-w,y+11]];
    const diamond = (x, y, w, h = w) => [[x,y-h],[x+w,y],[x,y+h],[x-w,y]];

    if (legend) {
      g.strokeStyle = '#e9c674'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(50, 49, 38, 3.67, 5.75); g.moveTo(79, 72); g.arc(50, 49, 37, .67, 2.47); g.stroke();
      path(diamond(20,25,1.6),edge); path(diamond(80,25,1.6),edge);
    }
    if (rank >= 3) for (const side of [-1, 1]) {
      const plate = (pts, fill, stroke, width, close) => path(pts.map(([x,y]) => [50 + side*x,y]),fill,stroke,width,close);
      const span = [25, 29, 32, 36, 43, 36, 39, 42, 46][rank - 3];
      const tip = obsidian ? 21 : legend ? 17 : rank >= 8 ? 24 : 43 - (rank - 3) * 3;
      const feathers = rank < 5 ? 1 : rank < 8 ? 2 : legend ? 4 : 3;
      for (let i = feathers - 1; i >= 0; i--) {
        const x = span-i*3.9, y = tip+i*12;
        plate([[19,44+i*5],[x,y],[x-4,y+13],[x-8,y+22],[18,61+i*6]],alloy(y,y+27),obsidian ? '#676575' : dark,1.4);
        plate([[23,47+i*5],[x-1,y+3]],null,obsidian ? '#92919f' : edge,1,false);
      }
    }

    const w = rank < 2 ? 19 + rank*2 : 22, top = legend ? 31 : rank >= 8 ? 24 : rank < 3 ? 22 : 23, bottom = rank < 3 ? 79 + rank*2 : 86;
    path(shield(w,top,bottom), rank === 0 ? metal : alloy(top,bottom), rank === 0 ? dark : '#090d15', 2.5);
    path(shield(w-4,top+4,bottom-5),rank === 0 ? '#85513e' : obsidian ? '#14121a' : dark, rank === 0 ? edge : metal,1.1);
    if (rank >= 2) path([[50-w+2,top+13],[50,top+2],[50+w-2,top+13]],null,edge,1.4,false);
    const y = top + 27, gem = Math.min(13,7 + Math.floor(rank*.65));
    if (rank === 0) {
      path(diamond(50,y,gem,gem+2),dark,edge,1.4);
    } else {
      path(diamond(50,y,gem+2,gem+5),jewel,rank >= 5 ? edge : dark,1.1);
      path([[50,y-gem-5],[50+gem+2,y],[50,y+gem+5],[52,y-1]],obsidian ? '#922c4a' : metal);
      path([[50,y-gem-4],[52,y-1],[50-gem-1,y]],'#ffffff40');
    }
    if (rank >= 4) {
      path([[39,bottom-16],[50,bottom-10],[61,bottom-16]],null,obsidian ? '#975065' : edge,1.5,false);
      if (rank >= 6) path([[43,bottom-8],[50,bottom-4],[57,bottom-8]],null,metal,1.4,false);
    }
    if (obsidian) for (const side of [-1,1]) {
      path([[50+side*22,38],[50+side*14,45],[50+side*17,51],[50+side*13,62]],null,'#d45470',1.15,false);
    }
    if (rank === 9 || rank === 10) {
      path([[32,24],[40,17],[50,21-rank+9],[60,17],[68,24],[62,28],[50,24],[38,28]],alloy(16,30),edge,1.15);
      if (rank === 10) path(diamond(50,13,3,5),edge,dark,1);
    }
    if (legend) {
      path([[31,13],[42,20],[50,6],[58,20],[69,13],[64,30],[50,34],[36,30]],alloy(9,35),'#fff1be',1.5);
      path(diamond(50,22,4,6),'#fff8dc','#80562e',1.2);
      path([[40,26],[50,29],[60,26]],null,'#fff8dc',1.35,false);
      path(diamond(50,88,3.4,6),edge,dark,1.1);
    }
    return c;
  }

  // The ranks in Chinese. (The rest of this window is in i18n.js; there "Gold" would rename everything else called Gold as well.)
  const ZH = ['黄铜', '青铜', '白银', '黄金', '铂金', '紫晶', '蓝宝石', '黑曜石', '钻石', '大师', '宗师', '传奇'];
  const inTheirLanguage = label => window.I18N?.lang !== 'zh' ? label : String(label).replace(/^[A-Z][a-z]+/, name => ZH[R.RANKS.indexOf(name)] || name);

  // ── what the server last told us about you ──
  const state = { me: null, top: null };
  const logged = () => typeof currentUser !== 'undefined' && currentUser && currentUser.username && !currentUser.isGuest;
  async function loadMe() {
    if (!logged() || typeof authRequest !== 'function') return null;
    const r = await authRequest('/rank/me', { username: currentUser.username, password: currentUser.password });
    if (r && r.ok) state.me = r.rank;
    return state.me;
  }
  async function loadTop() { const r = await authRequest('/rank/top', {}, 'GET'); if (r && r.ok) state.top = r.top; return state.top; }

  // ── the panel ──
  async function open() {
    const loading = PVP_UI.open('rk-panel', 'RANKED', '<p class="win-note">Loading…</p>', { wide: true });
    const [me, top] = await Promise.all([logged() ? loadMe() : null, loadTop()]);
    if (!loading.isConnected || loading.style.display === 'none') return;                               // closed before the answer came
    const t = me ? R.tierOf(me.points) : null, esc = escapeHTML, name = label => esc(inTheirLanguage(label));
    const panel = PVP_UI.open('rk-panel', 'RANKED', `<p class="win-note">1v1 and 2v2 against real players are ranked. Every point you win is a point the other side loses: beat someone better than you and you gain more, someone worse and you gain less. Leave a ranked match early and it counts as a loss. Meeting the same people again and again pays less.</p>
      ${me ? `<div class="rk-me"><span id="rk-badge"></span><div><b>${name(t.label)}</b><div class="rk-bar"><i style="width:${t.division == null ? 100 : t.rr}%"></i></div>
        <span>${t.division == null ? 'Legend: the top of the ladder' : t.toNext + ' RR to the next division'}</span><br><span>${me.wins} wins · ${me.losses} losses · ${me.draws} draws · best ${name(me.peakLabel)}</span></div></div>` : '<p class="win-say">Sign in to get a rank.</p>'}
      <div class="rk-ladder">${R.RANKS.map((label, i) => `<div class="${t && t.rank === i ? 'on' : ''}">${name(label)}</div>`).join('')}</div>
      <h3>TOP PLAYERS</h3>${top && top.length ? PVP_UI.table(['#', 'Player', 'Rank', 'Wins', 'Games'], top.map((r, i) => [i + 1, `<span data-no-i18n>${esc(r.name)}</span>`, name(r.label), r.wins, r.games])) : '<p class="win-note">Nobody has played a ranked match yet.</p>'}`, { wide: true });
    if (me) panel.querySelector('#rk-badge').append(badge(t.rank, 104));
    panel.querySelectorAll('.rk-ladder > div').forEach((step, i) => step.prepend(badge(i, 52)));
  }

  // a button on the mode screen, where 1v1 and 2v2 are picked
  const btn = document.createElement('button'); btn.id = 'rk-open'; btn.innerHTML = PVP_ICON('medal') + '<span>RANKED</span>'; btn.onclick = open;
  const attach = () => { document.getElementById('mode-tools')?.prepend(btn); };                       // in the row with the others: floating in the corner, it lay on MORE
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach); else attach();

  // ── a ranked match: say so, and report how it ended ──
  let current = null;
  socket.on('lobbyStart', d => {
    current = d && d.ranked ? { matchId: d.matchId, mode: d.mode, reported: false } : null;
    if (current && typeof showAnnouncement === 'function') {
      const them = (d.opponents || []).filter(o => o.rating != null).map(o => inTheirLanguage(R.tierOf(o.rating).label)).join('  ·  ');
      try { showAnnouncement('RANKED MATCH', them ? 'Opponents: ' + them : 'Win to climb the ladder', '#ffd86a', 3000); } catch (e) {}
    }
  });
  const originalAward = window.awardMatchCredits;
  if (typeof originalAward === 'function') {
    window.awardMatchCredits = function (kills, won, draw) {
      if (current && !current.reported) { current.reported = true; socket.emit('rankedReport', { matchId: current.matchId, won: !!won, draw: !!draw }); }
      return originalAward.apply(this, arguments);
    };
  }
  socket.on('rankUpdate', u => {
    if (u && u.after) state.me = u.after;
    current = null;
    const after = u.after ? R.tierOf(u.after.points) : null, before = u.before;
    let msg;
    if (u.result === 'void') msg = 'Ranked: ' + (u.why || 'no change');
    else {
      const sign = u.delta > 0 ? '+' : '';
      msg = sign + u.delta + ' RR · ' + (u.result === 'win' ? 'WIN' : u.result === 'loss' ? 'LOSS' : 'DRAW') + (u.why === 'forfeit' ? ' (forfeit)' : '') +
        (after ? ' · ' + (before && before.label !== after.label ? inTheirLanguage(before.label) + ' → ' : '') + inTheirLanguage(after.label) : '') + (u.farmed ? ' · repeat opponent: reduced' : '');
    }
    if (typeof pushFeedLine === 'function') { try { pushFeedLine(msg, '', u.delta > 0 ? '#7dffa0' : u.delta < 0 ? '#ff8a8a' : '#ffd86a', false); } catch (e) {} }
    const over = document.getElementById('match-over-screen');
    if (over) {
      let row = document.getElementById('match-over-rank');
      if (!row) { row = document.createElement('div'); row.id = 'match-over-rank'; const stats = document.getElementById('match-over-stats'); stats ? stats.after(row) : over.appendChild(row); }
      row.innerHTML = ''; if (after) row.appendChild(badge(after.rank, 40)); const span = document.createElement('span'); span.textContent = msg; row.appendChild(span);
    }
  });
  window.PVP_RANKED = { badge, open, loadMe, state };
})();
