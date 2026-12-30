// What your weapons and you look like: SKINS (one weapon, or a wrap for all of them), STYLE (you), and a note to the maker.
// Which skin does what, what it costs and who owns it is in game.js; here it is only shown and picked.

// ── pieces ──
const drawnByHand = s => !!(s.custom || s.approved);          // a wrap somebody drew and named
const _halves = sw => `linear-gradient(90deg, ${sw[0]} 0 50%, ${sw[1]} 50% 100%)`;
const _wrapLook = s => s.wrap ? `url('${getWeaponWrapSurface(s.wrap).canvas.toDataURL()}') center / 128px 128px` : _wsSwatchURL(s.id) ? `url('${_wsSwatchURL(s.id)}') center / 64px 64px` : _halves(s.sw);
// One thing to pick. o: name (typed: somebody's own words, never translated), sub, note, bg (or skinId: hydrateSkinPicker draws the model), rarity, on, locked, run, bar (0…1)
const _tile = (o, attrs) => `<button type="button" class="tile is-cell${o.on ? ' on' : ''}${o.locked ? ' locked' : ''} ${o.cls || ''}" ${attrs} aria-pressed="${!!o.on}">
    <i class="look"${o.bg ? ` style="background:${o.bg}"` : ''}></i>${o.locked ? PVP_ICON('lock', 'mark') : o.on ? PVP_ICON('check', 'mark') : ''}
    <b data-no-i18n>${escHtml(o.typed ? o.name : I18N.t(o.name))}</b>${o.rarity ? `<span class="rare" style="color:${rarityCss(o.rarity)}">${o.rarity.toUpperCase()}</span>` : ''}${o.sub ? `<small>${escHtml(o.sub)}</small>` : ''}${o.note ? `<small class="need">${escHtml(o.note)}</small>` : ''}${o.bar == null ? '' : `<meter value="${o.bar}"></meter>`}
  </button>`;
// Tiles whose press is a function: they are numbered, and pressing one runs it. (false: nothing changed)
function _tiles() {
  const all = [];
  return {
    cell(o) { return _tile(o, `data-pick="${all.push(o) - 1}" data-preview-skin="${o.skinId || ''}"`); },
    group(title, blurb, cells) { return cells.length ? `<section><h3>${title}</h3>${blurb ? `<p class="win-note">${blurb}</p>` : ''}<div class="tiles">${cells.map(this.cell).join('')}</div></section>` : ''; },
    wire(panel, after) {
      for (const el of panel.querySelectorAll('[data-pick]')) el.addEventListener('click', () => {
        const o = all[el.dataset.pick]; if (!o.run || o.run() === false) return;
        after(); panel.querySelector(`[data-pick="${el.dataset.pick}"]`)?.focus({ preventScroll: true });
      });
      hydrateSkinPicker(panel);
      if (!havePack('guns')) whenLooks('guns', () => { for (const el of panel.querySelectorAll('[data-pick]')) if (all[el.dataset.pick]?.wrapOf) el.querySelector('.look').style.background = _wrapLook(all[el.dataset.pick].wrapOf); });      // (how wraps are painted comes with the guns)
    },
  };
}
const _caseHint = id => GEN3_MODEL_SKIN_IDS.has(id) ? 'Pull from Gen 3 cases.' : GEN2_MODEL_SKIN_IDS.has(id) ? 'Pull from Gen 2 cases.' : TOWER_MODEL_SKIN_IDS.has(id) ? 'Escape the Zombie Tower to get this one.'
  : SEASON_MODEL_SKIN_IDS.has(id) ? 'Finish a ranked season at Legend rank to get this one.' : 'Open Gen 1 cases in The Nexus.';

