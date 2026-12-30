// ── what goes over the wire ──
// A skin is eleven 16x16 faces: 2816 pixels. They travel as a palette plus one byte per pixel, which is about 4 KB for a
// hand-painted skin and comes out smaller the fewer colours it uses. Anything that arrives is untrusted: it is checked
// on the server and again here before a single pixel is drawn.
function _pxEncode(def) {
  const px = [];
  for (const [k] of PX_CHAR_PARTS) { for (const c of def.parts[k]) px.push(c.slice(1).toLowerCase()); }
  const freq = new Map(); px.forEach(c => freq.set(c, (freq.get(c) || 0) + 1));
  let pal = [...freq.keys()];
  if (pal.length > 200) pal = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 200).map(e => e[0]);   // past 200, the rare ones snap to the nearest
  const idx = new Map(pal.map((c, i) => [c, i])), rgb = c => [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  const near = c => {
    if (idx.has(c)) return idx.get(c);
    const a = rgb(c); let best = 0, bd = 1e12;
    pal.forEach((q, i) => { const b = rgb(q), d = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (d < bd) { bd = d; best = i; } });
    idx.set(c, best); return best;
  };
  const bytes = new Uint8Array(px.length); px.forEach((c, i) => { bytes[i] = near(c); });
  let bin = ''; for (let i = 0; i < bytes.length; i += 2048) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 2048));
  return JSON.stringify({ p: pal, d: btoa(bin), h: def.hand.slice(1).toLowerCase(), f: def.foot.slice(1).toLowerCase() });
}
function _pxDecode(str) {
  try {
    if (typeof str !== 'string' || str.length > 8000) return null;
    const o = JSON.parse(str), hex6 = /^[0-9a-f]{6}$/;
    if (!o || !Array.isArray(o.p) || o.p.length < 1 || o.p.length > 255 || !o.p.every(c => typeof c === 'string' && hex6.test(c))) return null;
    if (typeof o.d !== 'string' || typeof o.h !== 'string' || typeof o.f !== 'string' || !hex6.test(o.h) || !hex6.test(o.f)) return null;
    const bin = atob(o.d);
    if (bin.length !== PX_CHAR_PARTS.length * 256) return null;
    const parts = {}; let k = 0;
    for (const [key] of PX_CHAR_PARTS) {
      const a = [];
      for (let i = 0; i < 256; i++) { const ix = bin.charCodeAt(k++); if (ix >= o.p.length) return null; a.push('#' + o.p[ix]); }
      parts[key] = a;
    }
    return { parts, hand: '#' + o.h, foot: '#' + o.f };
  } catch (e) { return null; }
}
// A skin another player is wearing, registered under an id of its own (a hash of the picture, so two players who happen
// to have called theirs the same thing cannot collide). Kept out of the picker and out of storage; the oldest go first.
const _pxRemote = new Map();
function _pxRegisterRemote(str) {
  let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  const id = 'rx_' + (h >>> 0).toString(16).padStart(8, '0');
  if (_pxRemote.delete(id) && PIXEL_SKINS[id]) { _pxRemote.set(id, 1); return id; }                  // (seen again: the newest)
  const def = _pxDecode(str);
  if (!def) return null;
  PIXEL_SKINS[id] = _pxMakeArt(def, id);
  _pxRemote.set(id, 1);
  while (_pxRemote.size > 40) { const old = _pxRemote.keys().next().value; _pxRemote.delete(old); forgetSkin(old); }
  return id;
}
function _pxWireFor(id) {
  if (!/^px_/.test(String(id))) return null;
  const d = _pxLoad().char.find(s => s.id === id); return d ? _pxEncode(d) : null;
}
function forgetSkin(id) {                    // its pictures can go
  const art = PIXEL_SKINS[id]; if (!art) return;
  PVP_PEOPLE.forget(art); delete PIXEL_SKINS[id];
}
function _pxMakeArt(def, id) {
  const P = def.parts, sides = at => ({ front: _pxPainter(P[at + '.front']), back: _pxPainter(P[at + '.back']), side: _pxPainter(P[at + '.side']) });
  const art = PVP_PEOPLE.fromParts({ head: { ...sides('head'), top: _pxPainter(P['head.top']), bottom: _pxPainter(P['head.top']) },
    torso: { ...sides('torso'), top: _solid(P['torso.side'][0]), bottom: _solid(P['torso.side'][255]) },
    armU: _pxPainter(P.armU), armF: _pxPainter(P.armF), leg: _pxPainter(P.leg), shin: _pxPainter(P.shin) }, { hand: parseInt(def.hand.slice(1), 16), foot: def.foot });
  forgetSkin(id);                         // painted over
  art._id = id + '.' + (++_pxRev);        // the pictures are kept under this, so a re-save is a fresh one
  return art;
}
function _pxRegisterChar(def) {
  const P = def.parts, id = def.id;
  PIXEL_SKINS[id] = _pxMakeArt(def, id);
  const entry = { id, name: def.name, desc: 'Your own pixel skin.', swatch: [P['torso.front'][40], P['head.front'][100]], custom: true };
  const i = SKINS.findIndex(s => s.id === id);
  if (i >= 0) SKINS[i] = entry; else SKINS.push(entry);
  if (!SKIN_IDS.includes(id)) SKIN_IDS.push(id);
}
function _pxRegisterGun(def) {
  const id = def.id, count = {};
  for (const c of def.px) count[c] = (count[c] || 0) + 1;
  const top = Object.keys(count).sort((a, b) => count[b] - count[a]);
  const c1 = top[0] || '#808080', c2 = top[1] || c1;
  const hexN = c => parseInt(c.slice(1), 16);
  const e = { id, name: def.name || 'My Wrap', body: hexN(c1), accent: hexN(c2), flag: null, sw: [c1, c2], custom: true };
  const i = WEAPON_SKINS.findIndex(s => s.id === id);
  if (i >= 0) WEAPON_SKINS[i] = e; else WEAPON_SKINS.push(e);
  WEAPON_SKINS_BY_ID[id] = e;
  const sp = 0.16, mv = { left: [-sp, 0], right: [sp, 0], up: [0, sp], down: [0, -sp], diag: [sp * 0.7, sp * 0.7] }[def.motion];
  WS_LOOKS[id] = { pat: 'pixels', px: def.px, c: [hexN(c1), hexN(c2)], metal: 0.25, rough: 0.55, scroll: mv || null };
  dropWrap(id);   // it may have been repainted
}
(function loadCustomSkins() {
  const db = _pxLoad();
  db.char.forEach(_pxRegisterChar); db.gun.forEach(_pxRegisterGun);
  // the wrap that was worn last session may be one of these: put it on now that it exists
  try { if (WEAPON_SKINS_BY_ID[selectedWeaponSkin] && WEAPON_SKINS_BY_ID[selectedWeaponSkin].custom) applySelectedWeaponSkinToAll(); } catch (e) {}
})();

