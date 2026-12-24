// AIRDROPS in King of the Hill, alone and in squads. A plane passes, a crate comes down under a parachute where its coloured smoke already stands, and
// whoever gets there first has what is inside, by walking up to it. Red: a strong gun with so many rounds, then your own is back in your hands. Blue: full
// health, and armour worth as much again. Gold, seldom: both.
//
//   PVP_AIRDROP.absorb(damage)   true: your armour took it (game/hud.js asks before a hit reaches your health)
//   PVP_AIRDROP.now()            what is in the air and on the ground, for the checks
//   bot._errand                  { x, z }: the crate a bot is on its way to. bot-ways.js sends it there, bot-brain.js lets far enemies be meanwhile
//
// Only against bots: with other real players every page would have to drop the same crate at the same moment.
window.PVP_AIRDROP = (() => {
'use strict';
const FIRST = 25, EVERY = 45, AT_ONCE = 2;                      // seconds from GO! to the first and from one to the next; how many at a time
const RUN_IN = 3, HIGH = 70, FALLS = 8.5;                       // seconds you hear the plane before it lets go; metres up; metres a second
const REACH = 2.8, BOT_OPENS = 2.5, OPEN = 4.5, WAITS = 75;       // how near opens it; seconds a bot needs; seconds it lies there open, and unopened
const RUNNERS = 5, FROM = 90, LIKED = 85;                       // how many bots go for it, from how far; how far from you it likes to land
const KINDS = {
  gun: { color: 0xff4d3d, css: '#ff8375', icon: 'gun', says: 'A strong gun! Run to the red smoke' },
  armour: { color: 0x2f9bff, css: '#7cc4ff', icon: 'shield', says: 'Health and armour! Run to the blue smoke' },
  gold: { color: 0xffbe2e, css: '#ffd35c', icon: 'crown', says: 'A strong gun and armour! Run to the golden smoke' },
};
const GUNS = { minigun: 250, m4a1_arena: 120, rpg: 8, grenade_launcher: 18, storm_bloom: 30 };       // and how many rounds come with it
const BOT_GUN = 'm4a1_arena';                                   // (what a bot gets. With a minigun they hit you a third as often as with their own)
let S = null;                                                   // this match: its clock, its crates, your armour, the gun you have on loan

I18N.add({
  'AIRDROP': '空投', 'AIRDROP IS COMING · {n} m': '空投来了 · {n} 米', 'AIRDROP · {n} m': '空投 · {n} 米', 'Get out to open it': '下来就能打开',
  'A strong gun! Run to the red smoke': '里面是强武器！跑去红烟那里', 'Health and armour! Run to the blue smoke': '里面是满血和护甲！跑去蓝烟那里',
  'A strong gun and armour! Run to the golden smoke': '强武器和护甲都有！跑去金烟那里',
  '{name} got the airdrop': '{name} 抢走了空投', '{gun} · {n} rounds': '{gun} · {n} 发', '{gun} · {n} rounds + armour': '{gun} · {n} 发 + 护甲', 'Full health and armour': '满血，还有护甲', 'Out of rounds: your own gun again': '打完了，换回自己的枪',
  'YOUR ARMOUR IS GONE': '护甲用完了',
});
Object.assign(EVENT_SOUNDS, {
  plane_over: { db: -25, on: 'cue', make: s => {                // it comes, it is over you, it goes
    for (let i = 0; i < 12; i++) { const level = Math.sin(Math.PI * (i + 1) / 13); s.tone(i * .4, .8, 96 - i, 94 - i, .3 * level, 'sawtooth'); s.tone(i * .4, .8, 145 - i, 142 - i, .14 * level, 'sawtooth'); }
    s.noise(0, 5.2, .16, 'lowpass', 520, .7, 2.2, 1);
  } },
  crate_lands: { db: -23, on: 'boom', make: s => { s.tone(0, .28, 92, 36, .5, 'sine'); s.noise(0, .22, .4, 'lowpass', 520, .7); s.clack(.02, .3, 620); } },
  crate_opens: { db: -23, on: 'cue', make: s => { s.clack(0, .5, 900); [523, 659, 784, 1047].forEach((hz, i) => s.tone(.07 + i * .07, .4, hz, hz, .2, 'triangle')); } },
  gold_crate: { db: -22, on: 'cue', make: s => { [784, 988, 1175, 1568, 1175, 1568].forEach((hz, i) => { s.tone(i * .11, .5, hz, hz, .2, 'triangle'); s.tone(i * .11, .5, hz / 2, hz / 2, .1, 'sine'); }); } },
});

// ── What it looks like ─────────────────────────────────────────────────────────────────────────
// Four things to draw for a crate: the box, its lid, the parachute and the smoke. Two that are alike share all of it, and what has been used waits for the next.
const spare = { gun: [], armour: [], gold: [] }, looks = {}, UP = new THREE.Vector3(0, 1, 0), DARK = .03;
let smokeDrift = null, plane = null;
const block = (w, h, d, x, y, z, flat) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z); if (flat) g.attributes.uv.array.fill(DARK); return { geometry: g, matrix: new THREE.Matrix4() }; };
function side(kind) {                                           // steel in its colour, a dark frame with bolts, and a sign that says what is in it
  return paintedTexture(256, 160, (g, w, h) => {
    const hex = '#' + kind.color.toString(16).padStart(6, '0');
    g.fillStyle = '#23262d'; g.fillRect(0, 0, w, h);
    g.fillStyle = hex; g.fillRect(16, 16, w - 32, h - 32);
    g.fillStyle = 'rgba(0,0,0,.16)'; for (let x = 46; x < w - 20; x += 30) g.fillRect(x, 16, 4, h - 32);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(16, 16, w - 32, 7);
    g.fillStyle = '#8b919c'; for (const x of [8, w - 8]) for (const y of [8, h / 2, h - 8]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, 50, 0, 7); g.fill();
    g.translate(w / 2 - 36, h / 2 - 36); g.scale(3, 3); g.strokeStyle = '#23262d'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; g.stroke(PVP_ICON.path(kind.icon));
  });
}
function canopy(kind) {                                         // eight strips, every other one in its colour, and the lines down to the box
  const g = new THREE.SphereGeometry(3.1, 16, 5, 0, Math.PI * 2, 0, Math.PI * .46).scale(1, .72, 1).toNonIndexed(), at = g.attributes.position, paint = new Float32Array(at.count * 3), c = new THREE.Color();
  for (let i = 0; i < at.count; i += 3) {
    const x = at.getX(i) + at.getX(i + 1) + at.getX(i + 2), z = at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2), strip = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 4));
    c.setHex(strip % 2 ? 0xffffff : kind.color); for (let k = 0; k < 3; k++) c.toArray(paint, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  const lift = new THREE.Matrix4().makeTranslation(0, 4.4, 0), parts = [{ geometry: g, matrix: lift }], rope = new THREE.Color(0x2a2d33);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, from = new THREE.Vector3(Math.cos(a) * .7, 1.1, Math.sin(a) * .5), way = new THREE.Vector3(Math.cos(a) * 3.05, 4.7, Math.sin(a) * 3.05).sub(from);
    parts.push({ geometry: new THREE.CylinderGeometry(.018, .018, way.length(), 3), tint: rope, matrix: new THREE.Matrix4().compose(from.addScaledVector(way, .5), new THREE.Quaternion().setFromUnitVectors(UP, way.clone().normalize()), new THREE.Vector3(1, 1, 1)) });
  }
  return PVP_DRAW.join(parts, { color: true });
}
// A pillar of smoke, sixty metres high: it winds and swells on its way up, soft at its sides and thinner the higher it gets, and turns slowly, so that it
// seems to rise. No fog on it: it is there to be seen from everywhere, but not to blind you when you stand in it.
function pillar() {
  const g = new THREE.CylinderGeometry(1, 1, 60, 14, 30, true).translate(0, 30, 0), at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), r = (.8 + Math.pow(y / 60, .7) * 4.2) * (1 + .2 * Math.sin(y * .62)), off = Math.min(1, y / 12) * .9;
    at.setXYZ(i, at.getX(i) * r + Math.sin(y * .21) * off, y, at.getZ(i) * r + Math.cos(y * .17) * off);
  }
  g.computeVertexNormals(); return g;
}
function smokeLook(color) {
  smokeDrift ||= paintedTexture(128, 256, (g, w, h) => {
    g.fillStyle = 'rgba(205,205,205,.42)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {                              // puffs, light on top and dark below
      const x = i * 47 % w, y = i * 83 % h, r = 12 + i * 7 % 24;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) for (const [down, tone] of [[r * .35, '150,150,150'], [-r * .2, '255,255,255']]) {
        const f = g.createRadialGradient(x + dx, y + dy + down, 0, x + dx, y + dy + down, r);
        f.addColorStop(0, `rgba(${tone},.6)`); f.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = f; g.fillRect(x + dx - r, y + dy + down - r, r * 2, r * 2);
      }
    }
  }, [2, 3]);
  const m = new THREE.MeshBasicMaterial({ map: smokeDrift, color, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, fog: false });
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vHigh; varying vec3 vN; varying vec3 vV;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = uv.y; vN = normalMatrix * normal; vV = -(modelViewMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = 'varying float vHigh; varying vec3 vN; varying vec3 vV;\n' + s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.a *= pow(abs(dot(normalize(vN), normalize(vV))), 1.6) * smoothstep(.01, .06, vHigh) * pow(1. - vHigh, 1.3) * smoothstep(4., 18., length(vV));');
  };
  return m;
}
function look(name) {
  if (looks[name]) return looks[name];
  const kind = KINDS[name], corners = [-1, 1].flatMap(x => [-1, 1].map(z => block(.2, 1.12, .2, x * .82, .56, z * .57, true)));
  return looks[name] = {
    steel: new THREE.MeshLambertMaterial({ map: side(kind), vertexColors: true }), cloth: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), smoke: smokeLook(kind.color),
    box: PVP_DRAW.join([block(1.6, 1, 1.1, 0, .56, 0), ...corners], { uv: true, color: true }), lid: PVP_DRAW.join([block(1.7, .16, 1.2, 0, .08, 0), block(1.86, .1, .16, 0, .1, 0, true)], { uv: true, color: true }),
    canopy: canopy(kind), pillar: (looks.pillar ||= pillar()),
  };
}
function build(name) {
  const L = look(name), g = new THREE.Group(), add = (shape, paint, to = g) => { const m = new THREE.Mesh(shape, paint); m.userData.noSmooth = true; m.raycast = () => {}; to.add(m); return m; };
  const crate = add(L.box, L.steel), lid = add(L.lid, L.steel, crate), chute = add(L.canopy, L.cloth), smoke = add(L.pillar, L.smoke, scene);
  crate.castShadow = true; smoke.renderOrder = 2; g.visible = smoke.visible = false; scene.add(g);
  return { g, crate, lid, chute, smoke };
}
function buildPlane() {                                         // from below: a fat body, long wings with four engines, a tail
  const steel = new THREE.Color(0x6d7683), dark = new THREE.Color(0x343941), part = (w, h, d, x, y, z, tint = steel) => ({ ...block(w, h, d, x, y, z), tint });
  const engines = [-9, -4.5, 4.5, 9].flatMap(x => [part(1.1, 1.1, 3, x, .6, -1.6, dark), part(3, .12, .12, x, .6, -3.2, dark)]);
  plane = new THREE.Mesh(PVP_DRAW.join([part(3, 3, 17, 0, 0, 0), part(2.2, 1.9, 3.4, 0, -.2, -9.6), part(27, .4, 3.4, 0, 1.2, -1), part(10, .35, 2.4, 0, .9, 8), part(.4, 4.2, 3, 0, 3, 8), part(2.2, .3, 4, 0, -1.6, 5.6, dark), ...engines], { color: true }),
    new THREE.MeshLambertMaterial({ vertexColors: true }));
  Object.assign(plane.userData, { noSmooth: true }); plane.visible = false; plane.raycast = () => {}; scene.add(plane);
}

