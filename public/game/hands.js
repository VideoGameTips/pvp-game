// ── Weapon switching ───────────────────────────────────────────────────────
// ── ✨ Equip animations ──────────────────────────────────────────────────────
// A skin can make an entrance. When its gun is drawn, the model's own pieces
// start somewhere else and come together: crystal shards hanging in space that
// fuse into an AK, a sheet of paper folding itself into a pistol, bricks
// dropping in and stacking. It is purely something to look at. The moment you
// fire, reload or aim, the gun is simply finished -- a skin can never make you
// slower to shoot than the stock weapon, because skins do not change fights.
//
// `var`, not `let`: switchWeapon and equipActiveSlot can run early in a match
// start, and a let read before this line is reached would throw and stop the
// whole file (the same trap that crashed the game on an equipped skin once).
var _equip = null;

function _eqEase(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
function _eqBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function _eqBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}
const _eqClamp = v => Math.max(0, Math.min(1, v));
// The pieces are the model's own top-level parts -- never the hands (they wait
// where the gun will be) and never the muzzle flash. Each one's resting
// transform is taken once and kept, so an animation cut short can always be put
// back exactly.
function _equipPieces(model, whole = false) {
  const out = _outerPieces(model);
  if (whole || out.length > 2) return out;
  // The whole gun hangs in one group: taken as it is, all of it would blink out and in. Its own pieces come apart instead.
  const inner = out.map(c => c.isGroup && c.children.length > 2 ? _outerPieces(c) : []).sort((a, b) => b.length - a.length)[0];
  return inner && inner.length > 2 ? inner : out;
}
function _outerPieces(model) {
  const out = [];
  for (const c of model.children) {
    if (c === model._flash || c === model._aimOnlySight || c.userData.legendFx || c.userData.eqFx) continue;
    let hand = !!(c.userData && c.userData.vmHand);
    if (!hand) c.traverse(o => { if (o.userData && o.userData.vmHand) hand = true; });
    if (hand) continue;
    if (!c.userData.eqHome) c.userData.eqHome = {
      p: (c._home || c.position).clone(), q: c.quaternion.clone(), s: c.scale.clone() };
    out.push(c);
  }
  return out;
}

var _EQ_X = new THREE.Vector3(1, 0, 0), _EQ_Y = new THREE.Vector3(0, 1, 0), _EQ_Z = new THREE.Vector3(0, 0, 1);
var _EQ_FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);   // side-on, for a laid-out net
function _eqOut(t) { return 1 - Math.pow(1 - t, 3); }
function _eqHomeOf(c) {
  if (!c.userData.eqHome) c.userData.eqHome = {
    p: (c._home || c.position).clone(), q: c.quaternion.clone(), s: c.scale.clone() };
  return c.userData.eqHome;
}

// The model's own bounds, in its own space -- where to put a scabbard, a cube.
function _eqLocalBox(model, pieces) {
  model.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const B = new THREE.Box3();
  for (const c of pieces) c.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    B.union(o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
  });
  return B;
}
// Things an entrance brings with it and takes away again: the cube the pistol comes out of, the storm of leaves, the bat's shockwave. Each hangs what it
// needs on the weapon with `put` (finishEquip takes it off again) and gives back how it all looks at time t.
const _eqSheet = (color, opacity, light) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, ...(light && { blending: THREE.AdditiveBlending, depthWrite: false }) });
const _eqLine = (color, points, Kind = THREE.LineSegments) => new Kind(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 }));
const EQ_PROPS = {
  cube(put, ctr) {                             // spins, then unfolds
    const cube = put(new THREE.Group(), ctr), S = 0.09;
    const faces = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]].map(at => {
      const f = new THREE.Group(), n = new THREE.Vector3(...at), home = n.clone().multiplyScalar(S / 2);
      f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(S, S)), new THREE.LineBasicMaterial({ color: 0xff2a1a, transparent: true })); edge.position.z = 0.0005;
      f.add(new THREE.Mesh(new THREE.PlaneGeometry(S, S), _eqSheet(0x0c0608, 1)), edge); cube.add(f);
      return { f, n, home };
    });
    return t => {
      const k = _eqEase(_eqClamp((t - 0.30) / 0.25));
      cube.rotation.set(t * 5, t * 7, 0); cube.visible = k < 1;
      for (const { f, n, home } of faces) { f.position.copy(home).addScaledVector(n, k * 0.05); f.rotation.x = k * 1.4; for (const x of f.children) x.material.opacity = 1 - k; }
    };
  },
  ashform(put, ctr, box) {                     // FFA Legend AK: grey ash swirls in and settles into the rifle's shape; the rest blows away
    const ash = put(new THREE.Group(), ctr), geo = new THREE.PlaneGeometry(0.0052, 0.0052), mats = [0xb4b4bc, 0x8a8a92, 0x5e5e66, 0xd4d4dc].map(c => _eqSheet(c, 1));
    const len = Math.max(0.1, box.max.z - box.min.z), hh = Math.max(0.05, box.max.y - box.min.y), ww = Math.max(0.04, box.max.x - box.min.x);
    const flakes = Array.from({ length: 90 }, (_, i) => {
      const f = new THREE.Mesh(geo, mats[i % 4]); ash.add(f);
      return { f, tx: (Math.random() - 0.5) * ww, ty: (Math.random() - 0.5) * hh, tz: (Math.random() - 0.5) * len, a0: Math.random() * 6.283, r0: 0.05 + Math.random() * 0.12, h0: (Math.random() - 0.5) * len * 1.4,
        sp: 0.6 + Math.random() * 0.9, rise: 0.05 + Math.random() * 0.12, rot: [Math.random() * 6, Math.random() * 6, Math.random() * 6] };
    });
    return t => {
      const conv = _eqEase(_eqClamp(t / 0.62)), out = _eqClamp((t - 0.6) / 0.4);
      for (const L of flakes) {
        const r = L.r0 * (1 - conv) + 0.006, a = L.a0 + t * 8 * L.sp * (1 - conv * 0.6);
        L.f.position.set(L.tx * conv + Math.cos(a) * r, L.ty * conv + Math.sin(a) * r + out * out * L.rise, L.tz * conv + L.h0 * (1 - conv));
        L.f.rotation.set(L.rot[0] + t * 6, L.rot[1] + t * 4, L.rot[2]); L.f.scale.setScalar(Math.max(0.001, 1 - out * out * 0.9));
      }
      for (const m of mats) m.opacity = 1 - out;
      ash.visible = out < 1;
    };
  },
  foldout(put, ctr, box) {                     // FFA Legend SG8: the glowing sheet the net is laid out on; it folds away as the gun closes up
    const w = (box.max.z - box.min.z) * 1.3 + 0.07, x = w / 2, y = 0.125, at = (a, b) => new THREE.Vector3(a, b, 0), sheet = put(new THREE.Group(), at(ctr.x, ctr.y).setZ(ctr.z - 0.085));
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, y * 2), _eqSheet(0xff2a1a, 0, true));
    const creases = _eqLine(0xff7a55, [1, 2, 3, 4, 5].flatMap(i => [at(w * i / 6 - x, -y), at(w * i / 6 - x, y)]).concat(at(-x, 0), at(x, 0)));
    const rim = _eqLine(0xffb08a, [at(-x, -y), at(x, -y), at(x, y), at(-x, y)], THREE.LineLoop);
    sheet.add(plane, creases, rim);
    return t => {
      const appear = _eqOut(_eqClamp(t / 0.14)), fold = _eqClamp((t - 0.38) / 0.4), fade = 1 - _eqClamp((t - 0.4) / 0.3), shown = appear * fade;
      plane.material.opacity = 0.2 * shown * (0.85 + 0.15 * Math.sin(t * 46)); creases.material.opacity = 0.75 * shown; rim.material.opacity = 0.95 * shown;
      sheet.scale.set(Math.max(0.001, 1 - 0.7 * fold), Math.max(0.001, 0.25 + 0.75 * appear), 1); sheet.visible = fade > 0.001;
    };
  },
  leafstorm(put, ctr, box) {                   // FFA Legend Katana: a black tornado of leaves round the blade: builds, holds, blows away
    const storm = put(new THREE.Group(), ctr), shape = new THREE.Shape(), z0 = box.max.z - ctr.z, z1 = box.min.z - ctr.z;
    shape.moveTo(0, -1); shape.quadraticCurveTo(0.95, -0.15, 0, 1); shape.quadraticCurveTo(-0.95, -0.15, 0, -1);
    const geo = new THREE.ShapeGeometry(shape).scale(0.008, 0.008, 0.008), mats = [0x050306, 0x120609, 0x2a0508].map(c => _eqSheet(c, 1));
    const leaves = Array.from({ length: 64 }, (_, i) => {
      const m = new THREE.Mesh(geo, mats[i % 3]); storm.add(m);
      return { m, a0: Math.random() * 6.283, h: Math.random(), r: 0.6 + Math.random() * 0.7, sp: 0.8 + Math.random() * 0.8, sx: Math.random() * 6, sy: Math.random() * 6, big: 0.7 + Math.random() * 0.9 };
    });
    const cones = [0, 1, 2].map(i => {
      const m = _eqSheet(0x000000, 0), c = new THREE.Mesh(new THREE.CylinderGeometry(0.025 + i * 0.006, 0.008, Math.max(0.2, z0 - z1), 14, 1, true), m); m.depthWrite = false;
      c.rotation.x = Math.PI / 2; c.position.z = (z0 + z1) / 2; storm.add(c); return c;
    });
    return t => {
      const grow = _eqOut(_eqClamp(t / 0.22)), out = _eqClamp((t - 0.7) / 0.3), env = grow * (1 - out * out);
      for (const L of leaves) {
        const r = (0.012 + 0.034 * L.h * L.r) * (0.3 + 0.7 * grow) * (1 + out * 1.6), a = L.a0 + t * (9 + 7 * L.h) * L.sp + out * 5;
        L.m.position.set(Math.cos(a) * r, Math.sin(a) * r, z0 + (z1 - z0) * (L.h * (0.2 + 0.8 * grow)) - out * out * 0.35 * L.sp);
        L.m.rotation.set(L.sx + t * 7 * L.sp, L.sy + t * 5, a); L.m.scale.setScalar(Math.max(0.001, env * L.big));
      }
      for (const m of mats) m.opacity = 1 - out;
      cones.forEach((c, i) => { c.rotation.z = t * (6 + i * 2) * (i % 2 ? -1 : 1); c.material.opacity = 0.16 * env * (1 - out); c.scale.set(env * (1 + out * 1.5), 1, env * (1 + out * 1.5)); });
      storm.visible = out < 1;
    };
  },
  blackhole(put, ctr) {                        // a core, a disk and a ring of light: grows, spins, and collapses in a flash
    const hole = put(new THREE.Group(), ctr), disk = new THREE.Mesh(new THREE.RingGeometry(0.026, 0.060, 48), _eqSheet(0xffffff, 0.8, true)); disk.rotation.x = 1.25;
    hole.add(new THREE.Mesh(new THREE.SphereGeometry(0.020, 20, 14), new THREE.MeshBasicMaterial({ color: 0x000000 })), disk, new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0018, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffffff })));
    return t => { const gone = _eqClamp((t - 0.78) / 0.2); hole.scale.setScalar(Math.max(0.001, _eqOut(_eqClamp(t / 0.2)) * (1 - gone))); disk.rotation.z = t * 14; hole.visible = gone < 1; };
  },
  petals(put, ctr, box) {                      // thirty-six petals, spiralling in onto the blade
    const all = put(new THREE.Group()), geo = new THREE.CircleGeometry(0.006, 6), mats = [0xffb7d5, 0xffc9e0, 0xff9ec4].map(color => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    const petals = Array.from({ length: 36 }, (_, i) => {
      const m = new THREE.Mesh(geo, mats[i % 3]); all.add(m);
      return { m, a0: Math.random() * 6.283, r0: 0.14 + Math.random() * 0.09, z: box.min.z + Math.random() * (box.max.z - box.min.z), spin: Math.random() * 6 };
    });
    return t => {
      const k = _eqEase(_eqClamp(t / 0.75));
      for (const { m, a0, r0, z, spin } of petals) {
        const r = r0 * (1 - k), a = a0 + t * 8;
        m.position.set(ctr.x + Math.cos(a) * r, ctr.y + Math.sin(a) * r * 0.7, z); m.rotation.set(t * spin, t * spin * 0.7, a); m.scale.set(1, 0.6, 1).multiplyScalar(Math.max(0.001, 1 - _eqClamp((t - 0.6) / 0.25)));
      }
    };
  },
  scan(put, ctr, box) {                        // the scan line itself
    const size = box.getSize(new THREE.Vector3()), line = put(new THREE.Mesh(new THREE.PlaneGeometry(Math.max(size.x, 0.05) * 2.2, size.y * 1.4), _eqSheet(0x3ad8ff, 0.35, true)), new THREE.Vector3(ctr.x, (box.min.y + box.max.y) / 2, box.max.z));
    return t => { const k = _eqClamp((t - 0.1) / 0.75); line.position.z = box.max.z - size.z * k; line.visible = t > 0.08 && k < 1; };
  },
  slam(put, ctr, box) {                        // the shockwave
    const ring = put(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 32), _eqSheet(0xff2a1a, 0.9, true)), new THREE.Vector3(ctr.x, box.min.y, ctr.z)); ring.rotation.x = Math.PI / 2;
    return t => { const k = _eqClamp((t - 0.55) / 0.45); ring.visible = t >= 0.55; ring.scale.setScalar(1 + k * 4); ring.material.opacity = 0.9 * (1 - k); };
  },
};
function _eqStepProps(e, t) {
  const m = e.model, obsidian = m._legendMats?.obsidian, heat = (color, much) => { obsidian.emissive.setHex(color); obsidian.emissiveIntensity = much; };
  m._fireGate = t < 0.85 ? 0 : (t - 0.85) / 0.15; m._fireBoost = 0;                            // the fire is kept back until the very end
  if (obsidian && e.type === 'bowform') heat(0xff4a22, t < 0.44 ? 0.7 : 0.7 + 2.6 * Math.pow(1 - _eqClamp((t - 0.44) / 0.5), 1.5));      // the riser smoulders; the wings are white-hot as they open, and cool to black
  if (obsidian && e.type === 'ashform') {                                                      // ash grey while it forms, then the heat catches
    heat(0x77777f, 1.0 + (t > 0.7 ? 2.6 * Math.pow(1 - _eqClamp((t - 0.7) / 0.3), 1.4) : 0)); obsidian.emissive.lerp(new THREE.Color(0xff3314), _eqClamp((t - 0.62) / 0.2));
  }
  if (obsidian && e.type === 'foldout') heat(0xff5a28, (t < 0.8 ? 1.5 + 0.5 * Math.sin(t * 44) : 0) + (t > 0.72 ? 3.4 * Math.pow(1 - _eqClamp((t - 0.72) / 0.28), 1.6) : 0));
  if (obsidian && e.type === 'leafstorm') heat(0xff2010, t > 0.5 && t < 0.9 ? 1.6 * Math.sin((t - 0.5) / 0.4 * Math.PI) : 0);
  e.prop?.(t);
}

