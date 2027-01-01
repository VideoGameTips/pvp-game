// Drivable vehicles and manned guns on Vastlands: F gets in and out, 9 swaps first / third person, left click is the main gun, right click the
// second one. Each vehicle is dealt random weapons every time it spawns, has its own hit points, and comes back after it is destroyed.
// The models are public/vehicle-models.js and emplacement-models.js (plus artillery-cannon.js); the server holds the vehicle HP that real players shoot at (server.js, VEHICLE_HP).
(() => {
'use strict';
const JEEP_SIZE = 1.5;   // (next to a standing soldier the model at its own size read as a toy)
let MAP = 'vastlands';
const PI = Math.PI, TAU = PI * 2, RESPAWN_MS = 25000;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ── the stat tables ────────────────────────────────────────────────────
// dmg per round · splash [radius m, damage] · ms between rounds · mag · reload ms
const GUNS = {
  vh_avenger:    { name: 'Avenger Rotary Cannon', dmg: 55, ms: 65, mag: 300, reload: 6000, speed: 260, color: 0xffcc77, size: .1, spread: .008, sound: 'gau19' },
  vh_mg:         { name: '.50 Cal Machine Gun', dmg: 40,  ms: 100,  mag: 150, reload: 3000, speed: 230, color: 0xffcc55, size: .09,  spread: .007, sound: 'mmg' },
  vh_minigun:    { name: 'Minigun',             dmg: 16,  ms: 35,   mag: 400, reload: 4000, speed: 220, color: 0xffaa33, size: .06,  spread: .02,  sound: 'm134' },
  vh_gl:         { name: 'Grenade Machine Gun', dmg: 60,  ms: 300,  mag: 40,  reload: 4000, speed: 150, color: 0x88aa55, size: .14,  spread: .012, sound: 'grenade_launcher', splash: [5, 50], arc: .6, kind: 'grenade' },
  vh_autocannon: { name: '30 mm Autocannon',    dmg: 75,  ms: 160,  mag: 120, reload: 4000, speed: 220, color: 0xffdd88, size: .14,  spread: .004, sound: 'gau19' },
  vh_rockets:    { name: 'Rocket Pod',          dmg: 120, ms: 280,  mag: 14,  reload: 6000, speed: 220, color: 0xff7722, size: .16,  spread: .012, sound: 'rpg', splash: [6, 80], kind: 'rocket' },
  vh_torpedo:    { name: 'Torpedo',             dmg: 320, ms: 1400, mag: 6,  reload: 7000, speed: 100, color: 0x99ffee, size: .3,   spread: 0,    sound: 'rpg', splash: [8, 200], kind: 'rocket', flight: 9000 },
  vh_missile:    { name: 'Heavy Missiles',      dmg: 250, ms: 900,  mag: 4,   reload: 8000, speed: 240, color: 0xffaa33, size: .22,  spread: 0,    sound: 'rpg', splash: [10, 160], kind: 'rocket', flight: 4500 },
  vh_rail:       { name: 'Rail Cannon',         dmg: 220, ms: 1300, mag: 8,   reload: 5000, speed: 320, color: 0x88ccff, size: .12,  spread: 0,    sound: 'railgun', kind: 'slug' },
  vh_cannon:     { name: '120 mm Tank Cannon',  dmg: 320, ms: 2500, mag: 30,  reload: 5000, speed: 230, color: 0xffbb55, size: .24,  spread: .002, sound: 'rpg', splash: [7, 180],  arc: .25, kind: 'rocket', flight: 7000,  big: true },
  vh_howitzer:   { name: '155 mm Howitzer',     dmg: 350, ms: 3500, mag: 12,  reload: 8000, speed: 130, color: 0xffbb55, size: .32,  spread: .003, sound: 'rpg', splash: [14, 220], arc: .8,  kind: 'grenade', flight: 18000, big: true, indirect: true },
  vh_fieldgun:   { name: '105 mm Field Gun',    dmg: 999, ms: 1800, mag: 20,  reload: 5000, speed: 140, color: 0xffcc66, size: .24,  spread: .004, sound: 'rpg', splash: [9, 999],  arc: .8,  kind: 'grenade', flight: 18000, big: true, indirect: true },
  vh_flak:       { name: 'Quad 20 mm Flak',     dmg: 35,  ms: 45,   mag: 400, reload: 4500, speed: 240, color: 0xffee88, size: .09,  spread: .012, sound: 'gau19' },
};
const RAM = 'vh_ram';
// hp · half [width, length, height] for bumping and aiming · eye = first person (low: where it goes when you look down, or your own turret would be in the way) · cam = [back, up] third person
// mount: how fast the gun turns and how far it tips (lift: how far it comes up and forward when it tips far down, see tipGun) · alt: what the right button does · ground: how it drives · stand: where the gunner is seen
const KINDS = {
  jeep:    { name: 'Gun Jeep', hp: 600,  eye: [0, 3.0, 1.3],     cam: [11, 3.4], half: [1.25, 2.75, 2.6], alt: 'zoom', stand: [0, 1.1, 1.15],
             mount: { traverse: 9, elev: [-.3, .9] },
             ground: { accel: 13, brake: 32, top: 30, rev: 10, turn: 1.9, pivot: false, climb: 1.3, hull: [-1.75, 0, 1.75], wide: 1.25, wheel: .57 },
             slots: [['vh_mg', 'vh_minigun', 'vh_gl', 'vh_autocannon', 'vh_rockets', 'vh_rail']] },
  bike:    { name: 'Dirt Bike', hp: 220,  eye: [0, 1.75, .25],    cam: [7, 2.4],  half: [.5, 1.2, 1.5],  alt: 'gun', stand: [0, -.28, .28], small: true, shots: [[0, 1.2, -1.3]],
             ground: { accel: 22, brake: 30, top: 42, rev: 6, turn: 2.4, pivot: false, climb: 2.4, hull: [-.8, 0, .8], wide: .45, wheel: .42 },
             slots: [['vh_mg', 'vh_minigun']] },
  snow:    { name: 'Snowmobile', hp: 280,  eye: [0, 1.8, .3],      cam: [7.5, 2.5], half: [.7, 1.45, 1.5], alt: 'gun', stand: [0, -.22, .35], small: true, shots: [[0, 1.15, -1.5]],
             ground: { accel: 18, brake: 26, top: 35, rev: 6, turn: 2.1, pivot: false, climb: 2.1, hull: [-1, 0, 1], wide: .65, wheel: .3 },
             slots: [['vh_mg', 'vh_minigun']] },
  // rides on a cushion of air: as happy on the sea as on the beach (Island War)
  sub:     { name: 'Submarine', hp: 1400, eye: [0, 6.5, -.4],   cam: [23, 6],   half: [2.1, 8, 4.6], alt: 'zoom', shots: [[0, 1.2, -9]], floats: -2.6,
             build: () => buildSub(), drive: (v, dt, I) => driveSub(v, dt, I), how: 'WASD sail · Space up · Shift dive · click torpedo · F out', howTouch: 'Stick to sail · FIRE torpedo',
             slots: [['vh_torpedo']] },
  hover:   { name: 'Hovercraft', hp: 700,  eye: [0, 3.1, -.2],     cam: [13, 4.4], half: [2.5, 4.3, 3.4], alt: 'zoom', shots: [[0, 2.68, -4.2]], floats: -.5, build: () => buildHovercraft(),
             how: 'WASD drive · click fire · 9 camera · F out', howTouch: 'Stick to drive · FIRE shoots',
             ground: { accel: 14, brake: 22, top: 30, rev: 9, turn: 1.5, pivot: false, climb: 1.2, hull: [-3.2, 0, 3.2], wide: 2.1, wheel: .5 },
             slots: [['vh_mg']] },
  // no guns: it is for getting there first (and for running people over)
  hatch:   { name: 'Panda GT', hp: 600,  eye: [0, 2.3, .22],     cam: [11, 3.2], half: [1.34, 2.86, 2.02], alt: 'none', shots: [[0, .9, -2.9]],
             how: 'WASD drive · 9 camera · F out', howTouch: 'Stick to drive',
             ground: { accel: 22, brake: 40, top: 50, rev: 12, turn: 2.1, pivot: false, climb: 1.4, hull: [-2.13, 0, 2.13], wide: 1.18, wheel: .48 },
             slots: [] },
  tank:    { name: 'Battle Tank', hp: 2500, eye: [.55, 1.75, .55], low: [.32, 1.5, -1.75], cam: [13, 4],   half: [1.95, 3.6, 2.5], alt: 'gun',
             mount: { traverse: 1.1, elev: [-.64, .4], lift: [.5, .5] },
             ground: { accel: 7, brake: 14, top: 17, rev: 7, turn: .8, pivot: true, climb: 1.4, hull: [-2.5, 0, 2.5], wide: 1.75, wheel: .42 },
             slots: [['vh_cannon'], ['vh_mg', 'vh_minigun']] },
  heli:    { name: 'Transport Helicopter', hp: 900,  top: 45,  climb: 14, eye: [.5, 2.1, -3.2],  cam: [18, 4.5], half: [1.5, 4.5, 3.4], alt: 'gun', shots: [[0, .55, -3.6], [1.7, 1.0, -1.4]],
             slots: [['vh_mg', 'vh_minigun', 'vh_gl'], ['vh_rockets', 'vh_gl']] },
  gunheli: { name: 'Attack Helicopter', hp: 1400, top: 55,  climb: 16, eye: [0, 2.55, -2.9],  cam: [21, 5],   half: [1.6, 6, 3.8],   alt: 'gun', shots: [[0, .55, -6.6], [2.6, 1.2, -1.2]],
             slots: [['vh_autocannon', 'vh_minigun', 'vh_mg'], ['vh_rockets', 'vh_missile']] },
  jet:     { name: 'Fighter Jet', hp: 1000, top: 220, eye: [0, 4.15, -5.05], cam: [30, 7],   half: [3, 9, 4],       alt: 'gun', shots: [[0, 2.6, -10.5], [3.2, 1.7, -1.5]],
             slots: [['vh_autocannon', 'vh_minigun'], ['vh_missile', 'vh_rockets']] },
  a10:     { name: 'A-10 Thunderbolt II', hp: 1800, top: 145, takeoff: 42, stall: 38, turn: .72, accel: 24, eye: [0, 3.6, -5.1], cam: [29, 8], camo: [0x6d7468, 0x3c4438, 0x9aa096, .7], half: [8.8, 8.8, 5.2], alt: 'gun', shots: [[-.18, 1.82, -8.9], [3.5, 1.05, -1.4]],
             slots: [['vh_avenger'], ['vh_missile']] },
  osprey:  { name: 'V-22 Osprey', hp: 1600, top: 50, cruiseTop: 125, climb: 15, stall: 38, turn: .65, accel: 22, eye: [0, 3.3, -5.8], cam: [32, 10], camo: [0x7b868c, 0x485258, 0xaab2b6, .65],
             how: 'WASD fly · Space up · Ctrl down · V switches to plane flight · F out', howTouch: 'Stick to fly · JUMP up · CROUCH down · SWITCH changes how it flies', half: [8, 6.8, 5.7], alt: 'gun', shots: [[0, 1.2, -6.4]],
             slots: [['vh_mg']] },
  howitzer:{ name: 'Howitzer', hp: 700,  eye: [-1.05, 1.75, .9], cam: [11, 4.5], half: [1.6, 2.6, 1.8], alt: 'arc', fixed: true, stand: [-1.05, -.34, .9],
             mount: { traverse: .7, elev: [0, 1.25] }, slots: [['vh_howitzer']] },
  cannon:  { name: 'Artillery Cannon', hp: 550,  eye: [-.7, 1.45, 1.25], cam: [9, 3.4],  half: [1.3, 2.0, 1.6], alt: 'arc', fixed: true, stand: [-.7, -.73, 1.25],
             mount: { traverse: 1.1, elev: [.087, 1.135] }, slots: [['vh_fieldgun']] },
  aagun:   { name: 'Anti-Aircraft Gun', hp: 450,  eye: [0, 1.66, .55],    cam: [9, 3.6],  half: [1.3, 1.3, 2.0], alt: 'zoom', fixed: true, stand: [0, -.4, .75],
             mount: { traverse: 2.8, elev: [-.65, 1.45] }, slots: [['vh_flak']] },
  mgnest:  { name: 'Machine Gun Nest', hp: 350,  eye: [0, .38, .75],     cam: [7, 2.6],  half: [1.65, 1.65, 1.1], alt: 'zoom', fixed: true, stand: [0, -1.32, .8],
             mount: { traverse: 4, elev: [-.35, .6] }, slots: [['vh_mg', 'vh_minigun', 'vh_gl']] },
};
// Which pad each team gets: [kind, x, z] as seen from the team that spawns at +z (the other side is the same, turned round)
const PADS = [
  ['jeep', -24, 228], ['jeep', 24, 228], ['bike', -20, 214], ['bike', 20, 214], ['snow', -28, 214], ['snow', 28, 214], ['tank', -35, 232], ['tank', 35, 232], ['tank', 0, 248], ['heli', -52, 244], ['gunheli', 52, 244], ['hatch', -18, 184],
  ['howitzer', -30, 268], ['cannon', 30, 266], ['aagun', 74, 224], ['mgnest', -44, 184], ['mgnest', 58, 112],
];
const jetKind = kind => kind === 'jet' || kind === 'a10' || !!KINDS[kind]?.wings;
const fixedWing = v => (jetKind(v.kind) && !v.hover) || (v.kind === 'osprey' && v.cruise && v.tilt >= .95);

// The guns join the game's own tables, so bullets, blasts, damage numbers and the kill feed treat them like any other weapon.
function addGun(id, g) {
  GUNS[id] = g;
  SPECIAL_PROJECTILE_SPECS[id] = { id, name: g.name, type: g.kind === 'rocket' ? 'Rocket' : g.kind === 'grenade' ? 'Grenade' : 'Vehicle Gun', bulletSpeed: g.speed, bulletColor: g.color,
    bulletSize: g.size, flightMs: g.flight || 3500, bigBoom: !!g.big, ...(g.splash ? { splashRadius: g.splash[0] } : {}), ...(g.arc ? { arcShot: true, arcGravity: g.arc } : {}) };
  if (g.kind) PROJECTILE_KIND_BY_ID[id] = g.kind;
  CLIENT_WEAPON_DAMAGE[id] = g.dmg;
  if (g.splash) CLIENT_WEAPON_DAMAGE[id + '_splash'] = g.splash[1];
}
for (const [id, g] of Object.entries(GUNS)) addGun(id, g);
// Aircraft that live in their own file (public/air-wing.js) add themselves here, each with its own place on the flight line.
// `wings: true` = flies like a plane; `drive(v, dt, input, api)` = its own flight code; `keys`, `aim`, `anim`, `foot` are optional.
const AIR_PADS = [['jet', -36, 310], ['osprey', -50, 310], ['a10', -71, 310]];   // the inner end of the flight line
function addAircraft(kind, def) {
  if (built || KINDS[kind]) return console.warn('aircraft not added (too late, or the name is taken):', kind);
  for (const [id, g] of Object.entries(def.guns || {})) addGun(id, g);
  KINDS[kind] = def;
  AIR_PADS.push([kind, ...def.pad]);
}
CLIENT_WEAPON_DAMAGE[RAM] = 100;

// ── meshes ─────────────────────────────────────────────────────────────
// The models are made of hundreds of little parts. Whatever never moves by itself is glued to the nearest thing that does (what `refs`
// names) or to the hull, one piece per kind of paint, so ten vehicles stay cheap. Plain colours that shine about alike (rubber, seats, dark
// metal) go in one piece together and keep their colours in its points; what can be repainted or has a picture stays apart.
const isPlain = m => m.type === 'MeshStandardMaterial' && !m.map && !m.userData.paint && !m.transparent && !m.vertexColors && !(m.emissive.getHex() && m.emissiveIntensity);
const paintOf = (m, shadow, order) => (isPlain(m) ? ['plain', m.metalness > .5, m.side, m.flatShading, shadow, order] : [m.type, m.color?.getHex(), m.roughness, m.metalness, m.map?.uuid, m.opacity, m.side, m.blending, m.vertexColors, m.flatShading, m.emissive?.getHex(), m.emissiveIntensity, !!m.userData.paint, shadow, order]).join();
function compact(root, refs) {
  const moves = new Set([root]), piles = new Map();
  const note = (o, depth) => { if (!o || depth > 3) return; if (o.isObject3D) moves.add(o); else if (typeof o === 'object') for (const v of Object.values(o)) note(v, depth + 1); };
  note(refs, 0);
  root.updateMatrixWorld(true);
  (function sort(o, holder) {
    if (!o.visible && o !== root) return;                                    // (hidden for now: it may be wanted later)
    if (moves.has(o)) holder = o;
    for (const c of [...o.children]) sort(c, holder);
    if (!o.isMesh || o.isInstancedMesh || o.children.length || moves.has(o) || Array.isArray(o.material) || Object.keys(o.userData).length) return;
    const key = holder.uuid + paintOf(o.material, o.castShadow, o.renderOrder), pile = piles.get(key) || piles.set(key, { holder, list: [] }).get(key);
    pile.list.push(o);
  })(root, root);
  for (const { holder, list } of piles.values()) {
    if (list.length < 2) continue;
    const { castShadow, renderOrder } = list[0], home = holder.matrixWorld.clone().invert(), plain = isPlain(list[0].material);
    let { material } = list[0];
    if (plain) { material = material.clone(); material.color.set(0xffffff); material.vertexColors = true; }
    const one = new THREE.Mesh(PVP_DRAW.join(list.map(m => ({ geometry: m.geometry, matrix: home.clone().multiply(m.matrixWorld), tint: plain ? m.material.color : null })), { uv: !!material.map, color: !!material.vertexColors }), material);
    Object.assign(one, { castShadow, receiveShadow: true, renderOrder });
    for (const m of list) { m.removeFromParent(); m.geometry.dispose(); }
    holder.add(one);
  }
}
const M = {};
function mats() {
  if (M.dark) return M;
  M.dark = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: .5, metalness: .7 });
  M.steel = new THREE.MeshStandardMaterial({ color: 0x5c646a, roughness: .45, metalness: .8 });
  M.olive = new THREE.MeshStandardMaterial({ color: 0x4a5434, roughness: .7, metalness: .3 });
  M.glow = new THREE.MeshBasicMaterial({ color: 0x66bbff });
  return M;
}
function part(parent, geo, mat, x, y, z, rx = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; parent.add(m); return m; }
const bx = (p, m, sx, sy, sz, x, y, z) => part(p, new THREE.BoxGeometry(sx, sy, sz), m, x, y, z);
const tube = (p, m, r, len, x, y, z) => part(p, new THREE.CylinderGeometry(r, r, len, 10), m, x, y, z, PI / 2);
// The jeep's pintle gun: it looks like whatever it was dealt.
function buildTurret(id) {
  const m = mats(), yaw = new THREE.Group(), pitch = new THREE.Group(), spin = new THREE.Group();
  part(yaw, new THREE.CylinderGeometry(.09, .13, .75, 10), m.dark, 0, -.38, 0);
  part(yaw, new THREE.CylinderGeometry(.34, .34, .05, 18), m.olive, 0, -.72, 0);
  yaw.add(pitch); pitch.add(spin);
  for (const sx of [-1, 1]) bx(pitch, m.olive, .3, .34, .04, sx * .27, .04, -.18);       // the gun shield
  if (id === 'vh_minigun') {
    bx(pitch, m.steel, .22, .2, .36, 0, 0, .05);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; tube(spin, m.dark, .022, .85, Math.cos(a) * .065, Math.sin(a) * .065, -.55); }
    for (const z of [-.4, -.92]) tube(spin, m.steel, .1, .04, 0, 0, z);
  } else if (id === 'vh_gl') {
    bx(pitch, m.olive, .24, .26, .5, 0, 0, .02); tube(pitch, m.dark, .08, .5, 0, .02, -.45); tube(pitch, m.steel, .095, .08, 0, .02, -.68);
    tube(pitch, m.olive, .17, .2, .26, -.02, 0);
  } else if (id === 'vh_rockets') {
    bx(pitch, m.olive, .62, .34, .8, 0, .08, -.1);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) tube(pitch, m.dark, .055, .06, -.21 + i * .14, .01 + j * .14, -.52);
  } else if (id === 'vh_rail') {
    bx(pitch, m.steel, .26, .24, .45, 0, 0, .1);
    for (const sy of [-.07, .07]) bx(pitch, m.dark, .07, .05, 1.2, 0, sy, -.7);
    for (let i = 0; i < 5; i++) bx(pitch, m.glow, .11, .06, .04, 0, 0, -.3 - i * .2);
  } else if (id === 'vh_autocannon') {
    bx(pitch, m.olive, .3, .28, .55, 0, 0, .05); tube(pitch, m.steel, .065, .6, 0, 0, -.5); tube(pitch, m.dark, .04, .8, 0, 0, -1.05); bx(pitch, m.dark, .13, .1, .14, 0, 0, -1.45);
  } else {
    bx(pitch, m.steel, .18, .2, .5, 0, 0, .05); tube(pitch, m.dark, .032, .9, 0, .02, -.62); tube(pitch, m.dark, .05, .2, 0, .02, -.34);
    bx(pitch, m.olive, .18, .2, .24, .2, -.05, .05);
  }
  return { yaw, pitch, spin };
}
// The two little ones are built here, out of plain shapes. Front is -z, like everything else.
function buildSmall(kind) {
  const root = new THREE.Group(), refs = { wheels: [], steer: [] };
  const paint = new THREE.MeshLambertMaterial({ color: kind === 'bike' ? 0xd8432f : 0x2f6fc4 }), black = new THREE.MeshLambertMaterial({ color: 0x17181b }),
    metal = new THREE.MeshLambertMaterial({ color: 0xaab0b6 }), glass = new THREE.MeshLambertMaterial({ color: 0x9fd0e8, transparent: true, opacity: .45 });
  paint.userData.paint = true;
  const add = (to, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; to.add(m); return m; };
  const box = (to, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => add(to, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
  const rod = (to, mat, r, len, x, y, z, rx = 0, ry = 0, rz = 0) => add(to, new THREE.CylinderGeometry(r, r, len, 8), mat, x, y, z, rx, ry, rz);
  const group = (to, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; };
  if (kind === 'bike') {
    const wheel = (to, x, y, z) => {
      const w = group(to, x, y, z);
      add(w, new THREE.TorusGeometry(.33, .1, 8, 20), black, 0, 0, 0, 0, PI / 2);
      rod(w, metal, .07, .2, 0, 0, 0, 0, 0, PI / 2);
      for (let i = 0; i < 4; i++) box(w, metal, .025, .6, .025, 0, 0, 0, i * PI / 4);
      refs.wheels.push(w);
    };
    const fork = group(root, 0, 0, -.72); refs.steer.push(fork);
    wheel(fork, 0, .42, -.08);
    for (const x of [-.12, .12]) rod(fork, metal, .035, .95, x, .84, .05, .32);
    box(fork, paint, .2, .06, .55, 0, .9, -.14, .12);                     // front mudguard
    box(fork, paint, .26, .26, .08, 0, 1.2, .12, .3);                     // number plate
    rod(fork, black, .028, .8, 0, 1.36, .2, 0, 0, PI / 2);                // handlebars
    wheel(root, 0, .42, .72);
    box(root, metal, .3, .34, .5, 0, .55, 0);                             // engine
    for (let i = 0; i < 4; i++) box(root, black, .36, .03, .4, 0, .44 + i * .08, -.04);
    box(root, paint, .34, .26, .6, 0, .93, -.2, -.1);                     // tank
    box(root, black, .28, .12, .78, 0, .94, .42, .06);                    // seat
    box(root, paint, .22, .07, .5, 0, .99, .82, .25);                     // rear mudguard
    for (const x of [-.13, .13]) box(root, metal, .05, .07, .72, x, .5, .4, .14);        // swing arm
    rod(root, metal, .06, .85, .21, .6, .55, PI / 2 - .2);                // exhaust
    box(root, black, .08, .08, .42, 0, 1.13, -.72);                       // the gun on the bars
    rod(root, metal, .03, .5, 0, 1.15, -1.05, PI / 2);
  } else {
    for (const x of [-.48, .48]) {
      const leg = group(root, x, 0, -.95); refs.steer.push(leg);
      box(leg, black, .18, .07, 1.25, 0, .06, -.1); box(leg, black, .18, .07, .34, 0, .15, -.82, .5);   // ski, with its nose turned up
      rod(leg, metal, .04, .5, 0, .33, .05);
    }
    box(root, black, .62, .34, 1.35, 0, .3, .5);                          // the track
    for (const z of [-.05, .5, 1.05]) { const w = group(root, 0, .24, z); rod(w, metal, .17, .66, 0, 0, 0, 0, 0, PI / 2); box(w, black, .68, .06, .3, 0, 0, 0); refs.wheels.push(w); }
    box(root, paint, .9, .34, .95, 0, .64, -.6);                          // hood
    box(root, paint, .7, .2, .5, 0, .6, -1.2, .3);
    box(root, glass, .66, .36, .05, 0, 1.0, -.55, -.55);                  // windshield
    for (const x of [-.4, .4]) box(root, paint, .14, .2, 1.3, x, .55, .45);              // running boards
    box(root, black, .36, .2, 1.05, 0, .78, .55);                         // seat
    box(root, paint, .4, .24, .18, 0, .86, 1.15);
    rod(root, metal, .035, .45, 0, .98, -.28, -.4);
    rod(root, black, .028, .74, 0, 1.18, -.19, 0, 0, PI / 2);             // handlebars
    box(root, black, .08, .08, .4, 0, 1.12, -1.0);                        // the gun
    rod(root, metal, .03, .5, 0, 1.14, -1.32, PI / 2);
  }
  return { group: root, refs };
}
// ── smooth bodywork for the cars ──
let gtEnv = null;
function gtSky() {                                       // a little sky-and-ground for the paint and glass to mirror
  if (gtEnv) return gtEnv;
  const face = stops => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
    stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
  };
  const side = face([[0, '#5f8fd0'], [.42, '#eef6ff'], [.5, '#ffffff'], [.54, '#6d6a55'], [1, '#2e2c24']]),
    top = face([[0, '#7fb0ee'], [1, '#5f8fd0']]), under = face([[0, '#38352b'], [1, '#2a2820']]);
  gtEnv = new THREE.CubeTexture([side, side, top, under, side, side]);
  gtEnv.colorSpace = THREE.SRGBColorSpace; gtEnv.needsUpdate = true;
  return gtEnv;
}
// a smooth curve through [z, value] points
function gtCurve(pts) {
  return z => {
    let i = 0;
    while (i < pts.length - 2 && z > pts[i + 1][0]) i++;
    const [z0, v0] = pts[i], [z1, v1] = pts[i + 1], t = clamp((z - z0) / (z1 - z0), 0, 1);
    const slope = j => { const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
    const h = z1 - z0, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * h * slope(i) + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * h * slope(i + 1);
  };
}
// Skin closed rings (one per station), shade it all smooth, then hand each face to the material `pick` names
function gtLoft(add, stations, ring, pick, mats) {
  const rings = stations.map(ring), n = rings[0].length, m = stations.length;
  const pos = [], index = [];
  rings.forEach((r, i) => r.forEach(([x, y]) => pos.push(x, y, stations[i])));
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = a + n, c = i * n + (k + 1) % n, d = c + n;
    index.push(a, b, c, b, d, c);
  }
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); whole.setIndex(index); whole.computeVertexNormals();
  const nor = whole.attributes.normal.array, out = mats.map(() => ({ p: [], n: [] }));
  for (let f = 0; f < index.length; f += 3) {
    const q = Math.floor(f / 6), i = Math.floor(q / n), k = q % n, to = out[pick((stations[i] + stations[i + 1]) / 2, k)];
    for (let j = 0; j < 3; j++) { const v = index[f + j] * 3; to.p.push(pos[v], pos[v + 1], pos[v + 2]); to.n.push(nor[v], nor[v + 1], nor[v + 2]); }
  }
  whole.dispose();
  out.forEach((o, i) => {
    if (!o.p.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(o.p.length / 3 * 2), 2));
    add(g, mats[i]);
  });
}
// The Panda GT: a boxy two-tone coupe in the style of an 80s Japanese one (our own car: no maker's badge or lettering).
// White over black, pop-up headlamps, a hatch at the back. Closed, so the driver is out of sight.
function buildPandaCar() {
  const root = new THREE.Group(), refs = { wheels: [], steer: [] };
  const env = gtSky();
  const shiny = o => new THREE.MeshPhysicalMaterial({ envMap: env, ...o });
  const white = shiny({ color: 0xe9ebee, metalness: .1, roughness: .3, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: .55 }),
    coal = shiny({ color: 0x0d0e11, metalness: .3, roughness: .28, clearcoat: 1, clearcoatRoughness: .08 }),
    glass = shiny({ color: 0x0c1218, metalness: .7, roughness: .04, envMapIntensity: 1.3 }),
    black = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: .7, metalness: .15, side: THREE.DoubleSide }),
    tyre = new THREE.MeshStandardMaterial({ color: 0x151618, roughness: .9, metalness: 0 }),
    chrome = shiny({ color: 0xdfe3e8, metalness: 1, roughness: .2 }),
    iron = shiny({ color: 0x6d7278, metalness: .9, roughness: .45 }),
    lamp = new THREE.MeshBasicMaterial({ color: 0xfff6d8 }), tail = new THREE.MeshBasicMaterial({ color: 0xe8211a }), amber = new THREE.MeshBasicMaterial({ color: 0xff9a18 });
  const add = (to, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; to.add(m); return m; };
  const skin = (geo, mat) => add(root, geo, mat);
  const rod = (mat, r, len, x, y, z, rx = 0, ry = 0, rz = 0) => add(root, new THREE.CapsuleGeometry(r, len, 6, 14), mat, x, y, z, rx, ry, rz);
  // a box with its edges rounded off
  const soft = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, r = .03) => {
    const b = Math.min(r, w / 2.2, h / 2.2, d / 2.2), a = w / 2 - b, c = h / 2 - b, s = new THREE.Shape();
    s.moveTo(-a, -c); s.lineTo(a, -c); s.lineTo(a, c); s.lineTo(-a, c); s.lineTo(-a, -c);
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return add(root, g, mat, x, y, z, rx, ry, rz);
  };

  // ── the body ──
  const WHEEL_Y = .43, AXLES = [-1.5, 1.45], ARCH = .52;
  const wide = gtCurve([[-2.45, .99], [-2.36, 1.07], [-2.0, 1.1], [0, 1.1], [2.0, 1.11], [2.34, 1.08], [2.45, 1.02]]),
    belt = gtCurve([[-2.45, .88], [-2.34, .95], [-1.5, 1.05], [-.9, 1.09], [0, 1.1], [1.45, 1.13], [2.3, 1.15], [2.45, 1.1]]),
    floor = gtCurve([[-2.45, .36], [-2.25, .27], [2.1, .27], [2.45, .38]]);
  const arch = z => AXLES.reduce((h, a) => Math.abs(z - a) < ARCH ? Math.max(h, WHEEL_Y + Math.sqrt(ARCH * ARCH - (z - a) * (z - a))) : h, floor(z));
  const half = z => {
    const w = wide(z), yb = floor(z), ya = arch(z), low = (v, gap) => Math.max(v, ya + gap);
    const y6 = low(.74, .05), y5 = Math.max(low(.9, .075), y6 + .02), top = Math.max(belt(z), y5 + .09);
    return [[0, top + .035], [.34 * w, top + .032], [.64 * w, top + .02], [.82 * w, top + .006], [.91 * w, top - .008], [.955 * w, top - .03], [.985 * w, top - .065],
      [w, y5], [1.004 * w, y6], [1.012 * w, low(.7, .035)], [1.004 * w, low(.66, .03)], [.99 * w, low(.45, .02)], [.955 * w, ya], [.66 * w, ya], [.64 * w, yb], [0, yb]];
  };
  const full = h => h.concat(h.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
  const stations = [];
  for (let i = 0; i <= 140; i++) stations.push(-2.45 + 4.9 * i / 140);
  for (const a of AXLES) for (const e of [-1, 1]) for (const d of [.002, .012, .03]) stations.push(a + e * (ARCH - d), a + e * (ARCH + d));
  stations.sort((a, b) => a - b);
  const H = half(0).length, RING = 2 * H - 2, UNDER = H - 4;
  // white above the waist, black below it, matt underneath
  gtLoft(skin, stations, z => full(half(z)), (z, k) => { const j = k < RING / 2 ? k : RING - 1 - k; return j >= UNDER ? 2 : j >= 8 ? 1 : 0; }, [white, coal, black]);
  for (const [z, face] of [[-2.45, -1], [2.45, 1]]) {
    const r = full(half(z)), p = [], cy = .66;
    for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length]; p.push(0, cy, z, ...(face < 0 ? [a[0], a[1], z, b[0], b[1], z] : [b[0], b[1], z, a[0], a[1], z])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
    add(root, g, face < 0 ? white : coal);
  }
  const deck = z => belt(z) + .035;

  // ── the cabin ──
  const roof = gtCurve([[-.98, 1.08], [-.42, 1.57], [-.26, 1.69], [-.08, 1.74], [.35, 1.76], [.95, 1.74], [1.14, 1.69], [1.98, 1.24], [2.12, 1.15]]);
  const cabin = z => {
    const lo = belt(z) - .02, hi = Math.max(roof(z), lo + .05), rise = clamp((hi - lo) / .66, 0, 1), wb = 1.0, wt = wb - .17 * rise, at = t => lo + (hi - lo) * t;
    return [[0, hi + .012], [.5 * wt, hi + .008], [.82 * wt, hi - .006], [.95 * wt, at(.955)], [wt, at(.9)], [wt + (wb - wt) * .45, at(.5)], [wt + (wb - wt) * .86, at(.1)], [wb, lo], [0, lo]];
  };
  const cabinRing = z => { const h = cabin(z); return h.concat(h.slice(1, -1).reverse().map(([x, y]) => [-x, y])); };
  const panes = [];
  for (let i = 0; i <= 124; i++) panes.push(-.98 + 3.1 * i / 124);
  const CR = 2 * cabin(0).length - 2;
  gtLoft(skin, panes, cabinRing, (z, k) => {
    const j = k < CR / 2 ? k : CR - 1 - k;
    if (j === 2 || j === 3) return 0;                                   // pillars and the edge of the roof
    if (z > -.24 && z < 1.1 && j < 2) return 0;                         // roof
    if (z > .5 && z < .6 && j < 7) return 1;                            // black post behind the door window
    if (z > 1.3 && z < 1.56 && j > 3 && j < 7) return 0;                // the thick rear pillar
    if (j >= 6) return 1;                                               // black trim round the foot of the glass
    return 2;
  }, [white, coal, glass]);
  for (const x of [-.45, .3]) rod(black, .012, .62, x, deck(-1) + .06, -.94, 0, 0, PI / 2 - .06);        // wipers
  soft(coal, 1.72, .06, .26, 0, 1.25, 2.08, -.12);                                   // lip spoiler at the foot of the hatch

  // ── the nose: pop-up headlamps, up ──
  for (const s of [-1, 1]) {
    const x = s * .72, y = deck(-2.1);
    soft(white, .46, .2, .26, x, y + .07, -2.1, 0, 0, 0, .05);
    soft(black, .4, .15, .03, x, y + .085, -2.235);
    soft(lamp, .33, .09, .03, x, y + .085, -2.25, 0, 0, 0, .02);
    soft(amber, .26, .09, .05, s * .82, .7, -2.47);                                  // indicators
  }
  soft(black, 1.14, .14, .06, 0, .73, -2.46);                                        // grille slot
  for (const y of [.71, .76]) rod(iron, .008, 1.05, 0, y, -2.5, 0, 0, PI / 2);
  soft(coal, 2.24, .24, .26, 0, .52, -2.45, 0, 0, 0, .09);                           // front bumper
  soft(black, 1.5, .12, .12, 0, .33, -2.46, 0, 0, 0, .04);
  soft(white, .5, .15, .03, 0, .5, -2.59, 0, 0, 0, .012);                            // blank number plate

  // ── the tail ──
  soft(black, 2.0, .28, .06, 0, .9, 2.455);
  for (const s of [-1, 1]) { soft(tail, .52, .17, .04, s * .68, .91, 2.49); soft(amber, .16, .17, .045, s * .33, .91, 2.492); }
  soft(coal, 2.24, .24, .24, 0, .59, 2.45, 0, 0, 0, .09);                            // rear bumper
  soft(white, .5, .15, .03, 0, .6, 2.585, 0, 0, 0, .012);
  add(root, new THREE.CylinderGeometry(.09, .09, .34, 24, 1, true), chrome, -.66, .39, 2.4, PI / 2);
  add(root, new THREE.TorusGeometry(.09, .016, 10, 28), chrome, -.66, .39, 2.57);

  // ── the flanks ──
  for (const s of [-1, 1]) {
    rod(black, .03, 1.78, s * 1.115, .7, -.02, PI / 2);                              // rubbing strip
    soft(coal, .1, .16, 1.9, s * 1.05, .31, -.02, 0, 0, 0, .04);                     // sill
    rod(black, .025, .1, s * 1.05, 1.17, -.68, 0, 0, s * -1.15);                     // mirror
    soft(white, .2, .15, .13, s * 1.19, 1.22, -.68, 0, 0, 0, .05);
    soft(glass, .16, .11, .02, s * 1.19, 1.22, -.61);
    soft(black, .03, .05, .2, s * 1.108, .96, .34);                                  // door handle
    rod(black, .006, .34, s * 1.113, .9, .5);                                        // door shut lines
    rod(black, .006, .36, s * 1.113, .9, -.82);
  }

  // ── wheels: eight spokes ──
  const tread = [[.27, -.17], [.36, -.195], [.41, -.185], [.432, -.15], [.438, -.09], [.438, .09], [.432, .15], [.41, .185], [.36, .195], [.27, .17]].map(([r, y]) => new THREE.Vector2(r, y));
  for (const x of [-.95, .95]) for (const z of AXLES) {
    const out = Math.sign(x), hub = new THREE.Group(); hub.position.set(x, WHEEL_Y, z); root.add(hub);
    const wheel = new THREE.Group(); hub.add(wheel); refs.wheels.push(wheel);
    if (z < 0) refs.steer.push(hub);
    add(wheel, new THREE.LatheGeometry(tread, 40), tyre, 0, 0, 0, 0, 0, PI / 2);
    add(wheel, new THREE.CylinderGeometry(.29, .29, .34, 36, 1, true), black, 0, 0, 0, 0, 0, PI / 2);
    add(wheel, new THREE.TorusGeometry(.278, .024, 10, 40), chrome, out * .185, 0, 0, 0, PI / 2);
    add(wheel, new THREE.CircleGeometry(.28, 36), black, -out * .09, 0, 0, 0, out * PI / 2);
    add(wheel, new THREE.CylinderGeometry(.2, .2, .035, 36), iron, out * .04, 0, 0, 0, 0, PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, spoke = add(wheel, new THREE.CapsuleGeometry(.024, .18, 4, 10), chrome, out * .17, Math.cos(a) * .165, Math.sin(a) * .165, a);
      spoke.scale.x = 1.3;
    }
    add(wheel, new THREE.CylinderGeometry(.075, .09, .07, 24), chrome, out * .185, 0, 0, 0, 0, PI / 2);
    add(wheel, new THREE.SphereGeometry(.038, 16, 10), black, out * .222, 0, 0);
  }
  for (const part of root.children) { part.position.multiplyScalar(1.12); part.scale.multiplyScalar(1.12); }   // the whole car, a size up
  return { group: root, refs };
}
function buildMesh(kind) {
  const at = stock.findIndex(made => made.kind === kind);
  return at < 0 ? makeMesh(kind) : stock.splice(at, 1)[0];
}
// The models a map wants are made while the map itself is, behind its bar: sixty in one go, on the way in, stopped the page for two seconds.
const stock = []; let stockOf = '';      // for which map
function* stockUp(id) {
  const custom = MAP_GROUPS[id]?.userData.vehiclePads, twice = list => [...list, ...list].map(pad => pad[0]);
  if (stock.length || (built && MAP === id) || !(custom || id === 'vastlands')) return;
  stockOf = id;
  const kinds = (custom ? custom(KINDS).map(pad => pad[0]) : [...twice(PADS), ...twice(AIR_PADS), ...(window.PVP_BASES?.pads() || []).map(pad => pad[0])]).filter(kind => KINDS[kind]);
  for (const [i, kind] of kinds.entries()) {
    const { g, refs } = makeMesh(kind), scheme = custom ? i % CAMOS.length : schemeOf(kind, i), coat = KINDS[kind].camo || CAMOS[scheme];
    if (coat) camoUp(g, coat);
    stock.push({ kind, g, refs }); yield (i + .5) / kinds.length;
    lowPoly({ kind, scheme, g }); yield (i + 1) / kinds.length;
  }
}
const schemeOf = (kind, i) => KINDS[kind].camo ? 0 : (i * 5 + (i >> 3) + 1) % CAMOS.length;   // no two alike: picked by their number, so that everybody sees the same one
function makeMesh(kind) {
  let made;
  const custom = KINDS[kind].build;
  if (custom) made = custom();
  else if (kind === 'cannon') { const { root, yaw, pitch, slide, muzzle } = PVP_ARTILLERY.build(); made = { group: root, refs: { yaw, pitch, slide, muzzles: [muzzle] } }; }
  else if (kind === 'bike' || kind === 'snow') made = buildSmall(kind);
  else if (kind === 'hatch') made = buildPandaCar();
  else if (kind === 'a10' || kind === 'osprey') made = PVP_AIRCRAFT_MODELS.build(kind);
  else made = (['tank', 'howitzer', 'aagun', 'mgnest'].includes(kind) ? PVP_EMPLACEMENT_MODELS : PVP_VEHICLE_MODELS).build(kind);
  const g = new THREE.Group(), refs = made.refs;
  g.add(made.group); g.rotation.order = 'YXZ';
  if (kind === 'jeep') made.group.scale.setScalar(JEEP_SIZE);
  if (kind === 'heli') for (const b of refs.blades) b.children.forEach(c => { if (c.isGroup) c.rotation.z = -.09; });
  for (const f of refs.flames || []) f.outer.visible = f.inner.visible = false;
  compact(made.group, refs);
  return { g, refs };
}

