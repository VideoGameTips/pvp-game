// The Chinese names of the weapons, of what you carry and of the maps. The English name is the key, as everywhere (i18n.js); a name that is a
// model number (AK20, MP-40, RPG-7) stays as it is. Skins and characters keep their own names.
(() => {
  const NAMES = {
    // guns
    'Burst Rifle': '点射步枪', 'Lever Rifle': '杠杆步枪', 'Vector SMG': 'Vector 冲锋枪', 'Crossbow': '弩', 'Flamethrower': '喷火器', 'Grenade Launcher': '榴弹发射器', 'Railgun': '磁轨炮',
    'Minigun': '转管机枪', 'Freeze Gun': '冰冻枪', 'Bow': '爆炸弓', 'Swarm Rifle': '蜂群步枪', 'Mortar Rifle': '迫击步枪', 'Harpoon Gun': '鱼叉枪', 'Compressed Air Rifle': '气步枪', 'Twin Barrel AR': '双管步枪',
    'Cyroclasm': '冰爆枪', 'Storm Bloom': '雷暴霰弹枪', 'Chain Gun': '链式机枪', 'Javelin Launcher': '标枪导弹', 'M4 Commando': 'M4 突击步枪', 'M12 Machine Shotgun': 'M12 连发霰弹枪', 'Rad Pulse': '辐射脉冲枪',
    'Raptor': '猛禽冲锋枪', 'Bulldog': '斗牛犬步枪', 'Gravity Cannon': '重力炮', 'The Mosquito': '蚊子枪', 'Volt Arc': '电弧枪', 'The Corkscrew': '螺旋枪', 'Thorncaster': '荆棘枪', 'Riftmaker': '裂隙枪', 'Resonator': '共振枪',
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
    'Predator UAV': '捕食者无人机', 'Care Package': '空投补给', 'Tactical Nuke': '战术核弹',
    '1 weapon': '1 把武器',
  };
  const MAPS = {
    'RANDOM': '随机', 'FRESH GRID': '新网格', 'FORGE': '锻造厂', 'ALLEYS': '小巷', 'CITADEL': '城堡', 'RAIL YARD': '火车场', 'TRENCH NETWORK': '战壕', 'HIGHLAND RIDGE': '高地山脊', 'SCRAPYARD': '废车场', 'COLOSSEUM': '斗兽场',
    'DOWNTOWN': '市中心', 'WARFIELD': '战场', 'FORTRESS': '要塞', 'NEXUS': '枢纽', 'LEGION': '军团', 'DOCKYARD': '船坞', 'SUMMIT': '山顶', 'RUINS': '遗迹', 'WASTELAND': '荒地', 'GRIDLOCKED': '大堵车', 'FOUNDRY': '炼钢厂',
    'SKYDOCK': '空中码头', 'ALPHA': '阿尔法', 'BIG ALPHA': '大阿尔法', 'ASCEND': '登高', 'SIEGE': '围城', 'OCTAGON': '八角场', 'OCTAGON FORT': '八角要塞', 'VASTLANDS': '大荒原', 'AFTERMATH': '战后小镇', 'INFINITY': '无限',
    'CROSSSHIFT V2': '十字换位 2', 'CROSSSHIFT S2': '十字换位 S2', 'SUPER FLANK': '大包抄',
  };
  const shouted = Object.fromEntries(Object.entries(NAMES).map(([en, zh]) => [en.toUpperCase(), zh]));      // (banners shout)
  window.PVP_ZH_TEXTS = { ...shouted, ...NAMES, ...MAPS, ...window.PVP_ZH_TEXTS };
})();