// ── everything one weapon can wear ──
function openItemSkins(kind, id, onClose, alwaysOnClose = false) {
  const item = (kind === 'gun' ? WEAPONS : kind === 'melee' ? MELEE_ITEMS : SUPPORT_ITEMS).find(x => x.id === id);
  if (!item) return;
  let changed = false;
  const no = why => () => { alert(why || 'Locked.'); return false; };
  const stock = (on, run) => ({ name: 'STOCK', sub: 'No skin', bg: '#3b3129', on, run });
  // the looks that belong to this weapon: the plain ones out of the first cases, and models of their own
  const looks = () => {
    const [plain, plainOn, setPlain, models, modelOn, setModel] = kind === 'gun' ? [GUN_STAT_SKINS_BY_WEAPON[id], equippedGunStatSkins[id], setGunStatSkin, MODEL_SKINS_BY_WEAPON[id], equippedModelSkins[id], setModelSkin]
      : kind === 'melee' ? [MELEE_SKINS_BY_BASE[id], equippedMeleeSkins[id], setMeleeSkin, MELEE_MODEL_SKINS_BY_BASE[id], equippedMeleeModelSkins[id], setMeleeModelSkin]
        : [null, '', null, SUPPORT_MODEL_SKINS_BY_BASE[id], equippedSupportModelSkins[id], setSupportModelSkin];
    const simple = (plain || []).filter(s => s.id !== 'stock').map(s => { const own = ownsSkin(s.id); return { name: s.name, sub: s.blurb, bg: s.sw ? _halves(s.sw) : '#444', on: plainOn === s.id, locked: !own, note: own ? '' : 'Open Gen 1 cases in The Nexus.', run: own ? () => setPlain(id, s.id) : no('Open Gen 1 cases in The Nexus.') }; });
    const whole = (models || []).filter(skinForMe).map(ms => {
      const legend = isLegendLocked(ms), locked = legend || (kind === 'gun' ? GATED_MODEL_SKIN_IDS.has(ms.id) && !ownsSkin(ms.id) : isCaseSkinLocked(ms));
      const note = !locked ? ADMIN_MODEL_SKIN_IDS.has(ms.id) ? 'ADMIN' : '' : legend ? ffaLegendProgressText() : kind === 'gun' ? _caseHint(ms.id) : `Pull from Gen ${gen3ItemSkin(ms.id) ? 3 : 2} cases.`;
      return { finish: ms.finishOnly, skinId: ms.id, name: ms.name, sub: ms.blurb, bg: _halves(ms.sw), on: modelOn === ms.id, locked, note, run: locked ? no(note) : () => setModel(id, ms.id) };
    });
    return [
      ['SKINS', 'From Gen 1 cases. A different look, the same weapon.', simple.length ? [stock(!plainOn || plainOn === 'stock', () => setPlain(id, null)), ...simple] : []],
      [kind === 'gun' ? 'WEAPON SKINS' : 'MODEL', kind === 'gun' ? '' : 'A different thing in your hand. It does exactly the same.', whole.length ? [stock(!modelOn, () => setModel(id, null)), ...whole.filter(o => !o.finish)] : []],
      ['WEAPON-SPECIFIC WRAPS', '', whole.filter(o => o.finish)],
    ];
  };
  const render = () => {
    const T = _tiles(), own = equippedWraps[id] && WEAPON_SKINS_BY_ID[equippedWraps[id]] && wrapUnlocked(equippedWraps[id], id) ? equippedWraps[id] : '';
    const usual = WEAPON_SKINS_BY_ID[wrapIdFor()] || WEAPON_SKINS_BY_ID.default, box = s => window.PVP_WRAP_BOX?.isBoxWrap(s.id), wear = wrap => () => setItemWrap(kind, id, wrap);
    const wrap = (s, open, note, locked) => ({ name: s.name, typed: drawnByHand(s), rarity: s.rarity, note, wrapOf: s, bg: _wrapLook(s), on: own === s.id, locked: !open, run: open ? wear(s.id) : locked || null });
    const plain = WEAPON_SKINS.filter(s => !(box(s) || s.shopWrap || s.blackout || s.contract || s.prestige || ((s.custom || s.approvedBy) && !wrapUnlocked(s.id))));
    const contracts = CONTRACTS.map(ct => [ct, WEAPON_SKINS_BY_ID[ct.wrap]]).filter(([, s]) => s).map(([ct, s]) => {
      const need = contractNeed(ct), have = Math.min(need, contractProgress(ct));
      return wrap(s, wrapUnlocked(s.id), wrapUnlocked(s.id) ? '' : `Contract: ${have.toLocaleString('en')} / ${need.toLocaleString('en')}`, no(ct.kind === 'everyWeapon' ? `${ct.n} kills with every weapon` : ct.text));
    });
    const dark = window.PVP_BLACKOUT?.definitions.find(s => s.targetItem === id), sold = s => () => { buyShopWrap(s).then(ok => { if (ok) { setItemWrap(kind, id, s.id); changed = true; render(); } }); return false; };
    const painted = kind === 'gun' && !WEAPON_SKINS_BY_ID[wrapIdFor(id)]?.glassFinish && gunStatSkinFor(id)?.body != null;
    const html = [...looks(),
      ['WRAP', 'A pattern for this weapon only.' + (painted ? " This gun's skin has its own paint, so the wrap will not show until you pick STOCK above." : ''),
        [{ name: 'DEFAULT WRAP', sub: usual.name, wrapOf: usual, bg: _wrapLook(usual), on: !own, run: wear('') }, ...plain.map(s => wrap(s, true)), ...contracts]],
      ['WRAP BOX WRAPS', 'From Wrap Boxes in your backpack.', WEAPON_SKINS.filter(box).map(s => wrap(s, wrapUnlocked(s.id, id)))],
      ['SHOP WRAPS', 'Bought with donuts once; every weapon can wear them.', WEAPON_SKINS.filter(s => s.shopWrap).map(s => wrap(s, wrapUnlocked(s.id), wrapUnlocked(s.id) ? 'OWNED' : s.shopWrap.toLocaleString('en') + ' donuts', sold(s)))],
      ['PRESTIGE WRAPS', '', WEAPON_SKINS.filter(s => s.prestige).map(s => wrap(s, wrapUnlocked(s.id), wrapUnlocked(s.id) ? 'EARNED' : s.prestige))],
      ['BLACKOUT', 'Archived: yours to keep.', dark && wrapUnlocked(dark.id) ? [{ ...wrap(dark, true), rarity: 'legendary' }] : []],
    ].map(g => T.group(...g)).join('');
    const panel = PVP_UI.open('item-skins-panel', escHtml(item.name), html, { wide: true, back: alwaysOnClose ? onClose : null, closing: () => { panel._skinPreviewCleanup?.(); if (changed && !alwaysOnClose && onClose) onClose(); } });
    T.wire(panel, () => { changed = true; render(); });
  };
  render();
}

