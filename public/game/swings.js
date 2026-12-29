// ── ⚔️ One swing per weapon ─────────────────────────────────────────────────
// Forty-four melee weapons shared nine swings, and the main one (the "slash"
// that eleven blades and bats used) rolled the weapon about its own length and
// slid it sideways: a blade that points down the barrel and only ROLLS does not
// cut anything, it just shuffles. A cut is the tip travelling through an arc, so
// these are written as that: the weapon is turned (rx = tip up, ry = tip swung
// left, rz = rolled about its length) and carried, one path per weapon.
//
// Offsets are from the resting pose (right, low, forward of the camera); every
// path begins and ends at rest. `alt` mirrors every second swing, so a combo
// weaves from one side to the other instead of repeating itself. `ms` is the
// length of the swing, kept inside the weapon's own cooldown.
//   _MS(t, [right, up, back], [pitch, yaw, roll])
const _MS = (t, p, r) => K(t, { px: p[0], py: p[1], pz: p[2], rx: r[0], ry: r[1], rz: r[2] });
const MELEE_SWING = {
  // A draw-cut: the blade stays pointing ahead and is CARRIED across the screen with its edge leading, pushed
  // out a little at the middle of the stroke and pulled back at the end, and it stays where it ended. The next
  // swing starts from there and cuts back the other way: left, then right, then left. (Written for the
  // stroke to the right; the alternating side mirrors it. Yaw is kept small so it never swings outward.)
  katana:  { ms: 340, alt: true, park: true, keys: [_MS(.16,[-.30,-.04,-.04],[.10,.15,0]), _MS(.24,[-.30,-.02,-.04],[.15,.25,1.00]),
            _MS(.38,[-.06,-.10,-.30],[-.05,.30,1.20]), _MS(.52,[.24,-.12,-.20],[-.15,.20,1.25]), _MS(.62,[.28,-.10,-.10],[-.12,.12,1.20]),
            _MS(1.0,[.26,-.08,-.12],[-.15,.20,1.20])] },
  // fencing: salute, a small circle, then a fast lunge ending in a flick of the wrist
  sabre:   { ms: 340, keys: [_MS(.16,[.02,0,.07],[.15,-.25,.25]), _MS(.30,[0,.03,.02],[.35,-.45,.55]), _MS(.42,[-.03,.02,-.08],[.10,.15,-.30]),
            _MS(.56,[-.04,-.04,-.34],[-.05,.30,-.55]), _MS(.66,[-.10,-.06,-.34],[-.25,.70,-.20]), _MS(.84,[0,-.08,-.22],[.10,.20,0])] },
  // baseball: cocked behind the right shoulder, then a flat swing all the way round to the left
  bat:     { ms: 440, keys: [_MS(.22,[.10,.06,.06],[.35,-.90,-.35]), _MS(.34,[.12,.06,.04],[.40,-.95,-.40]),
            _MS(.52,[-.08,-.02,-.20],[.12,.40,-.05]), _MS(.62,[-.22,-.02,-.12],[.15,1.15,.20]), _MS(.80,[-.10,-.06,-.04],[.08,.60,.10])] },
  // a straight-bat drive: back-lift high, then down through the ball and up in a lofted follow-through
  cricket_bat: { ms: 420, keys: [_MS(.22,[0,.10,.02],[.90,-.10,0]), _MS(.34,[0,.11,.02],[.98,-.10,0]), _MS(.52,[-.02,-.06,-.30],[-.35,.15,0]),
            _MS(.66,[-.03,.02,-.22],[.60,.35,.10]), _MS(.84,[0,0,-.10],[.25,.15,0])] },
  // a low backswing and a scooping upswing that finishes high over the left shoulder
  golf_club: { ms: 450, keys: [_MS(.26,[.10,-.04,.04],[-.25,-.85,.30]), _MS(.40,[.10,-.04,.04],[-.28,-.90,.30]), _MS(.54,[-.06,-.12,-.22],[-.40,.35,.10]),
            _MS(.70,[-.20,.08,-.08],[.70,1.05,-.50]), _MS(.86,[-.12,.05,-.03],[.40,.60,-.30])] },
  // a hack: shoulder-high, then straight down and across into a deep stop
  machete: { ms: 400, alt: true, keys: [_MS(.20,[.06,.12,.04],[.80,-.40,-.50]), _MS(.40,[-.02,.04,-.12],[.20,.30,-.10]),
            _MS(.52,[-.10,-.12,-.26],[-.70,.55,.25]), _MS(.64,[-.10,-.13,-.26],[-.75,.60,.30]), _MS(.86,[-.04,-.06,-.12],[-.20,.20,.10])] },
  // reaping: far out to the right and low, then a long flat arc across the whole screen
  scythe:  { ms: 540, keys: [_MS(.26,[.16,-.04,.00],[.10,-.95,.60]), _MS(.55,[-.02,-.10,-.20],[-.15,.20,.10]), _MS(.72,[-.24,-.08,-.10],[0,1.25,-.50]),
            _MS(.90,[-.12,-.10,-.14],[0,.70,-.20])] },
  // a jedi overhead: straight up, then down through the front in one long vertical arc
  lightsabre: { ms: 380, keys: [_MS(.20,[.02,.06,.02],[.50,-.20,.30]), _MS(.38,[0,.10,-.06],[1.10,-.10,0]), _MS(.46,[0,.08,-.08],[.95,.05,-.20]),
            _MS(.60,[-.04,-.10,-.26],[-.55,.20,-.40]), _MS(.74,[-.02,-.08,-.20],[-.45,.25,-.50]), _MS(.90,[0,-.02,-.08],[-.10,.10,-.10])] },
  // a dash: held flat, thrown forward and ripped across to the left while the whole body slides with it
  phase_blade: { ms: 320, alt: true, keys: [_MS(.15,[.10,0,.08],[0,-.90,.70]), _MS(.38,[-.02,-.02,-.30],[-.05,.20,.80]),
            _MS(.55,[-.30,-.04,-.26],[0,1.30,.60]), _MS(.75,[-.10,-.02,-.10],[.10,.40,.20])] },
  // a cross: down-left, a beat, then straight back up-right on the same line
  vampire_blade: { ms: 460, keys: [_MS(.15,[.08,.14,.02],[.90,-.50,-.60]), _MS(.34,[-.14,-.10,-.24],[-.60,1.00,.70]), _MS(.44,[-.14,-.10,-.24],[-.62,1.02,.72]),
            _MS(.64,[.16,.08,-.22],[.70,-.90,-.50]), _MS(.82,[.06,-.04,-.12],[.20,-.20,0])] },
  // a flat backhand: the pan swung level, across, with a wobble as it rings
  frying_pan: { ms: 640, keys: [_MS(.24,[.10,.05,.06],[.25,-.80,-.10]), _MS(.46,[-.04,0,-.24],[.10,.30,0]), _MS(.58,[-.18,-.02,-.20],[.05,.95,.10]),
            _MS(.68,[-.16,-.02,-.20],[.05,.85,.25]), _MS(.78,[-.14,-.02,-.18],[.05,.92,-.05]), _MS(.92,[-.04,-.04,-.08],[0,.30,0])] },
  // two hands, over the head, a pause at the top, and everything coming down
  sledge:  { ms: 640, keys: [_MS(.30,[.02,.14,-.12],[1.25,-.05,0]), _MS(.42,[.02,.15,-.12],[1.32,0,0]), _MS(.54,[0,-.20,-.36],[-.85,0,0]),
            _MS(.66,[0,-.17,-.34],[-.60,0,0]), _MS(.90,[0,-.06,-.12],[-.10,0,0])] },
  chain_hammer: { ms: 720, keys: [_MS(.20,[.12,.04,.06],[.25,-.75,-.25]),
    _MS(.46,[-.04,-.04,-.18],[-.10,.15,.12]), _MS(.72,[-.18,-.07,-.12],[-.15,.85,.30]),
    _MS(.92,[-.02,-.02,-.02],[0,.10,.04])] },
  // wound all the way round behind the back and brought through in one turn
  titan_hammer: { ms: 700, keys: [_MS(.20,[.10,.04,.00],[.40,-.90,0]), _MS(.38,[.14,.10,-.04],[.70,-1.80,0]), _MS(.56,[-.02,-.18,-.34],[-.80,.40,0]),
            _MS(.70,[0,-.15,-.30],[-.55,.30,0]), _MS(.90,[0,-.05,-.10],[-.10,.10,0])] },
  // dug in low, scooped up, lifted overhead, then brought down on top
  shovel:  { ms: 540, keys: [_MS(.22,[.06,-.10,-.06],[-.35,-.20,-.20]), _MS(.40,[.02,.04,-.22],[.50,.10,.20]), _MS(.52,[0,.12,-.14],[1.20,0,.10]),
            _MS(.66,[-.02,-.20,-.34],[-.80,0,0]), _MS(.88,[0,-.05,-.10],[-.10,0,0])] },
  // rises on its own, hangs there shaking, and then comes down far harder than it went up
  gravity_hammer: { ms: 720, keys: [_MS(.35,[0,.18,-.06],[.80,0,0]), _MS(.48,[0,.20,-.06],[.88,0,.15]), _MS(.54,[.01,.20,-.06],[.88,0,-.15]),
            _MS(.62,[0,-.22,-.36],[-.90,0,0]), _MS(.74,[0,-.18,-.32],[-.65,0,0]), _MS(.92,[0,-.04,-.10],[-.10,0,0])] },
  // a hook: up and round, then down and across at an angle
  crowbar: { ms: 340, alt: true, keys: [_MS(.20,[.08,.10,.06],[.90,-.60,.50]), _MS(.46,[-.06,-.10,-.24],[-.30,.50,-.40]), _MS(.60,[-.10,-.12,-.22],[-.50,.70,-.50]),
            _MS(.84,[-.02,-.06,-.10],[-.10,.20,-.10])] },
  // a woodsman's overhead: all the body behind it, and it stays in the wood a moment
  fire_axe: { ms: 640, keys: [_MS(.30,[.04,.12,-.10],[1.20,-.20,0]), _MS(.40,[.04,.13,-.10],[1.25,-.20,0]), _MS(.52,[0,-.18,-.32],[-.70,.10,0]),
            _MS(.72,[0,-.17,-.30],[-.66,.10,0]), _MS(.92,[0,-.05,-.10],[-.10,0,0])] },
  // down from the right shoulder, across the body
  combat_axe: { ms: 580, alt: true, keys: [_MS(.26,[.08,.14,.06],[1.10,-.60,-.40]), _MS(.46,[-.04,-.12,-.28],[-.55,.55,.25]), _MS(.62,[-.06,-.13,-.26],[-.60,.60,.28]),
            _MS(.88,[0,-.05,-.10],[-.10,.15,.05])] },
  // quick: a flick of the wrist and nothing else
  hatchet: { ms: 300, alt: true, keys: [_MS(.22,[.04,.06,.04],[.70,-.20,-.20]), _MS(.44,[0,-.06,-.20],[-.50,.20,.15]), _MS(.64,[0,-.07,-.18],[-.52,.20,.16]), _MS(.88,[0,-.02,-.06],[-.05,.05,0])] },
  // chopped down and dragged back toward you
  meat_cleaver: { ms: 380, keys: [_MS(.22,[.04,.10,.02],[.90,-.10,.20]), _MS(.44,[0,-.10,-.26],[-.65,.10,-.20]), _MS(.60,[0,-.12,-.10],[-.40,.10,-.25]), _MS(.86,[0,-.04,-.04],[-.10,.05,-.05])] },
  // thrown, almost: cocked far back and snapped forward from the wrist
  tomahawk: { ms: 360, keys: [_MS(.26,[.06,.10,.14],[1.00,-.15,.20]), _MS(.46,[.02,0,-.14],[-.80,.10,-.20]), _MS(.62,[0,-.06,-.22],[-.85,.10,-.25]), _MS(.88,[0,-.03,-.08],[-.10,.05,0])] },
  // the shield: pulled in, then the whole slab driven forward and a little up
  riot_shield: { ms: 440, keys: [_MS(.26,[0,-.02,.08],[.05,0,0]), _MS(.50,[-.06,.04,-.34],[.10,0,0]), _MS(.58,[-.06,.05,-.36],[.12,.04,0]), _MS(.62,[-.05,.04,-.34],[.10,-.04,0]), _MS(.88,[0,0,-.08],[0,0,0])] },
  // a poke with a twirl of the handle
  umbrella: { ms: 400, keys: [_MS(.22,[.02,.02,.06],[.20,0,.20]), _MS(.46,[-.02,.02,-.30],[.10,0,1.80]), _MS(.66,[-.02,0,-.28],[.10,0,3.20]), _MS(.92,[0,0,-.08],[0,0,6.28])] },
  // the gentleman's whack: up and round, then a short sideways crack with the wrist
  cane:    { ms: 380, alt: true, keys: [_MS(.24,[.08,.06,.04],[.50,-.70,.40]), _MS(.46,[-.04,-.02,-.20],[.10,.55,-.20]), _MS(.60,[-.12,-.02,-.16],[.05,1.00,-.30]), _MS(.86,[-.04,-.02,-.06],[0,.30,-.10])] },
  // a heavy diagonal, with both hands
  pipe:    { ms: 440, alt: true, keys: [_MS(.26,[.10,.10,.08],[.80,-.90,-.30]), _MS(.48,[-.08,-.06,-.24],[-.10,.40,-.10]), _MS(.62,[-.18,-.10,-.18],[-.30,1.00,.10]), _MS(.86,[-.04,-.04,-.06],[0,.30,0])] },
  // an elbow: short, sideways, and all in the roll of the wrist
  wrench:  { ms: 320, alt: true, keys: [_MS(.22,[.10,-.02,.04],[0,-.30,.50]), _MS(.46,[-.18,-.04,-.16],[0,.35,-.50]), _MS(.60,[-.20,-.04,-.14],[0,.40,-.60]), _MS(.86,[-.04,-.02,-.04],[0,.10,-.10])] },
  // a forehand with topspin: back and low, then up and across with the face rolling over the ball
  tennis_racket: { ms: 340, alt: true, keys: [_MS(.24,[.12,-.04,.06],[-.20,-.90,.60]), _MS(.46,[-.06,-.04,-.22],[.10,.40,-.30]), _MS(.62,[-.20,.06,-.14],[.40,1.10,-1.00]), _MS(.86,[-.06,.02,-.04],[.12,.40,-.30])] },
  // couched, pulled back and driven forward the whole length of the arm
  spear:   { ms: 420, keys: [_MS(.22,[.04,-.02,.14],[.10,-.20,.30]), _MS(.45,[-.02,0,-.46],[0,.05,-.30]), _MS(.58,[-.02,0,-.46],[0,.05,-.30]), _MS(.86,[0,0,-.10],[0,0,0])] },
  // a short stab with the point twisting round as it goes in
  fire_poker: { ms: 300, keys: [_MS(.22,[.02,0,.08],[.10,-.10,0]), _MS(.44,[-.02,0,-.30],[0,.05,-1.50]), _MS(.60,[-.02,0,-.28],[0,.05,-2.40]), _MS(.86,[0,0,-.06],[0,0,-3.14])] },
  // from low to high, the way a bayonet goes in under the guard
  bayonet: { ms: 320, keys: [_MS(.20,[.02,-.08,.10],[-.20,-.10,0]), _MS(.44,[-.02,.02,-.40],[.30,.05,0]), _MS(.58,[-.02,.03,-.40],[.34,.05,0]), _MS(.84,[0,0,-.08],[0,0,0])] },
  // reaching: pulled back and a slow, twisting reach with both hands wide
  garrote: { ms: 760, keys: [_MS(.26,[.02,0,.12],[.10,-.30,.40]), _MS(.56,[-.04,.02,-.26],[0,.50,-.50]), _MS(.74,[-.04,.02,-.26],[0,.55,-.55]), _MS(.92,[0,0,-.06],[0,.10,-.05])] },
  // the backstab (startBackstab, strikes.js), with any knife: straight out and held there; and the one that has found a back: it stays in and is turned, and then drawn out to the right
  stab:     { ms: 420, keys: [_MS(.09,[.04,.01,.08],[.10,-.16,.10]), _MS(.24,[-.075,.045,-.30],[.02,.10,-1.10]), _MS(.52,[-.075,.045,-.30],[.02,.10,-1.15]), _MS(.80,[0,.01,-.07],[.02,.02,-.20])] },
  backstab: { ms: 680, keys: [_MS(.055,[.04,.01,.08],[.10,-.16,.10]), _MS(.15,[-.080,.045,-.32],[.02,.10,-1.10]), _MS(.30,[-.080,.040,-.34],[0,.12,-1.75]), _MS(.52,[-.080,.045,-.32],[.03,.10,-1.10]), _MS(.68,[.07,.05,-.12],[.22,-.34,-.30]), _MS(.84,[.02,.02,-.03],[.06,-.10,0])] },
  // reverse grip: up, then an ice-pick stab straight down and forward
  knife:   { ms: 230, keys: [_MS(.22,[.02,.08,.02],[1.20,-.05,.10]), _MS(.44,[-.02,-.06,-.28],[-.40,.05,-.10]), _MS(.60,[-.02,-.07,-.26],[-.42,.05,-.10]), _MS(.88,[0,0,-.06],[-.05,0,0])] },
  // a jab that stutters with the current
  shock_baton: { ms: 280, keys: [_MS(.20,[.02,0,.08],[.10,-.10,0]), _MS(.40,[-.02,0,-.30],[0,.05,0]), _MS(.46,[-.02,.02,-.28],[.05,.08,.12]), _MS(.52,[-.02,-.02,-.30],[-.05,.02,-.12]),
            _MS(.58,[-.02,.02,-.28],[.05,.08,.12]), _MS(.64,[-.02,-.02,-.30],[-.05,.02,-.12]), _MS(.88,[0,0,-.08],[0,0,0])] },
  // a claw: the curved blade rolled right round on the way through, close in
  karambit: { ms: 240, alt: true, keys: [_MS(.20,[.06,.04,.04],[.30,-.40,-1.30]), _MS(.42,[-.04,-.04,-.20],[-.10,.30,0]), _MS(.58,[-.10,-.08,-.18],[-.40,.60,1.30]), _MS(.86,[-.02,-.02,-.04],[0,.10,.20])] },
  // a straight, flat, quick jab with no windup to speak of
  ots04:   { ms: 210, keys: [_MS(.14,[0,0,.04],[0,0,0]), _MS(.34,[-.02,0,-.40],[.05,0,0]), _MS(.50,[-.02,0,-.40],[.05,0,0]), _MS(.84,[0,0,-.06],[0,0,0])] },
  // a back-and-forth saw: forward and drag, forward and drag, with the engine shaking it
  chainsaw: { ms: 140, keys: [_MS(.18,[0,-.02,-.12],[.10,0,.20]), _MS(.36,[0,-.04,-.02],[-.05,0,-.20]), _MS(.54,[0,-.02,-.16],[.10,0,.20]), _MS(.72,[0,-.04,-.04],[-.05,0,-.20]), _MS(.90,[0,-.02,-.08],[.05,0,.05])] },
  // thrust in and wound twice round
  screwdriver: { ms: 260, keys: [_MS(.20,[.02,0,.06],[.10,0,.30]), _MS(.48,[-.02,0,-.28],[.05,0,-3.10]), _MS(.80,[-.02,0,-.26],[.05,0,-6.28]), _MS(.9995,[0,0,-.06],[0,0,-6.28])] },
  // a figure of eight: out to the left, back through the middle to the right, rolling the whole way
  nunchucks: { ms: 380, keys: [_MS(.18,[.06,.02,.02],[.20,-.90,.80]), _MS(.36,[-.10,.04,-.10],[.10,.90,-.80]), _MS(.54,[.08,0,-.12],[.20,-.90,.80]), _MS(.72,[-.10,.04,-.10],[.10,.90,-.80]), _MS(.90,[-.02,0,-.04],[0,.20,-.10])] },
  // thrown straight out, spinning on its string, and wound back in
  yoyo:    { ms: 520, keys: [_MS(.16,[.02,.02,.04],[.30,0,.40]), _MS(.40,[0,.02,-.42],[.10,0,3.30]), _MS(.58,[0,.01,-.46],[.10,0,6.28]), _MS(.80,[0,0,-.22],[.05,0,9.42]), _MS(.9995,[0,0,-.06],[0,0,12.56])] },
  // lifted high, then cracked forward and down: the whip's tip is the fast part
  volt_whip: { ms: 440, keys: [_MS(.26,[.04,.08,.02],[.95,-.40,.30]), _MS(.40,[.02,.10,.00],[1.05,-.30,.20]), _MS(.52,[-.04,-.06,-.30],[-.50,.40,-.30]),
            _MS(.60,[-.06,-.08,-.32],[-.60,.55,-.40]), _MS(.88,[0,-.02,-.08],[-.10,.10,-.05])] },
};
// The swing that is actually playing is keyed by the weapon underneath a skin.
function _meleeSwingId(idx) {
  const it = MELEE_ITEMS[idx];
  return it ? (it.baseId || it.id) : null;
}

