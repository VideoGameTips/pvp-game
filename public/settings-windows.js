// The settings and every window behind them. What a setting DOES is in game.js; here is only how it is shown and changed.
// The parts they are built from (title, rows, switches, sliders) are PVP_UI in windows.js, how they look is windows.css.
const _ui = () => window.PVP_UI;
const _pct = v => Math.round(v * 100) + '%', _times = v => Number(v).toFixed(2) + '×';

function openSettingsHub() {
  const { open, icon, row, toggle, slide, seg, link } = _ui(), S = GAMEPLAY_SETTINGS, live = inLiveMatch(), onOff = (key, label, note) => row(label, toggle(`data-flag="${key}"`, S[key]), note);
  const range = (key, label, max = 1.5, min = 0) => slide(key, label, min, max, 0.05, S[key], key === 'lookSens' ? _times : _pct);
  const panel = open('settings-hub-panel', live ? 'MATCH MENU' : 'SETTINGS', `
    ${gameStarted ? `<button class="btn main wide" data-do="resume">${icon('play')}<span>RESUME</span></button>` : ''}
    ${live ? `<div class="win-pair"><button class="btn" data-do="mode">CHANGE MODE</button><button class="btn" data-do="lobby">BACK TO THE NEXUS</button></div>` : ''}
    ${row('LANGUAGE', `<span data-no-i18n>${seg('lang', [['en', 'English'], ['zh', '中文']], I18N.lang)}</span>`)}
    ${range('lookSens', isTouchUI() ? 'LOOK SENSITIVITY' : 'MOUSE SENSITIVITY', 2.5, 0.3)}
    ${row('ADS MODE', seg('ads', [['hold', 'HOLD'], ['toggle', 'TOGGLE']], S.adsMode), 'HOLD: aim for as long as you press. TOGGLE: press once to aim, once more to stop.')}
    ${onOff('autoReload', 'AUTO RELOAD')}
    ${range('masterVol', 'VOLUME', 1)}${range('music', 'MUSIC', 1)}
    <nav class="win-links">
      ${link('controls', isTouchUI() ? 'hand' : 'keyboard', isTouchUI() ? 'TOUCH CONTROLS' : 'CONTROLS')}${link('crosshair', 'target', 'CROSSHAIR')}${link('display', 'screen', 'PICTURE')}${link('assist', 'scope', 'AIM ASSIST')}
      ${link('hitmarker', 'close', 'HITMARKER')}${link('floatdmg', 'hash', 'FLOATING DAMAGE')}${link('shootfx', 'sound', 'SHOOT FX')}${link('analysis', 'stats', 'MATCH ANALYSIS')}
    </nav>
    <details ${openSettingsHub.more ? 'open' : ''}><summary>MORE SETTINGS</summary>
      ${range('ambient', 'AMBIENT SOUND', 1)}${range('cameraShake', 'CAMERA SHAKE')}${range('screenFx', 'SCREEN EFFECTS')}
      ${onOff('weatherFx', 'WEATHER & PARTICLES', 'Blown sand, snow, ash and rain in the air. Turn off if the game runs slow.')}
      ${onOff('enemyFootsteps', 'ENEMY FOOTSTEPS', 'Hear other people\'s footsteps, from the side they are on: louder when they run, quieter crouched, muffled through walls.')}
      ${onOff('customSkins', 'PLAYER-MADE SKINS', 'Off unless you choose: see the skins other players have painted themselves. Off, everyone is in the standard skins.')}
      ${onOff('hyperrealistic', 'HYPERREALISTIC', 'For fun: huge shake, flash, smoke, impacts, and pressure. Not recommended for competitive play.')}
      ${onOff('showFPS', 'SHOW FPS')}
      ${combosAvailable() ? row('MELEE MODE', seg('melee', [['', 'DEFAULT'], ['combo', 'COMBO']], MELEE_COMBO_MODE ? 'combo' : ''), 'ADMIN · combos are archived for everyone else') : ''}
    </details>
    ${window.Sushi || (inLobby && currentUser) ? `<div class="win-foot">${window.Sushi ? '<button class="btn" data-do="sushi">SUSHI GAMES, RANKINGS, ACCOUNT</button>' : ''}${inLobby && currentUser ? '<button class="btn" data-do="logout">LOG OUT</button>' : ''}</div>` : ''}`);
  const again = () => { saveGameplaySettings(); openSettingsHub(); }, hide = () => closeDialog('settings-hub-panel');
  panel.querySelector('details').ontoggle = e => { openSettingsHub.more = e.target.open; };
  _ui().slides(panel, (key, v) => { S[key] = v; saveGameplaySettings(); if (key === 'masterVol') applyDisplaySettings(); });
  _ui().on(panel, 'flag', key => { S[key] = !S[key]; again(); });
  _ui().on(panel, 'lang', lang => I18N.setLang(lang));                  // (a change of language opens this window anew)
  _ui().on(panel, 'ads', mode => { S.adsMode = mode; if (mode === 'toggle' && isADS) setADS(false); again(); });
  _ui().on(panel, 'melee', mode => { if (!!mode !== !!MELEE_COMBO_MODE) toggleMeleeComboMode(); again(); });
  _ui().on(panel, 'go', to => ({ controls: isTouchUI() ? openTouchControlsPanel : openControlsPanel, crosshair: openCrosshairPanel, display: openDisplayPanel, assist: openAimAssistPanel, hitmarker: openHitmarkerPanel, floatdmg: openFloatDmgPanel, shootfx: openShootFxPanel, analysis: openMatchAnalysis })[to]());
  _ui().on(panel, 'do', what => ({ resume() { hide(); requestPointerLockSafe(); }, mode: () => leaveMatch('menu'), lobby: () => leaveMatch('lobby'), sushi() { hide(); window.Sushi.toggle(true); }, logout: logOut })[what]());
}