// ── 🌐 Wraps over the wire, approvals and weapon ideas ──────────────────────────────────────────────────────
// What is shared: the wrap you have on is sent with you, and anyone in your match sees it on your gun. What is
// gated: a wrap you PAINTED is a draft until an admin approves it; only then can you use it and only then does
// anybody else get to see it. Admins' own wraps go straight through. Weapon ideas are plain text to the admin.
const _approvedWraps = new Map();     // id -> { id, name, by }
function registerApprovedWrap(def) {
  if (!def || !/^ap_[a-z0-9]+$/.test(String(def.id)) || !Array.isArray(def.px) || def.px.length !== 256 || !def.px.every(_pxHexOk)) return;
  _pxRegisterGun({ id: def.id, name: String(def.name || 'Wrap').slice(0, 20), px: def.px, motion: def.motion || null });
  const e = WEAPON_SKINS_BY_ID[def.id];
  if (e) { e.custom = false; e.approved = true; e.approvedBy = String(def.by || ''); }
  _approvedWraps.set(def.id, { id: def.id, name: def.name, by: def.by });
}
socket.on('approvedWraps', list => {
  if (!Array.isArray(list)) return;
  for (const d of list) { try { registerApprovedWrap(d); } catch (e) { console.warn('[wraps] approved', e); } }
  // a wrap I was wearing that turned out to be one I may not wear
  try { if (!wrapUnlocked(selectedWeaponSkin)) { selectedWeaponSkin = 'default'; applySelectedWeaponSkinToAll(); } } catch (e) {}
});
socket.on('wrapDecision', d => {
  if (!d) return;
  contractToast(d.status === 'approved' ? 'WRAP APPROVED' : 'WRAP NOT APPROVED', String(d.name || 'Your wrap'), d.status === 'approved' ? '#7fe0a0' : '#ff8888');
  socket.emit('getWraps');
});
socket.on('conceptResult', r => {
  const m = document.getElementById('idea-msg');
  if (m) m.textContent = r && r.ok ? 'Sent. Thank you: an admin will read it.' : ((r && r.error) || 'Could not send that.');
  if (r && r.ok) { const t = document.getElementById('idea-title'), x = document.getElementById('idea-text'); if (t) t.value = ''; if (x) x.value = ''; }
});
// What wrap I have on, as the others should see it: a draft I painted does not count.
let _sentWrapId;
function emitMyWrap() {
  let id = 'default';
  let held = null;
  try {
    held = activeSlot === 'melee' ? MELEE_ITEMS[selectedMeleeIdx]?.id
         : activeSlot === 'support' ? SUPPORT_ITEMS[selectedSupportIdx]?.id
         : currentWeapon?.id;
  } catch (e) {}
  try { const want = wrapIdFor(held); if (wrapUnlocked(want, held)) id = want; } catch (e) {}
  const sk = WEAPON_SKINS_BY_ID[id];
  if (sk && sk.custom && !sk.approvedBy) id = 'default';
  if (id === _sentWrapId) return;
  _sentWrapId = id;
  try { socket.emit('setWrap', { wrap: id }); } catch (e) {}
}
let _sentViewMode;
function emitMyView() {
  const mode = SOCIAL_VIEW.mode === 'free' ? 'third' : (PLAYER_VIEW.mode || 'first');
  if (mode === _sentViewMode) return;
  _sentViewMode = mode;
  try { socket.emit('setView', { mode }); } catch (e) {}
}
socket.on('playerView', ({ id, view }) => {
  if (id === myId) return;
  if (players[id]) players[id].view = view === 'third' || view === 'second' ? view : 'first';
});
socket.on('playerWrap', ({ id, wrap }) => {
  if (id === myId) return;
  if (players[id]) players[id].wrap = wrap || null;
  const m = remoteMeshes[id];
  if (m && m._gun) armRemoteMesh(m, m._gunId, m._gunSkin);
});
// 🪞 Your own body in third person, second person and the free camera holds what you hold, in your skin and your wrap.
function _selfWrapId() {
  let id = 'default', held = null;
  try { held = heldItemId(); } catch (e) {}
  try { const want = wrapIdFor(held); if (wrapUnlocked(want, held)) id = want; } catch (e) {}
  const sk = WEAPON_SKINS_BY_ID[id];
  if (sk && sk.custom && !sk.approvedBy) id = 'default';
  return id === 'default' ? null : id;
}
function armSelfActor(actor) {
  if (!actor) return;
  actor._selfWrapFn = _selfWrapId;
  let id = null;
  try { id = heldItemId() || null; } catch (e) {}
  armRemoteMesh(actor, id, id ? heldSkinId(id) : null);          // (does nothing unless the weapon, its skin or its wrap changed since the last frame)
}
// The wrap on the gun a body holds: its owner's.
function wrapInHand(mesh) {
  const id = mesh._selfWrapFn ? mesh._selfWrapFn() : players[mesh._ownerId]?.wrap;
  return (id && WEAPON_SKINS_BY_ID[id]) || WEAPON_SKINS_BY_ID.default;
}

