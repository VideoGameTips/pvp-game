// Everything only an admin has: the panel (F2, or ;panel in the chat), the ;commands, the map builder, and what they do. The switches
// themselves (adminCheats, adminSettings) are in game.js, where the shooting and the walking read them.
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
  const number = (id, label, value, more = 'step="0.5"') => `<label>${label}<input class="field" id="amb-${id}" type="number" ${more} value="${escHtml(String(old(id) ?? value))}"></label>`;
  const shape = old('shape') || 'box', solid = document.getElementById('amb-collide')?.checked ?? true, colour = old('color') || '#888888';
  const panel = PVP_UI.open('admin-map-builder', 'ADMIN MAP BUILDER', `
    <input class="field" id="amb-name" aria-label="Name" value="${escHtml(doc.name)}">
    <div class="field-row"><select class="field" id="amb-base" aria-label="Map">${adminBuilderMapOptions()}</select>${act('loadBase', 'LOAD')}</div>
    <select class="field" id="amb-shape" aria-label="Shape">${[['box', 'BLOCK / WALL'], ['sphere', 'SPHERE / BOULDER'], ['cylinder', 'CYLINDER / PILLAR']].map(([id, name]) => `<option value="${id}"${id === shape ? ' selected' : ''}>${name}</option>`).join('')}</select>
    <div class="act three">${number('w', 'Wide', 4)}${number('h', 'High', 2)}${number('d', 'Deep', 4)}${number('rot', 'Turned', 0, 'step="15"')}${number('opacity', 'Solid (0.1 to 1)', 1, 'step="0.1" min="0.1" max="1"')}<label>Color<input class="field" id="amb-color" type="color" value="${escHtml(colour)}"></label></div>
    <label class="tick"><input id="amb-collide" type="checkbox" ${solid ? 'checked' : ''}> You can walk into it</label>
    <button type="button" class="btn main" data-amb="place">PLACE IN FRONT</button>
    <div class="act">${act('undo', 'UNDO')}${act('save', 'SAVE MAP')}${act('test', 'PLAY / TEST')}${act('newMap', 'NEW EMPTY')}${act('duplicate', 'DUPLICATE')}</div>
    <details><summary>Take it to another browser</summary><div class="act">${act('export', 'COPY OUT')}${act('import', 'PASTE IN')}</div><textarea class="field" id="amb-json" rows="4" spellcheck="false" data-no-i18n>${escHtml(JSON.stringify(doc, null, 2))}</textarea></details>
    <p class="win-note" data-no-i18n>${I18N.t('{n} pieces so far. P puts one down, O takes the last one away.', { n: doc.boxes.length })}</p>`, { cls: 'aside left', closing: closeAdminMapBuilder });
  panel.querySelector('#amb-base').value = doc.baseMap || 'empty';
  PVP_UI.on(panel, 'amb', id => adminMapBuilderAction(id));
  adminMapBuilderOpen = true;
}