// ── SKINS: pick a weapon, or one wrap for all of them, or open cases ──
function openWeaponSkinsPanel(tab) {
  if (typeof tab !== 'string') tab = openWeaponSkinsPanel.tab || 'weapons';
  const fresh = openWeaponSkinsPanel.tab !== tab; openWeaponSkinsPanel.tab = tab;
  const T = _tiles(), admin = !!currentUser?.isAdmin;
  const wrapAll = id => () => { selectedWeaponSkin = id; try { localStorage.setItem('pvp_weapon_skin', id); } catch (e) {} equippedWraps = {}; saveItemWraps(); applySelectedWeaponSkinToAll(); };   // whatever was set one by one is replaced
  const wrap = (s, more) => { const open = wrapUnlocked(s.id); return { name: s.name, typed: drawnByHand(s), rarity: s.rarity, wrapOf: s, bg: _wrapLook(s), on: s.id === selectedWeaponSkin, locked: !open, run: open ? wrapAll(s.id) : null, ...more?.(open) }; };
  const parts = {
    weapons: () => `<input id="ws-find-q" class="field" type="search" autocomplete="off" spellcheck="false" placeholder="Search a weapon or a skin">
      ${window.PVE_STEALTH_SHOWROOM && MODEL_SKINS.some(m => m.series === 'stealth' && skinIsLive(m.id)) ? '<button class="btn wide" data-do="stealth">Stealth Collection</button>' : ''}<div id="ws-list" class="win-links"></div>`,
    wraps: () => T.group('ONE WRAP FOR EVERYTHING', 'Every gun, melee weapon and utility wears it. To give one weapon its own, pick that weapon.',
      WEAPON_SKINS.filter(s => !window.PVP_WRAP_BOX?.isBoxWrap(s.id) && !s.blackout && !s.shopWrap && !s.contract && !s.prestige && (!s.approvedBy || wrapUnlocked(s.id))).map(s => wrap(s, open => s.custom && !open ? { note: 'Waiting for an admin to say yes' } : null)))
      + T.group('CONTRACT WRAPS', 'Not for sale. Finish the contract in real matches and the wrap is yours.', CONTRACTS.filter(ct => WEAPON_SKINS_BY_ID[ct.wrap]).map(ct => wrap(WEAPON_SKINS_BY_ID[ct.wrap], open => {
        const need = contractNeed(ct), have = Math.min(need, contractProgress(ct));
        return { rarity: '', sub: ct.kind === 'everyWeapon' ? `Get ${ct.n} kills with every single weapon (${need} of them)` : ct.text, note: open ? '' : have.toLocaleString('en') + ' / ' + need.toLocaleString('en'), bar: open ? null : have / need };
      })))
      + T.group('PRESTIGE WRAPS', '', WEAPON_SKINS.filter(s => s.prestige).map(s => wrap(s, open => ({ note: open ? 'EARNED' : s.prestige }))))
      + `<div class="win-foot"><button class="btn" data-do="paint">PAINT YOUR OWN</button><button class="btn" data-do="idea">SEND A WEAPON IDEA</button>${admin ? '<button class="btn" data-do="blackout">BLACKOUT COLLECTION</button>' : ''}</div>`,
    cases: () => '<p class="win-note">Buy cases anywhere, open them in The Nexus. Each one holds one skin you do not have yet.</p>' + [
      ['gen3_clockwork', 'SKIN CASE GEN 3 · NEWEST', 'A clockwork dragon with a breath of fire, a breaching rifle, a poppy for Remembrance Day.'],
      ['gen2_entrances', 'SKIN CASE GEN 2 · ENTRANCES', 'Every skin that plays an animation when you draw it: crystals assembling into an AK, a balisong flipping open, a knife falling out of a black hole.'],
      ['gen1_basic', 'SKIN CASE GEN 1', 'The first skins.'],
    ].filter(([id]) => skinCaseDef(id).defs().length).map(([id, title, about]) => {
      const c = skinCaseDef(id), have = admin ? 99 : currentUser?.skinCasePacks?.[id] || 0;
      return `<section class="case" style="--tint:${c.accent}"><h3>${title}</h3><p>${about}</p><p class="win-note">${ownedSkinCountFor(c.defs())}/${c.defs().length} SKINS · ${have} CASES</p><div class="win-pair"><button class="btn${have ? ' main' : ''}" data-open="${id}" ${have ? '' : 'disabled'}>OPEN</button><button class="btn" data-buy="${id}">BUY · ${money(c.cost)}</button></div></section>`;
    }).join(''),
  };
  const panel = PVP_UI.open('weapon-skins-panel', 'SKINS', PVP_UI.seg('tab', [['weapons', 'BY WEAPON'], ['wraps', 'FOR ALL WEAPONS'], ['cases', 'CASES']], tab) + parts[tab](), { wide: true, closing: () => panel._skinPreviewCleanup?.() });
  if (fresh) panel.scrollTop = 0;
  T.wire(panel, () => openWeaponSkinsPanel(tab));
  PVP_UI.on(panel, 'tab', t => openWeaponSkinsPanel(t));
  PVP_UI.on(panel, 'open', id => openSkinCase(id)); PVP_UI.on(panel, 'buy', async id => { if (await buySkinCase(id)) openWeaponSkinsPanel(tab); });
  PVP_UI.on(panel, 'do', what => ({ stealth: () => withPack('skins', () => PVE_STEALTH_SHOWROOM.open()), paint: () => withPack('paint', () => openSkinPixelizer('gun')), idea: openIdeaDialog, blackout: () => window.PVP_BLACKOUT.open() })[what]());
  if (tab !== 'weapons') return;
  // Which weapons, with what they wear now. Typing finds a weapon by its own name or by the name of one of its skins.
  const plain = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''), q = panel.querySelector('#ws-find-q'), list = panel.querySelector('#ws-list');
  const items = [['gun', 'gun', WEAPONS, GUN_STAT_SKINS_BY_WEAPON, MODEL_SKINS_BY_WEAPON, equippedModelSkins, equippedGunStatSkins], ['melee', 'knife', MELEE_ITEMS, MELEE_SKINS_BY_BASE, MELEE_MODEL_SKINS_BY_BASE, equippedMeleeModelSkins, equippedMeleeSkins], ['support', 'grenade', SUPPORT_ITEMS, {}, SUPPORT_MODEL_SKINS_BY_BASE, equippedSupportModelSkins, {}]]
    .flatMap(([kind, icon, all, stat, model, on, onStat]) => all.filter(it => (!it.archived || admin) && !it.skinOnly && !it.modeOnly && !it.ddayOnly && !(it.adminItem && !currentUser?.unlocks?.includes(it.id))).map(it => {
      const skins = [...(stat[it.id] || []).filter(s => s.id !== 'stock'), ...(model[it.id] || []).filter(m => (!skinIsArchived(m) || admin) && skinForMe(m))];
      return { kind, icon, id: it.id, name: it.name, skins, now: skins.find(s => s.id === on[it.id] || s.id === onStat[it.id])?.name };
    })).sort((a, b) => !!b.now - !!a.now || b.skins.length - a.skins.length);
  const show = () => {
    const t = plain(q.value), via = it => t.length > (/[a-z]/.test(t) ? 2 : 1) && it.skins.find(s => plain(I18N.both(s.name)).includes(t))?.name;
    const hits = items.filter(it => !t || plain(I18N.both(it.name)).includes(t) || plain(it.id).includes(t) || via(it));
    list.innerHTML = hits.map(it => `<button type="button" class="ws-hit" data-kind="${it.kind}" data-id="${it.id}">${PVP_ICON(it.icon)}<span>${escHtml(it.name)}</span><small>${it.now || (t && via(it)) ? escHtml(it.now || via(it)) : it.skins.length ? it.skins.length + (it.skins.length > 1 ? ' skins' : ' skin') : 'wraps'}</small></button>`).join('') || '<p class="win-note">No weapon or skin matches that.</p>';
    for (const b of list.querySelectorAll('.ws-hit')) b.addEventListener('click', () => openItemSkins(b.dataset.kind, b.dataset.id, () => openWeaponSkinsPanel(), true));
  };
  q.addEventListener('input', show); q.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); if (e.key === 'Enter') list.querySelector('.ws-hit')?.click(); });
  show();
}

