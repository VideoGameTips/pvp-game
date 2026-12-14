// Low-poly A-10 and V-22. Like the other vehicle kits: metres, wheels at y=0, nose toward -z.
window.PVP_AIRCRAFT_MODELS = (() => {
  'use strict';
  const PI = Math.PI;
  function build(kind) {
    if (!['a10', 'osprey'].includes(kind)) throw new Error('Unknown aircraft: ' + kind);
    const group = new THREE.Group(); group.name = kind === 'a10' ? 'A-10 Thunderbolt II' : 'V-22 Osprey';
    const refs = { gearMain: [], flames: [], rotors: [], nacelles: [] };
    const mat = (color, metalness = .35, roughness = .55) => new THREE.MeshStandardMaterial({ color, metalness, roughness, flatShading: true });
    const skin = mat(kind === 'a10' ? 0x899494 : 0x737f83), panel = mat(0x566468), dark = mat(0x20282c), steel = mat(0x9da4a6, .8, .28), rubber = mat(0x17191a, .05, .9);
    skin.userData.paint = panel.userData.paint = true;                       // (takes a camo wrap: public/vehicles.js)
    const glass = new THREE.MeshStandardMaterial({ color: 0x426c7c, metalness: .7, roughness: .12, transparent: true, opacity: .88 });
    const add = (parent, geo, m, x = 0, y = 0, z = 0) => { const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
    const box = (p, m, w, h, d, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
    const cyl = (p, m, r, len, x, y, z, axis = 'z', r2 = r) => { const o = add(p, new THREE.CylinderGeometry(r, r2, len, 12), m, x, y, z); if (axis === 'z') o.rotation.x = PI / 2; if (axis === 'x') o.rotation.z = PI / 2; return o; };
    function loft(parent, sections, m, sides = 12) {
      const pos = [], idx = [];
      for (const [z, y, rx, ry] of sections) for (let j = 0; j < sides; j++) { const a = j / sides * PI * 2; pos.push(Math.sin(a) * rx, y + Math.cos(a) * ry, z); }
      for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; idx.push(a, a + sides, b, b, a + sides, b + sides); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(parent, g, m);
    }
    function plate(parent, pts, y, thickness, m) {
      const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false }); g.rotateX(PI / 2); return add(parent, g, m, 0, y + thickness / 2, 0);
    }
    function fin(x, z, height, chord) {
      const f = new THREE.Group(); f.position.set(x, 2.8, z); group.add(f);
      plate(f, [[0, -chord / 2], [height, -.2], [height, chord * .4], [0, chord / 2]], 0, .15, skin).rotation.z = PI / 2;
      box(f, dark, .18, .15, chord * .55, 0, height * .7, .25);
    }
    function gear(x, z, radius = .42) {
      const g = new THREE.Group(); group.add(g); g.position.set(x, 1.3, z);
      cyl(g, steel, .09, .9, 0, -.4, 0, 'y'); cyl(g, rubber, radius, .32, 0, radius - 1.3, 0, 'x'); cyl(g, steel, radius * .4, .34, 0, radius - 1.3, 0, 'x'); return g;
    }
    function lamp(x, y, z, color) { add(group, new THREE.SphereGeometry(.09, 6, 4), new THREE.MeshBasicMaterial({ color }), x, y, z); }
    function missile(x, y, z) {
      box(group, panel, .16, .4, 1.5, x, y + .3, z);
      cyl(group, steel, .13, 2.4, x, y, z); cyl(group, dark, .02, .4, x, y, z - 1.4, 'z', .13);
      for (let i = 0; i < 4; i++) { const f = box(group, panel, .035, .52, .48, x, y, z + .8); f.rotation.z = i * PI / 2; }
    }
    if (kind === 'a10') {
      loft(group, [[-8.2, 2.0, 0, 0], [-7.6, 2.05, .63, .58], [-5.4, 2.1, .95, .9], [-2.5, 2.05, 1.0, .85], [2.8, 2.15, .85, .8], [5.8, 2.5, .5, .48], [7.7, 2.7, 0, 0]], skin);
      loft(group, [[-6.1, 2.65, 0, 0], [-5.3, 3.0, .62, .65], [-3.9, 3.0, .65, .7], [-2.8, 2.7, 0, 0]], glass, 8);
      box(group, panel, .09, .11, 2.8, 0, 3.64, -4.5);
      for (const side of [-1, 1]) {
        plate(group, [[side * .7, -1.5], [side * 8.6, -.6], [side * 8.8, 2.2], [side * 1, 2.5]], 1.8, .22, skin);
        plate(group, [[side * 3, 1.8], [side * 8.7, 1.6], [side * 8.8, 2.2], [side * 3, 2.4]], 1.94, .035, panel);
        box(group, panel, 1.0, .7, 2.3, side * 2.55, 1.35, .6);
        const engine = new THREE.Group(); engine.position.set(side * 1.7, 3.5, 3.25); group.add(engine);
        box(engine, skin, .85, .4, 2.5, side * -.55, -.7, 0);
        cyl(engine, skin, .92, 3.5, 0, 0, 0); cyl(engine, steel, .95, .18, 0, 0, -1.8);
        cyl(engine, dark, .8, .08, 0, 0, -1.91); cyl(engine, steel, .22, .12, 0, 0, -1.97);
        for (let i = 0; i < 12; i++) { const a = i * PI / 6; const blade = box(engine, panel, .055, .58, .035, Math.sin(a) * .48, Math.cos(a) * .48, -1.97); blade.rotation.z = -a + .3; }
        cyl(engine, dark, .7, .36, 0, 0, 1.88); cyl(engine, steel, .73, .1, 0, 0, 2.08);
        plate(group, [[0, 5.3], [side * 3.6, 5.8], [side * 3.7, 7.6], [0, 7.6]], 2.8, .18, skin);
        fin(side * 3.15, 6.7, 2.2, 2.4);
        for (const x of [3.5, 5.2, 6.8]) missile(side * x, 1.05, .2);
        refs.gearMain.push({ g: gear(side * 2.55, .6), sx: side });
        lamp(side * 8.8, 1.95, 1.7, side < 0 ? 0xff3030 : 0x33ff77);
        for (let j = 0; j < 6; j++) box(group, panel, .02, .17, .38, side * .94, 2.1, -2.0 + j * .5);
      }
      refs.gearNose = gear(.25, -5.8, .34);
      const barrels = new THREE.Group(); barrels.position.set(-.18, 1.82, -7.9); group.add(barrels); refs.barrels = barrels;
      cyl(barrels, dark, .26, .9, 0, 0, -.15);
      for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; cyl(barrels, steel, .045, .36, Math.cos(a) * .16, Math.sin(a) * .16, -.73); cyl(barrels, rubber, .028, .02, Math.cos(a) * .16, Math.sin(a) * .16, -.92); }
      lamp(0, 2.9, 7.7, 0xffffff);
    } else {
      loft(group, [[-6.6, 2.0, 0, 0], [-5.8, 2.1, .8, .8], [-4.5, 2.4, 1.3, 1.35], [2.7, 2.45, 1.35, 1.4], [5.0, 2.8, .9, .9], [6.6, 3.0, 0, 0]], skin);
      loft(group, [[-6.1, 2.6, 0, 0], [-5.3, 3.0, .87, .6], [-4.4, 3.2, 1.16, .6], [-3.8, 3.0, .85, .2]], glass, 8);
      box(group, panel, .12, .14, 2.2, 0, 3.75, -4.8);
      plate(group, [[-7.1, -1.5], [7.1, -1.5], [7.1, .6], [0, 1.2], [-7.1, .6]], 3.6, .3, skin);
      plate(group, [[-3.5, 4.6], [3.5, 4.6], [3.5, 6.4], [-3.5, 6.4]], 2.8, .2, skin);
      for (const side of [-1, 1]) {
        fin(side * 2.8, 5.65, 2.2, 2.1);
        box(group, panel, .7, .8, 4, side * 1.35, 1.1, 1.1);
        refs.gearMain.push({ g: gear(side * 1.65, 1.9, .45), sx: side });
        box(group, panel, .03, 1.5, 1.25, side * 1.35, 2.4, -2.6);
        for (let j = 0; j < 4; j++) box(group, glass, .04, .45, .5, side * 1.36, 2.8, -1.4 + j * 1.15);
        const nacelle = new THREE.Group(); nacelle.position.set(side * 7.1, 3.5, -.4); group.add(nacelle); refs.nacelles.push(nacelle);
        cyl(nacelle, skin, .65, 2.6, 0, 0, 0, 'y', .85); cyl(nacelle, dark, .48, .16, 0, -1.36, 0, 'y');
        box(nacelle, panel, .95, .6, .65, 0, -.4, -.55); cyl(nacelle, steel, .2, .6, 0, 1.5, 0, 'y');
        const rotor = new THREE.Group(); rotor.position.y = 1.85; nacelle.add(rotor); refs.rotors.push(rotor);
        cyl(rotor, panel, .38, .3, 0, 0, 0, 'y');
        for (let i = 0; i < 3; i++) { const blade = new THREE.Group(); blade.rotation.y = i * PI * 2 / 3; rotor.add(blade); plate(blade, [[.3, -.2], [4.8, -.34], [5.1, .12], [.8, .4]], 0, .07, dark); box(blade, steel, .23, .08, .45, 4.7, 0, -.02); }
        lamp(side * 7.1, 3.7, 1, side < 0 ? 0xff3030 : 0x33ff77);
      }
      refs.gearNose = gear(0, -4.7, .34);
      box(group, panel, 1.6, .12, 2.0, 0, 1.5, 4.5).rotation.x = -.32;
      cyl(group, dark, .12, 1.25, 0, 1.2, -5.65);
    }
    return { group, refs };
  }
  return { build };
})();