// ⏱️ EQUIP TIME. Switching used to be only a picture: the gun rose over a fifth of a second and you could shoot the
// instant you pressed the key. Now it is real: the new item cannot shoot, swing, be thrown, reload or use its ability
// until it is up, and the draw animation lasts exactly that long. Small blades are the quickest; sidearms take 0.3-0.5 s
// (the pistol the least); a rifle is about 0.7 s; the long, heavy things take most of a second or
// more; nothing takes longer than EQUIP_MS_MAX. The game's own "weight" cannot say which is which (every sidearm and
// utility is the same 0.05, and the minigun shares a 0.30 with the sledge), so this is a table, by id, with a
// default for each slot for anything new.
const EQUIP_MS_MAX = 1500;
const EQUIP_MS = {
  guardian: 320, ironclad: 480, sidewinder: 360, phantom: 310,
  vanguard: 700, sentinel: 850, enforcer: 760, warden: 1100, longbow: 1250, spectre: 540, outlaw: 640, breach: 700,
  tempest: 340, raptor: 520, bulldog: 700,
  // sidearms: 0.3-0.5 s, the plain pistol the quickest gun there is
  pistol: 300, laser_pointer: 310, duelist_pistol: 310, snub_revolver: 320, machine_pistol: 330, taser: 330,
  throwing_knives: 330, revolver: 340, cycler: 340, dart_gun: 340, auto_revolver: 350, slingshot: 360,
  machine_revolver: 370, mauser: 370, flare: 380, cream_pie: 380, gunslinger: 380, frost_blaster: 390,
  nail_gun: 400, continuum: 420, shorty: 440, sawed_off: 440, gatecrasher: 460, traffic_cone: 470,
  akimbo: 480, hand_cannon: 500,
  // primaries: all slower than any sidearm. SMGs first, a rifle in about 0.7 s, then the long and the heavy
  mp40: 520, vector: 520, p90: 550, paintball: 560, crossbow: 650, boombow: 650, burst: 680, sg8: 680,
  air_rifle: 700, ak20: 700, m4a1_arena: 700, lever: 750, twin_ar: 760, swarm_rifle: 760,
  m1_garand: 800, storm_bloom: 800, freeze_gun: 800, cyroclasm: 850, srx: 900, flamethrower: 900,
  grenade_launcher: 950, railgun: 1000, rpd: 1000, rpg: 1100, mg42: 1150, bazooka: 1150,
  // newer primaries. All but the compact SMG and the carbine keep the 800 ms they were already getting from the default.
  mmg: 540, m4_commando: 700, harpoon_gun: 800, energy_rifle: 800, gravity_cannon: 800, mosquito: 800, volt_arc: 800,
  corkscrew: 800, thorncaster: 800, m12: 800, rad_pulse: 800,
  riftmaker: 850, resonator: 850, afterimage: 340,
  chain_gun: 1200, javelin_launcher: 1200, mortar_rifle: 1250, amr: 1300, minigun: 1500,
  // melees: small blades are nearly instant, a big weapon is a hoist
  fists: 100, knife: 120, baguette: 130, katana: 170, sabre: 170, spear: 220, bat: 220,
  frying_pan: 240, scythe: 300, combat_axe: 380, chain_hammer: 400, riot_shield: 450, sledge: 520, chainsaw: 600,
};
const EQUIP_MS_DEFAULT = { primary: 800, secondary: 400, melee: 220, support: 250 };
function equipMsFor(item, slot) {
  const atOnce = modeRules().swapMs?.(); if (atOnce) return atOnce;                          // (the range)
  const id = item && (item.baseId || item.id);
  const ms = (id && EQUIP_MS[id] != null) ? EQUIP_MS[id] : (EQUIP_MS_DEFAULT[slot] || 300);
  return Math.max(60, Math.min(EQUIP_MS_MAX, ms));
}
let equipReadyAt = 0, _equipDur = 0, _heldEquipKey = '', _equipInstant = false;
function equipReady() { return performance.now() >= equipReadyAt; }
// Pressing FIRE while the item is still coming up: say why, once in a while (the bar under the crosshair shows how long).
let _equipNudgeAt = 0;
function equipNudge() {
  const now = performance.now();
  if (now - _equipNudgeAt < 400) return;
  _equipNudgeAt = now;
  try { playSoundEvent('click', { volume: 0.2, pitch: 0.8, minGap: 120 }); } catch (e) {}
}
// A thin bar under the crosshair that drains while the item comes up (not shown for the quick ones).
function updateEquipBar() {
  let bar = document.getElementById('equip-bar');
  const left = equipReadyAt - performance.now();
  if (!(left > 0 && _equipDur >= 350 && gameStarted && !isDead)) { if (bar) bar.style.display = 'none'; return; }
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'equip-bar';
    bar.style.cssText = 'position:fixed;left:50%;top:calc(50% + 38px);width:84px;height:5px;margin-left:-42px;z-index:60;pointer-events:none;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.35);border-radius:3px;overflow:hidden;';
    bar.innerHTML = '<div style="height:100%;background:#ffd866;width:0%"></div>';
    document.body.appendChild(bar);
  }
  bar.style.display = 'block';
  bar.firstChild.style.width = Math.max(0, Math.min(100, (1 - left / _equipDur) * 100)) + '%';
}

const DEFAULT_EQUIP_POSES = {
  slide: [.12, -.26, -.25], rack: [.10, -.18, -.18], bolt: [.16, .28, -.22],
  cylinder: [.08, .35, -.32], pump: [-.18, .08, -.12], string: [.06, -.32, .14],
  heavy: [-.20, .12, .14], energy: [.04, -.24, .22], blade: [.22, .30, -.32],
  fists: [-.18, -.12, .18], utility: [.16, -.20, .22]
};
function startDefaultEquip(model, item, slot, ms) {
  const now = performance.now();
  const duration = ms == null ? equipMsFor(item, slot) : Math.max(0, Math.min(ms, equipMsFor(item, slot)));
  if (!duration) return;
  const id = item.baseId || item.id;
  let profile = slot === 'melee' ? 'blade' : slot === 'support' ? 'utility' : 'rack';
  if (id === 'fists') profile = 'fists';
  else if (/revolver|cycler|gunslinger/.test(id)) profile = 'cylinder';
  else if (id === 'longbow' || id === 'sentinel') profile = 'bolt';
  else if (id === 'ironclad') profile = 'cylinder';
  else if (id === 'outlaw' || id === 'breach') profile = 'pump';
  else if (id === 'warden') profile = 'heavy';
  else if (/bow|slingshot/.test(id)) profile = 'string';
  else if (/sg8|shorty|sawed_off|shotgun|storm_bloom/.test(id)) profile = 'pump';
  else if (/sniper|srx|amr|railgun|lever/.test(id)) profile = 'bolt';
  else if (/minigun|chain_gun|rpd|mg42|rpg|bazooka|mortar|javelin/.test(id)) profile = 'heavy';
  else if (/freeze|frost|cyroclasm|continuum|taser|hellfire|laser/.test(id)) profile = 'energy';
  else if (slot === 'secondary') profile = 'slide';
  const sound = slot === 'melee' ? (id === 'fists' ? 'rustle' : 'shing')
    : slot === 'support' ? 'rustle' : profile === 'energy' ? 'click' : 'rack';
  const deadline = equipReadyAt > now && _equipDur === ms ? Math.min(now + duration, equipReadyAt) : now + duration;
  _beginEquip(model, { equip: id === 'ak20' ? 'draw' : 'ready', defaultEquip: true,
    profile, itemId: id, equipMs: duration, deadline,
    equipBeats: [[.42, sound], [.72, slot === 'melee' || slot === 'support' ? 'rustle' : 'click']] }, slot === 'melee', slot === 'support');
}