// ── you: the figure, its hair, and how the ones you finish go down ──
function openSkinsPanel() {
  const T = _tiles(), hairOn = !PIXEL_SKINS[mySkin]?.sheetDimensions, bald = !hairOn || myHair?.style === 'none', off = no => no ? 'disabled' : '', picked = (a, b) => a === b ? 'selected' : '';
  const me = appearanceFor(currentUser?.username || 'You'), color = myHair?.color || me.hair.toString(16).padStart(6, '0');
  const figure = s => { const [body, face] = SKIN_SWATCH[s.id] || s.swatch || ['#444', '#888']; return _tile({ name: s.name, sub: s.desc, on: s.id === mySkin, cls: 'skin-card', bg: `radial-gradient(circle at 50% 38%, ${face} 0 24%, ${body} 25%)` }, `data-skin="${s.id}"`); };
  const panel = PVP_UI.open('skins-panel', 'YOUR LOOK', `
    <section class="hair"><div><div id="hair-preview"></div><input id="hair-turn" type="range" min="-150" max="150" value="12" aria-label="Turn preview"></div>
      <div><h3>Hairstyle</h3><select id="hair-style" class="field" aria-label="Hairstyle" ${off(!hairOn)}><option value="" ${picked(!myHair, true)}>Skin Default</option>${HAIR_CHOICES.map(([id, name]) => `<option value="${id}" ${picked(myHair?.style, id)}>${name}</option>`).join('')}</select>
        <h3>Hair color</h3><div class="swatches">${['241a12', '553318', 'c9a227', 'b8beca', 'a43728', '3189c8', '4e9859', 'd85b9e'].map(c => `<button type="button" data-hair="${c}" aria-label="#${c}" aria-pressed="${color === c}" ${off(bald)} style="background:#${c}"></button>`).join('')}<input id="hair-color" type="color" value="#${color}" ${off(bald)} aria-label="Hair color"></div>
        ${hairOn ? '' : '<p class="win-note">This figure has hair of its own.</p>'}</div></section>
    <section><h3>FIGURE</h3><div class="tiles">${SKINS.map(figure).join('')}</div><button class="btn wide" data-do="paint">DESIGN YOUR OWN SKIN</button></section>
    <section><h3>Finisher</h3><p class="win-note">What happens to the body of the person you finish. Yours takes over from the ragdoll, and everyone who watches sees it.</p>
      <div class="field-row"><select id="finisher-select" class="field" aria-label="Finisher"><option value="auto" ${picked(myFinisher, 'auto')}>Automatic (by weapon, and the ragdoll)</option>${FINISHERS.map(f => `<option value="${f.id}" ${picked(myFinisher, f.id)}>${f.name}</option>`).join('')}</select><button id="finisher-preview" type="button" class="btn">${PVP_ICON('play')}<span>PREVIEW</span></button></div>
      <p id="finisher-desc" class="win-note"></p></section>
    <p class="win-note">${PVP_ICON('crown')} <span>${currentUser?.isAdmin ? 'As admin, you always wear the crown.' : 'The match\'s top fragger wears the crown.'}</span></p>`, { wide: true });
  const $ = q => panel.querySelector(q), finisher = $('#finisher-select'), say = text => { $('#finisher-desc').textContent = text; };
  const about = () => { const f = FINISHERS.find(x => x.id === finisher.value); say(f ? f.desc || FINISHER_DESC[f.id] || '' : 'The finisher follows your weapon (ice shatters, energy zaps, blades spin) and the body falls as a ragdoll.'); };
  about(); finisher.addEventListener('change', () => { setMyFinisher(finisher.value); about(); });
  $('#finisher-preview').addEventListener('click', () => {
    if (finisher.value === 'auto') return say('Automatic depends on the weapon you kill with: pick one finisher to preview it.');
    if (!gameStarted) return say('Previews play on a dummy in front of you once you are in the game (The Nexus is fine).');
    closeDialog('skins-panel'); whenLooks('skins', () => previewFinisher(finisher.value));
  });
  drawHairPreview($('#hair-preview')); $('#hair-turn').addEventListener('input', e => drawHairPreview($('#hair-preview'), Number(e.target.value) * Math.PI / 180));
  const paint = c => { setMyHair({ style: myHair?.style || (mySkin === 'spiky' ? 'spiky' : me.style), color: c }); openSkinsPanel(); };
  $('#hair-style').addEventListener('change', e => { setMyHair(e.target.value ? { style: e.target.value, color } : null); openSkinsPanel(); });
  $('#hair-color').addEventListener('change', e => paint(e.target.value.slice(1))); PVP_UI.on(panel, 'hair', paint);
  PVP_UI.on(panel, 'do', () => withPack('paint', () => openSkinPixelizer('char')));
  PVP_UI.on(panel, 'skin', id => { mySkin = id; try { localStorage.setItem('pvp_skin', id); } catch (e) {} emitMySkin(); openSkinsPanel(); });
}

