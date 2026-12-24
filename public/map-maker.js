// The map maker: a 3D grid, six shapes, orbit camera. Everything about the shapes (geometry, colliders, saving) lives in voxel-core.js, shared with the game.
(() => {
  'use strict';
  const V = window.PVP_VOXEL, T = THREE;
  const $ = id => document.getElementById(id);
  const tr = text => window.I18N ? I18N.t(text) : text;        // (for dialogs and drop-downs; the page translates the rest itself)
  window.I18N?.add({
    'MAP MAKER': '地图编辑器', 'Map name': '地图名字', 'LOAD': '打开', 'NEW': '新建', 'SAVE': '保存', 'DELETE': '删除', 'PLAY / TEST IN GAME': '进游戏试玩',
    'SHAPE (keys 1-6)': '形状（按 1-6）', 'BLOCK': '方块', 'SLAB': '半块', 'RAMP': '斜坡', 'SIDE RAMP': '斜角坡', 'DOUBLE SIDE RAMP': '双面坡', 'STAIR': '楼梯', 'TURN (R)': '转向 (R)', 'FLIP (F)': '翻面 (F)',
    'COLOUR (C)': '颜色（按 C）', 'TOOL': '工具', 'PLACE': '放', 'ERASE (X)': '擦 (X)', 'ERASE': '擦', 'SPAWN A': '蓝队出生点', 'SPAWN B': '红队出生点', 'SPAWN A (blue team)': '蓝队出生点', 'SPAWN B (red team)': '红队出生点',
    'LAYER ( [ and ] )': '第几层（按 [ 和 ]）', 'MAP SIZE': '地图大小', 'CELL (m)': '每格几米', 'WALLS': '围墙', 'yes': '有', 'no': '没有', 'SKY': '天空', 'GROUND': '地面', 'SHARE': '分享', 'COPY': '复制', 'IMPORT': '导入', 'map data': '地图数据',
    'Maps are saved in this browser. PLAY / TEST starts a free-for-all against bots on your map.': '地图存在这个浏览器里。点「进游戏试玩」，就在你的地图上和机器人混战。',
    'FREE CAM (Tab: orbit view)': '自由飞行（Tab 换成环绕）', 'ORBIT VIEW (Tab: free cam)': '环绕视角（Tab 换成自由飞行）', 'Click the view to lock the camera': '点一下画面，用鼠标转视角', 'Esc to let go': '按 Esc 松开',
    'The map maker needs a keyboard and a mouse': '编辑地图要用键盘和鼠标', 'turned {n}°': '转了 {n}°', 'flipped': '翻面', 'layer {n}': '第 {n} 层', '{n} blocks': '{n} 块', 'cell {n}': '格子 {n}', 'fly speed {n}': '飞行速度 {n}',
    '{n} collision boxes': '{n} 个碰撞盒', 'a lot: the game may slow down': '太多了，游戏可能会卡', '{n} spawn markers': '{n} 个出生点', 'saved': '已保存', 'copied': '已复制', 'imported': '已导入', 'the map is full': '地图放满了', 'no more spawn markers': '出生点放满了',
    'could not save (storage full?)': '没存上（浏览器存满了？）', 'that is not map data': '这不是地图数据', 'new map': '新地图', 'the last one is saved': '上一张已经存好', 'My Map': '我的地图', 'New Map': '新地图',
    'Delete this map? It cannot be brought back.': '删掉这张地图？删了就找不回来了。', 'Changing the cell size rescales the whole map. Continue?': '改格子大小，整张地图会跟着变大变小。继续吗？', 'These blocks are outside the smaller map and will go:': '地图变小，放不下的方块会消失，一共：',
    'Click to lock the camera · mouse looks · WASD flies · Q / E down, up · Shift faster · wheel: speed': '点一下画面锁定视角 · 鼠标转头 · WASD 飞 · Q / E 下降、上升 · Shift 加速 · 滚轮调速度',
    'Arrows move the block · [ and ] change the layer · Space or click places · hold Space + arrows to paint · Backspace or right-click erases': '方向键移动方块 · [ 和 ] 换层 · 空格或点击放下 · 按住空格加方向键连着放 · 退格或右键擦掉',
    '1-6 shape · R turn · F flip · C colour · X eraser · Ctrl+Z undo · Ctrl+Y redo · G grid · Tab other view': '1-6 形状 · R 转向 · F 翻面 · C 颜色 · X 橡皮 · Ctrl+Z 撤销 · Ctrl+Y 重做 · G 网格 · Tab 换视角',
  });
  for (const o of $('walls').options) o.textContent = tr(o.textContent);
  const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  const canvas = $('view');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(55, 1, 0.1, 600);
  scene.add(new T.AmbientLight(0xffffff, 0.62));
  const sun = new T.DirectionalLight(0xffffff, 0.85); sun.position.set(0.5, 1, 0.35); scene.add(sun);
  const sun2 = new T.DirectionalLight(0xbcd0ff, 0.25); sun2.position.set(-0.6, 0.3, -0.7); scene.add(sun2);

  // ── state ──
  let doc = V.loadAll().slice(-1)[0] || V.cleanDoc(V.defaultDoc(tr('My Map')));
  const sel = { shape: 0, rot: 0, flip: 0, color: 0, tool: 'place', layer: 0 };
  let cellIndex = new Map();                                    // 'x,y,z' -> index in doc.cells
  let mapMesh = null, ghost = null, hover = null, markerGroup = new T.Group(), gridLines = null, boundsBox = null, groundPlane = null;
  let dirty = true, saveTimer = 0, undoStack = [], redoStack = [], stroke = null;
  scene.add(markerGroup);
  const key = (x, y, z) => x + ',' + y + ',' + z;

  // ── FREE CAM (the default): WASD flies, the arrow keys move the block. ORBIT (Tab) is the older mouse view. ──
  let free = true, fcSpeed = 12;
  const fc = { x: 0, y: 10, z: 20, yaw: 0, pitch: -0.5 }, cur = { x: 0, z: 0 };
  const locked = () => document.pointerLockElement === canvas;
  let cursorGuide = null;
  function resetFree() {
    const span = Math.max(doc.nx, doc.nz) * doc.cs;
    fc.x = 0; fc.z = span * 0.7; fc.y = Math.max(6, span * 0.45); fc.yaw = 0; fc.pitch = -Math.atan2(fc.y - 1, fc.z);
    cur.x = doc.nx >> 1; cur.z = doc.nz >> 1; sel.layer = Math.min(sel.layer, doc.ny - 1);
  }
  function cursorWorld() { const o = V.origin(doc); return { x: o.x + (cur.x + 0.5) * doc.cs, z: o.z + (cur.z + 0.5) * doc.cs }; }
  function moveCursor(code) {                                                   // arrows: relative to where the camera faces, snapped to the grid
    const fx = -Math.sin(fc.yaw), fz = -Math.cos(fc.yaw);
    let dx, dz; if (Math.abs(fx) > Math.abs(fz)) { dx = Math.sign(fx); dz = 0; } else { dx = 0; dz = Math.sign(fz); }
    let mx = 0, mz = 0;
    if (code === 'ArrowUp') { mx = dx; mz = dz; } else if (code === 'ArrowDown') { mx = -dx; mz = -dz; }
    else if (code === 'ArrowRight') { mx = -dz; mz = dx; } else if (code === 'ArrowLeft') { mx = dz; mz = -dx; }
    cur.x = Math.max(0, Math.min(doc.nx - 1, cur.x + mx)); cur.z = Math.max(0, Math.min(doc.nz - 1, cur.z + mz));
    hover = { x: cur.x, y: sel.layer, z: cur.z }; updateStatus();
    if (keysDown.has('Space')) act({ x: cur.x, y: sel.layer, z: cur.z }); else if (keysDown.has('Backspace')) act({ x: cur.x, y: sel.layer, z: cur.z }, true);   // (hold + arrows = paint a line)
  }
  function setFree(on) {
    free = on; if (!on && locked()) document.exitPointerLock();
    $('mode').textContent = on ? 'FREE CAM  (Tab: orbit view)' : 'ORBIT VIEW  (Tab: free cam)';
    if (ghost) ghost.visible = false; if (cursorGuide) cursorGuide.visible = on; updateHint();
  }
  function updateHint() { $('hint').textContent = matchMedia('(any-pointer: fine)').matches ? (free && !locked() ? 'Click the view to lock the camera  ·  Esc to let go' : '') : 'The map maker needs a keyboard and a mouse'; }
  document.addEventListener('pointerlockchange', updateHint);

  // ── the view: orbit round a target ──
  const cam = { yaw: 0, pitch: 0.75, dist: 34, tx: 0, ty: 0, tz: 0 };
  function placeCamera() {
    const cp = Math.cos(cam.pitch);
    camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * cam.dist, cam.ty + Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
  }
  function resize() { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();

  // ── the UI ──
  const shapeButtons = [];
  V.SHAPES.forEach((s, i) => {
    const b = document.createElement('button'); b.title = V.SHAPE_NAMES[s] + '  (' + (i + 1) + ')';
    const c = document.createElement('canvas'); c.width = c.height = 72; b.appendChild(c);
    const t = document.createElement('div'); t.textContent = V.SHAPE_NAMES[s]; b.appendChild(t);
    b.onclick = () => { sel.shape = i; if (sel.tool !== 'erase') setTool('place'); refreshUI(); };
    $('shapes').appendChild(b); shapeButtons.push({ b, c });
  });
  const colorButtons = V.PALETTE.map((hex, i) => {
    const b = document.createElement('button'); b.style.background = '#' + hex.toString(16).padStart(6, '0');
    b.onclick = () => { sel.color = i; refreshUI(); }; $('colors').appendChild(b); return b;
  });
  function setTool(t) { sel.tool = t; refreshUI(); }
  function refreshUI() {
    shapeButtons.forEach(({ b, c }, i) => { b.classList.toggle('on', sel.shape === i && sel.tool === 'place'); V.drawIcon(c, V.SHAPES[i], sel.rot, sel.flip, V.PALETTE[sel.color]); });
    colorButtons.forEach((b, i) => b.classList.toggle('on', sel.color === i));
    for (const [id, t] of [['tPlace', 'place'], ['tErase', 'erase'], ['tA', 'spawnA'], ['tB', 'spawnB']]) $(id).classList.toggle('on', sel.tool === t);
    $('layer').textContent = sel.layer;
    $('flip').classList.toggle('on', !!sel.flip);
    rebuildGhost();
    updateStatus();
  }
  function updateStatus(extra) {
    const t = sel.tool === 'place' ? V.SHAPE_NAMES[V.SHAPES[sel.shape]] + '   ·   turned ' + sel.rot * 90 + '°' + (sel.flip ? '   ·   flipped' : '') : sel.tool === 'erase' ? 'ERASE' : sel.tool === 'spawnA' ? 'SPAWN A (blue team)' : 'SPAWN B (red team)';
    $('status').textContent = t + '   ·   layer ' + sel.layer + '   ·   ' + doc.cells.length + ' blocks' + (hover ? '   ·   cell ' + hover.x + ',' + hover.y + ',' + hover.z : '') + (extra ? '   ·   ' + extra : '');
  }
  function fillDocUI() {
    $('name').value = doc.name; $('nx').value = doc.nx; $('ny').value = doc.ny; $('nz').value = doc.nz; $('cs').value = String(doc.cs); $('walls').value = doc.walls ? '1' : '0';
    $('sky').value = '#' + doc.sky.toString(16).padStart(6, '0'); $('ground').value = '#' + doc.ground.toString(16).padStart(6, '0');
    fillMapList();
  }
  function fillMapList() {
    $('maps').replaceChildren(...V.loadAll().map(m => new Option(m.name + '  (' + m.cells.length + ')', m.id)));
    $('maps').value = doc.id;
  }

  // ── building the scene from the doc ──
  function reindex() { cellIndex = new Map(); doc.cells.forEach((c, i) => cellIndex.set(key(c[0], c[1], c[2]), i)); }
  const mapMat = new T.MeshLambertMaterial({ vertexColors: true }), lineMat = (color, opacity) => new T.LineBasicMaterial({ color, transparent: true, opacity });
  const boundsMat = lineMat(0x5d7a99, 0.55), guideMat = lineMat(0xffd34d, 0.55), gridMat = lineMat(0xaac7a0, 0.32), ghostLineMat = new T.LineBasicMaterial({ color: 0xcfffd8 });
  const spawnMat = { a: new T.MeshBasicMaterial({ color: 0x4aa3ff, transparent: true, opacity: 0.6, depthWrite: false }), b: new T.MeshBasicMaterial({ color: 0xff5a5a, transparent: true, opacity: 0.6, depthWrite: false }) };
  function rebuild() {
    dirty = false; reindex();
    if (mapMesh) { scene.remove(mapMesh); mapMesh.geometry.dispose(); }
    mapMesh = new T.Mesh(V.buildGeometry(T, doc), mapMat); scene.add(mapMesh);
    // the floor, the bounds and the layer grid
    const W = doc.nx * doc.cs, D = doc.nz * doc.cs, H = doc.ny * doc.cs;
    if (groundPlane) { scene.remove(groundPlane); groundPlane.geometry.dispose(); groundPlane.material.dispose(); }
    groundPlane = new T.Mesh(new T.PlaneGeometry(W, D), new T.MeshLambertMaterial({ color: doc.ground })); groundPlane.rotation.x = -Math.PI / 2; groundPlane.position.y = -0.01; scene.add(groundPlane);
    scene.background = new T.Color(doc.sky);
    if (boundsBox) { scene.remove(boundsBox); boundsBox.geometry.dispose(); }
    boundsBox = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, H, D)), boundsMat); boundsBox.position.y = H / 2; scene.add(boundsBox);
    if (cursorGuide) { scene.remove(cursorGuide); cursorGuide.geometry.dispose(); }
    cursorGuide = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(doc.cs, H, doc.cs)), guideMat); cursorGuide.position.y = H / 2; cursorGuide.visible = free; scene.add(cursorGuide);
    rebuildGrid(); rebuildMarkers();
    updateStatus();
  }
  let gridOn = true;
  function rebuildGrid() {
    if (gridLines) { scene.remove(gridLines); gridLines.geometry.dispose(); gridLines = null; }
    if (!gridOn) return;
    const o = V.origin(doc), pts = [], y = sel.layer * doc.cs + 0.02;
    for (let i = 0; i <= doc.nx; i++) pts.push(o.x + i * doc.cs, y, o.z, o.x + i * doc.cs, y, o.z + doc.nz * doc.cs);
    for (let i = 0; i <= doc.nz; i++) pts.push(o.x, y, o.z + i * doc.cs, o.x + doc.nx * doc.cs, y, o.z + i * doc.cs);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    gridLines = new T.LineSegments(g, gridMat); scene.add(gridLines);
  }
  function rebuildMarkers() {
    while (markerGroup.children.length) { const c = markerGroup.children.pop(); c.geometry && c.geometry.dispose(); }
    const o = V.origin(doc);
    for (const [t, x, y, z] of doc.markers) {
      const m = new T.Mesh(new T.CylinderGeometry(doc.cs * 0.3, doc.cs * 0.3, doc.cs * 1.6, 12), spawnMat[t]);
      m.position.set(o.x + (x + 0.5) * doc.cs, y * doc.cs + doc.cs * 0.8, o.z + (z + 0.5) * doc.cs); markerGroup.add(m);
    }
  }
  const ghostMatOk = new T.MeshBasicMaterial({ color: 0x35ff65, transparent: true, opacity: 0.42, depthWrite: false }), ghostMatErase = new T.MeshBasicMaterial({ color: 0xff4040, transparent: true, opacity: 0.35, depthWrite: false });
  function rebuildGhost() {
    if (ghost) { scene.remove(ghost); ghost.traverse(o => o.geometry && o.geometry.dispose()); ghost = null; }
    if (sel.tool === 'place') {
      const one = { cs: doc.cs, nx: 1, ny: 1, nz: 1, cells: [[0, 0, 0, sel.shape, sel.rot, sel.flip, sel.color]] };
      const g = V.buildGeometry(T, one); ghost = new T.Group();
      ghost.add(new T.Mesh(g, ghostMatOk)); ghost.add(new T.LineSegments(new T.EdgesGeometry(g, 20), ghostLineMat));
    } else {
      const g = new T.BoxGeometry(doc.cs * 1.02, doc.cs * 1.02, doc.cs * 1.02); g.translate(0, doc.cs / 2, 0);
      ghost = new T.Group(); ghost.add(new T.Mesh(g, sel.tool === 'erase' ? ghostMatErase : spawnMat[sel.tool === 'spawnA' ? 'a' : 'b']));
    }
    ghost.visible = false; scene.add(ghost);
  }

  // ── what is under the mouse ──
  const ray = new T.Raycaster(), mouse = new T.Vector2();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function pick(ev) {
    const rc = canvas.getBoundingClientRect(); mouse.set(((ev.clientX - rc.left) / rc.width) * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const o = V.origin(doc), cs = doc.cs;
    const inGrid = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < doc.nx && y < doc.ny && z < doc.nz;
    let best = null, bestT = Infinity;
    if (mapMesh) {
      const hits = ray.intersectObject(mapMesh);
      if (hits.length) {
        const h = hits[0], ci = mapMesh.geometry.userData.triCell[h.faceIndex], c = doc.cells[ci];
        if (c) {
          const n = h.face.normal, ax = Math.abs(n.x) > Math.abs(n.y) && Math.abs(n.x) > Math.abs(n.z) ? 'x' : Math.abs(n.z) > Math.abs(n.y) ? 'z' : 'y', sgn = Math.sign(n[ax]) || 1;
          const nb = { x: c[0] + (ax === 'x' ? sgn : 0), y: c[1] + (ax === 'y' ? sgn : 0), z: c[2] + (ax === 'z' ? sgn : 0) };
          best = { hit: { x: c[0], y: c[1], z: c[2] }, next: nb }; bestT = h.distance;
        }
      }
    }
    plane.constant = -sel.layer * cs;
    const p = new T.Vector3();
    if (ray.ray.intersectPlane(plane, p)) {
      const d = p.distanceTo(ray.ray.origin);
      const x = Math.floor((p.x - o.x) / cs), z = Math.floor((p.z - o.z) / cs);
      if (d < bestT && x >= 0 && z >= 0 && x < doc.nx && z < doc.nz) { best = { hit: null, next: { x, y: sel.layer, z } }; bestT = d; }
    }
    if (!best) return null;
    if (sel.tool === 'erase') return best.hit ? { x: best.hit.x, y: best.hit.y, z: best.hit.z, erase: true } : null;
    const nx = best.next;
    return inGrid(nx.x, nx.y, nx.z) ? { x: nx.x, y: nx.y, z: nx.z, eraseHit: best.hit } : null;
  }
  function eraseTarget(ev) {                                                    // for the right button: the block under the pointer
    const keep = sel.tool; sel.tool = 'erase'; const t = pick(ev); sel.tool = keep; return t;
  }

  // ── editing, with undo ──
  function setCell(x, y, z, cell) {                                             // cell: [s, r, f, col] or null; records the change in the open stroke
    const k = key(x, y, z), i = cellIndex.get(k), before = i != null ? doc.cells[i].slice() : null;
    const after = cell ? [x, y, z, cell[0], cell[1], cell[2], cell[3]] : null;
    if (JSON.stringify(before) === JSON.stringify(after)) return false;
    if (after && !before && doc.cells.length >= V.LIMITS.maxCells) { updateStatus('the map is full'); return false; }
    if (stroke) stroke.push({ k, before, after });
    putCell(k, after); dirty = true; scheduleSave(); return true;
  }
  function putCell(k, cell) {                                                   // cell or null; the last one moves into the gap, so nothing else has to be renumbered
    const i = cellIndex.get(k);
    if (i != null) {
      const last = doc.cells.pop(); cellIndex.delete(k);
      if (i < doc.cells.length) { doc.cells[i] = last; cellIndex.set(key(last[0], last[1], last[2]), i); }
    }
    if (cell) { cellIndex.set(k, doc.cells.length); doc.cells.push(cell.slice()); }
  }
  const beginStroke = () => { stroke = []; };
  const endStroke = () => { if (stroke && stroke.length) { undoStack.push(stroke); redoStack = []; if (undoStack.length > 300) undoStack.shift(); } stroke = null; };
  function applyChanges(list, forward) {
    for (const ch of forward ? list : list.slice().reverse()) {
      const want = forward ? ch.after : ch.before;
      if (ch.markers) doc.markers = want.map(m => m.slice()); else putCell(ch.k, want);
    }
    dirty = true; scheduleSave();
  }
  const undo = () => { const s = undoStack.pop(); if (s) { applyChanges(s, false); redoStack.push(s); } };
  const redo = () => { const s = redoStack.pop(); if (s) { applyChanges(s, true); undoStack.push(s); } };
  function act(t, erase) {
    if (!t) return;
    if (erase || sel.tool === 'erase') { setCell(t.x, t.y, t.z, null); return; }
    if (sel.tool === 'place') { setCell(t.x, t.y, t.z, [sel.shape, sel.rot, sel.flip, sel.color]); return; }
    // a spawn marker: click again on the same cell to take it away
    const team = sel.tool === 'spawnA' ? 'a' : 'b', i = doc.markers.findIndex(m => m[1] === t.x && m[2] === t.y && m[3] === t.z);
    if (i < 0 && doc.markers.length >= 64) { updateStatus('no more spawn markers'); return; }
    const before = doc.markers.map(m => m.slice());
    if (i >= 0) doc.markers.splice(i, 1); else doc.markers.push([team, t.x, t.y, t.z]);
    if (stroke) stroke.push({ markers: true, before, after: doc.markers.map(m => m.slice()) });
    rebuildMarkers(); scheduleSave();
  }
  function scheduleSave() { clearTimeout(saveTimer); saveTimer = setTimeout(() => saveNow(true), 700); }
  function saveNow(quiet) {
    doc.name = $('name').value.trim() || doc.name;
    const c = V.saveDoc(doc); if (!c) { updateStatus('could not save (storage full?)'); return false; }
    fillMapList(); updateInfo(); if (!quiet) updateStatus('saved'); return true;
  }
  function updateInfo() {
    const col = V.buildColliders(doc);
    $('info').textContent = doc.cells.length + ' blocks · ' + col.boxes.length + ' collision boxes · ' + (col.boxes.length > 4000 ? 'a lot: the game may slow down · ' : '') + doc.markers.length + ' spawn markers';
  }

  // ── mouse + keyboard ──
  let down = null, lastKey = '';
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', e => {
    if (free) {                                                                 // free cam: the first click locks the camera; then left = place, right = erase, at the block
      e.preventDefault();
      if (!locked()) { try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); canvas.requestPointerLock(); } catch (er) {} return; }
      if (e.button === 0 || e.button === 2) { beginStroke(); act({ x: cur.x, y: sel.layer, z: cur.z }, e.button === 2); endStroke(); }
      return;
    }
    down = { b: e.button, x: e.clientX, y: e.clientY, moved: false, shift: e.shiftKey };
    if (e.button === 0) {
      beginStroke(); const t = pick(e); if (t) { lastKey = key(t.x, t.y, t.z); act(t); }
    }
  });
  addEventListener('mousemove', e => {
    if (free) { if (locked()) { fc.yaw -= e.movementX * 0.0025; fc.pitch = Math.max(-1.55, Math.min(1.55, fc.pitch - e.movementY * 0.0025)); } return; }
    if (down && (down.b === 2 || down.b === 1)) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) down.moved = true;
      if (down.moved) {
        if (down.b === 1 || down.shift) {                                       // pan
          const k = cam.dist * 0.0016, rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw), fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
          cam.tx -= (rx * dx - fx * dy) * k; cam.tz -= (rz * dx - fz * dy) * k;
        } else { cam.yaw -= dx * 0.006; cam.pitch = Math.max(0.05, Math.min(1.5, cam.pitch + dy * 0.006)); }
        down.x = e.clientX; down.y = e.clientY;
      }
    }
    const t = (e.target === canvas) ? pick(e) : null;
    hover = t; if (ghost) { ghost.visible = !!t; if (t) { const o = V.origin(doc); ghost.position.set(o.x + (t.x + 0.5) * doc.cs, t.y * doc.cs, o.z + (t.z + 0.5) * doc.cs); } }
    if (down && down.b === 0 && t && sel.tool !== 'spawnA' && sel.tool !== 'spawnB') { const k = key(t.x, t.y, t.z); if (k !== lastKey) { lastKey = k; act(t); } }
    updateStatus();
  });
  addEventListener('mouseup', e => {
    if (!down) return;
    if (down.b === 2 && !down.moved) { const t = eraseTarget(e); beginStroke(); act(t, true); endStroke(); }
    if (down.b === 0) endStroke();
    down = null;
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (free) { fcSpeed = Math.max(2, Math.min(150, fcSpeed * Math.exp(-e.deltaY * 0.0011))); updateStatus('fly speed ' + Math.round(fcSpeed)); return; } cam.dist = Math.max(3, Math.min(260, cam.dist * Math.exp(e.deltaY * 0.0011))); }, { passive: false });
  const keysDown = new Set();
  addEventListener('keydown', e => {
    if (typing()) return;
    keysDown.add(e.code);
    if (e.code === 'Tab') { e.preventDefault(); setFree(!free); return; }
    if (free && !e.ctrlKey && !e.metaKey) {
      if (e.code.startsWith('Arrow')) { e.preventDefault(); moveCursor(e.code); return; }
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) { beginStroke(); act({ x: cur.x, y: sel.layer, z: cur.z }); if (e.code === 'Enter') endStroke(); } return; }
      if (e.code === 'Backspace' || e.code === 'Delete') { e.preventDefault(); if (!e.repeat) { beginStroke(); act({ x: cur.x, y: sel.layer, z: cur.z }, true); if (e.code === 'Delete') endStroke(); } return; }
    }
    if (e.ctrlKey || e.metaKey) { if (e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); } else if (e.code === 'KeyY') { e.preventDefault(); redo(); } else if (e.code === 'KeyS') { e.preventDefault(); saveNow(); } return; }
    if (/^Digit[1-6]$/.test(e.code)) { sel.shape = +e.code.slice(5) - 1; if (sel.tool !== 'erase') sel.tool = 'place'; refreshUI(); }
    else if (e.code === 'KeyR') { sel.rot = (sel.rot + (e.shiftKey ? 3 : 1)) & 3; refreshUI(); }
    else if (e.code === 'KeyF') { sel.flip ^= 1; refreshUI(); }
    else if (e.code === 'KeyC') { sel.color = (sel.color + 1) % V.PALETTE.length; refreshUI(); }
    else if (e.code === 'KeyX') { setTool(sel.tool === 'erase' ? 'place' : 'erase'); }
    else if (e.code === 'BracketRight' || e.code === 'PageUp') { sel.layer = Math.min(doc.ny - 1, sel.layer + 1); rebuildGrid(); refreshUI(); }
    else if (e.code === 'BracketLeft' || e.code === 'PageDown') { sel.layer = Math.max(0, sel.layer - 1); rebuildGrid(); refreshUI(); }
    else if (e.code === 'KeyG') { gridOn = !gridOn; rebuildGrid(); }
  });
  addEventListener('keyup', e => { keysDown.delete(e.code); if (free && (e.code === 'Space' || e.code === 'Backspace')) endStroke(); });
  addEventListener('blur', () => { keysDown.clear(); down = null; endStroke(); });      // (a key let go in another window would fly on for ever)
  $('mode').onclick = () => setFree(!free);
  $('rot').onclick = () => { sel.rot = (sel.rot + 1) & 3; refreshUI(); };
  $('flip').onclick = () => { sel.flip ^= 1; refreshUI(); };
  $('tPlace').onclick = () => setTool('place'); $('tErase').onclick = () => setTool('erase'); $('tA').onclick = () => setTool('spawnA'); $('tB').onclick = () => setTool('spawnB');
  $('layUp').onclick = () => { sel.layer = Math.min(doc.ny - 1, sel.layer + 1); rebuildGrid(); refreshUI(); };
  $('layDown').onclick = () => { sel.layer = Math.max(0, sel.layer - 1); rebuildGrid(); refreshUI(); };

  // ── the document: new / load / save / size / share / play ──
  function openDoc(d) { doc = V.cleanDoc(d); sel.layer = Math.min(sel.layer, doc.ny - 1); undoStack = []; redoStack = []; reindex(); fillDocUI(); dirty = true; resetView(); rebuildGhost(); refreshUI(); updateInfo(); }
  function resetView() { cam.tx = 0; cam.tz = 0; cam.ty = 0; cam.dist = Math.max(14, Math.max(doc.nx, doc.nz) * doc.cs * 0.95); resetFree(); }
  $('new').onclick = () => { if (!doc.cells.length) V.deleteDoc(doc.id); else if (!saveNow(true)) return; openDoc(V.defaultDoc(tr('New Map'))); saveNow(true); updateStatus('new map · the last one is saved'); };
  $('save').onclick = () => saveNow();
  $('load').onclick = () => { const m = V.loadAll().find(x => x.id === $('maps').value); if (m && m.id !== doc.id) { if (saveNow(true)) openDoc(m); } };
  $('del').onclick = () => { if (confirm(tr('Delete this map? It cannot be brought back.') + '\n' + doc.name)) { clearTimeout(saveTimer); V.deleteDoc(doc.id); const rest = V.loadAll(); openDoc(rest.length ? rest[rest.length - 1] : V.defaultDoc(tr('My Map'))); saveNow(true); } };
  $('name').onchange = () => { doc.name = $('name').value.trim() || doc.name; scheduleSave(); };
  for (const id of ['nx', 'ny', 'nz', 'cs', 'walls', 'sky', 'ground']) $(id).onchange = () => {
    const hex = v => parseInt(v.slice(1), 16);
    const d = { ...doc, nx: +$('nx').value, ny: +$('ny').value, nz: +$('nz').value, cs: +$('cs').value, walls: $('walls').value === '1', sky: hex($('sky').value), ground: hex($('ground').value) };
    const changedCs = d.cs !== doc.cs;
    if (changedCs && doc.cells.length && !confirm(tr('Changing the cell size rescales the whole map. Continue?'))) { $('cs').value = String(doc.cs); return; }
    const next = V.cleanDoc(d), lost = doc.cells.length - next.cells.length;
    if (lost > 0 && !confirm(tr('These blocks are outside the smaller map and will go:') + ' ' + lost)) { fillDocUI(); return; }
    if (lost > 0) { undoStack = []; redoStack = []; }
    doc = next; reindex(); sel.layer = Math.min(sel.layer, doc.ny - 1); fillDocUI(); dirty = true; resetView(); rebuildGhost(); refreshUI(); scheduleSave();
  };
  $('export').onclick = async () => { const s = JSON.stringify(V.cleanDoc(doc)); $('io').value = s; try { await navigator.clipboard.writeText(s); updateStatus('copied'); } catch (e) { $('io').select(); } };
  $('import').onclick = () => { try { const d = JSON.parse($('io').value); if (!d || !Array.isArray(d.cells)) throw 0; const c = V.cleanDoc(d); c.id = 'vx_' + Date.now().toString(36); if (!saveNow(true)) return; openDoc(c); saveNow(true); updateStatus('imported'); } catch (e) { updateStatus('that is not map data'); } };
  $('play').onclick = () => { if (!saveNow(true)) return; if (window.parent !== window) window.parent.postMessage({ vxplay: doc.id }, '*'); else location.href = 'index.html?vxplay=' + encodeURIComponent(doc.id); };   // (inside the game it starts right there)

  // ── the loop ──
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (dirty) rebuild();
    if (!typing()) {                // WASD / arrows slide the view
      const sp = cam.dist * 0.9 * dt, f = (keysDown.has('KeyW') || keysDown.has('ArrowUp') ? 1 : 0) - (keysDown.has('KeyS') || keysDown.has('ArrowDown') ? 1 : 0), r = (keysDown.has('KeyD') || keysDown.has('ArrowRight') ? 1 : 0) - (keysDown.has('KeyA') || keysDown.has('ArrowLeft') ? 1 : 0);
      if (f || r) { cam.tx += (-Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * r) * sp; cam.tz += (-Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * r) * sp; }
    }
    if (free) {
      if (!typing()) {
        const sp = fcSpeed * (keysDown.has('ShiftLeft') || keysDown.has('ShiftRight') ? 3 : 1) * dt;
        const f = (keysDown.has('KeyW') ? 1 : 0) - (keysDown.has('KeyS') ? 1 : 0), r = (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0), u = (keysDown.has('KeyE') ? 1 : 0) - (keysDown.has('KeyQ') ? 1 : 0);
        const cp = Math.cos(fc.pitch), sy = Math.sin(fc.yaw), cy = Math.cos(fc.yaw);
        fc.x += (-sy * cp * f + cy * r) * sp; fc.y += (Math.sin(fc.pitch) * f + u) * sp; fc.z += (-cy * cp * f - sy * r) * sp;
        fc.y = Math.max(0.3, fc.y);
      }
      camera.position.set(fc.x, fc.y, fc.z); camera.rotation.order = 'YXZ'; camera.rotation.set(fc.pitch, fc.yaw, 0);
      const cw = cursorWorld();
      if (ghost) { ghost.visible = true; ghost.position.set(cw.x, sel.layer * doc.cs, cw.z); }
      if (cursorGuide) cursorGuide.position.set(cw.x, cursorGuide.position.y, cw.z);
    } else placeCamera();
    renderer.render(scene, camera);
  }
  fillDocUI(); reindex(); resetView(); refreshUI(); updateInfo(); setFree(true);
  window.PVP_MAPMAKER = { get doc() { return doc; }, sel, cam, fc, cur, setCell, rebuild, undo, redo };   // (for poking at it from the console)
  requestAnimationFrame(frame);
})();