function openControlsPanel() {
  const panel = _ui().open('controls-panel', 'CONTROLS', `
    <p class="win-note">Click a key, then press the new one. Esc cancels. Taking a key that is already in use swaps the two actions.</p>
    <p class="win-say" role="status">${_kbNote}</p>
    <div class="key-list">${KEY_ACTIONS.map(([id, label, usual]) => { const now = keyBoundTo(id); return `<div class="set"><span>${label}${now !== usual ? `<small>default ${keyLabel(usual)}</small>` : ''}</span><button class="key${now !== usual ? ' on' : ''}" data-bind="${id}" data-no-i18n>${I18N.t(keyLabel(now))}</button></div>`; }).join('')}</div>
    <div class="win-foot"><button class="btn" data-do="reset">RESET ALL TO DEFAULT</button></div>`, { back: openSettingsHub, closing: () => { _kbListening = null; } });
  _kbListening = null; _kbNote = '';
  _ui().on(panel, 'do', () => { KEYBINDS = {}; _kbSave(); openControlsPanel(); });
  _ui().on(panel, 'bind', (id, button) => {
    for (const b of panel.querySelectorAll('[data-bind]')) { b.classList.remove('ask'); b.textContent = I18N.t(keyLabel(keyBoundTo(b.dataset.bind))); }
    _kbListening = id; button.textContent = I18N.t('PRESS A KEY…'); button.classList.add('ask');
  });
}