// ── 🔫 The real gun in a third-person hand ──────────────────────────────────────────────────────────────────────────
// Everybody holds the weapon's own model, hands removed, at world size, its hundred parts joined into two or three (draw-less.js).
// The model somebody else holds: the thing itself, or their skin of it. Bare fists are no model.
function modelSeen(weaponId, skinId) {
  fetchForWeapon(weaponId);                                   // (a harpoon in somebody's hands will soon be a harpoon in the air)
  const at = heldItemOf(weaponId); if (!at) return null;
  const K = HELD[at.kind], skin = skinId && K.skins.find(s => s.id === skinId && s[K.of] === weaponId);
  return (skin && skinModel(at.kind, skin)) || (weaponId === 'fists' ? null : K.stock[at.i]);
}
// Where every part of a first-person model sits AT REST. A body's gun (and the killer's view) is a copy of that model, and the model is
// often in the middle of something when the copy is made: switching weapons in third person copied the gun halfway through its draw, a metre and a
// half from the hand, and it stayed there. So the rest pose is written down when the model is built (and, failing that, before its first draw moves it),
// and copies are made from that.
const VM_REST = new WeakMap();                       // part -> { m: its matrix in the held-equipment space, shown }
function rememberRest(model) {
  if (!model || !model.traverse || model._restKept) return;
  model._restKept = true;
  model.updateMatrixWorld(true);
  const base = new THREE.Matrix4().copy((model._heldItem || model).matrixWorld).invert();
  model.traverse(o => {
    if (!o.isMesh) return;
    let shown = o.visible;
    for (let p = o.parent; p && p !== model; p = p.parent) if (!p.visible) shown = false;
    VM_REST.set(o, { m: new THREE.Matrix4().multiplyMatrices(base, o.matrixWorld), shown });
  });
}
// The parts of a first-person model that belong in somebody's hand, each with its resting matrix: yields (mesh, matrix).
function restingParts(src, take) {
  const each = (o, at) => { if (!o.userData.each) return take(o, at); for (let i = 0, m; i < o.count; i++) { o.getMatrixAt(i, m = new THREE.Matrix4()); take(o, m.premultiply(at)); } };      // (many of one shape, drawn at once: every one of them)
  src.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy((src._heldItem || src).matrixWorld).invert();
  const extras = typeof _equip !== 'undefined' && _equip && _equip.model === src ? new Set(_equip.temp || []) : null;     // (a draw's own props: rings, scabbards)
  src.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.material) return;
    for (let p = o; p; p = p.parent) if (p.userData && (p.userData.vmHand || p.userData.noWorld)) return;
    const rest = VM_REST.get(o);
    if (rest) { if (rest.shown) each(o, rest.m); return; }
    if (o.visible === false) return;
    // a part that is hidden by an ancestor (a spare magazine, a muzzle flash) stays out too
    for (let p = o.parent; p && p !== src; p = p.parent) if (p.visible === false) return;
    if (extras) for (let p = o; p && p !== src; p = p.parent) if (extras.has(p)) return;
    each(o, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
  });
}
const WORLD_GUN_SCALE = 1.9;                  // models are built for a hand held to the eye: this makes them the size of the body that carries them
const WORLD_GUNS = new Map();                 // 'weapon|skin' -> the joined gun that everybody's is copied from
function makeRealWorldGun(weaponId, skinId, wrap) {
  if (!havePack('guns')) return null;
  const key = weaponId + '|' + (skinId || ''), plain = !wrap || wrap.id === 'default';
  let made = plain && WORLD_GUNS.get(key);
  if (!made) {
    made = _worldGun(weaponId, skinId, plain ? null : wrap); if (!made) return null;
    if (!plain) return made;
    WORLD_GUNS.set(key, made);
  }
  const gun = made.clone();                   // the shapes are everybody's; the materials are this body's own
  gun.userData.hoseEnd = made.userData.hoseEnd;
  gun.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.userData.sharedGeo = true; } });
  return gun;
}
// What the bots carry, and its picture for the kill feed, one after the other before the round: made in the fight, each stopped the picture for a moment.
function makeBotGuns(more = []) {
  const ids = [...new Set([...more, ...gameBots.flatMap(b => [b.weaponId, b.primaryId, b.secondaryId, b.meleeId])])].filter(Boolean), jobs = [...ids.map(id => () => makeRealWorldGun(id)), ...ids.map(id => () => weaponIconURL(id))];
  const next = () => { const until = performance.now() + 5; while (jobs.length && performance.now() < until) try { jobs.shift()(); } catch (e) { console.warn('[gun]', e); } if (jobs.length) setTimeout(next, 30); };
  whenLooks('guns', next);
}
function _worldGun(weaponId, skinId, wrap) {
  const src = modelSeen(weaponId, skinId); if (!src) return null;
  const WORLD = new THREE.Matrix4().makeScale(WORLD_GUN_SCALE, WORLD_GUN_SCALE, WORLD_GUN_SCALE);
  // The viewmodel origin is usually in the receiver, not in the firing palm.
  // Use the authored hand's rest anchor, never its animated reload position. (It is in the model's own space, which at rest is the held equipment's.)
  const gripPoint = src._hands?.rearHome ? src._hands.rearHome.clone().multiplyScalar(WORLD_GUN_SCALE) : null;
  const root = new THREE.Group(), mine = ownPaint(src);
  restingParts(src, (o, at) => {
    const m = new THREE.Mesh(o.geometry, mine(o));
    m.matrix.copy(WORLD).multiply(at);   // world size is baked into each part, not left on the root:
    m.matrix.decompose(m.position, m.quaternion, m.scale);          // (holdWeapon measures the parts, and must see the real length)
    if (gripPoint) m.position.sub(gripPoint);
    root.add(m);
  });
  if (!root.children.length) return null;
  if (wrap) { try { applyWeaponSkin(root, wrap); } catch (e) { console.warn('[wrap] remote gun', e); } }
  const gun = PVP_DRAW.joinParts(root);
  gun.userData.gripCentered = !!gripPoint; gun.userData.pair = !!src.userData.pair;
  if (src.userData.hoseEnd) { const h = new THREE.Vector3(...src.userData.hoseEnd).multiplyScalar(WORLD_GUN_SCALE); if (gripPoint) h.sub(gripPoint); gun.userData.hoseEnd = h; }
  return gun;
}
// From across the map a gun is one block of colours: one draw, where the real one takes six. Everybody with the same gun shares the block.
const FAR_GUNS = new Map(), FAR_GUN_FROM = 26;
let _farGunLook, _farDot;
function _plainColour(m) {                      // what a material looks like from far off: its colour, by its picture's, and darker the more it is a mirror
  const own = m.color || m.uniforms?.color?.value, c = (own ? own.clone() : new THREE.Color(1, 1, 1)).multiplyScalar(m.userData?.far ?? 1 - .72 * (m.metalness || 0));
  if (m.map?.image) try {
    if (!_farDot) { const dot = document.createElement('canvas'); dot.width = dot.height = 8; _farDot = dot.getContext('2d', { willReadFrequently: true }); }
    _farDot.clearRect(0, 0, 8, 8); _farDot.drawImage(m.map.image, 0, 0, 8, 8); const d = _farDot.getImageData(0, 0, 8, 8).data, sum = [0, 0, 0]; d.forEach((v, i) => { if (i % 4 < 3) sum[i % 4] += v / 64 / 255; });
    c.multiply(_plainColour.c.setRGB(...sum, THREE.SRGBColorSpace));
  } catch (e) {}
  return c;
}
_plainColour.c = new THREE.Color();
function _farGun(gun) {
  const position = [], normal = [], color = [], indices = [], p = new THREE.Vector3(), turn = new THREE.Matrix3();
  for (const part of gun.children) {
    const { position: at, normal: way } = part.geometry.attributes, mats = [].concat(part.material), first = position.length / 3; if (!at || !way || mats[0].transparent) continue;
    part.updateMatrix(); turn.getNormalMatrix(part.matrix); const own = part.geometry.attributes.color, c = _plainColour(mats[0]);
    for (let i = 0; i < at.count; i++) {
      position.push(...p.fromBufferAttribute(at, i).applyMatrix4(part.matrix).toArray()); normal.push(...p.fromBufferAttribute(way, i).applyMatrix3(turn).normalize().toArray());
      const tint = mats[0].vertexColors && own; color.push(c.r * (tint ? own.getX(i) : 1), c.g * (tint ? own.getY(i) : 1), c.b * (tint ? own.getZ(i) : 1));
    }
    const ix = part.geometry.index; for (let i = 0, n = ix ? ix.count : at.count; i < n; i++) indices.push(first + (ix ? ix.getX(i) : i));
  }
  const geo = new THREE.BufferGeometry(); for (const [name, list] of Object.entries({ position, normal, color })) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  return geo.setIndex(indices);
}
function gunFromAfar(mesh, far) {
  const gun = mesh._gun; if (!gun || !!gun._isFar === far) return; gun._isFar = far;
  if (!gun._far) {
    const key = [mesh._gunId, mesh._gunSkin, mesh._gunWrap].join('|'); if (!FAR_GUNS.has(key)) FAR_GUNS.set(key, _farGun(gun));
    gun._near = gun.children.filter(o => o.visible); gun._far = new THREE.Mesh(FAR_GUNS.get(key), _farGunLook ||= new THREE.MeshLambertMaterial({ vertexColors: true })); gun._far.userData.sharedGeo = gun._far.userData.sharedLook = true; gun.add(gun._far);
  }
  gun._far.visible = far; for (const o of gun._near) o.visible = !far;
}
// The viewmodel wears MY wrap: applyWeaponSkin swaps each part's material for a painted clone and keeps original -> clone in _skinClones. A copy for somebody
// else goes back to the original (in a clone of its own), and their wrap goes on top.
function ownPaint(src) {
  const undressed = new Map();
  if (src._skinClones) for (const [orig, c] of src._skinClones) if (orig !== c) undressed.set(c, orig);
  const plain = m => { const painted = src._glassWrapOriginals?.get(m) || m; const own = undressed.get(painted) || painted; return (own._seen || own).clone(); };      // (_seen: paint that looks different in somebody else's hands, looks-skins.js)
  return o => Array.isArray(o.material) ? o.material.map(plain) : plain(o.material);
}

