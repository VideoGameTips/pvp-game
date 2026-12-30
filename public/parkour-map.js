// 🏃 PARKOUR: the place. A long street of houses that ends at the sea, the roof with the finish on it, and the evening sun: these stand still and are built once.
// The course between START and there is dealt anew (parkour-stages.js) and built in a group of its own: PVP_PARKOUR.build(plan) takes the old one away and puts
// the new one there, in a few hundredths of a second. Everything goes along -z. Heights are where the feet stand.
// How it is painted: parkour-kit.js. What a course is made of: parkour-things.js. The town: parkour-town.js.
(() => {
  'use strict';
  const ID = 'parkour', WEST_SUN = [-2.16, .56, 0xffc68a], END = -127, TOP = 18.4, LONGEST = 8;      // where the sun stands (behind your left shoulder, low); where the last roof begins, and how high it is; the most stages before the walls that the street has room for
  const C = window.PVP_PARKOUR;

  planMap(ID, function* () {
    const G = MAP_GROUPS[ID], K = PVP_PARKOUR_KIT(G), T = PVP_PARKOUR_TOWN(K, G), P = K.PAINT, { box, mid, rod, quad, sheet, fill } = K, still = MAP_COLLIDERS[ID], B = PVP_PARKOUR_THINGS(K, T, G, still), { house, solid, thing, word, checkpoint } = B;
    G._glowBuilt = true; G._skyColor = 0xf6b98f;
    _ap(ID, { fog: [90, 430], zen: 0x4a74c4, sun: WEST_SUN, cloud: _CL(10, 0xfff1e4), fx: [], gusty: .12, snd: { wind: .1, windF: 420, ev: [] } });
    setMapBounds(ID, 160, 700); G.userData.viewFar = 460; G.userData.viewNear = .08;
    MAP_VOID[ID] = { rects: [], killY: -40 };                       // no floor anywhere: parkour.js has you back on a roof long before that

    // ── the last roof, and down to the finish: roll! ──
    C.checkpoints.length = 0; house(-7, END - 10, 7, END, TOP, { wall: 'tower', floor: 'dark', trim: 0xe6ebf1, leave: 'n', hold: 's', rail: 'ew' }); checkpoint(-7, END - 3.6, 7, END - 1, TOP, 0); const lastRoof = C.checkpoints.pop();
    sheet(g => { g.clearRect(0, 0, 512, 512); g.strokeStyle = '#f7f4ee'; g.lineWidth = 26; g.beginPath(); g.arc(256, 256, 230, 0, 7); g.stroke(); fill(g, '#f7f4ee', 150, 130, 44, 252); fill(g, '#f7f4ee', 318, 130, 44, 252); fill(g, '#f7f4ee', 190, 234, 130, 44); }, 7, 7, 512, 512, [[-3.4, TOP + .012, END - 2.4], [3.4, TOP + .012, END - 2.4], [3.4, TOP + .012, END - 9.2], [-3.4, TOP + .012, END - 9.2]], { alpha: true });
    house(-8, -172, 8, -146.5, 10, { wall: 'brick', floor: 'white', hold: 's', rail: 'ew' }); C.finish = { x0: -8, x1: 8, z: -154.6, y: 10 };
    for (let i = 0; i < 16; i++) for (let k = 0; k < 2; k++) quad(K.lit, [i - 8, 10.012, -154.6 + k * .7 + .7], [i - 7, 10.012, -154.6 + k * .7 + .7], [i - 7, 10.012, -154.6 + k * .7], [i - 8, 10.012, -154.6 + k * .7], (i + k) % 2 ? 0xf7f4ee : 0x23293a);
    for (const x of [-7.4, 7.4]) { solid(x - .25, 10, -156.4, x + .25, 16, -155.9, { noVault: true }); mid(x, 10, -156.15, .44, 6, .44, P.iron); mid(x, 10, -156.15, .9, .14, .9, 0x2c3447); for (let i = 0; i < 6; i++) K.ball(x + [.3, -.32, .1, -.2, .35, -.1][i], 11 + i * .82, -155.8 + (i % 2 ? .18 : -.1), .44 + (i % 3) * .06, [P.yellow, 0xf7f4ee, 0x3f8f8b][i % 3], 1.12, 1); }
    box(-7.6, 14.6, -156.35, 7.6, 16.4, -155.95, 0x23293a, { skip: '' }); word('FINISH', 15.2, 1.8, [[-7.6, 14.6, -155.93], [7.6, 14.6, -155.93], [7.6, 16.4, -155.93], [-7.6, 16.4, -155.93]], '#ffc21f', '#23293a');
    solid(-8, 10, -172, 8, 11.25, -171.8, { noVault: true }); for (let x = -8; x <= 8; x += 2) mid(x, 10, -171.9, .08, 1.2, .08, P.iron); for (const [y, r] of [[11.22, .05], [10.7, .03]]) rod([-8, y, -171.9], [8, y, -171.9], r, P.iron, { sides: 4 });
    for (const [x, color] of [[-3, 0x3f8f8b], [3, 0x7a5a8f]]) thing('parasol', x, 10, -168.7, x, [.3, 2.4, .3], color); for (const x of [-.8, .8]) thing('chair', x, 10, -170, Math.PI, null, 0x3f8f8b);
    { const r = K.seeded(404); for (const s of [-1, 1]) { const rope = s * 5.6; solid(rope - .06, 10, -169, rope + .06, 11, -157.4, { noVault: true }); for (let z = -157.4; z > -169.1; z -= 2.9) mid(rope, 10, z, .08, 1, .08, P.iron); rod([rope, 10.97, -169], [rope, 10.97, -157.4], .035, P.white, { sides: 4 }); for (let i = 0; i < 15; i++) T.fan(rope + s * (.55 + r() * 1.5), 10, -157.6 - (i + r() * .6) * .76, -s * 1.5708 + (r() - .5) * .5); } }
    for (const [a, b, n, sag] of [[-7.4, -7.7, 14, 1], [7.4, 7.7, 14, 1], [-7.4, 7.7, 20, 1.2], [7.4, -7.7, 20, 1.2]]) T.things.lamps([a, 15.8, -156.3], [b, 13.4, -171.6], n, sag); for (const x of [-7.7, 7.7]) rod([x, 10, -171.6], [x, 13.5, -171.6], .06, P.iron, { sides: 4 });
    B.board(9.6, 11.4, -174.6, 21, 17, -174, { faces: [['s', 1, 'eraser']], legs: 2 });                     // (across the road from the crowd: the other game of the house)
    yield .2;
    // the street: a crossing under every stage, wide enough for two railway lines
    const first = END + C.WALLS.long, crossings = [[-184, -172], [first - 43, first - 24]]; for (let k = 1; k <= LONGEST; k++) crossings.push([first + 42 * k - 31, first + 42 * k - 12]); crossings.push([first + 42 * LONGEST + 42, first + 42 * LONGEST + 57]); T.town(crossings, { x0: -9, x1: 9, z0: END - 46, z1: first + 42 * LONGEST + 25, top: 22 }); yield .7;
    K.done(); T.moving(); const fixed = still.slice(); yield .9;

    // ── the course ──
    let old = null; const drop = g => { const kept = new Set(thingsOnCard(G)); g.removeFromParent(); const now = thingsOnCard(G); for (const x of thingsOnCard(g)) if (kept.has(x) && !now.has(x)) x.dispose?.(); };
    C.build = plan => {
      const name = [plan.seed, plan.hot, ...plan.row.map(s => s.id)].join(' '); if (C.course?.name === name && old?.parent) return; if (old) drop(old); const g = old = new THREE.Group(); g.name = 'course'; G.add(g); for (const list of ['bars', 'zips', 'boards', 'movers', 'faces', 'checkpoints']) C[list].length = 0;
      const k2 = PVP_PARKOUR_KIT(g, true), t2 = PVP_PARKOUR_TOWN(k2, g), list = [], b2 = PVP_PARKOUR_THINGS(k2, t2, g, list), { way, starts } = C.lay(plan, b2, k2, END); start(k2, t2, b2, starts[0], plan.tops[0]); C.checkpoints.push(lastRoof); k2.done(); t2.moving(); g.updateMatrixWorld(true);
      C.start = { x: 0, y: plan.tops[0], z: starts[0] + 17, yaw: 0 }; C.course = { ...plan, name, starts, way, from: starts[0] + 17, to: C.finish.z, update: t2.update }; still.length = 0; still.push(...fixed, ...list); if (activeMapName === ID) { wallColliders.length = 0; wallColliders.push(...still); } for (const m of C.movers) m.at(0);
    };
    // START: a court with lanes, the gate, and people who came to watch
    function start(K, T, B, z, y) {
      const { mid, rod, box, fill } = K, P = K.PAINT; K.sheet((g, w, h) => { const k = w / 13.2; fill(g, '#56a5a0', 0, 0, w, h); const r = K.seeded(5); for (let i = 0; i < 2600; i++) fill(g, r() < .5 ? 'rgba(10,30,40,.10)' : 'rgba(220,255,250,.10)', r() * w, r() * h, 2 + r() * 3, 2); for (let i = 0; i <= 6; i++) fill(g, 'rgba(247,244,238,.92)', (.6 + i * 2) * k - 2, 0, 5, h); fill(g, 'rgba(247,244,238,.95)', 0, 10.4 * k, w, .5 * k); g.fillStyle = 'rgba(247,244,238,.92)'; g.textAlign = 'center'; g.font = `900 ${1.5 * k}px "Arial Black", Arial, sans-serif`; for (let i = 0; i < 6; i++) g.fillText(String(i + 1), (1.6 + i * 2) * k, 9.9 * k); }, 13.2, 28.2, 1024, 2188, [[-6.6, y + .002, z + 21.1], [6.6, y + .002, z + 21.1], [6.6, y + .002, z - 7.1], [-6.6, y + .002, z - 7.1]]);
      for (const x of [-5.95, 5.95]) { B.solid(x - .2, y, z + 9.4, x + .2, y + 5, z + 9.8, { noVault: true }); mid(x, y, z + 9.6, .36, 5, .36, P.iron); mid(x, y, z + 9.6, .8, .12, .8, 0x2c3447); }
      box(-6.2, y + 3.7, z + 9.42, 6.2, y + 5.3, z + 9.78, 0x23293a, { skip: '' }); B.word('START', 12.4, 1.6, [[-6.2, y + 3.7, z + 9.8], [6.2, y + 3.7, z + 9.8], [6.2, y + 5.3, z + 9.8], [-6.2, y + 5.3, z + 9.8]]); for (const s of [-1, 1]) T.things.lamps([s * 5.9, y + 4.6, z + 9.8], [s * 4.6, y + 2.6, z + 20], 12, .7);
      B.thing('stairs', -4.7, y, z + 19.2, Math.PI, [3, 2.6, 2.6]); B.thing('ac', 5.2, y, z + 19.6, Math.PI, [1.7, 1.2, 1.1]);
      for (const s of [-1, 1]) { for (const f of [11.4, 13, 14.6]) T.fan(s * 5.75, y, z + f, -s * 1.3); B.solid(s * 5.1 - .06, y, z + 10.6, s * 5.1 + .06, y + 1, z + 15.4, { noVault: true }); for (const f of [10.6, 13, 15.4]) mid(s * 5.1, y, z + f, .07, 1, .07, P.iron); rod([s * 5.1, y + .97, z + 10.6], [s * 5.1, y + .97, z + 15.4], .035, P.white, { sides: 4 }); }
    }

    // The sun goes with you: its shadows are sharp round you, wherever on the course you are. (Put back when the match is cleaned up: C.sunDown)
    const way = new THREE.Vector3(Math.cos(WEST_SUN[1]) * Math.sin(WEST_SUN[0]), Math.sin(WEST_SUN[1]), -Math.cos(WEST_SUN[1]) * Math.cos(WEST_SUN[0])), REACH = 46, side = new THREE.Vector3().crossVectors(way, new THREE.Vector3(0, 1, 0)).normalize(), rise = new THREE.Vector3().crossVectors(side, way), mark = new THREE.Vector3();
    G.userData.relight = () => { mapAmbient.intensity = .27; mapSkyFill.intensity = 1; mapSkyFill.color.setHex(0xa8c0ff); mapSkyFill.groundColor.setHex(0xe0a68a); sun.intensity = 4; sun.color.setHex(0xffcf9e); };
    function light() {
      const c = sun.shadow.camera, grain = REACH * 2 / sun.shadow.mapSize.x; mark.copy(camera.position); const u = Math.round(mark.dot(side) / grain) * grain, v = Math.round(mark.dot(rise) / grain) * grain, w = mark.dot(way); mark.set(0, 0, 0).addScaledVector(side, u).addScaledVector(rise, v).addScaledVector(way, w);      // (whole grains, or the edges of the shadows crawl)
      sun.target.position.copy(mark); sun.target.updateMatrixWorld(); sun.position.copy(mark).addScaledVector(way, 110); if (c.right !== REACH) { c.left = c.bottom = -REACH; c.right = c.top = REACH; c.near = .5; c.far = 230; c.updateProjectionMatrix(); sun.shadow.normalBias = .06; }
    }
    C.sunDown = () => { sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); sun.shadow.normalBias = .02; };
    MAP_MECH[ID] = { reset() {}, update(dt) { light(); T.update(dt); C.course?.update(dt); } };
  });
})();