// ── What the buttons and the ;commands do ──
// word typed after ";" → the cheat it turns on or off
const ADMIN_CHEAT_COMMANDS = {
  fly: 'fly', flight: 'fly', god: 'godMode', godmode: 'godMode', ammo: 'infiniteAmmo', infammo: 'infiniteAmmo', infiniteammo: 'infiniteAmmo',
  untime: 'unlimitedTime', unlimitedtime: 'unlimitedTime', infinitetime: 'unlimitedTime', notimer: 'unlimitedTime', aura: 'killAura', killaura: 'killAura',
  aim: 'aimbot', aimbot: 'aimbot', speed: 'speed', fast: 'speed', freeze: 'freezeBots', freezebots: 'freezeBots', explosive: 'explosive', boom: 'explosive', octo: 'octoMode', octomode: 'octoMode',
};
const ADMIN_CHEAT_LABELS = {
  fly: 'Fly mode', killAura: 'Kill aura', infiniteAmmo: 'Infinite ammo', unlimitedTime: 'Unlimited time', godMode: 'God mode',
  aimbot: 'Aimbot', speed: 'Speed boost', freezeBots: 'Freeze bots', explosive: 'Explosive bullets', octoMode: 'Octo mode',
};
const ADMIN_COMMAND_HELP = ';fly ;god ;ammo ;untime ;aura ;aimbot ;speed ;freeze ;explosive ;octo ;panel ;heli ;hwacha ;nuke ;heal ;refill ;win ;builder ;flyspeed N ;flyforward N ;speedmult N ;hp N ;ring N';
const ADMIN_NUMBER_COMMANDS = { flyspeed: 'flyUp', flyup: 'flyUp', flyforward: 'flyForward', speedmult: 'speed', hp: 'hp', health: 'hp', ring: 'ring' };
const ADMIN_ACTION_COMMANDS = {
  panel: () => toggleAdminPanel(), admin: () => toggleAdminPanel(), hwacha: () => summonHwacha(),
  heli: () => adminAction('heli'), helicopter: () => adminAction('heli'),          // the panel's CALL HELICOPTER, for keyboards with no F2 (again to get out)
  nuke: () => adminAction('nuke'), heal: () => adminAction('heal'), refill: () => adminAction('ammo'), reload: () => adminAction('ammo'),
  win: () => adminAction('endRound'), endround: () => adminAction('endRound'), builder: () => adminAction('mapBuilder'), mapbuilder: () => adminAction('mapBuilder'),
};
function setAdminCheat(key, next, source) {
  if (!Object.hasOwn(adminCheats, key)) return false;
  adminCheats[key] = !!next;
  if (key === 'infiniteAmmo' || key === 'unlimitedTime') {
    syncAdminTestSettings();
    if (gameStarted && loadoutReady()) { updateAmmoHUD(); if (match) updateMatchHUD(); }
  }
  if (key === 'octoMode' && next) octoEnable();
  showAnnouncement(`${ADMIN_CHEAT_LABELS[key] || key} ${next ? 'ON' : 'OFF'}`, source || '', next ? '#ff4444' : '#888888', 1000);
  if (adminPanelOpen) openAdminPanel();                                          // its switches show the new state
  return true;
}
function handleAdminChatCommand(raw) {
  const text = String(raw || '').trim();
  if (!text.startsWith(';')) return false;
  const [cmd = 'help', arg = ''] = text.slice(1).trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!currentUser?.isAdmin) {
    pushChatLine('Admin: semicolon commands are admin-only.', '#ff7777');
    showAnnouncement('ADMIN ONLY', 'Semicolon commands need admin access', '#ff6666', 1200);
  } else if (['help', '?', 'commands'].includes(cmd)) {
    pushChatLine(`Admin commands: ${ADMIN_COMMAND_HELP}`, '#ff8888');
    pushChatLine('Tip: add on/off, like ;aimbot off or ;fly on.', '#ffaaaa');
  } else if (ADMIN_NUMBER_COMMANDS[cmd]) {
    const key = ADMIN_NUMBER_COMMANDS[cmd];
    if (setAdminSetting(key, parseFloat(arg))) showAnnouncement(key, adminSettingText(key), '#ff4444', 1000);
    else pushChatLine(`Usage: ;${cmd} <number>  (now ${adminSettingText(key)})`, '#ffaaaa');
  } else if (ADMIN_CHEAT_COMMANDS[cmd]) {
    const key = ADMIN_CHEAT_COMMANDS[cmd], on = /^(on|1|true|yes|enabled?)$/.test(arg), off = /^(off|0|false|no|disabled?)$/.test(arg);
    setAdminCheat(key, on || (!off && !adminCheats[key]), `V chat ;${cmd}`);
  } else if (ADMIN_ACTION_COMMANDS[cmd]) ADMIN_ACTION_COMMANDS[cmd]();
  else pushChatLine(`Admin: unknown command ;${cmd}. Try ;help.`, '#ff8888');
  return true;
}
function toggleAdminPanel() {
  if (!currentUser?.isAdmin) return;
  if (adminPanelOpen) closeAdminPanel(); else openAdminPanel();
}
function closeAdminPanel() { closeDialog('admin-panel'); adminPanelOpen = false; }

