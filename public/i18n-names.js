// The Chinese names of the weapons, their skins, what you carry and the maps. The English name is the key, as everywhere (i18n.js); a name
// that is a model number (AK20, MP-40, RPG-7) stays as it is, and the characters keep theirs: the bots are called by them.
(() => {
  const NAMES = {
    // guns
    'Burst Rifle': '点射步枪', 'Lever Rifle': '杠杆步枪', 'Vector SMG': 'Vector 冲锋枪', 'Crossbow': '弩', 'Flamethrower': '喷火器', 'Grenade Launcher': '榴弹发射器', 'Railgun': '磁轨炮',
    'Minigun': '转管机枪', 'Freeze Gun': '冰冻枪', 'Bow': '爆炸弓', 'Swarm Rifle': '蜂群步枪', 'Mortar Rifle': '迫击步枪', 'Harpoon Gun': '鱼叉枪', 'Compressed Air Rifle': '气步枪', 'Twin Barrel AR': '双管步枪',
    'Cyroclasm': '冰爆枪', 'Storm Bloom': '雷暴霰弹枪', 'Chain Gun': '链式机枪', 'Javelin Launcher': '标枪导弹', 'M4 Commando': 'M4 突击步枪', 'M12 Machine Shotgun': 'M12 连发霰弹枪', 'Rad Pulse': '辐射脉冲枪',
    'Raptor': '猛禽冲锋枪', 'Bulldog': '斗牛犬步枪', 'Gravity Cannon': '重力炮', 'Supernova': '超新星', 'Sewerum': '下水道血清', 'Bastion Reach': '堡垒之境', 'BASTION REACH': '堡垒之境', 'Stellar Launcher': '恒星发射器', 'The Mosquito': '蚊子枪', 'Volt Arc': '电弧枪', 'The Corkscrew': '螺旋枪', 'Thorncaster': '荆棘枪', 'Riftmaker': '裂隙枪', 'Resonator': '共振枪',
    // second guns
    'Pistol': '手枪', 'Revolver': '左轮手枪', 'Flare': '信号枪', 'Cycler': '循环手枪', 'Hand Cannon': '手炮', 'Machine Pistol': '冲锋手枪', 'Gatecrasher': '破门手枪', 'Shorty': '短管霰弹枪', 'Dart Gun': '毒镖枪',
    'Laser Pointer': '激光笔', 'Auto Revolver': '自动左轮', 'Snubnose': '短管左轮', 'Duelist': '决斗手枪', 'Mauser C96': '毛瑟 C96', 'Nail Gun': '钉枪', 'Slingshot': '弹弓', 'Akimbo': '双枪', 'Gunslinger': '快枪手霰弹枪',
    'Continuum': '时空手枪', 'Swap Gun': '换位枪', 'Twin Burst': '双连发手枪', 'Afterimage': '残影手枪', 'Tempest': '暴风手枪', 'Taser': '电击枪', 'Throwing Knives': '飞刀', 'Fission Disc': '裂变飞盘', 'Traffic Cone': '路锥', 'Cream Pie': '奶油派',
    // only the admins have these
    'GAU-19 Heavy': 'GAU-19 重机枪', 'MK-44 Bushmaster': 'MK-44 链炮', 'XM7 Service Rifle': 'XM7 步枪', 'Barrett M82': '巴雷特 M82', 'M134 Minigun': 'M134 转管机枪', 'HK-MP7 Operator': 'HK-MP7 冲锋枪', 'FN P-90 Special': 'FN P-90 特别版',
    'Desert Eagle': '沙漠之鹰', 'M1911 Match': 'M1911 比赛版', 'Glock-18 Auto': '格洛克 18', 'Hellfire': '地狱火', 'Omega Pistol': '终极手枪', 'Phase Rifle': '相位步枪', 'Chrono Pistol': '时间手枪',
    // for close up
    'Fists': '拳头', 'Bat': '球棒', 'Sabre': '军刀', 'Frying Pan': '平底锅', 'Sledge': '大锤', 'Spear': '长矛', 'Katana': '武士刀', 'Baguette': '法棍', 'Knife': '小刀', 'Chainsaw': '电锯', 'Riot Shield': '防暴盾', 'Hatchet': '手斧',
    'Machete': '砍刀', 'Walking Cane': '拐杖', 'Launching Melee': '板球棒', 'Lead Pipe': '铁水管', 'Wrench': '扳手', 'Shovel': '铲子', 'Golf Club': '高尔夫球杆', 'Tennis Racket': '网球拍', 'Fire Poker': '拨火棍', 'Meat Cleaver': '大菜刀',
    'Scythe': '大镰刀', 'Chain Maul': '链锤', 'Trowel': '泥瓦刀', 'Karambit': '爪刀', 'Trench Bayonet': '战壕刺刀', 'Tactical Tomahawk': '战术飞斧', 'OTs-04 Bayonet': 'OTs-04 刺刀', 'Spec-Ops Garrote': '特种钢索',
    // what you carry
    'Frag Grenade': '手雷', 'Medkit': '医疗包', 'Stim Shot': '急救针', 'Smoke Bomb': '烟雾弹', 'Blink Pearl': '闪现珍珠', 'Ammo Fountain': '弹药喷泉', 'Moon Mine': '月亮雷', 'Rubber Duck': '橡皮鸭', 'Black Hole Seed': '黑洞种子',
    'Adrenaline Pack': '肾上腺素', 'Jump Pad': '弹跳板', 'Land Mine': '地雷', 'Air Blaster': '气浪枪', 'Grapple Hook': '抓钩', 'Flashbang': '闪光弹', 'Molotov Cocktail': '燃烧瓶', 'Acid Grenade': '酸液弹', 'Bee Jar': '蜜蜂罐',
    'Mini Turret': '小炮台', 'Satchel Charge': '遥控炸药包', 'Freeze Ray': '冰冻射线', 'Bear Trap': '捕兽夹', 'C4 Charge': 'C4 炸药', 'Claymore Mine': '定向地雷', 'M84 Stun Grenade': 'M84 震撼弹', 'Thermite Charge': '铝热炸弹',
    'Predator UAV': '捕食者无人机', 'Care Package': '空投补给', 'Tactical Nuke': '战术核弹', 'Antimatter Bomb': '反物质炸弹', 'Mega Nuke': '超级核弹', 'Firecracker': '大爆竹', 'Firecrackers': '一串鞭炮',
    '1 weapon': '1 把武器',
    // ── p01 ── retired things: the roulette, the dice and the gun game still deal them
    'Plasma Carbine': '等离子卡宾枪', 'Arc Rifle': '电弧步枪', 'Gravity Launcher': '重力发射器', 'Potato Cannon': '土豆炮', 'Sticker Blaster': '贴纸枪', 'Arc Torrent': '电弧洪流',
    'Firework Launcher': '烟花发射器', 'Switchblade Gun': '弹簧刀枪', 'Flechette Rifle': '飞镖步枪', 'Burst Cannon': '连发炮', 'Coilgun': '线圈枪', 'Smart SMG': '智能冲锋枪',
    'Anti-Materiel Rifle': '反器材步枪', 'Shockwave Launcher': '冲击波发射器', 'Storm Cannon': '风暴炮', 'Prism Launcher': '棱镜发射器', 'Foam Cannon': '泡沫炮', 'Airburst Projector': '气爆枪',
    'Glassmaker': '玻璃枪', 'Seismic Hammer': '地震锤', 'Painter Beam': '颜料光束', 'Portal Launcher': '传送门发射器', 'Gravity Paint': '重力颜料枪', 'Traffic Controller': '交通指挥枪',
    'Pinball Launcher': '弹珠发射器', 'Machine Revolver': '连发左轮', 'Boomstick': '轰天棍', 'Signal Pistol': '讯号手枪', 'Throwing Axes': '飞斧', 'Boomerang': '回力镖',
    'Event Horizon Rifle': '黑洞步枪', 'Storm Core': '风暴核心', 'Absolute Zero Projector': '绝对零度枪', 'Solar Lance': '太阳长枪', 'Quantum Repeater': '量子连发枪',
    'Magnetar Cannon': '磁星炮', 'Nebula Mortar': '星云迫击炮', 'Prism Engine': '棱镜引擎', 'Void Harvester': '虚空收割枪', 'Pulse Needle': '脉冲针枪', 'Bazooka': '火箭筒',
    'Lancer': '长枪手', 'Vanguard': '先锋', 'Sentinel': '哨兵', 'Enforcer': '执法者', 'Warden': '看守者', 'Longbow': '长弓', 'Breach': '破门枪', 'Guardian': '守护者', 'Ironclad': '铁甲',
    'Sidewinder': '响尾蛇', 'M1 Garand': '加兰德步枪', 'MG-42': 'MG-42 机枪', 'RPG-7': 'RPG-7 火箭筒',
    'Lightsabre': '光剑', 'Screwdriver': '螺丝刀', 'Crowbar': '撬棍', 'Fire Axe': '消防斧', 'Nunchucks': '双节棍', 'Umbrella': '雨伞', 'Yo-Yo': '溜溜球', 'Shock Baton': '电击棍',
    'Titan Hammer': '泰坦巨锤', 'Vampire Blade': '吸血刀', 'Phase Blade': '相位刀', 'Gravity Hammer': '重力锤', 'Volt Whip': '电鞭',
    'Confetti Cannon': '彩纸炮', 'Glitch Cube': '故障方块', 'Vampire Syringe': '吸血针筒', 'Tripwire': '绊线雷', 'Hologram Decoy': '全息假人', 'Magnet Mine': '磁力地雷', 'Hunter Drone': '猎手无人机',
    'EMP Grenade': '电磁手雷', 'Sticky Charge': '粘性炸药', 'Guardian Drone': '护卫无人机', 'Nano Shield': '纳米护盾', 'Air Grenade': '空气手雷', 'Proximity Mine': '感应地雷',
    'Dynamite Bundle': '一捆炸药', 'Mini Drone Strike': '小型无人机轰炸', 'Healing Pulse': '治疗脉冲', 'Teleport Beacon': '传送信标', 'Cloak': '隐身斗篷', 'Berserker Serum': '狂战士药水',
    'Taser Grenade': '电击手雷', 'Ink Bomb': '墨水弹', 'Distraction Siren': '干扰警报器', 'Caltrops': '铁蒺藜', 'Nano Swarm': '纳米虫群', 'Warp Beacon': '跃迁信标', 'Stasis Mine': '定身地雷',
    'Specter Drone': '幽灵无人机', 'Quantum Barrier': '量子屏障', 'All-American Burger': '大汉堡', 'Heal Gun': '治疗枪', 'Tesla Coil': '特斯拉线圈',
  };
  const MAPS = {
    'RANDOM': '随机', 'FRESH GRID': '新网格', 'FORGE': '锻造厂', 'ALLEYS': '小巷', 'CITADEL': '城堡', 'RAIL YARD': '火车场', 'TRENCH NETWORK': '战壕', 'HIGHLAND RIDGE': '高地山脊', 'SCRAPYARD': '废车场', 'COLOSSEUM': '斗兽场',
    'DOWNTOWN': '市中心', 'WARFIELD': '战场', 'FORTRESS': '要塞', 'NEXUS': '枢纽', 'LEGION': '军团', 'DOCKYARD': '船坞', 'SUMMIT': '山顶', 'RUINS': '遗迹', 'WASTELAND': '荒地', 'GRIDLOCKED': '大堵车', 'FOUNDRY': '炼钢厂',
    'SKYDOCK': '空中码头', 'ALPHA': '阿尔法', 'BIG ALPHA': '大阿尔法', 'ASCEND': '登高', 'SIEGE': '围城', 'OCTAGON': '八角场', 'OCTAGON FORT': '八角要塞', 'VASTLANDS': '大荒原', 'AFTERMATH': '战后小镇', 'INFINITY': '无限',
    'CROSSSHIFT V2': '十字换位 2', 'CROSSSHIFT S2': '十字换位 S2', 'SUPER FLANK': '大包抄',
  };
  // The old maps and those of a mode, in the Battle Simulator's list only: as words of their own, ARENA, SPACE or TRAIN mean something else on the page.
  const LISTED = {
    'BLANK': '空白场', 'URBAN': '城区', 'WAREHOUSE': '仓库', 'FOREST': '森林', 'VIETNAM': '越南丛林', 'VOLCANO': '火山', 'CYBER': '赛博城', 'DESERT': '沙漠', 'TUNDRA': '冰原', 'SPACE': '太空', 'AIRPORT': '机场',
    'TRENCHES': '壕沟', 'CHERNOBYL': '切尔诺贝利', 'REFINERY': '炼油厂', 'SEWER': '下水道', 'GRAVITY LAB': '重力实验室', 'GLASSWORKS': '玻璃厂', 'CARRIER': '航母', 'OVERGROWTH': '藤蔓废墟', 'ORBITAL STATION': '空间站',
    'CARNIVAL': '游乐园', 'BIOSPHERE': '生态馆', 'LOCKDOWN': '监狱', 'STUDIO': '摄影棚', 'TEMPLE': '神庙', 'HOLIDAY': '节日小镇', 'LABYRINTH': '迷宫', 'ARENA': '角斗场', 'OPERA': '歌剧院', 'DOOMSDAY': '末日', 'TRAIN': '火车',
    'DREAMSCAPE': '梦境', 'PEARL HARBOR': '珍珠港', 'TITANIC': '泰坦尼克号', 'SUPERMARKET': '超市', 'PYONGYANG': '平壤', 'TRAFFIC CONE REPUBLIC': '路锥共和国', 'FLYING MOAI': '会飞的石像', 'BIG ARENA': '大角斗场',
    'SUPER ARENA': '超级角斗场', 'BIG HARBOR': '大港口', 'STORM PIER': '风暴码头', 'PINBALL ARCADE': '弹珠机', 'LASER VAULT': '激光金库', 'CARGO BELTS': '传送带', 'GALE PEAKS': '大风山', 'MAGMA RISE': '岩浆上涨',
    'NEON TOKYO': '霓虹东京', 'SKY ARENA': '空中角斗场', 'SHIPYARD': '造船厂', 'BATTLEGROUND': '大战场', 'ATOLL': '环礁', 'DUEL GRID': '对决：方格', 'DUEL CROSSROADS': '对决：路口', 'DUEL PILLARS': '对决：石柱',
    'DUEL PLATFORM': '对决：平台', 'DUEL ALLEY': '对决：小巷', 'DUEL CELLS': '对决：牢房', 'DUEL LOFT': '对决：阁楼', 'DUEL YARD': '对决：院子', 'CORNER YARD': '转角院子', 'SPLIT PLAZA': '分开的广场', 'WAREHOUSE BOX': '仓库箱',
    'OVERLOOK': '瞭望台', 'SHIFT MAZE': '会动的迷宫', 'LAUNCH PAD': '发射台', 'ROTATOR': '旋转场', 'LOW GRAV': '低重力', 'BRIDGEWORKS': '桥', 'COURTYARD': '庭院', 'DOUBLE RAMP': '双坡', 'ATRIUM': '中庭',
    'MULTI LEVEL YARD': '多层院子', 'REACTOR CORE': '反应堆', 'GRID TRENCHES': '方格战壕', 'SKYBRIDGE': '天桥', 'THREE LANES': '三条路', 'CENTRAL TOWER': '中央塔', 'CROSSROADS': '十字路口', 'RING FORTRESS': '环形要塞',
    'INDUSTRIAL COMPLEX': '工业区', 'CANYON RIDGE': '峡谷山脊', 'FORTRESS KEEP': '城堡主楼', 'SPACE DOCK': '太空码头', 'IRON HARBOR': '钢铁港', 'SIEGEBREAKER': '攻城场', 'DEAD CITY': '死城', 'FRACTURE CANYON': '裂谷',
    'MEGAFORGE': '巨型锻造厂', 'TITAN CARRIER': '巨型航母', 'VOLCANO ISLAND': '火山岛', 'ISLAND WAR': '岛屿大战', 'HILL COUNTRY': '丘陵', 'M4 TOWER': 'M4 大楼', 'M4 TOWER BIG': 'M4 大高楼', 'M4 TOWER SUPER': 'M4 超级高楼',
    'GB DUEL YARD': '灰盒：对决院子', 'GB SPLIT COVER': '灰盒：两边掩体', 'GB BOXYARD': '灰盒：箱子场', 'GB L BLOCK': '灰盒：L 形', 'GB CENTER RAMP': '灰盒：中间坡', 'GB RING WALK': '灰盒：环形走廊', 'GB OVERPASS': '灰盒：立交桥',
    'GB CROSSROADS': '灰盒：路口', 'GB FACTORY': '灰盒：工厂', 'GB ARC HALL': '灰盒：弧形大厅', 'GB TERRACE': '灰盒：露台', 'GB CARGO': '灰盒：货场', 'GB THREE LANES': '灰盒：三条路', 'GB DUAL BRIDGE': '灰盒：双桥',
    'GB PENTAGON': '灰盒：五角', 'GB HUB': '灰盒：枢纽',
  };
  // The skins. 'Blackout …' and 'FFA Legend …' are two collections: the name of the weapon follows and is translated by itself.
  const SKINS = {
    'Stock': '原样', 'Midas Gold': '点石成金', 'Crimson': '深红', 'Arctic': '极地', 'Neon': '霓虹', 'Woodland': '森林', 'Urban Camo': '城市迷彩', 'Outlaw Tan': '荒野棕', 'Obsidian': '黑曜石', 'Clear Glass': '透明玻璃',
    'Obsidian Glass': '黑玻璃', 'Toxic Slime': '毒液', 'Bubblegum': '泡泡糖', 'Carbon Fiber': '碳纤维', 'Walnut Wood': '胡桃木', 'Ultraviolet': '紫外线', 'Cyber': '赛博', 'Royal Purple': '皇家紫', 'Sunset': '日落',
    'Deep Ocean': '深海', 'Candy Cane': '拐杖糖', 'Hazard': '警戒线', 'Copper': '红铜', 'Japan': '日本', 'China': '中国', 'Vietnam': '越南', 'North Korea': '朝鲜', 'Israel': '以色列', 'USA': '美国', '💰 P2W Gold': '💰 氪金',
    'Broke': '破产', 'Crystal': '水晶', 'Rock': '岩石', 'Data': '数据', 'Glacier': '冰川', 'Meteor': '陨石', 'Flames': '火焰', 'Matrix': '黑客帝国', 'Smog': '雾霾', 'Magma Flow': '岩浆', 'Nebula': '星云', 'Storm Front': '风暴', 'Dragon Scale': '龙鳞',
    'Rainbow': '彩虹', 'Hologram': '全息', 'Checkered': '格子', 'Hex Armor': '蜂巢装甲', 'Circuit Board': '电路板', 'Digital Camo': '数码迷彩', 'Tiger Stripe': '虎纹', 'Razzle Dazzle': '眼花缭乱', 'Glitch': '故障', 'Skulls': '骷髅',
    'Hearts': '爱心', 'Superstar': '大明星', 'Bubbles': '泡泡', 'Error': '出错', 'Liquid Mercury': '水银', 'Torched Titanium': '烧蓝钛', 'Tesseract': '四维方块', 'Marble': '大理石', 'Terrazzo': '水磨石', 'Synthwave': '复古电音',
    'Blueprint': '设计图', 'Desert Storm': '沙漠风暴', 'Midnight Digital': '午夜数码', 'Oil Spill': '油彩', 'Porcelain': '青花瓷', 'Contour': '等高线', 'Counterfeit': '假钞', 'Drought': '干裂', 'Packet Loss': '掉线', 'Celestial Atlas': '星图',
    'Cathedral': '大教堂', 'CRIMSON FRACTURE': '深红裂痕', 'Monarch': '帝王蝶', 'Undertow': '暗流', 'Marbleheart': '大理石之心', 'Opalescent': '蛋白石', 'Pole Position / Apex': '杆位 / 弯心', 'Pole Position / Slipstream': '杆位 / 尾流',
    'Pole Position / Endurance': '杆位 / 耐力赛', 'Carbon Weave': '碳纤编织', 'Lost Expedition': '失落的探险队', 'Prism Shift': '棱镜', 'Verdigris': '铜绿', 'Arcade Fever': '街机热', 'Breaking News': '突发新闻', 'Untouchable': '碰不到我',
    'Against All Odds': '绝地翻盘', "Legend's Mark": '传奇印记', 'Deadeye': '神枪手', 'The First Hundred': '头一百个', 'Worldbreaker': '碎世者',
    'Blackout {what}': '暗夜{what}', 'Assault': '突击', 'Breacher': '破门者', 'Phantom': '幻影', 'Juggernaut': '重装战士', 'Reaper': '死神', 'Viper': '毒蛇', 'Splatter': '泼彩', 'Striker': '先锋', 'Outlaw': '亡命徒', 'Spectre': '幽灵',
    'Hunter': '猎手', 'Inferno': '烈焰', 'Havoc': '大乱', 'Oblivion': '湮灭', 'Titan': '泰坦', 'Frostbite': '霜冻', 'Archer': '弓箭手', 'Leviathan': '海怪', 'Siege': '攻城', 'Pressure': '高压', 'Demolition': '爆破', 'Zero': '零度',
    'Overdrive': '全力开动', 'Predator': '捕食者', 'Voltage': '高电压', 'Briar': '荆棘', 'Operator': '特工', 'Rampage': '横冲直撞', 'Wraith': '怨灵', 'Fallout': '辐射尘', 'Hammer': '大锤', 'Battle Axe': '战斧',
    'FFA Legend {what}': '混战传奇 {what}', 'Daggers': '匕首',
    'The Broken Promise': '破碎的诺言', 'Iron Tempest': '钢铁风暴', 'Blackbox': '黑匣子', 'Zero Recoil': '零后坐力', 'NULLSPACE': '虚空', 'LEVIATHAN': '海怪', 'CROWN OF THORNS': '荆棘王冠', 'Sixth Dimension': '第六维', 'Relic Six': '六发古董',
    'Observatory': '天文台', 'TRIDENT PROTOCOL': '三叉戟协议', 'PARADOX ENGINE': '悖论引擎', 'MEGALODON': '巨齿鲨', 'Stealth Cipher': '隐形密码', 'Stealth Longwatch': '隐形守望', 'Blaster': '激光枪', 'Factory Override': '工厂失控',
    'Nuke Launcher': '核弹发射器', 'Hacker Launcher': '黑客发射器', 'Water Balloon Launcher': '水球发射器', 'Watermelon Cannon': '西瓜炮', 'Anti-Matter Rifle': '反物质步枪', 'Purr Engine': '呼噜引擎', 'Neko Wing': '猫翼弩', 'Paradox': '悖论', 'The Iron Express': '钢铁快车', 'Blackout': '暗夜', 'Crimson Protocol': '深红协议', 'Money Gun': '撒钱枪',
    'Light 50': '轻型 50', 'Polygon': '多边形', 'RPD Classic': '经典 RPD', 'Tuna': '金枪鱼', 'Lest We Forget': '永不忘记', 'Hacker Pistol': '黑客手枪', 'Electron': '电子', 'Shatterpoint': '一碰就碎', 'Overclocked': '超频', 'The Iron Judge': '铁面判官', 'Broadside': '侧舷炮', 'Double Trouble': '双倍麻烦',
    'Classic Shorty': '老款短管', 'Orbital Strike': '轨道打击', 'Redline': '红线转速', 'Hacker AK': '黑客 AK', 'Midas Revolver': '点金左轮', 'Frost Pistol': '冰霜手枪', 'Sheriff': '警长', 'Final Notice': '最后通知', 'Crimson Vector': '深红 Vector',
    'Industrial Revolution': '工业革命', 'Sandstorm': '沙尘暴', 'Emoticon AK': '表情 AK', 'Iron Maiden': '铁娘子', '8-Bit SR-X': '像素 SR-X', '8-Bit AK-20': '像素 AK-20', '8-Bit SG-8': '像素 SG-8', '8-Bit Revolver': '像素左轮',
    '8-Bit Vector': '像素 Vector', 'Outlaw Shorty': '亡命徒短管', 'Night Watch': '守夜人', 'Siegebreaker': '破城者', 'Thunderbird': '雷鸟', 'Stormwing': '风暴之翼', 'Clockwork Dragon': '发条龙', 'Breach Protocol': '突破协议',
    'Blueprint AK': '设计图 AK', "Gravity's End": '重力尽头', 'House of Cards': '纸牌屋', 'FRACTURE': '裂痕', 'THE ORIGAMI EMPEROR': '折纸皇帝', 'WIDOWMAKER': '黑寡妇', 'GLITCH.EXE': '故障.EXE', 'NEON//ANARCHY': '霓虹//暴走', 'DEADLOCK': '死锁',
    'The Clockwork Requiem': '发条安魂曲', 'Chronos Engine': '时间引擎', 'PHANTOM CIRCUIT': '幽灵电路', 'DISCO INFERNO': '迪斯科烈焰', 'IRONCLAD': '铁甲舰', 'THE ABYSSAL SOVEREIGN': '深渊之主', 'Hypercube': '超立方体', 'Iron Centipede': '铁蜈蚣',
    'The Glazer': '糖霜左轮', 'Glazed AK': '糖霜 AK', 'Rocket Cruller': '火箭麻花', 'Glazed Uzi': '糖霜 Uzi', 'Powdered Pump': '糖粉喷子', 'Long John SR-X': '长条甜甜圈 SR-X', 'Sprinkle Vector': '彩糖 Vector', 'Glaze Launcher': '糖浆发射器',
    'Sprinkle Spinner': '彩糖转转', 'Creamline MP40': '奶油 MP40', 'Doughboy Shorty': '面团小子短管', 'Apex Pistols': '巅峰双枪', 'Bonebreaker': '碎骨者', 'Glass Fang': '玻璃獠牙', 'Lightsaber': '光剑', 'Refrigerator': '冰箱', 'NOPE': '不行',
    'Guillotine': '铡刀', 'Soul Harvester': '灵魂收割者', 'STOP Sign': '停车牌', 'Event Horizon': '黑洞边缘', 'Iron Jaws': '铁嘴', 'The Foundry': '铸造厂', 'Trash Can Lid': '垃圾桶盖', 'Limitless': '无限', 'Twin Knife': '双刀',
    'THE HOLLOW KING': '空心之王', 'Trident': '三叉戟', 'Fist': '一只拳头', 'Cat Claws': '猫爪', 'Ninth Life': '第九条命', 'Hot Paws': '烫爪爪', 'Butterfly Knife': '蝴蝶刀', 'Laser Katana': '激光武士刀', 'Frost Axe': '冰霜斧', 'Hacker Axe': '黑客斧', 'Sakura Katana': '樱花武士刀', 'Tidal Fang': '潮汐之牙',
    'Ring King': '甜甜圈大王', 'Tactical Quack': '战术小鸭', 'Tactical Potato': '战术土豆', 'Band-Aid': '创可贴', 'Spider Mine': '蜘蛛雷', 'Stopwatch': '秒表', 'Hacker Grenade': '黑客手雷', 'MedPad': '医疗平板', 'Laptop': '笔记本电脑',
    'Fishing Rod': '钓鱼竿', 'Emergency Donuts': '急救甜甜圈', 'Spider': '蜘蛛', 'Eclipse Engine': '日食引擎',
  };
  const shouted = Object.fromEntries(Object.entries(NAMES).map(([en, zh]) => [en.toUpperCase(), zh]));      // (banners shout)
  I18N.add({ ...SKINS, ...shouted, ...NAMES, ...MAPS, ...Object.fromEntries(Object.entries(LISTED).map(([en, zh]) => ['Map: ' + en, zh])) });
})();
