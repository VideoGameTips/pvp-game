// 🗺️ THE MAPS, all of them on one page: what a card, a vote, the bots' pool and the first look of the sky need to know, and which files a map is drawn by.
//
// Nothing of a map itself is part of the page. Its files are fetched when somebody goes there (needMap and withMap, map-loader.js), each once, in
// the order they stand here: what a file builds on comes before it.
//
//   A new map:  1. a line here  2. its steps in a file of its own: planMap(id, draw), studMap(id, …) or sheetMap(id, …)
//               3. its id in server.js (NEW_MAP_IDS, and BIG_NEW_MAP_IDS / FIVE_NEW_MAP_IDS as `pools` says)  4. a picture in map-previews/.
//   node tools/verify-packs.js      says which of these was forgotten.
//
// files  what draws it. map-kit.js: the tools the map files share; decor-kit.js and a …-decor.js: the looks of those that were white blockouts.
// pools  none: every mode of up to 4 a side and the free-for-alls. 10v10 and 5v5: only those (the four hill maps are King of the Hill's alone).
// name   if it is not simply the id.   cell  metres, for the bots' paths.   air  see _ap in game.js; none: a clear blue sky.
// grid   'concept': a white grid map, lit as one. 'map': it only has the grid on its walls.   look  the colours of its plan in the vote.
const MAP_LIST = {
  fresh_grid: { files: ['map-kit.js', 'hall-maps.js', 'decor-kit.js', 'map-decor.js'], music: 'groove',
    desc: 'Fresh Grid: an open proving ground in teal and orange.' },
  forge: { files: ['map-kit.js', 'hall-maps.js', 'decor-kit.js', 'forge-decor.js'], music: 'forge',
    desc: 'Forge: close-range foundry with a furnace tower, molten channels, four ramps and a connected upper ring.' },
  alleys: { files: ['map-kit.js', 'hall-maps.js', 'decor-kit.js', 'alleys-decor.js'], music: 'neon',
    desc: 'Alleys: close-range rainy night market with graffiti, neon signs, walk-through shops and four connected rooftop bridges.' },
  citadel: { files: ['map-kit.js', 'hall-maps.js', 'decor-kit.js', 'map-decor.js'], music: 'march',
    desc: 'Citadel: a castle in the snow peaks, with four towers, a central keep and blue banners.' },
  rail_yard: { files: ['map-kit.js', 'hall-maps.js', 'decor-kit.js', 'map-decor.js'], music: 'industry',
    desc: 'Rail Yard: a freight yard at sunset, with tracks, containers, loading platforms and a steel gantry.' },
  trench_network: { files: ['map-kit.js', 'trench-map.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xa9d6f8, music: 'march', grid: 'map', cell: 0.75,
    desc: 'Trench Network: roofed timber trenches, sandbags and lamplight.' },
  highland_ridge: { files: ['map-kit.js', 'blockout-maps.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xbfd4ea, music: 'frontier', grid: 'map', cell: 1,
    desc: 'Highland Ridge: green hills, grey crags and timber platforms under an open sky.' },
  scrapyard: { files: ['map-kit.js', 'blockout-maps.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xbfd4ea, music: 'industry', grid: 'map', cell: 0.9,
    desc: 'Scrapyard: stacked rusty containers and scrap heaps under a dusty sky.' },
  colosseum: { files: ['map-kit.js', 'v5-maps.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'arena', grid: 'concept',
    desc: 'Colosseum: a sandstone arena with raised terraces, red banners and open routes beneath the stands.' },
  nexus: { files: ['map-kit.js', 'nexus-map.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xbfd4ea, music: 'neon', grid: 'map', cell: 0.9,
    desc: 'Nexus: a night-time reactor facility with an elevated ring, skybridges and glowing blue lines.' },
  downtown: { files: ['map-kit.js', 'v5-maps.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'groove', grid: 'concept',
    desc: 'Downtown: evening city blocks with open streets, walk-through buildings, rooftop routes and bridges.' },
  warfield: { files: ['map-kit.js', 'v5-maps.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'march', grid: 'concept', cell: 0.75,
    desc: 'Warfield: muddy trenches, sandbagged bunkers, raised ridges, watchtowers and cross-routes.' },
  fortress: { files: ['map-kit.js', 'v5-maps.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'march', grid: 'concept',
    desc: 'Fortress: a dark stone stronghold with a high keep, open ravines, lower bridges and bastion routes.' },
  legion: { files: ['map-kit.js', 'legion-map.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'march', grid: 'concept',
    desc: 'Legion: sunlit Roman ruins with a central rotunda, colonnades, rooftop flanks and open ground routes.' },
  dockyard: { name: 'Dockyard', files: ['map-kit.js', 'grid-pack.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'industry', grid: 'concept',
    desc: 'Dockyard: a three-lane industrial harbor with walk-through warehouses, container yards and a central crane.' },
  summit: { name: 'Summit', files: ['map-kit.js', 'grid-pack.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'frost', grid: 'concept',
    desc: 'Summit: a mountain research base on cliffs: an indoor facility in the middle, bridges, ledges and a long drop.' },
  ruins: { name: 'Ruins', files: ['map-kit.js', 'grid-pack.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'jungle', grid: 'concept',
    desc: 'Ruins: an open jungle temple: a raised sanctuary in a ringed court, broken arches and wide flanking wings.' },
  wasteland: { name: 'Wasteland', files: ['map-kit.js', 'grid-pack.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10'], sky: 0xc4d6e5, music: 'frontier', grid: 'concept',
    desc: 'Wasteland: a large desert outpost with long sightlines: a great rock arch, shanty outposts and natural cover.' },
  gridlocked: { name: 'Gridlocked', files: ['map-kit.js', 'hex-pillars.js'], sky: 0x090b17, music: 'drift', air: { fog: [90, 420], zen: 0x05060f, gusty: 0.02, snd: {} }, grid: 'concept',
    look: { floor: '#090b17', fine: '#15172a', bold: '#262842', low: '#aeabc8', tall: '#706e96', accent: '#8d8aad', wall: '#41415f' },
    desc: 'Gridlocked: smooth hexagon pillars over a black void. A round centre platform with a raised cap, sloped bridges out to the corner clusters, and a long platform at each end. A fall is instant death.' },
  foundry_core: { name: 'Foundry', files: ['map-kit.js', 'core-maps.js', 'decor-kit.js', 'map-decor.js'], sky: 0x0d1128, music: 'forge', air: { fog: [260, 1400], zen: 0x090c22, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Foundry: an industrial core over the drop. A reactor ringed on two levels, four main approaches, overpasses with underpasses beneath, catwalks round the outside. A fall is instant death.' },
  sky_dockyard: { name: 'Skydock', files: ['map-kit.js', 'core-maps.js', 'decor-kit.js', 'map-decor.js'], sky: 0x101a36, music: 'storm', air: { fog: [260, 1400], zen: 0x0c1430, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Skydock: an aerial dockyard. A central hub, four outer docks, elevated catwalks and side routes, and cranes holding cargo you can fight from. Open edges: a fall is instant death.' },
  alpha: { name: 'Alpha', files: ['map-kit.js', 'core-maps.js', 'decor-kit.js', 'map-decor.js'], sky: 0x0d1128, music: 'storm', air: { fog: [260, 1400], zen: 0x0a0e24, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Alpha: an open, balanced training ground. A raised gatehouse at each end, side platforms with underpasses, ramps everywhere and a high ground in the middle.' },
  big_alpha: { name: 'Big Alpha', files: ['map-kit.js', 'core-maps.js', 'decor-kit.js', 'map-decor.js'], pools: ['10v10', '5v5'], sky: 0x0d1128, music: 'storm', air: { fog: [260, 1400], zen: 0x0a0e24, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Big Alpha: the training ground extended for big teams. Wide flanks, two platforms down each side, a raised centre with four ramps, and cover in every lane.' },
  ascend: { name: 'Ascend', files: ['map-kit.js', 'core-maps.js', 'decor-kit.js', 'map-decor.js'], sky: 0x0d1533, music: 'forge', air: { fog: [260, 1400], zen: 0x0a1028, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Ascend: vertical combat round a tower. A core with a ring on three levels above the ground, ramps, bridges, stairs and jump routes. The ground has open edges.' },
  siege: { name: 'Siege', files: ['map-kit.js', 'core-maps.js', 'decor-kit.js', 'map-decor.js'], sky: 0x0e1533, music: 'forge', air: { fog: [260, 1400], zen: 0x0a1028, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Siege: a fortress with a blue end and a red end. A courtyard of blocks, wall walks with flanking lanes under them, a gatehouse on each side and watchtowers at the corners.' },
  octagon: { name: 'Octagon', files: ['map-kit.js', 'octagon-maps.js', 'decor-kit.js', 'map-decor.js'], sky: 0x0d1128, music: 'storm', air: { fog: [260, 1400], zen: 0x090c22, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Octagon: an eight-sided arena. A block in a low ring in the middle, a deck round the back and sides with a tunnel under it, ramps and stairs up, and a hall under each side deck.' },
  octagon_fort: { name: 'Octagon Fort', files: ['map-kit.js', 'octagon-maps.js', 'decor-kit.js', 'map-decor.js'], sky: 0x0d1128, music: 'forge', air: { fog: [260, 1400], zen: 0x090c22, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Octagon Fort: the eight-sided arena built up. Stairs to a balcony over the tunnel, bridges on pillars round the back corners, corner gatehouses, windows, railings and cover everywhere.' },
  bastion_reach: { name: 'Bastion Reach', files: ['map-kit.js', 'bastion-map.js'], pools: ['10v10'], sky: 0x91bee1, music: 'forge', air: { fog: [850, 2700], zen: 0x528bc2, gusty: 0.02, snd: { wind: 0.12 }, fx: [] }, grid: 'concept',
    desc: '10v10 combined arms. Two full-fleet bases face across a long mountain valley. Four fortified summits command the approaches; defend your airfield and break through the enemy gates.' },
  vastlands: { name: 'Vastlands', files: ['map-kit.js', 'tree-prop.js', 'rock-prop.js', 'grass-prop.js', 'bunker-prop.js', 'mountain-bases.js', 'slope-builds.js', 'vast-maps.js'], pools: ['10v10', '5v5'], sky: 0x86b6ea, music: 'forge', air: { fog: [300, 1500], zen: 0x4a82cc, gusty: 0.02, snd: { wind: 0.14 }, fx: [] }, grid: 'concept',
    desc: 'Vastlands: a mountain valley about 1 km across. Teams start in the middle; roads wind out to villages, farms, lookouts and mountain outposts. King of the Hill only.' },
  volcano_isle: { name: 'Volcano Island', files: ['map-kit.js', 'bunker-prop.js', 'volcano-isle.js'], pools: ['10v10', '5v5'], sky: 0xc9785a, music: 'forge', air: { fog: [180, 800], zen: 0x4a2b46, gusty: 0.02, snd: { wind: 0.12 }, fx: [] }, grid: 'concept',
    desc: 'Volcano Island: one great volcano in a sea of lava that slowly rises. King of the Hill only.' },
  island_war: { name: 'Island War', files: ['map-kit.js', 'bunker-prop.js', 'island-war.js'], pools: ['10v10', '5v5'], sky: 0x93d2f4, music: 'tropic', air: { fog: [900, 5500], zen: 0x3d86d6, gusty: 0.02, snd: { wind: 0.12 }, fx: [] }, grid: 'concept',
    desc: 'Island War: big mountain islands in a deep sea, with two bases, airstrips, planes, hovercraft and submarines. King of the Hill only.' },
  hill_country: { name: 'Hill Country', files: ['map-kit.js', 'tree-prop.js', 'rock-prop.js', 'grass-prop.js', 'bunker-prop.js', 'hill-country.js'], pools: ['10v10', '5v5'], sky: 0x8fbdea, music: 'forge', air: { fog: [300, 1500], zen: 0x4a82cc, gusty: 0.02, snd: { wind: 0.14 }, fx: [] }, grid: 'concept',
    desc: 'Hill Country: a second Vastlands of low hills scattered at random. Jeeps, tanks and bikes, two helicopters, no planes. King of the Hill only.' },
  aftermath: { name: 'Aftermath', files: ['map-kit.js', 'story-maps.js'], pools: ['10v10', '5v5'], sky: 0x151d3a, music: 'forge', air: { fog: [70, 230], zen: 0x0d1330, gusty: 0.02, snd: { wind: 0.12, ev: [['thunder', 22, 48, 0.12]] }, fx: ['dust'] }, grid: 'concept',
    desc: 'Aftermath: a ruined city. Two broken streets, gutted buildings with upper floors, a collapsed overpass, wrecks, barriers and rubble. Large: 5v5 and 10v10.' },
  infinity: { name: 'Infinity', files: ['map-kit.js', 'story-maps.js'], pools: ['10v10', '5v5'], sky: 0x160d3a, music: 'neon', air: { fog: [110, 330], zen: 0x0b0724, gusty: 0.02, snd: { hum: [52, 0.03], wind: 0.05 } }, grid: 'concept',
    desc: 'Infinity: a structure adrift in space. A portal core inside an eight-sided ring, four arms, curved flanking walkways and bridges above the middle. Large: 5v5 and 10v10. A fall is instant death.' },
  crossshift_v2: { name: 'Crossshift v2', files: ['map-kit.js', 'crossshift-maps.js'], sky: 0x9ccbf6, music: 'neon', air: { fog: [260, 1400], zen: 0x3f78d6, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Crossshift v2: close quarters on three levels. A high platform over a lit underpass, four ramps up to it, catwalks to the side arches, two-storey corner houses and long stairs down the sides.' },
  crossshift_s2: { name: 'Crossshift S2', files: ['map-kit.js', 'crossshift-maps.js'], sky: 0x9ccbf6, music: 'storm', air: { fog: [260, 1400], zen: 0x3f78d6, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Crossshift S2: compact and fast. A platform over a centre tunnel, catwalks to the side walkways, and two yellow jump ramps that throw you high into the air.' },
  super_flank: { name: 'Super Flank', files: ['map-kit.js', 'crossshift-maps.js'], sky: 0x9ccbf6, music: 'neon', air: { fog: [260, 1400], zen: 0x3f78d6, gusty: 0.02, snd: {} }, grid: 'concept',
    desc: 'Super Flank: the centre is bare and deadly. Win it round the sides: purple flank lanes with covered tunnels, four launch ramps, catwalks and bridges overhead.' },
};

// The places one mode is played on and nobody votes for. Everything else about them stands with their mode, in game.js.
const MODE_MAPS = {
  battlefield: { name: 'Battlefield', files: ['map-kit.js', 'theme-kit.js', 'battlefield-map.js'] },
  range: { files: ['map-kit.js', 'theme-kit.js', 'mode-maps.js'] },
  obby: { files: ['decor-kit.js', 'obby.js'] },
  parkour: { files: ['parkour-kit.js', 'parkour-town.js', 'parkour-things.js', 'parkour-stages.js', 'parkour-map.js'] },
  m4_tower: { files: ['map-kit.js', 'theme-kit.js', 'mode-maps.js'] },
  m4_tower_big: { files: ['map-kit.js', 'theme-kit.js', 'mode-maps.js'] },
  m4_tower_super: { files: ['map-kit.js', 'theme-kit.js', 'mode-maps.js'] },
  base_raid: { files: ['map-kit.js', 'theme-kit.js', 'mode-maps.js'] },
  zombie_tower: { files: ['map-kit.js', 'theme-kit.js', 'mode-maps.js', 'decor-kit.js', 'tower-paint.js', 'tower-decor.js'] },
  boss_arena: { files: ['map-kit.js', 'theme-kit.js', 'decor-kit.js', 'boss-hall.js'] },
};

if (typeof addMap === 'function') {
  for (const id in MAP_LIST) addMap(id, MAP_LIST[id]);
  if (localStorage.getItem('pvpArena.adminCustomMaps.v1')) needPack('adminMaps').catch(e => console.warn('[admin maps]', e));      // (somebody built maps on this computer, out of these)
}
if (typeof module !== 'undefined') module.exports = { MAP_LIST, MODE_MAPS };                // (tools/page-files.js and the checks)
