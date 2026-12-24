// Painting your own: a character's skin or a wrap for the weapons, 16 by 16 dots. And the list in which an admin says yes or no to what was sent.
// Fetched the first time somebody opens it (EXTRA_MODES in map-loader.js). What the game does with a painting: game.js (_pxClean, _pxLoad, _pxRegisterChar, _pxRegisterGun).
const PX_PALETTE = ['#000000', '#1a1a1f', '#3a3a44', '#6a6a76', '#9a9aa6', '#cfcfd8', '#ffffff', '#5a3418', '#8a5428', '#b87a38', '#d9a066',
  '#f2c88a', '#ffe9c8', '#f0c8a0', '#d9a884', '#b07f5e', '#7a1c1c', '#c0392b', '#ff4fa8', '#ff9ac8', '#ffd1e8', '#ff8a3a', '#ffd24a',
  '#fff36a', '#2f8a4a', '#6fe03a', '#b8ff7a', '#0f6a8a', '#2f7fd6', '#7ad8ff', '#3b1466', '#9a6cff'];
let _pxUI = null;                                              // what is being painted: tab, char, gun, part, colour, tool, mirror, steps back
function _pxStore(db) { try { localStorage.setItem(CUSTOM_SKINS_KEY, JSON.stringify(db)); return true; } catch (e) { return false; } }
const _pxCss = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
// Any picture brought down to sixteen by sixteen dots, so that a new one can start from what is already there.
function _pxRaster(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g);
  const d = g.getImageData(0, 0, 16, 16).data;
  return Array.from({ length: 256 }, (_, i) => d[i * 4 + 3] < 10 ? '#808080' : _pxCss(d[i * 4] << 16 | d[i * 4 + 1] << 8 | d[i * 4 + 2]));
}
function _pxTemplateChar(baseId) {
  const a = PIXEL_SKINS[baseId] || PIXEL_SKINS.default, parts = {};
  for (const [k] of PX_CHAR_PARTS) parts[k] = _pxRaster(g => k.split('.').reduce((o, name) => o[name], a)((c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); }));
  return { id: _pxNewId('char'), name: 'My Skin', parts, hand: _pxCss(a.hand), foot: a.foot };
}
function _pxTemplateGun(baseId) {
  const look = WS_LOOKS[baseId], c = document.createElement('canvas'); c.width = c.height = 256;
  WS_PATTERNS[look.pat](c.getContext('2d'), 256, look.c.map(_wsCss), _wsRng('px:' + baseId), look);
  return { id: _pxNewId('gun'), name: 'My Wrap', px: _pxRaster(g => g.drawImage(c, 0, 0, 16, 16)) };
}
const _pxCopy = o => JSON.parse(JSON.stringify(o));
const _pxCur = () => _pxUI.tab === 'char' ? _pxUI.char : _pxUI.gun;
const _pxArr = () => _pxUI.tab === 'char' ? _pxUI.char.parts[_pxUI.part] : _pxUI.gun.px;
const _pxList = db => _pxUI.tab === 'char' ? db.char : db.gun;
function _pxMsg(text) { if (_pxUI) _pxUI.msg = text; const el = document.getElementById('px-msg'); if (el) el.textContent = text; }