// ── 🔎 Inspecting a melee or a utility (T) ───────────────────────────────────────────────────────────────────
// Guns have had T for a long time: the weapon is brought up, turned over and looked at, and goes back. A melee and a
// utility had nothing, so T did nothing in those slots. They get their own now, one flourish per KIND of thing, since
// forty-five melees and fifty-nine utilities each with their own motion would be a hundred and four tracks; the
// kinds are what you do with the thing in your hand:
//   blade   turn it edge-on, roll it over to see both sides, tip up, back          (knives, swords, cleavers)
//   heavy   heft it, lift the head into view, turn it to the light, weigh it        (hammers, axes, shovel, tools)
//   long    hold it across, then twirl it once the whole way round                  (bats, clubs, spear, cane)
//   flex    a figure of eight, the whole thing swinging on its link                 (nunchucks, yoyo, whip)
//   fist    guard up, fists together, a wrist roll                                  (knuckles, fists)
//   shield  face to you, then two knocks on it                                      (riot shield, umbrella)
//   toss    up in the air and caught again, tumbling                                (grenades, mines you throw, pearls)
//   open    up to your face, tipped to look inside, a shake                          (medkits, syringes, food, serums)
//   device  turned over to look at the underside, a press of the button             (turrets, drones, beacons, traps)
// Offsets are from the item's resting pose (right, low, forward of the camera), keyed like a swing: _MS(t, [right,
// up, back], [pitch, yaw, roll]). A track that rolls the item all the way round ends on a key at .9995 with the
// roll at 2 pi, since a track's end is the rest pose and would otherwise unwind it.
const _TAU = Math.PI * 2;
const ITEM_INSPECT = {
  bloodstorm:{ms:2900,beats:[],keys:[]},
  noveltyShow:{ms:2600,beats:[],keys:[
    _MS(.25,[-.10,.064,-.26],[.34,0,.10]),_MS(.58,[-.10,.061,-.26],[.46,.19,.10]),
    _MS(.82,[-.10,.061,-.26],[.34,0,.10]),_MS(.9995,[0,0,0],[0,0,0])]},
  guillotine:{ms:2800,beats:[[.72,320,.32]],keys:[
    _MS(.22,[-.09,.02,-.43],[1.57,0,.10]),_MS(.63,[-.09,.02,-.43],[1.57,.30,-.10]),_MS(.86,[-.07,.01,-.25],[.90,0,.05]),_MS(.9995,[0,0,0],[0,0,0])]},
  mirrorDimension:{ms:3400,beats:[[.26,1100,.12]],keys:[
    _MS(.20,[-.10,.04,-.27],[0,0,0]),_MS(.80,[-.10,.04,-.27],[0,0,0]),_MS(.9995,[0,0,0],[0,0,0])]},
  spiderMine: { ms: 4200, beats: [[.14, 900, .12], [.60, 1900, .22], [.84, 700, .16]], keys: [
    _MS(.12, [-.10, .10, -.18], [.30, 0, 0]), _MS(.88, [-.10, .10, -.18], [.30, 0, 0]), _MS(.9995, [0, 0, 0], [0, 0, 0])] },
  foundry: { ms:3800, beats:[[.18,480,.16]], keys:[
    _MS(.18,[-.10,.03,-.36],[1.57,0,.08]),_MS(.42,[-.10,.03,-.40],[1.57,.12,.10]),
    _MS(.60,[-.10,.03,-.40],[1.57,-.15,-.08]),_MS(.84,[-.10,.03,-.40],[1.57,0,0]),
    _MS(.94,[-.06,.01,-.16],[.70,0,.04]),_MS(.9995,[0,0,0],[0,0,0])] },
  ironJaws: { ms: 2650, beats: [[.19,420,.20],[.35,680,.25]], keys: [
    _MS(.17,[-.08,.05,-.24],[.20,-.85,.11]), _MS(.42,[-.10,.09,-.49],[.16,-2.70,.14]),
    _MS(.64,[-.10,.09,-.49],[-.14,-2.92,-.08]), _MS(.705,[-.10,.07,-.46],[.05,-2.70,.06]),
    _MS(.77,[-.08,.04,-.43],[.19,-2.25,.11]), _MS(.9995,[0,0,0],[0,0,0])] },
  blade: { ms: 2700, beats: [[.30, 700, .16], [.64, 540, .14], [.80, 760, .12]], keys: [
    _MS(.14, [-.06, .06, .06], [.35, 0, .10]), _MS(.30, [-.12, .10, .08], [.60, -.25, .35]),
    _MS(.46, [-.12, .10, .08], [.55, -1.15, .35]), _MS(.64, [-.12, .09, .07], [.45, -1.15, 3.30]),
    _MS(.80, [-.08, .05, .04], [.30, -.30, _TAU]), _MS(.9995, [0, 0, 0], [0, 0, _TAU])] },
  heavy: { ms: 3000, beats: [[.36, 150, .22], [.72, 120, .26]], keys: [
    _MS(.18, [-.04, .10, .04], [-.30, 0, .20]), _MS(.36, [-.10, .12, .08], [.95, .30, .10]),
    _MS(.54, [-.10, .12, .08], [.95, -.70, .10]), _MS(.72, [-.06, .05, .02], [.40, -.20, 0]),
    _MS(.86, [-.02, -.01, 0], [.10, 0, 0]), _MS(.9995, [0, 0, 0], [0, 0, 0])] },
  long: { ms: 2800, beats: [[.34, 520, .12], [.72, 640, .10]], keys: [
    _MS(.16, [-.05, .05, .03], [0, -.60, .10]), _MS(.34, [-.08, .06, .04], [0, -1.35, .20]),
    _MS(.55, [-.08, .06, .04], [0, -3.60, .20]), _MS(.72, [-.07, .05, .03], [0, -5.20, .10]),
    _MS(.86, [-.03, .01, 0], [0, -6.10, 0]), _MS(.9995, [0, 0, 0], [0, -_TAU, 0])] },
  flex: { ms: 2600, beats: [[.30, 480, .10], [.46, 520, .10], [.62, 480, .10]], keys: [
    _MS(.14, [.04, .03, .03], [.20, 0, .60]), _MS(.30, [-.10, .06, -.02], [.10, -.90, -.80]),
    _MS(.46, [.08, .04, -.02], [.20, .90, .80]), _MS(.62, [-.10, .06, -.02], [.10, -.90, -.80]),
    _MS(.78, [.04, .02, 0], [.10, .20, .20]), _MS(.9995, [0, 0, 0], [0, 0, 0])] },
  fist: { ms: 2500, beats: [[.45, 160, .22]], keys: [
    _MS(.20, [-.04, .08, -.06], [.30, .35, -.15]), _MS(.45, [-.06, .10, -.10], [.10, .60, -.50]),
    _MS(.65, [-.04, .06, -.04], [.20, -.30, .40]), _MS(.85, [-.01, .01, -.01], [.05, 0, 0]),
    _MS(.9995, [0, 0, 0], [0, 0, 0])] },
  shield: { ms: 2600, beats: [[.52, 170, .26], [.64, 190, .24]], keys: [
    _MS(.20, [-.14, .04, .02], [.10, -.50, 0]), _MS(.42, [-.12, .05, .04], [.05, -.90, .10]),
    _MS(.52, [-.12, .05, .02], [.10, -.85, 0]), _MS(.58, [-.12, .05, .07], [.05, -.90, .10]),
    _MS(.64, [-.12, .05, .02], [.10, -.85, 0]), _MS(.70, [-.12, .05, .07], [.05, -.90, .10]),
    _MS(.88, [-.03, .01, 0], [.05, -.15, 0]), _MS(.9995, [0, 0, 0], [0, 0, 0])] },
  toss: { ms: 2200, beats: [[.30, 900, .10], [.56, 640, .12]], keys: [
    _MS(.14, [-.07, .09, .05], [.20, 0, 0]), _MS(.30, [-.08, .30, .02], [-1.40, 0, 0]),
    _MS(.42, [-.08, .38, .00], [-3.30, 0, 0]), _MS(.56, [-.08, .10, .05], [-_TAU, 0, 0]),
    _MS(.76, [-.04, .03, .02], [-_TAU, .25, 0]), _MS(.9995, [0, 0, 0], [-_TAU, 0, 0])] },
  open: { ms: 2400, beats: [[.34, 760, .10], [.62, 600, .10]], keys: [
    _MS(.18, [-.06, .12, .10], [.90, 0, 0]), _MS(.38, [-.07, .13, .11], [1.10, -.45, .15]),
    _MS(.55, [-.07, .12, .10], [.95, -.80, -.15]), _MS(.68, [-.06, .12, .10], [1.00, -.70, .15]),
    _MS(.76, [-.06, .12, .10], [.95, -.70, -.15]), _MS(.9, [-.02, .02, .02], [.20, 0, 0]),
    _MS(.9995, [0, 0, 0], [0, 0, 0])] },
  device: { ms: 2600, beats: [[.30, 540, .12], [.62, 880, .10]], keys: [
    _MS(.16, [-.07, .08, .06], [.30, 0, 0]), _MS(.40, [-.09, .10, .08], [3.0, -.40, 0]),
    _MS(.56, [-.09, .10, .08], [3.14, -.90, 0]), _MS(.72, [-.07, .08, .06], [3.14, -.30, 0]),
    _MS(.86, [-.03, .02, .02], [_TAU - .3, 0, 0]), _MS(.9995, [0, 0, 0], [_TAU, 0, 0])] },
};
const MELEE_INSPECT_KIND = {
  katana: 'blade', sabre: 'blade', knife: 'blade', machete: 'blade', lightsabre: 'blade', vampire_blade: 'blade',
  phase_blade: 'blade', karambit: 'blade', bayonet: 'blade', ots04: 'blade', meat_cleaver: 'blade',
  hatchet: 'blade', tomahawk: 'blade', garrote: 'blade', fire_poker: 'blade', screwdriver: 'blade',
  sledge: 'heavy', fire_axe: 'heavy', combat_axe: 'heavy', titan_hammer: 'heavy', gravity_hammer: 'heavy', shovel: 'heavy',
  crowbar: 'heavy', wrench: 'heavy', chain_hammer: 'heavy', chainsaw: 'heavy', scythe: 'heavy', frying_pan: 'heavy',
  bat: 'long', cricket_bat: 'long', golf_club: 'long', spear: 'long', cane: 'long', pipe: 'long', baguette: 'long',
  tennis_racket: 'long', shock_baton: 'long',
  nunchucks: 'flex', yoyo: 'flex', volt_whip: 'flex',
  fists: 'fist', brass_knuckles: 'fist',
  riot_shield: 'shield', umbrella: 'shield',
};
const SUPPORT_INSPECT_KIND = {
  frag: 'toss', smoke: 'toss', emp_grenade: 'toss', air_grenade: 'toss', flashbang_basic: 'toss', stun_grenade: 'toss',
  taser_grenade: 'toss', ink_bomb: 'toss', acid_grenade: 'toss', molotov: 'toss', thermite: 'toss', dynamite: 'toss',
  sticky_charge: 'toss', black_hole_seed: 'toss', moon_mine: 'toss', glitch_cube: 'toss', rubber_duck: 'toss',
  bee_jar: 'toss', blink_pearl: 'toss', confetti_cannon: 'toss', firecracker: 'toss', firecrackers: 'toss',
  medkit: 'open', stim: 'open', adrenaline: 'open', vampire_syringe: 'open', berserker_serum: 'open', hamburger: 'open',
  nano_shield: 'open', healing_pulse: 'open', cloak: 'open', heal_gun: 'open',
};
function itemInspectKind(slot, item) {
  if (!item) return slot === 'melee' ? 'blade' : 'device';
  const id = item.baseId || item.id;
  if (slot === 'melee') {
    if (MELEE_INSPECT_KIND[id]) return MELEE_INSPECT_KIND[id];
    const ty = String(item.type || '').toLowerCase();
    if (/shield/.test(ty)) return 'shield';
    if (/heavy|aoe/.test(ty)) return 'heavy';
    if (/reach|chain|long/.test(ty)) return 'long';
    if (/knuckle|punch|fist/.test(ty)) return 'fist';
    return 'blade';
  }
  if (SUPPORT_INSPECT_KIND[id]) return SUPPORT_INSPECT_KIND[id];
  const ty = String(item.type || '').toLowerCase();
  if (/heal|buff|tasty/.test(ty)) return 'open';
  if (/explosive|stun|disable|goo|fire|burn|void|launch/.test(ty)) return 'toss';
  return 'device';
}
let itemInspect = null;       // { model, slot, kind, t0, ms, keys, beats, beat, base, baseRot, order }
function _itemInspectBeat(freq, vol) {
  const ctx = getAudioCtx(); if (!ctx) return;
  try {
    const g = ctx.createGain(); g.connect(ctx.destination);
    metalClack(ctx, ctx.currentTime + 0.002, g, vol, freq, 0.05);
  } catch (e) {}
}
// ☭ Hammer & Sickle: the change of form on every swing, and its own inspect (the two crossed into the emblem).
let _hsSkin = null;
function _hsModel() {
  if (!_hsSkin) _hsSkin = MELEE_MODEL_SKINS.find(s => s.id === 'knife_hammer_sickle') || false;
  return _hsSkin && _hsSkin._model && _hsSkin._model._hs ? _hsSkin._model : null;
}
function updateHammerSickle(dt) {
  const m = _hsModel();
  if (!m) return;
  const h = m._hs;
  if (h.insp || h.t >= 1) return;
  h.t = Math.min(1, h.t + dt / 0.22);
  const k = h.t, out = h.form ? h.sickle : h.hammer, inn = h.form ? h.hammer : h.sickle;
  out.visible = k < 0.5; out.scale.setScalar(Math.max(0.01, 1 - k * 2)); out.rotation.z = k * 2.2;      // the old tool spins away to nothing...
  inn.visible = k >= 0.5; inn.scale.setScalar(Math.max(0.01, (k - 0.5) * 2)); inn.rotation.z = (k - 1) * 2.2;   // ...and the new one spins in
  if (k >= 0.5 && !h.clanged) {
    h.clanged = true;
    if (m.visible) { _itemInspectBeat(h.form ? 430 : 620, 0.34); setTimeout(() => _itemInspectBeat(h.form ? 860 : 1240, 0.14), 70); }     // CLANG
  }
  if (k >= 1) { inn.scale.setScalar(1); inn.rotation.set(0, 0, 0); out.visible = false; out.scale.setScalar(1); out.rotation.set(0, 0, 0); }
}
function hammerSickleInspectBegin(m) {
  const h = m._hs;
  h.insp = true; h.t = 1; h.clanged = true;
  h.sickle.visible = h.hammer.visible = true;
  return { m, t0: performance.now(), ms: 3400, base: m.position.clone(), c1: false, c2: false };
}
function hammerSickleInspectStep(s) {
  const m = s.m, h = m._hs, t = Math.min(1, (performance.now() - s.t0) / s.ms);
  const w = (a, b) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };     // 0 before a, 1 after b, eased
  const lift = w(0, 0.22) * (1 - w(0.88, 1));                       // the whole thing comes up to the middle of the view
  m.position.set(s.base.x - 0.10 * lift, s.base.y + 0.17 * lift, s.base.z - 0.06 * lift);
  const other = h.form ? h.sickle : h.hammer, cur = h.form ? h.hammer : h.sickle;
  other.scale.setScalar(Math.max(0.01, w(0, 0.14) * (1 - w(0.9, 1))));          // the tool that was put away comes out and goes back
  cur.scale.setScalar(1);
  const up = w(0.12, 0.40) * (1 - w(0.70, 0.90)), tilt = w(0.30, 0.46) * (1 - w(0.70, 0.84));
  h.sickle.rotation.order = h.hammer.rotation.order = 'ZYX';           // point up first, then tilt in the plane of the view: an X
  h.sickle.rotation.set(up * Math.PI / 2, 0, 0.62 * tilt);                                   // as on the emblem: the sickle leans to the left, curling over...
  h.hammer.rotation.set(up * Math.PI / 2, 0, -0.62 * tilt);                                  // ...the hammer leaning to the right
  const crossed = t > 0.46 && t < 0.72;
  h.glow.visible = crossed;
  if (crossed) { h.glow.material.opacity = 0.55 + 0.25 * Math.sin(performance.now() * 0.02); h.glow.scale.setScalar(1 + 0.08 * Math.sin(performance.now() * 0.011)); h.glow.position.set(0, 0, 0.02); }
  if (t >= 0.46 && !s.c1) { s.c1 = true; _itemInspectBeat(520, 0.36); setTimeout(() => _itemInspectBeat(1040, 0.16), 60); }       // the clang as they meet
  if (t >= 0.78 && !s.c2) { s.c2 = true; _itemInspectBeat(700, 0.20); }                                                          // and as they come apart
  return t < 1;
}
function hammerSickleInspectEnd(s) {
  const m = s.m, h = m._hs;
  h.insp = false; h.glow.visible = false; h.glow.material.opacity = 0;
  for (const t of [h.sickle, h.hammer]) { t.rotation.order = 'XYZ'; t.rotation.set(0, 0, 0); t.position.set(0, 0, 0); t.scale.setScalar(1); }
  h.sickle.visible = !h.form; h.hammer.visible = !!h.form;
  m.position.copy(s.base);
}
ITEM_INSPECT.totality = { ms: 6200, beats: [[.08, 620, .14], [.18, 900, .12], [.34, 1400, .10], [.67, 160, .30], [.84, 520, .30]], keys: [
  _MS(.10, [-.10, .09, -.18], [.30, 0, 0]), _MS(.90, [-.10, .09, -.18], [.30, 0, 0]), _MS(.9995, [0, 0, 0], [0, 0, 0])] };