function adminStrike(bots, why) {                                                // every one of them, at once, through the same hit as any other
  for (const bot of bots) if (!bot.dead) emitHit(bot.id, `${why}_${Date.now()}_${bot.id}`, 'tac_nuke', remoteMeshes[bot.id]?.position.clone().setY(1.0) || new THREE.Vector3(bot.x, 1, bot.z));
}
const ADMIN_ACTIONS = {
  pixelizer: () => openExtraMode('pixelizer'),
  wrapQueue: () => openExtraMode('pixelizer', 'queue'),
  mapBuilder: () => openAdminMapBuilder(),
  heli() { closeAdminPanel(); callGunship(); requestPointerLockSafe(); },
  nuke() {
    adminStrike(gameBots, 'admin_nuke');
    flashScreen('rgba(255,80,0,0.5)', 800);
    showAnnouncement('EVERYBODY DIES', 'Admin nuke deployed', '#ff2200', 2200);
  },
  endRound() {                                                                   // only the other side, so that yours wins the round
    adminStrike(gameBots.filter(b => b.team === 'enemy'), 'admin_kill');
    showAnnouncement('🏁 ROUND WON', 'All enemies eliminated', '#ffcc44', 1500);
  },
  heal() {
    const me = players[myId];
    if (me) { me.hp = Math.max(300, adminSettings.hp); updateHealthHUD(me.hp); }
    isDead = false;
    flashScreen('rgba(68,255,68,0.3)', 500);
    showAnnouncement('FULL HEAL', '', '#44ff44', 1200);
  },
  ammo() { octoRefill(); updateAmmoHUD(); showAnnouncement('AMMO REFILLED', '', '#88aaff', 1000); },
};
function adminAction(act) { if (currentUser?.isAdmin) ADMIN_ACTIONS[act]?.(); }

// ── How strong each one is (the sliders) ──
const ADMIN_LIMITS = { flyUp: [1, 100], flyForward: [0.5, 30], speed: [1, 30], hp: [0, 10000], ring: [5, 60] };
function adminSettingText(key) {
  const v = adminSettings[key];
  return key === 'hp' ? (v > 0 ? v + ' HP' : 'mode default') : key === 'flyUp' ? v + ' m/s' : key === 'ring' ? v + '% of the screen' : v + '×';
}
function setAdminSetting(key, val) {
  const lim = ADMIN_LIMITS[key];
  if (!lim || !Number.isFinite(val)) return false;
  adminSettings[key] = Math.max(lim[0], Math.min(lim[1], val));
  saveAdminSettings();
  const me = players[myId];
  if (key === 'hp' && me && !isDead && currentUser?.isAdmin) {                   // you have exactly that much now (0 puts it back to the mode's own)
    me.hp = adminSettings.hp > 0 ? adminSettings.hp : Math.min(me.hp || 0, matchMaxHp());
    updateHealthHUD(me.hp);
  }
  return true;
}

