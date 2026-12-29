// ── Cat Claws ─────────────────────────────────────────────────────────────────────────────────────────
// A skin of the Fists: the forelegs of a ginger cat in white socks. Where a fist punches, a paw strikes out and rakes, the right one, then the left; the claws slide out of it on the way.
//   buildCatClaws()   both of them as one thing in the hand: a click, all three blows of the combo, bringing them out and looking at them are done by both paws together (CAT_MOVES)
//
// A move is a list of places for the right paw, gone through without a stop; the left one is its mirror image. Each place: when, in seconds, then
//   x y z   where the paw is, before the eye        a b c   how it is turned: nodding up, inwards, and rolled inwards        k   how far the claws are out (0..1)        s   how far the toes are spread        q   and curled
const CAT_MOVES = (() => {
  const REST = [.126, -.128, -.328, .46, .36, -.16, .78, .22, .06], at = (t, place) => [t, ...place], HIGH = [.190, .080, -.300, 1.15, .22, -.30, 1, 1, -.20], LOW = [.092, -.200, -.405, -.70, .20, .12, 1, 1, .60];
  return { REST, HIGH, LOW,
    // both come up from below, stretch until every claw stands out, and settle
    draw: { secs: .62, both: [[0, .150, -.420, -.220, -.20, .30, 0, 0, 0, .60], [.20, .145, -.110, -.330, .72, .30, -.20, .05, .30, .25], [.32, .138, -.098, -.338, .88, .27, -.22, 1, 1, -.18], [.44, .138, -.100, -.338, .84, .27, -.20, 1, .95, -.14], at(.62, REST)] },
    // a click: up and out to its own side, across the middle, and down on the other. (`waits`: from there on a blow that comes late goes on.) The other one draws back a little
    rake: { secs: .3165, waits: .045, right: [at(0, REST), [.045, .205, .052, -.262, .98, .04, -.62, 1, 1, -.10], [.085, .086, .044, -.370, .66, .46, -.88, 1, 1, .05], [.118, -.034, -.032, -.396, .18, .82, -1.04, 1, .95, .20], [.150, -.138, -.128, -.345, -.24, 1.12, -1.00, 1, .75, .35], [.195, -.150, -.225, -.266, -.20, .92, -.66, .92, .45, .22], at(.3165, REST)],
      left: [at(0, REST), [.10, .150, -.152, -.292, .46, .30, -.15, .65, .25, .12], at(.3165, REST)] },
    // the uppercut: from far below up past the face
    upper: { secs: .40, right: [at(0, REST), [.070, .100, -.300, -.262, -.36, .16, -1.55, 1, .8, .30], [.145, .034, -.100, -.410, .42, .20, -2.45, 1, 1, -.05], [.215, .004, .118, -.362, 1.12, .14, -2.80, 1, 1, -.15], [.285, .012, .108, -.340, 1.08, .16, -2.62, 1, .9, -.10], at(.40, REST)], left: [at(0, REST), [.14, .165, -.175, -.280, .30, .30, -.10, .85, .3, .2], at(.40, REST)] },
    // the cross: both at once, one before the other
    cross: { secs: .34, both: [at(0, REST), [.055, .218, .080, -.266, .98, .02, -.62, 1, 1, -.10], [.105, .068, .040, -.370, .62, .52, -.90, 1, 1, .08], [.145, -.054, -.048, -.390, .12, .90, -1.04, 1, .9, .25], [.185, -.158, -.156, -.332, -.26, 1.12, -.98, 1, .6, .35], [.225, -.152, -.232, -.266, -.20, .90, -.62, .9, .4, .22], at(.34, REST)] },
    // the pounce: `gather` before the leap, HIGH on the way up, LOW when they come down
    gather: { secs: .13, both: [at(0, REST), [.13, .158, -.212, -.250, .28, .20, 0, .55, .15, .35]] }, rise: { secs: .42, both: [[0, .158, -.212, -.250, .28, .20, 0, .55, .15, .35], [.20, .190, .020, -.290, 1.0, .20, -.30, 1, .9, -.1], at(.42, HIGH)] }, dive: { secs: .09, both: [at(0, HIGH), at(.09, LOW)] }, land: { secs: .44, both: [at(0, LOW), at(.12, LOW), at(.44, REST)] },
    // Looking at your fists: the right one is held up, its claws slide out one after the other, it turns so that you see how they are bent; then the claws of both are crossed and drawn along each other, twice (`strokes`)
    whet: { secs: 4.6, one: [.72, .13], strokes: [2.62, 3.12], right: [at(0, REST), [.38, .046, -.058, -.262, 1.02, .42, -.10, 0, 0, 0], [.72, .042, -.054, -.256, 1.06, .46, -.10, 0, 0, 0], [1.30, .040, -.052, -.252, 1.06, .56, -.08, 1, .3, 0], [1.72, .034, -.052, -.248, 1.00, 1.24, .02, 1, .9, 0], [2.02, .040, -.054, -.256, 1.02, 1.02, .02, 1, .8, 0], [2.44, .100, -.100, -.325, .62, .92, -.10, 1, .4, 0], [2.62, .080, -.094, -.330, .60, 1.00, -.10, 1, .3, 0], [2.90, .074, -.044, -.332, .60, 1.02, -.10, 1, .3, 0], [3.12, .080, -.096, -.330, .60, 1.00, -.10, 1, .3, 0], [3.40, .074, -.042, -.332, .60, 1.02, -.10, 1, .3, 0], [3.78, .104, -.086, -.326, .70, .55, -.12, 1, .8, 0], at(4.6, REST)],
      left: [at(0, REST), [.45, .185, -.245, -.270, .20, .30, -.10, .3, .1, .1], [1.95, .185, -.245, -.270, .20, .30, -.10, .3, .1, .1], [2.44, .100, -.050, -.312, .62, .92, -.10, 1, .4, 0], [2.62, .080, -.044, -.318, .60, 1.00, -.10, 1, .3, 0], [2.90, .074, -.094, -.316, .60, 1.02, -.10, 1, .3, 0], [3.12, .080, -.042, -.318, .60, 1.00, -.10, 1, .3, 0], [3.40, .074, -.096, -.316, .60, 1.02, -.10, 1, .3, 0], [3.78, .104, -.086, -.326, .70, .55, -.12, 1, .8, 0], at(4.6, REST)] },
    // Looking at the paws: the right one turns its pads to you, lets the claws out one after the other and takes them in again; then both of them knead (from `kneads` on)
    look: { secs: 5.2, one: [.95, .13], right: [at(0, REST), [.24, .070, -.080, -.315, .90, 1.30, 0, 0, .1, .15], [.52, .014, -.030, -.232, 1.36, 2.86, 0, 0, .15, .12], [.90, .012, -.026, -.228, 1.38, 2.90, .02, 0, .15, .12], [1.55, .012, -.026, -.224, 1.36, 2.92, .06, 1, .75, -.05], [2.00, .008, -.026, -.220, 1.34, 2.96, -.10, 1, 1, -.15], [2.34, .012, -.028, -.228, 1.38, 2.88, .04, 0, .15, .15], [2.62, .070, -.080, -.320, .80, 1.20, 0, 0, .1, .15],
        [2.92, .088, -.092, -.352, .12, .24, 0, .2, .2, .15], [3.14, .086, -.140, -.372, -.16, .22, 0, .95, 1, -.15], [3.46, .088, -.088, -.350, .16, .24, 0, .15, .15, .25], [3.78, .086, -.140, -.372, -.16, .22, 0, .95, 1, -.15], [4.10, .088, -.088, -.350, .16, .24, 0, .15, .15, .25], [4.42, .086, -.140, -.372, -.16, .22, 0, .95, 1, -.15], [4.72, .100, -.105, -.345, .20, .28, -.05, .3, .2, .15], at(5.2, REST)],
      left: [at(0, REST), [.45, .185, -.225, -.270, .20, .30, -.10, .1, .1, .3], [2.30, .185, -.225, -.270, .20, .30, -.10, .1, .1, .3], [2.96, .086, -.138, -.370, -.14, .22, 0, .95, 1, -.15], [3.30, .088, -.088, -.350, .16, .24, 0, .15, .15, .25], [3.62, .086, -.140, -.372, -.16, .22, 0, .95, 1, -.15], [3.94, .088, -.088, -.350, .16, .24, 0, .15, .15, .25], [4.26, .086, -.140, -.372, -.16, .22, 0, .95, 1, -.15], [4.62, .098, -.100, -.345, .20, .28, -.05, .3, .2, .15], at(5.2, REST)] },
  };
})();