function _uiStopKeys(el) { for (const ev of ['keydown', 'keyup', 'mousedown', 'mouseup', 'click', 'wheel', 'contextmenu']) el.addEventListener(ev, e => e.stopPropagation()); }
socket.on('wrapQueueDirty', () => {
  if (!currentUser || !currentUser.isAdmin) return;
  const panel = document.getElementById('wrapq-panel');
  if (panel && panel.style.display === 'block') socket.emit('adminWrapQueue');
  else contractToast('NEW IN THE QUEUE', 'A wrap or weapon idea is waiting (F2 → WRAP QUEUE)', '#ff99dd');
});

// What the cast wears (cast-art.js). Nobody can pick these: they are the characters' own.
const CHARACTER_SKIN_IDS = Object.keys(PVP_CAST).filter(id => id !== 'jugger' && !ZOMBIE_SKIN_IDS.includes(id));
function resolveSkinId(s) {
  return (SKIN_IDS.includes(s) || CHARACTER_SKIN_IDS.includes(s)) ? s : 'default';
}
// Another player's own painted skin, if they sent one and you have not switched them off in the settings.
function _remoteCustomSkin(p, skin) {
  if (!p || !p.skinData || !/^px_/.test(String(skin || ''))) return null;
  if (GAMEPLAY_SETTINGS.customSkins === false) return 'default';
  return _pxRegisterRemote(p.skinData) || 'default';
}