// ── Where it comes down ────────────────────────────────────────────────────────────────────────
// On open, level ground that stays dry for the next minute, with nothing over it; about ten seconds' run from you (or from whom you watch), by a way that is
// neither cliff nor sea; and the longer the match, the more it pulls you to the middle.
function steep(land, x, z, by) { const y = land(x, z); return Math.max(Math.abs(land(x + by, z) - y), Math.abs(land(x - by, z) - y), Math.abs(land(x, z + by) - y), Math.abs(land(x, z - by) - y)) / by; }
// How many metres of the straight way there have a wall, a cliff or the sea across them. None: you can simply run.
function badWay(land, x, z, to) {
  const n = Math.ceil(Math.hypot(to.x - x, to.z - z)); let bad = 0;
  for (let i = 1; i < n; i++) {
    const px = x + (to.x - x) * i / n, pz = z + (to.z - z) * i / n, y = land(px, pz);
    if (land.deep?.(px, pz) || wallsAt(px, pz).some(c => c.max.y > y + .9 && c.min.y < y + 1.6 && px > c.min.x - .38 && px < c.max.x + .38 && pz > c.min.z - .38 && pz < c.max.z + .38)) bad++;
  }
  return bad;
}
function freeSpot(land, b, x, z) {
  if (Math.abs(x) > b.halfX - 14 || Math.abs(z) > b.halfZ - 14 || !floorExistsAt(x, z) || land.unsafe?.(x, z, WAITS) || steep(land, x, z, 1.5) > .42) return false;
  const y = land(x, z);
  for (const dx of [-2.5, 0, 2.5]) for (const dz of [-2.5, 0, 2.5]) if (wallsAt(x + dx, z + dz).some(c => c.max.y > y + 1.3 && x > c.min.x - 2.5 && x < c.max.x + 2.5 && z > c.min.z - 2.5 && z < c.max.z + 2.5)) return false;
  return !land.loose.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < r + 1.5) && !S.crates.some(c => Math.hypot(c.x - x, c.z - z) < 40);
}
function pickSpot() {
  const land = MAP_TERRAIN[activeMapName] || (() => 0), b = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect(), { x: mx, z: mz } = camera.position, pull = Math.min(1, S.sent.length * .12);
  land.loose ||= looseThings(land, b);
  let best = null;
  for (let tries = 0, found = 0; tries < 500 && found < 30; tries++) {
    const a = Math.random() * Math.PI * 2, far = 45 + Math.random() * 90, x = mx + Math.sin(a) * far, z = mz + Math.cos(a) * far;
    if (!freeSpot(land, b, x, z)) continue;
    found++;
    const bad = Math.abs(far - LIKED) + pull * (Math.hypot(x, z) - Math.hypot(mx, mz)) + badWay(land, mx, mz, { x, z }) * 8;
    if (!best || bad < best.bad) best = { bad, x, z, y: land(x, z) };
  }
  return best;
}

