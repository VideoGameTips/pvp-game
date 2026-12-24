(() => {
  'use strict';
  const { seeded, texture, lit, pick, paint, kit } = DECOR;                     // (decor-kit.js)

  // ───────────────────────────────────────────────── FORGE ─────────────────────────────────────────────────
  // A foundry: brick walls, iron decks, a furnace under the middle platform with the chimney tower above it, grated channels of
  // molten metal in the floor, gears on the walls, ladles on cranes overhead, and smokestacks beyond the walls.
  function dressForge() {
    const G = MAP_GROUPS.forge, info = G && G.userData.forge;
    if (!info || G.userData.decorated) return;
    G.userData.decorated = true;

    const M = {
      brick: lit(paint.brick, 11), floor: lit(paint.flagstone, 23), steel: lit(paint.tread, 37),
      iron: lit(paint.iron, 41), ingot: lit(paint.ingot, 53), crate: lit(paint.crate, 67),
      molten: new THREE.MeshBasicMaterial({ map: texture(128, paint.molten, 71) }),
      mouth: new THREE.MeshBasicMaterial({ map: texture(128, paint.mouth, 83) }),
    };

    // 1. new surfaces on the blockout, told apart by size and place (by then the game has turned the boxes into plain
    // geometry, so the sizes are measured rather than read off it)
    const size = new THREE.Vector3(), near = (a, b) => Math.abs(a - b) < .01;
    for (const m of G.children) {
      if (!m.isMesh) continue;
      let skin = M.steel;                                          // ramps
      if (m.geometry.type !== 'ExtrudeGeometry') {
        m.geometry.computeBoundingBox(); m.geometry.boundingBox.getSize(size);
        const h = size.y, middle = Math.abs(m.position.x) <= 2 && Math.abs(m.position.z) <= 2;
        if (h < .01) skin = M.floor;
        else if (near(h, .5)) skin = M.steel;                      // decks
        else if (middle) skin = near(h, 3.5) ? M.iron : M.brick;   // the furnace under the platform; the chimney tower above it
        else if (near(h, 6)) skin = M.brick;                       // the outer wall
        else if (near(h, 3.5)) skin = M.iron;                      // pillars
        else if (near(h, 1.5)) skin = M.ingot;                     // stacked ingots
        else if (near(h, 2)) skin = M.crate;
      }
      m.material = skin;
    }

    const { box, lamp, sheet, done } = kit(G);

    // 2. the outer wall: iron coping, stone plinth, copper pipes, ribs and lamps
    const edge = info.outline;
    edge.forEach(([x, z], i) => {
      const [u, v] = edge[(i + 1) % edge.length], alongX = z === v, len = Math.abs(u - x) + Math.abs(v - z), mx = (x + u) / 2, mz = (z + v) / 2;
      const nx = alongX ? 0 : -Math.sign(mx), nz = alongX ? -Math.sign(mz) : 0;          // into the map
      const strip = (off, y, long, h, thick, color) => box(mx + nx * off, y, mz + nz * off, alongX ? long : thick, h, alongX ? thick : long, color);
      strip(0, 6.12, len + .66, .24, .7, 0x35302d);                                      // coping
      strip(0, .22, len + .56, .44, .56, 0x4d4039);                                      // plinth
      strip(.37, 5.2, Math.max(.4, len - .5), .2, .2, 0xb4683a);                         // pipe
      for (let s = -len / 2 + .5; s <= len / 2 - .4; s += 2) box(mx + (alongX ? s : nx * .37), 5.2, mz + (alongX ? nz * .37 : s), alongX ? .16 : .28, .28, alongX ? .28 : .16, 0x6f3d22);
      if (len >= 3 && len < 6) {                                                         // a caged lamp in the middle of a short wall
        strip(.30, 3.35, .56, .72, .1, 0x2b2522);
        lamp(mx + nx * .37, 3.35, mz + nz * .37, alongX ? .32 : .06, .46, alongX ? .06 : .32, 0xffb347);
        for (const dy of [-.14, .14]) strip(.42, 3.35 + dy, .44, .04, .03, 0x2b2522);
      }
      if (len >= 4) for (const s of [-1, 1]) box(mx + (alongX ? s * (len / 2 - .7) : nx * .29), 3, mz + (alongX ? nz * .29 : s * (len / 2 - .7)), alongX ? .34 : .1, 6, alongX ? .1 : .34, 0x3a332f);
    });

    // 3. gears turning on the four long walls
    const gearIron = new THREE.MeshPhongMaterial({ color: 0x8a6a45, flatShading: true, shininess: 30, specular: 0x403020 });
    const gearDark = new THREE.MeshPhongMaterial({ color: 0x4a403a, flatShading: true, shininess: 20 });
    const gear = (x, y, z, R, yaw, speed) => {                    // built facing +x, then turned to face into the map
      const mount = new THREE.Group(), wheel = new THREE.Group(); mount.position.set(x, y, z); mount.rotation.y = yaw; mount.add(wheel);
      const part = (geo, mat, a = 0, r = 0, dx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(dx, Math.cos(a) * r, Math.sin(a) * r); m.rotation.x = a; m.receiveShadow = true; wheel.add(m); return m; };
      const ring = part(new THREE.TorusGeometry(R * .84, R * .15, 4, 28).rotateY(Math.PI / 2).scale(.55, 1, 1), gearIron);
      for (let i = 0; i < 14; i++) part(new THREE.BoxGeometry(.13, R * .28, R * .24), gearIron, i / 14 * Math.PI * 2, R * 1.06);
      for (let i = 0; i < 3; i++) part(new THREE.BoxGeometry(.09, R * 1.6, R * .16), gearDark, i / 3 * Math.PI);
      part(new THREE.CylinderGeometry(R * .24, R * .24, .2, 12).rotateZ(Math.PI / 2), gearDark);
      part(new THREE.CylinderGeometry(R * .08, R * .08, .26, 8).rotateZ(Math.PI / 2), gearIron);
      ring.onBeforeRender = () => { wheel.rotation.x = performance.now() * .001 * speed; };
      G.add(mount);
    };
    gear(-15.6, 3.2, 0, 1.55, 0, .35); gear(15.6, 3.2, 0, 1.55, Math.PI, .35);
    gear(0, 3.3, -15.6, 1.35, -Math.PI / 2, -.45); gear(0, 3.3, 15.6, 1.35, Math.PI / 2, -.45);

    // 4. the furnace under the middle platform: a door of fire on each of its four faces
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const face = (off, along, y, long, h, thick, color, shines) => (shines ? lamp : box)(
        nx * (1.5 + off) + (nz ? along : 0), y, nz * (1.5 + off) + (nx ? along : 0), nx ? thick : long, h, nx ? long : thick, color);
      sheet(M.mouth, 1.5, 1.5, nx * 1.52, 1.15, nz * 1.52, 0, Math.atan2(nx, nz));
      for (const s of [-1, 1]) { face(.06, s * .88, 1.1, .26, 1.8, .12, 0x2d2724); face(.06, s * .62, 2.02, .34, .26, .12, 0x2d2724); }
      face(.06, 0, 2.18, 1.2, .24, .12, 0x2d2724);
      for (const s of [-.45, -.15, .15, .45]) face(.075, s, 1.15, .07, 1.5, .05, 0x1d1916);
      face(.09, 0, .34, 1.5, .1, .1, 0xff8a1e, true);
    }

    // 5. molten channels under grates: flat on the floor, safe to walk over
    const channel = (x, z, w, d) => {
      sheet(M.molten, w, d, x, .012, z, -Math.PI / 2, 0, 1.2);
      const alongX = w > d, long = alongX ? w : d, wide = alongX ? d : w;
      for (let s = -long / 2 + .18; s < long / 2; s += .36) box(x + (alongX ? s : 0), .026, z + (alongX ? 0 : s), alongX ? .11 : wide, .022, alongX ? wide : .11, 0x2a2523);
      for (const e of [-1, 1]) box(x + (alongX ? 0 : e * wide / 2), .026, z + (alongX ? e * wide / 2 : 0), alongX ? long : .1, .028, alongX ? .1 : long, 0x2a2523);
    };
    for (const s of [-1, 1]) {
      channel(0, s * 2.55, 5.7, .6); channel(s * 2.55, 0, .6, 4.5);          // round the furnace
      channel(s * 9.15, 0, 12.6, .5);                                        // out to the east and west gears
      channel(0, s * 7.6, .5, 9.5);                                          // toward both ends, stopping short of the spawns
    }

    // 6. the chimney tower: iron bands, glowing slits, molten metal in its window and a crown
    for (const y of [4.14, 5.9, 10.12, 11.86]) for (const s of [-1, 1]) { box(0, y, s * 2.03, 4.14, .24, .07, 0x2f2926); box(s * 2.03, y, 0, .07, .24, 4.14, 0x2f2926); }
    for (const s of [-1, 1]) {
      for (const z of [-1, 1]) lamp(s * 2.03, 7.9, z, .05, 1.7, .16, 0xff7a1a);
      lamp(s * .97, 6.2, 0, .05, .22, 3.4, 0xffa030);
      box(0, 12.2, s * 1.9, 4.2, .4, .4, 0x2f2926); box(s * 1.9, 12.2, 0, .4, .4, 3.4, 0x2f2926);
    }
    sheet(M.molten, 1.9, 3.9, 0, 6.02, 0, -Math.PI / 2, 0, 1.6);
    box(0, 12.9, 0, 1.7, 1.4, 1.7, 0x3a302b); lamp(0, 13.62, 0, 1.3, .08, 1.3, 0xff6a14);

    // 7. two cranes overhead, each with a ladle of metal on its chains
    for (const s of [-1, 1]) {
      const z = s * 8.5;
      for (const x of [-12, 12]) { box(x, 8.7, z, .4, 4.9, .4, 0x3a332f); box(x, 6.4, z, .7, .3, .7, 0x2b2522); }
      box(0, 11.25, z, 24.6, .42, .5, 0xa8812c);
      for (let x = -11; x <= 11; x += 2) box(x, 11.25, z, .16, .46, .54, 0x2b2522);
      box(s * 2.5, 10.9, z, .9, .36, .8, 0x4a403a);
      for (const dx of [-.6, .6]) for (let k = 0; k < 5; k++) box(s * 2.5 + dx, 10.62 - k * .26, z, k % 2 ? .06 : .16, .3, k % 2 ? .16 : .06, 0x5a524c);
      const lx = s * 2.5;
      box(lx, 8.95, z, 1.5, .16, 1.5, 0x2b2522);
      for (const e of [-1, 1]) { box(lx + e * .75, 9.35, z, .16, .9, 1.66, 0x4a403a); box(lx, 9.35, z + e * .75, 1.34, .9, .16, 0x4a403a); box(lx + e * .84, 9.6, z, .1, .24, .34, 0x2b2522); }
      lamp(lx, 9.68, z, 1.34, .08, 1.34, 0xffa028);
    }

    // 8. beyond the walls: smokestacks and the dark sheds of the rest of the works
    for (const [x, z, h, w] of [[-21, -17, 21, 2.8], [22, -20, 17, 2.4], [-23, 18, 16, 2.2], [-9, 27, 22, 3], [-27, 1, 13, 2], [28, 5, 19, 2.6]]) {
      box(x, h / 2 - 5, z, w, h + 10, w, 0x6e3a2a);
      for (let y = h - 1.2; y > 5; y -= 4.5) box(x, y, z, w + .14, .45, w + .14, 0x3a2c27);
      box(x, h + .25, z, w + .5, .5, w + .5, 0x2b2220); lamp(x, h + .56, z, w * .7, .12, w * .7, 0xff6a14);
    }
    const r = seeded(97);
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + r() * .12, far = 33 + r() * 11, x = Math.cos(a) * far, z = Math.sin(a) * far, w = 5 + r() * 6, h = 7 + r() * 9;
      box(x, h / 2 - 5, z, w, h + 10, w, pick(r, [0x3a2a2c, 0x46302e, 0x302428]));
      box(x, h + .2, z, w + .4, .4, w + .4, 0x241c1e);
      if (r() < .7) { const k = Math.abs(x) > Math.abs(z); lamp(x - (k ? Math.sign(x) * (w / 2 + .05) : 0), h - 1.6, z - (k ? 0 : Math.sign(z) * (w / 2 + .05)), k ? .06 : w * .5, .5, k ? w * .5 : .06, 0xff9a3c); }
    }

    done();

    // 9. the air: a smoky orange sky, embers, the hammer ringing somewhere, and furnace light
    G._skyColor = 0x9a5638;
    G._duelLook = { floor: '#776b61', fine: '#5f554e', bold: '#38322e', low: '#a97a42', tall: '#8f4d38', accent: '#ff9a3c', wall: '#5a3428' };
    G.userData.relight = () => {                                  // warm, and still bright enough to pick people out
      mapAmbient.intensity = .55; mapSkyFill.intensity = .62; mapSkyFill.color.setHex(0xffd9bc); mapSkyFill.groundColor.setHex(0x8a6250);
      sun.color.setHex(0xffd0a4); sun.intensity = 1.35;
    };
    _ap('forge', { fog: [45, 135], zen: 0x2c2234, gusty: 0.05, fx: ['embers', 'sparks'], snd: { rumble: 0.2, hiss: 0.04, hissF: 4000, hum: [60, 0.035], ev: [['hammer', 5, 12, 0.35], ['crackle', 3, 8, 0.3]] } });
  }
  dressMapWith('forge', dressForge);
})();