// ── 💇 Hair ─────────────────────────────────────────────────────────────────
// The styles of YOUR LOOK, for The Blank and for skins people painted themselves (the drawn characters have their own). Laid out round a head half a
// metre wide whose middle is at 1.85; it is poured into the body's own shape (people.js), so hair is not another draw.
function addHair(host, style, color) {
  if (style.startsWith('pixel_')) return _addPixelHair(host, style, color);
  if (style === 'spiky') return _addSpikyHair(host, color);
  const mat = new THREE.MeshLambertMaterial({ color });
  const put = (geo, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, 1.85 + y, z); m.userData.sharedGeo = !!geo.userData.kept; host.add(m); };
  // Every cut starts from a slab over the scalp, plus a thin shell down the
  // sides and back. Without the shell it reads as a hat balanced on a bald head
  // rather than hair on a head — the scalp slab alone leaves bare skin in the
  // whole silhouette below it.
  const capH = style === 'buzz' ? 0.07 : 0.11;
  put(characterShapeGeo(0.53, capH, 0.53,.03), 0, 0.17 + capH / 2, 0);
  // The back comes down further than the sides: sideburns should stop about
  // ear height, but anything short of the jaw at the BACK leaves a bare patch of
  // scalp that is the whole silhouette when a character is running away from you.
  const backH = style === 'buzz' ? 0.34 : 0.42;       // head box runs -0.25 → +0.25
  const sideH = style === 'buzz' ? 0.15 : 0.24;
  put(characterShapeGeo(0.53, backH, 0.045,.018), 0, 0.18 - backH / 2, -0.247);         // back
  [-0.247, 0.247].forEach(x =>
    put(characterShapeGeo(0.045, sideH, 0.50,.018), x, 0.18 - sideH / 2, 0));           // sideburns
  switch (style) {
    case 'buzz':                                            // that IS the whole cut
      break;
    case 'crop':                                            // short, with a fringe
      put(new THREE.BoxGeometry(0.50, 0.07, 0.10), 0, 0.19, 0.23);
      break;
    case 'messy':
      [[-0.14, 0.05, -0.09], [0.15, 0.07, -0.13], [0.02, 0.09, 0.02],
       [-0.10, 0.06, 0.15], [0.13, 0.05, 0.14]]
        .forEach(([x, y, z]) => put(new THREE.BoxGeometry(0.13, 0.13, 0.13), x, 0.24 + y, z));
      break;
    case 'swoop':                                           // side part over the brow
      put(new THREE.BoxGeometry(0.34, 0.10, 0.14), -0.08, 0.26, 0.20);
      put(new THREE.BoxGeometry(0.14, 0.13, 0.12), 0.19, 0.28, 0.13);
      break;
    case 'curls':
      [[-0.17, 0.02, -0.06], [-0.05, 0.05, 0.10], [0.09, 0.04, -0.11],
       [0.17, 0.01, 0.07], [0.00, 0.06, -0.17]]
        .forEach(([x, y, z]) => put(new THREE.SphereGeometry(0.11, 7, 5), x, 0.25 + y, z));
      break;
    case 'tail':                                            // gathered at the back
      // Stands well CLEAR of the shell rather than hanging below it. Flush
      // against same-coloured hair it is invisible from behind (same normal,
      // same light); hanging past the head it shows through the neck gap from
      // the front instead. Proud of the back, stopping at the jaw, does both.
      put(new THREE.BoxGeometry(0.19, 0.09, 0.10), 0, 0.14, -0.29);   // the tie
      put(new THREE.BoxGeometry(0.16, 0.34, 0.16), 0, -0.09, -0.36);
      break;
  }
}