function startEquipAnim(idx, ms) {
  finishEquip();
  try {
    const model = weaponModels[idx], w = WEAPONS[idx];
    if (!model || !w) return;
    if (camera.aspect < 1 && model === weaponModels[currentWeaponIdx]) setWeaponADSPos(false);
    const fx = _skinFxFor(w.id);
    // Skin entrances keep their choreography; stock draws share the gameplay deadline.
    if (fx && fx.equip) _beginEquip(model, fx, false);
    else startDefaultEquip(model, w, w.slot || (w.type === 'secondary' ? 'secondary' : 'primary'), ms);
  } catch (e) { finishEquip(); }
}
// Melee skins carry their entrance on their own table entry. Only the skin
// actually in your hand plays one -- the model has to be the skin's own.
function startMeleeEquipAnim(idx, ms) {
  finishEquip();
  try {
    const base = MELEE_ITEMS[idx], model = meleeModels[idx];
    const want = base && equippedMeleeModelSkins[base.id];
    const skin = want && MELEE_MODEL_SKINS.find(s => s.id === want && s.melee === base.id);
    if (skin && skin.equip && skin._model === model) _beginEquip(model, skin, true);
    else if (model && base) startDefaultEquip(model, base, 'melee', ms);
  } catch (e) { finishEquip(); }
}

function startSupportEquipAnim(idx, ms) {
  finishEquip();
  try {
    const model = supportModels[idx], item = SUPPORT_ITEMS[idx];
    if (!model || !item) return;
    if (model._heldItem) model._heldItem.visible = true;
    const wantSk = equippedSupportModelSkins[item.id], sk = wantSk && SUPPORT_MODEL_SKINS.find(s => s.id === wantSk && s.support === item.id);
    if (sk && sk.equip && sk._model === model) { _beginEquip(model, sk, false, true); return; }     // a utility skin's own entrance
    if (model._supportEquip === 'donutbuild') {
      // The stock grenade is a donut too, but its entrance must fit the utility draw.
      const duration = ms == null ? equipMsFor(item, 'support') : Math.max(0, Math.min(ms, equipMsFor(item, 'support')));
      if (!duration) return;
      const now = performance.now();
      const deadline = equipReadyAt > now && _equipDur === ms ? Math.min(now + duration, equipReadyAt) : now + duration;
      _beginEquip(model, { equip: 'donutbuild', defaultEquip: true, equipMs: duration, deadline,
        equipSfx: ['whoosh', 'chime'], equipBeats: [[.88,'snapin'],[.88,'cling']] }, false, true);
    } else {
      startDefaultEquip(model, item, 'support', ms);
    }
  } catch (e) { finishEquip(); }
}

// The 'tenpiece' entrance: when each piece sets off (as a share of the whole draw), where it comes from and what it tumbles about.
const _EQ_TEN = { first: 0.02, gap: 0.09, flight: 0.13,
  from: [[-0.28, 0.02, -0.20], [0, 0.06, -0.55], [-0.24, 0.16, -0.16], [0.08, 0.24, -0.22], [-0.34, 0, -0.06],
         [0, 0.28, -0.08], [-0.20, 0.20, -0.10], [-0.26, 0.10, -0.24], [-0.32, -0.08, -0.12], [0, 0.18, -0.06]],
  axis: [[0, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 0, 0], [0, 0, 1], [1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 1, 0]] };
const _eqV = new THREE.Vector3(), _eqAxis = new THREE.Vector3();
function _beginEquip(model, spec, melee, support = false) {
  if (spec.defaultEquip && performance.now() >= spec.deadline) return;
  if (model._calm) model._calm();     // put back anything an ambient effect has moved first
  rememberRest(model);                 // (a model built some other way: written down before the draw moves it)
  const type = spec.equip === 'donutbuild' ? 'donutfold' : spec.equip;
  const mech = type === 'ready' && !melee && !support ? ensureMech(model, spec.itemId) : null;
  const action = spec.profile === 'slide' ? mech && mech.slide : spec.profile === 'rack' || spec.profile === 'bolt' ? mech && mech.knob : null;
  const piecesRoot = type === 'ready' ? model : model._heldItem || model;
  // A whole-object move acts on the one part the model names for it -- the
  // pivot it is tossed about, the blade that ignites, the two handles of a
  // butterfly knife. Everything else acts on every piece.
  // A butterfly knife also moves as a whole while its handles flip -- the
  // wrist rolls it and tips it about -- so its pivot comes along too.
  const targets = type === 'balisong' ? [...(model._bali || []), ...(model._pivot ? [model._pivot] : [])]
                : type === 'flip'     ? (model._pivot ? [model._pivot] : model._akimbo ? model._akimbo.holders : [])   // (a pair: each hand tosses its own gun)
                : type === 'ignite'   ? (model._blade ? [model._blade] : [])
                : type === 'ready' ? model.children.filter(c => c !== model._flash && !c.userData.legendFx && !c.userData.eqFx)
                : _equipPieces(piecesRoot, type === 'unfold');     // (a gun in one group opens as one: its own pieces would stand on end)
  if (!targets.length) return;
  targets.forEach(_eqHomeOf);
  const ctr = new THREE.Vector3();
  targets.forEach(c => ctr.add(c.userData.eqHome.p));
  ctr.multiplyScalar(1 / targets.length);
  const R = () => Math.random() * 2 - 1;
  const ps = targets.map((c, i) => {
    const h = c.userData.eqHome;
    const out = h.p.clone().sub(ctr);
    if (out.lengthSq() < 1e-8) out.set(R(), R(), R());
    out.normalize();
    return { c, h, i,
      dir: new THREE.Vector3(out.x + R() * 0.6, out.y + R() * 0.6, out.z + R() * 0.6).normalize(),
      spin: new THREE.Vector3(R(), R(), R()).normalize(),
      rq: new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * 2.5, R() * 2.5, R() * 2.5)),
      phase: Math.random() * 6.283, delay: Math.random(), ring: !!c.userData.donutMain };
  });
  // 'tenpiece': the model's children come tagged 0-9, and each tag flies in as one rigid piece, one after another.
  let ten = null;
  if (type === 'tenpiece') {
    ten = _EQ_TEN.from.map(() => ({ c: new THREE.Vector3(), n: 0 }));
    for (const q of ps) { q.g = q.c.userData.eqGroup ?? 0; ten[q.g].c.add(q.h.p); ten[q.g].n++; }
    for (const piece of ten) if (piece.n) piece.c.multiplyScalar(1 / piece.n);
  }
  // The orderly ones need an order: paper opens back to front, bricks stack from the bottom up, a storm of pieces rains front to back.
  const order = ['unfold', 'petals', 'leafstorm', 'foldout', 'windup', 'midas'].includes(type) ? (a, b) => b.h.p.z - a.h.p.z : type === 'build' ? (a, b) => a.h.p.y - b.h.p.y : type === 'meteor' ? (a, b) => a.h.p.z - b.h.p.z : null;
  if (order) ps.sort(order).forEach((p, i) => { p.delay = i / Math.max(1, ps.length - 1); });
  let ring = null;
  if (type === 'warp') {
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.9 }));
    ring.position.copy(ctr);
    piecesRoot.add(ring);
  }
  const glow = (model._equipGlow || []).map(m => [m, m.emissiveIntensity]);
  const box = _eqLocalBox(piecesRoot, targets);
  if (type === 'donutfold') {
    // Connected sections rotate about shared hinge lines; nothing flies in from offscreen.
    for (const p of ps) {
      const role = p.c.userData.donutFold;
      const front = role === 'barrel' || role === 'blade', rear = role === 'stock', grip = role === 'grip';
      const receiver = role === 'receiverFront' || role === 'receiverRear';
      p.hinge = p.h.p.clone();
      p.foldAxis = front || grip ? _EQ_X : _EQ_Y;
      p.foldAngle = front ? Math.PI*.92 : rear ? -Math.PI*.86 : grip ? -Math.PI*.62 : receiver ? Math.PI*(role==='receiverFront'?.80:-.80) : p.ring ? Math.PI*.5 : 0;
      p.foldStart = receiver ? .02 : front ? .18 : rear ? .10 : grip ? .30 : .36;
      p.packedPosition = p.h.p.clone().sub(ctr).multiply(new THREE.Vector3(.6,.55,.20)).add(ctr);
      p.packedScale = p.ring ? new THREE.Vector3(.32,.32,.32)
        : front ? new THREE.Vector3(1,1,.18) : rear || receiver ? new THREE.Vector3(.8,.8,.25)
        : grip ? new THREE.Vector3(.8,.35,.45) : new THREE.Vector3(.65,.65,.45);
      const bounds = _eqLocalBox(p.c, [p.c]);
      p.trailTip = bounds.isEmpty() ? new THREE.Vector3() : new THREE.Vector3(bounds.max.x, bounds.max.y, front ? bounds.min.z : bounds.max.z);
    }
  }
  const temp = [], put = (o, at) => { if (at) o.position.copy(at); piecesRoot.add(o); temp.push(o); return o; }, prop = EQ_PROPS[type]?.(put, ctr, box);
  // A draw also has a floor set by how long the weapon actually is. The shared
  // weight table is damage x magazine, which is about movement penalty, not
  // heft — by it a sniper is lighter than an AK and an RPG is lighter than a
  // pistol, so both would come up in a quarter of a second. Length is the
  // honest tie-breaker, and only for guns: melee models are scaled differently
  // and their weights are hand-set anyway.
  let dur = spec.equipMs || 900;
  if (type === 'draw' && !melee && !support && !spec.defaultEquip) {
    const L = box.max.z - box.min.z;
    dur = Math.max(dur, Math.round(67 + _eqClamp((L - 0.18) / 0.67) * 133));
  }
  const t0 = performance.now();
  if (spec.defaultEquip) dur = Math.max(0, Math.min(dur, spec.deadline - t0));
  _equip = { model, melee, support, type, t0, dur, profile: spec.profile, magic: !!spec.magic,
             action: action && { g: action.g, p: action.g.position.clone(), q: action.g.quaternion.clone() },
             ps, ctr, ring, glow, ten, sfx: spec.equipSfx || null, box, temp, prop,
             beats: (spec.equipBeats || []).map(([t, name]) => ({ t, name, done: false })),
             turns: spec.spinTurns || 1, pivot: (model._spinPivot || ctr).clone() };
  if (spec.defaultEquip && !dur) { finishEquip(); return; }
  if (ten) for (let i = 0; i < _EQ_TEN.from.length; i++) _equip.beats.push({ t: _EQ_TEN.first + i * _EQ_TEN.gap + _EQ_TEN.flight, name: i === 9 ? 'cling' : 'snapin', done: false });
  playEquipSound(_equip.sfx && _equip.sfx[0]);
  _equipStep(_equip, 0);
}

// The second hand of something held in one: it stays away while the thing is drawn.
const _handPutAway = (model, part) => !!model._hands?.hideFront && part === model._hands.front;
function finishEquip() {
  const e = _equip;
  if (!e) return;
  _equip = null;
  for (const p of e.ps) {
    p.c.position.copy(p.h.p); p.c.quaternion.copy(p.h.q); p.c.scale.copy(p.h.s); p.c.visible = !_handPutAway(e.model, p.c);
  }
  if(e.type==='donutfold' && e.model._hands) {
    const H=e.model._hands;
    H.rear.position.copy(H.rearHome);H.rear.rotation.copy(H.rearRot);
    if(!H.single){H.front.position.copy(H.frontHome);H.front.rotation.copy(H.frontRot);if(H.hideFront)H.front.visible=false;}
  }
  if (e.action && !e.ps.some(p => p.c === e.action.g)) {
    e.action.g.position.copy(e.action.p); e.action.g.quaternion.copy(e.action.q);
  }
  if (e.ring) { e.ring.removeFromParent(); e.ring.geometry.dispose(); e.ring.material.dispose(); }
  for (const [m, v] of e.glow) m.emissiveIntensity = v;
  for (const o of e.temp || []) {
    o.removeFromParent();
    o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); });
  }
  e.model._fireGate = 1; e.model._fireBoost = 0;
  const lm = e.model._legendMats;
  if (lm) { lm.obsidian.emissive.setHex(0x000000); lm.obsidian.emissiveIntensity = 1; }
}