ITEM_INSPECT.deathsHead = { ms: 4600, beats: [], keys: [
  _MS(.10, [-.13, .07, -.12], [.30, 0, 0]), _MS(.90, [-.13, .07, -.12], [.30, 0, 0]), _MS(.9995, [0, 0, 0], [0, 0, 0])] };   // held up to the middle of the view, the moth facing you
ITEM_INSPECT.hollowKing = { ms: 3500, frameWidth: .27, beats: [], keys: [
  _MS(.22, [-.12, .032, -.23], [.24, -.70, -.06]), _MS(.75, [-.12, .04, -.23], [.23, -.82, -.09]), _MS(1, [0, 0, 0], [0, 0, 0])] };
function startItemInspect() {
  if (isDead || reloading) return false;
  if (itemInspect) { cancelItemInspect(); return false; }     // T again puts it away
  const slot = activeSlot;
  if (slot !== 'melee' && slot !== 'support') return false;
  const idx = slot === 'melee' ? selectedMeleeIdx : selectedSupportIdx;
  if (idx == null || idx < 0) return false;
  const model = slot === 'melee' ? meleeModels[idx] : supportModels[idx];
  const item = slot === 'melee' ? MELEE_ITEMS[idx] : SUPPORT_ITEMS[idx];
  if (!model || !model.visible) return false;
  // not over the top of something that is already moving it
  if (meleeSwingT < 1 || meleeSlam || meleeDash || batCrowdCharge || scytheDash || meleeAbilityBuff
      || grenadeWindupT < 1 || _equip || spearThrown || useAnim) return false;
  const kind = model._itemInspectKind || itemInspectKind(slot, item), spec = ITEM_INSPECT[kind];
  if (model._park) model._park = null;
  if (model._hs) {                                                      // Hammer & Sickle has its own show too
    itemInspect = { model, slot, idx, kind, t0: performance.now(), ms: 1e9, keys: null, beats: [], beat: 0,
                    base: model.position.clone(), baseRot: model.rotation.clone(), order: model.rotation.order, hs: hammerSickleInspectBegin(model) };
    return true;
  }
  if (model._gojo) {                                                    // Limitless has its own show (see above)
    itemInspect = { model, slot, idx, kind, t0: performance.now(), ms: 1e9, keys: null, beats: [], beat: 0,
                    base: model.position.clone(), baseRot: model.rotation.clone(), order: model.rotation.order, gojo: gojoInspectBegin() };
    return true;
  }
  itemInspect = { model, slot, idx, kind, t0: performance.now(), ms: model._itemInspectKind ? spec.ms : Math.max(INSPECT_MIN_MS, spec.ms), keys: spec.keys, beats: spec.beats, beat: 0,
                  base: model.position.clone(), baseRot: model.rotation.clone(), order: model.rotation.order, frameWidth: spec.frameWidth };
  return true;
}
function cancelItemInspect() {
  const s = itemInspect;
  if (!s) return;
  itemInspect = null;
  const m = s.model;
  m.position.copy(s.base); m.rotation.copy(s.baseRot); m.rotation.order = s.order;
  if (m._offHand) { m._offHand.position.copy(MELEE_OFFHAND_REST_POS); m._offHand.rotation.set(0, 0, 0); }
  if (s.gojo) gojoEnd(s.gojo);
  if (s.hs) hammerSickleInspectEnd(s.hs);
  m._itemInspectEnd?.();
}
function updateItemInspect() {
  const s = itemInspect;
  if (!s) return;
  const m = s.model;
  const held = activeSlot === s.slot && m.visible && !isDead && !reloading
    && (s.slot === 'melee' ? meleeModels[selectedMeleeIdx] === m : supportModels[selectedSupportIdx] === m);
  const busy = meleeSwingT < 1 || meleeSlam || meleeDash || batCrowdCharge || scytheDash || meleeAbilityBuff
    || grenadeWindupT < 1 || _equip || useAnim;
  if (!held || busy) { cancelItemInspect(); return; }
  if (s.gojo) { if (!gojoInspectStep(s)) cancelItemInspect(); return; }                 // (their own shows: no roll on top)
  if (s.hs) { if (!hammerSickleInspectStep(s.hs)) cancelItemInspect(); return; }
  const t = Math.min(1, (performance.now() - s.t0) / s.ms);
  const P = _reloadPose(s.keys, t);
  if (!m._itemInspectKind) P.rz += _inspectRoll((performance.now() - s.t0) / 1000);   // the roll every plain inspect has (a skin with its own inspect kind plays just that)
  m.rotation.order = 'YXZ';
  m.position.set(s.base.x + P.px, s.base.y + P.py, s.base.z + P.pz);
  m.rotation.set(s.baseRot.x + P.rx, s.baseRot.y + P.ry, s.baseRot.z + P.rz);
  if (s.frameWidth && camera.aspect < .8) {
    const show = _eqSm(Math.min(t / .25, (1 - t) / .19));
    const halfView = camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2));
    const depth = .16 + s.frameWidth / Math.max(.12, halfView * .84);
    m.position.x *= 1 - show;
    m.position.z = THREE.MathUtils.lerp(m.position.z, Math.min(m.position.z, -depth), show);
  }
  m._itemInspectFrame?.(t);
  if (m._offHand) {                       // a pair (fists, knuckles): the other hand mirrors the first
    m._offHand.rotation.order = 'YXZ';
    m._offHand.position.set(MELEE_OFFHAND_REST_POS.x - P.px, MELEE_OFFHAND_REST_POS.y + P.py, MELEE_OFFHAND_REST_POS.z + P.pz);
    m._offHand.rotation.set(P.rx, -P.ry, -P.rz);
  }
  while (s.beat < s.beats.length && t >= s.beats[s.beat][0]) {
    const b = s.beats[s.beat++];
    _itemInspectBeat(b[1], b[2]);
  }
  if (t >= 1) cancelItemInspect();
}
// Using the item (a click) or its ability (E) puts it down at once.
document.addEventListener('mousedown', () => { if (itemInspect) cancelItemInspect(); }, true);
document.addEventListener('keydown', e => { if (itemInspect && (e.code === 'KeyE' || e.code === 'KeyR' || e.code === 'KeyB')) cancelItemInspect(); }, true);

