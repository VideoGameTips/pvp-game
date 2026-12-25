#!/usr/bin/env node
// A tank can aim down at what is close in front of it or below it on a slope: how far its gun goes, that the barrel never passes through the tank's own hull on the way
// (it comes up out of the turret instead), and that the muzzle stays out of the ground. The real model and the real functions, without a browser. < 1 s.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('../public/three.min.js'), read = name => fs.readFileSync(path.join(__dirname, '..', 'public', name), 'utf8');
const any = () => new Proxy(function () {}, { get: (t, key) => key === Symbol.toPrimitive ? () => 0 : any(), set: () => true, apply: () => any() });      // (a canvas nobody looks at)
const page = { THREE, console, Math, document: { createElement: () => ({ width: 0, height: 0, getContext: () => any() }) }, clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)), _a: new THREE.Vector3(), land: () => 0, surf: (x, z) => page.land(x, z) };
page.window = page; vm.createContext(page); vm.runInContext(read('emplacement-models.js'), page);
const source = read('vehicles.js'), KIND = source.match(/^  tank:\s+(\{[\s\S]*?\n             slots: .*?\]\] \}),$/m); assert(KIND, 'the tank is not in KINDS'); vm.runInContext(`var KINDS = { tank: ${KIND[1]} };`, page);
for (const name of ['gunLevel', 'tipGun']) { const at = source.indexOf(`\nfunction ${name}(`); assert(at > 0, name + ' is not in vehicles.js'); vm.runInContext(source.slice(at, source.indexOf('\n}\n', at) + 3), page); }

const { group, refs } = page.PVP_EMPLACEMENT_MODELS.build('tank'), v = { kind: 'tank', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, mount: { yaw: refs.yaw, pitch: refs.pitch } }, deg = r => (r * 57.3).toFixed(1) + '°';
const home = refs.pitch.position.clone(), aim = (want, turn = 0) => { refs.yaw.rotation.y = turn; for (let i = 0; i < 40; i++) { page.tipGun(v, page.gunLevel(v, want, turn)); group.updateMatrixWorld(true); } return refs.pitch.rotation.x; }, muzzle = () => refs.muzzles[0].getWorldPosition(new THREE.Vector3());

// on a flat field: down to the ground right in front of it, and the muzzle not in it
let level = aim(-1); const tip = muzzle(), reach = Math.hypot(tip.x, tip.z) + tip.y / Math.tan(-level); assert(level < -.35, `on a field it only gets ${deg(level)} down`); assert(tip.y > .1, `the muzzle is ${tip.y.toFixed(2)} m above the ground`); assert(reach < 7.5, `the nearest it can hit is ${reach.toFixed(1)} m from its middle`);
// at the edge of a slope: as far as it goes. In a hollow, with a wall of earth in front: not into that
page.land = (x, z) => Math.min(0, (z + 3) * .7); level = aim(-1); assert(level < -.6, `over a slope it only gets ${deg(level)} down`); page.land = (x, z) => z < -4 ? 1.2 : 0; level = aim(-1); assert(muzzle().y > 1.2, 'it points into the earth in front of it'); page.land = () => 0;
assert(Math.abs(aim(1) - .4) < 1e-9 && Math.abs(aim(.2) - .2) < 1e-9, 'up it goes as before'); v.pitch = .2; assert(Math.abs(aim(-.1) + .3) < 1e-9, 'nose up it does not make up for it'); v.pitch = 0;
// the barrel and the hull, all the way down: what is the highest thing of the hull under every part of the barrel?
const hull = []; group.traverse(o => { if (!o.isMesh) return; for (let p = o; p; p = p.parent) if (p === refs.yaw) return; hull.push(o); }); assert(hull.length > 100, 'no hull');
const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0); let worst = [9, 0, 0]; page.land = () => -9;
for (let want = 0; want > -.65; want -= .04) { aim(want); refs.slide.updateWorldMatrix(true, false);
  for (let along = 1; along <= 4.4; along += .2) { const p = refs.slide.localToWorld(new THREE.Vector3(0, 0, -along)); ray.set(new THREE.Vector3(p.x, 9, p.z), down); const top = ray.intersectObjects(hull, false)[0]?.point.y ?? -9, free = p.y - (along < 1 ? .2 : along > 2.1 && along < 2.7 ? .2 : .14) - top; if (free < worst[0]) worst = [free, want, along]; } }
assert(worst[0] > -.06, `the barrel is ${(-worst[0]).toFixed(2)} m inside the hull, ${worst[2].toFixed(1)} m from the turret, at ${deg(worst[1])}`);
page.tipGun(v, 0); assert(refs.pitch.position.distanceTo(home) < 1e-9, 'the gun does not go back into the turret');
console.log(`tank gun OK — hits the ground ${reach.toFixed(1)} m from its middle, ${deg(page.KINDS.tank.mount.elev[0])} over a slope, never through its own hull (${worst[0].toFixed(2)} m free) nor into the ground`);
