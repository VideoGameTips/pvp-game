// ── 🔫 Model skins ──────────────────────────────────────────────────────────
// ═══ 🌆 CYBERPUNK ═══════════════════════════════════════════════════════════════════════════════════════════════════

const eclipseFinishMaps = new Map();
function eclipseReceiverMaps(crimson) {
  if (eclipseFinishMaps.has(crimson)) return eclipseFinishMaps.get(crimson);
  const W = 1024, H = 320;
  const face = document.createElement('canvas'), glow = document.createElement('canvas');
  face.width = glow.width = W;
  face.height = glow.height = H;
  const g = face.getContext('2d'), e = glow.getContext('2d');
  const metal = g.createLinearGradient(0, 0, 0, H);
  const shades = crimson ? ['#3c3940','#18181d','#29252c','#111116'] : ['#f0f8fa','#a0b9c9','#d6e4ec','#6b889d'];
  shades.forEach((c, i) => metal.addColorStop(i / 3, c));
  g.fillStyle = metal; g.fillRect(0, 0, W, H);
  e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  // Low-contrast, directional brushing behind the inlay, not noise on the emblem.
  for (let i = 0; i < 135; i++) {
    const x = (i * 67) % W, y = (i * 61) % H;
    g.fillStyle = i % 3 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.07)';
    g.fillRect(x, y, 22 + (i * 37) % 140, 1);
  }
  const line = (ctx, points, color, width) => {
    ctx.beginPath(); ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.lineWidth = width; ctx.strokeStyle = color; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  };
  const poly = (ctx, points, fill) => {
    ctx.beginPath(); ctx.moveTo(...points[0]);
    for (const p of points.slice(1)) ctx.lineTo(...p);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  };
  if (crimson) {
    const cracks = [
      [[12,218],[80,184],[128,197],[176,151],[227,157],[276,126],[302,142]],
      [[127,197],[152,229],[192,240],[209,273]], [[176,151],[153,124],[177,90],[165,69]],
      [[728,193],[783,185],[836,217],[884,192],[925,209],[1014,165]],
      [[836,217],[827,252],[852,276],[835,305]], [[884,192],[905,152],[952,145],[976,108]],
      [[34,95],[72,108],[103,83],[125,91]], [[925,209],[958,245],[990,248]],
    ];
    for (const [i, pts] of cracks.entries()) {
      line(g, pts, '#0e070a', 10);
      line(g, pts, i % 3 ? '#c72a24' : '#ff5a37', i % 3 ? 2.5 : 4);
      line(e, pts, '#361008', 12);
      line(e, pts, i % 3 ? '#bd2118' : '#ff4925', i % 3 ? 2.5 : 4);
    }
    // The dragon is an enamel silhouette in front of a partial eclipse.
    for (const [ctx, color] of [[g, '#a72b23'], [e, '#7a1d12']]) {
      ctx.beginPath(); ctx.arc(531, 157, 108, -2.9, 1.55);
      ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.stroke();
    }
    const dragon = [[322,152],[349,137],[372,135],[389,112],[387,91],[413,119],[441,119],[455,137],
      [475,148],[498,139],[517,114],[493,69],[550,94],[602,76],[576,109],[614,104],[575,138],[590,152],
      [548,160],[526,185],[563,204],[608,207],[653,179],[682,182],[715,163],[696,194],[666,204],
      [624,232],[578,240],[532,234],[493,217],[472,190],[446,176],[422,177],[398,170],[405,157],[363,165],[341,158]];
    const fire = g.createLinearGradient(0, 76, 0, 244);
    fire.addColorStop(0, '#ffd58a'); fire.addColorStop(.53, '#ff673b'); fire.addColorStop(1, '#bd1f26');
    poly(g, dragon, fire); poly(e, dragon, '#c33221');
    poly(g, [[384,144],[408,134],[426,143],[407,148]], '#2a0d13');
    poly(e, [[384,144],[408,134],[426,143],[407,148]], '#4f0c0b');
    line(g, [[521,116],[545,132],[570,110]], '#761c21', 4);
    line(g, [[510,187],[539,212],[587,223],[632,217]], '#ff9a52', 4);
    line(g, [[329,178],[301,184],[274,178],[247,192]], '#ff653d', 5);
    line(e, [[329,178],[301,184],[274,178],[247,192]], '#ff542e', 4);
  } else {
    for (const side of [0, 1]) {
      const trace = [[32,212],[120,212],[148,188],[241,188],[264,168],[358,168]]
        .map(([x,y]) => side ? [W-x,H-y] : [x,y]);
      line(g, trace, '#496e85', 12);
      line(g, trace, '#78d4ff', 4);
      line(e, trace, '#164a67', 8);
      line(e, trace, '#3099d6', 3);
      for (let i = 0; i < 6; i++) {
        const x = (side ? 718 : 68) + i * 34, y = side ? 227 : 93;
        poly(g, [[x,y],[x+16,y],[x+7,y+13],[x-9,y+13]], i % 2 ? '#7196ae' : '#b3e4f5');
      }
    }
    const crest = [[512,38],[631,96],[631,223],[512,282],[393,223],[393,96],[512,38]];
    poly(g, crest, '#1b364d'); line(g, crest, '#77c4fc', 7); line(e, crest, '#237ed2', 5);
    const wolf = [[425,155],[467,136],[484,108],[491,65],[514,106],[539,77],[541,119],[571,134],[564,151],
      [597,163],[580,181],[603,190],[566,205],[577,229],[535,214],[513,241],[505,211],[470,198],
      [488,175],[450,181],[432,170],[463,157]];
    const ice = g.createLinearGradient(0, 73, 0, 241);
    ice.addColorStop(0, '#e8fdff'); ice.addColorStop(.52, '#68caff'); ice.addColorStop(1, '#236cbb');
    poly(g, wolf, ice); poly(e, wolf, '#279be9');
    poly(g, [[489,136],[519,129],[506,145]], '#163446');
    poly(e, [[489,136],[519,129],[506,145]], '#122b45');
    poly(g, [[527,149],[560,161],[543,179],[561,194],[529,208],[510,199]], '#74afd4');
    line(g, [[492,173],[515,162],[533,170]], '#eefcff', 3);
  }
  const textures = [face, glow].map(c => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  });
  eclipseFinishMaps.set(crimson, textures);
  return textures;
}
function paintEclipseFinish(root, weaponId) {
  const crimson = weaponId === 'ak20';
  const cache = new Map();
  const recolor = m => {
    if (!m?.color || m.transparent || m.isMeshBasicMaterial) return m;
    if (cache.has(m)) return cache.get(m);
    const c = m.clone(), role = m.userData.weaponMaterial, old = m.color.getHex();
    const hardware = role === 'polymer' || role === 'shadow' || Math.max(m.color.r, m.color.g, m.color.b) < .027;
    const accent = (old === 0xd6a53c || old === 0x79838d);
    c.color.setHex(crimson ? (accent ? 0x7a2228 : hardware ? 0x211e23 : 0x323036)
                          : (accent ? 0x62b8e7 : hardware ? 0x304354 : 0xc1d6df));
    if (c.isMeshStandardMaterial) {
      c.metalness = hardware ? Math.min(.22, c.metalness) : .72;
      c.roughness = hardware ? .57 : .32;
    }
    c.userData.skinLock = true;
    cache.set(m, c);
    return c;
  };
  root.traverse(o => {
    if (!o.isMesh || o.userData.stockSight || o.userData.precisionHardware) return;
    for (let p = o; p && p !== root; p = p.parent) {
      if (p === root._flash || p.userData.vmHand || p.userData.weaponOptic) return;
    }
    if (o.name !== 'receiver') {
      o.material = Array.isArray(o.material) ? o.material.map(recolor) : recolor(o.material);
      return;
    }
    // Planar UVs print the insignia onto the existing receiver, with no decal mesh.
    const geo = o.geometry.clone();
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox, pos = geo.attributes.position;
    const uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uv[2 * i] = (pos.getZ(i) - min.z) / (max.z - min.z);
      uv[2 * i + 1] = (pos.getY(i) - min.y) / (max.y - min.y);
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const original = o.material;
    const mat = original.isMeshStandardMaterial ? original.clone() : gpFinish(0xffffff, .32, .65, 'steel');
    const [map, emissiveMap] = eclipseReceiverMaps(crimson);
    Object.assign(mat, { map, emissiveMap, emissiveIntensity: crimson ? .9 : .65, roughness: .34, metalness: .63 });
    mat.color.setHex(0xffffff); mat.emissive.setHex(0xffffff);
    mat.userData.skinLock = true;
    o.geometry = geo; o.material = mat;
  });
  return root;
}

const round4Skin = ([id,weapon,name,builder,sw,blurb]) => ({ id, weapon, name, rarity:'mythic', raw:true, stockHandling:true,
  stockSight:true, stockShotOrigin:true, noMagic:true, noMech:true, sw, blurb, build:() => buildImpossibleSkin(builder) });
const ROUND4_GUN_SKINS = [
  ['p90_nullspace','p90','NULLSPACE','nullspace',['#27333d','#d8ded3','#f4ab51'],'Three detached modules align on each shot. Inspect to separate the P90 into two parallel copies.'],
  ['rpg_leviathan','rpg','LEVIATHAN','leviathan',['#dbcfb1','#526864','#77e9cd'],'An ivory spine contracts from tail to skull on every shot. Inspect to watch the skeleton swim.'],
  ['revolver_crown_of_thorns','revolver','CROWN OF THORNS','crownOfThorns',['#211c28','#ca9844','#ff2c4b'],'Six golden thorns take turns striking the chamber. The crown blooms during reload.'],
].map(round4Skin);
const militechSkin = ([id,weapon,name,rarity,builder,sw,blurb]) => ({ id, weapon, name, rarity, raw:true, stockHandling:true, stockSight:true,
  stockShotOrigin:true, noMagic:true, noMech:true, sw, blurb, build:()=>buildImpossibleSkin(builder) });