function updateEquipAnim() {
  const e = _equip;
  if (!e) return;
  // Something to look at, never something in the way: a gun is finished the
  // moment you shoot, reload or aim; a blade the moment you swing it.
  const gone = e.support
    ? (!e.model.visible || activeSlot !== 'support' || e.model !== supportModels[selectedSupportIdx])
    : e.melee
      ? (!e.model.visible || activeSlot !== 'melee' || e.model !== meleeModels[selectedMeleeIdx] || meleeSwingT < 1)
      : (!e.model.visible || e.model !== weaponModels[currentWeaponIdx] || shooting || (reloading && !e.magic) || isADS);
  if (gone) { finishEquip(); return; }
  const t = (performance.now() - e.t0) / e.dur;
  for (const b of e.beats) if (!b.done && t >= b.t) { b.done = true; playEquipSound(b.name); }
  if (t >= 1) { playEquipSound(e.sfx && e.sfx[1]); finishEquip(); return; }
  _equipStep(e, t);
}

// A turn about an axis, or a tip by three angles, for this moment only (four of them go round and round).
const _eqTurns = Array.from({ length: 4 }, () => new THREE.Quaternion()), _eqEuler = new THREE.Euler();
let _eqTurnAt = 0;
const _eqTurn = (axis, angle) => _eqTurns[_eqTurnAt++ & 3].setFromAxisAngle(axis, angle);
const _eqTip = (x, y, z) => _eqTurns[_eqTurnAt++ & 3].setFromEuler(_eqEuler.set(x, y, z));
function _equipStep(e, t) {
  const now = performance.now() / 1000;
  for (const p of e.ps) {
    const { c, h } = p;
    c.visible = !_handPutAway(e.model, c);
    c.position.copy(h.p); c.quaternion.copy(h.q); c.scale.copy(h.s);      // where it rests; each way of arriving says what is different on the way
    switch (e.type) {
      case 'tenpiece': {
        // One piece at a time: nothing until its turn, then it flies in tumbling, speeding up, and slams home. Every landing
        // knocks the part already built a little the way the newcomer was travelling.
        const T = _EQ_TEN, i = p.g, start = T.first + i * T.gap, u = (t - start) / T.flight;
        if (u < 0) { c.visible = false; break; }
        const k = _eqClamp(u), away = 1 - k * k;
        const from = _eqV.fromArray(T.from[i]);
        const mid = e.ten[i].c;
        const turn = _eqTurn(_eqAxis.fromArray(T.axis[i]).normalize(), away * 2.6);
        c.position.sub(mid);
        if (i === 9) c.position.multiplyScalar(1 + away * 2.2);          // the sprinkles close in from a cloud
        c.position.applyQuaternion(turn).add(mid).addScaledVector(from, away);
        c.quaternion.copy(turn).multiply(h.q);
        for (let j = i + (u >= 1 ? 1 : 0); j < T.from.length; j++) {
          const since = t - (T.first + j * T.gap + T.flight);
          if (since > 0 && since < 0.07) c.position.addScaledVector(_eqAxis.fromArray(T.from[j]).normalize(), -0.012 * Math.sin(Math.PI * since / 0.07));
        }
        break; }
      case 'ready': {
        const back = 1 - _eqEase(_eqClamp(t / .78));
        const check = Math.sin(Math.PI * _eqClamp((t - .18) / .64));
        const a = DEFAULT_EQUIP_POSES[e.profile] || DEFAULT_EQUIP_POSES.rack;
        const compact = e.melee || e.support ? .35 : 1;
        const rot = _eqTip((-.42 * back + a[0] * check) * compact, (.18 * back + a[1] * check) * compact, (.25 * back + a[2] * check) * compact);
        c.position.sub(e.ctr).applyQuaternion(rot).add(e.ctr);
        c.position.y -= .20 * back * compact;
        c.position.z += .10 * back * compact + (e.profile === 'pump' ? .045 * check : 0);
        c.quaternion.copy(rot).multiply(h.q);
        if (e.action && e.action.g === c) {
          const pull = Math.sin(Math.PI * _eqClamp((t - .20) / .50));
          c.position.add(new THREE.Vector3(0, 0, .038 * pull).applyQuaternion(rot));
        }
        break; }
      case 'draw': {
        // Pulled up from off-screen bottom-right into the hand, the whole weapon as one rigid object. The throw is measured in gun-lengths, so a
        // pistol and an AMR swing through the same arc.
        const L = Math.max(0.05, e.box.max.z - e.box.min.z);
        const k = _eqEase(_eqClamp(t));
        const back = 1 - k;
        const rot = _eqTip(-0.85 * back, 0.45 * back, 0.60 * back);
        c.position.sub(e.ctr).applyQuaternion(rot).add(e.ctr);
        c.position.x += 0.34 * L * back;
        c.position.y -= 1.15 * L * back;
        c.position.z += 0.20 * L * back;
        c.quaternion.copy(rot).multiply(h.q);
        break; }
      case 'assemble': {
        // Drift, then fuse: every shard hangs in space around where the weapon
        // will be, turning slowly, then they come in one after another and lock.
        const far = h.p.clone().addScaledVector(p.dir, (e.melee ? 0.08 : 0.13) + p.delay * (e.melee ? 0.07 : 0.10));
        far.y += Math.sin(now * 3 + p.phase) * 0.008;
        const k = _eqEase(_eqClamp((t - 0.30 - p.delay * 0.35) / 0.35));
        c.position.copy(far).lerp(h.p, k);
        const drift = _eqTurn(p.spin, (1 - k) * (now * 1.6 + p.phase));
        c.quaternion.copy(p.rq).multiply(drift).slerp(h.q, k);
        c.scale.multiplyScalar(0.55 + 0.45 * k);
        break; }
      case 'donutfold': {
        const k = _eqEase(_eqClamp((t - p.foldStart) / .48));
        const rotation = _eqTurn(p.foldAxis, p.foldAngle * (1-k));
        c.position.copy(p.packedPosition).lerp(h.p,k);
        c.quaternion.copy(rotation).multiply(h.q);
        c.scale.copy(p.packedScale).lerp(new THREE.Vector3(1,1,1),k).multiply(h.s);
        c.visible = true;
        break; }
      case 'unfold': {
        // Folded flat, then opened out a panel at a time, back to front.
        const k = _eqEase(_eqClamp((t - p.delay * 0.6) / 0.4));
        c.quaternion.multiply(_eqTurn(_EQ_X, (1 - k) * Math.PI * 0.5));
        c.scale.set(h.s.x, h.s.y * Math.max(0.02, k), h.s.z);
        break; }
      case 'build': {
        // Dropped in from above and stacked, bottom first, each one bouncing.
        const k = _eqClamp((t - p.delay * 0.7) / 0.3);
        c.visible = k > 0;
        c.position.y += (1 - _eqBounce(k)) * 0.22;
        break; }
      case 'pixelate': {
        // Pixels popping in, in no order at all.
        const k = _eqClamp((t - p.delay * 0.75) / 0.2);
        c.visible = k > 0;
        c.scale.multiplyScalar(Math.max(0.001, _eqBack(k)));
        break; }
      case 'warp': {
        // Out of a portal: collapsed into the ring's centre, then unfolding
        // outward with a twist while the ring spins down behind it.
        const k = _eqEase(_eqClamp((t - 0.15 - p.delay * 0.2) / 0.55));
        c.position.copy(e.ctr).lerp(h.p, k);
        c.quaternion.premultiply(_eqTurn(_EQ_Z, (1 - k) * 3.0));
        c.scale.multiplyScalar(Math.max(0.001, k));
        break; }
      case 'flip': {
        // Tossed up out of the hand, two turns end over end, and caught. Two
        // whole turns so it lands the right way round.
        const k = _eqOut(t), arc = Math.sin(Math.PI * t);
        c.position.y += arc * 0.11;
        c.position.z -= arc * 0.03;
        c.quaternion.multiply(_eqTurn(_EQ_X, -k * Math.PI * 4));
        break; }
      case 'balisong': {
        if (c === e.model._pivot) {
          // The knife itself, in the hand: the wrist rolls it one way and back,
          // tips the point up as the handles come round, and swings it a little
          // side to side. All of it dies away to nothing by the end, so it is
          // back in the hand exactly where it rests.
          const env = Math.pow(1 - t, 1.5);
          const roll  = Math.sin(t * Math.PI * 3.0) * 0.95 * env;
          const yaw   = Math.sin(t * Math.PI * 2.0 + 0.6) * 0.55 * env;
          const pitch = Math.sin(t * Math.PI * 4.0) * 0.40 * env;
          c.position.x += Math.sin(t * Math.PI * 3.0) * 0.022 * env;
          c.position.y += Math.abs(Math.sin(t * Math.PI * 3.0)) * 0.028 * env;
          c.quaternion.multiply(_eqTip(pitch, yaw, roll));
          break;
        }
        // The two handles flip round the blade on their pins, the second
        // chasing the first the other way, until they close behind it as the
        // grip. Each ends a whole number of turns round, which is open.
        const lag = p.i ? 0.14 : 0;
        const k = _eqOut(_eqClamp((t - lag) / (1 - lag)));
        const ang = (1 - k) * Math.PI + k * Math.PI * 4 * (p.i ? -1 : 1);
        c.quaternion.multiply(_eqTurn(_EQ_X, ang));
        break; }
      case 'ignite': {
        // The blade runs out of the hilt, overshoots a hair, settles, and
        // then hums -- a flicker in its width.
        const k = _eqClamp(t / 0.55);
        c.visible = k > 0;
        c.scale.set(h.s.x * (t > 0.55 ? 1 + Math.sin(now * 90) * 0.05 : 1), h.s.y,
                    h.s.z * Math.max(0.01, _eqBack(k)));
        break; }
      case 'cube': {
        // FFA Legend Pistol: packed inside a black cube until its faces fold
        // open, then out to where it belongs.
        const k = _eqEase(_eqClamp((t - 0.42 - p.delay * 0.12) / 0.45));
        c.visible = t > 0.38;
        c.position.copy(e.ctr).lerp(h.p, k);
        c.quaternion.copy(p.rq).slerp(h.q, k);
        c.scale.multiplyScalar(0.05 + 0.95 * k);
        break; }
      case 'meteor': {
        // FFA Legend SR-X: the pieces rain down from far out in front,
        // accelerating, tumbling, front to back, and slam home.
        const k = _eqClamp((t - p.delay * 0.55) / 0.32);
        c.visible = k > 0;
        const from = h.p.clone().add(new THREE.Vector3((p.dir.x) * 0.05, 0.45, -0.35));
        c.position.copy(from).lerp(h.p, k * k);
        c.quaternion.multiply(_eqTurn(p.spin, (1 - k) * 5));
        break; }
      case 'vortex': {
        // FFA Legend Vector: a fiery vortex -- every piece spirals in round the
        // gun's long axis, the circle tightening until it is shut.
        const k = _eqEase(_eqClamp((t - p.delay * 0.35) / 0.6));
        const r = (1 - k) * 0.18, a = (1 - k) * Math.PI * 4 + p.phase;
        c.position.set(h.p.x + Math.cos(a) * r, h.p.y + Math.sin(a) * r, h.p.z + (1 - k) * 0.05);
        c.quaternion.multiply(_eqTurn(_EQ_Z, (1 - k) * 6));
        c.scale.multiplyScalar(0.4 + 0.6 * k);
        break; }
      case 'hellflip': {
        // FFA Legend Knife: thrown up and drilled round three times about its
        // own length, then back into the hand.
        const q = _eqTurn(_EQ_Z, _eqOut(t) * Math.PI * 6);
        const arc = Math.sin(Math.PI * _eqClamp(t / 0.9));   // lands at 90%, so the end never snaps
        q.premultiply(_eqTurn(_EQ_X, arc * 0.5));
        c.position.sub(e.ctr).applyQuaternion(q).add(e.ctr);
        c.position.y += arc * 0.12;
        c.quaternion.copy(q).multiply(h.q);
        break; }
      case 'bowform': {
        // FFA Legend Bow: it starts as the riser alone, one dark piece. Two strings fold out of
        // it, then the wings snap open and settle into the limbs, and the arrow lights last.
        const role = c.userData.bowRole, sd = c.userData.bowSide || 1;
        if (role === 'string') {
          const k = _eqEase(_eqClamp((t - 0.18) / 0.26));
          c.visible = k > 0.001;
          c.quaternion.multiply(_eqTurn(_EQ_X, -sd * (1 - k) * 1.5));
          c.scale.multiplyScalar(Math.max(0.001, k));
        } else if (role === 'limb') {
          const k = _eqBack(_eqClamp((t - 0.44) / 0.30));
          c.visible = k > 0.001;
          c.quaternion.multiply(_eqTurn(_EQ_Z, sd * (1 - k) * 1.7));
          c.scale.multiplyScalar(Math.max(0.001, 0.15 + 0.85 * Math.max(0, k)));
        } else if (role === 'arrow') {
          const k = _eqEase(_eqClamp((t - 0.78) / 0.16));
          c.visible = k > 0.001;
          c.scale.multiplyScalar(Math.max(0.001, k));
        }
        break; }
      case 'ashform': {
        // FFA Legend AK: there is only drifting ash at first. Each piece forms out of it,
        // coming together from a little way off and turning into place.
        const k = _eqEase(_eqClamp((t - 0.16 - p.delay * 0.44) / 0.26));
        c.visible = k > 0.001;
        c.position.addScaledVector(p.dir, (1 - k) * 0.05);
        c.quaternion.multiply(_eqTurn(p.spin, (1 - k) * 1.2));
        c.scale.multiplyScalar(Math.max(0.001, k));
        break; }
      case 'foldout': {
        // FFA Legend SG8: every piece starts laid out flat on a glowing sheet (side-on, three
        // rows), unfolds out of the middle of it, holds, and then folds up into the shotgun --
        // back to front, each piece swinging round on its own hinge as it lands.
        const R = _EQ_FLAT, row = p.i % 3;
        const v = h.p.clone().sub(e.ctr).applyQuaternion(R);
        const flat = new THREE.Vector3(e.ctr.x + v.x * 1.05, e.ctr.y + v.y * 1.05 + (row - 1) * 0.056, e.ctr.z - 0.07 + v.z * 0.08);
        const appear = _eqOut(_eqClamp(t / 0.16));
        const k = _eqEase(_eqClamp((t - 0.38 - p.delay * 0.30) / 0.22));
        flat.sub(e.ctr).multiplyScalar(appear).add(e.ctr);
        c.position.copy(flat).lerp(h.p, k);
        c.position.z += Math.sin(Math.PI * k) * 0.07;
        c.quaternion.slerpQuaternions(R.clone().multiply(h.q), h.q, k);
        c.scale.multiplyScalar(Math.max(0.001, appear));
        break; }
      case 'leafstorm': {
        // FFA Legend Katana: there is no blade while the black leaf-tornado builds. It forms
        // out of the middle of it, hilt to tip, and the storm blows itself away.
        const k = _eqEase(_eqClamp((t - 0.24 - p.delay * 0.36) / 0.24));
        c.visible = k > 0.001;
        c.position.set(e.ctr.x, e.ctr.y, h.p.z).lerp(h.p, k);
        c.quaternion.premultiply(_eqTurn(_EQ_Z, (1 - k) * 4));
        c.scale.multiplyScalar(Math.max(0.001, k));
        break; }
      case 'slam': {
        // FFA Legend Bat: dropped from above, tipped back, and slammed down --
        // a small bounce, and a ring of fire running out from the impact.
        const fall = _eqClamp(t / 0.55);
        const y = t < 0.55 ? (1 - fall * fall) * 0.30 : Math.exp(-(t - 0.55) * 14) * Math.abs(Math.sin((t - 0.55) * 30)) * 0.03;
        const q = _eqTurn(_EQ_X, t < 0.55 ? (1 - fall) * 0.9 : 0);
        c.position.sub(e.ctr).applyQuaternion(q).add(e.ctr);
        c.position.y += y;
        c.quaternion.copy(q).multiply(h.q);
        break; }
      case 'blackhole': {
        // Singularity Knife: pulled out of a black hole -- every piece stretched
        // thin along the blade as it comes, swirling, and let go into shape.
        const k = _eqEase(_eqClamp((t - 0.2 - p.delay * 0.25) / 0.38)), st = 1 - k, sc = Math.max(0.001, k);
        c.visible = t > 0.18;
        c.position.copy(e.ctr).lerp(h.p, k);
        c.quaternion.premultiply(_eqTurn(_EQ_Z, st * 6));
        c.scale.set(h.s.x * sc * (1 - 0.6 * st), h.s.y * sc * (1 - 0.6 * st), h.s.z * sc * (1 + 2.5 * st));
        break; }
      case 'petals': {
        // Sakura Katana: the petals gather, and the blade blooms out of them
        // from the hilt to the tip.
        const k = _eqBack(_eqClamp((t - 0.25 - p.delay * 0.45) / 0.3));
        c.visible = k > 0;
        c.scale.multiplyScalar(Math.max(0.001, k));
        break; }
      case 'scan': {
        // Blueprint AK: a scan line runs down it from the back, and each piece
        // materialises as the line passes, flickering in.
        const span = Math.max(0.001, e.box.max.z - e.box.min.z);
        const scanZ = e.box.max.z - span * _eqClamp((t - 0.1) / 0.75);
        const since = (h.p.z - scanZ) / span;
        c.visible = since >= 0 && (since > 0.08 || Math.sin(now * 90 + p.phase) > 0);
        c.scale.set(h.s.x, h.s.y * Math.max(0.001, _eqClamp(since * 12)), h.s.z);
        break; }
      case 'glitch': {
        // Glitch Deagle: every piece teleports about, blinking in and out, a new
        // wrong place every sixteenth of the way, calming until it snaps home.
        const step = Math.floor(t * 16), amt = t < 0.8 ? 1 - t / 0.8 : 0;
        const hsh = x => { const v = Math.sin(x * 12.9898 + p.phase * 78.233) * 43758.5453; return v - Math.floor(v); };
        c.visible = amt === 0 || hsh(step + 7) > 0.3;
        c.position.x += (hsh(step) - 0.5) * 0.08 * amt;
        c.position.y += (hsh(step + 1) - 0.5) * 0.08 * amt;
        c.position.z += (hsh(step + 2) - 0.5) * 0.10 * amt;
        c.scale.set(h.s.x, h.s.y * (1 + (hsh(step + 3) - 0.5) * 0.8 * amt), h.s.z);
        break; }
      case 'fill': {
        // Fishbowl Carbine: the tank and its fittings pop in, then the water
        // rises in it from the bottom up.
        if (c === e.model._water) {
          const k = _eqEase(_eqClamp((t - 0.3) / 0.5));
          c.visible = k > 0;
          c.scale.set(h.s.x, h.s.y * Math.max(0.001, k), h.s.z);
        } else {
          c.scale.multiplyScalar(Math.max(0.001, _eqBack(_eqClamp((t - p.delay * 0.2) / 0.3))));
        }
        break; }
      case 'midas': {
        // Midas Revolver: every piece drops in from above as a bar of gold, back to front, tipped forward, and lands with a bounce.
        const k = _eqClamp((t - p.delay * 0.55) / 0.22), fall = 1 - k * k, bounce = k >= 1 ? Math.exp(-(t - p.delay * 0.55 - 0.22) * 18) * Math.abs(Math.sin((t - p.delay * 0.55 - 0.22) * 34)) * 0.012 : 0;
        c.visible = k > 0;
        c.position.y += fall * 0.10 + bounce;
        c.quaternion.multiply(_eqTurn(_EQ_X, fall * 0.8));
        c.scale.multiplyScalar(0.85 + 0.15 * k);
        break; }
      case 'windup': {
        // Clockwork Coilgun: each piece clicks into place in turn, back to
        // front, turned a quarter too far and snapping round.
        const k = _eqClamp((t - p.delay * 0.7) / 0.12), snap = 1 - k;
        c.visible = k > 0;
        c.position.y += snap * 0.02;
        c.quaternion.multiply(_eqTurn(_EQ_Z, snap * Math.PI / 2));
        break; }
      case 'neon': {
        // Neon SMG: the body is simply there; the tubes warm up one at a
        // time, stuttering the way a neon sign does.
        if (c.userData.neon) {
          const t0 = 0.15 + p.delay * 0.6;
          c.visible = t > t0 + 0.12 || (t > t0 && Math.sin(now * 70 + p.phase * 10) > 0.2);
        }
        break; }
      case 'constellation': {
        // Constellation Launcher: the stars, the lines between them, and only
        // then the launcher, filling in behind its own constellation.
        const k = _eqEase(_eqClamp((t - 0.55 - p.delay * 0.15) / 0.3));
        c.visible = k > 0;
        c.scale.multiplyScalar(Math.max(0.001, 0.6 + 0.4 * k));
        break; }
      case 'spin': {
        // A spin-cock or a gunslinger's twirl: the gun turns about the point
        // the finger holds -- the lever loop, the trigger guard -- while the
        // hands stay exactly where they are.
        const q = _eqTurn(_EQ_X, -_eqOut(t) * Math.PI * 2 * e.turns);
        c.position.sub(e.pivot).applyQuaternion(q).add(e.pivot);
        c.quaternion.copy(q).multiply(h.q);
        break; }
    }
  }
  if (e.type === 'donutfold') {
    const H=e.model._hands,grip=e.ps.find(p=>p.c===e.model._parts?.foldGrip);
    if(H && grip) {
      const at=H.rearHome.clone().sub(grip.h.p).applyQuaternion(grip.h.q.clone().invert()).divide(grip.h.s);
      at.multiply(grip.c.scale).applyQuaternion(grip.c.quaternion).add(grip.c.position);
      H.rear.position.copy(at);
      if(!H.single && !H.hideFront)H.front.position.copy(e.ctr).add(new THREE.Vector3(-.03,-.035,0)).lerp(H.frontHome,_eqEase(_eqClamp(t/.86)));
    }
    e.model.updateWorldMatrix(true, true);
    const tips = [e.ps.find(p=>p.ring), e.ps.find(p=>p.foldAngle>2), e.ps.find(p=>p.foldAngle<-2)].filter(Boolean);
    for (const p of tips) {
      const at=p.c.localToWorld(p.trailTip.clone());
      if (p.trailAt && t < .90 && at.distanceTo(p.trailAt)<2) _emitDonutTrail(0xffce54,.022,p.trailAt,at);
      p.trailAt=at;
    }
  }
  _eqStepProps(e, t);
  if (e.ring) {
    const r = t < 0.15 ? t / 0.15 : t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.25) : 1;
    e.ring.scale.setScalar(Math.max(0.001, r * 1.6));
    e.ring.rotation.z = t * 12;
    e.ring.material.opacity = 0.9 * r;
  }
  // Crystal glows while it is in flight, and flashes as it locks.
  if (e.glow.length) {
    const amt = t < 0.9 ? 1.2 : 2.6 * (1 - (t - 0.9) / 0.1);
    for (const [m, v] of e.glow) m.emissiveIntensity = v + amt;
  }
}

