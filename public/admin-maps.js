// 🏗️ MAPS SOMEBODY BUILT on this computer (the admin's map builder, admin-windows.js): kept in localStorage as a list of boxes, and put on the list of maps when the
// page opens. Fetched only where there are some, or with the builder itself.

const ADMIN_CUSTOM_MAP_PREFIX = 'admin_map_';
const ADMIN_CUSTOM_MAP_STORE = 'pvpArena.adminCustomMaps.v1';
let adminCustomMaps = [];

function defaultAdminMapDoc(name = 'Admin Build') {
  return {
    id: `${ADMIN_CUSTOM_MAP_PREFIX}${Date.now().toString(36)}`,
    name,
    groundColor: 0x5f6f58,
    gridColor: 0x3f4f38,
    skyColor: 0x9eaab8,
    baseMap: 'empty',
    outerWalls: true,
    boxes: [],
  };
}

function safeAdminMapDoc(doc) {
  const clean = doc && typeof doc === 'object' ? doc : defaultAdminMapDoc();
  const rawId = String(clean.id || '').toLowerCase().replace(/[^a-z0-9_]/g, '_');
  const id = rawId.startsWith(ADMIN_CUSTOM_MAP_PREFIX) ? rawId : `${ADMIN_CUSTOM_MAP_PREFIX}${rawId || Date.now().toString(36)}`;
  const baseMap = String(clean.baseMap || 'empty').replace(/[^a-z0-9_]/gi, '_');
  return {
    id,
    name: String(clean.name || id.replace(ADMIN_CUSTOM_MAP_PREFIX, '')).slice(0, 40),
    groundColor: Number(clean.groundColor ?? 0x5f6f58) & 0xffffff,
    gridColor: Number(clean.gridColor ?? 0x3f4f38) & 0xffffff,
    skyColor: Number(clean.skyColor ?? 0x9eaab8) & 0xffffff,
    baseMap: isArchivedLobbyMap(baseMap) ? 'empty' : baseMap,
    outerWalls: clean.outerWalls !== false,
    boxes: Array.isArray(clean.boxes) ? clean.boxes.slice(0, 220).map(b => ({
      shape: ['box', 'sphere', 'cylinder'].includes(b.shape) ? b.shape : 'box',
      x: Number(b.x) || 0,
      y: Number(b.y) || 0.5,
      z: Number(b.z) || 0,
      w: Math.max(0.1, Number(b.w) || 2),
      h: Math.max(0.1, Number(b.h) || 1),
      d: Math.max(0.1, Number(b.d) || 2),
      color: Number(b.color ?? 0x888888) & 0xffffff,
      rotY: Number(b.rotY) || 0,
      collide: b.collide !== false,
      opacity: Math.max(0.1, Math.min(1, Number(b.opacity ?? 1))),
    })) : [],
  };
}

function clearMapGroup(name) {
  if (isArchivedLobbyMap(name)) return;
  const group = MAP_GROUPS[name];
  if (!group) return;
  while (group.children.length) group.remove(group.children[0]);
  MAP_COLLIDERS[name] = [];
  MAP_GIMMICKS[name] = { damageZones: [], jumpPads: [], iceZones: [], oilZones: [], lowGravZones: [] };
}

function addAdminMapShape(mapName, b) {
  const mat = new THREE.MeshLambertMaterial({ color: b.color, transparent: b.opacity < 1, opacity: b.opacity });
  let mesh;
  if (b.shape === 'sphere') {
    mesh = new THREE.Mesh(new THREE.SphereGeometry(Math.max(b.w, b.h, b.d) / 2, 18, 12), mat);
    mesh.scale.set(b.w / Math.max(b.w, b.h, b.d), b.h / Math.max(b.w, b.h, b.d), b.d / Math.max(b.w, b.h, b.d));
  } else if (b.shape === 'cylinder') {
    mesh = new THREE.Mesh(new THREE.CylinderGeometry(b.w / 2, b.w / 2, b.h, 20), mat);
    mesh.scale.z = b.d / Math.max(0.1, b.w);
  } else {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
  }
  mesh.position.set(b.x, b.y, b.z);
  if (b.rotY) mesh.rotation.y = b.rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  MAP_GROUPS[mapName].add(mesh);
  if (b.collide !== false) {
    pushMeshColliders(MAP_COLLIDERS[mapName], mesh);
  }
  return mesh;
}

// On the list (again): the shapes are put up when somebody goes there, or at once if you are standing on it.
function planAdminCustomMap(docLike) {
  const doc = safeAdminMapDoc(docLike), here = activeMapName === doc.id;
  registerMap(doc.id);
  MAP_GROUPS[doc.id]._customLabel = doc.name;
  MODE_MAPS[doc.id] = { files: doc.baseMap === 'empty' ? ['map-kit.js'] : mapFiles(doc.baseMap) };      // (a copy of a map is drawn by the files of that map)
  remakeMap(doc.id, () => buildAdminCustomMap(doc), () => { flatShadeMap(MAP_GROUPS[doc.id]); weatherMapGroup(MAP_GROUPS[doc.id]); });
  if (here) finishMap(doc.id);
  return doc;
}
function buildAdminCustomMap(doc) {
  clearMapGroup(doc.id);
  if (doc.baseMap && doc.baseMap !== 'empty' && MAP_GROUPS[doc.baseMap]) {
    finishMap(doc.baseMap);
    for (const child of MAP_GROUPS[doc.baseMap].children) MAP_GROUPS[doc.id].add(child.clone(true));
    MAP_COLLIDERS[doc.id].push(...(MAP_COLLIDERS[doc.baseMap] || []).map(c => c.clone()));
    MAP_GIMMICKS[doc.id] = JSON.parse(JSON.stringify(MAP_GIMMICKS[doc.baseMap] || { damageZones: [], jumpPads: [], iceZones: [], oilZones: [], lowGravZones: [] }));
    MAP_GROUPS[doc.id]._skyColor = MAP_GROUPS[doc.baseMap]._skyColor ?? doc.skyColor;
  } else {
    addMapGround(doc.id, doc.groundColor, doc.gridColor);
    if (doc.outerWalls) addOuterWalls(doc.id, 0x464646);
  }
  for (const b of doc.boxes) addAdminMapShape(doc.id, b);
  if (doc.baseMap === 'empty' || !MAP_GROUPS[doc.id]._skyColor) MAP_GROUPS[doc.id]._skyColor = doc.skyColor;
}

function loadAdminCustomMaps() {
  try {
    const docs = JSON.parse(localStorage.getItem(ADMIN_CUSTOM_MAP_STORE) || '[]');
    adminCustomMaps = Array.isArray(docs) ? docs.map(safeAdminMapDoc) : [];
  } catch (e) {
    adminCustomMaps = [];
  }
  for (const doc of adminCustomMaps) {
    listMap(doc.baseMap).then(() => planAdminCustomMap(doc)).catch(e => console.warn('[admin map]', doc.name, e));
  }
}

function saveAdminCustomMaps() {
  try { localStorage.setItem(ADMIN_CUSTOM_MAP_STORE, JSON.stringify(adminCustomMaps)); } catch (e) {}
}

function upsertAdminCustomMap(docLike) {
  const doc = planAdminCustomMap(docLike);
  const i = adminCustomMaps.findIndex(m => m.id === doc.id);
  if (i >= 0) adminCustomMaps[i] = doc;
  else adminCustomMaps.push(doc);
  saveAdminCustomMaps();
  return doc;
}

loadAdminCustomMaps();
