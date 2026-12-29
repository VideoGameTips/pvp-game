// ── 🦋 The balisong (the Butterfly Knife, a skin of the Knife) ──────────────────────────────────────
// Two handles, each on a pin of its own at the foot of the blade, each a channel for the blade to lie in: one goes over its back (the safe one, which the hand holds), one over its edge (the one that bites). They swing on
// their pins and nowhere else, until they meet the blade or each other. And a hand whose fingers let go of it and catch it again. It is held across the picture, the point to the left. What hand and knife do is written
// down second by second (BALISONG_MOVES), after the way the balisong moves in RIVALS: no cut without a flourish. The hand goes right through the picture and out of it, and comes back with the knife going round like a
// propeller, handles apart; from there on the arm stands still, and it is the wrist alone that turns it, this way and that; it goes up into the air, is caught, and is where it was. The next cut may come at any moment, out of the middle of it.
//   draw            it comes up from below, going round          look   (T) round the first finger, over the thumb, held up for you, a twirl, held up the other way round, and a Zen rollover
//   cutA, cutB      a click: to the left, and the next one back to the right         thrust   the stab (startBackstab, game/strikes.js); pierce   and the one that has found a back: the blade goes in to the handles (in), is turned, and drawn out
//   homeA, homeB    what comes after them        triumph   what comes when somebody is out          back     after a stab that took nobody out
//
// A move is a list of places for each of these, gone through without a stop:   hx hy hz where the hand is, ha hb hc how it is turned (nodding, to the side, and hc: the wrist twists)   kx ky where the knife is in the hand,
// kr how far it has gone round (over the first finger)   A how far the blade is shut into the safe handle, B the other handle over the blade (0 open, PI shut)
// open: [from, to] fingers and thumb let go.   snaps: [when, how hard] steel meets steel      air: [when] it goes through the air
const BALISONG_MOVES = (() => {
  const O = Math.PI, T = O * 2;
  return {
    draw: { secs: .92, snaps: [[.66, 1]], air: [.14, .34, .52], open: [[.06, .60]],
      hx: [[0, -.02], [.20, .010], [.46, -.040], [.92, 0]], hy: [[0, -.32], [.16, -.09], [.32, .035], [.52, -.020], [.70, .020], [.92, 0]], hz: [[0, .03], [.30, 0], [.92, 0]], ha: [[0, -.70], [.26, .34], [.48, -.18], [.70, .08], [.92, 0]], hb: [[0, -.30], [.28, .26], [.60, .10], [.92, 0]], hc: [[0, .90], [.24, -.55], [.46, .45], [.70, -.12], [.92, 0]],
      kr: [[0, 0], [.06, 0], [.64, -2 * T], [.92, -2 * T]], A: [[0, O], [.09, O], [.24, 1.2], [.36, 2.2], [.50, .9], [.66, 0], [.92, 0]], B: [[0, O], [.05, O], [.18, 1.2], [.30, .4], [.44, 2.0], [.66, 0], [.92, 0]] },

    cutA: { secs: .23, snaps: [], air: [.04],
      hx: [[0, .05], [.045, .10], [.12, -.09], [.23, -.44]], hy: [[0, .04], [.045, .085], [.12, .030], [.23, -.12]], hz: [[0, 0], [.12, -.11], [.23, -.02]], ha: [[0, .15], [.045, .34], [.12, .02], [.23, -.36]], hb: [[0, -.45], [.045, -.95], [.12, .10], [.23, 1.05]], hc: [[0, .20], [.045, .55], [.12, -.20], [.23, -.75]] },
    cutB: { secs: .23, snaps: [], air: [.04],
      hx: [[0, -.06], [.045, -.19], [.12, .00], [.23, .36]], hy: [[0, .02], [.045, .045], [.12, .055], [.23, -.06]], hz: [[0, 0], [.12, -.12], [.23, 0]], ha: [[0, 0], [.045, .10], [.12, .12], [.23, -.12]], hb: [[0, .35], [.045, .95], [.12, -.45], [.23, -1.75]], hc: [[0, -.20], [.045, -.95], [.12, -.35], [.23, .45]] },
    thrust: { secs: .42, snaps: [], air: [.05],
      hx: [[0, .03], [.045, .090], [.105, .016], [.21, .012], [.42, .010]], hy: [[0, 0], [.045, .025], [.105, .060], [.21, .060], [.42, .015]], hz: [[0, .04], [.045, .085], [.105, -.200], [.21, -.205], [.42, -.040]], ha: [[0, 0], [.045, -.10], [.105, .08], [.21, .08], [.42, .04]], hb: [[0, -.20], [.045, -.42], [.105, -.50], [.21, -.50], [.42, -.10]], hc: [[0, 0], [.05, .60], [.105, .95], [.21, .95], [.42, .20]] },
    pierce: { secs: .68, snaps: [], air: [.05, .40], in: [[0, 0], [.078, 0], [.108, 1], [.355, 1], [.435, 0], [.68, 0]],
      hx: [[0, .03], [.045, .090], [.078, .020], [.108, -.034], [.355, -.034], [.435, .022], [.52, .050], [.68, .045]], hy: [[0, 0], [.045, .025], [.078, .046], [.108, .070], [.22, .062], [.355, .070], [.435, .050], [.68, .030]], hz: [[0, .04], [.045, .085], [.078, -.190], [.108, -.252], [.20, -.262], [.355, -.252], [.435, -.150], [.52, -.050], [.68, -.020]],
      ha: [[0, 0], [.045, -.10], [.105, .08], [.355, .10], [.50, .02], [.68, 0]], hb: [[0, -.20], [.045, -.42], [.105, -.50], [.355, -.48], [.50, 0], [.68, .06]], hc: [[0, 0], [.05, .60], [.105, .95], [.22, 1.85], [.355, .90], [.50, .10], [.68, 0]] },

    // from the left, out of the picture: up from below, two times round with the handles apart, into the air, caught, once more round
    homeA: { secs: 1.28, snaps: [[.80, 1], [1.14, .8]], air: [.10, .26, .42, .56, .92], open: [[.04, .72], [.84, 1.07]],
      hx: [[0, -.44], [.12, -.17], [.28, -.015], [.50, .000], [.78, -.035], [1.04, .010], [1.28, 0]], hy: [[0, -.12], [.09, -.27], [.26, .000], [.42, -.040], [.50, .036], [.66, .005], [.80, -.030], [.94, .034], [1.28, 0]], hz: [[0, -.02], [.12, .02], [.30, 0], [1.28, 0]],
      ha: [[0, -.36], [.12, -.55], [.30, .28], [.45, -.14], [.52, .32], [.80, -.16], [.98, .12], [1.28, 0]], hb: [[0, 1.05], [.12, .55], [.30, .10], [.55, .18], [.80, .06], [1.04, -.26], [1.28, 0]], hc: [[0, -.75], [.14, .60], [.32, -.42], [.55, .12], [.82, -.28], [1.02, .32], [1.28, 0]],
      kr: [[0, 0], [.04, 0], [.50, -1.9 * T], [.80, -3 * T], [.84, -3 * T], [1.14, -4 * T], [1.28, -4 * T]], ky: [[0, 0], [.50, 0], [.65, .165], [.80, 0], [1.28, 0]],
      A: [[0, 0], [.04, 0], [.16, 1.9], [.30, .7], [.42, 2.1], [.56, 1.1], [.68, 1.6], [.80, 0], [.84, 0], [.94, 2.2], [1.06, .4], [1.14, 0], [1.28, 0]], B: [[0, 0], [.04, 0], [.18, 1.2], [.28, 2.4], [.44, .9], [.58, 2.1], [.70, .9], [.80, 0], [.88, .3], [1.0, 2.4], [1.14, 0], [1.28, 0]] },
    // from the right: round the first finger, shut and open again, round once more
    homeB: { secs: 1.14, snaps: [[.36, .7], [.53, .5], [.72, .8], [1.00, 1]], air: [.08, .22, .46, .82], open: [[.03, .32], [.38, .68], [.74, .94]],
      hx: [[0, .36], [.12, .17], [.28, .000], [.58, -.045], [.88, .008], [1.14, 0]], hy: [[0, -.06], [.10, -.20], [.27, .030], [.46, -.028], [.68, .042], [.90, -.010], [1.14, 0]], hz: [[0, 0], [1.14, 0]],
      ha: [[0, -.12], [.28, .24], [.52, -.20], [.76, .18], [1.14, 0]], hb: [[0, -1.75], [.14, -.90], [.30, .16], [.60, .32], [.88, -.12], [1.14, 0]], hc: [[0, .45], [.15, -.70], [.32, .55], [.55, -.60], [.80, .28], [1.14, 0]],
      kr: [[0, 0], [.03, 0], [.35, -T], [.39, -T], [.71, -2 * T], [.74, -2 * T], [1.00, -3 * T], [1.14, -3 * T]], A: [[0, 0], [.04, 0], [.15, 1.6], [.35, 0], [.39, 0], [.53, O], [.62, 1.4], [.72, 0], [.80, 1.8], [1.00, 0], [1.14, 0]], B: [[0, 0], [.04, 0], [.14, 1.5], [.24, 2.2], [.36, 0], [.44, .7], [.57, 2.6], [.72, 0], [.84, 2.2], [1.00, 0], [1.14, 0]] },
    // held for a blink with the blade across, as it was drawn out, and then all of it, the arm as well
    triumph: { secs: 1.60, snaps: [[1.24, 1], [1.47, .8]], air: [.36, .52, .68, .82, .98, 1.32], open: [[.32, 1.17], [1.27, 1.41]],
      hx: [[0, .045], [.12, .045], [.32, .050], [.52, -.085], [.74, -.115], [.96, -.015], [1.22, -.010], [1.60, 0]], hy: [[0, .030], [.12, .030], [.32, .036], [.50, .100], [.70, -.010], [.85, -.050], [.93, .034], [1.24, -.026], [1.38, .024], [1.60, 0]], hz: [[0, -.02], [.14, -.02], [1.60, 0]],
      ha: [[0, 0], [.14, 0], [.34, .10], [.56, -.24], [.80, .06], [.93, .36], [1.24, -.14], [1.40, .08], [1.60, 0]], hb: [[0, .06], [.14, .06], [.34, .10], [.60, .38], [.90, .10], [1.22, -.10], [1.60, 0]], hc: [[0, 0], [.14, 0], [.34, 0], [.55, .90], [.78, -.80], [1.00, .10], [1.24, -.20], [1.60, 0]],
      kr: [[0, 0], [.32, 0], [.90, -2.5 * T], [1.24, -4 * T], [1.27, -4 * T], [1.47, -5 * T], [1.60, -5 * T]], ky: [[0, 0], [.90, 0], [1.07, .210], [1.24, 0], [1.60, 0]],
      A: [[0, 0], [.32, 0], [.44, 2.0], [.58, .8], [.72, 2.1], [.88, 1.0], [1.06, 1.7], [1.24, 0], [1.27, 0], [1.36, 1.4], [1.47, 0], [1.60, 0]], B: [[0, 0], [.34, 0], [.48, 1.0], [.62, 2.3], [.76, .9], [.92, 2.1], [1.08, .9], [1.24, 0], [1.28, 0], [1.38, 1.8], [1.47, 0], [1.60, 0]] },
    back: { secs: .98, snaps: [[.52, .7], [.84, 1]], air: [.12, .30, .62], open: [[.06, .48], [.55, .78]],
      hx: [[0, .010], [.16, .030], [.42, -.030], [.98, 0]], hy: [[0, .015], [.16, -.050], [.40, .040], [.66, -.016], [.98, 0]], hz: [[0, -.04], [.16, -.02], [.98, 0]], ha: [[0, .04], [.18, -.20], [.42, .22], [.70, -.08], [.98, 0]], hb: [[0, -.10], [.20, .10], [.50, .22], [.98, 0]], hc: [[0, .20], [.20, -.55], [.44, .45], [.70, -.20], [.98, 0]],
      kr: [[0, 0], [.06, 0], [.51, -1.0 * T], [.55, -1.0 * T], [.84, -2 * T], [.98, -2 * T]], A: [[0, 0], [.06, 0], [.18, 1.7], [.34, 1.4], [.52, 0], [.55, 0], [.66, 2.0], [.84, 0], [.98, 0]], B: [[0, 0], [.06, 0], [.18, 1.4], [.32, 1.9], [.52, 0], [.57, .2], [.70, 2.2], [.84, 0], [.98, 0]] },

    // Held up to you twice: the point up (1.3 to 2.0), and the other way round, the handles up and the blade hanging down before the arm (2.6 to 3.4)
    look: { secs: 4.9, snaps: [[.70, .6], [1.22, 1], [2.64, .7], [4.30, 1]], air: [.32, .50, .86, 1.04, 2.14, 2.38, 3.52, 3.70, 3.88, 4.06], open: [[.28, .64], [.79, 1.14], [2.08, 2.52], [3.48, 4.20]],
      hx: [[0, 0], [.25, -.045], [.55, -.050], [.80, -.120], [1.02, -.150], [1.30, -.030], [2.05, -.022], [2.30, .010], [2.64, -.010], [3.45, -.004], [3.70, .025], [4.00, -.100], [4.34, -.010], [4.90, 0]], hy: [[0, 0], [.25, .060], [.55, .045], [.80, .000], [1.02, -.045], [1.30, .000], [2.05, .012], [2.30, -.030], [2.64, .040], [3.45, .052], [3.72, .062], [4.00, -.035], [4.34, .022], [4.90, 0]],
      hz: [[0, 0], [1.10, 0], [1.32, .020], [2.05, .034], [2.30, 0], [2.64, .010], [3.45, .022], [3.70, 0], [4.90, 0]],
      ha: [[0, 0], [.25, .20], [.55, -.12], [.80, .16], [1.02, -.22], [1.32, 1.10], [2.05, 1.24], [2.30, .40], [2.64, 1.06], [3.45, 1.20], [3.72, .30], [4.00, -.18], [4.34, .14], [4.90, 0]], hb: [[0, 0], [.25, .12], [.80, .30], [1.02, .42], [1.32, .26], [2.05, .04], [2.30, .30], [2.64, .30], [3.45, .08], [3.80, .20], [4.34, -.06], [4.90, 0]], hc: [[0, 0], [.25, -.10], [.55, .20], [.80, .95], [1.02, -.55], [1.32, .05], [2.05, .12], [2.30, -.55], [2.64, .08], [3.45, -.03], [3.72, -.75], [4.00, .75], [4.34, -.12], [4.90, 0]],
      kx: [[0, 0], [.28, -.030], [.66, -.030], [.74, 0], [.78, 0], [.84, -.030], [1.16, -.030], [1.26, 0], [2.06, 0], [2.14, -.030], [2.64, -.036], [3.46, -.036], [3.56, -.030], [4.22, -.030], [4.34, 0], [4.90, 0]],
      kr: [[0, 0], [.26, 0], [.70, -T], [.78, -T], [1.22, -2 * T], [2.06, -2 * T], [2.64, -3.5 * T], [3.46, -3.5 * T], [4.30, -6 * T], [4.90, -6 * T]],
      A: [[0, 0], [.26, 0], [.38, 1.6], [.54, .6], [.70, 0], [.78, 0], [.90, 2.3], [1.06, .9], [1.22, 0], [2.06, 0], [2.20, 1.8], [2.38, 2.6], [2.64, .07], [3.00, .13], [3.46, .06], [3.58, 2.2], [3.76, .9], [3.92, 2.6], [4.12, .8], [4.30, 0], [4.90, 0]], B: [[0, 0], [.26, 0], [.42, 1.2], [.58, 2.2], [.70, 0], [.78, 0], [.94, 1.0], [1.08, 2.4], [1.22, 0], [2.06, 0], [2.24, .9], [2.42, 2.2], [2.64, .08], [3.00, .16], [3.46, .06], [3.62, 1.0], [3.80, 2.5], [3.96, 1.0], [4.14, 2.1], [4.30, 0], [4.90, 0]] },
  };
})();
// Through all the places of a list, without a corner and never past one of them (a cubic with the slopes held back)
function _glide(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (keys[i + 1][0] < t) i++;
  const slope = k => { if (k <= 0 || k >= n - 1) return 0; const h0 = keys[k][0] - keys[k - 1][0], h1 = keys[k + 1][0] - keys[k][0], d0 = (keys[k][1] - keys[k - 1][1]) / h0, d1 = (keys[k + 1][1] - keys[k][1]) / h1; return d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1); };
  const [ta, a] = keys[i], [tb, b] = keys[i + 1], h = tb - ta, u = (t - ta) / h, u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + slope(i) * h * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + slope(i + 1) * h * (u3 - u2);
}