// the submarine (Island War): a long rounded hull, a tower with a periscope, planes and a screw at the back
function buildSub() {
  const group = new THREE.Group();
  const mat = (color, roughness = .5, metalness = .35) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const skin = mat(0x39434b), dark = mat(0x22282e, .6), band = mat(0xe0862e), brass = mat(0xb08d46, .35, .7), glass = mat(0x8fd4f0, .1, .4);
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  add(new THREE.CapsuleGeometry(1.7, 12.6, 10, 24), skin, 0, 1.7, 0, PI / 2);                                  // the hull
  add(new THREE.TorusGeometry(1.71, .07, 8, 32), band, 0, 1.7, -5.4); add(new THREE.TorusGeometry(1.71, .07, 8, 32), band, 0, 1.7, 5.4);
  add(new THREE.CylinderGeometry(1, 1.15, 2.3, 24), skin, 0, 4.2, -.6).scale.set(.75, 1, 1.7);                  // the tower
  add(new THREE.CylinderGeometry(.82, .9, .2, 24), dark, 0, 5.42, -.6).scale.set(.75, 1, 1.7);
  add(new THREE.CylinderGeometry(.09, .09, 1.7, 12), dark, -.35, 6.3, .35); add(new THREE.SphereGeometry(.17, 16, 10), glass, -.35, 7.15, .25);
  add(new THREE.CylinderGeometry(.05, .05, 1.1, 10), dark, .4, 6, .7);
  for (const x of [-.78, .78]) for (const z of [-1.4, -.6, .2]) add(new THREE.SphereGeometry(.14, 12, 8), glass, x, 4.4, z);   // portholes
  add(new THREE.BoxGeometry(3.6, .14, .8), dark, 0, 4.3, -.9);                                                  // planes on the tower
  add(new THREE.BoxGeometry(5.6, .18, 1.3), dark, 0, 1.7, 6.6); add(new THREE.BoxGeometry(.18, 3.6, 1.3), dark, 0, 1.9, 6.8);   // tail fins
  add(new THREE.CylinderGeometry(.18, .26, .7, 12), brass, 0, 1.7, 8.2, PI / 2);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; add(new THREE.BoxGeometry(.34, 1.15, .07), brass, Math.sin(a) * .55, 1.7 + Math.cos(a) * .55, 8.35, 0, .5, -a); }
  return { group, refs: { wheels: [], steer: [] } };
}
// the hovercraft (Island War): a fat rubber skirt it rides on over sea and sand alike, a deck, a windscreen and two big fans
function buildHovercraft() {
  const group = new THREE.Group();
  const mat = (color, roughness = .55, metalness = .2) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const rubber = mat(0x1d2023, .85, .05), paintwork = mat(0x6f8794), trim = mat(0xf0a63a), dark = mat(0x33383d), glass = mat(0x7fc4e8, .15, .4);
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; group.add(o); return o; };
  // a rounded outline w wide and l long, h thick with soft edges, its underside at y
  const hull = (w, l, h, y, edge, m) => {
    const x = w / 2 - edge, z = l / 2 - edge, rad = Math.min(x, z) * .85, s = new THREE.Shape();
    s.moveTo(-x + rad, -z); s.lineTo(x - rad, -z); s.quadraticCurveTo(x, -z, x, -z + rad); s.lineTo(x, z - rad); s.quadraticCurveTo(x, z, x - rad, z);
    s.lineTo(-x + rad, z); s.quadraticCurveTo(-x, z, -x, z - rad); s.lineTo(-x, -z + rad); s.quadraticCurveTo(-x, -z, -x + rad, -z);
    const geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(.01, h - edge * 2), bevelEnabled: true, bevelThickness: edge, bevelSize: edge, bevelSegments: 5, curveSegments: 20 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, y + edge, 0);
    return add(geo, m, 0, 0, 0);
  };
  hull(5, 8.6, 1.5, 0, .55, rubber);
  hull(4.3, 7.8, .45, 1.35, .14, paintwork);
  hull(4.42, 7.92, .1, 1.52, .04, trim);
  hull(2.6, 2.7, 1.5, 1.75, .35, paintwork).position.z = 1.1;                       // the cabin
  add(new THREE.BoxGeometry(2.2, .55, .06), glass, 0, 2.75, -.27);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(.06, .5, 1.6), glass, s * 1.31, 2.7, 1.1);
  add(new THREE.BoxGeometry(1.7, .5, .08), glass, 0, 2.3, -1.15).rotation.x = -.5;    // the driver's windscreen
  for (const s of [-1, 1]) {                                                         // the fans, in their ducts
    add(new THREE.TorusGeometry(.95, .16, 14, 36), dark, s * 1.08, 2.75, 3.15);
    add(new THREE.CylinderGeometry(.22, .22, .5, 18), trim, s * 1.08, 2.75, 3.1).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.2, 1.7, .05), dark, s * 1.08, 2.75, 3.15).rotation.z = i * Math.PI / 4;
    add(new THREE.BoxGeometry(.22, .95, .5), paintwork, s * 1.08, 2.1, 3.15);
    add(new THREE.BoxGeometry(.08, 1.5, .5), trim, s * 1.08, 2.75, 3.75);             // rudders
  }
  add(new THREE.CylinderGeometry(.12, .16, .8, 14), dark, 0, 2.15, -2.5);            // the bow gun
  add(new THREE.BoxGeometry(.4, .3, .8), dark, 0, 2.65, -2.6);
  add(new THREE.CylinderGeometry(.06, .06, 1.3, 10), dark, 0, 2.68, -3.5).rotation.x = Math.PI / 2;
  return { group, refs: { wheels: [] } };
}