// ── A crate, from the plane to the ground ──────────────────────────────────────────────────────
function nextKind() {                                           // the first is a gun; never three alike in a row; gold about one time in seven, and by the eighth at the latest
  const had = S.sent, n = had.length, last = had[n - 1];
  if (!n) return 'gun';
  const since = n - had.lastIndexOf('gold');
  if (since > 7 || since > 2 && Math.random() < .16) return 'gold';
  return n > 1 && last === had[n - 2] || Math.random() < .75 ? (last === 'gun' ? 'armour' : 'gun') : last === 'gun' ? 'gun' : 'armour';
}
function send(name = nextKind()) {
  const spot = pickSpot();
  if (!spot) return false;                                      // (you are out at sea)
  const kind = KINDS[name], m = spare[name].pop() || build(name), a = Math.random() * Math.PI * 2, land = MAP_TERRAIN[activeMapName] || (() => 0);
  S.sent.push(name); S.lastSent = S.t;
  const { x, y, z } = spot, slope = new THREE.Vector3(land(x - 1, z) - land(x + 1, z), 2, land(x, z - 1) - land(x, z + 1)).normalize();
  S.crates.push({ name, kind, m, x, y, z, up: HIGH, at: S.t, landed: 0, opened: 0, waited: 0, way: { x: Math.sin(a), z: Math.cos(a) }, lies: new THREE.Quaternion().setFromUnitVectors(UP, slope), goal: { x, z }, puff: 0, far: 0 });
  saidAt = -1;                                                  // (how far it is, at once)
  m.smoke.position.set(x, y - .5, z); m.smoke.scale.set(.01, 1, .01); m.smoke.visible = true;
  m.g.position.set(x, y + HIGH, z); m.g.quaternion.identity(); m.crate.visible = true; m.crate.position.y = 0; m.lid.position.set(0, 1.06, 0); m.lid.rotation.set(0, 0, 0); m.chute.visible = true; m.chute.scale.set(1, 1, 1); m.chute.position.set(0, 0, 0);
  playSoundEvent('plane_over', { volume: name === 'gold' ? 1.3 : 1 });
  if (name === 'gold') playSoundEvent('gold_crate');
  showAnnouncement('AIRDROP', kind.says, kind.css, 3600);
  return true;
}
const puff = (c, n, how) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = Math.random(); PVP_SPECKS.add('puff', { at: { x: c.x + Math.sin(a) * s, y: c.y + .3, z: c.z + Math.cos(a) * s }, v: { x: Math.sin(a) * how.out, y: how.up * (.5 + s), z: Math.cos(a) * how.out }, ...how }); } };
function lands(c) {
  c.landed = S.t; c.m.g.position.y = c.y; c.m.g.quaternion.copy(c.lies);
  puff(c, 14, { out: 4, up: 1.2, size: .8, color: 0xcdbd9d, alpha: .5, life: 1.1, grow: 2.6 });
  playSoundEvent('crate_lands', { position: c.m.g.position });
}
function callBots(c) {                                          // the nearest few who can walk there come for it; your own squad leaves it to you
  const land = MAP_TERRAIN[activeMapName] || (() => 0), near = gameBots.filter(b => !b.dead && !b._driving && !b._errand && !b.think && !window.PVP_SQUAD?.same(b.id, myId)).map(b => [b, Math.hypot(b.x - c.x, b.z - c.z)]).filter(([, d]) => d < FROM);
  let going = 0;
  for (const [b] of near.sort((a, b) => a[1] - b[1])) if (going < RUNNERS && badWay(land, b.x, b.z, c) < 8) { going++; b._errand = c.goal; b._quest = null; b._lookUntil = 0; }
  c.called = true;
}
const callOff = c => { for (const b of gameBots) if (b._errand === c.goal) { b._errand = null; b._quest = null; } };
function move(c, dt) {
  const { m, kind } = c, age = S.t - c.at, gone = c.opened ? S.t - c.opened - OPEN : c.landed ? S.t - c.landed - WAITS : -9, thin = Math.max(.01, Math.min(1, age / 1.5, -gone));
  if (gone > 0) return false;
  m.smoke.scale.set(thin, 1, thin); m.smoke.rotation.y += dt * .5;
  if (age < RUN_IN + 5) { const d = (age - RUN_IN) * 62; plane.visible = true; plane.position.set(c.x + c.way.x * d, c.y + HIGH + 6, c.z + c.way.z * d); plane.rotation.y = Math.atan2(-c.way.x, -c.way.z); } else if (c.at === S.lastSent) plane.visible = false;
  m.g.visible = age > RUN_IN;
  if (age <= RUN_IN) return true;
  if (!c.landed) {
    c.up -= FALLS * dt; const sway = Math.min(1, c.up / 12);
    m.g.position.y = c.y + c.up; m.g.rotation.set(Math.sin(S.t * 1.3) * .09 * sway, S.t * .25, Math.cos(S.t * 1.7) * .09 * sway);
    if (!c.called && c.up < FALLS * 4) callBots(c);
    if (c.up <= 0) lands(c);
  } else {
    const t = S.t - c.landed;                                   // the parachute falls in on itself beside the box
    if (t < 1.4) { const k = Math.min(1, t / 1.1); m.chute.scale.set(1 + k * .25, 1 - k * .93, 1 + k * .25); m.chute.position.set(k * 2.6, 0, k * .8); } else if (m.chute.visible) m.chute.visible = false;
  }
  const near = Math.hypot(camera.position.x - c.x, camera.position.z - c.z);
  if ((c.puff -= dt) < 0 && near > 8 && near < 130) { c.puff = .11; puff(c, 1, { out: .5, up: 3.4, size: .55, color: kind.color, alpha: .55 * thin, life: 2.2, grow: 4 }); }
  if (c.opened) {                                               // the lid flies off to the side; at the end the box goes into the ground
    const t = S.t - c.opened, k = Math.min(t, .75);
    m.lid.position.set(k * 2.4, Math.max(.05, 1.06 + 5 * k - 8.5 * k * k), k * .9); m.lid.rotation.z = -k * 8.38;
    if (gone > -1) m.crate.position.y = -(1 + gone) * 1.3;
  }
  return true;
}
function putAway(c) { callOff(c); c.m.g.visible = c.m.smoke.visible = false; spare[c.name].push(c.m); }