// ── The fur ──
// The same shape is drawn over and over, each time a little larger than the last, and of every layer only the hairs are left that are still that tall: so there are hairs, a coat with a depth to it, and an edge that is
// soft against whatever is behind. It costs one draw a part. (`COAT` seen from above: how tall the nearest hair is, how far away its middle is, and how light it is.)
const CAT_FUR = { cells: 34, tile: .036, ...(window.matchMedia?.('(pointer: coarse)')?.matches ? { layers: 7, step: .0050 } : { layers: 12, step: .0040 }) };      // step: how fine the shape is, in metres. (Twice as fine costs six times as much, and under the hair nobody sees it)
let _catCoat = null, _catHairs = null;
function _catHairMap() {
  if (_catHairs) return _catHairs; const N = 256, C = CAT_FUR.cells, data = new Uint8Array(N * N * 4), hair = Array.from({ length: C * C }, () => [Math.random(), Math.random(), .45 + .55 * Math.random(), Math.random()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * C, v = y / N * C, i = Math.floor(u), j = Math.floor(v); let near = 9, best = hair[0]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const h = hair[(j + b + C) % C * C + (i + a + C) % C], d = Math.hypot(i + a + h[0] - u, j + b + h[1] - v); if (d < near) { near = d; best = h; } } data.set([best[2] * 255, Math.min(1, near / .74) * 255, best[3] * 255, 255], (y * N + x) * 4); }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return _catHairs = t;
}
// The colours, from the toes (below) to the elbow (above), once round the leg, its underside at both edges: a strip of pink for the pads, a white sock, and ginger with darker rings that break up underneath
const CAT_PAD = .012, CAT_WHITE = .10, CAT_SOCK = .20;
function _catCoatMap() {
  if (_catCoat) return _catCoat; const W = 256, H = 512, canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d'), img = ctx.createImageData(W, H), dots = img?.data, rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, soft = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const wave = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = soft(0, 1, x - i), v = soft(0, 1, y - j), at = (a, b) => rnd((a + 64) % 16, b); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; }, mix = (a, b, k) => a.map((c, i) => c + (b[i] - c) * k), PINK = [236, 142, 146], WHITE = [244, 238, 228], GINGER = [224, 134, 56], DARK = [168, 82, 28], CREAM = [246, 218, 178];
  if (dots?.length) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {              // (none: a check that runs without a page)
    const v = 1 - (y + .5) / H, round = x / W, under = Math.abs(round - .5) * 2, rough = (wave(round * 16, v * 60) - .5) * .030 + (rnd(x, y >> 2) - .5) * .012; let c = WHITE;
    if (v < CAT_PAD * 2) c = PINK; else if (v > CAT_SOCK + rough - .012 * Math.cos(round * Math.PI * 4)) { const ring = Math.sin((v - CAT_SOCK) * 92 + 1.1 * Math.cos(round * Math.PI * 2) + (wave(round * 16, v * 26) - .5) * 2.6), strong = 1 - soft(.52, .86, under); c = mix(mix(GINGER, CREAM, soft(.62, .98, under)), DARK, strong * soft(.10, .52, ring) * .92); c = mix(c, CREAM, .10 * wave(round * 16, v * 90)); }
    const g = .95 + .10 * rnd(x + 7, y); for (let k = 0; k < 3; k++) dots[(y * W + x) * 4 + k] = Math.min(255, c[k] * g); dots[(y * W + x) * 4 + 3] = 255;
  }
  if (dots?.length) ctx.putImageData(img, 0, 0); const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4; return _catCoat = map;
}
// `toes`: how each toe is turned just now, about its own knuckle. Every corner of a paw knows which toe it belongs to and how much it goes along with it
function _catFur(length, sway, toes) {
  const m = new THREE.MeshLambertMaterial({ map: _catCoatMap(), color: 0xf0ece6 }), bend = toes ? 'if(loose>.001){int t_=int(toe+.5);mat3 r_=turned[t_];vec3 k_=knuckle[t_];at0_=mix(at0_,k_+r_*(at0_-k_),loose);n0_=normalize(mix(n0_,r_*n0_,loose));}' : '';
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { hairs: { value: _catHairMap() }, long_: { value: length }, sway }, toes);
    s.vertexShader = `attribute float layer,grows,shade;${toes ? 'attribute float toe,loose;uniform mat3 turned[5];uniform vec3 knuckle[5];' : ''}uniform float long_;uniform vec3 sway;varying float vLayer,vGrows,vShade;varying vec3 vAt,vWay;\n` + s.vertexShader.replace('#include <begin_vertex>', `vec3 at0_=position,n0_=objectNormal;${bend}float up_=layer*layer;vec3 transformed=at0_+(normalize(n0_+vec3(0.,-.12,-.85)*up_)*layer*long_+sway*up_)*grows;vLayer=layer;vGrows=grows;vShade=shade;vAt=position;vWay=normal;`);
    s.fragmentShader = `uniform sampler2D hairs;varying float vLayer,vGrows,vShade;varying vec3 vAt,vWay;\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 side_=abs(vWay);vec4 hair_=texture2D(hairs,(side_.y>side_.x&&side_.y>side_.z?vAt.xz:side_.x>side_.z?vAt.zy:vAt.xy)/${CAT_FUR.tile});
      if(vLayer>.002&&(vGrows<.04||hair_.g>1.-vLayer/max(hair_.r,.05)))discard;
      diffuseColor.rgb*=vShade*mix(1.,mix(.50,1.14,sqrt(vLayer))*mix(.86,1.10,hair_.b),vGrows);`); };
  m.customProgramCacheKey = () => 'catfur' + (toes ? 5 : 0); return m;
}
// A skin over whatever `dist` says is solid (less than 0 inside): a corner in every little cube the surface goes through, and its way out by how the distance grows
function _catSkin(dist, from, to, step) {
  const n = from.map((v, i) => Math.ceil((to[i] - v) / step) + 1), D = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => i + n[0] * (j + n[1] * k), corner = new Int32Array(D.length).fill(-1), p = [], ix = [], way = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[id(i, j, k)] = dist(from[0] + i * step, from[1] + j * step, from[2] + k * step);
  const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], c = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    for (let q = 0; q < 8; q++) c[q] = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; let m = 0, x = 0, y = 0, z = 0;
    for (const [a, b] of EDGES) if (c[a] < 0 !== c[b] < 0) { const u = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * u; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * u; z += (a >> 2) + ((b >> 2) - (a >> 2)) * u; m++; }
    if (m) { corner[id(i, j, k)] = p.length / 3; p.push(from[0] + (i + x / m) * step, from[1] + (j + y / m) * step, from[2] + (k + z / m) * step); }
  }
  const quad = (a, b, c_, d, out) => { if (Math.min(a, b, c_, d) < 0) return; if (out) ix.push(a, b, c_, a, c_, d); else ix.push(a, c_, b, a, d, c_); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const inside = D[id(i, j, k)] < 0;
    if (inside !== D[id(i + 1, j, k)] < 0) quad(corner[id(i, j - 1, k - 1)], corner[id(i, j, k - 1)], corner[id(i, j, k)], corner[id(i, j - 1, k)], inside);
    if (inside !== D[id(i, j + 1, k)] < 0) quad(corner[id(i - 1, j, k - 1)], corner[id(i - 1, j, k)], corner[id(i, j, k)], corner[id(i, j, k - 1)], inside);
    if (inside !== D[id(i, j, k + 1)] < 0) quad(corner[id(i - 1, j - 1, k)], corner[id(i, j - 1, k)], corner[id(i, j, k)], corner[id(i - 1, j, k)], inside); }
  const e = step * .4; for (let i = 0; i < p.length; i += 3) { const [x, y, z] = [p[i], p[i + 1], p[i + 2]], a = dist(x + e, y, z) - dist(x - e, y, z), b = dist(x, y + e, z) - dist(x, y - e, z), c_ = dist(x, y, z + e) - dist(x, y, z - e), l = Math.hypot(a, b, c_) || 1; way.push(a / l, b / l, c_ / l); }
  return { p, n: way, ix };
}

