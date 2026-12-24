// ════════════════════════════════════════════════════════════════════════════
// 🌐 EN / 中文 (#16)
// English is the game's own wording and doubles as the lookup key. The Chinese is in i18n-words.js (buttons, titles, short lines), i18n-names.js
// (weapons, gear, skins, maps) and i18n-texts.js (long sentences); they are fetched only for those who read Chinese.
// A missing entry falls back to the English, so an untranslated line shows up in English —
// never as a broken key. Keys with {placeholders} match whole strings ("ROUND {n}" ↔ "ROUND 3").
// Characters keep their own names (the bots are called by them).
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

  // ── engine ───────────────────────────────────────────────────────────────
  const STORE = 'pvp_lang';
  function detect() {
    const site = window.Sushi?.lang || window.PVP_SITE_LANG;      // on sushigamelab.com: the one language of the whole site (sushi-site.js)
    if (site === 'en' || site === 'zh') return site;
    try { const s = localStorage.getItem(STORE); if (s === 'en' || s === 'zh') return s; } catch (e) {}
    const langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    return langs.some(l => /^zh\b/i.test(l)) ? 'zh' : 'en';
  }
  let lang = detect(), wanted = lang;

  // The words: with the page when it is Chinese, or when somebody changes over to it.
  const WORDS = ['i18n-words.js', 'i18n-names.js', 'i18n-texts.js'];                      // (what a later one says about a phrase counts)
  const version = (document.currentScript?.src || '').split('?')[1], wordsURL = file => file + (version ? '?' + version : '');
  let coming = null, here = false;
  const bringWords = () => coming ||= Promise.all(WORDS.map(file => new Promise((done, fail) => {
    const el = document.createElement('script');
    Object.assign(el, { src: wordsURL(file), async: false, onload: done, onerror: () => { el.remove(); fail(new Error('could not load ' + file)); } });
    document.head.append(el);
  }))).then(() => { here = true; }, e => { coming = null; throw e; });

  const isPattern = k => /\{\w+\}/.test(k);
  const norm = k => k.replace(/\s+/g, ' ').trim(); // "Open chests…\n      Use 100…" ↔ one spaced line
  const exact = new Map(), byKey = new Map();
  const toPattern = (k, v) => {
    const names = [];
    const src = norm(k).split(/(\{\w+\})/).map(part => {
      const m = /^\{(\w+)\}$/.exec(part);
      if (m) { names.push(m[1]); return m[1] === 'rest' ? '([\\s\\S]*?)' : '(?!· )((?:(?! · )[\\s\\S])*?)'; }      // (one part of "a · b · c", never two)
      return part.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
    }).join('');
    return { re: new RegExp('^' + src + '$'), names, zh: v, weight: k.replace(/\{\w+\}/g, '').length };
  };
  let patterns = [];
  // A table more: what it says about a phrase counts from now on.
  function readTable(table) {
    const put = (k, v) => { if (isPattern(k)) byKey.set(norm(k), toPattern(k, v)); else exact.set(norm(k), v); };
    for (const [k, v] of Object.entries(table)) {
      put(k, v);
      // '🥧 PIE FIGHT' is there, 'PIE FIGHT' is not: the words without the picture in front mean the same.
      const pic = /^[\p{Extended_Pictographic}\uFE0F\u200D]+ +/u.exec(k)?.[0], bare = pic && k.slice(pic.length);
      if (pic && v.startsWith(pic) && !(bare in table) && !exact.has(norm(bare)) && !byKey.has(norm(bare))) put(bare, v.slice(pic.length));
      if (/\bpress F /i.test(k)) put(k.replace(/(press) F /i, '$1 {key} '), v.replace('F', '{key}'));               // the key may be another one by now
    }
    patterns = [...byKey.values()].sort((a, b) => b.weight - a.weight);   // the most specific (longest literal) first
    cache.clear();
  }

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
  const abilityName = s => lang !== 'zh' || !s ? s : s.split(' · ').map(part => { const [, name, dots = ''] = /^\s*(.*?)(\s+[●○ ]+)?\s*$/.exec(part); return (ABILITY[name] || ABILITY_CAPS[name.toUpperCase()] || t(name)) + dots; }).join(' · ');      // (dots: how far a combo is)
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
    if (next !== 'en' && next !== 'zh') return;
    wanted = next;
    if (next === lang) return;
    if (next === 'zh' && !here) { bringWords().then(() => { if (wanted === 'zh') setLang('zh'); }, e => console.warn('[i18n]', e.message)); return; }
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

  // add: the words themselves, and more Chinese that comes with a part of the game fetched later (story-modes-zh.js).
  window.I18N = { t, both: name => (name + ' ' + t(name)).toLowerCase(), add: table => { readTable(table); translateTree(document.body); }, exact: exactOnly, ability: abilityName, setLang, get lang() { return lang; }, translate: translateTree };

  // Loaded at the top of <body>: the observer translates the static markup as it comes in, before it is seen.
  if (lang === 'zh') {
    if (document.readyState === 'loading') { document.write(WORDS.map(file => `<script src="${wordsURL(file)}"></script>`).join('')); coming = Promise.resolve(); here = true; }      // (the page waits for them: no English is seen first)
    else { lang = 'en'; setLang('zh'); }
  }
  applyLangAttr();
  document.addEventListener('DOMContentLoaded', applyLangAttr);      // the EN / 中文 buttons are here now
  translateTree(document.body);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-lang]');
    if (b) setLang(b.dataset.lang);
  });
})();