// ── Who gets it ────────────────────────────────────────────────────────────────────────────────
const youAt = c => Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < REACH && Math.abs(playerFeetY() - c.y) < 3;
function whoOpens(c, dt) {
  if (!isDead && !pilotedVehicle && youAt(c)) { opens(c); return; }
  const bot = gameBots.find(b => b._errand === c.goal && !b.dead && Math.hypot(b.x - c.x, b.z - c.z) < REACH + .6);
  c.waited = bot ? c.waited + dt : 0;
  if (c.waited > BOT_OPENS) opens(c, bot);
}
function opens(c, bot) {
  c.opened = S.t; callOff(c);
  puff(c, 12, { out: 2.4, up: 5, size: .5, color: c.kind.color, alpha: .8, life: 1, grow: 2.2, glow: true });
  for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, s = 1.5 + Math.random() * 3; PVP_SPECKS.add('chip', { at: { x: c.x, y: c.y + 1, z: c.z }, v: { x: Math.sin(a) * s, y: 4 + Math.random() * 5, z: Math.cos(a) * s }, size: .09, color: i % 3 ? c.kind.color : 0xffffff, life: 1.1, fall: 13, spin: 9, hold: .7 }); }
  playSoundEvent(c.name === 'gold' && !bot ? 'gold_crate' : 'crate_opens', bot ? { position: c.m.g.position, volume: .8 } : {});
  if (bot) { strengthen(bot, c.name); showAnnouncement(I18N.t('{name} got the airdrop', { name: players[bot.id]?.name || 'Bot' }), '', c.kind.css, 2600); return; }
  if (c.name !== 'gun') { healMe(9999); S.armour = matchMaxHp(); showArmour(); }
  const id = c.name !== 'armour' && lend(), gun = id && I18N.t(displayWeaponName(WEAPONS[S.lent.idx]));
  S.got = { text: gun ? I18N.t(c.name === 'gold' ? '{gun} · {n} rounds + armour' : '{gun} · {n} rounds', { gun, n: GUNS[id] }) : I18N.t('Full health and armour'), kind: c.kind, until: S.t + 3 };
}
function strengthen(bot, name) {
  bot.hp = bot.maxHp || 300; if (players[bot.id]) players[bot.id].hp = bot.hp;
  if (name === 'armour') return;
  const { weaponId, primaryId, secondaryId } = bot;
  bot._ownGuns ||= { weaponId, primaryId, secondaryId }; giveBot(bot, BOT_GUN); armRemoteMesh(remoteMeshes[bot.id], BOT_GUN);
}
// The gun on loan takes the place of your first one until its last round is gone, or you are.
function lend() {
  const id = S.guns.find(g => WEAPONS[selectedPrimaryIdx]?.id !== g && WEAPONS[selectedSecondaryIdx]?.id !== g), idx = WEAPONS.findIndex(w => w.id === id), mag = Math.min(WEAPONS[idx].mag, GUNS[id]);
  S.guns.push(...S.guns.splice(S.guns.indexOf(id), 1));       // (the others first, the next time)
  match.broughtKit ||= { primary: selectedPrimaryIdx, secondary: selectedSecondaryIdx, melee: selectedMeleeIdx, support: selectedSupportIdx };      // (what you go home with: cleanMatch)
  S.lent = { own: S.lent?.own ?? selectedPrimaryIdx, kept: S.lent?.kept || { ...weaponAmmo[selectedPrimaryIdx] }, idx, held: true };
  selectedPrimaryIdx = idx; weaponAmmo[idx] = { ammo: mag, reserve: GUNS[id] - mag };
  takeSlot('primary');
  return id;
}
function giveBack() {
  const { own, kept, idx, held } = S.lent; S.lent = null;
  if (selectedPrimaryIdx !== idx) return;                       // (chosen something else meanwhile)
  selectedPrimaryIdx = own; weaponAmmo[own] = kept;
  if (isDead) return;
  if (held) takeSlot('primary'); else updateWeaponSelector();   // (held: also when an empty gun has just been swapped for the pistol)
  showAnnouncement('Out of rounds: your own gun again', '', '#ffffff', 2000);
}
function absorb(damage) {                                       // (the hit that breaks it is still stopped by it, like the riot shield's)
  if (!S || S.of !== match || !(S.armour > 0) || !(damage > 0)) return false;
  S.armour = Math.max(0, S.armour - damage); showArmour(); flashHitIndicator('guard');
  if (!S.armour) showAnnouncement('YOUR ARMOUR IS GONE', '', '#7cc4ff', 1600);
  return true;
}