// ═══ 🎬 USE ANIMATIONS ═══════════════════════════════════════════════════════════════════════════════════════════════
// What an item does in your hand when you USE it (inspecting is the T key, above): the medkit opens its lid, a stim shot is capped, jabbed and
// pressed, a smoke bomb has its pin pulled before it goes, a mine is set down, a baguette is bitten. A track is keyed like a swing (_MS: right /
// up / back from the resting pose, pitch / yaw / roll), `parts` move pieces of the model by name (g._lid, _plunger, _pin, _bandage...), `beats` are
// the little sounds, `hide` is the stretch when the item has left the hand, and `commit` is where the effect happens inside the animation: a
// throw lets go at its release (the throw is delayed by that long), everything else happens the moment you press.
// A skin that has a lid (the pizza box, the tablet, the laptop) opens it the same way: give the model `g._lid` with `_axis` and `_open`.
const _U = (t, p, r) => _MS(t, p, r);
const _uEase = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const _uWin = (t, a, b) => _uEase((t - a) / (b - a));                      // 0 before a, 1 after b
// Held low and to the right, most utilities are only half in view, so a track is a GESTURE made from a "view pose" (USE_VIEW: where the item is held up
// to be looked at), and the animation lifts the item to it and puts it away again (lift: [in, out] as fractions of the time). `view: false` = the
// track does its own lifting (the medkit).
const USE_VIEW = { p: [-.08, .17, -.10], r: [.3, 0, 0] };
const USE_VIEW_ITEM = {
  stim: { r: [.1, .9, .1] }, vampire_syringe: { r: [.1, .9, .1] }, adrenaline: { r: [.2, 0, 0] }, berserker_serum: { r: [.2, 0, 0] },
  smoke: { r: [.5, 0, 0] }, land_mine: { r: [.6, 0, 0] }, confetti_cannon: { r: [.2, .3, 0] }, air_blaster: { r: [.2, .3, 0] }, grapple_hook: { r: [.2, .3, 0] },
  blink_pearl: { r: [0, 0, 0] }, rubber_duck: { r: [0, 0, 0] }, moon_mine: { r: [0, 0, 0] }, black_hole_seed: { r: [0, 0, 0] },
  knife: { r: [.5, 0, 0] }, baguette: { r: [.5, 0, 0] },
};
const USE_TRACKS = {
  // a case that opens: up to the face, tipped to look in, the lid back, something done inside, the lid shut again (as long as the heal takes)
  open: { ms: 2500, view: false, keys: [_U(.07, [-.05, .07, .06], [.5, -.1, .05]), _U(.15, [-.07, .12, .10], [.95, -.2, .10]), _U(.30, [-.07, .12, .10], [1.0, -.45, .15]),
    _U(.45, [-.07, .12, .10], [.95, -.75, -.10]), _U(.60, [-.07, .12, .10], [1.0, -.6, .12]), _U(.75, [-.07, .12, .10], [.95, -.7, -.10]),
    _U(.86, [-.06, .10, .09], [.9, -.2, .05]), _U(.94, [-.02, .03, .03], [.25, 0, 0])],
    beats: [[.10, 'click'], [.90, 'click']],
    parts(m, t) {
      const lid = m._lid;
      if (lid) lid.rotation[lid._axis || 'x'] = lid._open * _uWin(t, .05, .16) * (1 - _uWin(t, .86, .96));
      const b = m._bandage;
      if (b) { const k = _uWin(t, .20, .35) * (1 - _uWin(t, .80, .86)); b.position.y = b._y0 + 0.05 * k; b.rotation.x = t * 14 * k; b.visible = k > 0.01; }
      if (m._healFx) m._healFx(_uWin(t, .22, .40) * (1 - _uWin(t, .82, .93)), t);
    } },
  // a syringe, held across the view: the cap off, tipped needle-down at the arm, jabbed, the plunger pressed home, drawn back
  inject: { ms: 1000, lift: [.16, .86], keys: [_U(.30, [0, .03, 0], [0, 0, .7]), _U(.46, [-.06, -.10, .02], [0, 0, 1.15]), _U(.74, [-.06, -.10, .02], [0, 0, 1.15]), _U(.86, [0, .02, 0], [0, 0, .3])],
    beats: [[.14, 'click'], [.48, 'hiss']],
    parts(m, t) {
      const press = _uWin(t, .50, .70);
      if (m._plunger) m._plunger.position.z = m._plunger._z0 - 0.045 * press;
      if (m._rod) m._rod.position.z = m._rod._z0 - 0.045 * press;
      if (m._liquid) { const L = 0.10 * (1 - 0.65 * press); m._liquid.scale.y = L / 0.10; m._liquid.position.z = -0.03 + L / 2; }
    } },
  // a flat pack with the needle at one end: tipped needle-down and jabbed
  injectX: { ms: 1000, lift: [.16, .86], keys: [_U(.30, [0, .03, 0], [0, 0, .6]), _U(.46, [-.06, -.10, 0], [0, 0, 1.1]), _U(.74, [-.06, -.10, 0], [0, 0, 1.1]), _U(.86, [0, .02, 0], [0, 0, .2])], beats: [[.14, 'click'], [.48, 'hiss']] },
  // a grenade or a bottle: the pin pulled and flung away, a wind-back, the throw (it leaves the hand at .5), a fresh one coming up
  pin: { ms: 760, commit: .5, lift: [.14, .94], hide: [.54, .74], keys: [_U(.26, [0, 0, .02], [.1, 0, .1]), _U(.40, [.05, .04, .08], [-.7, 0, .3]), _U(.50, [0, -.02, -.10], [.1, 0, .1]),
    _U(.56, [-.03, -.06, -.22], [.8, 0, -.2]), _U(.80, [0, -.04, 0], [.2, 0, 0])],
    beats: [[.22, 'click'], [.50, 'whoosh']],
    parts(m, t) { const p = m._pin; if (p) { const k = _uWin(t, .20, .32); p.visible = t < .34; if (p._p0) p.position.set(p._p0.x + 0.07 * k, p._p0.y + 0.05 * k, p._p0.z + 0.02 * k); } } },
  // a ball or a jar: wound back, flicked off (it leaves at .34), a new one coming up
  toss: { ms: 620, commit: .34, lift: [.12, .94], hide: [.40, .66], keys: [_U(.20, [.05, .06, .10], [-.5, 0, .2]), _U(.34, [-.02, -.04, -.18], [.7, 0, -.2]), _U(.44, [-.04, -.08, -.28], [.9, 0, -.3]), _U(.70, [0, -.05, 0], [.3, 0, 0])],
    beats: [[.34, 'whoosh']],
    parts(m, t, S) { if (S.item && S.item.id === 'rubber_duck') { const q = Math.max(_uWin(t, .02, .10) * (1 - _uWin(t, .10, .18)), _uWin(t, .18, .24) * (1 - _uWin(t, .24, .30))); m.scale.set(S.baseScale.x * (1 + .25 * q), S.baseScale.y * (1 - .35 * q), S.baseScale.z * (1 + .25 * q)); } } },
  // set down on the ground: tipped over and lowered out of sight, a tap, up again
  plant: { ms: 820, lift: [.14, .94], keys: [_U(.24, [0, -.06, .02], [.5, 0, 0]), _U(.40, [0, -.17, -.04], [.9, 0, 0]), _U(.54, [0, -.17, -.04], [.9, 0, 0]), _U(.70, [0, -.08, 0], [.4, 0, 0])], beats: [[.40, 'thud']] },
  // a cannon or a blower: it kicks back and settles
  pop: { ms: 480, lift: [.10, .90], keys: [_U(.14, [0, .06, .18], [.75, 0, 0]), _U(.28, [0, 0, .06], [.25, 0, 0]), _U(.44, [0, .02, .11], [.45, 0, 0]), _U(.64, [0, 0, .03], [.12, 0, 0])] },
  // a pistol: it kicks and comes down again, where it is held
  kick: { ms: 420, view: false, keys: [_U(.12, [0, .012, .075], [.24, 0, .02]), _U(.34, [0, .006, .03], [.09, 0, .01]), _U(.62, [0, -.002, .006], [-.02, 0, 0])] },
  // food: to the mouth, three bites, down again
  eat: { ms: 1500, lift: [.14, .88], keys: [_U(.28, [-.01, .03, .03], [.5, -.1, 0]), _U(.34, [0, .02, .01], [.5, -.1, 0]), _U(.48, [-.01, .03, .03], [.5, -.1, 0]), _U(.54, [0, .02, .01], [.5, -.1, 0]),
    _U(.68, [-.01, .03, .03], [.5, -.1, 0]), _U(.74, [0, .02, .01], [.5, -.1, 0])],
    beats: [[.27, 'crunch'], [.47, 'crunch'], [.67, 'crunch']],
    parts(m, t, S) { const bites = (t > .26) + (t > .46) + (t > .66), s = 1 - 0.11 * bites * (1 - _uWin(t, .86, .98)); m.scale.set(S.baseScale.x * s, S.baseScale.y * s, S.baseScale.z * s); } },
  // a gadget: turned over to look, a press on its button, away
  device: { ms: 820, lift: [.16, .90], keys: [_U(.30, [0, 0, .02], [.4, 0, 0]), _U(.46, [0, -.01, -.03], [.4, 0, 0]), _U(.54, [0, 0, .02], [.4, 0, 0])], beats: [[.46, 'click']] },
  // a thrown spear: wound up behind the ear, driven forward (the melee ones are held in view already: no lift)
  throw: { ms: 560, view: false, keys: [_U(.26, [.10, .10, .14], [.9, -.35, .30]), _U(.42, [-.03, -.04, -.34], [-.25, .1, -.1]), _U(.55, [-.03, -.05, -.30], [-.25, .1, -.1]), _U(.85, [0, -.02, -.02], [.1, 0, 0])],
    beats: [[.40, 'whoosh']] },
  // a knife thrown with the wrist
  flick: { ms: 380, lift: [.10, .92], keys: [_U(.30, [.03, .06, .08], [.5, 0, .4]), _U(.50, [-.02, -.04, -.20], [-.5, .1, -.4]), _U(.72, [0, 0, -.04], [-.1, 0, -.1])], beats: [[.50, 'whoosh']] },
  // a stab: drawn back, then thrust
  stab: { ms: 460, lift: [.10, .92], keys: [_U(.28, [.03, .03, .12], [.4, -.2, .2]), _U(.42, [-.03, -.03, -.34], [-.5, 0, -.1]), _U(.62, [-.03, -.03, -.32], [-.5, 0, -.1]), _U(.82, [0, 0, -.04], [-.05, 0, 0])],
    beats: [[.40, 'whoosh']] },
};
const SUPPORT_USE_KIND = {
  medkit: 'open', stim: 'inject', vampire_syringe: 'inject', adrenaline: 'injectX', berserker_serum: 'injectX',
  smoke: 'pin', molotov: 'pin', acid_grenade: 'pin', emp_grenade: 'pin', flashbang_basic: 'pin', stun_grenade: 'pin', taser_grenade: 'pin', ink_bomb: 'pin', thermite: 'pin', dynamite: 'pin', sticky_charge: 'pin', air_grenade: 'pin',
  blink_pearl: 'toss', moon_mine: 'toss', black_hole_seed: 'toss', rubber_duck: 'toss', glitch_cube: 'toss', bee_jar: 'toss', firecracker: 'toss', firecrackers: 'toss', satchel: 'toss', teleport_beacon: 'toss', warp_beacon: 'toss', bounce_pad:'plant',
  confetti_cannon: 'pop', air_blaster: 'pop', grapple_hook: 'pop', freeze_ray: 'kick',
  ammo_fountain: 'plant', land_mine: 'plant', mini_turret: 'plant', tripwire: 'plant', magnet_mine: 'plant', bear_trap: 'plant', proximity_mine: 'plant', stasis_mine: 'plant', caltrops: 'plant', c4: 'plant', antimatter_bomb: 'plant', claymore: 'plant', tesla_coil: 'plant',
  hamburger: 'eat',
};
function supportUseKind(item) { return (item && SUPPORT_USE_KIND[item.baseId || item.id]) || 'device'; }
const USE_KINDS_READY = new Set(['open', 'inject', 'injectX', 'pin', 'toss', 'plant', 'pop', 'eat', 'device', 'throw', 'flick', 'stab', 'kick']);       // the kinds that are switched on (the others are written, but still being tuned to show in view)
const _USE_PARTS = ['_lid', '_plunger', '_rod', '_liquid', '_pin', '_bandage'];
let useAnim = null;       // { model, slot, item, kind, T, ms, t0, base, baseRot, baseScale, order, beat, hidden, snap, epoch }
function _useSound(name) {
  const ctx = getAudioCtx(); if (!ctx) return;
  try {
    const g = ctx.createGain(); g.connect(ctx.destination); const t = ctx.currentTime + 0.002;
    if (name === 'click') metalClack(ctx, t, g, 0.12, 2100, 0.05);
    else if (name === 'crunch') { playFilteredNoise(ctx, t, 0.07, g, 0.5, 'bandpass', 1700, 0.9, 0.001, 1.6); playTone(ctx, t, 0.05, g, 220, 120, 0.2, 'triangle'); }
    else if (name === 'hiss') playFilteredNoise(ctx, t, 0.22, g, 0.18, 'highpass', 5200, 0.7, 0.02, 1.2);
    else if (name === 'thud') { playTone(ctx, t, 0.16, g, 120, 55, 0.5, 'sine'); playFilteredNoise(ctx, t, 0.08, g, 0.2, 'lowpass', 400, 0.7, 0.002, 1.5); }
    else if (name === 'whoosh') playEquipSound('whoosh');
  } catch (e) {}
}
function _useHide(m, hide) { const o = m._heldItem || m; o.visible = !hide; }
// Start the item's use animation. Returns after how many ms the effect should happen (0 = now).
function startUseAnim(slot, item, kind, o = {}) {
  const T = USE_TRACKS[kind];
  if (!T || isDead || !USE_KINDS_READY.has(kind)) return 0;
  const idx = slot === 'melee' ? selectedMeleeIdx : selectedSupportIdx;
  const model = slot === 'melee' ? meleeModels[idx] : supportModels[idx];
  if (!model || !model.visible || activeSlot !== slot) return 0;
  cancelUseAnim();
  try { cancelItemInspect(); } catch (e) {}
  const ms = o.ms || T.ms, snap = [];
  for (const k of _USE_PARTS) { const p = model[k]; if (p) { if (k === '_pin' && !p._p0) p._p0 = p.position.clone(); snap.push({ k, p, pos: p.position.clone(), rot: p.rotation.clone(), sc: p.scale.clone(), vis: p.visible }); } }
  useAnim = { model, slot, idx, item, kind, T, ms, t0: performance.now(), base: model.position.clone(), baseRot: model.rotation.clone(), baseScale: model.scale.clone(),
              order: model.rotation.order, beat: 0, hidden: false, snap, epoch: matchEpoch };
  return T.commit != null ? Math.round(T.commit * ms) : 0;
}
function cancelUseAnim() {
  const S = useAnim; if (!S) return;
  useAnim = null;
  const m = S.model;
  m.position.copy(S.base); m.rotation.copy(S.baseRot); m.rotation.order = S.order; m.scale.copy(S.baseScale);
  for (const e of S.snap) { e.p.position.copy(e.pos); e.p.rotation.copy(e.rot); e.p.scale.copy(e.sc); e.p.visible = e.vis; }
  if (S.hidden) _useHide(m, false);
  if (m._healFx) m._healFx(0);
}
function updateUseAnim(dt) {
  const S = useAnim; if (!S) return;
  const m = S.model;
  const held = !isDead && S.epoch === matchEpoch && activeSlot === S.slot && !_equip
    && (S.slot === 'melee' ? meleeModels[selectedMeleeIdx] === m : supportModels[selectedSupportIdx] === m);
  const busy = S.slot === 'melee' && (meleeSwingT < 1 || meleeSlam || meleeDash || batCrowdCharge || scytheDash);
  if (!held || busy) { cancelUseAnim(); return; }
  const t = Math.min(1, (performance.now() - S.t0) / S.ms), P = _reloadPose(S.T.keys, t);
  m.rotation.order = 'YXZ';
  let vx = 0, vy = 0, vz = 0, vrx = 0, vry = 0, vrz = 0;
  if (S.T.view !== false) {                                      // up to where it can be seen, and away again
    const lift = S.T.lift || [.14, .88], k = _uWin(t, 0, lift[0]) * (1 - _uWin(t, lift[1], 1)), id = S.item && (S.item.baseId || S.item.id), V = USE_VIEW_ITEM[id];
    vx = USE_VIEW.p[0] * k; vy = USE_VIEW.p[1] * k; vz = USE_VIEW.p[2] * k;
    const r = (V && V.r) || USE_VIEW.r; vrx = r[0] * k; vry = r[1] * k; vrz = r[2] * k;
  }
  m.position.set(S.base.x + P.px + vx, S.base.y + P.py + vy, S.base.z + P.pz + vz);
  m.rotation.set(S.baseRot.x + P.rx + vrx, S.baseRot.y + P.ry + vry, S.baseRot.z + P.rz + vrz);
  if (S.T.parts) S.T.parts(m, t, S);
  if (S.T.hide) { const h = t >= S.T.hide[0] && t < S.T.hide[1]; if (h !== S.hidden) { S.hidden = h; _useHide(m, h); } }
  const beats = S.T.beats || [];
  while (S.beat < beats.length && t >= beats[S.beat][0]) _useSound(beats[S.beat++][1]);
  if (t >= 1) cancelUseAnim();
}