// The Legend fire is alive: every flame flickers on its own clock and embers
// lift off and die out. Only what is in your hands is animated. Drawing one
// flares the fire up with a whoomph -- including picking one from the skins
// panel, which is the best way to see it.
var _legendLit = new Set(), _heldNow = [];
// The models in your hands that have `part` (one list, filled again on every call: read it at once).
function heldWith(part) {
  _heldNow.length = 0;
  const gun = weaponModels[currentWeaponIdx], melee = meleeModels[selectedMeleeIdx], support = supportModels[selectedSupportIdx];
  if (gun?.visible && gun[part]) _heldNow.push(gun);
  if (melee?.visible && melee[part]) _heldNow.push(melee);
  if (support?.visible && support[part]) _heldNow.push(support);
  return _heldNow;
}
function updateLegendFire(dt) {
  const now = performance.now() / 1000, held = heldWith('_flames');
  for (const m of _legendLit) if (!held.includes(m)) _legendLit.delete(m);
  for (const m of held) {
    // While the weapon is still making its entrance the fire belongs to the
    // entrance -- hidden, or roaring, as it says -- and catches, with the
    // whoomph, only once the weapon is whole.
    const assembling = !!(_equip && _equip.model === m);
    if (!_legendLit.has(m) && !assembling) { _legendLit.add(m); m._flare = now; playEquipSound('fireup'); }
    const gate = assembling ? Math.max(0.001, m._fireGate ?? 0) : 1;
    const boost = assembling ? (m._fireBoost || 0) : 0;
    const flare = _legendLit.has(m) ? Math.max(0, 1 - (now - m._flare) / 0.7) : 0;
    for (const f of m._flames) {
      const n = Math.sin(now * f.speed + f.phase) * 0.5 + Math.sin(now * f.speed * 2.3 + f.phase * 1.7) * 0.5;
      const w = (1 - n * 0.12) * (1 + flare * 0.5 + boost * 0.4) * gate, k = (1 + n * 0.28 + flare * 1.8 + boost * 2.2) * gate;
      f.mesh.scale.set(f.s.x * w, f.s.y * k, f.s.z * w);
    }
    for (const e of m._embers) {
      e.t += dt * e.speed;
      if (e.t > 1) e.t -= 1;
      e.mesh.position.set(e.x + Math.sin(e.t * 7 + e.phase) * 0.008,
                          e.y + e.t * e.h * (1 + flare),
                          e.z + Math.cos(e.t * 5 + e.phase) * 0.004);
      e.mesh.scale.setScalar(Math.max(0.001, (1 - e.t) * (assembling ? gate : 1)));
    }
  }
}

