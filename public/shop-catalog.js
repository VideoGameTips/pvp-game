(function(root){
  const bundles=[
    {id:'pitiful',name:'Field Kit',items:['ak20','revolver','bat'],skins:['ak20_ak47_wood']},
    {id:'starter_pro',name:'Burst Operator',items:['burst','revolver','knife'],skins:['burst_m4a1']},
    {id:'heavy_duty',name:'Heavy Duty',items:['rpd','minigun','sledge'],skins:['rpd_m249']},
    {id:'wwii',name:'WWII Arsenal',items:['mp40','lever','mauser'],skins:['mp40_cyberpunk']},
    {id:'sniper_pack',name:'Long Watch',items:['srx','pistol','knife'],skins:['srx_dragunov']},
    {id:'run_n_gun',name:'Run & Gun',items:['vector','machine_pistol','knife'],skins:['vector_mp5']},
    {id:'shotgun_pack',name:'Breach Team',items:['sg8','sawed_off','bat'],skins:['sg8_remington870']},
    {id:'archery',name:'Silent Flight',items:['crossbow','boombow','knife'],skins:['knife_butterfly']},
    {id:'frostbite',name:'Frostbite',items:['freeze_gun','cyroclasm','knife'],skins:['freeze_hyperslush']},
    {id:'storm',name:'Storm Chasers',items:['storm_bloom','taser','ak20'],skins:['ak20_cyberpunk']},
    {id:'knight',name:'Knight Shift',items:['katana','sabre','sawed_off'],skins:['katana_sakura']},
    {id:'demolition',name:'Demolition',items:['grenade_launcher','rpg','sledge'],skins:['grenade_launcher_mgl']},
    {id:'scifi',name:'Deep Space',items:['railgun','continuum','taser'],skins:['railgun_constellation']},
    {id:'pizza_party',name:'Pizza Party',items:['sawed_off','pistol','baguette'],skins:['shorty_pizza']},
    {id:'soda_rush',name:'Soda Rush',items:['machine_pistol','p90','bat'],skins:['machine_pistol_soda']},
    {id:'breakfast',name:'Breakfast Club',items:['sg8','revolver','frying_pan'],skins:['sg8_waffle']},
    // Four packs the 26 → 16 rebuild left behind (#77). Every one is made only
    // of live weapons — unlike the seven it correctly retired, which were full
    // of archived content (cosmic_p2w was 18 of 19). Converted by the rebuild's
    // own rules rather than re-invented: drop the support item, keep
    // weapon+weapon+melee, and take a skin from one of the pack's own weapons.
    //
    // The skin has to come from GEN1_SKIN_IDS / GEN2_SKIN_IDS (the server
    // refuses to boot otherwise) and still exist on the client: `paintball_gumball`
    // is a model skin but is not sellable in a bundle, and the stat skins are gone.
    {id:'retro',name:'Retro Pack',items:['paintball','laser_pointer','baguette'],skins:['paintball_fishbowl']},
    {id:'marksman',name:'Marksman',items:['lever','hand_cannon','knife'],skins:['knife_singularity']},
    {id:'stealth',name:'Stealth Ops',items:['air_rifle','throwing_knives','knife'],skins:['knife_hyperspace']},
    {id:'kitchen',name:'Kitchen Catastrophe',items:['paintball','baguette','frying_pan'],skins:['frying_pan_pizza_cutter']},
    // `mortar` keeps its identity — two indirect-fire weapons — and loses the
    // hand cannon, which was the least of the three and a pistol besides. None
    // of mortar_rifle / grenade_launcher / hand_cannon can carry a bundle skin,
    // so the melee slot every other pack has is what lets this one have a skin
    // at all; combat_axe came back out of the archive in this same fortnight.
    {id:'mortar',name:'Mortar Squad',items:['mortar_rifle','grenade_launcher','combat_axe'],skins:['combat_axe_frost']},
    // `chaos` stays retired, and this is a decision, not an oversight. It was
    // paintball + confetti_cannon + baguette + rubber_duck: the pack IS the two
    // joke SUPPORT items, and support items are the one thing the rebuilt shape
    // does not take. Anything buildable from what is left would be a different
    // pack wearing the name — paintball and baguette alone are two thirds of
    // `kitchen`. Its four items all remain individually purchasable.
  ];
  // Free starter gear adds no cost; cosmetics add a flat premium to the discounted weapons.
  const price=(b,costs,free)=>Math.ceil(b.items.reduce((sum,id)=>sum+(free?.has(id)?0:(costs[id]||0)),0)*.82)+b.skins.length*300;
  const tiers={
    normal:{name:'Normal',color:'#9faebc',min:100,max:1800},
    prime:{name:'Prime',color:'#55c9ef',min:2200,max:12000},
    exclusive:{name:'Exclusive',color:'#e4b65d',min:12000,max:60000},
    p2w:{name:'Straight Pay to Win',color:'#f46f82',min:60000,max:300000},
  };
  const tierGroups={
    prime:['p90','vector','mmg','burst','srx','lever','rpd','rpg','bazooka','crossbow','flamethrower','grenade_launcher','freeze_gun','boombow','mortar_rifle','air_rifle','hand_cannon','gatecrasher','akimbo','frost_blaster','freeze_ray','auto_revolver','sawed_off','machine_revolver','katana','sledge','spear','chainsaw','combat_axe','fire_axe','nunchucks','riot_shield','satchel','sticky_charge','adrenaline','land_mine','emp_grenade','tesla_coil','mini_turret','guardian_drone','hologram','magnet_mine','healing_pulse','teleport_beacon','cloak','berserker_serum','drone_strike','hunter_drone','heal_gun','vampire_syringe'],
    exclusive:['minigun','chain_gun','railgun','cyroclasm','storm_bloom','continuum','gunslinger','lightsabre','scythe','chain_hammer','grapple_hook','blink_pearl','glitch_cube','lancer','nano_shield'],
    p2w:['javelin_launcher','event_horizon','storm_core','abs_zero','solar_lance','quantum_repeater','magnetar','nebula_mortar','prism_engine','void_harvester','pulse_needle','phase_blade','gravity_hammer','volt_whip','nano_swarm','warp_beacon','stasis_mine','specter_drone','quantum_barrier','black_hole_seed','orbital_strike','titan_hammer','vampire_blade'],
  };
  const restricted=new Set(['hellfire','omega_pistol','m4a1_arena','gau19','mk44','xm7','barrett','m134','hkmp7','p90_spec','desert_eagle','m1911','glock18','five_seven','chrono_pistol','phase_rifle','karambit','bayonet','tomahawk','ots04','garrote','c4','claymore','stun_grenade','thermite','predator_uav','care_package','tac_nuke']);
  const tierById=Object.fromEntries(Object.entries(tierGroups).flatMap(([tier,ids])=>ids.map(id=>[id,tier])));
  tierById.rad_pulse='prime';
  tierById.thorncaster='prime';
  tierById.volt_arc='exclusive';
  tierById.mosquito='prime';
  tierById.asmg9='prime';
  tierById.raptor=tierById.bulldog=tierById.tempest='prime';
  for(const id of ['vanguard','sentinel','enforcer','warden','longbow','spectre','outlaw','breach','ironclad','sidewinder'])tierById[id]='prime';
  function category(id,item={}) {
    if(restricted.has(id)||item.adminItem||item.prototype||item.ddayOnly||item.modeOnly)return 'exclusive';
    return tierById[id] || 'normal';
  }
  // Final donut prices, not multiplier inputs. Shared by the display and purchase authority.
  const weaponPrices={
    rad_pulse:7200,
    thorncaster:5800,
    corkscrew:6500,
    volt_arc:36000,
    mosquito:12000,
    asmg9:3200,
    raptor:4800,bulldog:3600,tempest:2200,
    vanguard:3200,sentinel:5400,enforcer:4800,warden:6500,longbow:9500,spectre:4200,outlaw:5800,breach:3800,guardian:850,ironclad:5500,sidewinder:2400,phantom:1800,
    // (pinned at what they already cost, so lowering the Prime floor to fit the Tempest moves nothing else)
    lancer:15000,
    healing_pulse:2500,teleport_beacon:2500,cloak:2500,berserker_serum:2500,drone_strike:2700,hunter_drone:3700,vampire_syringe:2500,
    mp40:700,paintball:450,revolver:350,shorty:500,cycler:650,throwing_knives:700,taser:1000,
    machine_pistol:1100,traffic_cone:300,cream_pie:250,dart_gun:600,laser_pointer:200,
    snub_revolver:400,twin_burst:950,duelist_pistol:1200,mauser:750,nail_gun:600,slingshot:300,
    bat:200,sabre:600,baguette:150,knife:1400,crowbar:300,screwdriver:100,
    umbrella:450,yoyo:900,shock_baton:1400,tennis_racket:350,golf_club:600,
    stim:250,smoke:200,molotov:500,air_grenade:400,air_blaster:1200,ammo_fountain:800,
    bounce_pad:1400,bear_trap:1600,flashbang_basic:900,tripwire:700,hamburger:350,acid_grenade:900,bee_jar:1000,
    p90:4200,energy_rifle:4800,gravity_cannon:5600,vector:5000,mmg:4500,burst:3500,srx:6500,lever:3900,rpd:6000,rpg:8500,bazooka:10000,
    crossbow:3000,flamethrower:5500,grenade_launcher:7500,freeze_gun:6000,boombow:4500,
    mortar_rifle:7000,air_rifle:3200,hand_cannon:4000,gatecrasher:9000,
    akimbo:5000,frost_blaster:6500,freeze_ray:6500,auto_revolver:5000,sawed_off:3800,machine_revolver:4500,
    katana:8000,sledge:5000,spear:3000,chainsaw:11000,combat_axe:6500,fire_axe:5000,
    nunchucks:3500,riot_shield:7500,satchel:5500,sticky_charge:4000,
    adrenaline:4500,land_mine:3500,emp_grenade:3000,tesla_coil:6500,mini_turret:8000,
    guardian_drone:8500,hologram:3000,magnet_mine:4000,heal_gun:5000,
    minigun:20000,chain_gun:18000,railgun:28000,cyroclasm:24000,storm_bloom:32000,
    continuum:26000,gunslinger:22000,lightsabre:36000,scythe:18000,chain_hammer:20000,
    grapple_hook:16000,blink_pearl:15000,glitch_cube:24000,nano_shield:30000,
    javelin_launcher:225000,black_hole_seed:90000,orbital_strike:150000,titan_hammer:100000,vampire_blade:85000,
  };
  // Andy's price list (2026-12-09): colour and donut price for everything the shop sells. It has the last word over
  // the tiers and prices above, so change a number HERE. Grey / Blue / Yellow / Red = normal / prime / exclusive / p2w.
  const ownerList={
    normal:{
      bat:150,baguette:200,smoke:200,revolver:250,knife:350,molotov:350,
      snub_revolver:350,slingshot:400,mp40:450,flashbang_basic:500,mauser:500,m4_commando:600,
      nail_gun:600,sabre:600,stim:650,machine_pistol:750,paintball:800,bear_trap:900,
      sledge:900,twin_burst:900,bulldog:1000,sawed_off:1000,burst:1200,combat_axe:1200,
      hand_cannon:1200,land_mine:1200,auto_revolver:1400,m12:1400,satchel:1500,vector:1500,
      asmg9:1600,p90:1600,acid_grenade:1800,akimbo:1800,spear:1800,
    },
    prime:{
      dart_gun:2200,rubber_duck:2200,lever:2500,throwing_knives:2500,cream_pie:2800,adrenaline:3000,
      srx:3000,traffic_cone:3000,bee_jar:3500,boombow:3500,laser_pointer:3500,mmg:3500,
      ammo_fountain:4000,crossbow:4000,chainsaw:4500,duelist_pistol:4500,mosquito:4500,rpd:4500,
      bounce_pad:5000,cycler:5500,sewerum:6000,taser:6500,air_blaster:7500,riot_shield:8000,
      raptor:8500,rpg:8500,gatecrasher:9000,moon_mine:9000,air_rifle:9500,mortar_rifle:9500,
    },
    exclusive:{
      grapple_hook:12000,grenade_launcher:12000,gunslinger:12000,harpoon_gun:12000,scythe:12000,energy_rifle:14000,
      flamethrower:14000,chain_gun:16000,corkscrew:16000,katana:16000,fission_disc:18000,mini_turret:18000,
      minigun:20000,afterimage:22000,chain_hammer:22000,freeze_gun:22000,freeze_ray:24000,tempest:24000,
      thorncaster:26000,resonator:28000,rad_pulse:30000,blink_pearl:35000,railgun:35000,swap_gun:35000,
      gravity_cannon:45000,
    },
    p2w:{
      continuum:60000,cyroclasm:60000,riftmaker:90000,storm_bloom:90000,volt_arc:90000,black_hole_seed:150000,
      javelin_launcher:150000,
    },
  };
  for(const [tier,list] of Object.entries(ownerList))for(const [id,cost] of Object.entries(list)){tierById[id]=tier;weaponPrices[id]=cost;}
  function rebalance(costs,free) {
    for(const id of Object.keys(costs)) {
      if(free.has(id)){costs[id]=0;continue;}
      const tier=category(id),band=tiers[tier],factor={normal:.6,prime:2,exclusive:7,p2w:1}[tier];
      costs[id]=weaponPrices[id] ?? Math.max(band.min,Math.min(band.max,Math.round(costs[id]*factor/50)*50));
    }
  }
  // 🗄️ The owner's call: every skin made before the Light 50 is ARCHIVED. Not deleted: the models stay in the code and
  // whoever owns one keeps it on the account. An archived skin leaves the picker, the cases and the bundles, and anyone
  // wearing one sees the default gun. A skin made from now on is NOT in this list, so it is live without doing anything.
  // To bring one back, take its id out. (Read by both public/game.js and server.js.)
  const archivedSkins=new Set(`
    revolver_broken_promise srx_railbreaker ak20_phantom_protocol minigun_iron_tempest revolver_blackbox javelin_ghost_lance p90_zero_recoil p90_nullspace
    rpg_leviathan revolver_crown_of_thorns lever_afterimage srx_glass_cathedral revolver_sixth_dimension sg8_twin_paradox crossbow_axiom
    srx_dead_frequency hand_cannon_hourglass ak20_paper_kingdom rpg_false_sun flamethrower_dragons_maw revolver_deadeye crossbow_permafrost
    m1_garand_thunderclap amr_event_horizon minigun_iron_behemoth revolver_relic_six ak20_crimson_eclipse srx_frostfall_sovereign rpg_cardboard_calamity
    minigun_budget_cuts revolver_banana_split ak20_missing_texture throwing_knives_moms_slipper hand_cannon_certified_brick ak20_carrot47
    srx_french_warfare flamethrower_moms_hair_dryer railgun_aa_battery crossbow_office_supplies rpg_plunger_launcher revolver_finger_guns
    boombow_coat_hanger amr_long_boi burst_trident_protocol swap_gun_paradox p90_megalodon pistol_stealth_cipher ak20_stealth_ghostline
    srx_stealth_longwatch shorty_pizza machine_pistol_soda sg8_waffle aug ak20_twin_barrel ak20_swarm_rifle ak20_nerf_elite ak20_field_radio
    gl_water_balloon pistol_spy pistol_fart_gun pistol_blaster sg8_leaf_blower sg8_singularity burst_staple_gun minigun_salad_spinner revolver_cap_gun
    mp40_hair_dryer air_rifle_bike_pump arc_rifle_jumper_cables vector_label_maker vector_bubble_blaster srx_telescope nail_gun_factory_override
    nail_gun_hot_glue rpd_sewing_machine deagle_banana glock18_water_pistol m1911_hair_brush mg42_accordion rpg_carrot rpg_nuke grenade_launcher_hacker
    rpg_water_balloon rpg_bazooka bazooka_tuba barrett_pressure_washer sawed_off_salt_pepper crossbow_ruler_band mauser_broom flare_party_popper
    taser_hand_mixer hkmp7_power_drill five_seven_soap garand_hockey_stick m1_garand_paradox m1_garand_iron_express potato_cannon_crisp_tube
    foam_cannon_extinguisher paintball_blackout paintball_gumball harpoon_selfie_stick flamethrower_bbq_lighter hand_cannon_megaphone boomstick_binoculars
    dart_gun_milkshake signal_pistol_bike_horn shorty_hair_clippers machine_pistol_uzi machine_pistol_tape_gun railgun_crimson_protocol railgun_oblivion
    sawed_off_baguette freeze_gun_lava_lamp cycler_smartphone machine_pistol_money_gun mk44_keytar amr_pool_net amr_cerberus laser_pointer_flashlight
    duelist_candlestick duelist_checkmate gau19_pipe_organ m134_lawn_sprinkler auto_revolver_rotary_phone auto_revolver_machine snub_revolver_egg_timer
    boombow_harp glassmaker_squeegee machine_revolver_projector painter_beam_roller seismic_pogo_stick traffic_stop_sign switchblade_pocket_knife
    frost_blaster_window_ac ak20_ak47_wood burst_m4a1 ak20_aks74u burst_scar_h m4a1_arena_hk416 m1_garand_fal srx_m24 flechette_bullpup vector_mp5
    rpd_m249 lever_remembrance lever_winchester94 pistol_hacker pistol_electron rpg_black_hole srx_absolute_zero sg8_tectonic revolver_shatterpoint
    machine_pistol_overclocked hand_cannon_iron_judge hand_cannon_broadside sawed_off_double_trouble sawed_off_classic_shorty grenade_launcher_orbital
    minigun_redline ak20_hacker revolver_midas pistol_frost ak20_xerror pistol_m9 sg8_remington870 srx_dragunov revolver_python revolver_sheriff
    revolver_final_notice vector_crimson grenade_launcher_mgl grenade_launcher_industrial grenade_launcher_sandstorm flamethrower_m2 ak20_emoticon
    pistol_emoticon srx_emoticon sg8_emoticon minigun_emoticon ak20_hyperspace pistol_origami xm7_bricks ak20_cyberpunk srx_cyberpunk sg8_iron_maiden
    sg8_cyberpunk vector_cyberpunk pistol_cyberpunk mp40_cyberpunk revolver_cyberpunk srx_8bit ak20_8bit sg8_8bit revolver_8bit vector_8bit sg8_portal
    p90_quantum_scanner vector_brick_labeler firework_showman freeze_hyperslush railgun_portal_detector shorty_buzzdraw shorty_outlaw snub_gunslinger
    ak20_legend pistol_legend sg8_legend srx_legend vector_legend boombow_legend storm_bloom_plasma_globe cyroclasm_snow_globe p90_rubiks_cube
    railgun_tuning_fork desert_eagle_flintlock taser_jacobs_ladder flamethrower_dragon_lantern grenade_launcher_cuckoo minigun_ceiling_fan
    rpg_siegebreaker javelin_katyusha javelin_thunderbird p90_ppsh41 minigun_stormwing railgun_penteract chain_gun_clockwork_dragon ak20_breach_protocol
    crossbow_mousetrap lever_trombone mp40_typewriter sg8_accordion javelin_launcher_umbrella throwing_knives_legend ak20_blueprint deagle_glitch
    harpoon_octopus boombow_gravity_end throwing_knives_house_of_cards crossbow_fracture srx_point_of_no_return crossbow_seraphim revolver_clockbreaker
    minigun_puppetmaster minigun_hungry_garden javelin_origami_emperor ak20_glitched_reality crossbow_widowmaker vector_glitch_exe vector_neon_anarchy
    vector_deadlock m1_garand_clockwork_requiem crossbow_chronos_engine mauser_phantom_circuit ak20_phoenix_reign flamethrower_disco_inferno p90_ironclad
    sg8_abyssal_sovereign lever_classic_garand plasma_carbine_fishbowl coilgun_clockwork smart_smg_neon portal_launcher_constellation continuum_hypercube
    continuum_ray_gun burst_cannon_phantom p90_neon_sign rpd_iron_centipede rpd_clockwork_belt railgun_constellation deagle_phantom paintball_fishbowl
    shorty_8bit vector_portal ak20_rainbow revolver_donut ak20_donut rpg_donut machine_pistol_donut pistol_donut sg8_donut srx_donut vector_donut
    grenade_launcher_donut minigun_donut mp40_donut deagle_donut shorty_donut cycler_walkie_talkie lancer_fencing_foil arc_torrent_cord_reel
    mortar_rifle_mailing_tube prism_launcher_kaleidoscope shockwave_launcher_boombox twin_ar_toaster storm_cannon_vacuum sticker_blaster_hole_punch
    swarm_rifle_bee_smoker chain_gun_pepper_mill gunslinger_confetti javelin_launcher_champagne akimbo_1911 akimbo_micro_uzi akimbo_water_pistols
    akimbo_staplers akimbo_apex akimbo_bananas scythe_bloodstorm chain_hammer_bonebreaker katana_glass_fang katana_fractured_reality scythe_deaths_head
    katana_school_supplies sledge_bonk_stick riot_shield_nope combat_axe_guillotine knife_mirror_dimension scythe_soul_harvester katana_event_horizon
    katana_tape_measure knife_floss nunchucks_sausage sledge_plunger fire_axe_guitar chainsaw_toothbrush knife_hammer_sickle chainsaw_newspaper
    chainsaw_iron_jaws sledge_foundry riot_shield_bin_lid crowbar_candy_cane bat_pool_noodle fists_oven_mitts fists_limitless knife_twin spear_hollow_king
    spear_trident fists_one_fist spear_pool_cue frying_pan_fly_swatter katana_umbrella_sword screwdriver_pencil lightsabre_fluoro_tube
    titan_hammer_inflatable vampire_blade_ketchup sabre_backscratcher baguette_newspaper umbrella_satellite_dish yoyo_tea_bag combat_axe_pizza_cutter
    shock_baton_tv_remote volt_whip_fairy_lights gravity_hammer_tenderizer phase_blade_toy_sword karambit_can_opener bayonet_toothpick
    tomahawk_ice_scraper ots04_nail_file garrote_charger_cable knife_hyperspace knife_butterfly katana_laser combat_axe_frost combat_axe_hacker
    knife_legend katana_legend bat_legend knife_singularity katana_sakura lightsabre_singularity katana_thunder katana_tidal_fang knife_balloon
    bat_inflatable frying_pan_pizza_cutter shock_baton_thunder katana_donut spear_thunder sabre_balloon frag_tactical_quack moon_mine_tactical_potato
    freeze_ray_refrigerator medkit_band_aid freeze_ray_absolute_zero frag_pineapple frag_disco black_hole_sputnik frag_spider frag_stopwatch frag_hacker
    smoke_kettle medkit_tablet medkit_laptop medkit_pizza stim_juice blink_eightball mine_whoopee adrenaline_energy_drink satchel_gift_bag
    grapple_fishing_rod moon_mine_eclipse ak20_tracking_ar pistol_darker_handgun pistol_slightly_bluish revolver_rusty_cylinder ak20_cardboard_wrap
    ak20_midnight_oil sg8_duck_tape sg8_confetti_shells srx_laser_pointer_taped paintball_moldy_green flamethrower_water_thrower crossbow_pool_noodle
    minigun_arcade_cabinet rpg_soda_bottle knife_dental_floss
  `.trim().split(/\s+/));
  for(const b of bundles)b.skins=b.skins.filter(id=>!archivedSkins.has(id));
  const catalog={bundles,price,tiers,category,rebalance,exclusiveSkins:['shorty_pizza','machine_pistol_soda','sg8_waffle'],archivedSkins,
    showArchivedSkins:false,                                  // tools/verify-boot.js turns this on to keep checking the old models
    skinLive(id){return !id||this.showArchivedSkins||!archivedSkins.has(id);}};
  if(typeof module!=='undefined' && module.exports)module.exports=catalog;
  else root.PVP_SHOP_CATALOG=catalog;
})(typeof globalThis!=='undefined'?globalThis:this);