function updateMeleeSwing(dt) {
  if (batCrowdCharge) { poseBatCrowdClear(); return; }
  if (meleeSlam) { poseMeleeSlam(); return; }
  if (meleeDash) { poseMeleeDash(); return; }
  if (meleeCombo && meleeCombo.anim) { poseMeleeComboAnim(); return; }
  // Dual-wield companions (fists, brass knuckles) track their main hand's
  // visibility every frame, rather than touching every equip/switch/reset
  // call site individually.
  for (const m of meleeModels) if (m._offHand) m._offHand.visible = m.visible;

  if (meleeAbilityBuff?.type === 'deflect' && activeSlot === 'melee' && selectedMeleeIdx !== null) {
    const model = meleeModels[selectedMeleeIdx];
    if (model && model.visible && meleeSwingT >= 1) applyMeleeDeflectPose(model);
  }
  if (meleeSwingT >= 1) {
    const pm = (activeSlot === 'melee' && selectedMeleeIdx !== null) ? meleeModels[selectedMeleeIdx] : null;
    if (pm && pm._park) {
      const k = Math.min(1, Math.max(0, (performance.now() - pm._park.t0 - 900) / 450)), e = k * k * (3 - 2 * k);
      if (k > 0) {
        const f = pm._park, a = 1 - e;
        pm.position.set(MELEE_REST_POS.x + f.p.x * a, MELEE_REST_POS.y + f.p.y * a, MELEE_REST_POS.z + f.p.z * a);
        pm.rotation.set(f.r.x * a, f.r.y * a, f.r.z * a);
        if (k >= 1) { pm._park = null; pm.position.copy(MELEE_REST_POS); pm.rotation.set(0, 0, 0); pm.rotation.order = 'XYZ'; }
      }
    }
    return;
  }
  if (activeSlot !== 'melee' || selectedMeleeIdx === null) { meleeSwingT = 1; return; }
  const model = meleeModels[selectedMeleeIdx];
  if (!model || !model.visible) { meleeSwingT = 1; return; }

  meleeSwingT = Math.min(1, meleeSwingT + dt * 1000 / meleeSwingDur);
  const t = meleeSwingT;
  if (model._meleeSwingFrame) { model._meleeSwingFrame(t); return; }
  const prof = MELEE_SWING[model._swingAs || _meleeSwingId(selectedMeleeIdx)];
  if (prof) {
    // YXZ: turn about the vertical first, then tip up or down, then roll -- the order a wrist swings in.
    const side = prof.alt ? (model._swingSide || 1) : 1;
    const P = _reloadPose((prof.park && model._swingKeys) || prof.keys, t);
    model.rotation.order = 'YXZ';
    model.position.set(MELEE_REST_POS.x + P.px * side, MELEE_REST_POS.y + P.py, MELEE_REST_POS.z + P.pz);
    model.rotation.set(P.rx, P.ry * side, P.rz * side);
    if (t >= 1) {
      model._swingAs = null;
      if (prof.park) model._park = { t0: performance.now(), p: model.position.clone().sub(MELEE_REST_POS), r: model.rotation.clone() };   // stays where the stroke ended; eases home if left alone
      else { model.position.copy(MELEE_REST_POS); model.rotation.set(0, 0, 0); model.rotation.order = 'XYZ'; }
    }
    return;
  }
  model.rotation.order = 'XYZ';

  const mix = (from, to, s) => from.map((v, i) => v + (to[i] - v) * s), put = (m, [x, y, z, rx, rz]) => { m.position.set(x, y, z); m.rotation.set(rx, 0, rz); };
  if (meleeSwingType === 'punch' && model._offHand) {
    // Two fists, two real objects. The side that throws was decided once, in tryMelee; the other holds a guard with a small bob.
    const side = model._punchLeft ? -1 : 1, item = MELEE_ITEMS[selectedMeleeIdx], hold = (item.baseId || item.id) === 'fists' ? .56 + (model._punchDelay || 0) * 2 : .40;
    const rest = [side * .115, -.11, -.235, .05, 0], back = [side * .05, -.07, -.10, .10, 0], out = [side * .09, -.12, -.44, -.05, 0];
    put(side < 0 ? model : model._offHand, [-side * .115, -.11 + Math.sin(t * Math.PI * 2) * .006, -.235, .05, -side * .12]);
    const s = Math.max(0, (t - hold) / (1 - hold));
    put(side < 0 ? model._offHand : model, t < .18 ? mix(rest, back, (t / .18) ** 2) : t < .40 ? mix(back, out, 1 - (1 - (t - .18) / .22) ** 3) : mix(out, rest, s * (2 - s)));
    return;
  }
  if (meleeSwingType === 'chop') {          // the trowel: up over the shoulder, straight down, back to rest
    const rest = [.10, -.12, -.20, 0, 0], up = [.09, .04, -.18, -.90, .10], down = [.10, -.20, -.32, .50, 0], s = Math.max(0, (t - .5) / .5);
    put(model, t < .22 ? mix(rest, up, (t / .22) ** 2) : t < .50 ? mix(up, down, 1 - (1 - (t - .22) / .28) ** 3) : mix(down, rest, s * (2 - s)));
    return;
  }
  // The baguette: cocked up on the side it is parked, whacked down and across to the other, and it stays there. The next one
  // starts from exactly that spot: a weave from side to side, the way somebody really swings a bat.
  const side = model._slashSide || 1;
  const parked = s => [.10 + .24 * s, -.28, -.29, .36, 1.20 * s], cocked = s => [.10 + .36 * s, .05, -.12, -.52, 1.60 * s];
  if (t < .22) put(model, mix(parked(-side), cocked(-side), (t / .22) ** 2));
  else if (t < .58) put(model, mix(cocked(-side), parked(side), 1 - (1 - (t - .22) / .36) ** 2.4));
  else {
    const s = (t - .58) / .42, bump = s < .3 ? Math.sin(s / .3 * Math.PI) * .06 : 0, [x, y, z, rx, rz] = parked(side);
    put(model, [x, y + bump, z + bump * .4, rx - bump * .6, rz]);
  }
}