const buildCatClaws = () => _catHands(false), buildCatPaws = () => _catHands(true);
function _catHands(furry) {
  const g = new THREE.Group(), TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HOME = MELEE_REST_POS, { REST } = CAT_MOVES, N = CAT_FUR.layers;

  // ── the shape of a paw: rounded things run together, the toes only just, so that there is a crease between them. [middle], [half as wide, high, long]
  const egg = ([x, y, z], [a, b, c]) => (px, py, pz) => { const u = px - x, v = py - y, w = pz - z, k = Math.hypot(u / a, v / b, w / c), l = Math.hypot(u / a / a, v / b / b, w / c / c); return l < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / l; }, melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const TOES = [[-.0300, -.0015, -.0330], [-.0102, .0024, -.0412], [.0102, .0024, -.0412], [.0300, -.0015, -.0330]], TOE = [.0132, .0148, .0196], THUMB = [-.0400, -.0040, .0070];
  const soft = [egg([0, .0005, .0070], [.0405, .0272, .0355]), egg([0, .0065, -.0150], [.0345, .0205, .0235]), egg([0, .0010, .0360], [.0262, .0245, .0290])], ends = [...TOES.map(at => egg(at, TOE)), egg(THUMB, [.0098, .0104, .0140])];
  const pads = [egg([0, -.0245, .0020], [.0190, .0085, .0130]), egg([-.0140, -.0228, .0110], [.0102, .0080, .0104]), egg([.0140, -.0228, .0110], [.0102, .0080, .0104]), ...TOES.map(([x, y, z]) => egg([x, y - .0108, z - .0030], [.0084, .0064, .0104]))];
  const fur = (x, y, z) => { let d = melt(melt(soft[0](x, y, z), soft[1](x, y, z), .012), soft[2](x, y, z), .016), e = 9; for (const f of ends) e = melt(e, f(x, y, z), .0028); return melt(d, e, .0095); }, pink = (x, y, z) => { let d = 9; for (const f of pads) d = melt(d, f(x, y, z), .003); return d; };
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, KNUCKLES = [...TOES.map(([x, y, z]) => V(x * .84, y - .001, z + .0190)), V(THUMB[0] + .008, THUMB[1], THUMB[2] + .010)];
  const PAW = furry && (() => { const S = _catSkin((x, y, z) => melt(fur(x, y, z), pink(x, y, z), .0016), [-.060, -.040, -.066], [.050, .034, .072], CAT_FUR.step), out = { ...S, uv: [], grows: [], shade: [], toe: [], loose: [] };
    for (let i = 0; i < S.p.length; i += 3) { const [x, y, z] = [S.p[i], S.p[i + 1], S.p[i + 2]], [a, b, c] = [S.n[i], S.n[i + 1], S.n[i + 2]], bare = ease((fur(x, y, z) - pink(x, y, z)) / .0022 + .45), open = (fur(x + a * .009, y + b * .009, z + c * .009)) / .009; let t = 0, near = 9; ends.forEach((f, n) => { const d = f(x, y, z); if (d < near) { near = d; t = n; } });
      out.uv.push(.5, bare > .5 ? CAT_PAD : CAT_WHITE - (CAT_WHITE - CAT_PAD * 2.4) * bare); out.grows.push((1 - bare) * (b < -.5 ? .45 : 1) * (z < -.050 ? .55 : .9)); out.shade.push((.38 + .62 * ease(open * 1.10)) * (bare > .5 ? .90 : 1)); out.toe.push(t); const K = KNUCKLES[t]; out.loose.push(t === 4 ? ease((.004 - near) / .008) * ease((K.x + .002 - x) / .010) : ease((K.z - .004 - z) / .013) * ease((.006 - near) / .009)); }
    return out; })();
  const LEG = furry && (() => { const S = { p: [], n: [], ix: [], uv: [], grows: [], shade: [] }, round = 30, rings = [[-.026, .012, .012], [-.022, .030, .028], [-.012, .046, .043], [.004, .0530, .0500], [.030, .0560, .0530], [.070, .0620, .0585], [.130, .0720, .0680], [.210, .0840, .0790], [.300, .0940, .0880], [.430, .1020, .0960], [.900, .1140, .1080]];
    rings.forEach(([z, w, h], i) => { const [z0, w0] = rings[Math.max(0, i - 1)], [z1, w1] = rings[Math.min(rings.length - 1, i + 1)], slope = (w1 - w0) / (z1 - z0) / 2; for (let j = 0; j <= round; j++) { const q = j / round * TAU, a = Math.sin(q), b = -Math.cos(q), l = Math.hypot(1, slope); S.p.push(w / 2 * a, h / 2 * b, z); S.n.push(a / l, b / l, -slope / l); S.uv.push(j / round, CAT_SOCK - .012 + (1 - CAT_SOCK + .012) * Math.max(0, z) / .9); S.grows.push(1); S.shade.push(1); } });
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < round; j++) { const k = i * (round + 1) + j; S.ix.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1); } return S; })();
  // All the layers of a part at once
  function furred(S, length, sway, toes, flip = 1) {
    const geo = new THREE.InstancedBufferGeometry(), turned = (list, n) => flip > 0 || n < 3 ? list : list.map((v, i) => i % 3 ? v : -v); for (const [name, list, n] of [['position', S.p, 3], ['normal', S.n, 3], ['uv', S.uv, 2], ['grows', S.grows, 1], ['shade', S.shade, 1], ...(toes ? [['toe', S.toe, 1], ['loose', S.loose, 1]] : [])]) geo.setAttribute(name, new THREE.Float32BufferAttribute(turned(list, n), n));
    geo.setIndex(flip > 0 ? S.ix : S.ix.map((_, i) => S.ix[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i])); geo.setAttribute('layer', new THREE.InstancedBufferAttribute(new Float32Array(N).map((_, i) => i / (N - 1)), 1)); geo.instanceCount = N;
    const o = new THREE.Mesh(geo, _catFur(length, sway, toes)); o.frustumCulled = o.castShadow = false; o.raycast = () => {}; Object.assign(o.userData, { noSmooth: true, noWorld: true }); return o;
  }
  // A claw: flat at the sides, thick where it comes out, bent down to a needle
  const HORN = furry && (() => { const p = [], col = [], ix = [], rows = 14, round = 12, R = .0330, turn = 1.22, base = [.92, .66, .58], mid = [.97, .90, .78], tip = [1, .99, .96]; for (let i = 0; i <= rows; i++) { const f = i / rows, a = f * turn, w = .0036 * (1 - f) ** .70, h = .0068 * (1 - f) ** .84, y = -R * (1 - Math.cos(a)), z = -R * Math.sin(a); for (let j = 0; j <= round; j++) { const q = j / round * TAU, u = Math.cos(q) * h; p.push(Math.sin(q) * w, y + u * Math.cos(a), z - u * Math.sin(a)); col.push(...(f < .35 ? base.map((v, n) => v + (mid[n] - v) * f / .35) : mid.map((v, n) => v + (tip[n] - v) * (f - .35) / .65))); if (i < rows && j < round) { const k = i * (round + 1) + j; ix.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(ix); geo.computeVertexNormals(); return { geo, mat: new THREE.MeshPhongMaterial({ vertexColors: true, color: 0xf2f2f2, specular: 0xb0aca0, shininess: 60, side: THREE.DoubleSide }), tip: V(0, -R * (1 - Math.cos(turn)), -R * Math.sin(turn)) }; })();

  // ── a leg: the paw turns as CAT_MOVES say, the leg behind it runs to the elbow, wherever that is just then (aimArms, arms.js)
  function paw(side) {
    const hand = new THREE.Group(), arm = new THREE.Group(), sway = { value: V() }, knuckle = KNUCKLES.map(k => V(k.x * side, k.y, k.z)), turned = knuckle.map(() => new THREE.Matrix3());
    hand.add(furred(PAW, .0056, sway, { turned: { value: turned }, knuckle: { value: knuckle } }, side)); arm.position.set(0, .0005, .0400); arm.add(furred(LEG, .0090, sway, null)); arm.userData.vmHand = true; hand.add(arm); hand._arm = arm; g.add(hand);
    const toes = knuckle.map((k, i) => { const toe = new THREE.Group(), thumb = i === 4, horn = new THREE.Mesh(HORN.geo, HORN.mat), [x, y, z] = thumb ? THUMB : TOES[i]; toe.position.copy(k); toe.add(horn); horn.scale.setScalar(thumb ? .70 : 1); horn.castShadow = false; horn.raycast = () => {}; Object.assign(horn.userData, { noSmooth: true, noWorld: true }); hand.add(toe); return { toe, horn, thumb, turn: turned[i], out: thumb ? side * .55 : -side * [-.22, -.07, .07, .22][i], at: V(x * side - k.x, y + .0010 - k.y, z - (thumb ? .0110 : .0150) - k.z) }; });
    return { side, hand, toes, sway, now: [...REST], from: [...REST], last: V(), lag: V() };
  }
  // ── or your own fist, in the colours of whoever you are, and four claws as long as a hand that slide out of its knuckles. They are bent like a cat's, so they slide in and out along their own bend, about its middle
  const BEND = .0900, TURN = .98, CLAW = (() => { const pos = [], col = [], ix = [], rows = 26, round = 16, root = [.80, .56, .47], horn = [.95, .87, .73], tip = [1, .985, .95]; for (let i = 0; i <= rows; i++) { const f = i / rows, a = f * TURN, w = .0043 * (1 - f) ** .62 * (1 - .12 * f), h = .0079 * (1 - f) ** .74, y = BEND * Math.cos(a), z = -BEND * Math.sin(a); for (let j = 0; j <= round; j++) { const q = j / round * TAU, up = Math.cos(q), u = up * h, x = Math.sin(q) * w * ((1.12 + up) / 2.12) ** .42; pos.push(x, y + u * Math.cos(a), z - u * Math.sin(a)); const c = f < .30 ? root.map((v, n) => v + (horn[n] - v) * (f / .30) ** .8) : horn.map((v, n) => v + (tip[n] - v) * ((f - .30) / .70)), quick = 1 - .16 * Math.max(0, 1 - Math.abs(up - .15) * 2.2) * (1 - f); col.push(c[0], c[1] * quick, c[2] * quick * quick); if (i < rows && j < round) { const k = i * (round + 1) + j; ix.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(ix); geo.computeVertexNormals(); return { geo, mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .02, envMapIntensity: .9, side: THREE.DoubleSide }), tip: V(0, BEND * Math.cos(TURN), -BEND * Math.sin(TURN)) }; })();
  const RIM = new THREE.TorusGeometry(.0066, .0019, 8, 18), RUBBER = new THREE.MeshStandardMaterial({ color: 0x17171a, roughness: .62 });
  function fist(side) {
    refreshViewArms(); const hand = _makeViewHand(side, 'fist'); g.add(hand); addSleeve(hand, V(side * .3, -.5, .8).normalize());
    const toes = [-.0195, -.0065, .0065, .0195].map((x, i) => { const toe = new THREE.Group(), horn = new THREE.Mesh(CLAW.geo, CLAW.mat), rim = new THREE.Mesh(RIM, RUBBER); toe.position.set(x, .0110 - Math.abs(x) * .10, -.0330); horn.position.y = -BEND; rim.scale.set(.80, 1.28, 1); rim.position.z = -.0042; for (const o of [horn, rim]) { o.castShadow = false; o.raycast = () => {}; o.userData.noSmooth = true; } toe.add(horn, rim); hand.add(toe); return { toe, horn, out: -x * 5.2, tip: CLAW.tip, fist: true }; });
    return { side, hand, toes, now: [...REST], from: [...REST], last: V(), lag: V() };
  }
  const limb = furry ? paw : fist, right = limb(1), left = limb(-1), both = [right, left], M4 = new THREE.Matrix4(), T_ = new THREE.Quaternion();

  // ── how a paw is held: `now` is one place out of CAT_MOVES. In a narrow window both come in to the middle
  const lanes = new Map(), lane = keys => { let L = lanes.get(keys); if (!L) lanes.set(keys, L = REST.map((_, i) => keys.map(k => [k[0], k[i + 1]]))); return L; }, place = (keys, t, out) => { const L = lane(keys); for (let i = 0; i < 9; i++) out[i] = _glide(L[i], t); return out; };
  function pose(P) {
    const [x, y, z, a, b, c, k, s, q] = P.now, { side, hand } = P, near = Math.min(1, Math.max(.64, (camera.aspect || 1.6) * .80)), back = near < 1 ? (1 - near) * .17 : 0; hand.position.set(side * x * near - HOME.x, y - HOME.y, z - back - HOME.z); hand.rotation.set(a, side * b, side * c, 'YXZ');
P.toes.forEach((T, i) => { const { toe, horn, at, thumb, out } = T, e = Math.max(0, Math.min(1, P.each ? P.each[i] : k)); if (T.fist) { toe.rotation.y = out * (.8 + .7 * s); horn.rotation.x = TURN * .97 * (1 - e); horn.visible = e > .04; return; } toe.rotation.set((thumb ? -.10 : .06) - q * (thumb ? .5 : .95) + s * .10, out * (.10 + 1.15 * s), 0, 'YXZ'); T.turn.setFromMatrix4(M4.makeRotationFromEuler(toe.rotation)); horn.position.set(at.x, at.y + .0012 * (1 - e), at.z + .0230 * (1 - e)); horn.rotation.x = .30 * (1 - e) + .10; horn.visible = e > .03; });
  }

  // ── what the claws leave in the air: a thin line behind each of them, for as long as they are fast
  const LONG = 16, LINES = 8, air = new THREE.BufferGeometry(), at = new Float32Array(LINES * LONG * 6), faint = new Float32Array(LINES * LONG * 2), trail = Array.from({ length: LINES }, () => Array.from({ length: LONG }, () => [V(), 0])), ix = []; for (let l = 0; l < LINES; l++) for (let i = 0; i + 1 < LONG; i++) { const k = (l * LONG + i) * 2; ix.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  air.setIndex(ix); air.setAttribute('position', new THREE.BufferAttribute(at, 3)); air.setAttribute('faint', new THREE.BufferAttribute(faint, 1)); const T1 = V(), T2 = V(), T3 = V(); let lines = false;
  const streaks = new THREE.Mesh(air, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, vertexShader: 'attribute float faint;varying float a;void main(){a=faint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(1.,.985,.95,a);}' })); streaks.frustumCulled = false; streaks.raycast = () => {}; streaks.visible = false; streaks.renderOrder = 5; Object.assign(streaks.userData, { noSmooth: true, noWorld: true, eqFx: true }); g.add(streaks);
  // where the points of a paw's four claws are now, put at the head of their lines
  function mark(P) { P.hand.updateMatrix(); for (let i = 0; i < 4; i++) { const { toe, horn } = P.toes[i], line = trail[(P.side > 0 ? 0 : 4) + i], last = line.pop(); toe.updateMatrix(); horn.updateMatrix(); last[0].copy(P.toes[i].tip || HORN.tip).applyMatrix4(horn.matrix).applyMatrix4(toe.matrix).applyMatrix4(P.hand.matrix); last[1] = Math.min(1, last[0].distanceTo(line[0][0]) / .007); line.unshift(last); } lines = true; }
  function draw(dt) {
    if (!lines) return; let most = 0; const k = Math.exp(-dt * 19);
    trail.forEach((line, l) => line.forEach((s, i) => { s[1] *= k; const near = line[Math.max(0, i - 1)][0], far = line[Math.min(LONG - 1, i + 1)][0], w = .0021 * (1 - i / LONG) * Math.min(1, .3 + s[1]), o = (l * LONG + i) * 2; T1.subVectors(near, far); T2.copy(s[0]).add(HOME); T3.crossVectors(T1, T2).normalize().multiplyScalar(w); for (const e of [0, 1]) { T2.copy(s[0]).addScaledVector(T3, e ? 1 : -1).toArray(at, (o + e) * 3); faint[o + e] = s[1] * (1 - i / (LONG - 1)) * .85; } most = Math.max(most, s[1]); }));
    air.attributes.position.needsUpdate = air.attributes.faint.needsUpdate = true; lines = streaks.visible = most > .03;
  }
  const lift = P => { P.hand.updateMatrix(); for (let i = 0; i < 4; i++) { const line = trail[(P.side > 0 ? 0 : 4) + i], { toe, horn } = P.toes[i]; toe.updateMatrix(); horn.updateMatrix(); T1.copy(P.toes[i].tip || HORN.tip).applyMatrix4(horn.matrix).applyMatrix4(toe.matrix).applyMatrix4(P.hand.matrix); for (const s of line) { s[0].copy(T1); s[1] = 0; } } };      // (a new stroke: its lines begin here)

  // ── what they do. Whatever begins takes over from wherever both paws are at that moment, and between the moves they go home by themselves
  const { rake, upper, cross, gather, rise, HIGH, dive, land, draw: out } = CAT_MOVES, look = furry ? CAT_MOVES.look : CAT_MOVES.whet, tmp = [...REST]; let lead = right, done = 0, driven = 0, doing = '', still = 0, phase = 0, struck = false;
  const begin = what => { doing = what; done = 0; struck = false; for (const P of both) { P.from = [...P.now]; P.each = null; lift(P); } };
  // From second a to second b of a move, in small steps, so that the lines are round. blend: so long it takes to come over from where they were
  function go(M, a, b, blend = .045, behind = 0, lines = true) {
    const n = lines ? Math.min(8, Math.max(1, Math.ceil((b - a) / .0045))) : 1, second = lead === right ? left : right; for (let i = 1; i <= n; i++) { const t = a + (b - a) * i / n; for (const [P, keys, late] of [[lead, M.both || M.right, 0], [second, M.both || M.left, behind]]) { place(keys, Math.max(0, t - late), tmp); const k = blend && t < blend ? ease(t / blend) : 1; for (let j = 0; j < 9; j++) P.now[j] = P.from[j] + (tmp[j] - P.from[j]) * k; pose(P); if (lines && P.now[6] > .7 && t > .05) mark(P); else if (lines) lift(P); } }
    driven = 2; still = 0;
  }
  const say = (name, volume = 1, pitch = 1) => { if (meleeModels[selectedMeleeIdx] === g && g.visible) playSoundEvent(name, { volume, pitch, minGap: 30 }); };
  // a click: the right one, the left one, the right one... A blow that comes late (_punchDelay, strikes.js) is held up over there for as long
  g._onSwing = () => { lead = g._punchLeft ? right : left; begin('rake'); window.PVP_CLAWS?.goes(lead.side); say('claw_rake', 1, .95 + .12 * Math.random()); };
  g._meleeSwingFrame = k => {
    if (g._swingAs === 'upper') { g._comboFrame('upper', k); if (k >= 1) { doing = ''; g._swingAs = null; } return; }      // (the one uppercut that everybody has)
    if (doing !== 'rake') { lead = g._punchLeft ? right : left; begin('rake'); } const at_ = k * rake.secs, late = g._punchDelay || 0, t = at_ <= rake.waits ? at_ : Math.max(rake.waits, at_ - late); if (t > done) go(rake, done, t); else driven = 2; done = t;
    if (!struck && t >= .112) { struck = true; window.PVP_CLAWS?.swept(lead.side); } if (k >= 1) doing = '';
  };
  // the combo's blows (poseMeleeComboAnim), and the pounce (poseMeleeSlam)
  g._comboFrame = (kind, p) => { const M = kind === 'cross' ? cross : upper; if (doing !== kind || p * M.secs < done) { lead = right; begin(kind); window.PVP_CLAWS?.goes(kind === 'cross' ? 0 : 2); say('claw_rake', 1.1, kind === 'cross' ? .9 : 1.08); } const t = p * M.secs; go(M, done, t, .045, kind === 'cross' ? .022 : 0); done = t; if (!struck && t > .12) { struck = true; window.PVP_CLAWS?.swept(kind === 'cross' ? 0 : 2, true); } };
  g._slamFrame = (what, t) => {
    const M = { crouch: gather, rise, dive }[what] || (what === 'hang' || what === 'flip' ? null : land); if (doing !== what) { lead = right; begin(what); if (what === 'rise') say('claw_out', .9); if (what === 'dive') say('claw_rake', 1.2, .85); if (M === land) window.PVP_CLAWS?.landed(); }
    if (M) { go(M, done, t, what === 'dive' ? .02 : .05, 0, what === 'dive'); done = t; } else { const k = ease(t / .08); for (const P of both) { for (let j = 0; j < 9; j++) P.now[j] = P.from[j] + (HIGH[j] - P.from[j]) * k; P.now[1] += .004 * Math.sin(t * 80 + P.side); pose(P); } driven = 2; }
  };
  g._draw = k => { const t = k * out.secs; if (doing !== 'draw' || t < done) { lead = right; begin('draw'); } go(out, done, t, 0, .05, false); if (done < .27 && t >= .27) say('claw_out'); done = t; if (k >= 1) doing = ''; };
  g._itemInspectKind = furry ? 'catpaws' : 'catclaws'; g._itemInspectFrame = k => {
    const t = k * look.secs, [from, gap] = look.one, shut = furry ? 2.0 : 9; if (doing !== 'look' || t < done) { lead = right; begin('look'); } go(look, done, t, 0, 0, false); const e = right.now[6], past = s => done < s && t >= s;
    right.each = t > from - .3 && t < (furry ? 2.4 : 2) ? right.toes.map((_, i) => Math.min(t < shut ? 1 : e, ease((t - from - (furry ? [1, 2, 3, 4, 0] : [0, 1, 2, 3])[i] * gap) / .07))) : null; if (right.each) { pose(right); for (let i = 0; i < right.toes.length; i++) if (past(from + i * gap)) say('claw_tick', 1, .9 + .07 * i); } if (furry && past(2.05)) say('claw_out', .6, .8); for (const s of look.strokes || []) if (past(s)) say('claw_whet', 1, s === look.strokes[0] ? 1 : 1.08); done = t;
  }; g._itemInspectEnd = () => { doing = ''; right.each = null; };
  g._tick = dt => {
    const step = Math.min(dt, .05); if (!(step > 0)) return;
    if (driven > 0) driven--; else { doing = ''; still += step; const k = 1 - Math.exp(-step * 15), knead = still > 6 ? (still - 6) % 7.5 : 9, P_ = both[Math.floor((still - 6) / 7.5) & 1]; for (const P of both) { P.each = null; for (let j = 0; j < 9; j++) P.now[j] += (REST[j] - P.now[j]) * k; if (P === P_ && knead < 1.1) { const u = Math.sin(knead / 1.1 * Math.PI) ** 2; P.now[7] += (.95 - P.now[7]) * u; P.now[6] += (1 - P.now[6]) * u; } } }
    // with every step one goes forward, and the other one back
    const stride = armSwing.move * (1 - armSwing.air) * (1 - armSwing.slide) * (doing ? .25 : 1), s = Math.sin(armSwing.phase) * stride;
    for (const P of both) { pose(P); if (!doing) { P.hand.position.z -= s * P.side * .030; P.hand.position.y += Math.max(0, s * P.side) * .020; } T1.copy(P.hand.position); T2.subVectors(T1, P.last).divideScalar(step).multiplyScalar(-.0016); P.last.copy(T1); P.hand.updateMatrix(); T2.applyQuaternion(T_.copy(P.hand.quaternion).invert()); if (T2.length() > .0065) T2.setLength(.0065); if (P.sway) { P.lag.lerp(T2, 1 - Math.exp(-step * 22)); P.sway.value.copy(P.lag); } }
    draw(step);
  };
  g._calm = () => { doing = ''; driven = 0; still = 0; for (const P of both) { P.now = [...REST]; P.each = null; P.lag.set(0, 0, 0); lift(P); pose(P); } streaks.visible = lines = false; };
  g._paws = both; g._pose = () => both.forEach(pose); g._place = place;
  for (const P of both) pose(P);
  g._hands = { rear: right.hand, front: left.hand, rearHome: right.hand.position.clone(), frontHome: left.hand.position.clone(), rearRot: right.hand.rotation.clone(), frontRot: left.hand.rotation.clone(), gripAt: right.hand.position.clone(), single: false, pistolish: false };
  g._equipmentHands = g._greebled = g._handDetailed = g._armsDone = true; g._heldItem = null; g.userData.realismDetailed = g.userData.noWrap = true; g._placesItself = g.userData.pair = true; g._own = [new THREE.Object3D()]; g.add(g._own[0]); g.position.copy(HOME);
  // What others see on somebody's hands: the claws, all the way out, along the arm; or a paw without its hairs. (One of them: the other hand gets the mirror image, armRemoteMesh)
  left.hand.userData.noWorld = true; right.now = [...REST]; right.now[6] = 1; right.now[7] = .3; right.now[8] = 0; pose(right); right.hand.rotation.set(0, 0, 0); let seen = null;
  if (furry) { const geo = new THREE.BufferGeometry(); for (const [name, list, n] of [['position', PAW.p, 3], ['normal', PAW.n, 3], ['uv', PAW.uv, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, n)); geo.setIndex(PAW.ix); seen = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: _catCoatMap() })); seen.userData.noSmooth = true; right.hand.add(seen); for (const { horn } of right.toes) horn.userData.noWorld = false; }
  right.hand.scale.setScalar(1.45); rememberRest(g); right.hand.scale.setScalar(1); if (seen) seen.visible = false;      // (so large that they are to be seen across a room)
  right.now = [...REST]; both.forEach(pose); return g;
}
for (const [kind, { secs }] of [['catclaws', CAT_MOVES.whet], ['catpaws', CAT_MOVES.look]]) ITEM_INSPECT[kind] = { ms: secs * 1000, beats: [], keys: [_MS(.5, [0, 0, 0], [0, 0, 0]), _MS(.999, [0, 0, 0], [0, 0, 0])] };