// ── What the screen says ───────────────────────────────────────────────────────────────────────
const said = {}; let lines = null, armourEl = null, saidAt = 0;
function showArmour() {
  if (!armourEl) { armourEl = document.createElement('span'); armourEl.id = 'armour-left'; armourEl.setAttribute('data-no-i18n', ''); document.getElementById('health-bar').append(armourEl); }
  armourEl.hidden = !(S?.armour > 0); armourEl.innerHTML = PVP_ICON('shield') + Math.ceil(S?.armour || 0);
}
function say(row, kind, text, to, cls = '') {
  if (said[row] !== kind.icon + text + cls) {
    said[row] = kind.icon + text + cls;
    const p = lines.children[row]; p.hidden = false; p.className = cls; p.style.setProperty('--c', kind.css);
    p.innerHTML = PVP_ICON(kind.icon) + '<span></span><i></i>'; p.children[1].textContent = text; p.lastChild.hidden = !to; p.lastChild.style.display = to ? '' : 'none';
  }
  if (to) lines.children[row].lastChild.style.transform = `rotate(${(euler.y - Math.atan2(camera.position.x - to.x, camera.position.z - to.z)).toFixed(2)}rad)`;
}
function tell() {
  if (!lines) { lines = document.createElement('div'); lines.id = 'airdrops'; lines.setAttribute('data-no-i18n', ''); lines.innerHTML = '<p hidden></p><p hidden></p><p hidden></p>'; document.getElementById('hud').append(lines); }
  lines.hidden = isDead || !!match.over;
  if (lines.hidden) return;
  let row = 0;
  if (S.got && S.t < S.got.until) say(row++, S.got.kind, S.got.text, null, 'got');
  if (saidAt < 0 || S.t - saidAt > .15 || S.t < saidAt) { saidAt = S.t; for (const c of S.crates) c.far = Math.round(Math.hypot(camera.position.x - c.x, camera.position.z - c.z)); }
  for (const c of S.crates) if (!c.opened && row < 3) {
    const here = pilotedVehicle && c.landed && c.far < 12;
    say(row++, c.kind, here ? I18N.t('Get out to open it') : I18N.t(c.landed ? 'AIRDROP · {n} m' : 'AIRDROP IS COMING · {n} m', { n: c.far }), c, S.t - c.at < 1.6 ? 'new' : '');
  }
  for (; row < 3; row++) if (said[row]) { said[row] = ''; lines.children[row].hidden = true; }
}