// ── 🔥 Reload effects ───────────────────────────────────────────────────────
// Two FFA Legends reload with light rather than parts: a wave of red light
// bursts through the AK from stock to muzzle, and the SR-X draws red energy
// back up its barrel into the chamber. A skin's reload names it as `fx`; this
// draws it on the reload's own clock and clears it the moment the reload ends
// or is cut off.
var _rfx = null;
function _clearReloadFx() {
  const r = _rfx;
  if (!r) return;
  _rfx = null;
  r.model.remove(r.group);
  r.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  const lm = r.model._legendMats;
  if (lm) { lm.obsidian.emissive.setHex(0x000000); lm.obsidian.emissiveIntensity = 1; }
}
function updateSkinReloadFx() {
  const model = weaponModels[currentWeaponIdx], w = WEAPONS[currentWeaponIdx];
  const fx = model && w && _skinFxFor(w.id);
  const kind = fx && fx.reload && fx.reload.fx;
  if (!kind || !model._reloadStart || !model._reloadDur || model._inspectMode || !model.visible) { _clearReloadFx(); return; }
  const t = Math.min(1, (Date.now() - model._reloadStart) / model._reloadDur);
  if (t >= 1) { _clearReloadFx(); return; }
  if (!_rfx || _rfx.model !== model || _rfx.kind !== kind) {
    _clearReloadFx();
    const box = _eqLocalBox(model, _equipPieces(model));
    const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const R = Math.max(size.x, size.y) * 0.75;
    const glow = (c, op, side) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op,
      blending: THREE.AdditiveBlending, depthWrite: false, side: side || THREE.FrontSide });
    const group = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.005, 6, 36), glow(0xff2a1a, 0.95));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 32), glow(0xff3a10, 0.35, THREE.DoubleSide));
    group.add(ring); group.add(disc);
    model.add(group);
    _rfx = { model, kind, group, ring, disc, box, ctr };
  }
  const r = _rfx, b = r.box, lm = r.model._legendMats;
  const glowBody = v => { if (lm) { lm.obsidian.emissive.setHex(0xff2010); lm.obsidian.emissiveIntensity = v; } };
  if (kind === 'wave') {
    // Stock to muzzle, lighting the gun as it passes, then a burst out the end.
    const k = _eqClamp((t - 0.15) / 0.55), burst = _eqClamp((t - 0.70) / 0.18);
    r.group.position.set(r.ctr.x, r.ctr.y, b.max.z + (b.min.z - b.max.z) * _eqEase(k));
    r.group.scale.setScalar(1 + burst * 2.5);
    const vis = t < 0.15 ? t / 0.15 : 1 - burst;
    r.ring.material.opacity = 0.95 * vis; r.disc.material.opacity = 0.35 * vis;
    glowBody(t > 0.15 && t < 0.75 ? 1.2 + Math.sin(t * 40) * 0.2 : 1.2 * (1 - burst) * (t > 0.7 ? 1 : 0));
  } else if (kind === 'charge') {
    // Muzzle back to the chamber, tightening and brightening, then a flash.
    const k = _eqClamp((t - 0.10) / 0.65), flash = _eqClamp((t - 0.75) / 0.12);
    r.group.position.set(r.ctr.x, r.ctr.y, b.min.z + (r.ctr.z - b.min.z) * _eqEase(k));
    r.group.scale.setScalar(1.6 - k);
    const vis = t < 0.10 ? t / 0.10 : 1 - flash;
    r.ring.material.opacity = 0.95 * vis; r.disc.material.opacity = (0.2 + 0.4 * k) * vis;
    glowBody(0.3 + k * 1.6 * (1 - flash) + (flash > 0 && flash < 1 ? 2.0 * (1 - flash) : 0));
  }
}

// ── ✨ Skins that are never still ─────────────────────────────────────────────
// A model can carry _tick(dt, now, assembling), run every frame while it is in
// your hands; and _calm(), run the moment it leaves them, to put back anything
// its tick had moved. `assembling` is true while it is still making its
// entrance, so an effect can wait until the weapon is whole.
var _ambientHeld = new Set();
function updateSkinAmbient(dt) {
  const now = performance.now() / 1000, held = heldWith('_tick');
  for (const m of _ambientHeld) if (!held.includes(m)) { _ambientHeld.delete(m); if (m._calm) m._calm(); }
  for (const m of held) {
    _ambientHeld.add(m);
    try { m._tick(dt, now, !!(_equip && _equip.model === m)); } catch (e) {}
  }
}

// What is actually in our hands right now. currentWeaponIdx only tracks the two
// gun slots, so asking it alone says "rifle" while you are holding a bat.
function heldItemId() {
  if (inLobby) return null;   // 🛋️ bare hands in the lobby: nothing on your body for anyone else to see either
  if (activeSlot === 'melee') {
    const m = (selectedMeleeIdx != null && selectedMeleeIdx >= 0) ? MELEE_ITEMS[selectedMeleeIdx] : null;
    return (m && m.id) || null;
  }
  if (activeSlot === 'support') {
    const u = (selectedSupportIdx != null && selectedSupportIdx >= 0) ? SUPPORT_ITEMS[selectedSupportIdx] : null;
    return (u && u.id) || null;
  }
  const w = WEAPONS[currentWeaponIdx];
  return (w && w.id) || null;
}

// Tell the match what we are holding, for the bodies on everyone else's screen (looks only: damage comes from the server's own table).
// Polled every frame rather than hooked onto the swap, because currentWeaponIdx is written from many places; the compare costs next to nothing.
let _sentWeaponId = null;
// A reconnect is a NEW player record on the server, with weaponId back to null.
// Without this the dedupe below matches a value nobody holds any more and the
// body stays empty-handed for the rest of the session.
try { socket.on('connect', () => { _sentWeaponId = null; }); } catch (e) {}
// The skin on what I hold (a gun, melee or utility model skin), so the others' copy of my body holds the same thing.
function heldSkinId(id) {
  if (!id) return undefined;
  try { return _activeModelSkin[id]?.id || equippedMeleeModelSkins[id] || equippedSupportModelSkins[id] || undefined; } catch (e) { return undefined; }
}
function broadcastHeldWeapon() {
  const id = heldItemId();
  const skin = heldSkinId(id);
  const key = id + '|' + (skin || '');
  if (key === _sentWeaponId) return;
  _sentWeaponId = key;
  fetchForWeapon(id);                             // (packs.js)
  try { socket.emit('setWeapon', { weaponId: id, skin }); } catch (e) {}
}

function syncHeldAmmoModelForIndex(idx) {
  const model = weaponModels[idx];
  const w = WEAPONS[idx];
  const pool = weaponAmmo[idx];
  const parts = model && model._parts;
  if (!model || !w || !pool || !parts || !parts.ammo) return;
  const kids = parts.ammo.children;
  if (!kids.length) return;
  if(w.id==='harpoon_gun'){const each=parts.ammo.userData.oneByOne;kids.forEach((part,i)=>{part.visible=each?i<pool.ammo:pool.ammo>0;});return;}   // the arrow rack empties one arrow at a time
  let shown;
  if (w.id === 'throwing_knives') {
    if (_activeModelSkin[w.id]?.id === 'throwing_knives_legend') {
      for (let i = 0; i < kids.length; i++) kids[i].visible = i === 0 ? pool.ammo >= 3 : i === 1 ? pool.ammo >= 2 : i === 2 ? pool.ammo >= 1 : i < pool.ammo;
      return;
    }
    shown = Math.max(0, Math.min(kids.length, pool.ammo));
  } else {
    const per = kids.length / Math.max(1, parts.ammo._n || kids.length);
    shown = Math.round(Math.max(0, Math.min(1, pool.ammo / Math.max(1, w.mag || kids.length))) * kids.length / per) * per;
  }
  for (let i = 0; i < kids.length; i++) kids[i].visible = i < shown;
}