// ── What they leave behind ──
//   PVP_CLAWS.goes(way)          a blow begins: 1 the right one, -1 the left one, 0 both, 2 upwards. So whoever it hits is scratched that way
//   PVP_CLAWS.swept(way, hard)   a paw has gone across. If nobody was there but a wall is within reach, there are four furrows in it, for a while
//   PVP_CLAWS.landed()           the pounce has come down: both paws have torn up the ground in front of you
//   PVP_CLAWS.slash(at, way)     four quick cuts across somebody, seen from where you are
//   PVP_CLAWS.tick(dt)  .clear()  .count
window.PVP_CLAWS = (() => {
  'use strict';
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), all = [], MOST = 16, STAYS = 7, SHAPE = new THREE.PlaneGeometry(1, 1), A = V(), B = V(), C = V(), M = new THREE.Matrix4(); let way = 1;
  // Four strokes side by side, the middle ones longer, each of them thin at both ends. They run from above to below in a twentieth of a second. In a wall they are furrows: dark, frayed, one lip of them in the light
  const FRAG = `varying vec2 u;uniform float t,seed,wall,fade;float h(float x){return fract(sin(x*127.1+seed*311.7)*43758.5);}
    float n(float x,float k){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i+k),h(i+1.+k),f);}
    void main(){float head=1.15-2.4*min(1.,t/.055),deep=0.,lip=0.;
      for(int i=0;i<4;i++){float f=float(i),o=f-1.5,long_=.98-.15*o*o*.5-.10*h(f),y=u.y/long_,w=(.058+.022*h(f+3.))*pow(max(0.,1.-y*y),.62)*mix(1.,.62,step(.0,-u.y)*-u.y),x=o*.41+.05*(h(f+7.)-.5)+.17*u.y*u.y-.07;
        if(wall>.5){x+=.030*(n(u.y*22.,f*17.)-.5);w*=.72+.56*n(u.y*31.,f*29.+5.);}
        float d=(u.x-x)/max(w,.0005),on=step(head,u.y)*step(abs(y),1.);deep=max(deep,on*smoothstep(1.,.55,abs(d)));lip=max(lip,on*smoothstep(.75,1.05,d)*smoothstep(1.75,1.15,d));}
      vec4 c=wall>.5?mix(vec4(1.,.96,.88,lip*.42),vec4(.055,.045,.045,.84),deep):vec4(mix(vec3(.30,.16,.10),vec3(1.,.985,.95),deep),max(deep,lip*.6));
      c.a*=fade;if(c.a<.01)discard;gl_FragColor=c;}`;
  function one() {
    let o = all.find(x => x.t >= x.life); if (!o && all.length < MOST) { const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { t: { value: 0 }, seed: { value: 0 }, wall: { value: 0 }, fade: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FRAG }), mesh = new THREE.Mesh(SHAPE, mat); mesh.raycast = () => {}; mesh.name = 'claws'; mesh.userData.noSmooth = true; mesh.matrixAutoUpdate = false; scene.add(mesh); all.push(o = { mesh, u: mat.uniforms, t: 9, life: 0 }); }
    return o || all.reduce((a, b) => b.t / b.life > a.t / a.life ? b : a);
  }
  // at, facing `out`, the strokes running down along `down`
  function put(at, out, down, size, wall, life) { const o = one(); A.copy(out).normalize(); B.copy(down).addScaledVector(A, -down.dot(A)); if (B.lengthSq() < 1e-5) B.set(0, 0, 1).addScaledVector(A, -A.z); B.normalize().negate(); C.crossVectors(B, A); M.makeBasis(C.multiplyScalar(size), B.multiplyScalar(size * 1.15), A); o.mesh.matrix.copy(M).setPosition(at); o.mesh.matrixWorldNeedsUpdate = o.mesh.visible = true; Object.assign(o, { t: 0, life, wall, at: at.clone(), out: out.clone().normalize(), look: .4 }); o.u.wall.value = wall ? 1 : 0; o.u.seed.value = Math.random() * 40; o.u.t.value = 0; o.u.fade.value = 1; o.mesh.renderOrder = wall ? 1 : 6; return o; }
  // which way a stroke goes, as you see it
  const stroke = w => { const right = V(1, 0, 0).applyQuaternion(camera.quaternion), up = V(0, 1, 0).applyQuaternion(camera.quaternion); return w === 2 ? up.addScaledVector(right, -.12) : right.multiplyScalar(-w * .85).addScaledVector(up, -1); }, ways = w => w ? [w] : [1, -1];
  function before(reach) {                          // the first thing in front of you that is not alive
    const from = camera.position, dir = V(0, 0, -1).applyQuaternion(camera.quaternion), ray = new THREE.Ray(from, dir); let far = reach, found = null; for (const box of wallsAlong(from.x, from.z, from.x + dir.x * reach, from.z + dir.z * reach)) { const p = ray.intersectBox(box, A); if (!p) continue; const d = p.distanceTo(from); if (d < far && d > .05) { far = d; found = { at: p.clone(), out: boxFaceNormal(box, p).clone() }; } }
    const floor = dir.y < -.05 ? (playerFeetY() - from.y) / dir.y : 9; if (floor > 0 && floor < far) found = { at: from.clone().addScaledVector(dir, floor), out: V(0, 1, 0) }; return found;
  }
  function chips(at, out, down, n) { for (let i = 0; i < n; i++) { const v = out.clone().multiplyScalar(.7 + Math.random() * 1.6).addScaledVector(down, .8 + Math.random() * 1.8).add(V(Math.random() - .5, Math.random() - .3, Math.random() - .5)); PVP_SPECKS.add('chip', { at: at.clone().addScaledVector(out, .02).add(V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(.22)), v, fall: 24, size: .012 + .016 * Math.random(), color: [0xd9d3c8, 0xa8a196, 0x7f7a72][i % 3], life: .45, spin: 14, hold: .7 }); } }
  function furrow(hit, w, size) { const down = stroke(w); put(hit.at.clone().addScaledVector(hit.out, .006), hit.out, down, size, true, STAYS); chips(hit.at, hit.out, down.normalize(), 7); }
  function swept(w, hard = false) { if (!hard && !fistStrike) return; const hit = before(2.1); if (!hit) return; for (const e of ways(w)) furrow(hit, e, hard ? .62 : .46); playSoundEvent('claw_wall', { volume: hard ? 1.1 : .9, minGap: 40 }); }
  function landed() { const f = V(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize(), r = V(-f.z, 0, f.x), y = playerFeetY(); for (const s of [-1, 1]) { const at = camera.position.clone().setY(y + .012).addScaledVector(f, 1.15).addScaledVector(r, s * .42); put(at, V(0, 1, 0), f.clone().multiplyScalar(-1).addScaledVector(r, -s * .22), .74, true, STAYS); chips(at, V(0, 1, 0), f.clone().multiplyScalar(-1), 9); } playSoundEvent('claw_wall', { volume: 1.2, pitch: .8, minGap: 40 }); }
  function slash(at, w = way, size = .62) { const eye = V().subVectors(camera.position, at), far = eye.length(), out = eye.clone().normalize(); for (const e of ways(w)) put(at.clone().addScaledVector(out, Math.min(.42, far * .5)), out, stroke(e), size, false, .30); }
  function tick(dt) { for (const o of all) { if (o.t >= o.life) continue; o.t += dt; const left = o.life - o.t; o.u.t.value = o.t; o.u.fade.value = Math.max(0, Math.min(1, left / (o.wall ? 1.6 : .20))); if (o.wall && (o.look -= dt) <= 0) { o.look = .4; const { at, out } = o; if (out.y < .5 && openLine(at.x + out.x * .3, at.y, at.z + out.z * .3, at.x - out.x * .4, at.y, at.z - out.z * .4)) o.t = o.life; } if (o.t >= o.life) o.mesh.visible = false; } }      // (what it was in is gone: so are they)
  const clear = () => { for (const o of all) { o.t = o.life; o.mesh.visible = false; } };

  HIT_STYLES.claws = { hits(at, onTarget) { if (!onTarget) return; slash(at); playSoundEvent('claw_hit', { volume: 1, minGap: 40, position: at }); }, glow: '#fff4e4', fill: '#ffffff', hit: 0xffffff, miss: 0xe9e0d0, screen: 'rgba(255,240,220,0.10)', num: '#ffffff', numShadow: '0 0 7px #c2571a, 0 0 3px #3a1a08, -1px -1px 0 #3a1a08, 1px 1px 0 #3a1a08', scramble: '0123456789' };
  // Knocked off, the way a cat does it with a cup on a table: they go spinning away to the side the paw went, as far as there is room, bounce, and lie there
  function end(mesh, id, c, killerId) {
    const away = _fromKiller(mesh, killerId), side = V(away.z, 0, -away.x), p = mesh.position, w = killerId === myId ? (way === -1 ? -1 : 1) : Math.random() < .5 ? 1 : -1, roomFor = d => { let far = 4.8; while (far > .3 && !openLine(p.x, p.y + .8, p.z, p.x + d.x * (far + .8), p.y + .8, p.z + d.z * (far + .8))) far -= .3; return far; };
    let aside = null, room = 0; for (const [s, a] of [[w, 1], [-w, 1], [w * .3, 1], [w, .1]]) { const d = side.clone().multiplyScalar(s).addScaledVector(away, a).normalize(), far = roomFor(d); if (far > room + 1.2 || !aside) { aside = d; room = far; } }      // (to the side the paw went, unless there is a wall)
    const turn = mesh.rotation.y, FLY = .52, SLIDE = .55, all_ = FLY + SLIDE + .75, MIDDLE = .95, q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); let down = false; slash(p.clone().setY(p.y + 1.1), 0, .80);
    _finisherDrive(mesh, id, all_ * 1000, (t, dt, st) => { const s = t * all_, f = Math.min(1, s / FLY), l = Math.max(0, Math.min(1, (s - FLY) / SLIDE)), slow = 1 - (1 - l) ** 2, hop = s < FLY ? 4 * f * (1 - f) * .80 : l < .5 ? 4 * (l * 2) * (1 - l * 2) * .15 : 0;
      e.set((Math.PI / 2 - .05) * ease(f * 1.25), turn + w * (7.4 * f + 2.2 * slow), 0); q.setFromEuler(e); mesh.rotation.copy(e); mesh.position.copy(st.p).addScaledVector(aside, room * (.76 * f + .24 * slow)).sub(B.set(0, MIDDLE, 0).applyQuaternion(q)); mesh.position.y += MIDDLE + (.17 - MIDDLE) * ease(f) + hop;      // (it turns about its middle, not about its feet)
      if (f >= 1 && !down) { down = true; playSoundEvent('melee_impact', { material: 'generic', position: mesh.position, volume: .7, minGap: 60 }); } });
  }
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  whenLooks('skins', () => { FINISHER_MOVES.claws = end; SKIN_ENDS.claws = { move: 'claws', color: 0xffb26b, title: 'SWATTED' }; });
  return { goes(w) { way = w; }, swept, landed, slash, tick, clear, get count() { return all.filter(o => o.t < o.life).length; } };
})();