// ── A match ────────────────────────────────────────────────────────────────────────────────────
function begin() {                                              // another match, or none: what the last one left is put away, and what this one needs is made before GO!
  if (S) for (const c of S.crates) putAway(c);
  if (plane) plane.visible = false;
  S = null; showArmour(); if (lines) lines.hidden = true;
  if (!match || match.type !== 'br' || match.over || mpMatch()) { S = { of: match, off: true, crates: [], armour: 0 }; return; }
  S = { of: match, t: 0, next: FIRST - RUN_IN, sent: [], lastSent: 0, crates: [], armour: 0, lent: null, got: null, guns: shuffled(Object.keys(GUNS)) };
  if (!plane) { buildPlane(); for (const name in KINDS) spare[name].push(build(name)); }
  makeBotGuns([BOT_GUN]);
  whenLooks('guns', () => S.guns?.forEach((id, i) => inMatch(400 + i * 350, () => readyToDraw(weaponModels[WEAPONS.findIndex(w => w.id === id)]))));      // (one after the other, while it counts down)
}
function tick(dt) {
  if (S?.of !== match) begin();
  if (S.off || !match.roundActive || countdownActive) { if (lines) lines.hidden = true; return; }
  S.t += dt; if (smokeDrift) smokeDrift.offset.y -= dt * .09;
  if (!match.over && S.t > S.next) {
    const full = S.crates.filter(c => !c.opened).length >= AT_ONCE, away = isDead && !spectatorState;      // (it waits the four seconds until you are back)
    S.next = S.t + (away ? .5 : full || send() ? EVERY : 6);
  }
  S.crates = S.crates.filter(c => { if (move(c, dt)) { if (c.landed && !c.opened && !match.over) whoOpens(c, dt); return true; } putAway(c); return false; });
  if (isDead && S.armour) { S.armour = 0; showArmour(); }
  if (S.lent) {
    const { ammo, reserve } = weaponAmmo[S.lent.idx], some = ammo + reserve > 0;
    if (some) S.lent.held = activeSlot === 'primary';
    if (isDead || !some && performance.now() - lastShot > 300) giveBack();
  }
  for (const b of gameBots) if (b.dead && (b._ownGuns || b._errand)) { if (b._ownGuns) { Object.assign(b, b._ownGuns); if (players[b.id]) players[b.id].weaponId = b.weaponId; } b._ownGuns = b._errand = null; }
  tell();
}
eachFrame('airdrops', tick, 'specks');
return { absorb, now: () => S, send, GUNS, KINDS, pickSpot, badWay };
})();