// A note to the maker of the game. The server's answer comes back into #idea-msg (conceptResult in game.js).
function openIdeaDialog() {
  releasePointer();
  const old = ['idea-title', 'idea-text'].map(id => document.getElementById(id)?.value || '');
  const panel = PVP_UI.open('idea-dialog', 'A WEAPON IDEA', `<p class="win-note">Tell the admin what the weapon is, how it should feel and what makes it different. It is read by a person.</p>
    <input id="idea-title" class="field" maxlength="40" placeholder="${I18N.t('Name of the weapon')}"><textarea id="idea-text" class="field" rows="6" maxlength="600" placeholder="${I18N.t('What it does, how it fires, when you would pick it…')}"></textarea>
    <p id="idea-msg" class="win-say" role="status"></p><div class="win-foot"><button class="btn main" data-do="send">SEND</button></div>`);
  const [title, text] = panel.querySelectorAll('.field'); [title.value, text.value] = old;
  for (const f of [title, text]) for (const ev of ['keydown', 'keyup']) f.addEventListener(ev, e => { if (e.key !== 'Escape') e.stopPropagation(); });
  PVP_UI.on(panel, 'do', () => {
    panel.querySelector('#idea-msg').textContent = currentUser ? 'Sending…' : 'Sign in first.';
    if (currentUser) socket.emit('submitConcept', { title: title.value, text: text.value });
  });
}

document.getElementById('weapon-skins-btn')?.addEventListener('click', () => openWeaponSkinsPanel());
document.getElementById('skins-btn')?.addEventListener('click', () => openSkinsPanel());