// The kit someone who has picked nothing starts from: the first thing they own in each slot. Lobby 13 used to
// hard-code indices 0 and 1 here, which are the AK-20 and the SG-8: both primaries, so a new player who went from
// Lobby 13 straight into a match had two primaries and no secondary.
function defaultLoadoutIdx() {
  const usable = w => !w.ddayOnly && !w.skinOnly && !w.modeOnly && !w.archived && isOwned(w.id);
  const p = WEAPONS.findIndex(w => w.slot !== 'secondary' && usable(w));
  const s = WEAPONS.findIndex(w => w.slot === 'secondary' && usable(w));
  const m = MELEE_ITEMS.findIndex(x => !x.skinOnly && !x.archived && isOwned(x.id));
  const u = SUPPORT_ITEMS.findIndex(x => !x.archived && isOwned(x.id));
  return {
    p: p < 0 ? WEAPONS.findIndex(w => w.slot !== 'secondary') : p,
    s: s < 0 ? WEAPONS.findIndex(w => w.slot === 'secondary') : s,
    m: m < 0 ? 0 : m, u: u < 0 ? 0 : u,
  };
}
// A primary slot holds a primary and a secondary slot holds a secondary: whatever got in there (an old default, a
// mode that forced a weapon and left it behind) is replaced with the first one the player owns of the right kind.
function sanitizeLoadoutSlots() {
  const d = defaultLoadoutIdx();
  if(WEAPONS[selectedSecondaryIdx]?.id==='machine_revolver'&&isOwned('auto_revolver')){
    selectedSecondaryIdx=WEAPONS.findIndex(w=>w.id==='auto_revolver');
  }
  const p = WEAPONS[selectedPrimaryIdx], s = WEAPONS[selectedSecondaryIdx];
  if (selectedPrimaryIdx != null && selectedPrimaryIdx >= 0 && (!p || p.archived || p.slot === 'secondary')) selectedPrimaryIdx = d.p;
  if (selectedSecondaryIdx != null && selectedSecondaryIdx >= 0 && (!s || s.archived || s.slot !== 'secondary')) selectedSecondaryIdx = d.s;
  if (selectedPrimaryIdx != null && selectedPrimaryIdx >= 0 && selectedPrimaryIdx === selectedSecondaryIdx) selectedSecondaryIdx = d.s;
  const su = SUPPORT_ITEMS[selectedSupportIdx];                                       // (a utility that has been archived is swapped for the first one you own, as a gun is)
  if (selectedSupportIdx != null && selectedSupportIdx >= 0 && (!su || su.archived)) selectedSupportIdx = d.u;
}
function loadoutReady() {
  return selectedPrimaryIdx !== null && selectedSecondaryIdx !== null &&
    selectedMeleeIdx !== null && selectedSupportIdx !== null &&
    selectedPrimaryIdx >= 0 && selectedSecondaryIdx >= 0 &&
    selectedMeleeIdx >= 0 && selectedSupportIdx >= 0;
}

function resetRangeAmmo() {
  WEAPONS.forEach((weapon, idx) => {
    weaponAmmo[idx] = fullAmmo(applyUpgrades(weapon));
  });
}
function resetCombatResources() {
  wallKickUsed = false;
  resetFragWindup();
  if(match)match.liveKitUses=null;
  window.PVP_TETHER_WEAPONS?.clear(true);
  window.PVP_FISSION_DISC?.clear();
  window.PVP_FLAMES?.clear();
  clearRifts();
  fistStrike = null;
  for (const id of Object.keys(supportRechargeUntil)) delete supportRechargeUntil[id];
  window.PVP_RAGDOLL?.resetLocal();
  hellfireCores=3;
  pendingEnvironmentDamage.length = 0;
  clearCombatFeedback();
  clearPlayerStatusEffects();
  if (!loadoutReady()) return;
  window._mapLadder = null;
  window._ladderDetachUntil = 0;
  finishBatCrowdClear();
  chainsawFuel = CHAINSAW_FUEL_MAX;   // a fresh tank each life
  finishMeleeSlam(); finishMeleeDash(); autoLunge = null; scytheDash = null;
  clearBlinkPearls();
  cancelMedkitHeal();
  for (const b of localBullets) scene.remove(b.mesh);
  localBullets.length = 0;
  for (const g of activeGrenades) scene.remove(g.mesh);
  activeGrenades.length = 0;
  const fixed = FIXED_KITS[match?.cfg?.fixedKit];
  if (match?.type === 'range') resetRangeAmmo();
  else if (match?.type === 'dday') {
    weaponAmmo[selectedPrimaryIdx] = { ammo: 5000, reserve: 0 };
    weaponAmmo[selectedSecondaryIdx] = { ammo: 30, reserve: 999999 };
  } else if (fixed) {
    weaponAmmo[selectedPrimaryIdx] = { ammo: fixed.rounds, reserve: fixed.rounds };
    weaponAmmo[selectedSecondaryIdx] = { ammo: 0, reserve: 0 };
  } else for (const idx of [selectedPrimaryIdx, selectedSecondaryIdx]) {
    weaponAmmo[idx] = fullAmmo(applyUpgrades(WEAPONS[idx]));
  }
  const omegaIdx=WEAPONS.findIndex(w=>w.id==='omega_pistol');
  if(omegaIdx>=0)weaponAmmo[omegaIdx]={ammo:1,reserve:0};
  const harpoonIdx=WEAPONS.findIndex(w=>w.id==='harpoon_gun');
  weaponAmmo[harpoonIdx]={ammo:WEAPONS[harpoonIdx].mag,reserve:0};
  supportUses[selectedSupportIdx] = fixed?.throws ?? SUPPORT_ITEMS[selectedSupportIdx].uses;
  cancelReload(); shooting = false; lowerSights(); targetFOV = baseFOV();
  abilityBuff = null; meleeAbilityBuff = null; pendingFanFire = null;
  minigunBraceHeld = false; resetMinigunSpool();
  chainGunSpin = 0; chainGunLastShotAt = 0;
  playerRootedUntil = 0;thornRootedUntil=0;
  crossbowCharging = false; crossbowChargeStart = 0;
  spearThrown = false; spearsLeft = SPEAR_THROWS; axeThrown = null; revealActive = false; revealEndTime = 0;
  riotShieldHp = RIOT_SHIELD_MAX_HP;
  meleeSwingT = 1;
  const reloadEl = document.getElementById('reload-flash');
  if (reloadEl) reloadEl.style.display = 'none';
  activeSlot = fixed?.hold || 'primary';
  equipActiveSlot();
}

// Modes that say what you hold. rounds: what is in each magazine and as much again beside it.
const FIXED_KITS = {
  m4_tower: { primary: 'm4a1_arena', melee: 'fists', support: 'frag', rounds: 250, hold: 'primary' },
  obby_doublejump: { primary: 'pistol', melee: 'lightsabre', support: 'frag', rounds: 0, throws: 0, hold: 'melee' },
};
function holdFixedKit(id = selectedModeConfig?.fixedKit || match?.cfg?.fixedKit) {
  const kit = FIXED_KITS[id], at = (list, item) => Math.max(0, list.findIndex(x => x.id === item));
  if (!kit) return;
  selectedPrimaryIdx = at(WEAPONS, kit.primary);
  selectedSecondaryIdx = at(WEAPONS, 'pistol');
  selectedMeleeIdx = at(MELEE_ITEMS, kit.melee);
  selectedSupportIdx = at(SUPPORT_ITEMS, kit.support);
  weaponAmmo[selectedSecondaryIdx] = { ammo: 0, reserve: 0 };
  weaponAmmo[selectedPrimaryIdx] = { ammo: kit.rounds, reserve: kit.rounds };
  supportUses[selectedSupportIdx] = kit.throws ?? (SUPPORT_ITEMS[selectedSupportIdx]?.uses || 2);
  cancelReload(); shooting = false; lowerSights(); targetFOV = baseFOV();
  activeSlot = kit.hold;
  hideHeldModels();
  currentWeaponIdx = selectedPrimaryIdx;
  currentWeapon = WEAPONS[selectedPrimaryIdx];
  const model = kit.hold === 'melee' ? meleeModels[selectedMeleeIdx] : weaponModels[selectedPrimaryIdx];
  if (model) model.visible = true;
  ammo = reserve = kit.rounds;
  updateAmmoHUD(); updateWeaponHUD(); updateWeaponSelector(); updateAbilityHUD();
}
function applyM4TowerKit() { holdFixedKit('m4_tower'); }
function applyObbyKit() { holdFixedKit('obby_doublejump'); }

function adminHpSetting() { try { return currentUser?.isAdmin && adminSettings.hp > 0 ? adminSettings.hp : 0; } catch (e) { return 0; } }   // (the admin panel's health slider; 0 = off)
function matchMaxHp() {
  const _adm = adminHpSetting(); if (_adm) return _adm;
  if (match && match.jugg && match.jugg.id === myId) return match.cfg.juggHp;   // 🛡️ the juggernaut's health is a boss's
  return match?.cfg?.playerHp || 300;
}

function localPlayerTeam() {
  return pvpMatch?.team === 'enemy' ? 'enemy' : 'ally';
}

// Look at a spot on the ground, with the view level. In three.js (Euler YXZ) yaw 0 looks down −Z and
// yaw π down +Z; the spawns used to assume the opposite, so every life started facing away from the
// fight — and kept whatever pitch the last one ended on, often a screen of sky (#33).
function faceToward(x, z) {
  euler.y = Math.atan2(camera.position.x - x, camera.position.z - z);
  euler.x = 0;
  camera.quaternion.setFromEuler(euler);
}

// At the start you look to the middle of the map, or beside it when a wall would stand right in front of you.
function faceTheOpen() {
  const { x, z } = camera.position, middle = Math.atan2(x, z);
  let best = -Infinity, yaw = middle;
  for (const off of [0, .3, -.3, .6, -.6, .9, -.9]) {
    const sx = -Math.sin(middle + off), sz = -Math.cos(middle + off);
    let far = 5;
    while (far < 40 && hasLineOfSight(x, z, x + sx * far, z + sz * far, 1.6, 1.6)) far += 5;
    const worth = far - Math.abs(off) * 14;
    if (worth > best) { best = worth; yaw = middle + off; }
  }
  euler.set(0, yaw, 0);
  camera.quaternion.setFromEuler(euler);
}

// 🎯 FREE FOR ALL SPAWNS. Nobody in a free-for-all has a "side": everyone, you included, used to be dropped on the same two team lines, so all the bots (which all count as the enemy team) landed in one
// cluster, fought each other there and never came out. Now every spawn (the first and every respawn, yours and the bots') goes to the open spot FARTHEST from everybody who is alive: candidate spots are a
// grid over the floor, kept only if nothing solid stands on them and they are not an enclosed space (at least 5 of 8 directions open for 6 m).
let _ffaCands = null, _ffaCandsKey = '', _ffaTaken = [];
function ffaMode() { return !!(rulesOf(selectedModeConfig || match?.cfg).scatter); }
function ffaCandidates() {
  const key = activeMapName + ':' + wallColliders.length;
  if (_ffaCands && _ffaCandsKey === key) return _ffaCands;
  const out = [], b = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect(), mx = Math.max(10, b.halfX - 5), mz = Math.max(10, b.halfZ - 5), R = 0.75;
  for (let x = -mx; x <= mx; x += 5) for (let z = -mz; z <= mz; z += 5) {
    if (!floorExistsAt(x, z)) continue;
    let blocked = false;
    for (const c of wallColliders) {
      if (c.max.y < 0.3 || c.min.y > 2.2) continue;
      if (x > c.min.x - R && x < c.max.x + R && z > c.min.z - R && z < c.max.z + R) { blocked = true; break; }
    }
    if (blocked) continue;
    let open = 0;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; if (hasLineOfSight(x, z, x + Math.cos(a) * 6, z + Math.sin(a) * 6, 1.0, 1.0)) open++; }
    if (open >= 5) out.push({ x, z });
  }
  _ffaCands = out; _ffaCandsKey = key;
  return out;
}
function ffaPickSpawn() {
  const cands = ffaCandidates();
  if (cands.length < 6) return null;                                   // a map too tight to scatter on: the old way
  const now = Date.now(); _ffaTaken = _ffaTaken.filter(t => now - t.at < 4000);
  const occ = _ffaTaken.slice();
  if (!isDead && gameStarted) occ.push({ x: camera.position.x, z: camera.position.z });
  for (const b of gameBots) if (!b.dead) occ.push({ x: b.x, z: b.z });
  for (const [id, m] of Object.entries(remoteMeshes)) if (id !== myId && m.visible && !players[id]?.dead && !players[id]?.isBot) occ.push({ x: m.position.x, z: m.position.z });
  let pick;
  if (!occ.length) pick = cands[Math.floor(Math.random() * cands.length)];
  else {
    const scored = cands.map(c => { let md = Infinity; for (const o of occ) md = Math.min(md, Math.hypot(c.x - o.x, c.z - o.z)); return { c, md }; }).sort((a, b) => b.md - a.md);
    pick = scored[Math.floor(Math.random() * Math.min(3, scored.length))].c;         // one of the three emptiest places: not always the same one
  }
  const sp = { x: pick.x + (Math.random() - 0.5) * 1.5, z: pick.z + (Math.random() - 0.5) * 1.5 };
  _ffaTaken.push({ x: sp.x, z: sp.z, at: now });
  return sp;
}
function teamSideSpawn(team = 'ally', spread = 36, depth = 38) {
  if (ffaMode()) { const s = window.PVP_FRIENDS?.spot() || ffaPickSpawn(); if (s) return { x: s.x, z: s.z, yaw: Math.atan2(s.x, s.z) }; }
  { const S = MAP_SPAWNS[activeMapName]; if (S) { const r = team === 'enemy' ? S.enemy : S.ally; const x = r.x0 + Math.random() * (r.x1 - r.x0), z = r.z0 + Math.random() * (r.z1 - r.z0); return { x, z, yaw: Math.atan2(x, z) }; } }
  if (selectedModeConfig && selectedModeConfig.type === 'race' && selectedModeConfig.forcedMap === 'base_raid') {
    const x = (Math.random() - 0.5) * 16;
    return { x, z: 58 + Math.random() * 6, yaw: 0 };
  }
  const side = team === 'enemy' ? -1 : 1;
  const x = (Math.random() - 0.5) * spread, z = side * (depth + Math.random() * 8);
  return { x, z, yaw: Math.atan2(x, z) };   // facing the middle of the map
}