// ── The map builder: the ghost of the next piece, and its buttons ──
let adminMapPreview = null, adminMapPreviewKey = '';
function adminBuilderCurrentBox() {
  const field = id => document.getElementById('amb-' + id), num = id => Number(field(id)?.value) || 0;
  const fwd = _meleeForwardXZ();
  return {
    shape: field('shape')?.value || 'box',
    x: Math.round((camera.position.x + fwd.x * 3) * 2) / 2,
    y: Math.max(0.05, num('h') / 2),
    z: Math.round((camera.position.z + fwd.z * 3) * 2) / 2,
    w: Math.max(0.1, num('w') || 2),
    h: Math.max(0.1, num('h') || 1),
    d: Math.max(0.1, num('d') || 2),
    color: parseInt(String(field('color')?.value || '#888888').replace('#', ''), 16) || 0x888888,
    rotY: num('rot') * Math.PI / 180,
    collide: !!field('collide')?.checked,
    opacity: Math.max(0.1, Math.min(1, num('opacity') || 1)),
  };
}
function makeAdminPreviewMesh(shape, w, h, d) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x35ff65, transparent: true, opacity: 0.26, wireframe: true, depthWrite: false });
  let mesh;
  if (shape === 'sphere') {
    const s = Math.max(w, h, d);
    mesh = new THREE.Mesh(new THREE.SphereGeometry(s / 2, 18, 12), mat);
    mesh.scale.set(w / s, h / s, d / s);
  } else if (shape === 'cylinder') {
    mesh = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, h, 24), mat);
    mesh.scale.z = d / w;
  } else mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.renderOrder = 900;
  mesh.name = 'admin_place_preview';
  return mesh;
}
function updateAdminMapPreview() {                                               // every frame
  if (!adminMapBuilderOpen || !currentUser?.isAdmin || !adminMapBuilderDoc) { if (adminMapPreview) adminMapPreview.visible = false; return; }
  const spec = adminBuilderCurrentBox(), key = `${spec.shape}:${spec.w}:${spec.h}:${spec.d}`;
  if (key !== adminMapPreviewKey) {
    if (adminMapPreview) { scene.remove(adminMapPreview); adminMapPreview.geometry.dispose(); adminMapPreview.material.dispose(); }
    adminMapPreview = makeAdminPreviewMesh(spec.shape, spec.w, spec.h, spec.d);
    adminMapPreviewKey = key;
    scene.add(adminMapPreview);
  }
  adminMapPreview.visible = true;
  adminMapPreview.position.set(spec.x, spec.y, spec.z);
  adminMapPreview.rotation.set(0, spec.rotY, 0);
  adminMapPreview.material.opacity = spec.collide ? 0.32 : 0.18;
}
function adminBuilderMapOptions() {
  const names = [...new Set([...Object.keys(MAP_GROUPS), ...ARCHIVED_MAP_IDS])].filter(id => !id.startsWith(ADMIN_CUSTOM_MAP_PREFIX) && id !== 'range' && !isArchivedLobbyMap(id)).sort();
  return ['empty', ...names].map(id => `<option value="${id}">${id === 'empty' ? 'EMPTY MAP' : mapCardLabel(id).toUpperCase()}</option>`).join('');
}
function enterAdminMapBuildMode(mapId) {
  if (!currentUser?.isAdmin || !MAP_GROUPS[mapId]) return;
  gameStarted = true;
  isDead = false;
  match = null;
  selectedModeConfig = { type: 'builder', allies: 0, enemies: 0 };
  selectedMap = pickedMap = mapId;
  activateMap(mapId);
  const sky = MAP_GROUPS[mapId]._skyColor;
  if (sky != null && scene.background?.setHex) scene.background.setHex(sky);
  camera.position.set(0, getGroundEyeY(), 14);
  euler.set(0, Math.PI, 0);
  camera.quaternion.setFromEuler(euler);
  wallColliders.length = 0;
  if (MAP_COLLIDERS[mapId]) wallColliders.push(...MAP_COLLIDERS[mapId]);
  for (const id of ['mode-screen', 'shop-screen', 'loadout-screen', 'waiting-screen', 'death-screen', 'match-over-screen', 'overlay', 'match-hud']) closeDialog(id);
  document.getElementById('crosshair').style.display = 'block';
  updateAmmoHUD();
  updateAbilityHUD();
  releasePointer();
}
function openAdminMapBuilder() {
  if (!currentUser?.isAdmin) return;
  adminMapBuilderDoc = adminCustomMaps[adminCustomMaps.length - 1] || defaultAdminMapDoc();
  enterAdminMapBuildMode(upsertAdminCustomMap(adminMapBuilderDoc).id);
  renderAdminMapBuilder();
}
function closeAdminMapBuilder() {
  closeDialog('admin-map-builder');
  adminMapBuilderOpen = false;
  if (adminMapPreview) adminMapPreview.visible = false;
}
function showBuiltMap(doc) {                                                     // another map: stand in it, with its panel
  adminMapBuilderDoc = upsertAdminCustomMap(doc);
  enterAdminMapBuildMode(adminMapBuilderDoc.id);
  renderAdminMapBuilder();
}
function builtMapChanged() {                                                     // one piece more or less: the same map again, and you where you stood
  const pos = camera.position.clone(), quat = camera.quaternion.clone(), id = adminMapBuilderDoc.id;
  upsertAdminCustomMap(adminMapBuilderDoc);
  if (activeMapName === id) activateMap(id);
  camera.position.copy(pos); camera.quaternion.copy(quat);
  if (MAP_GROUPS[id]?._skyColor != null && scene.background?.setHex) scene.background.setHex(MAP_GROUPS[id]._skyColor);
  renderAdminMapBuilder();
}
const ADMIN_BUILDER_ACTIONS = {
  newMap: () => showBuiltMap(defaultAdminMapDoc(document.getElementById('amb-name')?.value || 'Admin Build')),
  duplicate: doc => showBuiltMap({ ...doc, id: `${ADMIN_CUSTOM_MAP_PREFIX}${Date.now().toString(36)}`, name: `${doc.name} Copy`, boxes: doc.boxes.map(b => ({ ...b })) }),
  async loadBase(doc) {
    const base = document.getElementById('amb-base')?.value || 'empty';
    try { await needMap(base); } catch (e) { alert('Could not load the map. Check your connection and try again.'); return; }
    doc.baseMap = base;
    if (base !== 'empty' && MAP_GROUPS[base]) { doc.skyColor = MAP_GROUPS[base]._skyColor ?? doc.skyColor; doc.outerWalls = false; }
    showBuiltMap(doc);
    showAnnouncement('MAP LOADED', base === 'empty' ? 'Empty build map' : mapCardLabel(base), '#88ccff', 1200);
  },
  place(doc) { doc.boxes.push(adminBuilderCurrentBox()); builtMapChanged(); },
  undo(doc) { doc.boxes.pop(); builtMapChanged(); },
  save(doc, json) { upsertAdminCustomMap(doc); json.value = JSON.stringify(doc, null, 2); showAnnouncement('MAP SAVED', doc.name, '#88ff88', 1200); },
  test(doc) { const saved = upsertAdminCustomMap(doc); enterAdminMapBuildMode(saved.id); showAnnouncement('TESTING MAP', saved.name, '#88ccff', 1200); },
  async export(doc, json) {
    const data = JSON.stringify(safeAdminMapDoc(doc), null, 2);
    try { await navigator.clipboard.writeText(data); showAnnouncement('MAP DATA COPIED', '', '#ffdd88', 1200); } catch (e) { json.value = data; }
  },
  import(doc, json) {
    try { adminMapBuilderDoc = upsertAdminCustomMap(JSON.parse(json.value || '{}')); renderAdminMapBuilder(); showAnnouncement('MAP IMPORTED', adminMapBuilderDoc.name, '#88ff88', 1200); }
    catch (e) { showAnnouncement('IMPORT FAILED', 'JSON did not parse', '#ff7777', 1200); }
  },
};
function adminMapBuilderAction(action) {
  if (!currentUser?.isAdmin || !adminMapBuilderDoc) return;
  adminMapBuilderDoc.name = document.getElementById('amb-name')?.value || adminMapBuilderDoc.name;
  return ADMIN_BUILDER_ACTIONS[action](adminMapBuilderDoc, document.getElementById('amb-json'));
}