// Connected swept tufts on a fitted scalp.
function _addPixelHair(host,style,color){
  const parts=[[.52,.12,.52,0,2.10,0],[.52,.28,.045,0,1.98,-.245]];
  for(const x of [-.242,.242])parts.push([.045,.17,.45,x,2.005,0]);
  if(style==='pixel_spikes')for(const [x,z,h] of [[-.16,-.13,.18],[0,-.14,.28],[.16,-.13,.22],[-.16,.1,.22],[0,.08,.32],[.16,.1,.26]]){
    for(let k=0;k<3;k++)parts.push([.14-k*.035,h/3,.14-k*.035,x+k*.012,2.13+(k+.5)*h/3,z-k*.012]);
  }
  if(style==='pixel_curtains')for(const s of [-1,1]){
    parts.push([.20,.10,.30,s*.14,2.18,.09],[.14,.17,.12,s*.17,2.075,.22],[.08,.25,.13,s*.22,1.99,.18]);
  }
  if(style==='pixel_afro')for(let y=0;y<3;y++)for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
    if(x*x+z*z>(y===2?4:7))continue;
    parts.push([.115,.11,.115,x*.105,2.15+y*.10,z*.105]);
  }
  if(style==='pixel_mohawk')for(let z=-2;z<=2;z++){
    parts.push([.13,.20-Math.abs(z)*.02,.115,0,2.22,z*.10],[.075,.07,.10,0,2.34-Math.abs(z)*.01,z*.10]);
  }
  if(style==='pixel_sidepart')for(let x=-2;x<=2;x++)parts.push([.11,.10+(2-x)*.025,.43,x*.10,2.18+(2-x)*.0125,.015]);
  _lkFlat(host,parts,new THREE.MeshLambertMaterial({color}));
}
function _addSpikyHair(host, color) {
  const mat = new THREE.MeshLambertMaterial({ color }), highlight = new THREE.MeshLambertMaterial({ color: _mixColor(color, 0xa18c6b, .16) });
  const base = new THREE.Mesh(characterShapeGeo(.52,.16,.51,.05),mat);
  base.position.set(0,2.065,-.012);host.add(base);
  for(const sx of [-1,1]){
    const side=new THREE.Mesh(characterShapeGeo(.055,.21,.37,.02),mat);
    side.position.set(sx*.233,1.985,-.04);host.add(side);
  }
  const spikes=[[-.17,-.13,.21],[0,-.16,.28],[.17,-.13,.24],[-.16,.04,.25],[.015,.01,.32],[.17,.05,.27],[-.13,.19,.20],[.04,.18,.25],[.18,.17,.19]];
  spikes.forEach(([x,z,h],i) => {
    const geo=new THREE.ConeGeometry(.10,h,5),pos=geo.attributes.position;
    for(let j=0;j<pos.count;j++)pos.setX(j,pos.getX(j)+Math.max(0,pos.getY(j)/h+.5)*.045);
    geo.computeVertexNormals();
    const s=new THREE.Mesh(geo,i%3===1?highlight:mat);
    s.position.set(x,2.105+h/2,z-.025);s.rotation.x=-.18-z*.5;s.rotation.z=-x*.7;
    host.add(s);
  });
}