// ── state ──────────────────────────────────────────────────────────────
let fleet = [], onMap = false, built = false, wasCounting = false, mine = null, third = false, shotNo = 0, sentAt = 0, hpShown = '', range = 0;
const trig = [false, false];
const viewCam = new THREE.PerspectiveCamera(70, 1, .12, 6500);
const T = (x, z) => (MAP_TERRAIN[MAP] ? MAP_TERRAIN[MAP](x, z) : 0);
// The sea (Island War has one): its height, what rides on it and what it is over the head of
const sea = () => MAP_TERRAIN[MAP]?.water ?? -1e9;
const rests = (kind, x, z) => { const f = KINDS[kind].floats; return f == null ? T(x, z) : Math.max(T(x, z), sea() + f); };
const over = (x, z) => Math.max(T(x, z), sea());                          // the ground, or the sea where that is higher: aircraft stay above it
const swamps = (x, z) => T(x, z) < sea() - 1.3;
const _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion();
const look = () => new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
const near = (x, z, r) => wallColliders.filter(b => b.max.x > x - r && b.min.x < x + r && b.max.z > z - r && b.min.z < z + r && !b._vehicle && !b.rampStair);
// The land, or one of the tall ramps and decks on the mountains if we are up at its height (public/mountain-bases.js)
function surf(x, z, y) {
  let h = T(x, z);
  for (const r of MAP_TERRAIN[MAP].ramps || []) {
    const along = (x - r.x0) * r.ux + (z - r.z0) * r.uz;
    if (along < -.1 || along > r.run + .1 || Math.abs((x - r.x0) * -r.uz + (z - r.z0) * r.ux) > r.halfW) continue;
    const top = r.y0 + Math.max(0, Math.min(r.rise, along * r.tan));
    if (top > h && top <= y + 2) h = top;
  }
  return h;
}
// What a vehicle stands on: the land, or a roof / deck it is already level with
function floorAt(list, x, z, y) {
  let h = surf(x, z, y);
  for (const b of list) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.max.y > h && b.max.y <= y + .9) h = b.max.y;
  return h;
}
// Is a disc of radius r at (x, z), y..y+tall, inside something solid? (The hidden stairs under the hillsides don't count.)
function blocked(list, x, z, r, y, tall) {
  return list.some(b => x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r
    && b.max.y > y + .8 && b.min.y < y + tall && b.max.y > T(x, z) + .7);
}

// The gun that turns with your look: a jeep's pintle or a nest's tripod carries whatever it was dealt; the others have their own barrel
function fitTurret(v, id) {
  if (v.turret) v.turret.yaw.parent.remove(v.turret.yaw);
  v.turret = buildTurret(id);
  const muzzle = new THREE.Object3D(); muzzle.position.z = -1.15; v.turret.pitch.add(muzzle);
  if (v.kind === 'jeep') { v.turret.yaw.position.set(0, 2.45, .15); v.g.add(v.turret.yaw); v.mount = { yaw: v.turret.yaw, pitch: v.turret.pitch, muzzles: [muzzle] }; }
  else { v.turret.yaw.children[1].visible = false; v.refs.yaw.add(v.turret.yaw); v.mount = { yaw: v.refs.yaw, pitch: v.turret.pitch, muzzles: [muzzle] }; }
}
function deal(v) {
  const taken = [];
  v.guns = KINDS[v.kind].slots.map(pool => {
    const free = pool.filter(id => !taken.includes(id)), id = free[Math.floor(Math.random() * free.length)];
    taken.push(id);
    return { id, ammo: GUNS[id].mag, last: 0, acc: GUNS[id].ms, reloadAt: 0 };
  });
  v.high = false; v.kick = 0;
  if (v.kind === 'jeep' || v.kind === 'mgnest') fitTurret(v, v.guns[0].id);
  else if (v.refs.pitch) v.mount = { yaw: v.refs.yaw, pitch: v.refs.pitch, slide: v.refs.slide, muzzles: v.refs.muzzles };
  if (v.mount) { v.mount.yaw.rotation.y = 0; tipGun(v, v.kind === 'howitzer' ? .25 : v.kind === 'cannon' ? .3 : 0); }
  if (v.kind === 'gunheli') {
    const rails = v.guns[1].id === 'vh_missile';
    for (const p of v.refs.rocketPods) p.visible = !rails;
    for (const p of v.refs.missileRails) p.visible = rails;
  }
}
function collider(v) {
  if (v.box) { const i = wallColliders.indexOf(v.box); if (i >= 0) wallColliders.splice(i, 1); v.box = null; }
  if (mine === v || v.dead || v.tumble || !onMap) return;
  const [hx, hz, h] = KINDS[v.kind].half, c = Math.abs(Math.cos(v.yaw)), s = Math.abs(Math.sin(v.yaw)), ex = c * hx + s * hz, ez = s * hx + c * hz;
  v.box = new THREE.Box3(new THREE.Vector3(v.x - ex, v.y, v.z - ez), new THREE.Vector3(v.x + ex, v.y + h, v.z + ez));
  v.box._vehicle = true; v.box.tall = true;   // (standable up a mountain too)
  wallColliders.push(v.box);
}
function place(v) {
  const r = v.ride;                                                       // (how it sits on its springs: vehicle-ride.js)
  v.g.position.set(v.x, v.y + (r?.sink || 0), v.z); v.g.rotation.set(v.pitch + (r?.nod || 0), v.yaw, v.roll + (r?.tip || 0)); v.g.updateMatrixWorld(true);
}
// Nose-up and lean from the land under the wheels; `ease`: how far of the way in one go
function settle(v, ease = 1) {
  const [hx, hz] = KINDS[v.kind].half, s = Math.sin(v.yaw), c = Math.cos(v.yaw);
  const float = KINDS[v.kind].floats, on = (x, z) => (float == null ? surf(x, z, v.y) : Math.max(surf(x, z, v.y), sea() + float));
  const f = on(v.x - s * hz, v.z - c * hz), b = on(v.x + s * hz, v.z + c * hz), r = on(v.x + c * hx, v.z - s * hx), l = on(v.x - c * hx, v.z + s * hx);
  v.pitch += (clamp(Math.atan2(f - b, 2 * hz), -1, 1) - v.pitch) * ease; v.roll += (clamp(Math.atan2(r - l, 2 * hx), -.5, .5) - v.roll) * ease;
}
function home(v) {
  release(v);
  detail(v, true);
  v.x = v.home.x; v.z = v.home.z; v.yaw = v.home.yaw; v.y = v.home.y ?? rests(v.kind, v.x, v.z);
  v.speed = v.vx = v.vz = v.vy = 0; v.air = false; v.rotor = 0; v.dead = false; v.deadUntil = 0; v.driver = null; v.tumble = null;
  v.cruise = false; v.tilt = 0; v.steer = v.drift = 0; v.ride = null; v.boom = undefined; v.net = null;
  for (const n of v.refs.nacelles || []) n.rotation.x = 0;
  if (v.refs.gearNose) v.refs.gearNose.visible = true;
  for (const gear of v.refs.gearMain || []) gear.g.visible = true;
  v.hp = KINDS[v.kind].hp; v.pitch = v.roll = 0;
  v.hover = !!KINDS[v.kind].vtol; v.cobra = 0; v.cobraAt = 0; v.bombMode = 0; v.bayUntil = 0; v.hold = undefined;
  if (KINDS[v.kind].ground || KINDS[v.kind].fixed) settle(v);
  if (KINDS[v.kind].fixed) { v.pitch *= .5; v.roll *= .5; }
  deal(v); v.g.visible = true; place(v); collider(v);
}
// The flattest clear patch near where a vehicle is wanted (a jet also wants a run of open ground ahead of it)
function findSpot(kind, tx, tz, yaw, taken, tight) {
  const [hx, hz] = KINDS[kind].half, r = Math.max(hx, hz) + 1.5, runway = jetKind(kind) && !tight ? 220 : 0, reach = tight ? 8 : jetKind(kind) ? 130 : 48, step = tight ? 2 : jetKind(kind) ? 16 : 5;
  let best = null, score = Infinity;
  for (let dx = -reach; dx <= reach; dx += step) for (let dz = -reach; dz <= reach; dz += step) {
    const x = tx + dx, z = tz + dz;
    if (taken.some(p => Math.hypot(p.x - x, p.z - z) < p.r + r + 2)) continue;
    const mid = T(x, z), list = near(x, z, r);
    let bump = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) bump = Math.max(bump, Math.abs(T(x + i * r, z + j * r) - mid));
    let sc = Math.max(0, bump - 1) * 30 + bump * 3 + Math.hypot(dx, dz) * .6;
    if (sc >= score) continue;
    if (list.some(b => b.max.y > mid + .8 && b.min.x < x + r && b.max.x > x - r && b.min.z < z + r && b.max.z > z - r)) continue;
    if (runway && treeAt(x, mid + 2, z, 4)) continue;
    for (let d = 4; d <= runway; d += 8) {
      const px = x - Math.sin(yaw) * d, pz = z - Math.cos(yaw) * d;
      const ground = T(px, pz), obstructed = blocked(near(px, pz, 10), px, pz, 4, ground, 5) || treeAt(px, ground + 2, pz, 4);
      if (d < 90 && (obstructed || Math.abs(ground - mid) > 5)) { sc = Infinity; break; }
      sc += Math.abs(ground - mid) * .8 + (obstructed ? 200 : 0);
    }
    if (sc < score) { score = sc; best = { x, z, r }; }
  }
  return best || { x: tx, z: tz, r };
}
// Camouflage is painted by the shader from the shape itself (a few of the models have no texture coordinates to paint on)
const CAMOS = [null,                                              // as it left the factory
  [0xc2a36b, 0x8a6a42, 0xdcc99a], [0xdfe4e6, 0x8d979e, 0x4d565c], [0x7d8288, 0x494e55, 0xb4b9be],   // desert, snow, town
  [0x3f6a2e, 0x223a1c, 0x6b5630], [0x2c3440, 0x14181f, 0x45526a], [0x8a5a2b, 0x4a2c18, 0xb8862f],   // jungle, night, autumn
  [0x5c6640, 0x1f2119, 0x8b7a4e], [0x9a3d2c, 0x3b1d18, 0xd0a060]];                                   // woodland, red rock