function openSkinPixelizer(tab) {
  releasePointer();
  if (!_pxUI) {
    const db = _pxLoad();
    _pxUI = { tab: 'char', db, char: db.char[0] ? _pxCopy(db.char[0]) : _pxTemplateChar('default'), gun: db.gun[0] ? _pxCopy(db.gun[0]) : _pxTemplateGun('carbon'), part: 'head.front', color: '#ff4fa8', tool: 'pencil', mirror: true, hist: [], recent: [], msg: '' };
  }
  if (tab && tab !== _pxUI.tab) { _pxUI.tab = tab; _pxUI.hist = []; }
  _pxDraw();
  try { socket.emit('getWraps'); } catch (e) {}                // what became of what you sent
}
// The whole window, from _pxUI. Painting itself only redraws the pictures (_pxPaint).
function _pxDraw() {
  const u = _pxUI, char = u.tab === 'char', d = _pxCur(), { icon, seg, on } = PVP_UI, admin = !!currentUser?.isAdmin;
  const bases = char ? Object.keys(PIXEL_SKINS).filter(k => !k.startsWith('px_')) : ['carbon', 'woodland', 'urban', 'outlaw', 'hazard', 'candycane', 'bubblegum', 'ocean', 'sunset', 'neon', 'gold'].filter(k => WS_LOOKS[k]);
  const nameOf = k => (char ? SKINS.find(s => s.id === k) : WEAPON_SKINS_BY_ID[k])?.name || k;
  const dot = c => `<button type="button" data-color="${c}" style="background:${c}" aria-label="${c}"></button>`, colour = (id, value, label) => `<label class="field-row"><input type="color" id="${id}" value="${value}"><span>${label}</span></label>`;
  const list = _pxList(u.db);
  const panel = PVP_UI.open('pixelizer-panel', 'PAINT YOUR OWN', `
    ${seg('tab', [['char', 'CHARACTER'], ['gun', 'WEAPON WRAP']], u.tab)}
    <div class="px">
      <div>
        <canvas id="px-edit" width="320" height="320"></canvas>
        <div class="px-tools">${seg('tool', [['pencil', 'PENCIL'], ['fill', 'FILL'], ['pick', 'PICK A COLOR']], u.tool)}
          <div class="seg"><button type="button" data-mirror aria-pressed="${u.mirror}">MIRROR</button><button type="button" data-undo>UNDO</button><button type="button" data-clear>CLEAR</button></div></div>
        <div class="px-dots">${PX_PALETTE.map(dot).join('')}</div>
        <div class="px-dots" id="px-recent">${u.recent.map(dot).join('')}</div>
        ${colour('px-color', u.color, 'Any other color')}
      </div>
      <div>
        ${char ? `<label>Which part <select class="field" id="px-part">${PX_CHAR_PARTS.map(([k, label]) => `<option value="${k}"${k === u.part ? ' selected' : ''}>${label}</option>`).join('')}</select></label>` : '<p class="win-note">One picture covers every part of every weapon.</p>'}
        <canvas id="px-prev" width="200" height="300"></canvas>
        ${char ? colour('px-hand', d.hand, 'Hands') + colour('px-foot', d.foot, 'Boots')
          : `<label>It moves <select class="field" id="px-motion">${[['none', 'Not at all'], ['left', 'To the left'], ['right', 'To the right'], ['up', 'Up'], ['down', 'Down'], ['diag', 'Across']].map(([v, l]) => `<option value="${v}"${v === (d.motion || 'none') ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`}
        <label>Name <input class="field" id="px-name" maxlength="20" value="${escHtml(d.name || '')}"></label>
        <button type="button" class="btn main" data-wear>${char || admin ? 'WEAR IT' : 'SEND IT TO THE ADMIN'}</button>
        <div class="field-row"><button type="button" class="btn" data-save>SAVE</button><button type="button" class="btn" data-del>DELETE</button></div>
        <p id="px-msg" class="win-say" role="status"></p>
        <div id="px-subs"></div>
      </div>
    </div>
    <h3>YOUR PAINTINGS</h3>
    <div class="seg">${list.map((s, i) => `<button type="button" data-saved="${i}" data-no-i18n aria-pressed="${s.id === d.id}">${escHtml(s.name || s.id)}</button>`).join('') || '<p class="win-note">None yet. They are kept in this browser.</p>'}</div>
    <h3>START A NEW ONE FROM</h3>
    <div class="field-row"><select class="field" id="px-base" aria-label="START A NEW ONE FROM">${bases.map(k => `<option value="${k}">${escHtml(nameOf(k))}</option>`).join('')}</select><button type="button" class="btn" data-new>${icon('plus')}NEW</button></div>
    <details><summary>Take it to another browser</summary><textarea class="field" id="px-json" rows="4" aria-label="The painting as text"></textarea>
      <div class="field-row"><button type="button" class="btn" data-out>COPY OUT</button><button type="button" class="btn" data-in>PASTE IN</button></div></details>`, { wide: true });
  panel.onkeydown = panel.onkeyup = e => { if (e.key !== 'Escape') e.stopPropagation(); };      // a name is typed here: none of the game's business
  const $ = id => panel.querySelector('#' + id), pickColor = c => { u.color = c; $('px-color').value = c; };
  const step = () => { const arr = _pxArr(); u.hist.push({ arr, copy: arr.slice() }); if (u.hist.length > 60) u.hist.shift(); };
  on(panel, 'tab', v => { u.tab = v; u.hist = []; _pxDraw(); });
  on(panel, 'tool', v => { u.tool = v; _pxDraw(); });
  on(panel, 'mirror', () => { u.mirror = !u.mirror; _pxDraw(); });
  on(panel, 'undo', () => { const h = u.hist.pop(); if (h) { h.copy.forEach((c, i) => { h.arr[i] = c; }); _pxPaint(); } });
  on(panel, 'clear', () => { step(); _pxArr().fill(u.color); _pxPaint(); });
  on(panel, 'color', pickColor);
  on(panel, 'saved', i => { u[u.tab] = _pxCopy(list[i]); u.hist = []; _pxDraw(); });
  on(panel, 'save', _pxSave);
  on(panel, 'wear', _pxWear);
  on(panel, 'del', _pxDelete);
  on(panel, 'new', async () => {
    const base = $('px-base').value; if (char) try { await PVP_PEOPLE.ready(PIXEL_SKINS[base]); } catch (e) { _pxMsg('Check the connection and try again'); return; }
    u[u.tab] = char ? _pxTemplateChar(base) : _pxTemplateGun(base); u.hist = []; u.msg = 'A new one. Paint away.'; _pxDraw();
  });
  on(panel, 'out', () => { const t = $('px-json'); t.value = JSON.stringify({ kind: u.tab, skin: _pxCur() }); t.select(); navigator.clipboard?.writeText(t.value).catch(() => {}); _pxMsg('Copied. Paste it into the other browser and press PASTE IN.'); });
  on(panel, 'in', () => {
    try {
      const { kind, skin } = JSON.parse($('px-json').value), tab = kind === 'gun' ? 'gun' : 'char', it = _pxClean(skin, tab);
      it.id = _pxNewId(tab);                                   // always a new one: never overwrites
      u.tab = tab; u.hist = []; u[tab] = it; u.msg = 'Here it is. SAVE to keep it.'; _pxDraw();
    } catch (e) { _pxMsg('That is not a painting.'); }
  });
  $('px-color').oninput = e => { u.color = e.target.value; };
  $('px-name').oninput = e => { d.name = e.target.value.slice(0, 20); };
  if (char) {
    $('px-part').onchange = e => { u.part = e.target.value; u.hist = []; _pxPaint(); };
    $('px-hand').oninput = e => { d.hand = e.target.value; _pxPaint(); };
    $('px-foot').oninput = e => { d.foot = e.target.value; _pxPaint(); };
  } else $('px-motion').onchange = e => { d.motion = e.target.value; };
  // painting
  const edit = $('px-edit'); let down = false;
  const at = e => { const r = edit.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 16), y = Math.floor((e.clientY - r.top) / r.height * 16); return x < 0 || y < 0 || x > 15 || y > 15 ? -1 : y * 16 + x; };
  const dab = (i, first) => {
    if (i < 0) return;
    const arr = _pxArr();
    if (u.tool === 'pick') { if (first) { u.color = arr[i]; u.tool = 'pencil'; down = false; _pxDraw(); } return; }
    if (first) step();
    if (u.tool === 'fill') { if (first) _pxFill(arr, i, u.color); }
    else { arr[i] = u.color; if (u.mirror) arr[(i >> 4) * 16 + 15 - (i & 15)] = u.color; }
    _pxPaint();
  };
  edit.onpointerdown = e => { e.preventDefault(); down = true; edit.setPointerCapture?.(e.pointerId); dab(at(e), true); };
  edit.onpointermove = e => { if (down) dab(at(e), false); };
  edit.onpointerup = edit.onpointercancel = () => {
    if (!down) return;
    down = false; u.recent = [u.color, ...u.recent.filter(c => c !== u.color)].slice(0, 16);
    $('px-recent').innerHTML = u.recent.map(dot).join(''); on($('px-recent'), 'color', pickColor);
  };
  _pxMsg(u.msg); _pxShowSubs(); _pxPaint();
}
function _pxFill(arr, i, color) {                              // everything of one colour that touches this dot
  const from = arr[i], todo = [i];
  if (from === color) return;
  while (todo.length) {
    const k = todo.pop(); if (arr[k] !== from) continue;
    arr[k] = color; const x = k & 15, y = k >> 4;
    if (x > 0) todo.push(k - 1); if (x < 15) todo.push(k + 1); if (y > 0) todo.push(k - 16); if (y < 15) todo.push(k + 16);
  }
}
function _pxSave() {
  const u = _pxUI, d = _pxCur(), db = _pxLoad(), list = _pxList(db);
  d.name = (d.name || 'My Skin').slice(0, 20);
  const i = list.findIndex(s => s.id === d.id), copy = _pxCopy(d);
  if (i >= 0) list[i] = copy; else list.push(copy);
  if (!_pxStore(db)) { _pxMsg('Could not save it in this browser.'); return; }
  if (u.tab === 'char') _pxRegisterChar(copy); else _pxRegisterGun(copy);
  if (u.tab === 'gun' && selectedWeaponSkin === d.id) try { applySelectedWeaponSkinToAll(); } catch (e) {}      // it is on a weapon right now
  u.db = db; u.msg = I18N.t('Saved: {name}', { name: d.name }); _pxDraw();
}
function _pxWear() {
  _pxSave();
  const d = _pxCur(), say = text => _pxMsg(I18N.t(text, { name: d.name }));
  if (_pxUI.tab === 'char') {
    mySkin = d.id; try { localStorage.setItem('pvp_skin', mySkin); emitMySkin(); } catch (e) {}
    say('You are wearing {name}. The others in your match see it too.');
    return;
  }
  if (!currentUser) { say('Log in first.'); return; }
  if (currentUser.isAdmin) {                                   // yours at once; and approved on the spot, so that everyone else sees it
    selectedWeaponSkin = d.id; try { localStorage.setItem('pvp_weapon_skin', d.id); applySelectedWeaponSkinToAll(); } catch (e) {}
    _pxWantWear = true;
  }
  socket.emit('submitWrap', { name: d.name, px: d.px, motion: d.motion && d.motion !== 'none' ? d.motion : null });
  say(currentUser.isAdmin ? '{name} is on your weapons.' : 'Sending {name} to the admin.');
}
function _pxDelete() {
  const u = _pxUI, d = _pxCur(), db = _pxLoad(), list = _pxList(db), i = list.findIndex(s => s.id === d.id), drop = all => { const k = all.findIndex(s => (s.id || s) === d.id); if (k >= 0) all.splice(k, 1); };
  if (i < 0) { _pxMsg('That one is not saved.'); return; }
  list.splice(i, 1); _pxStore(db); u.db = db;
  if (u.tab === 'char') {
    forgetSkin(d.id); drop(SKINS); drop(SKIN_IDS);
    if (mySkin === d.id) { mySkin = 'default'; try { localStorage.setItem('pvp_skin', 'default'); emitMySkin(); } catch (e) {} }
    u.char = list[0] ? _pxCopy(list[0]) : _pxTemplateChar('default');
  } else {
    drop(WEAPON_SKINS); delete WEAPON_SKINS_BY_ID[d.id]; delete WS_LOOKS[d.id];
    if (selectedWeaponSkin === d.id) { selectedWeaponSkin = 'default'; try { localStorage.setItem('pvp_weapon_skin', 'default'); applySelectedWeaponSkinToAll(); } catch (e) {} }
    u.gun = list[0] ? _pxCopy(list[0]) : _pxTemplateGun('carbon');
  }
  u.hist = []; u.msg = 'Deleted.'; _pxDraw();
}
let _myWrapSubs = [];                                          // { id, name, status, px }
let _pxSent = null, _pxWantWear = false;                       // the last one sent; an admin pressed WEAR IT: put the approved copy on as soon as it is here
socket.on('myWraps', list => { _myWrapSubs = Array.isArray(list) ? list : []; _pxShowSubs(); });
socket.on('wrapSubmitResult', r => {
  if (!r?.ok) { _pxMsg(r?.error || 'Could not send that.'); return; }
  _pxSent = r.id; socket.emit('getWraps');
  _pxMsg(r.status === 'approved' ? 'Published: everyone can see it now.' : 'Sent. An admin has to approve it before you can use it.');
});
socket.on('approvedWraps', () => {
  if (!_pxWantWear || !_approvedWraps.has(_pxSent)) return;
  _pxWantWear = false; selectedWeaponSkin = _pxSent; try { localStorage.setItem('pvp_weapon_skin', _pxSent); } catch (e) {}
  applySelectedWeaponSkinToAll(); _pxMsg(I18N.t('{name} is on your weapons.', { name: WEAPON_SKINS_BY_ID[_pxSent].name }));
});
function _pxShowSubs() {                                       // what you sent, and what the admin said
  const el = document.getElementById('px-subs'), said = { approved: ['good', 'Approved'], rejected: ['bad', 'Not this time'] };
  if (el) el.innerHTML = _myWrapSubs.slice(-8).reverse().map(s => { const [cls, word] = said[s.status] || ['', 'Waiting']; return `<div class="set"><span data-no-i18n>${escHtml(String(s.name))}</span><b class="${cls}">${word}</b></div>`; }).join('');
}
function _pxPaint() {
  const u = _pxUI, edit = document.getElementById('px-edit'), g = edit.getContext('2d'), arr = _pxArr();
  for (let i = 0; i < 256; i++) { g.fillStyle = arr[i] || '#808080'; g.fillRect((i & 15) * 20, (i >> 4) * 20, 20, 20); }
  const lines = (color, at) => { g.strokeStyle = color; g.beginPath(); for (const k of at) { g.moveTo(k * 20 + .5, 0); g.lineTo(k * 20 + .5, 320); if (at.length > 1) { g.moveTo(0, k * 20 + .5); g.lineTo(320, k * 20 + .5); } } g.stroke(); };
  g.lineWidth = 1; lines('rgba(0,0,0,.28)', [...Array(17).keys()]); if (u.mirror) lines('#ff7a59', [8]);
  _pxDrawPreview();
}
function _pxFace(g, arr, x, y, w, h) {
  const t = document.createElement('canvas'); t.width = t.height = 16;
  const tg = t.getContext('2d'), id = tg.createImageData(16, 16);
  for (let i = 0; i < 256; i++) { const c = parseInt((arr[i] || '#808080').slice(1), 16); id.data[i * 4] = c >> 16 & 255; id.data[i * 4 + 1] = c >> 8 & 255; id.data[i * 4 + 2] = c & 255; id.data[i * 4 + 3] = 255; }
  tg.putImageData(id, 0, 0);
  g.imageSmoothingEnabled = false; g.drawImage(t, x, y, w, h);
}
function _pxDrawPreview() {
  const u = _pxUI, g = document.getElementById('px-prev').getContext('2d'); g.clearRect(0, 0, 200, 300); g.imageSmoothingEnabled = false;
  if (u.tab === 'char') {
    const P = u.char.parts;   // a paper doll, front on: head, chest, both arms, both legs, hands and boots
    _pxFace(g, P['head.front'], 62, 8, 76, 76);
    _pxFace(g, P['torso.front'], 56, 86, 88, 104);
    for (const side of [0, 1]) {
      const ax = side ? 146 : 30;
      _pxFace(g, P.armU, ax, 86, 26, 54); _pxFace(g, P.armF, ax, 140, 26, 40);
      g.fillStyle = u.char.hand; g.fillRect(ax, 180, 26, 14);
      const lx = side ? 100 : 56;
      _pxFace(g, P.leg, lx, 192, 44, 48); _pxFace(g, P.shin, lx, 240, 44, 40);
      g.fillStyle = u.char.foot; g.fillRect(lx, 280, 44, 14);
    }
  } else {
    // the wrap, laid over a gun silhouette so it reads at about the scale it will be seen
    const t = document.createElement('canvas'); t.width = t.height = 16;
    const tg = t.getContext('2d'), id = tg.createImageData(16, 16), arr = u.gun.px;
    for (let i = 0; i < 256; i++) { const col = parseInt((arr[i] || '#808080').slice(1), 16); id.data[i * 4] = col >> 16 & 255; id.data[i * 4 + 1] = col >> 8 & 255; id.data[i * 4 + 2] = col & 255; id.data[i * 4 + 3] = 255; }
    tg.putImageData(id, 0, 0);
    const pat = g.createPattern(t, 'repeat'); g.save(); g.scale(3, 3); g.fillStyle = pat;
    const shapes = [[8, 40, 60, 14], [58, 43, 18, 6], [14, 54, 10, 22], [40, 54, 8, 20], [2, 42, 8, 14]];
    shapes.forEach(([x, y, w, h]) => g.fillRect(x, y + 10, w, h));
    g.restore();
  }
}

// ── What the players sent, for an admin ──
const _wrapQueueSee = () => socket.emit('adminWrapQueue');
socket.on('wrapQueue', q => _wrapQueueRender(q));
function openWrapQueue() {
  if (!currentUser?.isAdmin) return;
  releasePointer(); _wrapQueueRender(null, true); _wrapQueueSee();
}
function _wrapQueueRender(q, opening) {
  if (!opening && document.getElementById('wrapq-panel')?.style.display !== 'block') return;
  const wraps = q?.wraps || [], ideas = q?.concepts || [], by = o => `<small data-no-i18n>${escHtml(o.owner)}${o.motion ? ' · ' + escHtml(o.motion) : ''}</small>`;
  const panel = PVP_UI.open('wrapq-panel', 'WRAPS AND IDEAS FROM PLAYERS', `
    <h3>WRAPS</h3>${wraps.length ? `<div class="tiles">${wraps.map((w, i) => `<div class="tile"><canvas data-px="${i}" width="16" height="16"></canvas><b data-no-i18n>${escHtml(w.name)}</b>${by(w)}<button type="button" class="btn" data-yes="${i}">APPROVE</button><button type="button" class="btn" data-no="${i}">REFUSE</button></div>`).join('')}</div>` : '<p class="win-note">Nothing is waiting.</p>'}
    <h3>WEAPON IDEAS</h3>${ideas.map((c, i) => `<div class="case" style="--tint:var(--w-gold)"><h3 data-no-i18n>${escHtml(c.title)}</h3>${by(c)}<p class="said" data-no-i18n>${escHtml(c.text)}</p><button type="button" class="btn" data-read="${i}">I HAVE READ IT</button></div>`).join('') || '<p class="win-note">Nothing is waiting.</p>'}`, { wide: true });
  for (const cv of panel.querySelectorAll('[data-px]')) { const g = cv.getContext('2d'); wraps[cv.dataset.px].px.forEach((c, i) => { g.fillStyle = c; g.fillRect(i & 15, i >> 4, 1, 1); }); }
  PVP_UI.on(panel, 'yes', i => socket.emit('adminWrapDecision', { id: wraps[i].id, approve: true }));
  PVP_UI.on(panel, 'no', i => socket.emit('adminWrapDecision', { id: wraps[i].id, approve: false }));
  PVP_UI.on(panel, 'read', i => socket.emit('adminConceptDone', { id: ideas[i].id }));
}