function buildButterflyKnife() {
  const g = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z), smooth = o => { o.userData.noSmooth = true; return o; }, put = (to, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => smooth(gpMesh(to, geo, mat, x, y, z, rx, ry, rz)), side = f => { for (const s of [-1, 1]) f(s); };
  const satin = gpFinish(0xaeb6c0, .34, .92, 'steel'), polish = gpFinish(0xeaf1fa, .10, .96, 'steel'), black = gpFinish(0x15181e, .36, .62, 'steel'), steel = gpFinish(0x8b949f, .28, .86, 'steel'), blue = gpFinish(0x1546e6, .22, .88, 'steel'), dark = gpFinish(0x07080b, .7, .2, 'steel'); blue.emissive.setHex(0x061a66); polish.emissive.setHex(0x10151c);

  // ── the blade: its back, a false edge at the tip, the flat, and the bevel that is ground down to the edge
  const PIN = .0060, blade = new THREE.Group(), blunt = { at: [] }, keen = { at: [] }; {
    const N = 44, row = i => { const u = i / N, z = -.0060 - .1080 * u, top = u < .56 ? .0102 : .0102 - .0132 * ((u - .56) / .44) ** 1.45, low = u < .62 ? -.0100 - .0012 * Math.sin(u / .62 * Math.PI * .5) : -.0112 + .0082 * ((u - .62) / .38) ** 2.2, tall = Math.max(.0001, top - low), t = .00155 * (1 - .8 * Math.max(0, (u - .7) / .3) ** 2), false_ = u > .30 ? Math.min(1, (u - .30) / .06) : 0;
      return { z, p: [[t * (1 - .82 * false_), top], [t, top - Math.min(.0034, tall * .3) * (.12 + .88 * false_)], [t, low + tall * .43], [.00008, low]] }; }, rows = Array.from({ length: N + 1 }, (_, i) => row(i));
    const quad = (list, a, b, c, d) => { for (const p of [a, b, c, a, c, d]) list.at.push(...p); };
    for (let i = 0; i < N; i++) { const a = rows[i], b = rows[i + 1]; for (let k = 0; k < 3; k++) side(s => { const P = (r, j) => [r.p[j][0] * s, r.p[j][1], r.z], q = [P(a, k), P(a, k + 1), P(b, k + 1), P(b, k)]; quad(k === 1 ? blunt : keen, ...(s > 0 ? q : q.reverse())); }); quad(blunt, [-a.p[0][0], a.p[0][1], a.z], [a.p[0][0], a.p[0][1], a.z], [b.p[0][0], b.p[0][1], b.z], [-b.p[0][0], b.p[0][1], b.z]); }
    for (const [list, mat] of [[blunt, satin], [keen, polish]]) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(list.at, 3)); geo.computeVertexNormals(); put(blade, geo, mat); }
  }
  const plate = (to, mat, pts, w, x = 0) => smooth(gpPlate(to, mat, pts, w, x)); plate(blade, satin, [[.0085, -.0080], [.0085, .0080], [.0050, .0104], [-.0080, .0104], [-.0080, -.0102], [.0050, -.0102]], .0026); side(s => plate(blade, dark, [[-.0180, .0046], [-.0620, .0046], [-.0650, .0036], [-.0620, .0028], [-.0180, .0028], [-.0160, .0036]], .00012, s * .00158));

  // ── the handles: black plates outside, blue ones inside, which show at the rims and in the holes; between them room for the blade
  const cut = (to, mat, w, x, rim, holes) => { const line = pts => pts.map(p => new THREE.Vector2(...p)), s = new THREE.Shape(line(rim)); holes.forEach(([z, y, r]) => { const h = new THREE.Path(); h.absarc(z, y, r, 0, Math.PI * 2, true); s.holes.push(h); }); const b = Math.min(.0006, w * .28), geo = new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 14 }); geo.rotateY(-Math.PI / 2); geo.translate(x + w / 2 - b, 0, 0); return put(to, geo, mat); };
  const holes = [.0215, .0385, .0555, .0725, .0895], outer = z => .0056 + .0010 * Math.sin(Math.min(1, z / .096) * Math.PI) + .0024 * Math.max(0, (z - .094) / .024) ** 1.6, rim = (up, more = 0) => { const pts = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * 1.5 - i / 10 * Math.PI; pts.push([Math.cos(a) * (.0062 + more), Math.sin(a) * (.0056 + more)]); } for (let i = 1; i <= 22; i++) { const z = i / 22 * .1165; pts.push([z, outer(z) + more]); } pts.push([.1195 + more, .0060], [.1200 + more, .0010], [.1185 + more, -.0050 - more], [.1100, -.0056 - more]); return up ? pts : pts.map(([z, y]) => [z, -y]).reverse(); };
  function handle(up) {
    const h = new THREE.Group(), s = up ? 1 : -1; side(x => { cut(h, black, .0019, x * .00440, rim(up), holes.map((z, i) => [z, s * .0004, .0034 - i * .00016])); cut(h, blue, .0010, x * .00300, rim(up, .00045), holes.map((z, i) => [z, s * .0004, .0027 - i * .00016])); for (const z of [.1045, .1130]) put(h, new THREE.CylinderGeometry(.0017, .0017, .0007, 14), steel, x * .0055, s * .0008, z, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) put(h, new THREE.BoxGeometry(.0021, .0006, .0011), dark, x * .0044, s * (outer(.030 + i * .0030) + .0002), .030 + i * .0030); });
    put(h, new THREE.BoxGeometry(.0052, .0086, .0150), blue, 0, 0, .1095); put(h, new THREE.CylinderGeometry(.0024, .0024, .0060, 16), steel, 0, s * .0002, .1010, 0, 0, Math.PI / 2); return h;
  }
  const hand = new THREE.Group(), spin = new THREE.Group(), knife = new THREE.Group(), turn = new THREE.Group(), bite = new THREE.Group(), latch = new THREE.Group(), FINGER = -.0250;
  g.add(hand); hand.add(spin); spin.add(knife); knife.position.z = -.0460 - FINGER; knife.scale.setScalar(1.14); const safe = handle(true); safe.position.y = PIN; knife.add(safe); turn.position.y = PIN; knife.add(turn); blade.position.y = -PIN; turn.add(blade); bite.position.y = -PIN * 2; turn.add(bite); const biting = handle(false); bite.add(biting);
  for (const [to, y] of [[knife, PIN], [turn, -PIN * 2]]) { const pin = to === knife ? safe : bite; side(s => { put(pin, new THREE.CylinderGeometry(.0040, .0043, .0010, 24), steel, s * .0058, 0, 0, 0, 0, -s * Math.PI / 2); put(pin, new THREE.TorusGeometry(.0027, .0006, 8, 22), blue, s * .0063, 0, 0, 0, Math.PI / 2); put(pin, new THREE.CylinderGeometry(.0014, .0014, .0004, 6), dark, s * .00645, 0, 0, 0, 0, Math.PI / 2); }); }
  latch.position.set(0, -.0030, .1180); bite.add(latch); put(latch, new THREE.BoxGeometry(.0030, .0032, .0165), steel, 0, 0, .0065); put(latch, new THREE.BoxGeometry(.0088, .0036, .0034), steel, 0, 0, .0148);

  // ── the hand: the same blocks and paint as every hand here (arms.js), but its fingers have joints. They reach under the handles from the right and up at the left; open, they hang down
  const flesh = armPaint().material, part = (to, x, y, z, size, tile, turned = [0, 0, 0]) => { const { geometry, matrix } = armBlock([x, y, z], size, tile, turned), m = new THREE.Mesh(geometry.applyMatrix4(matrix), flesh); m.castShadow = false; m.userData.vmHand = m.userData.noSmooth = true; to.add(m); return m; }, joint = (to, x, y, z) => { const o = new THREE.Group(); o.position.set(x / 1000, y / 1000, z / 1000); o.userData.vmHand = true; to.add(o); return o; };
  part(hand, 21, -2, 0, [14, 46, 66], 'back'); part(hand, 15, -5, 29, [30, 38, 14], 'back');
  const fingers = [-25.5, -8.5, 8.5, 25.5].map((z, i) => { const low = joint(hand, 23, -16.5, z), k = [1, 1.05, 1, .88][i]; part(low, -23 * k, -4.5, 0, [48 * k, 13, 15.5], 'finger'); const tip = joint(low, -45 * k, -4.5, 0); part(tip, 0, 11 * k, 0, [12, 26 * k, 15.2], 'tip'); return { low, tip }; }), thumb = joint(hand, 21, 17, -6), thumbTip = joint(thumb, -22, 3, 0); part(thumb, -10, 3, 0, [26, 13.5, 16.5], 'finger', [0, .22, 0]); part(thumbTip, -9, 0, 3, [22, 12.5, 15], 'tip', [0, .34, -.10]);
  g._equipmentHands = true; g._heldItem = null;

  // ── what is swept over: so fast, one sees only where it has been
  const LONG = 30, sweep = new THREE.BufferGeometry(), at = new Float32Array(LONG * 4 * 3), faint = new Float32Array(LONG * 4), tinted = new Float32Array(LONG * 4), ix = []; for (const base of [0, LONG * 2]) for (let i = 0; i + 1 < LONG; i++) { const k = base + i * 2; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); } tinted.fill(1, LONG * 2); sweep.setIndex(ix); sweep.setAttribute('position', new THREE.BufferAttribute(at, 3)); sweep.setAttribute('faint', new THREE.BufferAttribute(faint, 1)); sweep.setAttribute('tinted', new THREE.BufferAttribute(tinted, 1));
  const blur = new THREE.Mesh(sweep, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, vertexShader: 'attribute float faint,tinted;varying float a,k;void main(){a=faint;k=tinted;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a,k;void main(){gl_FragColor=vec4(mix(vec3(.90,.95,1.),vec3(.16,.42,1.),k),a*mix(.50,.42,k));}' })); blur.frustumCulled = false; blur.raycast = () => {}; blur.visible = false; blur.userData.noSmooth = blur.userData.eqFx = blur.userData.noWorld = true; blur.renderOrder = 4; g.add(blur);

  // ── what it does. `now_` is where everything is at this moment
  const DOF = ['hx', 'hy', 'hz', 'ha', 'hb', 'hc', 'kx', 'ky', 'kr', 'A', 'B', 'f', 'in'], now_ = Object.fromEntries(DOF.map(k => [k, 0])), from = { ...now_ }, BASE = { x: -.030, y: .020, z: -.078, a: .15, b: 1.16, c: -.08 }, w = v => Math.atan2(Math.sin(v), Math.cos(v)); let move = null, t = 0, kills = 0, flail = 0, lastB = 0, marks = 0, blow = null, done = 0, since = 0, side_ = 0, driven = 0, drawn = 0, looked = 0;
  const pose = () => { const s = now_; hand.position.set(BASE.x + s.hx, BASE.y + s.hy, BASE.z + s.hz); hand.rotation.set(BASE.a + s.ha, BASE.b + s.hb, BASE.c + s.hc, 'YXZ'); spin.position.set(s.kx, s.ky, FINGER); spin.rotation.x = s.kr; blade.scale.z = 1 - .82 * s.in; turn.rotation.x = s.A; bite.rotation.x = s.B; fingers.forEach((f, i) => { const o = s.f * (i ? 1 - .08 * (i - 1) : .82); f.low.rotation.z = 1.30 * o; f.tip.rotation.z = 1.20 * o; }); thumb.rotation.z = -.95 * s.f; thumbTip.rotation.z = -.25 * s.f; };
  // The fingers let go a little before it turns and close as it comes home; while they are open it passes before the hand, not through it
  const open = (M, s) => { let o = 0; for (const [a, b] of M.open || []) o = Math.max(o, Math.min(1, Math.max(0, (s - a) / .07), Math.max(0, (b + .08 - s) / .08))); return o * o * (3 - 2 * o); };
  const set = (M, s) => { for (const k of DOF) now_[k] = M[k] ? _glide(M[k], s) : 0; now_.f = open(M, s); if (!M.kx) now_.kx = -.030 * now_.f; }, P = V(0, 0, 0), M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4();
  const say = (name, volume, pitch = 1) => { if (meleeModels[selectedMeleeIdx] === g && g.visible) playSoundEvent(name, { volume, pitch, minGap: 20 }); };
  // The two ends of the blade and of the loose handle, where they are now, put at the head of what has been swept over
  function mark() {
    for (const o of [hand, spin, knife, turn, bite]) o.updateMatrix(); M4.copy(hand.matrix).multiply(spin.matrix).multiply(knife.matrix).multiply(turn.matrix); M5.copy(M4).multiply(bite.matrix); at.copyWithin(6, 0, (LONG - 1) * 6); at.copyWithin(LONG * 6 + 6, LONG * 6, LONG * 12 - 6); faint.copyWithin(2, 0, LONG * 2 - 2); faint.copyWithin(LONG * 2 + 2, LONG * 2, LONG * 4 - 2);
    [[M4, 0, -PIN - .003, -.1080 * blade.scale.z, 0], [M4, 0, -PIN, -.0300, 3], [M5, 0, 0, .1160, LONG * 6], [M5, 0, 0, .0300, LONG * 6 + 3]].forEach(([m, x, y, z, i]) => P.set(x, y, z).applyMatrix4(m).toArray(at, i)); for (const b of [0, LONG * 2]) { const far = Math.hypot(at[b * 3] - at[b * 3 + 6], at[b * 3 + 1] - at[b * 3 + 7], at[b * 3 + 2] - at[b * 3 + 8]), a = marks ? Math.min(1, far / .016) : 0; faint[b] = faint[b + 1] = a; } marks++;
  }
  const show = () => { blur.visible = marks > 1; if (blur.visible) { sweep.attributes.position.needsUpdate = sweep.attributes.faint.needsUpdate = true; } }, fade = dt => { const k = Math.exp(-dt * 26); let most = 0; for (let i = 0; i < faint.length; i++) most = Math.max(most, faint[i] *= k); if (most < .02) marks = 0; };
  // From second a to second b of a move, in small steps, so that what it sweeps over is round. blend: so long it takes to come over from where it was
  function go(M, a, b, dt, blend = 0, since = 0) {
    fade(dt); const n = Math.min(6, Math.max(1, Math.round((b - a) / .0042))); for (let i = 1; i <= n; i++) { const s = a + (b - a) * i / n; set(M, s); if (s - since < blend) { const k = (s - since) / blend, e = k * k * (3 - 2 * k); for (const d of DOF) now_[d] = from[d] + (now_[d] - from[d]) * e; } pose(); mark(); }
    for (const [s, hard] of M.snaps) if (a < s && b >= s) say('bali_snap', .45 + .55 * hard, 1.12 - .16 * hard); for (const s of M.air || []) if (a < s && b >= s) say('bali_air', .8, .92 + .2 * Math.random()); show();
  }
  const rest = () => { move = null; for (const k of DOF) now_[k] = 0; pose(); }, homeward = dt => { const k = Math.exp(-dt * 30); now_.kr = w(now_.kr); for (const d of DOF) now_[d] = Math.abs(now_[d]) < 1e-4 ? 0 : now_[d] * k; pose(); }, start = name => { move = BALISONG_MOVES[name]; t = 0; g._trickMs = move.secs * 1000; };
  g._draw = k => { const { draw } = BALISONG_MOVES, b = k * draw.secs; if (b < drawn) drawn = 0; go(draw, drawn, b, 1 / 60); drawn = b >= draw.secs ? 0 : b; driven = 2; move = blow = null; };
  g._itemInspectKind = 'balisong'; g._itemInspectFrame = k => { const { look } = BALISONG_MOVES, b = k * look.secs; if (b < looked) looked = 0; go(look, looked, b, 1 / 60); looked = b; driven = 2; move = blow = null; }; g._itemInspectEnd = () => { looked = driven = 0; };
  // A blow: to the left, the next one back to the right; the ability straight ahead. It takes over wherever hand and knife are just then
  g._onSwing = () => { Object.assign(from, now_, { kr: w(now_.kr) }); blow = g._swingAs ? 'thrust' : (side_ = 1 - side_) ? 'cutA' : 'cutB'; done = since = 0; move = null; kills = myKills; };
  g._meleeSwingFrame = k => {
    if (!blow) g._onSwing(); if (g._swingAs === 'backstab' && blow === 'thrust') { blow = 'pierce'; Object.assign(from, now_); since = done; }
    const M = BALISONG_MOVES[blow], b = k * M.secs; go(M, done, b, 1 / 60, .045, since); done = b; driven = 2; if (k < 1) return;
    const after = myKills > kills ? 'triumph' : { cutA: 'homeA', cutB: 'homeB' }[blow] || 'back'; Object.assign(from, now_); start(after); blow = null; g._swingAs = null; driven = 0;
  };
  g._trick = start;
  g._tick = dt => {
    const step = Math.min(dt, .05); if (!(step > 0)) return;
    if (driven > 0) driven--; else if (move) { const b = t + step; go(move, t, b, step, .06); t = b; if (t >= move.secs) rest(); } else { homeward(step); fade(step); show(); }
    flail += ((now_.B - lastB) / step * -.030 - flail) * Math.min(1, step * 14); lastB = now_.B; latch.rotation.x = Math.max(-1.25, Math.min(1.25, flail + .10));
  };
  g._calm = () => { rest(); marks = 0; faint.fill(0); blur.visible = false; driven = drawn = looked = 0; blow = null; }; g._own = [knife];
  rest(); const home = V(BASE.x, BASE.y, BASE.z), turned = hand.rotation.clone(); g._hands = { rear: hand, front: hand, rearHome: home.clone(), frontHome: home.clone(), rearRot: turned, frontRot: turned.clone(), gripAt: home.clone(), single: true, pistolish: true }; addViewArms(g); { const shade = flesh.clone(); shade.color.setHex(0xa8a8a8); g.traverse(o => { if (o.isMesh && o.material === flesh) o.material = shade; }); }      // (it is held up to the lamp that lights whatever one holds)
  g._greebled = g._handDetailed = true; g.userData.realismDetailed = true; g.position.set(.10, -.12, -.20);
  hand.rotation.set(0, 0, 0); rememberRest(g); pose(); return g;      // (whoever sees it in somebody else's hands sees it point ahead)
}
// Looking at it: the hand does all of it itself (the game's own way of turning a thing that is looked at stands still)
ITEM_INSPECT.balisong = { ms: BALISONG_MOVES.look.secs * 1000, beats: [], keys: [_MS(.5, [0, 0, 0], [0, 0, 0]), _MS(.999, [0, 0, 0], [0, 0, 0])] };
