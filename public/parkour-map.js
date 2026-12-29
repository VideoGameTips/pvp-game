// 🏃 PARKOUR: the course. Rooftops, from START to FINISH, with nothing under them but the street.
// Everything a runner can use stands in tables beside the boxes (PVP_PARKOUR: bars, zips, boards, movers, checkpoints), and parkour.js reads them.
// Going forward is -z, then +x over the crane, then -z again. Heights are where the feet stand. The numbers fit the game's own jump: 2.9 m high,
// 0.84 s long, so 8.8 m far at full speed (10.6 m/s) and 5.4 m from a standing start; whoever comes too short by up to 2.7 m gets hold of the edge.
(() => {
  'use strict';
  const ID = 'parkour';
  const C = window.PVP_PARKOUR = { bars: [], zips: [], boards: [], movers: [], checkpoints: [], start: { x: 0, y: 16, z: 102, yaw: 0 }, finish: null };

  planOwnMap(ID, () => {
    const G = MAP_GROUPS[ID];
    G._glowBuilt = true;
    G._skyColor = 0xf3b38a;
    _ap(ID, { fog: [120, 420], zen: 0x5c7fc4, sun: _SUN, cloud: _CL(9), fx: [], gusty: .12, snd: { wind: .1, windF: 420, ev: [] } });
    setMapBounds(ID, 160, 380);
    MAP_VOID[ID] = { rects: [], killY: -40 };                       // no floor anywhere: parkour.js has you back on a roof long before that

    // ── what the boxes are made of ──
    const tile = (base, line) => { const t = paintedTexture(128, 128, g => { g.fillStyle = base; g.fillRect(0, 0, 128, 128); g.strokeStyle = line; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.lineWidth = 1; g.strokeRect(64, 0, .5, 128); g.strokeRect(0, 64, 128, .5); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const lambert = (map, color = 0xffffff) => new THREE.MeshLambertMaterial({ map, color });
    const M = {
      roof: lambert(tile('#dfe3ea', '#b9c0cc')), house: lambert(tile('#8b95ab', '#6d7890')), block: lambert(tile('#f4f6fa', '#c7cdd8')),
      go: new THREE.MeshLambertMaterial({ color: 0xffc21f }), run: lambert(tile('#3aa8ff', '#1f86dc')), slide: new THREE.MeshLambertMaterial({ color: 0xff7a3c }), bar: new THREE.MeshLambertMaterial({ color: 0xff5a4a }), dark: new THREE.MeshLambertMaterial({ color: 0x39435a }),
    };
    const worldUV = mesh => { const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, o = mesh.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + o.x, y = p.getY(i) + o.y, z = p.getZ(i) + o.z; if (Math.abs(n.getY(i)) > .5) uv.setXY(i, x / 4, z / 4); else if (Math.abs(n.getX(i)) > .5) uv.setXY(i, z / 4, y / 4); else uv.setXY(i, x / 4, y / 4); } };
    // by its corners. solid: you can stand on it and bump into it
    const look = (x0, y0, z0, x1, y1, z1, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); if (mat.map) worldUV(m); m.receiveShadow = m.castShadow = true; m.userData.mapStatic = true; G.add(m); return m; };
    const solid = (x0, y0, z0, x1, y1, z1, mat, more) => { look(x0, y0, z0, x1, y1, z1, mat); const b = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); b.tall = true; Object.assign(b, more); MAP_COLLIDERS[ID].push(b); return b; };
    // a house: its walls down to the street, its roof, and a yellow line along the edge you leave it by
    const house = (x0, z0, x1, z1, top, edge) => {
      solid(x0, 0, z0, x1, top - .5, z1, M.house); solid(x0, top - .5, z0, x1, top, z1, M.roof);
      if (edge === '-z') look(x0, top, z0, x1, top + .03, z0 + .35, M.go); if (edge === '+x') look(x1 - .35, top, z0, x1, top + .03, z1, M.go);
    };
    // something to go over with a hand on it: its top is yellow
    const over = (x0, z0, x1, z1, floor, h = 1.05) => { solid(x0, floor, z0, x1, floor + h, z1, M.block); look(x0, floor + h, z0, x1, floor + h + .03, z1, M.go); };
    // something to go under, sliding
    const under = (x0, z0, x1, z1, floor, gap = 1.12, thick = 2.3) => { solid(x0, floor + gap, z0, x1, floor + gap + thick, z1, M.slide, { noVault: true }); };
    const wallRun = (x0, y0, z0, x1, y1, z1) => solid(x0, y0, z0, x1, y1, z1, M.run, { noVault: true });
    const bar = (x, y, z, axis, half = 2.6) => {
      C.bars.push({ x, y, z, axis, half });
      const m = new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, half * 2, 8), M.bar); m.position.set(x, y, z); if (axis === 'x') m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2; m.userData.mapStatic = true; G.add(m);
      for (const s of [-1, 1]) look(x + (axis === 'x' ? s * half : 0) - .07, y - 9, z + (axis === 'x' ? 0 : s * half) - .07, x + (axis === 'x' ? s * half : 0) + .07, y + .1, z + (axis === 'x' ? 0 : s * half) + .07, M.dark);
    };
    const zip = (a, b) => {
      C.zips.push({ a, b });
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, A.distanceTo(B), 6), M.dark);
      m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); m.userData.mapStatic = true; G.add(m);
      for (const p of [A, B]) look(p.x - .12, p.y - 6, p.z - .12, p.x + .12, p.y + .3, p.z + .12, M.dark);
    };
    const board = (x, z, floor, dx, dz, up, push) => { C.boards.push({ x, z, y: floor, dx, dz, up, push, half: 1.3 }); look(x - 1.2, floor, z - .8, x + 1.2, floor + .12, z + .8, M.bar); };
    const checkpoint = (x0, z0, x1, z1, y, yaw, x = (x0 + x1) / 2, z = (z0 + z1) / 2) => { C.checkpoints.push({ x0, z0, x1, z1, y, yaw, x, z }); look(x0, y + .005, z0, x1, y + .04, z1, new THREE.MeshLambertMaterial({ color: 0x4fdc7c, transparent: true, opacity: .55 })); };

    // ── 1 · START: run, a hand on the wall, the first gap ──
    house(-7, 84, 7, 106, 16, '-z');
    look(-7, 16.005, 101.6, 7, 16.04, 102.4, M.go);
    over(-7, 92.7, 7, 93.3, 16, 1);
    // ── 2 · over, over, under, and off the springboard ──
    house(-8, 50, 8, 77.5, 15.4, '-z');
    over(-6, 71.2, 1.2, 72.6, 15.4, 1.15); over(-1.2, 66.2, 6.5, 67.6, 15.4, 1.15);
    under(-8, 59.5, 8, 60.5, 15.4);
    board(0, 52, 15.4, 0, -1, 17, 2);
    // ── 3 · along the wall (or over the towers, slower) ──
    house(-8, 26, 8, 44, 18.6, '-z'); checkpoint(-8, 40.6, 8, 43, 18.6, 0);
    solid(-8, 18.6, 31, -2.5, 21.6, 36, M.house); over(-2.5, 33.2, 8, 33.8, 18.6, 1);
    wallRun(2.7, 15, 5, 3.3, 25.5, 28.6);
    house(-6.4, 17.2, -3.6, 20, 18.2); house(-6.4, 9.8, -3.6, 12.6, 17.8);
    // ── 4 · up the wall ──
    house(-8, -9, 8, 4.5, 17.4); solid(4.4, 17.4, -9, 8, 19.4, -6.4, M.block);
    house(-8, -27, 8, -9, 22.2, '-z'); checkpoint(-8, -12.6, 8, -10, 22.2, 0); look(-8, 22.2, -9.3, 8, 22.24, -9, M.go);
    over(-5, -19.4, 5, -18, 22.2);
    // ── 5 · from bar to bar (or along the wall on the left) ──
    bar(0, 27.2, -31.2, 'x'); bar(0, 27.2, -37.7, 'x');
    wallRun(-8.6, 20, -43, -8, 29, -26.6);
    // ── 6 · the crane: a narrow beam and what swings across it (or along the wall) ──
    house(-8, -60, 10, -43, 21.4, '+x'); checkpoint(-8, -47.6, 10, -45, 21.4, -Math.PI / 2, 0, -49.5);
    solid(10, 20.9, -54.6, 30, 21.4, -53.4, M.go);
    wallRun(9.6, 19, -61, 30.4, 29, -60.4);
    C.movers.push({ kind: 'ball', x: 20, y: 22.6, z: -54, rope: 14, swing: .42, period: 2.9, from: 1.08, r: 1.05 });
    // ── 7 · under the girder and onto the wire ──
    house(30, -62, 48, -46, 21.4); checkpoint(30.6, -62, 33, -46, 21.4, -Math.PI / 2, 32, -54); look(30, 21.4, -62, 48, 21.43, -61.65, M.go);
    under(37, -62, 38, -46, 21.4);
    zip([43, 25.7, -60.6], [43, 19.2, -101]);
    // ── 8 · the sun field: three in a row ──
    house(34, -122, 52, -96, 14.6, '-z'); checkpoint(34, -105, 52, -102, 14.6, 0);
    for (const z of [-109, -114, -119]) over(35.5, z - .5, 50.5, z + .5, 14.6);
    // ── 9 · up once more, and down: roll! ──
    house(36, -137, 50, -127, 18.4, '-z'); checkpoint(36, -130.6, 50, -128, 18.4, 0); look(36, 18.4, -127.3, 50, 18.44, -127, M.go);
    house(35, -172, 51, -146.5, 10); look(35, 10.005, -156, 51, 10.05, -154.6, M.go);
    C.finish = { x0: 35, x1: 51, z: -154.6, y: 10 };
    for (const x of [35.3, 50.7]) look(x - .15, 10, -155.5, x + .15, 14.6, -155.2, M.dark); look(35.3, 13.6, -155.45, 50.7, 14.6, -155.25, M.go);

    // the town round about, so that there is something to be high above
    const dice = DECOR.seeded(7), far = [];
    for (let i = 0; i < 150; i++) { const x = -150 + dice() * 330, z = 170 - dice() * 400, w = 9 + dice() * 13, d = 9 + dice() * 13, h = 4 + dice() * 26; if (x + w / 2 > -16 && x - w / 2 < 60 && z + d / 2 > -180 && z - d / 2 < 112) continue; far.push([x, z, w, d, h]); }
    for (const [x, z, w, d, h] of far) look(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, M.house);
    const street = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshLambertMaterial({ color: 0x4a5266 })); street.rotation.x = -Math.PI / 2; street.position.set(0, -.05, -30); G.add(street);
    G.userData.relight = () => { mapAmbient.intensity = .8; mapSkyFill.intensity = .95; mapSkyFill.color.setHex(0xffe6cf); mapSkyFill.groundColor.setHex(0x8fa0c8); sun.intensity = 1.35; sun.color.setHex(0xffdcb0); };
  });
})();