function openCrosshairPanel() {
  const { open, row, toggle, slide, seg } = _ui(), C = CROSSHAIR, whole = v => String(v);
  const colours = ['#ffffff', '#00ff88', '#ff3b3b', '#ffee44', '#66ccff', '#ff66ff', '#ff9933'];
  const panel = open('crosshair-panel', 'CROSSHAIR', `
    <div class="win-stage"><div id="ch-preview" class="win-mid"></div></div>
    <h3>READY-MADE</h3>${seg('preset', CROSSHAIR_PRESETS.map(([name], i) => [i, name.toUpperCase()]))}
    <h3>SHAPE</h3>${seg('shape', [['cross', 'CROSS'], ['crossdot', 'CROSS + DOT'], ['tee', 'T'], ['dot', 'DOT'], ['circle', 'RING']], C.shape)}
    <h3>COLOR</h3><div class="swatches">${colours.map(c => `<button data-color="${c}" aria-label="${c}" aria-pressed="${C.color.toLowerCase() === c}" style="background:${c}"></button>`).join('')}<input type="color" id="ch-color" aria-label="COLOR" value="${C.color}"></div>
    ${slide('size', 'SIZE', 2, 30, 1, C.size, whole)}${slide('thickness', 'THICKNESS', 1, 8, 1, C.thickness, whole)}${slide('gap', 'CENTER GAP', 0, 20, 1, C.gap, whole)}${slide('dot', 'DOT SIZE', 0, 8, 1, C.dot, whole)}${slide('opacity', 'OPACITY', 0.2, 1, 0.05, C.opacity, _pct)}
    ${row('BLACK OUTLINE', toggle('data-outline="1"', C.outline))}
    <div class="win-foot"><button class="btn" data-preset="0">RESET TO DEFAULT</button></div>`, { back: openSettingsHub });
  const preview = () => buildCrosshairParts(panel.querySelector('#ch-preview'), CROSSHAIR), set = change => { CROSSHAIR = { ...CROSSHAIR, ...change }; saveCrosshair(); openCrosshairPanel(); };
  preview();
  _ui().on(panel, 'preset', i => set({ ...CROSSHAIR_DEFAULT, ...CROSSHAIR_PRESETS[i][1] }));
  _ui().on(panel, 'shape', shape => set({ shape })); _ui().on(panel, 'color', color => set({ color })); _ui().on(panel, 'outline', () => set({ outline: !CROSSHAIR.outline }));
  panel.querySelector('#ch-color').addEventListener('input', e => { CROSSHAIR.color = e.target.value; saveCrosshair(); preview(); });
  _ui().slides(panel, (key, v) => { CROSSHAIR[key] = v; saveCrosshair(); preview(); });
}

let _hmPreview = null;
function openHitmarkerPanel() {
  const { open, row, toggle, slide, seg } = _ui(), H = HITMARKER;
  const quiet = () => { if (_hmPreview) { _hmPreview.view.clear(); _hmPreview.nums.clear(); } };
  quiet();
  const panel = open('hitmarker-panel', 'HITMARKER', `
    <div class="win-stage"><div id="hmp-cross" class="win-mid"></div><div id="hmp-x" class="hm-x"><i></i><i></i><i></i><i></i></div><div id="hmp-dmg" class="hm-dmg"></div></div>
    <div class="try">${seg('test', [['hit', 'BODY'], ['head', 'HEADSHOT'], ['kill', 'ELIMINATION']])}</div>
    ${row('SHOW HITMARKER', toggle('data-flag="enabled"', H.enabled))}
    ${slide('size', 'SIZE', 0.5, 2, 0.05, H.size, _times)}${slide('opacity', 'OPACITY', 0.2, 1, 0.05, H.opacity, _pct)}${slide('volume', 'HITMARKER SOUND VOLUME', 0, 1, 0.05, H.volume, _pct)}
    ${row('DAMAGE NUMBERS', toggle('data-flag="numbers"', H.numbers))}
    <h3>KILLCAM (AFTER YOU DIE)</h3>${seg('killcam', [['replay', 'REPLAY'], ['live', 'LIVE VIEW'], ['off', 'OFF']], KILLREPLAY_SETTINGS.mode)}
    <p class="win-note">REPLAY: the last seconds through your killer's eyes, slowed for the kill. LIVE VIEW: watch them after you die.</p>
    <div class="win-foot"><button class="btn" data-do="reset">RESET TO DEFAULT</button></div>`, { back: openSettingsHub, closing: quiet });
  const view = makeHitmarkerView(() => document.getElementById('hmp-x')), nums = makeHitNumberLayer(() => document.getElementById('hmp-dmg'));
  _hmPreview = { view, nums };
  buildCrosshairParts(panel.querySelector('#hmp-cross'), CROSSHAIR);       // the player's own crosshair, so they see the two together
  const test = kind => {
    if (HITMARKER.enabled) view.play(kind);
    playHitConfirmSound(kind, kind === 'head' ? 'orange' : 'yellow');
    if (HITMARKER.numbers) nums.add(kind === 'kill' ? 100 : kind === 'head' ? 54 : 27, kind === 'head');
  }, again = () => { saveHitmarker(); openHitmarkerPanel(); };
  if (H.enabled) view.play('hit');
  _ui().on(panel, 'test', test); _ui().on(panel, 'flag', key => { HITMARKER[key] = !HITMARKER[key]; again(); });
  _ui().slides(panel, (key, v) => { HITMARKER[key] = v; saveHitmarker(); if (key !== 'volume') test('hit'); });
  _ui().on(panel, 'killcam', mode => { KILLREPLAY_SETTINGS.mode = mode; saveKillReplaySettings(); openHitmarkerPanel(); });
  _ui().on(panel, 'do', () => { HITMARKER = { ...HITMARKER_DEFAULT }; again(); });
}