// ── The red ring: a shot fired anywhere inside it, with an enemy inside it too, goes to that enemy ──
function adminEnemies() {
  const out = [], botIds = new Set(gameBots.map(b => b.id));
  for (const bot of gameBots) if (!bot.dead && bot.team !== 'ally') out.push({ id: bot.id, feet: remoteMeshes[bot.id]?.position.clone() || new THREE.Vector3(bot.x, 0, bot.z) });
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (pid !== myId && !botIds.has(pid) && mesh.visible && !players[pid]?.dead && !friendlyFireBlocked(pid, myId)) out.push({ id: pid, feet: mesh.position.clone() });
  }
  return out;
}
const _admP = new THREE.Vector3();
function adminScreenPoint(p) {
  _admP.copy(p).project(camera);
  if (!(_admP.z < 1) || !(_admP.z > -1)) return null;                            // behind you
  return { x: (_admP.x * 0.5 + 0.5) * innerWidth, y: (-_admP.y * 0.5 + 0.5) * innerHeight };
}
function adminRingRadius() { return adminSettings.ring / 100 * innerHeight; }
function adminAimbotTarget() {
  let best = null, near = adminRingRadius();
  for (const e of adminEnemies()) {
    const chest = e.feet.clone(); chest.y += 1.15;
    const s = adminScreenPoint(chest), d = s ? Math.hypot(s.x - innerWidth / 2, s.y - innerHeight / 2) : Infinity;
    if (d <= near && d !== Infinity) { near = d; best = { id: e.id, pos: chest }; }
  }
  return best;
}
let _admCv = null;
function updateAdminAimOverlay() {
  const on = !!(adminCheats.aimbot && currentUser?.isAdmin && gameStarted && !isDead);
  if (_admCv) _admCv.style.display = on ? 'block' : 'none';
  if (!on) return;
  if (!_admCv) {
    _admCv = document.createElement('canvas'); _admCv.id = 'admin-aim';
    _admCv.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:40;';
    document.body.appendChild(_admCv);
  }
  const W = innerWidth, H = innerHeight, c = _admCv.getContext('2d'), cx = W / 2, cy = H / 2, R = adminRingRadius();
  if (_admCv.width !== W || _admCv.height !== H) { _admCv.width = W; _admCv.height = H; }
  c.clearRect(0, 0, W, H);
  c.save(); c.shadowColor = '#ff0000'; c.shadowBlur = 18; c.lineWidth = 4; c.strokeStyle = 'rgba(255,40,40,0.95)'; c.fillStyle = 'rgba(255,0,0,0.05)';
  c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
  const lock = adminAimbotTarget();
  for (const e of adminEnemies().slice(0, 60)) {
    const head = e.feet.clone(); head.y += 1.9;
    const a = adminScreenPoint(e.feet), b = adminScreenPoint(head);
    if (!a || !b) continue;
    const h = a.y - b.y, w = h * 0.46, mid = (a.x + b.x) / 2, x = mid - w / 2;
    if (!(h > 4)) continue;
    const inside = lock?.id === e.id, near = Math.hypot(mid - cx, (a.y + b.y) / 2 - cy) <= R;
    c.save();
    c.strokeStyle = inside ? '#ff1c1c' : near ? 'rgba(255,70,70,0.85)' : 'rgba(255,60,60,0.45)';
    c.lineWidth = inside ? 3.5 : 1.5; c.shadowColor = '#ff0000'; c.shadowBlur = inside ? 14 : 4;
    c.strokeRect(x, b.y, w, h);
    if (inside) {                                                                // corner ticks and a line from your crosshair: this one is locked
      const t = Math.min(w, h) * 0.25;
      c.lineWidth = 5;
      for (const [px, py, dx, dy] of [[x, b.y, 1, 1], [x + w, b.y, -1, 1], [x, b.y + h, 1, -1], [x + w, b.y + h, -1, -1]]) {
        c.beginPath(); c.moveTo(px + dx * t, py); c.lineTo(px, py); c.lineTo(px, py + dy * t); c.stroke();
      }
      c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(mid, (a.y + b.y) / 2); c.stroke();
    }
    c.restore();
  }
}