// Gold crown overlay — toggled for admin / match leader. Idempotent.
let _crownParts = null;
function setMeshCrown(group, on) {
  if (!group || !on === !group._crown) return;
  if (!on) { group._crown.removeFromParent(); group._crown = null; return; }
  if (!_crownParts) {
    const part = (geometry, x, y, z) => ({ geometry, matrix: new THREE.Matrix4().makeTranslation(x, y, z) });
    _crownParts = [PVP_DRAW.join([part(new THREE.CylinderGeometry(0.20, 0.20, 0.10, 10), 0, 0, 0), ...Array.from({ length: 5 }, (_, i) => part(new THREE.ConeGeometry(0.05, 0.16, 6), Math.cos(i / 5 * Math.PI * 2) * 0.18, 0.12, Math.sin(i / 5 * Math.PI * 2) * 0.18))]),
      new THREE.MeshLambertMaterial({ color: 0xffd227, emissive: 0x6b4e00, emissiveIntensity: 0.5 })];
  }
  const crown = group._crown = new THREE.Mesh(..._crownParts); crown.position.set(0, 2.17 + group._hat, 0); crown.userData.sharedGeo = crown.userData.sharedLook = crown.userData.noSmooth = true;
  group._gearHead.add(crown);
}

// ── Whose side somebody is on ───────────────────────────────────────────────
// A thin line round the body, blue for your side and red for the other, and a small blue arrow over a teammate's head (that one shows through walls).
let _arrowParts = null;
function setMeshTeamArrow(group, on) {
  if (!group || !on === !group._teamArrow) return;
  if (!on) { group._teamArrow.removeFromParent(); group._teamArrow = null; return; }
  if (!_arrowParts) {
    const cone = new THREE.ConeGeometry(0.16, 0.34, 3), stem = new THREE.CylinderGeometry(0.045, 0.045, 0.18, 8);
    _arrowParts = [PVP_DRAW.join([{ geometry: cone, matrix: new THREE.Matrix4().makeRotationZ(Math.PI).setPosition(0, -0.06, 0) }, { geometry: stem, matrix: new THREE.Matrix4().makeTranslation(0, 0.14, 0) }]),
      new THREE.MeshBasicMaterial({ color: 0x4da3ff, transparent: true, opacity: 0.95, depthTest: false })];
  }
  const arrow = group._teamArrow = new THREE.Mesh(..._arrowParts); arrow.scale.setScalar(0.6); arrow.renderOrder = 2000; arrow.userData.sharedGeo = arrow.userData.sharedLook = arrow.userData.noSmooth = true;
  arrow.position.set(0, group._body.geometry.boundingBox.max.y + 0.3, 0);          // clear of the tallest hat
  group.add(arrow);
}
function shouldShowTeamArrow(id, p = players[id]) {
  if (!p || id === myId || p.dead || p.isDummy || inLobby) return false;
  return p.team === 'ally';               // (everybody in `players` is seen from my side already: fromWire)
}
// 'ally', 'enemy' or null: the dead who walk, the bosses and the little people of the battle simulator look like nobody else already.
function sideLine(id, p = players[id]) {
  if (!p || id === myId || p.dead || p.isDummy || inLobby || ZOMBIE_SKIN_IDS.includes(p.skin) || id === match?.boss?.bot?.id || match?.arcade === 'dice' || window.PVP_BATTLE_SIM?.active) return null;
  return p.team === 'ally' ? 'ally' : 'enemy';
}
function updateTeamArrows() {
  PVP_PEOPLE.measure(innerHeight);
  const { x, y, z } = camera.position;
  for (const id in remoteMeshes) {
    const mesh = remoteMeshes[id], p = players[id], at = mesh.position, inMyFace = Math.hypot(at.x - x, at.z - z) < 0.6 && Math.abs(y - at.y - 1) < 1.6;      // (from inside it, the line would paint the whole screen)
    const side = sideLine(id, p), away = (side === 'ally' || KILLER_VIEW.active) && mesh.visible && Math.hypot(at.x - x, at.z - z) < 0.9 && Math.abs(y - at.y - 1) < 1.6;      // a teammate walking through you does not cover what you look at, nor anybody what the one who got you sees
    if (away !== !!mesh._away) { mesh._away = away && mesh.children.filter(c => c.visible); (away ? mesh._away : mesh._drawn).forEach(c => { c.visible = !away; }); mesh._drawn = mesh._away; }
    setMeshTeamArrow(mesh, shouldShowTeamArrow(id, p)); PVP_PEOPLE.outline(mesh, inMyFace || away ? null : side);
  }
}