const MILITECH_GUN_SKINS = [
  ['minigun_iron_tempest','minigun','Iron Tempest','legendary','ironTempest',['#5d4a43','#596879','#64ddff'],'Six detached barrels spin up independently before synchronizing. Inspect to expose the magnetic stabilizers.'],
  ['revolver_blackbox','revolver','Blackbox','legendary','blackbox',['#253858','#a79262','#64ddff'],'Six rectangular cells index around an exposed core. The cylinder lifts off to reload; inspect for diagnostics.'],
  ['p90_zero_recoil','p90','Zero Recoil','legendary','zeroRecoil',['#a2a8af','#b99148','#64ddff'],'Two counterweights visibly damp the kick and separate to uncover the top magazine. Cosmetic only: stock P90 recoil.'],
].map(militechSkin);
const MODEL_SKINS = [
  { id:'revolver_broken_promise', weapon:'revolver', name:'The Broken Promise', rarity:'legendary', raw:true, stockHandling:true,
    noMagic:true, stockSight:true, stockShotOrigin:true, finisher:'porcelain',
    sw:['#fff0dc','#b1833e'], build:() => buildImpossibleSkin('brokenPromise'),
    blurb:'Glazed porcelain fragments cling to a gold-filled grip. Six chambers tumble apart on reload and snap home one at a time.' },
  ...MILITECH_GUN_SKINS,
  ...ROUND4_GUN_SKINS,
  { id:'revolver_sixth_dimension', weapon:'revolver', name:'Sixth Dimension', rarity:'legendary', raw:true, stockHandling:true, noMagic:true, stockSight:true,
    sw:['#292439','#b076ff'], build:() => buildImpossibleSkin('sixthDimension'),
    blurb:'Six independent chambers orbit an empty center. Reload seats six rounds, and inspect separates the whole revolver into six rotating layers.' },
  {id:'revolver_deadeye',weapon:'revolver',name:'Deadeye',rarity:'epic',raw:true,stockHandling:true,
    sw:['#48424b','#a77a52'],ownInspect: true, build:() => arsenalRemodels.deadeye(),blurb:'Split barrel rails, a six-chamber bronze cage, and a hooked hammer.'},
  { id:'revolver_relic_six', weapon:'revolver', name:'Relic Six', rarity:'legendary', raw:true, noMagic:true,
    sw:['#34383c','#9c7048','#7d2829'], build:() => buildRelicSix(),
    blurb:'Split titanium rails, six open bronze chambers, and a hooked firing hammer.' },
  {id:'srx_observatory',weapon:'srx',name:'Observatory',rarity:'legendary',raw:true,noMech:true,noMagic:true,
    sw:['#1e2a52','#cf9f3c'],build:() => buildObservatory(),blurb:'A brass telescope with a finder, a counterweight and a folded tripod for a stock.'},
  {id:'burst_trident_protocol',weapon:'burst',name:'TRIDENT PROTOCOL',rarity:'rare',raw:true,noMech:true,
    sw:['#29343f','#667786','#219eff'],ownInspect: true, build:() => buildTridentProtocol(),
    blurb:'Three rail-mounted barrels deploy on aim and take turns firing. Inspect to orbit and redock all three.'},
  {id:'swap_gun_paradox',weapon:'swap_gun',name:'PARADOX ENGINE',rarity:'rare',raw:true,noMech:true,
    sw:['#181c22','#2a8cff','#ff8a22'],ownInspect: true, build:() => buildParadoxEngine(),
    blurb:'Two floating hex rings align under aim. Portal shots light them up; a swap breaks the gun apart and snaps it back.'},
  {id:'p90_megalodon',weapon:'p90',name:'MEGALODON',rarity:'rare',raw:true,noMech:true,
    sw:['#405a66','#76ebff','#cad8dc'],ownInspect: true, build:() => buildMegalodonP90(),look:{finisher:'megalodon'},
    blurb:'A faceted mechanical shark. Bites as it fires, raises its fin when aimed and swallows a fresh magazine.'},
  {id:'pistol_stealth_cipher',weapon:'pistol',name:'Stealth Cipher',series:'stealth',rarity:'rare',sw:['#202a2f','#aab8b9'],build:()=>PVE_STEALTH.build('pistol'),blurb:'Machined suppressor, exposed return spring and a red laser optic. Cosmetic spy hardware; unchanged damage.'},
  {id:'srx_stealth_longwatch',weapon:'srx',name:'Stealth Longwatch',series:'stealth',rarity:'rare',sw:['#202a2f','#ff334c'],build:()=>PVE_STEALTH.build('srx'),blurb:'A precision spy scope, red etched reticle and a mechanical suppressed marksman shell.'},
  { id: 'pistol_blaster', weapon: 'pistol', name: 'Blaster', rarity: 'good',
    sw: ['#2b2f35', '#ff2a3a'], build: () => buildBlaster(), look: { projectile: 'beam', bulletColor: 0xff3344 },
    blurb: 'A matte black sci-fi sidearm. The red is the power cell and the emitter, and it never goes off.' },
  { id: 'nail_gun_factory_override', weapon: 'nail_gun', name: 'Factory Override', rarity: 'rare', raw: true, noMech: true,
    sw: ['#29333a','#cfa634','#a4b6bf'], build: () => buildFactoryOverride(),
    blurb: 'Exposed conveyor nails, a moving driver, and an opening service chamber. The factory never closes.' },
  { id: 'rpg_nuke', weapon: 'rpg', name: 'Nuke Launcher', rarity: 'rare',
    sw: ['#4f5e2c', '#ff7a1a'], build: () => buildNukeLauncher(),
    blurb: 'Olive tube, hazard bands, a mushroom cloud for a warhead. The blast is the same; the cloud is not.' },
  { id: 'grenade_launcher_hacker', weapon: 'grenade_launcher', name: 'Hacker Launcher', rarity: 'rare', look: { hit: 'hack' },
    sw: ['#08090a', '#2dff6a'], build: () => buildHackerGrenadeLauncher(),
    blurb: 'The Hacker Pistol, as a launcher: void black with green outlines and a screen of 1s and 0s on the receiver. Black rounds on a green trail that burst into code; a hit flashes and the damage number scrambles.' },
  { id: 'rpg_water_balloon', weapon: 'rpg', name: 'Water Balloon Launcher', rarity: 'good', raw: true, noMech: true,
    sw: ['#0fa9c9', '#ffc414', '#ff3d7f'], build: () => buildRPGWaterBalloonLauncher(), look: { projectile: 'water_balloon', bulletColor: 0x55bbff },
    blurb: 'A big toy whose tank really sloshes. Two strokes of the pump and the next balloon is fat enough to fly. It bursts into real water.' },
  { id: 'grenade_launcher_watermelon', weapon: 'grenade_launcher', name: 'Watermelon Cannon', rarity: 'rare', raw: true, noMech: true,
    sw: ['#1d5526', '#86b551', '#e8303c'], build: () => buildWatermelonCannon(), look: { projectile: 'melon', bulletColor: 0xff6b74 },
    blurb: 'A hollow melon roped to a fruit crate. It throws whole ones: flesh, rind, seeds, and eight big slices that go splat once more. The drum shows how many are left.' },
  { id: 'srx_antimatter', weapon: 'srx', name: 'Anti-Matter Rifle', rarity: 'mythic', raw: true, noMech: true, noMagic: true, ownInspect: true,
    sw: ['#e9e7e2', '#2f69ba', '#b79cff'], build: () => buildAntimatterRifle(), look: { projectile: 'antimatter', bulletColor: 0xcdb8ff, hit: 'antimatter' },
    blurb: 'It looks like the AMR, until you load it. What it is loaded with must never touch anything, so the rifle hangs in pieces, and all of it is its own negative. What it hits is turned round, falls in on itself, and is gone.' },
  // 🐾 Neko: four that belong together, for admins only (neko.js; the Katana and the Molotov are further down)
  { id: 'machine_pistol_neko', weapon: 'machine_pistol', name: 'Purr Engine', rarity: 'legendary', raw: true, noMech: true, noMagic: true,
    sw: ['#f6f4f8', '#ff5fb2', '#15131a'], build: () => buildNekoPistol(), look: { projectile: 'neko', bulletColor: 0xff7cc0 },
    blurb: 'White metal in pieces that never touch, with pink light in the gaps. You aim between its ears. The exhaust has wings and a paw of light in it, and throws out white, pink and black smoke, more the longer you hold the trigger.' },
  { id: 'crossbow_neko', weapon: 'crossbow', name: 'Neko Wing', rarity: 'legendary', raw: true, noMech: true, noMagic: true,
    sw: ['#f6f4f8', '#ff5fb2', '#15131a'], build: () => buildNekoCrossbow(), look: { projectile: 'neko', bulletColor: 0xff7cc0 },
    blurb: 'Its bow is a pair of metal wings, and they beat when it shoots. Head, body, exhaust and shoulder pad hang in the air one behind the other. In front a cat with a face of little lamps, and under it a tail that is never still.' },
  { id: 'm1_garand_paradox', weapon: 'lever', name: 'Paradox', rarity: 'mythic', raw: true, stockHandling: true, noMagic: true,
    sw: ['#ece6f4','#321b57','#c5cbe3'], ownInspect: true, build: () => buildParadoxGarand(),
    blurb: 'A split receiver, interlaced barrels, and a twelve-faced chamber. The eight cartridges in its prism track your actual ammo.' },
  { id: 'm1_garand_iron_express', weapon: 'lever', name: 'The Iron Express', rarity: 'rare', raw: true, noMech: true,
    sw: ['#22272b','#671822','#c18c45'], ownInspect: true, build: () => buildIronExpress(),
    blurb: 'Linked driving wheels, a coal-fed furnace, and a smokestack that tucks away when you aim. Inspect to deploy the locomotive.' },
  { id: 'paintball_blackout', weapon: 'paintball', name: 'Blackout', rarity: 'good',
    sw: ['#191c20', '#30353b'], build: () => buildBlackoutPaintball(),
    blurb: 'Polished black metal with a low-profile hopper, vented fore-end, and air-tank stock.' },
  { id: 'railgun_crimson_protocol', weapon: 'railgun', name: 'Crimson Protocol', rarity: 'rare', raw: true, noMech: true,
    sw: ['#17191f','#ff1835'], build: () => buildCrimsonProtocol(), look: { beam: 'crimson' },
    blurb: 'Six armored rails split to expose a crimson core. Charging feeds it six streams of electricity before the rails snap shut and fire.' },
  { id: 'machine_pistol_money_gun', weapon: 'machine_pistol', name: 'Money Gun', rarity: 'good',
    sw: ['#c8202a', '#d8b02a'], build: () => buildMoneyGun(), look: { bulletColor: 0xe0303a },
    blurb: 'Make it rain. Red flashes, red bills. To reload, lift the lid, put the cash in, shut it.' },
  // 🎖️ Realistic military rifles, take two (built like the Stealth series: see _milMats). Gen 1 cases, with the rest of the realistic set.
  { id: 'ak20_aug', weapon: 'ak20', name: 'AUG', rarity: 'rare',
    sw: ['#2b2d31', '#bca98a'], build: () => buildAUGA1(),
    blurb: 'A bullpup: the whole rifle is one black shell with the tan waffle magazine behind the trigger, a big oval guard, a foregrip and a short scope on the carry handle.' },
  { id: 'burst_g11', weapon: 'burst', name: 'G11', rarity: 'rare',
    sw: ['#2f3237', '#5b6040'], build: () => buildG11(),
    blurb: 'A brick with a barrel: one long box housing, a tall frame carrying a short telescope, and an olive stick of a magazine that drops in through the top. It is the burst gun that never really took off.' },
  { id: 'burst_scar_h', weapon: 'burst', name: 'SCAR-H', rarity: 'rare',
    sw: ['#b39a6b', '#1d2024'], build: () => buildSCARH(),
    blurb: 'Flat dark earth from muzzle to butt: a rail the whole length, M-LOK slots, a slotted hider and a magnified optic.' },
  { id: 'srx_light50', weapon: 'srx', name: 'Light 50', rarity: 'rare',
    sw: ['#1e2023', '#010102'], build: () => buildLight50(),
    blurb: 'The .50 anti-materiel rifle: a two-port muzzle brake, a long fluted barrel, a slotted shroud, a big box magazine, a drilled bipod and a long scope.' },
  { id:'ak20_polygon', weapon:'ak20', name:'Polygon', rarity:'rare', raw:true, stockHandling:true, stockShotOrigin:true,
    sw:['#b88f68','#62637a','#383c46'], build: () => buildAK20Polygon(),
    blurb:'The former default: angular tan furniture, slate hardware, a straight ribbed magazine and an orange-window optic.' },
  { id:'burst_famas', weapon:'burst', name:'FAMAS', rarity:'rare', raw:true, stockHandling:true, stockShotOrigin:true,
    sw:['#343b3c','#4a5354','#252b2c'], build: () => buildFAMAS(),
    blurb:'Black bullpup furniture, open carry handle, rear box magazine, scalloped handguard and folded bipod.' },
  { id:'rpd_classic', weapon:'rpd', name:'RPD Classic', rarity:'rare', raw:true, stockHandling:true, stockShotOrigin:true,
    sw:['#98653e','#3a4141','#222a2b'], build: () => buildRPDClassic(),
    blurb:'Curved wooden stock, hourglass handguard, pressed-steel drum and a folded bipod.' },
  { id:'vector_v2', weapon:'vector', name:'V2', rarity:'rare', raw:true, stockHandling:true, stockShotOrigin:true,
    sw:['#67717b','#262b30','#9da4ab'], build: () => buildVectorV2(),
    blurb:'Graphite receiver, upright foregrip, tubular red dot and a cutout braced stock.' },
  { id:'p90_tuna', weapon:'p90', name:'Tuna', rarity:'rare', raw:true, stockHandling:true, stockShotOrigin:true,
    sw:['#333b3c','#262d30','#b7ad47'], build: () => buildP90Tuna(),
    blurb:'Rounded black bullpup shell, two open grips, rear magazine, folded foregrip and a chunky tubular optic.' },
  { id: 'lever_remembrance', weapon: 'lever', name: 'Lest We Forget', rarity: 'rare',
    sw: ['#3b2515', '#d01c24'], ownInspect: true, build: () => buildRemembranceLever(),
    blurb: 'A Remembrance Day skin: dark wood, charcoal metal, a bronze band, and a red poppy on the receiver. LEST WE FORGET along the stock, 11 \u00b7 11 by the barrel. Inspect it and the poppy drops a few petals.' },
  { id: 'pistol_hacker', weapon: 'pistol', name: 'Hacker Pistol', rarity: 'rare', look: { hit: 'hack' },
    sw: ['#08090a', '#2dff6a'], build: () => buildHackerPistol(),
    blurb: 'Matte black with a green outline and a screen of 1s and 0s on the slide. Black rounds on a green trail; a hit flashes and spills code; the damage number scrambles before it settles; what it kills glitches into an ERROR and is gone.' },
  { id: 'pistol_electron', weapon: 'pistol', name: 'Electron', rarity: 'legendary',
    sw: ['#1d2350', '#2f56c8', '#5ff0ff'], build: () => buildElectronPistol(),
    blurb: 'A long-barrelled hand cannon in midnight blue and cobalt: a notched rail on top, a squared muzzle and a live current running down the groove on each side.' },
  { id: 'revolver_shatterpoint', weapon: 'revolver', name: 'Shatterpoint', rarity: 'mythic', look: { hit: 'shatter' },
    sw: ['#20262e', '#4aa8ff'], build: () => buildShatterpoint(),
    blurb: 'A revolver in fifteen pieces, hovering a finger-width apart and held together by blue energy, the cylinder floating loose and always turning. Aim and it pulls itself nearly solid; fire and the barrel jumps and the pieces are thrown out and drawn back; reload and the cylinder floats out, six cartridges circle it and slide home together. A kill breaks the victim in a blue shockwave of glass.' },
  { id: 'machine_pistol_overclocked', weapon: 'machine_pistol', name: 'Overclocked', rarity: 'epic',
    sw: ['#c4ccd6', '#35e8ff'], build: () => buildOverclockedPistol(),
    blurb: 'A polished-silver machine pistol with black panels, a cyan reactor in a glass tube standing up behind the slide, a tachometer that climbs as you fire, and six silver plates floating round it. The plates shuttle with every burst and the core pulses; aim and they close into a sleek armoured gun with one thin glowing seam; reload and they unfold while the magazine floats out, turns over and snaps back in. Inspect breaks it into fifteen parts that turn round once and reassemble.' },
  { id: 'hand_cannon_iron_judge', weapon: 'hand_cannon', name: 'The Iron Judge', rarity: 'legendary',
    sw: ['#0d0e10', '#ff7a1a'], build: () => buildIronJudge(),
    blurb: 'An industrial cannon squeezed into one hand: black, gunmetal and molten orange, the barrel four steel blocks held together by a bar of glowing energy. They float apart when idle, slide forward and lock when you aim, and split open for a blink with an orange shockwave when you fire. Reloading floats all five cartridges over the gun before they drop into their chambers. Inspect unfolds it into a little artillery piece and back.' },
  { id: 'hand_cannon_broadside', weapon: 'hand_cannon', name: 'Broadside', rarity: 'legendary',
    sw: ['#4a2c17', '#d8a836'], build: () => buildBroadside(),
    blurb: 'A pirate warship in one hand: a bronze naval cannon for a barrel, dark wooden hull with gold trim, a little mast and skull-and-crossbones flag, four hinged cannon ports and a ship\'s wheel behind the trigger guard. The flag waves and the ship rocks while you hold it; aim and the port covers flip open as the mast lowers. Every shot puffs smoke, recoils the four little guns and rocks the ship back. Reload rolls a cannonball down a ramp into the barrel and clicks the ports shut. Inspect is FULL BROADSIDE: the mast rises, the hull unfolds and all four guns fire in turn.' },
  { id: 'sawed_off_double_trouble', weapon: 'sawed_off', name: 'Double Trouble', rarity: 'legendary',
    sw: ['#0e0f11', '#ff7a14'], build: () => buildDoubleTrouble(),
    blurb: 'A short, chunky double-barrel built from rectangles and ridges in matte black, brushed steel and bright orange, with two massive barrel housings floating apart from the frame. Aim and they lock together while four armour plates push out to show the orange joints; every shot throws the housings backward and the plates out before they snap back. Reload splits the barrels right apart so two oversized shells can float in. Inspect breaks it into fourteen hovering pieces and reassembles it with a heavy clunk.' },
  { id: 'sawed_off_classic_shorty', weapon: 'sawed_off', name: 'Classic Shorty', rarity: 'good',
    sw: ['#6b4a2a', '#9aa2ab'], build: () => buildShorty(),
    blurb: 'The original Shorty: a pump shotgun cut to the legal minimum, with its tube magazine, ribbed slide handle and bird\'s-head grip. It was its own weapon until it was merged into the Sawed-Off, which took its name.' },
  { id: 'grenade_launcher_orbital', weapon: 'grenade_launcher', name: 'Orbital Strike', rarity: 'legendary',
    sw: ['#e9edf0', '#ff7a1a'], build: () => buildOrbitalStrikeLauncher(),
    blurb: 'A chunky white-and-black launcher dressed as a little military satellite: blue solar wings folded flat at rest, an orange reactor, a targeting dish and a turning grenade cylinder. Aim and the wings unfold and the dish rises. Where a grenade lands, an orange beam drops from the sky for a fifth of a second over a holographic target ring. The damage is the Grenade Launcher\'s own. Inspect puts out four stabiliser arms and a spinning holographic globe.' },
  { id: 'minigun_redline', weapon: 'minigun', name: 'Redline', rarity: 'legendary',
    sw: ['#0b0b0e', '#ff2030'], ownInspect: true, build: () => buildRedlineMinigun(),
    blurb: 'A bulky, angular black minigun with six dark barrels and sharp crimson light strips. Six armour plates cover the barrels at rest; when you aim or fire they slide back and spread to show the barrels and a glowing red reactor, a red light runs down each barrel as the motor winds up, and red holographic rings turn round the cluster. Stop and the rings fall in and the plates close. A reload powers the reactor down and opens the ammunition door. After 100 shots in a row it goes into SYSTEM OVERLOAD: red circuitry on the plates, a flashing reactor and red arcs between the barrels. Looks only.' },
  { id: 'ak20_hacker', weapon: 'ak20', name: 'Hacker AK', rarity: 'rare', look: { hit: 'hack' },
    sw: ['#08090a', '#2dff6a'], build: () => buildHackerAK(),
    blurb: 'The Hacker Pistol, full size: a void-black AK with green outlines and a screen of 1s and 0s down the receiver. Black rounds on a green trail, a laser-blaster crack, the same flash and scrambling damage number, and what it kills glitches into an ERROR and is gone.' },
  { id: 'revolver_midas', weapon: 'revolver', name: 'Midas Revolver', rarity: 'epic', look: { hit: 'gold' },
    sw: ['#ffc83d', '#b0101f'], build: () => buildMidasRevolver(),
    blurb: 'Solid gold, rubies in the grips, a crown for a front sight. Drawn, it drops in as bars of gold. Gold rounds on a gold trail and a coin rings after every shot; a hit sprays coins and the damage counts up like a till; whoever it kills turns to a gold statue and shatters into coins.' },
  { id: 'pistol_frost', weapon: 'pistol', name: 'Frost Pistol', rarity: 'epic', look: { hit: 'frost' },
    sw: ['#9aeaff', '#2a78d0'], build: () => buildFrostPistol(),
    blurb: 'The standard pistol frozen solid and bristling with ice crystals, cold vapour curling off it. Icicle rounds and a ring of struck glass after every shot; a hit sprays ice and frosts the edge of the victim\'s screen; whoever it kills freezes and shatters like glass.' },
  { id: 'ak20_xerror', weapon: 'ak20', name: 'X!@&!@', rarity: 'mythic', look: { hit: 'error' },
    sw: ['#0a0000', '#ff2a3d'], build: () => buildErrorAK(),
    blurb: 'It is not supposed to be here. A red-and-black error object in the shape of a rifle: the textures crawl, pieces that did not load drift and jump round it, a NULL cube turns under the barrel. Drawn, it teleports together. Rounds are red errors, the shot is a corrupted signal, and whoever it hits is overwritten with X!@&!@.' },
  { id: 'revolver_sheriff', weapon: 'revolver', name: 'Sheriff', rarity: 'rare',
    sw: ['#343c46', '#c99b47', '#62301d'], build: () => buildSheriffRevolver(),
    blurb: 'Octagonal barrel, engraved nickel frame, walnut birds-head grip and a sharper frontier crack.' },
  { id:'revolver_final_notice', weapon:'revolver', name:'Final Notice', rarity:'rare',
    sw:['#24272b','#c19a56','#332322'], build:() => buildFinalNoticeRevolver(),
    blurb:'Blackened steel, a brass stamp grip, and a last round that closes the account.' },
  { id:'vector_crimson', weapon:'vector', name:'Crimson Vector', rarity:'rare',
    sw:['#a71b24','#18191b'], build:() => buildCrimsonVector(),
    blurb:'Red chassis, deep black lower housing, straight magazine and a skeletal stock.' },
  {id:'grenade_launcher_industrial',weapon:'grenade_launcher',name:'Industrial Revolution',rarity:'rare',
    sw:['#b98539','#f4c575','#302925'],build:() => buildIndustrialLauncher(),look:{gearBlast:true},
    blurb:'A brass drum and steam vents. Its grenades burst into a spinning, glowing gear outline.'},
  {id:'grenade_launcher_sandstorm',weapon:'grenade_launcher',name:'Sandstorm',rarity:'rare',raw:true,noMech:true,
    sw:['#b39969','#263039','#f18525'],ownInspect: true, build:() => buildSandstormLauncher(),
    blurb:'A four-part drill hides the muzzle. Inspect to see what the rig digs up.'},
  // ✒️ The emoticon family. One bit deep, and they all fire "-".
  { id: 'ak20_emoticon', weapon: 'ak20', name: 'Emoticon AK', rarity: 'rare',
    sw: ['#f6f6f6', '#0d0d0d'], build: () => buildEmoticonAK(), look: { projectile: 'dash', bulletColor: 0xf6f6f6 },
    blurb: 'The text gun, stretched into three dimensions. Fires "-".' },
  {id:'sg8_iron_maiden',weapon:'sg8',name:'Iron Maiden',rarity:'legendary',raw:true,noMech:true,noMagic:true,
    sw:['#23262b','#67727b','#681b22'],ownInspect: true, build:() => buildIronMaiden(),
    blurb:'Four hydraulic jaws and an automatic shell press. Every unit passes Quality Control.'},
  { id: 'srx_8bit', weapon: 'srx', name: '8-Bit SR-X', rarity: 'good',
    sw: ['#2a2e34', '#55ddff'], build: () => buildPixelSniper(),
    blurb: 'Loads in a pixel at a time. Fires a chiptune.' },
  { id: 'ak20_8bit', weapon: 'ak20', name: '8-Bit AK-20', rarity: 'good',
    sw: ['#2a2e34', '#ffaa33'], build: () => buildPixelAK20(),
    blurb: 'Same pixel-sprite trick as the 8-Bit SR-X. Banana mag, one voxel at a time.' },
  { id: 'sg8_8bit', weapon: 'sg8', name: '8-Bit SG-8', rarity: 'good',
    sw: ['#2a2e34', '#dd3333'], build: () => buildPixelSG8(),
    blurb: 'Loads in a pixel at a time. Two shells glowing red through the receiver.' },
  { id: 'revolver_8bit', weapon: 'revolver', name: '8-Bit Revolver', rarity: 'good',
    sw: ['#2a2e34', '#d8a840'], build: () => buildPixelRevolver(),
    blurb: 'The short one of the pixel family. Fires a chiptune, reloads in blips.' },
  { id: 'vector_8bit', weapon: 'vector', name: '8-Bit Vector', rarity: 'good',
    sw: ['#2a2e34', '#66ddaa'], build: () => buildPixelVector(),
    blurb: 'Boxy sprite, straight mag, a strip of green pixels standing in for rounds.' },
  { id: 'shorty_outlaw', weapon: 'sawed_off', name: 'Outlaw Shorty', rarity: 'rare',
    sw: ['#c8a040', '#6a3a1a'], build: () => buildOutlawShorty(),
    blurb: 'Sawn-off lever action. Drawn, it spin-cocks round the loop.' },
  // 🔥 FFA Legend: the real weapon, cursed -- obsidian, spikes, black and red fire.
  { id: 'ak20_legend', weapon: 'ak20', name: 'FFA Legend AK', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendAK(), look: { projectile: 'hellfire', bulletColor: 0xff2a1a },
    blurb: 'Not held: lit. It forms out of ash, glows hotter the faster you fire, sprays embers every shot and flares every tenth. The magazine turns to ash, and a burning one takes its place.' },
  { id: 'pistol_legend', weapon: 'pistol', name: 'FFA Legend Pistol', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendPistol(), look: { projectile: 'hellfire', bulletColor: 0xff2a1a },
    blurb: 'A sidearm that has been to hell and came back for more.' },
  { id: 'sg8_legend', weapon: 'sg8', name: 'FFA Legend SG8', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendSG8(), look: { projectile: 'hellfire', bulletColor: 0xff2a1a },
    blurb: 'Comes out folded flat and glowing, then assembles itself into the shotgun. Every shot flips the whole gun a full turn.' },
  { id: 'srx_legend', weapon: 'srx', name: 'FFA Legend SR-X', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendSRX(), look: { projectile: 'hellfire', bulletColor: 0xff2a1a },
    blurb: 'A long black barrel crowned in spikes. The fire gives you away. Worth it.' },
  { id: 'vector_legend', weapon: 'vector', name: 'FFA Legend Vector', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendVector(), look: { projectile: 'hellfire', bulletColor: 0xff2a1a },
    blurb: 'Compact, spiked, on fire. Mostly on fire.' },
  { id: 'boombow_legend', weapon: 'boombow', name: 'FFA Legend Bow', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendBow(), look: { projectile: 'legend_arrow', bulletColor: 0xff2a1a },
    blurb: 'One dark piece in your hand. Two strings fold out, wings snap open and settle into the limbs. Every arrow leaves a red afterimage; to reload, toss it up and an arrow floats in.' },
  { id: 'taser_night_watch', weapon: 'taser', name: 'Night Watch', rarity: 'rare',
    sw: ['#2a2c31', '#d8302a'], build: () => buildNightWatch(),
    blurb: 'A pocket stun brick: two chrome teeth, a torch between them, a red rocker and a wrist cord. It crackles to itself.' },
  { id: 'rpg_siegebreaker', weapon: 'rpg', name: 'Siegebreaker', rarity: 'legendary',
    sw: ['#3a3f48', '#b8864a'], ownInspect: true, build: () => buildSiegebreaker(),
    blurb: 'A rectangular iron RPG that becomes a siege engine when you aim: ballista arms swing out, struts drop, the rocket moves onto a rail and a bowstring draws back. Inspect it and it knocks down a hologram castle. The rocket is the ordinary RPG round.' },
  {id:'javelin_thunderbird',weapon:'javelin_launcher',name:'Thunderbird',rarity:'legendary',raw:true,noMech:true,
    sw:['#263641','#7995a6','#5edcff'],ownInspect: true, build:() => buildThunderbird(),
    blurb:'A steel raptor with targeting sensors under its wings. Inspect to call the storm.'},
  { id: 'minigun_stormwing', weapon: 'minigun', name: 'Stormwing', rarity: 'rare',
    sw: ['#9aa6b4', '#39b8ff'], build: () => buildStormwing(),
    blurb: 'Grey steel and blue light. Aim, and the wings snap open and four more barrels slide out of them and fire with the main gun. Same damage: the extra barrels are for show.' },
  { id: 'chain_gun_clockwork_dragon', weapon: 'chain_gun', name: 'Clockwork Dragon', rarity: 'legendary',
    sw: ['#9a6a2e', '#ffa81c'], build: () => buildClockworkDragon(),
    blurb: 'A bronze dragon forged round the muzzle, the four barrels still spinning in its open mouth. Brass gears turn by the feed; hold the trigger and three rows of scales lift to show orange light and seep smoke. Inspect it for the dragon\'s breath. Still a Chain Gun: same damage and spin-up.' },
  { id: 'ak20_breach_protocol', weapon: 'ak20', name: 'Breach Protocol', rarity: 'legendary',
    sw: ['#16181c', '#ff1e30'], build: () => buildBreachProtocolAK(),
    blurb: 'Black armour, crimson stripes, a rifle that looks ready to take a door off. Four plates slide off the handguard to show red-lit rails; a piston under the barrel works with every shot. Inspect it for a breach simulation. Still an AK-20 underneath: same damage, recoil and accuracy.' },
  { id: 'throwing_knives_legend', weapon: 'throwing_knives', name: 'FFA Legend Daggers', rarity: 'legend',
    sw: ['#17121a', '#ff1a12'], build: () => buildLegendDaggers(), look: { projectile: 'blood_dagger', bulletColor: 0xff1a12 },
    blurb: 'Two obsidian daggers in hand, one floating in the middle, all leaving red laser aftertrails.' },
  // ✨ An entrance, and something that never stops while you hold it.
  { id: 'ak20_blueprint', weapon: 'ak20', name: 'Blueprint AK', rarity: 'rare',
    sw: ['#1a6aa8', '#8aeaff'], build: () => buildBlueprintAK(),
    blurb: 'The AK as its own technical drawing. It scans itself in, and flickers.' },
  { id: 'boombow_gravity_end', weapon: 'boombow', name: "Gravity's End", rarity: 'legendary',
    sw: ['#0c0c12', '#9a4aff'], ownInspect: true, build: () => buildGravitysEnd(),
    blurb: 'A bow that bends space. Two black crescents float round a tiny black hole with violet rings orbiting it; aim and they swing round into a ring, a shot flings them out and gravity pulls them back. Inspect it and it swallows itself, flashes, and rebuilds from a point. The arrow flies as the arrow always did.' },
  { id: 'throwing_knives_house_of_cards', weapon: 'throwing_knives', name: 'House of Cards', rarity: 'legendary', look: { hit: 'card' },
    sw: ['#15151c', '#ff2a3a'], ownInspect: true, build: () => buildHouseOfCards(),
    blurb: 'Razor playing cards: black steel, silver borders, glowing red suits. A fan of three with the ace of spades floating over it; every throw shuffles the rest. Inspect it for the Impossible Shuffle. Whoever it kills is shown the ace of spades. The cards throw exactly like the knives.' },
  { id: 'crossbow_fracture', weapon: 'crossbow', name: 'FRACTURE', rarity: 'legendary',
    sw: ['#0b0a14', '#a066ff'], build: () => buildFractureCrossbow(),
    blurb: 'A crossbow that looks like a broken object hanging in the air: 20 obsidian shards with real gaps between them, three jagged shards a side for limbs, a split rail, a shattered stock and a violet crystal where the receiver should join. They drift, snap together when you fire and come apart again. Same damage, bolt speed and fire rate as the Crossbow.' },
  { id: 'javelin_origami_emperor', weapon: 'javelin_launcher', name: 'THE ORIGAMI EMPEROR', rarity: 'mythic', look: { hit: 'origami' }, raw: true, noMech: true,
    sw: ['#f4f1ea', '#c7cfdb', '#2a5fd0', '#e0b040'], ownInspect: true, build: () => buildOriEmperor(),
    blurb: 'A Javelin launcher folded entirely from metallic paper: pearl-white and silver sheets creased in gold, with almost no machinery. A hexagonal tube of six folded panels that open like petals on a shot, a paper wing at the shoulder that spreads when you aim, a silver origami crane for a missile. A reload folds a cloud of paper fragments into a new missile; inspect unfolds the whole launcher into a giant crane that flaps once and folds back. Whoever it kills is circled by a flock of silver cranes that scatter and take them with them. Same damage, lock-on and flight as the Javelin.' },
  { id: 'crossbow_widowmaker', weapon: 'crossbow', name: 'WIDOWMAKER', rarity: 'legendary', look: { hit: 'web' },
    sw: ['#0e0e12', '#ff2a2a'], ownInspect: true, build: () => buildWidowmaker(),
    blurb: 'A mechanical spider that is also a crossbow. Eight legs fold along its sides; aim and they unfold into the bow arms. A shot snaps the front legs in, a reload sends a little spider crawling along the rail with the next bolt, and inspect stands it up and walks it across your view. Whoever it kills hangs in a giant red web that then shatters.' },
  { id: 'vector_glitch_exe', weapon: 'vector', name: 'GLITCH.EXE', rarity: 'rare', look: { hit: 'pixel' },
    sw: ['#0a0a10', '#2bf0ff'], build: () => buildGlitchVector(),
    blurb: 'A weapon that looks like reality failed to render. Parts of it flicker into fragments; its rounds leave neon pixel trails; the magazine breaks into 0s and 1s when you reload and reforms; what it kills turns into a pixelated hologram and glitches out of existence.' },
  { id: 'vector_neon_anarchy', weapon: 'vector', name: 'NEON//ANARCHY', rarity: 'legendary', look: { hit: 'error' },
    sw: ['#0b0b10', '#ff2bb0'], build: () => buildNeonAnarchy(),
    blurb: 'A rogue hacker\'s prototype, built lopsided on purpose: bare circuitry and a coil on the side you see, overlapping armour and hazard labels on the other. Aim and the side panels slide back; fire and the blocks shuttle and neon races along the deck while the hologram counter corrupts (OVERRIDE, UNSTABLE, SYSTEM ERROR). Inspect is SYSTEM HIJACK: a red skull, UNAUTHORIZED USER DETECTED, ACCESS GRANTED.' },
  { id: 'vector_deadlock', weapon: 'vector', name: 'DEADLOCK', rarity: 'legendary',
    sw: ['#3a3e46', '#ff3a1a'], build: () => buildDeadlock(),
    blurb: 'A classified corporate Vector with its own cooling department: two armoured heat-exchanger housings above and below the barrel that slide outward the longer you hold the trigger, showing six glowing heat sinks and venting steam when it runs hot. The receiver covers slide back on equip and the screen flashes DEADLOCK // READY. Reload is a PURGE CYCLE: the housings fling open and steam blasts sideways before they slam shut on the new magazine. Inspect is an EMERGENCY SHUTDOWN: an alarm, an orange barrel, four clamps clanking round it, a steam cloud, and a little shake.' },
  { id: 'm1_garand_clockwork_requiem', weapon: 'lever', name: 'The Clockwork Requiem', rarity: 'mythic', look: { hit: 'clock' }, noMagic: true,
    sw: ['#e9e0cf', '#d7ab45', '#14110f'], ownInspect: true, build: () => buildClockworkRequiem(),
    blurb: 'An astronomical timepiece that fires lost time. Ivory and gold plates float round a black core, an orrery turns above the receiver, and gold rings down the barrel lock for an instant and surge forward with every shot. Reloading throws the clip up and rewinds time to rebuild it. A kill raises a clock face whose hands spin backward as the target breaks into fragments of time.' },
  { id: 'crossbow_chronos_engine', weapon: 'crossbow', name: 'Chronos Engine', rarity: 'legendary',
    sw: ['#c79a45', '#ffa42e'], ownInspect: true, build: () => buildChronosEngine(),
    blurb: 'A pocket watch turned into a crossbow. The bolt rail runs through a big brass clock casing with a ticking escape wheel and a rocking balance wheel; the limbs are two hinged clock-hand arms that snap in when you fire; a winding key turns as you reload; and the stock is a hollow brass frame with a pendulum swinging in it. Still just a Crossbow.' },
  { id: 'mauser_phantom_circuit', weapon: 'mauser', name: 'PHANTOM CIRCUIT', rarity: 'legendary',
    sw: ['#2a2d33', '#40f0ff'], build: () => buildPhantomCircuit(),
    blurb: 'A cyber-espionage broomhandle with a cloaking system in its frame: interlocking graphite plates over the receiver and six narrow armour strips that slide into place along the barrel when you draw it. Each shot sends a cyan pulse back along the strips, a digital distortion crawls down the barrel every few seconds, and reload parts the strips to show the glowing frame. Inspect is NOW YOU SEE ME: a scan runs grip to muzzle, the pistol vanishes to a faint outline and snaps back together, CLICK-CLICK-CLICK-CLACK, PHANTOM CIRCUIT // ONLINE. It is never really invisible.' },
  { id: 'flamethrower_disco_inferno', weapon: 'flamethrower', name: 'DISCO INFERNO', rarity: 'rare',
    sw: ['#e4e8f4', '#ff2bb0'], build: () => buildDiscoInferno(),
    blurb: 'A nightclub with a pilot light. A disco ball spins over the barrel, the speakers pulse, confetti flies out with the flames, and hold the trigger and four spotlights unfold and sweep. Reload swaps the glowing tank; inspect is DISCO FEVER.' },
  { id: 'p90_ironclad', weapon: 'p90', name: 'IRONCLAD', rarity: 'epic',
    sw: ['#5a626c', '#d2842a'], build: () => buildIronclad(),
    blurb: 'A tiny armoured vehicle in the shape of a P90. Three layers of riveted plate on each side, a hexagonal opening sunk into an armoured housing, a long open cassette between two rails, and a bolt that shuttles in its window. Reload: the clamps swing open, the cover plates slide apart, the cassette lifts out and a fresh one locks in. Inspect: it rolls side to side while the armour opens up.' },
  { id: 'sg8_abyssal_sovereign', weapon: 'sg8', name: 'THE ABYSSAL SOVEREIGN', rarity: 'mythic', look: { hit: 'angler' },
    sw: ['#d9d2bc', '#4af0d8'], build: () => buildAbyssalSovereign(),
    blurb: 'A shotgun made of the skull and bones of an ancient anglerfish. Six gaping, tooth-lined mouths snap open together and throw spectral teeth; the stock is a cage of fossil ribs; lure tendrils glow and sway. Reload: a gullet swallows each shell. Inspect: a long lure grows out of the skull and an eye opens in one of the mouths. Its teeth chatter when an enemy you can see is near. Its kills end with a giant spectral anglerfish swallowing the body.' },
  { id: 'continuum_hypercube', weapon: 'continuum', name: 'Hypercube', rarity: 'rare', raw: true, noMech: true,
    sw: ['#181e24','#9860ff','#edddff'], ownInspect: true, build: () => buildHypercubeContinuum(),
    look: { bulletColor: 0xb788ff, projectile: 'beam' },
    blurb: 'Sixteen vertices, thirty-two edges, and a real fourth-dimensional rotation. Inspect to split the four armor sections and unfold the chamber.' },
  { id: 'rpd_iron_centipede', weapon: 'rpd', name: 'Iron Centipede', rarity: 'rare', raw: true, noMech: true,
    sw: ['#252b31','#7a1e29','#ff263b'], ownInspect: true, build: () => buildIronCentipede(),
    blurb: 'An armored living belt. Inspect to let it escape across the receiver and coil around the barrel. R cycles the belt cosmetically without restoring ammunition.' },
  { id: 'revolver_donut', weapon: 'revolver', name: 'The Glazer', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutRevolver(), look: { projectile: 'donut', bulletColor: 0xff78bd, bulletSize: 0.075 },
    blurb: 'The cylinder is a frosted donut. Sprinkles orbit it because subtlety lost.' },
  { id: 'ak20_donut', weapon: 'ak20', name: 'Glazed AK', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutAK20(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'Pink chrome receiver, frosted donut core, and sprinkles orbiting the muzzle.' },
  { id: 'rpg_donut', weapon: 'rpg', name: 'Rocket Cruller', rarity: 'donut',
    sw: ['#f0559c', '#74dcc0', '#e0a45c'], build: () => buildDonutRPG(), look: { projectile: 'donut', bulletColor: 0xff78bd, bulletSize: 0.15 },
    blurb: 'A frosted launcher with a mint warhead and a sprinkled cruller for a heat sleeve. The rocket leaves with dessert-level disrespect.' },
  { id: 'machine_pistol_donut', weapon: 'machine_pistol', name: 'Glazed Uzi', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutMachinePistol(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'A tiny pink-metal bullet hose with a donut threaded through the receiver.' },
  { id: 'sg8_donut', weapon: 'sg8', name: 'Powdered Pump', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutSG8(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'A donut shotgun: loud, frosted, and absolutely not breakfast-safe.' },
  { id: 'srx_donut', weapon: 'srx', name: 'Long John SR-X', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutSRX(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'A sniper skin with a donut core and a suspicious amount of sparkle.' },
  { id: 'vector_donut', weapon: 'vector', name: 'Sprinkle Vector', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutVector(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'Fast metal bits slam together, then the donut seats itself with a cling.' },
  { id: 'grenade_launcher_donut', weapon: 'grenade_launcher', name: 'Glaze Launcher', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutGrenadeLauncher(), look: { projectile: 'donut', bulletColor: 0xff78bd, bulletSize: 0.13 },
    blurb: 'A frosted launcher with orbiting sprinkles and a ring that threads itself on draw.' },
  { id: 'minigun_donut', weapon: 'minigun', name: 'Sprinkle Spinner', rarity: 'donut',
    sw: ['#f0559c', '#74dcc0', '#5a3220'], build: () => buildDonutMinigun(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'A heavy donut machine that should probably come with a napkin.' },
  { id: 'mp40_donut', weapon: 'mp40', name: 'Creamline MP40', rarity: 'donut',
    sw: ['#f0559c', '#fff0dc', '#74dcc0'], build: () => buildDonutMP40(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'A compact classic SMG, rebuilt in pink chrome and icing.' },
  { id: 'shorty_donut', weapon: 'sawed_off', name: 'Doughboy Shorty', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutShorty(), look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'A sawed-off donut shotgun that enters like expensive kitchenware.' },
  { id: 'akimbo_apex', weapon: 'akimbo', name: 'Apex Pistols', rarity: 'rare', noMech: true,
    sw: ['#23272e', '#ff243a'], build: () => buildAkimboApexPair(), look: { projectile: 'apex_dark_matter', bulletColor: 0xff243a },
    blurb: 'Blackened steel with red inlays. Each shot cuts a black trail threaded with red sparks.' },
];
// 🔥 FFA Legend skins unlock from FFA: a million damage or five thousand wins.
// Wrapped because it runs while the file is still loading -- skins restored
// from the last session are applied before currentUser has even been declared,
// and reading it then throws and stops the game (the crash that happened once
// already with an equipped skin). Until login, a Legend is simply locked.
function ffaLegendUnlocked() {
  try { return !!(currentUser && (currentUser.isAdmin || currentUser.ffaLegend)); } catch (e) { return false; }
}
// For admins only: in no case and no shop, on nobody else's list, and the server passes them on from nobody else (ADMIN_SKIN_IDS there)
const ADMIN_MODEL_SKIN_IDS = new Set(['machine_pistol_neko', 'crossbow_neko', 'katana_neko', 'molotov_neko']);
function skinForMe(skin) { try { return !ADMIN_MODEL_SKIN_IDS.has(skin.id) || !!currentUser?.isAdmin; } catch (e) { return false; } }
function isLegendLocked(skin) { return !!(skin && skin.rarity === 'legend' && !ffaLegendUnlocked()); }
function isCaseSkinLocked(skin) {
  if (!skin) return false;
  if (!skinForMe(skin)) return true;
  const caseLocked = (typeof GATED_MODEL_SKIN_IDS !== 'undefined' && GATED_MODEL_SKIN_IDS.has(skin.id)) ||
    (typeof GATED_MELEE_MODEL_SKIN_IDS !== 'undefined' && GATED_MELEE_MODEL_SKIN_IDS.has(skin.id));
  if (!caseLocked) return false;
  try { return !ownsSkin(skin.id); } catch (e) { return true; }
}
function ffaLegendProgressText() {
  let d = 0, w = 0;
  try { d = Math.floor(currentUser?.ffaDamage || 0); w = currentUser?.ffaWins || 0; } catch (e) {}
  return d.toLocaleString('en-US') + ' / 1,000,000 FFA damage · or · ' + w.toLocaleString('en-US') + ' / 5,000 FFA wins';
}
// Put every equipped Legend on or back off, as the lock changes: at login, at
// logout, and the moment one is earned.
function refreshLegendSkins() {
  try {
    for (const [wid, sid] of Object.entries(equippedModelSkins))
      if (MODEL_SKINS.some(m => m.id === sid && (m.rarity === 'legend' || GATED_MODEL_SKIN_IDS.has(m.id)))) applyModelSkin('gun', wid);
    for (const [bid, sid] of Object.entries(equippedMeleeModelSkins))
      if (MELEE_MODEL_SKINS.some(m => m.id === sid && (m.rarity === 'legend' || GATED_MELEE_MODEL_SKIN_IDS.has(m.id)))) applyModelSkin('melee', bid);
    for (const [bid, sid] of Object.entries(equippedSupportModelSkins))
      if (GATED_MELEE_MODEL_SKIN_IDS.has(sid)) applyModelSkin('support', bid);
    weaponModels.forEach((m, i) => dressGun(m, WEAPONS[i].id));          // some wraps are yours only once we know who you are
  } catch (e) {}
}
const MODEL_SKINS_BY_WEAPON = {};
for (const ms of MODEL_SKINS) if (skinIsLive(ms.id)) (MODEL_SKINS_BY_WEAPON[ms.weapon] ||= []).push(ms);

// The realistic military model skins (AK-47 through M2 Flamethrower) are
// gated behind Gen 1 cases, unlike the rest of MODEL_SKINS which stay free.
// They still live in MODEL_SKINS itself — same picker, same build-fn model
// swap — this only adds them to the unlock pool and to the picker's lock
// check below.
const GEN1_GATED_MODEL_SKIN_IDS = new Set([
  'ak20_ak47_wood', 'burst_m4a1', 'flechette_bullpup', 'vector_mp5',
  'ak20_polygon', 'burst_famas', 'rpd_classic', 'vector_v2', 'p90_tuna',
  'rpd_m249', 'lever_winchester94', 'pistol_m9', 'sg8_remington870',
  'srx_dragunov', 'revolver_python', 'grenade_launcher_mgl', 'flamethrower_m2',
  'ak20_aks74u', 'burst_scar_h', 'm4a1_arena_hk416', 'm1_garand_fal', 'srx_m24', 'srx_light50', 'ak20_aug', 'burst_g11',
  'akimbo_1911', 'akimbo_micro_uzi', 'machine_pistol_uzi',
]);
// 🎬 Skin Case Gen 2 — Entrances. One rule decides what is in it: if the skin
// plays an animation when you draw it, it comes from this case. Crystals
// assembling into an AK, a balisong flipping open, a knife falling out of a
// black hole. Rarity here only sets the odds — the server weights the roll
// legendary 2 : rare 3 : good 6 and always deals a skin you are missing first,
// so no case is wasted until the set is complete.
// Mirrors GEN2_SKIN_IDS in server.js (gotcha #4): the server owns the roll and
// the ownership record, this list only decides what the picker locks.
const GEN2_MODEL_SKIN_IDS = new Set([
  'taser_night_watch',   // Night Watch: the pocket stun brick
  'rpg_cardboard_calamity','minigun_budget_cuts','revolver_banana_split','ak20_missing_texture',
  'throwing_knives_moms_slipper','hand_cannon_certified_brick',
  'nail_gun_factory_override',
  'rpd_iron_centipede',
  'continuum_hypercube',
  'rpg_siegebreaker', 'javelin_katyusha', 'p90_ppsh41',                                  // (no skin is free: server.js GEN2_LEGENDARY / GEN2_RARE_SKIN_IDS)
  'burst_trident_protocol',
  'm1_garand_iron_express',
  'swap_gun_paradox',
  'p90_megalodon',
  'grenade_launcher_industrial',
  'grenade_launcher_sandstorm',
  'javelin_thunderbird',
  'sg8_iron_maiden',
  'duelist_checkmate',
  'minigun_stormwing',                                          // (no skin is free: server.js GEN2_RARE_SKIN_IDS)
  'revolver_final_notice','vector_crimson',
  'revolver_donut', 'ak20_donut', 'rpg_donut', 'machine_pistol_donut', 'pistol_donut',
  'sg8_donut', 'srx_donut', 'vector_donut', 'grenade_launcher_donut', 'minigun_donut',
  'mp40_donut', 'deagle_donut', 'shorty_donut',
  'revolver_midas', 'pistol_frost', 'ak20_xerror', 'revolver_shatterpoint', 'machine_pistol_overclocked', 'p90_ironclad', 'hand_cannon_iron_judge', 'hand_cannon_broadside', 'sawed_off_double_trouble', 'sawed_off_classic_shorty', 'lever_classic_garand', 'grenade_launcher_orbital', 'minigun_redline',            // the Gen 2 case's two new top rarities: EPIC and MYTHIC (server.js GEN2_EPIC_SKIN_IDS / GEN2_NEW_MYTHIC_SKIN_IDS)
  'ak20_rainbow', 'ak20_hyperspace', 'ak20_blueprint', 'sg8_portal', 'vector_portal',
  'railgun_portal_detector', 'p90_quantum_scanner', 'freeze_hyperslush', 'firework_showman',
  'shorty_outlaw', 'snub_gunslinger', 'deagle_glitch', 'deagle_phantom', 'vector_glitch_exe', 'vector_neon_anarchy', 'vector_deadlock', 'flamethrower_disco_inferno', 'crossbow_widowmaker', 'throwing_knives_house_of_cards', 'boombow_gravity_end', 'harpoon_octopus',
  'burst_cannon_phantom', 'plasma_carbine_fishbowl', 'paintball_fishbowl', 'coilgun_clockwork',
  'rpd_clockwork_belt', 'smart_smg_neon', 'p90_neon_sign', 'portal_launcher_constellation',
  'railgun_constellation', 'pistol_origami', 'xm7_bricks', 'vector_brick_labeler',
  'shorty_buzzdraw', 'srx_8bit', 'ak20_8bit', 'sg8_8bit', 'revolver_8bit', 'vector_8bit',
  'shorty_8bit',
  'ak20_cyberpunk', 'srx_cyberpunk', 'sg8_cyberpunk', 'vector_cyberpunk', 'pistol_cyberpunk', 'mp40_cyberpunk', 'revolver_cyberpunk',
  'pistol_electron', 'rpg_black_hole', 'srx_absolute_zero', 'sg8_tectonic',
  'akimbo_apex', 'railgun_oblivion', 'railgun_crimson_protocol', 'machine_pistol_money_gun', 'sawed_off_baguette', 'freeze_gun_lava_lamp', 'cycler_smartphone',   // (no skin is free: server.js GEN2_RARE / LEGENDARY / GOOD_SKIN_IDS)
]);
const GEN2_MELEE_MODEL_SKIN_IDS = new Set([
  'combat_axe_stop_sign',
  'combat_axe_guillotine','knife_mirror_dimension',
  'sledge_foundry',
  'scythe_soul_harvester',
  'katana_donut', 'knife_hyperspace', 'knife_butterfly', 'knife_singularity', 'lightsabre_singularity',
  'katana_laser', 'katana_sakura', 'katana_thunder', 'combat_axe_frost', 'shock_baton_thunder',
  'spear_thunder', 'knife_balloon', 'bat_inflatable', 'frying_pan_pizza_cutter',
  'sabre_balloon', 'katana_tidal_fang', 'knife_twin', 'chainsaw_newspaper', 'chainsaw_iron_jaws', 'knife_hammer_sickle', 'katana_tape_measure', 'katana_event_horizon',
]);
// 🎬 Utility skins that make an entrance come out of Gen 2 too (no skin is free).
const GEN2_SUPPORT_MODEL_SKIN_IDS = new Set(['frag_stopwatch', 'black_hole_sputnik', 'frag_spider','freeze_ray_absolute_zero']);
GEN2_SUPPORT_MODEL_SKIN_IDS.add('medkit_donuts').add('grapple_spider');   // Emergency Donuts and the web-shooting Spider
GEN2_SUPPORT_MODEL_SKIN_IDS.add('moon_mine_eclipse');   // (no skin is free: server.js GEN2_LEGENDARY_SKIN_IDS)
// 🧟 Earned, never bought or pulled: the server hands this over the first time you call for the way out of the Zombie Tower
// (socket 'zombieTowerWin', mirrored by ZOMBIE_TOWER_SKIN_IDS in server.js). It is in no case and no bundle.
const TOWER_MODEL_SKIN_IDS = new Set(['ak20_field_radio']);
// 🏆 Earned at the end of a ranked season by finishing it at Legend rank: never bought, pulled or won any other way (server.js SEASON_SKIN_IDS grants it when the season is closed).
const SEASON_MODEL_SKIN_IDS = new Set(['ak20_phoenix_reign']);
// 🐉 Gen 3: the newest skins have their own case. Mirrors GEN3_SKIN_IDS in server.js (no skin is free).
const GEN3_MODEL_SKIN_IDS = new Set(['ak20_glitched_reality', 'javelin_origami_emperor', 'sg8_abyssal_sovereign', 'm1_garand_clockwork_requiem', 'minigun_hungry_garden','srx_point_of_no_return', 'crossbow_seraphim', 'revolver_clockbreaker', 'minigun_puppetmaster', 'revolver_relic_six', 'flamethrower_dragons_maw','revolver_deadeye','crossbow_permafrost','m1_garand_thunderclap','amr_event_horizon','minigun_iron_behemoth', 'crossbow_chronos_engine', 'crossbow_fracture', 'railgun_penteract', 'chain_gun_clockwork_dragon', 'ak20_breach_protocol', 'lever_remembrance', 'mauser_phantom_circuit',
  'm1_garand_paradox','revolver_sixth_dimension','revolver_broken_promise','sg8_twin_paradox','crossbow_axiom', ...ROUND4_GUN_SKINS.map(s => s.id),
  ...MILITECH_GUN_SKINS.map(s => s.id),
  'srx_dead_frequency','hand_cannon_hourglass','ak20_paper_kingdom','rpg_false_sun',
  'ak20_crimson_eclipse','srx_frostfall_sovereign',
  'ak20_carrot47','srx_french_warfare','flamethrower_moms_hair_dryer','railgun_aa_battery',
  'crossbow_office_supplies','rpg_plunger_launcher','revolver_finger_guns','boombow_coat_hanger',
  'ak20_brick_blaster','sg8_double_trouble','crossbow_ballista','revolver_roulette','flamethrower_extinguisher','p90_dragonling','srx_observatory','minigun_carnival','akimbo_finger_guns']);
const GEN3_MELEE_MODEL_SKIN_IDS = new Set(['katana_lightsaber','riot_shield_refrigerator','spear_hollow_king','katana_fractured_reality', 'scythe_bloodstorm','scythe_deaths_head','chain_hammer_bonebreaker','katana_glass_fang','katana_school_supplies','sledge_bonk_stick','riot_shield_nope']);   // Gen 3 holds melee skins too
const GEN3_SUPPORT_MODEL_SKIN_IDS=new Set(['frag_tactical_quack','moon_mine_tactical_potato','freeze_ray_refrigerator','medkit_band_aid']);
// 🗳️ SKIN VOTE (game): the once-free skins Andy brought back come from the Gen 3 case (no skin is free)
GEN3_MODEL_SKIN_IDS.add('grenade_launcher_watermelon').add('srx_antimatter');
for (const id of ['ak20_emoticon','ak20_hacker','grenade_launcher_hacker','paintball_blackout','pistol_blaster','pistol_hacker','pistol_stealth_cipher','revolver_sheriff','rpg_nuke','rpg_water_balloon','srx_stealth_longwatch']) GEN3_MODEL_SKIN_IDS.add(id);
for (const id of ['combat_axe_hacker','fists_one_fist','fists_cat_claws','fists_limitless','riot_shield_bin_lid','spear_trident']) GEN3_MELEE_MODEL_SKIN_IDS.add(id);
for (const id of ['frag_hacker','grapple_fishing_rod','medkit_laptop','medkit_tablet','medkit_pizza']) GEN3_SUPPORT_MODEL_SKIN_IDS.add(id);
const gen3ItemSkin=id=>GEN3_MELEE_MODEL_SKIN_IDS.has(id)||GEN3_SUPPORT_MODEL_SKIN_IDS.has(id);
const GATED_MODEL_SKIN_IDS = new Set([...ADMIN_MODEL_SKIN_IDS, ...GEN1_GATED_MODEL_SKIN_IDS, ...GEN2_MODEL_SKIN_IDS, ...GEN3_MODEL_SKIN_IDS, ...TOWER_MODEL_SKIN_IDS, ...SEASON_MODEL_SKIN_IDS, ...PVP_SHOP_CATALOG.exclusiveSkins]);
const GATED_MELEE_MODEL_SKIN_IDS = new Set([...ADMIN_MODEL_SKIN_IDS, ...GEN2_MELEE_MODEL_SKIN_IDS,...GEN2_SUPPORT_MODEL_SKIN_IDS,
  ...GEN3_MELEE_MODEL_SKIN_IDS,...GEN3_SUPPORT_MODEL_SKIN_IDS]);
for (const id of GEN1_GATED_MODEL_SKIN_IDS) {
  const ms = MODEL_SKINS.find(m => m.id === id);
  if (ms && !GEN1_SKIN_BY_ID[id]) { GEN1_SKIN_DEFS.push(ms); GEN1_SKIN_BY_ID[id] = ms; }
}

// Skins that were deleted for being the same model as a twin: whoever owned or wore one now has the twin.
const SKIN_SWAPS = { freeze_slushie: 'freeze_hyperslush', railgun_metal_detector: 'railgun_portal_detector', p90_barcode_scanner: 'p90_quantum_scanner', firework_champagne: 'firework_showman' };
let equippedModelSkins = (() => {
  try {
    const eq = JSON.parse(localStorage.getItem('pvp_model_skins')) || {};
    for (const w of Object.keys(eq)) if (SKIN_SWAPS[eq[w]]) eq[w] = SKIN_SWAPS[eq[w]];
    if(eq.machine_revolver==='machine_revolver_projector'){
      eq.auto_revolver ||= eq.machine_revolver;
      delete eq.machine_revolver;
      localStorage.setItem('pvp_model_skins',JSON.stringify(eq));
    }
    if (eq.bazooka === 'bazooka_tuba') {
      eq.rpg ||= eq.bazooka;
      delete eq.bazooka;
      localStorage.setItem('pvp_model_skins', JSON.stringify(eq));
    }
    return eq;
  } catch (e) { return {}; }
})();
dropArchivedEquips(equippedModelSkins);
// What the equipped model skin does to the rounds, by weapon. Empty for every
// skin that only changes the object in your hands, which is most of them.
const _modelSkinLook = {};
// The skin actually applied to each weapon -- not merely the one requested, since
// a locked skin falls back to stock -- so its sound and reload match what is shown.
const _activeModelSkin = {};
function _skinFxFor(weaponId) {
  const sk = _activeModelSkin[weaponId];
  return sk ? (SKIN_FX[sk.id] || null) : null;
}

function buildGunSkinViewModel(skin) {
  const m = skin.finishOnly ? skin.build(false) : skin.build();
  if (skin.finishOnly) {
    // Run the stock shape passes before applying the painted surfaces.
    blendProudSteps(m);
    _fuseModel(m);
    shinifyModel(m);
  } else if (skin.rarity !== 'donut' && !skin.raw) _smoothModelSkin(m);
  prepViewModel(m, _skinHasMechanics(skin) ? skin.weapon : null, skin.weapon);
  if (skin.finishOnly || skin.stockHandling) {
    const idx = WEAPONS.findIndex(w => w.id === skin.weapon);
    const stock = classicOf(skin.weapon) || _baseWeaponModels[idx] || weaponModels[idx];
    const rest = stock._hipPosition.clone();     // a skin goes where guns go: not where the default was nudged to for its own shape
    if (stock.userData.hipOffset) rest.sub(new THREE.Vector3().fromArray(stock.userData.hipOffset));
    m.position.copy(rest);
    m._hipPosition.copy(rest);
    m._homePos.copy(rest);
    if (skin.stockSight) m._adsSightPose = weaponSightPose(stock);
    if (skin.stockShotOrigin) m._stockShotOrigin = stock._flash.position.clone();
    if (skin.finishOnly) {
      window.PVE_WEAPON_FINISH?.detail(m, skin.weapon);
      paintEclipseFinish(m, skin.weapon);
    }
  } else {
    try { blendProudSteps(m); } catch (e) {}
  }
  return m;
}

function setModelSkin(weaponId, skinId) { wearModelSkin('gun', weaponId, skinId); }
function setGunStatSkin(weaponId, skinId) {
  if (skinId && skinId !== 'stock') equippedGunStatSkins[weaponId] = skinId;
  else delete equippedGunStatSkins[weaponId];
  const def = BASIC_GUN_STAT_SKINS.find(s => s.weapon === weaponId && s.id === skinId);
  if (def && def.modelSkin) setModelSkin(weaponId, def.modelSkin);
  else if (weaponId === 'ak20' && (!def || skinId === 'stock')) setModelSkin(weaponId, null);
  applyGunSkinLook(weaponId);          // repaint it — after any model swap
  saveSkinEquips();
  updateAmmoHUD();
  updateWeaponSelector();
}
function setMeleeSkin(baseId, skinId) {
  if (skinId) equippedMeleeSkins[baseId] = skinId;
  else delete equippedMeleeSkins[baseId];
  saveSkinEquips();
  updateAmmoHUD();
  updateWeaponSelector();
}

// ── 🔪 Melee model skins ────────────────────────────────────────────────────
// The same idea as MODEL_SKINS, for the other hand: the object is another one, the item keeps its id, damage, range, cooldown and ability.
// How they are drawn stands in looks-melee-skins.js.

// ═════════════════════════════════════════════════════════════════════
// ♾️ FISTS → LIMITLESS. A pair, and not the same pair: a blue portal on the right fist, a red one on the left (they swirl, and
// the punch that lands flashes in the colour of the fist that threw it). Inspect (T) is the show: you look at the blue one, then
// the red one, raising each to your eyes in turn, back and forth (the six-seven); do it a couple of times and the third inspect
// goes on -- the two are brought together into one purple ball, and HOW MUCH they are merged is a throw of the dice (it sets
// how big the ball gets and how long it lasts). It bends your view while it burns; then it splits back into red and blue, you
// are thrown back a step, and everything returns to normal. Cosmetic only: the same fists, the same punches.
// ═════════════════════════════════════════════════════════════════════

const MELEE_MODEL_SKINS = [
  {id:'chain_hammer_bonebreaker',melee:'chain_hammer',name:'Bonebreaker',rarity:'legendary',raw:true,hands:true,
    sw:['#514953','#b9ad9b'],build:() => arsenalRemodels.bonebreaker(),blurb:'Interlocking bone-metal plates, faceted links, and a reinforced shaft.'},
  {id:'katana_glass_fang',melee:'katana',name:'Glass Fang',rarity:'epic',raw:true,hands:true,
    sw:['#83d5cf','#93adbe'],build:() => arsenalRemodels.glassFang(),blurb:'A translucent blade, notched spine, and angular hexagonal guard.'},
  {id:'katana_lightsaber',melee:'katana',name:'Lightsaber',rarity:'legendary',raw:true,hands:true,
    sw:['#c3cad2','#2f9bff'],build:() => buildLightsaberKatana(),blurb:'A retractable energy blade: drawn, it runs out of the hilt and hums.',
    equip:'ignite',equipMs:700,equipSfx:['ignite','hum']},
  {id:'riot_shield_refrigerator',melee:'riot_shield',name:'Refrigerator',rarity:'basic',raw:true,hands:true,
    sw:['#eef0ee','#c9d1d8'],build:() => buildFridgeShield(),blurb:'A whole fridge door, magnets and all. The milk comes with it.'},
  {id:'riot_shield_nope',melee:'riot_shield',name:'NOPE',rarity:'good',raw:true,hands:true,
    sw:['#bb925f','#261d1c'],build:() => buildNopeShield(),blurb:'Two strips of tape, a viewing slot, and a firm NO.'},
  {id:'combat_axe_guillotine',melee:'combat_axe',name:'Guillotine',rarity:'rare',raw:true,hands:true,
    sw:['#242b31','#b2c0c5','#f54632'],build:() => buildGuillotineAxe(),
    blurb:'Three sections on locking rails. They split on windup and lock before the cut.',
    equip:'build',equipMs:720,equipSfx:['slideout','clack']},
  {id:'scythe_soul_harvester',melee:'scythe',name:'Soul Harvester',rarity:'mythic',raw:true,
    hands:true,sw:['#23242f','#3fd8ff','#dfffff'],build:() => buildSoulHarvester(),
    blurb:'The blade is not attached. It floats off the haft in cold light while souls circle it and pale motes lift away, and it leaves afterimages when you move or swing.',
    equip:'warp',equipMs:900,equipSfx:['warp','chime']},
  {id:'combat_axe_stop_sign',melee:'combat_axe',name:'STOP Sign',rarity:'basic',raw:true,hands:true,
    sw:['#c81e24','#f2f3f5','#9aa1a8'],build:() => buildStopSignAxe(),
    blurb:'A street sign pulled up post and all. The top edge has been ground sharp.',
    equip:'flip',equipMs:850,equipSfx:['whoosh','clink']},
  {id:'katana_event_horizon',melee:'katana',name:'Event Horizon',rarity:'rare',raw:true,hands:true,
    sw:['#171124','#a879ff','#e8ecff'],build:() => buildEventHorizonKatana(),
    blurb:'A dark blade full of drifting stars. Every deflect flashes violet at impact.'},
  { id: 'chainsaw_iron_jaws', melee: 'chainsaw', name: 'Iron Jaws', rarity: 'rare', raw: true, hands: true,
    sw: ['#28343d','#d3e2ea','#ff273a'], build: () => buildIronJaws(),
    blurb: 'Twin steel jaws on a motorized hinge. The teeth race during Rev Up, and the jaws bite down on contact.',
    equip: 'build', equipMs: 720, equipSfx: ['slideout','clink'] },
  { id: 'sledge_foundry', melee: 'sledge', name: 'The Foundry', rarity: 'rare', raw: true, hands: true,
    sw: ['#252a2d','#ff8a24','#56646b'], build: () => buildFoundrySledge(),
    blurb: 'Four forging blocks around a molten core. Wind up, lock the head, and strike. Inspect to reforge it one block at a time.',
    equip: 'build', equipMs: 720, equipSfx: ['clink','clack'] },
  { id: 'riot_shield_bin_lid', melee: 'riot_shield', name: 'Trash Can Lid', rarity: 'good',
    sw: ['#a8aeb4', '#6e747a'], build: () => buildBinLid(),
    blurb: 'Galvanised, dented, and legally a shield.' },
  { id: 'fists_limitless', melee: 'fists', name: 'Limitless', rarity: 'rare', raw: true,
    sw: ['#2f7bff', '#ff2a2a'], build: () => buildLimitless(),
    blurb: 'Blue in the right hand, red in the left. Inspect them. Then inspect them again.' },
  { id: 'knife_twin', melee: 'knife', name: 'Twin Knife', rarity: 'good', raw: true,
    sw: ['#d8d8d8', '#2a2c32'], build: () => buildTwinKnives(),
    blurb: 'Drawn, both knives are flipped up and caught, one in each hand. It was a weapon of its own once.',
    equip: 'flip', equipMs: 850, equipSfx: ['whoosh', 'clink'] },
  { id:'spear_hollow_king', melee:'spear', name:'THE HOLLOW KING', rarity:'mythic', raw:true, hands:true,
    sw:['#252430','#c9a35b','#73517f'], build:() => buildImpossibleSkin('hollowKing'),
    blurb:'The inverted crown folds into a single point on a thrust and lifts off the shaft during inspect.' },
  { id: 'spear_trident', melee: 'spear', name: 'Trident', rarity: 'good',
    sw: ['#d4a935', '#1f9fae'], build: () => buildTrident(),
    blurb: 'A real trident: a long centre point and two curved prongs with barbs. Slightly damp. Thrown, it stays a trident, in the air and where it lands.' },
  { id: 'fists_cat_claws', melee: 'fists', name: 'Cat Claws', rarity: 'legendary', raw: true,
    sw: ['#f2dfba', '#d59a86', '#2a2a2e'], build: () => buildCatClaws(),
    blurb: 'Four claws in each fist, bent like a cat\'s, that slide out of the knuckles. They do not punch, they rake. Look at them: they are sharpened on each other.',
    equip: 'own', equipMs: 620, look: { hit: 'claws' } },
  { id: 'katana_neko', melee: 'katana', name: 'Ninth Life', rarity: 'legendary', raw: true, hands: true,
    sw: ['#f6f4f8', '#ff5fb2', '#15131a'], build: () => buildNekoKatana(),
    blurb: 'The blade is cut in four, and the pieces hang one before the other. The guard is an exhaust: a ring in four parts with ears on it and metal wings round it. Nine paws on the blade, one for every life. Swing it, and the smoke stays behind.',
    equip: 'own', equipMs: 600, equipBeats: [[.12, 'whoosh'], [.44, 'shing']] },
  { id: 'fists_one_fist', melee: 'fists', name: 'Fist', rarity: 'lame',
    sw: ['#eac39a', '#c83a30'], build: () => buildSingleFist(),
    blurb: 'The normal fist, but only the one. The other one stayed home.' },
  { id: 'knife_butterfly', melee: 'knife', name: 'Butterfly Knife', rarity: 'rare',
    sw: ['#15181e', '#1546e6', '#aeb6c0'], build: () => buildButterflyKnife(),
    blurb: 'A real balisong: two handles on two pins, and a hand that lets go of them and catches them again. After every cut it goes round, up into the air, and home. Look at it for all it can do.',
    equip: 'own', equipMs: 920 },
  { id: 'katana_laser', melee: 'katana', name: 'Laser Katana', rarity: 'rare', hands: true,
    sw: ['#16181e', '#ff3ac8'], build: () => buildLaserKatana(),
    blurb: 'Drawn, the blade runs out of the hilt and hums.',
    equip: 'ignite', equipMs: 700, equipSfx: ['ignite', 'hum'] },
  { id: 'combat_axe_frost', melee: 'combat_axe', name: 'Frost Axe', rarity: 'rare',
    sw: ['#8ae8ff', '#3a2818'], build: () => buildFrostAxe(),
    blurb: 'Drawn, it is tossed up, turns end over end twice, and caught.',
    equip: 'flip', equipMs: 900, equipSfx: ['whoosh', 'clink'] },
  { id: 'combat_axe_hacker', melee: 'combat_axe', name: 'Hacker Axe', rarity: 'rare', raw: true, look: { hit: 'hack' },
    sw: ['#08090a', '#2dff6a'], build: () => buildHackerAxe(),
    blurb: 'A void-black axe with a lit green edge and 1s and 0s running across the blade. Every hit flashes and spills code, the damage number scrambles before it settles, and what it kills glitches into an ERROR and is gone.' },
  // 🔥 FFA Legend blades: they burn, so drawing one flares the fire up.
  { id: 'knife_legend', melee: 'knife', name: 'FFA Legend Knife', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendKnife(),
    blurb: 'A black blade with a burning edge and a spine of spikes.',
    equip: 'hellflip', equipMs: 850, equipSfx: ['whoosh', 'snapin'] },
  { id: 'katana_legend', melee: 'katana', name: 'FFA Legend Katana', rarity: 'legend', hands: true,
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendKatana(),
    blurb: 'Drawn out of a black tornado of swirling leaves. Raise the guard and three glowing katanas rise to float in front of you as a shield.',
    equip: 'leafstorm', equipMs: 1700, equipSfx: ['whoosh', null], equipBeats: [[.22,'whoosh'],[.62,'shing']] },
  { id: 'bat_legend', melee: 'bat', name: 'FFA Legend Bat', rarity: 'legend',
    sw: ['#17121a', '#ff2a1a'], build: () => buildLegendBat(),
    blurb: 'Nails were not enough. Spikes, and fire.',
    equip: 'slam', equipMs: 900, equipSfx: ['whoosh', null], equipBeats: [[.55,'slam']] },
  { id: 'katana_sakura', melee: 'katana', name: 'Sakura Katana', rarity: 'rare', hands: true,
    sw: ['#ffb7d5', '#f6f0f2'], build: () => buildSakuraKatana(),
    blurb: 'Blooms out of a swirl of petals, and keeps shedding them.',
    equip: 'petals', equipMs: 1100, equipSfx: ['bloom', 'shing'] },
  { id: 'katana_tidal_fang', melee: 'katana', name: 'Tidal Fang', rarity: 'rare', hands: true,
    sw: ['#2aa8d8', '#f4ffff'], build: () => buildTidalFang(),
    blurb: 'A captured wave with a hooked tip. Foam crawls the edge and bubbles rise inside; drawn, the water rises up in the blade.',
    equip: 'fill', equipMs: 1000, equipSfx: ['pour', 'bloop'] },
  { id: 'katana_donut', melee: 'katana', name: 'Ring King', rarity: 'donut', hands: true,
    sw: ['#ff4fa8', '#e0a45c'], build: () => buildDonutKatana(),
    blurb: 'A frosted ring guard, icing down the blade, and sprinkles circling the swing.',
    equip: 'donutbuild', equipMs: 1600, equipSfx: ['whoosh', 'chime'], equipBeats: [[.88,'snapin'],[.88,'cling']] },
];
const MELEE_MODEL_SKINS_BY_BASE = {};
for (const ms of MELEE_MODEL_SKINS) if (skinIsLive(ms.id)) (MELEE_MODEL_SKINS_BY_BASE[ms.melee] ||= []).push(ms);
// Guns first, then melee — the same order the case's reel and its counter use.
const GEN2_SKIN_DEFS = [
  ...MODEL_SKINS.filter(s => GEN2_MODEL_SKIN_IDS.has(s.id)),
  ...MELEE_MODEL_SKINS.filter(s => GEN2_MELEE_MODEL_SKIN_IDS.has(s.id)),
];
const GEN2_SKIN_BY_ID = Object.fromEntries(GEN2_SKIN_DEFS.map(s => [s.id, s]));
const GEN3_SKIN_DEFS = [...MODEL_SKINS.filter(s => GEN3_MODEL_SKIN_IDS.has(s.id)),
  ...MELEE_MODEL_SKINS.filter(s => GEN3_MELEE_MODEL_SKIN_IDS.has(s.id))];

let equippedMeleeModelSkins = (() => {
  try { return JSON.parse(localStorage.getItem('pvp_melee_model_skins')) || {}; } catch (e) { return {}; }
})();
dropArchivedEquips(equippedMeleeModelSkins);

function setMeleeModelSkin(baseId, skinId) { wearModelSkin('melee', baseId, skinId); }

// ── 🧪 Utility skins ─────────────────────────────────────────────────────────────────────────────────────

const SUPPORT_MODEL_SKINS = [
  {id:'frag_tactical_quack',support:'frag',name:'Tactical Quack',rarity:'good',raw:true,hands:true,
    sw:['#ffdd00','#586344'],build:() => buildTacticalDuck(),blurb:'Helmet on. Squeaks on inspect. The blast is still a normal frag.'},
  {id:'moon_mine_tactical_potato',support:'moon_mine',name:'Tactical Potato',rarity:'good',raw:true,hands:true,
    sw:['#a87848','#f4efe3'],build:() => buildTacticalPotato(),blurb:'Two googly eyes. Neither is particularly well attached.'},
  {id:'freeze_ray_refrigerator',support:'freeze_ray',name:'Refrigerator',rarity:'good',raw:true,hands:true,
    sw:['#8fcbca','#f5f4e5'],build:() => buildNoveltyFridge(),blurb:'A tiny two-door fridge with a trigger and a cold-air nozzle.'},
  {id:'medkit_band_aid',support:'medkit',name:'Band-Aid',rarity:'good',raw:true,hands:true,
    sw:['#c9976e','#fff1d8'],build:() => buildNoveltyBandage(),blurb:'One enormous adhesive bandage. No change to healing.'},
  {id:'freeze_ray_absolute_zero',support:'freeze_ray',name:'Absolute Zero',rarity:'rare',raw:true,hands:true,
    sw:['#30434c','#8df3ff','#cceef8'],build:() => buildAbsoluteZeroRay(),
    blurb:'Six rotating cryogenic chambers lock on discharge as frost creeps over the entire frame.',
    equip:'build',equipMs:700,equipSfx:['clink','hum']},
  { id: 'molotov_neko', support: 'molotov', name: 'Hot Paws', rarity: 'legendary', raw: true, hands: true, look: { bulletColor: 0xff7cc0 },
    sw: ['#f6f4f8', '#ff5fb2', '#15131a'], build: () => buildNekoMolotov(),
    blurb: 'A bottle that looks at you and blinks. No rag, but an exhaust with two wings that hangs over it. Between its head and its foot hangs what is in it; that glows pink, and so does the fire.' },
  { id: 'frag_spider', support: 'frag', name: 'Spider Mine', rarity: 'legendary', sw: ['#15181c', '#ff7a1a'], build: () => buildSpiderMine(),
    blurb: 'A black-and-orange grenade with eight legs folded round it and one red eye. Thrown, it lands and grows legs, plants its feet and flashes faster and faster; the legs spring out in the blast. It never moves: the fuse and the damage are the Frag Grenade\'s.',
    equip: 'unfold', equipMs: 900, equipSfx: ['fold', 'click'] },
  { id: 'frag_stopwatch', support: 'frag', name: 'Stopwatch', rarity: 'rare', sw: ['#cfd6de', '#e0281e'], build: () => buildStopwatch(),
    blurb: 'Winds up when drawn. Bursts into a shining stopwatch outline and a shower of numerals.',
    equip: 'windup', equipMs: 900, equipSfx: ['windup', 'ding'] },
  { id: 'frag_hacker',     support: 'frag',        name: 'Hacker Grenade',   rarity: 'rare', look: { hit: 'hack' }, sw: ['#08090a', '#2dff6a'], build: () => buildHackerGrenade(),
    blurb: 'A black ball in a green wire cage with a band of 1s and 0s. It flies trailing code, bursts in green, every man it catches flashes, scrambles his damage number, and a kill glitches into an ERROR.' },
  { id: 'medkit_tablet',   support: 'medkit',      name: 'MedPad',           rarity: 'good', sw: ['#c9ced6', '#d6283a'], build: () => buildMedPad(),
    blurb: 'It has an app for this. The app is a red cross and a very long progress bar.' },
  { id: 'medkit_laptop',   support: 'medkit',      name: 'Laptop',           rarity: 'good', sw: ['#aeb4bd', '#0d1b2a'], build: () => buildLaptopKit(),
    blurb: 'Open the lid, wait for the spinner, feel better.' },
  { id: 'medkit_pizza',    support: 'medkit',      name: 'Pizza Box',        rarity: 'good', sw: ['#c9a268', '#c0342a'], build: () => buildPizzaBox(),
    blurb: 'Heals the way pizza heals: completely, and with some regret.' },
  { id: 'grapple_fishing_rod', support: 'grapple_hook', name: 'Fishing Rod',   rarity: 'good', sw: ['#23282e', '#8a1c2a'], build: () => buildFishingRod(),   // (it was the Lever Rifle's; a rod and reel is a grapple)
    blurb: 'Cast it at a wall and reel yourself in. There is a float on the line.' },
  { id: 'medkit_donuts', support: 'medkit', name: 'Emergency Donuts', rarity: 'basic', raw: true, hands: true, sw: ['#f29ac0', '#d9974a', '#d3232c'], build: () => buildDonutBox(),
    blurb: 'A box of healing donuts. Open the lid, take one, three bites. Heals exactly like the Medkit.',
    equip: 'build', equipMs: 800, equipSfx: ['clink', 'ding'] },
  { id: 'grapple_spider', support: 'grapple_hook', name: 'Spider', rarity: 'legendary', raw: true, hands: true, sw: ['#2b2f36', '#d9a62e', '#f4f8ff'], build: () => buildWebSpider(),
    blurb: 'A clockwork spider rides your hand. It shoots a real web: a twisting line, and a sticky splat where it lands.',
    equip: 'unfold', equipMs: 900, equipSfx: ['fold', 'click'] },
  { id: 'moon_mine_eclipse', support: 'moon_mine', name: 'Eclipse Engine', rarity: 'legendary', sw: ['#8c9096', '#ff2030'], build: () => buildEclipseEngine(),
    blurb: 'A little cratered moon cut into six crust plates over a red core. Thrown, it grows three legs, the plates slide apart, two orbital rings unfold and turn against each other, then line up as the core goes black and a crimson corona rises: a miniature solar eclipse. It goes off as the Moon Mine does. Inspect: Totality.',
    equip: 'unfold', equipMs: 950, equipSfx: ['fold', 'click'] },
];
const SUPPORT_MODEL_SKINS_BY_BASE = {};
for (const ms of SUPPORT_MODEL_SKINS) if (skinIsLive(ms.id)) (SUPPORT_MODEL_SKINS_BY_BASE[ms.support] ||= []).push(ms);
for (const ms of SUPPORT_MODEL_SKINS) if (GEN2_SUPPORT_MODEL_SKIN_IDS.has(ms.id)) { GEN2_SKIN_DEFS.push(ms); GEN2_SKIN_BY_ID[ms.id] = ms; }   // utilities after melee in the case's reel and counter
GEN3_SKIN_DEFS.push(...SUPPORT_MODEL_SKINS.filter(s=>GEN3_SUPPORT_MODEL_SKIN_IDS.has(s.id)));
let equippedSupportModelSkins = (() => {
  try { return JSON.parse(localStorage.getItem('pvp_support_model_skins')) || {}; } catch (e) { return {}; }
})();
dropArchivedEquips(equippedSupportModelSkins);
function setSupportModelSkin(baseId, skinId) { wearModelSkin('support', baseId, skinId); }

// ── 🧰 What you hold ─────────────────────────────────────────────────────────
// Guns, melee weapons and utilities are built, skinned and held in the same way; HELD says where each kind keeps its things.
const HELD = {
  gun:     { items: WEAPONS,       stock: _baseWeaponModels,  models: weaponModels,  skins: MODEL_SKINS,         of: 'weapon',  saved: 'pvp_model_skins',         worn: equippedModelSkins },
  melee:   { items: MELEE_ITEMS,   stock: _baseMeleeModels,   models: meleeModels,   skins: MELEE_MODEL_SKINS,   of: 'melee',   saved: 'pvp_melee_model_skins',   worn: equippedMeleeModelSkins },
  support: { items: SUPPORT_ITEMS, stock: _baseSupportModels, models: supportModels, skins: SUPPORT_MODEL_SKINS, of: 'support', saved: 'pvp_support_model_skins', worn: equippedSupportModelSkins },
};
function heldItemOf(id) {
  for (const kind in HELD) { const i = HELD[kind].items.findIndex(x => x.id === id); if (i >= 0) return { kind, i }; }
  return null;
}
// From the builder's hands to yours: what every stock model goes through, in this order. (A skin has its own way, see skinModel.)
function finishStockModel(kind, m, i) {
  const item = HELD[kind].items[i], id = item.id, gun = kind === 'gun';
  m.visible = false;
  metalizeModel(m);
  if (gun) {
    applyWeaponSkin(m, WEAPON_SKINS_BY_ID.default);           // its materials become its own: painting one gun must not paint another
    if (STRIPE_GUNS[id] != null) addFlankStripes(m, STRIPE_GUNS[id]);
    addDefaultAutoAimer(m, item);
  } else if (item.dual) {                                     // fists, brass knuckles: the same hand again for the other side
    m._offHand = m.clone(); m._offHand.position.copy(MELEE_OFFHAND_REST_POS);
  }
  greebleModel(m); weldModelParts(m); blendProudSteps(m); _fuseModel(m); shinifyModel(m);      // welded together, and shiny
  if (gun) {
    if (HAND_PLACES[id]) m.userData.hands = HAND_PLACES[id];
    prepViewModel(m, null, id, true);
    window.PVE_WEAPON_FINISH?.detail(m, id);
    metalizeModel(m);                                         // the seams, plates and pins those two added
    ensureMech(m, id);                                        // the working parts (magazine, bolt, slide), when everything else is on
  } else {
    syncOffHand(m);
    attachEquipmentHands(m, item, kind === 'support');
    if (m._offHand) attachEquipmentHands(m._offHand, item, false, true);
  }
  metalizeModel(m); syncOffHand(m);
  camera.add(m); if (m._offHand) camera.add(m._offHand);
  return m;
}
// The model of a skin: built when it is first seen, in your hand or in somebody else's, and then kept. null if it cannot be built.
function skinModel(kind, skin) {
  if (!havePack('skins')) return null;                        // (they are on their way: looks.js puts them on when they come)
  if (skin._model === undefined) {
    skin._model = null;
    try {
      const m = kind === 'gun' ? buildGunSkinViewModel(skin) : buildItemSkinViewModel(kind, skin);
      m.visible = false;
      camera.add(m); if (m._offHand) camera.add(m._offHand);  // a pair (Limitless): the other hand is its own object
      skin._model = m;
    } catch (e) { console.warn('[model skin]', skin.id, e); }
  }
  return skin._model;
}
function buildItemSkinViewModel(kind, skin) {
  const melee = kind === 'melee', hard = skin.raw || (melee && skin.rarity === 'donut');       // a doughnut keeps its hard edges
  const m = hard ? skin.build() : _smoothModelSkin(skin.build());
  if (!skin.raw) for (const pass of [greebleModel, weldModelParts, ...(melee ? [blendProudSteps] : []), shinifyModel]) try { pass(m); } catch (e) {}
  if (skin.hands) attachEquipmentHands(m, HELD[kind].items.find(x => x.id === skin[kind]), !melee);
  rememberRest(m);
  return m;
}
// The model skin you wear on an item, if it is yours to wear.
function wornModelSkin(kind, id) {
  if (!havePack('skins')) return null;
  const K = HELD[kind], want = K.worn[id];
  return (want && K.skins.find(s => s.id === want && s[K.of] === id && s._model !== null && !isLegendLocked(s) && !isCaseSkinLocked(s))) || null;
}
// What you hold for item i: the skin you wear on it, or the thing itself.
function modelInHand(kind, i) {
  const id = HELD[kind].items[i].id, skin = wornModelSkin(kind, id);
  let m = skin && skinModel(kind, skin);
  if (!m) { m = HELD[kind].stock[i]; if (skin) noteModelSkin(kind, id, null); }
  if (kind === 'gun') dressGun(m, id);                        // (melee and utilities are painted when they are taken up: ensureHeldWrap)
  return m;
}
// What a skin does to its rounds and its hits, and which one is on, so that its sound and its reload match what is shown.
function noteModelSkin(kind, id, skin) {
  const look = kind !== 'gun' ? skin?.look && { skinId: skin.id, ...skin.look }
    : skin && !skin.finishOnly && (!skin.stockHandling || skin.finisher || skin.stockShot) ? skinLookFor(skin) : null;
  if (look) _modelSkinLook[id] = look; else delete _modelSkinLook[id];
  if (kind === 'gun') { if (skin) _activeModelSkin[id] = skin; else delete _activeModelSkin[id]; }
}
// Puts the skin you wear on an item into your hand, or the plain thing back.
function applyModelSkin(kind, id) {
  const K = HELD[kind], i = K.items.findIndex(x => x.id === id);
  if (i < 0) return;
  noteModelSkin(kind, id, wornModelSkin(kind, id));
  if (!K.models.has(i)) return;                               // you have not held it yet: it is built with the skin on when you do
  const cur = K.models[i], next = modelInHand(kind, i);
  if (next === cur) return;
  if (kind === 'gun') {
    if (cur._donutCoreRig) resetDonutCoreReload(cur);
    if (cur._secretInspect) clearSecretInspect(cur);
    if (cur._inspectMode) { cur._inspectMode = false; cur._reloadStart = 0; }
  }
  next.visible = cur.visible;
  cur.visible = false; if (cur._offHand) cur._offHand.visible = false;
  K.models[i] = next;
  if (KILLER_VIEW.hidden.delete(cur)) KILLER_VIEW.hidden.add(next);      // (put away while you see through the eyes of whoever got you: the new one comes back, not the old)
  if (kind !== 'gun') { if (next.visible) ensureHeldWrap(next); }
  else if (i === currentWeaponIdx && isADS) setWeaponADSPos(true);
  const off = K.skins.find(s => s._model === cur);            // the skin you took off: built again if you ever put it back on
  if (off) { delete off._model; for (const x of [cur, cur._offHand]) if (x) { x.removeFromParent(); disposeBody(x); } }
}
function wearModelSkin(kind, id, skinId) {
  const K = HELD[kind];
  if (skinId && skinIsLive(skinId)) K.worn[id] = skinId; else delete K.worn[id];
  try { localStorage.setItem(K.saved, JSON.stringify(K.worn)); } catch (e) {}
  applyModelSkin(kind, id);
  // Holding it right now? Then it makes its entrance straight away.
  if (kind === 'gun') { if (WEAPONS[currentWeaponIdx]?.id === id && weaponModels.has(currentWeaponIdx) && weaponModels[currentWeaponIdx].visible) startEquipAnim(currentWeaponIdx); }
  else if (kind === 'melee') { if (activeSlot === 'melee' && MELEE_ITEMS[selectedMeleeIdx]?.id === id) startMeleeEquipAnim(selectedMeleeIdx); }
  else if (activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.id === id) startSupportEquipAnim(selectedSupportIdx);
  updateAmmoHUD();
  updateWeaponSelector();
}
// A model for one picture. One that was only built to be drawn is thrown away again.
function withModel(kind, i, mine, use) {
  const K = HELD[kind];
  if (mine && K.models.has(i)) return use(K.models[i]);
  const skin = mine && wornModelSkin(kind, K.items[i].id), had = skin ? skin._model : K.stock.has(i);
  const m = mine ? modelInHand(kind, i) : K.stock[i];
  try { return use(m); }
  finally {
    if (!had) {
      if (skin && skin._model === m) delete skin._model; else K.stock.forget(i);
      for (const x of [m, m._offHand]) if (x) { x.removeFromParent(); disposeBody(x); }
    }
  }
}
function hideHeldModels() { for (const kind in HELD) HELD[kind].models.forEach(m => { m.visible = false; }); }
// Whatever you wore last time comes back with you.
for (const kind in HELD) for (const id of Object.keys(HELD[kind].worn)) { try { applyModelSkin(kind, id); } catch (e) { console.warn('[skins]', id, e); } }
for (const [wid, sid] of Object.entries(equippedGunStatSkins)) {
  const def = BASIC_GUN_STAT_SKINS.find(s => s.weapon === wid && s.id === sid);
  if (def?.modelSkin) setModelSkin(wid, def.modelSkin);
}

// ── 🔁 How a reload, an inspect, a swing is written down (the reloads themselves: reloads.js, with the guns) ──
// A track is a list of keyframes. Between them the pose is interpolated with a
// smoothstep, and there are implicit rest keys at t=0 and t=1, so every reload
// leaves the aim pose and returns to it without needing to say so.
//
//   px py pz   gun position offset, metres
//   rx ry rz   gun rotation, radians  (rx = muzzle down, rz = roll right)
//   hx hy hz   support-hand offset, metres
//   hr         support-hand pitch
//   ax ay az   the 'main' assembly's own offset (cylinder, drum, pump, cover)
//   arx ary arz  and its own rotation — this is what opens the gun
//   av         how much of the loaded ammunition is showing, 0..1
const K = (t, o) => Object.assign({ t, px:0, py:0, pz:0, rx:0, ry:0, rz:0, hx:0, hy:0, hz:0, hr:0,
                                    ax:0, ay:0, az:0, arx:0, ary:0, arz:0, av:1 }, o);
const _RELOAD_REST = K(0, {});
// What a gun throws away or takes in: t · kind · mode ('eject' throws it clear, 'arrive' brings it in) · count · where ('mag', 'breech', 'muzzle')
const RP = (t, k, m, n, w) => ({ t, k, m: m || 'eject', n: n || 1, w: w || 'mag' });
const RELOAD_KEYS = {}, RELOAD_PROPS = {};      // by gun
const SKIN_FX = {};                             // by skin: its own sound, reload, inspect and entrance
const _rProps = [];                             // the parts in the air right now
const _ZERO3 = new THREE.Vector3(0, 0, 0);

function cancelInspect() {
  const model = weaponModels[currentWeaponIdx];
  if (!model?._inspectMode) return;             // (true only when reloads.js is here: startInspect)
  clearSecretInspect(model);
  model._inspectMode = false;
  model._reloadStart = 0;
}

// 🌀 Every inspect (guns, melee, utilities) is one slow, steady roll about the weapon's front-to-back axis (the model's own z), held in ONE hand, by its handle
// (a gun's second hand is put away for the inspect):
//   0 s 0 deg · rolls to -65 over 1 s at a constant speed · held for 2 s · rolls back to 0 over 1 s at the same speed · done at 4 s.
// It is added to whatever roll the weapon's own inspect pose has, so nothing snaps, and an inspect is never shorter than the roll (INSPECT_MIN_MS).
const INSPECT_ROLL_KEYS = [[0, 0], [1.0, -65], [3.0, -65], [4.0, 0]];
const INSPECT_ROLL_EASE = 0;          // 0 = exactly even speed (an earlier version blended in 0.4 of a smooth ease in and out)
const INSPECT_MIN_MS = 4000;
function _inspectRoll(sec) {
  const K = INSPECT_ROLL_KEYS;
  if (!(sec > 0) || sec >= K[K.length - 1][0]) return 0;
  for (let i = 1; i < K.length; i++) {
    if (sec > K[i][0]) continue;
    const u = (sec - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = u + INSPECT_ROLL_EASE * (u * u * (3 - 2 * u) - u);
    return (K[i - 1][1] + (K[i][1] - K[i - 1][1]) * e) * Math.PI / 180;
  }
  return 0;
}
function _reloadPose(track, t) {
  // A Hermite spline through the keys, with Fritsch-Carlson tangents. The old
  // smoothstep between each pair of keys brought the gun to a dead stop at every
  // one of them -- ten stop-start moves per reload, which is what a robot does.
  // This keeps the speed going through a key, flattens to a hold wherever two
  // neighbours agree, and never overshoots a key (monotone), so a mag still
  // lands where it was told to. The implicit rests at t=0 and t=1 have zero
  // speed, so every reload still eases out of the aim pose and back into it.
  const n = track.length;
  const end = _reloadPose._end || (_reloadPose._end = K(1, {}));
  const at = (j) => j < 0 ? _RELOAD_REST : j >= n ? end : track[j];
  let i = -1;
  while (i + 1 < n && track[i + 1].t <= t) i++;
  const a = at(i), b = at(i + 1);
  const h = Math.max(0.0001, b.t - a.t);
  const u = Math.max(0, Math.min(1, (t - a.t) / h));
  const u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const slope = (k, f) => {
    if (k < 0 || k >= n) return 0;
    const lo = at(k - 1), c = at(k), hi = at(k + 1);
    const h0 = Math.max(0.0001, c.t - lo.t), h1 = Math.max(0.0001, hi.t - c.t);
    const d0 = (c[f] - lo[f]) / h0, d1 = (hi[f] - c[f]) / h1;
    if (d0 * d1 <= 0) return 0;
    const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    return (w1 + w2) / (w1 / d0 + w2 / d1);
  };
  const L = (f) => h00 * a[f] + h10 * h * slope(i, f) + h01 * b[f] + h11 * h * slope(i + 1, f);
  return { px:L('px'), py:L('py'), pz:L('pz'), rx:L('rx'), ry:L('ry'), rz:L('rz'),
           hx:L('hx'), hy:L('hy'), hz:L('hz'), hr:L('hr'),
           ax:L('ax'), ay:L('ay'), az:L('az'), arx:L('arx'), ary:L('ary'), arz:L('arz'),
           av:L('av') };
}

function spawnLocalBullet(origin, dir, id, isOwn, speed, color, size, weaponId, opts = {}) {
  if(!isOwn&&window.PVP_BATTLE_SIM?.lowEffects)return;
  // The skin's look: yours from what you wear, somebody else's from the skin id their shot carried (opts.skinId, see the bulletFired handler).
  const blackout=isOwn&&WEAPON_SKINS_BY_ID[wrapIdFor(weaponId)]?.blackout;
  const skinLook = blackout ? skinLookById(wrapIdFor(weaponId)) : isOwn ? ((typeof _modelSkinLook !== 'undefined' && _modelSkinLook[weaponId]) || null) : (opts.skinId ? skinLookById(opts.skinId) : null);
  let mesh = weaponId==='flamethrower'?new THREE.Group():makeBulletMesh(color, size, weaponId, isOwn, skinLook);
  if(weaponId==='flamethrower')window.PVP_FLAMES?.spray(origin,dir,isOwn?myId:opts.ownerId||opts.botId||id);
  if(skinLook?.blackout)window.PVP_BLACKOUT?.projectile(mesh,weaponId);
  // A metal round's drawing can be switched off or thinned out (combat-visuals.js); the round itself still flies and hits exactly the same.
  if (window.PVP_COMBAT_FX && !skinLook?.shot && skinLook?.projectile !== 'neko' && projectileKind(weaponId) === 'bullet' && !window.PVP_COMBAT_FX.tracerVisible(weaponId, isOwn, opts.botId || opts.ownerId)) mesh.visible = false;
  if (weaponId === 'spear_throw' && (opts.trident || opts.skinId === 'spear_trident')) { mesh = _shotLook('trident'); opts = Object.assign({}, opts, { trident: true }); }   // the Trident skin: a trident in flight, not a spear
  mesh.position.copy(origin);
  const flightDir = dir.clone();
  if (flightDir.lengthSq() < 0.000001) flightDir.set(0, 0, -1);
  flightDir.normalize();
  // Streaks and energy beams have to lie along the flight path. `dir` never
  // changes over a bullet's life, so this is a one-off at spawn rather than
  // per-frame work in the bullet loop.
  if (mesh._alignToDir) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), flightDir);
  }
  scene.add(mesh);
  // Track origin and max range for short-range weapons (arc torrent)
  const wSpec = projectileWeaponSpec(weaponId);
  const maxRange = opts.maxRange || wSpec?.maxRange;
  const shotTags = isOwn && !inLobby && gameStarted ? killfeedShotTags(weaponId) : undefined;
  localBullets.push({ mesh, dir: flightDir, createdAt: Date.now(), id, isOwn, skinLook, ownerId: isOwn ? myId : opts.botId,
    speed: projectileBaseSpeed(weaponId, wSpec, speed) * BULLET_SPEED_MULTIPLIER * (wSpec?.bulletSpeedMult || 1) * drawSpeedScale(weaponId, wSpec), weaponId, size, color,
    spawnX: origin.x, spawnY: origin.y, spawnZ: origin.z, maxRange, ...opts, shotTags });
  if (isOwn && weaponId==='harpoon_gun') window.PVP_TETHER_WEAPONS?.fired(localBullets.at(-1));
  if(weaponId==='flamethrower')localBullets.at(-1).speed=14;
}

// ── Floating damage numbers ────────────────────────────────────────────────

const damageTracker = {}; // targetId → { total, lastHit, el, mesh }

function dmgColor(d) {
  return d >= 150 ? '#ff2222' : d >= 75 ? '#ff8822' : d >= 25 ? '#ffee22' : '#ffffff';
}

function worldToScreen(worldPos) {
  const v = worldPos.clone().project(camera);
  if (v.z > 1) return null;
  return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
}

const DMG_BASE_STYLE = [
  'position:fixed', 'pointer-events:none', 'user-select:none',
  'z-index:99999', 'font-family:Arial Black,Arial,sans-serif', 'font-weight:900',
  'text-shadow:-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000,1px 1px 0 #000',
  'transform:translate(-50%,-50%)',
].join(';');