function placePlayerAtTeamSpawn(team = localPlayerTeam(), spread = 36, depth = 38) {
  const sp = teamSideSpawn(team, spread, depth);
  camera.position.set(sp.x, eyeOnLand(sp.x, sp.z), sp.z);
  faceTheOpen();
  return sp;
}

function resetPlayerForRound(x = null, z = null) {
  exitSpectator();
  cancelAutoRespawn();
  document.getElementById('loadout-screen').style.display='none';
  isDead = false;
  if (players[myId]) {
    players[myId].hp = matchMaxHp();
    players[myId].dead = false;
  }
  updateHealthHUD(matchMaxHp());
  resetCombatResources();
  clearRadiation(myId);
  let sp;
  if (x == null || z == null) {
    sp = placePlayerAtTeamSpawn();
  } else {
    camera.position.set(x, 1.65, z);
    faceTheOpen();
    sp = { x, z };
  }
  document.getElementById('waiting-screen').style.display = 'none';
  document.getElementById('death-screen').style.display = 'none';
  socket.emit('resetSelf', { x: sp.x, z: sp.z, mode: currentModeId() });
}

// ── 🔪 Quick melee ──────────────────────────────────────────────────────────
// One press: swing or use the melee's ability, then come straight back to
// whatever you were holding. You never have to think about the slot.
//
// A melee that grants a double jump is a MOVEMENT tool, not a weapon — quick
// melee spends the jump instead of swinging, so the lightsabre, phase blade and
// gravity hammer stay useful in the air without switching to them.
let _quickMeleeReturn = null;      // slot to go back to
let _quickMeleeUntil  = 0;         // hard stop, so a held buff cannot strand you
let _quickMeleeStart  = 0;

function quickMelee() {
  if (inLobby) return;   // 🛋️ the lobby's fists cannot hit, shoot or throw anything
  if (!slotOpen('melee')) return;
  if (isDead || !gameStarted || activeSlot === 'melee' || _quickMeleeReturn) return;
  const m = equippedMeleeItem();
  if (!m) return;
  // Airborne with a jump in hand and a melee that grants one: jump instead.
  if (m.doubleJump && !thornRooted() && !isPlayerGrounded() && (window._airJumpsLeft || 0) > 0) {
    if (slamState) slamState.vel = AIR_JUMP_VEL;
    else slamState = { vel: AIR_JUMP_VEL, type: 'jump' };
    airTime = 0;   // a double jump starts your air gravity over (it used to keep building: after 1.5 s up the pull doubles every second)
    window._airJumpsLeft--;
    boostBlastCarryOnAirJump();
    spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 1.4), 1.2, 0xaaccff);
    playSoundEvent('footstep', { volume: 0.5, pitch: 1.6, minGap: 60 });
    return;
  }
  _quickMeleeReturn = activeSlot;
  _quickMeleeStart  = Date.now();
  _quickMeleeUntil  = _quickMeleeStart + 3000;   // never stuck in melee longer than this (a running sequence gets more)
  activeSlot = 'melee';
  _equipInstant = true; try { equipActiveSlot(); } finally { _equipInstant = false; }   // quick melee is quick: no equip time, there or back
  // Use the ability if it has one and it is ready; otherwise just swing. (A melee whose ability was still cooling down
  // used to do nothing at all.) A HELD ability (the chainsaw's rev) is not one B can use: it lasts as long as a key is down, so B just saws.
  if (hasAbility(m) && !(m.ability && m.ability.hold) && meleeAbilityReady(m)) activateAbility();
  else tryMelee();
}
function meleeAbilityReady(item) {
  const ab = item && item.ability;
  if (!ab) return false;
  return Date.now() - (abilityCDs[item.id] || 0) >= abilityCooldownFor(item, ab);
}
// Is a melee ability still playing out? The bat's crowd charge, a slam, a dash, the Scythe's aimed dash, a lunge, a
// hook on its way: all of them stop the moment the slot changes (they check that melee is still held), so putting the
// gun back while one is running cancelled it. That is what stopped quick melee for the bat, the Battle Axe, the
// Sledge, the Shield and the rest.
function meleeSequenceBusy() {
  return !!(batCrowdCharge || meleeSlam || meleeDash || scytheDash || autoLunge || _grappleRide
            || (typeof chainMaulSwing !== 'undefined' && chainMaulSwing));
}

function updateQuickMelee() {
  if (!_quickMeleeReturn) return;
  const now = Date.now();
  // Wait for the ability to actually finish: a timed buff until it expires, a
  // charge-based one until it is spent, and a plain swing until it lands.
  const buff = meleeAbilityBuff;
  const seq = meleeSequenceBusy();
  const busy = !!(buff && ((buff.endTime && buff.endTime > now) || buff.usesLeft > 0))
            || meleeSwingT < 1 || seq;
  // a buff or a plain swing is held to the original three seconds; a sequence in progress gets up to six
  const stop = seq ? Math.max(_quickMeleeUntil, _quickMeleeStart + 6000) : _quickMeleeUntil;
  if (busy && now < stop) return;
  const back = _quickMeleeReturn;
  _quickMeleeReturn = null;
  if (isDead) return;
  activeSlot = back;
  _equipInstant = true; try { equipActiveSlot(); } finally { _equipInstant = false; }
}

function equipActiveSlot() {
  holdOnlyWhatFits();     // (mode-rules.js: some modes say what you hold)
  // 🎲 Dice Duel / Weapon Roulette: what is in your hands is whatever the kit says, whoever called this.
  const _kit = rngKit();
  const _kitHeld = _kit ? rngApplyKit(_kit) : true;   // 🎲 the kit decides what is in your hands (false: nothing)
  // ⏱️ Equip time: only a CHANGE of item costs any (pressing the key for what is already in your hand costs nothing), and
  // quick melee and the dice take no time of their own.
  const _eqMelee = activeSlot === 'melee', _eqGun = activeSlot === 'primary' || activeSlot === 'secondary';
  const _eqIdx = activeSlot === 'primary' ? selectedPrimaryIdx : _eqGun ? selectedSecondaryIdx : _eqMelee ? selectedMeleeIdx : selectedSupportIdx;
  const _eqItem = (_eqGun ? WEAPONS : _eqMelee ? MELEE_ITEMS : SUPPORT_ITEMS)[_eqIdx];
  const _eqKey = (_eqGun ? 'w' : _eqMelee ? 'm' : 's') + _eqIdx;
  const _eqMs = (_eqKey !== _heldEquipKey && !_equipInstant && gameStarted && _eqItem) ? equipMsFor(_eqItem, activeSlot) : 0;
  _heldEquipKey = _eqKey;
  equipReadyAt = performance.now() + _eqMs; _equipDur = _eqMs;
  if (!_kitHeld) { equipReadyAt = Infinity; _equipDur = 0; }   // empty hands cannot shoot, swing or throw anything
  document.body.classList.toggle('empty-hands', !_kitHeld);
  finishEquip();   // whatever was assembling is put back together before it is hidden
  minigunBraceHeld = false; resetMinigunSpool();
  chainGunSpin = 0; chainGunLastShotAt = 0;
  // Reset any in-progress melee swing before hiding
  meleeSwingT = 1;
  meleeModels.forEach(m => {
    m.position.copy(MELEE_REST_POS); m.rotation.set(0, 0, 0);
    if (m._offHand) { m._offHand.position.copy(MELEE_OFFHAND_REST_POS); m._offHand.rotation.set(0, 0, 0); }
  });
  // A lit grenade cannot be put back in your pocket.
  if (fragCook && _eqKey !== 's' + fragCook.idx) releaseFragCook(true);
  if (!fragCook) resetFragWindup();
  cancelInspect();
  cancelReload();   // the number keys land here; a reload never follows you across
  // Hide all guns, melee, support first
  hideHeldModels();
  lowerSights();

  if (!_kitHeld) {
    // nothing in the hands: every model is already hidden
  } else if (_eqGun) {
    currentWeaponIdx = _eqIdx;
    currentWeapon = applyUpgrades(_eqItem);
    weaponModels[_eqIdx].visible = true;
    startEquipAnim(_eqIdx, _eqMs);
    ({ ammo, reserve } = weaponAmmo[_eqIdx]);
  } else if (_eqItem) {
    const model = (_eqMelee ? meleeModels : supportModels)[_eqIdx];
    model.visible = !(_eqMelee && spearSpent(_eqItem));       // a thrown-out spear is not in your hands
    ensureHeldWrap(model);
    (_eqMelee ? startMeleeEquipAnim : startSupportEquipAnim)(_eqIdx, _eqMs);
  }
  if (_eqMs && !_equip?.sfx) playSoundEvent('draw', { volume: 0.6, minGap: 60 });   // (a skin with an entrance brings its own sound)
  syncHeldAmmoModelForIndex(currentWeaponIdx);
  updateAmmoHUD(); updateWeaponHUD(); updateWeaponSelector();
  try { prewarmKillfeedIcons(); } catch (e) {}
}

// ── ADS ────────────────────────────────────────────────────────────────────
function toggleADS() {
  setADS(!isADS);
}

// Guns that are aimed down a scope: the lens fills the screen, with no crosshair and no gun in view. (The scope on the model is a solid tube:
// a gun that has one and is not in here hides what it aims at.)
const SCOPED_WEAPONS = new Set(['srx', 'crossbow', 'sentinel', 'longbow', 'amr', 'barrett', 'air_rifle', 'phase_rifle']);
function isScopedWeapon(w) { return !!w && SCOPED_WEAPONS.has(w.baseId || w.id); }