// A person: ten joints that bend, one shape on them (people.js), and a few empty places where a gun, a crown or an emote takes hold.
function makePlayerMesh(name, isBot = false, team = 'enemy', skinId = 'default', opts = {}) {
  const group = new THREE.Group(), B = BODY;
  // The default skin is The Blank, which carries the team's colour: allies blue, everyone else red (from the viewer's side).
  const art = (skinId !== 'default' && PIXEL_SKINS[skinId]) || PIXEL_SKINS[team === 'ally' ? 'blank_blue' : 'blank_red'], Q = art.sheetDimensions || BLANK;
  const put = (node, parent, x, y) => { node.position.set(x, y, 0); parent.add(node); return node; };
  const bone = (parent, x, y) => put(new THREE.Bone(), parent, x, y), spot = (parent, x, y) => put(new THREE.Object3D(), parent, x, y);
  const head = bone(group, 0, B.headY), neck = spot(group, 0, B.neckY), torso = bone(group, 0, B.torsoY), pelvis = spot(group, 0, B.pelvisY);
  // The box arm ends in its own cuff: the hand is a place a little above that end.
  const arm = side => { const top = bone(group, side * B.shoulderHalf, B.shoulder), elbow = bone(top, 0, -B.upperArm), wrist = spot(elbow, 0, -B.foreArm); return { top, elbow, wrist, hand: spot(wrist, 0, Q.torsoTop - Q.ah - B.wrist + 0.022) }; };
  const leg = side => { const top = bone(group, side * B.hipHalf, B.hip), knee = bone(top, 0, -B.thigh); return { top, knee, ankle: spot(knee, 0, -B.shin) }; };
  const aL = arm(-1), aR = arm(1), lL = leg(-1), lR = leg(1);
  const gripR = spot(aR.wrist, 0, aR.hand.position.y); gripR.rotation.set(...HOLDS.long.ready.grip);      // where a weapon is held (people-moves.js turns it)
  // Hair and the crown are laid out round a head half a metre wide at 1.85; this puts them on this one, and they turn with it.
  const onHead = node => { node.scale.setScalar(B.fitScale); node.position.y = Q.headCenter - 1.85 * B.fitScale; return node; };
  const hair = art.sheetDimensions ? null : cleanHairChoice(opts.hair), wig = hair && hair.style !== 'none' ? onHead(new THREE.Group()) : null;
  if (wig) addHair(wig, hair.style, parseInt(hair.color, 16));
  const body = PVP_PEOPLE.body(group, art, Q, [head, torso, aL.top, aL.elbow, aR.top, aR.elbow, lL.top, lL.knee, lR.top, lR.knee], wig ? [wig] : []);
  if (wig) wig.traverse(o => { if (o.isMesh) { o.material.dispose(); if (!o.userData.sharedGeo) o.geometry.dispose(); } });
  group._gearHead = onHead(new THREE.Object3D()); group._gearHead.position.y -= B.headY; head.add(group._gearHead);
  const hats = (art.worn || []).filter(([where, , , , wide, , deep]) => where === 'h' && Math.min(wide, deep) >= 5).map(([, , y, , , high]) => y + high / 2 - 8);
  group._hat = Math.max(0, ...hats) * Q.head / 16 / B.fitScale;                // how far a hat stands above the head: a crown sits on top of it
  if (opts.crown) setMeshCrown(group, true);

  group._rig = {
    body, head, torso, neck, pelvis, gripR,
    legL: lL.top, legR: lR.top, kneeL: lL.knee, kneeR: lR.knee, footL: lL.ankle, footR: lR.ankle,
    armL: aL.top, armR: aR.top, elbowL: aL.elbow, elbowR: aR.elbow, wristL: aL.wrist, wristR: aR.wrist, handL: aL.hand, handR: aR.hand,
    legHalf: Q.ld / 2,                                         // (half the depth of a box leg: its corner reaches the floor before a boot would)
    // for emotes and the slide: elbow to the end of the arm, half the chest's and head's depth, where the head turns from, where the chest ends
    foreReach: B.elbow - (Q.torsoTop - Q.ah), halfDepth: Q.td / 2, headHalf: Q.head / 2, headPivot: Q.torsoTop, headUp: Q.headCenter - B.headY, chestTop: Q.torsoTop - B.torsoY,
    handColor: art.hand,
    ...BODY_AT_REST, phase: 0, breathe: Math.random() * Math.PI * 2, tacticalAdvance: !!isBot, zombie: ZOMBIE_SKIN_IDS.includes(skinId),
    // Nobody walks in step with anybody: everyone has their own beat, stride, swing (the right side a little different) and lean, dealt once.
    gaitOffset: Math.random() * Math.PI * 2, gaitStride: 0.92 + Math.random() * 0.22, gaitAmp: 0.88 + Math.random() * 0.26, gaitAsym: 0.94 + Math.random() * 0.12, gaitLean: 0.85 + Math.random() * 0.30,
  };
  group._skinId = skinId;
  group._tagKind = (!isBot && opts.tag) || null;
  return group;
}

