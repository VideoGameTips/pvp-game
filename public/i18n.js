// ════════════════════════════════════════════════════════════════════════════
// 🌐 EN / 中文 (#16)
// English is the game's own wording and doubles as the lookup key; ZH maps it to Chinese.
// A missing entry falls back to the English, so an untranslated line shows up in English —
// never as a broken key. Keys with {placeholders} match whole strings ("ROUND {n}" ↔ "ROUND 3").
// Weapons, skins, gear and maps have their Chinese names in i18n-names.js. Characters keep their own (the bots are called by them).
//
// How text gets translated, so game.js barely has to know about any of this:
//  • a MutationObserver translates text nodes and placeholder/title/aria-label attributes as
//    the game writes them (innerHTML panels, textContent updates), remembering each node's
//    English source so switching back restores it exactly;
//  • alert / confirm / prompt are wrapped to translate their message;
//  • I18N.t(s) for the few strings that never reach the DOM.
// Elements marked data-no-i18n (and inputs) are never touched — chat, names people typed.
// ════════════════════════════════════════════════════════════════════════════
(function () {
  'use strict';

  const ZH = {
    // did you know (game.js FUN_FACTS)
    'Aim before you shoot: every gun hits better that way.': '先瞄准再开枪，什么枪都会更准。', 'Out of bullets with somebody in front of you? Your pistol is quicker than a new magazine.': '面前有人又没子弹了？换手枪比换弹快。', 'A hit on the head does more damage.': '打中头，伤害更高。',
    'Hurt? Get behind a wall, take the medkit, then fight on.': '受伤了先躲到墙后面，用医疗包回血，再接着打。', 'The ones with a blue arrow are on your team. Stay near them.': '头上有蓝箭头的是队友，跟着他们走。', 'You can try most weapons in the Shooting Range. Nobody shoots back there.': '大部分武器都能在靶场试，那里没人打你。',
    'A Trial costs 1/20 of the price: one match with a weapon before you buy it.': '试用只要二十分之一的价钱：先用一局，再决定买不买。', 'You get donuts for every match, and more when you win.': '打完每一局都有甜甜圈，赢了更多。', 'The wheel in the shop is free once a day.': '商店里的转盘每天免费转一次。', 'Upgrades cost fragments. Chests have them.': '升级要用碎片，宝箱里有。',
    'Standing still makes you easy to hit. Keep moving, even while you reload.': '站着不动很容易被打中。一直动，换弹的时候也动。', 'A shotgun is best right in front of somebody. From far away it does very little.': '霰弹枪要贴近了打，离远了几乎没用。', 'Every key can be changed: Settings, then Controls.': '按键都能改：设置 → 按键设置。',
    'The Frying Pan does not stop bullets. Many have tried.': '平底锅挡不了子弹。很多人试过了。', 'Fists are free. They have always been free. They will always be free.': '拳头不要钱。一直不要钱，以后也不要钱。',
    'every one for themselves': '没有队友，见谁打谁', '{n} fighters': '{n} 个人', 'Loadout': '装备', 'Emote: Bow': '鞠躬', 'Emote: Wave': '挥手', 'Emote: Nod': '点头', 'Emote: Shake Head': '摇头', 'Emote: Salute': '敬礼', 'Emote: Point': '指一下', 'Emote: Shrug': '耸肩', 'Emote: Clap': '鼓掌', 'Emote: Sit': '坐下', 'Emote: Lie Down': '躺下', 'Emote: Cheer': '欢呼', 'Emote: Laugh': '大笑', 'Emote: Thumbs Up': '竖大拇指',
    'Emote: Take the L': '你输啦', 'Emote: Victory': '胜利', 'Emote: Shuffle': '曳步舞', 'Emote: Backflip': '后空翻', 'Emote: Dab': '甩头舞', 'Emote: Facepalm': '捂脸', 'Emote: Heart Hands': '比心', 'Emote: Jumping Jacks': '开合跳', 'Emote: Breakdance': '街舞', 'Emote: Katana Combo': '武士刀连招', 'Emote: Emo Mode': '伤心模式', 'Emote: Depression Storm': '大雨倾盆', 'Emote: Void Portal': '虚空传送门', 'Fight again': '再打一次', 'Click the ground to place fighters: some blue, some red. Then press Start battle.': '点地面放人：放几个蓝的，放几个红的，再点「开始战斗」。',
    'No connection. Trying again…': '断线了，正在重新连……', 'Something went wrong. If the game is stuck, load the page again.': '出了点小问题。要是卡住了，刷新一下页面。', 'The game did not load all the way. Load the page again.': '游戏没载入完整。刷新一下页面。', 'The game server is not running on this computer.': '这台电脑上的游戏服务器没开。',
    // the results
    // ranked, Blackout, Stealth, the battle simulator
    'RANKED': '排位赛', 'STEALTH COLLECTION': '潜行系列', 'Team': '队伍', 'Weapon': '武器', 'Player': '玩家',
    // kinds of weapon (shop, guide), what the guide lists
    'Experimental': '实验武器', 'Energy Rifle': '能量步枪', 'Area': '范围', 'Spin-Up LMG': '转轮机枪', 'Control': '控制', 'Cryo Burst': '冰冻点射', 'Arena AR': '竞技步枪', 'Boxing': '拳击', 'Flash': '闪光', 'Bouncer': '弹射', 'Swarm': '蜂群', 'Knockback': '击退', 'No Damage': '没有伤害', 'Movement': '移动', 'Pull': '拉过来', 'Deployable': '放在地上', 'Sentry': '炮台', 'Cryo Ray': '冰冻射线', 'Void': '黑洞', 'Piercer Burst': '穿透点射', 'Move': '走动', 'Free': '免费',
    'SNIPER TRACKING': '狙击手盯上你了', 'Red laser: break the sightline': '看到红线就躲开', 'MOLOTOV VOLLEY': '一排燃烧瓶', 'Bottles incoming: keep a route out of the fire': '燃烧瓶来了，留一条路别被火围住', 'BOSS': '头目',
    'FREE CAM (Tab: orbit view)': '自由视角（Tab：绕着看）', 'ORBIT VIEW (Tab: free cam)': '绕着看（Tab：自由视角）', 'Click the view to lock the camera · Esc to let go': '点一下画面就能转视角 · Esc 松开', '{n} collision boxes': '{n} 个碰撞块', '{n} collision boxes (a lot: the game may slow down)': '{n} 个碰撞块（太多了，游戏可能会变慢）',
    'STORM PIER': '风暴码头', 'LASER VAULT': '激光金库', 'Jump the red beams. Duck the cyan ones.': '红光跳过去，青光蹲下去。', 'LAVA RISING': '岩浆上涨', 'Get off the floor — stand on the rock!': '别待在地上，站到石头上！', 'Rotate formation / {n} degrees': '转动队形 / {n}°', 'Your password is weak. {why} Change it now?': '你的密码太简单了。{why}现在改吗？', 'It is an easy one to guess.': '别人很容易猜到。',
    'Contract complete: {name} wrap unlocked': '任务完成：得到涂装 {name}', 'Get ready: {n} s on the dummy': '准备：打假人 {n} 秒', 'DPS TEST': '每秒伤害测试', 'Skin unlocked: {name}': '新皮肤：{name}', 'Could not start the test: {why}': '没能开始试玩：{why}', 'Leave this match and test {name} in the shooting range?': '离开这一局，去靶场试 {name} 吗？', '{n} finishes equipped.': '装上了 {n} 件。',
    'PING': '延迟', 'PACKET LOSS': '丢包', 'JITTER': '波动', 'YOUR DEVICE:': '你的设备：', 'NETWORK:': '网络：', 'ADMIN ACCESS GRANTED · {name}': '管理员已登录 · {name}', 'ADMIN · {name}': '管理员 · {name}', 'I love donuts': '我爱甜甜圈',
    // said during a match and in the smaller modes
    'Combos are archived': '连招现在收起来了', 'for now: every melee has its regular ability': '每把近战用的都是平常的技能', 'Finish the move first': '先把这一招打完', 'then switch combo / default mode': '再换模式', 'COMBO MODE': '连招模式',
    'DEFAULT MODE': '普通模式', 'E is each melee\'s regular ability': '按 E 是每把近战平常的技能', 'RESPAWN': '重新来', 'OBBY COMPLETE': '跑酷完成', 'Looping back to Stage 1': '回到第 1 关',
    'NEXT OBBY': '下一段', 'TRAIL': '尾迹', 'EXTREME DEMON': '超级难', 'Good luck.': '祝你好运。', 'Triple / activated. Patterns are now illegal.': '三连尖刺来了，会越来越怪。',
    'Hold Space / mouse / touch to rise. Release to dive.': '按住空格、鼠标或屏幕往上飞，松开往下。', 'CRASH': '撞上了', 'survive somehow': '想办法活下来', 'spikes getting tighter': '尖刺越来越密', 'DEMON MODE': '困难模式',
    'The wave is now mean on purpose.': '现在是故意为难你了。', 'Pattern fight.': '看清它的招数。', 'SWALLOWED': '被吞掉了', 'Shoot it to light the fuse': '打它一枪，点着引线', 'Purchase failed.': '没有买成。',
    'SHIELD BROKEN': '盾碎了', 'Your riot shield is spent': '你的防暴盾用完了', 'Sent. Thank you: an admin will read it.': '发出去了，谢谢！管理员会看的。', 'Close emotes': '关闭动作', 'METEOR HAMMER': '流星锤',
    'NO MISSILE IN THE AIR': '天上没有导弹', 'Launch a missile first': '先打一枚导弹', 'TARGET LOCKED': '锁定了', 'SEEKING': '正在找目标', 'CLIMBING': '正在爬升',
    'SIGNAL LOST': '信号断了', 'R winches the line all the way in: walls pull you right up to the bolt (jump lets go), enemies get dragged to you · Right-click recalls all bolts': '按 R 收线：钩住墙就把你拉过去（按跳跃松开），钩住人就把人拉过来 · 右键收回所有的箭', 'Three cores per life · no cooldown': '每条命三颗 · 没有冷却', '[HOLD E]': '[按住 E]', '[AIM / E]': '[瞄准 / E]',
    'MEDKIT CANCELLED': '医疗包取消了', 'MEDKIT': '医疗包', 'MEDKIT COMPLETE': '血回好了', 'GRAPPLE': '抓钩', 'No hook point': '没有能钩的地方',
    'Hooked target': '钩住一个人', 'AIR BLASTER': '气浪枪', 'Too far or not lined up': '太远了，或者没对准', 'WHOOSH': '呼——', 'PEARL LOST': '珍珠没了',
    'It fell into the void': '掉进虚空里了', 'HOLLOW PURPLE': '虚式·茈', 'HACKED': '被黑了', 'THE ACE OF SPADES': '黑桃 A', 'WEBBED': '被网住了',
    'GLITCHED OUT': '出错消失', 'GILDED': '变成金的', 'ERASED': '被擦掉了', 'SHATTERED': '碎了', 'FED TO THE GARDEN': '喂给花园了',
    'FOLDED': '被折起来了', 'REALITY NOT FOUND': '找不到现实', 'MINI TURRET': '小炮台', 'NO BAIT LEFT': '诱饵用完了', 'You get them back when you respawn': '复活以后就又有了',
    'BAIT SET': '诱饵放好了', 'fake gunfire': '假枪声', 'fake footsteps': '假脚步声', 'SHIELD HP': '盾的血', 'HEALING': '回血中',
    'You are out': '你出局了', '{n} still in it': '还剩 {n} 人', 'Watching {name}': '正在看 {name}',
    'RECHARGING': '充能中', 'REUSABLE': '能再用', 'Waiting for next round': '等下一回合', 'You\'re out of lives — spectating': '命用完了，先看别人打', 'The Warden wins...': '典狱长赢了……',
    'YOU FELL': '你掉下去了', 'Off the edge of the map': '掉出了地图', 'RING OUT': '出界', 'You left the arena': '你离开了场地', 'Your grenade exploded in your hand': '手雷在你手里炸了',
    'INTERACT': '互动', 'You are an ice block: heavy hits shatter you': '你冻成了冰块，重重一下就会碎', 'Hit it hard: +50% damage': '用力打：伤害 +50%', 'BLAST SURF': '踩着爆炸滑行', 'no gun yet': '还没有枪',
    'ROUND WON': '这回合赢了', 'ROUND LOST': '这回合输了', 'NEW ITEMS': '换新装备', 'CLEAR!': '清完了！', 'YOU ARE ZOMBIE': '你是丧尸',
    'YOU ARE HUMAN': '你是人类', 'THE RAID': '进攻', 'ROOF': '楼顶', 'CALLING IT IN': '正在呼叫', 'TAKE THE RADIO': '拿起电台',
    'ZOMBIE SURVIVAL': '丧尸求生', 'DEFLECT': '弹开子弹', 'Shots bounce back: wait it out': '子弹会弹回来，先等一等', 'OVERRUN': '守不住了', 'Hold the farmhouse · your team is with you': '守住农庄 · 队友和你在一起',
    'A squad, a raid, and something wrong with the place': '一支小队，一次行动，这地方不对劲', 'CLIMB': '往上爬', 'SURVIVE': '活下来', 'Twenty-four floors to the roof · a ladder on each · fists only, the dead drop the rest (F takes a weapon)': '到楼顶有 24 层 · 每层有一架梯子 · 一开始只有拳头，武器从丧尸身上掉（按 F 拿）', 'Fists only. The dead drop the rest.': '一开始只有拳头，武器从丧尸身上掉。',
    'Keep going down': '继续往下', 'Find the ladder up': '找到上楼的梯子', 'THE HATCH IS SHUT': '舱门关着', 'Clear the floor first': '先把这一层清完', 'LOBBY CLEAR': '大厅清完了',
    'THE HORDE': '尸潮', 'THE LAST ONES': '最后几个', 'They are coming for you': '它们冲你来了', 'THE RADIO': '电台', 'The last one dropped a radio · take it (F)': '最后一个掉了一部电台 · 按 F 拿',
    'Everything you carry is full again': '身上的弹药全满了', 'Nothing to reload': '不用换弹', 'WEAPON': '武器', 'SHOTS': '开枪', 'HITS': '打中',
    'Checking the squad hall.': '我去小队大厅看看。', 'The Admin knows something.': '管理员一定知道点什么。', 'One more match, probably.': '再打一局吧，大概。', 'Saving up for a new skin.': '在攒钱买新皮肤。', 'ADMIN ONLY': '只有管理员能用',
    'Semicolon commands need admin access': '分号命令要管理员才能用', 'SLOW (lower the settings)': '慢（把画质调低）', 'POOR (not your settings)': '差（不是画质的问题）', 'ARCHIVED': '已经收起来了', 'That mode has been retired · here is FFA instead': '这个玩法收起来了 · 先玩混战吧',
    'MAP LOADED': '地图载入了', 'Empty build map': '空地图', 'MAP SAVED': '地图保存了', 'TESTING MAP': '试玩地图', 'MAP DATA COPIED': '地图数据复制好了',
    'MAP IMPORTED': '地图放进来了', 'IMPORT FAILED': '没有放进来', 'JSON did not parse': '数据的格式不对', 'OCTO MODE': '八爪鱼模式', 'Weapon model': '武器模型',
    'Guest profiles live on this device only. Make an account with a nickname and password first, or the donuts go nowhere.': '游客的东西只在这台设备上。先注册一个账号，不然甜甜圈没有地方放。', 'You already own every item and skin in this bundle!': '这一套里的东西你都有了！', 'FIXED KIT': '固定装备', 'M4 Tower locks M4A1 + grenades': 'M4 大楼里大家都用 M4A1 和手雷', 'Not enough donuts.': '甜甜圈不够。',
    'Leave this match to test your settings in the practice range? It won\'t count.': '离开这一局，去靶场试试设置吗？这一局不算。', 'MODE': '玩法', 'ACCURACY': '命中率', 'MATCHES': '局数', 'Name of the weapon': '武器的名字',
    'What it does, how it fires, when you would pick it…': '它能做什么，怎么开火，什么时候选它……', 'Sign in first.': '先登录。', 'SQUAD KING OF THE HILL': '小队占山', '{n} RR to the next division': '再得 {n} 分升一级',
    // admin-windows.js
    '[F2] panel · V chat: ;help': '按 F2 打开这里 · 按 V 打字 ;help 看全部命令', 'TOGGLE CHEATS': '开关', 'Fly mode': '飞', 'God mode': '不会受伤', 'Kill aura (8m)': '靠近就倒（8 米）', 'Aimbot': '自动瞄准', 'Freeze all bots': '机器人都不动', 'Octo mode (all guns)': '八爪鱼（所有枪）', 'HOW STRONG (drag)': '多厉害（拖动）', 'Fly up / down speed': '上下飞多快', 'Fly forward speed': '往前飞多快', 'Aimbot ring size': '瞄准圈多大', '{n}% of the screen': '屏幕的 {n}%', '{n} m/s': '每秒 {n} 米',
    'INSTANT ACTIONS': '马上做', 'INSTANT WIN ROUND': '这局直接赢', 'Wrap & idea queue': '玩家发来的涂装和点子', 'MAP LOADER / BUILDER': '造地图', 'ADMIN MAP BUILDER': '造地图', 'EMPTY MAP': '空地图', 'LOAD': '载入', 'BLOCK / WALL': '方块、墙', 'SPHERE / BOULDER': '球、大石头', 'CYLINDER / PILLAR': '圆柱', 'PLACE IN FRONT': '放在前面', 'SAVE MAP': '保存地图', 'PLAY / TEST': '试玩', 'NEW EMPTY': '新的空地图', 'DUPLICATE': '再复制一张',
    'You are the first one here. Bots fill every match.': '你是第一个到的。每局都有机器人陪你打。', 'DRAG A BUTTON TO MOVE IT': '拖动按键，放到顺手的地方', 'Wide': '宽', 'High': '高', 'Deep': '厚', 'Turned': '转多少度', 'Solid (0.1 to 1)': '透不透（0.1 到 1）', 'Color': '颜色', 'You can walk into it': '会挡住人', '{n} pieces so far. P puts one down, O takes the last one away.': '已经放了 {n} 块。按 P 放一块，按 O 拿走上一块。', 'NUKE EVERYBODY': '全部打倒', 'mode default': '按模式的来',
    'YOU HAVE THIS ONE': '这个你已经有了',
    'MATCH OVER': '比赛结束', 'LONG RANGE': '远距离', 'No scope': '没开镜', '360-degree shot': '转一圈开枪', 'Airborne kill': '空中击杀', 'Sliding kill': '滑铲击杀', 'Crouched kill': '蹲着击杀', 'High-ground kill': '高处击杀', 'Weapon-switch combo': '换枪连击', 'Respawning...': '马上复活…', 'Respawning in {n}s...': '{n} 秒后复活…', 'Your team is down...': '队友都倒下了…', 'eliminated yourself with': '把自己打倒了', 'eliminated themself with': '把自己打倒了', 'fell off': '掉下去了', 'TIME UP': '时间到', 'ONE AGAINST ONE?': '单挑一局？', '+{n} donuts': '+{n} 个甜甜圈', '+1 common case': '+1 个普通宝箱', '+1 rare case': '+1 个稀有宝箱', '{n} wins in a row': '连赢 {n} 局', '{n} kills this match': '本局击杀 {n}',
    // quick chat, emotes, the shooting range's window, the replay of a kill
    'QUICK CHAT': '快捷聊天', 'More lines': '更多', 'EMOTES': '动作', 'Say something. Enter sends it.': '说点什么，按回车发出', 'Say something': '说点什么', 'CONTRACT COMPLETE': '任务完成', 'WRAP APPROVED': '涂装通过了', 'WRAP NOT APPROVED': '涂装没通过', 'NEW IN THE QUEUE': '有新的要看',
    'RANGE CONTROLS': '靶场设置', 'Test in {n} s': '{n} 秒后开始', '{n} s · {damage} damage · {dps} a second': '还剩 {n} 秒 · {damage} 伤害 · 每秒 {dps}', 'NEW BEST': '新纪录', 'damage per second': '每秒伤害', '{damage} damage · {hits} hits · {heads} headshots': '{damage} 伤害 · 打中 {hits} 次 · 爆头 {heads} 次', '300 HP in {n} s': '{n} 秒打完 300 血',
    'TARGETS': '靶子', 'STILL': '不动', 'MIXED': '有动有静', 'ALL MOVING': '全都动', 'TARGET SPEED': '靶子速度', 'INSTANT WEAPON SWITCHING': '换枪不用等', 'AMMO': '弹药', '10 SECONDS': '10 秒', '30 SECONDS': '30 秒', 'Shoot the blue-grey dummy. It cannot die.': '打那个蓝灰色的假人，它打不倒。', 'Finds the mouse speed that suits you.': '帮你找到最顺手的鼠标速度。',
    'ACCURACY TRACKER': '打得准不准', '{shots} shots · {hits} hits · {acc} · {heads} headshots · {damage} damage': '开枪 {shots} 次 · 打中 {hits} 次 · 命中率 {acc} · 爆头率 {heads} · {damage} 伤害', 'START COUNTING AGAIN': '重新算', 'Shoot something: every shot, hit, headshot and point of damage is counted here.': '开几枪试试：打了几发、中了几发、爆头几次，都记在这里。', 'BEST DPS': '最高每秒伤害', 'TEST': '时间', 'DPS': '每秒伤害',
    'SAVE CLIP': '存成视频', 'RECORDING': '正在录',
    // pixelizer.js
    'PAINT YOUR OWN': '自己画', 'WEAPON WRAP': '武器涂装', 'PENCIL': '画笔', 'FILL': '填满', 'PICK A COLOR': '吸颜色', 'MIRROR': '左右一样', 'UNDO': '退一步', 'CLEAR': '涂满', 'Any other color': '别的颜色', 'Which part': '画哪里', 'One picture covers every part of every weapon.': '一张图会贴满整把武器，每把都一样。', 'Hands': '手', 'Boots': '鞋',
    'It moves': '会动吗', 'Not at all': '不动', 'To the left': '往左', 'To the right': '往右', 'Up': '往上', 'Down': '往下', 'Across': '斜着', 'Name': '名字', 'WEAR IT': '穿上', 'SEND IT TO THE ADMIN': '发给管理员看', 'DELETE': '删掉', 'YOUR PAINTINGS': '你画过的', 'None yet. They are kept in this browser.': '还没有。画好的会存在这个浏览器里。', 'START A NEW ONE FROM': '从哪一款开始画', 'NEW': '新的',
    'Take it to another browser': '搬到别的浏览器', 'COPY OUT': '复制出去', 'PASTE IN': '贴进来', 'A new one. Paint away.': '新的一张，开始画吧。', 'Copied. Paste it into the other browser and press PASTE IN.': '复制好了。到另一个浏览器里贴上，再点「贴进来」。', 'Here it is. SAVE to keep it.': '来了。点保存就会留下。', 'That is not a painting.': '这不是一张画。', 'Could not save it in this browser.': '这个浏览器存不了。',
    'Saved: {name}': '存好了：{name}', 'You are wearing {name}. The others in your match see it too.': '你穿上了 {name}，一起玩的人也看得到。', '{name} is on your weapons.': '{name} 已经在你的武器上了。', 'Sending {name} to the admin.': '正在把 {name} 发给管理员。', 'That one is not saved.': '这张还没存过。', 'Deleted.': '删掉了。', 'Approved': '通过了', 'Not this time': '这次没通过', 'Waiting': '等着看',
    'Published: everyone can see it now.': '发布了，大家都看得到。', 'Sent. An admin has to approve it before you can use it.': '发出去了。管理员同意以后你就能用。', 'Could not send that.': '没发出去。',
    'Head · front': '头·前', 'Head · back': '头·后', 'Head · side': '头·侧', 'Head · top': '头·顶', 'Torso · front': '身体·前', 'Torso · back': '身体·后', 'Torso · side': '身体·侧', 'Arm · upper': '上臂', 'Arm · forearm': '前臂', 'Leg · thigh': '大腿', 'Leg · shin': '小腿',
    'WRAPS AND IDEAS FROM PLAYERS': '玩家发来的涂装和点子', 'WRAPS': '涂装', 'WEAPON IDEAS': '武器点子', 'Nothing is waiting.': '没有要看的。', 'APPROVE': '同意', 'REFUSE': '不同意', 'I HAVE READ IT': '看过了',
    // chat.js
    'CHAT WITH THE FIGHTERS': '和角色聊天', 'EVERYBODY AT ONCE': '大家一起聊', 'Pick somebody to talk to. There you can also put them on your team, or against you.': '选一个人聊天。在里面还能让 TA 当你的队友，或者对手。', 'On your team': '你的队友', 'Against you': '你的对手', 'ON MY TEAM': '当队友', 'AGAINST ME': '当对手', 'Write something and see what they make of it. With @ and a name, only that one answers.': '写点什么，看看他们怎么说。写 @ 加名字，就只有那个人回答。',
    // loadout-hub.js
    'Saved Kits': '存好的装备', 'Kit name': '起个名字', 'Save Current Kit': '存下现在这套', 'Recommended Kits': '推荐搭配', 'Weapon Rankings': '哪把最强', 'PRIMARY WEAPONS': '主武器', 'SECONDARIES': '副武器', 'MELEES': '近战', 'UTILITIES': '道具', 'No saved kits yet.': '还没有存过。', 'Delete kit': '删掉',
    'Next: Secondary': '下一步：副武器', 'Enter a kit name.': '先起个名字。', 'That kit name is already in use.': '这个名字用过了。', 'Delete a saved kit to make room.': '满了，先删掉一套。', 'Could not save this kit on this device.': '在这台设备上存不了。', 'Could not delete this kit.': '删不掉。', 'Choose a valid item for each slot first.': '先把四样都选好。', 'Kits can only be equipped before a match.': '开打前才能换整套。',
    'The Lockdown': '守得住', 'Caffeine Crash': '跑得飞快', 'Headhunter': '一枪爆头', 'For The Realm': '骑士', 'No Brakes': '刹不住', 'Permafrost': '冻住他们', 'Steady Hand': '手很稳', 'Recipe for Disaster': '厨房大乱', 'Clown Convention': '小丑聚会', 'Bread & Butter': '百搭', 'Boots on Ground': '步兵',
    'NOT YOURS YET. TAP ONE TO LOOK AT IT.': '还不是你的。点一个看看。', 'LEAVE MATCH': '离开比赛', 'Unavailable: {list}': '用不了：{list}', 'Deleted {name}.': '删掉了：{name}', 'Saved {name}.': '存好了：{name}', 'Free starter': '一开始就有', 'Restricted unlock': '特别解锁',
    // shop.js
    'BACK': '返回', 'PACKS': '套装', 'CHESTS': '宝箱', 'WHEEL': '转盘', 'UPGRADES': '升级', 'ABILITIES': '技能', 'UTILITY': '道具', 'GET DONUTS': '买甜甜圈', 'OWNED': '已有', 'BUY': '买', 'TRY IT FOR ONE MATCH': '试一局', 'WITH FRAGMENTS': '用碎片换',
    'Magazine': '弹匣', 'Damage': '伤害', 'Fire': '开火', 'keeps firing': '按住连发', 'one shot a click': '点一下打一发', 'Reach': '够到', 'Heals': '回血', 'Comes back after': '多久回来', 'Uses': '能用几次', 'Reload time': '换弹时间', '{n} m': '{n} 米', '{n} s': '{n} 秒',
    'This one is yours. Choose it on the loadout screen.': '这个已经是你的了，去「选择装备」里换上。', 'This one is not for sale.': '这个不卖。', 'You need {n} more donuts. Every match gives you some.': '还差 {n} 个甜甜圈，每打一局都会给。',
    '{n} donuts less than one by one': '比一件一件买省 {n} 个甜甜圈', 'ALL OF IT IS YOURS': '整套都是你的了',
    'A weapon can own several abilities and carries one of them. In a match, press the ability key to use it.': '一把武器可以有好几个技能，每次带一个。打的时候按技能键使用。', 'IN USE': '正在用', 'USE THIS ONE': '换成这个',
    'Fragments make a weapon you own stronger, a step at a time. Fragments come from chests and from the wheel.': '用碎片让你有的武器一步一步变强。碎片从宝箱和转盘里来。',
    'There are fragments and donuts in a chest. After a match you sometimes get one for free.': '宝箱里有碎片和甜甜圈。打完一局，有时会白送你一个。', 'COMMON CHEST': '普通宝箱', 'RARE CHEST': '稀有宝箱', '750 to 1,875 fragments, up to 2,250 donuts.': '750 到 1,875 个碎片，最多 2,250 个甜甜圈。', '2,625 to 6,000 fragments, 2,250 to 7,500 donuts, and in 5 of 100 a weapon.': '2,625 到 6,000 个碎片，2,250 到 7,500 个甜甜圈；100 个里有 5 个还送一把武器。', 'You have {n}': '你有 {n} 个', 'OPEN ONE': '打开一个',
    'ADMIN PASS': '管理员通行证', 'Every weapon is yours for 10 minutes, the admin ones too.': '10 分钟里所有武器随便用，管理员的也行。', 'Active: {n} min left': '正在生效：还剩 {n} 分钟',
    'One spin a day is free.': '每天免费转一次。', '60 to 180 donuts': '60 到 180 个甜甜圈', '12 to 30 fragments': '12 到 30 个碎片', '40 to 80 fragments': '40 到 80 个碎片', '200 donuts or 100 fragments': '200 个甜甜圈，或 100 个碎片', '400 donuts and 150 fragments, or a weapon': '400 个甜甜圈加 150 个碎片，或一把武器', 'SPIN FOR FREE': '免费转一次', 'SPIN': '转一次', 'Spinning…': '转啊转……', 'You won {what}!': '你得到了{what}！', '{n} donuts': '{n} 个甜甜圈', '{n} fragments': '{n} 个碎片',
    'Donuts for real money. They buy looks and unlock weapons; nothing here makes you harder to kill.': '用真钱买甜甜圈。能换外观、解锁武器，但不会让你更难被打倒。', 'You pay at Stripe; this game never sees your card. Paid, and nothing came?': '在 Stripe 付款，这个游戏看不到你的卡。付了钱没收到？', 'Buy {n} donuts for {p}?': '花 {p} 买 {n} 个甜甜圈吗？', 'Ask whoever owns the card first — this is real money, and it is spent the moment you pay.': '先问过卡的主人：这是真钱，一付就花掉了。', 'You will be sent to Stripe to pay. Donuts land in your account a few seconds later.': '接下来会去 Stripe 付款，几秒后甜甜圈就到账。', 'Thank you! {n} donuts added.': '谢谢！加了 {n} 个甜甜圈。', 'Payment received, but the donuts have not shown up yet. They will — check your balance in a minute.': '付款收到了，甜甜圈还没到。会到的，过一分钟再看看。',
    'You need {n} fragments and have {m}.': '要 {n} 个碎片，你有 {m} 个。', 'You need {n} donuts and have {m}.': '要 {n} 个甜甜圈，你有 {m} 个。', 'Buy {w} for {n} donuts?': '花 {n} 个甜甜圈买 {w} 吗？', 'Try {w} for one match, for {n} donuts?': '花 {n} 个甜甜圈试用 {w} 一局吗？', 'Unlock {w} for {n} fragments?': '用 {n} 个碎片换 {w} 吗？', 'New for you: {list}': '你会得到：{list}', 'Yours now: {list}': '现在是你的了：{list}', 'Buy the Admin Pass for {n} donuts? Every weapon is yours for 10 minutes.': '花 {n} 个甜甜圈买管理员通行证吗？10 分钟里所有武器随便用。', 'Buy a rare chest for {n} donuts?': '花 {n} 个甜甜圈买一个稀有宝箱吗？', 'Buy a common chest for {n} donuts?': '花 {n} 个甜甜圈买一个普通宝箱吗？', 'In the chest: {list}': '宝箱里有：{list}',
    // skins-windows.js, lobby-windows.js
    'YOUR LOOK': '我的样子', 'FIGURE': '角色', 'BY WEAPON': '按武器', 'FOR ALL WEAPONS': '全部武器', 'CASES': '皮肤箱', 'ONE WRAP FOR EVERYTHING': '一个涂装，全部武器都用', 'Every gun, melee weapon and utility wears it. To give one weapon its own, pick that weapon.': '所有枪、近战和道具都会换上。想给某一把单独换，就去选那把武器。',
    'Search a weapon or a skin': '找武器或皮肤', 'No weapon or skin matches that.': '没有找到。', 'wraps': '涂装', '{n} skins': '{n} 个皮肤', '{n} skin': '{n} 个皮肤', 'SEND A WEAPON IDEA': '提一个武器点子', 'BLACKOUT COLLECTION': '暗夜系列', 'Waiting for an admin to say yes': '等管理员同意', 'Locked.': '还没有解锁。',
    'A pattern for this weapon only.': '只给这把武器用的花纹。', "A pattern for this weapon only. This gun's skin has its own paint, so the wrap will not show until you pick STOCK above.": '只给这把武器用的花纹。现在的皮肤自带颜色，要先在上面选「默认」，涂装才看得见。', 'From Gen 1 cases. A different look, the same weapon.': '从第一代皮肤箱里开出来。只换样子，武器不变。', 'A different thing in your hand. It does exactly the same.': '手里换成别的东西，用起来完全一样。', 'From Wrap Boxes in your backpack.': '从背包里的涂装箱开出来。',
    'Buy cases anywhere, open them in The Nexus. Each one holds one skin you do not have yet.': '在哪里都能买，要回大厅才能打开。每个箱子里有一个你还没有的皮肤。', 'The first skins.': '最早的一批皮肤。', 'A clockwork dragon with a breath of fire, a breaching rifle, a poppy for Remembrance Day.': '会喷火的发条龙、破门步枪、纪念日的虞美人。', 'Every skin that plays an animation when you draw it: crystals assembling into an AK, a balisong flipping open, a knife falling out of a black hole.': '拔出来时有动画的皮肤：水晶拼成 AK、蝴蝶刀翻开、刀从黑洞里掉出来。',
    '{n}/{m} · Press a kill to watch it. A star keeps it when the list is full, a pin puts it on top.': '{n}/{m} · 点一条就能重看。加星的不会被自动删掉，图钉让它排在最前面。', 'Slide kill': '滑铲击杀', 'Blade kill': '近战击杀', 'Explosive kill': '爆炸击杀', 'Favorite': '收藏', 'Pin': '置顶',
    'PICK THE MAP': '选地图', 'You and {n} others vote': '你和另外 {n} 个人一起投票', 'Same pick: that map. Different picks: a coin flip decides.': '选得一样就去那张；不一样就抛硬币。', 'The map with the most votes plays; a tie is a coin flip.': '票最多的地图开打；一样多就抛硬币。', 'Pick a map · {n}s': '选一张地图 · 还有 {n} 秒', 'The bot is looking at the maps…': '机器人在看地图……', 'Locked in · waiting for the others…': '选好了，等其他人……', 'The bot picked {map}: it {why}': '机器人选了{map}：它{why}', 'Both locked in…': '都选好了……',
    'Coin flip: {map}': '抛硬币：{map}', 'Most votes: {map}': '票最多：{map}', 'Your pick: {map}': '你选的：{map}', 'Nobody picked: {map}': '没人选：{map}', 'likes to fight close, in the tangle': '喜欢在复杂的地方近身打', 'wants long sightlines': '想要看得远', 'wants the high ground': '想要站在高处', 'likes tall walls to break up the lines': '喜欢有高墙挡着', 'lots of high ground': '高处很多', 'ramps and decks': '有斜坡和平台', 'mostly ground level': '大多是平地', 'long lanes': '路又长又直', 'open lanes': '路比较开阔', 'broken lanes': '路弯弯绕绕',
    'OPPONENTS': '对手', 'OPPONENTS ({a}/{b})': '对手 ({a}/{b})', 'YOU': '你', 'BOT': '机器人', 'LEAVE': '离开', 'It starts when everybody is ready. Bots fill the empty places.': '大家都准备好就开始，空位由机器人补上。', 'It starts when everybody is ready.': '大家都准备好就开始。', 'Then everybody votes on the map.': '然后一起投票选地图。',
    // settings-windows.js
    'HOLD': '按住', 'TOGGLE': '按一下', 'SENSITIVITY': '灵敏度', 'RUN AGAIN': '再来一次', 'CLEAR RUNS': '清空记录', 'DRILL': '练习', 'RUNS': '次数', 'AVG HIT TIME': '平均用时', 'YOUR RUNS BY SENSITIVITY': '各个灵敏度的成绩', 'Runs cleared.': '记录清空了。',
    'The best one is in color. Change the sensitivity above and run again to compare.': '最好的一条有颜色。在上面换个灵敏度，再来一次，就能比较。', '{n}% ON TARGET': '{n}% 的时间对准了', '{n}% ACCURACY': '命中率 {n}%', 'Average error {n}°': '平均偏差 {n}°', '{hits} hits of {shots} shots · {secs} s': '{shots} 枪打中 {hits} 枪 · {secs} 秒', '{secs} s · {n}% on target': '{secs} 秒 · 对准 {n}%', '{hits} / 30 · {n}% accuracy': '{hits} / 30 · 命中率 {n}%', '{hits} hits · {shots} shots': '打中 {hits} · 开枪 {shots}', 'HOLD: aim for as long as you press. TOGGLE: press once to aim, once more to stop.': '「按住」：按着才瞄准。「按一下」：按一次开始瞄准，再按一次停。', 'VOLUME': '声音', 'PICTURE': '画面', 'MORE SETTINGS': '更多设置', 'SUSHI GAMES, RANKINGS, ACCOUNT': '寿司游戏、排行榜、账号',
    'READY-MADE': '现成的', 'SHAPE': '形状', 'COLOR': '颜色', 'TEST SETTINGS · PRACTICE RANGE': '去靶场试试', 'AIM LAB': '瞄准练习', 'RESTORE PREVIOUS': '回到刚来时', 'ADMIN · combos are archived for everyone else': '管理员专用', 'Back': '返回',
    // the first screen, the ways to play, the ready kits, the first matches (game-sets.js, easy-start.js)
    'Modes': '换玩法', 'Weapons': '换武器', 'Shop': '商店', 'Nickname (or leave it empty)': '昵称（不填也行）',
    'LOBBY': '大厅', 'Back to The Nexus (Esc)': '回大厅（Esc）', 'Level {n}': '{n} 级', 'ADMIN': '管理员', 'ADMIN PANEL': '管理面板', 'Admin Pass: {n} min': '管理员通行证：还剩 {n} 分钟',
    'SHOOT FX': '射击特效', 'KILL LOG': '击杀记录', 'WIKI': '说明书', 'DOWNLOAD ZIP': '下载单机版', 'ENTER UNLOCK CODE': '输入兑换码', 'CHANGE PASSWORD': '改密码', 'LOG OUT': '退出登录',
    'You and 3 teammates against 3 bots': '你和 3 个队友，打 3 个机器人', '{mode} against bots': '{mode}，和机器人打', 'OR CHOOSE ANOTHER WAY TO PLAY': '或者换一种玩法',
    'BOTS': '机器人', 'HOW GOOD ARE THE BOTS?': '机器人要多厉害？', 'NIGHTMARE': '噩梦',
    'They aim badly and wait before they shoot': '瞄不准，开枪也慢', 'A fair fight': '打起来差不多', 'They use abilities and go for the same enemy': '会用技能，会一起打同一个人', 'Fast, and they come while you reload': '反应快，趁你换弹冲过来', 'They read how you move. For the very best': '能看穿你怎么走。留给最厉害的人',
    'BATTLE': '对战', 'BIG MAPS': '大地图', 'ZOMBIES': '丧尸', 'PARTY': '派对', 'PRACTICE': '练习',
    'You against one': '你对一个人', '1 teammate, 2 enemies': '1 个队友，2 个对手', '2 teammates, 3 enemies': '2 个队友，3 个对手', '4 teammates, 5 enemies': '4 个队友，5 个对手', 'The big team fight': '人最多的团队战',
    'Everyone for themselves': '没有队友，见谁打谁', 'Everyone for themselves, and crowded': '没有队友，到处都是人', 'Same rifle for all, first to 99': '大家用一样的枪，先到 99', 'Three floors, first to 99': '三层楼，先到 99', 'Four floors, first to 99': '四层楼，先到 99',
    'M4 TOWER': 'M4 大楼', 'BIG TOWER': '大高楼', 'SUPER TOWER': '超级高楼',
    'KING OF THE HILL': '山丘之王', '100 players, 3 lives, tanks and planes': '100 人，3 条命，坦克飞机随便开', 'VOLCANO ISLAND': '火山岛', 'The lava rises. 100 players': '岩浆一直涨，100 人', 'ISLAND WAR': '群岛大战', 'Planes and bases. 100 players': '开飞机，抢基地，100 人',
    'HILL COUNTRY': '丘陵', 'Rolling hills, tanks and jeeps': '一片小山坡，开坦克和吉普', 'SQUAD HILL · 3s': '小队占山 · 三人队', 'SQUAD HILL · 4s': '小队占山 · 四人队', 'Squads of 3. Back in while a mate lives': '三人一队，有队友活着就能回来', 'Squads of 4. Back in while a mate lives': '四人一队，有队友活着就能回来',
    'FRONTLINES': '前线', 'Push the enemy back, line by line': '一条线一条线往前推', 'BASE RAID': '攻打基地', 'Storm a guarded base with your team': '和队友冲进有人守的基地', 'Hold the hill for 3 waves': '守住山头，挡 3 波',
    'ZOMBIE TOWER': '丧尸塔', 'Climb 24 floors, starting with your fists': '从拳头开始，爬 24 层楼', 'Hold the farmhouse with 3 teammates': '和 3 个队友守住农庄', 'One bite and you are one of them': '被咬一口，你也变丧尸',
    'BOSS FIGHT': '打大头目', 'BOSS: THE CORE': '大头目：核心', 'BOSS: THE ARSENAL': '大头目：军火库', 'You against a giant robot': '你打一个巨大的机器人', 'THE CORE': '核心', 'Rings, shockwaves and beams': '光圈、冲击波和光束', 'THE ARSENAL': '军火库', 'A boss with every weapon there is': '什么武器都会用的头目',
    'UNDERWORLD': '地下世界', 'A story in 16 missions': '16 关的故事', 'Find the way out, level by level': '一层一层找出口',
    'Every kill gives you the next gun': '打倒一个，换一把枪', 'PIE FIGHT': '奶油派大战', 'Nothing but cream pies': '只能扔奶油派', 'WEAPON ROULETTE': '武器轮盘', 'A new random gun every 20 s': '每 20 秒换一把随机的枪', 'ROCKET RUMBLE': '火箭大乱斗', 'Rockets only. Fly on your own blast': '只有火箭，还能把自己炸上天',
    'DICE DUEL': '骰子对决', 'Roll a die for your weapon': '掷骰子决定用什么武器', 'One giant against ten hunters': '一个巨人打十个猎人', 'ONE IN THE CHAMBER': '一发入魂', 'One bullet. One hit. Make it count': '一颗子弹，打中就倒', 'Everyone has the same sniper rifle': '大家都用同一把狙击枪', 'SPEEDRUN': '速通', '20 bots, as fast as you can': '最快打倒 20 个机器人',
    'OBBY': '跑酷', 'Jump the course. It never ends': '一直往前跳，没有终点', 'WAVE DASH': '波浪冲刺', 'Fly between the spikes': '在尖刺中间飞过去',
    'SHOOTING RANGE': '靶场', 'Try any gun. Nobody shoots back': '什么枪都能试，没人打你', 'AIM TRAINER': '瞄准练习', 'Hit the moving targets': '打会动的靶子', 'BATTLE SIMULATOR': '战斗模拟器', 'Place two armies and watch': '摆两支队伍，看他们打', 'The lobby: walk about, meet people': '大厅：到处走走，见见别人',
    'ALL-ROUND': '全能', 'Good everywhere. Start with this one': '哪里都好用，先用这套', 'UP CLOSE': '近身', 'Run at them. Strongest right in front of you': '冲上去打，越近越厉害', 'FROM FAR': '远处', 'Stay back, aim, one shot at a time': '离远一点，瞄准了再打', 'FAST': '轻快', 'Light things, quick feet': '东西轻，跑得快',
    'YOUR OWN': '自己配的', 'What you chose yourself': '你自己选的一套', 'Build your own': '自己配',
    'Your first win!': '第一次赢！', 'Won again. You are getting good at this.': '又赢了，越打越好。', 'You know how it works now. From here on it is 5 against 5.': '你已经会玩了。下一局开始是 5 对 5。',
    'Hold the left button: the rifle keeps shooting as long as you do.': '试试按住左键不放，枪会一直打。', 'Hold FIRE: the rifle keeps shooting as long as you do.': '试试按住开火不放，枪会一直打。', 'Stay near your team, the ones with a blue arrow. Together you win more fights.': '跟着头上有蓝箭头的队友走，一起打更容易赢。',
    'Hold the right button to aim before you shoot: it is easier to hit.': '开枪前先按住右键瞄准，更容易打中。', 'Press ADS before you shoot: it is easier to hit.': '开枪前先按瞄准，更容易打中。', 'Hurt? Get behind a wall first, then fight on.': '受伤了先躲到墙后面，再接着打。',
    'Walk': '走', 'Shoot': '开枪', 'Aim': '瞄准', 'Next weapon': '换枪', 'Left thumb: walk': '左手拇指：走路', 'Right thumb: look around': '右手拇指：看四周', 'Red button: shoot': '红色按钮：开枪', 'Click the picture to play on': '点一下画面，继续玩',
    'Medkit: heals you': '医疗包：回血', 'Grenade: hold the button, let go to throw': '手雷：按住，松开就扔', 'Hit them': '用近战打', 'Change your weapons': '换武器',
    // the screens every player passes: first screen, lobby, settings, record, modes, countdown, end
    'STEALTH': '潜行', 'STATS': '战绩',
    'THE NEXUS': '枢纽大厅', 'Elevators on both sides': '两边有电梯', 'Training downstairs': '楼下训练场', 'Sky Deck upstairs': '楼上天台',
    'HYPERREALISTIC': '超真实', 'For fun: huge shake, flash, smoke, impacts, and pressure. Not recommended for competitive play.': '好玩用的：晃动、闪光、烟雾、冲击都很夸张。认真比赛别开。',
    'MUSIC': '音乐', 'Off unless you choose: see the skins other players have painted themselves. Off, everyone is in the standard skins.': '打开就能看到别的玩家自己画的皮肤。关着的时候，大家都穿标准皮肤。',
    '🎛 PRESETS & DISPLAY': '🎛 画面和声音', '📊 MATCH ANALYSIS': '📊 比赛分析', '🏠 BACK TO LOBBY 13': '🏠 回大厅',     'Missile camera (Javelin)': '导弹视角（标枪）', 'Emotes': '动作', 'Free camera': '自由视角', 'Camera perspective': '切换视角', 'Melee: combo / default mode': '近战：连招 / 普通', 'Sound bait (fake steps or gunfire)': '声音诱饵（假脚步或枪声）',
    'These change how the game looks and sounds to you. They never change damage, accuracy, movement or what enemies can do.': '这里只改你看到和听到的样子，不会改伤害、准度、移动，也不会改敌人。',
    'COMPETITIVE': '比赛', 'HIGH VISIBILITY': '看得清楚', 'CINEMATIC': '电影感', 'CUSTOM': '自定义', 'FIELD OF VIEW': '视野', 'BRIGHTNESS': '亮度', 'RESOLUTION SCALE': '清晰度', 'FPS LIMIT': '帧数上限', 'UNCAPPED': '不限',
    'SHADOWS': '影子', 'Off is faster. Nothing is hidden by it either way.': '关掉更快。开着关着都不会少看到东西。', 'Blown sand, snow, ash and rain in the air.': '空中飘的沙、雪、灰和雨。', 'MASTER VOLUME': '总音量',
    'PERFORMANCE OVERLAY': '性能显示', 'FPS, frame time, ping, packet loss, and whether a problem is your device or your connection.': '帧数、延迟、丢包，还有卡是因为电脑还是网络。',
    '⏮ RESTORE PREVIOUS': '⏮ 回到上一次', '🎯 TEST SETTINGS · PRACTICE RANGE': '🎯 去靶场试一试', '💾 SAVE AS CUSTOM': '💾 存成自定义', '↺ RESET': '↺ 恢复默认', '📋 COPY CONFIGURATION': '📋 复制设置', '📥 PASTE CONFIGURATION': '📥 粘贴设置',
    'No matches on record yet. Finish a match (a few shots at least) and its report appears here and on the results screen.': '还没有比赛记录。打完一局（至少开几枪），这里和结算画面就会有分析。',
    "REPLAY: the last seconds through your killer's eyes, slowed for the kill. LIVE VIEW: watch them after you die.": '回放：用打倒你的人的眼睛看最后几秒，击杀时变慢。实时：倒下以后看着他打。',
    'COMBAT VISUALS': '战斗特效', 'Normal': '普通', 'Muzzle flash': '枪口火光', 'Bullet tracers': '子弹轨迹', 'Effect quality': '特效质量',
    'Skin Case Gen 1': '皮肤箱 第一代', 'Skin Case Gen 2': '皮肤箱 第二代', 'Skin Case Gen 3': '皮肤箱 第三代',     'Stats': '战绩', 'My stats': '我的战绩', 'Weapon stats': '武器战绩', 'Account record · recorded since {d}': '账号记录 · 从 {d} 开始', 'This device · recorded since {d}': '这台设备 · 从 {d} 开始', 'Player record': '玩家记录', 'Recorded playtime': '玩了多久', 'Win rate': '胜率', 'Matches': '场数', 'Wins / losses / draws': '胜 / 负 / 平', 'Current win streak': '现在连胜', 'Highest win streak': '最高连胜', 'Recorded eliminations': '一共击倒', 'Level': '等级', 'Favourite weapons': '最常用的武器', 'No weapon usage recorded yet': '还没有武器记录',
    'frags · 📦 {c}c/{r}r · 🎁 {s} skin · 🎬 {g} gen2 · 🪖 {n}/24{rest}': '碎片 · 📦 普通 {c} / 稀有 {r} · 🎁 {s} 个皮肤箱 · 🎬 {g} 个第二代 · 🪖 {n}/24{rest}',

    '👑 SQUAD HILL · 3s': '👑 小队占山 · 三人队', '👑 SQUAD HILL · 4s': '👑 小队占山 · 四人队', '33 squads of 3 · Vastlands · respawn while a mate lives': '33 支三人队 · 荒原 · 有队友活着就能复活', '25 squads of 4 · Vastlands · respawn while a mate lives': '25 支四人队 · 荒原 · 有队友活着就能复活',
    '🏢 M4 TOWER': '🏢 M4 大楼', '🏢 BIG TOWER': '🏢 大高楼', '🏢 SUPER TOWER': '🏢 超级高楼', '100 HP · M4A1 250/250 · grenades · first to 99': '100 血 · M4A1 250/250 · 手雷 · 先到 99', '3-story · 100 HP · M4A1 · first to 99': '3 层 · 100 血 · M4A1 · 先到 99', '4-story · 100 HP · M4A1 · first to 99': '4 层 · 100 血 · M4A1 · 先到 99',     'Saved kits': '存好的装备', 'Primary': '主武器', '{n} weapons': '{n} 把武器', 'Next: Secondary →': '下一步：副武器 →',
    '{who} INCOMING': '{who} 来了', '{who} JOINED': '{who} 加入我方', 'Enemy': '敌方', 'Balanced': '普通', 'YOU · {rest}': '你 · {rest}',
    '🟣 +1 Rare': '🟣 +1 稀有宝箱', '📦 +1 Common': '📦 +1 普通宝箱', '⭐ LEVEL {n}!': '⭐ 升到 {n} 级！', '🔥 {n} win streak': '🔥 {n} 连胜',
    // how a match can end
    'Wave Dash score: {n} · Best: {b}': 'Wave Dash 得分：{n} · 最好：{b}', '🎲 DICE DUEL WON · {n}': '🎲 骰子对决赢了 · {n}', '🎲 THE DICE TURNED · {n}': '🎲 骰子翻脸了 · {n}',
    '{boss} stands · it was down to {n}%': '{boss} 还站着 · 只剩 {n}% 的血', '🧟 OVERRUN on wave {w} · {k} zombies killed': '🧟 第 {w} 波没守住 · 打倒 {k} 只丧尸',
    '🧟 MISSION COMPLETE · you made it out of the tower · {k} zombies killed': '🧟 任务完成 · 你逃出了大楼 · 打倒 {k} 只丧尸',
    'Raid progress Guards cleared {a} · Team losses {b}': '进攻进度：打倒守卫 {a} · 我方倒下 {b}', '{boss}: {n}% left · Phase {p}': '{boss}：还剩 {n}% 的血 · 第 {p} 阶段',
    'Waves survived: {w} · Zombies killed: {k} · Best: wave {b}': '守住 {w} 波 · 打倒 {k} 只丧尸 · 最好：第 {b} 波', 'Highest floor: {f}': '最高到 {f} 层', 'Zombies killed: {k}': '打倒 {k} 只丧尸', 'Best: floor {b}': '最好：{b} 层', 'the lobby': '大厅', 'the roof': '楼顶',
    '{icon} THE WARDEN HAS FALLEN': '{icon} 典狱长倒下了', '{icon} THE CORE HAS GONE DARK': '{icon} 核心熄灭了', '{icon} THE HYDRA IS SLAIN': '{icon} 九头蛇倒下了', '{icon} THE ARSENAL IS DISARMED': '{icon} 军火库被拆掉了', 'The radio: found': '电台：找到了',
    '💀 YOUR SQUAD WAS WIPED': '💀 你的小队全倒下了', '👑 LAST SQUAD STANDING!': '👑 你们是最后一队！',
    'MATCH MVP': '全场最佳', 'UNRANKED': '还没有段位', 'EQUIPPED WEAPON': '用的武器', 'Your stats: Kills {k} · Deaths {d}': '你的战绩：击倒 {k} · 倒下 {d}',
    'Search weapons': '找武器', 'Search owned weapons': '在我的武器里找', 'No matching weapons': '没找到这样的武器', 'Stealth weapons': '潜行武器', 'press F to change weapons': '按 F 换武器',
    // what the bots shout
    "I'm hurt!": '我受伤了！', 'Need to retreat!': '得撤了！', 'Falling back!': '往后退！', "I'm dying!": '我要不行了！', 'Reloading!': '换弹中！', 'One sec!': '等一下！',
    "I'm freezing!": '冻死我了！', "Can't move!": '动不了！', 'Cold!!': '好冷！！', "Where'd that come from?!": '哪儿打来的？！', 'Get me outta here!': '快带我走！', 'AAAAH!': '啊啊啊！',
    'Too many of them!': '他们人太多了！', 'Need backup!': '来帮帮我！', 'Outnumbered!': '打不过，人太多！', 'Need backup...': '谁来帮帮我……', 'Just me left...': '就剩我一个了……', 'This is bad.': '这下糟了。',
    "He's buffed up!": '他变强了！', 'Wait for it to wear off!': '等他的效果过去！', "Don't engage!": '先别打！', 'Stay back from that!': '离那个远点！', 'Keep distance!': '保持距离！', "That'll shred me!": '挨一下就完了！',
    "He's better than me!": '他比我厉害！', 'Reset, reset!': '重来，重来！', 'Bad trade!': '亏了！', "He's full HP!": '他满血！', 'Bad fight!': '这架不好打！', 'Need to reset!': '先缓一缓！',
    'GOING FOR THE KILL!': '我来收掉他！', "He's almost dead!": '他快没血了！', 'Finish him!': '打倒他！', "He's reloading!": '他在换弹！', 'ATTACK NOW!': '现在上！', 'Free kill!': '白送的！',
    "He's frozen!": '他被冻住了！', 'Easy target!': '好打！', "Get him while he's slow!": '趁他慢，快上！', "He's in the air!": '他在空中！', 'Sitting duck!': '活靶子！', 'Catch him mid-air!': '在空中打他！',
    'Team push!': '全队冲！', 'We got him!': '他跑不掉了！', 'I outgun him!': '我的枪更猛！', 'Rush him!': '冲他！', 'I got the better gun!': '我的枪更好！', 'Push!': '冲！', 'Get close!': '靠近打！', 'In your face!': '看招！',
    'Got him on the ropes!': '他撑不住了！', 'Pressing the advantage!': '趁机追上去！', "Now's the time!": '就是现在！', 'MELEE!': '近战！', 'RAAAH!': '哇呀呀！', 'INCOMING!': '来了！', 'Behind cover!': '我躲好了！', 'Hiding!': '藏起来！', 'Wait...': '等等……',
    'I see him!': '看到他了！', 'Target!': '发现目标！', 'There!': '在那儿！', 'GOT ONE!': '打倒一个！', 'Down!': '倒了！', 'Kill confirmed!': '确认击倒！', 'Holding position': '守在这儿', 'Long range': '远距离', 'Scoping in': '开镜了', 'Holding here': '我守这里', 'Defensive': '防守中', 'Where are you...': '你在哪儿……', 'Hunting': '找人中', 'Come out!': '出来！',
    // lobby bar, backpack and wrap boxes
    'OPEN ({n})': '打开（{n}）', 'None yet': '还没有', 'Scores': '比分', 'Use': '使用',     'WEAPONS': '武器',
    'BACKPACK': '背包',
    'SETTINGS': '设置',
    'Lobby menu': '大厅菜单',
    'Backpack': '背包',
    'Wrap Box': '涂装箱',
    'One wrap for one of your weapons.': '为你的一把武器开出一款涂装。',
    'One weapon skin.': '一款武器皮肤。',
    'Unopened': '未开启',
    'BUY · {n}': '购买 · {n}',
    'YOUR BOX WRAPS': '你开出的涂装',
    'WEAR': '装上',
    'WEARING': '使用中',
    'Open a Wrap Box to get your first one.': '开一个涂装箱，拿到第一款。',
    'Buy one Wrap Box for {n}?': '花 {n} 买一个涂装箱？',
    'NEW WRAP': '新涂装',
    'WRAP BOX WRAPS': '涂装箱涂装',
    'Pulled from Wrap Boxes (in your BACKPACK). Each one is for this weapon only.': '从背包里的涂装箱开出。每款只能用在这把武器上。',
    'Archived: yours to keep.': '已绝版：你买过的仍然归你。',
    'The Blackout Collection is archived. Anything you own stays yours.': 'Blackout 系列已绝版。你买过的仍然归你。',
    'no unopened boxes': '没有未开启的箱子',
    'You already have every wrap for every weapon you own. Your box is kept.': '你拥有的武器已经集齐全部涂装。箱子会保留。',
    'Moving targets · reload practice': '移动靶 · 换弹练习',
    'RESTOCK AMMO': '补充弹药',
    '\u2622 RADIATION {stacks}/3 · {dps} HP/s':'\u2622 辐射 {stacks}/3 · 每秒 {dps} 伤害',
        'Battle Simulator': '战斗模拟器',

    'Start battle': '开始战斗',
    'Edit setup': '编辑部署',
    'Deploy fighter': '部署战士',
    'New fighter': '新战士',
    'Remove fighter': '移除战士',
    'Clear all': '全部清除',
        'Fighter {n}': '战士 {n}',
    'Deployment: {n} / {max}': '部署：{n} / {max}',
    'BLUE {n}': '蓝队 {n}', 'press {k} to start': '按 {k} 开打', 'tap START to start': '点「开打」',
    'RED {n}': '红队 {n}',
    'Battle paused': '战斗已暂停',
    'Battle in progress': '战斗进行中',
    'Fighter limit reached': '战士数量已达上限',
    'Position blocked': '此位置不可部署',
    'Blue victory': '蓝队胜利',
    'Red victory': '红队胜利',
    'Pan forward': '向前移动镜头',
    'Pan back': '向后移动镜头',
    'Pan left': '向左移动镜头',
    'Pan right': '向右移动镜头',
    'Frame map': '查看全图',
    'BACKROOMS': '后室',
    'Backrooms Expedition': '后室探索',
    'PUNCH': '出拳',

    'The Backrooms': '后室',
    'Continue expedition': '继续探索',
    'Return to modes': '返回模式选择',
    'Route assistance': '路线辅助',
    'Expedition journal': '探索日志',
    'Expedition journal (Tab)': '探索日志 (Tab)',
    'Ten levels beneath reality.': '现实之下的十个层级。',
    'Undiscovered': '尚未发现',
    'Traversed': '已通过',
    'Checkpoint': '检查点',
    'Lost in the Backrooms': '迷失于后室',
    'Your floor checkpoint is intact.': '本层检查点已保留。',
    'Enter Level {n}': '进入层级 {n}',
    'Retry Level {n}': '重试层级 {n}',
    'Level {n} traversed': '已通过层级 {n}',
    'The field beyond': '远方的田野',
    'Health': '生命值',
    'Stamina': '体力',
    'Air': '氧气',
    'Battery': '电量',
    'Return to view': '返回视角',
    'Route incomplete': '路线尚未就绪',
    'Setting credits / CC BY-SA 3.0': '设定来源 / CC BY-SA 3.0',
    'Underworld Campaign': '地下世界战役',

    'Campaign Journal': '战役日志',
    'New Campaign': '新战役',
    'Start Mission': '开始任务',
    'Replay Mission': '重玩任务',
    'Resume Checkpoint': '继续检查点',
    'Retry Checkpoint': '重试检查点',
    'Restart Mission': '重新开始任务',
    'Skip Conversation': '跳过对话',
    'Operation Failed': '行动失败',
    'Next Mission': '下一个任务',
    'Save and Leave': '保存并离开',
    'Checkpoint saved': '检查点已保存',
    'Optional objective': '可选目标',
    'Your standing': '你的声望',
    'AVAILABLE': '可开始',
    'COMPLETE': '已完成',
    'Unlimited time': '无限时间',
    'UNLIMITED': '无限',
    'Forward charge · rising swing · 100 dmg · massive knockback': '向前冲锋 · 上挑挥击 · 100 伤害 · 强力击退',
    'Remote Explosive': '遥控爆炸物',
    'Detonate': '引爆',
    '{n} deployed': '已部署 {n} 个',
    // ── Login ────────────────────────────────────────────────────────────────
    'Free 3D arena shooter · no download': '免费 3D 竞技射击 · 免下载',
    'Nickname': '昵称',
    'Password': '密码',
    'I have a password for this game ▾': '我有这个游戏的密码 ▾',
    "Pick a throwaway password — it only saves your shop progress. Don't reuse one from anywhere else.": '随便起一个密码就行——它只用来保存商店进度。别用你在别处用过的密码。',
    'PLAY': '开始玩',
    '⬇️ DOWNLOAD ZIP': '⬇️ 下载离线版（ZIP）',
    '{n} players online': '{n} 人在线',
    'Signing in…': '登录中…',
    'Joining…': '进入中…',
    'Creating new account "{name}"…': '正在创建新账号「{name}」…',
    'Logged in as {name}': '已登录：{name}',
    'Nicknames need 2–16 characters': '昵称需要 2–16 个字符',
    'Enter the nickname of your account': '请输入你账号的昵称',
    'That nickname has a password — enter it above, or pick another nickname': '这个昵称设过密码——在上面输入密码，或者换一个昵称',

    'Welcome back, {name}': '欢迎回来，{name}',
    'Welcome back, {name} · {n} admin items unlocked': '欢迎回来，{name} · 已解锁 {n} 个管理员物品',
    'Login failed': '登录失败',
    'Sign in with Sushi ID': '用寿司账号登录',
    'Keeps your level and skins, on every computer.': '等级和皮肤都存着，换台电脑也在。',
    'Opening the game…': '马上就好…',
    '100 players on one island: tanks, planes, one hill': '100 人抢一座山，坦克飞机随便开', '24 floors full of zombies. How high do you get?': '24 层楼全是丧尸，看你能爬多高',
    'PARTY BRAWL': '派对乱斗', 'HOLD THE FARM': '守农庄', 'Zombies from all sides, 3 teammates beside you': '丧尸从四面八方来，3 个队友陪你守', 'Pies, rockets, dice: silly fights with friends': '扔奶油派、骑火箭、掷骰子，和朋友乱打一通', 'MORE GAMES': '更多游戏',
    'Signed in': '已经登录',     'Level {n} · saved in this browser': '{n} 级 · 存在这个浏览器里',
    '‹ Back': '‹ 返回',
    'Is this save yours?': '这是你的存档吗？',
    'If it is, you never need its password again.': '是的话，以后不用再输密码。',
    'Yes, play on': '是我的，接着玩',
    'No, start a new one': '不是，开一个新的',
    'Use another account': '换一个账号',
    'I played here before, with a password': '我以前用密码玩过',
    'Sign in once with that nickname and password. After that you never need them again.': '用那个昵称和密码登录一次，以后就不用了。',
    'You are signed out on sushigamelab.com. Sign in again.': '寿司网站那边已经退出了，请重新登录。',
    'That account cannot be connected. Check the password, or it already belongs to another Sushi ID.': '这个账号连不上。看看密码对不对，或者它已经连着别的寿司账号了。',
    'Admins are not on the rankings.': '管理员的成绩不上榜。',
    'PVP ARENA': '竞技场',
    'SUSHI': '寿司',
    'BACK TO SUSHI GAMES, RANKINGS, ACCOUNT': '回寿司游戏 · 排行榜 · 账号',
    'You are signed in with your Sushi ID. Change its password on sushigamelab.com.': '你是用寿司账号登录的，要改密码请到 sushigamelab.com。',
    'cannot reach the server right now — check your connection and try again': '暂时连不上服务器——检查一下网络再试',
    // server errors shown to players
    'user not found': '找不到这个用户',
    'wrong password': '密码不对',

    'username taken': '这个昵称已经有人用了',
    'username 2-16 chars': '昵称需要 2–16 个字符',
    'username and password required': '需要昵称和密码',
    'auth failed': '登录状态失效，请重新登录',
    'not enough donuts': '甜甜圈不够',
    'shop error': '商店出错了',
    'case error': '皮肤箱出错了',

    'unknown skin case': '没有这种皮肤箱',
    'Log out? You\'ll have to sign in again.': '要退出登录吗？之后需要重新登录。',
    "Log out? This guest profile only lives on this device — you won't be able to get it back.": '要退出登录吗？这个游客存档只存在这台设备上——退出后就找不回来了。',

    // ── Mode screen ──────────────────────────────────────────────────────────

    'BOTS FILL EVERY SLOT · RANDOM LOADOUTS': '空位由机器人补齐 · 随机装备',
    '← LOBBY': '← 大厅',
        '🛒 OPEN SHOP': '🛒 商店',
    '📖 WIKI': '📖 百科',
    '🔊 SHOOT FX': '🔊 枪声',
    '🎨 GUN SKINS': '🎨 枪械皮肤',
    '📹 KILL LOG': '📹 击杀记录',
    '💬 CHARACTER CHAT': '💬 角色聊天',
    '🎭 SKINS': '🎭 角色皮肤',
    '🔑 ENTER UNLOCK CODE': '🔑 输入兑换码',
        // vehicles and mortars on a phone (#23), and their announcements (never translated before)
    'PILOT': '驾驶', 'EXIT': '离开',
    '{icon} Tap PILOT to get in the {what} · HP {hp}': '{icon} 点「驾驶」上{what} · 生命 {hp}',

    'WASD drive · LMB fire · F exit': 'WASD 驾驶 · 左键开火 · F 下车',
    'WASD move · Space up · Ctrl down · LMB fire · F exit': 'WASD 移动 · 空格上升 · Ctrl 下降 · 左键开火 · F 离开',
    'Stick to drive · FIRE shoots · EXIT to leave': '摇杆驾驶 · 开火射击 · 离开下车',

    // leaving a match, the loadout's way out (#26)
    '⚙ MATCH MENU': '⚙ 对局菜单', '▶ RESUME': '▶ 继续', '🔁 CHANGE MODE': '🔁 换玩法', '🏠 BACK TO THE NEXUS': '🏠 回大厅',
    "Leave this match? It won't count.": '这局还没打完，确定离开吗？这局不计分。',
    'Leave this match? It counts as a loss.': '这局还没打完，现在离开算输。确定离开吗？',
    '← BACK': '← 返回', '🚪 LEAVE MATCH': '🚪 离开比赛',
    // the simpler mode screen (#24)
    'SHOP': '商店', 'SKINS': '皮肤', '🎨 SKINS': '🎨 皮肤', '✕ DONE': '✕ 完成', 'WRAP': '涂装', 'WEAPON MODEL': '武器模型', 'MODEL': '模型', 'DEFAULT WRAP': '默认涂装', 'No skin': '无皮肤', 'GUN SKINS': '枪械皮肤', 'CHAT': '聊天', 'MORE': '更多',
    'QUICK START': '快速开始', 'ALL MODES': '全部模式',
    'TEAM 5v5': '团队 5v5', '1v1 DUEL': '1v1 单挑', 'GUN GAME': '枪王之路',
    '🗺️ MAP': '🗺️ 地图', '🤖 BOT DIFFICULTY': '🤖 机器人难度',
    'TEAM': '团队', 'FFA': '混战', 'SPECIAL': '特殊', 'ARCADE': '街机',
    'Map': '地图', 'Bot difficulty': '机器人难度', 'Close': '关闭',
    'frags · 📦 {c}c/{r}r · 🎁 {s} skin · 🪖 {n}/24{rest}': '碎片 · 📦 普通 {c} / 稀有 {r} · 🎁 {s} 个皮肤箱 · 🪖 {n}/24{rest}',
    'MAP': '地图',
    'AUTO': '自动',   // the map picker's AUTO and a gun's full-auto — one word fits both

    'BOT DIFFICULTY': '机器人难度',
    'EASY': '简单', 'MEDIUM': '普通', 'EXPERT': '专家',

    '1 enemy': '1 个敌人',

    '2 allies · 3 enemies': '2 个队友 · 3 个敌人',

    'FREE FOR ALL': '自由混战',
    'FFA · 5 Bots': '混战 · 5 个机器人',
    'FFA · 15 Bots': '混战 · 15 个机器人',

    'SPECIAL MODES': '特殊模式',
    'Push the battle line': '把战线推到对面',
    'LAST STAND': '最后防线',
    'D-DAY': '诺曼底', 'Defend the hill · 3 waves': '守住山头 · 3 波',
    'Practice · No enemies': '练枪 · 没有敌人',
    '🔷 THE NEXUS': '🔷 枢纽大厅', 'Home lobby · three floors · no damage': '主大厅 · 三层 · 不计伤害',
    '👑 KING OF THE HILL': '👑 山丘之王', '100 players · 3 lives · vehicles · last alive wins': '100 名玩家 · 3 条命 · 有载具 · 活到最后的赢',
    '🌋 VOLCANO ISLAND': '🌋 火山岛', 'King of the Hill · rising lava · 100 players': '山丘之王 · 岩浆上涨 · 100 名玩家',
    '🏝️ ISLAND WAR': '🏝️ 群岛大战', 'King of the Hill · planes and bases · 100 players': '山丘之王 · 飞机与基地 · 100 名玩家', 'Deep water: hold Space to swim · take a plane, boat or submarine': '水很深：按住空格游泳 · 开飞机、船或潜艇', 'AIR · SPACE to swim up': '氧气 · 按空格上浮', 'DROWNING': '溺水中', 'drowned': '淹死了', 'Submarine': '潜艇', 'Torpedo': '鱼雷', 'DEPTH': '深度', 'LOCK': '锁定', 'WASD sail · Space up · Shift dive · click torpedo · F out': 'WASD 航行 · 空格上浮 · Shift 下潜 · 点击发射鱼雷 · F 离开', 'Stick to sail · FIRE torpedo': '摇杆航行 · 开火发射鱼雷',
    'The lava starts to rise in one minute': '一分钟后岩浆开始上涨', '🌋 THE LAVA IS RISING': '🌋 岩浆上涨中', 'Get to higher ground': '快往高处走',
    '🌋 HALFWAY UP': '🌋 已涨到一半', 'The island is shrinking': '岛正在缩小', '👑 FIGHT FOR THE SUMMIT': '👑 决战山顶', 'The lava has stopped': '岩浆停止上涨了',
    '🎮 ARCADE MODES': '🎮 街机模式',
    'Each kill upgrades weapon · knife wins': '每打倒一个换一把枪 · 最后用刀收尾',
    '🎯 ONE IN THE CHAMBER': '🎯 一发入魂', '1 bullet · 1 shot kill · melee fallback': '1 颗子弹 · 一枪毙命 · 没子弹就近战',
    '🛡️ JUGGERNAUT': '🛡️ 重装战士',

    'TAKE': '拾取', '🧟 ZOMBIE TOWER': '🧟 丧尸塔',
    '🧟 INFECTION': '🧟 感染', 'Zombies infect on melee · last human wins': '丧尸近战会传染 · 最后的人类获胜',
    '🔭 SNIPER ONLY': '🔭 狙击专场', 'SR-X only · long-range chess': '只有 SR-X · 远距离斗智',
    '⏱️ SPEEDRUN': '⏱️ 速通', 'Kill 20 bots as fast as possible · solo': '尽快击败 20 个机器人 · 单人',
    '🥧 PIE FIGHT': '🥧 奶油派大战', 'Cream pies only · splat everyone · FFA': '只有奶油派 · 糊所有人一脸 · 混战',
    '🎲 DICE DUEL': '🎲 骰子对决',
    '🔄 WEAPON ROULETTE': '🔄 武器轮盘',
    '💥 ROCKET RUMBLE': '💥 火箭大乱斗', 'RPG-7 only · ride your own blast · FFA': '只有 RPG-7 · 借自己的爆炸飞 · 混战',
    '🎲 ROLL FOR YOUR WEAPON': '🎲 掷骰选武器',
    '🎲 DICE DUEL ': '🎲 骰子对决 ', '🔄 NEW GUNS': '🔄 换新枪', '💥 ROCKET RUMBLE ': '💥 火箭大乱斗 ',
    'Whirlwind': '旋风斩', 'Spin 360° and dash 6.5 m · hits everyone around you · 85 dmg': '原地旋转 360° 并冲刺 6.5 米 · 命中周围所有人 · 85 伤害',
    'Battle Axe': '战斧',
    '🧪 UTILITY SKINS': '🧪 道具外观', 'Pineapple': '菠萝', 'Disco Ball': '迪斯科球', 'Tea Kettle': '茶壶', 'Pizza Box': '披萨盒',
    'Eight Ball': '八号球', 'Whoopee Cushion': '放屁垫',
    'Meteor Hammer': '流星锤', 'Nothing in reach': '够不着任何东西', 'Reeled in': '拉过来了', 'Hauling': '拖拽中',
    '🗺️ PICK THE MAP': '🗺️ 选择地图',
    'Same pick: that map. Different picks: a coin flip decides. Nobody picks in time: it is random.': '选择相同：就用这张图。选择不同：抛硬币决定。没人选：随机。',
    'MAP: you vote for it once your opponent is found': '地图：找到对手后再投票选择',
    'Locked in · waiting for your opponent…': '已锁定 · 等待对手…',

        '🤖 The bot is looking at the maps…': '🤖 机器人正在看地图…',
    'high ground': '制高点',
    'tall walls': '高墙',
    'low cover': '低矮掩体',
                'FIRE PUT OUT': '火已熄灭',
    'small duel maps': '小型对决地图', '1 enemy · small duel maps': '1 个敌人 · 小型对决地图',
    'DUEL GRID': '对决网格', 'CROSSROADS': '十字路口', 'PILLAR HALL': '石柱大厅', 'HIGH GROUND': '制高点',
    '🎖 CONTRACT WRAPS': '🎖 任务涂装', 'Not for sale. Finish the contract in real matches and the wrap is yours.': '不出售。在正式对局里完成任务，涂装就是你的。',
    '🎖 CONTRACT COMPLETE': '🎖 任务完成', '🔒 CONTRACT': '🔒 任务',
    'Dark Matter': '暗物质', 'Singularity': '奇点', 'Aurora': '极光', 'Plasma Storm': '等离子风暴', 'Absolute Zero': '绝对零度',
    'Reaper': '死神', 'Prismatic': '棱彩', 'Warp Drive': '曲速引擎',
    'Get 500 kills with the Vector SMG': '用 Vector 冲锋枪击败 500 人', 'Get 300 kills with the Railgun': '用磁轨炮击败 300 人',
    'Get 300 kills with the Freeze Gun': '用冰冻枪击败 300 人', 'Land 1,000 headshot kills': '爆头击杀 1,000 次',
    'Get 250 kills while airborne': '在空中击杀 250 人', 'Get 50 kills in a single life': '一条命内击杀 50 人',
    'Win 100 matches in a row': '连胜 100 场', 'Win 500 matches in a row': '连胜 500 场',
    'Get 100 kills with every single weapon': '每一把武器都击杀 100 人', 'Xpert': '专家',
    'HARD': '困难', 'BRUTAL': '残酷', 'LEGENDARY': '传奇',
    // map descriptions (the names themselves stay)
    'Colosseum: 10v10 white-grid oval arena, three raised terraces and open routes beneath the stands.': 'Colosseum：10v10 白色网格椭圆竞技场，设有三层高台和看台下方的开放路线。',

    'Downtown: 10v10 white-grid city blocks with open streets, walk-through buildings, rooftop routes and bridge crossings.': 'Downtown：10v10 白色网格城市街区，设有开放街道、可穿行建筑、屋顶路线和跨街桥梁。',
    'Warfield: 10v10 white-grid trench network with open bunkers, raised ridges, watchtowers and cross-routes.': 'Warfield：10v10 白色网格战壕网络，设有开放碉堡、高地、瞭望塔和多条横向通道。',
    'Fortress: 10v10 white-grid stronghold with a high central keep, open ravines, lower bridges and elevated bastion routes.': 'Fortress：10v10 白色网格要塞，设有高耸主堡、开放峡谷、下层桥梁和高架堡垒路线。',
    'Legion: 10v10 white-grid Roman ruins with a central rotunda, connected colonnades, rooftop flanks and open ground routes.': 'Legion：10v10 白色网格罗马遗迹，设有中央圆厅、相连柱廊、屋顶侧翼和开放地面路线。',
    'Rail Yard: medium-range white-grid track lanes, cargo cover, loading platforms and a raised gantry crossing.': 'Rail Yard：中距离白色网格轨道路线、货物掩体、装卸平台和高架龙门通道。',
    'Citadel: medium-range white-grid courtyard, four towers and a central keep with open gates and rooftop routes.': 'Citadel：中距离白色网格庭院，设有四座塔楼、带开放门洞的中央堡垒和屋顶路线。',
    'Alleys: close-range rainy night market with graffiti, neon signs, walk-through shops and four connected rooftop bridges.': 'Alleys：近距离雨夜夜市，满墙涂鸦与霓虹招牌，设有可穿行的店铺和四座相连的屋顶桥。',
    'Fresh Grid: an open proving ground in teal and orange.': 'Fresh Grid：青橙配色的开阔试验场。',
    'Citadel: a castle in the snow peaks, with four towers, a central keep and blue banners.': 'Citadel：雪山城堡，四座塔楼、中央主堡与蓝色旗帜。',
    'Rail Yard: a freight yard at sunset, with tracks, containers, loading platforms and a steel gantry.': 'Rail Yard：夕阳下的货运场，铁轨、集装箱、装卸平台与钢制龙门架。',
    'Trench Network: roofed timber trenches, sandbags and lamplight.': 'Trench Network：带顶木制战壕、沙袋与灯光。',
    'Highland Ridge: green hills, grey crags and timber platforms under an open sky.': 'Highland Ridge：青翠山丘、灰色岩壁与开阔天空下的木制平台。',
    'Scrapyard: stacked rusty containers and scrap heaps under a dusty sky.': 'Scrapyard：尘土天空下层层叠起的锈蚀集装箱与废料堆。',
    'Colosseum: a sandstone arena with raised terraces, red banners and open routes beneath the stands.': 'Colosseum：砂岩竞技场，高台看台、红色旗帜，看台下通道开阔。',
    'Nexus: a night-time reactor facility with an elevated ring, skybridges and glowing blue lines.': 'Nexus：夜间反应堆设施，高架环道、空中桥梁与蓝色光带。',
    'Downtown: evening city blocks with open streets, walk-through buildings, rooftop routes and bridges.': 'Downtown：傍晚城区，开阔街道、可穿行的楼房、屋顶路线与桥梁。',
    'Warfield: muddy trenches, sandbagged bunkers, raised ridges, watchtowers and cross-routes.': 'Warfield：泥泞战壕、沙袋掩体、高地、瞭望塔与交叉路线。',
    'Fortress: a dark stone stronghold with a high keep, open ravines, lower bridges and bastion routes.': 'Fortress：暗色石堡，高耸主楼、开阔深谷、低层桥梁与棱堡路线。',
    'Legion: sunlit Roman ruins with a central rotunda, colonnades, rooftop flanks and open ground routes.': 'Legion：阳光下的罗马遗迹，中央圆厅、柱廊、屋顶侧翼与开阔地面路线。',
    'Aftermath: a ruined city. Two broken streets, gutted buildings with upper floors, a collapsed overpass, wrecks, barriers and rubble. Large: 5v5 and 10v10.': 'Aftermath：废墟之城。两条残破的街道、可登上楼层的废弃楼房、坍塌的高架桥、报废车辆、路障与瓦砾。大型地图：5v5 与 10v10。',
    'Vastlands: a mountain valley about 1 km across. Teams start in the middle; roads wind out to villages, farms, lookouts and mountain outposts. King of the Hill only.': 'Vastlands：约 1 公里宽的山谷。队伍从中央出发，公路通向村庄、农场、瞭望台和山顶据点。仅限山丘之王模式。',
    // Trowel (public/trowel-wall.js)
    'Builder Melee': '建造近战',
    'Brick Wall': '砖墙',
    'Throw up a line of bricks in front of you: cover, something to climb on, a blocked doorway, an escape': '在你面前砌起一排砖墙：当掩体、跳上去、堵住门口、掩护逃跑',
    '🧱 NO ROOM': '🧱 没有空位',
    'Look at open ground': '请对准空地',
    // Vehicles and manned guns (public/vehicles.js)
    '💥 CRASHING': '💥 正在坠毁',
    'Press F to eject!': '快按 F 弹射！',
    'Tap EXIT to eject': '点「离开」弹射',
    'RELOADING': '装弹中',
    'Press F': '按 F',
    'Tap PILOT': '点「驾驶」',
    'ALT': '高度',
    'HIGH ARC': '高抛',
    'LOW ARC': '平射',
    'F to get out · 9 camera': '按 F 下车 · 9 切换视角',
    'Tap EXIT to get out': '点「离开」下车',
    '💥 VEHICLE DESTROYED': '💥 载具被摧毁',
    'It comes back in 25 seconds': '25 秒后重新出现',
    '🪂 EJECTED': '🪂 已弹射',
    'You parachute to the ground': '你跳伞落到地面',
    'WASD steer · Shift drop faster · Space slow down': 'WASD 转向 · Shift 加速下落 · 空格减速',
    'Stick to steer': '用摇杆控制方向',
    'Dirt Bike': '越野摩托',
    'Snowmobile': '雪地摩托',
    'No guns': '没有武器', 'WASD drive · 9 camera · F out': 'WASD 驾驶 · 9 切换视角 · F 离开', 'Stick to drive': '摇杆驾驶',
    'Avenger Rotary Cannon': 'GAU-8 复仇者机炮', 'Climb above 18 m before cruise': '升到 18 米以上才能切换巡航', 'TRANSITION': '转换中', 'CRUISE': '巡航',
    'WASD fly · Space up · Ctrl down · V switches to plane flight · F out': 'WASD 飞行 · 空格上升 · Ctrl 下降 · V 切换固定翼飞行 · F 离开',
    'Stick to fly · JUMP up · CROUCH down · SWITCH changes how it flies': '摇杆飞行 · 跳跃上升 · 蹲下下降 · 点「切换」换飞行方式', 'SWITCH': '切换', 'ALT FIRE': '副炮', 'ZOOM': '放大', 'ARC': '弹道', 'VIEW': '视角',
    'Six .50 Cals': '六挺 .50 机枪', '5 in Rockets': '5 英寸火箭弹', 'Heavy Bombs': '重型炸弹', '105 mm Side Gun': '105 毫米侧炮', '40 mm Side Gun': '40 毫米侧炮',
    'W throttle · look to steer · Space Cobra · 9 camera · F out': 'W 油门 · 视线控制方向 · 空格眼镜蛇机动 · 9 视角 · F 离开',
    'Stick up for throttle · COBRA does the trick': '上推摇杆加油门 · 点「眼镜蛇」做机动',
    'Space up · Ctrl down · WASD move · G jet flight · F out': '空格上升 · Ctrl 下降 · WASD 移动 · G 切换喷气飞行 · F 离开',
    'Stick to fly · JUMP up · CROUCH down · HOVER / JET changes how it flies': '摇杆飞行 · 跳跃上升 · 蹲下下降 · 点「悬停/喷气」换飞行方式',
    'W takes off · then aim out of the left side · click 105 mm, right click 40 mm · A D steer · Space Ctrl height': 'W 起飞 · 从左侧瞄准开火 · 左键 105 毫米，右键 40 毫米 · A D 转向 · 空格/Ctrl 调高度',
    'Stick up to take off · aim out of the left side': '上推摇杆起飞 · 从左侧瞄准',
    'W throttle · look up to take off · hold click to drop bombs on the red ring': 'W 油门 · 抬头起飞 · 按住左键把炸弹投在红圈上',
    'Stick up for throttle · FIRE drops bombs on the red ring': '上推摇杆加油门 · 开火键向红圈投弹',
    'W throttle · look up to take off · click drops bombs · right click changes the pattern': 'W 油门 · 抬头起飞 · 左键投弹 · 右键换投弹方式',
    'Stick up for throttle · FIRE drops bombs · SWITCH changes the pattern': '上推摇杆加油门 · 开火投弹 · 点「切换」换投弹方式',
    'TAKE OFF FIRST': '请先起飞', 'Bombs are dropped from the air': '炸弹只能在空中投放',
    '🎯 GUNS LIVE': '🎯 火炮就绪', 'Aim out of the left side · the plane circles by itself': '从左侧瞄准 · 飞机会自己盘旋',
    'HOVER': '悬停', 'JET FLIGHT': '喷气飞行', 'Space up · Ctrl down · WASD move': '空格上升 · Ctrl 下降 · WASD 移动', 'W throttle · look to steer': 'W 油门 · 视线控制方向',
    '🐍 COBRA': '🐍 眼镜蛇机动', 'COBRA': '眼镜蛇', 'HOVER / JET': '悬停/喷气',
    'SINGLE BOMB': '单发投弹', 'STICK OF BOMBS': '连续投弹', 'CARPET BOMBING': '地毯式轰炸',
    'G: HOVER': 'G：悬停中', 'G: JET': 'G：喷气中', 'GUNS ON THE LEFT': '火炮在左侧',
    'BOMBS: SINGLE': '投弹：单发', 'BOMBS: STICK': '投弹：连投', 'BOMBS: CARPET': '投弹：地毯',
    'Drag to aim · FIRE shoots': '拖动瞄准 · 点开火射击',
    'Stick to drive · FIRE shoots': '摇杆驾驶 · 点开火射击',
    'Stick up for throttle · look up to take off': '上推摇杆加油门 · 抬头起飞',
    'Stick to fly · JUMP up · CROUCH down': '摇杆飞行 · 跳跃上升 · 下蹲下降',
    'W throttle · look to steer · look up to take off · 9 camera · F out': 'W 油门 · 视线控制方向 · 抬头起飞 · 9 视角 · F 下机',
    'WASD fly · Space up · Ctrl down · click and right click fire · F out': 'WASD 飞行 · 空格上升 · Ctrl 下降 · 左右键开火 · F 下机',
    'Aim with the mouse · click fire · right click high arc · 9 camera · F out': '鼠标瞄准 · 左键开火 · 右键高抛 · 9 视角 · F 离开',
    'Aim with the mouse · click fire · right click zoom · 9 camera · F out': '鼠标瞄准 · 左键开火 · 右键放大 · 9 视角 · F 离开',
    'WASD drive · click fire · right click zoom · 9 camera · F out': 'WASD 驾驶 · 左键开火 · 右键放大 · 9 视角 · F 下车',
    'WASD drive · click fire · right click second gun · 9 camera · F out': 'WASD 驾驶 · 左键开火 · 右键副武器 · 9 视角 · F 下车',
    'Infinity: a structure adrift in space. A portal core inside an eight-sided ring, four arms, curved flanking walkways and bridges above the middle. Large: 5v5 and 10v10. A fall is instant death.': 'Infinity：漂浮在太空中的结构。八边形环道中央是传送门核心，四条长臂、弧形侧翼走道和中央上方的天桥。大型地图：5v5 与 10v10。掉下去立即死亡。',
    'Alpha: an open, balanced training ground. A raised gatehouse at each end, side platforms with underpasses, ramps everywhere and a high ground in the middle.': 'Alpha：开阔均衡的训练场。两端各有一座高台门楼，两侧平台下可穿行，坡道众多，中央是制高点。',
    'Big Alpha: the training ground extended for big teams. Wide flanks, two platforms down each side, a raised centre with four ramps, and cover in every lane.': 'Big Alpha：为大队伍扩建的训练场。侧翼宽阔，两侧各有两座平台，中央高台四面有坡道，每条路线都有掩体。',
    'Ascend: vertical combat round a tower. A core with a ring on three levels above the ground, ramps, bridges, stairs and jump routes. The ground has open edges.': 'Ascend：围绕高塔的立体战斗。核心塔外有三层环廊，靠坡道、天桥、楼梯和跳跃路线连接。地面边缘没有护栏。',
    'Siege: a fortress with a blue end and a red end. A courtyard of blocks, wall walks with flanking lanes under them, a gatehouse on each side and watchtowers at the corners.': 'Siege：分为蓝红两端的要塞。中央庭院布满掩体，两侧城墙走道下是迂回通路，两边各有一座门楼，四角是瞭望塔。',
    'Foundry: an industrial core over the drop. A reactor ringed on two levels, four main approaches, overpasses with underpasses beneath, catwalks round the outside. A fall is instant death.': 'Foundry：悬于深渊之上的工业核心。双层环绕的反应堆、四条主要进攻通道、上下分层的天桥与桥下通路，外圈还有走道。掉下去立即死亡。',
    'Skydock: an aerial dockyard. A central hub, four outer docks, elevated catwalks and side routes, and cranes holding cargo you can fight from. Open edges: a fall is instant death.': 'Skydock：空中船坞。中央枢纽、四个外围码头、高架走道与侧路，起重机吊着的货箱也能当作战位。边缘没有护栏：掉下去立即死亡。',
    'Octagon: an eight-sided arena. A block in a low ring in the middle, a deck round the back and sides with a tunnel under it, ramps and stairs up, and a hall under each side deck.': 'Octagon：八边形竞技场。中央是矮环围住的方块，后方和两侧有一圈高台、台下有隧道，坡道和楼梯可以上去，两侧高台下各有一间大厅。',
    'Octagon Fort: the eight-sided arena built up. Stairs to a balcony over the tunnel, bridges on pillars round the back corners, corner gatehouses, windows, railings and cover everywhere.': 'Octagon Fort：加盖版的八边形竞技场。楼梯通往隧道上方的阳台，后方两角是立柱天桥和门楼，到处是窗户、栏杆和掩体。',
    'Crossshift v2: close quarters on three levels. A high platform over a lit underpass, four ramps up to it, catwalks to the side arches, two-storey corner houses and long stairs down the sides.': 'Crossshift v2：三层近战地图。高台下是亮灯的地下通道，四条坡道通向高台，天桥连到两侧拱门，角落有两层小楼，侧墙还有长楼梯。',
    'Crossshift S2: compact and fast. A platform over a centre tunnel, catwalks to the side walkways, and two yellow jump ramps that throw you high into the air.': 'Crossshift S2：小而快。中央隧道上方是高台，天桥连到两侧走道，两条黄色跳台能把你弹上高空。',
    'Super Flank: the centre is bare and deadly. Win it round the sides: purple flank lanes with covered tunnels, four launch ramps, catwalks and bridges overhead.': 'Super Flank：中央空旷又致命，胜负在两侧：紫色侧翼通道带顶盖隧道、四条弹射坡道，头顶还有天桥和连桥。',
    'Forge: close-range foundry with a furnace tower, molten channels, four ramps and a connected upper ring.': 'Forge：近距离铸造厂，设有熔炉高塔、熔岩沟槽、四条坡道和相连的上层环道。',

    'Dockyard: a three-lane industrial harbor with walk-through warehouses, container yards and a central crane.': 'Dockyard：三线工业港口：可穿行的仓库、集装箱场和中央起重机。',
    'Summit: a mountain research base on cliffs: an indoor facility in the middle, bridges, ledges and a long drop.': 'Summit：悬崖上的山地研究基地：中央室内设施、桥梁、崖道和深渊。',
    'Wasteland: a large desert outpost with long sightlines: a great rock arch, shanty outposts and natural cover.': 'Wasteland：视线开阔的大型沙漠哨站：巨大岩拱、棚屋据点和天然掩体。',
    'Random — game picks one for you each match': '随机——每局帮你挑一张图',

    'Aim at a surface': '对准一个表面',

    '🌌 Space Station — LOW GRAVITY zones · jump higher': '🌌 空间站——低重力区 · 跳得更高',

    // ── map gimmicks ──

    '🗿 Flying Moai — a plateau of stone heads': '🗿 飞行摩艾——石像头颅的高原',
    '🪑 HOT SEAT': '🪑 加血椅',
    'The healing ring moved': '回血圈换位置了',

    '🏗️ CRANE DROP': '🏗️ 吊车砸货',
    'A red ring is where the crane puts the next crate. Do not be under it.': '红圈就是吊车要放下一个货箱的地方，别站在下面。',
    '🔥 WILDFIRE': '🔥 山火',
    'Fires start in the forest and spread. Smoke means move.': '森林里会起火并蔓延，看到烟就快走。',
    'A fire has started': '起火了',
    '🪤 PUNJI PITS': '🪤 竹签陷阱',
    'Some leaf litter is hiding a pit. Bamboo tips give it away.': '有些落叶下面藏着陷阱，露出的竹尖会出卖它。',
    '🌋 GEYSERS': '🌋 间歇泉',
    'A bubbling ring means the vent is about to blow. Ride it or leave it.': '圈在冒泡就是要喷了，借力飞起来，或者躲开。',
    '⚡ NEON LAUNCHERS': '⚡ 霓虹弹射板',
    'Step on a chevron pad and it fires you toward the middle.': '踩上箭头板，会把你射向地图中央。',
    '🏜️ QUICKSAND': '🏜️ 流沙',
    'The dark ringed patches pull you under. Go round.': '深色带圈的沙地会把你吸下去，绕开走。',
    '❄️ THIN ICE': '❄️ 薄冰',
    'The pale sheets crack if you stand on them. Do not stop.': '浅色冰面站久了会裂，别停下。',
    '🌌 LOW GRAVITY': '🌌 低重力',
    'Violet domes: you fall slowly. Jump.': '紫色穹顶里下落很慢，跳起来。',
    '🛢️ OIL FIRE': '🛢️ 油火',
    'Oil slicks make you slide. Shoot one and it burns.': '油渍会让你打滑，朝它开枪就会烧起来。',
    '🚀 LAUNCH COUNTDOWN': '🚀 发射倒计时',
    'When the siren goes the pad is a furnace. Use the pads to get up.': '警报一响，发射台就是火炉。用跳板上高台。',
    '🚀 LAUNCH IN 8': '🚀 8 秒后发射',
    'Get off the pad': '离开发射台',

    'Get up off the floor!': '离开地面！',
    '🌀 GRAVITY WELLS': '🌀 引力井',
    'Singularities pull everything in. Do not touch the middle.': '奇点会把一切吸进去，别碰中心。',
    '🪟 SHATTER': '🪟 碎裂',
    'Shoot the glass sheets: they break into shards that cut.': '打碎玻璃板，碎片会扎人。',
    '🌊 ROLLING SEA': '🌊 海浪摇晃',
    'The deck rolls. Everything drifts to the low side. Mind the edge.': '甲板在摇，一切都会滑向低的一边，小心边缘。',
    '🌿 STRANGLER VINES': '🌿 绞杀藤',
    'Dark green patches grab you. Shoot the bulb in the middle.': '深绿色的地块会缠住你，打中间的藤球。',

    '🎠 CAROUSEL': '🎠 旋转木马',
    'The carousel carries you round, then throws you off.': '旋转木马带你转圈，然后把你甩出去。',
    '🎥 FOG MACHINES': '🎥 烟雾机',
    'The vents let go now and then. You cannot see into the fog.': '喷口时不时喷烟，看不见烟雾里面。',

    '🎁 SLEIGH RUN': '🎁 雪橇送礼',
    'Presents fall every forty seconds. Wrapped is good. Black is coal.': '每四十秒掉一批礼物，包好的是好东西，黑色的是煤块。',
    'Listen for the bells': '听铃铛声',
    '🌀 SHIFTING WALLS': '🌀 移动的墙',
    'Walls rise out of the floor where the passages were. Orange floor = it is coming.': '原来是通道的地方会升起墙，地面变橙就是要升了。',
    '🌊 SPRINKLERS': '🌊 洒水器',
    'The pitch is wet and the jets shove. Nobody dies of it.': '草地是湿的，水柱会推人，不会致命。',
    '🌌 PORTALS': '🌌 传送环',
    'Step into a ring and come out of its twin.': '走进一个环，从它的另一个环里出来。',
    '✈️ AIR RAID': '✈️ 空袭',
    'Bomber formation inbound.': '轰炸机编队来袭。',
    'Get out of the red rings!': '离开红圈！',
    '🧊 TAKING WATER': '🧊 进水',
    'The water is rising. Wading is slow and cold. Go up.': '水在涨，蹚水又慢又冷，往高处去。',
    '🛒 CART RUSH': '🛒 购物车冲刺',
    'Loose trolleys run the long aisles. They shove, they do not kill.': '没人推的购物车在长通道里跑，会撞开你，不致命。',
    '🔦 SEARCHLIGHTS': '🔦 探照灯',
    'Live-fire perimeter.': '实弹警戒区。',

    'NIGHT MARKET': '夜市',
    'Hair': '发型',
    'Hairstyle': '发型样式',
    'Hair color': '发色',
    'Skin Default': '皮肤默认',
    'Turn preview': '旋转预览',

    'Pixel Spikes': '像素刺发',
    'Pixel Curtains': '像素中分',
    'Pixel Afro': '像素蓬松卷发',
    'Pixel Mohawk': '像素莫霍克',
    'Pixel Side Part': '像素侧分',
    'Short Crop': '短碎发',
    'Buzz Cut': '寸头',
    'Messy': '凌乱短发',
    'Side Swoop': '斜刘海',
    'Curls': '卷发',
    'Ponytail': '马尾',
    'Bald': '光头',
    'Lit vending machines restore 60 health and some ammo. Each machine recharges in 18 seconds.': '亮着的自动售货机能回 60 点血，还给一些弹药。每台用过以后要等 18 秒。',
    '🚧 TOLL LANES': '🚧 收费道',
    'Walk through a gate: it takes 10 health and gives you 8 seconds of speed.': '穿过收费门：扣 10 点血，换 8 秒加速。',

    '🪂 AIRDROP': '🪂 空投',
    'Full resupply inbound.': '完整补给即将抵达。',
    'A crate is coming down': '补给箱正在降落',
    'Full health, full magazine': '满血、满弹匣',
    '💣 NO MAN\'S LAND': '💣 无人区',
    'The red lights are mines. Walk round them — or do not.': '红灯就是地雷，绕过去，或者不绕。',
    '🚂 THE EXPRESS': '🚂 特快列车',
    'When the signals go red the express comes through the middle. Stay off the track.': '信号灯变红，特快列车就会从中间冲过，别站在铁轨上。',
    '🚂 EXPRESS': '🚂 特快列车',
    'Clear the middle track!': '离开中间铁轨！',
    'was caught in the hot seat': '被困在加血椅里',
    'was struck by their own lightning': '被自己的闪电劈中',
    'was flattened by a crate': '被货箱砸扁了',
    'burned in the wildfire': '被山火烧到了',
    'was impaled on a punji stake': '踩进了竹签陷阱',
    'was boiled by a geyser': '被间歇泉烫到了',
    'was swallowed by quicksand': '被流沙吞没了',
    'fell through the ice': '掉进了冰窟窿',
    'burned in an oil fire': '被油火烧到了',
    'was caught in the rocket exhaust': '被火箭尾焰喷到了',
    'was pulled into a singularity': '被吸进了奇点',
    'was cut to pieces by glass': '被玻璃碎片扎到了',
    'was strangled by vines': '被藤蔓缠倒了',
    'got coal in their stocking': '袜子里装了煤块',
    'was caught in the air raid': '被空袭炸到了',
    'drowned in the flooding': '在洪水里淹死了',
    'was run down by a shopping trolley': '被购物车撞倒了',

    'could not afford the toll': '付不起过路费',
    'stepped on a mine': '踩到了地雷',
    'was hit by the express': '被特快列车撞了',
    '⛽ FUEL {n}': '⛽ 燃油 {n}',
    '⛽ OUT OF FUEL': '⛽ 没油了',
    'OUT OF FUEL': '没油了',
    'OUT OF FUEL — RESPAWN TO REFILL': '没油了——复活以后又是满的',
    'The saw is dead until you respawn': '复活之前，这把电锯都用不了',

    // ── HUD / touch controls ─────────────────────────────────────────────────
    'HEALTH': '生命',
    '🎮 MODES': '🎮 模式',
    'PRIMARY': '主武器', 'SECONDARY': '副武器', 'MELEE': '近战', 'SUPPORT': '辅助',
    'RELOADING...': '换弹中…',
    'ACTIVE RELOAD': '极速换弹', 'JAMMED': '卡壳了', 'KILL RELOAD': '击杀补弹',
    '🎮 CONTROLS': '🎮 按键设置', '🎯 CROSSHAIR': '🎯 准星',
    'Move forward': '前进', 'Move back': '后退', 'Move left': '向左', 'Move right': '向右', 'Jump': '跳跃', 'Slide': '滑铲',
    'Crouch': '蹲下', 'Reload': '换弹', 'Ability / aim': '技能 / 瞄准', 'Interact / swap gear': '互动 / 换装备',
    'Primary weapon': '主武器', 'Secondary weapon': '副武器', 'Support item': '辅助道具',
    'Inspect weapon': '检视武器', 'Inspect weapon or item': '检视武器或道具', 'Quick melee': '快速近战', 'Quick chat': '快捷聊天', 'Comms wheel 1': '通讯轮盘 1',
    'SPACE': '空格', 'L-SHIFT': '左 Shift', 'R-SHIFT': '右 Shift', 'L-CTRL': '左 Ctrl', 'R-CTRL': '右 Ctrl', 'L-ALT': '左 Alt', 'R-ALT': '右 Alt',
    'Comms wheel 2': '通讯轮盘 2', 'Scoreboard': '计分板', 'PRESS A KEY…': '请按键…',
    'RESET ALL TO DEFAULT': '全部恢复默认', 'RESET TO DEFAULT': '恢复默认', 'SIZE': '大小', 'THICKNESS': '粗细',
    'CENTER GAP': '中心间隙', 'DOT SIZE': '圆点大小', 'OPACITY': '透明度', 'BLACK OUTLINE': '黑色描边',
    '💥 FLOATING DAMAGE': '💥 浮动伤害', 'FLOATING DAMAGE NUMBERS': '浮动伤害数字', 'NUMBER DURATION': '数字持续时间', 'POP ANIMATION SCALE': '弹出动画大小', 'COMBINE RAPID-FIRE DAMAGE NUMBERS': '合并连发伤害数字', 'SPECIAL RED NUMBERS ON ELIMINATION': '击杀时显示红色数字', 'WHICH DAMAGE SHOULD BE DISPLAYED?': '显示哪种伤害？', 'RAW DAMAGE': '原始伤害', 'EFFECTIVE DAMAGE': '有效伤害', 'RAW: 120 even if the target had 40 left. EFFECTIVE: 40.': '原始：就算目标只剩 40 血，也显示 120。有效：显示 40。',
    '💥 HITMARKER': '💥 命中标记', 'SHOW HITMARKER': '显示命中标记', 'HITMARKER SOUND VOLUME': '命中音效音量', 'DAMAGE NUMBERS': '伤害数字',
    'BODY': '身体', 'HEADSHOT': '爆头', 'ELIMINATION': '击杀',
    'KILLCAM (AFTER YOU DIE)': '击杀回放（阵亡后）', 'REPLAY': '回放', 'LIVE VIEW': '实时视角',
    'That key is reserved.': '这个键已被保留。',
    'Click a key, then press the new one. Esc cancels. Taking a key that is already in use swaps the two actions.': '点一个键，再按下新的键。按 Esc 取消。如果新键已经有别的用处，两个会互换。',
    'SCOREBOARD': '计分板', 'NAME': '名字', 'KILLS': '击杀', 'DEATHS': '阵亡', 'HP': '生命',
    'YOU DIED': '你阵亡了',
    'Respawning in 3s...': '3 秒后复活…',
    'Respawning in 2.5s...': '2.5 秒后复活…',
    'Select your loadout...': '选择装备…',
    'Waiting for round to end...': '等待本回合结束…',
    'Tiebreaker — eliminated!': '加时赛——你被淘汰了！',
    'Kills: {n}': '击杀：{n}',
    'SPAWN SHIELD': '出生保护',
    'ENEMY': '敌方', 'BASE': '基地', 'SECTOR 2': '区域 2', 'MID': '中线', 'SECTOR 4': '区域 4', 'ALLY': '我方',
    'WAVE {a}/{b}': '第 {a}/{b} 波',
    '{n} ENEMIES': '{n} 个敌人',
    'PREPARE': '准备',
    'SHOTS {a}  ·  HITS {b}  ·  ACC {c}%': '射击 {a}  ·  命中 {b}  ·  命中率 {c}%',
    'COINS: {n}': '金币：{n}',
    'SKIP': '跳过',
    'GET READY': '准备', 'GO!': '开始！',
    'FIRE': '开火', 'ADS': '瞄准', 'R': '换弹', 'SLIDE': '滑铲', 'CROUCH': '蹲', 'JUMP': '跳',
    'SWAP': '换装', 'DUEL': '约战', 'START': '开打',
    // ammo at the crosshair (#34)
    'LOW AMMO': '弹药不足', 'TAP ↻ TO RELOAD': '点 ↻ 换弹', 'PRESS {key} TO RELOAD': '按 {key} 换弹',
    'OUT OF AMMO · SWITCH WEAPON': '没子弹了 · 换把武器',
    // The Nexus (#35)
    'THE NEXUS · CHILL ZONE · NO DAMAGE': '枢纽大厅 · 休闲区 · 不计伤害',
    'LV {n}': '等级 {n}', 'WIN STREAK': '连胜', 'BEST {n}': '最高 {n}',
    '⚠ EDGE OF THE ARENA — TURN BACK': '⚠ 场地边缘——请返回',
    'No damage in the lobby — ⚔️ DUEL or 🎮 MODES to fight': '大厅里不会受伤 —— 点 ⚔️ 约战 或 🎮 模式 开打',
    // ⚔️ duel picker + end-screen rivals (#31)
    '⚔️ DUEL 1V1': '⚔️ 约战 1V1',
    'RECENTLY FOUGHT': '最近交过手', 'BEST RECORD': '战绩最好的',
    'UP FOR A FIGHT': '想打一架的', 'EVERYONE ({n})': '全部角色（{n}）',
    '1V1 · random arena · your current difficulty and loadout': '1V1 · 随机竞技场 · 你当前的难度和装备',

    'nemesis': '宿敌', 'top of the match': '本局最强', 'beat you last time': '上局赢了你',
    'killed you {n}x': '击杀你 {n} 次', 'you killed them {n}x': '你击杀他 {n} 次',
        '{n} kills on you': '击杀你 {n} 次', 'you got them {n}': '你击杀他 {n} 次', '{n} wins': '{n} 场胜利',
    'played with you': '一起打过',

    // ⚔️ challenging a real player in The Nexus (#46)
    'REAL PLAYERS HERE ({n})': '大厅里的真人玩家（{n}）',
    'Nobody else is in The Nexus right now — send a friend the link.': '枢纽大厅现在只有你——把链接发给朋友一起玩。',
    'CHALLENGE': '挑战', 'ACCEPT': '接受', 'DECLINE': '拒绝', 'CANCEL': '取消',
    '⚔️ Waiting for {name} · {n}s': '⚔️ 等 {name} 回应 · {n} 秒',
    '⚔️ {name} challenges you to a 1V1': '⚔️ {name} 向你发起 1V1 挑战',
    '⚔️ NO DUEL': '⚔️ 约战没成',
    '{name} said no': '{name} 拒绝了', "{name} didn't answer": '{name} 没有回应',
    '{name} left The Nexus': '{name} 离开了枢纽大厅', '{name} is already in a challenge': '{name} 正在另一场约战里',
    '⚔️ CHALLENGE WITHDRAWN': '⚔️ 对方撤回了挑战',
    'Your opponent left · no reward this time': '对手离开了 · 这局不发奖励',
    // several real players in a team match (#48)
    'The host left · no reward this time': '房主离开了 · 这局不发奖励',
    'Your host left — your team loses · no reward this time': '房主离开了——你们队判负 · 这局不发奖励',
    'The host left — you win · no reward this time': '房主离开了——你们队获胜 · 这局不发奖励',
    '🤝  MATCH OVER': '🤝  比赛结束',
    'TIME UP · a draw': '时间到 · 平局',
    'MELEE ': '近战', 'RANGE': '射程', 'USES': '次数',
    '↑ AUTO': '↑ 自动',
    '[HOLD]': '[按住]',
    'SPECTATING': '观战中',
    '🎬 KILLCAM · killed by {name}': '🎬 击杀回放 · 击杀者：{name}',
    'an enemy': '一名敌人',
    'SWITCHBLADE': '折叠刀枪',
    'KNIFE · melee · 50 dmg': '刀 · 近战 · 50 伤害',
    'PISTOL · ranged · 50 dmg': '手枪 · 远程 · 50 伤害',
    'CHARGED · 100 dmg': '已蓄力 · 100 伤害',
    '[E] swap mode': '[E] 切换形态',
    // match HUD strip
    'YOUR TEAM  {a}/{b}': '我方  {a}/{b}',
    '{a}/{b}  ENEMY': '{a}/{b}  敌方',
    'ALLY  {a}/{b}': '我方  {a}/{b}',
    'ALLY ◀': '我方 ◀',
    '▶ ENEMY': '▶ 敌方',
    'SHOTS {n}': '射击 {n}',
    'ACC {n}%': '命中率 {n}%',
    '❤️ {a}/{b} LIVES': '❤️ {a}/{b} 条命',
    '{n} PLAYERS ALIVE': '剩 {n} 人',
    'TIER {a}/{b}': '第 {a}/{b} 级',
    'KILLS {a}/{b}': '击杀 {a}/{b}',
    'PB {t}s': '最佳 {t} 秒',
    '🛡️ JUGG: {name}': '🛡️ 重装：{name}',
    'JUGGERNAUT': '重装战士',
    'YOUR KILLS: {n}': '你的击杀：{n}',
    '🧟 {n} INFECTED': '🧟 {n} 人被感染',
    'INFECTION': '感染',
    'BULLETS: {n}': '子弹：{n}',
    'KILLS: {n}': '击杀：{n}',
    '🎮 ARCADE': '🎮 街机',
    'YOU: {n} kills': '你：{n} 击杀',
    'TOP BOT: {n}': '最强机器人：{n}',
    // lobby / interact prompts
    '{icon} Press F to pilot {what} · HP {hp}': '{icon} 按 F 驾驶{what} · 生命 {hp}',
    'helicopter': '直升机', 'jeep': '吉普车',

    // ── Loadout ──────────────────────────────────────────────────────────────
    'SELECT LOADOUT': '选择装备',
    'SWAP LOADOUT': '更换装备',
    '📋 BEST LOADOUTS': '📋 推荐装备',
    'READY': '出发',
    'Auto in {n}s · tap any item to stay': '{n} 秒后自动出发 · 点装备可停下',
    'Auto in {n}s · click any item to stay': '{n} 秒后自动出发 · 点装备可停下',
    'FREE': '免费', 'STOCK': '默认', '✓ OWNED': '✓ 已拥有', '🧪 TRIAL': '🧪 试用', '🪖 ADMIN': '🪖 管理员',
    '· SKIN': '· 皮肤', 'SEMI': '半自动', 'REFILL AMMO': '补充弹药', 'REGEN': '回血',
    // weapon type labels on cards (the common ones; exotic combos keep their flavour name)
    'Compact SMG': '紧凑型冲锋枪', 'Bullpup Rifle': '无托步枪', 'Secondary · Machine Pistol': '副武器 · 冲锋手枪',
    'Assault Rifle': '突击步枪', 'Marksman Rifle': '精确射手步枪', 'Light Machine Gun': '轻机枪', 'Suppressed SMG': '消音冲锋枪', 'Double-Barrel Shotgun': '双管霰弹枪', 'Pump-Action Shotgun': '泵动霰弹枪',
    'Secondary · Service Pistol': '副武器 · 制式手枪', 'Secondary · Heavy Revolver': '副武器 · 重型左轮', 'Secondary · Burst Pistol': '副武器 · 点射手枪', 'Secondary · Suppressed Pistol': '副武器 · 消音手枪',
    'AR': '步枪', 'Burst AR': '点射步枪', 'Precision AR': '精准步枪', 'Battle Rifle': '战斗步枪', 'Marksman': '精确射手步枪',
    'SMG': '冲锋枪', 'SMG+': '冲锋枪+', 'LMG': '轻机枪', 'MG': '机枪', 'Shotgun': '霰弹枪', 'Sniper': '狙击枪', 'Heavy Sniper': '重型狙击枪',
    'Secondary': '副武器', 'Secondary+': '副武器+', 'Heavy': '重武器', 'Rocket': '火箭筒', 'Explosive': '爆炸物', 'Thrown': '投掷物',
    'Projectile': '抛射武器', 'Charge': '蓄力武器', 'Beam': '光束武器', 'Paintball': '彩弹枪', 'Joke Launcher': '搞笑发射器',
    'Melee': '近战', 'Heavy Melee': '重型近战', 'Reach Melee': '长柄近战', 'Punch': '拳击', 'Brass Knuckles': '指虎', 'Shield': '盾牌',
    'Throwable Melee': '可投掷近战', 'Lifesteal Melee': '吸血近战', 'Vampiric Melee': '吸血近战',
    'Heal': '治疗', 'Quick Heal': '快速治疗', 'Auto Heal': '自动治疗', 'Heal Drone': '治疗无人机', 'Utility': '道具', 'Teleport': '传送',
    'Resupply': '补给', 'Buff': '增益', 'Trap': '陷阱', 'Decoy': '诱饵', 'Magnet': '磁铁', 'Mobility': '机动', 'Drone': '无人机',
    'Stun': '眩晕', 'Launch': '弹射', 'Auto Turret': '自动炮塔', 'Admin': '管理员',

    'CHANGE LOADOUT': '更换装备',
    'LOADOUT UPDATED': '装备已更新',
    'Active next round': '下回合生效',

    // ── Match lobby ──────────────────────────────────────────────────────────
    '🏛️ MATCH LOBBY': '🏛️ 比赛大厅',
    '{rest} · WAITING FOR PLAYERS': '{rest} · 等待玩家', 'WAITING FOR PLAYERS': '等待玩家',
    'MAP: {m}': '地图：{m}',
    'RANDOM': '随机',
    'TEAM ALLY ({a}/{b})': '我方（{a}/{b}）',
    'TEAM ENEMY ({a}/{b})': '敌方（{a}/{b}）',
    'empty': '空',
    '{icon} {name} (YOU)': '{icon} {name}（你）',
    'Fill missing slots with bots': '用机器人补满空位',
    'SWITCH TEAM': '换队',
    '⏳ READY UP': '⏳ 准备',
    '✅ READY!': '✅ 已准备！',
    'LEAVE LOBBY': '离开大厅',

    'MATCH FOUND': '匹配成功',
    '🔎 Looking for a real opponent · {n}s': '🔎 正在找真人对手 · {n} 秒',
    '🤖 PLAY A BOT NOW': '🤖 直接打机器人',
    '🔎 Looking for more real players · {n}s': '🔎 正在找更多真人 · {n} 秒',
    '🤖 START WITH BOTS NOW': '🤖 直接带机器人开打',
    'The first real player to pick 1v1 plays you — or a bot does': '第一个选 1v1 的真人就是你的对手，没人来就打机器人。',
    '{n} player(s) · You are {team}{host}': '{n} 名玩家 · 你在{team}{host}',

    // ── End of match ─────────────────────────────────────────────────────────
    '🏆  VICTORY': '🏆  胜利',
    '💀  DEFEAT': '💀  失败',
    'VICTORY': '胜利', 'DEFEAT': '失败',
    'PLAY AGAIN': '再来一局',
    'CHANGE MODE': '换玩法',
    'BACK TO THE NEXUS': '回大厅', 'OPPOSING TEAM': '对方', 'YOUR TEAM': '我方',
    '{rest} · same loadout': '{rest} · 同一套装备', 'same loadout': '同一套装备',
    'Kills {k}  ·  Deaths {d}': '击杀 {k}  ·  阵亡 {d}',
    'Rounds  {a} – {b}': '回合  {a} – {b}',
    'Kills  Your Team {a}  ·  Enemy {b}  (goal {g})': '击杀  我方 {a}  ·  敌方 {b}（目标 {g}）',
    'Waves survived: {a}/3  ·  Enemies killed: {b}': '撑过 {a}/3 波  ·  击败敌人：{b}',
    'Your kills: {a}  ·  Top bot: {b}': '你的击杀：{a}  ·  最强机器人：{b}',
    'First to {n} rounds': '先赢 {n} 回合',
    'First to {n} round wins': '先赢 {n} 回合者胜',
    'TIME UP · Most kills wins': '时间到 · 击杀最多者胜',
    'TIME UP · Bot had more kills': '时间到 · 机器人击杀更多',
    'TIME UP · You had the most kills!': '时间到 · 你的击杀最多！',
    'TIEBREAKER — You fell first': '加时赛——你先倒下了',
    'TIEBREAKER — You survived!': '加时赛——你活下来了！',
    'KILL GOAL REACHED': '达到击杀目标',
    'FRONTLINE REACHED YOUR BASE': '战线被推到了我方基地',
    'FRONTLINE REACHED ENEMY BASE': '战线推到了敌方基地',
    'All defenders eliminated': '守军全部阵亡',
    'All enemy waves repelled': '打退了所有敌潮',
    '🏆 GUN GAME WIN · You climbed the ladder!': '🏆 枪王之路胜利 · 你爬到了最顶级！',
    '💀 {name} climbed the ladder first!': '💀 {name} 先爬到了顶级！',
    '💀 SPEEDRUN FAILED · {a}/{b}': '💀 速通失败 · {a}/{b}',
    '⏱️ SPEEDRUN COMPLETE · {rest}': '⏱️ 速通完成 · {rest}',
    '👑 LAST ONE STANDING!': '👑 最后的幸存者！',
    '🏆 ZOMBIES ELIMINATED': '🏆 丧尸全灭',
    '🧟 LAST HUMAN STANDING... not quite': '🧟 最后的人类……差一点',
    "🧟 INFECTED — You're a zombie now": '🧟 被感染了——你现在是丧尸',
    '💀 BETTER LUCK NEXT TIME': '💀 下次好运',

    // ── Announcements ────────────────────────────────────────────────────────
    'ROUND LIVE': '回合进行中',
    'ROUND STARTS IN {n}': '{n} 秒后开始下一回合',
    'BETWEEN ROUNDS': '回合间隙',
    'APPLY LOADOUT': '应用装备',
    'ROUND {n}': '第 {n} 回合',
    'MATCH START': '比赛开始',
    'First to {g} kills · {t}': '先拿 {g} 杀 · {t}',
    'Most kills in {t}': '{t} 内击杀最多者胜',
    'Push the battle line to their base!': '把战线推到对方基地！',
    'Defend the hill! Enemies incoming!': '守住山头！敌人来了！',
    'Hit the targets · No enemies!': '打靶 · 没有敌人！',
    '{n} players · 3 lives each · last alive wins': '{n} 名玩家 · 每人 3 条命 · 活到最后的赢',
    'ELIMINATED': '已淘汰',
    'FROZEN': '冻住了', 'You turned to ice': '你变成了冰块',
    'Killed by {name}': '被 {name} 击杀',
    'DRAW': '平局', 'Round replayed': '本回合重打',
    'YOUR TEAM WINS!': '我方获胜！', 'ENEMY WINS!': '敌方获胜！',
    'ROUND WIN!': '赢下本回合！',     'Score {a} – {b}': '比分 {a} – {b}',
    'TIMEOUT · HP {a} vs {b}': '超时 · 生命 {a} vs {b}',
    'TIMEOUT · Both at {a} HP': '超时 · 双方都是 {a} 生命',
    '⚔️ TIEBREAKER': '⚔️ 加时赛', 'No respawn · whoever dies first loses': '不能复活 · 谁先倒下谁输',
    'BASE CAPTURED!': '攻下基地！', 'Your team pushed to the enemy base!': '我方把战线推到了敌方基地！',
    'BASE LOST!': '基地失守！', 'Enemy pushed through to your base!': '敌人推进到了我方基地！',
    'INCOMING FIRE!': '炮火来袭！', 'Grenade barrage — take cover!': '手雷轰炸——快找掩体！',
    'WAVE 1': '第 1 波', '20 troops charging the hill!': '20 名士兵冲向山头！',
    'WAVE 2': '第 2 波', '20 more troops incoming!': '又来了 20 名士兵！',
    'FINAL WAVE': '最后一波', '50 troops — HOLD THE LINE!': '50 名士兵——守住防线！',
    'VICTORY!': '胜利！', 'The hill is defended! Operation successful!': '山头守住了！行动成功！',
    'BUNKERS LOST': '碉堡失守', 'All gunners eliminated!': '机枪手全部阵亡！',
    '🔫 GUN GAME': '🔫 枪王之路', 'Climb {n} weapon tiers · knife wins!': '一路升 {n} 级武器 · 用刀收尾获胜！',
    '1 bullet · 1-shot kill · refill on kill': '1 颗子弹 · 一枪毙命 · 击杀补子弹',
    '1000 HP · GAU-19 · kill them all': '1000 生命 · GAU-19 · 全部打倒',
    '{name} is the juggernaut!': '{name} 是重装战士！',

    // the Juggernaut rounds: one juggernaut (a bot, or you) against ten hunters
    'HUNTERS {a}/{b}': '猎手 {a}/{b}', '{a}/{b} JUGGERNAUT': '{a}/{b} 重装战士', '🛡️ ROUND {n} · {t}': '🛡️ 第 {n} 回合 · {t}',
    '🛡️ JUGGERNAUT · YOU': '🛡️ 重装战士 · 你', '🛡️ JUGGERNAUT · {name}': '🛡️ 重装战士 · {name}',
    'YOU are the juggernaut · {hp} HP, twice the size · ten hunters are coming': '你是重装战士 · {hp} 生命，体型两倍 · 十名猎手正在逼近',
    '{name} is the juggernaut · bring him down': '{name} 是重装战士 · 把他打倒',
    'The juggernaut is down · HUNTERS {a} – {b} JUGGERNAUT': '重装战士倒下了 · 猎手 {a} – {b} 重装战士',
    'No hunters left · HUNTERS {a} – {b} JUGGERNAUT': '猎手全灭 · 猎手 {a} – {b} 重装战士',
    'Time ran out · HUNTERS {a} – {b} JUGGERNAUT': '时间到 · 猎手 {a} – {b} 重装战士',
    'THE HUNTERS TAKE IT {a} – {b}': '猎手方胜出 {a} – {b}', 'THE JUGGERNAUT TAKE IT {a} – {b}': '重装战士方胜出 {a} – {b}',
    'Rounds  Hunters {a} – {b} Juggernaut': '回合  猎手 {a} – {b} 重装战士',
    'Zombies infect on hit · last human wins!': '丧尸打中就传染 · 最后的人类获胜！',
    'SR-X only · long-range chess match': '只有 SR-X · 远距离斗智',
    'Cream pies only · splat everyone · most pies wins!': '只有奶油派 · 糊所有人一脸 · 糊最多的赢！',
    'Kill {n} bots as fast as possible!': '尽快击败 {n} 个机器人！',
    '🏅 YOUR PB': '🏅 你的最佳成绩',
    '⚔️ FINAL TIER': '⚔️ 最后一级', 'Get a knife kill to win!': '用刀打倒一个就赢！',
    '⚠️ THREAT': '⚠️ 注意', '{name} reached tier {n}!': '{name} 升到了第 {n} 级！',
    '🧟 INFECTED': '🧟 被感染', '{name} turned!': '{name} 变成丧尸了！',
    '💔 LIFE LOST': '💔 少了一条命', '{a}/{b} lives remaining': '还剩 {a}/{b} 条命',
    '💀 ELIMINATED': '💀 已淘汰', "You're out of lives": '你的命用完了',
    '⚔️ DUEL': '⚔️ 约战',
    'A bot': '一个机器人', 'Someone': '有人',
    'RECOMBINED': '已合体', 'CHARGED': '已蓄力', 'Next shot: 100 dmg': '下一发：100 伤害',
    '⚔️ SKEWERED': '⚔️ 串起来了',
    '💚 HEAL GUN': '💚 治疗枪',
    'ADRENALINE': '肾上腺素', '{x}× speed · faster reload': '{x} 倍速度 · 换弹更快',
    'TRIPWIRE SET': '绊线已布置',
    'DECOY DEPLOYED': '诱饵已放出',
    'MAGNET MINE': '磁力地雷', '{n}m pull radius': '吸引半径 {n} 米',
    'ORBITAL STRIKE INCOMING': '轨道打击来袭',
    'GUARDIAN DRONE': '守护无人机',
    '⚡ TESLA COIL': '⚡ 特斯拉线圈', '{n}s · zaps nearby enemies': '{n} 秒 · 电击附近的敌人',
    '🐝 BEE JAR': '🐝 蜜蜂罐', '{n}s · the bees are angry': '{n} 秒 · 蜜蜂很生气',
    'LAND MINE ARMED': '地雷已布设', '{n} dmg + launch': '{n} 伤害 + 炸飞',
    '🔨 GLASS BROKEN': '🔨 玻璃碎了',
    '💡 LIGHT OUT': '💡 灯灭了', '{n}% brightness': '亮度 {n}%',
    '☢️ REACTOR DESTROYED': '☢️ 反应堆被炸毁', '12 m AOE explosion!': '12 米范围大爆炸！',
    'BARREL BOOM': '油桶爆炸', '7 m AOE explosion!': '7 米范围爆炸！',

    '🚨 LIGHTS OUT': '🚨 停电了',
    '🎭 CHANDELIER!': '🎭 吊灯掉下来了！',

    'No spears left this life': '这条命的长矛用完了',
    '💣 C4 PLACED': '💣 C4 已放置', 'Press E to detonate': '按 E 引爆',
    '💣 CLAYMORE ARMED': '💣 阔剑地雷已布设', 'Front-facing trap': '朝前的陷阱',
    '🛰️ PREDATOR UAV': '🛰️ 捕食者无人机', '{n}s · enemies revealed': '{n} 秒 · 敌人全部现形',
    '📦 CARE PACKAGE': '📦 空投补给', 'Walk to the box for a random buff': '走到箱子旁边拿随机增益',
    '☢️ TACTICAL NUKE INBOUND': '☢️ 战术核弹来袭', '🚁 CALL HELICOPTER': '🚁 呼叫直升机',
    '🚁 ATTACK HELICOPTER': '🚁 武装直升机',
    '🚁 NO HELICOPTER': '🚁 呼叫失败',
    'Get into a match first': '请先进入对局',
    'Hold click for both guns · WASD fly · Space up · Ctrl down · F exit': '按住鼠标双机枪开火 · WASD 飞行 · 空格上升 · Ctrl 下降 · F 离开',
    'Hold FIRE for both guns · stick to fly · JUMP up · CROUCH down · EXIT to leave': '按住开火双机枪射击 · 摇杆飞行 · 跳跃上升 · 蹲下下降 · 退出离开',
    '🚁 REARMING…': '🚁 装弹中……',
    '{n}s · get out of the red ring': '{n} 秒 · 快跑出红圈',
    'NANO SHIELD': '纳米护盾',
    'BOUNCE PAD': '弹跳板', 'Launches up at {n} m/s': '以每秒 {n} 米的速度弹起',
    '👑 THE CHAOS EMPEROR': '👑 混乱皇帝', 'Traffic Cone Republic salutes you': '雪糕筒共和国向你致敬',
    'they walk among us': '它们就在我们身边',
    'CHAOS UNLEASHED': '混乱释放',
    '💀 EVERYBODY DIES': '💀 全员阵亡', 'Admin nuke deployed': '管理员核弹已投放',
    '❤️ FULL HEAL': '❤️ 回满血', '📦 AMMO REFILLED': '📦 弹药已补满',
    'ROUND WON': '赢下本回合', 'All enemies eliminated': '敌人全部消灭',

    // ── Settings & its panels ────────────────────────────────────────────────
    '⚙ SETTINGS': '⚙ 设置',
    'LANGUAGE': '语言',
    'SHOW FPS': '显示帧率', 'AUTO RELOAD': '自动换弹', 'ADS MODE': '瞄准方式',
    'LOOK SENSITIVITY': '滑屏灵敏度', 'MOUSE SENSITIVITY': '鼠标灵敏度',
    'BUTTON SIZE': '按钮大小', 'SMALL': '小', 'NORMAL': '中', 'BIG': '大',
    'ON': '开', 'OFF': '关',
    'CAMERA SHAKE': '镜头晃动', 'SCREEN EFFECTS': '屏幕特效',
    'AMBIENT SOUND': '环境音', 'ENEMY FOOTSTEPS': '敌人脚步声', 'Empty both guns forward · a wild spray': '双枪向前清空弹匣 · 狂乱扫射', 'Hear other people\'s footsteps, from the side they are on: louder when they run, quieter crouched, muffled through walls.': '听见其他人的脚步声，能分辨方向：跑动更响，蹲行更轻，隔墙会变闷。', 'WEATHER & PARTICLES': '天气与粒子', 'PLAYER-MADE SKINS': '玩家自制皮肤', 'See the skins other players have painted themselves. Turn off to see everyone in the standard skins.': '显示其他玩家自己画的皮肤。关闭后所有人都显示为标准皮肤。', 'DESIGN YOUR OWN SKIN': '设计你自己的皮肤', 'Blown sand, snow, ash and rain in the air. Turn off if the game runs slow.': '空气中的风沙、雪、灰烬和雨。游戏卡顿时可以关掉。',
    'Tweak the muzzle blast on every gun. Saved per device.': '调整所有枪的开枪声音，只保存在这台设备上。',
    'PITCH': '音调', 'ATTACK (snap)': '起音（清脆）', 'BODY (boom)': '厚度（轰鸣）', 'DURATION': '时长',
    '🔫 TEST': '🔫 试听', 'RESET': '重置',
    '🎮 TOUCH CONTROLS ›': '🎮 触屏按键 ›', '🎮 TOUCH CONTROLS': '🎮 触屏按键', 'BUTTON OPACITY': '按钮透明度', 'JOYSTICK SIZE': '摇杆大小', 'CROUCH BUTTON': '蹲下按钮',
    'Tap to crouch, tap again to stand. JUMP also stands you up.': '点一下蹲下，再点一下站起。按跳跃也会站起来。', 'Crouched only while your finger is on it.': '手指按住时才蹲下。',
    'Drag a slider and this window fades so you can watch the buttons change. Saved on this device.': '拖动滑块时这个窗口会变淡，方便你看按钮的变化。只保存在这台设备上。',
    '✋ MOVE BUTTONS': '✋ 移动按钮', '✋ DRAG A BUTTON TO MOVE IT': '✋ 拖动按钮来移动它', 'DONE': '完成', 'Put every touch control back the way it came?': '把所有触屏按键恢复成默认设置吗？',
    'Toggle each aid on or off. Saved per device. Works against bots and other players in a match.': '每一项都能单独开关，只保存在这台设备上。比赛里对机器人和真人都有效。',
    'AIM ASSIST': '瞄准辅助', 'AIM BOT': '自动锁定', 'AUTO SHOOT': '自动开火', 'AI AIM': 'AI 预判',
    'Opponent on screen → view drifts to their body at 5°/s.': '对手出现在屏幕上 → 视角以每秒 5° 慢慢移向对方。',
    'Opponent on screen 0.2s → snaps to them at 50°/s.': '对手出现 0.2 秒 → 以每秒 50° 直接锁定。',
    'Crosshair on an opponent for 0.01s → fires on its own. Turn OFF if you want to pull the trigger yourself.': '准星对准对手 0.01 秒 → 自动开枪。想自己扣扳机就关掉。',
    'Red dot predicts where the opponent moves next — your call whether to trust it.': '红点预判对手下一步会去哪——信不信由你。',
    '✕ CLOSE': '✕ 关闭',

    // ── Shop ─────────────────────────────────────────────────────────────────

    '💼 BUNDLES': '💼 礼包', '🎛️ ABILITIES': '🎛️ 技能', '🔫 PRIMARY': '🔫 主武器', '🔫 SECONDARY': '🔫 副武器',
    '⚔️ MELEE': '⚔️ 近战', '🧰 UTILITY': '🧰 道具', '📦 CHESTS': '📦 宝箱', '🎡 WHEEL': '🎡 转盘', '✨ UPGRADES': '✨ 升级',
    'BUY · {p}': '购买 · {p}',
    'TRIAL · {p}': '试用 · {p}',
    'OPEN': '打开', 'ACTIVE': '生效中', '✓ ACTIVE — {n} min left': '✓ 生效中——还剩 {n} 分钟',
    'You have:': '你有：',
    '{kind} CHEST': '{kind}宝箱',
    '🟣 RARE': '🟣 稀有', '📦 COMMON': '📦 普通',
    '🪖 ADMIN PASS · 10 MINUTES': '🪖 管理员通行证 · 10 分钟',

    'BUY {p}': '购买 {p}', 'UNLOCK': '解锁',

    '{a} frags': '{a} 碎片', '{a} donuts': '{a} 甜甜圈', '5% chance of a free weapon': '5% 概率白送一把武器',

    'Total: {a}/{b}': '总计：{a}/{b}',

    'No ability': '无技能',
    'This weapon aims and shoots. That is the whole trick.': '这把武器就是瞄准、开枪，没有别的花样。',
    '🎁 FREE SPIN': '🎁 免费转一次', 'SPIN · {p}': '转一次 · {p}',

    '🧩 +{n} fragments!': '🧩 +{n} 碎片！', '🧩 +{n} fragments': '🧩 +{n} 碎片',
    '{icon} +{n} donuts': '{icon} +{n} 甜甜圈',
    'MAXED': '已满级',

    'EQUIP': '装备', '✓ EQUIPPED': '✓ 已装备',
    '{a}/{b} owned': '已拥有 {a}/{b}', 'save {s} (was {w})': '省 {s}（原价 {w}）',
    // bundle blurbs (the bundle names are product names and stay)

    'Minigun · GL · machine revolver': '转管机枪 · 榴弹发射器 · 机关左轮',

    'Get up close and stay there': '贴身肉搏到底',

    'Burn it all down': '全部烧光',

    'Send them flying': '把他们打飞',

    'DMG': '伤害', 'HEAL': '治疗',
    'DMG {n}': '伤害 {n}', 'MAG {n}': '弹匣 {n}', 'RANGE {n}': '射程 {n}', 'USES {n}': '次数 {n}',
    'HEAL {n}': '治疗 {n}', 'BLINK {n}': '闪现 {n}', '{n}/s': '{n}/秒', '{n} kills': '{n} 击杀', 'TRIAL {p}': '试用 {p}',
    'Log in first.': '请先登录。',
    'This case is closed: its skins are archived. Unopened cases are kept.': '这个皮肤箱已关闭：里面的皮肤已封存。没开的箱子会保留。',
    'Please log in first.': '请先登录。',

    'Not enough donuts.\nNeed {a} · You have {b}': '甜甜圈不够。\n需要 {a} · 你有 {b}',

    'Buy "{w}" for {p}?\n\nYou have {n} donuts.': '花 {p} 买「{w}」吗？\n\n你有 {n} 个甜甜圈。',
    'Trial "{w}" for {p} (one match only)?': '花 {p} 试用「{w}」吗？（只限一局）',
    'You already own every item in this bundle!': '这个礼包里的东西你全都有了！',

    'Open skin cases in The Nexus. It is more dramatic there.': '去枢纽大厅开皮肤箱，那里更有气氛。',

    'You already have an active Admin Pass — {n} min left.': '你的管理员通行证还在生效——还剩 {n} 分钟。',
    'Need {a} · You have {b} donuts': '需要 {a} · 你有 {b} 个甜甜圈',

    'Buy a {t} chest for {p}?': '花 {p} 买一个 {t} 宝箱吗？',

    'That item has no fragment cost.': '这个物品不能用碎片兑换。',
    'Need {a} fragments · You have {b}': '需要 {a} 碎片 · 你有 {b}',
    'Unlock "{w}" for {n} fragments?': '花 {n} 碎片解锁「{w}」吗？',
    'Max level ({n}) reached for that stat.': '这一项已经升到最高级（{n}）。',
    'Enter unlock code:': '输入兑换码：',
    '⚠️ You already have "{item}" unlocked.': '⚠️ 你已经解锁过「{item}」了。',
    '✅ UNLOCKED: {item}\n\nTotal admin items: {n}': '✅ 已解锁：{item}\n\n管理员物品总数：{n}',
    'Your browser does not support canvas video capture.': '你的浏览器不支持录制画面。',

    'This replay is favorited. Delete anyway?': '这段回放已收藏，还要删除吗？',

    // ── Skins / cases / kill log ─────────────────────────────────────────────
    '🎨 GUN SKINS ': '🎨 枪械皮肤',
    '🎨 COLOUR THEMES': '🎨 配色主题',
    '🔫 WEAPON MODELS': '🔫 武器模型',
    '🔪 MELEE MODELS': '🔪 近战模型',
    'MELEE SKINS': '近战皮肤',
    'One pick applies to every gun. Country themes use real national flags; the German theme is the Iron Cross military mark (no Nazi imagery).': '选一次，所有枪都生效。国家主题用的是真实国旗；德国主题用的是铁十字军徽（不含纳粹标志）。',

    'These replace the weapon itself, not its colour. Same damage, same reach, same ability — a different object in your hand. 🔒 ones draw with an animation and pull from Gen 2.': '这些换的是武器本身，不是颜色。伤害、攻击距离、技能都一样——只是手里换了个东西。🔒 的那几把拔出来时会演一段动画，要从第二代箱里抽。',
    // character skins (names stay)
    'Balaclava, goggle band, amber-tipped mag pouches.': '头套、护目镜带、橙头弹匣袋。',
    'Olive kit, goggles pushed up, face uncovered.': '橄榄绿装具，护目镜推到头盔上，露脸。',
    'Navy armour behind a full clear face shield.': '藏青护甲，前面一整块透明防暴面罩。',
    'Sand helmet, amber goggles, shemagh over the face.': '沙色头盔、琥珀色风镜、头巾裹住整张脸。',
    'Three blacks and two green tubes. Nothing else.': '三种黑，加两根绿色夜视管，没别的。',
    'Welded plate with a slit, lit red from inside.': '焊死的钢板，只留一条缝，里面透出红光。',
    'Operator': '突击手', 'Soldier': '士兵', 'Riot': '防暴', 'Desert Recon': '沙漠侦察', 'Night Ops': '夜战', 'Juggernaut': '重装',

    'Dark jacket + red bandana. Has patience.': '深色夹克 + 红头巾。很有耐心。',

    'Soft green cap. Default loadout enjoyer.': '软软的绿帽子。默认装备爱好者。',

    "👑 The match's top fragger wears the crown.": '👑 本局击杀最多的人戴王冠。',
    '📦 SKIN CASE GEN 1': '📦 第一代皮肤箱',

    'You have not pulled that skin yet. Open Gen 1 cases in The Nexus.': '你还没抽到这个皮肤。去枢纽大厅开第一代皮肤箱吧。',
    '🎬 SKIN CASE GEN 2 · ENTRANCES': '🎬 第二代皮肤箱 · 出场动画',
    'Every skin that plays an animation when you draw it: crystals assembling into an AK, a balisong flipping open, a knife falling out of a black hole. Cases always deal a skin you do not own yet — the Rainbow AK is the one that almost never comes.': '所有拔出来会演一段动画的皮肤都在这里：水晶碎片拼成一把 AK、蝴蝶刀甩开、小刀从黑洞里掉出来。每个箱子都会先给你还没有的皮肤——彩虹 AK 是那个几乎永远抽不到的。',

    '📦 GEN 1 CASE': '📦 第一代箱', '📦 GEN 2 CASE': '📦 第二代箱',
    'Buy one Skin Case Gen 1 for {p}?\n\nOpen it in The Nexus to reveal one cosmetic skin.': '花 {p} 买一个第一代皮肤箱吗？\n\n在枢纽大厅打开，能开出一个外观皮肤。',
    'Buy one Skin Case Gen 2 for {p}?\n\nOpen it in The Nexus to reveal one cosmetic skin.': '花 {p} 买一个第二代皮肤箱吗？\n\n在枢纽大厅打开，能开出一个外观皮肤。',

    'FFA Legend skins are earned in FFA: deal 1,000,000 damage or win 5,000 FFA matches.': '混战传奇皮肤只能在混战里赢到：打出 1,000,000 点伤害，或赢 5,000 场混战。',
    '{a} / 1,000,000 FFA damage · or · {b} / 5,000 FFA wins': '混战伤害 {a} / 1,000,000 · 或 · 混战赢了 {b} / 5,000 场',
    '🔥 FFA LEGEND UNLOCKED — the Legend skins are yours': '🔥 混战传奇解锁了——传奇皮肤归你了',
    '🧟 ZOMBIE TOWER ESCAPED — new skin unlocked': '🧟 逃出丧尸塔 —— 新皮肤已解锁',
    'Equip it in the weapon skins panel': '在武器皮肤面板里装备它',
    'Escape the Zombie Tower to get this one.': '逃出丧尸塔才能获得这一款。',
    'You have not earned that skin yet. Escape the Zombie Tower to get it.': '你还没有获得这款皮肤。逃出丧尸塔就能拿到。',
    'NEW SKIN UNLOCKED': '解锁新皮肤',

    'Mystery Skin': '神秘皮肤',
    'A thing happened.': '发生了点什么。',
    'OK': '好的', 'Cancel': '取消',
    // ── the donut store (real money) ──
    '💳 GET DONUTS': '💳 买甜甜圈',
    'Donuts for real money. Everything they buy is cosmetic or a weapon unlock — nothing here makes you harder to kill.': '用真钱买甜甜圈。买到的都是外观或武器解锁——没有任何一样能让你更难被打死。',
    'Ask whoever owns the card before you buy anything.': '买之前先问过卡的主人。',
    'Payment is handled by Stripe; this game never sees your card.': '付款由 Stripe 处理，这个游戏看不到你的卡。',
    'REFRESH BALANCE': '刷新余额',
    'Payment cancelled. Nothing was charged.': '付款已取消，没有扣钱。',
    'the donut store is not switched on': '甜甜圈商店还没开',
    'could not start the payment': '没能开始付款',
    'payment provider refused': '支付服务拒绝了这笔交易',
    'could not reach the payment provider': '连不上支付服务',
    // ── passwords ──
    'Password needs at least 8 characters.': '密码至少要 8 个字符。',
    'Password is too long (200 characters max).': '密码太长了（最多 200 个字符）。',
    'Password cannot start or end with a space.': '密码开头和结尾不能是空格。',
    'That is one of the most guessed passwords in the world. Pick another.': '这是全世界最常被猜到的密码之一，换一个吧。',
    'That is one character held down. Pick something else.': '这是一个键按住不放，换一个吧。',
    'That is a straight run across the keyboard. Pick something else.': '这是键盘上连着的一串，换一个吧。',
    'Password cannot contain your username.': '密码里不能包含你的用户名。',
    'That is the password you already have.': '这就是你现在的密码。',
    '🔐 CHANGE PASSWORD': '🔐 修改密码',
    'New password (8+ characters, not your name):': '新密码（至少 8 个字符，不能包含你的名字）：',
    'Type it once more:': '再输入一次：',
    'Those two did not match.': '两次输入不一样。',
    '✅ Password changed. This device is signed in with the new one.': '✅ 密码已修改，这台设备已用新密码登录。',
    'Guest profiles have a random password this device keeps for you — there is nothing to change. Sign in with a nickname and a password to get a real account.': '游客档案用的是这台设备帮你保管的随机密码，没什么可改的。用昵称加密码登录才能拿到正式账号。',
    // killcam (#42)
    "KILLER'S VIEW": '击杀者视角', 'BEHIND THE KILLER': '击杀者身后', 'SIDE VIEW': '侧面视角', 'SLOW MOTION': '慢动作', 'SKIP ▶▶': '跳过 ▶▶',
    // names + sign-in (#38, #39)
    '"{name}" is taken — try {s}, or type another': '「{name}」已被使用 —— 试试 {s}，或者换一个',
    '"{name}" is taken — pick another nickname': '「{name}」已被使用，换一个昵称吧',
    'This account just signed in on another device, so this one has been signed out.': '这个账号刚在另一台设备上登录，这里已经下线。',
    '🚪 LOG OUT': '🚪 退出登录',
    'As admin, you always wear the crown.': '你是管理员，王冠永远戴在你头上。',
    '📹 KILL LOG ': '📹 击杀记录',
    'No kills recorded yet — go get some!': '还没有击杀记录——快去打几个！',

    '🎬 SAVE CLIP': '🎬 保存片段',
    '● REC…': '● 录制中…',
    'Killer': '击杀者', 'Victim': '被击杀者', 'You': '你',
    // ── Character chat (chat.js; the messages themselves are never touched) ──────────────
    'SEND': '发送',

    'Message {name}...': '给 {name} 发消息…',
    '👥 GROUP CHAT': '👥 群聊',

    'They have no new ideas today, so they only say their favorite lines.': '他们今天没有新点子，只会说自己的口头禅。',
    '⚔️ Teammate': '⚔️ 当队友', '✓ Teammate': '✓ 队友', '💀 Opponent': '💀 当对手', '✓ Opponent': '✓ 对手', '{name} removed from the enemy roster.': '{name} 不再是你的对手。',
    // what it says under their names, and their own lines (spoken when the AI does not answer)
    'The Chaos Emperor': '混乱皇帝', 'Trust me.': '相信我。', "It wasn't me. It was DEFINITELY not me.": '不是我干的。绝对不是我。', 'I am, statistically, the greatest.': '从数据上看，我是最棒的。', 'Chaos? I prefer "spontaneous genius."': '乱来？我管这叫“天才的灵感”。', 'Everything is going exactly as I planned. Probably.': '一切都在我的计划里。大概吧。', "Bow before the crown. Or don't. I'll allow it.": '向王冠鞠躬。不鞠也行，我批准了。',
    'Wins by accident': '总是不小心就赢了', "I didn't even do anything.": '我什么都没干啊。', 'Wait... I won AGAIN? How??': '等等……我又赢了？怎么赢的？？', 'I just kinda stood there, honestly.': '说真的，我就站在那儿。', 'My lucky clover did all the work.': '都是我的幸运草干的。', 'Was that supposed to happen? Neat.': '刚才那个是正常的吗？真不错。', "Sorry! I really didn't mean to clutch that.": '对不起！我真不是故意赢的。',
    'Chess genius, always suffering': '象棋天才，天天受气', 'Twenty-three moves ahead.': '我已经想到后面二十三步了。', 'I predicted you would say that.': '我早就料到你会这么说。', 'This was decided four turns ago.': '四步之前就定了。', 'You are playing checkers. I am playing 4D chess.': '你在下跳棋，我在下四维象棋。', 'Calculated. Down to the millisecond.': '全算好了，精确到毫秒。', 'Resign now and save us both the time.': '现在认输吧，大家都省时间。',
    'Fast, cool, sarcastic': '又快又酷，嘴不饶人', 'Missed me.': '没打着。', 'Too slow~': '太慢啦～', 'Were you aiming AT me? Adorable.': '你刚才是在瞄我吗？真可爱。', "Blink and I'm gone.": '眨个眼我就不见了。', "Catch me. Oh wait — you can't.": '来抓我呀。哦对，你抓不到。', 'I was never even there. 😏': '我根本就不在那儿。😏',
    'Acquires everything': '什么都想“获取”', 'Target acquired.': '目标已锁定。', 'Beep. Threat assessment: low.': '哔。威胁等级：低。', 'Processing... processing... you lose.': '计算中……计算中……你输了。', 'Affirmative.': '收到。', 'My win-rate is now non-zero. Concerning for you.': '我的胜率已经不是零了。你该担心了。', 'Initiating sarcasm subroutine. Nice shot. (It was not.)': '启动讽刺程序。好枪法。（并不好。）',
    'Loud, and never at fault': '嗓门大，从不怪自己', "THAT'S NOT FAIR!": '这不公平！', 'THE HITBOXES ARE BROKEN!': '判定坏了！', 'LAG! IT WAS LAG! 100% LAG!': '卡！是网卡！百分之百是网卡！', 'HOW did that not hit?!': '这都没打中？！', 'THIS GAME IS RIGGED AGAINST ME.': '这游戏就是针对我！', "I'M NOT MAD. YOU'RE MAD.": '我没生气！你才生气！',
    'A duck': '一只鸭子', 'Quack.': '嘎。', 'Quack quack.': '嘎嘎。', '...quack?': '……嘎？', 'Quack. (That was an insult.)': '嘎。（这句是骂你。）', 'QUACK!': '嘎！！', 'quack 🦆': '嘎 🦆',
    'Tired of healing you': '给你治伤治累了', 'Stop dying.': '别再倒下了。', 'I literally cannot heal that fast.': '我真的治不了那么快。', "Hold still — I'm WORKING here.": '别动，我正忙着呢。', 'You have 3 HP and zero awareness.': '你只剩 3 滴血，还一点都没发现。', 'Need a medic? You ALWAYS need a medic.': '要医生吗？你一直都要医生。', "I'm a healer, not a miracle worker.": '我是医生，不是神仙。',
    'Never misses, and knows it': '从不打偏，自己也知道', "Miss? Couldn't be me.": '打偏？不可能是我。', 'One shot. One kill. Every time.': '一枪一个，次次都是。', "I don't miss. I redistribute.": '我没打偏，我只是重新分配了子弹。', "Headshot. You're welcome.": '爆头。不用谢。', 'Aim is a personality trait.': '枪法准是一种性格。',
    "King Chaos's biggest fan": 'King Chaos 的头号粉丝', 'This will be hilarious.': '这下好玩了。', 'Oops, did I do that? Tee hee.': '哎呀，是我弄的吗？嘻嘻。', 'Watch this go horribly wrong 😈': '看好了，马上要出大事 😈', 'Chaos is just comedy with extra steps.': '混乱就是多绕几步的喜剧。', 'I set EVERYTHING on fire. On purpose.': '我把所有东西都点着了。故意的。',
    'Things break nearby': '走到哪儿坏到哪儿', "That wasn't supposed to happen.": '不该是这样的。', 'Huh. Weird. Anyway.': '咦，怪了。算了。', 'I swear it worked in practice.': '我发誓，练习的时候是好的。', "Murphy's Law is my best friend.": '越怕出错越出错，说的就是我。', 'Define "supposed to."': '什么叫“应该”？',
    'Presses every button': '见到按钮就按', "Let's see what happens.": '看看会怎么样。', 'I pressed the button. All of them.': '我按了按钮。全按了。', 'Curiosity never killed ME.': '好奇心又没害死我。', "What's the worst that could happen? 📦": '还能坏到哪儿去？📦', 'Open it. OPEN IT.': '打开它。快打开！',
    'Sets things on fire by accident': '老是不小心点着火', 'Oops.': '哎呀。', "That wasn't supposed to explode. But cool.": '那个本来不会炸的。不过挺酷。', "My bad. Everything's on fire now.": '怪我。现在全着火了。', 'Oops. Again. 🔥': '哎呀，又来了。🔥', 'I regret nothing. Mostly.': '我不后悔。基本上。',
    'Breaks every rule': '什么规矩都不守', 'Trust the process.': '相信过程。', 'Rules? Never heard of them.': '规则？没听说过。', 'Burn the meta. Build a new one.': '把老套路全扔了，换新的。', 'The process IS chaos. Trust it.': '过程就是一团乱。相信它。', 'No gods, no metas. 🏴': '没有套路，也没有老大。🏴',
    'All business': '只办正事', 'Calculated.': '都算好了。', 'Within acceptable parameters.': '在允许的范围内。', 'I do not "play." I execute.': '我不是在“玩”，我是在执行。', 'Emotion is a debuff.': '情绪会让你变弱。', 'Already accounted for.': '早就考虑到了。',
    'Mostly asleep': '多半在睡觉', 'Sorry, I was changing my music.': '不好意思，刚才在换歌。', 'Zzz... huh? Did we win?': 'Zzz……啊？我们赢了吗？', 'brb tea': '去倒杯茶，马上回来', 'wait the match started?': '等等，已经开始了？', 'I top-fragged while AFK. Iconic.': '我人都不在，还是第一名。厉害吧。',
    'Says no': '只会说不', 'No.': '不。', 'Nope.': '不行。', 'Absolutely not.': '绝对不行。', 'Have you tried: no?': '你试过说“不”吗？',
    'More bullets, less aim': '子弹多，瞄得少', 'Minigun solves everything.': '没有机枪解决不了的事。', 'MORE BULLETS = MORE SKILL.': '子弹越多，技术越好！', 'Who needs aim when you have AMMO?': '有子弹，谁还要瞄准？', 'Spray. Pray. Repeat.': '扫射，祈祷，再来一遍。', 'Skill is just a brrrrrt away.': '离高手只差一阵“突突突”。',
    'Loves fire too much': '太喜欢火了', 'MORE FIRE!': '火再大点！', 'BURN IT ALL! 🔥': '全烧了！🔥', "Is it hot in here or is that just me? It's me.": '是这儿热，还是我热？是我。', 'FIRE FIXES EVERYTHING.': '火能解决一切。', 'I love the smell of respawns in the morning.': '我就爱早上复活的味道。',
    'Fixes it, or breaks it': '能修好，也能弄坏', 'I can fix this... or break it.': '我能修好它……也能弄坏它。', '50/50 odds, honestly.': '说实话，一半一半。', 'Have you tried turning the enemy off?': '你试过把敌人关掉重启吗？', "It's not a bug, it's a feature.": '这不是毛病，是特色。', 'I built a turret. It hates me too.': '我造了个炮塔，它也讨厌我。',
    'The smartest robot': '最聪明的机器人', 'Probability calculated.': '概率已算好。', 'Outcome: 0.04% favorable for you.': '结果：你有 0.04% 的机会。', 'Beep boop. Recalculating your doom.': '哔哔。正在重新计算你会怎么输。', 'Logic dictates you flee.': '按道理，你该跑了。', "I am Bot-47's smarter cousin.": '我是 Bot-47 更聪明的表亲。',
    'The kindest one here': '这儿最善良的', 'Juice for you!': '给你果汁！', 'Stay hydrated, soldier! 🧃': '记得喝水，战士！🧃', 'Apple or grape? You get GRAPE.': '苹果还是葡萄？给你葡萄。', '+10 HP and a smile!': '加 10 滴血，再送一个微笑！', 'Juice solves more than minigun. Fight me.': '果汁比机枪管用，不服来战。',
    'Silent and spooky': '不说话，有点吓人', '*silent staring*': '*静静地盯着你*', 'boo.': '吓！', "(Ghost is typing... no he isn't.)": '（Ghost 正在输入……没有。）',
    'A reckless daredevil': '胆子太大', 'Watch this.': '看好了。', "It'll PROBABLY be fine. ☢️": '大概不会有事。☢️', 'Hold my plutonium.': '帮我拿一下这个会发光的桶。', 'Safety third!': '安全第三！', 'I glow in the dark now. Worth it.': '我现在晚上会发光，值了。',
    'Writes books about everything': '什么事都写成书', 'It is written.': '书上早就写了。', 'The prophecy foretold your defeat.': '预言说过你会输。', 'Ah, this references Patch 0.3, of course.': '啊，这说的当然是 0.3 版的事。', 'Allow me to read you 40 pages of backstory.': '让我给你念四十页背景故事。', 'Knowledge is power. Also a debuff to fun.': '知识就是力量，也会让人不好玩。',
    'Slow, and never stops': '慢，但从不停下', 'Slow but unstoppable.': '慢，但是谁也挡不住。', 'I will arrive. Eventually. 🐢': '我会到的。总会到的。🐢', 'You cannot rush perfection.': '完美急不来。', 'Tank meta never dies. Neither do I.': '肉盾永远不过时，我也是。', 'Two hours later: I have moved 3 feet.': '两小时以后：我走了一米。',
    'Immune to stress': '什么都不着急', 'Hmm...': '嗯……', 'Yeah I dunno, seems fine.': '不知道啊，好像还行。', 'I just play for fun, man.': '我就是玩玩嘛。', "Wait we're keeping score?": '等等，还要算分？', 'Eh, GG either way 🧢': '都行，打得不错 🧢',
    'Blames your skill': '总说是你技术不行', 'Skill issue.': '技术问题。', 'Get good. 🐐': '多练练。🐐', "That's a you problem.": '那是你的问题。', 'Cope harder.': '接受现实吧。', 'I am, definitionally, the GOAT.': '按定义，我就是最强的。',
    'Definitely not cheating': '绝对没有作弊', 'Nothing to see here.': '这儿没什么好看的。', 'I am definitely not hacking.': '我绝对没开挂。', '*hides aimbot* anyway': '*把自动瞄准藏起来* 说正事', 'Who, me? Suspicious? Never.': '我？可疑？从来没有。', 'Trust me bro 🕵️': '信我啦 🕵️',
    'Trains all day': '整天都在练', 'Always sweating.': '我一直在拼命。', "I've been grinding for 14 hours. 💦": '我已经练了 14 个小时。💦', 'Warmed up for 3 hours pre-match.': '赛前热身了 3 个小时。', 'My APM is higher than your IQ.': '我的手速比你的智商还高。', "It's not tryharding if I always do it.": '天天都这样，就不算太拼。',
    'Cleans up after everyone': '给大家收拾烂摊子', 'Not again.': '又来了。', "I JUST cleaned up King Chaos's mess.": '我刚把 King Chaos 弄乱的收拾好。', 'Sigh. Who broke the map THIS time.': '唉，这次又是谁把地图弄坏了。', 'Mop. Repeat. Mop. Repeat.': '拖地，再拖，拖地，再拖。', "I'm too old for this respawn nonsense.": '我年纪大了，受不了这样老是复活。',
    'Always on time': '从不迟到', "You're late.": '你迟到了。', 'Tick. Tock. ⏰': '滴答，滴答。⏰', 'Time is the only weapon that never misses.': '只有时间这件武器，从来不会打偏。', 'I have already seen how this ends.': '结局我已经看过了。', 'Punctuality is a skill, unlike your aim.': '准时是一种本事，你的枪法不是。',
    'Nobody can predict it': '谁也猜不到', "You never know what I'll do. Neither do I.": '你猜不到我要干什么，我也猜不到。', 'Surprise! ❓': '惊喜！❓', '50% genius, 50% accident, 100% chaos.': '一半天才，一半意外，百分之百乱来。',
    'Panics at everything': '什么都怕', 'AAAA! WHAT IS HAPPENING?!': '啊啊啊！怎么回事？！', 'WHY IS EVERYONE SHOOTING ME?!': '为什么大家都打我？！', "I DON'T KNOW WHAT BUTTONS DO ANYMORE!": '我不记得按键是干什么的了！', 'HELP HELP HELP 🐼': '救命救命救命 🐼', "I PANIC-CLUTCHED AND I'M SO SORRY": '我一慌就赢了，真对不起！',
    'Everything is a tragedy': '什么事都是悲剧', 'This is the worst day of my life!': '今天是我这辈子最惨的一天！', 'I will NEVER recover from that.': '我永远也缓不过来了。', 'How could you. HOW COULD YOU. 😭': '你怎么能这样。你怎么能这样！😭', 'My villain origin story starts NOW.': '从现在起，我要变坏了。', "I'm not crying, YOU'RE crying!": '我没哭，是你在哭！',
    'Knows, and will not tell': '什么都知道，就是不说', '*emerges from darkness*': '*从黑暗里走出来*', 'You did not see me. Good.': '你没看见我。很好。', 'The shadow remembers everything.': '影子什么都记得。',
    'Talks like an old game': '说话像老游戏', 'GG.': '打得好。', 'Press F. 🎮': '按 F 致敬。🎮', 'Achievement unlocked: you lost.': '达成成就：你输了。', 'Insert coin to cope.': '投币继续。', 'New high score: my ego.': '新纪录：我的自信。',

    // ── Ranked (ranked.js; the names of the ranks are in there: here "Gold" would rename the wrap as well) ──
    '🏆 RANKED': '🏆 排位赛', 'CLOSE': '关闭', 'Loading…': '加载中…', 'TOP PLAYERS': '高手榜', 'Rank': '段位', 'Wins': '胜', 'Games': '局数', 'Sign in to get a rank.': '登录以后才有段位。',
    '1v1 and 2v2 against real players are ranked. Every point you win is a point the other side loses: beat someone better than you and you gain more, someone worse and you gain less. Leave a ranked match early and it counts as a loss. Meeting the same people again and again pays less.':
      '和真人打 1v1、2v2 会算段位。你赢多少分，对方就扣多少分：打赢比你强的，加得多；打赢比你弱的，加得少。中途离开算输。老是和同样的人打，加的分会变少。',
    'Nobody has played a ranked match yet.': '还没有人打过排位赛。', 'Legend: the top of the ladder': '传奇：最高的段位',
    '{w} wins · {l} losses · {d} draws · best {rest}': '{w} 胜 · {l} 负 · {d} 平 · 最高 {rest}',
    'RANKED MATCH': '排位赛', 'Win to climb the ladder': '赢了就能升段位', 'Opponents: {rest}': '对手：{rest}', '🏆 Ranked: {rest}': '🏆 排位赛：{rest}',
    'WIN': '赢', 'repeat opponent: reduced': '又是同样的对手：加分变少',
    'The two sides disagreed about who won, so nothing changes.': '两边说的输赢不一样，这局不算。', 'One side never reported the result, so nothing changes.': '有一边没有报结果，这局不算。',

    // ── Comms wheel (translated where shown; what's sent stays English for the bots) ─────

    'Run!': '快跑！', 'Charge!': '冲啊！', 'Cover me!': '掩护我！', 'Enemy spotted!': '发现敌人！',
    'Push together!': '一起推进！', 'Fall back!': '撤退！', 'Sorry!': '抱歉！', 'Nice shot!': '好枪法！', 'Scatter!': '散开！',
    'We need to break the deadlock!': '得打破僵局了！', 'Hold position!': '守住位置！', 'Regroup on me!': '到我这集合！',
    'Sniper!': '有狙击手！', 'Watch your flank!': '小心侧翼！', 'Low HP!': '我快没血了！', 'Thanks!': '谢谢！',
    'GG!': 'GG！', 'Distract them!': '吸引火力！',

    // ── Fun facts ────────────────────────────────────────────────────────────

    "😂 Tennis Racket reflects bullets. We don't know how.": '😂 网球拍能把子弹打回去，我们也不知道为什么。',
    // ── p02 ──
    'Building the map…': '正在搭地图…',
    '{n} fighters · every one for themselves': '{n} 个人 · 各打各的',
    // the lobby: signs, what you can walk up to, its panels
    'B1 · TRAINING COMPLEX': '地下一层 · 训练区', '1F · CENTRAL HUB': '一层 · 大厅', '2F · SKY DECK': '二层 · 天台', 'MAIN ENTRANCE': '正门', 'ELEVATOR': '电梯', 'Elevator': '电梯', 'Take the elevator': '坐电梯', 'You are on {floor}.': '你在{floor}。',
    'ARMORY': '军械库', 'weapons · skins · style': '武器 · 皮肤 · 打扮', 'Open the armory': '打开军械库', 'MAP GALLERY': '地图馆', 'Map Gallery': '地图馆', 'every map in play': '现在能玩的地图', 'Browse the map gallery': '看看地图', 'bundles · skins · donuts': '礼包 · 皮肤 · 甜甜圈', 'Browse the shop': '逛商店',
    'MISSIONS': '任务', 'Missions': '任务', 'campaigns · bosses · arcade': '战役 · 首领 · 街机', 'Choose a mission': '选一个任务', 'Story and challenge modes.': '剧情和挑战模式。', 'Boss Fight': '首领战', 'Last Stand': '最后防线', 'D-Day': '登陆日', 'Arcade…': '街机模式…',
    'LOADOUT': '装备', 'pick your kit': '挑你的装备', 'Change your loadout': '换装备', 'RANKINGS': '战绩', 'wins · kills · streaks': '胜场 · 击倒 · 连胜', 'See your record': '看你的战绩',
    '▶ PLAY': '▶ 开始', '1v1 to 10v10 · ranked · private': '1v1 到 10v10 · 排位 · 好友房', 'PLAY: choose a mode': '开始：选模式', 'practise any gun': '每把枪都能试', 'Enter the shooting range': '进靶场', 'BLUE': '蓝队', 'RED': '红队',
    'TROPHY ROOM': '奖杯室', 'your best moments': '你的高光时刻', 'Visit the trophy room': '看看奖杯室', 'SPECTATE LOUNGE': '观战室', 'Spectate Lounge': '观战室', 'watch a battle': '看一场对战', 'Sit down in the spectate lounge': '去观战室坐坐',
    'Watching other players live is not built yet. You can stage an AI battle and watch that.': '还不能看别的玩家对战。你可以摆一场机器人对战来看。', 'ACHIEVEMENTS': '成就', 'progress and weapon records': '进度和武器记录', 'Check your achievements': '看你的成就',
    'SOCIAL LOUNGE': '休息室', 'Social Lounge': '休息室', 'chat · emotes': '聊天 · 动作', 'Hang out in the social lounge': '去休息室玩', 'Dance: Take the L': '跳个舞', 'START LINE': '起点', 'FINISH LINE': '终点', 'PARKOUR': '跑酷', 'step on START · reach FINISH · beat your time': '踩上起点 · 跑到终点 · 刷新你的时间', 'Your best time!': '你的最好成绩！', 'Best {n} s': '最好成绩 {n} 秒',
    'TRAINING ARENA': '训练场', 'AIM RANGE': '瞄准练习', 'moving targets': '会动的靶子', 'Start the aim trainer': '开始瞄准练习', 'DPS TEST': '伤害测试', 'shoot the dummies': '打假人', 'DPS test: shoot the two dummies': '伤害测试：打这两个假人', 'DPS {n}': '每秒伤害 {n}', 'last hit {n}': '上一枪 {n}', 'last 3 s {n}': '3 秒内 {n}',
    'MOVEMENT COURSE': '身法练习', 'jumps and slides': '跳跃和滑铲', 'Run the movement course': '开始身法练习', 'UTILITY TEST': '道具测试', 'grenades · gadgets': '手雷 · 道具', 'Test utility in the shooting range': '去靶场试道具', 'PARKOUR TRAINING': '冲刺练习', 'wave dash practice': '练连续冲刺', 'Start parkour training': '开始冲刺练习',
    'CUSTOM TESTING': '自定义对战', 'build your own fight': '摆一场自己的对战', 'Set up a custom test': '摆一场对战', 'Talk to The Admin': '和管理员说话',
    // map descriptions
    'Gridlocked: smooth hexagon pillars over a black void. A round centre platform with a raised cap, sloped bridges out to the corner clusters, and a long platform at each end. A fall is instant death.': 'Gridlocked：黑色深渊上的六角柱。中间是圆台，斜桥通向四角，两头各有一条长台。掉下去就出局。',
    'Volcano Island: one great volcano in a sea of lava that slowly rises. King of the Hill only.': 'Volcano Island：岩浆海里的一座大火山，岩浆会慢慢涨上来。只在「山丘之王」里。',
    'Island War: big mountain islands in a deep sea, with two bases, airstrips, planes, hovercraft and submarines. King of the Hill only.': 'Island War：深海里的几座大岛，有两个基地、跑道、飞机、气垫船和潜艇。只在「山丘之王」里。',
    'Hill Country: a second Vastlands of low hills scattered at random. Jeeps, tanks and bikes, two helicopters, no planes. King of the Hill only.': 'Hill Country：起伏的矮山丘，有吉普车、坦克、摩托和两架直升机，没有飞机。只在「山丘之王」里。',
    'MAP MAKER': '地图编辑器', 'BACK TO GAME': '回到游戏', 'TEST YOUR MAP': '试玩你的地图', 'free-for-all against bots · click to start': '和机器人混战，点一下开始',
    'MAP NOT FOUND': '找不到地图', 'That map is not saved in this browser': '这个浏览器里没有这张地图', 'COULD NOT START': '开始不了', 'Something in this map does not work': '这张地图有地方坏了',
    'COULD NOT LOAD': '没加载出来', 'Check the connection and try again': '看看网络，再试一次',
    '😂 Baguette ability "Eat" heals you. Carbs.': '😂 法棍的技能「吃」能回血。碳水的力量。',
    '😂 Royal Minigun costs 3500. The "Royalty Bundle" includes 4 of those-tier items for 4500. Math.': '😂 皇家机枪要 3500。「皇家礼包」里有 4 件同级别的东西只要 4500。自己算吧。',
    '😂 If you punch the wall, the wall punches back. Not really.': '😂 你打墙，墙会打回来。开玩笑的。',
    '😂 Tac Nuke is balanced because it costs 250 of your fragile feelings.': '😂 战术核弹很平衡，因为它要花掉你 250 点脆弱的感情。',
    '😂 Fists are free. They have always been free. They will always be free.': '😂 拳头免费。一直免费。永远免费。',
    // ── p06 ──
    'an enemy': '一个敌人', 'AN ENEMY': '一个敌人',
    'REPLAY · HOW YOU DIED': '回放 · 你是怎么被打倒的', '● REC': '● 录像', 'LAST HIT': '最后一击',
    'ELIMINATED BY {who}': '被 {who} 击倒', 'YOUR OWN DOING': '自己把自己打倒了',
    // ── p08 ── a match: your own death, the words at the top, how each mode begins and ends
    'You lost the connection · no reward this time': '网断了，这局不算 · 没有奖励',
    'ALLY {n}%': '我方 {n}%', '{n}% ENEMY': '{n}% 敌方', 'NO BAIT LEFT': '没有诱饵了', 'You get them back when you respawn': '复活以后会补满', 'BAIT SET': '诱饵放好了', 'fake gunfire': '假枪声', 'fake footsteps': '假脚步声',
    'RADIATION': '辐射', 'ENDLESS': '用不完', 'SHIELD HP': '盾牌的血', 'HEALING': '回血中', 'RECHARGING': '充能中', 'REUSABLE': '可以再用', 'READY TO USE': '可以用', 'EMPTY': '空了',
    'ROLLING…': '掷骰子……', 'EMPTY HANDS · ROLL THE DICE': '空着手 · 掷骰子拿武器', 'TAP THE DIE': '点骰子', '{t} TIER': '{t} 级', 'BOT: no gun yet': '机器人：还没有枪', 'BOT: rolling…': '机器人：掷骰子……', 'BOT: {gun}': '机器人：{gun}',
    'First to {n} · roll the dice (G) for a weapon, and again for a second one': '先赢 {n} 局 · 按 G 掷骰子拿武器，再掷一次拿第二把',
    'First to {n} · roll the dice (the die) for a weapon, and again for a second one': '先赢 {n} 局 · 点骰子拿武器，再点一次拿第二把',
    '{a} – {b} · first to {n}': '{a} – {b} · 先赢 {n} 局', 'DICE DUEL WON': '骰子对决赢了', 'THE DICE TURNED': '骰子翻脸了', 'NEW ITEMS': '换新装备',
    'ROUND STARTS IN {n}': '{n} 秒后开始', 'PHASE {n}': '第 {n} 阶段', 'THE WARDEN': '守卫者', 'THE HYDRA': '九头蛇', 'DEFLECT': '弹开子弹', 'DEFLECTING': '正在弹开子弹', 'Shots bounce back: wait it out': '子弹会弹回来，等一等再打',
    'OVERRUN': '守不住了', 'Your team is down · wave {n}': '你们队倒下了 · 第 {n} 波', 'Hold the farmhouse · your team is with you': '守住农舍 · 队友和你一起',
    '+{n} HP · full ammo · teammates back on their feet': '回 {n} 血 · 子弹加满 · 队友站起来了',
    '{n} troops charging the hill!': '{n} 个敌人冲上来了！', '{n} more troops incoming!': '又来了 {n} 个敌人！', '{n} troops — HOLD THE LINE!': '{n} 个敌人，守住！',
    'Storm the compound · clear {n} guards': '冲进基地 · 打倒 {n} 个守卫', '10 stages · double jump · lasers · floor kills': '10 关 · 二段跳 · 激光 · 碰到地面就倒下',
    'SQUAD {a}/{b} UP': '小队还有 {a}/{b} 人', 'SQUAD KING OF THE HILL': '小队山丘之王', '{n} SQUADS LEFT': '还剩 {n} 队', '{a} squads of {b} · a wiped squad is out': '{a} 队，每队 {b} 人 · 全倒下就出局',
    'BACK IN {n}': '{n} 秒后回来', 'if your squad survives': '只要小队还有人站着', 'YOUR SQUAD WAS WIPED': '你的小队全倒下了', 'LAST SQUAD STANDING!': '你们是最后一队！',
    'LAST ONE STANDING!': '你是最后一个！', 'BETTER LUCK NEXT TIME': '下次再来', 'TIEBREAKER': '加时赛', 'ROUND WON': '赢下本回合', 'ROUND LOST': '输了这回合', 'BLAST SURF': '踩着爆炸冲浪',
    'GLASS BROKEN': '玻璃碎了', 'LIGHT OUT': '灯灭了', 'REACTOR DESTROYED': '反应堆被炸毁', 'NO HELICOPTER': '叫不来直升机', 'ATTACK HELICOPTER': '武装直升机', 'REARMING…': '装弹中……', 'PREDATOR UAV': '捕食者无人机', 'TACTICAL NUKE INBOUND': '战术核弹来了',
    'ZOMBIE TOWER ESCAPED — new skin unlocked': '逃出丧尸塔了 —— 新皮肤是你的了', 'FFA LEGEND UNLOCKED — the Legend skins are yours': '自由混战传奇 —— 传奇皮肤归你了',
    'DOUBLE KILL': '双杀', 'TRIPLE KILL': '三杀', 'QUAD KILL': '四杀', 'PENTA KILL': '五杀', 'HEXA KILL': '六杀', 'UNSTOPPABLE': '停不下来', 'ACE': '全灭', '{n} KILLS IN A ROW': '连着打倒 {n} 个', '{a} / {b} OPPONENTS': '对手 {a} / {b}',
    'FINAL ELIMINATION': '最后一击', 'RANK UP': '升段了', 'click to continue': '点一下继续', 'ENEMY BASE': '敌方基地', 'YOUR BASE': '我方基地',
    'CLAYMORE ARMED': '阔剑地雷放好了', 'C4 PLACED': 'C4 放好了', 'MINI TURRET': '小炮台', '{n} HP · zaps nearby enemies': '{n} 点血 · 自动打附近的敌人',
    'TESLA COIL': '特斯拉线圈', 'BEE JAR': '蜜蜂罐', 'CARE PACKAGE': '空投补给', 'NO ROOM HERE': '这里放不下', 'Put it on solid ground': '要放在实地上',
    'Full Heal': '血加满', 'Adrenaline 10s': '肾上腺素 10 秒', 'Nano Shield 8s': '纳米护盾 8 秒', 'Full Ammo': '子弹加满', 'Mass Frost': '敌人全部变慢',
    '{who} got you': '你被 {who} 打倒了', 'You fell': '你掉下去了', 'You got yourself': '你把自己打倒了', 'You are down': '你倒下了',
    'Enemy {n}': '敌人 {n} 号', 'Ally {n}': '队友 {n} 号', 'Enemy · {how}': '敌方 · {how}', 'Ally · {how}': '队友 · {how}', 'Quacks & chaos': '嘎嘎乱来', 'Support': '后援', 'Definitely-not-aimbot': '绝对没开挂', 'LONG RANGE': '远距离', 'RESPAWN': '重来', 'NEXT OBBY': '下一关', 'OBBY COMPLETE': '全部过关', 'Looping back to Stage 1': '再从第 1 关开始',
    'HOPSCOTCH': '跳房子', 'S-CURVE': 'S 形弯', 'TINY TILES': '小方块', 'LASER LANES': '激光道', 'CLOCKWORK': '大钟表', 'DOUBLE GAP': '两道沟', 'RIVAL RINGS': '两个圈', 'NEEDLE BRIDGE': '独木桥', 'SPIN TOWER': '转转塔', 'FINAL MIX': '最后大混合',
    '{n}/10 HOPSCOTCH': '{n}/10 跳房子', '{n}/10 S-CURVE': '{n}/10 S 形弯', '{n}/10 TINY TILES': '{n}/10 小方块', '{n}/10 LASER LANES': '{n}/10 激光道', '{n}/10 CLOCKWORK': '{n}/10 大钟表', '{n}/10 DOUBLE GAP': '{n}/10 两道沟', '{n}/10 RIVAL RINGS': '{n}/10 两个圈', '{n}/10 NEEDLE BRIDGE': '{n}/10 独木桥', '{n}/10 SPIN TOWER': '{n}/10 转转塔', '{n}/10 FINAL MIX': '{n}/10 最后大混合',
    '360 NO-SCOPE': '转身一圈盲狙', '360 ELIMINATION': '转身一圈打倒', 'NO-SCOPE': '盲狙', 'LONG-RANGE HEADSHOT': '远距离爆头', 'LONG-RANGE ELIMINATION': '远距离打倒',
    'SLIDE SHOT': '滑铲打倒', 'AIRBORNE ELIMINATION': '空中打倒', 'WEAPON COMBO': '换枪连击', 'Trooper {a}-{b}': '敌兵 {a}-{b}', 'Zombie': '丧尸', 'Headshot': '爆头',
    'Back in {n} s': '{n} 秒后回来', 'Change gear': '换装备', '{n} lives left': '还剩 {n} 条命', 'Back soon. You can change your gear': '马上回来，可以换把武器',
    'You are back next round': '下一回合再上场', 'No lives left. See who wins': '命用完了，看看谁能赢', 'A new round is about to start': '新一回合马上开始',
    'One life in a speedrun': '速通只有一条命', 'The boss still stands': '首领还站着', 'Your whole team is down': '你们全倒下了', 'The zombies got you': '你被丧尸抓住了',
    'Through the eyes of {who}': '正在看 {who} 的视角', 'Watching {who} · {a}/{b}': '正在看 {who} · {a}/{b}', 'Waiting for next round': '等下一回合',
    'burned in lava': '掉进了岩浆', 'was struck by lightning': '被闪电劈中了', 'was sliced by a laser': '碰到了激光', 'was crushed by a chandelier': '被吊灯砸到了',
    'was hit by falling debris': '被掉下来的东西砸到了', 'was caught in the rocket exhaust': '被火箭的火焰喷到了', 'was pulled into a singularity': '被黑洞吸走了',
    'got coal in their stocking': '被煤块砸到了', 'was caught in a searchlight': '被探照灯发现了', 'stepped on a mine': '踩到了地雷',
    'was struck by their own lightning': '被自己的闪电劈中了', 'was caught by a stage shockwave': '被冲击波打中了', 'was struck by a meteor': '被陨石砸中了',
    'fell off': '掉下去了', 'eliminated yourself with': '把自己打倒了，用的是', 'eliminated themself with': '把自己打倒了，用的是', 'died': '倒下了', 'RING OUT': '打出场外',
    'Wall bang': '穿墙', 'No scope': '没开镜',
    '{a}/{b} LIVES': '命 {a}/{b}', 'WAVE {n}': '第 {n} 波', '{n} LEFT': '还剩 {n} 个', 'NEXT WAVE {n}s': '{n} 秒后下一波', 'TEAM {a}/{b}': '队伍 {a}/{b}', 'KILLS {n}': '打倒 {n}',
    'ROOF': '楼顶', 'FLOOR {a}/{b}': '{a}/{b} 层', 'CLIMB THE LADDER': '爬梯子上楼', 'CALLING FOR HELP': '正在呼叫救援', 'TAKE THE RADIO': '拿起电台',
    '{n} MORE COMING': '还有 {n} 个要来', 'LAST WAVE': '最后一波', 'PHASE {a}/{b}': '第 {a}/{b} 阶段', 'HP {n}': '血 {n}', 'STAGE {a}/{b}': '第 {a}/{b} 关',
    'SCORE {n}': '得分 {n}', 'BEST {n}': '最好 {n}', 'BEST {n} s': '最好 {n} 秒', '{n} s': '{n} 秒', '{n} INFECTED': '{n} 个丧尸', 'NEW GUNS IN {n}s': '{n} 秒后换武器',
    'YOU {a} – {b} BOT': '你 {a} – {b} 对手', 'FIRST TO {n}': '先到 {n} 分赢', 'ROUND {n} · {t}': '第 {n} 回合 · {t}',
    'One rifle for everybody · keep your distance': '大家都用同一把狙击枪 · 离远一点', 'Nothing but cream pies · most hits wins': '只能扔奶油派 · 打倒最多的赢',
    'Rockets only · jump on your own blast · most kills wins': '只有火箭筒 · 可以借爆炸跳高 · 打倒最多的赢', 'One bullet · one hit · a kill gives it back': '一发子弹 · 打中就倒 · 打倒一个还你一发',
    '{n} weapons, a kill for each · the knife comes last': '{n} 把武器，打倒一个换下一把 · 最后一把是小刀', 'CLOSE BEHIND': '小心有人追上来', '{who} has reached step {n}!': '{who} 到第 {n} 级了！',
    'LAST STEP': '最后一级', 'Get a kill with the knife to win!': '用小刀打倒一个就赢！', '{who} climbed the ladder first!': '{who} 先爬到了最顶级', 'You climbed the whole ladder!': '你爬到了最顶级！',
    'TIME UP · You climbed the highest': '时间到 · 你爬得最高', 'TIME UP · Somebody climbed higher': '时间到 · 有人爬得更高', 'Your step: {a}/{b}': '你到了第 {a}/{b} 级',
    'One hit and you turn · beat all the zombies, or hold out until time is up': '被打中一下就会变成丧尸 · 打倒所有丧尸，或者撑到时间结束', 'INFECTED': '被感染', '{who} turned!': '{who} 变成丧尸了！',
    'They got you: you are a zombie now': '你被抓住，变成丧尸了', 'Everybody else has turned: the zombies win': '别人都变成丧尸了，丧尸赢了', 'All the zombies are gone': '丧尸全倒下了', 'TIME UP · They never got you': '时间到 · 你没被抓住',
    '{n} kills as fast as you can · the clock starts with the first': '越快越好，打倒 {n} 个 · 打倒第一个开始计时', 'You got {a} of {b}': '你打倒了 {a}/{b} 个',
    '{n} s · your best time yet!': '{n} 秒 · 你最快的一次！', '{a} s · your best is {b} s': '{a} 秒 · 你最快是 {b} 秒', 'Kills {a}/{b}': '打倒 {a}/{b}',
    'Something new for everyone every {n} s · most kills wins': '每 {n} 秒大家都换新武器 · 打倒最多的赢', 'Your kills: {n}': '你打倒了 {n} 个',
    '{n} players · {l} lives each · last alive wins': '{n} 个人 · 每人 {l} 条命 · 最后一个站着的赢',
    'Reyes': '雷耶斯', 'Brandt': '布兰特', 'Kim': '小金', 'Command': '指挥部', 'This is the place. Stay close, everybody.': '就是这里。大家跟紧我。', 'Nobody here. It is too quiet.': '一个人也没有，太安静了。',
    'Wait. Is the floor shaking?': '等等，地板是不是在晃？', 'Hello? ...Nobody answers.': '喂？……没人回答。', 'The floor broke, and my team is down.': '地板塌了，队友都倒下了。', 'Something is moving in the dark.': '黑暗里有东西在动。',
    'The radio only works on the roof. I have to climb.': '到楼顶才能呼叫救援，我得爬上去。', 'Hello, Command? I made it out.': '喂，指挥部吗？我逃出来了！', 'We see you! The helicopter is on its way.': '看到你了！直升机马上就到。',
    'Reyes, Okafor, Brandt, Kim: this one is for you.': '雷耶斯、奥卡福、布兰特、小金，这是为了你们。', 'Tap to skip': '点一下跳过', 'Click to skip': '点一下跳过',
    'GET TO THE ROOF': '爬到楼顶', 'Clear a floor and its ladder opens': '打完这一层的丧尸，梯子就会打开', 'Punch the zombies: they drop weapons': '用拳头打丧尸，他们会掉武器',
    'A weapon! Walk there and press F': '有武器！走过去，按 F 捡起来', 'A weapon! Walk there and tap it': '有武器！走过去，点一下捡起来', 'Press F: {name}': '按 F 捡起：{name}', 'Take {name}': '捡起：{name}',
    'Take the radio': '去拿电台', 'Run! Down the ladder': '快跑！顺着梯子下楼', 'Beat them all: the last one drops a radio': '全部打倒，最后一个会掉电台', 'The ladder is open: climb up': '梯子开了，爬上去',
    'THE LADDER IS SHUT': '梯子还没开', 'Beat the zombies here first': '先打完这一层的丧尸', 'THE LOBBY': '大厅', 'THE ROOF': '楼顶', 'FLOOR {n}': '第 {n} 层', 'Keep going down': '继续往下跑',
    'LOBBY CLEAR': '大厅打完了', 'FLOOR {n} CLEAR': '第 {n} 层打完了', '+{n} HP': '+{n} 血', 'the ladder is open': '梯子开了', 'THE HORDE': '尸潮来了', '{n} zombies! Run back down': '{n} 个丧尸！快往楼下跑', 'the last one drops the radio': '最后一个会掉电台',
    'THE RADIO': '电台', 'RADIO': '电台', 'The last one dropped it: take it': '最后一个掉出来的，快去拿', 'THE LAST ONES': '最后几个', 'They are coming for you': '朝你来了', 'New weapon': '新武器', 'Everything you carry is full again': '弹药都装满了', 'Nothing to reload': '没有要装的弹药',
    '{n} zombies': '{n} 个丧尸', '{n} HP each': '每个 {n} 血', 'WAVE {n} CLEARED': '第 {n} 波打完了', 'next wave coming': '下一波快来了', 'You made it out of the tower!': '你从塔里逃出来了！',
    'Highest floor: {f}  ·  Zombies killed: {k}': '最高到了 {f} · 打倒 {k} 个丧尸', 'the lobby': '大厅', 'the roof': '楼顶',
    // ── p05 ── people
    'This figure has hair of its own.': '这个角色有自己的头发。',
    // ── p09 ── bots
    'Grenade!': '手雷！', 'Enemy · {style}': '敌方 · {style}',
  };

  // ── engine ───────────────────────────────────────────────────────────────
  const STORE = 'pvp_lang';
  function detect() {
    const site = window.Sushi?.lang || window.PVP_SITE_LANG;      // on sushigamelab.com: the one language of the whole site (sushi-site.js)
    if (site === 'en' || site === 'zh') return site;
    try { const s = localStorage.getItem(STORE); if (s === 'en' || s === 'zh') return s; } catch (e) {}
    const langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    return langs.some(l => /^zh\b/i.test(l)) ? 'zh' : 'en';
  }
  let lang = detect();

  const isPattern = k => /\{\w+\}/.test(k);
  const norm = k => k.replace(/\s+/g, ' ').trim(); // "Open chests…\n      Use 100…" ↔ one spaced line
  Object.assign(ZH, window.PVP_ZH_TEXTS);      // i18n-texts.js: the long sentences
  // '🥧 PIE FIGHT' is there, 'PIE FIGHT' is not: the words without the picture in front mean the same.
  for (const [k, v] of Object.entries(ZH)) {
    const pic = /^[\p{Extended_Pictographic}\uFE0F\u200D]+ +/u.exec(k)?.[0], bare = pic && k.slice(pic.length);
    if (pic && v.startsWith(pic) && !(bare in ZH)) ZH[bare] = v.slice(pic.length);
    if (/\bpress F /i.test(k)) ZH[k.replace(/(press) F /i, '$1 {key} ')] = v.replace('F', '{key}');   // the key may be another one by now
  }
  const exact = new Map();
  const toPatterns = table => Object.entries(table).filter(([k]) => isPattern(k)).map(([k, v]) => {
    const names = [];
    const src = norm(k).split(/(\{\w+\})/).map(part => {
      const m = /^\{(\w+)\}$/.exec(part);
      if (m) { names.push(m[1]); return m[1] === 'rest' ? '([\\s\\S]*?)' : '(?!· )((?:(?! · )[\\s\\S])*?)'; }      // (one part of "a · b · c", never two)
      return part.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
    }).join('');
    return { re: new RegExp('^' + src + '$'), names, zh: v, weight: k.replace(/\{\w+\}/g, '').length };
  });
  const patterns = [];
  const readTable = table => {
    for (const [k, v] of Object.entries(table)) if (!isPattern(k)) exact.set(norm(k), v);
    patterns.push(...toPatterns(table));
    patterns.sort((a, b) => b.weight - a.weight);   // the most specific (longest literal) first
  };
  readTable(ZH);

  const cache = new Map();
  function lookup(core) {
    let hit = cache.get(core);
    if (hit !== undefined) return hit;
    hit = exact.has(core) ? exact.get(core) : null;
    if (hit === null) {
      for (const p of patterns) {
        const m = p.re.exec(core);
        if (!m) continue;
        hit = p.zh.replace(/\{(\w+)\}/g, (all, name) => {
          const i = p.names.indexOf(name);
          if (i < 0) return all;
          const v = m[i + 1], tv = v.trim();
          return exact.has(tv) ? v.replace(tv, exact.get(tv)) : v; // a captured known phrase gets translated too
        });
        break;
      }
    }
    // "a · b · c" — cards, shop rows and banners are built from parts; translate part by part
    if (hit === null && core.includes(' · ')) {
      let changed = false;
      const parts = core.split(' · ').map(seg => {
        const tseg = seg.trim(), r = tseg ? lookup(tseg) : null;
        if (r == null) return seg;
        changed = true;
        return seg.replace(tseg, r);
      });
      if (changed) hit = parts.join(' · ');
    }
    const pic = hit === null && /^[\p{Extended_Pictographic}\uFE0F\u200D]+ +/u.exec(core)?.[0], rest = pic && lookup(core.slice(pic.length));
    if (rest) hit = pic + rest;                                                    // a picture in front of words that are here without it
    if (cache.size > 4000) cache.clear();
    cache.set(core, hit);
    return hit;
  }
  // The names of what a weapon does on E. Some are also the name of a weapon, which stays as it is: so these count only inside data-i18n-as="ability".
  const ABILITY = {
    'Focus Fire': '专注射击', 'Bullet Wave': '弹幕', 'Light Speed': '光速', 'Overclock': '超频', 'Piercing Round': '穿甲弹', 'Hyperspin': '极速旋转', 'Splat Bomb': '颜料炸弹', 'Triple Burst': '三连发', 'Deadeye': '神射手',
    'Overdrive': '全力开动', 'Power Charge': '蓄力一击', 'Air Blast': '气浪', 'Cluster': '集束弹', 'Charge Shot': '蓄力射击', 'Brace': '架稳', 'Cryo Nova': '冰冻爆发', 'Power Draw': '满弓', 'Fan Hammer': '速射六发',
    'Signal Flare': '信号弹', 'Rapid Fire': '急速射击', 'Surge': '冲刺', 'Execution': '致命一击', 'Volley': '齐射', 'Discharge': '放电', 'Airburst': '空中开花', 'Silent Step': '无声脚步', 'Akimbo': '双枪',
    'Double Barrel': '双管齐发', 'Toxin Dart': '毒镖', 'Blinding Flash': '闪光致盲', 'Fan': '扇形出手', 'Honor Shot': '荣誉一枪', 'Rapid Strip': '快速压弹', 'Pin Down': '钉住', 'Triple Warhead': '三枚弹头', 'Cone Barrage': '路锥齐射',
    'Pie Platter': '一盘派', 'Cryo Dump': '冷气全开', 'Overcharge': '过载', 'Ball Lightning': '球形闪电', 'Skystrike': '从天而降', 'Crossfire': '交叉火力', 'Open Rift': '打开裂隙', '.50 BMG Overload': '重弹过载', 'AP Burst': '穿甲点射',
    'Anti-Grav Field': '反重力场', 'Armor Break': '破甲', 'Axe Combo': '斧头连招', 'Backhand': '反手一击', 'Backstab': '背刺', 'Barrage': '猛轰', 'Bat Combo': '球棒连招', 'Bayonet Charge': '刺刀冲锋', 'Beacon': '信标',
    'Blood Frenzy': '狂怒', 'Bonk': '敲一下', 'Both Barrels': '双管齐发', 'Boxing Combo': '拳击连招', 'Brick Wall': '砖墙', 'Brrrrt!': '突突突', 'Butcher': '乱砍', 'Charge!': '冲啊', 'Collapse': '坍缩',
    'Combo Frenzy': '疯狂连打', 'Concussion Blast': '震荡弹', 'Consume': '吃掉', 'Cryo Burst': '冰冻点射', 'Cryostasis': '冰封', 'Crystal Rain': '水晶雨', 'Cyclone Pulse': '旋风脉冲', 'Deflect': '弹开子弹', 'Detonate': '引爆',
    'Dual Burst': '双连发', 'Earthbreaker': '碎地', 'Earthquake': '地震', 'Eat It': '吃掉它', 'Fire Sweep': '火焰横扫', 'Foam Fortress': '泡沫堡垒', 'Fore!': '看球', 'Ghost Dash': '幽灵冲刺', 'Grand Finale': '压轴大戏',
    'Gridlock': '网格封锁', 'Ground Slam': '砸地', 'Gust Hop': '乘风一跳', 'Hand Cannon': '手炮', 'Hellfire Core': '地狱火核心', 'Hellfire Swing': '地狱火挥击', 'Hive Mode': '蜂巢', 'Homerun': '全垒打', 'Last Ping': '最后一响',
    'Lights Out': '熄灯', 'Loop the World': '绕地球一圈', 'Mag Dump': '一口气打空', 'Meteor Hammer': '流星锤', 'Mozambique': '两身一头', 'Multiball': '多球', 'Needle Storm': '针雨', 'Overload': '过载', 'Pan Combo': '平底锅连招',
    'Parry': '格挡', 'Phase Shift': '穿墙弹', 'Plasma Storm': '等离子风暴', 'Point Blank': '贴脸', 'Polar Collapse': '极地坍缩', 'Portal Storm': '传送门风暴', 'Precision Fire': '精准射击', 'Quick Fix': '快速修理', 'Rainbow Split': '彩虹分裂',
    'Reap Dash': '收割冲刺', 'Recombine': '重组', 'Refraction Overload': '折射过载', 'Rev Up': '加大油门', 'Rewind': '倒带', 'Rotten Potato': '烂土豆', 'Sabre Combo': '军刀连招', 'Saturation': '饱和射击', 'Shield Combo': '盾牌连招',
    'Shoulder Rush': '肩撞', 'Silenced Burst': '消音点射', 'Singularity': '奇点', 'Singularity Slam': '奇点重砸', 'Slash Combo': '连环斩', 'Sledge Combo': '大锤连招', 'Solar Flare': '日耀', 'Spear Combo': '长矛连招', 'Spec Ops Drill': '特种训练',
    'Spectrum Blast': '光谱冲击', 'Spetsnaz Combo': '特种兵连招', 'Spin Mode': '旋转模式', 'Stabilizer': '稳定器', 'Starfall': '流星雨', 'Static Burst': '静电爆发', 'Stealth Stab': '暗中一刺', 'Sticker Bomb': '贴纸炸弹', 'Supercell': '超级雷暴',
    'Sustained Fire': '持续开火', 'Target Link': '锁定目标', 'Throw Hatchet': '掷斧', 'Throw Tomahawk': '掷战斧', 'Throw Spear': '掷矛', 'Thunder Lash': '雷鞭', 'Thunderstorm': '雷雨', 'Timeline Break': '打破时间', 'Trick Shot': '花式射击',
    'Triple Toss': '三连投', 'Vault Pry': '撬保险箱', 'Wild Spin': '乱转', 'Yank': '拽过来', 'Crowd Clear': '清场', 'Lunge': '突刺', 'Pan Clang': '敲锅', 'Shield Charge': '举盾冲撞', 'Uppercut': '上勾拳',
    'Boxing': '拳击', 'Whirlwind': '旋风斩', 'Reel': '收线', 'REVVING': '转动中',
    // the blows of a melee combo
    'SWING': '挥棒', 'BACKSWING': '反手挥', 'HOME RUN': '全垒打', 'CROSS SLASH': '十字斩', 'RISING SLASH': '上挑', 'CLANG': '当！', 'DONG': '咚！', 'HOP': '小跳', 'BACKFLIP SLAM': '后空翻重砸',
    'THRUST': '直刺', 'SWEEP': '横扫', 'SKEWER': '穿刺', 'BASH': '撞击', 'CHARGE': '冲锋', 'SHIELD SLAM': '盾牌重砸', 'UPPER CUT': '上勾拳', 'HOP & WHIRL': '跳起旋斩', 'FINAL SLASH': '最后一斩',
    'RISING CROSS': '十字上挑', 'GROUND POUND': '砸地', 'AIR SLAM': '空中重砸',
  };
  const ABILITY_CAPS = Object.fromEntries(Object.entries(ABILITY).map(([k, v]) => [k.toUpperCase(), v]));     // (the feed shouts them)
  const abilityName = s => lang !== 'zh' || !s ? s : s.split(' · ').map(part => ABILITY[part.trim()] || ABILITY_CAPS[part.trim().toUpperCase()] || t(part)).join(' · ');
  function translateString(s) {
    if (lang !== 'zh' || !s || !/[A-Za-z]/.test(s)) return s;
    const lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0];
    const core = norm(s.slice(lead.length, s.length - trail.length));
    const hit = lookup(core);
    return hit == null ? s : lead + hit + trail;
  }
  function t(s, vars) {
    if (s == null) return s;
    let out = translateString(String(s));
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return out;
  }

  // ── the DOM side ─────────────────────────────────────────────────────────
  // input stays in: only its placeholder/title are touched, never its value
  const SKIP = '[data-no-i18n], script, style, textarea, option:not([value]), #cc-msgs';   // chat lines carry data-no-i18n now (#29)
  const ATTRS = ['placeholder', 'title', 'aria-label', 'label'];
  const textSrc = new WeakMap();   // text node → { src: English, out: what we wrote }
  const attrSrc = new WeakMap();   // element → { [attr]: { src, out } }

  function translateText(node) {
    const cur = node.nodeValue;
    const known = textSrc.get(node);
    const src = (known && cur === known.out) ? known.src : cur; // our own write → keep the source
    const out = node.parentElement?.dataset?.i18nAs === 'ability' ? abilityName(src) : translateString(src);
    if (out !== src || known) textSrc.set(node, { src, out });
    if (out !== cur) node.nodeValue = out;
  }
  function translateAttrs(el) {
    let rec = attrSrc.get(el);
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const cur = el.getAttribute(a);
      const known = rec && rec[a];
      const src = (known && cur === known.out) ? known.src : cur;
      const out = translateString(src);
      if (out !== src || known) { rec = rec || {}; rec[a] = { src, out }; attrSrc.set(el, rec); }
      if (out !== cur) el.setAttribute(a, out);
    }
  }
  function skipped(el) { return !!(el && el.closest && el.closest(SKIP)); }
  function translateTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (!skipped(root.parentElement)) translateText(root); return; }
    if (root.nodeType !== 1 || skipped(root)) return;
    translateAttrs(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.nodeType === 1 && n.matches(SKIP)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) n.nodeType === 3 ? translateText(n) : translateAttrs(n);
  }
  const observer = new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'characterData') translateTree(m.target);
      else if (m.type === 'attributes') { if (!skipped(m.target)) translateAttrs(m.target); }
      else for (const n of m.addedNodes) translateTree(n);
    }
  });

  // Dialogs never reach the DOM.
  const _alert = window.alert.bind(window), _confirm = window.confirm.bind(window), _prompt = window.prompt.bind(window);
  window.alert = m => _alert(t(m));
  window.confirm = m => _confirm(t(m));
  window.prompt = (m, d) => _prompt(t(m), d);

  function applyLangAttr() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  }
  function setLang(next) {
    if ((next !== 'en' && next !== 'zh') || next === lang) return;
    lang = next;
    try { localStorage.setItem(STORE, next); } catch (e) {}
    cache.clear();
    applyLangAttr();
    translateTree(document.body);
    document.dispatchEvent(new CustomEvent('langchange', { detail: next }));
  }

  // Exact phrases only — for text people type (chat), where a pattern like "BUY {p}" must never fire.
  function exactOnly(s) {
    if (lang !== 'zh' || s == null) return s;
    const k = norm(String(s));
    return exact.has(k) ? exact.get(k) : s;
  }

  // More Chinese that comes with a part of the game fetched later (story-modes-zh.js).
  window.I18N = { t, both: name => (name + ' ' + t(name)).toLowerCase(), add: table => { readTable(table); cache.clear(); translateTree(document.body); }, exact: exactOnly, ability: abilityName, setLang, get lang() { return lang; }, translate: translateTree };

  // Loaded at the top of <body>: the observer translates the static markup as it comes in, before it is seen.
  applyLangAttr();
  document.addEventListener('DOMContentLoaded', applyLangAttr);      // the EN / 中文 buttons are here now
  translateTree(document.body);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-lang]');
    if (b) setLang(b.dataset.lang);
  });
})();
