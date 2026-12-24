// Maps from the map maker, inside the game. Reads the maps saved in this browser (see voxel-core.js), builds each one as a map the game can play (a mesh, hidden-step colliders, the ramp list, spawn
// rectangles), adds it to the map picker, puts a MAP MAKER link in MORE, and runs  index.html?vxplay=<id>  (the editor's PLAY / TEST button): a free-for-all against bots on that map.
(() => {
  'use strict';
  const V = window.PVP_VOXEL;
  if (!V || typeof registerMap !== 'function') return;

  // on the list, to be built when somebody plays it (the one you are standing on is left alone: playMap makes it anew)
  function list(doc) {
    if (doc.id === activeMapName) return;
    registerMap(doc.id);
    MAP_GROUPS[doc.id]._customLabel = doc.name.replace(/[<>&]/g, '') || 'My Map';      // (a map can come from somebody else's text)
    remakeMap(doc.id, () => build(doc));
  }
  // Layers of whole blocks from edge to edge (a few holes do not count) ARE the ground: how many there are at the bottom.
  function pavedLayers(doc) {
    const count = [];
    for (const c of doc.cells) if (c[3] === 0) count[c[1]] = (count[c[1]] || 0) + 1;
    let n = 0; while (count[n] >= doc.nx * doc.nz * 0.9) n++;
    return n;
  }
  // The open ground nearest to (wx, wz), as big a square as there is up to 6 m: nobody starts inside a block.
  function openGround(doc, wx, wz) {
    const cs = doc.cs, o = V.origin(doc), shut = new Uint8Array(doc.nx * doc.nz);
    for (const c of doc.cells) if (c[1] * cs < 2.1) shut[c[0] + c[2] * doc.nx] = 1;
    const clear = (x, z, n) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (shut[x + i + (z + j) * doc.nx]) return false; return true; };
    for (let n = Math.min(doc.nx, doc.nz, Math.max(1, Math.round(6 / cs))); n; n = n >> 1) {
      let best = null, far = Infinity;
      for (let x = 0; x + n <= doc.nx; x++) for (let z = 0; z + n <= doc.nz; z++) {
        const d = Math.hypot(o.x + (x + n / 2) * cs - wx, o.z + (z + n / 2) * cs - wz);
        if (d < far && clear(x, z, n)) { far = d; best = { x, z }; }
      }
      if (best) { const edge = Math.min(0.8, n * cs / 2 - 0.05); return { x0: o.x + best.x * cs + edge, x1: o.x + (best.x + n) * cs - edge, z0: o.z + best.z * cs + edge, z1: o.z + (best.z + n) * cs - edge }; }
    }
    return null;
  }
  function build(saved) {
    // (the game's floor is y = 0, so a paved map is sunk until its paving is level with it)
    const paved = pavedLayers(saved), down = ([a, y, ...rest]) => [a, y - paved, ...rest];
    const doc = !paved ? saved : { ...saved, cells: saved.cells.filter(c => c[1] >= paved).map(down), markers: saved.markers.map(([t, x, y, z]) => [t, x, Math.max(0, y - paved), z]) };
    const id = doc.id, W = doc.nx * doc.cs, D = doc.nz * doc.cs;
    setMapBounds(id, W, D);
    const grp = MAP_GROUPS[id];
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ color: doc.ground }));
    if (paved) ground.position.y = -0.05;      // (seen through the holes in the paving)
    ground.rotation.x = -Math.PI / 2; ground.userData.mapStatic = true; grp.add(ground);
    if (doc.walls) for (const [x, z, w, d] of [[0, -D / 2 - 0.5, W + 2, 1], [0, D / 2 + 0.5, W + 2, 1], [-W / 2 - 0.5, 0, 1, D], [W / 2 + 0.5, 0, 1, D]]) addMapBox(id, x, 6, z, w, 12, d, 0x464646);
    const mesh = new THREE.Mesh(V.buildGeometry(THREE, saved), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.position.y = -paved * doc.cs;
    mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh);
    const col = V.buildColliders(doc);
    for (const b of col.boxes) { const box = new THREE.Box3(new THREE.Vector3(b.x0, b.y0, b.z0), new THREE.Vector3(b.x1, b.y1, b.z1)); if (b.y1 > 14) box.tall = true; MAP_COLLIDERS[id].push(box); }
    for (const r of col.ramps) if (r.y === 0) registerRamp(id, { x0: r.x0, z0: r.z0, ux: r.ux, uz: r.uz, run: r.run, rise: r.rise, halfW: r.halfW });      // (a slide gains speed down a ramp)
    // where each side starts: round its markers, or near its end of the map
    const o = V.origin(doc), start = (team, z) => {
      const ms = doc.markers.filter(m => m[0] === team), middle = k => ms.reduce((sum, m) => sum + m[k] + 0.5, 0) / ms.length * doc.cs;
      const [wx, wz] = ms.length ? [o.x + middle(1), o.z + middle(3)] : [0, z];
      if (ms.length > 1) {      // (the whole spread of the markers, when it is open)
        const xs = ms.map(m => o.x + (m[1] + 0.5) * doc.cs), zs = ms.map(m => o.z + (m[3] + 0.5) * doc.cs), r = { x0: Math.min(...xs) - 1.2, x1: Math.max(...xs) + 1.2, z0: Math.min(...zs) - 1.2, z1: Math.max(...zs) + 1.2 };
        if (!doc.cells.some(c => c[1] * doc.cs < 2.1 && o.x + c[0] * doc.cs < r.x1 && o.x + (c[0] + 1) * doc.cs > r.x0 && o.z + c[2] * doc.cs < r.z1 && o.z + (c[2] + 1) * doc.cs > r.z0)) return r;
      }
      return openGround(doc, wx, wz) || { x0: wx - 1, x1: wx + 1, z0: wz - 1, z1: wz + 1 };
    };
    MAP_SPAWNS[id] = { ally: start('a', D / 2 - 5), enemy: start('b', -D / 2 + 5) };
    grp._skyColor = doc.sky;
  }

  function loadAll() {
    for (const doc of V.loadAll()) { try { list(doc); } catch (e) { console.warn('[map maker] could not list', doc.name, e); } }
  }

  // PLAY / TEST: a free-for-all against bots on the map. It starts locally (no lobby, no other players) through the game's own spawn code, so bots, weapons and movement are the real thing.
  function playMap(id) {
    const doc = V.loadAll().find(m => m.id === id);
    if (!doc) { showAnnouncement('MAP NOT FOUND', 'That map is not saved in this browser', '#ffcc66', 2600); return; }
    teardownMatchWorld();
    if (activeMapName === id) activateMap('lobby13');
    list(doc);
    selectedModeConfig = GAME_MODE_CONFIGS['ffa5'];
    selectedMap = pickedMap = id; pvpMatch = null;
    try { sanitizeLoadoutSlots(); } catch (e) {}
    for (const sid of ['overlay', 'mode-screen', 'loadout-screen']) { const el = document.getElementById(sid); if (el) el.style.display = 'none'; }
    try { resetCombatResources(); } catch (e) {}
    if (!gameStarted) { gameStarted = true; spawnGameBots(); requestPointerLockSafe(); startLoop(); }
  }

  // MORE -> MAP MAKER: the editor opens over the game (a full-screen frame), PLAY / TEST there starts the match right here
  let makerWrap = null;
  function closeMaker() { if (!makerWrap) return; makerWrap.remove(); makerWrap = null; loadAll(); }
  function openMaker() {
    if (makerWrap) return;
    if (document.getElementById('more-menu')?.hidden === false) document.getElementById('more-btn').click();
    makerWrap = document.createElement('div');
    makerWrap.style.cssText = 'position:fixed;inset:0;z-index:99990;background:#14181d;';
    const fr = document.createElement('iframe'); fr.src = 'map-maker.html'; fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;'; fr.allow = 'clipboard-write';
    const x = document.createElement('button'); x.textContent = 'BACK TO GAME'; x.style.cssText = 'position:absolute;top:8px;right:10px;z-index:2;background:#2a1717;color:#ffb3b3;border:1px solid #8a3a3a;border-radius:4px;padding:6px 12px;font:12px "Courier New",monospace;letter-spacing:1px;cursor:pointer;';
    x.onclick = closeMaker; makerWrap.append(fr, x); document.body.appendChild(makerWrap);
    makerWrap._frame = fr;
  }
  function tryToPlay(id) {
    try { playMap(id); } catch (e) { console.error('[map maker]', e); showAnnouncement('COULD NOT START', 'Something in this map does not work', '#ffcc66', 2600); }
  }
  window.addEventListener('message', ev => {
    if (!makerWrap || ev.source !== makerWrap._frame.contentWindow || !ev.data || !ev.data.vxplay) return;
    const id = String(ev.data.vxplay); closeMaker(); tryToPlay(id);
  });
  function addLink() {
    const wiki = document.querySelector('#more-menu a[href="wiki.html"]');
    if (!wiki || document.getElementById('map-maker-link')) return;
    const a = document.createElement('a'); a.id = 'map-maker-link'; a.href = 'map-maker.html'; a.innerHTML = PVP_ICON('building') + '<span>MAP MAKER</span>'; a.addEventListener('click', e => { e.preventDefault(); openMaker(); }); wiki.after(a);
  }

  loadAll(); addLink();
  window.PVP_VOXEL_GAME = { loadAll, playMap, openMaker };

  // ?vxplay=<id>: the editor's PLAY button. The game wants a click before it can capture the mouse, so: one click anywhere, then you are on your map.
  const want = new URLSearchParams(location.search).get('vxplay');
  if (want) {
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(6,16,15,.9);color:#7fe6dc;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;font:16px "Courier New",monospace;letter-spacing:3px;text-align:center;cursor:pointer;';
    bar.innerHTML = '<div style="font-size:26px;">TEST YOUR MAP</div><div style="font-size:13px;opacity:.8;">free-for-all against bots · click to start</div>';
    bar.addEventListener('click', () => { bar.remove(); tryToPlay(want); });
    document.body.appendChild(bar);
  }
})();