// ── Octo mode: every gun, melee weapon and utility in the game is in your hands, one key away ──
const fullMagazine = w => ({ ammo: w.mag, reserve: w.reserve === 0 ? 99999 : w.reserve });
function octoRefill() {
  weaponAmmo.forEach((_, idx) => { if (WEAPONS[idx]) weaponAmmo[idx] = fullMagazine(WEAPONS[idx]); });
  supportUses.forEach((_, i) => { supportUses[i] = SUPPORT_ITEMS[i]?.uses || 1; });
}
function octoEnable() {
  octoRefill();
  if (gameStarted && loadoutReady()) updateAmmoHUD();
  showAnnouncement('OCTO MODE', '[ ] every gun · - = every melee · Shift+[ ] every utility', '#ffaa33', 2600);
}
function octoStep(slot, dir) {
  if (!(adminCheats.octoMode && currentUser?.isAdmin) || isDead || !gameStarted) return false;
  const [items, models, held] = slot === 'melee' ? [MELEE_ITEMS, meleeModels, selectedMeleeIdx ?? -1] : slot === 'support' ? [SUPPORT_ITEMS, supportModels, selectedSupportIdx ?? -1]
    : [WEAPONS, weaponModels, activeSlot === 'primary' || activeSlot === 'secondary' ? currentWeaponIdx : selectedPrimaryIdx ?? 0], n = items.length;
  let i = held;
  for (let tries = 0; tries < n; tries++) { i = (i + dir + n) % n; if (models[i]) break; }
  if (slot === 'melee') selectedMeleeIdx = i;
  else if (slot === 'support') { selectedSupportIdx = i; supportUses[i] = items[i].uses || 1; }
  else { weaponAmmo[i] = fullMagazine(items[i]); selectedPrimaryIdx = i; }
  activeSlot = slot;
  equipActiveSlot();
  showAnnouncement(`${i + 1} / ${n}`, items[i].name || items[i].id, '#ffaa33', 700);
  return true;
}
document.addEventListener('keydown', e => {
  if (!currentUser?.isAdmin || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  if (adminMapBuilderOpen && (e.code === 'KeyP' || e.code === 'KeyO')) { e.preventDefault(); adminMapBuilderAction(e.code === 'KeyP' ? 'place' : 'undo'); }
  if (!adminCheats.octoMode) return;
  const dir = { BracketRight: 1, Equal: 1, BracketLeft: -1, Minus: -1 }[e.code];
  if (dir && octoStep(e.code === 'Equal' || e.code === 'Minus' ? 'melee' : e.shiftKey ? 'support' : 'primary', dir)) e.preventDefault();
});

// Every frame. (Aimbot and infinite ammo act in tryShoot, speed in updateMovement, god mode in applyBotDamageToPlayer, freeze in updateBotAI.)
let _auraAt = 0;
function updateAdminCheats(dt) {
  if (!currentUser?.isAdmin) return;
  if (adminFlyActive()) {                                                        // space up, ctrl or shift down, no gravity (updateMovement leaves the air alone too)
    const step = adminSettings.flyUp * dt;
    if (keys['Space']) camera.position.y += step;
    if (keys['ControlLeft'] || keys['ControlRight'] || keys['ShiftLeft']) camera.position.y -= step;
    camera.position.y = Math.max(0.5, Math.min(MAP_TERRAIN[activeMapName] ? 2500 : 400, camera.position.y));   // (mountain country goes past 400 m)
    slamState = null; playerYVel = 0; airTime = 0;
  }
  if (adminCheats.killAura && !isDead && Date.now() - _auraAt > 200) {           // five times a second, everyone within 8 m
    _auraAt = Date.now();
    adminStrike(gameBots.filter(b => b.team === 'enemy' && Math.hypot(b.x - camera.position.x, b.z - camera.position.z) < 8), `aura_${myId}`);
  }
  updateAdminAimOverlay();
}