const NOISE = `float camoHash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float camoNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(camoHash(i), camoHash(i + vec3(1,0,0)), f.x), mix(camoHash(i + vec3(0,1,0)), camoHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(camoHash(i + vec3(0,0,1)), camoHash(i + vec3(1,0,1)), f.x), mix(camoHash(i + vec3(0,1,1)), camoHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
const camoMats = new WeakMap();                                    // (a material's coats go when it goes)
function camoMat(mat, scheme) {
  const coats = camoMats.get(mat) || camoMats.set(mat, new Map()).get(mat);
  let m = coats.get(scheme);
  if (m) return m;
  m = mat.clone(); m.map = null; m.vertexColors = false; m.color.set(scheme[0]); m.userData = { avg: scheme[0] };
  const u = { camoA: { value: new THREE.Color(scheme[1]) }, camoB: { value: new THREE.Color(scheme[2]) }, camoK: { value: scheme[3] || 1 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'varying vec3 vCamo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCamo = position;');
    sh.fragmentShader = 'varying vec3 vCamo;\nuniform vec3 camoA;\nuniform vec3 camoB;\nuniform float camoK;\n' + NOISE + sh.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n  if (camoNoise(vCamo * camoK * 1.3) > .57) diffuseColor.rgb = camoA;\n  if (camoNoise(vCamo * camoK * 1.9 + 17.3) > .64) diffuseColor.rgb = camoB;');
  };
  m.customProgramCacheKey = () => 'vehicle-camo';
  coats.set(scheme, m);
  return m;
}
// Far off, a vehicle is one plain mesh in its own colours: a hundred of them at forty to eighty meshes each was what made this map crawl.
const FULL_WITHIN = 90, loCache = new Map(), texAvg = new Map();
let loMat = null;
function averageOf(tex) {
  let c = texAvg.get(tex);
  if (c) return c;
  c = new THREE.Color(1, 1, 1);
  try { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d'); x.drawImage(tex.image, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; c.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); } catch (e) {}
  texAvg.set(tex, c);
  return c;
}
function lowPoly(v) {
  const key = v.kind + ':' + (v.scheme || 0);
  let geo = loCache.get(key);
  if (!geo) {
    v.g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(v.g.matrixWorld).invert(), at = new THREE.Matrix4(), one = new THREE.Matrix4(), nm = new THREE.Matrix3();
    const p = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color(), pos = [], nor = [], col = [];
    const add = (o, matrix) => {
      const mat = Array.isArray(o.material) ? o.material[0] : o.material, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, N = g.attributes.normal, C = mat.vertexColors && g.attributes.color;
      if (!P || !N) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (g.boundingSphere.radius * matrix.getMaxScaleOnAxis() < (KINDS[v.kind].small ? .1 : .42)) return;            // bolts, links and knobs: nothing at this range
      if (mat.userData.avg !== undefined) c.set(mat.userData.avg); else { c.copy(mat.color || c.setScalar(.5)); if (mat.map?.image) c.multiply(averageOf(mat.map)); }
      nm.getNormalMatrix(matrix);
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(matrix); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
        if (C) col.push(c.r * C.getX(i), c.g * C.getY(i), c.b * C.getZ(i)); else col.push(c.r, c.g, c.b);
      }
    };
    const walk = o => {
      if (!o.visible) return;
      if (o.isMesh && o.material && !(Array.isArray(o.material) ? o.material[0] : o.material).transparent) {
        at.multiplyMatrices(inv, o.matrixWorld);
        if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, one); add(o, one.premultiply(at)); }
        else add(o, at);
      }
      for (const k of o.children) walk(k);
    };
    for (const k of v.g.children) walk(k);
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo = thinOut(geo, KINDS[v.kind].small ? .06 : .16); loCache.set(key, geo);
  }
  loMat = loMat || new THREE.MeshLambertMaterial({ vertexColors: true });
  return new THREE.Mesh(geo, loMat);
}
// Nobody in it: the plain model throws its shadow, in one stroke in place of up to eighty
function plainShadow(v, on) {
  if (!on) { v.g.remove(v.shade); v.shade = null; for (const o of v.sunny) o.castShadow = true; return; }
  v.lo = v.lo || lowPoly(v); v.shade = onlyShadow(new THREE.Mesh(v.lo.geometry, loMat)); v.sunny = [];
  v.g.traverse(o => { if (o.isMesh && o.castShadow) { v.sunny.push(o); o.castShadow = false; } });
  v.g.add(v.shade);
}
const putAway = () => fleet.flatMap(v => v.parts || []);             // (map-loader.js: the graphics card meets them before you walk up to one)
// Swap between the real model and the plain one. The real parts leave the scene altogether, so nothing walks through them.
function detail(v, full) {
  if (full === !v.parts) return;
  if (full) { v.g.remove(v.lo); v.g.add(...v.parts); v.parts = null; return; }
  if (v.shade) plainShadow(v, false);
  v.lo = v.lo || lowPoly(v);
  v.parts = v.g.children.slice(); v.g.remove(...v.parts); v.g.add(v.lo);
}
function camoUp(root, scheme) { root.traverse(o => { if (o.isMesh && o.material?.userData?.paint) o.material = camoMat(o.material, scheme); }); }
function add(kind, home_) {
  const { g, refs } = buildMesh(kind), v = { i: fleet.length, kind, type: 'veh', vv: true, mapName: MAP, g, refs, home: home_, pad: home_, pilotedBy: null, sentAt: 0, seen: 0 };
  v.scheme = MAP_GROUPS[MAP]?.userData.vehiclePads ? v.i % CAMOS.length : schemeOf(kind, v.i);
  const coat = KINDS[kind].camo || CAMOS[v.scheme];
  if (coat) camoUp(g, coat);
  scene.add(g); fleet.push(v); home(v);
}
function build() {
  built = true;
  const customPads = MAP_GROUPS[MAP]?.userData.vehiclePads;
  if (customPads) { for (const [kind, x, z, yaw, y] of customPads(KINDS)) if (KINDS[kind]) add(kind, { x, z, yaw, y }); return; }
  const taken = [];
  // the flight line's places are spoken for before anything else looks for a parking spot
  for (const side of [1, -1]) for (const [kind, x, z] of AIR_PADS) taken.push({ x: side * x, z: side * z, r: Math.max(...KINDS[kind].half.slice(0, 2)) + 1.5 });
  if (AIR_PADS.length) for (const side of [1, -1]) for (const x of [-52, -92, -140, -192]) for (const z of [322, 372, 422]) taken.push({ x: side * x, z: side * z, r: 28 });   // (and nothing else parks on the airfield)
  for (const side of [1, -1]) {
    const facing = side > 0 ? 0 : PI;                      // toward the middle of the valley
    for (const [kind, dx, tz] of PADS) {
      const yaw = jetKind(kind) ? facing + PI : facing, spot = findSpot(kind, side * dx, side * tz, yaw, taken, kind === 'hatch');
      taken.push(spot); add(kind, { x: spot.x, z: spot.z, yaw });
    }
  }
  // the flight line (public/vast-maps.js flattens the airfield under it): everyone exactly where their file says, nose down the runway
  for (const side of [1, -1]) for (const [kind, x, z] of AIR_PADS) add(kind, { x: side * x, z: side * z, yaw: side > 0 ? PI : 0 });
  // and what is parked on the mountain outposts (public/mountain-bases.js): kept right where the outpost wants it
  for (const [kind, x, z, yaw, y] of window.PVP_BASES?.pads() || []) {          // (y: it waits on the deck of a tall ramp)
    const spot = y === undefined ? findSpot(kind, x, z, yaw, taken, true) : { x, z, r: 5 };
    taken.push(spot); add(kind, { x: spot.x, z: spot.z, yaw, y });
  }
  // a dirt bike beside every third outpost vehicle; on the high ground it is a snowmobile instead
  fleet.filter(f => f.home.y === undefined && (f.kind === 'jeep' || f.kind === 'tank') && Math.abs(f.home.z) > 280).forEach((f, n) => {
    if (n % 2) return;
    const kind = T(f.home.x, f.home.z) > 30 ? 'snow' : 'bike', spot = findSpot(kind, f.home.x + 9, f.home.z + 6, f.home.yaw, taken, false);
    taken.push(spot); add(kind, { x: spot.x, z: spot.z, yaw: f.home.yaw });
  });
}
// Another map: this one's vehicles go for good (a hundred of them are 100 MB); they are made again behind the bar if you come back
function scrap() {
  for (const v of fleet) {
    release(v, false); v.dead = true; collider(v); scene.remove(v.g);
    for (const root of [v.g, ...(v.parts || [])]) root.traverse(o => { if (o.isMesh && o.geometry !== v.lo?.geometry) { o.geometry.dispose(); for (const m of [].concat(o.material)) if (m !== loMat) m.dispose(); } });
  }
  fleet = []; built = false;
}
// Their map has been taken down (map-loader.js): they are as heavy as the map itself, so they go with it, and those that were made for it and never used.
function mapGone(id) {
  if (id === stockOf) stock.length = 0;
  if (id !== MAP || !built || onMap) return;
  scrap();
  if (!stock.length) { for (const plain of loCache.values()) plain.dispose(); loCache.clear(); }      // (their plain copies for far away)
}
function reset() {
  if (mine) leave();
  if (!built) return;
  for (const v of fleet) { v.home = v.pad; home(v); }              // a new round: back on the pads
}

// ── getting in and out ─────────────────────────────────────────────────
function nearest() {
  if (!onMap || mine || isDead || !gameStarted) return null;
  const p = camera.position;
  let best = null, dist = 3;
  for (const v of fleet) {
    if (v.dead || v.tumble || v.driver || v.bot || Math.abs(p.y - 1.65 - v.y) > 3.5) continue;
    const [hx, hz] = KINDS[v.kind].half, dx = p.x - v.x, dz = p.z - v.z, c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    const d = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - hx), Math.max(0, Math.abs(dx * s + dz * c) - hz));
    if (d < dist && reachable(v, p.x, p.y, p.z)) { dist = d; best = v; }
  }
  return best;
}
// Is there no wall between its middle and that spot? (its own box does not count)
const reachable = (v, x, y, z) => { const at = _a.set(v.x, v.y + Math.min(1.4, KINDS[v.kind].half[2] * .7), v.z); return !wallColliders.some(b => !b._vehicle && lineHits(b, at.x, at.y, at.z, x, y, z)); };
const _line = new THREE.Ray(), _on = new THREE.Vector3();
function lineHits(b, x1, y1, z1, x2, y2, z2) {
  const far = _line.direction.set(x2 - x1, y2 - y1, z2 - z1).length();
  if (far < .1 || b.containsPoint(_line.origin.set(x1, y1, z1))) return false;
  _line.direction.divideScalar(far);
  return !!_line.intersectBox(b, _on) && _on.distanceTo(_line.origin) < far;
}
// Where somebody who gets out stands: beside it if there is room, a step further, or on its roof. Never in a wall or on the far side of one.
function beside(v) {
  const [hx, hz, h] = KINDS[v.kind].half, c = Math.cos(v.yaw), s = Math.sin(v.yaw), list = near(v.x, v.z, 30), r = .45;
  for (const gap of [1.2, 2.6, 5]) for (const [lx, lz] of [[-hx - gap, 0], [hx + gap, 0], [0, hz + gap], [0, -hz - gap], [-hx - gap, hz + gap], [hx + gap, hz + gap], [-hx - gap, -hz - gap], [hx + gap, -hz - gap]]) {
    const x = v.x + c * lx + s * lz, z = v.z - s * lx + c * lz, y = floorAt(list, x, z, v.y + 1);
    if (Math.abs(y - v.y) > 4 || blocked(list, x, z, r, y, 1.8) || !reachable(v, x, y + 1, z)) continue;
    if (fleet.some(f => f !== v && f.box && x > f.box.min.x - r && x < f.box.max.x + r && z > f.box.min.z - r && z < f.box.max.z + r && y < f.box.max.y && y + 1.8 > f.box.min.y)) continue;
    return [x, y, z];
  }
  return [v.x, v.dead ? floorAt(list, v.x, v.z, v.y + 1) : v.y + h + .05, v.z];
}
const told = {};
// A line that names the F key names yours instead, if you moved it
const withYourKey = line => { const own = keyLabel(keyBoundTo('interact')); return own === 'F' ? line : t(line).replace(/\bF\b/, own); };
function enter(v) {
  detail(v, true);
  mine = v; v.pilotedBy = 'player'; collider(v);
  pilotedVehicle = v;
  trig[0] = trig[1] = false; shooting = false; slamState = null; playerYVel = 0; window._mobileJump = false;
  if (isADS) setADS(false);
  if (jetKind(v.kind) || v.kind === 'osprey') { euler.y = v.yaw; euler.x = 0; camera.quaternion.setFromEuler(euler); }
  if (v.mount) { euler.y = v.yaw + v.mount.yaw.rotation.y; euler.x = 0; camera.quaternion.setFromEuler(euler); }
  const touch = isTouchUI(), K = KINDS[v.kind];
  const alt = K.alt === 'arc' ? 'right click high arc' : K.alt === 'zoom' ? 'right click zoom' : 'right click second gun';
  const how = K.how ? (touch ? K.howTouch : K.how) : K.fixed ? (touch ? 'Drag to aim · FIRE shoots' : `Aim with the mouse · click fire · ${alt} · 9 camera · F out`)
    : K.ground ? (touch ? 'Stick to drive · FIRE shoots' : `WASD drive · click fire · ${alt} · 9 camera · F out`)
    : jetKind(v.kind) ? (touch ? 'Stick up for throttle · look up to take off' : 'W throttle · look to steer · look up to take off · 9 camera · F out')
    : (touch ? 'Stick to fly · JUMP up · CROUCH down' : 'WASD fly · Space up · Ctrl down · click and right click fire · F out');
  if ((told[v.kind] = (told[v.kind] || 0) + 1) < 3) showAnnouncement(K.name, withYourKey(how), '#88ccff', K.how ? 4600 : 3400);      // (twice is enough)
}
// Put the player back on the ground beside it (or under it, out of the air)
function leave() {
  const v = mine;
  if (!v) return;
  const high = v.y - T(v.x, v.z) > 6 && !v.dead, spot = beside(v);
  mine = null; v.pilotedBy = null; pilotedVehicle = null; trig[0] = trig[1] = false;
  const jumped = high && flies(v) && !v.dead && !isDead;
  const stepOut = swamps(spot[0], spot[2]) ? Math.max(spot[1] + 1.65, Math.min(v.y + 3, sea() + .45)) : spot[1] + 1.65;   // (into the sea: you come out beside it, not on the bed)
  camera.position.set(spot[0], jumped ? v.y + 3 : stepOut, spot[2]); playerYVel = 0; slamState = null;
  if (jumped) { const vel = velocityOf(v); chuteOpen(clamp(vel.x * .3, -30, 30), clamp(vel.z * .3, -30, 30)); }
  camera.fov = baseFOV(); camera.updateProjectionMatrix();
  if (seated) seated.visible = false;
  if (marker) marker.visible = false;
  hud(null);
  if (!v.dead) {
    if (jumped) showAnnouncement('EJECTED', isTouchUI() ? 'Stick to steer' : 'WASD steer · Shift drop faster · Space slow down', '#88ccff', 2600);
    if (flies(v) && !v.tumble && (high || (fixedWing(v) && v.air))) crash(v, velocityOf(v), .25);      // nobody flying it
    if (KINDS[v.kind].ground) { v.speed = 0; settle(v); place(v); }
    collider(v);
  }
  send(v, false);
}
function send(v, on) {
  if (inLobby) return;
  socket.emit('vehState', { i: v.i, kind: v.kind, on, x: v.x, y: v.y, z: v.z, yaw: v.yaw, pitch: v.pitch, roll: v.roll,
    ty: v.mount ? v.mount.yaw.rotation.y : 0, tp: v.mount ? v.mount.pitch.rotation.x : 0, gun: v.guns[0]?.id, hp: Math.ceil(v.hp), dead: !!v.dead, cruise: !!v.cruise, tilt: v.tilt || 0 });
}
socket.on('vehState', d => {
  if (!d || !built) return;
  const v = fleet[d.i];
  if (!v || v.kind !== d.kind) return;
  if (v === mine) {                                                        // two got in at the same moment: everybody's game picks the same one of them
    if (!d.on || !d.id || d.id === myId || d.dead || String(d.id) > String(myId)) return;
    leave(); showAnnouncement('SOMEBODY ELSE GOT IT', 'They were in first', '#ffcc66', 1800);
  }
  if (d.dead) { if (!v.dead) wreck(v); return; }
  if (v.dead) home(v);
  v.hp = d.hp;
  if (v.kind === 'osprey') { v.cruise = d.cruise === true; v.tilt = Number.isFinite(d.tilt) ? clamp(d.tilt, 0, 1) : 0; }
  if (v.turret && v.guns[0].id !== d.gun && GUNS[d.gun]) { v.guns[0].id = d.gun; fitTurret(v, d.gun); }
  const driven = v.driver === d.id && d.on && Math.hypot(d.x - v.x, d.y - v.y, d.z - v.z) < 60;
  v.driver = d.on ? d.id : null; v.seen = performance.now(); v.rotor = d.on ? 17 : 0;
  v.net = { ...d, left: driven ? .12 : 0 };                                // (they come ten times a second: it glides from one to the next)
  if (!driven) { glide(v, 0); collider(v); }
});
const NET = [['x'], ['y'], ['z'], ['yaw', 1], ['pitch'], ['roll', 1]];
function glide(v, dt) {
  const d = v.net, k = d.left > dt ? dt / d.left : 1, to = (was, goal, round) => was + (round ? wrap(goal - was) : goal - was) * k;
  d.left -= dt;
  for (const [key, round] of NET) v[key] = to(v[key], d[key], round);
  if (v.mount) { v.mount.yaw.rotation.y = to(v.mount.yaw.rotation.y, d.ty, 1); tipGun(v, to(v.mount.pitch.rotation.x, d.tp)); }
  place(v);
  if (k === 1) v.net = null;
}

// ── explosions and crashes (what they look like: vehicle-blasts.js) ────
let treeGrid = null, treeCount = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
const FX = PVP_BLASTS, boom = FX.boom;
FX.ground = (x, z) => T(x, z);
// The trees out on the hills are only drawings to a walker; to an aircraft they are solid. Returns the one in the way, if any.
function treeAt(x, y, z, r) {
  const trees = MAP_TERRAIN[MAP]?.trees;
  if (!trees) return null;
  if (treeCount !== trees.length) {
    treeCount = trees.length; treeGrid = new Map();
    for (const t of trees) { const k = Math.floor(t[0] / 32) * 4096 + Math.floor(t[2] / 32); let list = treeGrid.get(k); if (!list) treeGrid.set(k, (list = [])); list.push(t); }
  }
  const cx = Math.floor(x / 32), cz = Math.floor(z / 32);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const t of treeGrid.get((cx + i) * 4096 + cz + j) || []) {
    const reach = r + 2.4 * t[3], dx = x - t[0], dz = z - t[2];
    if (dx * dx + dz * dz < reach * reach && y < t[1] + (t[4] === 2 ? 11.5 : 14.5) * t[3] && y > t[1] - 3) return t;
  }
  return null;
}
const slopeAt = (x, z) => Math.hypot(T(x + 4, z) - T(x - 4, z), T(x, z + 4) - T(x, z - 4)) / 8;
const velocityOf = v => (fixedWing(v)
  ? new THREE.Vector3(-Math.sin(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch), -Math.cos(v.yaw) * Math.cos(v.pitch)).multiplyScalar(v.speed)
  : new THREE.Vector3(v.vx || 0, v.vy || 0, v.vz || 0));
const flies = v => jetKind(v.kind) || v.kind === 'osprey' || v.kind === 'heli' || v.kind === 'gunheli';
// It has clipped something: from here it flips and cartwheels on its own until it hits hard enough to go up
function crash(v, vel, wild = 1) {
  if (v.tumble || v.dead) return;
  const side = Math.random() < .5 ? -1 : 1;
  v.tumble = { vel: vel.clone(), spin: [rnd(-3, 3) * wild, rnd(-1.5, 1.5) * wild, side * rnd(3.5, 7) * wild], t: 0, bounces: 0, trail: 0, from: vel.clone().setY(0).normalize() };
  v.air = true;
  collider(v);
  if (wild > .5) {
    const at = new THREE.Vector3(v.x, v.y + 2, v.z);
    FX.pieces(at, vel.clone().multiplyScalar(.4), 12, .8); FX.flame(at, 4, .3);
    spawnExplosion(at);
    if (mine === v) showAnnouncement('CRASHING', isTouchUI() ? 'Tap EXIT to eject' : withYourKey('Press F to eject!'), '#ff8866', 2400);
  }
}
function explode(v) {
  const rider = mine === v;
  wreck(v);
  if (!rider) { send(v, false); return; }
  leave();
  showAnnouncement('VEHICLE DESTROYED', 'It comes back in 25 seconds', '#ff8866', 2600);
  if (!isDead) applyBotDamageToPlayer('vh_explosion', null, 999);                        // you did not get out in time
}
function tumbleStep(v, dt) {
  const tb = v.tumble;
  tb.t += dt;
  tb.vel.y -= 20 * dt; tb.vel.multiplyScalar(Math.exp(-dt * .3));
  v.x += tb.vel.x * dt; v.y += tb.vel.y * dt; v.z += tb.vel.z * dt;
  v.pitch += tb.spin[0] * dt; v.yaw += tb.spin[1] * dt; v.roll += tb.spin[2] * dt;
  bound(v);
  const speed = tb.vel.length(), floor = T(v.x, v.z);
  if (v.y <= floor) {
    v.y = floor;
    if (slopeAt(v.x, v.z) > .5 || speed > 95 || tb.bounces >= 2 || tb.t > 5) { explode(v); return; }
    tb.bounces++; tb.vel.y = Math.abs(tb.vel.y) * .3 + 6; tb.vel.x *= .65; tb.vel.z *= .65;
    for (let i = 0; i < 3; i++) tb.spin[i] *= 1.2;
    const at = new THREE.Vector3(v.x, floor + 1, v.z);
    FX.dust(at, 14, 1.8, 13); FX.pieces(at, tb.vel.clone().multiplyScalar(.5), 7, .7);
    spawnExplosion(at);
    if (Math.hypot(tb.vel.x, tb.vel.z) < 10) { explode(v); return; }
  }
  if (tb.t > 9 || (speed > 30 && blocked(near(v.x, v.z, 10), v.x, v.z, 3, v.y, 4))) { explode(v); return; }
  if (speed > 25 && treeAt(v.x, v.y + 2, v.z, 3)) { tb.vel.x *= .9; tb.vel.z *= .9; tb.spin[2] *= 1.04; }
  if ((tb.trail -= dt) <= 0) {                                                           // burning as it goes
    tb.trail = .05;
    const at = new THREE.Vector3(v.x + rnd(-1.5, 1.5), v.y + 2, v.z + rnd(-1.5, 1.5));
    FX.flame(at, 1.2); FX.smoke(at, 1.5, 3, .6);
  }
  place(v);
}

// ── damage ─────────────────────────────────────────────────────────────
const BOOM_SIZE = { sub: 1.6, hover: 1.2, hatch: 1, bike: .6, snow: .7, jeep: 1, tank: 1.3, heli: 1.35, gunheli: 1.45, jet: 1.7, a10: 1.7, osprey: 1.8, howitzer: 1, cannon: .9, aagun: .9, mgnest: .7 };
function wreck(v) {
  v.dead = true; v.hp = 0; v.tumble = null; v.deadUntil = performance.now() + RESPAWN_MS; v.g.visible = false; v.driver = null;
  collider(v);
  boom(new THREE.Vector3(v.x, v.y + 1.5, v.z), BOOM_SIZE[v.kind] || KINDS[v.kind].boom || 1);
}
function destroy() {
  const v = mine;
  wreck(v); leave();
  showAnnouncement('VEHICLE DESTROYED', 'It comes back in 25 seconds', '#ff8866', 2600);
  if (!isDead) applyBotDamageToPlayer('vh_explosion', null, 40);
}
function damage(amount) {
  if (!mine || mine.tumble) return;
  mine.hp -= amount;
  const el = document.getElementById('vh-hud');
  if (el && amount >= 5) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
  if (mine.hp > 0) return;
  if (flies(mine) && mine.y - T(mine.x, mine.z) > 8) { mine.hp = 1; crash(mine, velocityOf(mine)); }   // shot out of the sky: it comes down first
  else destroy();
}
// Bots' shots, blasts and fire land on the armour, not on you
function absorb(amount) {
  if (!mine || isDead || !(amount > 0)) return false;
  damage(KINDS[mine.kind].stealth ? amount * .4 : amount);                  // (stealth: most of what is fired at it slides off)
  return true;
}
socket.on('vehicleHit', d => { if (d) damage(+d.dmg || 0); });
// Half shot to bits it smokes, near its end it burns: you can see from outside how it is doing
function hurtLook(v, dt) {
  const left = v.hp / KINDS[v.kind].hp;
  if (left > .4 || (v.smokes = (v.smokes || 0) + dt * (left < .18 ? 9 : 5)) < 1) return;
  v.smokes = 0;
  const [hx, hz, h] = KINDS[v.kind].half, back = hz * .5, at = new THREE.Vector3(v.x + Math.sin(v.yaw) * back + rnd(-hx, hx) * .3, v.y + h * .8, v.z + Math.cos(v.yaw) * back);
  FX.smoke(at, left < .18 ? .6 : .4, 2.2, .45);
  if (left < .18) FX.flame(at, .45, .35);
}
function hurtParked(v, amount) {
  v.hp -= amount;
  if (v.hp <= 0) wreck(v);
  send(v, false);
}
// One of your rounds met the box round a vehicle: its driver takes it (the server passes it to their armour), an empty one just takes damage
function struck(boxHit, b, at) {
  const v = fleet.find(f => f.box === boxHit);
  if (!v || v.dead) return;
  if (v.driver) emitHit(v.driver, b.id, b.weaponId, at.clone(), false);
  else if (v.bot) { showHitmarker('body'); shotBot(v, getClientWeaponDamage(b.weaponId), b.weaponId); }
  else hurtParked(v, getClientWeaponDamage(b.weaponId));
}
// Your explosions damage the empty ones standing nearby
const _on2 = new THREE.Vector3();
function blast(pos, radius, weaponId, all = false) {      // all: nothing is in its way and no armour is thick enough (the Tactical Nuke)
  const full = all ? 99999 : CLIENT_WEAPON_DAMAGE[weaponId + '_splash'] || getClientWeaponDamage(weaponId);
  for (const v of fleet) {
    if (v.dead || v === mine || v.driver || !v.box) continue;
    if (all && (Math.abs(v.y - pos.y) > radius * 2.4 || friendlyFireBlocked(v.bot?.body?.id, myId))) continue;
    const d = all ? Math.hypot(v.x - pos.x, v.z - pos.z) : v.box.distanceToPoint(pos);
    if (d > radius) continue;
    v.box.clampPoint(pos, _on2);
    if (!all && d > .3 && !openLine(pos.x, pos.y + .5, pos.z, _on2.x, _on2.y + .5, _on2.z)) continue;         // (like everybody else: not through a wall)
    const n = Math.round(full * (1 - .5 * d / radius));
    if (v.bot) shotBot(v, n, weaponId); else hurtParked(v, n);
  }
}
// A big shell throws up more than one fireball
function bigBoom(pos, radius) {
  for (let i = 1; i < 4; i++) inMatch(i * 70, () => spawnExplosion(pos.clone().add(new THREE.Vector3((Math.random() - .5) * radius * .7, .4 + Math.random() * 1.6, (Math.random() - .5) * radius * .7))));
}
const muzzleFlash = (at, size) => PVP_SPECKS.add('puff', { at, size, grow: 1.6, life: .07, color: 0xffd9a0, alpha: .9, glow: true });

// ── lock-on: your missiles pick the enemy nearest your aim as they leave, and steer after that one ──
const HOMES = { vh_missile: 2.8 };                                        // how fast it can turn, radians a second
const chasing = [];
const lockSpot = t => {
  if (t.v) return t.v.dead ? null : new THREE.Vector3(t.v.x, t.v.y + KINDS[t.v.kind].half[2] * .4, t.v.z);
  const m = remoteMeshes[t.id];
  return m && m.visible && !players[t.id]?.dead ? new THREE.Vector3(m.position.x, m.position.y + 1.1, m.position.z) : null;
};
function lockTarget(from, dir) {
  let best = null, near = .35;                                            // (within about 20 degrees of where you aim)
  const to = new THREE.Vector3();
  const consider = t => {
    const at = lockSpot(t);
    if (!at) return;
    const d = to.copy(at).sub(from).length();
    if (d < 8 || d > 900) return;
    const off = dir.angleTo(to.divideScalar(d));
    if (off < near && terrainHit(from.x, from.y, from.z, at.x, at.y, at.z) > 1) { near = off; best = t; }
  };
  for (const v of fleet) { const who = v.driver || v.bot?.id; if (v !== mine && who && !friendlyFireBlocked(who, myId)) consider({ v }); }
  for (const id in remoteMeshes) if (!friendlyFireBlocked(id, myId)) consider({ id });
  return best;
}
function steerMissiles(dt) {
  for (let i = chasing.length - 1; i >= 0; i--) {
    const { b, at, turn } = chasing[i], spot = localBullets.includes(b) ? lockSpot(at) : null;
    if (!spot) { chasing.splice(i, 1); continue; }
    const was = b.dir.clone().normalize(), want = spot.sub(b.mesh.position).normalize(), off = was.angleTo(want);
    if (off < 1e-3) continue;
    const part = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(was, want), Math.min(1, turn * dt / off));
    b.dir.applyQuaternion(part).normalize(); b.mesh.quaternion.premultiply(part);
  }
}
// The red box on whoever a missile would go after
function lockMarker() {
  const armed = mine && !mine.tumble && mine.guns.some(g => HOMES[g.id]);
  const t = armed ? lockTarget(eyeOf(mine), look()) : null, at = t && lockSpot(t);
  let el = document.getElementById('vh-lock');
  if (!at) { if (el) el.style.display = 'none'; return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'vh-lock';
    el.style.cssText = 'position:fixed;width:40px;height:40px;margin:-22px 0 0 -22px;border:2px solid #ff4438;box-shadow:0 0 6px #ff4438;z-index:79;pointer-events:none;font:bold 11px var(--w-face);color:#ff6a5e;text-align:center';
    el.innerHTML = '<span style="position:absolute;left:0;right:0;top:100%">LOCK</span>';
    document.body.appendChild(el);
  }
  at.project(third ? viewCam : camera);
  el.style.display = at.z < 1 && Math.abs(at.x) < 1 && Math.abs(at.y) < 1 ? 'block' : 'none';
  el.style.left = (at.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - at.y) / 2 * innerHeight + 'px';
}

// ── aiming and shooting ────────────────────────────────────────────────
function aimPoint(from, dir, most = 900) {
  let reach = most;
  const t = terrainHit(from.x, from.y, from.z, from.x + dir.x * reach, from.y + dir.y * reach, from.z + dir.z * reach);
  if (t <= 1) reach *= t;
  const ray = new THREE.Ray(from, dir);
  for (const b of wallColliders) if (ray.intersectBox(b, _v)) reach = Math.min(reach, _v.distanceTo(from));
  for (const [id, m] of Object.entries(remoteMeshes)) {
    if (!m.visible || friendlyFireBlocked(id, myId)) continue;
    _v.copy(m.position).sub(from); _v.y += 1.1;
    const along = _v.dot(dir);
    if (along > 2 && along < reach && _v.lengthSq() - along * along < 3) reach = along;
  }
  return new THREE.Vector3().copy(dir).multiplyScalar(Math.max(8, reach)).add(from);
}
const eyeOf = v => (third ? viewCam.position.clone().addScaledVector(look(), v.boom || KINDS[v.kind].cam[0]) : camera.position.clone());
const muzzleSpeed = id => projectileBaseSpeed(id, SPECIAL_PROJECTILE_SPECS[id], GUNS[id].speed) * BULLET_SPEED_MULTIPLIER;
// The barrel angle that drops a round on a target d metres away and h metres up; `high` lobs it over a hill
function arcAngle(d, h, speed, g, high) {
  const s2 = speed * speed, disc = s2 * s2 - g * (g * d * d + 2 * h * s2);
  if (disc < 0 || d < 1) return PI / 4;                                    // out of reach: as far as it will go
  return Math.atan((s2 + (high ? 1 : -1) * Math.sqrt(disc)) / (g * d));
}
// The nuke's shock wave (nukeWave, game/fire-and-water.js) goes over them. meets(v, x, y, z): how hard it is there, once. What is light, or in the air, is thrown over and burns, the heavy ones are dented;
// what somebody else drives is hurt by way of the server.
const HEAVY = new Set(['tank', 'howitzer', 'cannon', 'aagun', 'mgnest', 'sub']);
function wave(w, meets) {
  for (const v of fleet) {
    if (v.dead || v.tumble || !v.box) continue;
    const k = meets(v, v.x, v.y, v.z); if (!k) continue;
    const at = new THREE.Vector3(v.x, v.y + 1, v.z), out = at.clone().sub(_on2.set(w.x, v.y + 1, w.z)).normalize(), s = Math.sin(v.yaw), c = Math.cos(v.yaw);
    if (v === mine) { PVP_RIDE.jolt(v, (out.x * s + out.z * c) * 1.5 * k, (out.z * s - out.x * c) * 1.5 * k, -.8 * k); if (flies(v) && !fixedWing(v)) { v.vx += out.x * 16 * k; v.vz += out.z * 16 * k; } }      // (yours rocks on its springs, or is blown aside)
    if (!w.damage || v === mine || v.driver || friendlyFireBlocked(v.bot?.body?.id, w.ownerId)) continue;
    const open = openLine(w.x, w.y + 8 * w.kind.size, w.z, v.x, v.y + 2, v.z);
    if (HEAVY.has(v.kind) || k < .35 || !open) { const n = Math.round(1500 * k * (open ? 1 : .35)); if (v.bot) shotBot(v, n, w.weapon); else hurtParked(v, n); continue; }
    const crew = v.bot?.body; if (crew) { release(v, false); crew.x = v.x; crew.z = v.z; if (!crew.dead) emitHit(crew.id, `nukewave_${w.from}_${crew.id}`, w.weapon, at, false, { damageOverride: 999 }); }
    crash(v, out.multiplyScalar(10 + 14 * k).setY(9 + 7 * k));
  }
}
// How far the gun is to be tipped, seen from the vehicle, to point `want` up or down in the world: between its stops, and a tank's muzzle not into the ground in front of it.
function gunLevel(v, want, turn) {
  const { elev, lift } = KINDS[v.kind].mount, lean = (v.pitch + (v.ride?.nod || 0)) * Math.cos(turn) + v.roll * Math.sin(turn);
  if (lift && want < 0) {
    const from = v.mount.pitch.getWorldPosition(_a), way = v.yaw + v.mount.yaw.rotation.y, ground = surf(from.x - Math.sin(way) * 4.2, from.z - Math.cos(way) * 4.2, v.y);
    want = Math.max(want, -Math.asin(clamp((from.y - ground - .25) / 4.6, -.3, 1)));
  }
  return clamp(want - lean, elev[0], elev[1]);
}
// Tips it. Far down, a barrel would go through the tank's own bow: so on its way the gun comes up out of the turret, and a little forward.
function tipGun(v, to) {
  const { pitch } = v.mount, lift = KINDS[v.kind].mount.lift; pitch.rotation.x = to; if (!lift) return;
  const home = pitch.userData.home ||= pitch.position.clone(), k = clamp((-to - .12) / .5, 0, 1); pitch.position.set(home.x, home.y + lift[0] * k, home.z - lift[1] * k);
}
// Swing the gun toward what you are looking at, no faster than its crew can turn it
function aimMount(v, dt) {
  const K = KINDS[v.kind], mt = v.mount, def = GUNS[v.guns[0].id];
  const target = aimPoint(eyeOf(v), look(), def.indirect ? 1500 : 900), from = mt.pitch.getWorldPosition(new THREE.Vector3());
  const dx = target.x - from.x, dy = target.y - from.y, dz = target.z - from.z, d = Math.hypot(dx, dz);
  const turn = wrap(Math.atan2(-dx, -dz) - v.yaw);
  const elev = def.arc ? arcAngle(d, dy, muzzleSpeed(v.guns[0].id), BULLET_GRAVITY * def.arc, v.high) : Math.atan2(dy, d);
  const step = K.mount.traverse * dt, level = gunLevel(v, elev, turn);
  mt.yaw.rotation.y += clamp(wrap(turn - mt.yaw.rotation.y), -step, step);
  tipGun(v, mt.pitch.rotation.x + clamp(level - mt.pitch.rotation.x, -step, step));
  v.kick *= Math.exp(-dt * 6);
  if (mt.slide) mt.slide.position.z = v.kick;
}
// A bomb leaves the aircraft at the aircraft's own speed and falls from there
function dropBombs(v, gun, def, K) {
  if (!v.air) { if (performance.now() - (v.saidNo || 0) > 1500) { v.saidNo = performance.now(); showAnnouncement('TAKE OFF FIRST', 'Bombs are dropped from the air', '#ffcc66', 1200); } return; }
  const vel = velocityOf(v), speed = Math.max(20, vel.length()), dir = vel.clone().divideScalar(speed);
  v.g.updateMatrixWorld(true);
  for (const off of K.salvo ? K.salvo(v) : [0]) {
    if (gun.ammo <= 0) break;
    if (!adminInfiniteAmmoActive()) gun.ammo--;
    const origin = v.g.localToWorld(new THREE.Vector3(K.shots[0][0] + off, K.shots[0][1], K.shots[0][2])), n = shotNo++;
    spawnLocalBullet(origin, dir.clone(), `local_${myId}_veh_${Date.now()}_${n}`, true, def.speed, def.color, def.size, gun.id, { speed });
    if (!inLobby) socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: gun.id });
  }
  if (gun.ammo <= 0) gun.reloadAt = performance.now() + def.reload;
  v.bayUntil = performance.now() + 1200;
  playWeaponSound(def.sound, { volume: .5 });
}
function shoot(v, slot) {
  const gun = v.guns[slot], def = GUNS[gun.id], K = KINDS[v.kind];
  if (def.bomb) return dropBombs(v, gun, def, K);
  if (K.aim && !K.aim(v, look())) return;                                  // (a side gun only reaches out of its own side)
  const n = shotNo++;
  if (def.kind === 'rocket') v.bayUntil = performance.now() + 1200;
  if (!adminInfiniteAmmoActive()) gun.ammo--;
  if (gun.ammo <= 0) gun.reloadAt = performance.now() + def.reload;
  let origin, dir;
  if (v.mount) {                                                          // out of the barrel, the way the barrel points
    v.g.updateMatrixWorld(true);
    const list = v.mount.muzzles, m = v.kind === 'aagun' ? list[n % list.length] : list[slot] || list[0];
    origin = m.getWorldPosition(new THREE.Vector3());
    dir = new THREE.Vector3(0, 0, -1).applyQuaternion(m.getWorldQuaternion(_q));
    if (slot === 0) { v.kick = def.big ? .55 : .06; const a = v.mount.yaw.rotation.y, hard = def.big ? K.fixed ? .12 : .5 : .025; PVP_RIDE.jolt(v, Math.cos(a) * hard, -Math.sin(a) * hard * .7); }      // the hull rocks back
  } else {
    const m = K.shots[slot], side = v.kind === 'a10' && slot === 0 ? 1 : m[0] && !K.oneSide && (n & 1) ? -1 : 1;
    origin = v.g.localToWorld(new THREE.Vector3(m[0] * side, m[1], m[2]));
    dir = aimPoint(eyeOf(v), look()).sub(origin).normalize();
    if ((fixedWing(v) || v.kind === 'osprey') && !K.oneSide) { _a.set(0, 0, -1).applyQuaternion(v.g.quaternion); if (_a.angleTo(dir) > .5) dir.copy(_a); }
  }
  dir.x += (Math.random() - .5) * def.spread * 2; dir.y += (Math.random() - .5) * def.spread * 2; dir.z += (Math.random() - .5) * def.spread * 2; dir.normalize();
  spawnLocalBullet(origin, dir, `local_${myId}_veh_${Date.now()}_${n}`, true, def.speed, def.color, def.size, gun.id);
  if (HOMES[gun.id]) { const b = localBullets.at(-1), at = lockTarget(eyeOf(v), look()); if (b && at) chasing.push({ b, at, turn: HOMES[gun.id] }); }
  if (!inLobby) socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: gun.id });
  if (def.big) { muzzleFlash(origin, 1.1); }
  else if (n % 2 === 0) muzzleFlash(origin, .075);
  if (def.ms > 80 || n % 3 === 0) playWeaponSound(def.sound);
}
// Where the shell will come down, for the guns that lob: a ring on the ground you can walk your aim onto
let marker = null, markAt = 0;
function showMarker(v, now) {
  const def = v.guns[0] && GUNS[v.guns[0].id];
  if (!def || !def.indirect && !(def.bomb && v.air)) { if (marker) marker.visible = false; return; }
  if (!marker) {
    marker = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xff4433, transparent: true, opacity: .85, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), mat); ring.rotation.x = -PI / 2; ring.renderOrder = 999;
    const dot = new THREE.Mesh(new THREE.RingGeometry(0, .12, 16), mat); dot.rotation.x = -PI / 2; dot.renderOrder = 999;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 4, 6), mat); post.position.y = 2; post.renderOrder = 999;
    marker.add(ring, dot, post); scene.add(marker);
  }
  marker.visible = true;
  if (now - markAt < 90) return;
  markAt = now;
  const m = def.bomb ? null : v.mount.muzzles[0], p = m ? m.getWorldPosition(new THREE.Vector3()) : v.g.localToWorld(new THREE.Vector3(...KINDS[v.kind].shots[0])), from = p.clone(), g = BULLET_GRAVITY * def.arc;
  const vel = m ? new THREE.Vector3(0, 0, -1).applyQuaternion(m.getWorldQuaternion(_q)).multiplyScalar(muzzleSpeed(v.guns[0].id)) : velocityOf(v), q = new THREE.Vector3();
  for (let i = 0; i < 200; i++) {
    q.copy(p).addScaledVector(vel, .09); q.y -= g * .09 * .09 / 2; vel.y -= g * .09;
    const t = terrainHit(p.x, p.y, p.z, q.x, q.y, q.z);
    if (t <= 1) { p.lerp(q, t); break; }
    p.copy(q);
    if (p.y < -5) break;
  }
  range = Math.hypot(p.x - from.x, p.z - from.z);
  marker.position.set(p.x, p.y + .3, p.z);
  const r = def.splash[0]; marker.scale.set(r, Math.max(3, range / 40), r);
}
function guns(v, dt, now) {
  v.guns.forEach((gun, slot) => {
    const def = GUNS[gun.id];
    if (gun.reloadAt && now >= gun.reloadAt) { gun.reloadAt = 0; gun.ammo = def.mag; }
    if (!trig[slot] || gun.reloadAt) { gun.acc = Math.min(def.ms, now - gun.last); return; }
    gun.acc += dt * 1000;
    for (let k = 0; k < 3 && gun.acc >= def.ms && !gun.reloadAt; k++) { gun.acc -= def.ms; gun.last = now; shoot(v, slot); if (def.bomb && KINDS[v.kind].oneAtATime?.(v)) { trig[slot] = false; break; } }
    gun.acc = Math.min(gun.acc, def.ms * 2);
  });
}
const rams = new Map();
function ram(v, now) {
  const s = Math.abs(v.speed), dir = Math.sign(v.speed);
  if (!KINDS[v.kind].ground || s < (v.kind === 'tank' ? 4 : 8)) return;
  const reach = KINDS[v.kind].half[1] - .1, fx = v.x - Math.sin(v.yaw) * reach * dir, fz = v.z - Math.cos(v.yaw) * reach * dir;
  for (const [id, m] of Object.entries(remoteMeshes)) {
    if (!m.visible || friendlyFireBlocked(id, myId) || Math.hypot(m.position.x - fx, m.position.z - fz) > KINDS[v.kind].half[0] + .9 || Math.abs(m.position.y - v.y) > 2.5) continue;
    if (now - (rams.get(id) || 0) < 900) continue;
    rams.set(id, now);
    emitHit(id, `ram_${myId}_${Date.now()}_${id}`, RAM, m.position.clone().setY(m.position.y + 1), false, { damageOverride: Math.round(s * (v.kind === 'tank' ? 18 : 7)) });
    v.speed *= .8;
  }
}

// ── moving ─────────────────────────────────────────────────────────────
function input() {
  const joy = a => (joyActive && Math.abs(a) > .15 ? a : 0);
  return {
    fwd: clamp((keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0) - joy(joyDir.y), -1, 1),
    side: clamp((keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0) + joy(joyDir.x), -1, 1),
    up: (keys['Space'] || window._mobileUp ? 1 : 0) - (keys['ControlLeft'] || keys['ControlRight'] || keys['ShiftLeft'] || window._mobileCrouch ? 1 : 0),
  };
}
function bound(v) {
  const b = MAP_BOUNDS[MAP], hx = (b?.halfX || 4000) - 15, hz = (b?.halfZ || 4400) - 15;
  v.x = clamp(v.x, -hx, hx); v.z = clamp(v.z, -hz, hz);
}
// (hurt: your own vehicle goes through damage(); a bot's loses the points directly)
const hurt = (v, n) => { if (v === mine) damage(n); else if (v.bot) v.hp -= n; };
const ease = (dt, quick) => 1 - Math.exp(-dt * quick);                     // the same way there at any number of frames a second
// How far it slides wide in a bend, and how quick the wheel answers
const HANDLING = { bike: [.0015, 10], hatch: [.0036, 9], jeep: [.002, 7], snow: [.0034, 6], hover: [.009, 3.5], tank: [0, 4] };
function driveGround(v, dt, I) {
  const K = KINDS[v.kind], G = K.ground, float = K.floats, was = v.yaw, before = v.speed, grip = v.air ? .3 : 1, [slide, quick] = HANDLING[v.kind];
  if (I.fwd) v.speed += I.fwd * (I.fwd * v.speed < 0 ? G.brake : G.accel) * grip * dt;
  v.speed *= Math.exp(-dt * (I.fwd ? .22 : v.air ? .1 : 1.1));
  const on = (x, z) => (float == null ? surf(x, z, v.y) : Math.max(surf(x, z, v.y), sea() + float)), sn = Math.sin(v.yaw), cs = Math.cos(v.yaw);
  const slope = (on(v.x - sn * 2, v.z - cs * 2) - on(v.x + sn * 2, v.z + cs * 2)) / 4;
  if (!v.air) v.speed -= slope * (G.pivot ? 5 : 9) * dt;
  if (slope * Math.sign(v.speed) > G.climb) v.speed *= Math.exp(-dt * 6);              // too steep to climb
  v.speed = clamp(v.speed, -G.rev, G.top);
  const pace = Math.abs(v.speed) / G.top, want = I.side * G.turn * (G.pivot ? 1 : clamp(v.speed / 7, -1, 1) * (1 - .25 * pace * pace));   // tracks can turn on the spot
  v.steer += (want * grip - v.steer) * ease(dt, quick);
  v.yaw -= v.steer * dt;
  v.drift += (v.steer * v.speed * slide - v.drift) * ease(dt, 5);                      // the back runs wide
  const list = near(v.x, v.z, 14);                                                     // (near() leaves every vehicle's box out, its own too)
  const wall = (x, z) => G.hull.some(o => blocked(list, x - Math.sin(v.yaw) * o, z - Math.cos(v.yaw) * o, G.wide, v.y, 1.8)), deep = (x, z) => float == null && swamps(x, z) && T(x, z) < T(v.x, v.z);
  const caught = wall(v.x, v.z);
  if (caught) v.yaw = was;                                                             // no room for the nose to swing
  const heading = v.yaw + v.drift, mx = -Math.sin(heading) * v.speed * dt, mz = -Math.cos(heading) * v.speed * dt, inside = caught && wall(v.x, v.z);
  const free = (x, z) => !deep(x, z) && (inside || !wall(x, z));                       // (stuck in something already: let it out)
  if (free(v.x + mx, v.z + mz)) { v.x += mx; v.z += mz; }
  else scrape(v, [mx, mz], free, dt);
  if (inside) v.speed = clamp(v.speed, -5, 5);
  if (v === mine || v.bot) bump(v, G);
  bound(v);
  const floor = float == null ? floorAt(list, v.x, v.z, v.y) : Math.max(floorAt(list, v.x, v.z, v.y), sea() + float), rise = floor - v.y;
  const pull = v.air ? 20 : 45, fall = v.y + (v.vy - pull * dt / 2) * dt;              // where it would be with nothing under it: over a crest at speed that is higher than the ground (the wheels reach down after small ones)
  if (fall > floor) { v.y = fall; v.vy -= pull * dt; v.air = fall > floor + .4; }
  else {
    const hit = v.air ? -v.vy : 0;
    v.y = floor; v.air = false;
    if (Math.abs(rise) > .25) { PVP_RIDE.jolt(v); v.ride.sink = clamp(v.ride.sink - rise, -.35, .35); v.vy = 0; }     // up a kerb: the body follows a moment later
    else v.vy = clamp(rise / Math.max(dt, .001), -20, 9);
    if (hit > 4) { PVP_RIDE.jolt(v, -.05 * hit / 6, 0, -.28 * hit); if (hit > 7) { FX.dust(new THREE.Vector3(v.x, v.y + .3, v.z), 8, .7, 4); thud(v, hit / 20); } v.vy = 0; }
  }
  if (!v.air) settle(v, ease(dt, 14));
  PVP_RIDE.body(v, dt, v.air ? 0 : (v.speed - before) / Math.max(dt, .001), v.air ? 0 : v.steer * v.speed);
  v.throttle = I.fwd;
  if (v === mine) { euler.y += wrap(v.yaw - was); camera.quaternion.setFromEuler(euler); }
  for (const w of v.refs.wheels) w.rotation.x -= v.speed * dt / G.wheel;
  for (const p of v.refs.steer || []) p.rotation.y += (-I.side * .42 - p.rotation.y) * Math.min(1, dt * 8);
  kickUp(v, G, before, dt);
}
const thud = (v, loud) => playSoundEvent('footstep', { position: new THREE.Vector3(v.x, v.y, v.z), remote: v !== mine, volume: clamp(loud * 1.6, .3, 1.4), pitch: .45, minGap: 90 });
// A wall in the way: head on it stops dead and rolls back, at an angle it scrapes along
function scrape(v, [mx, mz], free, dt) {
  const len = Math.hypot(mx, mz) || 1, along = (Math.abs(mx) > Math.abs(mz) ? [[mx, 0], [0, mz]] : [[0, mz], [mx, 0]]).find(([x, z]) => Math.hypot(x, z) > .25 * len && free(v.x + x, v.z + z));
  const now = performance.now(), fresh = now - (v.touched || 0) > 300, share = along ? Math.hypot(...along) / len : 0, into = Math.abs(v.speed) * Math.sqrt(1 - share * share);
  v.touched = now;
  if (fresh && into > 4) {
    if (into > 12 && !swamps(v.x + mx * 2, v.z + mz * 2)) hurt(v, (into - 12) * 6);
    const way = Math.sign(v.speed), at = new THREE.Vector3(v.x - Math.sin(v.yaw) * KINDS[v.kind].half[1] * way, v.y + .8, v.z - Math.cos(v.yaw) * KINDS[v.kind].half[1] * way);
    PVP_RIDE.jolt(v, -.05 * into / 8 * way, along ? .04 * Math.sign(v.steer || 1) : 0, 0); sparks(at, Math.min(14, into)); thud(v, into / 14);
  }
  if (!along) { v.speed *= fresh ? -.25 : -.1; v.drift = 0; return; }
  v.x += along[0]; v.z += along[1];
  if (fresh) v.speed *= share;
  v.speed *= Math.exp(-dt * 1.6 * (1 - share));
  if (Math.random() < dt * 20 && Math.abs(v.speed) > 6) sparks(new THREE.Vector3(v.x + Math.sign(mx - along[0]) * KINDS[v.kind].half[0], v.y + .7, v.z + Math.sign(mz - along[1]) * KINDS[v.kind].half[0]), 3);
}
const sparks = (at, n) => { for (let i = 0; i < n; i++) PVP_SPECKS.add('chip', { at, v: new THREE.Vector3(rnd(-5, 5), rnd(1, 5), rnd(-5, 5)), size: [.025, .025, .15], streak: .03, color: i % 2 ? 0xffd27a : 0xff9a40, life: rnd(.2, .5), fall: 14, glow: true }); };
// Another vehicle in the way: the lighter one gives way, whoever sits in neither of them is simply pushed
const weightOf = v => KINDS[v.kind].hp;
function bump(v, G) {
  for (const f of fleet) {
    if (f === v || f.dead || f.tumble || !f.box || Math.abs(f.y - v.y) > 2.5 || (f.x - v.x) ** 2 + (f.z - v.z) ** 2 > 400) continue;
    for (const o of G.hull) {
      const x = v.x - Math.sin(v.yaw) * o, z = v.z - Math.cos(v.yaw) * o, gx = x - clamp(x, f.box.min.x, f.box.max.x), gz = z - clamp(z, f.box.min.z, f.box.max.z), gap = Math.hypot(gx, gz), into = G.wide - gap;
      if (into <= 0) continue;
      const nx = gap > .01 ? gx / gap : Math.sign(v.x - f.x) || 1, nz = gap > .01 ? gz / gap : 0, other = KINDS[f.kind];
      const gives = other.ground && !f.driver && !f.net && f !== mine ? weightOf(v) / (weightOf(v) + weightOf(f)) : 0, push = Math.min(into, .4), fx = f.x - nx * push * gives, fz = f.z - nz * push * gives;
      if (gives && !blocked(near(fx, fz, 8), fx, fz, other.half[0], f.y, 1.8)) {
        f.x = fx; f.z = fz; f.y = Math.max(floorAt(near(fx, fz, 8), fx, fz, f.y), rests(f.kind, fx, fz)); settle(f); place(f); moveBox(f);
        if (v === mine && !f.bot && performance.now() - f.sentAt > 200) { f.sentAt = performance.now(); send(f, false); }
      }
      v.x += nx * push * (1 - gives); v.z += nz * push * (1 - gives);
      const now = performance.now();
      if (now - (v.bumped || 0) > 400 && Math.abs(v.speed) > 4) { PVP_RIDE.jolt(v, -.03 * Math.sign(v.speed), 0, 0); PVP_RIDE.jolt(f, 0, .06 * Math.sign(v.speed), 0); sparks(new THREE.Vector3(x - nx * G.wide, v.y + .9, z - nz * G.wide), 6); thud(v, .4); v.speed *= .35 + .6 * gives; }
      v.bumped = now;
      break;
    }
  }
}
// Dust and snow from under it: more of it when it slides, brakes or runs flat out
function kickUp(v, G, before, dt) {
  const s = Math.abs(v.speed), hard = Math.abs(v.drift) > .1 || (before - v.speed) * Math.sign(before) / Math.max(dt, .001) > 18;
  if (v.air || s < 7 || (v.dustAt = (v.dustAt || 0) + dt * (hard ? 26 : 5 + s / 5)) < 1 || Math.hypot(v.x - camera.position.x, v.z - camera.position.z) > 120) return;
  v.dustAt = 0;
  const wet = KINDS[v.kind].floats != null && T(v.x, v.z) < sea(), side = Math.random() < .5 ? -1 : 1, back = KINDS[v.kind].half[1] * .85 * Math.sign(v.speed), wide = KINDS[v.kind].half[0] * .75 * side;
  const at = new THREE.Vector3(v.x + Math.sin(v.yaw) * back + Math.cos(v.yaw) * wide, v.y + .25, v.z + Math.cos(v.yaw) * back - Math.sin(v.yaw) * wide);
  PVP_SPECKS.add('puff', { at, v: new THREE.Vector3(rnd(-1, 1), rnd(.6, 1.8), rnd(-1, 1)), size: rnd(.3, .5) * (hard ? 1.4 : 1), grow: 3.5, life: rnd(.7, 1.3), color: wet || v.kind === 'snow' ? 0xeef4fa : 0xb59f7c, alpha: hard ? .42 : .24 });
}
// The submarine: throttle and rudder, Space and Shift to rise and dive. Shallows stop it
function driveSub(v, dt, I) {
  const was = v.yaw, lid = sea() + KINDS.sub.floats;
  v.speed = clamp(v.speed + I.fwd * 6 * dt, -6, 17) * Math.exp(-dt * (I.fwd ? .12 : .7));
  v.yaw -= I.side * dt * .75 * clamp(.35 + Math.abs(v.speed) / 8, 0, 1) * (v.speed < -.5 ? -1 : 1);
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw), end = v.speed < 0 ? -8 : 8, bed = T(v.x - s * end, v.z - c * end);
  if (bed > lid && bed >= T(v.x, v.z)) v.speed *= -.2;                      // aground
  else { v.x -= s * v.speed * dt; v.z -= c * v.speed * dt; }
  v.vy = (v.vy || 0) + (I.up * 5 - (v.vy || 0)) * Math.min(1, dt * 2);
  v.y = clamp(v.y + v.vy * dt, Math.min(T(v.x, v.z) + .3, lid), lid);
  v.pitch = clamp(v.vy * .04, -.2, .2); v.roll = 0;
  bound(v);
  if (v === mine) { euler.y += wrap(v.yaw - was); camera.quaternion.setFromEuler(euler); }
}
function driveHeli(v, dt, I, K = KINDS[v.kind]) {
  const lifting = v.rotor > 11;
  v.rotor = Math.min(17, v.rotor + dt * 7);
  const heading = v === mine ? euler.y : I.yaw;
  v.yaw += wrap(heading - v.yaw) * Math.min(1, dt * 2.6);
  const s = Math.sin(heading), c = Math.cos(heading), flying = v.y > floorAt(near(v.x, v.z, 8), v.x, v.z, v.y) + .3;
  const go = flying || I.up > 0;
  const tx = lifting && go ? (-s * I.fwd + c * I.side) * K.top : 0, tz = lifting && go ? (-c * I.fwd - s * I.side) * K.top : 0, k = Math.min(1, dt * 1.3);
  v.vx += (tx - v.vx) * k; v.vz += (tz - v.vz) * k;
  v.vy += ((lifting ? I.up * K.climb : flying ? -6 : 0) - v.vy) * Math.min(1, dt * 2.5);
  const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, list = near(nx, nz, 12), speed = Math.hypot(v.vx, v.vz);
  if (speed > 16 && v.y > T(nx, nz) + 1.5 && treeAt(nx, v.y + 1.5, nz, 2.5)) { crash(v, velocityOf(v)); return; }
  if (blocked(list, nx, nz, 2.4, v.y + .6, 2.6)) { if (speed > 18) hurt(v, (speed - 18) * 9); v.vx *= -.3; v.vz *= -.3; }
  else { v.x = nx; v.z = nz; }
  bound(v);
  v.y = Math.min(2500, v.y + v.vy * dt);
  const floor = floorAt(list, v.x, v.z, v.y);
  if (v.y <= floor) {
    const sunk = floor - v.y;
    if (sunk > 2.5 && speed > 22) { hurt(v, speed * 6); v.vx *= -.4; v.vz *= -.4; }      // flew into a hillside
    else if (v.vy < -12) hurt(v, (-v.vy - 12) * 30);
    v.y = floor; v.vy = Math.max(0, v.vy);
    if (I.up <= 0) { v.vx *= Math.exp(-dt * 4); v.vz *= Math.exp(-dt * 4); }
  }
  const fwdSpeed = -s * v.vx - c * v.vz, sideSpeed = c * v.vx - s * v.vz, lean = Math.min(1, dt * 4);
  v.pitch += (-fwdSpeed / K.top * .28 - v.pitch) * lean; v.roll += (-sideSpeed / K.top * .3 - v.roll) * lean;
  v.throttle = I.fwd || I.up > 0;
}
// Everything on wings, those of air-wing.js too. The nose goes where you look, as fast as the airframe allows; too slow and it drops.
function driveJet(v, dt, I) {
  const K = { taxi: 26, rollTop: 110, takeoff: 55, stall: 60, minSpeed: 35, accel: 45, turn: .95, pitchRate: .85, dive: 1.2, land: 130, ...KINDS[v.kind] }, top = K.cruiseTop || K.top, list = near(v.x, v.z, 40);
  if (!v.air) {
    if (I.fwd) v.speed += (I.fwd > 0 ? K.taxi : -40) * dt;
    v.speed = clamp(v.speed * Math.exp(-dt * (I.fwd ? .02 : .4)), 0, K.rollTop);
    v.yaw += clamp(clamp(wrap(euler.y - v.yaw), -1, 1) - I.side, -1, 1) * dt * .9 * Math.min(1, v.speed / 12);
    const nx = v.x - Math.sin(v.yaw) * v.speed * dt, nz = v.z - Math.cos(v.yaw) * v.speed * dt;
    if (blocked(list, nx, nz, 2, v.y, 4) || treeAt(nx, v.y + 2, nz, 3.5)) {
      if (v.speed > 20) { crash(v, velocityOf(v).setY(14)); return; }                     // flips over whatever it ran into
      v.speed = 0;
    } else { v.x = nx; v.z = nz; }
    bound(v);
    const ahead = (d, f = T) => f(v.x - Math.sin(v.yaw) * d, v.z - Math.cos(v.yaw) * d);
    v.y = floorAt(list, v.x, v.z, v.y + 2); v.roll = 0;
    v.pitch += (clamp(Math.atan2(ahead(7) - ahead(-7), 14), -.4, .4) - v.pitch) * ease(dt, 10);
    if (v.speed > K.takeoff && (euler.x > .07 || v.speed > Math.min(K.takeoff * 1.7, top * .55))) { v.air = true; v.pitch = clamp(euler.x, .16, K.dive); v.y += 1.5; }
  } else {
    if (v.cobra > 0) v.pitch = v.path;                                                     // (the flight goes on along its old line under a Cobra)
    v.speed = clamp(v.speed + (I.fwd > 0 ? K.accel : I.fwd < 0 ? -55 : 0) * dt - Math.sin(v.pitch) * 14 * dt, K.minSpeed, top);
    const yawStep = clamp(wrap(euler.y - v.yaw) * 1.6 - I.side * .7, -K.turn, K.turn), b = MAP_BOUNDS[MAP], edge = b && (Math.abs(v.x) > b.halfX * .72 || Math.abs(v.z) > b.halfZ * .72);
    v.steer += ((edge ? clamp(wrap(Math.atan2(v.x, v.z) - v.yaw), -1, 1) : yawStep) - v.steer) * ease(dt, 7);        // (it rolls into a bend before it turns)
    v.yaw += v.steer * dt;
    let want = clamp(euler.x, -K.dive, K.dive);
    if (v.speed < K.stall && !(v.cobra > 0)) want = Math.min(want, -.25);                  // too slow: the nose drops
    if (v.y > 2500) want = Math.min(want, 0);
    v.pitch += clamp((want - v.pitch) * ease(dt, 8), -K.pitchRate * dt, K.pitchRate * dt);
    v.roll += (clamp(yawStep * 1.2 - I.side * .4, -1.2, 1.2) - v.roll) * ease(dt, 3);
    const flat = Math.cos(v.pitch) * v.speed * dt;
    v.x -= Math.sin(v.yaw) * flat; v.z -= Math.cos(v.yaw) * flat; v.y += Math.sin(v.pitch) * v.speed * dt;
    if (v.cobra > 0) {                                                                     // the nose stands right up and the whole belly is a brake
      v.cobra = Math.max(0, v.cobra - dt); v.path = v.pitch;
      v.speed = Math.max(K.minSpeed, v.speed * Math.exp(-dt * 1.1));
      if (v.cobra > 0) v.pitch += Math.sin(Math.min(1, (1 - v.cobra / 1.6) * 1.15) * PI) * 1.9;
    }
    bound(v);
    const by = near(v.x, v.z, 12), floor = floorAt(by, v.x, v.z, v.y);
    if (blocked(by, v.x, v.z, 3, v.y, 4) || treeAt(v.x, v.y + 1, v.z, 4)) { crash(v, velocityOf(v)); return; }
    if (v.y <= floor) {
      const level = v.pitch > -.22 && v.speed < K.land && Math.abs(T(v.x - Math.sin(v.yaw) * 25, v.z - Math.cos(v.yaw) * 25) - floor) < 5;
      v.y = floor;
      if (!level) {                                                                        // into a mountainside, or nose first: it goes up at once
        if (slopeAt(v.x, v.z) > .4 || Math.sin(v.pitch) * v.speed < -55) explode(v); else crash(v, velocityOf(v).setY(12));
        return;
      }
      v.air = false; v.roll = 0; FX.dust(new THREE.Vector3(v.x, v.y + .3, v.z), 8, .8, 4, 0x9a9a96); thud(v, .6);
    }
  }
  dress(v, I.fwd > 0);
}
// Wheels down near the ground, the burner lit under full throttle
function dress(v, burning) {
  const { gearNose, gearMain, flames } = v.refs, down = !v.air || v.y - T(v.x, v.z) < 15;
  if (gearNose) gearNose.visible = down;
  for (const g of gearMain || []) g.g.visible = down;
  for (const f of flames || []) { f.outer.visible = f.inner.visible = burning; if (burning) { const z = .85 + Math.random() * .3; f.outer.scale.set(1, 1, z); f.inner.scale.set(1, 1, z); } }
  v.throttle = burning;
}
function toggleFlightMode() {
  const v = mine; if (!v || v.kind !== 'osprey' || v.tumble || v.dead) return false;
  if (!v.cruise && v.y - T(v.x, v.z) < 18) { showAnnouncement('V-22 OSPREY', 'Climb above 18 m before cruise', '#88ccff', 1800); return false; }
  const velocity = velocityOf(v); v.cruise = !v.cruise;
  if (!v.cruise) { v.vx = velocity.x; v.vy = velocity.y; v.vz = velocity.z; v.air = false; }
  return true;
}
function driveOsprey(v, dt, I) {
  const wasPlane = fixedWing(v);
  v.tilt = clamp(v.tilt + (v.cruise ? 1 : -1) * dt / 2.4, 0, 1);
  if (fixedWing(v)) {
    if (!wasPlane) { v.speed = Math.max(55, Math.hypot(v.vx, v.vz)); v.air = true; }
    driveJet(v, dt, I);
  } else driveHeli(v, dt, I);
  v.rotor = Math.min(17, v.rotor + dt * 7);
  if (!fixedWing(v)) { v.air = v.y - T(v.x, v.z) > .5; dress(v, !!v.throttle); v.air = false; }
}
let seated = null;
// Whoever sits on it leans with it: on a bike the whole way, standing at a gun a little
function astride(mesh, v, facing) { const k = KINDS[v.kind].small ? 1 : .6; mesh.rotation.order = 'YXZ'; mesh.rotation.set(-v.g.rotation.x * k, facing + PI, -v.g.rotation.z * k); }
function gunner(v, dt) {
  const K = KINDS[v.kind];
  if (!K.stand || !third) { if (seated) seated.visible = false; return; }
  const skin = mySkin || 'default';
  if (seated && seated._skinId !== skin) { scene.remove(seated); disposeBody(seated); seated = null; }
  if (!seated) { seated = makePlayerMesh(currentUser?.username || 'You', false, 'ally', skin, { hair: myHair }); scene.add(seated); }
  seated.visible = true;
  seated.position.copy((v.kind === 'jeep' || !v.mount ? v.g : v.mount.yaw).localToWorld(_b.set(...K.stand)));
  astride(seated, v, v.mount ? euler.y : v.yaw);
  animateCharacterMesh(seated, dt, v.kind === 'aagun' ? .9 : .2, 0, 0, -euler.x, -1);
}
// Watching your own crash from outside
function crashView(v, dt, now) {
  tumbleStep(v, dt);
  if (mine !== v) return;
  const tb = v.tumble;
  camera.position.set(v.x, v.y + 3, v.z);
  const want = _a.set(v.x, v.y + 13, v.z).addScaledVector(tb.from, -36);
  want.y = Math.max(want.y, T(want.x, want.z) + 3);
  viewCam.position.lerp(want, Math.min(1, dt * 5));
  viewCam.lookAt(v.x, v.y + 2, v.z);
  viewCam.fov = camera.fov; viewCam.aspect = camera.aspect; viewCam.updateProjectionMatrix(); viewCam.updateMatrixWorld(true);
  hud(v);
  if (now - sentAt > 100) { sentAt = now; send(v, true); }
}
// Called every frame while you are in one (in place of walking)
function drive(v, dt) {
  if (v !== mine) return;
  if (isDead || !gameStarted || activeMapName !== MAP) { leave(); return; }
  const I = input(), K = KINDS[v.kind], now = performance.now();
  if (v.tumble) { crashView(v, dt, now); return; }
  const go = K.ground ? driveGround : K.drive || (jetKind(v.kind) ? driveJet : v.kind === 'osprey' ? driveOsprey : K.fixed ? () => {} : (...a) => driveHeli(...a.slice(0, 3)));
  for (let left = dt; left > 1e-5 && mine === v && !v.tumble; left -= 1 / 60) go(v, Math.min(left, 1 / 60), I, API);     // (a slow computer takes two small steps, not a big one through a wall)
  if (mine !== v) return;
  if (v.tumble) { place(v); return; }
  if (flies(v) && v.y < sea() - .2) { destroy(); return; }                   // an aircraft that meets the sea is lost
  place(v);
  const lean = K.low ? THREE.MathUtils.smoothstep(-euler.x, .12, .42) : 0;
  const firstEye = () => { _b.set(...K.eye); if (lean) _b.lerp(_a.set(...K.low), lean); camera.position.copy((v.mount && v.kind !== 'jeep' ? v.mount.yaw : v.g).localToWorld(_b)); };
  firstEye();
  // third person: behind and above, looking the way you look
  v.eyeY = K.ground && Math.abs(v.eyeY - v.y) < 3 ? v.eyeY + (v.y - v.eyeY) * ease(dt, 9) : v.y;                       // (bumps are for the wheels, not for the camera)
  const dir = look(), centre = _a.set(v.x, v.eyeY + 2, v.z), want = centre.clone().addScaledVector(dir, -K.cam[0]); want.y += K.cam[1];
  want.lerpVectors(centre, want, PVP_RIDE.boom(v, centre, want, dt, near(v.x, v.z, K.cam[0] + 8)));
  want.y = Math.max(want.y, over(want.x, want.z) + .7);
  viewCam.position.copy(want); viewCam.quaternion.copy(camera.quaternion);
  if (K.fixed) { PVP_RIDE.body(v, dt, 0, 0); place(v); }
  if (v.mount) { aimMount(v, dt); v.g.updateMatrixWorld(true); firstEye(); }
  if (v.turret && trig[0]) v.turret.spin.rotation.z += 30 * dt;
  if (v.refs.radar) v.refs.radar.rotation.y += dt * 2.4;
  if (v.kind === 'gunheli') {
    v.refs.turret.rotation.y = clamp(wrap(euler.y - v.yaw), -1.9, 1.9);
    v.refs.turret.rotation.x = clamp(euler.x - v.pitch, -1, .3);
    if (trig[0]) v.refs.barrels.rotation.z += 40 * dt;
    v.refs.flash.material.opacity = trig[0] && !v.guns[0].reloadAt && Math.random() < .7 ? .9 : 0;
  }
  v.g.updateMatrixWorld(true);
  if (v.kind === 'a10' && trig[0] && !v.guns[0].reloadAt && v.guns[0].ammo > 0) v.refs.barrels.rotation.z += dt * 45;
  const zoom = K.alt === 'zoom' && trig[1] ? 34 : baseFOV() + (fixedWing(v) ? clamp((v.speed - 80) / 10, 0, 12) : K.ground ? clamp((Math.abs(v.speed) - 18) / 5, 0, 6) : 0);
  if (Math.abs(camera.fov - zoom) > .2) { camera.fov += (zoom - camera.fov) * Math.min(1, dt * 10); camera.updateProjectionMatrix(); }
  if (viewCam.fov !== camera.fov || viewCam.aspect !== camera.aspect) { viewCam.fov = camera.fov; viewCam.aspect = camera.aspect; viewCam.updateProjectionMatrix(); }
  viewCam.updateMatrixWorld(true);
  gunner(v, dt);
  showMarker(v, now);
  guns(v, dt, now);
  ram(v, now);
  if (mine !== v) return;
  hud(v);
  if (now - sentAt > 100) { sentAt = now; send(v, true); }
}

// ── HUD and prompt ─────────────────────────────────────────────────────
function box(id, css) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div'); el.id = id; el.setAttribute('data-no-i18n', '');
    el.className = 'vh-box'; el.style.cssText = css;                      // (public/vehicle-hud.css)
    document.body.appendChild(el);
  }
  return el;
}
const t = s => (window.I18N?.t ? window.I18N.t(s) : s);
function hud(v) {
  const el = document.getElementById('vh-hud');
  document.body.classList.toggle('vh-driving', !!v);                      // what is in your hands is not on the screen meanwhile
  if (!v) { if (el) el.style.display = 'none'; const lock = document.getElementById('vh-lock'); if (lock) lock.style.display = 'none'; hpShown = ''; return; }
  const K = KINDS[v.kind], box_ = box('vh-hud', ''), touch = isTouchUI();
  const hp = Math.max(0, Math.ceil(v.hp)), frac = hp / K.hp, col = frac > .5 ? '#66dd77' : frac > .25 ? '#ffcc44' : '#ff5544';
  const guns = v.guns.map((gun, i) => {
    const def = GUNS[gun.id], left = `<b>${gun.reloadAt ? t('RELOADING') : gun.ammo + '/' + def.mag}</b>`;
    return touch ? `${t(def.name)} ${left}` : `<div><i>${t(i ? 'Right click' : 'Left click')}</i> ${t(def.name)} ${left}</div>`;
  });
  const speed = KINDS[v.kind].ground ? Math.abs(v.speed) : fixedWing(v) ? v.speed : Math.hypot(v.vx, v.vz), alt = Math.max(0, v.y - T(v.x, v.z)), state = foot(v, speed, alt);
  const html = `<div>${t(K.name)} <span class="vh-bar"><span style="width:${(frac * 100).toFixed(0)}%;background:${col}"></span></span> <span style="color:${col}">${hp}/${K.hp}</span></div>`
    + (touch ? `<div>${[...guns, state].join(' · ')}</div>` : guns.join('') + `<div class="vh-dim">${state}</div>`);
  if (html !== hpShown) { hpShown = html; box_.innerHTML = html; }
  box_.style.display = 'block';
  touchButtons(v);
}
function foot(v, speed, alt) {
  const K = KINDS[v.kind];
  if (v.guns[0] && GUNS[v.guns[0].id].indirect) return `${t('RANGE')} ${Math.round(range)} m · ${v.high ? t('HIGH ARC') : t('LOW ARC')}`;
  if (K.fixed) return t(isTouchUI() ? 'Tap EXIT to get out' : 'F to get out · 9 camera');
  const extra = K.foot?.(v);
  return (extra ? t(extra) + ' · ' : '') + `${Math.round(speed * 3.6)} km/h${K.ground ? '' : v.kind === 'sub' ? ' · ' + t('DEPTH') + ' ' + Math.max(0, Math.round(sea() + K.floats - v.y)) + ' m' : ' · ' + t('ALT') + ' ' + Math.round(alt) + ' m'}${v.kind === 'osprey' ? ' · ' + t(v.cruise ? (v.tilt < .95 ? 'TRANSITION' : 'CRUISE') : 'HOVER') : ''}`;
}
// phones: the second trigger and the camera stand where your aim and reload buttons are (wherever you have put them); what only this machine does is at the top
function touchButtons(v) {
  if (!isTouchUI()) return;
  const K = KINDS[v.kind];
  const make = (id, text, over, on, off) => {
    let b = document.getElementById(id);
    if (!b) {
      b = document.createElement('button'); b.id = id; b.className = 'vh-btn' + (over ? '' : ' wide');
      b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); on(); }, { passive: false });
      if (off) for (const ev of ['touchend', 'touchcancel']) b.addEventListener(ev, e => { e.preventDefault(); off(); });
      document.body.appendChild(b);
    }
    b.style.display = text ? 'flex' : 'none';
    if (text && b._says !== text) b.textContent = b._says = text;
    const at = innerWidth + 'x' + innerHeight;
    if (over && b._at !== at) { b._at = at; const r = document.getElementById(over).getBoundingClientRect(); Object.assign(b.style, { left: r.x + 'px', top: r.y + 'px', width: r.width + 'px', height: r.height + 'px' }); }
  };
  make('vh-alt', { none: '', arc: 'ARC', zoom: 'ZOOM', mode: 'SWITCH' }[K.alt] ?? 'ALT FIRE', 'btn-ads', () => alt(true), () => alt(false));
  make('vh-view', 'VIEW', 'btn-reload-mobile', () => toggleView());
  make('vh-special', K.special?.label || '', null, () => { const S = mine && KINDS[mine.kind]; if (S?.special) S.keys[S.special.code](mine, API); });
  make('vh-mode', v.kind === 'osprey' ? 'SWITCH' : '', null, () => toggleFlightMode());
}
function prompt_(v) {
  const el = document.getElementById('vh-prompt');
  if (!v) { if (el) el.style.display = 'none'; return; }
  const K = KINDS[v.kind], b = box('vh-prompt', 'bottom:200px;');
  const html = `<div>${isTouchUI() ? t('Tap PILOT') : withYourKey(t('Press F'))} · ${t(K.name)} · ${Math.ceil(v.hp)}/${K.hp}</div>`
    + `<div class="vh-dim">${v.guns.map(g => t(GUNS[g.id].name)).join(' + ') || t('No guns')}</div>`;
  if (b._html !== html) { b._html = html; b.innerHTML = html; }
  b.style.display = 'block';
}

// ── every frame ────────────────────────────────────────────────────────
let frame = 0;
function tick(dt) {
  const supported = activeMapName === 'vastlands' || !!MAP_GROUPS[activeMapName]?.userData.vehiclePads;
  if (gameStarted && supported && activeMapName !== MAP) {
    if (mine) leave();
    chuteOff(); onMap = false; FX.clear(); scrap();
    MAP = activeMapName;
    treeGrid = null; treeCount = -1; wasCounting = false;
    prompt_(null); hud(null);
  }
  const here = gameStarted && activeMapName === MAP;
  if (here !== onMap) {
    onMap = here;
    if (!here) { FX.clear(); PVP_RIDE.quiet(); }
    if (here && !built) build();
    else if (built) { if (here) reset(); else { if (mine) leave(); chuteOff(); for (const v of fleet) { release(v); v.g.visible = false; collider(v); } prompt_(null); hud(null); } }
  }
  if (!onMap) return;
  if (countdownActive && !wasCounting) reset();                        // a new round: everything back on its pad
  wasCounting = countdownActive;
  if (mine && (isDead || pilotedVehicle !== mine)) leave();
  FX.tick(dt); PVP_RIDE.sound(mine, fleet);
  steerMissiles(dt); lockMarker();
  const now = performance.now(), look_ = ++frame % 30, zoom = Math.tan(camera.fov * PI / 360) / Math.tan(75 * PI / 360);          // (through a scope, far is near)
  for (const v of fleet) {
    if (v.dead) {
      if (now < v.deadUntil) continue;
      if (decides()) { if (!respawn(v)) v.deadUntil = now + 3000; } else if (now > v.deadUntil + 60000) home(v);
      continue;
    }
    if (v.driver && now - v.seen > 3000) { v.driver = null; v.rotor = 0; collider(v); }
    if (v.tumble && v !== mine) tumbleStep(v, dt);
    if (v.dead) continue;
    if (v.i % 30 === look_ && v !== mine && v.box && !wallColliders.includes(v.box)) wallColliders.push(v.box);
    if (v.net) { glide(v, dt); moveBox(v); }
    const dist = Math.hypot(v.x - camera.position.x, v.z - camera.position.z) * zoom, far = v !== mine && dist > 600;
    v.g.visible = true;                                                  // (never hidden: far off it is the one simple shape)
    detail(v, v === mine || dist < FULL_WITHIN || !far && (!!v.driver || !!v.tumble));
    if (!far && !v.parts && !v.shade !== !!(v === mine || v.driver || v.bot || v.tumble)) plainShadow(v, !v.shade);
    if (dist < 160) hurtLook(v, dt);
    if (!far) KINDS[v.kind].anim?.(v, dt, v === mine || !!v.driver || !!v.bot, v === mine);
    if (v.kind === 'heli' || v.kind === 'gunheli') {
      if (v !== mine && !v.driver && !v.bot) v.rotor = Math.max(0, v.rotor - dt * 4);
      v.refs.rotor.rotation.y += v.rotor * dt * 1.4; v.refs.tr.rotation.x += v.rotor * dt * 6;
      v.refs.disc.material.opacity = v.rotor > 12 ? .08 : 0; v.refs.tdisc.material.opacity = v.rotor > 12 ? .14 : 0;
    }
    if (v.kind === 'osprey') {
      if (v !== mine && !v.driver && !v.bot) v.rotor = Math.max(0, v.rotor - dt * 4);
      v.refs.nacelles.forEach(n => { n.rotation.x = -v.tilt * PI / 2; });
      v.refs.rotors.forEach((r, i) => { r.rotation.y += v.rotor * dt * (i ? -1.4 : 1.4); });
    }
    if (v !== mine && (v.kind === 'a10' || v.kind === 'osprey' || v.bot && isPlane(v))) {
      const gearDown = v.y - T(v.x, v.z) < 15;
      if (v.refs.gearNose) v.refs.gearNose.visible = gearDown; for (const gear of v.refs.gearMain || []) gear.g.visible = gearDown;
    }
  }
  botCrews(dt, now);
  if (!mine) { hud(null); for (const id of ['vh-special', 'vh-alt', 'vh-view', 'vh-mode']) { const b = document.getElementById(id); if (b) { b.style.display = 'none'; b._at = ''; } } }
  prompt_(nearest());
}

// ── nothing appears where somebody can see it happen ───────────────────
// Not within `close` metres of any player, and not in front of your eyes unless a hill is in the way.
function unseen(x, y, z, close = 150) {
  for (const [id, m] of Object.entries(remoteMeshes)) if (id !== myId && players[id] && !players[id].isBot && Math.hypot(x - m.position.x, z - m.position.z) < close + 100) return false;
  const c = camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz);
  if (Math.hypot(dx, dz) < close) return false;
  if (d > 650 || look().dot(_a.set(dx, dy, dz).divideScalar(d)) < .45) return true;       // beyond what is drawn, or behind you
  return terrainHit(c.x, c.y, c.z, x, y, z) <= 1;
}
// A wreck does not come back where it died, and never where anyone can watch it arrive: it turns up at another parking place,
// out of sight. With friends in the match the host picks the spot and tells the others.
const decides = () => !(typeof mpMatch === 'function' && mpMatch()) || mpHost();
function respawn(v) {
  if (MAP_GROUPS[MAP]?.userData.vehiclePads) {
    if (!unseen(v.pad.x, T(v.pad.x, v.pad.z) + 2, v.pad.z, 100)) return false;
    if (fleet.some(f => f !== v && !f.dead && Math.hypot(f.x - v.pad.x, f.z - v.pad.z) < Math.max(...KINDS[v.kind].half.slice(0, 2)) + Math.max(...KINDS[f.kind].half.slice(0, 2)))) return false;
    v.home = v.pad; home(v); send(v, false); return true;
  }
  if (KINDS[v.kind].wings) return respawnPlane(v);
  const diedX = v.x, diedZ = v.z, pads = fleet.filter(f => (!jetKind(v.kind) || jetKind(f.kind)) && Math.abs(f.pad.x) < 450 && Math.abs(f.pad.z) < 470).map(f => f.pad);   // (near enough to the fight to be any use)
  let tries = 0;
  for (let i = 0; i < 60 && tries < 3; i++) {
    const p = pads[(Math.random() * pads.length) | 0], spread = jetKind(v.kind) ? 60 : 25, tx = p.x + rnd(-spread, spread), tz = p.z + rnd(-spread, spread);
    if (Math.hypot(tx - diedX, tz - diedZ) < 80 || !unseen(tx, T(tx, tz) + 2, tz, 170)) continue;
    tries++;
    const taken = fleet.filter(f => f !== v && !f.dead).map(f => ({ x: f.x, z: f.z, r: KINDS[f.kind].half[1] + 1.5 })), yaw = rnd(-PI, PI), spot = findSpot(v.kind, tx, tz, yaw, taken);
    if (Math.hypot(spot.x - diedX, spot.z - diedZ) < 40 || !unseen(spot.x, T(spot.x, spot.z) + 2, spot.z)) continue;
    v.home = { x: spot.x, z: spot.z, yaw };
    home(v); send(v, false);
    return true;
  }
  return false;
}

// Aircraft need the airfield: a free stretch of either flight line, never the same spot to the metre, and only out of sight
function respawnPlane(v) {
  const diedX = v.x, diedZ = v.z, wide = k => Math.max(KINDS[k].half[0], KINDS[k].half[1]);
  const pads = fleet.filter(f => KINDS[f.kind].wings).map(f => f.pad);
  for (let i = 0; i < 40; i++) {
    const p = pads[(Math.random() * pads.length) | 0], x = p.x + rnd(-6, 6), z = p.z + rnd(-12, 12);
    if (Math.hypot(x - diedX, z - diedZ) < 60 || !unseen(x, T(x, z) + 2, z, 90)) continue;
    if (fleet.some(f => f !== v && !f.dead && Math.hypot(f.x - x, f.z - z) < wide(v.kind) + wide(f.kind) - 3)) continue;
    v.home = { x, z, yaw: p.yaw };
    home(v); send(v, false);
    return true;
  }
  return false;
}

// ── bots in the pilot's seat ───────────────────────────────────────────
// A bot does not fly the way you do: it is steered straight along where it wants to go and lifted over whatever is in the
// way, so it never flies into a hill. Fighters strafe and come round again, bombers run over the top, the AC-130 circles.
const AIR_CREWS = 6;                                                     // at most this many bot pilots at once, so the sky is not a wall of fire
const isPlane = v => jetKind(v.kind) || v.kind === 'osprey';
// ── dogfights: the fighters go after anything in the air before anybody on the ground ──
const hunts = v => isPlane(v) && v.kind !== 'osprey' && !KINDS[v.kind].oneSide && !!v.guns[0] && !GUNS[v.guns[0].id].bomb;
const aloft = f => !f.dead && !f.tumble && flies(f) && f.y - T(f.x, f.z) > 6;
const stillThere = f => f.air ? aloft(f.air) && !!(f.air.bot || f.air === mine) : f.bot ? !f.bot.dead : !isDead;
function airTarget(v, c, reach = 900) {
  let best = null, near = reach;
  for (const f of fleet) {
    if (f === v || !aloft(f)) continue;
    if (f.bot ? friendlyFireBlocked(f.bot.id, c.id) : f !== mine || isDead || friendlyFireBlocked(myId, c.id)) continue;
    let d = Math.hypot(f.x - v.x, f.y - v.y, f.z - v.z);
    if (f === mine && KINDS[f.kind].stealth && d > 220) continue;
    if (c.aim?.air === f) d *= .6;                                        // stays on the one it is after
    if (d < near) { near = d; best = f; }
  }
  return best && { air: best };
}
// Shot at from behind: it throws the plane into a hard turn, then comes back round
function evade(v, from, now) {
  const c = v.bot;
  if (!c || !isPlane(v) || now < (c.dodged || 0)) return;
  if (Math.abs(wrap(Math.atan2(v.x - from.x, v.z - from.z) - v.yaw)) < 1.9) return;      // (it can see that one coming)
  c.turn = Math.random() < .5 ? -1 : 1; c.lift = Math.random() < .5 ? -1 : 1;
  c.brk = now + rnd(1400, 2400); c.dodged = now + 5000;
}
// Plane against plane is settled at once, like bot against bot: the closer, the better the chance
function airHit(v, c, t, def, dist, now, sharp = 1) {
  evade(t, v, now);
  let p = clamp(.65 - dist / 800, .2, .55);
  if (t.bot && now < (t.bot.brk || 0)) p *= .4;                           // hard to hit while it is throwing itself about
  if (Math.random() > p * sharp) return;
  const hit = def.ms > 500 ? def.dmg : clamp(def.dmg * 1.5, 45, 90);
  if (t === mine) damage(hit * .6);
  else { t.hp -= hit; if (t.hp <= 0) crewDies(t, null, c.body); }
}
function crewFly(v, c, dt, now) {
  const K = KINDS[v.kind], vtol = K.vtol || v.kind === 'osprey', def = GUNS[v.guns[0].id];
  const cruise = clamp((K.cruiseTop || K.top) * .45, 32, 85);
  if (vtol && !c.up) {                                                    // straight up first
    v.air = true; v.hover = !!K.vtol; v.rotor = 17; v.speed = 0; v.y += 9 * dt;
    if (v.y - T(v.x, v.z) > 28) { c.up = true; c.out = true; v.hover = false; if (v.kind === 'osprey') v.cruise = true; }
    return;
  }
  const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
  if (v.kind === 'osprey') { v.tilt = Math.min(1, v.tilt + dt / 2.4); v.rotor = 17; }
  if (!v.air) {                                                           // the take-off run, straight down its own runway
    v.speed = Math.min(Math.max(cruise, K.takeoff || 55), v.speed + 20 * dt);
    v.x += fx * v.speed * dt; v.z += fz * v.speed * dt; v.y = T(v.x, v.z); v.pitch = v.roll = 0;
    if (v.speed >= (K.takeoff || 55)) { v.air = true; v.y += 1; }
    return;
  }
  const floor = Math.max(over(v.x, v.z), over(v.x + fx * 80, v.z + fz * 80), over(v.x + fx * 190, v.z + fz * 190));
  if (!c.out && v.y - T(v.x, v.z) > 30) c.out = true;
  const f = c.aim && stillThere(c.aim) ? c.aim : null;
  const to = f ? targetPos(f) : new THREE.Vector3(Math.sin(now / 9000 + c.phase) * 150, T(0, 0), Math.cos(now / 11000 + c.phase * 2) * 200);
  const dx = to.x - v.x, dz = to.z - v.z, dist = Math.hypot(dx, dz);
  let head = Math.atan2(-dx, -dz), height = c.height + 30, dive = null, climb = null, fast = cruise, rate = Math.min(K.turn || .95, 1) * .8;
  if (!c.out) { head = v.yaw; height = 60; }
  else if (f?.air) {                                                      // a dogfight: aim ahead of it, match its speed, stay on its tail
    const vel = velocityOf(f.air), far = Math.hypot(dist, to.y - v.y), lead = far / GUNS[v.guns[0].id].speed;
    const ax = dx + vel.x * lead, az = dz + vel.z * lead;
    head = Math.atan2(-ax, -az);
    climb = clamp(Math.atan2(to.y + vel.y * lead - v.y, Math.hypot(ax, az)), -.6, .6);
    fast = clamp(vel.length() + (far - 110) * .5, Math.min(cruise, 40), Math.max(cruise, Math.min(K.top * .7, 130)));
    rate = Math.min(K.turn || .95, 1.25);
    if (far < 45) { c.lift = c.lift || 1; c.brk = Math.max(c.brk || 0, now + 900); }      // about to fly into it
  }
  else if (K.oneSide) {                                                   // the gunship keeps them off its left wing
    head = Math.atan2(dz, -dx) + clamp((dist - 170) / 80, -1, 1) * 1.2; height = 90;
  } else if (def.bomb) {
    height = 80;
    if (now < (c.hold || 0)) head = v.yaw;                                // level while the stick falls away
    else if (c.away) { head += PI; if (dist > 330) c.away = false; }
    else if (f) {
      const drop = Math.max(8, v.y - to.y), fall = Math.sqrt(2 * drop / (BULLET_GRAVITY * (def.arc || 1))), lead = v.speed * fall;
      if (Math.abs(dist - lead) < 16 && Math.abs(wrap(head - v.yaw)) < .14) { botBombs(v, c, def, fall, now); c.hold = now + 1500; c.away = true; }
      else if (dist < lead - 16) c.away = true;                           // too close for this run: go round again
    }
  } else {                                                                // a fighter: in, shoot, break off, come back
    if (c.away) { head += PI + c.turn * .4; if (dist > 240) c.away = false; }
    else if (dist < 80) c.away = true;
    else if (f && dist < 230) dive = clamp(Math.atan2(to.y - v.y, dist), -.5, .3);
  }
  if (c.out && now < (c.brk || 0)) { head = v.yaw + c.turn * 1.6; climb = .25 * c.lift; }   // breaking away
  const edge = MAP_BOT_BOUNDS[MAP] || { halfX: 320, halfZ: 430 }, slack = f?.air ? 150 : 0;
  if (Math.abs(v.x) > edge.halfX + slack || Math.abs(v.z) > edge.halfZ + slack) head = Math.atan2(v.x, v.z);        // not off the edge of the country
  const step = clamp(wrap(head - v.yaw) * 1.6, -rate, rate);
  v.yaw += step * dt; v.roll += (clamp(step * 1.2, -1, 1) - v.roll) * Math.min(1, dt * 3);
  let want = climb ?? dive ?? clamp((floor + height - v.y) / 60, -.3, .35);
  if (v.y < floor + 18) want = Math.max(want, .35);
  v.pitch += clamp(want - v.pitch, -.8 * dt, .8 * dt);
  v.speed += clamp(fast - v.speed, -20 * dt, 22 * dt);
  const flat = Math.cos(v.pitch) * v.speed * dt;
  v.x -= Math.sin(v.yaw) * flat; v.z -= Math.cos(v.yaw) * flat;
  v.y = Math.max(over(v.x, v.z) + 4, v.y + Math.sin(v.pitch) * v.speed * dt);
  bound(v);
}
// ── what every crewed gun does: bursts with a rest between them, a round that is not quite straight, and bot against bot settled at once ──
function pullsTrigger(c, def, now, burst = def.ms > 500 ? 1 : 6 + ((Math.random() * 8) | 0), rest = rnd(900, 2100)) {
  if (c.burst <= 0) { if (now < c.rest) return false; c.burst = burst; }
  c.fired = now;
  if (--c.burst <= 0) c.rest = now + rest;
  return true;
}
function botRound(c, gun, def, from, dir, miss, now, forShow = false) {                    // (forShow: whoever it hits is settled elsewhere)
  dir.x += rnd(-miss, miss); dir.y += rnd(-miss, miss) * .5; dir.z += rnd(-miss, miss); dir.normalize();
  spawnLocalBullet(from, dir, `bot_${c.id}_${now | 0}_vh`, false, def.speed, def.color, def.size, gun.id, { botId: c.id, botTeam: c.body.team, _arc: 0, visualOnly: forShow });
  if (def.big) muzzleFlash(from, 1.1);
  playWeaponSound(def.sound, { volume: .7, remote: true, position: from, source: c.id });   // (somebody else's gun: heard only nearby)
}
function botAtBot(c, gun, def, target) {
  if (Math.random() < .1) botHurts(target, c.body, gun.id, def.dmg);
  if (def.splash) for (const o of gameBots) if (!o.dead && o.id !== c.id && o !== target && Math.hypot(o.x - target.x, o.z - target.z) < def.splash[0]) botHurts(o, c.body, gun.id, def.splash[1] * .2);
}
// A plane's guns only fire when they point at somebody
function planeShoot(v, c, now) {
  const f = c.aim, K = KINDS[v.kind], gun = v.guns[0], def = GUNS[gun.id];
  if (!c.out || def.bomb || !f || !stillThere(f) || now - c.fired < Math.max(def.ms, 140)) return;
  const at = targetPos(f), from = v.g.localToWorld(new THREE.Vector3(...K.shots[0]));
  if (f.air) at.addScaledVector(velocityOf(f.air), at.distanceTo(from) / def.speed);      // ahead of it
  const dir = at.clone().sub(from), dist = dir.length();
  dir.divideScalar(dist || 1);
  if (dist > (f.air ? 380 : 260)) return;
  _a.set(K.oneSide ? -1 : 0, 0, K.oneSide ? 0 : -1).applyQuaternion(v.g.quaternion);
  if (_a.angleTo(dir) > (K.oneSide ? .9 : f.air ? .2 : .25) || terrainHit(from.x, from.y, from.z, at.x, at.y, at.z) <= 1) return;
  if (!pullsTrigger(c, def, now)) return;
  botRound(c, gun, def, from, dir, .018 + Math.min(.02, dist / 8000), now, !!f.air);
  if (f.air) airHit(v, c, f.air, def, dist, now);
  else if (f.bot) botAtBot(c, gun, def, f.bot);
}
// A stick of four. The ones that fall round you are flown like any other shell; the other bots are settled when they land
function botBombs(v, c, def, fall, now) {
  const vel = velocityOf(v), speed = Math.max(20, vel.length()), dir = vel.divideScalar(speed), id = v.guns[0].id, who = c.body;
  for (let i = 0; i < 4; i++) inMatch(i * def.ms, () => {
    if (v.bot !== c || !crewable()) return;
    const from = v.g.localToWorld(new THREE.Vector3(...KINDS[v.kind].shots[0]));
    spawnLocalBullet(from, dir.clone(), `bot_${c.id}_${now | 0}_bomb${i}`, false, def.speed, def.color, def.size, id, { botId: c.id, botTeam: c.body.team, speed });
    v.bayUntil = performance.now() + 800;
    const x = from.x + dir.x * speed * fall, z = from.z + dir.z * speed * fall;
    inMatch(fall * 1000, () => {
      if (!crewable() || !def.splash) return;
      for (const o of gameBots) if (!o.dead && !o._driving && o.id !== c.id && Math.hypot(o.x - x, o.z - z) < def.splash[0] * .7) botHurts(o, who, id, def.splash[1] * .5);
    });
  });
}

// ── bots at the wheel ──────────────────────────────────────────────────
// In King of the Hill the bots take the vehicles and guns too. Only in a match with no other real player: the vehicle
// messages speak for a person, so a bot's vehicle could not be shown to anybody else.
const CREWS = { sub: 3, hover: 4, hatch: 2, bike: 6, snow: 3, jeep: 6, tank: 5, gunheli: 3, heli: 2, mgnest: 4, aagun: 3,            // at most this many of each are manned
  jet: 2, a10: 2, p51: 2, f22: 1, su35: 1, mig31: 1, harrier: 2, osprey: 1, ac130: 1, b2: 1, b1b: 1 };
const roam = () => ({ halfX: MAP_BOT_BOUNDS[MAP]?.halfX || 200, halfZ: (MAP_BOT_BOUNDS[MAP]?.halfZ || 225) + 100 });
const crewable = () => !!match && match.type === 'br' && !match.over && !countdownActive && !inLobby && !(typeof mpMatch === 'function' && mpMatch());
let crewAt = 0, roundAt = 0;
const botOf = v => gameBots.find(b => b.id === v.bot.id && !b.dead);
function release(v, alive = true) {
  const c = v.bot;
  if (!c) return;
  const falling = isPlane(v) && v.air && !v.dead && !v.tumble ? velocityOf(v) : null;      // nobody at the stick: it goes down
  v.bot = null; v.speed = 0; v.rotor = Math.min(v.rotor || 0, 10);
  const b = c.body;
  b._driving = null;
  const mesh = remoteMeshes[b.id];
  if (mesh) { mesh.visible = true; mesh.rotation.x = mesh.rotation.z = 0; }
  if (alive && !b.dead) {                                                               // climbs out beside it
    [b.x, b.y, b.z] = beside(v); b.yVel = 0;
    if (mesh) mesh.position.set(b.x, b.y, b.z);
  }
  if (falling) crash(v, falling, .4);
}
function board(v, b) {
  const style = ['charger', 'circler', 'keeper', 'weaver'][(Math.random() * 4) | 0];
  v.bot = { id: b.id, body: b, until: performance.now() + rnd(50000, 100000), think: 0, aim: null, fired: 0, burst: 0, stuck: 0, back: 0, turn: Math.random() < .5 ? -1 : 1, rest: 0,
    style, pace: style === 'charger' ? 1 : rnd(.55, .9), range: style === 'keeper' ? rnd(55, 85) : style === 'circler' ? rnd(28, 55) : rnd(16, 32),
    height: rnd(18, 46), radius: rnd(45, 100), phase: rnd(0, TAU), away: false };
  b._driving = v;
  if (v.kind === 'gunheli' || v.kind === 'heli') { v.vx = v.vz = v.vy = 0; }
  collider(v);
}
// The bot's vehicle is finished off: by you, with `weaponId`, or by the bot `by`
function crewDies(v, weaponId, by) {
  const c = v.bot, b = c && c.body;
  release(v, false);
  wreck(v);
  if (!b || b.dead) return;
  b.x = v.x; b.z = v.z;
  if (weaponId) emitHit(b.id, `veh_kill_${Date.now()}_${b.id}`, weaponId, new THREE.Vector3(v.x, v.y + 1, v.z), false, { damageOverride: 999 });
  else if (by && !by.dead) botKills(b, by, by.weaponId);
  else killBotByHazard(b, 'vh_explosion');
}
function shotBot(v, amount, weaponId) {
  v.hp -= amount;
  evade(v, camera.position, performance.now());
  if (v.hp <= 0) crewDies(v, weaponId);
}
function botKills(victim, killer, weaponId) {
  if (victim.dead) return;
  victim.hp = 0;
  botFellsBot(victim, killer, weaponId, `bv_${Date.now()}_${victim.id}`);
}
function botHurts(victim, killer, weaponId, amount) {
  if (victim.dead) return;
  if (victim._driving) { victim._driving.hp -= amount * .5; return; }                     // (armour)
  victim.hp = Math.max(0, victim.hp - amount);
  if (victim.hp <= 0) botKills(victim, killer, weaponId);
}
// Who the crew shoots at: the nearest fighter it has a clear line to
function crewTarget(v, from, reach) {
  const found = [];
  for (const o of gameBots) if (!o.dead && o.id !== v.bot.id) { const d = Math.hypot(o.x - v.x, o.z - v.z); if (d < reach) found.push({ d, bot: o }); }
  if (!isDead && players[myId] && !(typeof isShielded === 'function' && isShielded()) && !(mine && KINDS[mine.kind].stealth && Math.hypot(mine.x - v.x, mine.z - v.z) > 90)) { const d = Math.hypot(camera.position.x - v.x, camera.position.z - v.z); if (d < reach) found.push({ d, player: true }); }
  found.sort((a, b) => a.d - b.d);
  for (const f of found.slice(0, 5)) {
    const at = f.player ? camera.position : _a.set(f.bot.x, (f.bot.y || 0) + 1.1, f.bot.z);
    if (terrainHit(from.x, from.y, from.z, at.x, at.y, at.z) <= 1) continue;
    if (!hasLineOfSight(from.x + (at.x - from.x) * .12, from.z + (at.z - from.z) * .12, at.x, at.z, from.y + (at.y - from.y) * .12, at.y)) continue;
    return f;
  }
  return found.length ? { ...found[0], unseen: true } : null;                            // (nobody in sight: drive toward the nearest)
}
const targetPos = f => f.air ? new THREE.Vector3(f.air.x, f.air.y + KINDS[f.air.kind].half[2] * .4, f.air.z) : f.player ? new THREE.Vector3(camera.position.x, camera.position.y - .5, camera.position.z) : new THREE.Vector3(f.bot.x, (f.bot.y || 0) + 1.1, f.bot.z);
// The anti-aircraft gun on an aircraft: it fires where the plane is going to be, in long bursts, once the barrels are on it
function flakShoot(v, c, now) {
  const t = c.aim.air, gun = v.guns[0], def = GUNS[gun.id];
  if (!aloft(t) || now - c.fired < 90) return;
  const from = v.mount.pitch.getWorldPosition(new THREE.Vector3()), at = targetPos(c.aim);
  at.addScaledVector(velocityOf(t), at.distanceTo(from) / def.speed);
  const dir = at.clone().sub(from), dist = dir.length();
  dir.divideScalar(dist || 1);
  _a.set(0, 0, -1).applyQuaternion(v.mount.pitch.getWorldQuaternion(new THREE.Quaternion()));
  if (dist > 420 || _a.angleTo(dir) > .15 || terrainHit(from.x, from.y, from.z, at.x, at.y, at.z) <= 1) return;
  if (!pullsTrigger(c, def, now, 10 + ((Math.random() * 9) | 0), rnd(600, 1300))) return;
  botRound(c, gun, def, from.addScaledVector(dir, 2.5), dir, .02, now, true);                // (out at the muzzles)
  airHit(v, c, t, def, dist, now, .3);
}
function crewShoot(v, c, now) {
  const f = c.aim;
  if (f?.air) { flakShoot(v, c, now); return; }
  if (!f || f.unseen || (f.bot && f.bot.dead) || (f.player && isDead)) return;
  const gun = v.guns[0];
  if (!gun) return;
  const def = GUNS[gun.id];
  if (now - c.fired < Math.max(def.ms, 140)) return;
  if (!pullsTrigger(c, def, now)) return;
  const at = targetPos(f), from = new THREE.Vector3(v.x, v.y + KINDS[v.kind].half[2] * .8, v.z), dir = at.clone().sub(from).normalize();
  for (let i = 0; i < 40 && v.box && v.box.containsPoint(from); i++) from.addScaledVector(dir, .5);        // (out past its own armour)
  dir.copy(at).sub(from).normalize();
  botRound(c, gun, def, from, dir, .02 + Math.min(.03, from.distanceTo(at) / 4000), now);   // bots are not marksmen
  if (f.bot) botAtBot(c, gun, def, f.bot);
}
function moveBox(v) {
  if (!v.box) return collider(v);
  const [hx, hz, h] = KINDS[v.kind].half, c = Math.abs(Math.cos(v.yaw)), s = Math.abs(Math.sin(v.yaw)), ex = c * hx + s * hz, ez = s * hx + c * hz;
  v.box.min.set(v.x - ex, v.y, v.z - ez); v.box.max.set(v.x + ex, v.y + h, v.z + ez);
}
function crewDrive(v, c, dt, now) {
  const K = KINDS[v.kind], f = c.aim;
  let to = f ? targetPos(f) : null;
  if (!to) to = new THREE.Vector3(Math.sin(now / 9000 + c.phase) * 140, 0, Math.cos(now / 11000 + c.phase * 2) * 170);       // nobody about: wander
  const dx = to.x - v.x, dz = to.z - v.z, dist = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), b = roam(), seen = f && !f.unseen;
  if (v.kind === 'sub') {                                                  // a bot's boat stays up and hunts along the shores
    const sn = Math.sin(v.yaw), cs = Math.cos(v.yaw), turn = T(v.x - sn * 30, v.z - cs * 30) > sea() + K.floats ? c.turn * 2 : wrap(want - v.yaw);
    driveSub(v, dt, { fwd: !f || dist > 90 ? .8 : .1, side: -clamp(turn * 1.8, -1, 1), up: 0 });
  } else if (K.ground) {
    let aim = want, fwd = 1;
    if (f && c.style === 'charger') { if (dist < 16) aim = want + c.turn * 2.3; }                                   // runs at them, swings past
    else if (f && c.style === 'circler') { if (dist < c.range + 14) aim = want + c.turn * (dist < c.range - 8 ? 2.1 : 1.5); }   // rings them
    else if (f && c.style === 'keeper') { if (seen && dist < c.range + 8) fwd = dist < c.range - 22 ? -1 : 0; }      // stops short and shoots, backs off if crowded
    else if (f) aim = want + (dist < c.range ? c.turn * 1.5 : Math.sin(now / 650 + c.phase) * .85);                 // zigzags in
    let turn = wrap(aim - v.yaw);
    const ahead = 14, ax = v.x - Math.sin(v.yaw) * ahead, az = v.z - Math.cos(v.yaw) * ahead;
    if (fwd > 0 && (surf(ax, az, v.y) - v.y > ahead * .7 || (K.floats == null && swamps(ax, az)) || (Math.abs(ax) > b.halfX || Math.abs(az) > b.halfZ) && Math.abs(turn) > .6)) turn = c.turn * 2;   // a cliff in front: go round
    let side = -clamp(turn * 1.8, -1, 1);
    if (fwd && Math.abs(v.speed) < 1.2) c.stuck += dt; else c.stuck = 0;
    if (c.stuck > 1.5) { c.back = 1.6; c.stuck = 0; c.turn = -c.turn; }
    if (c.back > 0) { c.back -= dt; fwd = -1; side = c.turn; }
    driveGround(v, dt, { fwd: fwd * (.5 + c.pace / 2), side });
    v.speed = Math.min(v.speed, K.ground.top * c.pace);
  } else {
    const floor = over(v.x, v.z), ahead = over(v.x - Math.sin(v.yaw) * 40, v.z - Math.cos(v.yaw) * 40), height = Math.max(floor, ahead) + c.height + Math.sin(now / 2300 + c.phase) * 4;
    const hold = clamp((dist - c.radius) / 40, -.5, .8);
    let fwd = hold, side = 0;
    if (c.style === 'charger') { if (dist < 30) c.away = true; else if (dist > c.radius + 45) c.away = false; fwd = c.away ? -.75 : .9; side = c.away ? c.turn * .5 : 0; }   // strafing runs
    else if (c.style === 'circler') side = dist < c.radius + 25 ? c.turn * .55 : 0;
    else if (c.style === 'weaver') side = Math.sin(now / 1100 + c.phase) * .65;
    driveHeli(v, dt, { yaw: want, fwd, side, up: clamp((height - v.y) / 8, -.7, 1) });
  }
  v.x = clamp(v.x, -b.halfX, b.halfX); v.z = clamp(v.z, -b.halfZ, b.halfZ);
}
// the bot itself goes where its vehicle goes: seen standing in a jeep or behind a gun, shut away inside a tank or a helicopter
function seat(v, c) {
  const K = KINDS[v.kind], mesh = remoteMeshes[c.id];
  c.body.x = v.x; c.body.z = v.z; c.body.y = v.y; c.body.yVel = 0;
  if (!mesh) return;
  mesh.visible = !!K.stand && Math.hypot(v.x - camera.position.x, v.z - camera.position.z) < 150;
  if (K.stand) { mesh.position.copy((v.kind === 'jeep' || !v.mount || v.parts ? v.g : v.mount.yaw).localToWorld(_b.set(...K.stand))); astride(mesh, v, v.yaw + (v.mount ? v.mount.yaw.rotation.y : 0)); }
  else mesh.position.set(v.x, v.y, v.z);
}
function botCrews(dt, now) {
  if (!crewable() || !gameBots.length) { for (const v of fleet) if (v.bot) { if (isPlane(v)) home(v); else release(v); } roundAt = 0; return; }
  roundAt = roundAt || now;
  const frozen = !!(adminCheats.freezeBots && currentUser?.isAdmin);                   // the admin's freeze holds crews too
  if (!frozen && now > crewAt) {                                                          // somebody climbs into something
    crewAt = now + 700;
    const count = {};
    for (const v of fleet) if (v.bot) count[v.kind] = (count[v.kind] || 0) + 1;
    const early = now - roundAt < 20000;                                                  // the first 20 s, what is near you is yours
    const fliers = fleet.filter(f => f.bot && isPlane(f)).length;
    let free = fleet.filter(v => !v.bot && !v.driver && !v.dead && !v.tumble && v !== mine && (count[v.kind] || 0) < (CREWS[v.kind] || 0)
      && (!early || Math.hypot(v.x - camera.position.x, v.z - camera.position.z) > 90)
      && (isPlane(v) ? fliers < AIR_CREWS : Math.abs(v.x) <= roam().halfX && Math.abs(v.z) <= roam().halfZ));
    const flak = free.filter(f => f.kind === 'aagun');
    if (flak.length && Math.random() < .4 && fleet.some(aloft)) free = flak;            // something is up there: somebody runs for the flak
    else if (Math.random() < .5 && free.some(isPlane)) free = free.filter(isPlane);     // the runway gets its share of takers
    if (free.length) {
      const v = free[(Math.random() * free.length) | 0];
      let best = null, d2 = (isPlane(v) ? 260 : v.kind === 'aagun' ? 200 : 90) ** 2;     // (pilots and flak gunners come from further off)
      for (const b of gameBots) {
        if (b.dead || b._driving || b.state === 'target') continue;
        const d = (b.x - v.x) ** 2 + (b.z - v.z) ** 2;
        if (d < d2) { d2 = d; best = b; }
      }
      // it gets in from right beside it, or where nobody can see it happen
      const clear = isPlane(v) ? 45 : 150;
      if (best && (d2 < 7 * 7 || unseen(v.x, v.y + 2, v.z, clear) && unseen(best.x, (best.y || 0) + 1, best.z, clear))) board(v, best);
    }
  }
  for (const v of fleet) {
    const c = v.bot;
    if (!c) continue;
    const b = botOf(v);
    if (!b || b !== c.body || v.driver) { release(v, false); continue; }
    if (frozen || c.body._stunActive) {                                                    // held: engine idling, guns silent
      c.until += dt * 1000; v.speed = v.vx = v.vy = v.vz = 0;
      place(v); moveBox(v); seat(v, c);
      continue;
    }
    if (now > c.until && !flies(v)) { release(v); continue; }
    if (now > c.think) {
      c.think = now + rnd(350, 600);
      const from = new THREE.Vector3(v.x, v.y + KINDS[v.kind].half[2] + .5, v.z);
      c.aim = (hunts(v) && airTarget(v, c)) || (v.kind === 'aagun' && airTarget(v, c, 450)) || crewTarget(v, from, isPlane(v) ? 500 : flies(v) ? 260 : KINDS[v.kind].fixed ? 130 : 180);
      if (c.aim && !c.aim.air && !c.aim.unseen && Math.hypot(targetPos(c.aim).x - v.x, targetPos(c.aim).z - v.z) > (flies(v) ? 130 : 100)) c.aim.unseen = true;
      // the other side of the fight: fighters on foot nearby wear it down, and one of them can finish it off
      let n = 0, one = null;
      if (!isPlane(v) || !v.air) for (const o of gameBots) if (!o.dead && !o._driving && o.id !== c.id && (o.x - v.x) ** 2 + (o.z - v.z) ** 2 < 55 * 55) { n++; one = o; }
      if (n) { v.hp -= Math.min(n, 4) * (v.kind === 'tank' ? 1.5 : 2.5); if (v.hp <= 0) { crewDies(v, null, one); continue; } }
    }
    const t = c.aim;
    if (isPlane(v)) crewFly(v, c, dt, now); else if (!KINDS[v.kind].fixed) crewDrive(v, c, dt, now);
    if (v.bot !== c) continue;
    if (v.dead) { release(v, false); continue; }
    if (v.hp <= 0) { crewDies(v, null); continue; }
    if (v.tumble) { const who = c.body; release(v, false); if (!who.dead) { who.x = v.x; who.z = v.z; killBotByHazard(who, 'vh_explosion'); } continue; }
    if (t) {                                                                              // swing the gun round
      const p = targetPos(t);
      if (t.air && v.kind === 'aagun') p.addScaledVector(velocityOf(t.air), Math.hypot(p.x - v.x, p.y - v.y, p.z - v.z) / GUNS[v.guns[0].id].speed);   // lead it
      const turn = wrap(Math.atan2(v.x - p.x, v.z - p.z) - v.yaw);
      if (v.mount && v.kind !== 'howitzer' && v.kind !== 'cannon') {       // and tip it up or down at them (not the lobbing guns)
        const M = KINDS[v.kind].mount, step = M.traverse * dt, elev = Math.atan2(p.y - v.y - KINDS[v.kind].half[2] * .8, Math.hypot(p.x - v.x, p.z - v.z));
        const had = v.mount.pitch.rotation.x; tipGun(v, had + clamp(gunLevel(v, elev, turn) - had, -step, step));
      }
      if (v.mount) { const step = KINDS[v.kind].mount.traverse * dt * 1.5; v.mount.yaw.rotation.y += clamp(wrap(turn - v.mount.yaw.rotation.y), -step, step); }
      if (v.kind === 'gunheli') v.refs.turret.rotation.y = clamp(turn, -1.9, 1.9);
    }
    place(v); moveBox(v);
    if (isPlane(v)) planeShoot(v, c, now); else crewShoot(v, c, now);
    seat(v, c);
  }
}

// ── the parachute ──────────────────────────────────────────────────────
// Bail out of an aircraft up high and you come down under a canopy: WASD steers, Shift drops faster, Space holds you up a
// little. Space also opens it if you are a long way above the ground for any other reason (off a sky ramp, say).
let chute = null, canopy = null, spaceWas = false;
function canopyMesh() {
  const g = new THREE.Group(), gores = 10;
  for (let i = 0; i < gores; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(3.2, 3, 6, i / gores * TAU, TAU / gores, 0, PI * .42),
      new THREE.MeshLambertMaterial({ color: i % 2 ? 0xf2f0e8 : 0xd8432f, side: THREE.DoubleSide }));
    g.add(m);
  }
  const pts = [], rim = 3.2 * Math.sin(PI * .42), low = 3.2 * Math.cos(PI * .42);
  for (let i = 0; i < gores; i++) { const a = i / gores * TAU; pts.push(new THREE.Vector3(Math.cos(a) * rim, low, Math.sin(a) * rim), new THREE.Vector3(0, -2.6, 0)); }
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x333333 })));
  return g;
}
function chuteOpen(vx = 0, vz = 0) {
  chute = { vx, vz, vy: -2 };
  canopy = canopy || canopyMesh(); scene.add(canopy);
  canopy.position.copy(camera.position).y += 3.6; canopy.scale.setScalar(.2);
  playerYVel = 0; slamState = null;
}
function chuteOff() { chute = null; if (canopy) scene.remove(canopy); }
// Called from the game's movement step: true while the parachute is doing the moving
function chuteStep(dt) {
  const space = !!keys['Space'], pressed = space && !spaceWas;
  spaceWas = space;
  if (!onMap || isDead || mine) { if (chute) chuteOff(); return false; }
  const p = camera.position, feet = p.y - 1.65;
  if (feet < sea()) { if (chute) chuteOff(); return false; }                 // splashdown
  if (!chute) {
    if (!pressed || feet - floorAt(near(p.x, p.z, 8), p.x, p.z, feet) < 14) return false;
    chuteOpen();
  }
  const I = input(), s = Math.sin(euler.y), c = Math.cos(euler.y), k = Math.min(1, dt * 1.6);
  chute.vx += ((-s * I.fwd + c * I.side) * 15 - chute.vx) * k; chute.vz += ((-c * I.fwd - s * I.side) * 15 - chute.vz) * k;
  const sink = keys['ShiftLeft'] || keys['ControlLeft'] ? 22 : space ? 4.5 : 9;
  chute.vy += (-sink - chute.vy) * Math.min(1, dt * 2);
  let nx = p.x + chute.vx * dt, nz = p.z + chute.vz * dt;
  const list = near(nx, nz, 12), b = MAP_BOUNDS[MAP];
  if (b) { nx = clamp(nx, -b.halfX + 15, b.halfX - 15); nz = clamp(nz, -b.halfZ + 15, b.halfZ - 15); }
  if (blocked(list, nx, nz, .45, feet, 1.8)) { chute.vx = chute.vz = 0; nx = p.x; nz = p.z; }
  const floor = floorAt(list, nx, nz, feet + .2), y = Math.max(floor, feet + chute.vy * dt);
  p.set(nx, y + 1.65, nz);
  playerYVel = 0; slamState = null;
  canopy.position.set(nx, p.y + 3.6, nz); canopy.scale.setScalar(Math.min(1, canopy.scale.x + dt * 3));
  canopy.rotation.set(chute.vz * .008, 0, -chute.vx * .008);
  if (y <= floor + .02) chuteOff();
  return true;
}

// ── controls ───────────────────────────────────────────────────────────
function toggleView() { third = !third; }
function interact() {
  if (mine) { leave(); return true; }
  const v = nearest();
  if (!v) return false;
  enter(v);
  return true;
}
// While you are in one, the foot soldier's keys do nothing
const HELD = new Set(['KeyE', 'KeyB', 'KeyR', 'KeyG', 'KeyH', 'KeyT', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'ShiftLeft', 'ControlLeft', 'Space']);
function key(e) {
  if (mine?.kind === 'osprey' && e.code === 'KeyV') { if (!e.repeat) toggleFlightMode(); e.preventDefault(); return true; }
  const special = mine && !mine.tumble && KINDS[mine.kind].keys?.[e.code];
  if (special) { if (!e.repeat) special(mine, API); e.preventDefault(); return true; }
  if (mine && e.code === 'KeyR') { if (!e.repeat) for (const g of mine.guns) if (!g.reloadAt && g.ammo < GUNS[g.id].mag) g.reloadAt = performance.now() + GUNS[g.id].reload; return true; }
  if (e.code === 'KeyF') { if (!e.repeat && interact()) { e.preventDefault(); return true; } return !!mine; }
  return !!mine && HELD.has(e.code);
}
// The second button: hold for a zoom or a second gun; a tap swaps an artillery piece between a flat and a lobbed shot
function alt(down) {
  if (!mine) return;
  const K = KINDS[mine.kind];
  if (K.alt === 'arc') { if (down) mine.high = !mine.high; } else if (K.alt === 'mode') { if (down) K.onAlt(mine, API); } else trig[1] = down;
}
document.addEventListener('mousedown', e => {
  if (!mine || (!pointerLocked && !onGameView(e.target))) return;
  if (e.button === 0) trig[0] = true; else if (e.button === 2) alt(true);
}, true);
document.addEventListener('mouseup', e => { if (e.button === 0) trig[0] = false; else if (e.button === 2 && mine) trig[1] = false; }, true);
window.addEventListener('blur', () => { trig[0] = trig[1] = false; });
for (const ev of ['touchend', 'touchcancel']) document.addEventListener(ev, e => { if (e.target?.id === 'btn-fire') trig[0] = false; }, true);

const API = { T, near, blocked, treeAt, bound, crash, explode, velocityOf, fly: driveJet, hover: driveHeli, dress, say: showAnnouncement };
window.PVP_VEHICLES = {
  addAircraft, stockUp, mapGone, putAway, tick, drive, reset, key, interact, toggleView, toggleFlightMode, absorb, leave, struck, blast, wave, bigBoom, boom, crash,
  near: () => !!nearest(),
  fire: () => { trig[0] = true; },
  viewCamera: () => (third || mine?.tumble ? viewCam : camera),
  weaponName: id => (GUNS[String(id).replace('_splash', '')]?.name) || (id === RAM ? 'Run Over' : null),
  GUNS, KINDS, release, board, chuteStep,
  get chuting() { return !!chute; },
  get fleet() { return fleet; },
};
eachFrame('drivable-vehicles', tick, 'remote-gunships');
})();