function openFloatDmgPanel() {
  const { open, row, toggle, slide, seg } = _ui(), F = FLOATDMG;
  const panel = open('floatdmg-panel', 'FLOATING DAMAGE', `
    <div id="fd-stage" class="win-stage"></div>
    <div class="try">${seg('test', [['body', 'BODY'], ['head', 'HEADSHOT'], ['kill', 'ELIMINATION']])}</div>
    <select id="fd-symbol-preview" class="field" aria-label="Damage symbol preview">${PVP_DAMAGE_SYMBOLS.groups.map(([label, items]) => `<optgroup label="${label}">${items.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</optgroup>`).join('')}</select>
    ${row('FLOATING DAMAGE NUMBERS', toggle('data-flag="on"', F.on))}
    ${slide('life', 'NUMBER DURATION', 0.4, 1.5, 0.05, F.life, v => Number(v).toFixed(2) + ' s')}${slide('pop', 'POP ANIMATION SCALE', 1, 1.5, 0.05, F.pop, _pct)}
    ${row('COMBINE RAPID-FIRE DAMAGE NUMBERS', toggle('data-flag="combine"', F.combine))}${row('SPECIAL RED NUMBERS ON ELIMINATION', toggle('data-flag="kill"', F.kill))}
    <h3>WHICH DAMAGE SHOULD BE DISPLAYED?</h3>${seg('mode', [['raw', 'RAW DAMAGE'], ['effective', 'EFFECTIVE DAMAGE']], F.mode)}
    <p class="win-note">RAW: 120 even if the target had 40 left. EFFECTIVE: 40.</p>
    <div class="win-foot"><button class="btn" data-do="reset">RESET TO DEFAULT</button></div>`, { back: openSettingsHub });
  const stage = panel.querySelector('#fd-stage'), again = () => { saveFloatDmg(); openFloatDmgPanel(); };
  const test = kind => {                                                          // the very same look and curve, played in the box
    const head = kind === 'head', lethal = kind === 'kill', id = kind === 'body' ? 'hit' : kind, def = PVP_DAMAGE_SYMBOLS.catalog[id] || PVP_DAMAGE_SYMBOLS.catalog.hit;
    const L = { ...floatDmgLook(head ? 999 : lethal ? 125 : 120, head, lethal), kind: id, color: def.color, label: def.label };
    const el = document.createElement('div'); el.setAttribute('style', FLOATDMG_STYLE);
    PVP_DAMAGE_SYMBOLS.paint(el, L); Object.assign(el.style, { fontSize: L.size + 'px', position: 'absolute', left: (50 + (Math.random() - 0.5) * 30) + '%', top: '78px' }); stage.appendChild(el);
    const t0 = performance.now(), life = FLOATDMG.life * 1000, pop = FLOATDMG.pop * (lethal && FLOATDMG.kill ? 1.1 : 1);
    const tick = () => { const t = (performance.now() - t0) / life; if (t >= 1 || !el.isConnected) { el.remove(); return; } const P = floatDmgPose(t, pop); el.style.top = (78 - P.rise) + 'px'; el.style.opacity = String(P.opacity); el.style.transform = 'translate(-50%,-100%) scale(' + P.scale.toFixed(3) + ')'; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  };
  test('body');
  panel.querySelector('#fd-symbol-preview').onchange = e => test(e.target.value);
  _ui().on(panel, 'test', test); _ui().on(panel, 'flag', key => { FLOATDMG[key] = !FLOATDMG[key]; again(); }); _ui().on(panel, 'mode', mode => { FLOATDMG.mode = mode; again(); });
  _ui().slides(panel, (key, v) => { FLOATDMG[key] = v; saveFloatDmg(); test('body'); });
  _ui().on(panel, 'do', () => { FLOATDMG = { ...FLOATDMG_DEFAULT }; again(); });
}

// How a shot sounds. combat-visuals.js puts three choices of its own above the last row.
function openShootFxPanel() {
  const { open, icon, slide } = _ui();
  const panel = open('shoot-fx-panel', 'SHOOT FX', `
    <p class="win-note">Tweak the muzzle blast on every gun. Saved per device.</p>
    ${slide('vol', 'VOLUME', 0.3, 2.5, 0.05, SHOOT_FX.vol, _times)}${slide('pitch', 'PITCH', 0.3, 2.5, 0.05, SHOOT_FX.pitch, _times)}${slide('attack', 'ATTACK (snap)', 0, 2.5, 0.05, SHOOT_FX.attack, _times)}${slide('body', 'BODY (boom)', 0, 2.5, 0.05, SHOOT_FX.body, _times)}${slide('dur', 'DURATION', 0.3, 2.5, 0.05, SHOOT_FX.dur, _times)}
    <div class="win-foot"><button id="sfx-test" class="btn main" data-do="test">${icon('sound')}<span>TEST</span></button><button class="btn" data-do="reset">RESET</button></div>`, { back: openSettingsHub });
  _ui().slides(panel, (key, v) => { SHOOT_FX[key] = v; saveShootFx(); });
  _ui().on(panel, 'do', what => {
    if (what === 'reset') { SHOOT_FX = { pitch: 1, vol: 1, attack: 1, body: 1, dur: 1 }; saveShootFx(); openShootFxPanel(); return; }
    const ctx = getAudioCtx(); if (!ctx) return;
    const gain = ctx.createGain(); gain.connect(ctx.destination); playMuzzleBlast(ctx, ctx.currentTime + 0.002, gain, 'auto_blast', 0.9);
  });
}

function openAimAssistPanel() {
  const { open, row, toggle } = _ui();
  const panel = open('aim-assist-panel', 'AIM ASSIST', `<p class="win-note">Toggle each aid on or off. Saved per device. Works against bots and other players in a match.</p>` + [
    ['autoShoot', 'AUTO SHOOT', 'Crosshair on an opponent → fires on its own, with a tiny lead for moving targets. Turn OFF if you want to pull the trigger yourself.'],
    ['aimAssist', 'AIM ASSIST', 'Opponent on screen → view drifts to their body at 5°/s.'],
    ['aimbot', 'AIM BOT', 'Opponent on screen 0.2s → snaps to them at 50°/s.'],
    ['aiAim', 'AI AIM', 'Red dot predicts where the opponent moves next — your call whether to trust it.'],
  ].filter(([key]) => assistAvailable(key)).map(([key, name, note]) => row(name, toggle(`data-flag="${key}"`, ASSIST[key]), note)).join(''), { back: openSettingsHub });
  _ui().on(panel, 'flag', key => { ASSIST[key] = !ASSIST[key]; saveAssist(); openAimAssistPanel(); });
}

// The picture: ready-made sets, and each thing by itself. While a slider is held the window fades, so you see the change on the game behind it.
function openDisplayPanel(note = '') {
  const { open, icon, row, toggle, slide, seg } = _ui(), S = GAMEPLAY_SETTINGS;
  if (!_dSession) { _dSession = _dSnap(); try { localStorage.setItem('pvp_settings_prev', JSON.stringify(_dSession)); } catch (e) {} }     // the settings as they were when you first came in
  const val = key => S[key] ?? DISPLAY_RESET_DEFAULTS[key], undo = key => val(key) === DISPLAY_RESET_DEFAULTS[key] ? '' : `<button class="one-back" data-one="${key}" aria-label="Reset this setting" title="Reset this setting">${icon('again')}</button>`;
  const range = (key, label, min, max, step, show = _pct) => slide(key, label, min, max, step, val(key), show, undo(key)), onOff = (key, label, text) => row(label + undo(key), toggle(`data-flag="${key}"`, S[key]), text);
  const panel = open('display-settings-panel', 'PICTURE', `
    ${seg('preset', [['competitive', 'COMPETITIVE'], ['highvis', 'HIGH VISIBILITY'], ['cinematic', 'CINEMATIC'], ['custom', 'CUSTOM']], currentDisplayPreset())}
    <p class="win-note">These change how the game looks and sounds to you. They never change damage, accuracy, movement or what enemies can do.</p>
    ${range('fov', 'FIELD OF VIEW', 60, 110, 1, v => Math.round(v) + '°')}${range('brightness', 'BRIGHTNESS', 0.8, 1.3, 0.05)}${range('resScale', 'RESOLUTION SCALE', 0.5, 1, 0.05)}
    ${row('FPS LIMIT' + undo('fpsCap'), seg('cap', [[60, '60'], [120, '120'], [144, '144'], [0, 'UNCAPPED']], Number(S.fpsCap || 0)))}
    ${onOff('shadows', 'SHADOWS', 'Off is faster. Nothing is hidden by it either way.')}${onOff('weatherFx', 'WEATHER & PARTICLES', 'Blown sand, snow, ash and rain in the air. Turn off if the game runs slow.')}
    ${range('lookSens', 'MOUSE SENSITIVITY', 0.3, 2.5, 0.05, _times)}${range('cameraShake', 'CAMERA SHAKE', 0, 1.5, 0.05)}${range('screenFx', 'SCREEN EFFECTS', 0, 1.5, 0.05)}${range('masterVol', 'MASTER VOLUME', 0, 1, 0.05)}
    ${onOff('perfOverlay', 'PERFORMANCE OVERLAY', 'FPS, frame time, ping, packet loss, and whether a problem is your device or your connection.')}
    <p class="win-say" role="status">${note}</p>
    <div class="win-foot"><button class="btn main" data-do="test">TEST SETTINGS · PRACTICE RANGE</button><button class="btn" data-do="aim">AIM LAB</button></div>
    <div class="win-foot small"><button class="btn" data-do="undo" ${_dUndo.length ? '' : 'disabled'}>UNDO</button><button class="btn" data-do="prev">RESTORE PREVIOUS</button><button class="btn" data-do="save">SAVE AS CUSTOM</button><button class="btn" data-do="reset">RESET</button><button class="btn" data-do="copy">COPY CONFIGURATION</button><button class="btn" data-do="paste">PASTE CONFIGURATION</button></div>`, { back: openSettingsHub });
  const say = text => { panel.querySelector('.win-say').textContent = text; }, apply = () => { S.settingsPreset = currentDisplayPreset(); saveGameplaySettings(); applyDisplaySettings(); }, change = (key, v) => { _dPush(); S[key] = v; apply(); openDisplayPanel(); };
  let held = false;
  for (const input of panel.querySelectorAll('input[type=range]')) {
    const hold = () => { if (!held) { held = true; _dPush(); } };
    input.addEventListener('pointerdown', () => { hold(); panel.classList.add('see-through'); }); input.addEventListener('keydown', hold);
    for (const ev of ['pointerup', 'pointercancel', 'change', 'blur']) input.addEventListener(ev, () => panel.classList.remove('see-through'));
    input.addEventListener('change', () => openDisplayPanel());                  // (lights up the set that fits now)
  }
  _ui().slides(panel, (key, v) => { S[key] = _dClamp(key, v); apply(); });
  _ui().on(panel, 'preset', id => { const set = id === 'custom' ? _customDisplay() : DISPLAY_PRESETS[id]; if (!set) return say('No custom set saved yet: change things, then press SAVE AS CUSTOM.'); _dPush(); applyDisplayPreset(set); openDisplayPanel(); });
  _ui().on(panel, 'flag', key => change(key, !(S[key] !== false && S[key]))); _ui().on(panel, 'cap', n => change('fpsCap', Number(n))); _ui().on(panel, 'one', key => change(key, DISPLAY_RESET_DEFAULTS[key]));
  _ui().on(panel, 'do', what => ({
    aim: () => withPack('aimLab', () => openAimLab()),
    reset() { _dPush(); applyConfigObject(DISPLAY_RESET_DEFAULTS); openDisplayPanel(); },
    undo() { applyConfigObject(_dUndo.pop()); openDisplayPanel(); },
    prev() { let was = _dSession; try { was = JSON.parse(localStorage.getItem('pvp_settings_prev') || 'null') || was; } catch (e) {} _dPush(); applyConfigObject(was); openDisplayPanel(); },
    save() { const o = {}; for (const k of DISPLAY_KEYS) o[k] = S[k]; try { localStorage.setItem('pvp_settings_custom', JSON.stringify(o)); } catch (e) {} say('Saved as your Custom set.'); },
    async copy() { const code = exportSettingsCode(); try { await navigator.clipboard.writeText(code); say('Copied. Paste it on another device to get the same settings and crosshair.'); } catch (e) { window.prompt(I18N.t('Copy this configuration code:'), code); } },
    paste() { const code = window.prompt(I18N.t('Paste a configuration code (PVP1:...):'), ''); if (code == null) return; if (importSettingsCode(code)) openDisplayPanel('Imported.'); else say('That is not a valid configuration code.'); },
    async test() { if (inLiveMatch()) { if (!await uiConfirm("Leave this match to test your settings in the practice range? It won't count.")) return; socket.emit('leaveMatch'); } closeOtherDialogs(); enterShootingRange(); },
  })[what]());
}

function openTouchControlsPanel() {
  const { open, icon, row, slide, seg } = _ui(), S = GAMEPLAY_SETTINGS, hold = S.crouchMode === 'hold';
  const panel = open('touch-controls-panel', 'TOUCH CONTROLS', `
    <p class="win-note">Drag a slider and this window fades so you can watch the buttons change. Saved on this device.</p>
    ${slide('touchScale', 'BUTTON SIZE', 0.7, 1.5, 0.05, S.touchScale, _pct)}${slide('touchOpacity', 'BUTTON OPACITY', 0.3, 1, 0.05, S.touchOpacity, _pct)}${slide('joySize', 'JOYSTICK SIZE', 0.7, 1.6, 0.05, S.joySize, _pct)}${slide('lookSens', 'LOOK SENSITIVITY', 0.3, 2.5, 0.05, S.lookSens, _pct)}
    ${row('CROUCH BUTTON', seg('crouch', [['hold', 'HOLD'], ['toggle', 'TOGGLE']], S.crouchMode), hold ? 'Crouched only while your finger is on it.' : 'Tap to crouch, tap again to stand. JUMP also stands you up.')}
    <div class="win-foot"><button class="btn main" data-do="move">${icon('hand')}<span>MOVE BUTTONS</span></button><button class="btn" data-do="reset">RESET TO DEFAULT</button></div>`, { back: openSettingsHub });
  const fit = () => { applyTouchScale(); applyTouchLayout(); };
  _ui().slides(panel, (key, v) => { S[key] = v; saveGameplaySettings(); fit(); });
  for (const input of panel.querySelectorAll('input[type=range]')) {
    for (const ev of ['touchstart', 'pointerdown']) input.addEventListener(ev, () => panel.classList.add('see-through'), { passive: true });
    for (const ev of ['touchend', 'touchcancel', 'pointerup', 'pointercancel', 'change']) input.addEventListener(ev, () => panel.classList.remove('see-through'), { passive: true });
  }
  _ui().on(panel, 'crouch', mode => { S.crouchMode = mode; setMobileCrouch(false); saveGameplaySettings(); openTouchControlsPanel(); });
  _ui().on(panel, 'do', async what => {
    if (what === 'move') return enterTouchEdit();
    if (!await uiConfirm('Put every touch control back the way it came?')) return;
    Object.assign(S, { touchScale: 1, touchOpacity: 1, joySize: 1, crouchMode: 'toggle' });
    TOUCH_LAYOUT = { l: {}, p: {} }; saveTouchLayout(); saveGameplaySettings(); setMobileCrouch(false); fit(); openTouchControlsPanel();
  });
}

// What your last match says about how you play (the numbers: analyzeMatch in game.js).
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
  _ui().on(panel, 'do', what => { if (what === 'aim') return withPack('aimLab', () => openAimLab()); try { localStorage.removeItem(MATCH_HISTORY_KEY); } catch (e) {} _lastMatchSummary = null; openMatchAnalysis(); });
}

for (const [id, open] of [['shoot-fx-btn', openShootFxPanel], ['aim-assist-btn', openAimAssistPanel]]) document.getElementById(id)?.addEventListener('click', open);
