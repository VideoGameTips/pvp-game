// 🔷 THE NEXUS: the home lobby, built from Andy's "Lobby Floor Plan" sheet. 120 x 80 studs (60 x 40 m), three floors:
//   B1 Training Complex (y 0)   1F Central Hub (y 8, you arrive here)   2F Sky Deck (y 16, open to 1F through the atrium)
// Ramps up both side walls (the south flight B1 -> 1F, the north flight 1F -> 2F) and two elevators. Every station opens something the game
// really has. The map keeps the id 'lobby13', so everything the old lobby did (the shared hub room, visitors, duel pads, bins) still
// works. Sheet x -> game x, down the sheet -> +z. The sheet's 20-stud floors are 16 studs (8 m) here, so the ramps are walkable.
(() => {
  'use strict';
  if (typeof MAP_GROUPS === 'undefined' || !MAP_GROUPS.lobby13) return;
  const ID = 'lobby13', G = MAP_GROUPS[ID], H = 8, FLOORS = [0, H, 2 * H], NAMES = ['B1 · TRAINING COMPLEX', '1F · CENTRAL HUB', '2F · SKY DECK'];
  const ACCENT = ['#2ee08a', '#3aa8ff', '#b06aff'];
  const EDGE = [[-30, -8], [-26, -8], [-26, -14], [-20, -14], [-20, -18], [-12, -18], [-12, -20], [12, -20], [12, -18], [20, -18], [20, -14], [26, -14], [26, -8], [30, -8],
    [30, 8], [26, 8], [26, 14], [20, 14], [20, 18], [12, 18], [12, 20], [-12, 20], [-12, 18], [-20, 18], [-20, 14], [-26, 14], [-26, 8], [-30, 8]];
  const inside = (x, z) => { let on = false; for (let i = 0, j = EDGE.length - 1; i < EDGE.length; j = i++) { const [ax, az] = EDGE[i], [bx, bz] = EDGE[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) on = !on; } return on; };
  const STAIR = { in: 22.3, out: 25.9, x: 24.1, width: 3.5 };
  const stairHole = (floor, x, z, r = 0) => Math.abs(x) > STAIR.in - r && Math.abs(x) < STAIR.out + r && (floor === 1 ? z > 2 - r && z < 12 + r : z > -12 - r && z < -2 + r);
  const ATRIUM = 9;

  setMapBounds(ID, 62, 42);
  G._skyColor = 0x16213c; G.userData.lobbyFootprint = EDGE;

  // ── surfaces ──
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const tiles = (base, line, bold) => { const t = canvas(256, 256, g => {
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect((i * 83) % 256, (i * 151 + (i >> 5)) % 256, 2, 2); }
    g.strokeStyle = line; g.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    g.strokeStyle = bold; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256);
  }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.mapSurface = true; return t; };
  const lambert = (map, color = 0xffffff) => new THREE.MeshLambertMaterial({ map, color });
  const M = {
    floor: [lambert(tiles('#5c6a68', '#475351', '#37413f')), lambert(tiles('#8d96a8', '#737c8e', '#5c6577')), lambert(tiles('#807a96', '#676180', '#514b68'))],
    wall: lambert(tiles('#b9c0cf', '#a5acbc', '#858da0')), stair: lambert(tiles('#aab2c2', '#7d8598', '#656d80')),
  };
  const worldUV = mesh => {                                          // one tile of texture every 4 m, whatever the size of the box
    const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, o = mesh.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + o.x, y = p.getY(i) + o.y, z = p.getZ(i) + o.z;
      if (Math.abs(n.getY(i)) > .5) uv.setXY(i, x / 4, z / 4); else if (Math.abs(n.getX(i)) > .5) uv.setXY(i, z / 4, y / 4); else uv.setXY(i, x / 4, y / 4); }
  };
  // a box you can bump into, sized by its corners
  const solid = (x0, y0, z0, x1, y1, z1, look = 0xffffff) => {
    const mesh = addMapBox(ID, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, typeof look === 'number' ? look : 0xffffff);
    if (typeof look !== 'number') { mesh.material.dispose(); mesh.material = look; worldUV(mesh); }
    mesh.receiveShadow = true; return mesh;
  };
  const wallOnly = (x0, y0, z0, x1, y1, z1) => MAP_COLLIDERS[ID].push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
  // looks only
  const paint = {};
  const flat = color => paint[color] || (paint[color] = new THREE.MeshLambertMaterial({ color }));
  const glowing = {};
  const bright = color => glowing[color] || (glowing[color] = new THREE.MeshBasicMaterial({ color }));
  const deco = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; if (!mat.transparent) m.userData.mapStatic = true; G.add(m); return m; };   // (static ones are baked into a few draw calls)
  const trim = (x, y, z, w, h, d, color, lit) => deco(new THREE.BoxGeometry(w, h, d), lit ? bright(color) : flat(color), x, y, z);
  const panel = (w, h, x, y, z, yaw, draw, px = 128) => {            // a flat sign facing `yaw`
    const m = deco(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: canvas(Math.round(w * px), Math.round(h * px), draw), transparent: true }), x, y, z);
    m.rotation.y = yaw; m.userData.mapGlow = true; return m;
  };
  const board = (title, sub, icon, color) => (g, w, h) => {
    g.fillStyle = 'rgba(10,16,34,.94)'; g.fillRect(0, 0, w, h); g.strokeStyle = color; g.lineWidth = h * .05; g.strokeRect(h * .03, h * .03, w - h * .06, h - h * .06);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.font = `${h * .3}px Arial`; if (icon) g.fillText(icon, w / 2, h * .25);
    g.fillStyle = '#ffffff'; g.font = `900 ${h * (icon ? .23 : .36)}px "Arial Black", Arial`; g.fillText(title, w / 2, h * (icon ? .57 : sub ? .42 : .52), w * .9);
    if (sub) { g.fillStyle = '#b8c6e6'; g.font = `${h * .12}px Arial`; g.fillText(sub, w / 2, h * (icon ? .82 : .74), w * .9); }
  };
  const label = (text, color, x, y, z, size = 2.6) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvas(384, 96, g => { g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 12; g.fillStyle = color; g.fillText(text, 192, 50, 370); }), transparent: true }));
    sprite.scale.set(size, size / 4, 1); sprite.position.set(x, y, z); G.add(sprite); return sprite;
  };

  // ── the floors ──
  const shape = new THREE.Shape(); EDGE.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z))); shape.closePath();
  const groundGeo = new THREE.ShapeGeometry(shape); groundGeo.rotateX(-Math.PI / 2);
  { const p = groundGeo.attributes.position, uv = groundGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); }
  deco(groundGeo, M.floor[0], 0, 0, 0);
  // the two upper floors: 1 m rows, joined into as few boxes as will do, leaving the stair wells (and on 2F the atrium) open
  for (const floor of [1, 2]) {
    const y = FLOORS[floor], open = new Map(), done = [];
    for (let z = -20; z <= 20; z++) {
      const runs = [];
      if (z < 20) for (let x = -30; x < 30;) {
        const filled = u => { const cx = u + .5, cz = z + .5; return inside(cx, cz) && !stairHole(floor, cx, cz) && !(floor === 2 && Math.hypot(cx, cz) < ATRIUM); };
        if (!filled(x)) { x++; continue; }
        const from = x; while (x < 30 && filled(x)) x++; runs.push(from + ':' + x);
      }
      for (const [key, from] of open) if (!runs.includes(key)) { done.push([key, from, z]); open.delete(key); }
      for (const key of runs) if (!open.has(key)) open.set(key, z);
    }
    for (const [key, z0, z1] of done) { const [x0, x1] = key.split(':').map(Number); solid(x0, y - .4, z0, x1, y, z1, M.floor[floor]); }
  }

  // ── the outer wall, with a band of each floor's colour and light strips under the floors above ──
  EDGE.forEach(([ax, az], i) => {
    const [bx, bz] = EDGE[(i + 1) % EDGE.length], alongX = az === bz, mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.abs(bx - ax) + Math.abs(bz - az);
    const nx = alongX ? 0 : -Math.sign(mx), nz = alongX ? -Math.sign(mz) : 0, T = .4;
    solid(alongX ? mx - len / 2 - T : mx - T, 0, alongX ? mz - T : mz - len / 2 - T, alongX ? mx + len / 2 + T : mx + T, 2 * H + 1.6, alongX ? mz + T : mz + len / 2 + T, M.wall);
    const strip = (y, h, color, lit, off = .45) => trim(mx + nx * off, y, mz + nz * off, alongX ? len - .2 : .12, h, alongX ? .12 : len - .2, color, lit);
    FLOORS.forEach((y, f) => { strip(y + .25, .5, 0x2a3350); strip(y + 3.6, .14, parseInt(ACCENT[f].slice(1), 16), true); });
    strip(2 * H + 1.72, .24, 0x232b45, false, 0);
    // unseen, the wall goes on up: a jump here reaches about 3 m (more from the parkour pads or with a double jump), enough to hop outside
    wallOnly(alongX ? mx - len / 2 - T : mx - T, 2 * H + 1.6, alongX ? mz - T : mz - len / 2 - T, alongX ? mx + len / 2 + T : mx + T, 40, alongX ? mz + T : mz + len / 2 + T);
  });
  for (const y of [H - .47, 2 * H - .47]) for (const x of [-19, -12, 12, 19]) for (const z of [-11, 0, 11]) trim(x, y, z, .4, .08, 5, y < H ? 0xbfffe0 : 0xcfe6ff, true);

  // ── ramps up both side walls, with rails round their wells ──
  const rail = (x0, z0, x1, z1, y, color = 0xffd23a) => { solid(x0, y, z0, x1, y + 1.05, z1, 0x39435f); trim((x0 + x1) / 2, y + 1.1, (z0 + z1) / 2, x1 - x0 + .06, .12, z1 - z0 + .06, color, true).userData.mapGlow = true; };
  for (const s of [-1, 1]) {
    for (const [z, y] of [[12, 0], [-2, H]]) {
      const first = G.children.length;
      _gbRampUp(ID, s * STAIR.x, z, 0, -1, STAIR.width, y, H, 10, 0xaab2c2);
      G.children[first].material = M.stair;
      for (let k = 1; k < 16; k++) trim(s * STAIR.x, y + k / 16 * H + .02, z - k / 16 * 10, STAIR.width - .3, .04, .12, parseInt(ACCENT[y ? 2 : 1].slice(1), 16), true);
    }
    const inner = s * (STAIR.in - .1);
    rail(inner - .12, 2, inner + .12, 12, H); rail(s > 0 ? inner : -26, 12, s > 0 ? 26 : inner, 12.25, H);
    rail(inner - .12, -12, inner + .12, -2, 2 * H); rail(s > 0 ? inner : -26, -2, s > 0 ? 26 : inner, -1.75, 2 * H);
  }
  // the rail round the atrium
  for (let i = 0; i < 40; i++) {
    const a = (i + .5) / 40 * Math.PI * 2, R = ATRIUM + .35, x = Math.cos(a) * R, z = Math.sin(a) * R, len = R * Math.PI * 2 / 40 + .08, turn = -a + Math.PI / 2;
    const m = addMapBox(ID, x, 2 * H + .5, z, len, 1, .24, 0x39435f, turn); m.receiveShadow = true;
    for (const band of [trim(x, 2 * H + 1.06, z, len, .14, .32, i % 10 < 2 ? 0xffffff : 0xffd23a, true), trim(Math.cos(a) * (ATRIUM + .05), 2 * H - .22, Math.sin(a) * (ATRIUM + .05), len, .34, .1, 0xffd23a, true)]) {
      band.rotation.y = turn; band.userData.mapGlow = true;          // (a halo on each of the 80 pieces drowned the whole ring in glare)
    }
  }

  // ── what a player can walk up to ──
  const services = [];
  const service = (floor, x, z, text, action, r = 2.6) => services.push({ id: 'nexus-' + services.length, floor, x, z, y: FLOORS[floor], r, label: text, action });
  const go = mode => { closeOtherDialogs(); teardownMatchWorld(); selectMode(mode); };
  const menu = (title, intro, choices) => {
    const host = lobbyPanel(title);
    if (intro) { const p = document.createElement('p'); p.textContent = intro; host.appendChild(p); }
    for (const [text, fn] of choices) lobbyPanelChoice(host, text, fn);
    return host;
  };
  const shut = () => { const p = document.getElementById('lobby-service-panel'); if (p) p.style.display = 'none'; };
  // a station: a coloured floor mat, a back screen with its name, and a counter. `x` chooses the side: the screen is away from the middle.
  const station = (floor, x, z, title, sub, icon, color, text, action) => {
    const y = FLOORS[floor], s = Math.sign(x), tint = parseInt(color.slice(1), 16);
    const mat = deco(new THREE.PlaneGeometry(6.4, 6), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: .2, depthWrite: false }), x, y + .025, z); mat.rotation.x = -Math.PI / 2; mat.userData.mapGlow = true;
    for (const e of [-1, 1]) { trim(x, y + .045, z + e * 2.96, 6.4, .04, .1, tint, true); trim(x + e * 3.16, y + .045, z, .1, .04, 6, tint, true); }
    solid(x + s * 2.5 - .2, y, z - 2.6, x + s * 2.5 + .2, y + 3.5, z + 2.6, 0x1b2440);
    trim(x + s * 2.5, y + 3.58, z, .5, .16, 5.4, tint, true);
    panel(4.8, 2.5, x + s * 2.27, y + 2.05, z, -s * Math.PI / 2, board(title, sub, icon, color));
    solid(x + s * .95 - .35, y, z - 1.5, x + s * .95 + .35, y + .95, z + 1.5, 0x2c365a);
    trim(x + s * .95, y + 1, z, .8, .08, 3.1, tint, true);
    for (const e of [-1, 1]) { solid(x + s * 1.9 - .45, y, z + e * 2.25 - .45, x + s * 1.9 + .45, y + .55, z + e * 2.25 + .45, 0x3a4260); trim(x + s * 1.9, y + .85, z + e * 2.25, .7, .6, .7, 0x3fa652); }
    service(floor, x - s * .7, z, text, action);
  };

  // 1F · the central hub
  station(1, -16, -10.5, 'ARMORY', 'weapons · skins · style', '🔫', '#3aa8ff', 'Open the armory', () => { openSkinsPanel(); releasePointer(); });
  station(1, 16, -10.5, 'MAP GALLERY', 'every map in play', '🗺️', '#3aa8ff', 'Browse the map gallery', () => mapGallery());
  station(1, -16.4, .4, 'SHOP', 'bundles · skins · donuts', '🛒', '#b06aff', 'Browse the shop', () => { noteLobbyStory('shop'); openShop(); releasePointer(); });
  station(1, 16.4, .4, 'MISSIONS', 'campaigns · bosses · arcade', '🎯', '#3aa8ff', 'Choose a mission', () => menu('Missions', 'Story and challenge modes.', [['Underworld Campaign', () => go('underworld')], ['Backrooms Expedition', () => go('backrooms')], ['Boss Fight', () => go('boss')], ['Last Stand', () => go('laststand')], ['D-Day', () => go('dday')], ['Arcade…', openLobbyArcade]]));
  station(1, -16.5, 11, 'LOADOUT', 'pick your kit', '▦', '#3aa8ff', 'Change your loadout', () => showLoadoutScreen('swap'));
  station(1, 16.5, 11, 'RANKINGS', 'wins · kills · streaks', '📊', '#ffc02a', 'See your record', () => { releasePointer(); window.PVP_PLAYER_RECORD?.open(); });
  // PLAY: an archway just inside the entrance
  for (const s of [-1, 1]) { solid(s * 3.4 - .35, H, 12.6, s * 3.4 + .35, H + 4.2, 13.4, 0x1c3a78); trim(s * 3.4, H + 4.32, 13, .9, .24, .9, 0x55c8ff, true); trim(s * 3.02, H + 2.1, 13, .08, 3.8, .3, 0x55c8ff, true); }
  solid(-3.75, H + 4.2, 12.65, 3.75, H + 4.7, 13.35, 0x1c3a78);
  for (const [yaw, off] of [[0, .37], [Math.PI, -.37]]) panel(5.6, 1.5, 0, H + 5.45, 13 + off * 0, yaw, board('▶  PLAY', '1v1 to 10v10 · ranked · private', '', '#55c8ff'));
  { const veil = deco(new THREE.PlaneGeometry(6, 3.9), new THREE.MeshBasicMaterial({ color: 0x55c8ff, transparent: true, opacity: .12, side: THREE.DoubleSide, depthWrite: false }), 0, H + 2.15, 13); veil.userData.mapGlow = true; }
  trim(0, H + .04, 13, 6.2, .05, 1.1, 0x2a86d8, true);
  service(1, 0, 13, 'PLAY: choose a mode', openModeMenu, 2.8);
  panel(8, 1.2, 0, H + 5.2, 19.52, Math.PI, board('MAIN ENTRANCE', '', '', '#55c8ff'), 96);
  // SHOOTING RANGE: its own green gate beside PLAY, so it is in sight as you arrive
  { const x = -5.4, z = 11.8, tint = 0x2ee08a;
    for (const s of [-1, 1]) { solid(x + s * 1.15 - .18, H, z - .25, x + s * 1.15 + .18, H + 3.4, z + .25, 0x14503a); trim(x + s * 1.15, H + 3.5, z, .5, .2, .66, tint, true); trim(x + s * .95, H + 1.7, z, .06, 3, .2, tint, true); }
    solid(x - 1.33, H + 3.4, z - .25, x + 1.33, H + 3.9, z + .25, 0x14503a);
    for (const [yaw, off] of [[0, .29], [Math.PI, -.29]]) panel(2.7, 1.35, x - .45, H + 4.65, z + off, yaw, board('SHOOTING RANGE', 'practise any gun', '🎯', '#2ee08a'));
    const veil = deco(new THREE.PlaneGeometry(1.94, 3.2), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false }), x, H + 1.75, z); veil.userData.mapGlow = true;
    trim(x, H + .04, z, 2.1, .05, 1, 0x1f9a62, true);
    service(1, x, z, 'Enter the shooting range', () => go('range'), 1.7);
  }
  // the fountain and the golden donut
  const round = (r0, r1, h, color, y, lit, seg = 40) => deco(new THREE.CylinderGeometry(r0, r1, h, seg), lit ? bright(color) : flat(color), 0, y, 0);
  round(5.9, 6.1, .6, 0x39435f, H + .3); round(5.5, 5.5, .08, 0x2fb8e8, H + .63, true); round(3.5, 3.7, .7, 0xc8d2e4, H + .98); round(3.15, 3.15, .08, 0x62dcff, H + 1.36, true); round(1.5, 1.8, 1, 0xc8d2e4, H + 1.9); round(1.2, 1.2, .08, 0xa8f0ff, H + 2.44, true); round(.45, .6, 1.7, 0x39435f, H + 3.3, false, 12);
  for (const [r, y] of [[6, .62], [3.6, 1.34]]) { const ring = deco(new THREE.TorusGeometry(r, .09, 8, 48), bright(0xffd23a), 0, H + y, 0); ring.rotation.x = Math.PI / 2; }
  for (const [hx, hz] of [[5.8, 2.4], [2.4, 5.8], [4.4, 4.4]]) wallOnly(-hx, H, -hz, hx, H + .65, hz);
  wallOnly(-2.6, H, -2.6, 2.6, H + 1.4, 2.6); wallOnly(-1.2, H, -1.2, 1.2, H + 4.2, 1.2);
  const gold = new THREE.MeshPhongMaterial({ color: 0xffc21e, emissive: 0x6a4a00, specular: 0xfff2b0, shininess: 70, flatShading: true });
  const spin = new THREE.Group(); spin.position.set(0, H + 5.4, 0); G.add(spin);
  const donut = new THREE.Mesh(new THREE.TorusGeometry(1.9, .72, 8, 20), gold); donut.rotation.x = -.55; spin.add(donut);
  donut.onBeforeRender = () => { const t = performance.now() / 1000; spin.rotation.y = t * .5; spin.position.y = H + 5.4 + Math.sin(t * 1.4) * .18; };
  panel(4.2, .9, 0, H + .95, 6.3, 0, board('THE NEXUS', '', '', '#ffd23a'), 160);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, x = Math.cos(a) * 6.9, z = Math.sin(a) * 6.9; solid(x - .5, H, z - .5, x + .5, H + .6, z + .5, 0x3a4260); trim(x, H + .9, z, .8, .6, .8, 0x3fa652); }
  { const ring = deco(new THREE.RingGeometry(10.3, 10.55, 64), bright(0xffd23a), 0, H + .02, 0); ring.rotation.x = -Math.PI / 2; ring.userData.mapGlow = true; }
  for (const s of [-1, 1]) {                                       // banners with the eagle
    panel(2.6, 6, s * 14.5, H + 4.4, -17.52, 0, (g, w, h) => {
      g.fillStyle = '#b3202c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * .86); g.lineTo(w / 2, h); g.lineTo(0, h * .86); g.fill();
      g.strokeStyle = '#ffc93a'; g.lineWidth = w * .05; g.stroke(); g.fillStyle = '#ffc93a';
      for (const d of [-1, 1]) for (let k = 0; k < 4; k++) g.fillRect(d > 0 ? w / 2 + w * .06 : w / 2 - w * .06 - w * (.34 - k * .06), h * (.3 + k * .05), w * (.34 - k * .06), h * .032);
      g.beginPath(); g.arc(w / 2, h * .28, w * .09, 0, 7); g.fill(); g.fillRect(w / 2 - w * .07, h * .32, w * .14, h * .2);
    }, 80);
    for (const z of [-5.6, 5.6]) { solid(s * 11.8 - .35, H, z - 1.4, s * 11.8 + .35, H + .5, z + 1.4, 0x8a5a30); trim(s * 11.8 + s * .35, H + .8, z, .12, .6, 2.8, 0x9a6a3a); }
  }
  // the duel pads, along the north wall
  LOBBY_DUEL_PADS.length = 0;
  for (const [modeId, perTeam, cx] of [['1v1', 1, -9.4], ['2v2', 2, 0], ['3v3', 3, 9.4]]) {
    const z = -14.2, blue = { x: cx - 2.1, z }, red = { x: cx + 2.1, z }, radius = 1.8, name = modeId.toUpperCase();
    for (const [pad, color, who] of [[blue, 0x3a8cff, 'BLUE'], [red, 0xff4a55, 'RED']]) {
      const disc = deco(new THREE.CircleGeometry(radius, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .32, depthWrite: false }), pad.x, H + .03, pad.z); disc.rotation.x = -Math.PI / 2; disc.userData.mapGlow = true;
      const ring = deco(new THREE.TorusGeometry(radius, .07, 8, 40), bright(color), pad.x, H + .07, pad.z); ring.rotation.x = Math.PI / 2;
      label(who, who === 'BLUE' ? '#9cc4ff' : '#ffa4aa', pad.x, H + 1.9, pad.z, 1.5);
    }
    label(name, '#ffffff', cx, H + 3.1, z, 3);
    LOBBY_DUEL_PADS.push({ modeId, label: name, perTeam, radius, blue, red });
  }
  // the big teams have their pads either side of the fountain: blue on the west, red on the east
  for (const [modeId, perTeam, z] of [['5v5', 5, 10], ['10v10', 10, -8.8]]) {
    const blue = { x: -9, z }, red = { x: 9, z }, radius = 2.7, name = modeId.toUpperCase();
    for (const [pad, color, who] of [[blue, 0x3a8cff, 'BLUE'], [red, 0xff4a55, 'RED']]) {
      const disc = deco(new THREE.CircleGeometry(radius, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .26, depthWrite: false }), pad.x, H + .03, pad.z); disc.rotation.x = -Math.PI / 2; disc.userData.mapGlow = true;
      const ring = deco(new THREE.TorusGeometry(radius, .08, 8, 48), bright(color), pad.x, H + .07, pad.z); ring.rotation.x = Math.PI / 2;
      label(name + ' · ' + who, who === 'BLUE' ? '#9cc4ff' : '#ffa4aa', pad.x, H + 2.4, pad.z, 2.8);
    }
    LOBBY_DUEL_PADS.push({ modeId, label: name, perTeam, radius, blue, red });
  }

  // 2F · the sky deck
  station(2, -15, -9, 'TROPHY ROOM', 'your best moments', '🏆', '#ffc02a', 'Visit the trophy room', () => { releasePointer(); window.PVP_PLAYER_RECORD?.open(); });
  station(2, 15, -9, 'SPECTATE LOUNGE', 'watch a battle', '▶', '#3aa8ff', 'Sit down in the spectate lounge', () => menu('Spectate Lounge', 'Watching other players live is not built yet. You can stage an AI battle and watch that.', [['Battle Simulator', () => go('battle_simulator')]]));
  station(2, -15, 9.5, 'ACHIEVEMENTS', 'progress and weapon records', '🎖️', '#b06aff', 'Check your achievements', () => { releasePointer(); window.PVP_PLAYER_RECORD?.open(); });
  station(2, 15, 9.5, 'SOCIAL LOUNGE', 'chat · emotes', '👥', '#b06aff', 'Hang out in the social lounge', () => menu('Social Lounge', '', [['Dance: Take the L', () => { shut(); startEmote('take_l'); }], ['Quick chat', () => { shut(); openVChat(); }]]));
  for (const x of [-5, 0, 5]) { solid(x - 1.6, 2 * H, 14.4, x + 1.6, 2 * H + .5, 15.1, 0x8a5a30); trim(x, 2 * H + .85, 15.15, 3.2, .55, .12, 0x9a6a3a); }
  // parkour along the north side: from the start pad to the finish, against the clock
  const COURSE = [[-11.5, -15.4, .35], [-8.6, -13.6, 1.05], [-5.7, -16, 1.75], [-2.8, -13.8, 2.45], [.1, -16.2, 3.1], [3, -13.8, 2.5], [5.9, -16, 3.2], [8.8, -13.7, 3.9], [11.7, -15.4, 3.9]];
  COURSE.forEach(([x, z, top], i) => {
    const end = i === 0 || i === COURSE.length - 1, color = i === 0 ? 0x3ae07a : end ? 0xffd23a : 0x8a4ae0, half = end ? 1.15 : .85;
    solid(x - half, 2 * H + top - .3, z - half, x + half, 2 * H + top, z + half, 0x3a2a66);
    trim(x, 2 * H + top + .015, z, half * 2 - .25, .03, half * 2 - .25, color, true);
    if (top > .5) trim(x, 2 * H + (top - .3) / 2, z, .22, top - .3, .22, 0x2a1f4a);
  });
  label('START', '#8affb8', COURSE[0][0], 2 * H + 2, COURSE[0][1], 2); label('FINISH', '#ffe27a', COURSE[8][0], 2 * H + 5.6, COURSE[8][1], 2);
  panel(7, 1.6, 0, 2 * H + 5.4, -19.52, 0, board('PARKOUR', 'step on START · reach FINISH · beat your time', '', '#c58aff'), 96);

  // B1 · the training complex
  const FIND = '#2ee08a';
  station(0, -16, -10.5, 'AIM RANGE', 'moving targets', '🎯', FIND, 'Start the aim trainer', () => go('aim_trainer'));
  station(0, -16.4, .4, 'DPS TEST', 'shoot the dummies', '📊', FIND, 'DPS test: shoot the two dummies', () => { damage.length = 0; });
  station(0, -16.5, 11, 'MOVEMENT COURSE', 'jumps and slides', '🏃', FIND, 'Run the movement course', () => go('obby'));
  station(0, 16, -10.5, 'UTILITY TEST', 'grenades · gadgets', '🧨', FIND, 'Test utility in the shooting range', () => go('range'));
  station(0, 16.4, .4, 'PARKOUR TRAINING', 'wave dash practice', '〰️', FIND, 'Start parkour training', () => go('wave_dash'));
  station(0, 16.5, 11, 'CUSTOM TESTING', 'build your own fight', '⚙️', FIND, 'Set up a custom test', () => go('battle_simulator'));
  for (const e of [-1, 1]) { trim(0, .04, e * 8.6, 18.4, .05, .18, 0xffd23a, true); trim(e * 9.2, .04, 0, .18, .05, 17.2, 0xffd23a, true); }
  for (const [x, z, w, d] of [[-5, -4.5, 3, 1], [5, 4.5, 3, 1], [-4, 5, 1, 2.6], [4, -5, 1, 2.6], [0, 0, 2, 2]]) { solid(x - w / 2, 0, z - d / 2, x + w / 2, 1.2, z + d / 2, 0x46506e); trim(x, 1.23, z, w - .1, .06, d - .1, 0xffd23a, true); }
  panel(7, 1.6, 0, 5.4, 0, 0, board('TRAINING ARENA', '', '', FIND), 96).material.side = THREE.DoubleSide;
  Object.assign(TRAINING_DUMMIES[0], { x: -12.4, z: -2 }); Object.assign(TRAINING_DUMMIES[1], { x: -12.4, z: 2 });
  const damage = [];                                              // [when, how much], for the DPS board
  const meter = panel(3.6, 1.5, -12.6, 4.3, 0, Math.PI / 2, () => {}, 128);
  let meterAt = 0;
  const drawMeter = now => {
    while (damage.length && now - damage[0][0] > 3000) damage.shift();
    const c = meter.material.map.image, g = c.getContext('2d'), sum = damage.reduce((n, d) => n + d[1], 0), last = damage.length ? damage[damage.length - 1][1] : 0;
    g.clearRect(0, 0, c.width, c.height); board('DPS  ' + Math.round(sum / 3), 'last hit ' + Math.round(last) + '  ·  last 3 s ' + Math.round(sum), '', FIND)(g, c.width, c.height);
    meter.material.map.needsUpdate = true;
  };
  drawMeter(0);
  const baseDummyHit = handleDummyHit;
  handleDummyHit = function (dummy, mesh, opts) {
    if (activeMapName === ID && mesh?.visible) { const d = opts.weaponId === 'flamethrower' ? 10 : opts.damage ?? getClientWeaponDamage(opts.weaponId); if (d > 0) damage.push([performance.now(), d]); }
    return baseDummyHit.apply(this, arguments);
  };

  // the elevators, on both side walls of every floor
  const ride = (floor, s) => { shut(); camera.position.set(s * 27.2, FLOORS[floor] + 1.65, 0); playerYVel = 0; requestPointerLockSafe(); showAnnouncement(NAMES[floor], '', ACCENT[floor], 1200); };
  for (const s of [-1, 1]) FLOORS.forEach((y, floor) => {
    for (const z of [-1.9, 1.9]) trim(s * 29.35, y + 1.75, z, .35, 3.5, .22, 0x55c8ff, true);
    trim(s * 29.35, y + 3.6, 0, .35, .22, 4, 0x55c8ff, true); trim(s * 28.1, y + .035, 0, 2.7, .05, 3.6, 0x1f5a9a, true);
    panel(3.4, 2.9, s * 29.5, y + 1.7, 0, -s * Math.PI / 2, board('ELEVATOR', NAMES[floor], '↕', '#55c8ff'), 80);
    service(floor, s * 27.8, 0, 'Take the elevator', () => menu('Elevator', 'You are on ' + NAMES[floor] + '.', [2, 1, 0].filter(f => f !== floor).map(f => [NAMES[f], () => ride(f, s)])), 2.2);
  });
  service(1, 8.4, 16.2, 'Talk to The Admin', () => openLobbyAdmin());

  // ── how the lobby behaves ──
  LOBBY_SERVICES.splice(0, LOBBY_SERVICES.length, ...services);
  lobbyNav = null;
  lobbyClear = function (x, z, r = .65) {                          // the visitors live on 1F
    return inside(x, z) && !stairHole(1, x, z, r) && !MAP_COLLIDERS[ID].some(b => b.min.y < H + 2.2 && b.max.y > H + .2 && b.min.x < x + r && b.max.x > x - r && b.min.z < z + r && b.max.z > z - r);
  };
  const course = { start: 0, best: 0 };
  try { course.best = +localStorage.getItem('pvp_nexus_parkour') || 0; } catch (e) {}
  const standingOn = i => { const [x, z, top] = COURSE[i], half = 1.15; return Math.abs(camera.position.x - x) < half && Math.abs(camera.position.z - z) < half && Math.abs(playerFeetY() - (2 * H + top)) < .25; };
  const runCourse = now => {
    if (standingOn(0)) course.start = now;                         // the clock starts as you leave the pad
    else if (course.start && standingOn(COURSE.length - 1)) {
      const time = (now - course.start) / 1000; course.start = 0;
      const record = !course.best || time < course.best; if (record) { course.best = time; try { localStorage.setItem('pvp_nexus_parkour', String(time)); } catch (e) {} }
      showAnnouncement('🏁 ' + time.toFixed(2) + ' s', record ? 'Your best time!' : 'Best ' + course.best.toFixed(2) + ' s', '#c58aff', 2600);
    } else if (course.start && playerFeetY() < 2 * H + .12 && now - course.start > 400) course.start = 0;   // fell off
  };
  updateLobbyServices = function () {
    if (!G._adminNPC) { const npc = makePlayerMesh('', false, 'ally', 'swat', { crown: true }); npc.position.set(8.4, H, 17.2); G.add(npc); G._adminNPC = npc; }
    const npc = G._adminNPC, away = Math.hypot(camera.position.x - 8.4, camera.position.z - 17.2);
    npc.rotation.y = away < 7 ? Math.atan2(camera.position.x - 8.4, camera.position.z - 17.2) : Math.PI;
    const feet = playerFeetY(), now = performance.now();
    if (feet < 2) noteLobbyStory('training');
    if (now - meterAt > 250 && feet < 4) { meterAt = now; drawMeter(now); }
    if (feet > 2 * H - 1) runCourse(now); else course.start = 0;
    lobbyServiceHere = nearTrashcan || anyDialogOpen() ? null
      : LOBBY_SERVICES.find(s => Math.abs(feet - s.y) < 1.6 && Math.hypot(camera.position.x - s.x, camera.position.z - s.z) < s.r) || null;
  };
  function mapGallery() {
    const host = lobbyPanel('Map Gallery');
    host.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;max-height:62vh;overflow:auto';
    const ids = [...new Set([...mapPoolForMode('3v3'), ...mapPoolForMode('5v5'), ...mapPoolForMode('10v10')])];
    for (const id of ids) {
      const card = document.createElement('figure'); card.style.cssText = 'margin:0';
      const img = document.createElement('img'); img.src = 'map-previews/' + id + '.jpg'; img.alt = ''; img.style.cssText = 'width:100%;border-radius:6px;display:block'; img.onerror = () => { img.style.visibility = 'hidden'; };
      const words = MAP_DESCS[id] || id.replace(/_/g, ' '), cut = words.indexOf(':');
      const name = document.createElement('b'); name.textContent = cut > 0 ? words.slice(0, cut) : words;
      const about = document.createElement('small'); about.style.display = 'block'; about.textContent = cut > 0 ? words.slice(cut + 1).trim() : '';
      card.append(img, name, about); host.appendChild(card);
    }
  }
  // the weapon bins stand by the loadout station
  [[-12.2, 15.2], [-10.2, 16.4]].forEach(([x, z], i) => Object.assign(TRASHCAN_POSITIONS[i], { x, z }));
  trashcanMeshes.forEach((m, i) => { const p = TRASHCAN_POSITIONS[Math.floor(i / (trashcanMeshes.length / TRASHCAN_POSITIONS.length))]; m.position.set(p.x, H + (m.geometry?.type === 'RingGeometry' ? .02 : 0), p.z); });

  G.userData.relight = () => { mapAmbient.intensity = .9; mapSkyFill.intensity = .85; mapSkyFill.color.setHex(0xdfeaff); mapSkyFill.groundColor.setHex(0x9aa0c0); sun.color.setHex(0xffffff); sun.intensity = .75; };
  _ap(ID, { fog: [90, 260], zen: 0x070b1c, fx: [], gusty: 0, snd: { hum: [70, 0.015] } });
  for (const c of MAP_COLLIDERS[ID]) if (c.max.y > 14) c.tall = true;            // (above 14 m a floor only counts if it says so)
  window.PVP_NEXUS = { floor: H, spawn: { x: 0, y: H + 1.65, z: 18.2 }, onBinFloor: () => Math.abs(playerFeetY() - H) < 2 };
})();
