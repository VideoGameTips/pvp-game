// The two windows only an admin sees: the panel (F2, or "admin" from the chat) and the map builder. What their buttons do is in game.js
// (setAdminCheat, setAdminSetting, adminAction, adminMapBuilderAction).
function openAdminPanel() {
  const { icon, row, toggle, slide } = PVP_UI, act = (id, ico, label) => `<button type="button" class="btn" data-action="${id}">${icon(ico)}<span>${label}</span></button>`;
  const cheats = [['fly', 'Fly mode', ';fly'], ['godMode', 'God mode', ';god'], ['infiniteAmmo', 'Infinite ammo', ';ammo'], ['unlimitedTime', 'Unlimited time', ';untime'], ['killAura', 'Kill aura (8m)', ';aura'],
    ['aimbot', 'Aimbot', ';aimbot'], ['speed', 'Speed boost', ';speed'], ['freezeBots', 'Freeze all bots', ';freeze'], ['explosive', 'Explosive bullets', ';explosive'], ['octoMode', 'Octo mode (all guns)', ';octo']];
  const strong = [['flyUp', 'Fly up / down speed', 1, 100, 1], ['flyForward', 'Fly forward speed', 0.5, 30, 0.5], ['speed', 'Speed boost', 1, 30, 0.5], ['hp', 'Health', 0, 10000, 50], ['ring', 'Aimbot ring size', 5, 60, 1]];
  const panel = PVP_UI.open('admin-panel', 'ADMIN PANEL', `<p class="win-note">[F2] panel · V chat: ;help</p>
    <h3>TOGGLE CHEATS</h3>${cheats.map(([key, label, command]) => row(label, toggle(`data-cheat="${key}"`, adminCheats[key]), `<span data-no-i18n>${command}</span>`)).join('')}
    <h3>HOW STRONG (drag)</h3>${strong.map(([key, label, lo, hi, step]) => slide(key, label, lo, hi, step, adminSettings[key], () => I18N.t(adminSettingText(key)))).join('')}
    <h3>INSTANT ACTIONS</h3><div class="act">${act('nuke', 'timer', 'NUKE EVERYBODY')}${act('heli', 'target', 'CALL HELICOPTER')}${act('heal', 'medkit', 'FULL HEAL')}${act('ammo', 'bullet', 'REFILL AMMO')}${act('endRound', 'medal', 'INSTANT WIN ROUND')}
      ${act('wrapQueue', 'gift', 'Wrap & idea queue')}${act('pixelizer', 'brush', 'PAINT YOUR OWN')}${act('mapBuilder', 'map', 'MAP LOADER / BUILDER')}</div>`, { cls: 'aside', closing: () => { adminPanelOpen = false; } });
  PVP_UI.on(panel, 'cheat', key => setAdminCheat(key, !adminCheats[key], 'panel'));
  PVP_UI.on(panel, 'action', id => adminAction(id));
  for (const input of panel.querySelectorAll('[data-slide]')) input.addEventListener('input', () => { setAdminSetting(input.dataset.slide, parseFloat(input.value)); input.parentElement.querySelector('output').textContent = I18N.t(adminSettingText(input.dataset.slide)); });
  adminPanelOpen = true;
}

function renderAdminMapBuilder() {
  if (!currentUser?.isAdmin) return;
  const doc = adminMapBuilderDoc ||= defaultAdminMapDoc(), act = (id, label) => `<button type="button" class="btn" data-amb="${id}">${label}</button>`;
  const old = id => document.getElementById('amb-' + id)?.value;          // the piece you are building with stays as it is
  const number = (id, label, value, more = 'step="0.5"') => `<label>${label}<input class="field" id="amb-${id}" type="number" ${more} value="${escapeHTML(String(old(id) ?? value))}"></label>`;
  const shape = old('shape') || 'box', solid = document.getElementById('amb-collide')?.checked ?? true, colour = old('color') || '#888888';
  const panel = PVP_UI.open('admin-map-builder', 'ADMIN MAP BUILDER', `
    <input class="field" id="amb-name" aria-label="Name" value="${escapeHTML(doc.name)}">
    <div class="field-row"><select class="field" id="amb-base" aria-label="Map">${adminBuilderMapOptions()}</select>${act('loadBase', 'LOAD')}</div>
    <select class="field" id="amb-shape" aria-label="Shape">${[['box', 'BLOCK / WALL'], ['sphere', 'SPHERE / BOULDER'], ['cylinder', 'CYLINDER / PILLAR']].map(([id, name]) => `<option value="${id}"${id === shape ? ' selected' : ''}>${name}</option>`).join('')}</select>
    <div class="act three">${number('w', 'Wide', 4)}${number('h', 'High', 2)}${number('d', 'Deep', 4)}${number('rot', 'Turned', 0, 'step="15"')}${number('opacity', 'Solid (0.1 to 1)', 1, 'step="0.1" min="0.1" max="1"')}<label>Color<input class="field" id="amb-color" type="color" value="${escapeHTML(colour)}"></label></div>
    <label class="tick"><input id="amb-collide" type="checkbox" ${solid ? 'checked' : ''}> You can walk into it</label>
    <button type="button" class="btn main" data-amb="place">PLACE IN FRONT</button>
    <div class="act">${act('undo', 'UNDO')}${act('save', 'SAVE MAP')}${act('test', 'PLAY / TEST')}${act('newMap', 'NEW EMPTY')}${act('duplicate', 'DUPLICATE')}</div>
    <details><summary>Take it to another browser</summary><div class="act">${act('export', 'COPY OUT')}${act('import', 'PASTE IN')}</div><textarea class="field" id="amb-json" rows="4" spellcheck="false" data-no-i18n>${escapeHTML(JSON.stringify(doc, null, 2))}</textarea></details>
    <p class="win-note" data-no-i18n>${I18N.t('{n} pieces so far. P puts one down, O takes the last one away.', { n: doc.boxes.length })}</p>`, { cls: 'aside left', closing: closeAdminMapBuilder });
  panel.querySelector('#amb-base').value = doc.baseMap || 'empty';
  PVP_UI.on(panel, 'amb', id => adminMapBuilderAction(id));
  adminMapBuilderOpen = true;
}
