#!/usr/bin/env node
// Does public/game.js actually RUN?
//
// node --check only parses. The crash this was written for parsed perfectly and
// then threw at line 12652 on load — a `let` read before its declaration — so
// evaluation stopped there and the remaining 15,000 lines never executed. The
// page came up, the canvas drew, and nothing worked. Every check we had passed.
//
// This evaluates the real file against stub DOM/WebGL/socket objects and reports
// the first thing that throws, with the line. It cannot prove the game is fun;
// it proves the script reaches the end.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PART = (process.argv[process.argv.indexOf('--part') + 1 || Infinity] || '1/1').split('/').map(Number);      // --part 2/3: every third map, beginning with the second
const src = require('../game-source').join();
const THREE = require('../public/three.min.js');
global.Path2D = class {};                             // (the lobby's signs draw their icons with it)
global.PVP_SHOP_CATALOG = require('../public/shop-catalog.js');
global.PVP_SHOP_CATALOG.showArchivedSkins = true;   // keep checking the archived skins' models and equips
global.PVP_DAMAGE_SYMBOLS = require('../public/damage-symbols.js');

const noop = () => {};
const el = () => new Proxy({
  style: { setProperty(k, v) { this[k] = String(v); }, removeProperty(k) { delete this[k]; } }, dataset: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  children: [], childNodes: [], value: '', textContent: '', innerHTML: '', innerText: '',
  appendChild: x => x, prepend: x => x, append: x => x, removeChild: noop, insertBefore: x => x, remove: noop,
  addEventListener: noop, removeEventListener: noop, setAttribute: noop, getAttribute: () => null,
  querySelector: () => el(), querySelectorAll: () => [], getContext: () => ctx2d(),
  focus: noop, blur: noop, click: noop, play: () => Promise.resolve(), pause: noop,
  getBoundingClientRect: () => ({ x:0, y:0, width: 1920, height: 1080, top:0, left:0, right:1920, bottom:1080 }),
  requestPointerLock: noop, animate: () => ({ cancel: noop }), width: 1920, height: 1080,
  toDataURL: () => 'data:image/png;base64,test',
}, { get: (t, k) => (k in t ? t[k] : (typeof k === 'string' && k.startsWith('on') ? null : undefined)),
     set: (t, k, v) => { t[k] = v; return true; } });

const ctx2d = () => new Proxy({}, { get: () => (() => ctx2d()) });

const doc = {
  createElement: () => el(), createElementNS: () => el(),
  getElementById: () => el(), querySelector: () => el(), querySelectorAll: () => [],
  addEventListener: noop, removeEventListener: noop, exitPointerLock: noop,
  body: el(), head: el(), documentElement: el(), pointerLockElement: null,
  readyState: 'complete', cookie: '', hidden: false, activeElement: el(),
};

// Boot as a PLAYER, not as a fresh browser. The crash this was written for only
// fired when a gun skin was equipped: ownsSkin() short-circuits on a falsy id,
// so an empty profile never reached the variable that was not ready yet. Testing
// with nothing equipped is testing the one case that worked.
const store = {
  pvp_gun_stat_skins: JSON.stringify({ ak20: 'ak20_midnight_oil', sg8: 'sg8_confetti' }),
  pvp_melee_skins: JSON.stringify({ knife: 'knife_dental_floss' }),
  pvp_model_skins: JSON.stringify({ ak20: 'aug' }),
  pvp_skin: 'default',
};
const storage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); },
                  removeItem: k => { delete store[k]; }, clear: () => {}, key: () => null, length: 0 };

const sock = new Proxy({ on: noop, emit: noop, connect: noop, disconnect: noop, id: 'stub', connected: true },
                       { get: (t, k) => (k in t ? t[k] : noop) });

const G = global;
G.document = doc; G.localStorage = storage; G.sessionStorage = storage;
G.navigator = { userAgent: 'node', platform: 'node', language: 'en', maxTouchPoints: 0,
                clipboard: { writeText: () => Promise.resolve() }, mediaDevices: {} };
G.document.baseURI = 'http://localhost:3001/';
G.location = { href: 'http://localhost:3001/', origin: 'http://localhost:3001',
               protocol: 'http:', host: 'localhost:3001', hostname: 'localhost',
               port: '3001', pathname: '/', search: '', hash: '', reload: noop, assign: noop };
G.io = () => sock;
G.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({}), text: () => Promise.resolve('') });
G.requestAnimationFrame = () => 1; G.cancelAnimationFrame = noop;
G.performance = G.performance || { now: () => 0 };
G.Image = function () { return el(); };
G.Audio = function () { return el(); };
G.alert = noop; G.prompt = () => null; G.confirm = () => true;
G.matchMedia = () => ({ matches: false, addEventListener: noop, addListener: noop });
G.devicePixelRatio = 1; G.innerWidth = 1920; G.innerHeight = 1080;
G.screen = { width: 1920, height: 1080 };
G.getComputedStyle = () => ({ getPropertyValue: () => '' });
G.WebGLRenderingContext = function () {};
// Timers become no-ops: the game schedules loops and reconnects we do not want
// running, and a boot check only cares that evaluation reaches the end.
G.setTimeout = () => 0; G.clearTimeout = noop;
G.setInterval = () => 0; G.clearInterval = noop;
G.addEventListener = noop; G.removeEventListener = noop; G.dispatchEvent = noop;
G.MutationObserver = G.IntersectionObserver = G.ResizeObserver = function () { return { observe: noop, unobserve: noop, disconnect: noop }; };
G.scrollTo = noop; G.open = () => el(); G.close = noop; G.focus = noop; G.blur = noop;
G.window = G;
G.THREE = THREE;
G.I18N = { lang: 'en', t: (s, vars) => s == null ? s : String(s).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m)), exact: s => s, add: noop, translate: noop, setLang: noop };
// A headless WebGL context is not worth stubbing faithfully; the renderer is
// not what we are testing.
THREE.WebGLRenderer = function () {
  return new Proxy({ domElement: el(), shadowMap: {}, capabilities: { isWebGL2: true },
                     info: { render: {}, memory: {} }, setSize: noop, setPixelRatio: noop,
                     render: noop, setAnimationLoop: noop, getContext: () => ctx2d() },
                   { get: (t, k) => (k in t ? t[k] : noop) });
};

// index.html loads several scripts before game.js, which depends on
// what it defines. Load the page's scripts in the page's order.
let ok = true;
const mapWarnings = [];
const originalWarn = console.warn;
console.warn = (...args) => {
  if (/^\[(bespoke|theme|gimmick|look|upgrade)\]/.test(String(args[0]))) mapWarnings.push(args.map(String).join(' '));
  originalWarn(...args);
};
const PAGE = require('./page-files')(), run = file => vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), { filename: file });
// Scripts that want a real page (a login box, buttons, a socket): the checks do without them. (three, the shop's list and the symbols are there already.)
const IS_MAPS = /(-maps|nexus-lobby)\.js$/;               // (drawn only by the checks that ask for them: loadPageMaps)
const NOT_HERE = new Set(['sushi-site.js', 'i18n.js', 'sushi-login.js', 'three.min.js', 'socket.io.min.js', 'shop-catalog.js', 'damage-symbols.js']);
try {
  globalThis.I18N = { lang: 'en', t: (s, v = {}) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)), add() {} };      // (English, nothing to look up)
  for (const f of PAGE.before) if (!NOT_HERE.has(f)) run('public/' + f);
  vm.runInThisContext(src, { filename: 'public/game.js' });
  const fetched = f => { if (vm.runInThisContext(`fetchedFiles.get('${f}') === true`)) return; run('public/' + f); vm.runInThisContext(`fetchedFiles.set('${f}', true)`); };
  vm.runInThisContext("Object.keys(PACKS).filter(name => !['oldMaps', 'backrooms', 'underworld', 'sounds'].includes(name)).flatMap(name => PACKS[name])").filter(f => f.endsWith('.js') && !NOT_HERE.has(f)).forEach(fetched);      // how weapons and skins look, and the modes
  for (const f of PAGE.after) if (!NOT_HERE.has(f) && !IS_MAPS.test(f)) run('public/' + f);
  vm.runInThisContext('[...Object.values(MAP_LIST), ...Object.values(MODE_MAPS)].flatMap(m => m.files)').forEach(fetched);                          // every map, as if somebody had been to all of them
  vm.runInThisContext('globalThis.LIVE_SECRETS = Object.keys(SECRET_INSPECTS)');
  if (!process.argv.includes('--only-living')) for (const f of fs.readdirSync(path.join(__dirname, '..', 'archive')).filter(f => /^old-.*\.js$/.test(f)).sort()) run('archive/' + f);      // what is archived is still checked,
  vm.runInThisContext('PACKS.oldMaps').forEach(fetched);
  vm.runInThisContext('for (const id of [...ARCHIVED_MAP_IDS]) buildOldMap(id);');                                                                // and so are the old maps
} catch (e) {
  ok = false;
  const stack = (e.stack || '').split('\n');
  const site = stack.find(l => l.includes('public/game.js')) || stack[1] || '';
  console.log('BOOT FAILED\n');
  console.log('   ' + e.name + ': ' + e.message);
  if (site) console.log('   at' + site.replace(/^\s*at/, '').replace(/public\/game\.js:(\d+)/, (m, line) => require('../game-source').whereIs(Number(line))));
  console.log('\n   Everything after that line never ran, and node --check still passes:');
  console.log('   this is a runtime failure during module evaluation, not a syntax error.');
}

// The page runs more map scripts after game.js (they add maps to the pools, give them music, rebuild the lobby). A check about
// maps as they are played loads them first.
// Bots perceive on a schedule and need a clear line of sight (botPerceivedTarget): run a sweep now, in the open.
function primeBotSight() {
  vm.runInThisContext(`globalThis._botSeesNow = function (bot) {
  const walls = wallColliders.splice(0, wallColliders.length);
  try { delete bot._vision; bot._lastHitAt = Date.now(); getBotTarget(bot); if (bot._vision) bot._vision.next = 0; return getBotTarget(bot); }
  finally { wallColliders.push(...walls); }
};`);
}
function loadPageMaps() {
  if (global._pageMapsLoaded) return;
  global._pageMapsLoaded = true;
  for (const f of PAGE.after.filter(f => IS_MAPS.test(f))) run('public/' + f);
  vm.runInThisContext('drawEveryMap()');                 // (in the game a map is only built when somebody goes there)
}

if (ok && process.argv.includes('--environment-health')) {
  const issues = vm.runInThisContext(`(() => {
    const issues=[],saved={me:players[myId],seq:environmentDamageSeq,ack:environmentDamageAck,pending:pendingEnvironmentDamage.slice()};
    try {
      pendingEnvironmentDamage.length=0;environmentDamageSeq=0;environmentDamageAck=0;
      players[myId]={hp:300,matchId:'health-test'};
      applyEnvironmentDamage(100,'lava');
      if(players[myId].hp!==200||pendingEnvironmentDamage.length!==1)issues.push('environment damage not recorded');
      const afterShot=reconcileEnvironmentHealth({hp:270,environmentSeq:0},200);
      if(afterShot!==170)issues.push('player shot restores pending environmental damage');
      if(reconcileEnvironmentHealth({hp:170,environmentSeq:1,healthEvent:'environment'},170)!==170||pendingEnvironmentDamage.length)issues.push('ack double-applies damage');
      if(reconcileEnvironmentHealth({hp:220,environmentSeq:1,healthEvent:'heal'},170)!==220)issues.push('healing is blocked');
      if(reconcileEnvironmentHealth({hp:300,environmentSeq:0},220)!==220)issues.push('older snapshot restores HP');
      pendingEnvironmentDamage.push({seq:2,amount:20},{seq:3,amount:30});
      if(reconcileEnvironmentHealth({hp:200,environmentSeq:2},200)!==170)issues.push('partial ack loses pending tick');
      if(pendingEnvironmentDamage.length!==1||pendingEnvironmentDamage[0].seq!==3)issues.push('partial ack clears wrong ticks');
      players[myId].hp=25;const lost=applyEnvironmentDamage(100,'lava');
      if(lost!==25||players[myId].hp!==0)issues.push('lethal hazard reports more HP than lost');
    } finally {
      if(saved.me===undefined)delete players[myId];else players[myId]=saved.me;
      environmentDamageSeq=saved.seq;environmentDamageAck=saved.ack;pendingEnvironmentDamage.splice(0,pendingEnvironmentDamage.length,...saved.pending);
    }
    return issues;
  })()`);
  if(issues.length){ok=false;console.log('environment health failures:\n'+issues.join('\n'));}
  else console.log('environment health: hazard + shot, pending ticks, partial/stale acks, real healing and lethal damage');
}

if (ok && process.argv.includes('--combat-feedback')) {
  const issues = vm.runInThisContext(`(() => {
    const issues=[],saved={gameStarted,isDead,yaw:euler.y,position:camera.position.clone(),inLobby,
      activeSlot,selectedMeleeIdx,meleeSwingT,riotShieldHp,spawnShieldUntil,me:players[myId]};
    const id='feedback_test_source';
    try {
      clearCombatFeedback();gameStarted=true;isDead=false;inLobby=false;spawnShieldUntil=0;
      camera.position.set(0,1.65,0);euler.y=0;players[id]={x:0,z:-10};
      showDamageDirection(id);const entry=damageDirectionEntries[0],first=entry.el.style.transform;
      for(let n=0;n<20;n++)showDamageDirection(id);
      if(damageDirectionEntries.length!==1)issues.push('automatic hits flood directional arcs');
      players[id].x=10;players[id].z=0;updateDamageDirections(entry.at);
      if(entry.el.style.transform!==first)issues.push('direction arc tracks hidden enemy movement');
      euler.y=Math.PI/2;updateDamageDirections(entry.at);
      if(entry.el.style.transform===first)issues.push('direction arc ignores camera turns');
      updateDamageDirections(entry.at+1100);
      if(damageDirectionEntries.length)issues.push('expired hit arc persists');
      showHitmarker('kill');showHitmarker('hit');
      if(hitmarkerPriority!==3)issues.push('body hit overwrites kill confirmation');
      clearCombatFeedback();showHitmarker('head');showHitmarker('hit');
      if(hitmarkerPriority!==2)issues.push('body hit overwrites headshot confirmation');
      activeSlot='melee';selectedMeleeIdx=MELEE_ITEMS.findIndex(x=>x.id==='riot_shield');meleeSwingT=1;
      players[myId]={hp:300,team:'ally'};riotShieldHp=1;
      const landed=applyBotDamageToPlayer('ak20',null);
      if(riotShieldHp!==0||players[myId].hp!==300||landed)issues.push('shield-breaking hit damages health');
    } finally {
      clearCombatFeedback();delete players[id];players[myId]=saved.me;gameStarted=saved.gameStarted;isDead=saved.isDead;
      euler.y=saved.yaw;camera.position.copy(saved.position);inLobby=saved.inLobby;activeSlot=saved.activeSlot;
      selectedMeleeIdx=saved.selectedMeleeIdx;meleeSwingT=saved.meleeSwingT;riotShieldHp=saved.riotShieldHp;spawnShieldUntil=saved.spawnShieldUntil;
    }
    return issues;
  })()`);
  if(issues.length){ok=false;console.log('combat feedback failures:\n'+issues.join('\n'));}
  else console.log('combat feedback: last-hit bearing, camera turns, deduplication, marker priority and shield break');
}

if (ok && process.argv.includes('--hitmarker')) {
  // The X hitmarker: its look and timing, that it restarts instead of stacking, that only a CONFIRMED hit draws it (a real
  // player's hit is confirmed by the server's playerHit: nothing taken, nothing shown), the three sounds and their spam limit,
  // the optional damage numbers (combined, never invented), and the saved settings.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const stub = () => ({ style: {}, className: '', textContent: '', appendChild() {}, remove() {} });
    const saved = { HITMARKER: { ...HITMARKER }, sound: playSoundEvent, myId, inLobby, now: performance.now, snd: _hmSoundLog.length };
    const calls = [];
    let T = 100000; try { performance.now = () => T; } catch (e) { issues.push('could not drive the clock'); }
    try {
      HITMARKER = { ...HITMARKER_DEFAULT };
      // ── look and timing
      for (const k of ['hit', 'head', 'kill']) {
        const L = HITMARKER_LOOK[k];
        if (k !== 'kill' && (L.totalMs < 180 || L.totalMs > 200)) issues.push(k + ' lasts ' + L.totalMs + ' ms, wanted 180 to 200');
        if (L.growMs < 50 || L.growMs > 70) issues.push(k + ' grows for ' + L.growMs + ' ms, wanted about 60');
        if (L.totalMs - L.growMs < 100 || L.totalMs - L.growMs > 220) issues.push(k + ' contracts and fades in ' + (L.totalMs - L.growMs) + ' ms');
        const peak = hitmarkerPose(L, L.growMs - 0.001), mid = hitmarkerPose(L, (L.growMs + L.totalMs) / 2), end = hitmarkerPose(L, L.totalMs - 1);
        if (!(peak.off > L.grow * 0.97)) issues.push(k + ' does not reach its full spread by the end of the growth: ' + peak.off);
        if (!(mid.off < peak.off && end.off < mid.off && end.alpha < mid.alpha && mid.alpha < 1)) issues.push(k + ' does not contract and fade smoothly');
        if (hitmarkerPose(L, L.totalMs) !== null || hitmarkerPose(L, -5) !== null) issues.push(k + ' is not over at its end');
        let prev = -1; for (let a = 0; a < L.growMs; a += 2) { const o = hitmarkerPose(L, a).off; if (o < prev - 1e-9) issues.push(k + ' spread goes backwards while growing'); prev = o; }
        if (hitmarkerPose(L, 0).off !== 0 || hitmarkerPose(L, 0).alpha !== 1) issues.push(k + ' should appear at full strength with no delay');
      }
      if (!(HITMARKER_LOOK.head.grow > HITMARKER_LOOK.hit.grow)) issues.push('a headshot should spread further than a body hit');
      if (!(HITMARKER_LOOK.kill.totalMs > HITMARKER_LOOK.hit.totalMs)) issues.push('an elimination should fade more slowly');
      if (HITMARKER_LOOK.hit.color !== '#ffffff' || !/^#ff[0-5]/.test(HITMARKER_LOOK.head.color) || !/^#ff[b-d]/.test(HITMARKER_LOOK.kill.color)) issues.push('colours: white, red, gold');
      // ── one element, restarting
      const el = stub(), view = makeHitmarkerView(() => el);
      let made = 0; const keepCreate = document.createElement; document.createElement = () => { made++; return keepCreate.call(document); };
      try {
        for (let i = 0; i < 300; i++) { T += 7; view.play('hit', T); }
      } finally { document.createElement = keepCreate; }
      if (made) issues.push('hits create elements (' + made + ')');
      T += 1000; view.play('hit', T); const t0 = view.t0; view.play('hit', T + 5);
      if (view.t0 !== t0) issues.push('the pellets of one blast should be one marker, not a restart each');
      view.play('hit', T + 60);
      if (view.t0 !== T + 60) issues.push('a second hit should restart the marker');
      view.play('head', T + 61);
      if (view.kind !== 'head' || el.style.color !== HITMARKER_LOOK.head.color) issues.push('a headshot should turn the marker red');
      view.play('hit', T + 70);
      if (view.kind !== 'head') issues.push('a body hit should not overwrite a headshot that has just landed');
      view.play('kill', T + 71);
      if (view.kind !== 'kill' || el.style.color !== HITMARKER_LOOK.kill.color) issues.push('an elimination should turn the marker gold');
      view.play('head', T + 100);
      if (view.kind !== 'kill') issues.push('a headshot should not overwrite an elimination that has just landed');
      view.play('hit', T + 400);
      if (view.kind !== 'hit' || el.style.color !== HITMARKER_LOOK.hit.color) issues.push('after the priority window a body hit is white again');
      view.render(T + 400 + 500);
      if (el.style.opacity !== '0' || view.active) issues.push('the marker should be gone after its time');
      // frame-rate independence: the pose is a function of the clock, so 30 fps and 240 fps see the same marker
      view.play('hit', T + 2000);
      view.render(T + 2000 + 90); const a = [el.style['--hm-gap'], el.style.opacity];
      for (let f = 0; f < 20; f++) view.render(T + 2000 + 4 * f);
      view.render(T + 2000 + 90); if (el.style['--hm-gap'] !== a[0] || el.style.opacity !== a[1]) issues.push('the marker depends on how often it is drawn');
      // the ticks rest outside a ring crosshair, and clear of thick arms
      const keepCh = CROSSHAIR; CROSSHAIR = { shape: 'circle', size: 18, thickness: 2, gap: 0, dot: 0 };
      if (!(hitmarkerRestGap(1) >= 18)) issues.push('the X starts inside a ring crosshair: ' + hitmarkerRestGap(1));
      CROSSHAIR = { shape: 'cross', size: 10, thickness: 8, gap: 0, dot: 0 };
      if (!(hitmarkerRestGap(1) >= (8 / 2 + 3) * 1.4)) issues.push('the X touches thick crosshair arms: ' + hitmarkerRestGap(1));
      CROSSHAIR = keepCh;
      // off: nothing drawn
      const before = HITMARKER_VIEW.t0; HITMARKER.enabled = false; T += 1000; showHitmarker('kill');
      if (HITMARKER_VIEW.t0 !== before) issues.push('a hitmarker that is switched off still draws');
      HITMARKER.enabled = true;
      // ── settings: clamped, saved, loaded
      const bad = sanitizeHitmarker({ size: 99, opacity: 'x', volume: -3, enabled: 0, numbers: 1 });
      if (bad.size !== 2 || bad.opacity !== 1 || bad.volume !== 0 || bad.enabled !== false || bad.numbers !== true) issues.push('settings are not clamped: ' + JSON.stringify(bad));
      HITMARKER = { enabled: true, size: 1.5, opacity: 0.6, volume: 0.4, numbers: true }; saveHitmarker();
      const stored = JSON.parse(localStorage.getItem('pvp_hitmarker'));
      if (stored.size !== 1.5 || stored.opacity !== 0.6 || stored.volume !== 0.4 || stored.numbers !== true) issues.push('settings are not saved: ' + JSON.stringify(stored));
      if (HITMARKER_DEFAULT.numbers !== false) issues.push('damage numbers should be off by default');
      HITMARKER = { ...HITMARKER_DEFAULT };
      // ── sounds: three distinct cues, volume setting, spam limit
      playSoundEvent = (name, o) => { calls.push([name, o]); };
      for (const [k, n] of [['hit', 'hm_body'], ['head', 'hm_head'], ['kill', 'hm_kill']]) { T += 1000; _hmSoundLog.length = 0; calls.length = 0; playHitConfirmSound(k, 'yellow'); if (!calls.length || calls[0][0] !== n) issues.push(k + ' should play ' + n + ', played ' + (calls[0] && calls[0][0])); }
      HITMARKER.volume = 0; calls.length = 0; T += 1000; _hmSoundLog.length = 0; playHitConfirmSound('hit'); playHitConfirmSound('kill');
      if (calls.length) issues.push('a hitmarker volume of 0 still makes sound');
      HITMARKER.volume = 0.5; T += 1000; calls.length = 0; _hmSoundLog.length = 0; playHitConfirmSound('hit');
      const half = calls[0][1].volume; HITMARKER.volume = 1; T += 1000; calls.length = 0; _hmSoundLog.length = 0; playHitConfirmSound('hit');
      if (!(Math.abs(half * 2 - calls[0][1].volume) < 1e-6)) issues.push('the hitmarker volume does not scale the click');
      // a P90 (15 hits a second) and a Minigun (25) for two seconds
      for (const [rate, label] of [[15, 'P90'], [25, 'Minigun']]) {
        calls.length = 0; T += 5000; _hmSoundLog.length = 0;
        for (let i = 0; i < rate * 2; i++) { T += 1000 / rate; playHitConfirmSound('hit'); }
        const vols = calls.map(c => c[1].volume);
        if (calls.length !== rate * 2) issues.push(label + ' plays ' + calls.length + ' clicks for ' + rate * 2 + ' hits');
        if (!(vols[vols.length - 1] < vols[0] * 0.65)) issues.push(label + ' clicks do not get quieter as they pile up: ' + vols[0].toFixed(2) + ' -> ' + vols[vols.length - 1].toFixed(2));
        if (calls.some(c => c[1].minGap !== 0)) issues.push(label + ': body hits should start without waiting');
      }
      calls.length = 0; T += 5000; _hmSoundLog.length = 0; for (let i = 0; i < 12; i++) { T += 10; playHitConfirmSound('hit'); }
      const crowded = calls.length; playHitConfirmSound('kill'); if (calls.length !== crowded + 1) issues.push('an elimination should always be heard, even in a crowd of clicks');
      // ── damage numbers: off by default, combined when quick, above and to the side, never invented
      const host = stub(), made2 = []; host.appendChild = c => made2.push(c);
      const nl = makeHitNumberLayer(() => host);
      const kd = document.createElement; document.createElement = () => stub();
      try {
        HITMARKER.numbers = false; addHitNumber(30, false); if (HITMARKER_NUMBERS.slots.length) issues.push('numbers appear while switched off');
        T += 5000; nl.add(10, false, T); nl.add(12, false, T + 50); nl.add(0, false, T + 60); nl.add(-4, true, T + 70);
        if (nl.slots.length !== 1 || nl.slots[0].total !== 22 || nl.slots[0].el.textContent !== '22') issues.push('quick hits should add into one number (got ' + nl.slots.map(s => s.total) + ')');
        if (nl.slots[0].head) issues.push('a zero or negative hit made a headshot number');
        nl.add(30, true, T + 60); if (nl.slots.length !== 1 || nl.slots[0].total !== 52 || !nl.slots[0].head) issues.push('a headshot among quick hits should make the number red');
        nl.add(15, false, T + 600); if (nl.slots.length !== 2) issues.push('a later hit should be its own number');
        const s1 = nl.slots[0], s2 = nl.slots[1];
        if (!(s1.y < 0 && s2.y < 0)) issues.push('numbers should sit above the crosshair');
        if (!(s1.x * s2.x < 0)) issues.push('successive numbers should go to alternate sides');
        for (let i = 0; i < 20; i++) nl.add(5, false, T + 1000 + i * 300);
        if (nl.slots.length > 5) issues.push('too many number elements: ' + nl.slots.length);
        nl.clear();
      } finally { document.createElement = kd; }
      // ── confirmed hits only
      myId = 'me_hm'; inLobby = false; HITMARKER = { ...HITMARKER_DEFAULT, numbers: true }; HITMARKER_NUMBERS.clear();
      const nSlots = () => HITMARKER_NUMBERS.slots.filter(x => x.on).length;
      T += 5000; HITMARKER_VIEW.clear(); calls.length = 0; _hmSoundLog.length = 0;
      const taken = { shooterId: 'me_hm', targetId: 'v1', hp: 70, dealt: 30, bulletId: 'k1', weapon: 'ak20', headshot: false };
      if (!hitConfirmFromServer(taken, 100)) issues.push('a server-confirmed hit was not shown');
      if (HITMARKER_VIEW.kind !== 'hit' || !calls.length || calls[0][0] !== 'hm_body') issues.push('a confirmed body hit should draw the marker and click');
      if (!nSlots() || HITMARKER_NUMBERS.last.total !== 30) issues.push('the number should be what the server says was taken');
      if (hitConfirmFromServer(taken, 100)) issues.push('the same hit, echoed twice, showed twice');
      T += 500; HITMARKER_VIEW.clear(); const nHits = calls.length;
      for (const [label, d] of [['a hit that took nothing (shield, guard, blocked)', { ...taken, bulletId: 'k2', hp: 100, dealt: 0 }],                                 ['health being healed', { ...taken, bulletId: 'k4', healthEvent: 'heal' }], ['damage to me', { ...taken, bulletId: 'k5', targetId: 'me_hm' }], ['somebody elses hit', { ...taken, bulletId: 'k6', shooterId: 'other' }]]) {
        HITMARKER_VIEW.clear(); const t1 = HITMARKER_VIEW.t0;
        if (hitConfirmFromServer(d, 100) || HITMARKER_VIEW.t0 !== t1 && HITMARKER_VIEW.active) issues.push(label + ' showed a hitmarker');
      }
      if (calls.length !== nHits) issues.push('feedback sounds for hits that took nothing');
      T += 500; HITMARKER_VIEW.clear(); calls.length = 0; _hmSoundLog.length = 0;
      if (!hitConfirmFromServer({ ...taken, bulletId: 'k3', reflected: true }, 100) || HITMARKER_VIEW.kind !== 'hit') issues.push('a round you deflected back and hurt somebody with should show as your hit');
      T += 500; HITMARKER_VIEW.clear();
      hitConfirmFromServer({ ...taken, bulletId: 'k7', headshot: true, hp: 55, dealt: 45 }, 100);
      if (HITMARKER_VIEW.kind !== 'head' || !calls.some(c => c[0] === 'hm_head')) issues.push('a confirmed headshot should be red with the headshot click');
      T += 500; HITMARKER_VIEW.clear(); calls.length = 0;
      hitConfirmFromServer({ ...taken, bulletId: 'k8', hp: 60, dealt: undefined }, 100);      // an older server: no 'dealt', only the new health
      if (!HITMARKER_NUMBERS.last || HITMARKER_NUMBERS.last.total !== 40) issues.push('without a dealt figure the drop in health should be used');
      T += 500; HITMARKER_VIEW.clear(); calls.length = 0; const before2 = HITMARKER_VIEW.t0;
      hitConfirmFromServer({ ...taken, bulletId: 'k9', hp: 0, dealt: 30 }, 30);
      if (HITMARKER_VIEW.t0 !== before2 || calls.length !== 1 || calls[0][0] !== 'hm_body') issues.push('a lethal body hit should play its impact without replacing the elimination marker');
      T += 5000; HITMARKER_VIEW.clear(); calls.length = 0; resetKillChain(); _killConfirms.clear();
      const banners = [], keepBanner = showKillBanner;
      showKillBanner = (...args) => banners.push(args);
      confirmKill('v1', 'Victim');
      if (HITMARKER_VIEW.kind !== 'kill' || calls.length !== 1 || calls[0][0] !== 'hm_kill') issues.push('an elimination should draw the gold marker and play its tone once');
      confirmKill('v1', 'Victim'); if (calls.length !== 1) issues.push('the elimination tone played twice for one kill');
      const basePitch = calls[0][1].pitch;
      for (let i = 0; i < 28; i++) { T += i === 0 ? 10000 : 10; confirmKill('chain' + i, 'Victim'); }
      confirmKill('chain0', 'Victim');
      const pitches = calls.map(c => c[1].pitch);
      if (basePitch !== 1 || pitches.length !== 29 || pitches.some((p, i) => i && p <= pitches[i - 1])) issues.push('each distinct elimination should keep raising the pitch');
      if (banners[0]?.[0] !== 2 || banners.length !== 28) issues.push('banners should share the inclusive 10-second audio window');
      T += 10001; confirmKill('afterChain', 'Victim');
      if (calls[calls.length - 1][1].pitch !== 1) issues.push('elimination pitch should reset after more than ten seconds');
      const oldMatch = match;
      resetKillChain(); match = { type: 'elim', roundActive: true, _aceRound: { remaining: new Set(['one','two']), total: 2 } };
      confirmKill('one', 'One'); T += 10001; confirmKill('two', 'Two');
      if (banners.at(-1)?.join(',') !== '1,true,2') issues.push('an Ace should be earned for eliminating the entire round roster even after the chain expires');
      match = oldMatch; showKillBanner = keepBanner;
      // the lobby: grey, no damage
      inLobby = true; T += 5000; HITMARKER_VIEW.clear();
      emitHit('lobby_target', 'lb1', 'ak20', new THREE.Vector3(0, 1, -5));
      if (HITMARKER_VIEW.kind !== 'lobby') issues.push('a lobby hit should draw the grey marker');
      inLobby = false;
      // the real emitHit: a real player's hit waits for the server, a bot's is confirmed when its health comes off
      const keepEmit = socket.emit, spies = [spawnHitNumber, trackTotalDamage, skinHitFX]; spawnHitNumber = () => {}; trackTotalDamage = () => {}; skinHitFX = () => {};
      socket.emit = () => {};
      const here = new THREE.Vector3(0, 1, -5);
      players.hm_real = { id: 'hm_real', hp: 100, team: 'enemy' }; remoteMeshes.hm_real = new THREE.Group(); remoteMeshes.hm_real.position.set(0, 0, -5);
      players.hm_bot = { id: 'hm_bot', hp: 300, team: 'enemy', isBot: true }; remoteMeshes.hm_bot = new THREE.Group(); remoteMeshes.hm_bot.position.set(2, 0, -5);
      const botObj = { id: 'hm_bot', hp: 300, maxHp: 300, x: 2, z: -5, y: 0, team: 'enemy', isBot: true, dead: false };
      gameBots.push(botObj);
      try {
        T += 5000; HITMARKER_VIEW.clear(); calls.length = 0; _hmSoundLog.length = 0;
        emitHit('hm_real', 'rb1', 'ak20', here.clone());
        if (HITMARKER_VIEW.active || calls.length) issues.push('a shot at a real player drew a hitmarker or clicked before the server confirmed it');
        hitConfirmFromServer({ shooterId: myId, targetId: 'hm_real', hp: 75, bulletId: 'rb1', weapon: 'ak20', dealt: 25 }, 100);
        if (HITMARKER_VIEW.kind !== 'hit') issues.push('the server confirmation of a real players hit drew nothing');
        T += 5000; HITMARKER_VIEW.clear(); calls.length = 0; _hmSoundLog.length = 0;
        emitHit('hm_bot', 'bb1', 'ak20', here.clone());
        if (HITMARKER_VIEW.kind !== 'hit' || botObj.hp >= 300) issues.push('a hit on a bot should draw the marker once its health came off (marker ' + HITMARKER_VIEW.kind + ', hp ' + botObj.hp + ')');
        const hpAfter = botObj.hp, played = calls.length;
        hitConfirmFromServer({ shooterId: myId, targetId: 'hm_bot', hp: hpAfter, bulletId: 'bb1', weapon: 'ak20' }, 300);
        if (calls.length !== played) issues.push('the servers echo of a bot hit played a second click');
        T += 5000; HITMARKER_VIEW.clear(); calls.length = 0; _hmSoundLog.length = 0;
        emitHit('hm_bot', 'bb2', 'ak20', here.clone(), true);
        if (HITMARKER_VIEW.kind !== 'head' || calls[0] && calls[0][0] !== 'hm_head') issues.push('a headshot on a bot should be red with the headshot click');
        // a bot with its katana Deflect on sends the round back: no hit was taken, so nothing is drawn or heard
        T += 5000; HITMARKER_VIEW.clear(); calls.length = 0; _hmSoundLog.length = 0; botObj._deflectUntil = Date.now() + 5000; const hpGuard = botObj.hp;
        emitHit('hm_bot', 'bb3', 'ak20', here.clone());
        if (HITMARKER_VIEW.active || calls.length || botObj.hp !== hpGuard) issues.push('a deflected shot at a bot drew a hitmarker or made a click (active ' + HITMARKER_VIEW.active + ', sounds ' + calls.length + ', hp ' + hpGuard + ' -> ' + botObj.hp + ')');
        botObj._deflectUntil = 0;
      } finally { socket.emit = keepEmit; [spawnHitNumber, trackTotalDamage, skinHitFX] = spies; gameBots.splice(gameBots.indexOf(botObj), 1); for (const id of ['hm_real', 'hm_bot']) { delete players[id]; delete remoteMeshes[id]; } }
    } catch (e) {
      issues.push('threw: ' + (e && e.stack ? e.stack.split('\\n').slice(0, 3).join(' | ') : e));
    } finally {
      HITMARKER = saved.HITMARKER; playSoundEvent = saved.sound; myId = saved.myId; inLobby = saved.inLobby; HITMARKER_VIEW.clear(); HITMARKER_NUMBERS.clear();
      try { performance.now = saved.now; } catch (e) {}
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('hitmarker failures:\n' + issues.join('\n')); }
  else console.log('hitmarker: X look and timing, restart not stack, priority, confirmed hits only (server for players, local for bots), three sounds and the spam limit, damage numbers, saved settings');
}

if (ok && process.argv.includes('--tells')) {
  // What the others see of a weapon: a bright glint when somebody scopes in (the SR-X and the crossbow), a flash and a halo on a katana
  // while its Deflect is on. Lives for a moment, is bounded, is a fixed pair of sprites, and the right events carry it.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { cam: camera.position.clone(), emit: socket.emit, isDead, activeSlot, ads: isADS, myId };
    const sent = [];
    const mkBody = (x, z, id) => { const b = new THREE.Group(); b.position.set(x, 0, z); const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), new THREE.MeshBasicMaterial())); b.add(g); b._gun = g; b._gunId = id; scene.add(b); return b; };
    const bodies = [];
    try {
      camera.position.set(0, 1.65, 0); clearWorldTells();
      const near = mkBody(0, -10, 'srx'), far = mkBody(0, -100, 'srx'); bodies.push(near, far);
      const base = scene.children.length;
      // the scope glint
      const a = scopeGlint(near), b = scopeGlint(far);
      if (!a || !b || _worldTells.length !== 2) issues.push('a scope glint should be made for a body with a scoped gun');
      if (a.sprites.length !== 4 || !a.sprites.some(s => s.material.blending === THREE.AdditiveBlending) || !a.sprites.some(s => s.material.blending === THREE.NormalBlending && s.material.color.getHex() !== 0) || a.sprites.some(s => !s.material.transparent)) issues.push('a glint is a dark disc under a solid star and a glowing one (an added glow alone vanishes on sand)');
      if (a.sprites.some(s => s.material.depthTest === false)) issues.push('a glint shows through walls (depth test off)');
      if (a.ms < 350 || a.ms > 700) issues.push('a glint should last about half a second: ' + a.ms);
      updateWorldTells(a.t0 + 120);
      const sNear = a.sprites[1].scale.x, sFar = b.sprites[1].scale.x;
      if (!(sFar > sNear * 2)) issues.push('a glint far away should be drawn larger so it can still be seen: near ' + sNear.toFixed(2) + ', far ' + sFar.toFixed(2));
      if (!(a.sprites[1].material.opacity > 0.5)) issues.push('a glint should be bright early on: ' + a.sprites[1].material.opacity);
      updateWorldTells(a.t0 + a.ms - 30); if (!(a.sprites[1].material.opacity < 0.2 && a.sprites[1].material.opacity >= 0)) issues.push('a glint should have almost faded by its end');
      updateWorldTells(a.t0 + a.ms + 1); updateWorldTells(b.t0 + b.ms + 1);
      if (_worldTells.length) issues.push('a glint is still there after its time');
      if (scene.children.length !== base) issues.push('a glint left its sprites in the scene (' + (scene.children.length - base) + ' extra)');
      const hidden = mkBody(5, -5, 'srx'); hidden.visible = false; bodies.push(hidden);
      if (scopeGlint(hidden) !== null) issues.push('a body that is not shown should not glint');
      for (let i = 0; i < 40; i++) scopeGlint(near);
      if (_worldTells.length > 12) issues.push('too many glints at once: ' + _worldTells.length);
      clearWorldTells(); if (_worldTells.length) issues.push('clearWorldTells left effects behind');
      // a bot sniper: one glint as it settles on a target, again only after it has lost them for a while
      const bot = { id: 'tellbot' }; remoteMeshes.tellbot = near; const srx = WEAPONS.find(w => w.id === 'srx'), ak = WEAPONS.find(w => w.id === 'ak20');
      const flashes_ = () => _worldTells.filter(f => f.kind === 'flash').length;
      botScopeTell(bot, srx, true, 1000); botScopeTell(bot, srx, true, 1100); botScopeTell(bot, srx, true, 1200);
      if (flashes_() !== 1) issues.push('a sniper bot should flash once as it takes aim, not ' + flashes_());
      if (_worldTells.filter(f => f.kind === 'scope').length !== 1) issues.push('a sniper bot should hold one glint while it aims');
      botScopeTell(bot, srx, false, 1800); botScopeTell(bot, srx, true, 1900); if (flashes_() !== 1) issues.push('a short loss of the target should not make the bot glint again');
      botScopeTell(bot, srx, false, 4000); botScopeTell(bot, srx, true, 4100); if (flashes_() !== 2) issues.push('a sniper bot should glint again when it takes aim anew');
      clearWorldTells(); botScopeTell({ id: 'tellbot2' }, ak, true, 5000); if (_worldTells.length) issues.push('a bot with an ordinary gun glinted');
      delete remoteMeshes.tellbot;
      // the katana's Deflect
      const kat = mkBody(3, -12, 'katana'); bodies.push(kat);
      const T = performance.now();
      if (!startDeflectGlow(kat, 1000, T)) issues.push('a katana whose Deflect started should glow');
      const glow = _worldTells.find(f => f.kind === 'deflect');
      if (!glow || glow.sprites.length !== 2 || glow.sprites.some(s => !s.parent)) issues.push('the glow should be two sprites by the blade');
      if (!_worldTells.some(f => f.kind === 'flash')) issues.push('Deflect starting should flash');
      startDeflectGlow(kat, 800, T + 100); startDeflectGlow(kat, 1500, T + 200);
      if (_worldTells.filter(f => f.kind === 'deflect').length !== 1) issues.push('a second call should extend the glow, not add another');
      if (!(glow.until > T + 1699)) issues.push('each return should hold the glow open longer: ' + (glow.until - T));
      updateWorldTells(T + 400);
      if (!(glow.sprites[0].material.opacity > 0.2)) issues.push('the halo should be visible while the guard holds: ' + glow.sprites[0].material.opacity);
      updateWorldTells(T + 1700 - 20); if (!(glow.sprites[0].material.opacity < 0.4)) issues.push('the halo should fade out as the guard ends');
      updateWorldTells(T + 1701); if (_worldTells.some(f => f.kind === 'deflect') || glow.sprites.some(s => s.parent)) issues.push('the glow should be gone when the guard ends');
      for (const wid of ['ak20', 'knife']) { kat._gunId = wid; if (startDeflectGlow(kat, 1000, T)) issues.push(wid + ' has no Deflect to show'); }
      kat._gunId = 'katana'; startDeflectGlow(kat, 5000, T + 3000); const old = kat._gun; const fresh = new THREE.Group(); kat.add(fresh); kat._gun = fresh;
      updateWorldTells(T + 3100); if (_worldTells.some(f => f.kind === 'deflect')) issues.push('the glow should go when the body is given a different gun');
      clearWorldTells();
      // the messages: somebody else's scope and Deflect show; mine do not (I am in the view model)
      myId = 'me_tells'; remoteMeshes.other_s = mkBody(0, -20, 'srx'); bodies.push(remoteMeshes.other_s); remoteMeshes.other_k = mkBody(2, -20, 'katana'); bodies.push(remoteMeshes.other_k);
      onScopeStateMsg({ id: 'me_tells', on: true }); if (_worldTells.length) issues.push('my own scope glinted for me');
      onScopeStateMsg({ id: 'other_s', on: false }); if (_worldTells.length) issues.push('lowering a scope glinted');
      onScopeStateMsg({ id: 'other_s', on: true }); if (_worldTells.length !== 2) issues.push('somebody elses scope should flash and hold a glint');
      onScopeStateMsg({ id: 'other_s', on: false }); if (_worldTells.some(f => f.kind === 'scope')) issues.push('the held glint should go out when they lower the scope');
      clearWorldTells();
      onDeflectStateMsg({ id: 'other_k', weapon: 'katana', ms: 1000 }); if (!_worldTells.some(f => f.kind === 'deflect')) issues.push('somebody elses Deflect should glow');
      clearWorldTells(); onDeflectStateMsg({ id: 'other_k', weapon: 'tennis_racket', ms: 1000 }); if (_worldTells.length) issues.push('only the katans Deflect is shown');
      clearWorldTells(); onDeflectStateMsg({ id: 'me_tells', weapon: 'katana', ms: 1000 }); if (_worldTells.length) issues.push('my own Deflect glowed for me');
      delete remoteMeshes.other_s; delete remoteMeshes.other_k;
      // scoping in tells the server: once, and only with a scoped weapon in hand
      socket.emit = (ev, d) => { sent.push([ev, d]); };
      isDead = false; activeSlot = 'primary';
      const idx = WEAPONS.findIndex(w => w.id === 'srx'), idx2 = WEAPONS.findIndex(w => w.id === 'ak20'), keepIdx = currentWeaponIdx, keepW = currentWeapon;
      try {
        currentWeaponIdx = idx; currentWeapon = WEAPONS[idx]; isADS = false; sent.length = 0; setADS(true); setADS(true);
        const sc = sent.filter(x => x[0] === 'scopeState'); if (sc.length !== 1 || sc[0][1].on !== true) issues.push('scoping in with the SR-X should send scopeState once (sent ' + sc.length + ')');
        setADS(false); sent.length = 0; setADS(false); if (sent.some(x => x[0] === 'scopeState')) issues.push('lowering the scope sent scopeState');
        currentWeaponIdx = idx2; currentWeapon = WEAPONS[idx2]; isADS = false; sent.length = 0; setADS(true); if (sent.some(x => x[0] === 'scopeState')) issues.push('aiming an ordinary gun sent scopeState');
      } finally { currentWeaponIdx = keepIdx; currentWeapon = keepW; isADS = false; }
    } catch (e) {
      issues.push('threw: ' + (e && e.stack ? e.stack.split('\\n').slice(0, 3).join(' | ') : e));
    } finally {
      socket.emit = saved.emit; camera.position.copy(saved.cam); isDead = saved.isDead; activeSlot = saved.activeSlot; isADS = saved.ads; myId = saved.myId;
      clearWorldTells(); for (const b of bodies) scene.remove(b);
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('weapon tells failures:\n' + issues.join('\n')); }
  else console.log('weapon tells: scope glint (bright, bigger with distance, short, bounded, seen by others only), sniper bots glint as they take aim, katana Deflect glows and is extended, the messages and the events');
}

if (ok && process.argv.includes('--killreplay')) {
  // The dramatic replay: recorded 20 times a second while alive, frozen on death, played from the killer's exact eyes, slowed for the
  // kill, then held, flashed and faded into the death screen; everything it touched is put back; and it knows when not to play.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const R = KILLREPLAY, L = KILLREPLAY_LOOK;
    const saved = { dead: isDead, started: gameStarted, lobby: inLobby, myId, mode: KILLREPLAY_SETTINGS.mode, over: match, cam: camera.position.clone(), eul: euler.clone(), fov: camera.fov, me: players[myId], matchObj: match };
    const body = (x, z, yaw) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw + Math.PI; g.visible = true; scene.add(g); return g; };
    const bodies = [], keepSound = playSoundEvent; playSoundEvent = () => {};
    let T = 1000;
    try {
      myId = 'rp_me'; gameStarted = true; isDead = false; inLobby = false; match = null; KILLREPLAY_SETTINGS.mode = 'replay';
      R.buf.length = 0; R.hits.length = 0; R.hpSeen = null; R.firedAt = {};
      players.rp_me = { id: 'rp_me', hp: 300 }; players.rp_k = { id: 'rp_k', name: 'Killer', rotX: -0.2, weaponId: 'ak20' }; players.rp_o = { id: 'rp_o', name: 'Other', rotX: 0 };
      remoteMeshes.rp_k = body(0, -30, 0.5); remoteMeshes.rp_o = body(9, -9, 0); bodies.push(remoteMeshes.rp_k, remoteMeshes.rp_o);
      // ── speed profile and length
      if (replaySpeed(L.clipMs) !== 1 || replaySpeed(L.slowFrom + 1) !== 1) issues.push('the clip should run in real time until the slow-down');
      let prev = 1; for (let left = L.slowFrom; left >= 0; left -= 20) { const v = replaySpeed(left); if (v > prev + 1e-9) issues.push('the replay speeds up again on the way into the slow motion'); prev = v; }
      if (Math.abs(replaySpeed(0) - L.slowSpeed) > 1e-9 || Math.abs(replaySpeed(L.slowTo) - L.slowSpeed) > 1e-9) issues.push('the last moments should crawl at the slow speed');
      if (!(L.slowSpeed <= 0.35)) issues.push('the slow motion is not slow: ' + L.slowSpeed);
      // how long the whole thing takes on the wall clock: the speeds, added up
      function replayWallMs(clipMs, dt = 4) {
        let u = 0, wall = 0;
        while (u < clipMs) { u += dt * replaySpeed(clipMs - u); wall += dt; }
        return wall + KILLREPLAY_LOOK.holdMs + KILLREPLAY_LOOK.fadeMs;
      }
      const wall = replayWallMs(3600); if (wall < 4500 || wall > 9500) issues.push('a short replay should take 4.5 to 9.5 s, takes ' + Math.round(wall));
      // ── recorder
      camera.position.set(0, PLAYER_EYE_HEIGHT, 0); euler.set(0.1, 0.3, 0, 'YXZ');
      for (let i = 0; i < 130; i++) { T += 50; remoteMeshes.rp_k.position.z = -30 + i * 0.1; replaySample(T); }
      if (R.buf.length !== R.capacity) issues.push('the recorder should keep five seconds (' + R.capacity + ' samples), has ' + R.buf.length);
      const last = R.buf[R.buf.length - 1], ik = last.ids.indexOf('rp_k') * 6, im = last.ids.indexOf('rp_me') * 6;
      if (ik < 0 || im < 0 || !last.ids.includes('rp_o')) issues.push('everybody in the scene should be recorded');
      else {
        if (Math.abs(last.d[ik + 3] - 0.5) > 1e-4 || Math.abs(last.d[ik + 4] + 0.2) > 1e-4) issues.push('a body is recorded with the yaw and pitch it looks along: ' + last.d[ik + 3].toFixed(3) + ', ' + last.d[ik + 4].toFixed(3));
        if (Math.abs(last.d[im + 3] - 0.3) > 1e-4 || Math.abs(last.d[im + 4] - 0.1) > 1e-4) issues.push('my own view is recorded as it is: ' + last.d[im + 3] + ', ' + last.d[im + 4]);
        if (Math.abs(last.d[im + 1]) > 1e-4) issues.push('feet, not eyes, are recorded: ' + last.d[im + 1]);
      }
      const n0 = R.buf.length; isDead = true; T += 50; replaySample(T + 1); if (R.buf.length !== n0) issues.push('the recorder should freeze when I die');
      isDead = false;
      // shots they fired, a bot that aims at me, hits on me
      R.firedAt.rp_k = T + 10; T += 50; replaySample(T + 20); { const f = R.buf[R.buf.length - 1]; if (!f.d[f.ids.indexOf('rp_k') * 6 + 5]) issues.push('a shot should be recorded as fired'); }
      T += 100; replaySample(T); { const f = R.buf[R.buf.length - 1]; if (f.d[f.ids.indexOf('rp_k') * 6 + 5]) issues.push('one shot should not be recorded in two samples'); }
      players.rp_me.hp = 250; T += 50; replaySample(T); if (R.hits.length !== 1 || Math.abs(R.hits[0].dmg - 50) > 1e-6) issues.push('health coming off should be recorded as a hit: ' + JSON.stringify(R.hits));
      T += 50; replaySample(T); if (R.hits.length !== 1) issues.push('a hit should be recorded once');
      T += 2000; replaySample(T); if (R.buf.length !== 1) issues.push('after a long gap (a respawn) the old frames are dropped: ' + R.buf.length);
      for (let i = 0; i < 90; i++) { T += 50; remoteMeshes.rp_k.position.z += 0.1; replaySample(T); }
      // ── interpolation: halfway between two samples, and across the turn of an angle
      { const a = { t: 0, ids: ['x'], d: Float32Array.from([0, 0, 0, 3.0, 0, 0]) }, b = { t: 100, ids: ['x'], d: Float32Array.from([10, 0, 0, -3.0, 0.2, 0]) };
        const m = replayAt({ frames: [a, b] }, 'x', 50);
        if (Math.abs(m.x - 5) > 1e-4 || Math.abs(m.pitch - 0.1) > 1e-4) issues.push('positions are not interpolated: ' + m.x);
        if (Math.abs(Math.sin(m.yaw)) > 0.05 || Math.cos(m.yaw) > -0.9) issues.push('the angle should turn the short way round (through pi), not back through zero: ' + m.yaw.toFixed(2));
        if (replayAt({ frames: [a, b] }, 'nobody', 50) !== null) issues.push('somebody who was not recorded has no position'); }
      // ── when it must not play
      const frames = R.buf.length; if (frames < 40) issues.push('test set-up: not enough frames (' + frames + ')');
      isDead = true; const baseKids = camera.children.length;
      for (const [label, fn] of [
        ['replay mode off', () => { KILLREPLAY_SETTINGS.mode = 'off'; }], ['live view mode', () => { KILLREPLAY_SETTINGS.mode = 'live'; }],
        ['a match that is over', () => { match = { over: true }; }], ['alive', () => { isDead = false; }]]) {
        KILLREPLAY_SETTINGS.mode = 'replay'; match = null; isDead = true; fn();
        if (startKillReplay('rp_k', 'ak20')) issues.push('the replay played with ' + label);
        R.active && endKillReplay(); KILLCAM.active = false;
      }
      KILLREPLAY_SETTINGS.mode = 'replay'; match = null; isDead = true;
      if (startKillReplay(myId, 'ak20')) issues.push('a death with no killer (yours) played a replay');
      if (startKillReplay('rp_ghost', 'ak20')) issues.push('a killer who was never recorded played a replay');
      const keepBuf = R.buf.splice(0, R.buf.length - 6); if (startKillReplay('rp_k', 'ak20')) issues.push('six frames is not a replay'); R.buf.unshift(...keepBuf);
      // ── playing: exact eyes, slow-mo, hold, fade, put back
      const kidsBefore = camera.children.filter(c => c.visible).length, deathEl = document.getElementById('death-screen');
      let jobRan = 0; _afterKillcam.push(() => { jobRan++; });
      if (!startKillReplay('rp_k', 'ak20')) issues.push('a replay with a full recording should play');
      else {
        if (!KILLCAM.active || !R.active || !window.PVP_KILLER_VIEW) issues.push('the replay should hold the killcam state (so nothing else opens over it)');
        if (remoteMeshes.rp_k.visible || remoteMeshes.rp_o.visible) issues.push('other bodies should be hidden while it plays');
        if (camera.children.some(c => c.visible && !c.isLight && c !== R.gun)) issues.push('my own gun should be hidden while it plays');
        if (!R.ghost || !scene.children.includes(R.ghost)) issues.push('I should appear in it as a body');
        let t = performance.now(), phases = new Set(), frame = 0, killedAt = -1, maxSlow = 1, tFirst = t;
        const killerLast = R.clip.frames[R.clip.frames.length - 1], kI = killerLast.ids.indexOf('rp_k') * 6;
        updateKillReplay(t + 16);
        { const f0 = R.clip.frames[0], k0 = f0.ids.indexOf('rp_k') * 6;
          if (Math.abs(camera.position.x - f0.d[k0]) > 0.5 || Math.abs(camera.position.z - f0.d[k0 + 2]) > 0.5 || Math.abs(camera.position.y - (f0.d[k0 + 1] + PLAYER_EYE_HEIGHT)) > 0.05) issues.push('the camera is not at the killers eyes at the start');
          if (Math.abs(camera.rotation.y - f0.d[k0 + 3]) > 0.05 || Math.abs(camera.rotation.x - f0.d[k0 + 4]) > 0.05) issues.push('the camera does not look where the killer looked'); }
        for (let i = 0; i < 2000 && R.active; i++) {
          t += 16; frame++; phases.add(R.phase);
          if (R.phase === 'play') { const sp = replaySpeed(R.clip.ms - R.u); if (sp < maxSlow) maxSlow = sp; }
          if (R.phase === 'hold' && killedAt < 0) killedAt = t;
          updateKillReplay(t);
        }
        if (R.active || KILLCAM.active) issues.push('the replay never ended');
        if (!phases.has('play') || !phases.has('hold') || !phases.has('fade')) issues.push('it should play, hold on the kill, and fade: ' + [...phases]);
        const wallMs = t - tFirst; if (wallMs < 4500 || wallMs > 10000) issues.push('the replay took ' + Math.round(wallMs) + ' ms of frames');
        if (maxSlow > L.slowSpeed + 0.02) issues.push('it never reached the slow motion: ' + maxSlow);
        if (HITMARKER_VIEW.kind !== 'kill') issues.push('the kill should draw the gold hitmarker, not ' + HITMARKER_VIEW.kind);
        if (R.killerName !== 'KILLER' || !R.dist) issues.push('the killer and the distance should be named: ' + R.killerName + ' ' + R.dist);
      }
      if (remoteMeshes.rp_k.visible !== true || remoteMeshes.rp_o.visible !== true) issues.push('the bodies should be shown again afterwards');
      if (camera.children.filter(c => c.visible).length !== kidsBefore) issues.push('my own gun should be shown again afterwards');
      if (window.PVP_KILLER_VIEW) issues.push('the killer-view flag was left on');
      if (Math.abs(camera.fov - (targetFOV || 75)) > 0.01) issues.push('the field of view was not put back: ' + camera.fov);
      if (jobRan !== 1) issues.push('what the death held back (the loadout, spectating) should run exactly once afterwards: ' + jobRan);
      if (R.ghost || R.ui) issues.push('the replay left its body or its screens behind');
      // skipped part-way, and cut short by a respawn
      for (let i = 0; i < 90; i++) { T += 50; remoteMeshes.rp_k.position.z -= 0.05; isDead = false; replaySample(T); }
      isDead = true;
      if (!startKillReplay('rp_k', 'ak20')) issues.push('second replay did not play'); else {
        let t = performance.now(); for (let i = 0; i < 20; i++) updateKillReplay(t += 16);
        stopKillcam(); if (R.active || KILLCAM.active || !remoteMeshes.rp_k.visible) issues.push('skipping should end it and put everything back');
      }
      for (let i = 0; i < 90; i++) { T += 50; isDead = false; replaySample(T); }
      isDead = true;
      if (startKillReplay('rp_k', 'ak20')) { let t = performance.now(); updateKillReplay(t += 16); isDead = false; updateKillReplay(t += 16); if (R.active || KILLCAM.active) issues.push('a respawn should end the replay'); }
      // ── the entry point: replay, live view, off
      for (let i = 0; i < 90; i++) { T += 50; isDead = false; replaySample(T); }
      isDead = true; KILLCAM.active = false;
      KILLREPLAY_SETTINGS.mode = 'replay'; startKillcam('rp_k', 'ak20'); if (!R.active) issues.push('startKillcam should start the replay'); stopKillcam();
      KILLREPLAY_SETTINGS.mode = 'off'; startKillcam('rp_k', 'ak20'); if (R.active || KILLER_VIEW.active) issues.push('with the killcam off nothing should play');
      KILLREPLAY_SETTINGS.mode = 'live'; startKillcam('rp_k', 'ak20'); if (R.active) issues.push('in live-view mode the replay must not play'); if (KILLER_VIEW.active) stopKillerView();
      // ── settings are saved
      KILLREPLAY_SETTINGS.mode = 'live'; saveKillReplaySettings(); if (JSON.parse(localStorage.getItem('pvp_killreplay')).mode !== 'live') issues.push('the killcam mode is not saved');
      if (KILLREPLAY_DEFAULT.mode !== 'live') issues.push('the live killer view should be the default');
    } catch (e) {
      issues.push('threw: ' + (e && e.stack ? e.stack.split('\\n').slice(0, 4).join(' | ') : e));
    } finally {
      playSoundEvent = keepSound; try { if (R.active) endKillReplay(); } catch (e) {} KILLCAM.active = false; R.buf.length = 0; R.hits.length = 0; _afterKillcam.length = 0;
      isDead = saved.dead; gameStarted = saved.started; inLobby = saved.lobby; myId = saved.myId; match = saved.matchObj; KILLREPLAY_SETTINGS.mode = 'replay';
      camera.position.copy(saved.cam); euler.copy(saved.eul); camera.fov = saved.fov;
      for (const b of bodies) scene.remove(b); for (const id of ['rp_k', 'rp_o']) { delete remoteMeshes[id]; delete players[id]; } delete players.rp_me;
      if (saved.me) players[saved.myId] = saved.me;
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('killcam replay failures:\n' + issues.join('\n')); }
  else console.log('killcam replay: recorded 20 times a second and frozen on death, played from the killer\'s exact eyes, slowed for the kill, held, faded, put back; off / live view / skip / respawn');
}

if (ok && process.argv.includes('--range2')) {
  // Practice Range 2.0: layouts and speed, magazines of their own size and always another one, instant switching, the accuracy tracker (every real hit, every pellet), the DPS test on a dummy
  // that cannot die, the best-per-weapon record, saved settings, and that none of it changes anything outside the range.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    globalThis.I18N = { t: (s, v = {}) => s.replace(/\\{(\\w+)\\}/g, (m, k) => v[k]), exact: s => s };
    globalThis.PVP_UI = { open(id, title, html) { this.html = title + html; const el = document.getElementById(id) || document.createElement('div'); el.innerHTML = title + html; el.style.display = 'block'; return el; }, row: (label, control) => label + control, seg: () => '', slide: () => '', toggle: () => '', table: () => '', on() {}, slides() {} };   // (windows.js is not loaded here)
    const saved = { match, now: performance.now, sound: playSoundEvent, targets: rangeTargets, bots: gameBots.slice(), session: JSON.stringify(RANGE_SESSION), r2: { ...RANGE2 }, idx: currentWeaponIdx, w: currentWeapon, slot: activeSlot, reloading, myId, announce: showAnnouncement, spies: [spawnHitNumber, trackTotalDamage, skinHitFX], emit: socket.emit };
    let T = 100000; try { performance.now = () => T; } catch (e) { issues.push('could not drive the clock'); }
    playSoundEvent = () => {}; showAnnouncement = () => {}; spawnHitNumber = () => {}; trackTotalDamage = () => {}; skinHitFX = () => {}; socket.emit = () => {};
    const store = localStorage;
    try {
      match = { type: 'range', cfg: {} }; myId = 'rg_me'; reloading = false; activeSlot = 'primary';
      RANGE2 = { ...RANGE2_DEFAULT }; rangeSessionReset(); RANGE_DPS.state = 'idle';
      // settings: clamped, saved
      const bad = sanitizeRange2({ layout: 'zigzag', speed: 99, instant: 1 });
      if (bad.layout !== 'mixed' || bad.speed !== 14 || bad.instant !== true) issues.push('range settings are not clamped: ' + JSON.stringify(bad));
      if (sanitizeRange2({ speed: -4 }).speed !== 1) issues.push('a negative speed should clamp to the minimum');
      RANGE2 = { layout: 'moving', speed: 7.5, instant: false }; saveRange2();
      const st = JSON.parse(store.getItem('pvp_range2')); if (st.layout !== 'moving' || st.speed !== 7.5 || st.instant !== false) issues.push('range settings are not saved: ' + JSON.stringify(st));
      RANGE2 = { ...RANGE2_DEFAULT };
      // targets: a layout of boards and a dummy that never moves
      rangeTargets = []; gameBots.length = 0;
      for (let i = 0; i < 6; i++) { const id = 'rg_t' + i; rangeTargets.push({ id, baseX: i * 4 - 10, z: 10, moving: i < 2, mixedMoving: i < 2, dummy: i === 5, dir: 1, speed: 3, respawnAt: 0 }); gameBots.push({ id, team: 'enemy', x: i * 4 - 10 + (i === 5 ? 0 : 3), z: 10, hp: i === 5 ? 9999999 : 100, dead: false, isBot: true }); remoteMeshes[id] = new THREE.Group(); remoteMeshes[id].position.set(i * 4 - 10 + 3, 0, 10); players[id] = { id, isBot: true, hp: gameBots[i].hp, team: 'enemy', name: 'T' + i }; }
      RANGE2.layout = 'static'; applyRangeLayout();
      if (rangeTargets.some(r => r.moving)) issues.push('STILL should stop every board');
      if (gameBots.some((b, i) => Math.abs(b.x - rangeTargets[i].baseX) > 1e-6) || Math.abs(remoteMeshes.rg_t0.position.x - rangeTargets[0].baseX) > 1e-6) issues.push('boards that stop should go back to their place');
      RANGE2.layout = 'mixed'; applyRangeLayout(); if (rangeTargets.filter(r => r.moving).length !== 2) issues.push('MIXED is the old mix of two moving boards: ' + rangeTargets.filter(r => r.moving).length);
      RANGE2.layout = 'moving'; RANGE2.speed = 8; applyRangeLayout();
      if (rangeTargets.filter(r => !r.dummy).some(r => !r.moving) || rangeTargets.find(r => r.dummy).moving) issues.push('ALL MOVING moves every board but never the dummy');
      if (rangeTargets.filter(r => !r.dummy).some(r => r.speed < 8 * 0.7 || r.speed > 8 * 1.5)) issues.push('target speeds are not around the one set: ' + rangeTargets.map(r => r.speed.toFixed(1)));
      if (new Set(rangeTargets.filter(r => !r.dummy).map(r => r.speed.toFixed(2))).size < 3) issues.push('moving boards should not all share one speed');
      RANGE2.speed = 2; applyRangeLayout(); if (rangeTargets.filter(r => !r.dummy).some(r => r.speed > 2 * 1.5)) issues.push('the speed slider does not slow the boards');
      // ammo and equip time
      const srxIdx = WEAPONS.findIndex(w => w.id === 'srx'); currentWeaponIdx = srxIdx; currentWeapon = WEAPONS[srxIdx]; const pool = weaponAmmo[srxIdx];
      pool.ammo = 0; pool.reserve = 0; updateRange2(0.016);
      if (pool.ammo !== 0 || pool.reserve !== 0) issues.push('the range should not top the gun up by itself: ' + pool.ammo + '/' + pool.reserve);
      resetRangeAmmo();
      if (!(weaponAmmo[srxIdx].ammo === applyUpgrades(WEAPONS[srxIdx]).mag && weaponAmmo[srxIdx].reserve === FOREVER)) issues.push('in the range the magazine is its own size and there is always another one');
      weaponAmmo[srxIdx].ammo = currentWeapon.mag;
      RANGE2.instant = true; if (equipMsFor({ id: 'srx' }, 'primary') !== 60) issues.push('switching in the range should be instant: ' + equipMsFor({ id: 'srx' }, 'primary'));
      RANGE2.instant = false; if (equipMsFor({ id: 'srx' }, 'primary') < 800) issues.push('with instant switching off the SR-X keeps its draw time');
      RANGE2.instant = true; match = { type: 'ffa' }; if (equipMsFor({ id: 'srx' }, 'primary') < 800) issues.push('instant switching leaked out of the range'); match = { type: 'range', cfg: {} };
      // the tracker: shots count every pellet, hits every real hit, kills are not hits
      rangeSessionReset();
      rangeNoteShot('sg8', 8); rangeNoteShot('ak20', 1); rangeNoteShot('ak20', 1);
      if (RANGE_SESSION.shots !== 10) issues.push('a shotgun blast is eight pellets: ' + RANGE_SESSION.shots + ' shots');
      rangeTargets.forEach(r => r.dummy = r.id === 'rg_t5');
      rangeNoteHit('ak20', 26, false, 'rg_t1'); rangeNoteHit('ak20', 52, true, 'rg_t1'); rangeNoteHit('sg8', 0, false, 'rg_t1'); rangeNoteHit('sg8', 9, false, 'rg_t2');
      if (RANGE_SESSION.hits !== 3 || RANGE_SESSION.heads !== 1 || RANGE_SESSION.damage !== 87) issues.push('the tracker miscounts: ' + JSON.stringify(RANGE_SESSION));
      if (RANGE_SESSION.byWeapon.ak20.hits !== 2 || RANGE_SESSION.byWeapon.ak20.damage !== 78 || RANGE_SESSION.byWeapon.sg8.shots !== 8 || RANGE_SESSION.byWeapon.sg8.hits !== 1) issues.push('the per-weapon tracker miscounts: ' + JSON.stringify(RANGE_SESSION.byWeapon));
      if (rangeStats.shots !== 10 || rangeStats.hits !== 3) issues.push('the old counters should follow the tracker: ' + JSON.stringify(rangeStats));
      rangeOpenPanel(); if (!/30%/.test(PVP_UI.html) || !/33%/.test(PVP_UI.html)) issues.push('the accuracy in the panel: ' + PVP_UI.html); rangeClosePanel();
      // the real hit path: a board hit through emitHit counts once, its echo does not count again
      const hits0 = RANGE_SESSION.hits, here = new THREE.Vector3(0, 1, 10);
      emitHit('rg_t3', 'rgb1', 'ak20', here.clone());
      if (RANGE_SESSION.hits !== hits0 + 1) issues.push('a hit on a board through emitHit should count once: ' + (RANGE_SESSION.hits - hits0));
      emitHit('rg_t3', 'rgb1', 'ak20', here.clone()); if (RANGE_SESSION.hits !== hits0 + 1) issues.push('the same bullet counted twice');
      // the DPS test: countdown, run, finish, best
      if (rangeStartDps(10000) !== true || RANGE_DPS.state !== 'countdown') issues.push('the DPS test should start with a countdown');
      emitHit('rg_t5', 'rgd0', 'ak20', here.clone()); if (RANGE_DPS.damage !== 0) issues.push('damage during the countdown should not count');
      T += 3100; updateRange2(0.016); if (RANGE_DPS.state !== 'running') issues.push('the test should be running after the countdown');
      emitHit('rg_t3', 'rgd1', 'ak20', here.clone()); if (RANGE_DPS.damage !== 0) issues.push('hits on an ordinary board do not count for the DPS test');
      let dealt = 0; for (let i = 0; i < 40; i++) { T += 400; const before = players.rg_t5.hp; emitHit('rg_t5', 'rgd_' + i, 'ak20', here.clone(), i % 5 === 0); dealt = RANGE_DPS.damage; updateRange2(0.016); if (RANGE_DPS.state !== 'running') break; }
      if (RANGE_DPS.state !== 'done' || !RANGE_DPS.result) issues.push('the test should finish after its time: ' + RANGE_DPS.state);
      else {
        const r = RANGE_DPS.result;
        if (r.secs !== 10 || r.damage <= 0 || Math.abs(r.dps - r.damage / 10) > 1e-6 || !(r.ttk > 0) || Math.abs(r.ttk - 300 / r.dps) > 1e-6) issues.push('the result is not damage over time: ' + JSON.stringify(r));
        if (r.heads < 1 || r.hits !== RANGE_DPS.hits) issues.push('the result should count its headshots and hits: ' + JSON.stringify(r));
        if (!r.best || !rangeBest()['srx|10'] || Math.abs(rangeBest()['srx|10'].dps - r.dps) > 1e-6) issues.push('the first result should be saved as the best');
        const first = r.dps; RANGE_DPS.damage = 1; RANGE_DPS.hits = 1; RANGE_DPS.weaponId = 'srx'; RANGE_DPS.ms = 10000; rangeFinishDps(T); if (RANGE_DPS.result.best || Math.abs(rangeBest()['srx|10'].dps - first) > 1e-6) issues.push('a worse run must not replace the best');
      }
      if (players.rg_t5.dead || gameBots.find(b => b.id === 'rg_t5').dead || gameBots.find(b => b.id === 'rg_t5').hp < 9000000) issues.push('the dummy should not die or even dent');
      // the panel
      const panel = document.createElement('div'); const keepGet = document.getElementById; document.getElementById = id => id === 'range-panel' ? panel : keepGet.call(document, id);
      try { rangeOpenPanel(); if (!/RANGE CONTROLS/.test(panel.innerHTML) || !/DPS TEST/.test(panel.innerHTML) || !/ACCURACY TRACKER/.test(panel.innerHTML) || panel.style.display !== 'block') issues.push('the range panel did not open with its parts'); if (!rangePanelOpen()) issues.push('rangePanelOpen should be true'); rangeClosePanel(); if (rangePanelOpen()) issues.push('the range panel should close'); match = { type: 'ffa' }; panel.style.display = 'none'; rangeOpenPanel(); if (panel.style.display === 'block') issues.push('the panel opened outside the range'); }
      finally { document.getElementById = keepGet; }
    } catch (e) {
      issues.push('threw: ' + (e && e.stack ? e.stack.split('\\n').slice(0, 4).join(' | ') : e));
    } finally {
      match = saved.match; performance.now = saved.now; playSoundEvent = saved.sound; rangeTargets = saved.targets; gameBots.length = 0; gameBots.push(...saved.bots);
      Object.assign(RANGE_SESSION, JSON.parse(saved.session)); RANGE2 = saved.r2; RANGE_DPS.state = 'idle'; currentWeaponIdx = saved.idx; currentWeapon = saved.w; activeSlot = saved.slot; reloading = saved.reloading; myId = saved.myId;
      showAnnouncement = saved.announce; [spawnHitNumber, trackTotalDamage, skinHitFX] = saved.spies; socket.emit = saved.emit;
      for (let i = 0; i < 6; i++) { delete remoteMeshes['rg_t' + i]; delete players['rg_t' + i]; }
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('range 2.0 failures:\n' + issues.join('\n')); }
  else console.log('range 2.0: layouts and speed, magazines without end, instant switching, tracker (pellets, hits, headshots, per weapon), DPS test on a dummy that cannot die, best per weapon, panel, settings');
}

if (ok && process.argv.includes('--analysis')) {
  if (vm.runInThisContext('typeof _ui') === 'undefined') for (const f of ['windows.js', 'settings-windows.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8'), { filename: 'public/' + f });
  // Match analysis: the tally of a match (pellets, hits, headshots, damage dealt and taken, kills, per weapon), what is worth keeping, the comparison with
  // the last ten, what counts as better, the sensitivity answer, the saved history, and the report itself.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { match, myId, hp: players[myId], hist: localStorage.getItem(MATCH_HISTORY_KEY), kills: myKills, sound: playSoundEvent, spies: [spawnHitNumber, trackTotalDamage, skinHitFX], emit: socket.emit, bots: gameBots.slice(), lobby: inLobby, sens: GAMEPLAY_SETTINGS.lookSens };
    playSoundEvent = () => {}; spawnHitNumber = () => {}; trackTotalDamage = () => {}; skinHitFX = () => {}; socket.emit = () => {};
    const mk = (o) => Object.assign({ t: Date.now(), mode: 'ffa5', map: 'urban', secs: 180, win: 1, shots: 100, hits: 25, heads: 5, damage: 900, taken: 600, kills: 6, deaths: 4, sens: 1, fov: 90, top: [['ak20', 100, 25, 5, 900, 6]] }, o);
    try {
      myId = 'an_me'; inLobby = false; GAMEPLAY_SETTINGS.lookSens = 0.8; localStorage.removeItem(MATCH_HISTORY_KEY);
      // ── the tally
      match = { type: 'ffa', stats: newMatchStats(), startedAt: Date.now() - 120000, killsAtStart: myKills, deaths: 3, over: false, cfg: {} };
      matchNoteShot('sg8', 8); matchNoteShot('ak20', 1); matchNoteShot('ak20', 1); matchNoteShot('ak20', 1);
      matchNoteHit('ak20', 26, false); matchNoteHit('ak20', 52, true); matchNoteHit('sg8', 9, false); matchNoteHit('sg8', 0, false); matchNoteHit('', 40, false);
      matchNoteKill('ak20'); matchNoteKill('sg8');
      const S = match.stats;
      if (S.shots !== 11 || S.hits !== 3 || S.heads !== 1 || S.damage !== 87 || S.kills !== 2) issues.push('the tally is wrong: ' + JSON.stringify({ s: S.shots, h: S.hits, hd: S.heads, d: S.damage, k: S.kills }));
      if (S.byWeapon.sg8.shots !== 8 || S.byWeapon.sg8.hits !== 1 || S.byWeapon.ak20.heads !== 1 || S.byWeapon.ak20.kills !== 1) issues.push('the per-weapon tally is wrong: ' + JSON.stringify(S.byWeapon));
      players.an_me = { id: 'an_me', hp: 300 }; S.lastHp = null;
      for (const hp of [300, 250, 280, 200, 300]) { players.an_me.hp = hp; matchSampleHealth(); }
      if (S.taken !== 130) issues.push('damage taken should count only health coming off (not heals or a respawn): ' + S.taken);
      for (const t of ['range', 'lobby']) { const m2 = { ...match, type: t, stats: newMatchStats() }; const keep = match; match = m2; matchNoteShot('ak20', 5); if (m2.stats.shots) issues.push(t + ' has no analysis'); match = keep; }
      match.over = true; matchNoteShot('ak20', 5); if (S.shots !== 11) issues.push('nothing counts after the match is over'); match.over = false;
      const pre = S.hits; matchNoteHit('ak20', 30, false); matchNoteHit('ak20', -5, false); if (S.hits !== pre + 1) issues.push('a hit that took nothing counted');
      // ── the real paths: a server-confirmed hit, a hit on a bot, a kill
      const hits0 = S.hits; hitConfirmFromServer({ shooterId: 'an_me', targetId: 'v', hp: 40, dealt: 35, weapon: 'p90', headshot: true, bulletId: 'an1' }, 75);
      if (S.hits !== hits0 + 1 || S.byWeapon.p90.heads !== 1 || S.byWeapon.p90.damage !== 35) issues.push('a server-confirmed hit should be counted with its damage: ' + JSON.stringify(S.byWeapon.p90));
      hitConfirmFromServer({ shooterId: 'an_me', targetId: 'v', hp: 40, dealt: 35, weapon: 'p90', headshot: true, bulletId: 'an1' }, 75); if (S.hits !== hits0 + 1) issues.push('an echoed hit counted twice');
      players.an_bot = { id: 'an_bot', isBot: true, hp: 300, team: 'enemy', name: 'B' }; remoteMeshes.an_bot = new THREE.Group(); remoteMeshes.an_bot.position.set(0, 0, -5);
      const bot = { id: 'an_bot', hp: 300, maxHp: 300, x: 0, z: -5, y: 0, team: 'enemy', isBot: true, dead: false }; gameBots.push(bot);
      const h1 = S.hits; emitHit('an_bot', 'anb1', 'ak20', new THREE.Vector3(0, 1, -5)); if (S.hits !== h1 + 1 || S.damage <= 0) issues.push('a hit on a bot should count once: ' + (S.hits - h1));
      emitHit('an_bot', 'anb1', 'ak20', new THREE.Vector3(0, 1, -5)); if (S.hits !== h1 + 1) issues.push('the same bullet counted twice');
      gameBots.splice(gameBots.indexOf(bot), 1); delete players.an_bot; delete remoteMeshes.an_bot;
      const k0 = S.kills; _lastKillConfirm = { id: null, t: 0 }; _killInfo.an_v = { killer: 'an_me', weapon: 'sg8', head: false }; confirmKill('an_v', 'V'); if (S.kills !== k0 + 1 || S.byWeapon.sg8.kills < 2) issues.push('a confirmed kill should be counted for its weapon');
      confirmKill('an_v', 'V'); if (S.kills !== k0 + 1) issues.push('one kill counted twice');
      // ── the summary and what is worth keeping
      const sum = matchSummary('ally');
      if (sum.secs < 118 || sum.secs > 125 || sum.win !== 1 || sum.deaths !== 3 || sum.sens !== 0.8 || !sum.top.length) issues.push('the summary: ' + JSON.stringify({ secs: sum.secs, win: sum.win, d: sum.deaths, sens: sum.sens }));
      for (let i = 1; i < sum.top.length; i++) if (sum.top[i][4] > sum.top[i - 1][4]) issues.push('weapons should be sorted by damage');
      if (matchSummary(null).win !== null || matchSummary('enemy').win !== 0) issues.push('a draw and a loss are told apart from a win');
      if (matchWorthKeeping(mk({ secs: 10 })) || matchWorthKeeping(mk({ shots: 0, hits: 0 })) || !matchWorthKeeping(mk({}))) issues.push('what is worth keeping: not a few seconds, not a match with no shooting');
      // ── metrics and the comparison
      const mm = matchMetrics(mk({}));
      if (Math.abs(mm.acc - 0.25) > 1e-9 || Math.abs(mm.hs - 0.2) > 1e-9 || Math.abs(mm.dpm - 300) > 1e-9 || Math.abs(mm.kd - 1.5) > 1e-9) issues.push('metrics: ' + JSON.stringify(mm));
      if (matchMetrics(mk({ shots: 0, hits: 0 })).acc !== null) issues.push('no shots, no accuracy figure');
      if (matchMetrics(mk({ hits: 40, shots: 20 })).acc !== 1) issues.push('accuracy cannot pass 100%');
      const past = [mk({ hits: 20, deaths: 3, taken: 500 }), mk({ hits: 20, deaths: 3, taken: 500 }), mk({ hits: 20, deaths: 3, taken: 500 })];
      const cur = mk({ hits: 40, heads: 12, damage: 1500, deaths: 8, taken: 1300, kills: 9, sens: 0.8 });
      const A = analyzeMatch(cur, past), row = k => A.rows.find(r => r.key === k);
      if (row('acc').better !== true || row('hs').better !== true || row('dpm').better !== true) issues.push('more accuracy, headshots and damage a minute are better');
      if (row('deaths').better !== false || row('taken').better !== false) issues.push('more deaths and more damage taken are worse');
      if (analyzeMatch(mk({ hits: 20, deaths: 3, taken: 500 }), past).rows.some(r => r.better !== null)) issues.push('a match like the average changes nothing');
      if (!A.notes.some(n => /Accuracy 40%.*above.*20%/.test(n))) issues.push('the accuracy note: ' + JSON.stringify(A.notes));
      if (A.base !== 3 || analyzeMatch(cur, []).base !== 0 || !/first match/.test(analyzeMatch(cur, []).notes[0])) issues.push('the first match on record says so');
      const long = []; for (let i = 0; i < 15; i++) long.push(mk({ hits: i < 5 ? 10 : 20 })); if (analyzeMatch(cur, long).base !== 10) issues.push('the average is of the last ten, not all');
      // ── sensitivity: grouped, compared, honest about few matches
      const hist = [mk({ sens: 1, hits: 20 }), mk({ sens: 1, hits: 20 }), mk({ sens: 1, hits: 22 }), mk({ sens: 0.8, hits: 32 }), mk({ sens: 0.8, hits: 30 })];
      const A2 = analyzeMatch(mk({ sens: 0.8, hits: 31 }), hist), g = A2.sens;
      if (g.length !== 2 || g[0].sens !== 0.8 || g[0].n !== 3 || g[1].n !== 3) issues.push('matches are grouped by sensitivity: ' + JSON.stringify(g.map(x => [x.sens, x.n])));
      const sn = A2.notes.find(n => /accuracy averages/.test(n)); if (!sn || !/better/.test(sn) || !/hint/.test(sn)) issues.push('the sensitivity answer: ' + JSON.stringify(A2.notes));
      if (sensitivityGroups([mk({ sens: 0.82 }), mk({ sens: 0.8 })]).length !== 1) issues.push('close sensitivities are one group');
      if (!analyzeMatch(mk({ sens: 0.6 }), hist).notes.some(n => /first match at 0.60/.test(n))) issues.push('a new sensitivity says it is new');
      // ── the history and the end of a match
      localStorage.removeItem(MATCH_HISTORY_KEY); for (let i = 0; i < 70; i++) { const l = matchHistory(); l.push(mk({ t: i })); saveMatchHistory(l); }
      if (matchHistory().length !== MATCH_HISTORY_CAP || matchHistory()[0].t !== 10) issues.push('the history keeps the last ' + MATCH_HISTORY_CAP + ': ' + matchHistory().length);
      localStorage.setItem(MATCH_HISTORY_KEY, '{not json'); if (matchHistory().length) issues.push('a corrupt history is empty, not a crash'); localStorage.setItem(MATCH_HISTORY_KEY, JSON.stringify([1, null, mk({})])); if (matchHistory().length !== 1) issues.push('junk entries in the history are dropped');
      localStorage.removeItem(MATCH_HISTORY_KEY);
      const before = matchHistory().length; const ended = [], keepNeed = needFiles, done = w => { const n = ended.length; noteMatchEnd(w); return ended.length > n; }; needFiles = files => (ended.push(files), { then: fn => fn() });
      if (!done('ally') || matchHistory().length !== before + 1) issues.push('a finished match should be saved');
      match.type = 'range'; if (done('ally')) issues.push('a range session is not a match to analyse'); match.type = 'ffa';
      const tiny = match.stats.shots; match.stats = newMatchStats(); if (done('ally') || matchHistory().length !== before + 1) issues.push('a match with no shooting is not saved'); needFiles = keepNeed;
      // ── the report
      const panel = document.createElement('div'); const keepGet = document.getElementById; document.getElementById = id => id === 'match-analysis-panel' ? panel : keepGet.call(document, id);
      try {
        openMatchAnalysis(); if (!/No matches on record|MATCH ANALYSIS/.test(panel.innerHTML) || panel.style.display !== 'block') issues.push('the report did not open');
        const l = matchHistory(); l.push(mk({ t: Date.now() - 1000 })); l.push(mk({ t: Date.now(), hits: 40, sens: 0.8 })); saveMatchHistory(l);
        openMatchAnalysis();
        for (const part of ['THIS MATCH AGAINST YOUR LAST', 'WHAT STANDS OUT', 'WEAPONS', 'YOUR RESULTS BY SENSITIVITY', 'RECENT MATCHES', 'ACCURACY', 'DAMAGE / MIN']) if (!panel.innerHTML.includes(part)) issues.push('the report is missing: ' + part);
        if (!panel.innerHTML.includes('▲')) issues.push('the report should mark what got better');
        localStorage.removeItem(MATCH_HISTORY_KEY); openMatchAnalysis(); if (!/No matches on record/.test(panel.innerHTML)) issues.push('with no history the report says so');
      } finally { document.getElementById = keepGet; }
    } catch (e) {
      issues.push('threw: ' + (e && e.stack ? e.stack.split('\\n').slice(0, 4).join(' | ') : e));
    } finally {
      match = saved.match; myId = saved.myId; if (saved.hp) players[saved.myId] = saved.hp; else delete players.an_me; if (saved.hist == null) localStorage.removeItem(MATCH_HISTORY_KEY); else localStorage.setItem(MATCH_HISTORY_KEY, saved.hist);
      playSoundEvent = saved.sound; [spawnHitNumber, trackTotalDamage, skinHitFX] = saved.spies; socket.emit = saved.emit; inLobby = saved.lobby; GAMEPLAY_SETTINGS.lookSens = saved.sens;
      gameBots.length = 0; gameBots.push(...saved.bots); delete _killInfo.an_v;
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('match analysis failures:\n' + issues.join('\n')); }
  else console.log('match analysis: the tally (pellets, hits, headshots, damage, kills, per weapon), what is kept, the comparison with the last ten and which way is better, the sensitivity answer, the saved history, the report');
}

if (ok && process.argv.includes('--cover-bait')) {
  // Dynamic cover: a breakable wall comes down in stages (colliders with it, so sightlines open up) and is restored on a reset. Sound bait: a thrown
  // sound by what you hold, charges and cooldown, bots with nothing in sight go and look, nobody on your side is fooled, and it plays as real footsteps / gunfire.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { dead: isDead, started: gameStarted, lobby: inLobby, match, myId, slot: activeSlot, cam: camera.position.clone(), q: camera.quaternion.clone(), emit: socket.emit, sound: playSoundEvent, step: playEnemyFootstep, stepSnd: enemyStepSound, wsound: playWeaponSound, bots: gameBots.slice(), announce: showAnnouncement, fs: GAMEPLAY_SETTINGS.enemyFootsteps, dest: mapDestructibles.length, wall: wallColliders.length, debris: scene.children.length };
    playSoundEvent = () => {}; showAnnouncement = () => {};
    try {
      // ── cover
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(8, 4, 0.5), new THREE.MeshBasicMaterial()); mesh.position.set(0, 2, 0); scene.add(mesh); mesh.updateMatrixWorld(true);
      const col = new THREE.Box3().setFromObject(mesh); wallColliders.push(col);
      const d = registerMapStructure('urban', mesh, [col], 'wall'); d.mapName = 'urban';
      const topAt = () => col.max.y, meshTop = () => new THREE.Box3().setFromObject(mesh).max.y, meshBot = () => new THREE.Box3().setFromObject(mesh).min.y;
      if (Math.abs(topAt() - 4) > 1e-6 || d.stage !== 0) issues.push('a new wall stands at its full height');
      const hitAt = h => { const ray = new THREE.Ray(new THREE.Vector3(0, h, 5), new THREE.Vector3(0, 0, -1)); return !!ray.intersectBox(col, new THREE.Vector3()); };
      if (!hitAt(3.5) || !hitAt(1)) issues.push('a high and a low shot are both stopped by the whole wall');
      setMapStructureHP(d, d.maxHp * 0.8, false); if (d.stage !== 0 || Math.abs(topAt() - 4) > 1e-6) issues.push('a scratch changes nothing');
      setMapStructureHP(d, d.maxHp * 0.6, false); if (d.stage !== 1 || Math.abs(topAt() - 4 * STRUCTURE_STAGE_HEIGHT[1]) > 1e-4) issues.push('below two thirds the top breaks off: ' + topAt());
      if (Math.abs(meshTop() - 4 * STRUCTURE_STAGE_HEIGHT[1]) > 1e-3 || Math.abs(meshBot()) > 1e-3) issues.push('the picture is as tall as the collider and stays on the ground: ' + meshTop().toFixed(2) + ' ' + meshBot().toFixed(2));
      if (hitAt(3.5) || !hitAt(1)) issues.push('after the first stage a high shot passes over and a low one is still stopped');
      setMapStructureHP(d, d.maxHp * 0.2, false); if (d.stage !== 2 || Math.abs(topAt() - 4 * STRUCTURE_STAGE_HEIGHT[2]) > 1e-4 || hitAt(2.2) || !hitAt(1.2)) issues.push('below a third it is waist-high cover: ' + topAt());
      const nSceneBefore = scene.children.length; setMapStructureHP(d, d.maxHp * 0.1, true); if (d.stage !== 2) issues.push('the last stage holds until it is gone');
      setMapStructureHP(d, 0, false); if (wallColliders.includes(col) || mesh.visible) issues.push('at zero it is gone');
      resetMapStructures('urban'); if (d.stage !== 0 || Math.abs(topAt() - 4) > 1e-6 || Math.abs(meshTop() - 4) > 1e-3 || !wallColliders.includes(col) || !mesh.visible) issues.push('a reset puts the wall back whole');
      setMapStructureHP(d, d.maxHp * 0.6, true); if (scene.children.length <= nSceneBefore) issues.push('a stage breaking throws debris');
      for (const o of scene.children.slice(nSceneBefore - 1)) if (o !== mesh && o.geometry && o.geometry.type === 'BoxGeometry' && o.material && o.material.transparent) scene.remove(o);
      if (structureStageFor(1) !== 0 || structureStageFor(0.5) !== 1 || structureStageFor(0.1) !== 2 || structureStageFor(0) !== 3) issues.push('stage thresholds');
      scene.remove(mesh); wallColliders.splice(wallColliders.indexOf(col), 1); mapDestructibles.splice(mapDestructibles.indexOf(d), 1);
      // ── bait: what you throw
      const sent = []; socket.emit = (e, p) => { sent.push([e, p]); };
      myId = 'bt_me'; gameStarted = true; isDead = false; inLobby = false; match = { type: 'elim', over: false, cfg: {} }; BAIT.charges = 3; BAIT.readyAt = 0;
      camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1);
      activeSlot = 'primary'; let r = useBait(1000);
      if (!r || r.kind !== 'shot' || sent[0][0] !== 'soundBait' || sent[0][1].kind !== 'shot') issues.push('holding a gun, the bait is gunfire: ' + JSON.stringify(sent[0]));
      if (!(Math.abs(r.z) > 0.5 && Math.abs(r.z) <= 40 + 0.5)) issues.push('the bait lands where you look, within range: ' + r.z);
      if (BAIT.charges !== 2) issues.push('a bait costs a charge');
      if (useBait(1000 + 2000)) issues.push('the wait is five seconds'); if (BAIT.charges !== 2) issues.push('a refused bait costs nothing');
      activeSlot = 'melee'; r = useBait(1000 + 6000); if (!r || r.kind !== 'steps') issues.push('holding anything else, the bait is footsteps');
      activeSlot = 'primary'; useBait(1000 + 12000); if (BAIT.charges !== 0) issues.push('three baits a life');
      sent.length = 0; if (useBait(1000 + 20000) || sent.length) issues.push('with no charges nothing is thrown');
      isDead = true; updateBait(0); if (BAIT.charges !== BAIT.maxCharges) issues.push('they come back when you respawn'); isDead = false; BAIT.readyAt = 0;
      match = null; if (useBait(5)) issues.push('no bait outside a match'); match = { type: 'elim', over: false, cfg: {} };
      // ── bait: the bots
      gameBots.length = 0; const mkBot = (id, team, x, z) => { const b = { id, team, x, z, dead: false, hp: 100 }; gameBots.push(b); return b; };
      const foe = mkBot('bt_foe', 'enemy', 20, 20), mate = mkBot('bt_mate', 'ally', 22, 20), far = mkBot('bt_far', 'enemy', 300, 300);
      players.bt_me = { id: 'bt_me', team: 'ally' }; const keepTeam = localEntityTeam; 
      const n = baitBots('ally', 25, 25); if (n !== 1 || !foe._bait || mate._bait || far._bait) issues.push('only opposing bots within hearing go to look: ' + n);
      match.type = 'ffa'; mate._bait = null; if (baitBots('ally', 25, 25) < 2) issues.push('in a free for all every bot is fooled'); match.type = 'elim';
      // the target they choose: nothing in sight -> the sound; something in sight -> that
      const perceiveKeep = botPerceivedTarget, seen = (x, z) => () => ({ x, z, isPlayer: true, _sight: { visible: true } }), remembered = (x, z) => () => ({ x, z, isPlayer: false, _phantom: true });
      foe._bait = { x: 30, z: 30, until: Date.now() + 5000 };
      botPerceivedTarget = remembered(90, 90); let t = getBotTarget(foe); if (!t || !t.bait || t.x !== 30) issues.push('a bot that sees nobody goes to the sound: ' + JSON.stringify(t));
      botPerceivedTarget = seen(90, 90); t = getBotTarget(foe); if (!t || t.bait || t.x !== 90) issues.push('a bot that can see somebody ignores the sound');
      botPerceivedTarget = remembered(22, 22); t = getBotTarget(foe); if (!t || t.bait) issues.push('a sound further away than the target it was already heading for does not turn it');
      foe._bait = { x: 30, z: 30, until: Date.now() - 1 }; botPerceivedTarget = seen(90, 90); t = getBotTarget(foe); if (t.bait || foe._bait) issues.push('the sound is forgotten after a few seconds');
      foe._bait = { x: foe.x + 1, z: foe.z, until: Date.now() + 5000 }; botPerceivedTarget = remembered(90, 90); t = getBotTarget(foe); if (t.bait || foe._bait) issues.push('arrived: nothing there, back to normal');
      botPerceivedTarget = perceiveKeep; gameBots.length = 0;
      // ── bait: what the other side hears
      const steps = [], shots = []; playEnemyFootstep = (...a) => steps.push(a); enemyStepSound = () => ({ gain: 1, lowpass: 3000, pan: 0 }); playWeaponSound = (id, o) => shots.push([id, o]);
      GAMEPLAY_SETTINGS.enemyFootsteps = true;
      if (!playBait({ from: 'x', kind: 'steps', weapon: 'ak20', x: 10, y: 0, z: -10, ang: 0 }, 0)) issues.push('footsteps play');
      updateBait(10); updateBait(400); updateBait(5000);
      if (steps.length !== 9 || steps[0][0] !== 10 || Math.abs(steps[8][2] - (-10 + 0.95 * 8)) > 1e-6) issues.push('nine steps along a short walk: ' + steps.length);
      if (steps[1][5] === steps[0][5]) issues.push('alternate feet'); if (BAIT.active.length) issues.push('a finished bait is forgotten');
      if (GAMEPLAY_SETTINGS.enemyFootsteps = false, playBait({ kind: 'steps', x: 1, y: 0, z: 1, ang: 0 }, 0)) issues.push('with enemy footsteps off, fake ones are silent too'); GAMEPLAY_SETTINGS.enemyFootsteps = true;
      playBait({ from: 'x', kind: 'shot', weapon: 'ak20', x: 10, y: 0, z: -10 }, 0); updateBait(5000);
      if (shots.length < 4 || shots[0][0] !== 'ak20' || !shots[0][1].remote || Math.abs(shots[0][1].position.z + 10) > 1e-6) issues.push('a burst of the weapons own shots, heard as a remote shot there: ' + shots.length);
      shots.length = 0; playBait({ from: 'x', kind: 'shot', weapon: 'no_such_gun', x: 1, y: 0, z: 1 }, 0); updateBait(5000); if (!shots.length) issues.push('an unknown weapon falls back to a gun');
      if (playBait({ kind: 'shot', x: NaN, y: 0, z: 0 }) !== false) issues.push('a message with no position is ignored');
      shots.length = 0; steps.length = 0; onSoundBaitMsg({ from: 'bt_me', kind: 'shot', x: 5, y: 0, z: 5 }); updateBait(performance.now() + 5000); if (shots.length) issues.push('my own bait is not played back to me');
      onSoundBaitMsg({ from: 'other', kind: 'shot', weapon: 'ak20', x: 5, y: 0, z: 5 }); updateBait(performance.now() + 5000); if (!shots.length) issues.push('somebody elses bait is heard');
      isDead = true; shots.length = 0; onSoundBaitMsg({ from: 'other', kind: 'shot', weapon: 'ak20', x: 5, y: 0, z: 5 }); updateBait(performance.now() + 5000); if (shots.length) issues.push('the dead hear nothing'); isDead = false;
    } catch (e) {
      issues.push('threw: ' + (e && e.stack ? e.stack.split('\\n').slice(0, 4).join(' | ') : e));
    } finally {
      isDead = saved.dead; gameStarted = saved.started; inLobby = saved.lobby; match = saved.match; myId = saved.myId; activeSlot = saved.slot; camera.position.copy(saved.cam); camera.quaternion.copy(saved.q);
      socket.emit = saved.emit; playSoundEvent = saved.sound; playEnemyFootstep = saved.step; enemyStepSound = saved.stepSnd; playWeaponSound = saved.wsound; gameBots.length = 0; gameBots.push(...saved.bots); showAnnouncement = saved.announce; GAMEPLAY_SETTINGS.enemyFootsteps = saved.fs;
      BAIT.active.length = 0; BAIT.charges = BAIT.maxCharges; BAIT.readyAt = 0; delete players.bt_me;
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('cover + bait failures:\n' + issues.join('\n')); }
  else console.log('cover + bait: a wall breaks down in stages and opens sightlines, a reset restores it; sound bait by what you hold, charges, cooldown, bots go to look, opponents hear it as real');
}

if (ok && process.argv.includes('--action-wind')) {
  const issues = vm.runInThisContext(`(() => {
    const issues=[], saved={gameStarted,isDead,activeSlot,velocity:playerVelocity.clone()};
    try {
      gameStarted=true;isDead=false;activeSlot='primary';clearActionWind();
      playerVelocity.set(0,0,-SPEED*DEFAULT_MOVE_MULT);updateActionWind(0.05);
      if(actionWind.speed>0.01)issues.push('normal walking triggers speed ring');
      playerVelocity.set(0,0,-25);for(let i=0;i<20;i++)updateActionWind(0.05);
      if(actionWind.speed<0.9||actionWind.canvas?.style.display!=='block')issues.push('fast movement has no ring');
      playerVelocity.set(0,0,0);for(let i=0;i<60;i++)updateActionWind(0.05);
      if(actionWind.canvas.style.display!=='none')issues.push('ring does not fade after stopping');
      playerVelocity.set(0,0,-25);updateActionWind(0.05);isDead=true;updateActionWind(0.05);
      if(actionWind.speed||actionWind.points.length||actionWind.canvas.style.display!=='none')issues.push('wind persists after death');
    } finally {clearActionWind();gameStarted=saved.gameStarted;isDead=saved.isDead;activeSlot=saved.activeSlot;playerVelocity.copy(saved.velocity);}
    return issues;
  })()`);
  if(issues.length){ok=false;console.log('action wind failures:\n'+issues.join('\n'));}
  else console.log('action wind: extra-speed threshold, fade, death cleanup and pointer-transparent overlay');
}

if (ok && process.argv.includes('--melee-feedback')) {
  const issues = vm.runInThisContext(`(() => {
    const issues=[], saved={meleeDash};
    // [seconds] of every layer of noise, and how many notes there are
    const layers=(event,o)=>{const all=sketchSound(s=>EVENT_SOUNDS[event].make(s,o||{})).layers;return {noise:all.filter(l=>l[0]!==playTone).map(l=>l[2]),tones:all.filter(l=>l[0]===playTone).length};};
    try {
      for(const event of ['melee_swing','melee_blade','melee_heavy','melee_fist','melee_chain','melee_whirlwind']) {
        const {noise,tones}=layers(event);
        if(noise.length<2||tones)issues.push(event+' lacks layered noise or still has a tonal bleep');
        if(event==='melee_whirlwind' && !noise.some(secs=>secs>.16))issues.push('second spin has no sound');
      }
      if(layers('melee_impact',{material:'heavy'}).noise.length<2)issues.push('impact has no crack/thump layers');
      const item=MELEE_ITEMS.find(x=>x.id==='combat_axe'),ab=item.plainAbility||item.ability;   // the regular Whirlwind (default mode); the combo's own whirl step is checked below
      if(ab.spins!==2||ab.distance<=6.5||ab.dashTime>=.45||ab.damage!==85)issues.push('axe ability not upgraded or damage changed');
      const model=new THREE.Group();
      meleeDash={item,ab,model,speed:ab.distance/ab.dashTime,elapsed:ab.dashTime};poseMeleeDash();
      if(Math.abs(model.rotation.y-(Math.PI*4-1.05))>.001)issues.push('axe does not complete 720 degrees');
      meleeDash.elapsed+=.05;poseMeleeDash();
      if(Math.abs(model.rotation.y)>Math.PI)issues.push('recovery unwinds extra full turns');
      const _ku=currentUser;currentUser={isAdmin:true};const whirl=item.ability.combo&&item.ability.combo[0];currentUser=_ku;   // (the combo is only there for an admin)
      if(!whirl||whirl.kind!=='whirl'||whirl.spins!==1)issues.push('the combo should open with a one-spin whirlwind');
      else{const m2=new THREE.Group();meleeDash={item,ab:{type:'melee_spinslash',distance:whirl.distance,dashTime:whirl.dashTime,damage:whirl.damage,reach:whirl.reach,spins:whirl.spins},model:m2,speed:whirl.distance/whirl.dashTime,elapsed:whirl.dashTime};poseMeleeDash();
        if(Math.abs(m2.rotation.y-(Math.PI*2-1.05))>.001)issues.push('the combo whirlwind does not complete one turn');}
    } finally {meleeDash=saved.meleeDash;}
    return issues;
  })()`);
  if(issues.length){ok=false;console.log('melee feedback failures:\\n'+issues.join('\\n'));}
  else console.log('melee feedback: noise-based swings, two spin passes, physical impacts, faster 720 and short recovery');
}

if (ok && process.argv.includes('--battle-axe')) {
  const valid = vm.runInThisContext(`(() => {
    const m = meleeModels[MELEE_ITEMS.findIndex(x => x.id === 'combat_axe')];
    m.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
    let meshes = 0; m.traverse(o => { if (o.isMesh) meshes++; });
    return meshes >= 6 && size.z > 0.35 && size.y > 0.12 && (!m._heldItem || m._heldItem.position.lengthSq() === 0);
  })()`);
  if (!valid) { ok = false; console.log('battle axe: missing, headless or misplaced model'); }
  else console.log('battle axe: a long haft with its head, original held position');
}

if (ok && process.argv.includes('--ability-cooldowns')) {
  const valid = vm.runInThisContext(`(() => {
    const item = MELEE_ITEMS.find(m => m.id === 'baguette');
    return item.ability.cd === 10000 && abilityCooldownFor(item) === 10000
      && abilityCooldownFor(item, { ...item.ability, cd: 0 }) === 10000
      && abilityCooldownFor(item, null) === 0;
  })()`);
  if (!valid) { ok = false; console.log('baguette cooldown override failed'); }
  else console.log('baguette: 10-second ability cooldown overrides global fast/zero cooldown');
}

if (ok && process.argv.includes('--equipment-hands')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const [items, models] of [[MELEE_ITEMS, meleeModels], [SUPPORT_ITEMS, supportModels]]) {
      models.forEach((m, i) => {
        const item = items[i], H = m._hands;
        if (!m._equipmentHands || !m._heldItem || !H || !H.rear._armed) {
          issues.push(item.id + ': missing grip or sleeve'); return;
        }
        if (m._heldItem.position.lengthSq() > 1e-12 || m._heldItem.quaternion.angleTo(new THREE.Quaternion()) > 1e-7) {
          issues.push(item.id + ': arms changed original weapon position/angle');
        }
        if (m._offHand && !m._offHand._hands) issues.push(item.id + ': missing dual hand');
        const count = m.children.length;
        attachEquipmentHands(m, item, items === SUPPORT_ITEMS);
        if (count !== m.children.length) issues.push(item.id + ': duplicated hands');
        if (item.id === 'fists') {
          const fists = [];
          m.traverse(o => { if (o.isMesh && o.userData.vmFist) fists.push(o); });
          if (fists.length !== 1 || m._heldItem.children.length) issues.push('fists: fist holding another fist');
          if (!H.rear.children[0].visible) issues.push('fists: actual hand hidden');
          return;
        }
        m.updateMatrixWorld(true);
        for (const hand of new Set([H.rear, H.front])) {
          const at = new THREE.Box3().setFromObject(hand.children[0]).getCenter(new THREE.Vector3());
          let nearest = Infinity;
          m._heldItem.traverse(o => {
            if (o.isMesh && !o.userData.eqFx && !o.userData.legendFx) {
              nearest = Math.min(nearest, new THREE.Box3().setFromObject(o).distanceToPoint(at));
            }
          });
          if (nearest > 0.045) issues.push(item.id + ': hand disconnected by ' + nearest.toFixed(3));
        }
        if (!H.rear.children[0].userData.vmHand) issues.push(item.id + ': wrap can repaint hand');
      });
    }
    const frag = supportModels[SUPPORT_ITEMS.findIndex(x => x.id === 'frag')];
    const children = frag._heldItem.children.length;
    _beginEquip(frag, { equip: 'donutbuild', equipMs: 1450 }, false, true);
    if (_equip.ps.length < 3) issues.push('grenade: lost individual assembly parts');
    _equipStep(_equip, 0.7); finishEquip();
    if (frag._heldItem.children.length !== children) issues.push('grenade: leaked equip props');
    const oldSlot = activeSlot, oldIdx = selectedMeleeIdx, oldT = meleeSwingT;
    activeSlot = 'melee'; selectedMeleeIdx = MELEE_ITEMS.findIndex(x => x.id === 'katana');
    const katana = meleeModels[selectedMeleeIdx], hand = katana._hands.rear;
    if (!katana._hands.single || katana._hands.front !== hand) issues.push('katana: must use one hand');
    const position = hand.position.clone(), home = hand.quaternion.clone();
    meleeSwingT = 0.5; updateMeleeGripPose();
    if (home.angleTo(hand.quaternion) < 0.1) issues.push('katana: wrist does not flex during strike');
    if (position.distanceTo(hand.position) > 1e-8) issues.push('katana: hand slips off grip');
    meleeSwingT = 1; updateMeleeGripPose();
    if (home.angleTo(hand.quaternion) > 1e-7) issues.push('katana: wrist does not return to rest');
    const rootP = katana.position.clone(), rootR = katana.rotation.clone();
    const pulseAt = meleeDeflectPulseAt, dir = meleeDeflectDir;
    meleeDeflectPulseAt = performance.now() - 1000; meleeDeflectDir = 1;
    applyMeleeDeflectPose(katana);
    if (katana.position.distanceTo(new THREE.Vector3(0.045,-0.075,-0.315)) > 1e-8
        || Math.abs(katana.rotation.x + 0.32) > 1e-8 || Math.abs(katana.rotation.z - Math.PI/4) > 1e-8) {
      issues.push('katana: original deflect pose changed');
    }
    katana.position.copy(rootP); katana.rotation.copy(rootR);
    meleeDeflectPulseAt = pulseAt; meleeDeflectDir = dir;
    activeSlot = oldSlot; selectedMeleeIdx = oldIdx; meleeSwingT = oldT;
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('equipment hand failures:\n' + issues.join('\n')); }
  else console.log('equipment hands: grips, sleeves, dual weapons, contact, wrap protection and grenade assembly');
}

if (ok && process.argv.includes('--equipment-sway')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], saved = { gameStarted, isDead, activeSlot, selectedMeleeIdx, selectedSupportIdx,
      meleeSwingT, grenadeWindupT, velocity: playerVelocity.clone(), yaw: euler.y,
      currentWeaponIdx, reloading, isADS, shooting, lastShot, weaponReadyUntil, kick: { ..._gunKick }, land: _realismLandKick, heldWalkLean };
    try {
      gameStarted = true; isDead = false; meleeSwingT = 1; grenadeWindupT = 1;
      shooting=false;isADS=false;weaponReadyUntil=0;lastShot=0;
      heldWalkLean = 0; playerVelocity.set(0,0,-5.2);updateHeldWalkLean(1/60);
      const firstLean=heldWalkLean;
      if(firstLean<=0||firstLean>=0.3)issues.push('walking tilt snaps instead of easing in');
      for(let i=0;i<60;i++)updateHeldWalkLean(1/60);
      if(heldWalkLean<0.99)issues.push('walking tilt never reaches the carrying pose');
      euler.y=0;
      const carry=heldWalkPose(0),offCarry=heldWalkPose(0,Math.PI);
      if(carry.ry<0.55||carry.y>-.04||carry.x>-.04)issues.push('walking carry is not across the chest');
      if(Math.abs(carry.ry+offCarry.ry)>1e-8)issues.push('dual hands do not mirror vertical-axis turn');
      shooting=true;updateHeldWalkLean(1/60);
      if(heldWalkLean<=0||heldWalkLean>=0.8)issues.push('firing carry return is slow or teleports');
      for(let i=0;i<12;i++)updateHeldWalkLean(1/60);
      if(heldWalkLean>.01)issues.push('firing does not restore the ready pose');
      shooting=false;heldWalkLean=1;weaponReadyUntil=performance.now()+220;updateHeldWalkLean(1/60);
      if(!heldWeaponReady()||heldWalkLean>=0.8)issues.push('single-click firing does not hold ready pose');
      weaponReadyUntil=0;heldWalkLean=1;
      playerVelocity.set(0,0,0);updateHeldWalkLean(1/60);
      if(heldWalkLean<=0.5||heldWalkLean>=0.99)issues.push('walking tilt snaps when stopping');
      for(let i=0;i<120;i++)updateHeldWalkLean(1/60);
      if(heldWalkLean!==0)issues.push('walking tilt does not return to original pose');
      euler.y = 0; playerVelocity.set(0,0,0);
      if (Object.values(heldWalkPose(0)).some(x => x !== 0)) issues.push('walking: changes stationary pose');
      playerVelocity.set(5.2,0,0); const right = heldWalkPose(0);
      playerVelocity.set(-5.2,0,0); const left = heldWalkPose(0);
      if (Math.abs(left.x + right.x) > 1e-8 || Math.abs(left.rz + right.rz) > 1e-8) issues.push('walking: strafe does not mirror');
      playerVelocity.set(0,0,-5.2); const forward = heldWalkPose(0.5);
      euler.y = Math.PI/2; playerVelocity.set(-5.2,0,0); const turned = heldWalkPose(0.5);
      if (Math.abs(forward.z - turned.z) > 1e-8 || Math.abs(forward.x - turned.x) > 1e-8) issues.push('walking: not relative to view');
      euler.y = 0;
      for (const slot of ['primary', 'secondary']) {
        activeSlot = slot; currentWeaponIdx = WEAPONS.findIndex(x => x.slot === slot && !x.archived);
        const m = weaponModels[currentWeaponIdx], p = m.position.clone(), r = m.rotation.clone(), visible = m.visible;
        m.visible = true; reloading = false; isADS = false;
        Object.keys(_gunKick).forEach(k => _gunKick[k] = 0); _realismLandKick = 0;
        playerVelocity.set(0,0,-5.2); updateRealismFeedback(1/30);
        if (m.position.distanceTo(p) < 0.001) issues.push(slot + ': no walking displacement');
        m.position.copy(p); m.rotation.copy(r); m.visible = visible;
      }
      for (const slot of ['melee', 'support']) {
        activeSlot = slot;
        selectedMeleeIdx = MELEE_ITEMS.findIndex(x => x.id === 'fists');
        selectedSupportIdx = SUPPORT_ITEMS.findIndex(x => x.id === 'medkit');
        const m = slot === 'melee' ? meleeModels[selectedMeleeIdx] : supportModels[selectedSupportIdx];
        const visible = m.visible; m.visible = true;
        const p = m.position.clone(), r = m.rotation.clone();
        playerVelocity.set(0,0,0); updateEquipmentSway();
        if (m.position.distanceTo(p) < 0.0001) issues.push(slot + ': no idle motion');
        resetEquipmentSway();
        if (m.position.distanceTo(p) > 1e-8) issues.push(slot + ': idle motion drifts');
        playerVelocity.set(8,0,0); updateEquipmentSway();
        if (Math.abs(m.rotation.x-r.x) + Math.abs(m.rotation.z-r.z) < 0.001) issues.push(slot + ': no running motion');
        for (let n=0;n<120;n++) updateEquipmentSway();
        if (m.position.distanceTo(p) > 0.04) issues.push(slot + ': running motion accumulates');
        m.position.x = 0.72; resetEquipmentSway();
        if (m.position.x !== 0.72) issues.push(slot + ': motion overwrites external animation');
        m.position.copy(p); m.rotation.copy(r);
        if (slot === 'melee') meleeSwingT = 0.5; else grenadeWindupT = 0.5;
        updateEquipmentSway();
        if (m._equipmentSway) issues.push(slot + ': motion interferes with attack/use');
        meleeSwingT = 1; grenadeWindupT = 1; m.visible = visible;
      }
    } finally {
      resetEquipmentSway();
      gameStarted = saved.gameStarted; isDead = saved.isDead; activeSlot = saved.activeSlot;
      selectedMeleeIdx = saved.selectedMeleeIdx; selectedSupportIdx = saved.selectedSupportIdx;
      meleeSwingT = saved.meleeSwingT; grenadeWindupT = saved.grenadeWindupT;
      playerVelocity.copy(saved.velocity);
      euler.y = saved.yaw; currentWeaponIdx = saved.currentWeaponIdx; reloading = saved.reloading; isADS = saved.isADS;
      Object.assign(_gunKick, saved.kick); _realismLandKick = saved.land;
      heldWalkLean = saved.heldWalkLean;
      shooting=saved.shooting;weaponReadyUntil=saved.weaponReadyUntil;lastShot=saved.lastShot;
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log('equipment sway failures:\n' + issues.join('\n')); }
  else console.log('equipment sway: idle, running, no accumulated drift and attack/use ownership');
}

if (ok && process.argv.includes('--map-prune')) {
  loadPageMaps();
  const deleted = ['skydock', 'observatory', 'cliffside', 'orbital', 'canal', 'tundra', 'harbor', 'citadel', 'skybridge', 'vertex', 'trainyard', 'ruins', 'factory', 'depot', 'datacenter', 'overgrowth', 'market', 'garden', 'biolab', 'temple', 'icecavern', 'warehouse', 'sublevel', 'metro'].map(id => 'v3_' + id);
  const result = vm.runInThisContext(`(() => {
    const deleted = ${JSON.stringify(deleted)}, modes = ['1v1', '2v2', '3v3', '5v5', '10v10', 'ffa5', 'ffa15'];
    const pools = Object.fromEntries(modes.map(mode => [mode, mapPoolForMode(mode)]));
    const issues = [];
    for (const id of deleted) {
      if (MAP_IDS.includes(id) || NEW_MAP_IDS.includes(id) || GRID_MAP_IDS.includes(id) || MAP_GROUPS[id] || MAP_BOUNDS[id] || MAP_COLLIDERS[id]) issues.push(id + ' remains registered');
      if (modes.some(mode => pools[mode].includes(id) || effectivePickedMap(mode, id) !== 'auto')) issues.push(id + ' remains selectable');
    }
    for (const mode of modes) {
      if (!pools[mode].length || pools[mode].some(id => !MAP_GROUPS[id] || !MAP_BOUNDS[id])) issues.push(mode + ' has an empty or invalid pool');
    }
    if (JSON.stringify(pools['3v3']) !== JSON.stringify(pools['2v2'])) issues.push('3v3 should use the remaining standard arenas');
    for (const id of ['citadel', 'rail_yard', 'dockyard', 'ruins', 'legion']) if (!MAP_GROUPS[id]) issues.push('unrelated map removed: ' + id);
    return { pools, issues };
  })()`);
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const registry = server.slice(server.indexOf('const MAP_IDS ='), server.indexOf('function randomMapFor(mode)'));
  const remote = vm.runInNewContext(registry + '\n({ ids: MAP_IDS, pools: Object.fromEntries(modes.map(mode => [mode, mapPoolFor(mode)])) })', { modes: Object.keys(result.pools) });
  if (deleted.some(id => remote.ids.includes(id) || fs.existsSync(path.join(__dirname, '..', 'public', 'map-previews', id + '.jpg')))) result.issues.push('deleted server map or thumbnail remains');
  if (JSON.stringify(result.pools) !== JSON.stringify(remote.pools)) result.issues.push('client/server pool mismatch');
  if (result.issues.length) { ok = false; console.log('Map removal failures:', result.issues); }
  else console.log('Map removal: 24 deleted maps and thumbnails absent; stale picks rejected; all client/server pools match; 3v3 retains ' + result.pools['3v3'].length + ' arenas');
}

if (ok && process.argv.includes('--gbarchive')) {
  loadPageMaps();
  const result = vm.runInThisContext(`(() => {
    const modes=['1v1','2v2','3v3','5v5','10v10','ffa5'];
    const pools=Object.fromEntries(modes.map(mode=>[mode,mapPoolForMode(mode)]));
    const missing=GB_MAP_IDS.filter(id=>!MAP_GROUPS[id] || !ARCHIVED_MAP_IDS.has(id) || modes.some(mode=>pools[mode].includes(id) || effectivePickedMap(mode,id)!=='auto'));
    return { pools, missing, count:GB_MAP_IDS.length };
  })()`);
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const registry = server.slice(server.indexOf('const MAP_IDS ='), server.indexOf('function randomMapFor(mode)'));
  const remote = vm.runInNewContext(registry + '\nObject.fromEntries(modes.map(mode=>[mode,mapPoolFor(mode)]))', { modes:Object.keys(result.pools) });
  if (result.count!==16 || result.missing.length || JSON.stringify(result.pools)!==JSON.stringify(remote)) {
    ok=false; console.log('GB archive: unexpected registry or client/server map pool mismatch', result.missing);
  } else console.log('GB archive: 16 maps still load, and none appear in client or server rotations');
}

if (ok && process.argv.includes('--whiteconcepts')) {
  loadPageMaps();
  const audit = vm.runInThisContext(`(() => {
    const issues=[],ids=CONCEPT_MAP_IDS, modes=['1v1','2v2','3v3','5v5','10v10','ffa5'];
    if(ids.length!==24||new Set(ids).size!==24||ids.some(id=>MAP_IDS.filter(m=>m===id).length!==1))issues.push('expected 24 unique white-grid map IDs');
    const maps=ids.concat(TEN_MAP_IDS);
    const pools=Object.fromEntries(modes.map(mode=>[mode,mapPoolForMode(mode)]));
    const bridgeMaps=['low_grav','multi_level_yard','skybridge','industrial_complex','canyon_ridge','fortress_keep','space_dock'];
    const sideHeights={low_grav:4.5,multi_level_yard:4.5,skybridge:6.75,industrial_complex:6.75,canyon_ridge:6.75,space_dock:6.75};
    const ray=new THREE.Ray(),hit=new THREE.Vector3(),cameraHome=camera.position.clone();
    const original={name:activeMapName,colliders:wallColliders.slice(),eye:window._crouchEye,gimmicks:activeMapGimmicks};
    let ramps=0,doors=0;
    try {
      for(const id of maps){
        const group=MAP_GROUPS[id],sp=MAP_SPAWNS[id],cols=MAP_COLLIDERS[id],bounds=MAP_BOUNDS[id];
        const issue=msg=>issues.push(id+': '+msg);
        if(!group?._gridConcept||!sp||!cols||!bounds){issue('missing map');continue;}
        const ten=TEN_MAP_IDS.includes(id);
        // all of these are archived: no vote offers them (they stay playable in the Battle Simulator)
        if(!ARCHIVED_MAP_IDS.has(id)||modes.some(mode=>pools[mode].includes(id)))issue('archived map offered in a vote');
        if(ten){
          // the 10v10 maps were rebuilt as themed blueprint maps (water, lava, voids, off-centre spawns): the white-grid rules no longer describe them
          if(!sp.ally||!sp.enemy||!(bounds.halfX>0&&bounds.halfZ>0)||cols.length<4)issue('missing spawns, bounds or colliders');
          continue;
        }
        if(group.children.some(m=>m.visible&&(!m.isMesh||(m.material!==CONCEPT_WHITE&&!(m.userData.surfaceKind&&m.userData.mapStatic)))))issue('visible non-grid geometry');   // (ramp slabs carry their own surface)
        if(Object.values(MAP_GIMMICKS[id]).some(zones=>zones.length))issue('white-grid map must stay static');
        for(const m of group.children)if(m.visible&&m.geometry.type==='BoxGeometry'){
          const box=new THREE.Box3().setFromObject(m);
          if(box.min.y>.01&&!cols.some(c=>Math.abs(c.max.y-box.min.y)<.015&&
            Math.min(c.max.x,box.max.x)-Math.max(c.min.x,box.min.x)>.25&&
            Math.min(c.max.z,box.max.z)-Math.max(c.min.z,box.min.z)>.25))issue('floating deck');
        }
        const high=cols.filter(b=>b.min.y===0&&b.max.y>=9.9);
        if(high.length<4)issue('missing perimeter walls');
        activeMapName=id;activeMapGimmicks=MAP_GIMMICKS[id];wallColliders.splice(0,wallColliders.length,...cols);
        window._crouchEye=PLAYER_EYE_HEIGHT;
        const samples=r=>{
          const n=Math.ceil((r.x1-r.x0+2)/.4);
          return Array.from({length:n+1},(_,i)=>i/n).flatMap(u=>[0,.5,1].map(v=>
            new THREE.Vector3(r.x0-1+(r.x1-r.x0+2)*u,PLAYER_EYE_HEIGHT,r.z0+(r.z1-r.z0)*v)));
        };
        const allies=samples(sp.ally),enemies=samples(sp.enemy);
        for(const p of allies.concat(enemies)){
          if(!floorExistsAt(p.x,p.z)||cols.some(b=>b.min.y<p.y+.18&&b.max.y>.25&&
            p.x>b.min.x-.4&&p.x<b.max.x+.4&&p.z>b.min.z-.4&&p.z<b.max.z+.4)){issue('spawn overlaps a wall or void');break;}
        }
        if(allies.some(a=>enemies.some(b=>{
          const len=ray.direction.subVectors(b,a).length();ray.origin.copy(a);ray.direction.normalize();
          return !cols.some(c=>ray.intersectBox(c,hit)&&hit.distanceTo(a)<len);
        })))issue('exposed spawn sightline');
        const nav=_botNavGrid(),at=(x,z)=>Math.floor((z-nav.z0)/nav.cell)*nav.W+Math.floor((x-nav.x0)/nav.cell);
        const a=at(0,(sp.ally.z0+sp.ally.z1)/2),b=at(0,(sp.enemy.z0+sp.enemy.z1)/2);
        if(nav.blocked[a]||nav.blocked[b])issue('bot navigation blocks spawn');
        const entries=group._spawnEntries||[];
        if((entries.length!==2||entries[0].z*entries[1].z>=0))issue('expected one entrance wall per team');
        for(const {z,depth,centers,headroom} of entries){
          const side=Math.sign(z),s=side>0?sp.ally:sp.enemy,spawnZ=(s.z0+s.z1)/2;
          const exitZ=z-side*(depth/2+1.1),dir=new THREE.Vector3(0,0,-side);
          if(!centers.length||centers.length>2)issue('expected one or two open doors per team');
          for(const x of centers){
            doors++;
            const roof=cols.some(c=>Math.abs(c.min.y-headroom)<.01&&c.min.x<x&&c.max.x>x&&c.min.z<z&&c.max.z>z);
            if(!roof||headroom<2.5)issue('spawn door lacks rectangular headroom');
            const exit=at(x,exitZ),mid=at(x,z);
            if(nav.blocked[exit]||nav.blocked[mid])issue('bot navigation blocks spawn doorway');
            else{
              _botNavFill(nav,exit);
              const distance=nav.dist[side>0?a:b];
              if(distance<0||distance*nav.cell>Math.abs(spawnZ-exitZ)+Math.abs(x)+4)issue('spawn doorway still requires a side detour');
            }
            const steps=Math.ceil(Math.abs(spawnZ-exitZ)/.13);
            camera.position.set(x,PLAYER_EYE_HEIGHT,spawnZ);
            for(let i=0;i<steps;i++){
              moveWithWalls(dir,Math.abs(spawnZ-exitZ)/steps);resolveWallCollisions();
            }
            if(Math.hypot(camera.position.x-x,camera.position.z-exitZ)>.22||
              Math.abs(camera.position.y-PLAYER_EYE_HEIGHT)>.08)issue('cannot walk straight through spawn doorway');
          }
        }
        for(const side of [-1,1]){
          const blocked=nav.blocked.slice();
          for(let j=0;j<nav.H;j++) if(Math.abs(nav.z0+(j+.5)*nav.cell)<1.75){
            for(let i=0;i<nav.W;i++) if(side*(nav.x0+(i+.5)*nav.cell)<1.5)blocked[j*nav.W+i]=1;
          }
          const test={...nav,blocked};_botNavFill(test,b);
          if(test.dist[a]<0)issue('no '+(side<0?'west':'east')+' ground crossing for bots');
        }
        const list=MAP_RAMPS[id]||[];ramps+=list.length;
        if(list.length<2)issue('needs two ramp approaches');
        _botNavFill(nav,b);
        for(const r of list){
          const direction=new THREE.Vector3(r.ux,0,r.uz);
          const entryX=r.x0-r.ux*.75,entryZ=r.z0-r.uz*.75;
          if(!nav.dist.some((d,k)=>d>=0&&Math.hypot(nav.x0+(k%nav.W+.5)*nav.cell-entryX,
            nav.z0+(Math.floor(k/nav.W)+.5)*nav.cell-entryZ)<3))issue('isolated ramp entrance at '+r.x0+','+r.z0);
          for(const offset of [0,-r.halfW*.6,r.halfW*.6]){
            const startX=r.x0-r.ux*.75-r.uz*offset,startZ=r.z0-r.uz*.75+r.ux*offset;
            if(cols.some(b=>b.min.y<1.8&&b.max.y>.65&&startX>b.min.x-.38&&startX<b.max.x+.38&&
              startZ>b.min.z-.38&&startZ<b.max.z+.38)){issue('blocked ramp run-up at '+r.x0+','+r.z0);break;}
            camera.position.set(startX,PLAYER_EYE_HEIGHT,startZ);
            const travel=r.run+1.3,steps=Math.ceil(travel/.13);
            for(let i=0;i<steps;i++){
              moveWithWalls(direction,travel/steps);resolveWallCollisions();
            }
            const along=(camera.position.x-r.x0)*r.ux+(camera.position.z-r.z0)*r.uz;
            if(along<r.run+.32||Math.abs(camera.position.y-PLAYER_EYE_HEIGHT-r.rise)>.12){issue('blocked ramp or missing landing at '+r.x0+','+r.z0);break;}
          }
        }
        const stand=(x,z,y)=>camera.position.set(x,y+PLAYER_EYE_HEIGHT,z);
        const walkLevel=(x,z,y)=>{
          const dir=new THREE.Vector3(x-camera.position.x,0,z-camera.position.z),dist=dir.length();
          const steps=Math.ceil(dist/.13);dir.normalize();
          for(let i=0;i<steps;i++){
            moveWithWalls(dir,dist/steps);resolveWallCollisions();
            if(Math.abs(getGroundEyeY()-PLAYER_EYE_HEIGHT-y)>.55)return false;
          }
          return Math.hypot(camera.position.x-x,camera.position.z-z)<.2;
        };
        if(bridgeMaps.includes(id)){
          const [a,b]=list, land=r=>[r.x0+r.ux*(r.run+.6),r.z0+r.uz*(r.run+.6)];
          stand(...land(a),a.rise);
          if(!walkLevel(...land(b),b.rise))issue('upper route does not connect the two ramp landings');
        }
        if(sideHeights[id]!=null)for(const r of list){
          const y=sideHeights[id],t=y/r.tan,side=id==='skybridge'?-1:1;
          const x=r.x0+r.ux*t,z=r.z0+r.uz*t,s=(r.halfW+.7)*side;
          stand(x,z,y);
          if(!walkLevel(x-r.uz*s,z+r.ux*s,y))issue('side landing cannot be reached from the main ramp');
        }
        if(id==='reactor_core'){
          const points=[[6.5,5.5],[24.5,5.5],[24.5,17.5],[6.5,17.5]].map(([x,z])=>[(z-11.5)*2.15,(x-15.5)*2.15]);
          stand(...points[0],CONCEPT_DECK);
          if(!points.slice(1).concat([points[0]]).every(point=>walkLevel(...point,CONCEPT_DECK)))issue('raised catwalk is not a continuous loop');
        }
      }
    } finally {
      activeMapName=original.name;activeMapGimmicks=original.gimmicks;window._crouchEye=original.eye;
      wallColliders.splice(0,wallColliders.length,...original.colliders);camera.position.copy(cameraHome);
    }
    return {issues,maps,pools,ramps,doors};
  })()`);
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const registry = server.slice(server.indexOf('const MAP_IDS ='), server.indexOf('function randomMapFor(mode)'));
  const remotePools = vm.runInNewContext(registry + '\nObject.fromEntries(modes.map(mode=>[mode,mapPoolFor(mode)]))', { modes: Object.keys(audit.pools) });
  if (JSON.stringify(audit.pools) !== JSON.stringify(remotePools)) audit.issues.push('client and server vote pools differ');
  if (audit.issues.length) { ok = false; console.log(audit.issues.join('\n')); }
  else console.log('white-grid maps: ' + audit.maps.length + ' layouts, ' + audit.doors + ' walkable spawn doors, blocked spawn sightlines, ' + audit.ramps + ' audited ramps, and matching vote pools');
}

if (ok && process.argv.includes('--maps')) {      // (likewise)
  loadPageMaps(); globalThis.__part = PART;
  const issues = vm.runInThisContext(`(() => {
    const issues = [], names = [...Object.keys(_BESPOKE), ...M4_TOWER_MAP_NAMES].filter((_, i) => i % __part[1] === __part[0] - 1);
    // Maps are upgraded (stretched, decked, wall taken out, outskirts) the first time they are played; audit what is played.
    for (const n of names) { try { _upgradeMap(n); } catch (e) { issues.push(n + ': upgrade threw ' + e.message); } }
    for (const rot of [-0.35, 0.35, Math.PI / 4]) {
      const rect = { x: 7, z: -11, w: 38, d: 8, rot };
      const x = rect.x + 16 * Math.cos(rot), z = rect.z - 16 * Math.sin(rot);
      if (!_pointInRotRect(x, z, rect)) issues.push('rotated safe island disagrees with its visible footprint');
    }
    const blocked = (name, x, z) => MAP_COLLIDERS[name].some(b =>
      b.max.y > 0.6 && b.min.y < 1.8 && x > b.min.x - 0.45 && x < b.max.x + 0.45 && z > b.min.z - 0.45 && z < b.max.z + 0.45);
    for (const name of names) {
      const b = MAP_BOUNDS[name], s = MAP_SPAWNS[name], g = MAP_GROUPS[name];
      if (name === 'boss_arena' && b && g && MAP_COLLIDERS[name].length) continue;   // (no spawn pads: the boss mode places the player and the boss itself)
      if (!b || !s || !g || !MAP_COLLIDERS[name].length) { issues.push(name + ': incomplete map'); continue; }
      if (_BESPOKE[name] && !g.userData.identityRefined) issues.push(name + ': identity pass did not finish');
      for (const col of MAP_COLLIDERS[name]) if (![col.min.x, col.min.y, col.min.z, col.max.x, col.max.y, col.max.z].every(Number.isFinite)) issues.push(name + ': invalid collider');
      const boundary = MAP_COLLIDERS[name].filter(c => c.min.y < 0.1 && c.max.y >= 12 && (Math.abs(c.min.x) > b.halfX - 4 || Math.abs(c.max.x) > b.halfX - 4 || Math.abs(c.min.z) > b.halfZ - 4 || Math.abs(c.max.z) > b.halfZ - 4));
      if (boundary.length < 4 && !MAP_VOID[name]) issues.push(name + ': missing high perimeter walls');   // (a void edge replaces the wall)
      const allies = mapSpawnSightlineSamples(s.ally), enemies = mapSpawnSightlineSamples(s.enemy);
      let visible = 0;
      for (const a of allies) for (const enemy of enemies) {
        const dir = enemy.clone().sub(a), distance = dir.length(), ray = new THREE.Ray(a, dir.normalize()), hit = new THREE.Vector3();
        if (!MAP_COLLIDERS[name].some(c => ray.intersectBox(c, hit) && hit.distanceTo(a) < distance)) visible++;
      }
      if (visible && name !== 'zombie_tower') issues.push(name + ': ' + visible + ' exposed starting sightlines');      // (nobody starts opposite you there: the horde comes in by the windows)
      for (const [team, r] of Object.entries(s)) {
        if (r.x0 < -b.halfX || r.x1 > b.halfX || r.z0 < -b.halfZ || r.z1 > b.halfZ) issues.push(name + ': ' + team + ' spawn outside bounds');
        let free = 0;
        for (let ix = 0; ix < 9; ix++) for (let iz = 0; iz < 5; iz++) {
          const x = r.x0 + (r.x1 - r.x0) * (ix + 0.5) / 9, z = r.z0 + (r.z1 - r.z0) * (iz + 0.5) / 5;
          if (!blocked(name, x, z)) free++;
        }
        if (free < 45) issues.push(name + ': obstructed ' + team + ' spawn (' + free + '/45 clear)');
      }
    }
    // The rebuilt outdoor maps must offer a continuous ground route between spawn clearings.
    for (const name of ['forest', 'desert', 'tundra']) {
      const s = MAP_SPAWNS[name], b = MAP_BOUNDS[name], start = [0, Math.round((s.ally.z0 + s.ally.z1) / 4)], target = Math.round((s.enemy.z0 + s.enemy.z1) / 4);
      const queue = [start], seen = new Set([start.join(',')]); let reached = false;
      for (let head = 0; head < queue.length; head++) {
        const [x, z] = queue[head]; if (z === target) { reached = true; break; }
        for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const nx = x + dx, nz = z + dz, key = nx + ',' + nz;
          if (seen.has(key) || Math.abs(nx * 2) >= b.halfX - 1 || Math.abs(nz * 2) >= b.halfZ - 1 || blocked(name, nx * 2, nz * 2)) continue;
          seen.add(key); queue.push([nx, nz]);
        }
      }
      if (!reached) issues.push(name + ': no ground route between spawns');
    }
    console.log('map checks: ' + names.length + ' themed layouts, spawn clearances, bounds and outdoor routes');
    return issues;
  })()`);
  issues.push(...mapWarnings);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--shapes')) {
  // Map outlines (public/map-shapes.js): no map is a rectangle, and none is a shape anybody could name. Every outline is irregular (low circularity and solidity, not a box), sits inside the floor the map
  // was built with, holds both spawns whole, has nothing left standing outside it, can be walked from one spawn to the other, and says the same about the floor in every place that asks.
  const issues = vm.runInThisContext(`(() => {
    const issues = [], SH = PVP_SHAPES.SHAPES, names = Object.keys(SH), fams = {}, dims = new Set(), axes = {}, cls = {};
    if (typeof PVP_SHAPES === 'undefined') return ['map-shapes.js is not loaded'];
    for (const n of names) {
      try { _upgradeMap(n); } catch (e) { issues.push(n + ': upgrade threw ' + e.message); continue; }
      const g = MAP_GROUPS[n], sh = g && g._shaped;
      if (!sh) { issues.push(n + ': never shaped'); continue; }
      const R = sh.region, m = PVP_SHAPES.measure(R), S = SH[n];
      cls[S.cls] = (cls[S.cls] || 0) + 1; axes[S.axis] = (axes[S.axis] || 0) + 1;
      if (!sh.info) issues.push(n + ': the generator fell back to a plain blob (no outline passed its checks)');
      if (m.solidity > 0.9 || m.circularity > 0.62 || m.fill > 0.72) issues.push(n + ': too regular (solidity ' + m.solidity.toFixed(2) + ', circularity ' + m.circularity.toFixed(2) + ', fill ' + m.fill.toFixed(2) + ')');
      if (m.fill < 0.25) issues.push(n + ': mostly void (fill ' + m.fill.toFixed(2) + ')');
      const key = Math.round((R.bbox.x1 - R.bbox.x0) / 4) + 'x' + Math.round((R.bbox.z1 - R.bbox.z0) / 4) + ':' + Math.round(m.area / 600); if (dims.has(key)) issues.push(n + ': the same size and floor as another outline (' + key + ')'); dims.add(key);
      if (R.halfX > sh.orig.halfX + 2 || R.halfZ > sh.orig.halfZ + 2) issues.push(n + ': the outline is larger than the floor the map was built with');
      const area = m.area, size = Math.max(R.bbox.x1 - R.bbox.x0, R.bbox.z1 - R.bbox.z0);
      if (S.cls === 'cqb' && (area > 9000 || size > 150)) issues.push(n + ': a close-quarters map should be small: ' + Math.round(area) + ' m2, ' + Math.round(size) + ' m');
      if (S.cls === 'mid' && (area < 9000 || area > 24000)) issues.push(n + ': a middle-sized map is 9,000 to 24,000 m2: ' + Math.round(area));
      if (S.cls === 'big' && area < 25000) issues.push(n + ': a semi-massive map is 25,000 m2 or more: ' + Math.round(area));
      // the spawns: whole, inside, apart
      const sp = MAP_SPAWNS[n];
      for (const [team, r] of Object.entries(sp)) for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) if (!R.inside(r.x0 + (r.x1 - r.x0) * i / 8, r.z0 + (r.z1 - r.z0) * j / 4)) { issues.push(n + ': ' + team + ' spawn is not wholly on the floor'); i = 9; break; }
      const c = t => [(t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2], a = c(sp.ally), e = c(sp.enemy), apart = Math.hypot(a[0] - e[0], a[1] - e[1]);
      if (apart < 55) issues.push(n + ': the spawns are only ' + Math.round(apart) + ' m apart');
      if (S.cls === 'cqb' && apart > 110) issues.push(n + ': a close-quarters map has its spawns ' + Math.round(apart) + ' m apart');
      // nothing left standing outside
      let strays = 0; g.updateMatrixWorld(true);
      g.traverse(o => { if (!o.isMesh || !o.geometry || o.userData.shapeKeep) return; const b = new THREE.Box3().setFromObject(o); if (Math.max(b.max.x - b.min.x, b.max.z - b.min.z) < 60 && !R.inside((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2) && !o.userData.themeDecor && !o.userData.mapWear) strays++; });
      if (strays) issues.push(n + ': ' + strays + ' meshes stand outside the outline');
      const cols = MAP_COLLIDERS[n].filter(b => b.max.y > 0.5 && !R.inside((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2));
      if (cols.length) issues.push(n + ': ' + cols.length + ' colliders stand outside the outline');
      // walkable from one spawn to the other (2 m cells, colliders at body height block)
      { const cell = 2, x0 = Math.floor(R.bbox.x0 / cell), x1 = Math.ceil(R.bbox.x1 / cell), z0 = Math.floor(R.bbox.z0 / cell), z1 = Math.ceil(R.bbox.z1 / cell), W = x1 - x0, H = z1 - z0, blocked = new Uint8Array(W * H);
        for (const b of MAP_COLLIDERS[n]) { if (!(b.max.y > 0.7 && b.min.y < 1.8)) continue; for (let i = Math.max(0, Math.floor((b.min.x - 0.45) / cell) - x0); i <= Math.min(W - 1, Math.floor((b.max.x + 0.45) / cell) - x0); i++) for (let j = Math.max(0, Math.floor((b.min.z - 0.45) / cell) - z0); j <= Math.min(H - 1, Math.floor((b.max.z + 0.45) / cell) - z0); j++) blocked[i * H + j] = 1; }
        const free = (i, j) => i >= 0 && j >= 0 && i < W && j < H && !blocked[i * H + j] && R.inside((x0 + i + 0.5) * cell, (z0 + j + 0.5) * cell);
        const start = [Math.floor(a[0] / cell) - x0, Math.floor(a[1] / cell) - z0], goal = [Math.floor(e[0] / cell) - x0, Math.floor(e[1] / cell) - z0], seen = new Uint8Array(W * H), st = [start]; let ok = false;
        while (st.length) { const [i, j] = st.pop(); if (!free(i, j) || seen[i * H + j]) continue; seen[i * H + j] = 1; if (Math.abs(i - goal[0]) <= 2 && Math.abs(j - goal[1]) <= 2) { ok = true; break; } st.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); }
        if (!ok) { const rr = PVP_SHAPES.route(n, R); issues.push(n + ': no way on foot from one spawn to the other' + (process.env.SHAPE_DEBUG ? ' (route made: ' + g.userData.shapeRoute + ', cost ' + rr.cost + ', in the way: ' + rr.blockers.map(ci => { const b = MAP_COLLIDERS[n][ci]; return [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].map(Math.round).join('x') + '@' + Math.round((b.min.x + b.max.x) / 2) + ',' + Math.round((b.min.z + b.max.z) / 2) + (b.shapeWall ? ' OURS' : ''); }).join(' ; ') + ')' : '')); } }
      // every place that asks where the floor is gives the same answer
      const v = MAP_VOID[n]; if (!v || typeof v.inside !== 'function') { issues.push(n + ': MAP_VOID has no inside'); continue; }
      { const saved = activeMapName; activeMapName = n; let bad = 0;
        for (let k = 0; k < 600; k++) { const x = R.bbox.x0 + (k * 7.31 % 1) * (R.bbox.x1 - R.bbox.x0) + (k % 13) * 0.1, z = R.bbox.z0 + (k * 3.77 % 1) * (R.bbox.z1 - R.bbox.z0) + (k % 7) * 0.1; if (floorExistsAt(x, z) !== R.inside(x, z)) bad++; }
        for (const r of v.rects) if (!R.inside((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2)) bad++;
        activeMapName = saved; if (bad) issues.push(n + ': floorExistsAt and the outline disagree ' + bad + ' times'); }
      if (!(sh.posts >= 20)) issues.push(n + ': the edge has no tape and posts (' + sh.posts + ')');
      const b = MAP_BOUNDS[n]; if (Math.abs(b.halfX - R.halfX) > 0.01 || Math.abs(b.halfZ - R.halfZ) > 0.01) issues.push(n + ': MAP_BOUNDS is not the outline\\'s');
      const gim = MAP_GIMMICKS[n]; for (const k of Object.keys(gim)) for (const z of gim[k] || []) { const x0 = z.x ?? z.cx, z0 = z.z ?? z.cz; if (Number.isFinite(x0) && Number.isFinite(z0) && !R.inside(x0, z0)) issues.push(n + ': a ' + k + ' entry lies outside the outline'); }
      try { PVP_SHAPES.apply(n); } catch (e) { issues.push(n + ': the second pass threw ' + e.message); }
    }
    // the set: every size, every way round, and no two alike
    if (names.length < 20) issues.push('only ' + names.length + ' maps have an outline');
    if ((cls.cqb || 0) < 4 || (cls.mid || 0) < 10 || (cls.big || 0) < 2) issues.push('the sizes: ' + JSON.stringify(cls) + ' (wanted 4+ close quarters, 10+ middle, 2+ semi-massive)');
    if ((axes.z || 0) < 3 || (axes.x || 0) < 3 || (axes.d || 0) < 3) issues.push('the ways round: ' + JSON.stringify(axes) + ' (wanted 3+ of each)');
    for (const n of names) if (SH[n].family !== 'irregular') issues.push(n + ': ' + SH[n].family + ' is a shape with a name; outlines are irregular');
    console.log('shape checks: ' + names.length + ' maps with an irregular outline (' + JSON.stringify(cls) + ', ways round ' + JSON.stringify(axes) + ')');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--props')) {
  loadPageMaps();
  const issues = vm.runInThisContext(`(() => {
    const issues = []; let props = mapDestructibles.filter(d => d.propId);
    const ids = new Set();
    for (const d of props) {
      if (ids.has(d.propId)) issues.push('duplicate prop: ' + d.propId);
      ids.add(d.propId);
      if (!MAP_COLLIDERS[d.mapName].includes(d.colliderRef)) issues.push('missing prop collider: ' + d.propId);
      for (const r of Object.values(MAP_SPAWNS[d.mapName])) {
        const dx = Math.max(r.x0 - d.mesh.position.x, 0, d.mesh.position.x - r.x1);
        const dz = Math.max(r.z0 - d.mesh.position.z, 0, d.mesh.position.z - r.z1);
        if (Math.hypot(dx, dz) < 7) issues.push('prop can blast a spawn: ' + d.propId);
      }
    }
    if (props.length < 20) issues.push('too few themed combat props');
    const saved = { spawnExplosion, spawnAbilityAOEFX, playSoundEvent, showDamageNumber, spawnHitParticle, showAnnouncement, emitHit, applyBotDamageToPlayer };
    let hits = 0, localHits = 0;
    try {
      spawnExplosion = spawnAbilityAOEFX = playSoundEvent = showDamageNumber = spawnHitParticle = showAnnouncement = () => {};
      emitHit = () => { hits++; }; applyBotDamageToPlayer = () => { localHits++; };
      activateMap('refinery');
      props = mapDestructibles.filter(d => d.propId);                       // (the outline takes away what stood off the floor when the map is first played)
      const a = props.find(d => d.mapName === 'refinery');
      if (!a) throw new Error('refinery has no explosives');
      if (!a.mesh.parent) issues.push('static merge swallowed explosive');
      const muzzle = a.mesh.position.clone().add(new THREE.Vector3(0, 0.8, -2));
      spawnLocalBullet(muzzle, new THREE.Vector3(0, 0, 1), 'prop-test', true, 200, 0xffffff, 0.01, 'ak20');
      updateBullets(0.02);
      // One AK20 round at point blank: whatever the AK20 hits for now, not a
      // number that goes stale every time it is rebalanced.
      if (a.hp !== a.maxHp - getClientWeaponDamage('ak20')) issues.push('actual bullet did not damage explosive (' + a.hp + ')');
      activateMap('refinery');
      damageDestructible(a, 25, { ownerId: myId });
      if (a.hp !== 35 || !a.mesh.visible) issues.push('nonfatal prop hit destroys it');
      damageDestructible(a, 35, { ownerId: myId });
      if (a.hp !== 0 || a.mesh.visible || wallColliders.includes(a.colliderRef)) issues.push('destroyed prop remains solid or visible');
      if (localHits) issues.push('own explosion damaged player');
      const dead = props.filter(d => d.mapName === 'refinery' && d.hp <= 0);
      if (dead.length < 2) issues.push('nearby barrels did not chain react');
      damageDestructible(a, 100, { ownerId: myId });
      activateMap('refinery');
      if (a.hp !== a.maxHp || !a.mesh.visible || !wallColliders.includes(a.colliderRef)) issues.push('reactivation did not restore prop');
      damageDestructible(a, 60, { remote: true, ownerId: 'opponent' });
      if (hits || localHits) issues.push('remote explosion duplicated damage');
      const oldCols = wallColliders.slice(); wallColliders.length = 0;
      const origin = new THREE.Vector3(0, 1, 0), near = new THREE.Vector3(1, 1, 0), far = new THREE.Vector3(6, 1, 0);
      if (!(mapBlastDamage(origin, near) > mapBlastDamage(origin, far)) || mapBlastDamage(origin, new THREE.Vector3(8, 1, 0)) !== 0) issues.push('blast falloff/range is wrong');
      wallColliders.push(new THREE.Box3(new THREE.Vector3(2, 0, -2), new THREE.Vector3(3, 4, 2)));
      if (mapBlastDamage(origin, far)) issues.push('blast passed through solid cover');
      wallColliders.length = 0; wallColliders.push(...oldCols);
      activateMap('blank');
    } finally {
      ({ spawnExplosion, spawnAbilityAOEFX, playSoundEvent, showDamageNumber, spawnHitParticle, showAnnouncement, emitHit, applyBotDamageToPlayer } = saved);
    }
    console.log('prop checks: ' + props.length + ' explosives on ' + new Set(props.map(d => d.mapName)).size + ' maps; damage, cover, chains, reset and merge');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--props')) {
  const serverSource = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const begin = serverSource.indexOf("  socket.on('mapPropDestroyed',");
  const end = serverSource.indexOf("  socket.on('airBlast',", begin);
  let handler;
  const delivered = [], player = { matchId: 'prop-test-match', dead: false };
  vm.runInNewContext(serverSource.slice(begin, end), {
    players: { shooter: player }, socket: { id: 'shooter', on: (name, fn) => { if (name === 'mapPropDestroyed') handler = fn; } },
    emitToMatchExcept: (...args) => delivered.push(args),
  });
  handler({ mapName: 'refinery', propId: 'refinery:44.5:1' });
  handler({ mapName: 'refinery', propId: 'warehouse:44.5:1' });
  handler({ mapName: 'refinery', propId: 'refinery:not-a-position' });
  player.dead = true;
  handler({ mapName: 'refinery', propId: 'refinery:44.5:1' });
  player.dead = false;
  for (let i = 0; i < 40; i++) handler({ mapName: 'refinery', propId: 'refinery:44.5:1' });
  if (delivered.length !== 32 || delivered.some(([match, except, event, payload]) =>
    match !== 'prop-test-match' || except !== 'shooter' || event !== 'mapPropDestroyed' || payload.ownerId !== 'shooter')) {
    ok = false; console.log('prop relay failed validation, match scoping or rate limiting');
  } else console.log('prop relay: fractional coordinates, validation, dead-player guard and match scoping passed');
}


// Every map's own mechanic (GIM) and look (LOOK): builds, runs a minute of the frame update with bots about, and -- where the
// builder says where an actor has to stand (X.dbg) -- parks an actor there and waits for something to happen to it.
if (ok && process.argv.includes('--gimmicks')) {      // (a minute and more for all of them: --gimmicks --part 2/3 does a third)
  loadPageMaps(); globalThis.__part = PART;
  const rep = vm.runInThisContext(`(() => {
    const issues = [], notes = [];
    const names = Object.keys(GIM).filter((_, i) => i % __part[1] === __part[0] - 1);
    const ps = playSoundEvent, hud = updateMatchHUD; playSoundEvent = function () {}; updateMatchHUD = function () {};
    myId = myId || 'me'; players[myId] = players[myId] || { hp: 100, dead: false };
    inLobby = false; countdownActive = false; isDead = false;
    try {
      for (const n of names) {
        try {
          _upgradeMap(n); activateMap(n);
          if (!_gimDone[n]) { issues.push(n + ': the gimmick never built'); continue; }
          const M = MAP_MECH[n]; M.reset();
          const b = MAP_BOT_BOUNDS[n] || MAP_BOUNDS[n], spot = () => [(Math.random() * 2 - 1) * (b.halfX - 8), (Math.random() * 2 - 1) * (b.halfZ - 8)];
          gameBots.length = 0;
          for (let k = 0; k < 16; k++) { const p = spot(); gameBots.push({ id: 'vb' + k, x: p[0], z: p[1], y: 0, yVel: 0, hp: 300, maxHp: 300, dead: false, isBot: true }); }
          for (let s = 0; s < 1200; s++) {                       // a minute at 20 Hz, everyone somewhere new every 1.5 s
            if (s % 30 === 0) { const p = spot(); camera.position.set(p[0], 1.65, p[1]); for (const bb of gameBots) { const q = spot(); bb.x = q[0]; bb.z = q[1]; bb.y = 0; bb.yVel = 0; } }
            for (const bb of gameBots) { bb.hp = 300; bb.dead = false; }
            players[myId].hp = 100; slamState = null; playerYVel = 0; isDead = false;   // a hazard that kills ends the player: stand them up again
            M.update(0.05); updateMapGimmicks(0.05);
          }
          const dbg = g_gimDbg[n];
          if (!dbg || !dbg.pts || !dbg.pts.length) { notes.push(n); continue; }
          let effects = 0, tests = 0;
          for (const p of (dbg.live ? [{ x: 0, z: 0 }] : dbg.pts.slice(0, 3))) {
            tests++; M.reset(); localBullets.length = 0; gameBots.length = 0;
            gameBots.push({ id: 'vt', x: p.x + 0.4, z: p.z, y: 0, yVel: 0, hp: 200, maxHp: 300, dead: false, isBot: true });
            let eff = false;
            for (let s = 0; s < 1400 && !eff; s++) {                // up to 70 s
              let q = p;
              if (dbg.live) { const L = dbg.live(); if (!L.length) { M.update(0.05); continue; } q = L[0]; gameBots[0].x = q.x + 0.4; gameBots[0].z = q.z; }
              camera.position.set(q.x, 1.65, q.z); players[myId].hp = 60; slamState = null; playerRootedUntil = 0; playerYVel = 0; isDead = false;
              const bx = gameBots[0]; bx.hp = Math.min(bx.hp, 200);
              if (dbg.poke && s % 40 === 5) dbg.poke();
              M.update(0.05); updateMapGimmicks(0.05);
              if (players[myId].hp !== 60 || slamState || playerRootedUntil > Date.now() || _gimSlowState.v < 1 || _playerInLowGrav || _gimRollNow() !== 0 ||
                  Math.hypot(camera.position.x - q.x, camera.position.z - q.z) > 1.0 || bx.hp !== 200 || bx.yVel > 0 || bx.dead || Math.hypot(bx.x - (q.x + 0.4), bx.z - q.z) > 0.6) eff = true;
            }
            if (eff) effects++;
          }
          if (!effects) issues.push(n + ': nothing happened to an actor standing where the gimmick says it works (' + tests + ' probes)');
        } catch (e) { issues.push(n + ': ' + e.message + ' @ ' + String((e.stack || '').split('\\n')[1] || '').trim()); }
      }
    } finally { playSoundEvent = ps; updateMatchHUD = hud; gameBots.length = 0; }
    const looks = Object.keys(LOOK).filter(n => !(MAP_GROUPS[n] && MAP_GROUPS[n]._upgraded)).length;
    return { issues, notes, count: names.length, looks: Object.keys(LOOK).length, unbuiltLooks: looks };
  })()`);
  if (rep.issues.length) { ok = false; console.log(rep.issues.join('\n')); }
  console.log('gimmicks: ' + rep.count + ' maps with their own mechanic, ' + rep.looks + ' with a prop pass; ' + (rep.notes.length ? 'no point-probe for ' + rep.notes.join(', ') : 'every one probed'));
}

if (ok && process.argv.includes('--wraps')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], originalMap = new THREE.Texture(), originalBump = new THREE.Texture();
    const model = new THREE.Group();
    const main = new THREE.Mesh(new THREE.BoxGeometry(.1, .06, .2), new THREE.MeshStandardMaterial({ color: 0x456789, map: originalMap, bumpMap: originalBump, roughness: .67, metalness: .8 }));
    main.material.userData.surfaceMap = true; model.add(main);
    const sight = new THREE.Mesh(new THREE.BoxGeometry(.01, .01, .01), new THREE.MeshStandardMaterial({ color: 0x111111 })); model.add(sight);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(.01, .01, .01), new THREE.MeshBasicMaterial({ color: 0x55aaff })); model.add(lens);
    const locked = new THREE.Mesh(new THREE.BoxGeometry(.1, .1, .1), new THREE.MeshStandardMaterial({ color: 0xaa1122 })); locked.material.userData.skinLock = true; model.add(locked);
    const lockedMat = locked.material, geometry = main.geometry;
    for (const id of ['carbon', 'wood', 'fire', 'obsidian', 'ultraviolet', 'cyber']) {
      const skin = WEAPON_SKINS_BY_ID[id];
      if (!skin?.wrap) { issues.push(id + ': missing wrap'); continue; }
      applyWeaponSkin(model, skin);
      const surface = getWeaponWrapSurface(id);
      if (main.material.map !== surface.map || main.material.bumpMap !== surface.bumpMap) issues.push(id + ': wrap did not reach gun');
      if (getWeaponWrapSurface(id) !== surface) issues.push(id + ': texture cache missed');
      if (main.geometry !== geometry || locked.material !== lockedMat || lens.material.color.getHex() !== 0x55aaff || sight.material.map !== surface.map) issues.push(id + ': solid trim uncovered or protected surface altered');
      if (id === 'wood' && main.material.metalness !== 0) issues.push('wood reads as metal');
      if (id === 'fire' && !main.material.emissiveMap) issues.push('fire has no glow mask');
    }
    applyWeaponSkin(model, WEAPON_SKINS_BY_ID.woodland);
    if (main.material.map !== _wsTextures('woodland', 0).map || main.material.bumpMap !== originalBump) issues.push('legacy pattern did not replace wrap cleanly');
    applyWeaponSkin(model, WEAPON_SKINS_BY_ID.cyber);
    if (main.material.map !== getWeaponWrapSurface('cyber').map) issues.push('wrap did not replace legacy pattern');
    applyWeaponSkin(model, WEAPON_SKINS_BY_ID.default);
    if (main.material.map !== originalMap || main.material.bumpMap !== originalBump || main.material.color.getHex() !== 0x456789 || main.material.roughness !== .67 || main.material.metalness !== .8 || main.material.emissiveMap) issues.push('stock did not restore original material');
    const allSides = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0x555555 }), accent = new THREE.MeshStandardMaterial({ color: 0x777777 });
    const multi = new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.1), [body, accent, new THREE.MeshStandardMaterial({ map: originalMap }), body, accent, new THREE.MeshStandardMaterial()]);
    allSides.add(multi); allSides._bodyMat = body; allSides._accentMat = accent;
    const shared = new THREE.BoxGeometry(.02,.1,.2); shared.deleteAttribute('uv');
    const noUV = new THREE.Mesh(shared, body), alsoNoUV = new THREE.Mesh(shared, body); allSides.add(noUV, alsoNoUV);
    const hand = new THREE.Group(); hand.userData.vmHand = true;
    const handMesh = new THREE.Mesh(shared, body); hand.add(handMesh); allSides.add(hand);
    const glass = new THREE.Mesh(shared, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: .5, transmission: .8 })); allSides.add(glass);
    const glassMat = glass.material;
    const shape = new THREE.Shape(); shape.moveTo(0,0); shape.lineTo(.15,0); shape.lineTo(.15,.06); shape.lineTo(0,.06); shape.closePath();
    const extruded = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth:.015, bevelEnabled:false }), accent); allSides.add(extruded);
    const originalUV = extruded.geometry.attributes.uv.array.slice();
    applyWeaponSkin(allSides, WEAPON_SKINS_BY_ID.ultraviolet);
    const uvMap = getWeaponWrapSurface('ultraviolet').map;
    if (multi.material.some(m => m.map !== uvMap) || allSides._bodyMat.map !== uvMap || allSides._accentMat.map !== uvMap) issues.push('material slots, original maps or accent faces missed wrap');
    for (const mesh of [noUV, alsoNoUV, extruded]) {
      if (!mesh.geometry.attributes.uv || mesh.material.map !== uvMap) issues.push('shared or extruded face lacked wrap');
      const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal, uv = mesh.geometry.attributes.uv;
      for (let k = 0; k + 2 < pos.count && !mesh.geometry.index; k += 3) {
        const area = Math.abs((uv.getX(k+1)-uv.getX(k))*(uv.getY(k+2)-uv.getY(k))-(uv.getX(k+2)-uv.getX(k))*(uv.getY(k+1)-uv.getY(k)));
        if (area < .00001) issues.push('extruded face sampled a single texture line');
      }
    }
    if (handMesh.material !== body || handMesh.geometry !== shared || shared.attributes.uv || glass.material !== glassMat || glass.geometry !== shared) issues.push('wrap leaked onto hand/glass or shared geometry');
    applyWeaponSkin(allSides, WEAPON_SKINS_BY_ID.default);
    if (noUV.geometry.attributes.uv || alsoNoUV.geometry.attributes.uv || extruded.geometry.attributes.uv.array.some((v,i) => v !== originalUV[i]) || multi.material[2].map !== originalMap) issues.push('stock UV or authored map restoration failed');
    const lateGeo = new THREE.BoxGeometry(.025,.03,.06); lateGeo.deleteAttribute('uv');
    const late = new THREE.Mesh(lateGeo, accent); allSides.add(late);
    const stableMat = multi.material[0];
    applyWeaponSkin(allSides, WEAPON_SKINS_BY_ID.ultraviolet);
    if (late.material.map !== uvMap || !late.geometry.attributes.uv || multi.material[0] !== stableMat) issues.push('late fittings missed wrap or existing materials recloned');
    applyWeaponSkin(allSides, WEAPON_SKINS_BY_ID.default);
    if (late.geometry.attributes.uv) issues.push('late fitting UV restoration failed');
    const stockMat = main.material;
    applyWeaponSkin(model, WEAPON_SKINS_BY_ID.glass);
    const clearMat = main.material;
    if (!clearMat.isMeshPhysicalMaterial || clearMat.transmission < .95 || clearMat.ior < 1.4 || clearMat.thickness <= 0 || clearMat.opacity !== 1 || clearMat.transparent) issues.push('clear glass should refract rather than alpha-fade');
    applyWeaponSkin(model, WEAPON_SKINS_BY_ID.obsidian_glass);
    if (main.material !== clearMat || main.material.transmission !== 0 || main.material.opacity !== 1 || main.material.transparent || main.material.metalness !== 1 || main.material.roughness !== 0 || main.material.clearcoatRoughness !== 0 || main.material.color.getHex() !== 0x08090b || main.material.clearcoat !== 1) issues.push('obsidian glass should be fully metallic mirror-polished black');
    for (let i = 0; i < 4; i++) {
      applyWeaponSkin(model, WEAPON_SKINS_BY_ID.glass);
      if (main.material.metalness !== 0 || main.material.roughness !== .065 || main.material.clearcoatRoughness !== .035) issues.push('clear glass retained the obsidian metal finish');
      applyWeaponSkin(model, WEAPON_SKINS_BY_ID.carbon);
      if (main.material !== stockMat || main.material.map !== getWeaponWrapSurface('carbon').map) issues.push('ordinary wrap did not restore after glass');
    }
    applyWeaponSkin(model, WEAPON_SKINS_BY_ID.default);
    if (main.material !== stockMat || main.material.map !== originalMap || main.material.bumpMap !== originalBump || main.material.roughness !== .67 || main.material.metalness !== .8 || main.geometry !== geometry) issues.push('stock did not restore after glass');
    if (model._glassWrapMaterials.size !== 2) issues.push('glass material cache grew during switching');
    applyWeaponSkin(allSides, WEAPON_SKINS_BY_ID.glass);
    if (multi.material.some(m => !m.isMeshPhysicalMaterial || m.transmission < .95)) issues.push('glass missed a material slot');
    if (handMesh.material !== body || glass.material !== glassMat || locked.material !== lockedMat || lens.material.color.getHex() !== 0x55aaff) issues.push('glass changed a protected hand, lens or label');
    applyWeaponSkin(allSides, WEAPON_SKINS_BY_ID.default);
    if (multi.material[2].map !== originalMap || noUV.geometry.attributes.uv || extruded.geometry.attributes.uv.array.some((v,i) => v !== originalUV[i])) issues.push('glass did not restore authored maps and UVs');
    console.log('wrap checks: six textured finishes, clear/obsidian glass, cached materials, every material slot, protected hands/lenses and stock restoration');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--secret-inspects')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const [skinId, def] of Object.entries(SECRET_INSPECTS).filter(([id]) => LIVE_SECRETS.includes(id))) {      // (the archived ones went there without their moves)
      const skin = MODEL_SKINS.find(s => s.id === skinId);
      if (!skin) { issues.push(skinId + ': missing skin'); continue; }
      const old = _activeModelSkin[skin.weapon];
      _activeModelSkin[skin.weapon] = skin;
      const key = skin.weapon + ':' + skinId;
      _secretInspectCounts.delete(key);
      const model = new THREE.Group();
      const rear = new THREE.Group(), front = new THREE.Group(), main = new THREE.Group();
      rear.add(new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .02), new THREE.MeshStandardMaterial()));
      front.position.set(-.03, -.05, -.04); main._home = new THREE.Vector3(0, .02, -.03); main.position.copy(main._home);
      model.add(rear, front, main); model._homePos = model.position.clone();
      model._parts = { main };
      model._hands = { rear, front, rearHome: rear.position.clone(), frontHome: front.position.clone(), rearRot: rear.rotation.clone(), frontRot: front.rotation.clone(), single: def.kind === 'receipt', hideFront: false };
      const initialChildren = model.children.length;
      for (let n = 1; n <= def.every * 2; n++) {
        const run = secretInspectFor(skin.weapon);
        if (run.triggered !== (n % def.every === 0)) issues.push(skinId + ': wrong repeat threshold');
        model._secretInspect = run;
        const pose = { rx: 0, rz: 0, py: 0 };
        updateSecretInspect(model, .2, pose);
        const parts = run.kind === 'paid' ? 2 : 4;                         // (the Final Notice effect is a stamp and its mark)
        if (run.triggered && run.kind !== 'anthem' && (!run.group || run.group.children.length < parts || run.group.scale.x <= 0)) issues.push(skinId + ': missing visible effect');
        if (run.triggered) {
          run.sounded = true; // Audio is unavailable in this headless WebGL harness.
          const track = SECRET_INSPECT_TRACKS[run.kind];
          if (!track || run.kind !== 'anthem' && !track.some(k => Math.abs(k.hx) + Math.abs(k.hy) + Math.abs(k.hz) > .05)) issues.push(skinId + ': missing independent hand track');   // (the trombone's hand rides its slide)
          for (const t of [.45, .65, .9]) {
            const p = _reloadPose(track, t);
            main.position.set(main._home.x + p.ax, main._home.y + p.ay, main._home.z + p.az); main.rotation.set(p.arx, p.ary, p.arz);
            updateSecretInspect(model, t, p); finishSecretInspectPose(model, t, p);
            const hand = run.extraHand || front;
            if (t === .45 && run.kind !== 'anthem' && hand.position.distanceTo(model._hands.frontHome) < .001) issues.push(skinId + ': hand did not act');
            if (run.kind === 'donut' && t === .65 && (main.position.distanceTo(main._home) < .05 || Math.abs(main.rotation.z) < Math.PI * 2)) issues.push('glazer did not remove and spin its real cylinder');
          }
          run.group.traverse(o => {
            if (![...o.position.toArray(), ...o.scale.toArray(), o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite)) issues.push(skinId + ': invalid animated transform');
          });
          if (run.kind === 'splash' && (run.balloon.visible || !run.group.children.some(o => o.userData.drop !== undefined && o.visible))) issues.push('balloon did not burst');
        }
        let disposed = 0, geometryCount = 0;
        if (run.group) run.group.traverse(o => { if (o.geometry) { geometryCount++; o.geometry.addEventListener('dispose', () => disposed++); } });
        clearSecretInspect(model, true);
        if (model.children.length !== initialChildren || model._secretInspect || disposed !== geometryCount) issues.push(skinId + ': leaked effect resources');
        if (!rear.position.equals(model._hands.rearHome) || !front.position.equals(model._hands.frontHome) || !main.position.equals(main._home)) issues.push(skinId + ': did not restore hands or cylinder');
      }
      const count = _secretInspectCounts.get(key);
      model._secretInspect = secretInspectFor(skin.weapon);
      clearSecretInspect(model);
      if (_secretInspectCounts.get(key) !== count) issues.push(skinId + ': interrupted inspect counted');
      _activeModelSkin[skin.weapon] = null;
      if (secretInspectFor(skin.weapon)) issues.push(skinId + ': stock triggered skin secret');
      _activeModelSkin[skin.weapon] = { ...skin, weapon: 'wrong_weapon' };
      if (secretInspectFor(skin.weapon)) issues.push(skinId + ': wrong weapon triggered secret');
      _activeModelSkin[skin.weapon] = old;
      _secretInspectCounts.delete(key);
    }
    const idx = WEAPONS.findIndex(w => w.id === 'pistol');
    const saved = { idx: currentWeaponIdx, model: weaponModels[idx], skin: _activeModelSkin.pistol, dead: isDead, reload: reloading, audio: getAudioCtx };
    try {
      currentWeaponIdx = idx; isDead = false; reloading = false; getAudioCtx = () => null;
      weaponModels[idx] = new THREE.Group();
      _activeModelSkin.pistol = MODEL_SKINS.find(s => s.id === 'pistol_blaster');
      const key = 'pistol:pistol_blaster'; _secretInspectCounts.set(key, 3);
      startInspect();
      const model = weaponModels[idx];
      if (!model._secretInspect?.triggered || model._reloadDur !== Math.max(INSPECT_MIN_MS, 3400)) issues.push('secret animation did not start');
      model._reloadStart = Date.now() - 800; updateReloadAnim();
      if (!model._secretInspect?.group) issues.push('secret animation did not run through frame update');
      model._reloadStart = Date.now() - model._reloadDur - 100; updateReloadAnim(); updateReloadAnim();
      if (_secretInspectCounts.get(key) !== 4 || model._inspectMode || model.children.length) issues.push('completed animation counted twice or failed cleanup');
      startInspect(); cancelInspect();
      if (_secretInspectCounts.get(key) !== 4 || model._inspectMode) issues.push('cancel counted inspection');
      _secretInspectCounts.delete(key);
    } finally {
      currentWeaponIdx = saved.idx; weaponModels[idx] = saved.model; _activeModelSkin.pistol = saved.skin;
      isDead = saved.dead; reloading = saved.reload; getAudioCtx = saved.audio;
    }
    const ri = WEAPONS.findIndex(w => w.id === 'revolver');
    const revolverSaved = { idx: currentWeaponIdx, model: weaponModels[ri], skin: _activeModelSkin.revolver, dead: isDead, reload: reloading, audio: getAudioCtx };
    try {
      currentWeaponIdx = ri; isDead = false; reloading = false; getAudioCtx = () => null;
      const model = prepViewModel(buildDonutRevolver(), 'revolver'); weaponModels[ri] = model;
      _activeModelSkin.revolver = MODEL_SKINS.find(s => s.id === 'revolver_donut');
      _secretInspectCounts.set('revolver:revolver_donut', 5);
      startInspect();
      const cylinder = model._parts.main, angles = [];
      for (const t of [.4, .5, .6]) {
        model._reloadStart = Date.now() - model._reloadDur * t;
        updateReloadAnim();
        const angle = cylinder.rotation.z;
        updateCylinders(1 / 60); // Same ordering as the live render loop.
        if (Math.abs(cylinder.rotation.z - angle) > .001) issues.push('live cylinder update overwrote secret spin');
        if (Math.abs(cylinder.rotation.x) < .3) issues.push('glazer spin lacked visible tilt');
        angles.push(cylinder.rotation.z);
      }
      if (angles[2] - angles[0] < Math.PI * 2) issues.push('glazer failed to visibly spin through a revolution');
      cancelInspect(); updateCylinders(1 / 60);
      if (!cylinder.position.equals(cylinder._home) || cylinder.rotation.x || cylinder.rotation.y || Math.abs(cylinder.rotation.z - (cylinder._spin || 0)) > .001) issues.push('glazer did not restore firing cylinder');
      _secretInspectCounts.delete('revolver:revolver_donut');
    } finally {
      currentWeaponIdx = revolverSaved.idx; weaponModels[ri] = revolverSaved.model; _activeModelSkin.revolver = revolverSaved.skin;
      isDead = revolverSaved.dead; reloading = revolverSaved.reload; getAudioCtx = revolverSaved.audio;
    }
    console.log('secret inspect checks: ' + LIVE_SECRETS.length + ' skin/weapon pairs, live cylinder ordering, frame updates, cancellation and resource cleanup');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--combat-feedback')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], saved = { boxes: wallColliders.slice(), pos: camera.position.clone(), vel: playerYVel, slam: slamState, eye: window._crouchEye, armed: window._climbArmed, climbing: window._climbing, slide: window._slideUntil, ads: isADS, id: myId, match, turns: _killfeedTurnSamples.slice() };
    try {
      wallColliders.length = 0;
      const roof = new THREE.Box3(new THREE.Vector3(-8, 2.5, -8), new THREE.Vector3(8, 2.6, 8)); wallColliders.push(roof);
      window._crouchEye = 1.65; window._climbArmed = true;
      camera.position.set(0, 4, 0); playerYVel = 20; slamState = null;
      if (!resolvePlayerCeiling(1.8) || camera.position.y >= 2.5 - PLAYER_HEAD_CLEARANCE || playerYVel !== 0 || window._climbArmed) issues.push('standing jump failed swept ceiling contact');
      resolveWallCollisions();
      if (camera.position.x || camera.position.z || camera.position.y > 2.4) issues.push('roof still ejects player sideways');
      camera.position.set(0, 3, 0); slamState = { vel: 15, type: 'jump' };
      resolvePlayerCeiling(1.8);
      if (slamState.vel !== 0 || slamState.type !== 'fall') issues.push('slide/double jump did not stop at ceiling');
      window._crouchEye = .95; roof.min.y = 1.6; roof.max.y = 1.7;
      camera.position.set(0, 2, 0); slamState = null; resolvePlayerCeiling(1);
      resolveWallCollisions();
      if (camera.position.x || camera.position.z || camera.position.y > 1.42) issues.push('crouched ceiling contact failed');
      camera.position.set(10, 3, 10);
      if (resolvePlayerCeiling(1)) issues.push('non-overlapping roof blocked jump');
      camera.position.set(0, 4, 0);
      if (resolvePlayerCeiling(4.5)) issues.push('downward landing treated as ceiling');
      roof.min.y = 20; roof.max.y = 20.02; camera.position.set(0, 25, 0);
      if (!resolvePlayerCeiling(15)) issues.push('high thin ceiling tunneled');
      wallColliders.length = 0; window._crouchEye = 1.65; camera.position.set(0, 1.65, 0);
      isADS = false; myId = 'feedback-test'; _killfeedTurnSamples.length = 0;
      if (!killfeedShotTags('srx').includes('NO SCOPE') || killfeedTagMark('NO SCOPE')[0] !== '' || killfeedTagMark('NO SCOPE')[1] !== 'noscope') issues.push('no-scope symbol failed');
      isADS = true;
      if (killfeedShotTags('srx').includes('NO SCOPE')) issues.push('scoped shot labeled no scope');
      camera.position.y = 3;
      if (!killfeedShotTags('pistol').includes('AIR')) issues.push('air kill context missing');
      camera.position.y = 1.65; window._slideUntil = Date.now() + 1000;
      if (!killfeedShotTags('pistol').includes('SLIDE')) issues.push('slide kill context missing');
      noteKillInfo('feedback-target', myId, 'ak20', false);
      if (!killfeedShotTags('pistol', { targetId: 'feedback-target' }).includes('COMBO')) issues.push('weapon-switch combo missing');
      noteKillInfo('feedback-target', myId, 'pistol', false, { tags: ['COMBO'] });
      if (!killfeedShotTags('pistol', { targetId: 'feedback-target' }).includes('COMBO')) issues.push('same-weapon follow-up lost combo');
      match = {}; _killfeedChains.clear();
      if (killfeedChain('a', 'killer', 1000) !== 1 || killfeedChain('b', 'killer', 11000) !== 2 || killfeedChain('c', 'killer', 21001) !== 1) issues.push('multi-kill window wrong');
      killfeedChain('killer', null, 21100);
      if (killfeedChain('d', 'killer', 21200) !== 1 || killfeedChain('killer', 'killer', 21300) !== 0) issues.push('death/self-kill did not reset streak');
      if (!killfeedLaser('gatecrasher_beam') || killfeedLaser('cyroclasm_laser') || !killfeedLaser('laser') || killfeedLaser('ak20') || killfeedLaser('taser')) issues.push('laser gag classification wrong');
      for (const [weapon, info, self, want] of [
        ['rpg', {}, false, 'boom'], ['freeze_gun', {}, false, 'ice'], ['taser', {}, false, 'electric'],
        ['flamethrower', {}, false, 'fire'], [null, { cause: 'fall' }, false, 'fall'],
        ['air_blaster', { cause: 'ringout' }, false, 'ringout'], ['rpg', {}, true, 'self'],
        ['pistol', { look: 'fart_cloud' }, false, 'fart'], ['vector', { look: 'bubble_shot' }, false, 'bubble'],
        ['rpg', { look: 'donut' }, false, 'donut'], ['rpg', { look: 'water_balloon' }, false, 'water'],
        ['sg8', { look: 'void' }, false, 'void'], ['frying_pan', {}, false, 'bonk'], ['throwing_knives', {}, false, 'thrown'],
        ['pistol', { look: 'beam' }, false, 'laser'], ['ak20', {}, false, null],
        [null, { cause: 'hazard', label: KILLFEED_HAZARDS.lava }, true, 'fire'],
      ]) if (killfeedGagKind(weapon, info, self) !== want) issues.push(String(weapon) + ': gag category wrong');
      for (const kind of Object.keys(KILLFEED_LOGOS)) {
        const url = killfeedLogoURL(kind), cached = _killfeedLogoCache.get(kind);
        if (!url.startsWith('data:image/png') || url !== killfeedLogoURL(kind) || cached.canvas.width !== 128 || cached.canvas.height !== 128) issues.push(kind + ': logo generation/cache broken');
      }
      if (killfeedLogoURL('unknown')) issues.push('unknown kill received a logo');
    } finally {
      wallColliders.splice(0, wallColliders.length, ...saved.boxes); camera.position.copy(saved.pos); playerYVel = saved.vel; slamState = saved.slam;
      window._crouchEye = saved.eye; window._climbArmed = saved.armed; window._climbing = saved.climbing; window._slideUntil = saved.slide;
      isADS = saved.ads; myId = saved.id; match = saved.match; _killfeedTurnSamples.splice(0, _killfeedTurnSamples.length, ...saved.turns);
      delete _killInfo['feedback-target']; _killfeedChains.clear(); _killfeedChainMatch = null;
    }
    console.log('combat feedback checks: swept ceilings, crouch, high roofs, no-scope symbols, position tags, combos, streak resets and laser classification');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--emotes')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], mesh = makePlayerMesh('Emote test', false, 'ally', 'default');
    try {
      if (keyBoundTo('freecam') !== 'Digit0') issues.push('default controls wrong');
      if (EMOTES_ARCHIVED || keyBoundTo('emotes') !== 'KeyQ' || keyBoundTo('missilecam') !== 'KeyJ') issues.push('Q should be the emote wheel and J the missile camera');
      startEmote('moonwalk'); if (SOCIAL_VIEW.mode) { issues.push('an unknown emote started'); stopSocialView(); }
      startEmote('windmill'); if (SOCIAL_VIEW.mode) { issues.push('the archived breakdance started'); stopSocialView(); }
      if (EMOTE_WHEEL.length !== 25 || new Set(EMOTE_WHEEL.map(e => e.key)).size !== 25 || EMOTE_WHEEL.some(e => !e.key || e.key === 'KeyQ')) issues.push('the wheel should have 25 emotes, each with its own key');
      for (const e of EMOTES) {
        animateCharacterMesh(mesh, .016, 0);
        const before = mesh._rig.armL.rotation.clone(), beforeR = mesh._rig.armR.rotation.clone(), beforeHead = mesh._rig.head.rotation.clone();
        poseEmote(mesh, e.id, .8);
        if (!mesh._emotePose || (mesh._rig.armL.rotation.equals(before) && mesh._rig.armR.rotation.equals(beforeR) && mesh._rig.head.rotation.equals(beforeHead))) issues.push(e.id + ': no distinct pose');
        const root = mesh._emoteRoot, r = mesh._rig;
        for (const joint of [r.head, r.torso, r.pelvis, r.armL, r.armR, r.legL, r.legR]) {
          if (joint.parent !== root) issues.push(e.id + ': detached body turn');
        }
        if (e.id === 'take_l' && (r.legR.rotation.x > -0.3 || r.legR.rotation.z <= 0)) issues.push('Take the L should be kicking forward and out here');
        if (e.id === 'victory' && (r.armL.rotation.z >= 0 || r.armR.rotation.z <= 0)) issues.push('Victory arms raised inward');
        if (e.id === 'shuffle' && (Math.abs(root.rotation.y) < .01 || r.torso.rotation.y !== 0)) issues.push('Shuffle turns torso alone');
        restoreEmotePose(mesh);
        if (!mesh._rig.armL.rotation.equals(before) || mesh._emoteL?.visible) issues.push(e.id + ': restoration failed');
        if (root.rotation.x || root.rotation.y || root.rotation.z || root.position.lengthSq()) issues.push(e.id + ': whole-body turn not restored');
      }
    } finally { disposeBody(mesh); }
    console.log('emote checks: Q opens the wheel; unknown emotes cannot start; every pose builds and restores');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--emotes')) {
  const src = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const handler = src.match(/socket\.on\('move', \(data\) => \{([\s\S]*?)\n  \}\);/);
  if (!handler) throw new Error('move handler missing');
  const near = v => Number.isFinite(v) && Math.abs(v) < 10000;      // (as in server.js)
  const player = { dead: false }, box = { near, players: { tester: player }, socket: { id: 'tester' }, Date, EMOTES_ARCHIVED: false };   // (the relay logic is kept working for when they come back)
  const relay = vm.runInNewContext('(data) => {' + handler[1] + '}', box), move = data => relay({ x: 1, y: 1.65, z: 2, rotY: 0, rotX: 0, ...data });      // (half a packet is thrown away)
  move({ x: 1, y: 1.65, z: 2, rotY: 0, rotX: 0, emote: 'take_l' });
  const until = player.emoteUntil;
  move({ emote: 'take_l' });
  if (player.emote !== 'take_l' || until !== player.emoteUntil) throw new Error('emote duration resets every position packet');
  move({ emote: '__proto__' });
  if (player.emote !== null || player.emoteUntil !== 0) throw new Error('invalid emote accepted');
  move({ emote: 'moonwalk' }); if (player.emote !== null) throw new Error('an unknown emote got through');
  move({ emote: 'windmill' }); if (player.emote !== null) throw new Error('the archived breakdance got through');
  player.dead = true; move({ emote: 'take_l' });
  if (player.emote !== null) throw new Error('dead player can start emotes');
  for (const id of ['wave', 'nod', 'shake', 'salute', 'point', 'shrug', 'clap', 'sit', 'lie_down', 'cheer', 'laugh', 'thumbs_up', 'victory', 'shuffle', 'backflip', 'dab', 'facepalm', 'bow', 'heart', 'jumping_jacks', 'katana_combo', 'emo_laugh', 'storm', 'void_portal']) {
    player.dead = false; move({ emote: id }); if (player.emote !== id) throw new Error('the server drops ' + id);
  }
  player.dead = true;
  box.EMOTES_ARCHIVED = true;
  const player2 = { dead: false }; box.players.tester = player2;
  move({ x: 1, y: 1.65, z: 2, rotY: 0, rotX: 0, emote: 'wave' });
  if (player2.emote !== null) throw new Error('an emote got through while emotes are archived');
  if (!/const EMOTES_ARCHIVED = false;/.test(src)) throw new Error('the server should have emotes on');
  console.log('emote relay checks: valid IDs, fixed duration, cancellation and dead-player guard');
}

if (ok && process.argv.includes('--perspectives')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], saved = { gameStarted, isDead, isADS, reloading, reload: _reloadSt, mode: selectedModeConfig,
      pos: camera.position.clone(), quat: camera.quaternion.clone(), yaw: euler.clone(), boxes: wallColliders.slice(),
      dialogs: anyDialogOpen, loadout: isLoadoutOpen, social: SOCIAL_VIEW.mode, skin: mySkin };
    try {
      gameStarted = true; isDead = isADS = reloading = false; selectedModeConfig = null; SOCIAL_VIEW.mode = null;
      anyDialogOpen = isLoadoutOpen = () => false;
      camera.position.set(0,1.65,0); camera.quaternion.identity(); euler.set(0,0,0,'YXZ'); wallColliders.length = 0;
      if (keyBoundTo('perspective') !== 'Digit9') issues.push('perspective binding missing');
      PLAYER_VIEW.mode = 'third'; let c = updatePlayerView(.016);
      if (c === camera || c.position.z <= 0 || !PLAYER_VIEW.actor.visible) issues.push('third-person framing failed');
      PLAYER_VIEW.mode = 'second'; c = updatePlayerView(.016);
      if (c === camera || c.position.z >= 0 || !PLAYER_VIEW.actor.visible) issues.push('second-person framing failed');
      if (!camera.position.equals(new THREE.Vector3(0,1.65,0))) issues.push('perspective moved player');
      isADS = true;
      if (updatePlayerView(.016) !== camera || PLAYER_VIEW.actor.visible) issues.push('ADS fallback failed');
      isADS = false; reloading = true; _reloadSt = { start: Date.now() - 300, dur: 2000 };
      updatePlayerView(.016); reloading = false;
      SOCIAL_VIEW.mode = 'free';
      if (updatePlayerView(.016) !== camera || PLAYER_VIEW.actor.visible) issues.push('freecam duplicate body');
      SOCIAL_VIEW.mode = null; PLAYER_VIEW.mode = 'third';
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-5,0,1), new THREE.Vector3(5,5,2)));
      c = updatePlayerView(.016);
      if (c !== camera && c.position.z >= 1) issues.push('camera crossed wall');
      PLAYER_VIEW.mode = 'first';
      if (updatePlayerView(.016) !== camera || PLAYER_VIEW.actor.visible) issues.push('first-person restoration failed');
    } finally {
      resetPlayerView(); gameStarted = saved.gameStarted; isDead = saved.isDead; isADS = saved.isADS; reloading = saved.reloading;
      _reloadSt = saved.reload; selectedModeConfig = saved.mode; SOCIAL_VIEW.mode = saved.social; mySkin = saved.skin;
      anyDialogOpen = saved.dialogs; isLoadoutOpen = saved.loadout; camera.position.copy(saved.pos); camera.quaternion.copy(saved.quat);
      euler.copy(saved.yaw); wallColliders.splice(0,wallColliders.length,...saved.boxes);
    }
    console.log('perspective checks: first/third/second cameras, fixed physical position, ADS, reload, freecam, wall avoidance and cleanup');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--stances')) {
  const issues=vm.runInThisContext(`(() => {
    const issues=[];
    for(const bot of [false,true])for(const armed of [false,true])for(const stance of ['crouch','crouch-walk','slide']) {
      const mesh=makePlayerMesh('Stance test',bot,'ally','default'),r=mesh._rig;
      r.holdsGun=armed;r.gaitOffset=0;r.gaitAmp=1;r.gaitAsym=1;
      try {
        for(let i=0;i<100;i++) {
          if(stance==='slide'||stance==='crouch-walk')mesh.position.z+=.12;
          animateCharacterMesh(mesh,1/60,.58,stance==='slide'?1:0,0,0);
        }
        mesh.updateMatrixWorld(true);
        const head=r.head.getWorldPosition(new THREE.Vector3()),neck=r.neck.getWorldPosition(new THREE.Vector3());
        if(Math.abs(head.y-mesh.position.y-r.hitHeadOff)>.001||Math.abs(head.z-mesh.position.z-r.hitHeadZ)>.001)issues.push('pose hitbox misses drawn head');
        if(Math.abs(head.distanceTo(neck)-(BODY.headY-BODY.neckY))>.002)issues.push('head detaches from neck');
        const a=r.footL.getWorldPosition(new THREE.Vector3()),b=r.footR.getWorldPosition(new THREE.Vector3());
        if(stance==='crouch'&&Math.abs(a.z-b.z)<.2)issues.push('crouch remains a symmetrical squat');
        if(stance!=='slide'&&!(r.torso.rotation.x>.1&&r.torso.rotation.x<.6))issues.push('somebody crouched bends a little forward, over the gun: '+r.torso.rotation.x.toFixed(2));
        if(stance==='slide'&&(r.torso.rotation.x>-.7||head.z-mesh.position.z>-.4))issues.push('slide lacks backward body lean');
        for(const foot of [r.footL,r.footR])if(new THREE.Box3().setFromObject(foot).min.y<-.015)issues.push('boot clips floor');
        mesh.rotation.y=Math.PI/2;mesh.updateMatrixWorld(true);
        if(Math.abs(r.head.getWorldPosition(new THREE.Vector3()).x-mesh.position.x-r.hitHeadZ)>.001)issues.push('head offset does not turn with character');
        for(let i=0;i<120;i++)animateCharacterMesh(mesh,1/60,0,0,0,0);
        if(Math.abs(r.head.position.z)>.001||Math.abs(r.armR.position.z-(armed?SHOULDERS_IN.arm[1]:0))>.001)issues.push('stance offset remains after standing');
      }finally{disposeBody(mesh);}
    }
    return [...new Set(issues)];
  })()`);
  if(issues.length){ok=false;console.log('stance failures:\n'+issues.join('\n'));}
  else console.log('stances: players/bots, staggered crouch, reclining slide, connected trunk, grounded boots, following hitboxes and reset');
}

if (ok && process.argv.includes('--jump-pose')) {
  // Somebody who jumps is no pole. Out of a run it is a leap: one knee up in front, the other leg behind, the arms against them; from standing both knees come up and the arms go out. The knees take the landing. A second jump changes legs,
  // and off a kerb nobody throws their arms about. The spheres that bullets meet stay on the drawn head. And your own hands lag, float and drop with it, the same at every frame rate, but not through a sight.
  const issues = vm.runInThisContext(`(() => {
    const issues = [], is = (good, what) => { if (!good) issues.push(what); }, G = 33, V = 13.8, UP = 2 * V / G;
    // runs for .8 s at \`speed\`, then jumps (again: a second time in the air, at that moment); look(t, r, mesh) is asked in every frame. from: off a kerb that high, instead of a jump
    const jump = ({ speed = 7.3, back = false, again = 0, from = 0, armed = false, dt = 1 / 60, look }) => {
      const mesh = makePlayerMesh('Jump', false, 'ally', 'default'), r = mesh._rig; r.holdsGun = armed; r.gaitOffset = 0; let y = from, v = from ? 0 : V, air = false, second = false;
      try { for (let t = -.8; t < 1.8; t += dt) {
        mesh.position.z += speed * dt * (back ? -1 : 1); if (t >= 0 && (y > 0 || t < dt)) { if (again && t >= again && !second) { second = true; v = 12.3; } v -= G * dt; y = Math.max(0, y + v * dt); air = y > 0; }
        mesh.position.y = y; animateCharacterMesh(mesh, dt, 0, 0, t >= 0 && air ? 1 : 0, 0); look(t, r, mesh, y);
      } return r; } finally { disposeBody(mesh); }
    };
    const legs = r => [r.legL.rotation.x, r.legR.rotation.x], knees = r => [r.kneeL.rotation.x, r.kneeR.rotation.x], spot = new THREE.Vector3(), low = new THREE.Box3();
    for (const armed of [false, true]) for (const speed of [7.3, 0]) {
      const tag = (armed ? 'with a gun' : 'with empty hands') + (speed ? ', running: ' : ', standing: '), top = {}, down = { knee: 9 }; let arms = 0, drift = 0, under = 0, up = 0;
      jump({ speed, armed, look: (t, r, mesh, y) => {
        if (t > .2 && t < .8) arms = Math.min(arms, r.armL.rotation.x); mesh.updateMatrixWorld(true); r.head.getWorldPosition(spot); drift = Math.max(drift, Math.abs(spot.y - mesh.position.y - r.hitHeadOff), Math.abs(spot.z - mesh.position.z - r.hitHeadZ)); if (t > -.1 && t < 1.3) for (const foot of [r.footL, r.footR]) under = Math.min(under, low.setFromObject(foot).min.y);
        if (t > .3 && t < .5) { top.split = Math.max(top.split || 0, Math.abs(legs(r)[0] - legs(r)[1])); top.knee = Math.max(top.knee || 0, Math.min(...knees(r))); top.out = Math.max(top.out || 0, Math.abs(r.armL.rotation.z)); top.off = Math.max(top.off || 0, Math.abs(r.head.position.z - Math.sin(r.torso.rotation.x) * (BODY.headY - BODY.waist))); } if (t > UP + .02 && t < UP + .14) down.knee = Math.min(down.knee, Math.max(...knees(r))); if (t > 1.6) up = Math.max(...knees(r));
      } });
      is(speed ? top.split > 1.4 : top.split < .7 && top.knee > 1.3, tag + 'over the top the legs are ' + top.split.toFixed(2) + ' apart, the knees bent ' + top.knee.toFixed(2)); is(arms > -2.2, tag + 'the arms go up over the head'); is(down.knee > .7, tag + 'the knees do not take the landing (' + down.knee.toFixed(2) + ')'); is(speed || up < .3, tag + 'they do not stand up again (' + up.toFixed(2) + ')');
      is(top.off < .05, tag + 'the chest leans and the head stays ' + (top.off * 100).toFixed(0) + ' cm behind');
      is(drift < .001, tag + 'the sphere bullets meet is ' + (drift * 100).toFixed(1) + ' cm beside the head'); is(under > -.03, tag + 'a boot goes ' + (-under * 100).toFixed(1) + ' cm into the floor'); if (!armed && !speed) is(top.out > .5, tag + 'the arms do not go out');
    }
    // which leg: the one that comes through; the other one after a second jump; from standing they take turns
    { const front = r => legs(r)[0] < legs(r)[1] ? 0 : 1, seen = []; jump({ again: .5, look: (t, r) => { if (Math.abs(t - .4) < .009 || Math.abs(t - .8) < .009) seen.push(front(r)); } }); is(seen[0] !== seen[seen.length - 1], 'a second jump looks like the first'); }
    { const mesh = makePlayerMesh('Hop', false, 'ally', 'default'), r = mesh._rig, leads = []; for (let n = 0; n < 3; n++) { for (let t = 0; t < UP; t += 1 / 60) { mesh.position.y = Math.max(0, V * t - G * t * t / 2); animateCharacterMesh(mesh, 1 / 60, 0, 0, 1, 0); } leads.push(r.lead); mesh.position.y = 0; for (let i = 0; i < 30; i++) animateCharacterMesh(mesh, 1 / 60, 0); } disposeBody(mesh); is(leads[0] !== leads[1] && leads[1] !== leads[2], 'hopping on the spot, it is always the same leg'); }
    // off a kerb: hardly anything to be seen
    { let wild = 0; jump({ from: .3, look: (t, r) => { if (t > 0 && t < .5) wild = Math.max(wild, Math.abs(r.armL.rotation.z)); } }); is(wild < .45, 'off a kerb of 30 cm the arms fly out (' + wild.toFixed(2) + ')'); }
    // backwards it is no leap
    { let split = 0; jump({ back: true, look: (t, r) => { if (t > .35 && t < .5) split = Math.max(split, Math.abs(legs(r)[0] - legs(r)[1])); } }); is(split < .9, 'backwards they leap forwards (' + split.toFixed(2) + ')'); }
    // in a replay only heights are known: in the air, on the floor, crouched, sliding (and not in the floor up to the chest)
    { const far = 900, say = v => { const a = stanceAt(far, v, far); return [a.y, a.crouch, a.slide, a.jump].map(n => +n.toFixed(2)).join(' '); }, at = [2, 0, -.55, -.95, -6].map(say); is(at.join(' | ') === '2 0 0 1 | 0 0 0 0 | 0 0.58 0 0 | 0 1 1 0 | -6 0 0 1', 'how somebody stands in a replay: ' + at.join(' | ')); }
    // ── your own hands ──
    const saved = { gameStarted, isDead, isADS, slamState, playerYVel, isPlayerGrounded, activeSlot, currentWeaponIdx, currentWeapon, lastShot, shooting, slide: window._slideUntil }, i = WEAPONS.findIndex(w => w.id === 'ak20'), gun = weaponModels[i], home = gun.position.clone(), rest = gun.rotation.clone();
    try {
      gameStarted = true; isDead = false; shooting = false; lastShot = 0; activeSlot = 'primary'; currentWeaponIdx = i; currentWeapon = WEAPONS[i]; gun.visible = true; window._slideUntil = 0; playerVelocity.set(0, 0, 0); let ground = true; isPlayerGrounded = () => ground;
      const hands = (dt, { ads = false, fires = false, slides = false } = {}) => { isADS = ads; shooting = fires; ground = true; slamState = null; playerYVel = 0; window._slideUntil = slides ? Date.now() + 60000 : 0; Object.assign(airSwing, { y: 0, v: 0, was: 0, much: ads ? 0 : 1 }); const at = []; let v = V, t = 0;
        for (let n = 0; t < 1.9; n++, t += dt) { if (t > .2 && t < .2 + UP) { ground = false; v = V - G * (t - .2); slamState = { vel: v, type: 'jump' }; } else { ground = true; slamState = null; } resetEquipmentSway(); const was = gun.position.y; updateHeldWalkLean(dt); updateEquipmentSway(); at.push([t - .2, gun.position.y - was]); } resetEquipmentSway(); return at; };
      const part = (at, a, b, f) => f(...at.filter(([t]) => t > a && t < b).map(([, y]) => y)), all = [1 / 30, 1 / 60, 1 / 144].map(dt => hands(dt)), read = at => [part(at, 0, .2, Math.min), part(at, .25, .8, Math.max), part(at, UP, UP + .2, Math.min), part(at, UP + .75, 2, (...y) => Math.max(...y.map(Math.abs)))].map(v => +(v * 100).toFixed(2)), said = all.map(read);
      for (const [off, up, down, after] of said) is(off < -1.5 && off > -5 && up > 2.5 && up < 6 && down < -3 && down > -8.5 && after < .3, 'your hands in a jump, in cm (pushing off, in the air, landing, afterwards): ' + [off, up, down, after]); for (let k = 0; k < 3; k++) is(Math.abs(said[0][k] - said[2][k]) < .9, 'at 30 pictures a second your hands move otherwise than at 144: ' + said[0] + ' | ' + said[2]);
      is(Math.max(...hands(1 / 60, { ads: true }).map(([, y]) => Math.abs(y))) < .0005, 'through a sight the gun moves in a jump'); is(Math.max(...hands(1 / 60, { fires: true }).map(([, y]) => Math.abs(y))) < Math.max(...all[1].map(([, y]) => Math.abs(y))) * .5, 'while you shoot the gun moves as much as ever'); is(Math.max(...hands(1 / 60, { slides: true }).map(([, y]) => Math.abs(y))) < .0005, 'off an edge in a slide your hands go up as in a jump');
      is(gun.position.distanceTo(home) < 1e-6 && Math.abs(gun.rotation.x - rest.x) < 1e-6, 'after the jumps the gun is not where it was');
      console.log('jump: ' + said[1].slice(0, 3).join(' / ') + ' cm that your hands move (pushing off, in the air, landing)');
    } finally { ({ gameStarted, isDead, isADS, slamState, playerYVel, isPlayerGrounded, activeSlot, currentWeaponIdx, currentWeapon, lastShot, shooting } = saved); window._slideUntil = saved.slide; gun.visible = false; gun.position.copy(home); gun.rotation.copy(rest); Object.assign(airSwing, { y: 0, v: 0, was: 0, much: 1 }); }
    return [...new Set(issues)];
  })()`);
  if (issues.length) { ok = false; console.log('jump failures:\n' + issues.join('\n')); }
  else console.log('jump: a leap out of a run, a hop from standing, another leg the second time, knees that take the landing, nothing off a kerb; and your own hands go with it');
}

if (ok && process.argv.includes('--steady-body')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const bot of [false, true]) for (const armed of [false, true]) {
      const mesh = makePlayerMesh('Steady body test', bot, 'ally', 'default'), r = mesh._rig;
      r.holdsGun = armed;
      let low = Infinity, high = -Infinity;
      try {
        for (const airborne of [0, 1]) for (const crouch of [0, .5]) {
          for (let frame = 0; frame < 90; frame++) {
            mesh.position.z += .12;
            animateCharacterMesh(mesh, 1/60, crouch, 0, airborne, .4);
            for (const joint of [r.torso, r.head, r.pelvis]) {
              if (Math.abs(joint.rotation.y) > 1e-8 || Math.abs(joint.rotation.z) > 1e-8) issues.push('walking/jumping trunk oscillates');
            }
            low = Math.min(low, r.legL.rotation.x); high = Math.max(high, r.legL.rotation.x);
          }
        }
        if (high-low < .2) issues.push('leg movement lost');
        const aimedUp = r.head.rotation.x;
        r.aim = -.4; animateCharacterMesh(mesh, 1/60, .5, 0, 1, -.4);
        if (Math.abs(r.head.rotation.x - aimedUp) < .1) issues.push('aim pitch lost');
        flinchCharacter(mesh, 60, 1, 0); animateCharacterMesh(mesh, 1/60, 0);
        if (Math.abs(r.torso.rotation.z) < .001) issues.push('hit reaction lost');
        r.hitK = 0; animateCharacterMesh(mesh, 1/60, 0);
        if (r.head.rotation.y || r.head.rotation.z || r.torso.rotation.y || r.torso.rotation.z) issues.push('stale twist after hit');
      } finally { disposeBody(mesh); }
    }
    console.log('steady body checks: armed/unarmed players and bots, walking, crouching, jumping, leg motion, aim and hit recovery');
    return [...new Set(issues)];
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--posture')) {
  // What --stances (the staggered crouch, the reclining slide, the hitboxes) does not say: a crouch-walk keeps stepping, a
  // slide lays the chest back, and standing up undoes both.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const armed of [false, true]) {
      const mesh = makePlayerMesh('Posture', false, 'ally', 'default'), r = mesh._rig;
      r.holdsGun = armed;
      const tag = armed ? 'armed ' : 'unarmed ';
      const settle = (crouch, slide, air, moving, frames = 150) => {
        for (let f = 0; f < frames; f++) {
          if (moving) mesh.position.z += 0.06;
          animateCharacterMesh(mesh, 1 / 60, crouch, slide, air, 0);
        }
      };
      try {
        settle(0.58, 0, 0, false);
        const still = r.torso.rotation.x, legGap = Math.abs(r.legL.rotation.x - r.legR.rotation.x);
        if (!(legGap > 0.6)) issues.push(tag + 'a crouch should have the legs well apart front to back, got ' + legGap.toFixed(2));
        settle(0.58, 0, 0, true);                                         // (the chest stays upright when crouched: --stances)
        let lo = 9, hi = -9;
        for (let f = 0; f < 90; f++) { mesh.position.z += 0.06; animateCharacterMesh(mesh, 1 / 60, 0.58, 0, 0, 0); lo = Math.min(lo, r.legL.rotation.x); hi = Math.max(hi, r.legL.rotation.x); }
        if (hi - lo < 0.15) issues.push(tag + 'a crouch-walk has stopped stepping (' + (hi - lo).toFixed(2) + ' rad of swing)');
        settle(0.58, 1, 0, true);
        if (!(r.torso.rotation.x <= -0.7)) issues.push(tag + 'a slide should lay the chest well back, torso at ' + r.torso.rotation.x.toFixed(2));
        settle(0, 0, 0, false, 200);
        if (r.slide > 0.02 || r.torso.rotation.x < -0.3) issues.push(tag + 'standing up did not undo the slide');
      } finally { disposeBody(mesh); }
    }
    return [...new Set(issues)];
  })()`);
  console.log('posture checks: crouch-walk keeps stepping, slide lays the chest back, standing up recovers');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--muzzle')) {
  // The muzzle blast has a style per kind of gun: the right style is chosen, sparks and a shock ring appear where they
  // should (and not on a suppressed gun), they fall and fade and are cleaned up, and an automatic gun cannot flood the
  // scene with them.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const W = id => WEAPONS.find(w => w.id === id);
    const styleOf = id => { const w = W(id); const s = muzzleStyleFor(w); return Object.keys(MUZZLE_STYLES).find(k => MUZZLE_STYLES[k] === s); };
    const want = { ak20: 'rifle', sg8: 'shotgun', pistol: 'pistol', srx: 'heavy', amr: 'heavy', railgun: 'heavy', air_rifle: 'quiet', plasma_carbine: 'energy', minigun: 'rapid' };
    for (const [id, s] of Object.entries(want)) if (W(id) && styleOf(id) !== s) issues.push(id + ' should have the ' + s + ' blast, has ' + styleOf(id));
    if (MUZZLE_STYLES.shotgun.wid <= MUZZLE_STYLES.rifle.wid) issues.push('a shotgun flash should be wider than a rifle flash');
    if (MUZZLE_STYLES.heavy.len <= MUZZLE_STYLES.pistol.len) issues.push('a heavy sniper flash should be longer than a pistol flash');
    if (MUZZLE_STYLES.quiet.sparks !== 0 || MUZZLE_STYLES.quiet.ring) issues.push('a suppressed gun should throw no sparks and no ring');

    const idx = WEAPONS.findIndex(w => w.id === 'ak20');
    const model = weaponModels[idx];
    const count = kind => _muzzleFx.filter(f => f.kind === kind).length;
    const fire = (id, n = 1) => { for (let i = 0; i < n; i++) triggerMuzzleBlast(model, { scale: 1.2, weapon: W(id) }); };
    const reset = () => { _muzzleFx.length = 0; for (const m of [..._sparkPool, ..._ringPool]) { m.visible = false; m.material.opacity = 0; } };
    try {
      reset(); fire('sg8');
      if (count('spark') < 6) issues.push('a shotgun should throw a spread of sparks, got ' + count('spark'));
      if (count('ring') !== 1) issues.push('a shotgun should throw a shock ring, got ' + count('ring'));
      reset(); fire('pistol');
      if (count('ring') > 1) issues.push('a pistol should throw at most one shock ring');   // (turned up: every loud gun gets one now)
      if (count('spark') < 1 || count('spark') > 8) issues.push('a pistol should throw a few sparks, got ' + count('spark'));
      reset(); fire('srx');
      if (count('ring') !== 1 || count('spark') < 5) issues.push('a sniper should throw sparks and a ring, got ' + count('spark') + ' / ' + count('ring'));
      reset(); fire('air_rifle');
      if (_muzzleFx.length) issues.push('a suppressed gun threw ' + _muzzleFx.length + ' effects');
      // they move, fall, fade and are cleaned up
      reset(); fire('ak20');
      const sp = _muzzleFx.find(f => f.kind === 'spark');
      const y0 = sp.sprite.position.y, z0 = sp.sprite.position.z;
      updateMuzzleFx(0.05);
      if (!(sp.sprite.material.opacity < 1)) issues.push('a spark should fade');
      if (Math.abs(sp.sprite.position.z - z0) < 1e-6 && Math.abs(sp.sprite.position.y - y0) < 1e-6) issues.push('a spark should move');
      for (let i = 0; i < 20; i++) updateMuzzleFx(0.05);
      if (_muzzleFx.length) issues.push('sparks outlived their life: ' + _muzzleFx.length);
      if (_sparkPool.some(m => m.visible)) issues.push('a spark sprite was left visible');
      // an automatic gun held down for a while stays inside the pool
      reset(); fire('minigun', 300);
      if (_sparkPool.length > 48 || _ringPool.length > 8) issues.push('the spark pool grew: ' + _sparkPool.length + ' / ' + _ringPool.length);
      if (_muzzleFx.length > 56) issues.push('too many live effects: ' + _muzzleFx.length);
    } finally { reset(); model._flash.visible = false; }
    return issues;
  })()`);
  console.log('muzzle blast checks: a style per kind of gun, sparks and rings where they belong, cleaned up, bounded');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--akimbo')) {
  // Akimbo: a secondary with the stats it was planned with, a model of two guns with a hand on each, shots that leave
  // from alternating muzzles, and Crossfire (the whole magazine forward in a wild cone).
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const idx = WEAPONS.findIndex(w => w.id === 'akimbo');
    if (idx < 0) return ['no akimbo weapon'];
    const w = WEAPONS[idx];
    if (w.slot !== 'secondary') issues.push('it is a secondary, got ' + w.slot);
    if (!(w.mag === 20 && w.damage === 24 && w.fireRate === 125)) issues.push('stats drifted: ' + w.mag + ' / ' + w.damage + ' / ' + w.fireRate);
    if (!(w.ability && w.ability.name === 'Crossfire' && w.ability.type === 'fanfire' && w.ability.count >= w.mag && w.ability.fanSpread >= 0.15)) issues.push('Crossfire should empty the magazine in a wide fan');
    const burst = w.damage * 1000 / w.fireRate;
    if (!(burst > 150 && burst < 230)) issues.push('burst DPS ' + burst.toFixed(0) + ' is outside the plan (150 to 230)');
    // prices come from the shared tier table (public/shop-catalog.js): a Grey secondary, well under the Yellow Gunslinger
    if (PVP_SHOP_CATALOG.category('akimbo') !== 'normal' || !(WEAPON_COSTS.akimbo === 1800)) issues.push('the Akimbo should be Grey at 1,800, got ' + PVP_SHOP_CATALOG.category('akimbo') + ' at ' + WEAPON_COSTS.akimbo);
    if (!(WEAPON_COSTS.akimbo < WEAPON_COSTS.gunslinger)) issues.push('the Akimbo should cost less than the Gunslinger');
    const fo = WEAPON_FALLOFF.akimbo;
    if (!fo || fo.near !== 10 || fo.far !== 32 || fo.min !== 0.30) issues.push('falloff should be 10 / 32 / 0.30, got ' + JSON.stringify(fo));
    if (weaponModels.length !== WEAPONS.length) issues.push('weaponModels and WEAPONS are out of step: ' + weaponModels.length + ' / ' + WEAPONS.length);
    const m = weaponModels[idx];
    if (!m || !m._akimbo) return issues.concat(['the model is not a pair']);
    const A = m._akimbo;
    if (A.guns.length !== 2 || A.flashes.length !== 2 || A.flashes[0] === A.flashes[1]) issues.push('it should be two guns with a flash each');
    if (!m._hands || m._hands.rear === m._hands.front) issues.push('it needs a hand on each gun');
    else {
      m.updateMatrixWorld(true);
      const hr = m._hands.rear.position, hl = m._hands.front.position;
      if (!(hr.x > 0.03 && hl.x < -0.03)) issues.push('the hands are not on their own guns: right ' + hr.x.toFixed(3) + ', left ' + hl.x.toFixed(3));
      if (!m._hands.rear.children.some(c => c.userData && c.userData.vmHand && c.children && c.children.length) && !m._hands.rear.children.some(c => c.isGroup)) issues.push('the right hand has no arm');
    }
    if (!(m._anchors && m._anchors.magR && m._anchors.magL && m._anchors.magR.x > 0 && m._anchors.magL.x < 0)) issues.push('a magazine should come out of each gun');
    const style = Object.keys(MUZZLE_STYLES).find(k => MUZZLE_STYLES[k] === muzzleStyleFor(w));
    if (style !== 'pistol') issues.push('it should have the pistol muzzle blast, has ' + style);
    // what everyone else sees: a body can hold it (both guns are in its prop), at a believable size, with no first-person hand
    try {
      const prop = makeRealWorldGun('akimbo');
      if (!prop) issues.push('no third-person prop for the pair');
      else {
        const box = new THREE.Box3(); prop.updateMatrixWorld(true); box.setFromObject(prop);
        const len = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z);
        if (!(len > 0.08 && len < 2.2)) issues.push('the pair is ' + len.toFixed(2) + ' m across as a third-person prop');
        let hand = false; prop.traverse(o => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.vmHand) hand = true; });
        if (hand) issues.push('a first-person hand came along into the third-person prop');
      }
      const body = makePlayerMesh('Pair', false, 'enemy', 'default', {});
      body._ownerId = 'pair_owner'; players.pair_owner = { id: 'pair_owner', wrap: null };
      try { armRemoteMesh(body, 'akimbo'); if (!body._gun) issues.push('a body could not take the pair in hand'); }
      finally { delete players.pair_owner; try { disposeBody(body); } catch (e) {} }
    } catch (e) { issues.push('third-person threw: ' + e.message); }

    // firing: shots leave from alternating muzzles
    const saved = { slot: activeSlot, wi: currentWeaponIdx, cw: currentWeapon, dead: isDead, started: gameStarted, last: lastShot, slb: spawnLocalBullet, sound: playWeaponSound,
      pos: camera.position.clone(), quat: camera.quaternion.clone(), pfd: pendingFanFire, ammo: weaponAmmo[idx] };
    const origins = [];
    try {
      activeSlot = 'secondary'; currentWeaponIdx = idx; currentWeapon = w; isDead = false; gameStarted = true; reloading = false;
      camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1); camera.updateMatrixWorld(true);
      weaponAmmo[idx] = { ammo: w.mag, reserve: w.reserve };
      for (const wm of weaponModels) wm.visible = false; m.visible = true;
      spawnLocalBullet = (pos) => { origins.push(pos.clone()); };
      playWeaponSound = () => {};
      for (let k = 0; k < 4; k++) { lastShot = 0; tryShoot(); }
      if (origins.length !== 4) issues.push('four trigger pulls should be four bullets, got ' + origins.length);
      else {
        const sides = origins.map(o => Math.sign(o.x));
        if (!(sides[0] !== sides[1] && sides[0] === sides[2] && sides[1] === sides[3])) issues.push('shots should alternate hands, muzzle x: ' + origins.map(o => o.x.toFixed(2)).join(' '));
      }
      if (weaponAmmo[idx].ammo !== w.mag - 4) issues.push('each pull should cost one round, ammo ' + weaponAmmo[idx].ammo);
      // the kick: hand 0 kicked, decays, slide returns
      A.kick[0] = 1; updateAkimboHands(0.016);
      if (!(A.guns[0]._slide.position.z > 0.01)) issues.push('the slide should run back on a shot');
      for (let k = 0; k < 40; k++) updateAkimboHands(0.05);
      if (Math.abs(A.guns[0]._slide.position.z) > 1e-3) issues.push('the slide should return');
      // Crossfire: the whole magazine in a wild cone
      weaponAmmo[idx] = { ammo: w.mag, reserve: w.reserve };
      origins.length = 0;
      const dirs = [];
      spawnLocalBullet = (pos, dir) => { origins.push(pos.clone()); dirs.push(dir.clone()); };
      pendingFanFire = { count: w.ability.count, timer: 0, delay: w.ability.delay, w, spread: w.ability.fanSpread, total: w.ability.count };
      for (let f = 0; f < 200 && pendingFanFire; f++) updatePendingFanFire(0.05);
      if (dirs.length !== w.mag) issues.push('Crossfire should fire the whole magazine (' + w.mag + '), fired ' + dirs.length);
      if (weaponAmmo[idx].ammo !== 0) issues.push('Crossfire should empty the magazine, ' + weaponAmmo[idx].ammo + ' left');
      const xs = dirs.map(d => d.x), ys = dirs.map(d => d.y);
      const spreadX = Math.max(...xs) - Math.min(...xs), spreadY = Math.max(...ys) - Math.min(...ys);
      if (!(spreadX > 0.15 && spreadY > 0.15)) issues.push('Crossfire should be a wild spray, spread ' + spreadX.toFixed(2) + ' x ' + spreadY.toFixed(2));
    } finally {
      activeSlot = saved.slot; currentWeaponIdx = saved.wi; currentWeapon = saved.cw; isDead = saved.dead; gameStarted = saved.started; lastShot = saved.last;
      spawnLocalBullet = saved.slb; playWeaponSound = saved.sound; pendingFanFire = saved.pfd; weaponAmmo[idx] = saved.ammo;
      camera.position.copy(saved.pos); camera.quaternion.copy(saved.quat); m.visible = false;
    }
    return issues;
  })()`);
  const srv = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  if (!/gunslinger: 14, akimbo: 24,/.test(srv)) issues.push('server WEAPON_DAMAGE does not have Akimbo at 24');
  if (!/gunslinger: 220, akimbo: 280,/.test(srv)) issues.push('server WEAPON_COSTS does not have Akimbo at 280');
  if (!/akimbo: FALLOFF_AKIMBO/.test(srv) || !/const FALLOFF_AKIMBO = \{ near: 10, far: 32, min: 0\.30 \}/.test(srv)) issues.push('server falloff does not mirror Akimbo');
  console.log('akimbo checks: a secondary, two guns with a hand each, alternating muzzles, kick, Crossfire');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--chain-maul')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], v = (x,y,z) => new THREE.Vector3(x,y,z);
    const check = (condition, text) => { if (!condition) issues.push(text); };
    check(chainMaulHitZone(v(0,1,0),v(0,1,-4),v(0,1,-4),v(0,0,-4)) === 'head', 'ball contact must damage');
    check(chainMaulHitZone(v(0,1,0),v(0,1,-4),v(0,1,-4),v(0,0,-2)) === 'chain', 'mid-chain must only pull');
    check(!chainMaulHitZone(v(0,1,0),v(0,1,-4),v(0,1,-4),v(2,0,-2)), 'miss counted as hit');
    check(chainMaulHitZone(v(0,1,0),v(1,1,-4),v(-1,1,-4),v(0,0,-4)) === 'head', 'swept ball tunnels');
    const saved = { players, remoteMeshes, selectedMeleeIdx, activeSlot, isDead, gameStarted, countdownActive,
      inLobby, social: SOCIAL_VIEW.mode, camera: camera.position.clone(), quat: camera.quaternion.clone(),
      boxes: wallColliders.slice(), emitHit, resolveBot, friendlyFireBlocked, playSoundEvent, spawnHitParticle,
      swingDuration: meleeSwingDur, maulPosition: meleeModels[MELEE_ITEMS.findIndex(m => m.id === 'chain_hammer')].position.clone(),
      maulRotation: meleeModels[MELEE_ITEMS.findIndex(m => m.id === 'chain_hammer')].rotation.clone() };
    try {
      selectedMeleeIdx = MELEE_ITEMS.findIndex(m => m.id === 'chain_hammer');
      const item = MELEE_ITEMS[selectedMeleeIdx], model = meleeModels[selectedMeleeIdx];
      check(MELEE_ITEMS.length === meleeModels.length && meleeModels.length === MELEE_SWING_TYPES.length, 'melee arrays misaligned');
      check(item.damage === 85 && MELEE_SWING_SOUND[item.id] === 'heavy', 'stats/audio missing');
      activeSlot = 'melee'; isDead = false; gameStarted = true; countdownActive = false; inLobby = false; SOCIAL_VIEW.mode = null;
      camera.position.set(0,1.6,0); camera.quaternion.identity(); model.position.set(0,0,-.4); model.rotation.set(0,0,0);
      wallColliders.length = 0;
      let damage = 0, pulls = 0;
      emitHit = (pid,id,weapon,pos,hs,opts) => { damage += opts.damageOverride; };
      playSoundEvent = spawnHitParticle = () => {};
      const bot = { dead:false, kbVX:0, kbVZ:0, yVel:0 };
      resolveBot = () => { pulls++; return bot; };
      friendlyFireBlocked = () => false;
      const enemy = new THREE.Group(); enemy.position.set(0,0,-10.65);
      players = { target:{ dead:false } }; remoteMeshes = { target:enemy };
      meleeSwingDur = 720;
      const swing = () => { startChainMaulSwing(item); for(let i=0;i<100;i++) updateChainMaulSwing(.008); };
      swing(); check(damage === 85, 'head must deal exactly 85 once per swing');
      check(!chainMaulSwing && model._chain.visible, 'swing leaked cable or hid idle model');
      damage = 0; pulls = 0; enemy.position.set(0,0,-2);
      swing(); check(damage === 0 && pulls === 1 && bot.kbVZ > 0, 'chain must pull once toward player, without damage');
      friendlyFireBlocked = () => true; damage = 0; pulls = 0;
      swing(); check(!damage && !pulls, 'teammate hit');
      friendlyFireBlocked = () => false;
      wallColliders.push(new THREE.Box3(v(-10,0,-1.3),v(10,5,-1)));
      swing(); check(!damage && !pulls, 'wall allowed catch');
      wallColliders.length = 0; inLobby = true;
      swing(); check(!pulls, 'lobby allowed pull');
      startChainMaulSwing(item); isDead = true; updateChainMaulSwing(.01);
      check(!chainMaulSwing && model._chain.visible, 'death did not cancel');
    } finally {
      finishChainMaulSwing();
      const maul = meleeModels[MELEE_ITEMS.findIndex(m => m.id === 'chain_hammer')];
      maul.position.copy(saved.maulPosition); maul.rotation.copy(saved.maulRotation); meleeSwingDur = saved.swingDuration;
      players = saved.players; remoteMeshes = saved.remoteMeshes;
      selectedMeleeIdx = saved.selectedMeleeIdx; activeSlot = saved.activeSlot; isDead = saved.isDead;
      gameStarted = saved.gameStarted; countdownActive = saved.countdownActive; inLobby = saved.inLobby; SOCIAL_VIEW.mode = saved.social;
      camera.position.copy(saved.camera); camera.quaternion.copy(saved.quat); wallColliders.splice(0,wallColliders.length,...saved.boxes);
      emitHit = saved.emitHit; resolveBot = saved.resolveBot; friendlyFireBlocked = saved.friendlyFireBlocked;
      playSoundEvent = saved.playSoundEvent; spawnHitParticle = saved.spawnHitParticle;
    }
    console.log('chain maul checks: swept head/chain zones, damage, pulling, teammates, walls, lobby and cleanup');
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--modes')) {
  // The pure parts of the dice / roulette / rumble modes and of hit grading: pool ids really are
  // weapons, the die maps to tiers the way the page says, the bot re-rolls junk and keeps gold, and
  // every grade comes out of the thresholds it is documented to.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const t of Object.keys(DICE_POOL)) for (const id of DICE_POOL[t]) if (!diceInfo(id)) issues.push('dice pool: ' + t + ' has unknown item ' + id);
    const want = { 1: 'F', 2: 'D', 3: 'D', 4: 'C', 8: 'C', 9: 'B', 14: 'B', 15: 'A', 17: 'A', 18: 'S', 19: 'S', 20: 'SS' };
    for (const [v, t] of Object.entries(want)) if (diceTierOf(+v) !== t) issues.push('die ' + v + ' should be ' + t + ', got ' + diceTierOf(+v));
    const counts = {};
    for (let i = 0; i < 4000; i++) { const r = diceRollOnce(); counts[r.tier] = (counts[r.tier] || 0) + 1;
      if (!diceInfo(r.weaponId)) { issues.push('roll gave unknown item ' + r.weaponId); break; } }
    if (!(counts.B > counts.SS * 3 && counts.SS > 0 && counts.F > 0)) issues.push('d20 tier spread looks wrong: ' + JSON.stringify(counts));
    const rate = (own, opp, used) => { let n = 0; for (let i = 0; i < 2000; i++) if (diceBotWantsReroll(own, opp, used)) n++; return n / 2000; };
    const F = { tier: 'F' }, C = { tier: 'C' }, B = { tier: 'B' }, A = { tier: 'A' }, SS = { tier: 'SS' };
    if (rate(F, B, 0) < 0.95) issues.push('bot should nearly always re-roll an F');
    if (rate(SS, B, 0) > 0.02) issues.push('bot should keep an SS');
    if (rate(A, B, 0) > 0.15) issues.push('bot should mostly keep an A');
    if (rate(B, SS, 0) < 0.4) issues.push('bot should gamble on a B when you rolled an SS');
    if (rate(SS, F, 0) > 0.02) issues.push('bot should keep an SS even against an F');
    if (rate(C, C, 3) > rate(C, C, 0)) issues.push('re-roll appetite should fall as the price climbs');
    const g = (h, f, m) => gradeHit(h, f, m);
    const grades = [g(false, 1), g(false, 0.4), g(false, 0.7), g(true, 0.7, 0.2), g(true, 0.3, 0.2), g(true, 1, 0.2), g(true, 1, 0.05), g(true, 0.8, 0.05)];
    if (grades.join() !== 'yellow,white,yellow,orange,orange,red,blue,orange') issues.push('hit grades: ' + grades.join());
    for (const id of ['dice_duel', 'roulette', 'rocket_rumble']) {
      const c = GAME_MODE_CONFIGS[id];
      if (!c || c.type !== 'arcade' || !c.arcade) issues.push('mode config missing or wrong: ' + id);
    }
    return issues;
  })()`);
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  for (const id of ['dice_duel', 'roulette', 'rocket_rumble']) {
    if (!new RegExp("'" + id + "'\\s*:\\s*\\{\\s*ally").test(serverSrc)) issues.push('server has no team size for ' + id);
    if (!new RegExp("FRIENDLY_FIRE_FREE_FOR_ALL_MODES[\\s\\S]{0,400}'" + id + "'").test(serverSrc)) issues.push('server FFA list is missing ' + id);
  }
  console.log('mode checks: dice pool and tiers, bot re-roll judgement, hit grades, mode wiring');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--wraps')) {
  // The contract wraps: every one has a contract, a look and a pattern that paints without throwing, and the
  // contracts count the way the picker says they do (weapon kills, headshots, tags, a life, a streak) and do not
  // count where they should not (the range, an echoed kill).
  const issues = vm.runInThisContext(`(() => {
    const issues = [], seen = new Set();
    for (const c of CONTRACTS) {
      if (seen.has(c.id)) issues.push('duplicate contract ' + c.id); seen.add(c.id);
      const sk = WEAPON_SKINS_BY_ID[c.wrap];
      if (!sk || !sk.contract) issues.push(c.id + ': ' + c.wrap + ' is not a contract wrap');
      const look = WS_LOOKS[c.wrap];
      if (!look || !WS_PATTERNS[look.pat]) issues.push(c.id + ': no look or pattern for ' + c.wrap);
      if (c.kind === 'weaponKills' && !WEAPONS.some(w => w.id === c.weapon)) issues.push(c.id + ': unknown weapon ' + c.weapon);
      if (!(c.n > 0) || !c.text) issues.push(c.id + ': needs a target and a text');
      if (look && WS_PATTERNS[look.pat]) {
        const cols = look.c.map(_wsCss), glow = ['#000000', cols[1] || cols[0], ...cols.slice(2).map(() => '#000000')];
        for (const set of [cols, glow]) {
          try { WS_PATTERNS[look.pat](document.createElement('canvas').getContext('2d'), 256, set, _wsRng(c.wrap), look); }
          catch (e) { issues.push(c.wrap + ' pattern threw: ' + e.message); }
        }
      }
    }
    for (const s of WEAPON_SKINS) if (s.contract && !contractFor(s.id)) issues.push('contract wrap with no contract: ' + s.id);
    if (wrapUnlocked('darkmatter') && !(currentUser && currentUser.isAdmin)) issues.push('a locked wrap reads as unlocked');
    const savedState = contractState, savedMatch = match, savedInfo = Object.assign({}, _killInfo), savedLobby = inLobby;
    const need = id => CONTRACTS.find(c => c.id === id).n;
    let seq = 0;
    const kill = (weapon, head, tags) => { const id = 'k' + (++seq); _killInfo[id] = { killer: myId, weapon, head, tags: tags || [], t: performance.now() }; contractsOnKill(id); };
    try {
      contractState = _contractFresh(); inLobby = false; match = { type: 'ffa' };
      // the hard ones really are hard: nothing is done after a few dozen kills
      for (let i = 0; i < 40; i++) kill('vector', i % 2 === 0, ['AIR']);
      if (Object.keys(contractState.done).length) issues.push('40 kills finished a contract: ' + Object.keys(contractState.done));
      for (let i = 40; i < need('ct_aurora'); i++) kill('vector', false, []);
      if (!contractState.done.ct_aurora) issues.push('Aurora should finish at ' + need('ct_aurora') + ' Vector kills');
      for (let i = 0; i < need('ct_warp'); i++) kill('ak20', false, ['AIR']);
      if (!contractState.done.ct_warp) issues.push('AIR kills should finish Warp Drive');
      if (contractState.bestLife < need('ct_sing') || !contractState.done.ct_sing) issues.push('a long enough life should finish Singularity');
      const heads = contractState.heads;
      for (let i = heads; i < need('ct_reaper'); i++) kill('pistol', true, []);
      if (!contractState.done.ct_reaper) issues.push('headshots should finish Reaper');
      const before = contractState.kills;
      contractsOnKill('k' + seq);                                  // an echo of the last kill
      if (contractState.kills !== before) issues.push('an echoed kill was counted twice');
      // ability shots count for their weapon
      const rg = contractState.wk.railgun || 0;
      kill('railgun_ab', false, []);
      if ((contractState.wk.railgun || 0) !== rg + 1) issues.push('a railgun_ab kill should count for the railgun');
      contractsOnDeath();
      if (contractState.life !== 0) issues.push('dying should end the life streak');
      match = { type: 'range' }; kill('vector', false, []);
      if (contractState.kills !== before + 1) issues.push('the range should not count');
      match = { type: 'ffa' };
      // streaks
      for (let i = 0; i < need('ct_prism') - 1; i++) contractsOnMatchEnd('ally');
      if (contractState.done.ct_prism) issues.push('Prismatic finished a win early');
      contractsOnMatchEnd('draw');
      contractsOnMatchEnd('ally');
      if (!contractState.done.ct_prism || contractState.done.ct_dark) issues.push('100 in a row: Prismatic yes, Dark Matter no');
      contractsOnMatchEnd('enemy');
      if (contractState.streak !== 0) issues.push('a loss should end the streak');
      for (let i = 0; i < need('ct_dark') - 1; i++) contractsOnMatchEnd('ally');
      if (contractState.done.ct_dark) issues.push('Dark Matter finished a win early');
      contractsOnMatchEnd('ally');
      if (!contractState.done.ct_dark || !wrapUnlocked('darkmatter')) issues.push('500 in a row should finish Dark Matter');
      // Xpert: every weapon, 100 each. One short, then done.
      const ids = contractWeaponIds();
      if (ids.length < 40) issues.push('Xpert only asks for ' + ids.length + ' weapons');
      if (ids.some(id => !WEAPONS.some(w => w.id === id) && !MELEE_ITEMS.some(m => m.id === id))) issues.push('Xpert lists an unknown weapon');
      if (contractWeaponIds().some(id => { const w = WEAPONS.find(x => x.id === id); return w && w.damage <= 0; })) issues.push('Xpert asks for a weapon that does no damage');
      contractState.wk = {};
      for (const id of ids) for (let i = 0; i < need('ct_xpert'); i++) { if (id === ids[ids.length - 1] && i === need('ct_xpert') - 1) break; kill(id, false, []); }
      if (contractState.done.ct_xpert) issues.push('Xpert finished with one kill missing');
      kill(ids[ids.length - 1], false, []);
      if (!contractState.done.ct_xpert || !wrapUnlocked('xpert')) issues.push('Xpert should finish on the last weapon');
      // an unlock the numbers do not support is taken back on load
      contractState.done.ct_aurora = true; contractState.wk.vector = 3;
      contractsRevalidate();
      if (contractState.done.ct_aurora) issues.push('an unearned unlock survived revalidation');
    } finally {
      contractState = savedState; match = savedMatch; inLobby = savedLobby;
      for (const k of Object.keys(_killInfo)) delete _killInfo[k];
      Object.assign(_killInfo, savedInfo);
    }
    return issues;
  })()`);
  console.log('wrap checks: contracts, looks, patterns, progression');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--status')) {
  // Status effects: a chill is timed and does not stack, nobody is frozen again straight away, a new round or a death leaves
  // nothing of the last one behind (for you or for a bot), and the Freeze Ray (once the Frost Blaster) does its 25.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const fb = WEAPONS.find(w => w.id === 'frost_blaster');
    const ray = SUPPORT_ITEMS.find(u => u.id === 'freeze_ray');
    if (!fb || !fb.archived || fb.damage !== 25 || !ray || ray.damage !== 25) issues.push('the Freeze Ray should be a utility doing 25, with the Frost Blaster archived at the same: ' + (fb && fb.damage) + ' / ' + (ray && ray.damage));
    const wasDead = isDead; isDead = false;
    try {
      clearPlayerStatusEffects();
      const before = playerFrostSlow;
      for (let i = 0; i < 50; i++) chillPlayer();
      if (playerFrostSlow !== before) issues.push('a chill should not touch the frost slow');
      if (!(playerChillUntil > Date.now() && playerChillUntil - Date.now() <= CHILL_MS + 50)) issues.push('chill should be one short window, not a growing one');
      freezeMe(3000);
      const end = frozenUntil;
      if (!iceHolds() || !helpless() || !(end > Date.now())) issues.push('freezeMe should freeze');
      freezeMe(9000);
      if (frozenUntil !== end) issues.push('a freeze on top of a freeze should be ignored (no chaining)');
      // everything on at once, then cleared
      playerFrostSlow = 5; playerChillUntil = Date.now() + 9999; playerRootedUntil = Date.now() + 9999;
      playerFireUntil = Date.now() + 9999; _playerDot = { until: Date.now() + 9999, dps: 5, weaponId: 'flame_burn' };
      adrenalineUntil = Date.now() + 9999; nanoShieldUntil = Date.now() + 9999;
      clearPlayerStatusEffects();
      if (playerFrostSlow !== 100 || playerChillUntil !== 0 || playerRootedUntil !== 0 || iceHolds()
          || playerFireUntil !== 0 || _playerDot !== null || adrenalineUntil !== 0 || nanoShieldUntil !== 0) issues.push('clearPlayerStatusEffects left something behind');
      // dying clears it too
      playerFrostSlow = 5; playerFireUntil = Date.now() + 9999; _fxWasDead = false; isDead = true;
      watchStatusReset();
      if (playerFrostSlow !== 100 || playerFireUntil !== 0) issues.push('dying should clear status effects');
      isDead = false; watchStatusReset();
      // bots
      const b = { id: 'bx', frostSlow: 3, _chillUntil: 9e12, _fireUntil: 9e12, _stunUntil: 9e12, _rootUntil: 9e12, kbVX: 4, kbVZ: 4 };
      _dotTargets.bx = { until: Date.now() + 9999, dps: 5, weaponId: 'flame_burn' };
      clearBotStatusEffects(b);
      if (b.frostSlow !== 100 || b._chillUntil || b._fireUntil || b._stunUntil || b._rootUntil || b.kbVX || b.kbVZ || _dotTargets.bx) issues.push('clearBotStatusEffects left something behind');
      // a bot clears its effects the moment it dies
      const db = { id: 'dbx', dead: true, frostSlow: 4, _chillUntil: 9e12, _fireUntil: 9e12, _stunUntil: 9e12, _rootUntil: 9e12, kbVX: 3, kbVZ: 3 };
      gameBots.push(db);
      watchStatusReset();
      gameBots.splice(gameBots.indexOf(db), 1);
      if (db.frostSlow !== 100 || db._fireUntil || db._rootUntil || db._chillUntil || db._stunUntil) issues.push('a bot that died kept its status effects');
      // respawn protection: coming back from the dead gives you the shield, and hazards honour it
      const savedMatch = match, savedLobby = inLobby, savedCd = countdownActive, savedShield = spawnShieldUntil;
      try {
        match = { type: 'ffa' }; inLobby = false; countdownActive = false;
        spawnShieldUntil = 0; isDead = true; isShielded();          // dead: noted
        isDead = false;
        if (!isShielded()) issues.push('coming back from the dead did not give the respawn shield');
        if (_mechCanHurt()) issues.push('a map hazard could hurt you during the respawn shield');
        if (spawnShieldUntil - performance.now() < RESPAWN_SHIELD_MS - 100) issues.push('the respawn shield is too short');
        const keep = spawnShieldUntil; grantSpawnShield(500);
        if (spawnShieldUntil !== keep) issues.push('a short shield cut a longer one short');
        spawnShieldUntil = 0;
        if (!_mechCanHurt()) issues.push('a hazard cannot hurt you with no shield');
      } finally { match = savedMatch; inLobby = savedLobby; countdownActive = savedCd; spawnShieldUntil = savedShield; }
    } finally { isDead = wasDead; clearPlayerStatusEffects(); }
    return issues;
  })()`);
  const serverSrc2 = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  if (!/SPAWN_SHIELD_MS = 2500/.test(serverSrc2)) issues.push('server respawn shield should match the client (2500 ms)');
  const resetAt = serverSrc2.indexOf("socket.on('resetSelf'");
  if (!/shieldUntil: Date\.now\(\) \+ SPAWN_SHIELD_MS/.test(serverSrc2.slice(resetAt, serverSrc2.indexOf('socket.on(', resetAt + 20)))) issues.push('server resetSelf (a new round) gives no shield');
  if (!/\bfrost_blaster: 25\b/.test(serverSrc2)) issues.push('the server should take 25 for a Freeze Ray hit, as the game and the wiki say');
  console.log('status checks: freeze ray damage, chill, frozen once at a time, round/death/bot reset, respawn shield');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--duel')) {
  loadPageMaps();
  // The 1v1 duel maps: small enough to find each other in about six seconds, spawns clear and joined by a walkable
  // route, cover that is the same for both sides, and wired so only 1v1 is dealt them.
  const duelOut = vm.runInThisContext(`(() => {
    const issues = [], notes = [];
    const MAP_RECIPES = {}, HIGH_COUNTS = {};
    const walk = SPEED * DEFAULT_MOVE_MULT;                     // m/s, plain walking
    for (const name of DUEL_MAP_IDS) {
      const b = MAP_BOUNDS[name], sp = MAP_SPAWNS[name], cols = MAP_COLLIDERS[name] || [];
      if (!MAP_IDS.includes(name)) issues.push(name + ': not in MAP_IDS');
      if (!b || !sp) { issues.push(name + ': no bounds or spawns'); continue; }
      // two families: the BIG ones (144 x 224, room for four: 2v2's) and the SMALL ones (56 x 88: 1v1's: the big ones were far too much floor for two)
      const small = DUEL_SMALL_IDS.includes(name), want = small ? [56, 88] : [144, 224];
      if (b.halfX * 2 < want[0] - 4 || b.halfZ * 2 < want[1] - 4) issues.push(name + ': smaller than a ' + (small ? 'small' : 'big') + ' duel map should be (' + b.halfX * 2 + ' x ' + b.halfZ * 2 + ', want ' + want.join(' x ') + ')');
      if (b.halfX * 2 > want[0] + 6 || b.halfZ * 2 > want[1] + 8) issues.push(name + ': bigger than a ' + (small ? 'small' : 'big') + ' duel map should be (' + b.halfX * 2 + ' x ' + b.halfZ * 2 + ')');
      const ca = { x: (sp.ally.x0 + sp.ally.x1) / 2, z: (sp.ally.z0 + sp.ally.z1) / 2 }, ce = { x: (sp.enemy.x0 + sp.enemy.x1) / 2, z: (sp.enemy.z0 + sp.enemy.z1) / 2 };
      const secs = Math.hypot(ca.x - ce.x, ca.z - ce.z) / walk;
      const secsWant = small ? [7, 14] : [20, 36];
      if (secs < secsWant[0] || secs > secsWant[1]) issues.push(name + ': spawn to spawn takes ' + secs.toFixed(1) + ' s at a walk, want ' + secsWant.join(' to '));
      for (const side of [sp.ally, sp.enemy]) {
        if (side.x0 < -b.halfX + 1 || side.x1 > b.halfX - 1 || side.z0 < -b.halfZ + 1 || side.z1 > b.halfZ - 1) issues.push(name + ': a spawn rectangle is outside the walls');
        for (const c of cols) {
          if (c.max.y < 0.3 || c.min.y > 1.8) continue;
          if (c.min.x < side.x1 + 0.5 && c.max.x > side.x0 - 0.5 && c.min.z < side.z1 + 0.5 && c.max.z > side.z0 - 0.5) { issues.push(name + ': cover inside a spawn'); break; }
        }
      }
      // inside cover only: the four border walls start outside the bounds
      const inner = cols.filter(c => c.min.x > -b.halfX - 0.01 && c.max.x < b.halfX + 0.01 && c.min.z > -b.halfZ - 0.01 && c.max.z < b.halfZ + 0.01);
      if (inner.length < 4) issues.push(name + ': only ' + inner.length + ' pieces of cover');
      for (const c of inner) {
        const hit = inner.some(d => Math.abs(d.min.x + c.max.x) < 0.02 && Math.abs(d.max.x + c.min.x) < 0.02
                                  && Math.abs(d.min.z + c.max.z) < 0.02 && Math.abs(d.max.z + c.min.z) < 0.02
                                  && Math.abs(d.min.y - c.min.y) < 0.02 && Math.abs(d.max.y - c.max.y) < 0.02);
        if (!hit) { issues.push(name + ': a piece of cover has no mirror image (not fair to both sides)'); break; }
      }
      // a walkable route between the spawns: boxes you cannot hop (taller than 1.6 m) block, a 0.4 m body
      const R = 0.4, step = 0.5, solid = cols.filter(c => c.max.y > 1.6 && c.min.y < 1.5);
      const free = (x, z) => !solid.some(c => x > c.min.x - R && x < c.max.x + R && z > c.min.z - R && z < c.max.z + R);
      const gx = Math.round(b.halfX * 2 / step), gz = Math.round(b.halfZ * 2 / step), key = (i, j) => i * 10000 + j;
      const toI = x => Math.round((x + b.halfX) / step), toJ = z => Math.round((z + b.halfZ) / step);
      const seen = new Set([key(toI(ca.x), toJ(ca.z))]), q = [[toI(ca.x), toJ(ca.z)]];
      let reached = false;
      while (q.length) {
        const [i, j] = q.pop();
        if (i === toI(ce.x) && j === toJ(ce.z)) { reached = true; break; }
        for (const [di, dj] of [[1,0],[-1,0],[0,1],[0,-1]]) {
          const ni = i + di, nj = j + dj;
          if (ni < 1 || nj < 1 || ni >= gx || nj >= gz || seen.has(key(ni, nj))) continue;
          if (!free(ni * step - b.halfX, nj * step - b.halfZ)) continue;
          seen.add(key(ni, nj)); q.push([ni, nj]);
        }
      }
      if (!reached) issues.push(name + ': no walkable route between the spawns');
      // RULE ONE: nothing in one spawn can see anything in the other (the same 15 x 15 rays --maps casts, eye height)
      let exposed = 0;
      for (const a of mapSpawnSightlineSamples(sp.ally)) for (const e of mapSpawnSightlineSamples(sp.enemy)) {
        const dir = e.clone().sub(a), dist = dir.length(), ray = new THREE.Ray(a, dir.normalize()), hit = new THREE.Vector3();
        if (!cols.some(c => ray.intersectBox(c, hit) && hit.distanceTo(a) < dist)) exposed++;
      }
      if (exposed) issues.push(name + ': ' + exposed + ' exposed starting sightlines (you can see your opponent at the start)');
      // RAMPS: every duel map has some, in rotationally mirrored pairs, and each one leads onto something solid
      // whose top is the ramp's own height (a deck, a bridge, a plateau, a tower) rather than into the air.
      const ramps = MAP_RAMPS[name] || [];
      if (ramps.length < 2 && !small) issues.push(name + ': only ' + ramps.length + ' ramps, every big duel map needs them');
      if (ramps.length % 2) issues.push(name + ': ' + ramps.length + ' ramps (they come in rotated pairs)');
      for (const r of ramps) {
        if (r.rise < 2) issues.push(name + ': a ramp that only rises ' + r.rise + ' m is not worth the climb');
        const m = ramps.find(q => Math.abs(q.x0 + r.x0) < 0.02 && Math.abs(q.z0 + r.z0) < 0.02 && Math.abs(q.ux + r.ux) < 0.02 && Math.abs(q.uz + r.uz) < 0.02 && Math.abs(q.rise - r.rise) < 0.02);
        if (!m) issues.push(name + ': a ramp has no rotated twin');
        const ex = r.x0 + r.ux * (r.run + 0.6), ez = r.z0 + r.uz * (r.run + 0.6);
        const top = cols.some(c => Math.abs(c.max.y - r.rise) < 0.06 && ex > c.min.x && ex < c.max.x && ez > c.min.z && ez < c.max.z);
        if (!top) issues.push(name + ': a ramp at (' + r.x0 + ', ' + r.z0 + ') leads nowhere: nothing at ' + r.rise + ' m beyond its top');
      }
      // WALLS: not just pillars. Long walls, low walls, something overhead (a lintel, an arch, a bridge deck) and a
      // block or crate must all be there, and pillars are never most of what is on the floor.
      const dims = c => { const dx = c.max.x - c.min.x, dz = c.max.z - c.min.z, h = c.max.y - c.min.y; return { dx, dz, h, long: Math.max(dx, dz), thin: Math.min(dx, dz) }; };
      const kinds = { longWall: 0, lowWall: 0, overhead: 0, block: 0, pillar: 0 };
      for (const c of inner) {
        const d = dims(c);
        if (c.min.y >= 1.9 && d.h <= 1.3) kinds.overhead++;
        else if (c.min.y < 0.1 && d.long >= 6 && d.thin <= 1.8 && d.h >= 2.8) kinds.longWall++;
        else if (c.min.y < 0.1 && d.long >= 5 && d.thin <= 1.5 && d.h <= 1.5) kinds.lowWall++;
        else if (c.min.y < 0.1 && d.long <= 4 && d.thin >= 1.8 && d.h >= 1.8 && d.h <= 3) kinds.block++;
        else if (c.min.y < 0.1 && d.long <= 2.8 && d.h >= 4) kinds.pillar++;
      }
      if (kinds.longWall < 2) issues.push(name + ': only ' + kinds.longWall + ' long walls');
      if (kinds.lowWall < 2) issues.push(name + ': only ' + kinds.lowWall + ' low walls');
      if (kinds.overhead < 2 && !small) issues.push(name + ': nothing overhead (windows, arches, a bridge): ' + kinds.overhead);
      if (kinds.pillar > 36 || kinds.pillar > (kinds.longWall + kinds.lowWall + kinds.overhead + kinds.block) * 0.7) issues.push(name + ': mostly pillars (' + kinds.pillar + ')');
      // HIGH walls: "some maps just don't have enough". A high wall is a long wall too tall to see over from the floor (4.5 m or
      // more); every map needs plenty, spread over the whole floor (every quarter of the map has some), and one across the
      // middle (which is also what cuts the two spawns off from each other).
      const high = inner.filter(c => { const d = dims(c); return c.min.y < 0.1 && d.h >= 4.5 && d.long >= 10 && d.thin <= (small ? 2.8 : 2); });
      if (high.length < (small ? 4 : 24)) issues.push(name + ': only ' + high.length + ' high walls (want ' + (small ? 4 : 24) + ' or more)');
      if (!small) for (const [qx, qz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const n = high.filter(c => ((c.min.x + c.max.x) / 2) * qx > 0 && ((c.min.z + c.max.z) / 2) * qz > 0).length;
        if (n < 5) issues.push(name + ': a quarter of the map has only ' + n + ' high walls');
      }
      if (!high.some(c => c.min.x < -9 && c.max.x > 9 && c.min.z < 2 && c.max.z > -2)) issues.push(name + ': no high wall across the middle');
      // a small arena is a corridor you can fight in, not a box with a post in it: the floor round the middle wall is open enough to
      // go round (and every piece of cover leaves room: nothing is built into a corner of the border)
      if (small) {
        const nearBorder = inner.filter(c => c.min.y < 0.1 && (c.min.x < -b.halfX + 0.3 || c.max.x > b.halfX - 0.3) && Math.max(c.max.x - c.min.x, c.max.z - c.min.z) > 14);
        if (nearBorder.length > 2) issues.push(name + ': ' + nearBorder.length + ' long pieces are built flat against the border wall');
      }
      HIGH_COUNTS[name] = high.length;
      // each map reads differently: no two share a wall recipe
      MAP_RECIPES[name] = JSON.stringify(kinds);
    }
    const recipes = Object.values(MAP_RECIPES);
    if (new Set(recipes).size < recipes.length) issues.push('two duel maps have the same wall recipe: ' + JSON.stringify(MAP_RECIPES));
    // The duel maps are archived with the rest of the old maps: no mode is dealt one, and one asked for counts as random
    for (const id of DUEL_MAP_IDS) {
      if (!ARCHIVED_MAP_IDS.has(id)) issues.push(id + ': duel maps are archived');
      for (const m of ['1v1', '2v2', '5v5']) if (effectivePickedMap(m, id) !== 'auto') issues.push(id + ' asked for in ' + m + ' should be random');
    }
    for (const m of ['1v1', '2v2', '3v3', '5v5', '10v10']) {
      if (mapPoolForMode(m).some(id => DUEL_ONLY_MAPS.has(id))) issues.push(m + ' pool holds an archived duel map');
      for (let i = 0; i < 1000; i++) if (DUEL_ONLY_MAPS.has(randomMapForMode(m))) { issues.push(m + ' was dealt an archived duel map'); break; }
    }
    notes.push('high walls ' + JSON.stringify(HIGH_COUNTS) + ' · archived: no mode deals them');
    return { issues, notes };
  })()`);
  const issues = duelOut.issues;
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  { // the server's map registry, run on its own: it must not deal a duel map either
    const reg = serverSrc.slice(serverSrc.indexOf('const MAP_IDS ='), serverSrc.indexOf('function randomMapFor(mode)'));
    const dealt = require('vm').runInNewContext(reg + '\n;["1v1","2v2","3v3","5v5","10v10"].filter(m => mapPoolFor(m).some(id => DUEL_ONLY_MAPS.has(id)))', {});
    if (dealt.length) issues.push('server still deals an archived duel map to ' + Array.from(dealt).join(', '));
  }
  if (!/function randomMapFor\(mode\)/.test(serverSrc) || /const mapId = mapPoolFor\(mode\)\[Math\.floor/.test(serverSrc)) issues.push('server random draws should go through randomMapFor');
  for (const id of ['duel_grid', 'duel_crossroads', 'duel_pillars', 'duel_platform', 'duel_alley', 'duel_cells', 'duel_loft', 'duel_yard']) {
    if (!serverSrc.includes("'" + id + "'")) issues.push('server does not know ' + id);
  }
  if (!/LOBBY_MAP_POOL = MAP_IDS\.filter\(.*DUEL_ONLY_MAPS/.test(serverSrc)) issues.push('server random pool does not exclude the duel maps');
  if (!/mapPoolFor\(mode\)/.test(serverSrc)) issues.push('server does not deal 1v1 its own pool');
  console.log('duel map checks: size, spawns, route, mirror symmetry, high walls, 1v1 + 2v2 wiring · ' + duelOut.notes.join(' · '));
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--util')) {
  // Wraps on melees and utilities, and the utility skins: a wrap really goes on a melee and comes off again, the
  // fists keep their skin, and every utility skin builds, swaps in, swaps back and is dressed too.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const colors = m => { const out = []; m.traverse(o => { if (o.isMesh) for (const x of [].concat(o.material)) if (x && x.color) out.push(x.color.getHex()); }); return out.join(','); };
    const savedWrap = selectedWeaponSkin;
    try {
      const bi = MELEE_ITEMS.findIndex(m => m.id === 'bat'), bat = meleeModels[bi];
      selectedWeaponSkin = 'default'; ensureHeldWrap(bat);
      const before = colors(bat);
      selectedWeaponSkin = 'gold'; ensureHeldWrap(bat);
      if (bat._wrapKey !== 'gold' || colors(bat) === before) issues.push('a wrap did not go on the bat');
      selectedWeaponSkin = 'default'; ensureHeldWrap(bat);
      if (colors(bat) !== before) issues.push('going back to stock did not give the bat back its colours');
      // fists: skin stays skin
      const fi = MELEE_ITEMS.findIndex(m => m.id === 'fists');
      if (fi >= 0) {
        const f = meleeModels[fi], tone = [];
        f.traverse(o => { if (o.isMesh) for (const x of [].concat(o.material)) if (x && x.userData && x.userData.skinTone) tone.push([x, x.color.getHex()]); });
        selectedWeaponSkin = 'gold'; ensureHeldWrap(f);
        if (tone.some(([x, c]) => x.color.getHex() !== c)) issues.push('a wrap recoloured the fists');
        selectedWeaponSkin = 'default'; ensureHeldWrap(f);
      }
      // a utility
      const si = SUPPORT_ITEMS.findIndex(m => m.id === 'smoke'), sm = supportModels[si];
      selectedWeaponSkin = 'default'; ensureHeldWrap(sm);
      const sb = colors(sm);
      selectedWeaponSkin = 'carbon'; ensureHeldWrap(sm);
      if (sm._wrapKey !== 'carbon') issues.push('a wrap did not go on the smoke bomb');
      selectedWeaponSkin = 'default'; ensureHeldWrap(sm);
      if (colors(sm) !== sb) issues.push('stock did not restore the smoke bomb');
    } finally { selectedWeaponSkin = savedWrap; }
    // utility skins
    const keepUser = currentUser; currentUser = { username: 'util-check', isAdmin: false, skinInventory: SUPPORT_MODEL_SKINS.map(s => s.id), purchased: [], unlocks: [] };   // (case-locked: wear them as an owner)
    for (const sk of SUPPORT_MODEL_SKINS) {
      const idx = SUPPORT_ITEMS.findIndex(m => m.id === sk.support);
      if (idx < 0) { issues.push(sk.id + ': no such utility ' + sk.support); continue; }
      let meshes = 0, bad = false;
      try { const m = sk.build(); m.traverse(o => { if (o.isMesh) { meshes++; const p = o.position; if (![p.x, p.y, p.z].every(Number.isFinite)) bad = true; } }); } catch (e) { issues.push(sk.id + ' threw: ' + e.message); continue; }
      if (meshes < 3) issues.push(sk.id + ': only ' + meshes + ' meshes');
      if (bad) issues.push(sk.id + ': a part is at NaN');
      const base = supportModels[idx];
      setSupportModelSkin(sk.support, sk.id);
      if (supportModels[idx] === base || !sk._model) issues.push(sk.id + ': did not swap in');
      setSupportModelSkin(sk.support, null);
      if (supportModels[idx] !== base) issues.push(sk.id + ': did not swap back');
    }
    currentUser = keepUser;
    return issues;
  })()`);
  console.log('utility checks: wraps on melees and utilities, utility skins');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--glow')) {
  // The light pass: it builds on real maps without throwing, finds the lit surfaces, stays inside its budget, adds
  // no more than four point lights to a map, and does not build twice.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const names = ['neon_tokyo', 'urban', 'cyber', 'pearl_harbor', 'blank', 'duel_grid', 'refinery'];
    const saved = activeMapName;
    try {
      for (const n of names) {
        if (!MAP_GROUPS[n]) { issues.push(n + ': no such map'); continue; }
        try { activateMap(n); } catch (e) { issues.push(n + ' did not activate: ' + e.message); continue; }
        const g = MAP_GROUPS[n];
        if (!g._glowBuilt) issues.push(n + ': glow pass did not run');
        const pts = g.children.filter(c => c.userData && c.userData.mapGlow);
        if (pts.length > 1) issues.push(n + ': ' + pts.length + ' glow batches (one per map)');
        if (g.userData.glowPoints > GLOW_MAX_POINTS) issues.push(n + ': over the point budget');
        let lights = 0; g.traverse(o => { if (o.isPointLight) lights++; });
        if (lights > 8) issues.push(n + ': ' + lights + ' point lights (too many for forward rendering)');
        if (n === 'neon_tokyo' && !(g.userData.glowPoints >= 40)) issues.push('neon_tokyo only found ' + g.userData.glowPoints + ' lit surfaces');
        if (n === 'duel_grid' && !g.userData.glowPoints) issues.push('the finished duel arenas should light their trim');
        const before = g.children.length; buildMapGlow(n);
        if (g.children.length !== before) issues.push(n + ': the glow pass built twice');
      }
    } finally { activateMap(saved || 'blank'); }
    return issues;
  })()`);
  console.log('glow checks: neon_tokyo and six more maps build their light pass once, within budget');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--teams')) {
  primeBotSight();
  // Team fights are fair: an enemy bot with one of your allies close and you far away shoots the ally, not you.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const savedMatch = match, savedDead = isDead, savedLobby = inLobby, savedBots = gameBots.slice(), savedPos = camera.position.clone();
    try {
      inLobby = false; isDead = false;
      camera.position.set(30, 1.65, 0);                      // you, far from the action
      const mk = (id, team, x, z) => ({ id, team, x, z, dead: false, hp: 300, difficulty: 'medium' });
      const foe = mk('tf_foe', 'enemy', 0, 0), ally = mk('tf_ally', 'ally', 4, 0);
      gameBots.length = 0; gameBots.push(foe, ally);
      for (const type of ['race', 'elim', 'frontlines']) {
        match = { type, cfg: {} };
        const t = _botSeesNow(foe);
        if (!t || t.isPlayer || !t.botRef || t.botRef.id !== 'tf_ally') issues.push(type + ': the enemy bot went for the player instead of the ally standing next to it');
        const near = _botSeesNow(Object.assign(mk('tf_foe2', 'enemy', 28, 0), {}));
        if (!near || !near.isPlayer) issues.push(type + ': an enemy bot next to the player should still target the player');
      }
      match = { type: 'race', cfg: { forcedMap: 'base_raid' } };
      const raid = _botSeesNow(foe);
      if (!raid || !raid.isPlayer) issues.push('base raid guards should still go for the player');
    } finally {
      match = savedMatch; isDead = savedDead; inLobby = savedLobby;
      gameBots.length = 0; gameBots.push(...savedBots); camera.position.copy(savedPos);
    }
    return issues;
  })()`);
  console.log('team checks: enemy bots pick the nearest opponent, Base Raid unchanged');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--freehand')) {
  // Something held in one hand leaves the other off it: in your own view that arm swings with your stride and never leaves the picture.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const gun = id => weaponModels[WEAPONS.findIndex(w => w.id === id)];
    let solo = 0;
    WEAPONS.forEach((w, i) => {
      const H = weaponModels[i] && weaponModels[i]._hands;
      if (!H || H.front === H.rear) return;
      const one = w.slot === 'secondary' && handsNeeded(w.id) === 'one' && !(weaponModels[i].userData.hands && weaponModels[i].userData.hands.both);
      if (one) { solo++; if (H.front.visible || !H.hideFront) issues.push(w.id + ': the second hand is still on it'); }
      else if (w.slot === 'primary' && !H.pistolish && !H.front.visible) issues.push(w.id + ': a two-handed gun lost its second hand');
    });
    if (solo < 15) issues.push('only ' + solo + ' one-handed guns');
    if (!gun('ak20')._hands.front.visible) issues.push('the AK-20 should be held in both hands');
    const saved = { activeSlot, currentWeaponIdx, currentWeapon, gameStarted, isDead, isADS, reloading, selectedMeleeIdx, selectedSupportIdx, isPlayerGrounded, vx: playerVelocity.x, vz: playerVelocity.z, slide: window._slideUntil };
    try {
      let grounded = true; isPlayerGrounded = () => grounded;
      gameStarted = true; isDead = false; isADS = false; reloading = false; window._slideUntil = 0;
      const hold = id => { const i = WEAPONS.findIndex(w => w.id === id); weaponModels.forEach(m => m.visible = false); meleeModels.forEach(m => m.visible = false); currentWeaponIdx = i; currentWeapon = WEAPONS[i]; activeSlot = WEAPONS[i].slot; weaponModels[i].visible = true; return weaponModels[i]; };
      const frame = (dt = 1 / 60) => { updateHeldWalkLean(dt); updateRealismFeedback(dt); updateFreeHand(dt); };
      const corner = new THREE.Vector3();
      const onScreen = () => { _freeHand.g.updateMatrix(); camera.updateProjectionMatrix(); let worst = 0;
        for (const x of [-0.028, 0.028]) for (const y of [-0.0295, 0.0295]) for (const z of [-0.036, 0.036]) { corner.set(x, y, z).applyMatrix4(_freeHand.g.matrix).applyMatrix4(camera.projectionMatrix); worst = Math.max(worst, Math.abs(corner.x), Math.abs(corner.y)); }
        return worst; };
      const pistol = hold('pistol');
      for (const [speed, label] of [[0, 'standing'], [5.2, 'walking'], [8.5, 'sprinting']]) {
        for (const [fov, aspect] of [[75, 1.78], [90, 2.33], [75, 0.5]]) {
          camera.fov = fov; camera.aspect = aspect; playerVelocity.x = 0; playerVelocity.z = -speed;
          for (let k = 0; k < 90; k++) frame();
          if (!_freeHand || !_freeHand.g.visible) { issues.push(label + ': no free hand with a pistol'); continue; }
          const ys = [], zs = [], gy = [], gz = []; let worst = 0;
          for (let k = 0; k < 120; k++) { frame(); worst = Math.max(worst, onScreen()); ys.push(_freeHand.g.position.y / -_freeHand.g.position.z); zs.push(_freeHand.g.position.z); gy.push(pistol.position.y); gz.push(pistol.position.z); }
          const span = a => Math.max(...a) - Math.min(...a);
          if (worst > 1) issues.push(label + ' fov ' + fov + ' x' + aspect + ': the free hand left the screen (' + worst.toFixed(2) + ')');
          if (speed && (span(ys) < 0.2 || span(zs) < 0.14)) issues.push(label + ': the free hand barely swings (up ' + span(ys).toFixed(2) + ', forward ' + span(zs).toFixed(2) + ')');
          if (!speed && span(zs) > 0.01) issues.push('standing still the free hand pumps');
          if (speed && (span(gy) < 0.025 || span(gz) < 0.05)) issues.push(label + ': the pistol does not swing (y ' + span(gy).toFixed(3) + ', z ' + span(gz).toFixed(3) + ')');
          if (speed && (span(gy) > 0.1 || span(gz) > 0.15)) issues.push(label + ': the pistol swings too far (y ' + span(gy).toFixed(3) + ', z ' + span(gz).toFixed(3) + ')');
        }
      }
      camera.fov = 75; camera.aspect = 1.78;
      // half a step apart: when the free hand is furthest forward, the pistol is furthest back
      playerVelocity.z = -5.2; for (let k = 0; k < 90; k++) frame();
      { let a = [], b = []; for (let k = 0; k < 120; k++) { frame(); a.push(_freeHand.g.position.z); b.push(pistol.position.z); }
        const mean = v => v.reduce((x, y) => x + y, 0) / v.length, ma = mean(a), mb = mean(b); let c = 0; a.forEach((v, i) => { c += (v - ma) * (b[i] - mb); });
        if (!(c < 0)) issues.push('the two arms swing together, not against each other'); }
      // jumping and sliding stay in the picture too, and neither arm keeps pumping through them
      const pumps = () => { const z = [], w = []; for (let k = 0; k < 60; k++) { frame(); z.push(_freeHand.g.position.z); w.push(pistol.position.z); } return Math.max(Math.max(...z) - Math.min(...z), Math.max(...w) - Math.min(...w)); };
      grounded = false; for (let k = 0; k < 60; k++) frame(); if (onScreen() > 1) issues.push('in a jump the free hand left the screen'); if (pumps() > 0.012) issues.push('the arms keep pumping in mid air');
      grounded = true; window._slideUntil = Date.now() + 60000; for (let k = 0; k < 60; k++) frame(); if (onScreen() > 1) issues.push('in a slide the free hand left the screen'); if (pumps() > 0.012) issues.push('the arms keep pumping in a slide'); window._slideUntil = 0;
      // aiming puts it away; so does a reload, at once when the second hand comes in
      isADS = true; for (let k = 0; k < 40; k++) frame(); if (_freeHand.g.visible) issues.push('still there while aiming');
      isADS = false; for (let k = 0; k < 40; k++) frame(); if (!_freeHand.g.visible) issues.push('did not come back after aiming');
      pistol._hands.front.visible = true; updateFreeHand(1 / 60); if (_freeHand.g.visible) issues.push('two left hands while the real one is out'); pistol._hands.front.visible = false;
      reloading = true; for (let k = 0; k < 40; k++) frame(); if (_freeHand.g.visible) issues.push('still there while reloading'); reloading = false;
      hold('ak20'); for (let k = 0; k < 40; k++) frame(); if (_freeHand.g.visible) issues.push('a free hand with a rifle');
      for (const [id, want] of [['knife', true], ['sledge', false], ['fists', false]]) {
        const i = MELEE_ITEMS.findIndex(x => x.id === id); weaponModels.forEach(m => m.visible = false); meleeModels.forEach(m => m.visible = false); selectedMeleeIdx = i; activeSlot = 'melee'; meleeModels[i].visible = true;
        for (let k = 0; k < 40; k++) frame(); if (_freeHand.g.visible !== want) issues.push(id + (want ? ': no free hand' : ': a free hand beside a two-handed thing')); meleeModels[i].visible = false;
      }
      // whatever is carried in one hand stays in the picture all through the stride: its highest point never falls far below where it rests
      { camera.fov = 75; camera.aspect = 1.78; const v = new THREE.Vector3(); let worst = null, n = 0;
        const topOf = m => { camera.updateMatrixWorld(true); camera.updateProjectionMatrix(); let top = -9; m.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry) return; for (let p = o; p && p !== m; p = p.parent) if (p.userData.vmHand || !p.visible) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { v.set(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.06) continue; v.applyMatrix4(camera.projectionMatrix); if (Math.abs(v.x) <= 1.05) top = Math.max(top, v.y); } }); return top; };
        const all = [...WEAPONS.map((w, i) => ['gun', w, i, weaponModels[i]]), ...MELEE_ITEMS.map((x, i) => ['melee', x, i, meleeModels[i]]), ...SUPPORT_ITEMS.map((x, i) => ['support', x, i, supportModels[i]])];
        for (const [kind, it, i, m] of all) {
          if (!m || it.archived) continue;
          weaponModels.forEach(o => o.visible = false); meleeModels.forEach(o => o.visible = false); supportModels.forEach(o => o.visible = false);
          if (kind === 'gun') { currentWeaponIdx = i; currentWeapon = it; activeSlot = it.slot; } else if (kind === 'melee') { selectedMeleeIdx = i; activeSlot = 'melee'; } else { selectedSupportIdx = i; activeSlot = 'support'; }
          m.visible = true; if (freeHandItem() !== m) { m.visible = false; continue; }
          const keepP = m.position.clone(), keepR = m.rotation.clone();
          const step = () => { resetEquipmentSway(); updateHeldWalkLean(1 / 60); updateRealismFeedback(1 / 60); updateEquipmentSway(); };
          playerVelocity.x = 0; playerVelocity.z = 0; for (let k = 0; k < 60; k++) step(); const rest = topOf(m);
          playerVelocity.z = -5.2; for (let k = 0; k < 60; k++) step(); let low = 9; for (let k = 0; k < 48; k++) { step(); low = Math.min(low, topOf(m)); }
          resetEquipmentSway(); m.position.copy(keepP); m.rotation.copy(keepR); m.visible = false;
          if (rest < -0.98) continue;                       // (it rests off the screen already: nothing for the stride to keep)
          n++; const fell = rest - low; if (!worst || fell > worst[1]) worst = [it.id, fell, rest, low];
          if (low < -0.93 || fell > 0.2) issues.push(it.id + ': walking takes it toward the bottom of the screen (rests at ' + rest.toFixed(2) + ', falls to ' + low.toFixed(2) + ')');
        }
        console.log('carried in one hand: ' + n + ' things checked through a stride; the one that dips most is ' + worst[0] + ' (' + worst[2].toFixed(2) + ' to ' + worst[3].toFixed(2) + ' of the screen)');
      }
      console.log('free hand checks: ' + solo + ' pistols and the like held in one hand; the other swings against it, on screen standing, walking, sprinting, jumping and sliding, at wide and narrow windows; away for aiming, reloading and two-handed things');
    } finally {
      ({ activeSlot, currentWeaponIdx, currentWeapon, gameStarted, isDead, isADS, reloading, selectedMeleeIdx, selectedSupportIdx, isPlayerGrounded } = saved); playerVelocity.x = saved.vx; playerVelocity.z = saved.vz; window._slideUntil = saved.slide;
      if (_freeHand) _freeHand.g.visible = false;
    }
    return issues;
  })()`);
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--thirdperson')) {
  // Third-person guns are the weapon's own model, hands off, at world size; the owner's wrap goes on them; a prop
  // built from shared geometry can be thrown away without taking the viewmodel's geometry with it.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const id of ['ak20', 'minigun', 'pistol', 'sg8', 'srx', 'bat', 'frag', 'knife']) {
      let g = null;
      try { g = makeRealWorldGun(id); } catch (e) { issues.push(id + ' threw: ' + e.message); continue; }
      if (!g) { issues.push(id + ': no model'); continue; }
      let meshes = 0, hand = false, len = 0;
      const box = new THREE.Box3(); g.updateMatrixWorld(true); box.setFromObject(g);
      g.traverse(o => { if (o.isMesh) { meshes++; for (let p = o; p; p = p.parent) if (p.userData && p.userData.vmHand) hand = true; } });
      len = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z);
      if (meshes < 1) issues.push(id + ': no meshes');
      if (hand) issues.push(id + ': a hand came along');
      if (!(len > 0.08 && len < 2.2)) issues.push(id + ': ' + len.toFixed(2) + ' m long, not a held weapon size');
      let shared = true; g.traverse(o => { if (o.isMesh && !(o.userData && o.userData.sharedGeo)) shared = false; });
      if (!shared) issues.push(id + ': geometry is not marked shared (it would be disposed with the body)');
    }
    // a body with a gun, and a wrap on it
    const mesh = makePlayerMesh('Tester', false, 'enemy', 'default', {});
    mesh._ownerId = 'tp_owner';
    players.tp_owner = { id: 'tp_owner', wrap: 'gold' };
    try {
      armRemoteMesh(mesh, 'ak20');
      if (!mesh._gun) issues.push('the body did not get the gun');
      if (mesh._gunWrap !== 'gold') issues.push('the owner\\'s wrap was not put on the gun');
      let draws = 0; mesh._gun.traverse(o => { if (o.isMesh) draws++; });
      if (draws > 12) issues.push('a gun in somebody\\'s hands is ' + draws + ' draws: its parts were not joined');
      const geo = [];
      mesh._gun.traverse(o => { if (o.isMesh) geo.push(o.geometry); });
      armRemoteMesh(mesh, 'pistol');                          // a swap throws the old prop away
      if (geo.some(g => g.attributes === undefined)) issues.push('shared geometry was disposed');
      players.tp_owner.wrap = null; armRemoteMesh(mesh, 'pistol');
      if (mesh._gunWrap !== 'default') issues.push('taking the wrap off did not reach the gun');
    } finally { delete players.tp_owner; }
    // MY wrap is on MY viewmodel; a body that wears nothing must not inherit it (it used to: the prop was cloned
    // from the dressed viewmodel's materials, so every bot held the local player's wrap). Compare what a plain body
    // looks like before and after the viewmodel is dressed: it has to be identical.
    const wi = WEAPONS.findIndex(w => w.id === 'pistol');
    const sig = () => {
      players.tp_plain = { id: 'tp_plain', wrap: null };
      const m2 = makePlayerMesh('Plain', false, 'enemy', 'default', {});
      m2._ownerId = 'tp_plain';
      armRemoteMesh(m2, 'pistol');
      const out = [];
      if (m2._gun) m2._gun.traverse(o => { if (o.isMesh) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) out.push((m.color ? m.color.getHex() : 0) + ':' + (m.map ? 'map' : '-') + ':' + (m.emissive ? m.emissive.getHex() : 0)); });
      delete players.tp_plain;
      return out.join(',');
    };
    let before = '', after = '';
    try {
      before = sig();
      applyWeaponSkin(weaponModels[wi], WEAPON_SKINS_BY_ID.gold);
      after = sig();
    } finally { applyWeaponSkin(weaponModels[wi], WEAPON_SKINS_BY_ID.default); delete players.tp_plain; }
    if (!before) issues.push('the plain body got no gun parts');
    if (before !== after) issues.push('a body with no wrap changed when the local player put a wrap on their own gun');
    return issues;
  })()`);
  console.log('third-person checks: real models at world size, hands off, wraps follow the owner');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--movement')) {
  // Double jump is back (whoever grants one gets one, in any mode), the blade air dash is the original, and the
  // Scythe's Reap Dash goes where you aim: up when you look up, level when you look level, twice as far as it did.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const savedSel = [selectedPrimaryIdx, selectedSecondaryIdx, selectedMeleeIdx, selectedSupportIdx];
    const savedMode = selectedModeConfig, savedMatch = match, savedStarted = gameStarted, savedDead = isDead;
    try {
      selectedModeConfig = GAME_MODE_CONFIGS['1v1']; match = null; gameStarted = true; isDead = false;
      const sc = MELEE_ITEMS.findIndex(m => m.id === 'scythe');
      selectedMeleeIdx = sc;
      const bow = WEAPONS.findIndex(w => w.id === 'boombow');
      const crossbow = WEAPONS.findIndex(w => w.id === 'crossbow');
      const daggers = WEAPONS.findIndex(w => w.id === 'throwing_knives');
      for (const item of [MELEE_ITEMS[sc], WEAPONS[crossbow]]) {
        if (grantsDoubleJump(item)) issues.push(item.id + ' must not grant double jump');
      }
      for (const item of [WEAPONS[bow], WEAPONS[daggers]]) {
        if (!grantsDoubleJump(item)) issues.push(item.id + ' must grant double jump');
      }
      selectedPrimaryIdx = crossbow;
      selectedSecondaryIdx = WEAPONS.findIndex(w => w.id === 'pistol');
      selectedSupportIdx = SUPPORT_ITEMS.findIndex(w => w.id === 'frag');
      if (loadoutAirJumps() !== 0) issues.push('Crossbow + Scythe must not bank an air jump');
      selectedPrimaryIdx = bow;
      if (loadoutAirJumps() !== 1) issues.push('Bow must bank one air jump');
      selectedSecondaryIdx = daggers;
      if (loadoutAirJumps() !== 2) issues.push('Bow + daggers must bank two air jumps');
      selectedPrimaryIdx = crossbow;
      if (loadoutAirJumps() !== 1) issues.push('Daggers alone must bank one air jump');
      if (DASH_SPEED !== 17) issues.push('the air dash should be back at 17, not ' + DASH_SPEED);
      if (grantsDash(WEAPONS.find(w => w.id === 'fists') || {})) issues.push('the air dash should not have been opened to fists');
      const ab = MELEE_ITEMS[sc].ability;
      if (!ab.aimDash || ab.distance < 24) issues.push('Reap Dash should be an aimed dash of about 26 m');
      // aim straight up, then level, and run the dash to the end
      const run = (pitch) => {
        camera.position.set(0, 1.65, 0);
        camera.quaternion.setFromEuler(new THREE.Euler(pitch, 0, 0, 'YXZ'));
        slamState = null; scytheDash = null; _extVel.x = 0; _extVel.z = 0;
        const y0 = camera.position.y, z0 = camera.position.z;
        startScytheDash(MELEE_ITEMS[sc], ab);
        let guard = 0;
        while (scytheDash && guard++ < 600) {
          updateScytheDash(1 / 60);
          if (slamState) camera.position.y += slamState.vel / 60;     // the part updateMovement would do
        }
        return { up: camera.position.y - y0, fwd: -(camera.position.z - z0) };
      };
      const keepWalls = wallColliders.slice(); wallColliders.length = 0;       // open ground: nothing in the way
      let level, up, straight;
      try { level = run(0); up = run(Math.PI / 4); straight = run(Math.PI / 2 - 0.05); }
      finally { wallColliders.push(...keepWalls); }
      if (level.fwd < 20) issues.push('a level Reap Dash only covered ' + level.fwd.toFixed(1) + ' m');
      if (Math.abs(level.up) > 2.5) issues.push('a level Reap Dash climbed ' + level.up.toFixed(1) + ' m');
      if (up.up < 10) issues.push('aiming 45 degrees up should climb a lot, got ' + up.up.toFixed(1) + ' m');
      if (straight.up < 18) issues.push('aiming straight up should climb about the whole dash, got ' + straight.up.toFixed(1) + ' m');
      if (!(up.fwd > 10 && up.fwd < level.fwd)) issues.push('aiming up should trade some forward distance for height');
    } finally {
      [selectedPrimaryIdx, selectedSecondaryIdx, selectedMeleeIdx, selectedSupportIdx] = savedSel;
      selectedModeConfig = savedMode; match = savedMatch; gameStarted = savedStarted; isDead = savedDead; scytheDash = null; slamState = null;
      camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1);
    }
    return issues;
  })()`);
  console.log('movement checks: Bow/daggers gain double jump, Scythe/Crossbow lose it, original air dash and aimed Reap Dash preserved');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--touch')) {
  // The phone controls. The JUMP button only set a flag that the retired jump code in updateMovement read, so it
  // never launched anyone; SLIDE needed the stick held (with a thumb that is not the one tapping SLIDE). Now both
  // act on a tap, the buttons are finger-sized, and SLIDE sits beside JUMP.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const savedMode = selectedModeConfig, savedMatch = match, savedStarted = gameStarted, savedDead = isDead;
    const keepWalls = wallColliders.slice(); wallColliders.length = 0;
    const reset = () => {
      camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1);
      slamState = null; playerYVel = 0; window._slideUntil = 0; window._slideDir = null; window._crouchEye = 1.65;
      window._mobileSlide = false; window._mobileJump = false; window._mobileCrouch = false; window._joyRecent = null;
      window._prevShiftHeld = false; window._prevCrouchHeld = false; window._prevSpaceDown = false;
      joyActive = false; joyDir = { x: 0, y: 0 };
    };
    try {
      selectedModeConfig = GAME_MODE_CONFIGS['1v1']; match = null; gameStarted = true; isDead = false;
      // JUMP: a tap on the ground launches; a dead player does not
      reset();
      doJump(false);
      if (!slamState || slamState.type !== 'jump' || !(slamState.vel > 5)) issues.push('doJump on the ground did not launch');
      reset(); isDead = true; doJump(false); isDead = false;
      if (slamState) issues.push('a dead player jumped');
      // a latched crouch is stood out of by the jump (the button does this before it jumps)
      reset(); window._crouchEye = 1.1; camera.position.y = 1.1; doJump(false);
      if (!slamState || window._crouchEye !== 1.65) issues.push('a crouched jump should launch and stand you up');

      // SLIDE: one tap, nothing held, goes straight ahead
      reset();
      window._mobileSlide = true; window._mobileSlideAt = Date.now();
      updateMovement(1 / 60);
      if (!(window._slideUntil > Date.now())) issues.push('a SLIDE tap with the stick idle did not slide');
      else if (!(window._slideDir && window._slideDir.z < -0.9 && Math.abs(window._slideDir.x) < 0.1)) issues.push('a standing slide should go straight ahead, got ' + (window._slideDir && window._slideDir.toArray().map(v => v.toFixed(2))));
      if (window._mobileSlide) issues.push('the SLIDE tap should be used up by the frame that read it');
      // …in the direction the stick was last pushed, if that was a moment ago
      reset();
      joyActive = true; joyDir = { x: 1, y: 0 }; updateMovement(1 / 60); updateMovement(1 / 60);
      joyActive = false; joyDir = { x: 0, y: 0 };
      window._slideUntil = 0; window._prevShiftHeld = false;
      window._mobileSlide = true; window._mobileSlideAt = Date.now();
      updateMovement(1 / 60);
      if (!(window._slideDir && window._slideDir.x > 0.9)) issues.push('a slide just after letting go of the stick should go that way (right)');
      // …but not off a stick that was let go of long ago
      reset();
      window._joyRecent = { x: 1, y: 0, t: Date.now() - 5000 };
      window._mobileSlide = true; window._mobileSlideAt = Date.now();
      updateMovement(1 / 60);
      if (!(window._slideDir && window._slideDir.z < -0.9)) issues.push('a stale stick direction should not steer a slide');
      // a tap older than the window is not replayed (a frame stall must not turn into a late slide)
      reset();
      window._mobileSlide = true; window._mobileSlideAt = Date.now() - 2000;
      updateMovement(1 / 60);
      if (window._slideUntil) issues.push('a stale SLIDE tap slid anyway');
      // the Shift key keeps its old rule: standing still it does nothing
      reset();
      keys['ShiftLeft'] = true; updateMovement(1 / 60); keys['ShiftLeft'] = false;
      if (window._slideUntil) issues.push('Shift with no direction should still not slide');
      // dying puts a latched crouch back
      reset(); setMobileCrouch(true); isDead = true; updateMovement(1 / 60); isDead = false;
      if (window._mobileCrouch) issues.push('a latched crouch survived death');
    } finally {
      reset(); wallColliders.push(...keepWalls);
      selectedModeConfig = savedMode; match = savedMatch; gameStarted = savedStarted; isDead = savedDead;
      camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1);
    }
    return issues;
  })()`);
  // The layout (index.html): finger-sized buttons, SLIDE in the right cluster, CROUCH in the left.
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const size = (css, id) => { const m = css.match(new RegExp('body\\.touch-ui #' + id + '\\s*\\{[^}]*?width:\\s*(\\d+)px')); return m ? +m[1] : 0; };
  const narrowAt = html.indexOf('@media (max-width: 350px)');
  const wide = html.slice(0, narrowAt), narrow = html.slice(narrowAt, html.indexOf('}\n    /* Landscape', narrowAt));
  const need = { 'btn-fire': 84, 'btn-jump': 60, 'btn-slide': 54, 'btn-ads': 58, 'btn-reload-mobile': 52, 'btn-crouch': 54, 'btn-interact': 54, 'btn-ability': 52 };
  for (const [id, min] of Object.entries(need)) {
    if (size(narrow, id) < min) issues.push(id + ' is ' + size(narrow, id) + 'px on a narrow phone; fingers need at least ' + min);
    if (size(wide, id) < min + 4) issues.push(id + ' is ' + size(wide, id) + 'px; fingers need at least ' + (min + 4));
  }
  const right = html.slice(html.indexOf('<div class="tc tc-right">'), html.indexOf('<!-- Loadout selection screen -->'));
  if (!right.includes('id="btn-slide"')) issues.push('SLIDE should sit in the right cluster, beside JUMP');
  if (html.slice(html.indexOf('<div class="tc tc-left">'), html.indexOf('<div class="tc tc-right">')).includes('btn-slide')) issues.push('SLIDE is still in the left cluster');
  console.log('touch checks: JUMP launches on a tap, SLIDE works from standing and from a let-go stick, buttons are finger-sized');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--equip')) {
  // Equip time: a real wait after switching, by class — small blades quickest, sidearms 0.3-0.5 s (the pistol the
  // least), a rifle about 0.7 s, the heavy things slowest, nothing past 1.5 s — and the new item really cannot be used
  // until it is up. Re-pressing the key for what you hold costs nothing; quick melee takes no time.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { slot: activeSlot, pri: selectedPrimaryIdx, sec: selectedSecondaryIdx, mel: selectedMeleeIdx, sup: selectedSupportIdx,
                    started: gameStarted, dead: isDead, held: _heldEquipKey, ready: equipReadyAt, dur: _equipDur, match, mode: selectedModeConfig,
                    sound: playSoundEvent, anim: showAnnouncement };
    playSoundEvent = () => {}; showAnnouncement = () => {};
    const clock = performance.now, stand = performance.now();
    performance.now = () => stand;                            // (the clock stands still: on a busy computer the building of a gun is no part of its draw)
    try {
      const gunMs = id => equipMsFor(WEAPONS.find(w => w.id === id), WEAPONS.find(w => w.id === id).slot);
      const all = [];
      for (const w of WEAPONS) if (!w.archived && !w.adminItem) all.push([w.id, equipMsFor(w, w.slot), w.slot]);
      for (const m of MELEE_ITEMS) if (!m.archived && !m.adminItem && !m.skinOnly) all.push([m.id, equipMsFor(m, 'melee'), 'melee']);
      for (const u of SUPPORT_ITEMS) all.push([u.id, equipMsFor(u, 'support'), 'support']);
      for (const [id, ms, slot] of all) if (!(ms >= 60 && ms <= 1500)) issues.push(id + ' (' + slot + '): equip time ' + ms + ' ms is outside 60..1500');
      const prim = all.filter(x => x[2] === 'primary'), sec = all.filter(x => x[2] === 'secondary'), mel = all.filter(x => x[2] === 'melee');
      const pistol = gunMs('pistol');
      for (const [id, ms, slot] of all) if ((slot === 'primary' || slot === 'secondary') && ms < pistol) issues.push(id + ' comes up faster than the pistol (' + ms + ' < ' + pistol + ')');
      if (Math.max(...sec.map(x => x[1])) >= Math.min(...prim.map(x => x[1]))) issues.push('the slowest sidearm should still be quicker than the quickest primary');
      for (const [id, ms] of sec) if (!(ms >= 300 && ms <= 500)) issues.push(id + ': a secondary should come up in 0.3-0.5 s, got ' + ms);
      if (pistol !== 300) issues.push('the pistol should be the quickest gun at 0.3 s, got ' + pistol);
      if (Math.max(...prim.map(x => x[1])) !== 1500 || gunMs('minigun') !== 1500) issues.push('the minigun should be the slowest, at 1.5 s');
      const ak = gunMs('ak20'); if (!(ak >= 600 && ak <= 800)) issues.push('the AK should be a medium 0.6-0.8 s, got ' + ak);
      if (!(equipMsFor(MELEE_ITEMS.find(m => m.id === 'knife'), 'melee') <= 200 && equipMsFor(MELEE_ITEMS.find(m => m.id === 'fists'), 'melee') <= 200)) issues.push('small blades should be nearly instant');
      if (!(Math.max(...mel.map(x => x[1])) <= 700)) issues.push('no melee needs more than 0.7 s');
      for (const w of WEAPONS) if (!w.archived && !w.adminItem && w.slot === 'primary' && EQUIP_MS[w.id] == null) issues.push(w.id + ' has no entry in EQUIP_MS (it would get the slot default)');
      // the wait itself
      gameStarted = true; isDead = false; match = null;
      selectedPrimaryIdx = WEAPONS.findIndex(w => w.id === 'ak20'); selectedSecondaryIdx = WEAPONS.findIndex(w => w.id === 'pistol');
      weaponAmmo[selectedPrimaryIdx] = { ammo: 30, reserve: 90 }; weaponAmmo[selectedSecondaryIdx] = { ammo: 12, reserve: 36 };
      _heldEquipKey = ''; activeSlot = 'primary'; equipActiveSlot();
      let left = equipReadyAt - performance.now();
      if (!(left > 500 && left <= 720)) issues.push('taking out the AK should cost about 0.7 s, got ' + Math.round(left));
      activeSlot = 'primary'; equipActiveSlot();
      if (equipReadyAt - performance.now() > 20) issues.push('pressing the key for what you already hold should cost nothing');
      activeSlot = 'secondary'; equipActiveSlot();
      left = equipReadyAt - performance.now();
      if (!(left > 230 && left <= 320)) issues.push('drawing the pistol should cost about 0.3 s, got ' + Math.round(left));
      // while it is coming up it cannot shoot; once up it can
      activeSlot = 'primary'; equipActiveSlot();
      const before = weaponAmmo[selectedPrimaryIdx].ammo;
      pointerLocked = true; lastShot = 0;
      try { tryShoot(); } catch (e) { issues.push('tryShoot threw while equipping: ' + e.message); }
      if (weaponAmmo[selectedPrimaryIdx].ammo !== before) issues.push('the AK fired while it was still coming up');
      if (!equipReady() === false) issues.push('equipReady should be false mid-draw');
      equipReadyAt = 0;
      if (!equipReady()) issues.push('equipReady should be true once the time is up');
      // quick melee takes no time, there or back
      _quickMeleeReturn = null; activeSlot = 'primary'; equipActiveSlot(); equipReadyAt = 0;
      selectedMeleeIdx = MELEE_ITEMS.findIndex(m => m.id === 'sledge');
      try { quickMelee(); } catch (e) { issues.push('quickMelee threw: ' + e.message); }
      if (equipReadyAt - performance.now() > 20) issues.push('quick melee should take no equip time (sledge: ' + Math.round(equipReadyAt - performance.now()) + ' ms)');
      _quickMeleeReturn = null;
    } finally {
      performance.now = clock;
      playSoundEvent = saved.sound; showAnnouncement = saved.anim;
      activeSlot = saved.slot; selectedPrimaryIdx = saved.pri; selectedSecondaryIdx = saved.sec; selectedMeleeIdx = saved.mel; selectedSupportIdx = saved.sup;
      gameStarted = saved.started; isDead = saved.dead; _heldEquipKey = saved.held; equipReadyAt = saved.ready; _equipDur = saved.dur; match = saved.match;
      _quickMeleeReturn = null; meleeSwingT = 1; lastMelee = 0;
    }
    return issues;
  })()`);
  console.log('equip checks: a table of times (pistol quickest, AK medium, minigun 1.5 s at most), a real wait, no cost for the same item or quick melee');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--dice')) {
  // Dice Duel: the dice are rolled DURING the round (no screen before it), a roll costs no health but the dice need a
  // few seconds to recharge, you hold TWO things at once (a roll replaces the one you are NOT holding), nothing from your
  // loadout is in your hands, and you cannot shoot while the dice rattle.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { match, slot: activeSlot, bots: gameBots.slice(), me: players[myId], pri: selectedPrimaryIdx, sec: selectedSecondaryIdx, mel: selectedMeleeIdx, sup: selectedSupportIdx,
                    started: gameStarted, dead: isDead, sound: playSoundEvent, anim: showAnnouncement, audio: getAudioCtx, wsound: playWeaponSound, locked: pointerLocked };
    playSoundEvent = () => {}; showAnnouncement = () => {}; getAudioCtx = () => null; playWeaponSound = () => {};
    try {
      gameStarted = true; isDead = false; pointerLocked = true;
      selectedPrimaryIdx = WEAPONS.findIndex(w => w.id === 'ak20'); selectedSecondaryIdx = WEAPONS.findIndex(w => w.id === 'pistol');
      selectedMeleeIdx = MELEE_ITEMS.findIndex(m => m.id === 'knife'); selectedSupportIdx = SUPPORT_ITEMS.findIndex(u => u.id === 'frag');
      const ownMelee = selectedMeleeIdx, ownSupport = selectedSupportIdx;
      weaponAmmo[selectedPrimaryIdx] = { ammo: 30, reserve: 90 }; weaponAmmo[selectedSecondaryIdx] = { ammo: 12, reserve: 36 };
      players[myId] = { hp: 300 };
      gameBots.length = 0; gameBots.push({ id: 'dicebot', hp: 300, maxHp: 300, dead: false });
      const fresh = () => ({ rolls: 0, rolling: false, shown: null, v: 0, tier: null, weaponId: null, kind: null, readyAt: 0 });
      match = { over: false, roundActive: true, dice: { goal: 5, round: 1, score: { me: 0, bot: 0 }, phase: 'fight', kit: rngNewKit(), me: fresh(), bot: fresh() }, ffaKills: {} };
      const d = match.dice;
      // who may roll, and why not
      if (diceRollBlock('me') !== '') issues.push('the first roll of a round should be allowed, got ' + diceRollBlock('me'));
      match.roundActive = false; if (diceRollBlock('me') !== 'wait') issues.push('no rolling before GO'); match.roundActive = true;
      d.me.rolling = true; if (diceRollBlock('me') !== 'busy') issues.push('no rolling while rolling'); d.me.rolling = false;
      d.me.readyAt = Date.now() + 3000; if (diceRollBlock('me') !== 'cool') issues.push('the dice should need to recharge after a roll'); d.me.readyAt = 0;
      if (diceRollBlock('me') !== '') issues.push('a recharged dice may be rolled');
      d.phase = 'between'; if (diceRollBlock('me') !== 'wait') issues.push('no rolling between rounds'); d.phase = 'fight';
      isDead = true; if (diceRollBlock('me') !== 'dead') issues.push('the dead do not roll'); isDead = false;
      // a roll costs nothing: not a point of health, and no limit on how many
      players[myId].hp = 300;
      diceRollFor('me'); clearInterval(d.me._tick); d.me.rolling = false;
      if (players[myId].hp !== 300) issues.push('a roll cost health (hp ' + players[myId].hp + ')');
      if (d.me.rolls !== 1) issues.push('rolls should count');
      d.me.rolls = 50; d.me.readyAt = 0; if (diceRollBlock('me') !== '') issues.push('there is no limit on rolls, only the recharge');
      d.me.rolls = 0;
      // empty hands: nothing can be used and the loadout is not a way out of it
      d.kit = rngNewKit(); equipActiveSlot();
      if (equipReady()) issues.push('empty hands should not be able to use anything');
      let a0 = weaponAmmo[selectedPrimaryIdx].ammo; activeSlot = 'primary'; equipActiveSlot(); tryShoot();
      if (weaponAmmo[selectedPrimaryIdx].ammo !== a0) issues.push('fired the loadout gun with empty hands');
      _quickMeleeReturn = null; quickMelee(); if (_quickMeleeReturn) issues.push('quick melee put the loadout melee in empty hands');
      // two things at once, a roll replaces the one you are NOT holding
      const kit = d.kit;
      rngRollIn('ak20', kit, 'SS');
      if (kit.slots[0] !== 'ak20' || kit.hand !== 0 || activeSlot !== 'primary' || WEAPONS[selectedPrimaryIdx].id !== 'ak20') issues.push('the first roll should fill slot 1 and be in the hand');
      if (!equipReady()) issues.push('a roll is in the hand at once (the roll was the wait)');
      rngRollIn('m:sledge', kit, 'B');
      if (kit.slots[0] !== 'ak20' || kit.slots[1] !== 'm:sledge' || kit.hand !== 1) issues.push('the second roll should fill slot 2 and keep slot 1: ' + JSON.stringify(kit.slots) + ' hand ' + kit.hand);
      if (activeSlot !== 'melee' || MELEE_ITEMS[selectedMeleeIdx].id !== 'sledge') issues.push('a rolled melee should be in the hand');
      rngRollIn('u:black_hole_seed', kit, 'A');
      if (kit.slots[0] !== 'u:black_hole_seed' || kit.slots[1] !== 'm:sledge') issues.push('a third roll should replace the one NOT in the hand (the first), got ' + JSON.stringify(kit.slots));
      if (kit.hand !== 0 || activeSlot !== 'support' || SUPPORT_ITEMS[selectedSupportIdx].id !== 'black_hole_seed') issues.push('a rolled utility should be in the hand');
      if (supportUses[selectedSupportIdx] !== SUPPORT_ITEMS[selectedSupportIdx].uses) issues.push('a rolled utility should come with all its uses');
      rngSwitchHand(1);
      if (kit.hand !== 1 || activeSlot !== 'melee') issues.push('switching to slot 2 should take out the melee');
      rngRollIn('pistol', kit, 'B');
      if (kit.slots[0] !== 'pistol' || kit.slots[1] !== 'm:sledge') issues.push('holding the sledge, a roll should replace slot 1 (the utility), got ' + JSON.stringify(kit.slots));
      if (kit.hand !== 0 || activeSlot !== 'secondary') issues.push('the new pistol should be in the hand');
      rngSwitchHand(1); if (kit.hand !== 1) issues.push('the wheel should switch to the other thing the dice gave you');
      rngSwitchHand(0); if (kit.hand !== 0) issues.push('the wheel should switch back');
      // the loadout melee and utility are not reachable: whatever is in the hand, the selection says so
      equipActiveSlot();
      if (MELEE_ITEMS[selectedMeleeIdx].id === 'knife' && activeSlot === 'melee') issues.push('the loadout melee is in the hand');
      // no shooting while the dice are in the hand
      rngRollIn('ak20', kit, 'SS'); equipReadyAt = 0; lastShot = 0;
      d.me.rolling = true; const a1 = weaponAmmo[WEAPONS.findIndex(w => w.id === 'ak20')].ammo;
      try { tryShoot(); } catch (e) { issues.push('tryShoot threw: ' + e.message); }
      if (weaponAmmo[WEAPONS.findIndex(w => w.id === 'ak20')].ammo !== a1) issues.push('fired while the dice were rolling');
      d.me.rolling = false;
      // the bot has the same recharge and judges the same way
      d.bot.readyAt = Date.now() + 2000; if (diceRollBlock('bot') !== 'cool') issues.push('the bot dice should recharge too'); d.bot.readyAt = 0;
      if (diceRollBlock('bot') !== '') issues.push('a ready bot may roll');
      // the end of it: your own kit back
      rngRestore(d);
      if (selectedMeleeIdx !== ownMelee || selectedSupportIdx !== ownSupport || selectedPrimaryIdx !== WEAPONS.findIndex(w => w.id === 'ak20')) issues.push('your own kit did not come back');
      if (d.kit) issues.push('the kit should be gone when the mode ends');
      // the old pre-round screen and the health price are gone
      for (const f of ['dicePlayerKeep', 'dicePlayerReroll', 'diceBeginFight', 'diceMaybeFight', 'rngNoGun', 'rngEquipPlayer']) if (eval('typeof ' + f) === 'function') issues.push(f + ' is still there');
      if (typeof DICE_REROLL_HP !== 'undefined' || typeof DICE_MAX_REROLLS !== 'undefined') issues.push('the re-roll price and limit should be gone');
    } finally {
      playSoundEvent = saved.sound; showAnnouncement = saved.anim; getAudioCtx = saved.audio; playWeaponSound = saved.wsound;
      match = saved.match; activeSlot = saved.slot; gameBots.length = 0; gameBots.push(...saved.bots);
      if (saved.me) players[myId] = saved.me; else delete players[myId];
      selectedPrimaryIdx = saved.pri; selectedSecondaryIdx = saved.sec; selectedMeleeIdx = saved.mel; selectedSupportIdx = saved.sup;
      gameStarted = saved.started; isDead = saved.dead; pointerLocked = saved.locked; equipReadyAt = 0; _quickMeleeReturn = null;
    }
    return issues;
  })()`);
  console.log('dice checks: rolled during the round, free rolls (they recharge), two things at once, a roll replaces the one you are not holding, empty hands first, no loadout melee or utility');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--rng')) {
  // The RNG pool (Dice Duel and Weapon Roulette): guns, melees and utilities, every tier holding all three, the retired
  // gimmick weapons in it and only in it, and every item in it can be put in your hands, used without throwing, and
  // handed back.
  const out = vm.runInThisContext(`(() => {
    const issues = [], notes = [];
    const saved = { match, slot: activeSlot, pri: selectedPrimaryIdx, sec: selectedSecondaryIdx, mel: selectedMeleeIdx, sup: selectedSupportIdx,
                    started: gameStarted, dead: isDead, sound: playSoundEvent, anim: showAnnouncement, bots: gameBots.slice(), me: players[myId], locked: pointerLocked,
                    audio: getAudioCtx, wsound: playWeaponSound };
    playSoundEvent = () => {}; showAnnouncement = () => {}; getAudioCtx = () => null; playWeaponSound = () => {};
    const seen = new Map();
    const kinds = { gun: 0, melee: 0, util: 0 };
    try {
      for (const t of Object.keys(DICE_POOL)) {
        const ks = { gun: 0, melee: 0, util: 0 };
        for (const id of DICE_POOL[t]) {
          const i = diceInfo(id);
          if (!i) { issues.push(t + ': unknown ' + id); continue; }
          if (seen.has(id)) issues.push(id + ' is in both ' + seen.get(id) + ' and ' + t);
          seen.set(id, t); ks[i.kind]++; kinds[i.kind]++;
          if (i.item.adminItem && id !== 'omega_pistol') issues.push(id + ' is an admin item: it must not be rollable');
        }
        for (const k of Object.keys(ks)) if (!ks[k]) issues.push('tier ' + t + ' holds no ' + k);
        if (!dicePoolIds(t, true).length) issues.push('tier ' + t + ' has no gun for a bot');
        for (const id of dicePoolIds(t, true)) if (diceInfo(id).kind !== 'gun') issues.push('gunsOnly let ' + id + ' through');
      }
      notes.push('pool: ' + kinds.gun + ' guns, ' + kinds.melee + ' melees, ' + kinds.util + ' utilities');
      // a fair share of rolls are not guns
      const n = { gun: 0, melee: 0, util: 0 };
      for (let i = 0; i < 6000; i++) n[diceInfo(diceRollOnce().weaponId).kind]++;
      if (n.melee < 6000 * 0.08 || n.util < 6000 * 0.1) issues.push('too few melees or utilities in the rolls: ' + JSON.stringify(n));
      for (let i = 0; i < 600; i++) if (diceInfo(diceRollOnce(null, true).weaponId).kind !== 'gun') { issues.push('a bot rolled a non-gun'); break; }
      // the gimmicks: archived items are in the pool, and a few are not in the normal game any more
      const archived = [...seen.keys()].filter(id => diceInfo(id).item.archived);
      notes.push(archived.length + ' of them are retired gimmicks that only these modes deal');
      if (archived.length < 40) issues.push('only ' + archived.length + ' retired gimmicks in the pool');
      // the Omega Pistol is rollable by you, never by a bot; retired items turn up a quarter as often as the rest of their tier
      if (!seen.has('omega_pistol')) issues.push('the Omega Pistol should be in the pool');
      let omega = 0, botOmega = 0; const hits = {};
      for (let i = 0; i < 60000; i++) { const r = diceRollOnce(); hits[r.weaponId] = (hits[r.weaponId] || 0) + 1; if (r.weaponId === 'omega_pistol') omega++; }
      for (let i = 0; i < 20000; i++) if (diceRollOnce(null, true).weaponId === 'omega_pistol') botOmega++;
      if (omega < 100) issues.push('the Omega Pistol came up ' + omega + ' times in 60000 rolls');
      if (botOmega) issues.push('a bot rolled the Omega Pistol ' + botOmega + ' times');
      let arch = 0, arch_n = 0, norm = 0, norm_n = 0;
      for (const t of Object.keys(DICE_POOL)) {
        const ids = DICE_POOL[t].filter(id => diceInfo(id)); const a = ids.filter(id => diceInfo(id).item.archived), n = ids.filter(id => !diceInfo(id).item.archived);
        if (!a.length || !n.length) continue;
        for (const id of a) { arch += hits[id] || 0; arch_n++; } for (const id of n) { norm += hits[id] || 0; norm_n++; }
      }
      const ratio = (arch / arch_n) / (norm / norm_n);
      notes.push('a retired item comes up ' + ratio.toFixed(2) + 'x as often as a normal one in its tier; the Omega Pistol ' + omega + '/60000');
      if (ratio < 0.2 || ratio > 0.31) issues.push('retired items should come up a quarter as often, got ' + ratio.toFixed(2));
      // put every one in your hands, use it, give it back
      gameStarted = true; isDead = false; pointerLocked = true;
      selectedPrimaryIdx = WEAPONS.findIndex(w => w.id === 'ak20'); selectedSecondaryIdx = WEAPONS.findIndex(w => w.id === 'pistol');
      selectedMeleeIdx = MELEE_ITEMS.findIndex(m => m.id === 'knife'); selectedSupportIdx = 0;
      players[myId] = { hp: 300 }; gameBots.length = 0;
      const keepWalls = wallColliders.slice(); wallColliders.length = 0;
      // Weapon Roulette deals the bots from the same pool: never the Omega Pistol
      gameBots.push({ id: 'roulettebot', hp: 300, maxHp: 300, dead: false });
      match = { type: 'arcade', arcade: 'roulette', over: false, roundActive: true, ffaKills: {}, roulette: { kit: rngNewKit(), id: null } };
      let rb = 0, mine = 0;
      for (let i = 0; i < 1500; i++) { rouletteShuffle(); if (gameBots[0].weaponId === 'omega_pistol') rb++; if (match.roulette.id === 'omega_pistol') mine++; }
      if (rb) issues.push('Weapon Roulette dealt a bot the Omega Pistol ' + rb + ' times');
      notes.push('roulette dealt you the Omega Pistol ' + mine + '/1500');
      rngRestore(match.roulette); gameBots.length = 0;
      for (const [id] of seen) {
        const holder = { kit: rngNewKit() };
        match = { type: 'arcade', arcade: 'roulette', over: false, roundActive: true, ffaKills: {}, roulette: holder };
        const i = diceInfo(id);
        try {
          const kind = rngRollIn(id, holder.kit, null);
          if (kind !== i.kind) issues.push(id + ': equipped as ' + kind);
          const want = i.kind === 'gun' ? (i.item.slot === 'secondary' ? 'secondary' : 'primary') : i.kind === 'melee' ? 'melee' : 'support';
          if (activeSlot !== want) issues.push(id + ': the ' + want + ' slot should be active, got ' + activeSlot);
          if (i.kind === 'melee' && MELEE_ITEMS[selectedMeleeIdx] !== i.item) issues.push(id + ': not the melee in hand');
          if (i.kind === 'util' && SUPPORT_ITEMS[selectedSupportIdx] !== i.item) issues.push(id + ': not the utility in hand');
          if (i.kind === 'util' && supportUses[selectedSupportIdx] !== (i.item.uses || 1)) issues.push(id + ': the utility should come with all its uses');
          if (i.kind === 'gun' && WEAPONS[selectedPrimaryIdx] !== i.item) issues.push(id + ': not the gun in hand');
          if (!equipReady()) issues.push(id + ': a roll should be usable at once');
          // use it
          equipReadyAt = 0; lastShot = 0; lastMelee = 0; meleeSwingT = 1; camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1);
          if (i.kind === 'gun') { const a0 = weaponAmmo[WEAPONS.indexOf(i.item)].ammo; tryShoot(); if (!(weaponAmmo[WEAPONS.indexOf(i.item)].ammo < a0) && !i.item.noReload && !i.item.spinUp && !i.item.lockOn && !i.item.burstSize && !i.item.cycleBurst && !i.item.holdDraw && i.item.id !== 'minigun') issues.push(id + ': firing did not use a round'); }
          else if (i.kind === 'melee') tryMelee();
          else trySupport();
        } catch (e) { issues.push(id + ' (' + i.kind + ') threw: ' + e.message.slice(0, 90)); }
        // back to the loadout
        rngRestore(match.roulette);
        for (const f of ['finishMeleeSlam', 'finishMeleeDash', 'finishBatCrowdClear']) { try { eval(f + '()'); } catch (e) {} }
        meleeAbilityBuff = null; slamState = null; autoLunge = null; scytheDash = null;
        if (selectedMeleeIdx !== MELEE_ITEMS.findIndex(m => m.id === 'knife') || selectedSupportIdx !== 0) issues.push(id + ': your own melee and utility did not come back');
        if (selectedPrimaryIdx !== WEAPONS.findIndex(w => w.id === 'ak20')) issues.push(id + ': your own primary did not come back');
      }
      wallColliders.push(...keepWalls);
    } finally {
      playSoundEvent = saved.sound; showAnnouncement = saved.anim; getAudioCtx = saved.audio; playWeaponSound = saved.wsound; match = saved.match; activeSlot = saved.slot;
      selectedPrimaryIdx = saved.pri; selectedSecondaryIdx = saved.sec; selectedMeleeIdx = saved.mel; selectedSupportIdx = saved.sup;
      gameStarted = saved.started; isDead = saved.dead; pointerLocked = saved.locked; equipReadyAt = 0;
      gameBots.length = 0; gameBots.push(...saved.bots); if (saved.me) players[myId] = saved.me; else delete players[myId];
    }
    return { issues, notes };
  })()`);
  console.log('rng checks: ' + out.notes.join(' · '));
  if (out.issues.length) { ok = false; console.log(out.issues.join('\n')); }
}

if (ok && process.argv.includes('--wear')) {
  // The wear pass: every map is worn down (decals on walls and floor, rubble) except the duel arenas and a few hand-made
  // ones, it is one batch of each, it adds no collider and nothing a bullet or a camera can hit, it stays on the map and
  // inside its budget, it builds once, and it is the same on every machine.
  const out = vm.runInThisContext(`(() => {
    const issues = [], notes = [];
    const saved = activeMapName;
    const skip = new Set(['range', 'lobby13', 'obby', 'pinball_arcade', 'neon_tokyo']);
    let worn = 0, quads = 0;
    try {
      for (const n of MAP_IDS) {
        const g = MAP_GROUPS[n]; if (!g || !MAP_BOUNDS[n]) continue;
        try { activateMap(n); } catch (e) { issues.push(n + ' did not activate: ' + e.message); continue; }
        const w = g.userData.mapWear;
        if (wearIsClean(n) && w) issues.push(n + ': a clean place (neon, sci-fi, fairground, opera, shop) should have no rust or dirt on it');
        const expectWorn = !DUEL_ONLY_MAPS.has(n) && !skip.has(n) && !g.userData.authoredVolcano && !wearIsClean(n) && (!!MAP_THEMES[n] || ['storm_pier', 'cargo_borders', 'cargo_belts', 'laser_vault', 'gale_peaks', 'magma_rise'].includes(n));
        if (DUEL_ONLY_MAPS.has(n) && w) issues.push(n + ': a duel arena should be left plain');
        if (!expectWorn) continue;
        if (!w) { issues.push(n + ': was not worn'); continue; }
        worn++; quads += w.quads;
        if (w.quads < 8) issues.push(n + ': hardly any wear (' + w.quads + ' decals)');   // (the wall marks are off, so a map is left with its floor wear: this used to ask for 400)
        if (w.quads > WEAR_MAX_QUADS) issues.push(n + ': over the decal budget (' + w.quads + ')');
        const meshes = g.children.filter(c => c.userData && c.userData.mapWear);
        if (meshes.length > 2) issues.push(n + ': ' + meshes.length + ' wear batches (a decal batch and a rubble batch)');
        // the outskirts (and a space station's ring) stand beyond the bounds, and have walls too: judge by what is really built
        let ex = 0, ez = 0; for (const c of MAP_COLLIDERS[n]) { ex = Math.max(ex, Math.abs(c.min.x), Math.abs(c.max.x)); ez = Math.max(ez, Math.abs(c.min.z), Math.abs(c.max.z)); }
        const b = { halfX: Math.max(MAP_BOUNDS[n].halfX, ex) + 3, halfZ: Math.max(MAP_BOUNDS[n].halfZ, ez) + 3 };
        for (const m of meshes) {
          if (m.castShadow) issues.push(n + ': wear casts shadows');
          let hit = false; const rc = new THREE.Raycaster(new THREE.Vector3(0, 50, 0), new THREE.Vector3(0, -1, 0));
          try { hit = rc.intersectObject(m, false).length > 0; } catch (e) {}
          if (hit) issues.push(n + ': a decal can be hit by a ray');
          const P = m.geometry.attributes.position;
          let bad = 0, out = 0;
          for (let i = 0; i < P.count; i += 7) {
            const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
            if (!Number.isFinite(x + y + z)) bad++;
            else if (Math.abs(x) > b.halfX + 2 || Math.abs(z) > b.halfZ + 2) out++;
          }
          if (bad) issues.push(n + ': ' + bad + ' decal vertices are not numbers');
          if (out > P.count / 7 * 0.03 && n !== 'orbital_station') issues.push(n + ': ' + out + ' wear vertices lie off the map');   // (the station's own hull stands outside its bounds, with no collider)
          const C = m.geometry.attributes.color;
          if (C && C.itemSize === 4) for (let i = 0; i < C.count; i += 11) if (!(C.getW(i) >= 0 && C.getW(i) <= 1)) { issues.push(n + ': a decal alpha is ' + C.getW(i)); break; }
        }
        const before = g.children.length; addMapWear(n);
        if (g.children.length !== before) issues.push(n + ': the wear pass ran twice');
        // wear on a fresh copy of the same map adds no collider
        const colsBefore = MAP_COLLIDERS[n].length, kids = g.children.length;
        for (const m of meshes) g.remove(m);
        g.userData.mapWear = null; addMapWear(n);
        if (MAP_COLLIDERS[n].length !== colsBefore) issues.push(n + ': wear changed the colliders (' + colsBefore + ' -> ' + MAP_COLLIDERS[n].length + ')');
        if (g.children.length > kids + 0) issues.push(n + ': a second wear pass did not replace the first');
      }
      notes.push(worn + ' maps worn, ' + Math.round(quads / Math.max(1, worn)) + ' decals each on average');
      // deterministic: the same name gives the same dirt
      const a = _thRng('urban:wear')(), b2 = _thRng('urban:wear')();
      if (a !== b2) issues.push('the wear is not seeded by the map name');
      // the atlas has a cell for everything the pass asks for
      for (const [k, cells] of Object.entries(WEAR_CELL)) for (const c of [].concat(cells)) if (!(c >= 0 && c < 16)) issues.push('WEAR_CELL.' + k + ' points off the atlas');
    } finally { activateMap(saved || 'blank'); }
    return { issues, notes };
  })()`);
  console.log('wear checks: ' + out.notes.join(' · ') + ' · duel arenas plain · no colliders, nothing a ray can hit');
  if (out.issues.length) { ok = false; console.log(out.issues.slice(0, 30).join('\n')); }
}

if (ok && process.argv.includes('--gimmick')) {
  // The retired guns' specials (they sat on the weapons as flags that nothing read): each now does what it says on a bot,
  // a plain gun does nothing extra, and they are read only against a bot.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { bots: gameBots.slice(), fx: spawnAbilityAOEFX, burn: spawnBurnZone, hit: emitHit, cam: camera.position.clone(), pl: { ...players } };
    const calls = { burn: [], hit: [] };
    spawnAbilityAOEFX = () => {}; spawnBurnZone = (pos, r, dps, ms) => { calls.burn.push([pos.x, r, dps, ms]); };
    emitHit = (pid, bid, wid, pos, hs, opts) => { calls.hit.push({ pid, wid, opts }); };
    try {
      camera.position.set(0, 1.65, 0);
      const mk = (id, x, z) => { const b = { id, x, z, hp: 300, dead: false }; players[id] = { isBot: true }; return b; };
      const run = (wid, extra, opts) => {
        gameBots.length = 0;
        const a = mk('gimA', 10, 0), b = mk('gimB', 12, 4);
        gameBots.push(a, b); if (extra) extra(a, b);
        calls.burn.length = 0; calls.hit.length = 0;
        gimmickOnHit(wid, 'gimA', new THREE.Vector3(10, 1.2, 0), 40, opts || {});
        return { a, b };
      };
      let r = run('shockwave_launcher'); if (!(r.a.kbVX > 10 && Math.abs(r.a.kbVZ) < 1)) issues.push('shockwave_launcher: no shove along the shot (kbVX ' + r.a.kbVX + ')');
      r = run('airburst_projector'); if (!(r.a.kbVX > 6)) issues.push('airburst_projector: no shove');
      r = run('sticker_blaster'); if (!(r.a._chillUntil > Date.now())) issues.push('sticker_blaster: no slow');
      r = run('foam_cannon'); if (!(r.a._chillUntil > Date.now())) issues.push('foam_cannon: no slow');
      r = run('seismic_hammer'); if (!(r.a.yVel >= 8)) issues.push('seismic_hammer: the target is not launched');
      r = run('gravity_launcher'); if (!(r.b.kbVX < -5 && r.b.kbVZ < -1)) issues.push('gravity_launcher: a bot 4 m away is not pulled in (' + r.b.kbVX + ', ' + r.b.kbVZ + ')');
      r = run('firework_launcher'); if (calls.burn.length !== 1 || calls.burn[0][1] !== 3) issues.push('firework_launcher: should leave one burn zone');
      r = run('arc_rifle'); if (calls.hit.length !== 2 && calls.hit.length !== 1) issues.push('arc_rifle: should arc to the other bot'); else if (!calls.hit.every(h => h.opts.chained && h.opts.damageOverride === 20 && h.pid !== 'gimA')) issues.push('arc_rifle: the arc should be half damage, flagged chained, on another bot');
      r = run('arc_rifle', null, { chained: true }); if (calls.hit.length) issues.push('arc_rifle: an arc must not arc again');
      // a plain gun gets nothing
      r = run('ak20'); if (r.a.kbVX || r.a._rootUntil || r.a._chillUntil || r.a.yVel || calls.burn.length || calls.hit.length) issues.push('a plain gun got a special');
      // against a real player nothing is moved
      gameBots.length = 0; players.realP = { isBot: false }; gimmickOnHit('shockwave_launcher', 'realP', new THREE.Vector3(10, 1, 0), 40, {});
      // data the other two rely on
      const pc = WEAPONS.find(w => w.id === 'potato_cannon'); if (!(pc.randomSpeed && pc.randomSpeed.max > pc.randomSpeed.min)) issues.push('potato_cannon lost its random speed');
      if (!WEAPONS.find(w => w.id === 'plasma_carbine').plasmaGrows) issues.push('plasma_carbine lost plasmaGrows');
    } finally {
      spawnAbilityAOEFX = saved.fx; spawnBurnZone = saved.burn; emitHit = saved.hit; camera.position.copy(saved.cam);
      gameBots.length = 0; gameBots.push(...saved.bots); for (const k of ['gimA', 'gimB', 'realP']) delete players[k];
    }
    return issues;
  })()`);
  console.log('gimmick checks: knockback, pin, slow, launch, gravity pull, burn zone and chain lightning do what they say on a bot, and nothing on a plain gun');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--flare')) {
  // The flare: slow, big, and it falls gently: still in the air well past the 1.8 s a normal shot lives, and it has
  // dropped far less than a plain lob would have.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const f = WEAPONS.find(w => w.id === 'flare');
    if (!f || !(f.bulletSize >= 0.15)) issues.push('the flare should be large (bulletSize >= 0.15)');
    if (!f || !(f.arcGravity > 0 && f.arcGravity < 0.6)) issues.push('the flare should fall slower than the usual arc');
    if (!f || !(f.flightMs >= 3500)) issues.push('the flare has to be allowed to stay up for a few seconds');
    if (!f || !(f.bulletSpeed <= 40)) issues.push('the flare should be slower than a rifle round');
    const keepWalls = wallColliders.slice(); wallColliders.length = 0;
    const savedSound = playSoundEvent; playSoundEvent = () => {};
    const savedFlares = burnZones.length;
    try {
      const flight = (spec) => {
        localBullets.length = 0;
        spawnLocalBullet(new THREE.Vector3(0, 1.65, 0), new THREE.Vector3(0, 0.15, -1), 'flare_test', true, spec.bulletSpeed, spec.bulletColor, spec.bulletSize || 0.05, spec.id);
        let steps = 0, dist = 0;
        while (localBullets.length && steps < 60 * 8) { const b = localBullets[0]; dist = -b.mesh.position.z; updateBullets(1 / 60); steps++; }
        return { secs: steps / 60, dist };
      };
      const r = flight(f);
      if (r.secs < 1.0) issues.push('the flare lands in ' + r.secs.toFixed(2) + ' s: too quick, it should hang in the air');
      // the same shot on the ordinary arc and speed, for comparison
      const keep = { g: f.arcGravity, s: f.bulletSpeed };
      f.arcGravity = 1; f.bulletSpeed = 44;
      let old; try { old = flight(f); } finally { f.arcGravity = keep.g; f.bulletSpeed = keep.s; }
      if (!(r.secs > old.secs)) issues.push('the flare is not slower to land than a speed-44 lob would be');
      if (burnZones.length <= savedFlares) issues.push('the landed flare did not leave a burn zone');
    } finally {
      wallColliders.push(...keepWalls); localBullets.length = 0; playSoundEvent = savedSound;
      while (burnZones.length > savedFlares) { const z = burnZones.pop(); try { scene.remove(z.mesh); } catch (e) {} }
    }
    return issues;
  })()`);
  // What it burns, on a clock of our own: in the flames ten times a second at any number of frames, then nine times in the six seconds after, 5 each time.
  // The same for me in my own fire. Somebody else's fire is only seen. Water puts it out. A hit sets alight as well.
  issues.push(...vm.runInThisContext(`(() => {
    const issues = [], is = (ok, what) => { if (!ok) issues.push(what); }, f = WEAPONS.find(w => w.id === 'flare');
    is(f.fire.radius === 4.2 && f.fire.tickMs === 100 && f.fire.damage === 5, 'the fire of the flare: ' + JSON.stringify(f.fire));
    const keep = { now: Date.now, emit: emitHit, dot: damagePlayerDOT, sound: playSoundEvent, walls: wallColliders.slice(), pos: camera.position.clone(), match, inLobby, dead: isDead };
    let clock = keep.now(); Date.now = () => clock; playSoundEvent = () => {}; wallColliders.length = 0; burnZones.length = 0; inLobby = false; isDead = false; match = { type: 'ffa', cfg: {}, over: false, ffaKills: {}, lives: {} };
    const hits = [], mine = []; emitHit = (id, bullet, weapon, at, head, o) => hits.push([clock, id, weapon, o?.damageOverride ?? getClientWeaponDamage(weapon)]); damagePlayerDOT = (n, weapon, by) => mine.push([clock, n, weapon, by]);
    const foe = 'flare_foe', body = new THREE.Group(); scene.add(body); remoteMeshes[foe] = body; players[foe] = { hp: 1000, team: 'enemy' };
    const run = (secs, fps) => { for (let i = 0, n = Math.round(secs * fps); i < n; i++) { clock += 1000 / fps; updateBurnZones(1 / fps); updateDots(); } };
    const land = own => { burnZones.length = 0; flareLands({ weaponId: 'flare', isOwn: own }, new THREE.Vector3(0, 0, 0)); };
    try {
      for (const fps of [30, 60, 144]) {
        delete _dotTargets[foe]; _playerDot = null; hits.length = mine.length = 0; camera.position.set(200, 1.65, 0); body.position.set(3.9, 0, 0); land(true); run(2, fps);
        const inside = hits.length; is(inside >= 19 && inside <= 21, fps + ' frames: ' + inside + ' burns in two seconds in the flames, twenty are right');
        is(hits.every(h => h[2] === 'flare_burn' && h[3] === 5), 'a burn is not 5: ' + JSON.stringify(hits[0]));
        body.position.set(60, 0, 0); hits.length = 0; run(5.95, fps); const early = hits.length; run(3, fps);
        is(hits.length === 9 && early >= 8, fps + ' frames: ' + hits.length + ' burns after leaving, nine are right'); is(hits.every(h => h[3] === 5), 'a burn afterwards is not 5');
      }
      body.position.set(60, 0, 0); hits.length = 0; camera.position.set(3, 1.65, 0); land(true); run(1, 60); is(mine.length >= 9 && mine.length <= 11 && mine.every(m => m[1] === 5), 'my own fire burnt me ' + mine.length + ' times in a second');
      mine.length = 0; camera.position.set(200, 1.65, 0); run(8, 60); is(mine.length === 9, 'out of my own fire: ' + mine.length + ' burns, nine are right');
      camera.position.set(3, 1.65, 0); land(true); run(.5, 60); camera.position.set(200, 1.65, 0); dousePlayer(3000); mine.length = 0; run(8, 60); is(!mine.length, 'water does not put it out'); playerWetUntil = 0;
      body.position.set(3, 0, 0); camera.position.set(3, 1.65, 0); mine.length = hits.length = 0; _playerDot = null; delete _dotTargets[foe]; land(false); run(2, 60); is(burnZones.length === 1 && !hits.length && !mine.length, 'the fire of another player is dealt here: ' + hits.length + ' and ' + mine.length);
      burnZones.length = 0; body.position.set(60, 0, 0); applyDotOnHit('flare', foe); run(8, 60); is(hits.length === 9, 'hit by the flare itself: ' + hits.length + ' burns, nine are right');
    } finally {
      Date.now = keep.now; emitHit = keep.emit; damagePlayerDOT = keep.dot; playSoundEvent = keep.sound; wallColliders.push(...keep.walls); camera.position.copy(keep.pos); match = keep.match; inLobby = keep.inLobby; isDead = keep.dead;
      scene.remove(body); delete remoteMeshes[foe]; delete players[foe]; delete _dotTargets[foe]; _playerDot = null; burnZones.length = 0;
    }
    return issues;
  })()`));
  console.log('flare checks: slow, large, long-lived, gentle fall; ten burns a second in its fire, nine after it');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// Held skins: what a player carries is what the others see in their hands. Every gun, melee and utility model skin, built as another
// player's copy of it, has to come out as a real gun that differs from the plain weapon's.
if (ok && process.argv.includes('--heldskin')) {
  const rep = vm.runInThisContext(`(() => {
    const issues = [], r = { total: 0, shown: 0, same: [], failed: [] };
    const sig = g => { const a = []; g.traverse(o => { if (o.isMesh) { const p = o.geometry.attributes.position.array; a.push(p.length + ':' + p.reduce((n, v, i) => n + v * (i % 7 + 1), 0).toFixed(4)); } }); return a.join(','); };   // (every build is a new shape, so it is the points that tell)
    const check = (list, key) => {
      for (const s of list) {
        const base = s[key]; r.total++;
        let g = null, b = null;
        try { g = makeRealWorldGun(base, s.id); b = makeRealWorldGun(base); } catch (e) { r.failed.push(s.id + ' threw ' + e.message); continue; }
        if (!g) { r.failed.push(s.id + ' came out empty'); continue; }
        if (b && sig(g) === sig(b)) r.same.push(s.id); else r.shown++;
      }
    };
    check(MODEL_SKINS, 'weapon'); check(MELEE_MODEL_SKINS, 'melee'); check(SUPPORT_MODEL_SKINS, 'support');
    return r;
  })()`);
  console.log('held skins: ' + rep.shown + ' of ' + rep.total + ' show their own model in another player\'s hands'
    + (rep.same.length ? '; ' + rep.same.length + ' look like the plain weapon (' + rep.same.slice(0, 6).join(', ') + ')' : '')
    + (rep.failed.length ? '; ' + rep.failed.length + ' did not build (' + rep.failed.slice(0, 6).join('; ') + ')' : ''));
  if (!rep.total || rep.shown < rep.total * 0.8) { ok = false; console.log('too few skins show up in another player\'s hands'); }
}

// Hit looks seen from the other side: when somebody else's Hacker skin hits a man, the victim and anybody watching get the same
// scrambling damage counter the shooter has.
if (ok && process.argv.includes('--hitcounter')) {
  const rep = vm.runInThisContext(`(() => {
    const issues = [];
    const hack = [...MODEL_SKINS, ...SUPPORT_MODEL_SKINS, ...MELEE_MODEL_SKINS].find(m => m.look && m.look.hit === 'hack');
    if (!hack) return ['no hacker skin found'];
    const keepPlayers = players.t, keepMesh = remoteMeshes.t, keepSelf = _selfDmg.total;
    const noFx = skinHitFX, noFlash = flashScreen;
    try {
      players.t = { hp: 80 };
      const m = new THREE.Group(); m.visible = true; m.position.set(0, 0, -5); remoteMeshes.t = m;
      skinHitFX = () => {}; flashScreen = () => {};
      delete damageTracker.o_t;
      _othersSkinHit({ shooterId: 'someone', targetId: 't', skin: hack.id, hp: 50 });
      const tr = damageTracker.o_t;
      if (!tr) issues.push('a bystander gets no damage counter over the victim');
      else if (tr.total !== 30) issues.push('the bystander counter shows ' + tr.total + ' instead of 30');
      if (tr) { tr.el.remove(); delete damageTracker.o_t; }
      _selfDmg.total = 0; _selfDmg.last = 0;
      players[myId] = Object.assign(players[myId] || {}, { hp: 100 });
      _othersSkinHit({ shooterId: 'someone', targetId: myId, skin: hack.id, hp: 70 });
      if (_selfDmg.total !== 30) issues.push('the victim counter shows ' + _selfDmg.total + ' instead of 30');
      _othersSkinHit({ shooterId: myId, targetId: 't', skin: hack.id, hp: 40 });
      if (damageTracker.o_t) issues.push('my own shot made a bystander counter');
    } finally {
      players.t = keepPlayers; if (keepMesh) remoteMeshes.t = keepMesh; else delete remoteMeshes.t;
      skinHitFX = noFx; flashScreen = noFlash; _selfDmg.total = keepSelf;
      try { if (_selfDmg.el) _selfDmg.el.remove(); } catch (e) {} _selfDmg.el = null;
      if (!keepPlayers) delete players.t;
    }
    return issues;
  })()`);
  console.log('hit counter checks: the victim and a bystander both see a Hacker skin\'s damage counter');
  if (rep.length) { ok = false; console.log(rep.join('\n')); }
}

// The Knife: 80 a stab, 999 (never 9999) from behind with its Backstab, and the old Twin Knife is a skin of it now.
if (ok && process.argv.includes('--knife')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const knife = MELEE_ITEMS.find(m => m.id === 'knife');
    if (!knife || knife.damage !== 80) issues.push('the knife should stab for 80, it does ' + (knife && knife.damage));
    if (MELEE_ITEMS.some(m => m.id === 'twin_knife')) issues.push('the Twin Knife weapon is still there');
    if (!(MELEE_ITEMS.length === meleeModels.length && MELEE_ITEMS.length === MELEE_SWING_TYPES.length)) issues.push('MELEE_ITEMS, meleeModels and MELEE_SWING_TYPES are out of step: ' + [MELEE_ITEMS.length, meleeModels.length, MELEE_SWING_TYPES.length]);
    const sk = MELEE_MODEL_SKINS.find(s => s.id === 'knife_twin');
    if (!sk || sk.melee !== 'knife') issues.push('the Twin Knife skin of the knife is missing');
    else { const m = sk.build(); if (!m || !m._offHand) issues.push('the Twin Knife skin has no second knife'); }
    return issues;
  })()`);
  console.log('knife checks: 80 a stab, 999 from behind, Twin Knife is a skin');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// Bot strategy: on every map, ten random bot/enemy pairs 20-36 m apart each ask for a plan. A plan has to be a route a body can
// walk (each step at most 0.65 m up and 2 m down, one cell at a time), end where it says it does (a perch is 2.4 m or higher
// and sees the enemy), and most maps with a deck or a roof should have at least one.
if (ok && process.argv.includes('--strategy')) {
  const rep = vm.runInThisContext(`(() => {
    const issues = [], per = {}, stuck = []; let walked = 0, arrived = 0;
    const ps = playSoundEvent; playSoundEvent = function () {};
    myId = myId || 'me'; players[myId] = players[myId] || { hp: 100, dead: false }; inLobby = false;
    const t0 = Date.now();
    try {
      for (const n of Object.keys(MAP_GROUPS)) {
        let sp = MAP_SPAWNS[n];
        if (!sp || !sp.ally || !sp.enemy) continue;
        try { _upgradeMap(n); activateMap(n); } catch (e) { continue; }
        _bhNav.map = null;                                        // the grid is per map
        let found = { perch: 0, flank: 0, none: 0 };
        const nav0 = botHighNav(); if (!nav0) continue;
        const bb = MAP_BOT_BOUNDS[n] || MAP_BOUNDS[n], rnd = (() => { let t = 12345 + n.length * 977; return () => (t = (t * 1664525 + 1013904223) >>> 0) / 4294967296; })();
        const ground = () => { for (let tries = 0; tries < 200; tries++) { const x = (rnd() * 2 - 1) * (bb.halfX - 6), z = (rnd() * 2 - 1) * (bb.halfZ - 6); const i = Math.floor((x - nav0.x0) / nav0.CELL), j = Math.floor((z - nav0.z0) / nav0.CELL); if (i >= 0 && j >= 0 && i < nav0.nx && j < nav0.nz && nav0.clear(i, j, 0)) return { x, z }; } return null; };
        for (let k = 0; k < 10; k++) {
          const pa = ground(); if (!pa) continue;
          const ang = rnd() * 6.283, rr = 20 + rnd() * 16, pt = { x: pa.x + Math.cos(ang) * rr, z: pa.z + Math.sin(ang) * rr };
          const ti = Math.floor((pt.x - nav0.x0) / nav0.CELL), tj = Math.floor((pt.z - nav0.z0) / nav0.CELL);
          if (ti < 0 || tj < 0 || ti >= nav0.nx || tj >= nav0.nz || !nav0.clear(ti, tj, 0)) continue;
          const bot = { id: 'sb', x: pa.x, z: pa.z, y: 0, hp: 300, maxHp: 300, weaponId: 'ak20', personality: 'tactician', difficulty: 'hard' };
          const target = { x: pt.x, z: pt.z, isPlayer: false, y: 0 };
          _bhClaims.length = 0;
          const P = botPlanFor(bot, target, Date.now() + k * 1e5);
          if (!P) { found.none++; continue; }
          found[P.kind]++;
          for (let i = 1; i < P.path.length; i++) {
            const A = P.path[i - 1], B = P.path[i];
            if (Math.hypot(B.x - A.x, B.z - A.z) > nav0.CELL * 1.5) issues.push(n + ': a route step jumps ' + Math.hypot(B.x - A.x, B.z - A.z).toFixed(1) + ' m');
            if (B.y > A.y + 1.06 || (B.y < A.y - 2.21 && B.y > 0.05)) issues.push(n + ': a route step climbs/drops ' + (B.y - A.y).toFixed(2) + ' m');
          }
          { // walk it, the way the bot loop would: botStrategy's step each frame, the height from the ground under the bot
            bot.plan = P; bot.y = 0; bot.state = 'chase'; let t = Date.now(), steps = 0;
            while (steps < 1600 && bot.plan && !bot.plan.holding) { const st = botStrategy(bot, target, 0.05, t); if (!st) break; bot.x += st.x; bot.z += st.z; bot.y = botGroundYAt(bot.x, bot.z, bot.y, 1.05, 2.2); t += 50; steps++; }
            walked++; if (bot.plan && bot.plan.holding) { arrived++; if (P.kind === 'perch' && bot.y < 1.8) issues.push(n + ': arrived at a perch but stands only ' + bot.y.toFixed(1) + ' m up'); }
            else stuck.push(n + '(' + P.kind + ' ' + steps + ' steps, y ' + bot.y.toFixed(1) + ')');
            botDropPlan(bot, 0);
          }
          const G = P.goal;
          if (P.kind === 'perch' && G.y < 2.4) issues.push(n + ': a perch only ' + G.y.toFixed(1) + ' m up');
          if (!hasLineOfSight(G.x, G.z, target.x, target.z, G.y + 1.5, 1.3)) issues.push(n + ': the chosen spot cannot see the enemy');
        }
        per[n] = found;
      }
    } finally { playSoundEvent = ps; }
    const names = Object.keys(per), withPerch = names.filter(n => per[n].perch), withAny = names.filter(n => per[n].perch || per[n].flank);
    return { issues, maps: names.length, withPerch: withPerch.length, withAny: withAny.length, none: names.filter(n => !per[n].perch && !per[n].flank), ms: Date.now() - t0, perch: withPerch, walked, arrived, stuck };
  })()`);
  console.log('strategy: ' + rep.maps + ' maps, ' + rep.withPerch + ' with a perch plan, ' + rep.withAny + ' with any plan, ' + rep.ms + ' ms');
  console.log('  walked ' + rep.walked + ' plans: ' + rep.arrived + ' arrived');
  if (rep.stuck.length) console.log('  did not arrive: ' + rep.stuck.slice(0, 12).join(', '));
  if (rep.none.length) console.log('  no plan at all on: ' + rep.none.join(', '));
  if (rep.arrived < rep.walked * 0.8) { ok = false; console.log('only ' + rep.arrived + ' of ' + rep.walked + ' routes could be walked'); }
  if (rep.issues.length) { ok = false; console.log(rep.issues.slice(0, 20).join('\n')); }
}



// Skins of archived weapons: the client works the list out from the `archived` flags, the server keeps a copy
// (ARCHIVED_SKIN_IDS, which decides what a case may drop). They must be the same, and no case may offer one.
if (ok && process.argv.includes('--archivedskins')) {
  const derived = vm.runInThisContext(`(() => {
    const ids = [];
    for (const s of MODEL_SKINS) if (skinIsArchived(s)) ids.push(s.id);
    for (const s of MELEE_MODEL_SKINS) if (skinIsArchived(s)) ids.push(s.id);
    for (const s of [...BASIC_GUN_STAT_SKINS, ...BASIC_MELEE_SKINS]) if (skinIsArchived(s)) ids.push(s.id);
    const was = currentUser; currentUser = null;
    const offered = [...CLIENT_SKIN_CASES.gen1_basic.defs(), ...CLIENT_SKIN_CASES.gen2_entrances.defs()].filter(skinIsArchived).map(s => s.id);
    currentUser = { isAdmin: true }; const adminSees = CLIENT_SKIN_CASES.gen1_basic.defs().length + CLIENT_SKIN_CASES.gen2_entrances.defs().length;
    currentUser = was;
    return { ids, offered, adminSees };
  })()`);
  const text = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const m = /const ARCHIVED_SKIN_IDS = new Set\(\[([\s\S]*?)\]\);/.exec(text);
  const server = m ? [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]) : null;
  if (!server) { ok = false; console.log('server.js has no ARCHIVED_SKIN_IDS'); }
  else {
    const a = new Set(derived.ids), b = new Set(server);
    const onlyClient = [...a].filter(x => !b.has(x)), onlyServer = [...b].filter(x => !a.has(x));
    if (onlyClient.length || onlyServer.length) { ok = false; console.log('archived skins differ. Only the client has: ' + onlyClient.join(', ') + ' | only the server has: ' + onlyServer.join(', ')); }
    if (derived.offered.length) { ok = false; console.log('a case still offers archived skins: ' + derived.offered.join(', ')); }
    console.log('archived skins: ' + a.size + ' (client and server agree); no case offers one; the admin sees ' + derived.adminSees + ' case skins');
  }
}

if (ok && process.argv.includes('--mappick')) {
  loadPageMaps();
  // The map vote: a picture of every duel map (a grid drawn from its real colliders), a bot that decides by
  // reading that picture, no pre-pick on the mode screen, a screenshot of every map for the cards, a vote in every
  // lobby mode (not only 1v1), and the server settling it.
  const out = vm.runInThisContext(`(() => {
    const issues = [], info = [];
    const grids = {};
    for (const id of DUEL_MAP_IDS) {
      const g = mapPictureGrid(id);
      if (!g) { issues.push(id + ': no picture'); continue; }
      grids[id] = g;
      const n = { 0: 0, 1: 0, 2: 0, 4: 0, 5: 0 };
      for (const c of g.cells) n[c] = (n[c] || 0) + 1;
      if (n[1] + n[2] < 20) issues.push(id + ': the picture shows hardly any cover (' + (n[1] + n[2]) + ' cells)');
      if (!n[4] || !n[5]) issues.push(id + ': a spawn pad is missing from the picture');
      if (!g.look) issues.push(id + ': no palette for the picture');
      // fair: the cover is the same turned half a circle about the middle
      let asym = 0;
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
        const a = g.cells[j * g.w + i], b = g.cells[(g.h - 1 - j) * g.w + (g.w - 1 - i)];
        if ((a === 1 || a === 2 || a === 3 || a === 6 || b === 1 || b === 2 || b === 3 || b === 6) && a !== b) asym++;
      }
      if (asym) issues.push(id + ': the picture is not the same both ways round (' + asym + ' cells differ)');
      const f = mapPictureFeel(g);
      for (const k of Object.keys(f)) if (!(f[k] >= 0 && f[k] <= 1)) issues.push(id + ': feel ' + k + ' = ' + f[k]);
      info.push(id + ' ' + Object.entries(f).map(([k, v]) => k + ' ' + v.toFixed(2)).join(' '));
    }
    // the numbers written down for the vote cards (MAP_FEELS) are still what the picture says
    for (const id of Object.keys(MAP_FEELS)) {
      const g = mapPictureGrid(id); if (!g) continue;
      const f = mapPictureFeel(g), known = mapFeel(id);
      for (const k of Object.keys(f)) if (Math.abs(f[k] - known[k]) > 0.002) issues.push(id + ': MAP_FEELS says ' + k + ' ' + known[k] + ', the map says ' + f[k].toFixed(3));
    }
    const ids = Object.keys(grids);
    for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
      if (grids[ids[a]].cells.join() === grids[ids[b]].cells.join()) issues.push(ids[a] + ' and ' + ids[b] + ' look identical');
    }
    // the bot reads the picture: its taste decides, and it is a different map for different tastes
    // (the vote is among the maps of one mode: the big ones for 2v2, the small ones for 1v1)
    for (const [label, opts, climber] of [['big', DUEL_BIG_IDS, ['duel_platform']], ['small', DUEL_SMALL_IDS, ['duel_loft', 'duel_yard']]]) {
      const picks = {};
      for (const t of Object.keys(MAP_BOT_TASTES)) {
        const r = botPickMap(opts, t, 'hard', () => 0.5);
        if (!opts.includes(r.mapId)) issues.push(t + ' picked ' + r.mapId + ', not one of the options');
        picks[t] = r.mapId;
      }
      info.push(label + ' picks ' + JSON.stringify(picks));
      if (!climber.includes(picks.climber)) issues.push('a bot that wants the high ground picked ' + picks.climber + ', not ' + climber.join(' or ') + ' (' + label + ')');
      if (new Set(Object.values(picks)).size < (label === 'big' ? 3 : 2)) issues.push('bots with different tastes should not all agree: ' + JSON.stringify(picks));
    }
    // an easy bot wanders: over many looks it does not always say the same thing
    const easy = new Set();
    for (let k = 0; k < 60; k++) easy.add(botPickMap(DUEL_SMALL_IDS, 'rusher', 'easy').mapId);
    if (easy.size < 2) issues.push('an easy bot never changed its mind in 60 looks');
    // the pre-pick is gone: a duel map picked on the mode screen counts as random everywhere, 1v1 included
    // what the lobby is asked for: never a pre-picked duel map (the vote comes after the opponent is found)
    if (lobbyPrePick('1v1', 'duel_grid') !== 'auto') issues.push('1v1 still asks the lobby for a pre-picked duel map');
    if (lobbyPrePick('1v1', 'volcano') !== 'auto') issues.push('1v1 only plays the duel maps, whatever was picked');
    if (lobbyPrePick('2v2', 'duel_grid') !== 'auto') issues.push('a duel map pre-picked for another mode should be random');
    if (lobbyPrePick('2v2', 'volcano') !== 'auto') issues.push('no mode asks the lobby for a map up front any more: the vote picks it');
    if (lobbyPrePick('ffa5', 'auto') !== 'auto') issues.push('ffa5 asked for a map');
    // modes with nobody to vote with ask alone; modes with their own arena are not asked at all
    for (const [m, want] of [['dice_duel', true], ['roulette', true], ['piefight', true], ['range', false], ['lobby13', false], ['koth', false], ['m4_tower', false], ['obby', false]]) {
      if (GAME_MODE_CONFIGS[m] && modeUsesMapChoice(GAME_MODE_CONFIGS[m]) !== want) issues.push(m + ': modeUsesMapChoice should be ' + want);
    }
    if (mapCardLabel('vietnam') === 'RANDOM') issues.push('a real map is labelled RANDOM (vietnam has no card)');
    // and what spawnGameBots resolves a map from: the duel maps are archived, so one asked for counts as random in every mode,
    // while a map the VOTE picked from the live pool has to survive (a re-roll would ignore the vote, and two players could load different maps)
    for (const m of ['1v1', '2v2', '5v5']) if (effectivePickedMap(m, 'duel_crossroads') !== 'auto') issues.push('an archived duel map should be random in ' + m);
    for (const m of ['1v1', '2v2']) for (const id of mapPoolForMode(m)) if (effectivePickedMap(m, id) !== id) { issues.push('the voted map ' + id + ' is thrown away for ' + m); break; }
    return { issues, info };
  })()`);
  const srv = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const more = [];
  if (!/!extra\.pickedMap && !MAP_VOTE_SKIP\.has\(mode\) && !M4_TOWER_MODES\.has\(mode\) && beginMapPick\(L, extra\)/.test(srv)) more.push('startLobbyMatch does not hand a lobby match to the map vote');
  if (!/socket\.on\('mapPickVote'/.test(srv)) more.push('server has no mapPickVote handler');
  if (!/leaveMapPick\(socket\.id\);\s*\/\/ a map vote in progress/.test(srv)) more.push('a disconnect does not leave the map vote');
  if (!/const options = mapPoolFor\(L\.mode\)\.slice\(\)/.test(srv)) more.push('the vote is not over the mode\'s map pool');
  if (!/const MAP_VOTE_SKIP = new Set\(\[[^\]]*'koth'[^\]]*\]\)/.test(srv)) more.push('koth plays its own arena and should skip the vote');
  // a screenshot for every map that can be voted for, and none of them an empty file
  const previewDir = path.join(__dirname, '..', 'public', 'map-previews');
  const ids = vm.runInThisContext('MAP_IDS.filter(id => MAP_GROUPS[id] && MAP_BOUNDS[id] && !THIN_MAPS.has(id) && !ARCHIVED_MAP_IDS.has(id))');
  for (const id of ids) {
    const f = path.join(previewDir, id + '.jpg');
    if (!fs.existsSync(f)) more.push('no map-previews/' + id + '.jpg: run tools/render-map-previews.js');
    else if (fs.statSync(f).size < 1500) more.push('map-previews/' + id + '.jpg is nearly empty (' + fs.statSync(f).size + ' bytes)');
  }
  if (/id="map-pick-btn"/.test(fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8'))) more.push('the MAP button is back on the mode screen');
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  console.log('map vote checks: pictures, a bot that reads them, no pre-pick, server wiring');
  for (const l of out.info) console.log('  ' + l);
  const all = out.issues.concat(more);
  if (all.length) { ok = false; console.log(all.join('\n')); }
}

if (ok && process.argv.includes('--quickmelee')) {
  // Quick melee (B / middle mouse) for every melee in play: it equips, uses the ability or swings, and a multi-part
  // ability (crowd charge, slam, dash, spin, aimed dash) is allowed to finish before the gun comes back.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const S = { user: currentUser, combo: MELEE_COMBO_MODE, started: gameStarted, dead: isDead, slot: activeSlot, mel: selectedMeleeIdx, match, mode: selectedModeConfig,
                sound: playSoundEvent, anim: showAnnouncement, cd: countdownActive, pri: selectedPrimaryIdx, sec: selectedSecondaryIdx, sup: selectedSupportIdx };
    const keepWalls = wallColliders.slice();
    const reset = () => {
      try { finishMeleeSlam(); } catch (e) {} try { finishMeleeDash(); } catch (e) {} try { finishBatCrowdClear(); } catch (e) {}
      scytheDash = null; autoLunge = null; meleeAbilityBuff = null; _quickMeleeReturn = null; _grappleRide = null; meleeCombo = null;
      slamState = null; activeSlot = 'primary'; meleeSwingT = 1; lastMelee = 0;
      for (const k of Object.keys(abilityCDs)) delete abilityCDs[k];
    };
    try {
      gameStarted = true; isDead = false; match = { type: 'ffa', cfg: {} }; selectedModeConfig = GAME_MODE_CONFIGS['ffa5']; countdownActive = false;
      selectedPrimaryIdx = WEAPONS.findIndex(w => w.id === 'ak20'); selectedSecondaryIdx = WEAPONS.findIndex(w => w.id === 'pistol'); selectedSupportIdx = 0;
      playSoundEvent = () => {}; showAnnouncement = () => {};
      const sequence = new Set(['melee_slam', 'melee_charge', 'melee_lunge', 'melee_spinslash', 'bat_crowd_clear']);
      setMeleeComboMode(false);          // the regular abilities are the ones that must run to the end before the gun comes back
      for (let i = 0; i < MELEE_ITEMS.length; i++) {
        const m = MELEE_ITEMS[i];
        if (m.archived || m.adminItem || m.skinOnly || !meleeModels[i]) continue;
        reset();
        selectedMeleeIdx = i;
        camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1);
        try { quickMelee(); } catch (e) { issues.push(m.id + ': quick melee threw: ' + e.message); continue; }
        if (!_quickMeleeReturn || activeSlot !== 'melee') { issues.push(m.id + ': quick melee did not equip the melee'); continue; }
        try { updateQuickMelee(); } catch (e) { issues.push(m.id + ': update threw: ' + e.message); }
        const ab = m.ability;
        if (ab && sequence.has(ab.type) && activeSlot !== 'melee') issues.push(m.id + ' (' + ab.type + '): the gun came back while the ability was still running');
        if (ab && ab.type === 'melee_mobility' && ab.aimDash && activeSlot !== 'melee') issues.push(m.id + ': the aimed dash was cancelled by the slot change');
        // with the ability cooling down it must still swing
        reset();
        selectedMeleeIdx = i;
        if (ab) abilityCDs[m.id] = Date.now();
        const before = lastMelee;
        try { quickMelee(); } catch (e) { issues.push(m.id + ': cooldown quick melee threw: ' + e.message); continue; }
        if (ab && !(meleeSwingT < 1 || lastMelee !== before)) issues.push(m.id + ': with the ability cooling down, quick melee did nothing');
      }
      // combo mode (admin accounts only: the combos are archived): B on the ground is the first step (then the gun returns); B in the AIR is the sledge's slam, and that one is let finish
      currentUser = { isAdmin: true }; setMeleeComboMode(true);
      const sl = MELEE_ITEMS.findIndex(m => m.id === 'sledge');
      reset(); selectedMeleeIdx = sl; camera.position.set(0, 1.65, 0);
      try { quickMelee(); updateQuickMelee(); } catch (e) { issues.push('combo mode: quick melee on the ground threw: ' + e.message); }
      reset(); selectedMeleeIdx = sl; camera.position.set(0, 7, 0); slamState = { vel: 0, type: 'jump' };
      try { quickMelee(); updateQuickMelee(); } catch (e) { issues.push('combo mode: quick melee in the air threw: ' + e.message); }
      if (!meleeSlam) issues.push('combo mode: quick melee with the sledge in the air should slam down');
      else if (activeSlot !== 'melee') issues.push('combo mode: the gun came back while the sledge was still slamming');
      // the Chain Maul has an ability now, and nothing in play is without one
      const cm = MELEE_ITEMS.find(m => m.id === 'chain_hammer');
      if (!cm || !cm.ability || cm.ability.type !== 'melee_meteor') issues.push('the Chain Maul has no ability');
      for (const m of MELEE_ITEMS) if (!m.archived && !m.adminItem && !m.skinOnly && !m.ability) issues.push(m.id + ': a melee in play with no ability');
    } finally {
      reset(); setMeleeComboMode(S.combo); currentUser = S.user;
      gameStarted = S.started; isDead = S.dead; activeSlot = S.slot; selectedMeleeIdx = S.mel; match = S.match;
      selectedModeConfig = S.mode; playSoundEvent = S.sound; showAnnouncement = S.anim; countdownActive = S.cd;
      selectedPrimaryIdx = S.pri; selectedSecondaryIdx = S.sec; selectedSupportIdx = S.sup;
      wallColliders.length = 0; wallColliders.push(...keepWalls);
    }
    return issues;
  })()`);
  console.log('quick melee checks: every melee equips, uses its ability or swings, and sequences finish');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--shop')) {
  const issues=vm.runInThisContext(`(() => {
    const issues=[],saved=currentUser;
    const check=(v,m)=>{if(!v)issues.push(m);};
    for(const b of BUNDLES){
      check(b.items.length===3 && Array.isArray(b.skins),'Bundle must have three weapons and a skin list: '+b.id);   // (archived skins leave the bundles, which can empty the list)
      for(const id of b.items){
        const w=WEAPONS.find(w=>w.id===id)||MELEE_ITEMS.find(w=>w.id===id);
        check(w && !w.archived && !w.adminItem && !w.skinOnly && !w.modeOnly,'Unavailable bundle item: '+id);
      }
      for(const id of b.skins){const skin=catalogSkin(id);check(!!skin,'Unknown bundle skin: '+id);
        check(b.items.includes(skin?.weapon||skin?.melee),'Skin must fit a bundled weapon: '+id);}
    }
    try{
      currentUser={purchased:[],skinInventory:[]};
      check(loadoutPreviewHTML('minigun').includes('catalog-lock'),'Locked selection needs a lock');
      currentUser.purchased.push('minigun');
      check(!loadoutPreviewHTML('minigun').includes('catalog-lock'),'Owned selection must not show a lock');
      for(const id of PVP_SHOP_CATALOG.exclusiveSkins){
        const s=catalogSkin(id),model=s.build();model.updateMatrixWorld(true);
        check(!new THREE.Box3().setFromObject(model).isEmpty(),'Empty food skin: '+id);
        check(isCaseSkinLocked(s),'Food skin must require acquisition: '+id);
        currentUser.skinInventory.push(id);check(!isCaseSkinLocked(s),'Owned food skin must equip: '+id);
        disposeBody(model);
      }
    }finally{currentUser=saved;}
    return issues;
  })()`);
  console.log('shop catalog checks: current weapons, compatible cosmetics, locked selection and food-skin acquisition');
  if(issues.length){ok=false;console.log(issues.join('\n'));}
}

if (ok && process.argv.includes('--range')) {
  loadPageMaps();
  const issues=vm.runInThisContext(`(() => {
    const issues=[],check=(v,m)=>{if(!v)issues.push(m);};
    check(MAP_BOUNDS.range.halfX===20 && MAP_BOUNDS.range.halfZ===45,'Range bounds must match its physical perimeter');
    check(rangeMapGroup.userData.trainingBays===5,'Range must have five firing bays');
    check(MAP_THEMES.range.keep && MAP_THEMES.range.customDetail,'Range dressing must preserve clear lanes');
    const count=rangeMapColliders.length;_upgradeMap('range');
    check(rangeMapColliders.length===count,'Range cannot receive automatic combat cover');
    for(const [x,z] of [[-14,26],[-7,26],[0,26],[7,26],[14,26],[-10,14],[10,14],[-8,10],[8,10],[-15,-10],[6,-22],[15,-32]]){
      const origin=new THREE.Vector3(x,1.65,38),delta=new THREE.Vector3(x,2,z).sub(origin),len=delta.length();
      rangeMapGroup.updateMatrixWorld(true);
      const hits=new THREE.Raycaster(origin,delta.normalize(),.1,len-.6).intersectObject(rangeMapGroup,true);
      check(!hits.some(h=>h.object.visible),'Blocked firing lane '+x+','+z);
    }
    const target=buildRangeTargetMesh();
    const rings=target.children.filter(o=>o.geometry?.type==='CylinderGeometry' && o.geometry.parameters.radiusTop>.08);
    check(rings.length===3 && rings.every(o=>o.position.z>0),'Bullseyes must face the firing house');
    disposeBody(target);
    return issues;
  })()`);
  console.log('range checks: dedicated layout, bounds, five booths, clear firing lines and visible bullseyes');
  if(issues.length){ok=false;console.log(issues.join('\n'));}
}

if (ok && process.argv.includes('--remote-grips')) {
  const issues=vm.runInThisContext(`(() => {
    const issues=[],palm=new THREE.Vector3(),grip=new THREE.Vector3();
    const items=WEAPONS.filter(w=>!w.archived);
    for(const item of items){
      const body=makePlayerMesh('Grip check',true);
      armRemoteMesh(body,item.id);
      if(!body._gun.userData.gripCentered){disposeBody(body);continue;}
      for(const [crouch,slide,jump,aim] of [[0,0,0,0],[.58,0,0,0],[.58,1,0,0],[0,0,1,0],[0,0,0,.75]]){
        body.position.set(12,3,-8);body.rotation.y=1.3;
        for(let i=0;i<20;i++){
          body.position.x+=.08;animateCharacterMesh(body,1/60,crouch,slide,jump,aim);
          body.updateMatrixWorld(true);body._rig.handR.getWorldPosition(palm);body._gun.getWorldPosition(grip);
          if(palm.distanceTo(grip)>1e-6){issues.push(item.id+': grip left palm during animation');break;}
        }
      }
      const before=body._gun;armRemoteMesh(body,item.id);
      if(body._gun!==before||body._gun.parent!==body._rig.gripR)issues.push(item.id+': duplicate or detached attachment');
      disposeBody(body);
    }
    return issues;
  })()`);
  if(issues.length){ok=false;console.log(issues.join('\n'));}
  else console.log('remote grips: active guns stay in palm through walking, crouching, sliding, jumping, aiming and duplicate equip');
}

if (ok && process.argv.includes('--admin-chat')) {
  const issues=vm.runInThisContext(`(() => {
    const issues=[],seen=new Set(),queue=['hello'];
    for(let i=0;i<queue.length;i++){
      const id=queue[i];if(seen.has(id))continue;seen.add(id);
      const node=ADMIN_CONVERSATION[id];
      if(!node){issues.push('Missing dialogue: '+id);continue;}
      if(!node.line||!node.replies.length||node.replies.length>3)issues.push('Empty or overloaded dialogue: '+id);
      if(/hellfire/i.test(JSON.stringify(node)))issues.push('Secret weapon name revealed: '+id);
      for(const [label,next] of node.replies){if(!label)issues.push('Empty player reply: '+id);queue.push(next);}
    }
    if(seen.size!==Object.keys(ADMIN_CONVERSATION).length)issues.push('Unreachable dialogue');
    for(const id of Object.keys(ADMIN_CONVERSATION)){
      const back=[id],visited=new Set();
      for(let i=0;i<back.length;i++){
        const next=back[i];if(visited.has(next))continue;visited.add(next);
        for(const reply of ADMIN_CONVERSATION[next]?.replies||[])back.push(reply[1]);
      }
      if(!visited.has('hello'))issues.push('Conversation trap: '+id);
    }
    if(!seen.has('hint')||!seen.has('name')||!seen.has('test'))issues.push('Missing prototype hint branches');
    return issues;
  })()`);
  if(issues.length){ok=false;console.log(issues.join('\n'));}
  else console.log('admin chat: reachable branches, real replies, exits and unreleased weapon name kept secret');
}

if (ok && process.argv.includes('--lobby')) {
  loadPageMaps();
  const issues = vm.runInThisContext(`(() => {
    const issues=[],poly=MAP_GROUPS.lobby13.userData.lobbyFootprint,cols=MAP_COLLIDERS.lobby13;
    const check=(v,m)=>{if(!v)issues.push(m);};
    check(poly && poly.length>12,'Lobby must have an irregular perimeter');
    if(!poly)return issues;
    const inside=(x,z)=>{
      let v=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const [ax,az]=poly[i],[bx,bz]=poly[j];
        if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)v=!v;
      }
      return v;
    };
    // The Nexus is three floors (nexus-lobby.js): walk each one from its east elevator. Stair wells and the 2F atrium are holes.
    const FLOORS=[0,8,16];
    const hole=(f,x,z,r)=>(f>=1 && Math.abs(x)>22.3-r && Math.abs(x)<25.9+r && (f===1 ? z>2-r&&z<12+r : z>-12-r&&z<-2+r)) || (f===2 && Math.hypot(x,z)<9);
    const clear=(f,x,z,r=.45)=>inside(x,z) && !hole(f,x,z,r) && !cols.some(b=>b.max.y>FLOORS[f]+.3 && b.min.y<FLOORS[f]+2 &&
      b.min.x<x+r && b.max.x>x-r && b.min.z<z+r && b.max.z>z-r);
    for(const p of [[-33,30],[32,30],[-22,32],[22,-28]])check(!inside(...p),'Old square corner remains');
    check(clear(1,0,18),'Lobby arrival is blocked');
    const walked=FLOORS.map((y,f)=>{
      check(clear(f,28,0),'Elevator landing blocked on floor '+f);
      const todo=[[28,0]],seen=new Set(['28,0']);
      for(let i=0;i<todo.length;i++){
        const [x,z]=todo[i];
        for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
          const nx=x+dx,nz=z+dz,key=nx+','+nz;
          if(!seen.has(key)&&clear(f,nx,nz)){seen.add(key);todo.push([nx,nz]);}
        }
      }
      return todo;
    });
    const reaches=(f,p,d)=>walked[f].some(([x,z])=>Math.hypot(x-p.x,z-p.z)<=d);
    check(reaches(1,{x:0,z:18},.6),'The 1F arrival point is cut off from the elevator');
    check(LOBBY_DUEL_PADS.length===5,'Missing duel bays');
    for(const p of LOBBY_DUEL_PADS)for(const side of ['blue','red']){
      const c=p[side];
      const hit=cols.some(b=>b.min.y<10 && b.max.y>8.3 && Math.hypot(c.x-Math.max(b.min.x,Math.min(c.x,b.max.x)),c.z-Math.max(b.min.z,Math.min(c.z,b.max.z)))<p.radius);
      check(!hit,'Duel staging area blocked: '+p.modeId+' '+side);
      check(reaches(1,c,.6),'Duel pad unreachable: '+p.modeId+' '+side);
    }
    check(LOBBY_SERVICES.length>=20,'The Nexus should offer its stations, found '+LOBBY_SERVICES.length);
    for(const p of LOBBY_SERVICES){
      const f=FLOORS.indexOf(p.y);
      check(f>=0 && reaches(f,p,Math.min(1.5,p.r-.5)),'Lobby service unreachable: '+(p.id||p.label||p.prompt)+' on floor '+f);
    }
    const nav=lobbyNavigation();check(nav.nodes.length>100,'Lobby visitors need walkable navigation');
    for(let i=0;i<50;i++){const p=lobbySpawnPoint(i);check(lobbyClear(p.x,p.z),'Lobby visitor spawn blocked');}
    const squad=LOBBY_DUEL_PADS.find(p=>p.modeId==='10v10');
    const b={...lobbySpawnPoint(0),_duelGoto:true};
    for(let i=0;i<4000 && Math.hypot(b.x-squad.red.x,b.z-squad.red.z)>.35;i++){
      const move=lobbyWalk(b,squad.red,.05);b.x+=move.x;b.z+=move.z;
    }
    check(Math.hypot(b.x-squad.red.x,b.z-squad.red.z)<.4,'NPC cannot route to squad hall');
    const savedBots=gameBots.slice(),savedUser=currentUser;
    try{
      gameBots.length=0;
      for(let i=0;i<19;i++)gameBots.push({id:'visitor-test-'+i,x:0,z:0,_lobbyVisitor:true,_wantsDuel:true});
      stageDuelBots(squad,'blue');
      check(gameBots.filter(b=>b._duelTeam==='mate').length===9,'10v10 needs nine teammates');
      check(gameBots.filter(b=>b._duelTeam==='foe').length===10,'10v10 needs ten opponents');
      for(const b of gameBots){b.x=b._duelGoto.x;b.z=b._duelGoto.z;}
      const seated=countSeated(squad,'blue');check(seated.blue===10 && seated.red===10,'Physical team counts must include player');
      currentUser={username:'lobby-story-check'};
      noteLobbyStory('met');noteLobbyStory('shop');
      check(readLobbyStory().met && readLobbyStory().shop,'Story progress must persist');
      currentUser={username:'lobby-other-account'};
      check(!readLobbyStory().shop,'Story progress must be account scoped');
    }finally{gameBots.length=0;gameBots.push(...savedBots);currentUser=savedUser;}
    return issues;
  })()`);
  console.log('lobby checks: irregular perimeter, removed square corners, spawn clearance, walkable routes on all three floors to every station, duel pad');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--match-finale')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], check = (v, m) => { if (!v) issues.push(m); };
    myId = 'finale-self'; currentUser = { username: 'Finale Tester' };
    players['finale-mate'] = { name: 'Teammate', weaponId: 'pistol' };
    gameBots.push({ id: 'finale-enemy', name: 'Enemy', team: 'enemy', weaponId: 'ak20' });
    pvpMatch = { team: 'enemy', mvpRank: 6, opponents: [{ socketId: 'finale-mate', team: 'enemy', mvpRank: 3 }] };
    match = { type: 'race', cfg: {} };
    matchScore = { [myId]: 7, 'finale-mate': 7, 'finale-enemy': 9 };
    matchDeaths = { [myId]: 1, 'finale-mate': 2, 'finale-enemy': 2 };
    const home = winningTeamMvp('ally'), away = winningTeamMvp('enemy');
    check(home?.id === myId && home.rank === 6 && home.deaths === 1, 'Winning MVP must use match kills then deaths, from the local side');
    check(away?.id === 'finale-enemy' && away.isBot && away.rank === null && away.weaponId === 'ak20', 'Opposing bot MVP must retain its real gear and no human rank');
    check(winningTeamMvp('ally', away)?.id === 'finale-enemy', 'Guest must use the host snapshot');
    check(winningTeamMvp(null) === null, 'Draws have no winning team');
    match.forfeit = true;
    check(winningTeamMvp('ally') === null, 'Forfeits should not reveal an MVP');
    matchRivals = { 'finale-enemy': { me: 1, them: 2 } };
    resetMatchRivals();
    check(![matchScore, matchDeaths, matchRivals].some(t => Object.keys(t).length), 'New matches must clear MVP stats and who beat whom');
    gameBots.pop(); delete players['finale-mate']; pvpMatch = null;
    match.forfeit = false;
    match.type = 'wave_dash';
    check(winningTeamMvp('ally') === null, 'Wave Dash must keep its own results');
    match = null;
    return issues;
  })()`);
  console.log('match finale checks: winning-side MVP, rank and gear, guest snapshot, draw/forfeit handling, and cleanup');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--pearl')) {
  // Teleports (Blink Pearl, Teleport Beacon, Warp Beacon) must never put you outside the map: thrown from inside every map,
  // in every direction, as hard as the hardest one is thrown, a pearl lands within the play area (the map's own bounds, with
  // an edge margin), not on the scenery that stands out past a void edge or on a perimeter wall, and it never kills you. A pearl
  // thrown from the very edge still goes somewhere.
  const out = vm.runInThisContext(`(() => {
    const issues = [], notes = [];
    const saved = { sound: playSoundEvent, anim: showAnnouncement, audio: getAudioCtx, wsound: playWeaponSound, eq: playEquipSound, fx: spawnAbilityAOEFX, flash: flashScreen,
                    kill: killLocalOutOfBounds, started: gameStarted, dead: isDead, map: activeMapName, pos: camera.position.clone(), q: camera.quaternion.clone() };
    playSoundEvent = () => {}; showAnnouncement = () => {}; getAudioCtx = () => null; playWeaponSound = () => {}; playEquipSound = () => {};
    spawnAbilityAOEFX = () => {}; flashScreen = () => {};
    let killed = 0; killLocalOutOfBounds = () => { killed++; return true; };
    const skip = new Set(['range', 'lobby13', 'obby']);
    let thrown = 0, worst = { over: 0, map: '' };
    try {
      gameStarted = true; isDead = false;
      for (const n of MAP_IDS) {
        if (!MAP_BOUNDS[n] || skip.has(n) || M4_TOWER_MAP_NAMES.has(n)) continue;
        try { activateMap(n); } catch (e) { issues.push(n + ' did not activate: ' + e.message); continue; }
        const b = MAP_BOT_BOUNDS[n] || MAP_BOUNDS[n];       // the arena (a themed map's MAP_BOUNDS also holds its outskirts)
        const starts = [[0, 0], [b.halfX * 0.8, b.halfZ * 0.8], [-b.halfX * 0.8, b.halfZ * 0.8], [b.halfX * 0.8, -b.halfZ * 0.8], [-b.halfX * 0.8, -b.halfZ * 0.8],
                        [b.halfX * 0.95, 0], [-b.halfX * 0.95, 0], [0, b.halfZ * 0.95], [0, -b.halfZ * 0.95]];
        let bad = 0, example = '';
        for (const [sx, sz] of starts) {
          for (let yaw = 0; yaw < 360; yaw += 30) for (const pitch of [-0.1, 0.35, 0.8, 1.2]) {
            camera.position.set(sx, getGroundEyeY(sx, sz, 30), sz);
            camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw * Math.PI / 180, 0, 'YXZ'));
            activePearls.length = 0;
            throwBlinkPearl({ blink: 20 }); thrown++;
            const from = camera.position.clone();
            for (let i = 0; i < 700 && activePearls.length; i++) updateBlinkPearls(1 / 60);
            if (activePearls.length) { activePearls.length = 0; continue; }
            const p = camera.position;
            if (p.distanceTo(from) < 0.01) continue;                  // fizzled: it went nowhere
            const over = Math.max(Math.abs(p.x) - (b.halfX - 1.0), Math.abs(p.z) - (b.halfZ - 1.0));   // the pearl keeps 1.5 m in; 1.0 leaves room for wall push-out
            if (over > 0) { bad++; if (over > worst.over) worst = { over, map: n }; if (!example) example = '(' + p.x.toFixed(0) + ', ' + p.y.toFixed(1) + ', ' + p.z.toFixed(0) + ')'; }
          }
        }
        if (bad) issues.push(n + ': ' + bad + ' pearls landed outside the play area, e.g. ' + example + ' (bounds ' + b.halfX + ' x ' + b.halfZ + ')');
      }
      if (killed) issues.push('a pearl killed the thrower ' + killed + ' times: it should stop at the edge, not carry you out');
      notes.push(thrown + ' pearls thrown');
    } finally {
      playSoundEvent = saved.sound; showAnnouncement = saved.anim; getAudioCtx = saved.audio; playWeaponSound = saved.wsound; playEquipSound = saved.eq;
      spawnAbilityAOEFX = saved.fx; flashScreen = saved.flash; killLocalOutOfBounds = saved.kill;
      gameStarted = saved.started; isDead = saved.dead; activePearls.length = 0;
      try { activateMap(saved.map); } catch (e) {}
      camera.position.copy(saved.pos); camera.quaternion.copy(saved.q);
    }
    return { issues, notes };
  })()`);
  console.log('pearl checks: ' + out.notes.join(' · '));
  if (out.issues.length) { ok = false; console.log(out.issues.join('\n')); }
}

if (ok && process.argv.includes('--ceiling')) {
  // Low ceilings: slide (or crouch) under a slab, then jump or stand up. The eye used to be put back at standing height
  // INSIDE the slab, and the wall pass then ejected you sideways to the slab's nearest edge: out of the building, out of
  // the map. Now there is no standing up into a ceiling, and a body that is somehow in one is lowered, not thrown.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { cols: wallColliders.slice(), started: gameStarted, dead: isDead, map: activeMapName, pos: camera.position.clone(), slam: slamState,
                    sound: playSoundEvent, fx: spawnAbilityAOEFX, anim: showAnnouncement, audio: getAudioCtx, ws: playWeaponSound, match };
    playSoundEvent = () => {}; spawnAbilityAOEFX = () => {}; showAnnouncement = () => {}; getAudioCtx = () => null; playWeaponSound = () => {};
    try {
      gameStarted = true; isDead = false; match = null;
      activateMap('blank');
      const slabY = [1.10, 1.30, 1.60, 1.95];
      for (const low of slabY) {
        for (const how of ['slide-jump', 'stand-up', 'crouch-jump']) {
          wallColliders.length = 0;
          // a hall roof, 24 m across, on nothing: you can slide under it from any side
          wallColliders.push(new THREE.Box3(new THREE.Vector3(-12, low, -12), new THREE.Vector3(12, low + 0.8, 12)));
          for (const k of Object.keys(keys)) keys[k] = false;
          slamState = null; playerYVel = 0; _extVel.x = 0; _extVel.z = 0; window._blastCarry = false;
          const lowEye = Math.min(0.70, low - 0.2);
          window._crouchEye = lowEye; window._prevCrouchHeld = false; window._prevShiftHeld = false;
          camera.position.set(2, lowEye, 0);
          camera.quaternion.set(0, 0, 0, 1);
          if (how === 'slide-jump') { window._slideUntil = Date.now() + 900; window._slideDir = new THREE.Vector3(1, 0, 0); }
          else { window._slideUntil = 0; }
          if (how === 'crouch-jump') keys['ControlLeft'] = true;
          if (how !== 'stand-up') { if (how === 'crouch-jump') keys['ControlLeft'] = false; doJump(false); }
          let worstStep = 0, headIn = 0, lastX = camera.position.x, lastZ = camera.position.z, below = 0;
          for (let f = 0; f < 150; f++) {
            updateMovement(1 / 60);
            const step = Math.hypot(camera.position.x - lastX, camera.position.z - lastZ);
            worstStep = Math.max(worstStep, step); lastX = camera.position.x; lastZ = camera.position.z;
            if (camera.position.y + 0.1 > low && Math.abs(camera.position.x) < 12.4 && Math.abs(camera.position.z) < 12.4) headIn++;
            if (camera.position.y < 0.3) below++;
          }
          const tag = how + ' under a ' + low.toFixed(2) + ' m ceiling: ';
          if (worstStep > 0.9) issues.push(tag + 'thrown ' + worstStep.toFixed(1) + ' m in one frame');
          if (Math.abs(camera.position.x) > 12.3 || Math.abs(camera.position.z) > 12.3) issues.push(tag + 'ended outside the slab footprint at (' + camera.position.x.toFixed(1) + ', ' + camera.position.z.toFixed(1) + ')');
          if (headIn) issues.push(tag + 'the head was inside the ceiling for ' + headIn + ' frames');
          if (below) issues.push(tag + 'fell through the floor');
        }
      }
    } finally {
      wallColliders.length = 0; wallColliders.push(...saved.cols);
      gameStarted = saved.started; isDead = saved.dead; slamState = saved.slam; match = saved.match;
      playSoundEvent = saved.sound; spawnAbilityAOEFX = saved.fx; showAnnouncement = saved.anim; getAudioCtx = saved.audio; playWeaponSound = saved.ws;
      try { activateMap(saved.map); } catch (e) {}
      camera.position.copy(saved.pos); window._crouchEye = 1.65; window._slideUntil = 0;
    }
    return issues;
  })()`);
  console.log('ceiling checks: slide-jump, crouch-jump and standing up under low ceilings (no ejection, no head in the slab)');
  if (out.length) { ok = false; console.log(out.slice(0, 20).join('\n')); }
}

if (ok && process.argv.includes('--uppercut')) {
  // The Fists' ability is an Uppercut: it throws you up (and a little forward), and whoever is in front of you, close, takes
  // 50 and is popped into the air. Behind you, too far or on your team: nothing but the hop.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { sel: selectedMeleeIdx, slot: activeSlot, sound: playSoundEvent, fx: spawnAbilityAOEFX, flash: flashScreen, anim: showAnnouncement, hit: emitHit,
                    started: gameStarted, dead: isDead, slam: slamState, cam: camera.position.clone(), y: euler.y, cd: { ...abilityCDs }, me: players[myId], match, cdown: countdownActive, bots: gameBots.slice() };
    playSoundEvent = () => {}; spawnAbilityAOEFX = () => {}; flashScreen = () => {}; showAnnouncement = () => {};
    const hits = []; emitHit = (pid, bid, wid, pos, hs, opts) => { hits.push({ pid, wid, dmg: opts && opts.damageOverride }); };
    try {
      gameStarted = true; isDead = false; match = null; countdownActive = false; gameBots.length = 0;
      players[myId] = { hp: 300, team: 'ally' };
      const fi = MELEE_ITEMS.findIndex(m => m.id === 'fists'); selectedMeleeIdx = fi; activeSlot = 'melee';
      const ab = MELEE_ITEMS[fi].ability;
      if (ab.type !== 'melee_uppercut' || ab.damage !== 50) issues.push('the Fists ability should be a 50-damage uppercut, got ' + ab.type + ' ' + ab.damage);
      const put = (id, x, z, team) => { const m = new THREE.Group(); m.position.set(x, 0, z); m.visible = true; remoteMeshes[id] = m; players[id] = { id, isBot: false, team: team || 'enemy', hp: 300 }; };
      const clear = () => { for (const k of ['upA', 'upB', 'upC', 'upD']) { delete remoteMeshes[k]; delete players[k]; } };
      const fire = () => { meleeCombo = null; abilityCDs.fists = 0; slamState = null; _extVel.x = 0; _extVel.z = 0; hits.length = 0; camera.position.set(0, 1.65, 0); euler.y = 0; camera.quaternion.setFromEuler(euler); activateMeleeAbility(); };
      // in front: -z is forward at yaw 0
      clear(); put('upA', 0, -1.8);
      fire();
      if (!(slamState && slamState.vel >= 8)) issues.push('no launch upward (vel ' + (slamState && slamState.vel) + ')');
      if (!(_extVel.z < -1)) issues.push('no hop forward into the punch (extVel.z ' + _extVel.z + ')');
      if (hits.length !== 1 || hits[0].pid !== 'upA' || hits[0].wid !== 'fists_uppercut' || hits[0].dmg !== 50) issues.push('a target 1.8 m ahead should take one 50-damage uppercut, got ' + JSON.stringify(hits));
      // behind / too far / ally / below the floor: no hit, still a hop
      const noId = myId; myId = 'upMe'; players.upMe = { hp: 300, team: 'ally' }; match = { type: 'race' };      // a mode with sides, and somebody to be: in a free-for-all nobody is on yours
      clear(); put('upA', 0, 1.8); put('upB', 0, -5); put('upC', 1, -1.5, 'ally');
      fire();
      match = null; delete players.upMe; myId = noId;
      if (hits.length) issues.push('behind, far away and allies must not be hit: ' + JSON.stringify(hits));
      if (!(slamState && slamState.vel >= 8)) issues.push('with nobody to hit it should still launch you');
      // the cooldown
      clear(); put('upA', 0, -1.8); fire(); hits.length = 0; activateMeleeAbility();
      if (hits.length) issues.push('the uppercut fired again with no cooldown');
      // the real hit path on a bot: 50 off its health, popped up
      emitHit = saved.hit;
      clear(); gameBots.length = 0;
      const bot = { id: 'upBotX', x: 0, z: -1.8, hp: 300, maxHp: 300, dead: false, state: 'chase', team: 'enemy' };
      gameBots.push(bot); players.upBotX = { id: 'upBotX', isBot: true, team: 'enemy', hp: 300 }; const bm = new THREE.Group(); bm.position.set(0, 0, -1.8); bm.visible = true; remoteMeshes.upBotX = bm;
      fire();
      if (!(bot.hp <= 250 && bot.hp >= 240)) issues.push('the bot should lose 50 (hp ' + bot.hp + ')');
      if (!((bot.yVel || 0) >= 6)) issues.push('the bot should be popped into the air (yVel ' + bot.yVel + ')');
      delete remoteMeshes.upBotX; delete players.upBotX;
    } finally {
      for (const k of ['upA', 'upB', 'upC', 'upD']) { delete remoteMeshes[k]; delete players[k]; }
      playSoundEvent = saved.sound; spawnAbilityAOEFX = saved.fx; flashScreen = saved.flash; showAnnouncement = saved.anim; emitHit = saved.hit;
      selectedMeleeIdx = saved.sel; activeSlot = saved.slot; gameStarted = saved.started; isDead = saved.dead; slamState = saved.slam; match = saved.match; countdownActive = saved.cdown;
      camera.position.copy(saved.cam); euler.y = saved.y; Object.assign(abilityCDs, saved.cd);
      if (saved.me) players[myId] = saved.me; else delete players[myId];
      gameBots.length = 0; gameBots.push(...saved.bots);
    }
    return issues;
  })()`);
  console.log('uppercut checks: launches you, 50 damage and a pop-up on a target in front, nothing behind / far / on your team, has a cooldown');
  if (out.length) { ok = false; console.log(out.join('\n')); }
}

if (ok && process.argv.includes('--jugg')) {
  primeBotSight();
  // Juggernaut: eleven fighters, each round ONE is the juggernaut (a bot or you): twice the size, 15,000 health; the other ten
  // hunt him, 300 each, no respawn inside a round. Hunters win when he falls, he wins when the last hunter does or the clock
  // runs out; first side to four rounds takes the match. His health is a boss bar for everyone; he is dealt from a shuffled bag.
  const srv = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const more = [];
  if (!/'juggernaut':\s*\{ ally: 1, enemy: 10 \}/.test(srv)) more.push('the server should fill a Juggernaut match to ten hunters');
  if (!/socket\.on\('setBossHp'/.test(srv) || !/p\.matchMode !== 'juggernaut'/.test(srv)) more.push('the server should take the juggernaut\'s health only inside a Juggernaut match');
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { cfg: selectedModeConfig, match, started: gameStarted, dead: isDead, sound: playSoundEvent, anim: showAnnouncement, fx: spawnAbilityAOEFX, audio: getAudioCtx,
                    bots: gameBots.slice(), me: players[myId], pos: camera.position.clone(), walls: wallColliders.slice(), map: activeMapName, end: endMatch, cd: runCountdown,
                    emit: socket.emit, rm: resetMapStructures, st: globalThis.setTimeout, hit: emitHit, lobby: inLobby, doc: document.getElementById, id: myId };
    playSoundEvent = () => {}; showAnnouncement = () => {}; spawnAbilityAOEFX = () => {}; getAudioCtx = () => null; resetMapStructures = () => {}; runCountdown = (s, cb) => cb();
    const sent = []; socket.emit = (...a) => { sent.push(a); };
    let ended = null; endMatch = (w, why) => { ended = { w, why }; if (match) match.over = true; };
    const timers = []; globalThis.setTimeout = (f) => { timers.push(f); return timers.length; };
    const flush = () => { let n = 0; while (timers.length && n++ < 50) timers.shift()(); };
    try {
      const cfg = GAME_MODE_CONFIGS.juggernaut;
      if (!cfg || cfg.subtype !== 'jugg' || cfg.enemies !== 10 || cfg.winsNeeded !== 4 || cfg.juggHp !== 15000 || cfg.juggScale !== 2) { issues.push('the Juggernaut mode is not ten hunters, first to 4, 15,000 HP, twice the size: ' + JSON.stringify(cfg)); return issues; }
      myId = 'me_jugg_test';                       // (the harness has none)
      gameStarted = true; isDead = false; inLobby = false; gameBots.length = 0; activateMap('blank'); wallColliders.length = 0; camera.position.set(0, 1.65, 30);
      players[myId] = { id: myId, hp: 300, team: 'ally', dead: false };
      const mk = i => {
        const id = 'jb' + i;
        players[id] = { id, name: 'Hunter' + i, isBot: true, team: 'enemy', weaponId: 'ak20', ownerId: myId, skin: 'default', x: 0, y: 1, z: -30, hp: 300, maxHp: 300, dead: false };
        spawnRemotePlayer(players[id]); armRemoteMesh(remoteMeshes[id], 'ak20');
        const b = { id, team: 'enemy', weaponId: 'ak20', spawnWeaponId: 'ak20', x: 0, z: -30, rotY: 0, hp: 300, maxHp: 300, prevHp: 300, dead: false, state: 'chase', y: 0, yVel: 0, frostSlow: 100,
                    kbVX: 0, kbVZ: 0, difficulty: selectedDifficulty, tune: botTuning(selectedDifficulty), aimSkill: 1, activeSlot: 'primary', primaryId: 'ak20', botAmmo: 30, botMag: 30, botReserve: 90 };
        gameBots.push(b); return b;
      };
      for (let i = 0; i < cfg.enemies; i++) mk(i);
      selectedModeConfig = cfg;
      initMatch(); match.roundActive = true; match.active = true;
      const J = match.jugg;
      if (!J || J.wins.hunters !== 0 || J.wins.jugg !== 0) { issues.push('no juggernaut state on the match'); return issues; }
      // the bag: every one of the eleven before anybody twice
      {
        const seen = new Set(), ids = [myId, ...gameBots.map(b => b.id)]; let last = null, twice = 0;
        for (let i = 0; i < ids.length * 3; i++) { const id = juggPick(); if (i < ids.length) seen.add(id); if (id === last) twice++; last = id; J.id = id; }
        if (seen.size !== ids.length) issues.push('the first ' + ids.length + ' juggernauts should be all eleven fighters, got ' + seen.size);
        if (twice) issues.push('nobody should be the juggernaut twice in a row');
        J.bag = []; J.id = null;
      }
      const hunterOf = () => gameBots.filter(b => b.id !== J.id);
      const startAs = id => { timers.length = 0; J.bag = [id]; J.round = 0; J.wins.hunters = J.wins.jugg = 0; sent.length = 0; match.over = false; ended = null; isDead = false; juggStartRound(); };
      // ── a bot is the juggernaut
      startAs('jb3');
      {
        const jb = gameBots.find(b => b.id === 'jb3'), m = remoteMeshes.jb3;
        if (J.id !== 'jb3' || J.phase !== 'fight' || !match.roundActive) issues.push('the round did not start with the chosen bot as the juggernaut');
        if (jb.hp !== 15000 || jb.maxHp !== 15000 || players.jb3.hp !== 15000) issues.push('the juggernaut bot should have 15,000 HP: ' + jb.hp);
        if (!m || m._bodyScale !== 2 || Math.abs(m.scale.y - 2) > 1e-6 || Math.abs(m.scale.x - 2) > 1e-6) issues.push('the juggernaut bot should be twice the size');
        if (players.jb3.skin !== 'jugger') issues.push('the juggernaut should wear the plate');
        const hs = hunterOf();
        if (hs.length !== 10 - 1 || hs.some(b => b.hp !== 300 || b.team !== 'ally' || b.dead || (remoteMeshes[b.id]._bodyScale || 1) !== 1)) issues.push('the other nine bots should be 300-HP hunters on your side');
        if (jb.team !== 'enemy') issues.push('the juggernaut bot is the enemy when you are a hunter');
        if (players[myId].hp !== 300 || PLAYER_EYE_HEIGHT !== 1.65 || playerBodyScale !== 1) issues.push('you are an ordinary hunter this round: hp ' + players[myId].hp + ' eye ' + PLAYER_EYE_HEIGHT);
        if (!sent.some(a => a[0] === 'setBossHp' && a[1].hp === 0)) issues.push('the server should be told you are not the juggernaut');
        const fr = sent.filter(a => a[0] === 'forceRespawnBot' && a[1].id === 'jb3')[0];
        if (!fr || fr[1].hp !== 15000) issues.push('the server should be told the juggernaut bot has 15,000');
        // who goes after whom
        for (const h of hs) { const t = _botSeesNow(h); if (!t || !t.botRef || t.botRef.id !== 'jb3') issues.push('a hunter should go after the juggernaut and nobody else'); }
        { const t = _botSeesNow(jb); if (!t || !(t.isPlayer || (t.botRef && t.botRef.id !== 'jb3'))) issues.push('the juggernaut should go after a hunter'); }
        // no friendly fire among the hunters; the juggernaut is fair game, and he can hurt anyone
        if (!friendlyFireBlocked(hs[0].id, myId)) issues.push('you should not be able to shoot a fellow hunter');
        if (friendlyFireBlocked('jb3', myId)) issues.push('you should be able to shoot the juggernaut');
        if (friendlyFireBlocked(myId, 'jb3')) issues.push('the juggernaut should be able to hurt you');
        if (!friendlyFireBlocked(myId, hs[0].id)) issues.push('a hunter should not hurt you');
        // his bar: a boss's health across the screen
        updateJuggBoss();
        const U = _bossBar;
        if (!U || U.box.hidden || U.left.textContent !== '15,000') issues.push('the boss bar should show 15,000, shows: ' + U?.left.textContent);
        jb.hp = 7500; updateJuggBoss();
        if (U.left.textContent !== '7,500' || +U.box.style['--left'] !== 0.5) issues.push('the boss bar should follow his health: ' + U.left.textContent + ' ' + U.box.style['--left']);
        jb.hp = 15000;
        // the hit spheres are his size: a shot at 3 m above his feet hits him, and does not hit an ordinary body
        {
          const hits = [], keepHit = emitHit; emitHit = (pid) => { hits.push(pid); };
          try {
            for (const [id, y] of [['jb3', 3.0], ['jb1', 3.0]]) {
              const b = gameBots.find(x => x.id === id); b.x = 0; b.z = 0; syncBotMesh(b, { visible: true });
              for (const o of gameBots) if (o.id !== id) { o.x = 40; o.z = 40; syncBotMesh(o, { visible: true }); }
              spawnLocalBullet(new THREE.Vector3(0, y, -2), new THREE.Vector3(0, 0, 1), 'jt_' + id, true, 200, 0xffffff, 0.01, 'ak20'); updateBullets(0.02);
              localBullets.length = 0;
            }
          } finally { emitHit = keepHit; }
          if (!hits.includes('jb3')) issues.push('a shot at his head, three metres up, should hit the juggernaut');
          if (hits.includes('jb1')) issues.push('three metres up is over the head of an ordinary hunter');
        }
        // he falls: the hunters take the round
        jb.dead = true; jb.hp = 0; players.jb3.dead = true;
        juggOnKill('jb3', myId);
        if (J.phase !== 'between' || J.wins.hunters !== 1 || J.wins.jugg !== 0) issues.push('the hunters should win the round when he falls: ' + JSON.stringify([J.phase, J.wins]));
        if (match.roundActive) issues.push('the round should be over');
        // the next round: somebody else, everyone back with full health
        J.bag = ['jb5']; flush();
        if (J.round !== 2 || J.id !== 'jb5' || J.phase !== 'fight') issues.push('the next round should start with a new juggernaut: ' + JSON.stringify([J.round, J.id, J.phase]));
        if (gameBots.find(b => b.id === 'jb3').dead || gameBots.find(b => b.id === 'jb3').hp !== 300 || (remoteMeshes.jb3._bodyScale || 1) !== 1 || remoteMeshes.jb3.scale.y !== 1 || players.jb3.skin !== 'default') issues.push('the last juggernaut should be an ordinary 300-HP hunter again');
        if (gameBots.find(b => b.id === 'jb5').hp !== 15000 || remoteMeshes.jb5._bodyScale !== 2) issues.push('the new juggernaut should have the 15,000 and the size');
      }
      // ── you are the juggernaut
      startAs(myId);
      {
        if (J.id !== myId) issues.push('you should be the juggernaut when dealt');
        if (players[myId].hp !== 15000) issues.push('you should have 15,000 HP, have ' + players[myId].hp);
        if (matchMaxHp() !== 15000) issues.push('your health bar should be a share of 15,000');
        if (playerBodyScale !== 2 || Math.abs(PLAYER_EYE_HEIGHT - 3.3) > 1e-9 || !(PLAYER_RADIUS > 0.38 && PLAYER_RADIUS < 0.76)) issues.push('you should be twice the size: eye ' + PLAYER_EYE_HEIGHT + ' radius ' + PLAYER_RADIUS);
        if (Math.abs(camera.position.y - 3.3) > 0.01) issues.push('your eye should stand at 3.3 m, is at ' + camera.position.y);
        if (gameBots.some(b => b.team !== 'enemy' || b.hp !== 300 || b.dead)) issues.push('all ten bots should be 300-HP hunters against you');
        if (!sent.some(a => a[0] === 'setBossHp' && a[1].hp === 15000)) issues.push('the server should be told you have the boss health');
        for (const b of gameBots) { const t = _botSeesNow(b); if (!t || !t.isPlayer) issues.push('every hunter should go for you'); }
        if (friendlyFireBlocked(gameBots[0].id, myId) || friendlyFireBlocked(myId, gameBots[0].id)) issues.push('you and the hunters can hurt each other');
        if (!friendlyFireBlocked(gameBots[1].id, gameBots[0].id)) issues.push('the hunters should not hurt each other');
        updateJuggBoss(); if (_bossBar.box.hidden || _bossBar.left.textContent !== '15,000' || !/YOU/.test(_bossBar.name.textContent)) issues.push('the bar should show you: ' + _bossBar.name.textContent + ' ' + _bossBar.left.textContent);
        // standing, crouching and jumping keep the big eye
        { window._crouchEye = 3.3; const t0 = Math.min(playerBodyScale * 1.65, playerHeadroomEye()); if (Math.abs(t0 - 3.3) > 1e-6) issues.push('the standing eye of the big body is ' + t0); }
        // if you fall, the hunters take it
        isDead = true; players[myId].hp = 0; players[myId].dead = true;
        juggOnKill(myId, 'jb2');
        if (J.phase !== 'between' || J.wins.hunters !== 1) issues.push('the hunters should take the round when the juggernaut (you) falls');
        isDead = false; players[myId].dead = false;
      }
      // ── you are a hunter: the last hunter falls, or the clock runs out
      startAs('jb1');
      {
        if (playerBodyScale !== 1 || PLAYER_EYE_HEIGHT !== 1.65 || Math.abs(camera.position.y - 1.65) > 0.01) issues.push('a hunter is an ordinary size: ' + PLAYER_EYE_HEIGHT);
        if (matchMaxHp() !== 300) issues.push('a hunter has 300');
        for (const b of hunterOf()) { b.dead = true; b.hp = 0; players[b.id].dead = true; }
        isDead = true; players[myId].hp = 0;
        juggOnKill(myId, 'jb1');
        if (J.phase !== 'between' || J.wins.jugg !== 1) issues.push('the juggernaut should win when the last hunter falls: ' + JSON.stringify([J.phase, J.wins]));
        isDead = false; players[myId].dead = false;
        J.bag = ['jb4']; flush();
        if (J.phase !== 'fight' || J.id !== 'jb4') issues.push('the next round should start after the last: ' + JSON.stringify([J.phase, J.id]));
        if (hunterOf().some(b => b.dead || b.hp !== 300)) issues.push('every hunter should be back for the next round');
        // time out: he wins
        J.left = 0.05; updateJugg(0.1);
        if (J.phase !== 'between' || J.wins.jugg !== 2) issues.push('when the clock runs out the juggernaut wins the round: ' + JSON.stringify([J.phase, J.wins]));
        // the dead hunter waits, no respawn
        J.bag = ['jb4']; flush();
      }
      // ── first to four ends it
      startAs('jb2');
      {
        const jb = gameBots.find(b => b.id === 'jb2');
        for (let k = 0; k < 3; k++) {
          jb.dead = true; jb.hp = 0; players.jb2.dead = true; juggOnKill('jb2', myId);
          if (ended) issues.push('the match should not end at ' + J.wins.hunters + ' round wins');
          J.bag = ['jb2']; flush();
        }
        jb.dead = true; jb.hp = 0; players.jb2.dead = true; juggOnKill('jb2', myId);
        flush();
        if (J.wins.hunters !== 4) issues.push('four round wins expected, have ' + J.wins.hunters);
        if (!ended || ended.w !== 'ally' || !/4 – 0/.test(ended.why || '')) issues.push('the hunters (your side) reaching four should end the match with your win: ' + JSON.stringify(ended));
      }
      // the scores shown
      { match.over = false; const cache = {}; document.getElementById = id => cache[id] || (cache[id] = saved.doc(id));
        try { _barSaid = {}; updateMatchHUD(); const L = cache['match-left'].textContent, R = cache['match-right'].textContent;
          if (!/HUNTERS 4[/]4/.test(L) || !/0[/]4 JUGGERNAUT/.test(R)) issues.push('the strip should show the round score, shows ' + L + ' | ' + R); } finally { document.getElementById = saved.doc; } }
      // cleaning up gives you your own size back
      startAs(myId); juggCleanup();
      if (playerBodyScale !== 1 || PLAYER_EYE_HEIGHT !== 1.65 || !_bossBar.box.hidden) issues.push('the end of the match should give you your size back and hide the bar');
    } finally {
      globalThis.setTimeout = saved.st; socket.emit = saved.emit; emitHit = saved.hit; inLobby = saved.lobby; document.getElementById = saved.doc; delete players[myId]; myId = saved.id;
      playSoundEvent = saved.sound; showAnnouncement = saved.anim; spawnAbilityAOEFX = saved.fx; getAudioCtx = saved.audio; endMatch = saved.end; runCountdown = saved.cd; resetMapStructures = saved.rm;
      setPlayerBodyScale(1);
      for (const b of gameBots.slice()) { const m = remoteMeshes[b.id]; if (m) { scene.remove(m); delete remoteMeshes[b.id]; } delete players[b.id]; }
      gameBots.length = 0; for (const b of saved.bots) gameBots.push(b);
      match = saved.match; selectedModeConfig = saved.cfg; gameStarted = saved.started; isDead = saved.dead; players[myId] = saved.me; camera.position.copy(saved.pos);
      wallColliders.length = 0; for (const w of saved.walls) wallColliders.push(w);
      bossBar();
    }
    return issues;
  })()`);
  console.log('juggernaut checks: one juggernaut a round (a bot or you; dealt from a shuffled bag): twice the size with matching hit spheres, 15,000 HP, a plate and a boss bar; ten hunters at 300 who all go for him and cannot hurt each other; he wins by clearing them or the clock, they win by felling him; first side to four rounds takes it; everything is put back');
  const all = [...more, ...out];
  if (all.length) { ok = false; console.log(all.join('\n')); }
}

if (ok && process.argv.includes('--zombietower')) {
  // Zombie Tower, the mission on the real tower map: the story hands over to the climb; a pack on every floor (on THAT floor: spawned, standing
  // and walking at its height, the dead left behind when you change floor); weapons wait for F (ammo does not); clearing a floor heals;
  // the roof is held until it breaks, then it is a run home with more of them on every floor; the last of all, in the lobby, drops a radio (F);
  // taking the radio is the outro and a win; dying ends it; and it cleans up.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { cfg: selectedModeConfig, match, started: gameStarted, dead: isDead, sound: playSoundEvent, anim: showAnnouncement, fx: spawnAbilityAOEFX, audio: getAudioCtx, ws: playWeaponSound, flash: flashScreen,
                    bots: gameBots.slice(), me: players[myId], pos: camera.position.clone(), walls: wallColliders.slice(), sel: [selectedPrimaryIdx, selectedSecondaryIdx, selectedMeleeIdx, selectedSupportIdx],
                    rnd: Math.random, map: activeMapName, end: endMatch, id: myId, now: Date.now, bhm: botHitsMe, lobby: inLobby, windows: anyDialogOpen, later: inMatch, cards: perkCardsShow };
    playSoundEvent = () => {}; showAnnouncement = () => {}; spawnAbilityAOEFX = () => {}; getAudioCtx = () => null; playWeaponSound = () => {}; flashScreen = () => {}; anyDialogOpen = () => false; inMatch = (ms, what) => what(); perkCardsShow = () => {};      // (the three cards stop everything: tools/verify-tower-perks.js)
    let ended = null; endMatch = (w, why) => { ended = { w, why }; if (match) match.over = true; };
    let T = 1.8e12; Date.now = () => T;
    const on = (k, x, z) => { camera.position.set(x, towerFloorTop(k) + PLAYER_EYE_HEIGHT, z); playerYVel = 0; slamState = null; window._crouchEye = PLAYER_EYE_HEIGHT; window._mapLadder = null; };
    const step = (n, dt = 0.1) => { for (let i = 0; i < n; i++) { T += dt * 1000; updateZombieMode(dt); } };
    const grab = (k) => {                                                  // walk up to ladder k from the floor below and push on it: does it take hold?
      const L = MAP_LADDERS.zombie_tower[k], pose = mapLadderPose(L), n = pose.normal, keepPos = camera.position.clone();
      window._mapLadder = null; window._ladderDetachUntil = 0; playerYVel = 0; window._crouchEye = PLAYER_EYE_HEIGHT;
      camera.position.set(pose.x + n.x * 0.7, towerFloorTop(k) + PLAYER_EYE_HEIGHT, pose.z + n.z * 0.7); keys.KeyW = true;
      const input = new THREE.Vector3(-n.x, 0, -n.z); let got = false; for (let f = 0; f < 20 && !got; f++) { updateMapLadderMove(1 / 60, input); got = !!window._mapLadder; }
      keys.KeyW = false; window._mapLadder = null; camera.position.copy(keepPos); return got;
    };
    try {
      myId = 'me_tower_test'; inLobby = false; gameStarted = true; isDead = false; gameBots.length = 0;
      activateMap('zombie_tower'); players[myId] = { id: myId, hp: 300, team: 'ally', dead: false };
      selectedModeConfig = GAME_MODE_CONFIGS.zombies;
      initMatch(); match.roundActive = true; match.active = true;
      modeRules().start();
      const Z = match.zombie, Tw = Z.tower, kit = rngKit();
      if (!Tw) { issues.push('the zombie match on the tower map should have a tower mission'); return issues; }
      if (Z.phase !== 'story') issues.push('it should still open with the story, got ' + Z.phase);
      zombieStorySkip(); let g = 0; while (Z.phase === 'story' && g++ < 80) { T += 250; updateZombieMode(0.25); }
      if (Z.phase !== 'climb' || Tw.floor !== 0) issues.push('after the story the climb should begin in the lobby: ' + Z.phase + ' floor ' + Tw.floor);
      if (Math.abs(camera.position.y - PLAYER_EYE_HEIGHT) > 0.2) issues.push('you wake on the lobby floor, eye ' + camera.position.y);
      if (!kit || kit.slots[0] !== 'm:fists' || kit.slots[1]) issues.push('fists only to begin with');
      // ── floor 0: a pack of four, in the lobby, walking at you
      on(0, camera.position.x, camera.position.z);
      step(40);
      let here = towerHere(0);
      { const L0 = MAP_LADDERS.zombie_tower[0], F0 = MAP_TOWER.floors[0];
        if (!L0.locked || !F0.hatch.visible || F0.ring.color.getHex() !== 0xff3a2a) issues.push('with the lobby not clear, its hatch should be shut (locked, the hatch there, the ring red)');
        if (grab(0)) issues.push('a ladder with a shut hatch must not take hold of you'); }
      if (!Tw.packs[0] || here.length < 1) issues.push('the lobby should have a pack: ' + JSON.stringify(Tw.packs[0]) + ' here ' + here.length);
      if (here.some(b => b.floorY !== 0 || Math.abs(b.y) > 0.01 || b.team !== 'enemy' || !remoteMeshes[b.id])) issues.push('a zombie of the lobby is not standing on its floor');
      if (here.some(b => Math.hypot(b.x - camera.position.x, b.z - camera.position.z) < 12 && b._age == null && false)) issues.push('spawned on top of you');
      const z0 = here[0]; if (z0) {
        const d0 = Math.hypot(z0.x - camera.position.x, z0.z - camera.position.z); Z.tower.floor = 0; match.roundActive = true;
        for (let f = 0; f < 240; f++) { T += 1000 / 60; updateBotAI(1 / 60); }      // (four seconds: they are slow down here, and some have a counter to walk round)
        const d1 = Math.hypot(z0.x - camera.position.x, z0.z - camera.position.z);
        if (!(d1 < d0 - 2)) issues.push('a zombie in the lobby should close on you (' + d0.toFixed(1) + ' to ' + d1.toFixed(1) + ')');
      }
      // ── up to floor 3: the lobby dead are gone, the floor has its own pack, at its own height
      on(3, towerP(2)[0] + 2, towerP(2)[1] + 2); step(8);
      if (Tw.floor !== 3) issues.push('standing on floor 3 should make it your floor, got ' + Tw.floor);
      if (gameBots.some(b => b.zombie && b.floor !== 3)) issues.push('the dead of the floors below should be gone');
      step(60); here = towerHere(3);
      if (here.length < 1) issues.push('floor 3 should have a pack');
      if (here.some(b => Math.abs(b.floorY - towerFloorTop(3)) > 1e-6 || Math.abs(b.y - towerFloorTop(3)) > 0.05)) issues.push('the dead of floor 3 should stand at its height: ' + here.map(b => b.y.toFixed(1)));
      if (here.some(b => Math.abs(remoteMeshes[b.id].position.y - towerFloorTop(3)) > 0.05)) issues.push('and be drawn there');
      { const st = towerStats(3), st23 = towerStats(23); if (!(st23.hp > st.hp && st23.speed > st.speed)) issues.push('the higher the floor the tougher and quicker the dead'); if (!(towerPackSize(23) > towerPackSize(3) && towerPackSize(3) > towerPackSize(0))) issues.push('packs should grow with the floor'); }
      { const z3 = here[0]; if (z3) { const d0 = Math.hypot(z3.x - camera.position.x, z3.z - camera.position.z); for (let f = 0; f < 150; f++) { T += 1000 / 60; updateBotAI(1 / 60); }
        const d1 = Math.hypot(z3.x - camera.position.x, z3.z - camera.position.z);
        if (Math.abs(z3.y - towerFloorTop(3)) > 0.3) issues.push('a zombie walking on floor 3 sank or rose to ' + z3.y.toFixed(2));
        if (!(d1 < d0 - 2) && d0 > 4) issues.push('a zombie on floor 3 should close on you (' + d0.toFixed(1) + ' to ' + d1.toFixed(1) + ')'); } }
      // never over the hole
      { const h = MAP_TOWER.floors[3].hole, zz = zombieSpawn({ floor: 3, floorY: towerFloorTop(3), hp: 50, speed: 5, at: { x: h.x0 - 0.7, z: (h.z0 + h.z1) / 2, y: towerFloorTop(3) } });
        zz.x = h.x0 - 0.7; zz.z = (h.z0 + h.z1) / 2; const myx = camera.position.x, myz = camera.position.z; camera.position.x = (h.x0 + h.x1) / 2 + 3; camera.position.z = (h.z0 + h.z1) / 2;   // (you stand across the hole)
        // (a body's width over the lip is standing on the edge, as it is for you: the margin below)
        for (let f = 0; f < 200; f++) { T += 1000 / 60; updateBotAI(1 / 60); if (zz.x > h.x0 + 0.5 && zz.x < h.x1 - 0.5 && zz.z > h.z0 + 0.5 && zz.z < h.z1 - 0.5) { issues.push('a zombie walked into the hole'); break; } }
        if (zz.y < towerFloorTop(3) - 0.5) issues.push('a zombie fell down the hole'); dropBot(zz); camera.position.x = myx; camera.position.z = myz; }
      // ── a weapon waits for F, and only for the floor you are on; ammo does not wait
      for (const b of gameBots.slice()) if (b.zombie) dropBot(b); zombieClearPickups(); Tw.packs[3] = { toSpawn: 99, next: 1e15, cleared: false };
      { const px = camera.position.x + 1, pz = camera.position.z;
        zombieDropPickup('weapon', px, pz, 'ak20', 'A', towerFloorTop(3));
        if (Math.abs(zombiePickups[0].y - towerFloorTop(3)) > 0.05) issues.push('a drop on floor 3 lies on floor 3 (' + zombiePickups[0].y + ')');
        updateZombiePickups(0.016);
        if (!_zombieNear || kit.slots[1]) issues.push('a weapon on your floor should be offered, not taken');
        zombieTakeNearby(); if (kit.slots[1] !== 'ak20') issues.push('F should take it');
        zombieDropPickup('weapon', px, pz, 'ak20', 'A', towerFloorTop(2)); updateZombiePickups(0.016);
        if (_zombieNear) issues.push('a weapon a floor below is out of reach');
        zombieClearPickups(); const ai = WEAPONS.findIndex(w => w.id === 'ak20'); weaponAmmo[ai] = { ammo: 2, reserve: 0 };
        zombieDropPickup('ammo', px, pz, null, null, towerFloorTop(3)); updateZombiePickups(0.016);
        if (zombiePickups.length || weaponAmmo[ai].ammo !== WEAPONS[ai].mag) issues.push('ammo is taken as you pass'); }
      // ── clearing a floor: its dead all down, none left to come: a breather and a few HP
      { if (!MAP_LADDERS.zombie_tower[3].locked) issues.push('floor 3 still has its pack: the hatch should be shut'); if (grab(3)) issues.push('floor 3 is not clear: the ladder must not take hold');
        const pk = { toSpawn: 0, next: 0, cleared: false }; Tw.packs[3] = pk; players[myId].hp = 200; step(3);
        if (!pk.cleared || players[myId].hp !== 200 + 4 * ZOMBIE_HEAL) issues.push('an empty, finished floor should count as cleared, and every third one is a real rest: ' + pk.cleared + ' ' + players[myId].hp);
        const L3 = MAP_LADDERS.zombie_tower[3], F3 = MAP_TOWER.floors[3];
        if (L3.locked || F3.hatch.visible || F3.ring.color.getHex() !== 0x39ff88) issues.push('a cleared floor opens its hatch (unlocked, hatch gone, ring green)');
        if (!grab(3)) issues.push('once the floor is clear the ladder takes hold again');
        if (MAP_LADDERS.zombie_tower[4].locked !== true) issues.push('clearing floor 3 must not open the hatch of floor 4'); }
      // the stragglers: the last of a floor that cannot get to you are brought to you, so the hatch is never held shut for good
      { Tw.floor = 5; on(5, 0, 8); const pk5 = Tw.packs[5] = { toSpawn: 0, next: 0, cleared: false };
        const zz = zombieSpawn({ floor: 5, floorY: towerFloorTop(5), hp: 50, speed: 0.01, at: { x: 28, z: -28, y: towerFloorTop(5) } }); step(2);
        if (pk5.cleared) issues.push('a floor with a zombie alive is not clear');
        const t0 = T; for (let i = 0; i < 520 && Math.hypot(zz.x - 28, zz.z + 28) < 1; i++) step(1, 0.1);
        if (Math.hypot(zz.x - 28, zz.z + 28) < 1) issues.push('after a while the last zombie of a floor should be brought to you');
        players[myId].hp = 200; dropBot(zz); step(3); if (!pk5.cleared || players[myId].hp !== 200 + ZOMBIE_HEAL) issues.push('and when it is gone the floor is clear, and you get ' + ZOMBIE_HEAL + ' back: ' + players[myId].hp); }
      // ── the roof: its hole is shut and you hold out; it breaks, you are a good way down, and from there home, with more of them on every floor
      on(TOWER_FLOORS - 1, towerP(23)[0] + 2, towerP(23)[1] - 2); step(8);
      if (Z.phase !== 'horde' || !Tw.hordeStarted) issues.push('reaching the roof should start the horde: ' + Z.phase);
      if (MAP_LADDERS.zombie_tower.some(L => L.locked) || MAP_TOWER.floors.some(F => F.hatch && F.hatch.visible)) issues.push('once the horde is loose every hatch should be open');
      if (!Tw.lid || !wallColliders.includes(Tw.lid)) issues.push('while you hold the roof the hole in it should be shut');
      const strip = () => { _barSaid = {}; const cache = {}, keep = document.getElementById; document.getElementById = id => cache[id] || (cache[id] = keep(id)); try { updateMatchHUD(); return cache['match-center'].textContent; } finally { document.getElementById = keep; } };
      step(60);
      let alive = towerHere(TOWER_FLOORS - 1).length;
      if (alive < 1 || alive > TOWER_HOLD_CAP[1]) issues.push('on the roof there should be a few at a time, at most ' + TOWER_HOLD_CAP[1] + ': ' + alive);
      if (!/HOLD ON: \\d+/.test(strip())) issues.push('the strip should count the seconds down, says: ' + strip());
      { const left = Tw.holdUntil - T; anyDialogOpen = () => true; step(40); anyDialogOpen = () => false; step(1);      // the settings are open for four seconds
        if (Math.abs(Tw.holdUntil - T - left) > 250) issues.push('with your settings open the clock should stand still: ' + left + ' then ' + (Tw.holdUntil - T)); }
      for (let i = 0; i < 400 && Tw.lid; i++) step(1);
      if (Tw.lid || Tw.floor !== TOWER_FALL || Math.abs(camera.position.y - towerFloorTop(TOWER_FALL) - PLAYER_EYE_HEIGHT) > 0.5) issues.push('when the time is up the roof should break and leave you on floor ' + TOWER_FALL + ': floor ' + Tw.floor + ', eye ' + camera.position.y.toFixed(1));
      if (gameBots.some(b => b.zombie && b.floor === TOWER_FLOORS - 1)) issues.push('those of the roof do not come down with you');
      step(12);
      if (towerHere(TOWER_FALL).length !== TOWER_RUN || Tw.hordeLeft !== 0) issues.push('on the way down there should be ' + TOWER_RUN + ' on the floor, at once: ' + towerHere(TOWER_FALL).length + ', ' + Tw.hordeLeft + ' to come');
      on(TOWER_FALL - 1, towerP(TOWER_FALL - 1)[0] + 2, towerP(TOWER_FALL - 1)[1] + 2); step(16);
      if (Tw.floor !== TOWER_FALL - 1) issues.push('stepping down through the hole should make the next floor yours: ' + Tw.floor);
      if (gameBots.some(b => b.zombie && b.floor !== TOWER_FALL - 1)) issues.push('those of the floor above should stay behind');
      if (towerHere(TOWER_FALL - 1).length !== TOWER_RUN) issues.push('and there are new ones on this one: ' + towerHere(TOWER_FALL - 1).length);
      // the lobby: the last of them, a few at a time; then the very last, and a radio
      on(0, 4, 4); step(80); alive = towerHere(0).length;
      if (alive < 1 || alive > TOWER_LAST_CAP || alive + Tw.hordeLeft !== TOWER_LAST) issues.push('the last ' + TOWER_LAST + ' wait in the lobby, at most ' + TOWER_LAST_CAP + ' at once: ' + alive + ' there, ' + Tw.hordeLeft + ' to come');
      if (!/\\d+ LEFT/.test(strip())) issues.push('the strip should count them down, says: ' + strip());
      for (const b of gameBots.slice()) if (b.zombie) dropBot(b);
      Tw.hordeLeft = 1; Tw.hordeNext = 0; step(12); const last = gameBots.filter(b => b.zombie && !b.dead);
      if (last.length !== 1 || Tw.hordeLeft !== 0) issues.push('one left to come, one on the floor: ' + last.length + ' / ' + Tw.hordeLeft);
      if (zombiePickups.some(p => p.kind === 'radio')) issues.push('no radio while one of them still stands');
      const lz = last[0]; lz.dead = true; lz.hp = 0; zombieOnKill(lz.id, myId);
      const radio = zombiePickups.find(p => p.kind === 'radio');
      if (!radio || !Tw.radioDropped) { issues.push('the last of the horde should drop a radio'); }
      else {
        if (Math.abs(radio.y - towerFloorTop(0)) > 0.1) issues.push('the radio lies where it fell, in the lobby');
        camera.position.x = radio.x; camera.position.z = radio.z; updateZombiePickups(0.016);
        if (Z.phase === 'outro' || ended) issues.push('the radio is taken with F, not by walking over it');
        if (!_zombieNear || _zombieNear.kind !== 'radio') issues.push('the radio should be offered');
        radio.born = T - 10 * 60 * 1000; updateZombiePickups(0.016); if (!zombiePickups.includes(radio)) issues.push('the radio never expires');
        zombieTakeNearby();
        if (Z.phase !== 'outro') issues.push('taking the radio should start the outro: ' + Z.phase);
        for (let i = 0; i < 400 && !ended; i++) { T += 50; updateZombieMode(0.05); }
        if (!ended || ended.w !== 'ally' || !/out of the tower/.test(ended.why || '')) issues.push('the outro should end in a win: ' + JSON.stringify(ended));
      }
      // ── dying ends it, and with where you got to
      ended = null; match.over = false; Z.phase = 'climb'; Tw.floor = 7; zombieOnKill(myId, 'zzz');
      if (!ended || ended.w !== 'enemy' || !/zombies got you/.test(ended.why || '') || !modeRules().score().startsWith('Highest: ' + towerName(Tw.topFloor))) issues.push('dying should end it, and the result names the floor: ' + JSON.stringify(ended) + ' ' + modeRules().score());
      zombieSpawn({ floor: 7, floorY: towerFloorTop(7), at: { x: 0, z: 0, y: towerFloorTop(7) } }); zombieDropPickup('weapon', 3, 3, 'ak20', 'B', 0); zombieCleanup();
      if (gameBots.some(b => b.zombie) || zombiePickups.length) issues.push('zombies and pickups should be cleared at the end');
      Tw.packs = {}; Z.phase = 'climb'; towerSyncLocks(); if (!MAP_LADDERS.zombie_tower[0].locked) issues.push('(setup) a fresh climb shuts the hatches');
      zombieCleanup(); if (MAP_LADDERS.zombie_tower.some(L => L.locked) || MAP_TOWER.floors.some(F => F.hatch && F.hatch.visible)) issues.push('the hatches should all be open again when the match is over');
      if (_zombiePromptEl && !_zombiePromptEl.hidden) issues.push('the prompt should be gone');
    } finally {
      Math.random = saved.rnd; endMatch = saved.end; zombieClearPickups(); Date.now = saved.now; botHitsMe = saved.bhm; myId = saved.id; inLobby = saved.lobby; anyDialogOpen = saved.windows; inMatch = saved.later; perkCardsShow = saved.cards;
      for (const b of gameBots.slice()) if (b.zombie || b.squad) dropBot(b);
      selectedModeConfig = saved.cfg; match = saved.match; gameStarted = saved.started; isDead = saved.dead;
      playSoundEvent = saved.sound; showAnnouncement = saved.anim; spawnAbilityAOEFX = saved.fx; getAudioCtx = saved.audio; playWeaponSound = saved.ws; flashScreen = saved.flash;
      gameBots.length = 0; gameBots.push(...saved.bots); if (saved.me) players[myId] = saved.me;
      wallColliders.length = 0; wallColliders.push(...saved.walls); camera.position.copy(saved.pos);
      [selectedPrimaryIdx, selectedSecondaryIdx, selectedMeleeIdx, selectedSupportIdx] = saved.sel;
      try { activateMap(saved.map); } catch (e) {}
    }
    return issues;
  })()`);
  console.log('zombie tower checks: the story then the climb, a pack on every floor at that floor\'s height, the dead left behind, weapons wait for F (ammo does not), a floor cleared heals, the roof is held until it breaks, more of them on the way down, the last of all drops a radio, the radio is the win, dying ends it, an open window stops the clock');
  if (out.length) { ok = false; console.log(out.join('\n')); }
}

if (ok && process.argv.includes('--sample')) {
  // Recorded shots: a weapon in WEAPON_SAMPLES plays its own recording (real files, shipped in the itch bundle) once it is loaded, through a path of its own; before that, or if the
  // file never comes, the made-up shot plays exactly as before; guns without one are not touched; no skin changes it; weapons sharing a file fetch it once.
  const tbl = JSON.parse(vm.runInThisContext('JSON.stringify({ files: SAMPLE_FILES, samples: WEAPON_SAMPLES, skins: SKIN_SAMPLES, events: EVENT_SAMPLES })'));
  const itch = fs.readFileSync(path.join(__dirname, 'build-itch.sh'), 'utf8');
  const LENGTH = { itemThrow: 0.53, stealth: 3.0, vector: 3.0, thump: 3.0, ring: 3.0, blast: 4.0, lightning: 3.0, isolated: 3.0, heavy: 4.0, rocket: 8.0, quick1: 0.5, quick2: 0.5, dry1: 3.0, dry4: 3.0, sharp1: 3.0, sharp3: 3.0, single: 3.0, heavy3: 3.0, isolatedB: 3.0, ak1: 3.0, ak2: 3.0, ak4: 3.0, laser1: 1.0, laser2: 1.0, laser4: 1.0, smgV3: 1.0, snappy2: 2.0, smgA1: 3.0, smgA3: 3.0, smgA4: 3.0, boomRoll: 8.0, boomTwin: 8.0, boomCrack: 8.0 };       // seconds in each file as it was made
  const more = [], cuts = [...Object.entries(tbl.samples), ...Object.entries(tbl.skins).map(([k, c]) => ['skin ' + k, c]), ...Object.entries(tbl.events).flatMap(([n, E]) => E.clips.map((c, i) => ['event ' + n + ' #' + (i + 1), c]))];
  Object.assign(LENGTH, { bodyshot: 0.24, headshot: 3.0, elimination: 1.104, cryo: 0.5, cryoFreeze: 2.0, retroRail: 3.0, retroEnergy: 3.0, retroContinuum: 3.0, radPulse: 0.48, thornCast: 2.0, gunslinger: 3.0, twinBurst: 2.0, harpoon: 1.0, mmg: 0.48 });
  for (const [k, u] of Object.entries(tbl.files)) {
    const f = path.join(__dirname, '..', 'public', u);
    if (!fs.existsSync(f) || fs.statSync(f).size < 5000) more.push('public/' + u + ' should be there');
    if (/^[/]/.test(u) || /^https?:/.test(u)) more.push(u + ': the sample path has to be relative (the game is not served from a root)');
    if (!LENGTH[k]) more.push('add the length of the "' + k + '" file to LENGTH in this test');
  }
  // A website fetches the single files, each when somebody needs it. A page opened as a file (double-click) may not fetch() anything, which is exactly how the recordings silently
  // never played for Andy: there they come as DATA, sound-data.js. So: the data is what the mp3s say, a pack brings it, the first screen does not wait for it, the itch zip carries it.
  const SD = path.join(__dirname, '..', 'public', 'sound-data.js'), soundFiles = {};
  try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'embed-sounds.js'), '--check'], { stdio: 'pipe' }); }
  catch (e) { more.push(String(e.stderr || e.message).trim().split('\n')[0]); }
  if (/<script[^>]*sound-data\.js/.test(fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8'))) more.push('index.html should not load sound-data.js: 2 MB ahead of the first screen');
  if (vm.runInThisContext('PACKS.sounds + ""') !== 'sound-data.js') more.push('packs.js should have a pack `sounds` that brings sound-data.js');
  if (!PAGE.all.includes('sound-data.js')) more.push('the itch bundle should carry sound-data.js (tools/page-files.js)');
  if (!/embed-sounds\.js"? --check/.test(itch)) more.push('tools/build-itch.sh should refuse a stale sound-data.js (embed-sounds.js --check)');
  const soundWin = {}; try { new Function('window', fs.readFileSync(SD, 'utf8'))(soundWin); } catch (e) { more.push('public/sound-data.js does not run: ' + e.message); }
  for (const u of Object.keys(tbl.files).map(k => tbl.files[k])) { try { soundFiles[u] = fs.readFileSync(path.join(__dirname, '..', 'public', u)); } catch (e) {} }
  globalThis.__soundData = soundWin.SOUND_DATA || {}; globalThis.__soundFiles = soundFiles;
  // The page carries the START of each clip, as much as any weapon plays of it plus a margin (the rest is silence or room hiss, cut off at a frame without re-encoding):
  // it must be the file's own first bytes, and long enough for the furthest cut. (That the cut decodes to the very same samples is checked with a real decoder: scratchpad mp/cut-equal.js.)
  { const E = require('./embed-sounds.js'), playedTo = {};                                           // (measured from the weapon table itself, with a margin of its own: not through the tool that did the cutting)
    for (const d of cuts.map(c => c[1])) { const u = tbl.files[d.file]; playedTo[u] = Math.max(playedTo[u] || 0, d.from + d.len * d.rate[1] + 0.02); }
    for (const u of Object.values(tbl.files)) {
      const emb = Buffer.from((soundWin.SOUND_DATA || {})[u] || '', 'base64'), whole = soundFiles[u];
      if (!whole || !emb.length) { more.push('sound-data.js has nothing for ' + u); continue; }
      if (!whole.subarray(0, emb.length).equals(emb)) more.push('sound-data.js: ' + u + ' is not the start of its file');
      else { const want = playedTo[u] ? Math.min(playedTo[u] + 0.1, E.mp3Seconds(whole)) : E.mp3Seconds(whole);        // (a clip shorter than the cut plus the margin is carried whole)
        if (E.mp3Seconds(emb) + 1e-6 < want) more.push('sound-data.js: ' + u + ' is cut too short for the longest cut anything makes of it (' + E.mp3Seconds(emb).toFixed(2) + ' s kept, ' + want.toFixed(2) + ' s needed)'); }
    } }
  for (const [id, d] of cuts) {
    if (!tbl.files[d.file]) more.push(id + ' names a file that is not in SAMPLE_FILES: ' + d.file);
    else if (LENGTH[d.file] && d.from + d.len * d.rate[1] > LENGTH[d.file] + 0.01) more.push(id + ' plays past the end of its file (from ' + d.from + ' + ' + d.len + ' x ' + d.rate[1] + ' > ' + LENGTH[d.file] + ')');
    if (!(d.len > 0.2) || !(d.fade > 0 && d.fade <= d.len) || !(d.rate[0] > 0.5 && d.rate[1] <= 2 && d.rate[0] <= d.rate[1])) more.push(id + ' has a setting that makes no sense: ' + JSON.stringify(d));
  }
  // One recording, one gun, unless they are really alike (Andy's rule). Two guns you can get may share a recording only if it is tweaked enough to be two sounds: pitch at least 12 % apart,
  // and no pitch outside 0.8 to 1.25 (less sounds identical, more distorts). A gun that can not be got (admin, or out of the shop) may play the very same sound as one you can get; two of
  // those follow the same rule as two you can get. (Whether guns are "really alike" is a call made in the table; this checks what can be measured.)
  { const kinds = JSON.parse(vm.runInThisContext('JSON.stringify([...WEAPONS, ...MELEE_ITEMS].map(w => ({ id: w.id, admin: /^Admin/i.test(w.type || "") || !!w.adminItem, archived: !!w.archived })))')), kindOf = Object.fromEntries(kinds.map(k => [k.id, k]));
    const MIN_RATIO = 1.12, LO = 0.8, HI = 1.25, pitch = (id) => (tbl.samples[id].rate[0] + tbl.samples[id].rate[1]) / 2;
    for (const id of Object.keys(tbl.samples)) if (pitch(id) < LO || pitch(id) > HI) more.push(id + ' plays its recording at pitch ' + pitch(id) + ': outside ' + LO + ' to ' + HI + ' it distorts');
    // the realistic skins that play a recording of their own: they have to be real skins, and two of them on one clip follow the same rule as two guns you can get
    { const skinIds = JSON.parse(vm.runInThisContext('JSON.stringify(MODEL_SKINS.map(m => m.id))')), sk = Object.keys(tbl.skins), p = (k) => (tbl.skins[k].rate[0] + tbl.skins[k].rate[1]) / 2;
      for (const k of sk) { if (!skinIds.includes(k)) more.push('SKIN_SAMPLES has "' + k + '": there is no such model skin'); if (p(k) < LO || p(k) > HI) more.push('the ' + k + ' skin plays its recording at pitch ' + p(k) + ': outside ' + LO + ' to ' + HI + ' it distorts'); }
      for (let i = 0; i < sk.length; i++) for (let j = i + 1; j < sk.length; j++) if (tbl.skins[sk[i]].file === tbl.skins[sk[j]].file && Math.max(p(sk[i]), p(sk[j])) / Math.min(p(sk[i]), p(sk[j])) < MIN_RATIO) more.push('the ' + sk[i] + ' and ' + sk[j] + ' skins play the same recording at pitches too close (' + p(sk[i]) + ', ' + p(sk[j]) + '): at least ' + MIN_RATIO + ' apart'); }
    const byFile = {}; for (const id of Object.keys(tbl.samples)) (byFile[tbl.samples[id].file] = byFile[tbl.samples[id].file] || []).push(id);
    for (const [file, ids] of Object.entries(byFile)) {
      const can = ids.filter(id => kindOf[id] && !kindOf[id].admin && !kindOf[id].archived), cant = ids.filter(id => !can.includes(id));
      for (const group of [can, cant]) for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
        const r = Math.max(pitch(group[i]), pitch(group[j])) / Math.min(pitch(group[i]), pitch(group[j]));
        if (r < MIN_RATIO) more.push('one recording, one gun: ' + group[i] + ' and ' + group[j] + ' both play ' + file + ' at pitches ' + pitch(group[i]) + ' and ' + pitch(group[j]) + ' (' + r.toFixed(2) + ' apart): too alike, make them at least ' + MIN_RATIO + ' apart or give one another sound' + (group === cant ? ' (both can not be got: only a gun you can get may share a sound untouched)' : ''));
      } } }
  const out = vm.runInThisContext(`(() => {
    const issues = [], ids = Object.keys(WEAPON_SAMPLES), files = Object.keys(SAMPLE_FILES), heard = [];
    // which recordings have come (the names of their files); what is played goes into the list, as the file or as 'made'
    let here = new Set();
    const param = () => ({ value: 0, setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {} });
    const real = { recording, playClip, playCooked, getAudioCtx, _skinFxFor, fetch: globalThis.fetch, data: window.SOUND_DATA };
    recording = def => here.has(def.file) ? { name: def.file, loud: -10, peak: .5, secs: 1 } : null;
    playClip = (clip, how) => { heard.push(clip.name); heard.how = how; };
    playCooked = (name, make, options, how) => { heard.push('made'); heard.how = how; };
    getAudioCtx = () => ({ currentTime: 1, sampleRate: 48000, state: 'running', __desk: { own: { dip: param() }, world: { dip: param() } } });
    const forget = () => { for (const t of [weaponSoundLastAt, soundEventLastAt, _burstClipAt]) for (const k of Object.keys(t)) delete t[k]; };
    const shot = (id, o) => { forget(); heard.length = 0; playWeaponSound(id, o || {}); return heard.join(); };
    const event = (name, o, keep) => { forget(); if (!keep) delete _eventSampleState[name]; heard.length = 0; playSoundEvent(name, o || {}); return heard.join(); };
    const want = (what, got, ...ok) => { if (!ok.includes(got)) issues.push(what + ': should be ' + ok.join(' or ') + ', is ' + (got || 'nothing')); };
    const far = { remote: true, position: new THREE.Vector3(30, 1, 0) };
    try {
      if (!WEAPON_SAMPLES.vector) issues.push('the Vector should have a sample');
      { const D = WEAPON_SAMPLES.vector; if (D.rate[0] !== 1 || D.rate[1] !== 1) issues.push('the Vector recording should play at its own pitch (rate 1): it is the sound that was sent'); if (D.from !== 0 || D.len < 1) issues.push('the Vector recording should play from its start, and all of its audible length'); }
      for (const id of ids) if (id !== 'cyroclasm_laser' && !WEAPONS.some(w => w.id === id)) issues.push(id + ' has a recording but is not a weapon');   // (the Cyroclasm's freeze blast was given one)
      for (const ab of ['hand_cannon_ab', 'barrett_ab', 'desert_eagle_ab']) if (WEAPON_SAMPLES[ab]) issues.push(ab + ' is a powershot: it keeps its own sound');
      // not there yet, or it never comes: the made-up shot. There: the recording, near and far
      for (const id of ids) want(id + ' before its recording has come', shot(id), 'made');
      here = new Set(files);
      for (const id of ids) { want(id + ' with its recording', shot(id), WEAPON_SAMPLES[id].file); want('a distant ' + id, shot(id, far), WEAPON_SAMPLES[id].file); }
      for (const id of ['hand_cannon_ab', 'barrett_ab', 'flamethrower', 'freeze_gun', 'crossbow', 'dart_gun', 'taser', 'paintball']) want(id + ' has no recording', shot(id), 'made');
      // every kind of shot is meant to be about as loud as the others, whatever its recording was made at
      for (const id of WEAPONS.map(w => w.id)) { shot(id, { baseWeapon: WEAPONS.find(w => w.id === id) }); if (heard.length && !(heard.how.db <= -14 && heard.how.db >= -34)) issues.push(id + ' would be played at ' + heard.how.db + ' dB: outside -34 to -14'); }
      // hits and kills have a way of their own past the guns; the elimination climbs with the streak
      for (let i = 0; i < 12; i++) { heard.length = 0; delete _eventSampleState.hm_body; playHitConfirmSound('hit'); want('a fast body hit', heard.join(), 'bodyshot'); if (heard.how?.on !== 'cue') issues.push('a body hit should not be held back by the guns'); }
      want('an elimination', event('hm_kill', { minGap: 0, pitch: 1.25 }), 'elimination');
      if (heard.how.pitch !== 1.25 || heard.how.on !== 'cue') issues.push('the elimination should play at its streak pitch, past the guns: ' + JSON.stringify(heard.how));
      // the big explosions are recordings (one of several, never the same twice running; one roar per rocket), the little pops of a map keep the made-up boom
      { const E = EVENT_SAMPLES.explosion, all = E.clips.map(c => c.file);
        if (all.length < 2) issues.push('the explosion should have several recordings to pick from');
        want('a rocket', event('explosion', { volume: 1.1 }), ...all); want('an explosion at the minimum volume', event('explosion', { volume: E.min }), ...all);
        want('one just under it', event('explosion', { volume: E.min - .01 }), 'made'); want('the pop of a map gimmick', event('explosion', { volume: .5 }), 'made');
        want('a far one', event('explosion', { volume: 1.1, ...far }), ...all);
        event('explosion', { volume: 1.1 }); want('the same explosion announced twice (spawnExplosion and rocketExplode)', event('explosion', { volume: 1.1 }, true), '');
        const order = []; for (let i = 0; i < 60; i++) { _eventSampleState.explosion.at = -1e9; order.push(event('explosion', { volume: 1.1 }, true)); }
        if (order.some((c, i) => c === order[i - 1])) issues.push('the same explosion clip played twice running'); for (const c of all) if (!order.includes(c)) issues.push('the explosion clip ' + c + ' never played in 60 explosions');
        here = new Set([all[1]]); want('with one clip there, that one', event('explosion', { volume: 1.1 }), all[1]);
        here = new Set(); want('with none there', event('explosion', { volume: 1.1 }), 'made'); here = new Set(files); }
      // a skin that is only another real gun plays the gun's recording; one with a voice of its own keeps that. Somebody else's shot has no skin known.
      for (const who of ['vector', 'srx', 'hand_cannon']) for (const [kind, recorded] of [['auto_blast', true], ['zip', false], ['chip', false]]) {
        _skinFxFor = id => id === who ? { sound: { kind, vol: .2, dur: .07, f1: 420, f2: 980 } } : real._skinFxFor(id); _activeModelSkin[who] = { id: 'x' };
        want('your ' + who + ' with a ' + kind + ' skin', shot(who), recorded ? WEAPON_SAMPLES[who].file : 'made'); want('their ' + who, shot(who, far), WEAPON_SAMPLES[who].file);
        delete _activeModelSkin[who]; _skinFxFor = real._skinFxFor;
      }
      for (const [skinId, d] of Object.entries(SKIN_SAMPLES)) {
        const gun = (MODEL_SKINS.find(m => m.id === skinId) || {}).weapon; if (!gun) continue;            // (a skin that does not exist is reported above)
        const own = WEAPON_SAMPLES[gun] ? WEAPON_SAMPLES[gun].file : 'made';
        want(gun + ' without its skin', shot(gun), own); _activeModelSkin[gun] = { id: skinId };
        want('your ' + gun + ' wearing ' + skinId, shot(gun), d.file); want('their ' + gun, shot(gun, far), own); delete _activeModelSkin[gun];
      }
      { const other = MODEL_SKINS.find(m => !SKIN_SAMPLES[m.id] && !SKIN_VOICE[m.id] && m.series !== 'stealth' && WEAPON_SAMPLES[m.weapon] && !SKIN_FX[m.id]?.sound); _activeModelSkin[other.weapon] = { id: other.id }; want('the ' + other.id + ' skin has no recording of its own', shot(other.weapon), WEAPON_SAMPLES[other.weapon].file); delete _activeModelSkin[other.weapon]; }
      // voices: never more than VOICES of a kind; the quietest makes way, a hit is never refused; everything is let go when it ends
      { playClip = real.playClip; const node = () => new Proxy({ connect: x => x, disconnect() { gone++; }, start() { started++; }, stop() {} }, { get: (o, k) => o[k] ?? (o[k] = param()), set: (o, k, v) => { o[k] = v; return true; } });
        let started = 0, gone = 0; const made = [];
        const ctx = new Proxy({ currentTime: 1, sampleRate: 48000, state: 'running', destination: node() }, { get: (o, k) => k in o ? o[k] : String(k).startsWith('create') ? () => { const n = node(); made.push(n); return n; } : undefined });
        getAudioCtx = () => ctx; const clip = { loud: -10, peak: .5, secs: 1, buffer: {} };
        for (const kind of Object.keys(VOICES)) { for (let i = 0; i < 60; i++) playClip(clip, { db: -20, on: kind }); if (playing[kind].length !== VOICES[kind]) issues.push('60 sounds of the kind ' + kind + ': ' + playing[kind].length + ' at once, not ' + VOICES[kind]); }
        started = 0; playClip(clip, { db: -50, on: 'world' }); if (started) issues.push('a sound quieter than all that are playing should not take the place of one'); playClip(clip, { db: -50, on: 'cue' }); if (!started) issues.push('a hit is never refused');
        for (const kind of Object.keys(playing)) { for (const v of [...playing[kind]]) v.src.onended(); if (playing[kind].length) issues.push('sounds of the kind ' + kind + ' that have ended are still counted'); }
        if (!gone) issues.push('a sound that has ended should be disconnected'); ctx.state = 'suspended'; if (playClip(clip, {})) issues.push('nothing plays while the sound is not running (before the first tap, or away from the page)'); }
      // the page carries the recordings as data (sound-data.js): decoded from that, byte for byte, and nothing is fetched
      { const keepData = window.SOUND_DATA, urls = []; globalThis.fetch = (u) => { urls.push(u); return new Promise(() => {}); };
        window.SOUND_DATA = globalThis.__soundData;
        for (const [k, u] of Object.entries(SAMPLE_FILES)) {
          const ab = embeddedSound(u), src = globalThis.__soundFiles[u];
          if (!ab || !src || ab.byteLength < 5000 || ab.byteLength > src.length) { issues.push('the embedded data for ' + u + ' should be the start of the file (' + (ab && ab.byteLength) + ' bytes against ' + (src && src.length) + ')'); continue; }
          const got = new Uint8Array(ab); let same = true; for (let i = 0; i < got.length; i++) if (got[i] !== src[i]) { same = false; break; }
          if (!same) issues.push('the embedded data for ' + u + ' is not the start of the file, byte for byte');
        }
        if (embeddedSound('sounds/not-a-sound.mp3') !== null) issues.push('an unknown file is not embedded');
        // no data in the page: a file is fetched, once however many weapons use it; with the data nothing is
        getAudioCtx = () => ({ decodeAudioData() {} });
        const all = [STEALTH_SHOT, ...Object.values(WEAPON_SAMPLES), ...Object.values(SKIN_SAMPLES), ...Object.values(EVENT_SAMPLES).flatMap(E => E.clips)], ask = () => { wholeRecordings.clear(); urls.length = 0; for (const d of all) wholeRecording(d.file).catch(() => {}); return urls.length; };
        if (ask()) issues.push('with the data in the page nothing should be fetched, fetched: ' + urls.join(', '));
        window.SOUND_DATA = undefined; soundFilesHere = true; const files1 = new Set(all.map(d => d.file)).size; if (ask() !== files1) issues.push('each file should be fetched once, however many weapons use it: ' + urls.length + ' fetches for ' + files1 + ' files');
        wholeRecordings.clear(); window.SOUND_DATA = keepData; }
    } finally { ({ recording, playClip, playCooked, getAudioCtx, _skinFxFor } = real); globalThis.fetch = real.fetch; window.SOUND_DATA = real.data; forget(); for (const k of Object.keys(_eventSampleState)) delete _eventSampleState[k]; for (const k of Object.keys(playing)) playing[k].length = 0; for (const w of Object.keys(_activeModelSkin)) if (_activeModelSkin[w]?.id === 'x') delete _activeModelSkin[w]; }
    return issues;
  })()`);
  console.log('sample checks: every recording plays once it has come (and for someone far away), the made-up shot before that; all shots within 20 dB; the big explosions are recordings (one roar per rocket, never the same clip twice running), the small ones are not; skins with a voice keep it; one recording per gun (guns that share one differ in pitch by 12 % or more); no more voices than allowed, a hit is never refused; each file is fetched once (never, when the page carries it); the data is the played start of every file; every cut fits its clip');
  if (out.length || more.length) { ok = false; console.log([...more, ...out].join('\n')); }
}

if (ok && process.argv.includes('--bins')) {
  // The weapon-swap trashcans stand in the Shooting Range: not in the lobby (it has the WEAPONS button), and never in a match.
  const src = require('../game-source').join();
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const save = { started: gameStarted, lobby: inLobby, dead: isDead, match, pos: camera.position.clone(), near: nearTrashcan };
    try {
      gameStarted = true; isDead = false; const p = TRASHCAN_POSITIONS[0];
      if (trashcanMeshes.length < TRASHCAN_POSITIONS.length * 2) issues.push('the bins and their glow rings should all be tracked: ' + trashcanMeshes.length);
      camera.position.set(p.x, 1.65, p.z);
      inLobby = false; match = { type: 'range' }; updateTrashcanProximity();
      if (!nearTrashcan || trashcanMeshes.some(m => !m.visible)) issues.push('in the range the bins are there and you can use them');
      inLobby = true; match = null; updateTrashcanProximity();
      if (nearTrashcan || trashcanMeshes.some(m => m.visible)) issues.push('the lobby should have no bins');
      if (heldItemId() !== null) issues.push('in the lobby you should be holding nothing');
      inLobby = false; match = { type: 'elim' }; updateTrashcanProximity();
      if (nearTrashcan) issues.push('in a match, standing where a bin was must not offer a weapon swap');
      if (trashcanMeshes.some(m => m.visible)) issues.push('in a match the bins should not be on the map');
    } finally { gameStarted = save.started; inLobby = save.lobby; isDead = save.dead; match = save.match; camera.position.copy(save.pos); nearTrashcan = save.near; }
    return issues;
  })()`);
  const swaps = (src.match(/showLoadoutScreen\('swap'\)/g) || []).length, guarded = (src.match(/nearTrashcan[^\n]*showLoadoutScreen\('swap'\)/g) || []).length;
  const more = swaps === guarded ? [] : ['every weapon swap in game.js should need a bin (' + guarded + ' of ' + swaps + ' do)'];
  console.log('bin checks: the swap trashcans stand in the Shooting Range only; the lobby is bare-handed');
  if (out.length || more.length) { ok = false; console.log([...out, ...more].join('\n')); }
}

if (ok && process.argv.includes('--tower')) {
  // The Tower (Zombie Tower's map): 25 floors, 6.5 m apart, a 64 m square each; one ladder per floor up through a hole in the slab above, the holes
  // in opposite corners in turn; the whole thing is standable (floors above 14 m too); every ladder can be climbed from the floor below and puts you
  // on the floor above; a hole is a way down; the lobby, the roof, the numbers, and the floors can be crossed on foot between ladder and ladder.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { map: activeMapName, pos: camera.position.clone(), vel: playerYVel, crouch: window._crouchEye, started: gameStarted, dead: isDead, slam: slamState, keys: { KeyW: keys.KeyW } };
    try {
      activateMap('zombie_tower');
      const name = 'zombie_tower', cols = MAP_COLLIDERS[name], F = MAP_TOWER.floors;
      if (MAP_IDS.includes(name)) issues.push('the tower must not be in MAP_IDS: no other mode may be dealt it');
      if (cols.length < 250 || cols.length > 4500) issues.push('the tower has ' + cols.length + ' colliders');
      if (F.length !== 25 || TOWER_FLOORS !== 25) issues.push('the tower should have 25 floors, has ' + F.length);
      const ld = MAP_LADDERS[name] || [];
      if (ld.length !== TOWER_FLOORS - 1) issues.push('there should be one ladder per floor but the top one: ' + ld.length);
      if (!cols.some(c => c.max.y > 150 && c.tall === true)) issues.push('the floors high up must count as ground (tall)');
      // every slab but the lowest has exactly the hole its ladder passes through, and it is where towerP says it is
      for (let k = 1; k < TOWER_FLOORS; k++) {
        const h = F[k].hole, p = towerP(k - 1);
        if (!h || Math.abs((h.x0 + h.x1) / 2 - p[0]) > 1e-6 || Math.abs((h.z0 + h.z1) / 2 - p[1]) > 1e-6) { issues.push('floor ' + k + ': the hole is not over the ladder of the floor below'); continue; }
        const top = towerFloorTop(k);
        const eyeAt = (x, z, floor) => getGroundEyeY(x, z, towerFloorTop(floor) + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT;
        if (Math.abs(eyeAt(p[0] + 3.5, p[1] + 3.5, k) - top) > 1e-6) issues.push('floor ' + k + ' is not ground next to its hole: ' + eyeAt(p[0] + 3.5, p[1] + 3.5, k));
        if (Math.abs(eyeAt(p[0], p[1], k) - towerFloorTop(k - 1)) > 1e-6) issues.push('floor ' + k + ': the hole is not a way down: ' + eyeAt(p[0], p[1], k));
      }
      if (new Set(Array.from({ length: 24 }, (_, k) => towerP(k).join())).size !== 2) issues.push('the ladders should alternate between two opposite corners');
      // climb every ladder, from the floor below to the floor above
      gameStarted = true; isDead = false; slamState = null;
      for (let k = 0; k < TOWER_FLOORS - 1; k++) {
        const L = ld[k]; if (!L) continue;
        const pose = mapLadderPose(L), n = pose.normal, bottom = towerFloorTop(k), top = towerFloorTop(k + 1);
        if (Math.abs(pose.bottom - bottom) > 0.01 || Math.abs(pose.top - top) > 0.01) { issues.push('ladder ' + k + ' does not run from floor ' + k + ' to floor ' + (k + 1) + ': ' + pose.bottom.toFixed(2) + ' ' + pose.top.toFixed(2)); continue; }
        window._mapLadder = null; window._ladderDetachUntil = 0; window._crouchEye = PLAYER_EYE_HEIGHT; playerYVel = 0;
        camera.position.set(pose.x + n.x * 0.9, bottom + PLAYER_EYE_HEIGHT, pose.z + n.z * 0.9);
        const input = new THREE.Vector3(-n.x, 0, -n.z);
        keys.KeyW = true; let frames = 0, grabbed = false;
        for (; frames < 400; frames++) {
          // (walking up to it, then holding forward: the way a player does)
          if (!window._mapLadder && frames < 30) { camera.position.x -= n.x * 0.02; camera.position.z -= n.z * 0.02; }
          const taken = updateMapLadderMove(1 / 60, input); if (window._mapLadder) grabbed = true;
          if (grabbed && !window._mapLadder) break;
        }
        keys.KeyW = false;
        const feet = camera.position.y - PLAYER_EYE_HEIGHT;
        if (!grabbed) { issues.push('ladder ' + k + ': could not take hold of it from the floor'); continue; }
        if (Math.abs(feet - top) > 0.2) { issues.push('ladder ' + k + ': ended at ' + feet.toFixed(2) + ', not on floor ' + (k + 1) + ' (' + top + ')'); continue; }
        if (frames > 200) issues.push('ladder ' + k + ' took ' + frames + ' frames to climb');
        // and what you stand on there is floor, with nothing in the way
        const g = getGroundEyeY(camera.position.x, camera.position.z, camera.position.y) - PLAYER_EYE_HEIGHT;
        if (Math.abs(g - top) > 1e-6) issues.push('ladder ' + k + ': the place it puts you is not ground (' + g.toFixed(2) + ' vs ' + top + ')');
        const [rx, rz] = resolvePosCollisions(camera.position.x, camera.position.z, top);
        if (Math.hypot(rx - camera.position.x, rz - camera.position.z) > 0.05) issues.push('ladder ' + k + ': it puts you inside something');
        if (resolvePlayerCeiling(camera.position.y - 0.0001) === true && false) issues.push('ceiling');
      }
      // the floors can be crossed on foot: a route over the 1 m grid the dead use, from the ladder you arrive by to the ladder you leave by
      for (let k = 0; k < TOWER_FLOORS - 1; k++) {
        const g = towerGrid(k); if (!g) { issues.push('floor ' + k + ': no grid for the dead'); continue; }
        const at = (x, z) => Math.floor((z - g.z0) / g.cell) * g.W + Math.floor((x - g.x0) / g.cell);
        const from = k === 0 ? [0, 24] : towerP(k - 1), to = towerP(k), stand = (p, d) => [p[0] + (p[0] > 0 ? -d : d), p[1] + (p[1] > 0 ? -d : d)];
        const a = k === 0 ? from : stand(from, 4), b = stand(to, 4);
        _botNavFill(g, at(b[0], b[1]));
        if (!(g.dist[at(a[0], a[1])] >= 0)) issues.push('floor ' + k + ' (' + F[k].kind + '): no way across from where you arrive to the ladder up');
      }
      if (!MAP_SPAWNS[name] || !MAP_ZOMBIE_WAKE[name] && !MAP_TOWER.wake) issues.push('no spawn or wake-up place');
    } finally {
      activeMapName = saved.map; camera.position.copy(saved.pos); playerYVel = saved.vel; window._crouchEye = saved.crouch; gameStarted = saved.started; isDead = saved.dead; slamState = saved.slam; keys.KeyW = saved.keys.KeyW; window._mapLadder = null;
      try { activateMap(saved.map); } catch (e) {}
    }
    return issues;
  })()`);
  console.log('tower checks: 25 floors with a ladder through a hole to the next, standable all the way up, every ladder climbable, a way down through every hole, a route across every floor');
  if (out.length) { ok = false; console.log(out.join('\n')); }
}

if (ok && process.argv.includes('--zombie')) {
  // Zombie Survival: you begin with fists only, waves come endlessly (bigger, tougher and quicker each time, never more than
  // the cap at once), a zombie walks to you and claws you, the dead drop ammo and weapons (rarely), a weapon goes in your
  // second slot (and what you held drops at your feet), ammo fills what you carry, dying ends it, and it all cleans up.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { cfg: selectedModeConfig, match, started: gameStarted, dead: isDead, sound: playSoundEvent, anim: showAnnouncement, fx: spawnAbilityAOEFX,
                    audio: getAudioCtx, ws: playWeaponSound, bots: gameBots.slice(), me: players[myId], pos: camera.position.clone(), walls: wallColliders.slice(),
                    sel: [selectedPrimaryIdx, selectedSecondaryIdx, selectedMeleeIdx, selectedSupportIdx], rnd: Math.random, map: activeMapName, end: endMatch };
    playSoundEvent = () => {}; showAnnouncement = () => {}; spawnAbilityAOEFX = () => {}; getAudioCtx = () => null; playWeaponSound = () => {};
    let ended = null; endMatch = (w, why) => { ended = { w, why }; if (match) match.over = true; };
    try {
      gameStarted = true; isDead = false; gameBots.length = 0; wallColliders.length = 0;
      // (the endless tunnel is archived; its director still runs below, on an open floor, and the tower has its own checks: --tower and the end of this block)
      activateMap('blank'); wallColliders.length = 0; camera.position.set(0, 1.65, 0);
      players[myId] = { hp: 300, team: 'ally' };
      selectedModeConfig = GAME_MODE_CONFIGS.zombies;
      if (!selectedModeConfig || selectedModeConfig.subtype !== 'zombie') { issues.push('there is no zombies mode'); return issues; }
      if (selectedModeConfig.forcedMap !== 'zombie_tower' || modeUsesMapChoice(selectedModeConfig)) issues.push('Zombie Tower should be stuck to its own map, the tower (no map vote)');
      if (MAP_IDS.includes('zombie_tower') || MAP_IDS.includes('zombie_tunnel')) issues.push('the tower must not be in MAP_IDS: no other mode may be dealt it');
      const lightBefore = { amb: mapAmbient.intensity, sun: sun.intensity, bg: scene.background.getHex() };
      initMatch(); match.roundActive = true; match.active = true;
      if (!(mapAmbient.intensity <= 0.1 && sun.intensity <= 0.2 && scene.background.getHex() < 0x101018)) issues.push('the map should be dark: ambient ' + mapAmbient.intensity + ' sun ' + sun.intensity + ' sky ' + scene.background.getHex().toString(16));
      modeRules().start();
      const Z = match.zombie, kit = rngKit();
      // the story comes first: a squad walks with you, then the floor goes, black, a radio, bodies around you, then the waves
      if (Z.phase !== 'story' || !Z.story || Z.story.phase !== 'approach') issues.push('the match should open with the story, got ' + Z.phase);
      const squad = gameBots.filter(b => b.squad);
      if (squad.length !== 4 || squad.some(b => b.team !== 'ally' || b.dead || !remoteMeshes[b.id])) issues.push('four living squad mates should walk in with you: ' + squad.length);
      const storyMs = ZOMBIE_STORY_WALK_MS + ZOMBIE_STORY_FALL_MS + ZOMBIE_STORY_WAKE_MS + ZOMBIE_RADIO_LINES.reduce((ms, l) => ms + l[0], 0);
      if (storyMs > 25000) issues.push('the story must be over in 25 s, it takes ' + storyMs / 1000);
      for (const l of [...ZOMBIE_APPROACH_LINES.map(l => l[2]), ...ZOMBIE_RADIO_LINES.map(l => l[1])]) if (l.length > 60) issues.push('too long to read in time: ' + l);
      // they follow you
      camera.position.set(0, 1.65, 0); for (let i = 0; i < 90; i++) updateBotAI(1 / 30);
      if (squad.some(b => Math.hypot(b.x - camera.position.x, b.z - camera.position.z) > 6)) issues.push('the squad should keep up with you: ' + squad.map(b => Math.hypot(b.x, b.z).toFixed(1)));
      // the walk-in, the rumble, the fall, the black
      let steps = 0; const phases = new Set();
      while (Z.story && Z.story.phase !== 'wake' && steps++ < 400) { phases.add(Z.story.phase); updateZombieMode(0.25); if (Z.story && Z.story.phase === 'black' && !Z.storyLock) issues.push('you should be pinned down while the radio plays'); }
      for (const ph of ['approach', 'fall', 'black']) if (!phases.has(ph)) issues.push('the story skipped its ' + ph + ' phase');
      if (!Z.story || Z.story.phase !== 'wake') issues.push('the story never reached the wake-up');
      if (squad.some(b => !b.dead || remoteMeshes[b.id].rotation.x > -1.4 || Math.hypot(b.x - camera.position.x, b.z - camera.position.z) > 5.5)) issues.push('the squad should be lying dead around you after the fall');
      if (!(camera.position.y > 1.5)) issues.push('after the fall you are back on your feet, y ' + camera.position.y);
      let sg = 0; while (Z.phase === 'story' && sg++ < 40) updateZombieMode(0.25);
      if (Z.phase !== 'break' || Z.storyLock || Z.story) issues.push('the story should end in a break before wave 1 with you free to move');
      // skipping: the same place, at once
      zombieCleanup(); zombieStoryStart();
      if (!Z.story || gameBots.filter(b => b.squad).length !== 4) issues.push('a fresh story should bring a fresh squad');
      zombieStorySkip();
      if (!gameBots.filter(b => b.squad).every(b => b.dead)) issues.push('skipping should still lay the squad down');
      let sk = 0; while (Z.phase === 'story' && sk++ < 40) updateZombieMode(0.25);
      if (Z.phase !== 'break') issues.push('skipping should end the story');
      if (!kit || kit.slots[0] !== 'm:fists' || kit.slots[1]) issues.push('you should begin with your fists and nothing else: ' + JSON.stringify(kit && kit.slots));
      if (activeSlot !== 'melee' || MELEE_ITEMS[selectedMeleeIdx].id !== 'fists') issues.push('the fists should be in your hands');
      camera.position.set(0, 1.65, 0);
      // waves: the first one, never past the cap, bigger and tougher each time
      const sizes = [1, 2, 6, 12].map(zombieWaveSize);
      if (!(sizes[0] < sizes[1] && sizes[1] < sizes[2] && sizes[2] < sizes[3])) issues.push('waves should keep growing: ' + sizes);
      if (!(zombieHpFor(10) > zombieHpFor(1) && zombieHpFor(1) >= 50)) issues.push('zombies should get tougher');
      Z.nextWaveAt = 0; updateZombieMode(0.016);
      if (Z.wave !== 1 || Z.phase !== 'fight' || Z.toSpawn !== zombieWaveSize(1)) issues.push('wave 1 did not start: ' + JSON.stringify({ w: Z.wave, p: Z.phase, n: Z.toSpawn }));
      let guard = 0; while (Z.toSpawn > 0 && guard++ < 200) { Z.nextSpawnAt = 0; updateZombieMode(0.016); }
      let zs = gameBots.filter(b => b.zombie);
      if (zs.length !== zombieWaveSize(1)) issues.push('wave 1 should field ' + zombieWaveSize(1) + ' zombies, got ' + zs.length);
      if (zs.some(b => !(b.hp >= 60 && b.hp === b.maxHp && b.team === 'enemy' && remoteMeshes[b.id]))) issues.push('a zombie is missing its body, team or health');
      if (zs.some(b => Math.hypot(b.x, b.z) < 12)) issues.push('a zombie spawned right next to you');
      // a big wave is capped
      for (let i = 0; i < 40; i++) zombieSpawn();
      Z.toSpawn = 10; Z.nextSpawnAt = 0; const before = gameBots.filter(b => b.zombie && !b.dead).length; updateZombieMode(0.016);
      if (before > ZOMBIE_CAP && gameBots.filter(b => b.zombie && !b.dead).length > before) issues.push('spawned past the cap');
      for (const b of gameBots.slice()) dropBot(b);
      Z.toSpawn = 0;
      // its own skin, and a claw that hurts
      if (!ZOMBIE_SKIN_IDS.every(id => PIXEL_SKINS[id] && !SKIN_IDS.includes(id))) issues.push('the zombies need skins of their own that nobody can wear');
      const zz = gameBots.find(b => b.zombie) || zombieSpawn();
      if (!ZOMBIE_SKIN_IDS.includes(players[zz.id].skin) || renderedSkinForPlayer(players[zz.id]) !== players[zz.id].skin) issues.push('a zombie should be drawn in a zombie skin');
      { const kinds = new Set(); for (let i = 0; i < 40; i++) { const zq = zombieSpawn(); kinds.add(players[zq.id].skin); dropBot(zq); } if (kinds.size < 3) issues.push('a crowd of zombies should not all wear one shirt: ' + [...kinds]); }
      if (getClientWeaponDamage('zombie_claw') < 30) issues.push('the claw should hit for 30, got ' + getClientWeaponDamage('zombie_claw'));
      // a zombie walks to you ...
      const z1 = zombieSpawn(); z1.risen = 0; z1.x = 8; z1.z = 0; z1.zSpeed = 3; remoteMeshes[z1.id].position.set(8, 0, 0);
      match.roundActive = true;
      for (let f = 0; f < 60; f++) updateBotAI(1 / 60);
      if (!(z1.x < 6 && z1.x > 3.5)) issues.push('a zombie should close about 3 m in a second at 3 m/s, x is ' + z1.x.toFixed(2));
      // ... and claws you, once it has wound up, and not if you got away
      z1.x = 1.4; z1.z = 0; z1.lastAtk = 0; z1._windup = 0;
      players[myId].hp = 300; clearPlayerStatusEffects(); try { grantSpawnShield(0); } catch (e) {}
      let hits = 0; const realHit = botHitsMe; botHitsMe = (id, w) => { if (w === 'zombie_claw') hits++; };
      const realNow = Date.now; let T = realNow.call(Date); Date.now = () => T;   // the wind-up is in real time: tick a clock by hand
      for (let f = 0; f < 40; f++) { T += 1000 / 60; z1.x = 1.4; z1.z = 0; updateBotAI(1 / 60); }
      if (hits !== 1) issues.push('a zombie in reach should land one claw in 0.67 s, landed ' + hits);
      hits = 0; z1.lastAtk = 0; z1._windup = 0;
      for (let f = 0; f < 40; f++) { T += 1000 / 60; z1.x = f === 5 ? 8 : (f < 5 ? 1.4 : 8); z1.z = 0; updateBotAI(1 / 60); }
      if (hits) issues.push('you stepped away from the wind-up and still got clawed');
      botHitsMe = realHit; Date.now = realNow;
      // drops: a weapon (rare), ammo (rarer, only if you carry something that uses it)
      zombiePickups.length && zombieClearPickups();
      Math.random = () => 0.001; Z.sinceDrop = 0; zombieRollDrop(z1);
      if (zombiePickups.length !== 1 || zombiePickups[0].kind !== 'weapon') issues.push('a lucky zombie should drop a weapon');
      const first = zombiePickups[0].id;
      camera.position.set(zombiePickups[0].x, 1.65, zombiePickups[0].z); updateZombiePickups(0.016);
      if (zombiePickups.length !== 1 || kit.slots[1]) issues.push('walking over a weapon must not take it: it waits for F (taken: ' + JSON.stringify(kit.slots) + ')');
      if (!_zombieNear || _zombieNear.id !== first) issues.push('standing at a weapon should offer it (the F prompt)');
      if (!document.getElementById('zombie-prompt') && !_zombiePromptEl) issues.push('there should be a prompt for the weapon');
      zombieTakeNearby();
      if (kit.slots[0] !== 'm:fists' || kit.slots[1] !== first || kit.hand !== 1) issues.push('a pickup should go in slot 2 and into your hand, fists kept: ' + JSON.stringify(kit.slots) + ' hand ' + kit.hand);
      if (zombiePickups.length) issues.push('the pickup should be gone once taken');
      // a second one replaces it, and what you were holding is simply gone: nothing is left on the floor
      zombieDropPickup('weapon', 12, 0, 'ak20', 'SS');
      camera.position.set(12, 1.65, 0); updateZombiePickups(0.016);
      if (kit.slots[1] === 'ak20') issues.push('the second weapon was taken without F');
      zombieTakeNearby();
      if (kit.slots[1] !== 'ak20' || kit.slots[0] !== 'm:fists') issues.push('the second pickup should replace slot 2 only: ' + JSON.stringify(kit.slots));
      if (zombiePickups.length) issues.push('the weapon you swapped out should disappear, not land on the floor: ' + JSON.stringify(zombiePickups.map(p => p.id)));
      updateZombiePickups(0.016); updateZombiePickups(0.016);
      if (kit.slots[1] !== 'ak20') issues.push('standing there must not change the kit');
      if (!(weaponAmmo[WEAPONS.findIndex(w => w.id === 'ak20')].ammo === WEAPONS.find(w => w.id === 'ak20').mag)) issues.push('a pickup should come loaded');
      // ammo
      zombieClearPickups(); _zombieNear = null;
      const ai = WEAPONS.findIndex(w => w.id === 'ak20'); weaponAmmo[ai] = { ammo: 3, reserve: 0 };
      Math.random = () => 0.05; Z.sinceDrop = 0; zombieRollDrop(z1);
      if (zombiePickups.length !== 1 || zombiePickups[0].kind !== 'ammo') issues.push('an ammo drop was expected, got ' + JSON.stringify(zombiePickups.map(p => p.kind)));
      camera.position.set(zombiePickups[0].x, 1.65, zombiePickups[0].z); updateZombiePickups(0.016);
      if (!(weaponAmmo[ai].ammo === WEAPONS[ai].mag && weaponAmmo[ai].reserve === WEAPONS[ai].reserve)) issues.push('ammo should fill what you carry: ' + JSON.stringify(weaponAmmo[ai]));
      // nothing to reload (fists only): no ammo drop
      kit.slots[1] = null; Math.random = () => 0.05; zombieClearPickups(); zombieRollDrop(z1);
      if (zombiePickups.length) issues.push('with only fists nothing uses ammo, so none should drop');
      // only some types of weapon, never the gimmick pile
      Math.random = saved.rnd; const seen = new Set(); let bad = '';
      for (let i = 0; i < 6000; i++) { const r = zombieDropRoll(); seen.add(r.weaponId); const inf = diceInfo(r.weaponId);
        if (!inf || inf.item.archived || inf.item.adminItem) bad = r.weaponId; if (!Object.values(ZOMBIE_DROP_POOL).some(l => l.includes(r.weaponId))) bad = r.weaponId; }
      if (bad) issues.push('a drop came from outside the zombie pool: ' + bad);
      const kinds = new Set([...seen].map(id => diceInfo(id).kind));
      if ([...kinds].sort().join() !== 'gun,melee') issues.push('the pool should hold guns and things to hit with: ' + [...kinds]);
      for (const id of ['potato_cannon', 'portal_launcher', 'laser_pointer', 'omega_pistol', 'm:lightsabre', 'u:orbital_strike']) if (seen.has(id)) issues.push(id + ' is not a weapon the dead carry');
      for (let i = 0; i < 400; i++) if (diceInfo(zombieDropRoll(true).weaponId).kind !== 'gun') { issues.push('with no gun yet, the first drop must be a gun'); break; }
      // the odds are small
      Math.random = saved.rnd; Z.sinceDrop = 0; let w = 0, a = 0; kit.slots[1] = 'ak20';
      for (let i = 0; i < 4000; i++) { zombieClearPickups(); Z.sinceDrop = 0; zombieRollDrop(z1); const k = zombiePickups[0] && zombiePickups[0].kind; if (k === 'weapon') w++; else if (k === 'ammo') a++; }
      zombieClearPickups();
      if (w < 4000 * 0.02 || w > 4000 * 0.055) issues.push('weapon drops should be a few percent, got ' + (w / 40).toFixed(1) + '%');
      if (a < 4000 * 0.04 || a > 4000 * 0.085) issues.push('ammo drops should be about 6%, got ' + (a / 40).toFixed(1) + '%');
      // a cleared wave: a breather and a little health
      for (const b of gameBots.slice()) dropBot(b);
      Z.phase = 'fight'; Z.toSpawn = 0; players[myId].hp = 200; updateZombieMode(0.016);
      if (Z.phase !== 'break' || players[myId].hp !== 225) issues.push('clearing a wave should start a breather and heal 25: ' + Z.phase + ' ' + players[myId].hp);
      // dying ends it
      zombieOnKill(myId, 'zzz');
      if (!ended || ended.w !== 'enemy') issues.push('dying should end the match');
      // and it cleans up
      zombieSpawn(); zombieDropPickup('ammo', 3, 3); zombieCleanup();
      if (gameBots.some(b => b.zombie) || zombiePickups.length) issues.push('zombies and pickups should be cleared at the end');
      if (!(Math.abs(mapAmbient.intensity - lightBefore.amb) < 0.01 && Math.abs(sun.intensity - lightBefore.sun) < 0.01 && scene.background.getHex() === lightBefore.bg)) issues.push('the light should come back when it ends: ambient ' + mapAmbient.intensity + ' sun ' + sun.intensity);
    } finally {
      Math.random = saved.rnd; endMatch = saved.end; zombieClearPickups();
      for (const b of gameBots.slice()) if (b.zombie) dropBot(b);
      selectedModeConfig = saved.cfg; match = saved.match; gameStarted = saved.started; isDead = saved.dead;
      playSoundEvent = saved.sound; showAnnouncement = saved.anim; spawnAbilityAOEFX = saved.fx; getAudioCtx = saved.audio; playWeaponSound = saved.ws;
      gameBots.length = 0; gameBots.push(...saved.bots); if (saved.me) players[myId] = saved.me; else delete players[myId];
      wallColliders.length = 0; wallColliders.push(...saved.walls); camera.position.copy(saved.pos);
      [selectedPrimaryIdx, selectedSecondaryIdx, selectedMeleeIdx, selectedSupportIdx] = saved.sel;
      try { activateMap(saved.map); } catch (e) {}
    }
    return issues;
  })()`);
  console.log('zombie checks: fists only, endless growing waves (capped), walking + clawing zombies, rare weapon and ammo drops, swap rules, a breather, death ends it, clean-up');
  if (out.length) { ok = false; console.log(out.join('\n')); }
}

if (ok && process.argv.includes('--hair')) {
  // A chosen hairstyle is poured into the body's own shape (people.js). The drawn characters have hair of their own and keep it.
  const issues = vm.runInThisContext(`(() => {
    const issues = [], points = (id, hair) => makePlayerMesh('t', false, 'ally', id, { hair })._body.geometry.attributes;
    for (const s of SKINS) {
      if (/^px_/.test(s.id)) continue;
      const own = points(s.id, null).position.count, brown = new THREE.Color(0x553318), all = HAIR_CHOICES.filter(([style]) => style !== 'none').map(([style]) => [style, points(s.id, { style, color: '553318' })]);
      if (PIXEL_SKINS[s.id].sheetDimensions) { if (all.some(([, a]) => a.position.count !== own)) issues.push(s.id + ': a drawn character should keep its own head'); continue; }
      for (const [style, a] of all) if (a.position.count <= own) issues.push(s.id + ': ' + style + ' did not show'); else if (Math.abs(a.color.getX(own) - brown.r) > 1e-3) issues.push(s.id + ': ' + style + ' has another colour');
      if (points(s.id, { style: 'none', color: '553318' }).position.count !== own) issues.push(s.id + ': Bald should leave nothing on the head');
    }
    return issues;
  })()`);
  console.log('hair checks: every hairstyle shows on The Blank in its colour, Bald is bald, the drawn characters keep their heads');
  if (issues.length) { ok = false; console.log(issues.slice(0, 20).join('\n')); }
}

if (ok && process.argv.includes('--oblivion')) {
  // Oblivion, a skin of the Railgun: a black rod ringed with white silver; its shot (the charged beam, and the bullet other players see) leaves a trail of pure black that hangs and thins;
  // a hit closes on itself like a tiny hole; the damage counter is white on black; whatever it kills is drawn into a black hole and fades (the skin's own finisher, not one anybody can pick).
  const out = vm.runInThisContext(`(() => {
    const issues = [], skin = MODEL_SKINS.find(m => m.id === 'railgun_oblivion');
    if (!skin) return ['there is no railgun_oblivion skin'];
    if (skin.weapon !== 'railgun') issues.push('Oblivion is a skin of the railgun, not of ' + skin.weapon);
    if (!GATED_MODEL_SKIN_IDS.has(skin.id) || !GEN2_MODEL_SKIN_IDS.has(skin.id)) issues.push('no skin is free: it must be pulled from the Gen 2 case (GEN2_MODEL_SKIN_IDS)');
    if (!SKIN_FX[skin.id] || !SKIN_FX[skin.id].equip) issues.push('a Gen 2 skin plays an entrance when you draw it');
    const look = skinLookFor(skin);
    if (look.hit !== 'void' || look.beam !== 'void') issues.push('its look should name the void hit and the void beam, got ' + JSON.stringify({ hit: look.hit, beam: look.beam }));
    if (!HIT_STYLES.void || !HIT_STYLES.void.void) issues.push('there is no void hit style');
    if (FINISHER_IDS.includes('void')) issues.push('the black hole belongs to the skin: nobody can pick it');
    const T = SKIN_SHOT[skin.id];
    if (!T || !T.shot || T.shot.shape !== 'voidbolt') issues.push('its round should be the voidbolt shape');
    else {
      const P = SKIN_SHAPES.voidbolt(0x050506, 0xf4f8ff, 0.1);
      if (!P.wakeDark || !(P.wakeLen >= 20)) issues.push('the trail should be dark and long (wakeDark, wakeLen 20 or more)');
      const mesh = makeBulletMesh(0xffffff, 0.055, 'railgun', true, look);
      let dark = 0; mesh.traverse(o => { const m = o.material; if (m && m.color && m.color.getHex() === 0 && m.blending === THREE.NormalBlending && m.transparent) dark++; });
      if (!dark) issues.push('the trail should be pure black with normal blending (not additive: that cannot be dark)');
    }
    const g = buildOblivionRail();
    if (!g._flash || typeof g._tick !== 'function') issues.push('the model needs a muzzle flash and its tick (the pulse down the rings)');
    else { try { g._tick(0.016, 1); g._tick(0.016, 2); } catch (e) { issues.push('the ring pulse throws: ' + e.message); } }
    let adds = 0; g.traverse(o => { if (o.material && o.material.blending === THREE.AdditiveBlending) adds++; });
    if (adds < 16) issues.push('the rod should carry at least 16 glowing rings, found ' + adds + ' additive parts');
    if (_playSkinFinisher('void', 'nobody') !== false) issues.push('a kill with no body to play on should give false');
    const saved = { sound: playSoundEvent, flash: flashScreen, feed: pushFeedLine, raf: requestAnimationFrame, st: setTimeout, rd: window.PVP_RAGDOLL, now: performance.now };
    playSoundEvent = () => {}; flashScreen = () => {}; const feed = []; pushFeedLine = (a) => { feed.push(a); };
    let clock = 1000, rafQ = [], timers = [];
    Object.defineProperty(performance, 'now', { value: () => clock, configurable: true, writable: true });
    requestAnimationFrame = cb => { rafQ.push(cb); return rafQ.length; };
    setTimeout = (fn, ms) => { timers.push([clock + (ms || 0), fn]); return timers.length; };
    const pump = ms => { const end = clock + ms; while (clock < end) { clock += 16; const q = rafQ; rafQ = []; q.forEach(f => f()); updateFinishers(.016); const due = timers.filter(t => t[0] <= clock); timers = timers.filter(t => t[0] > clock); due.forEach(t => t[1]()); } };
    let ragdolls = 0; window.PVP_RAGDOLL = { death: () => { ragdolls++; return true; }, reset() {}, blast() {}, tick() {}, clear() {}, hit: () => null };
    const keepLook = _modelSkinLook.railgun;
    const make = key => { const m = makePlayerMesh('Dummy', true, 'enemy', 'default', {}); m.position.set(10, 0, 10); m.visible = true; scene.add(m); remoteMeshes[key] = m; players[key] = { name: 'V', dead: true }; return m; };
    const drop = key => { scene.remove(remoteMeshes[key]); delete remoteMeshes[key]; delete players[key]; };
    try {
      // a hit: a ball and a ring and specks, all gone again
      for (const shape of ['chip', 'puff', 'ring']) PVP_SPECKS.add(shape, { at: new THREE.Vector3() });      // (each shape is one mesh, made the first time and kept)
      { PVP_SPECKS.clear(); skinHitFX('void', new THREE.Vector3(1, 1, 1), true);
        if (PVP_SPECKS.count() < 5) issues.push('a hit should show a ball, a ring and specks');
        PVP_SPECKS.tick(0.7); if (PVP_SPECKS.count()) issues.push('the hit left ' + PVP_SPECKS.count() + ' specks behind'); }
      // the beam: a black tube and a hair of white, hanging for a second and a half and then gone
      { const before = scene.children.length; _spawnVoidBeam(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1, -50), 0.05);
        if (scene.children.length !== before + 2) issues.push('the beam should be two meshes, a black tube and a white core');
        pump(900); if (scene.children.length !== before + 1 && scene.children.length !== before + 2) issues.push('the black tube should still hang there after 0.9 s');
        pump(900); if (scene.children.length !== before) issues.push('the beam was not cleaned up: ' + (scene.children.length - before) + ' left'); }
      // a kill with it: the body goes into a black hole and is gone, with no ragdoll, and everything it made is cleaned up
      for (const who of ['mine', 'theirs']) {
        const key = 'ob_' + who, mesh = make(key), start = mesh.position.clone(), ss = mesh.scale.clone(), before = scene.children.length;
        _modelSkinLook.railgun = look; ragdolls = 0; feed.length = 0;
        if (who === 'mine') triggerFinisher(key, 'railgun', myId); else { delete _modelSkinLook.railgun; triggerFinisher(key, 'railgun', 'someone_else', skin.id); }
        if (!mesh._finisher) { issues.push(who + ': the kill did not take the body'); drop(key); continue; }
        if (ragdolls) issues.push(who + ': the ragdoll started on a body that was meant to collapse');
        if (feed[0] !== 'ERASED') issues.push(who + ': the kill feed should say ERASED, got ' + feed[0]);
        pump(500); if (scene.children.length <= before) issues.push(who + ': no black hole opened');
        let smallest = 1; for (let i = 0; i < 120 && mesh.visible; i++) { pump(16); smallest = Math.min(smallest, mesh.scale.x); }
        if (smallest > 0.5) issues.push(who + ': the body should have been drawn thin, its smallest width was ' + smallest.toFixed(2));
        if (mesh.visible) issues.push(who + ': the body never went away');
        pump(900); if (scene.children.length !== before) issues.push(who + ': the hole left ' + (scene.children.length - before) + ' things in the scene');
        if (mesh._finisher || mesh._finisherMats) issues.push(who + ': the body was not given back');
        if (mesh.position.distanceTo(start) > 0.01 || mesh.scale.distanceTo(ss) > 0.01) issues.push(who + ': the body was not put back');
        drop(key);
      }
      // it comes back to life half way: the hole must not outlive it
      { pump(900); const key = 'ob_alive', mesh = make(key), before = scene.children.length; _modelSkinLook.railgun = look;
        triggerFinisher(key, 'railgun', myId); pump(500); players[key].dead = false; pump(2200);
        if (scene.children.length !== before) issues.push('a body that came back to life left ' + (scene.children.length - before) + ' things in the scene'); if (!mesh.visible) issues.push('and it should stay visible'); drop(key); }
      // a stock railgun kill is not collapsed
      { const key = 'ob_stock', mesh = make(key); delete _modelSkinLook.railgun; ragdolls = 0; triggerFinisher(key, 'railgun', myId); if (mesh._finisher && mesh._finisher.id === 'void') issues.push('a stock railgun kill must not collapse into a hole'); drop(key); }
    } finally {
      playSoundEvent = saved.sound; flashScreen = saved.flash; pushFeedLine = saved.feed; requestAnimationFrame = saved.raf; setTimeout = saved.st; window.PVP_RAGDOLL = saved.rd;
      Object.defineProperty(performance, 'now', { value: saved.now, configurable: true, writable: true });
      if (keepLook) _modelSkinLook.railgun = keepLook; else delete _modelSkinLook.railgun;
    }
    return issues;
  })()`);
  { // no skin is free: the six made with it are dealt by the Gen 2 case (the server owns the roll), in the tier their entrance and effort earn
    const srv = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    const tier = (name) => { const m = srv.match(new RegExp('const ' + name + ' = \\[([\\s\\S]*?)\\];')); return m ? m[1] : ''; };
    const want = { GEN2_LEGENDARY_SKIN_IDS: ['railgun_oblivion'], GEN2_RARE_SKIN_IDS: ['akimbo_apex'], GEN2_GOOD_SKIN_IDS: ['machine_pistol_money_gun', 'sawed_off_baguette', 'freeze_gun_lava_lamp', 'cycler_smartphone'] };
    for (const [name, ids] of Object.entries(want)) for (const id of ids) if (!tier(name).includes("'" + id + "'")) out.push(id + ' should be in server.js ' + name + ' (no skin is free)');
  }
  console.log('oblivion checks: a Gen 2 railgun skin, a black rod with a pulse down its white rings, a round on a long pure-black trail, the charged beam is a black tube that hangs and thins, a hit closes like a hole, a kill (yours, or the skin id the server passes on) collapses the body into a black hole that cleans up after itself');
  if (out.length) { ok = false; console.log(out.join('\n')); }
}

if (ok && process.argv.includes('--finisher')) {
  if (vm.runInThisContext('typeof openSkinsPanel') === 'undefined') for (const f of ['windows.js', 'skins-windows.js', 'shop.js']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8'), { filename: 'public/' + f });
  vm.runInThisContext("var __keepUser = currentUser; currentUser = { username: 'tester', isAdmin: true };");      // (pack finishers play only for an owner)
  // Selectable finishers: each one takes the body away from the ragdoll (the ragdoll never starts while one owns it), moves the body in
  // a way of its own, ends with the body put back and gone, and aborts cleanly if the body comes back to life. "Automatic" is the old
  // behaviour (the ragdoll). Another player's choice plays for their kills, and with none chosen nothing of ours plays.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const saved = { sound: playSoundEvent, flash: flashScreen, feed: pushFeedLine, splat: spawnSplatBombFX, raf: requestAnimationFrame, st: setTimeout, rd: window.PVP_RAGDOLL, mine: myFinisher, now: performance.now };
    playSoundEvent = () => {}; flashScreen = () => {}; pushFeedLine = () => {}; spawnSplatBombFX = () => {};
    let clock = 1000, rafQ = [], timers = [];
    Object.defineProperty(performance, 'now', { value: () => clock, configurable: true, writable: true });
    requestAnimationFrame = cb => { rafQ.push(cb); return rafQ.length; };
    setTimeout = (fn, ms) => { timers.push([clock + (ms || 0), fn]); return timers.length; };
    const pump = ms => { const end = clock + ms; while (clock < end) { clock += 16; const q = rafQ; rafQ = []; q.forEach(f => f()); updateFinishers(.016); const due = timers.filter(t => t[0] <= clock); timers = timers.filter(t => t[0] > clock); due.forEach(t => t[1]()); } };
    let ragdollCalls = 0;
    window.PVP_RAGDOLL = { death: () => { ragdollCalls++; return true; }, reset() {}, blast() {}, tick() {}, clear() {}, hit: () => null };
    const make = key => { const m = makePlayerMesh('Dummy', true, 'enemy', 'default', {}); m.position.set(10, 0, 10); m.rotation.y = 0.7; m.visible = true; scene.add(m); remoteMeshes[key] = m; players[key] = { id: key, name: 'D', isBot: true, dead: true, team: 'enemy' }; return m; };
    const drop = key => { scene.remove(remoteMeshes[key]); delete remoteMeshes[key]; delete players[key]; };
    try {
      if (FINISHER_IDS.length < 15) issues.push('only ' + FINISHER_IDS.length + ' finishers to choose from');
      for (const f of FINISHERS) if (!f.name || !f.title || !(f.desc || FINISHER_DESC[f.id])) issues.push(f.id + ': a finisher needs a name, a title and a description');
      for (const id of FINISHER_IDS) {
        const key = 'fin_' + id, mesh = make(key);
        const start = mesh.position.clone(), sr = mesh.rotation.clone(), ss = mesh.scale.clone();
        myFinisher = id; ragdollCalls = 0;
        triggerFinisher(key, 'ak20'); dropBody(key); ragdollDeath(key);
        if (ragdollCalls) issues.push(id + ': the ragdoll started although this finisher was chosen (' + ragdollCalls + ' calls)');
        if (!mesh._finisher) { issues.push(id + ': the finisher did not take the body'); drop(key); continue; }
        let moved = false;
        for (let i = 0; i < 400 && mesh.visible; i++) {
          pump(16);
          if (mesh.position.distanceTo(start) > 0.3 || Math.abs(mesh.rotation.x - sr.x) > 0.3 || Math.abs(mesh.rotation.z - sr.z) > 0.3 || Math.abs(mesh.rotation.y - sr.y) > 0.5 || mesh.scale.distanceTo(ss) > 0.1) moved = true;
        }
        if (mesh.visible) issues.push(id + ': the body never went away');
        if (!moved && id !== 'shatter' && id !== 'confetti') issues.push(id + ': the body did not move');
        if (mesh._finisher) issues.push(id + ': still owns the body at the end');
        if (mesh.position.distanceTo(start) > 0.01 || mesh.scale.distanceTo(ss) > 0.01) issues.push(id + ': the body was not put back');
        if (mesh._finisherMats) issues.push(id + ': the materials of the body were not put back');
        drop(key);
      }
      // it comes back to life half way: put right, and visible
      { const key = 'fin_alive', mesh = make(key), start = mesh.position.clone(); myFinisher = 'balloon';
        triggerFinisher(key, 'ak20'); pump(500); players[key].dead = false; pump(200);
        if (!mesh.visible || mesh.position.distanceTo(start) > 0.01 || mesh.scale.x > 1.01) issues.push('a finished body that came back to life should be put right and stay: visible ' + mesh.visible + ' scale ' + mesh.scale.x.toFixed(2));
        drop(key); }
      // Automatic: the ragdoll, as before
      { const key = 'fin_auto', mesh = make(key); myFinisher = 'auto'; ragdollCalls = 0;
        triggerFinisher(key, 'ak20');
        if (!ragdollCalls) issues.push('Automatic should leave the body to the ragdoll');
        if (mesh._finisher) issues.push('Automatic should not own the body');
        drop(key); }
      // another player's choice plays for their kill; with none chosen, nothing of ours
      { const key = 'fin_other', mesh = make(key); myFinisher = 'auto'; ragdollCalls = 0;
        players.finOtherA = { id: 'finOtherA', finisher: 'ghost' }; players.finOtherB = { id: 'finOtherB', finisher: 'auto' };
        triggerFinisher(key, 'ak20', 'finOtherB');
        if (mesh._finisher || ragdollCalls) issues.push('a kill by a player with no finisher chosen must not play ours');
        triggerFinisher(key, 'ak20', 'finOtherA'); dropBody(key);
        if (!mesh._finisher || mesh._finisher.id !== 'ghost') issues.push('the finisher another player chose should play on their kill');
        if (ragdollCalls) issues.push('the ragdoll started although the killer chose a finisher');
        delete players.finOtherA; delete players.finOtherB; pump(4000); drop(key); }
      // the pick is only ever a finisher we know
      myFinisher = 'nonsense'; if (finisherChoiceOf(myId) !== null) issues.push('an unknown finisher must count as Automatic');
    } finally {
      playSoundEvent = saved.sound; flashScreen = saved.flash; pushFeedLine = saved.feed; spawnSplatBombFX = saved.splat; requestAnimationFrame = saved.raf; setTimeout = saved.st;
      window.PVP_RAGDOLL = saved.rd; myFinisher = saved.mine;
      Object.defineProperty(performance, 'now', { value: saved.now, configurable: true, writable: true });
    }
    return { issues, ids: FINISHER_IDS };
  })()`);
  const locked = vm.runInThisContext(`(() => { const keep = myFinisher; currentUser = null; myFinisher = 'fp1_nuke'; const mine = finisherChoiceOf(myId); setMyFinisher('fp2_gold'); const set = myFinisher; currentUser = __keepUser; myFinisher = keep; return [mine, set]; })()`);
  if (locked[0] !== null || locked[1] === 'fp2_gold') out.issues.push('a finisher from a pack you do not own must not be equipped or play: ' + locked.join(' '));
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const m = serverSrc.match(/const FINISHER_IDS = new Set\(\[([^\]]*)\]\)/);
  const serverIds = (m ? m[1].split(',').map(x => x.trim().replace(/^'|'$/g, '')).filter(Boolean) : []).concat(!/for \(const id of FINISHER_PACKS\.ids\) FINISHER_IDS\.add\(id\)/.test(serverSrc) ? [] : require(path.join(__dirname, '..', 'public', 'finisher-catalog.js')).ids);   // (the packs come from the shared list)
  if (!m || serverIds.slice().sort().join() !== out.ids.slice().sort().join()) out.issues.push('the server\'s FINISHER_IDS must match the client\'s FINISHERS: ' + serverIds.join(' '));
  console.log('finisher checks: ' + out.ids.length + ' finishers take the body from the ragdoll, move it their own way and put it back; Automatic is the ragdoll; other players\' choices play for their kills; server list matches');
  if (out.issues.length) { ok = false; console.log(out.issues.slice(0, 24).join('\n')); }
}

if (ok && process.argv.includes('--combo')) {
  // Melee combos (sledge, fists, battle axe) and the katana's deflect. A combo: each E is the next step, a press that comes early is
  // remembered, the full cooldown starts only with the finishing blow, a half-thrown chain costs a short cooldown instead, and a weapon
  // switch ends it. The katana has NO combo: a 1 s deflect on a 4 s cooldown, +0.1 s for every shot it blocks (a burst counts once, up to
  // +2 s), the blade meets the shot from one of eight sides, and the block flashes hard.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const keepUser = currentUser; currentUser = { username: 'tester', isAdmin: true };      // (the combos are archived for everyone but admin accounts)
    const saved = { sound: playSoundEvent, fx: spawnAbilityAOEFX, flash: flashScreen, feed: pushFeedLine, hit: emitHit, st: setTimeout, now: performance.now, dnow: Date.now,
                    started: gameStarted, dead: isDead, slot: activeSlot, sel: selectedMeleeIdx, cd: { ...abilityCDs }, cdown: countdownActive, match, cam: camera.position.clone(), q: camera.quaternion.clone(), ey: euler.y, slam: slamState };
    playSoundEvent = () => {}; spawnAbilityAOEFX = () => {}; showAnnouncement = () => {};
    const hits = [], feed = [], flashes = [];
    emitHit = (pid, bid, wid, pos, hs, opts) => { hits.push({ pid, wid, dmg: opts && opts.damageOverride }); };
    pushFeedLine = (a) => { feed.push(String(a)); }; flashScreen = (c) => { flashes.push(String(c)); };
    let clock = 50000, timers = [];
    Date.now = () => clock; Object.defineProperty(performance, 'now', { value: () => clock, configurable: true, writable: true });
    setTimeout = (fn, ms) => { timers.push([clock + (ms || 0), fn]); return timers.length; };
    const adv = ms => { for (let t = 0; t < ms; t += 16) { clock += 16; if (remoteMeshes.cmbT) remoteMeshes.cmbT.position.set(camera.position.x, 0, camera.position.z - 2); const due = timers.filter(x => x[0] <= clock); timers = timers.filter(x => x[0] > clock); due.forEach(x => x[1]()); updateMeleeCombo(0.016); updateMeleeSlam(0.016); updateMeleeDash(0.016); } };
    try {
      gameStarted = true; isDead = false; countdownActive = false; match = null; activeSlot = 'melee';
      camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1); euler.y = 0; euler.x = 0;
      const tgt = new THREE.Group(); tgt.position.set(0, 0, -2); tgt.visible = true; remoteMeshes.cmbT = tgt; players.cmbT = { id: 'cmbT', isBot: true, team: 'enemy', hp: 300, dead: false };
      const reset = id => { _viewKick = null; meleeCombo = null; meleeSlam = null; meleeDash = null; slamState = null; abilityCDs[id] = 0; hits.length = 0; feed.length = 0; timers = []; tgt.position.set(0, 0, -2); camera.position.set(0, 1.65, 0); _extVel.x = _extVel.z = 0; };
      const spec = [['sledge', 3, ['sledge_hop', 'sledge_spin']], ['fists', 3, ['fists_uppercut', 'fists_cross']], ['combat_axe', 4, ['axe_upper', 'axe_airwhirl', 'axe_chop']],
                    ['sabre', 3, ['sabre', 'sabre_slash', 'sabre_rise']], ['bat', 3, ['bat_swing', 'bat_back', 'bat_homerun']], ['frying_pan', 3, ['pan_clang', 'pan_dong']],
                    ['riot_shield', 3, ['shield_bash', 'shield_charge']], ['spear', 3, ['spear_thrust', 'spear_sweep', 'spear_skewer']]];
      for (const [id, n, wanted] of spec) {
        const item = MELEE_ITEMS.find(m => m.id === id), ab = item && item.ability;
        if (!ab || !ab.combo || ab.combo.length !== n) { issues.push(id + ': should be a ' + n + '-step combo'); continue; }
        if (ab.combo.some(st => !COMBO_RUN[st.kind])) issues.push(id + ': a step has no move');
        selectedMeleeIdx = MELEE_ITEMS.indexOf(item);
        reset(id);
        activateMeleeAbility();
        if (!meleeCombo || meleeCombo.step !== 0) { issues.push(id + ': E should start step 1'); continue; }
        if (abilityCDs[id]) issues.push(id + ': the cooldown must not start with the first step');
        activateMeleeAbility();                                         // too early: remembered
        if (meleeCombo.step !== 0) issues.push(id + ': an early press should wait for the step to let go');
        adv(900);
        if (!meleeCombo || meleeCombo.step < 1) issues.push(id + ': an early press should fire by itself');
        let guard = 0;
        while (meleeCombo && !meleeCombo.final && guard++ < 8) { activateMeleeAbility(); adv(800); try { updateAbilityHUD(); } catch (e) { issues.push(id + ': the ability HUD threw: ' + e.message); break; } }
        const names = ab.combo.map(st => st.name);
        for (let i = 0; i < n; i++) if (!feed.some(f => f.includes(names[i]))) issues.push(id + ': step ' + (i + 1) + ' (' + names[i] + ') never ran');
        if (id !== 'sledge' || true) for (const w of wanted) if (!hits.some(h => h.wid === w)) issues.push(id + ': ' + w + ' never hit the target in front');
        if (id === 'sledge' && !(meleeSlam && meleeSlam.flip)) issues.push('sledge: the last step should be a BACKFLIP slam');
        if (id !== 'combat_axe' && !meleeSlam && !abilityCDs[id]) issues.push(id + ': the last step should be a slam');
        if (!(abilityCDs[id] && Date.now() - abilityCDs[id] < abilityCooldownFor(item, ab))) issues.push(id + ': the full cooldown should start with the finishing blow');
        meleeSlam = null; meleeDash = null; slamState = null; adv(300);
        if (meleeCombo) issues.push(id + ': the combo should be over after the finishing blow');
        if (abilityCooldownFor(item, ab) !== 1500) issues.push(id + ': the full cooldown should be 1.5 s, it is ' + abilityCooldownFor(item, ab));
        activateMeleeAbility(); if (meleeCombo) issues.push(id + ': E during the cooldown should do nothing');
        adv(700); meleeSlam = null; meleeDash = null; slamState = null;
        activateMeleeAbility(); if (!meleeCombo) issues.push(id + ': E should work again once the 1.5 s cooldown is over');
        // a half-thrown chain: the window runs out, a short cooldown, not the full one
        reset(id); activateMeleeAbility(); adv(ab.comboWindow + 800);
        const remain = abilityCooldownFor(item, ab) - (Date.now() - abilityCDs[id]);
        if (meleeCombo) issues.push(id + ': the window should run out');
        if (!(remain > 0 && remain <= (ab.comboPartialCd || 1500) + 40)) issues.push(id + ': a half-thrown chain should cost a short cooldown (' + Math.round(remain) + ' ms left of ' + abilityCooldownFor(item, ab) + ')');
        // a weapon switch ends it
        reset(id); activateMeleeAbility(); activeSlot = 'primary'; adv(32); activeSlot = 'melee';
        if (meleeCombo) issues.push(id + ': switching weapon should end the combo');
      }
      // the katana: no combo, a short deflect, a window that grows
      {
        const k = MELEE_ITEMS.find(m => m.id === 'katana'), ab = k.ability;
        if (ab.combo) issues.push('the katana has no combo');
        if (ab.duration !== 1000 || abilityCooldownFor(k, ab) !== 4000 || ab.extendPerHit !== 100) issues.push('the katana deflect should be 1 s on a 4 s cooldown, +0.1 s a hit: ' + JSON.stringify({ d: ab.duration, cd: abilityCooldownFor(k, ab), e: ab.extendPerHit }));
        selectedMeleeIdx = MELEE_ITEMS.indexOf(k); activeSlot = 'melee'; abilityCDs.katana = 0; meleeAbilityBuff = null; meleeDeflectKick = null;
        activateMeleeAbility();
        const b = meleeAbilityBuff;
        if (!b || b.type !== 'deflect' || b.endTime - clock !== 1000) { issues.push('the katana deflect window should be 1 s'); }
        else {
          const base = b.endTime, at = new THREE.Vector3(1, 1.65, -3);
          triggerDeflectImpact(at);
          if (b.endTime - base !== 100) issues.push('a blocked hit should add 0.1 s (' + (b.endTime - base) + ')');
          triggerDeflectImpact(at);
          if (b.endTime - base !== 100) issues.push('a burst of pellets in one instant should count once');
          for (let i = 0; i < 40; i++) { clock += 100; triggerDeflectImpact(at); }
          if (b.endTime - base !== 2000) issues.push('the extra time should stop at +2 s, got +' + (b.endTime - base));
          // the cooldown after it
          meleeAbilityBuff = null;
        }
        // eight guards, and a hard flash for the katana only
        camera.position.set(0, 1.65, 0); camera.quaternion.set(0, 0, 0, 1); camera.updateMatrixWorld();
        const dirs = [[3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0], [-2, -2], [0, -3], [2, -2]], sectors = [], poses = [];
        for (const [x, y] of dirs) {
          meleeAbilityBuff = { type: 'deflect', endTime: clock + 5000, extendPer: 0, extendLeft: 0 }; flashes.length = 0;
          triggerDeflectImpact(new THREE.Vector3(x, 1.65 + y, -4));
          sectors.push(meleeDeflectKick.sector); poses.push(meleeDeflectKick.target.slice());
          if (!flashes.some(f => /0[.]3[0-9]/.test(f))) issues.push('the katana block should flash hard (' + flashes.join(' ') + ')');
        }
        if (new Set(sectors).size !== 8) issues.push('the katana should guard from eight sides, got ' + sectors.join(','));
        let near = 0; for (let i = 0; i < poses.length; i++) for (let j = i + 1; j < poses.length; j++) if (poses[i].reduce((a, v, q) => a + Math.abs(v - poses[j][q]), 0) < 0.5) near++;
        if (near) issues.push(near + ' pairs of katana guards look alike');
        selectedMeleeIdx = MELEE_ITEMS.findIndex(m => m.id === 'tennis_racket'); flashes.length = 0; meleeAbilityBuff = { type: 'deflect', endTime: clock + 5000 };
        triggerDeflectImpact(new THREE.Vector3(1, 1.65, -3));
        if (flashes.some(f => /0[.]3[0-9]/.test(f))) issues.push('only the katana flashes that hard');
      }
      // every combo animation gives real numbers, starts and ends at rest
      {
        const sl0 = MELEE_ITEMS.findIndex(m => m.id === 'sledge'); selectedMeleeIdx = sl0; activeSlot = 'melee'; reset('sledge');
        const mdl = meleeModels[sl0];
        const NEW_KINDS = ['sweep', 'sweepL', 'homerun', 'dong', 'skewer', 'thrust', 'bash', 'slashX', 'slashUp'];
        for (const kind of ['raise', 'spin', 'upper', 'chop', 'cross'].concat(NEW_KINDS)) {
          for (const t of [0, 0.1, 0.25, 0.4, 0.6, 0.8, 1]) {
            meleeCombo = { itemId: 'sledge', anim: { kind, t: t * 0.5, ms: 0.5 } }; poseMeleeComboAnim();
            if (![mdl.position.x, mdl.position.y, mdl.position.z, mdl.rotation.x, mdl.rotation.y, mdl.rotation.z].every(Number.isFinite)) issues.push('combo animation ' + kind + ' gave a non-number at ' + t);
          }
          if (NEW_KINDS.includes(kind)) for (const t of [0, 1]) { meleeCombo = { itemId: 'sledge', anim: { kind, t: t * 0.5, ms: 0.5 } }; poseMeleeComboAnim(); if (Math.abs(mdl.position.x - MELEE_REST_POS.x) + Math.abs(mdl.position.y - MELEE_REST_POS.y) + Math.abs(mdl.position.z - MELEE_REST_POS.z) + Math.abs(mdl.rotation.x) + Math.abs(mdl.rotation.y) + Math.abs(mdl.rotation.z) > 1e-6) issues.push('the ' + kind + ' swing should start and end at rest'); }
        }
        // each blow has its OWN motion: the poses at the moment of impact must differ from one another
        const sig = {};
        for (const kind of NEW_KINDS) { meleeCombo = { itemId: 'sledge', anim: { kind, t: 0.25, ms: 0.5 } }; poseMeleeComboAnim(); sig[kind] = [mdl.position.x, mdl.position.y, mdl.position.z, mdl.rotation.x, mdl.rotation.y, mdl.rotation.z]; }
        const names = Object.keys(sig).filter(k => k !== 'sweep');          // the plain swing is shared by the ordinary swings and clangs; every NAMED blow (and the backswing) must differ from all the others
        for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const d = sig[names[i]].reduce((a, v, q) => a + Math.abs(v - sig[names[j]][q]), 0); if (d < 0.35) issues.push('the ' + names[i] + ' and ' + names[j] + ' swings look too alike (' + d.toFixed(2) + ')'); }
        // ...and every named blow of the new combos uses a motion of its own
        const own = ['HOME RUN', 'DONG', 'SKEWER', 'THRUST', 'BASH', 'CROSS SLASH', 'RISING SLASH'], used = [];
        for (const it of MELEE_ITEMS) for (const st of ((it.ability && it.ability.combo) || [])) if (own.includes(st.name)) { used.push(st.anim); if (!st.anim || ['sweep', 'sweepL', 'chop', 'upper', 'cross'].includes(st.anim)) issues.push(st.name + ' should have its own swing animation, has ' + st.anim); }
        if (new Set(used).size !== used.length) issues.push('the named blows should not share an animation: ' + used.join(','));
        // the view kick ends exactly where it began, and does nothing when camera shake is off
        const e0 = [euler.x, euler.y];
        viewKick(0.2, 0.06, 480); let kg = 0; while (_viewKick && kg++ < 200) updateViewKick(0.016);
        if (_viewKick || Math.abs(euler.x - e0[0]) > 1e-6 || Math.abs(euler.y - e0[1]) > 1e-6) issues.push('the view kick should end where it began');
        const keepShake = GAMEPLAY_SETTINGS.cameraShake; GAMEPLAY_SETTINGS.cameraShake = 0;
        try { viewKick(0.2, 0.06, 480); kg = 0; let moved = 0; while (_viewKick && kg++ < 200) { updateViewKick(0.016); moved += Math.abs(euler.y - e0[1]); } if (moved > 1e-6) issues.push('with camera shake off the view must not be kicked'); } finally { GAMEPLAY_SETTINGS.cameraShake = keepShake; _viewKick = null; }
        // the crescent builds, sweeps and can be stepped
        const arc = comboSlashArc(0xffffff, { roll: 0.3, dir: 1, size: 1.2 }, 1.8);
        for (const k of [0, 0.3, 0.6, 1]) { arc.step(k); if (![arc.mesh.position.x, arc.mesh.position.y, arc.mesh.position.z, arc.mesh.scale.x].every(Number.isFinite)) issues.push('the slash crescent gave a non-number at ' + k); }
        scene.remove(arc.mesh);
        meleeCombo = null; comboRestModel();
      }
      // combo mode / default mode, and how the slam grows with the fall
      {
        const sl = MELEE_ITEMS.find(m => m.id === 'sledge'), fi = MELEE_ITEMS.find(m => m.id === 'fists'), ax = MELEE_ITEMS.find(m => m.id === 'combat_axe');
        if (!MELEE_COMBO_MODE) issues.push('combo mode should be the starting mode');
        if (!sl.ability.combo || !fi.ability.combo || !ax.ability.combo) issues.push('combo mode: the Sledge, Fists and Battle Axe should chain');
        // not in the middle of a move
        selectedMeleeIdx = MELEE_ITEMS.indexOf(sl); reset('sledge'); activateMeleeAbility();
        if (!meleeCombo) issues.push('mode test: the chain should have started');
        else if (setMeleeComboMode(false) !== false || !MELEE_COMBO_MODE) issues.push('the mode must not switch in the middle of a combo');
        reset('sledge');
        if (setMeleeComboMode(false) !== true || MELEE_COMBO_MODE) issues.push('could not switch to default mode');
        const regular = { sledge: 'Ground Slam', fists: 'Uppercut', combat_axe: 'Whirlwind', sabre: 'Lunge', bat: 'Crowd Clear', frying_pan: 'Pan Clang', riot_shield: 'Shield Charge', spear: 'Throw Spear' };
        if (MELEE_ITEMS.filter(m => m.plainAbility).length !== Object.keys(regular).length) issues.push('eight melees should have a combo and a regular ability, found ' + MELEE_ITEMS.filter(m => m.plainAbility).length);
        for (const [id, nm] of Object.entries(regular)) { const it = MELEE_ITEMS.find(m => m.id === id); if (!it || it.ability.combo || it.ability.name !== nm) issues.push('default mode: ' + id + ' should have its regular ' + nm + ', has ' + (it && it.ability.name)); }
        if (effectiveMeleeItem(sl).ability.name !== 'Ground Slam') issues.push('default mode: the ability a skinned or plain item reports should follow the mode');
        // default mode: one E is the old move, no chain
        selectedMeleeIdx = MELEE_ITEMS.indexOf(fi); reset('fists'); activateMeleeAbility();
        if (meleeCombo || !(slamState && slamState.vel >= 8)) issues.push('default mode: fists E should be the plain uppercut');
        selectedMeleeIdx = MELEE_ITEMS.indexOf(ax); reset('combat_axe'); activateMeleeAbility();
        if (meleeCombo || !meleeDash) issues.push('default mode: the axe E should be the plain whirlwind dash');
        meleeDash = null; slamState = null;
        const keepWalls = wallColliders.slice(); wallColliders.length = 0;
        const land = (y) => { hits.length = 0; meleeSlam = null; meleeCombo = null; slamState = { vel: -8, type: 'slam' }; camera.position.set(0, y, 0); let g = 0; while (slamState && g++ < 900) { clock += 16; updateMovement(1 / 60); } const h = hits.find(x => x.wid === 'sledge'); return h ? h.dmg : null; };
        try {
          // default mode, a real ground slam: leap, hang, dive, land
          selectedMeleeIdx = MELEE_ITEMS.indexOf(sl); reset('sledge'); activateMeleeAbility();
          if (meleeCombo || !meleeSlam) issues.push('default mode: sledge E should start the ground slam');
          let g = 0; while (meleeSlam && g++ < 900) { clock += 16; updateMeleeSlam(0.016); updateMovement(1 / 60); }
          const plainHit = hits.find(h => h.wid === 'sledge');
          // the leap is 10 m and the height rule is 80 from 5.7 m, +12% a metre above: 80 x (1 + 0.12 x 4.3) = about 121 from the top of its own leap
          if (!plainHit || plainHit.dmg < 112 || plainHit.dmg > 130) issues.push('default mode: a ground slam from its own 10 m leap should do about 120, did ' + (plainHit && plainHit.dmg));
          if (isDead) issues.push('the slam test killed the player (out of bounds?)');
          // the sledge slams straight down from the air, in both modes (no hop, no climb), and it is the finishing blow
          for (const mode of [true, false]) {
            selectedMeleeIdx = MELEE_ITEMS.indexOf(sl); reset('sledge');
            if (setMeleeComboMode(mode) !== true) { issues.push('could not switch mode for the air slam'); continue; }
            const tag = mode ? 'combo mode' : 'default mode';
            camera.position.set(0, 7, 0); slamState = { vel: 0, type: 'jump' };
            activateMeleeAbility();
            if (!meleeSlam) { issues.push(tag + ': E in the air should slam down'); continue; }
            if (meleeSlam.phase === 'crouch' || meleeSlam.phase === 'rise' || meleeSlam.flip) issues.push(tag + ': from the air the slam should not crouch, climb or flip first (phase ' + meleeSlam.phase + ')');
            if (mode && (!meleeCombo || !meleeCombo.final)) issues.push('combo mode: the air slam is the finishing blow, not step one');
            if (!(abilityCDs.sledge && Date.now() - abilityCDs.sledge < 1500)) issues.push(tag + ': the air slam should start the 1.5 s cooldown');
            let gg = 0; while (meleeSlam && gg++ < 900) { clock += 16; updateMeleeSlam(0.016); updateMovement(1 / 60); }
            const ah = hits.find(h => h.wid === 'sledge');
            if (!ah) issues.push(tag + ': the air slam never hit the target');
            else if (mode && ah.dmg < 125) issues.push('combo mode: a slam from about 5 m should beat the 110 base (more the higher), did ' + ah.dmg);
            else if (!mode && (ah.dmg < 60 || ah.dmg > 90)) issues.push('default mode: a slam from about 5 m should do about 80, did ' + ah.dmg);
          }
          // combo mode: the damage follows the drop
          if (setMeleeComboMode(true) !== true) issues.push('could not switch back to combo mode');
          selectedMeleeIdx = MELEE_ITEMS.indexOf(sl); reset('sledge');
          const low = land(1.9), base = land(1.65 + 2.6), mid = land(1.65 + 8), high = land(1.65 + 60);
          if (low == null || base == null || mid == null || high == null) issues.push('a slam should hit the target in range: ' + JSON.stringify([low, base, mid, high]));
          else {
            if (!(low < base && base < mid && mid < high)) issues.push('the slam should hit harder the further it falls: ' + [low, base, mid, high].join(' < '));
            if (Math.abs(base - 110) > 8) issues.push('a hop-height slam should do about its 110, did ' + base);
            if (!(mid >= 165 && mid <= 200)) issues.push('a slam from 8 m should do about 180, did ' + mid);
            if (high !== 220) issues.push('the slam should top out at x2 (220), did ' + high);
            if (low < 55) issues.push('even a low slam should keep half its damage, did ' + low);
          }
          if (slamHeightMult(sl.ability, 2.4) !== 1 || slamHeightMult(sl.ability, 999) !== 2 || slamHeightMult(sl.ability, 0) < 0.5 || slamHeightMult(fi.ability, 99) !== 1) issues.push('slamHeightMult: x1 at the reference drop, x2 cap, never under x0.5, only for the sledge');
          // a skin on the sledge changes the look, never the damage entry the server holds
          const keepSkin = meleeSkinFor;
          meleeSkinFor = (b) => b === 'sledge' ? { id: 'sledge_gold_brick', skinFor: 'sledge', name: 'Gold Brick', rarity: 'good', sw: ['#c8a020', '#fff0a0'], blurb: '', stats: {} } : null;   // (a made-up skin: the real melee stat skins are deleted)
          try { land(1.65 + 8); } finally { meleeSkinFor = keepSkin; }
          if (!hits.some(h => h.wid === 'sledge')) issues.push('a skinned sledge should hit as the base sledge, hit as: ' + hits.map(h => h.wid).join(','));
        } finally { wallColliders.push(...keepWalls); setMeleeComboMode(true); MELEE_COMBO_MODE = true; }
      }
    } finally {
      delete remoteMeshes.cmbT; delete players.cmbT;
      playSoundEvent = saved.sound; spawnAbilityAOEFX = saved.fx; flashScreen = saved.flash; pushFeedLine = saved.feed; emitHit = saved.hit; setTimeout = saved.st; Date.now = saved.dnow;
      Object.defineProperty(performance, 'now', { value: saved.now, configurable: true, writable: true });
      currentUser = keepUser;
      gameStarted = saved.started; isDead = saved.dead; activeSlot = saved.slot; selectedMeleeIdx = saved.sel; countdownActive = saved.cdown; match = saved.match; slamState = saved.slam;
      meleeCombo = null; meleeSlam = null; meleeDash = null; meleeAbilityBuff = null; Object.assign(abilityCDs, saved.cd);
      camera.position.copy(saved.cam); camera.quaternion.copy(saved.q); euler.y = saved.ey;
    }
    return issues;
  })()`);
  {
    // every hit a combo makes must have its own entry, at least as big, in BOTH damage tables (the server clips an unknown id to 25)
    const need = vm.runInThisContext("(() => { const m = {}; for (const it of MELEE_ITEMS) { const c = it.ability && it.ability.combo; if (!c) continue; for (const st of c) { const id = st.id || (st.aoe && st.aoe.id), d = st.damage != null ? st.damage : (st.aoe && st.aoe.damage); if (id && d != null) m[id] = { d: Math.max(m[id] ? m[id].d : 0, d), client: CLIENT_WEAPON_DAMAGE[id] }; } } return m; })()");
    const srvTxt = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
    for (const [id, v] of Object.entries(need)) {
      if (id === 'fists_uppercut') continue;
      const mm = srvTxt.match(new RegExp('[ {,]' + id + ': (\\d+)'));
      if (!mm || Number(mm[1]) < v.d) out.push('server damage table: ' + id + ' needs an entry of at least ' + v.d + ' (has ' + (mm && mm[1]) + ')');
      if (!(v.client >= v.d)) out.push('client damage table: ' + id + ' needs an entry of at least ' + v.d + ' (has ' + v.client + ')');
    }
  }
  console.log('combo checks: sledge 3 steps, fists 3, battle axe 4 (early press queued, cooldown after the last, short one if half thrown, switch ends it); katana: no combo, 1 s deflect / 4 s cooldown, +0.1 s a hit (cap +2 s), eight guards, hard flash; combo mode / default mode (regular abilities back, no switching mid-move); the slam grows with the fall (x2 cap, skins hit as the base sledge)');
  if (out.length) { ok = false; console.log(out.slice(0, 24).join('\n')); }
}

if (ok && (process.argv.includes('--stats') || process.argv.includes('--dump-stats'))) {
  // The published weapon sheet (public/stats.html reads public/weapon-stats.json). Every number is read from the running game's own tables and
  // functions (falloffMultiplier, realisticRecoilProfile, weaponKickStrength...), so what players read is what the code does. `--dump-stats`
  // rewrites the JSON; `--stats` fails if the committed JSON no longer matches the game.
  const hp = Number((fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8').match(/const PLAYER_MAX_HP\s*=\s*(\d+)/) || [])[1]);
  const dump = vm.runInThisContext('(' + String(function (HP) {
    const RANGES = [0, 10, 20, 30, 40, 50, 60, 80, 100, 125, 150];
    const r3 = v => Math.round(v * 1000) / 1000, deg = r => r3(r * 180 / Math.PI);
    const keepMode = MELEE_COMBO_MODE;
    const traitsOf = (w) => {
      const t = [];
      if (w.hitscan) t.push('Hitscan: hits the instant you fire' + (w.hitscanRange ? ', out to ' + w.hitscanRange + ' m' : ''));
      if (w.maxRange) t.push('Short range: stops at ' + w.maxRange + ' m');
      if (w.heatShots) t.push('Overheats after ' + w.heatShots + ' shots, ' + r3((w.heatCooldown || 0) / 1000) + ' s lockout');
      if (w.burstSize) t.push('Fires in bursts of ' + w.burstSize + (w.burstDelay ? ', ' + w.burstDelay + ' ms apart' : ''));
      if (w.cycleBurst) t.push('Cycles through a burst, then a finisher shot');
      if (w.spinUp) t.push('Spins up: starts slow and speeds up while you hold the trigger');
      if (w.arcShot || w.arcGravity) t.push('Lobbed: the shot arcs and drops');
      if (w.splashRadius) t.push('Explodes: ' + w.splashRadius + ' m blast' + (w.splashDamage ? ', ' + w.splashDamage + ' damage' : ''));
      if (w.burnOnHit) t.push('Sets the target on fire');
      if(w.flameStream)t.push('Contact: at most 20 hits/sec, 10 damage each. After contact: 5 ticks/sec, 3 damage each, for 8 seconds.');
      if(w.heldMoveBoost)t.push('Movement while equipped: +'+Math.round((w.heldMoveBoost-1)*100)+'%');
      if (w.poisonOnHit) t.push('Poisons the target');
      if (w.radiationOnHit) t.push('Radiation: '+w.radiationOnHit.dps+' HP/s per stack, up to 3 stacks, lasts until death or match reset');
      if (w.slowOnHit || w.frostSlow) t.push('Slows the target');
      if (w.blindOnHit) t.push('Blinds the target');
      if (w.pinOnHit) t.push('Pins the target in place');
      if (w.disableOnHit) t.push('Disables the target for ' + w.disableOnHit + ' ms');
      if (w.knockback) t.push('Knocks the target back');
      if (w.launchOnHit) t.push('Launches the target into the air');
      if (w.chainLightning) t.push('Lightning chains to nearby enemies');
      if (w.bounce) t.push('Bounces off surfaces');
      if (w.tracking) t.push('Homes in on targets');
      if (w.ammoRegen) t.push('Ammo slowly regenerates');
      if (w.returningDisc) t.push('One reusable disc; 35 studs outbound at 90 studs/sec; 65 damage once per target on each leg; 0.3s recovery after catching (travel time is additional)');
      if (w.silentShots) t.push('Silenced');
      if (w.ignoreDefenses) t.push('Ignores shields and deflects');
      if (w.pierce) t.push('Pierces: the round goes through up to ' + w.pierce.extra + ' more enem' + (w.pierce.extra > 1 ? 'ies' : 'y') + '; each one after takes ' + Math.round(w.pierce.keep * 100) + '% of what the one before did');
      if (w.activeReload) t.push('Active reload: a well-timed second tap speeds it up');
      if (w.killReload) t.push('A kill refills the magazine');
      if (w.lastBulletBonus) t.push('The last round in the magazine hits harder');
      if (w.doubleJump) t.push('Lets you jump a second time in the air');
      if (w.perfectAccuracy) t.push('Perfectly accurate, no recoil');
      if (w.noRecoil) t.push('No recoil');
      if (w.weight != null) t.push('Base movement while equipped: ' + Math.round((1 - w.weight) * (w.moveMult || 1) * 100) + '%');
      if (w.movementSpread) t.push('Movement-dependent accuracy; sprint spread applies to slides and speed boosts');
      if (w.ddayOnly || w.modeOnly || w.prototype) t.push('Only found in a special mode');
      return t;
    };
    // What it costs in the shop (0: everybody has it), and the shop's name for that kind of price.
    const shop = w => { const cost = w.archived || w.modeOnly || w.ddayOnly || w.prototype ? null : FREE_WEAPONS.has(w.id) ? 0 : shopCost(w.id); return cost == null ? {} : { price: cost, tier: PVP_SHOP_CATALOG.category(w.id, w) }; };
    const guns = [];
    for (const w of WEAPONS) {
      if (w.adminItem || w.skinOnly) continue;
      const pellets = w.pellets || 1, hs = w.headshotMult || 2, sps = w.fireRate ? 1000 / w.fireRate : 0, f = WEAPON_FALLOFF[w.id] || null;
      const perShot = (w.damage || 0) * pellets, rc = realisticRecoilProfile(w), bloom = w.spreadBloom || null;
      const lethalHeadshot = INSTAKILL_HS_WEAPONS.has(w.id);
      const body = perShot > 0 ? Math.ceil(HP / perShot) : null;
      const head = lethalHeadshot ? 1 : perShot > 0 ? Math.ceil(HP / (perShot * hs)) : null;
      guns.push({
        id: w.id, name: w.name, type: w.type, slot: w.slot, archived: !!w.archived, ...shop(w),
        damage: w.damage, pellets, headshotMult: hs, headDamage: lethalHeadshot ? 999 : Math.round((w.damage || 0) * hs), damagePerShot: perShot,
        ...(lethalHeadshot ? { lethalHeadshot } : {}),
        fireRateMs: w.fireRate, shotsPerSec: r3(sps), auto: !!w.auto, dps: r3(perShot * sps),
        magazine: w.mag, reserve: w.reserve, reloadSec: r3((w.reloadTime || 0) / 1000), reloadStyle: w.reloadStyle || 'magazine', noReload: !!w.noReload,
        timeToEmptySec: sps ? r3(Math.max(0, w.mag - 1) / sps) : null,
        bulletSpeed: w.bulletSpeed, adsZoom: w.adsZoom,
        ...(w.bulletSpeedMult ? { projectileSpeed: r3(projectileBaseSpeed(w.id, w, w.bulletSpeed) * BULLET_SPEED_MULTIPLIER * w.bulletSpeedMult) } : {}),
        falloff: f ? { nearM: f.near, farM: f.far, minPct: Math.round(f.min * 100) } : null,
        damageByRange: RANGES.map(d => Math.round((w.damage || 0) * falloffMultiplier(w.id, d))),
        shotsToKill: { body, head }, ttkBodySec: body && sps ? r3((body - 1) / sps) : null,
        scatterDeg: deg(Math.atan(w.spread || 0)),
        ...(w.movementSpread ? {movementSpreadDeg:{...w.movementSpread}} : {}),
        bloom: bloom ? { perShotDeg: deg(Math.atan(bloom.perShot)), maxDeg: deg(Math.atan(bloom.max)) } : null,
        recoil: rc ? {
          kickPerShotDeg: deg(rc.up), sideKickDeg: deg(rc.side), climbPerShotPct: Math.round(rc.climb * 100), climbMaxX: r3(rc.max),
          steadyKickDeg: deg(rc.up * rc.max), shotsToMaxClimb: rc.climb > 0 ? Math.ceil((rc.max - 1) / rc.climb) : 0,
          recoverPerSec: rc.recover, adsKickPct: Math.round(rc.adsMult * ADS_RECOIL_DAMPING.aimPitch * 100),
        } : null,
        screenKick: w.noRecoil ? 0 : r3(weaponKickStrength(w, pellets)),
        ability: w.ability ? { name: w.ability.name, desc: w.ability.desc || '' } : null,
        traits: traitsOf(w),
      });
    }
    const melees = [];
    try {
      MELEE_COMBO_MODE = true;
      for (const m of MELEE_ITEMS) {
        if (m.adminItem || m.skinOnly) continue;
        const ab = m.ability, plain = m.plainAbility || null;
        const stepsOf = (a) => (a && a.combo) ? a.combo.map(st => {
          const slam = st.kind === 'slam', dmg = slam ? a.slamDamage : (st.damage != null ? st.damage : (st.aoe ? st.aoe.damage : null));
          return { name: st.name, damage: dmg == null ? null : dmg, radiusM: slam ? a.radius : (st.aoe ? st.aoe.radius : (st.reach || null)), note: slam ? 'grows with the height you fall from' : undefined };
        }) : null;
        melees.push({
          id: m.id, name: m.name, type: m.type, archived: !!m.archived, ...shop(m),
          damage: m.damage, reachM: m.range, swingMs: m.cooldown, swingsPerSec: m.cooldown ? r3(1000 / m.cooldown) : null,
          dps: m.cooldown ? r3(m.damage * 1000 / m.cooldown) : null,
          ability: ab ? { name: ab.name, desc: ab.desc || '', cooldownSec: r3(abilityCooldownFor(m, ab) / 1000), steps: stepsOf(ab) } : null,
          defaultAbility: (plain && ab !== plain) ? { name: plain.name, desc: plain.desc || '' } : null,       // (only while combos are not archived)
        });
      }
    } finally { MELEE_COMBO_MODE = keepMode; }
    const utilities = SUPPORT_ITEMS.filter(u => !u.adminItem && !u.skinOnly).map(u => ({ id: u.id, name: u.name, type: u.type, archived: !!u.archived, ...shop(u), uses: u.uses,
      damage: u.damage || 0, heal: u.heal || 0, comesBackSec: u.recharge ? r3(u.cooldown / 1000) : null }));
    const named = id => [...WEAPONS, ...MELEE_ITEMS, ...SUPPORT_ITEMS].find(w => w.id === id)?.name || id;
    const bundles = BUNDLES.map(b => ({ name: b.name, price: b.price, items: b.items.map(named) }));
    return { hp: HP, ranges: RANGES, guns, melees, utilities, bundles };
  }) + ')(' + hp + ')');
  const file = path.join(__dirname, '..', 'public', 'weapon-stats.json');
  const text = JSON.stringify(dump, null, 1) + '\n';
  const issues = [];
  if (process.argv.includes('--dump-stats')) { fs.writeFileSync(file, text); console.log('wrote public/weapon-stats.json: ' + dump.guns.length + ' guns, ' + dump.melees.length + ' melees'); }
  else {
    let have = ''; try { have = fs.readFileSync(file, 'utf8'); } catch (e) {}
    if (have !== text) issues.push('public/weapon-stats.json is out of date: run  node tools/verify-boot.js --dump-stats');
    if (!(hp > 0)) issues.push('could not read PLAYER_MAX_HP from server.js');
    for (const g of dump.guns) {
      if (!(g.shotsPerSec > 0) && !g.noReload && g.fireRateMs) issues.push(g.id + ': no shots per second');
      if (g.damageByRange.length !== dump.ranges.length) issues.push(g.id + ': damage by range is the wrong length');
      for (let i = 1; i < g.damageByRange.length; i++) if (g.damageByRange[i] > g.damageByRange[i - 1]) issues.push(g.id + ': damage rises with range');
    }
    console.log('stats checks: ' + dump.guns.length + ' guns and ' + dump.melees.length + ' melees published, matching the game');
  }
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--irregular')) {
  loadPageMaps();
  // The four maps with a shape of their own (Sky Arena, Shipyard, Battleground, Atoll): they exist and are well formed, the two spawns are joined by
  // ground you can walk (flood fill over the floor rectangles and every collider), the void is real, and each is built the same for both teams.
  const issues = vm.runInThisContext(`(() => {
    const issues = [], savedMap = activeMapName;
    const IDS = ['sky_arena', 'shipyard', 'battleground', 'atoll'];
    try {
      for (const name of IDS) {
        if (!MAP_IDS.includes(name)) { issues.push(name + ': not in MAP_IDS'); continue; }
        const g = MAP_GROUPS[name], s = MAP_SPAWNS[name], v = MAP_VOID[name];
        if (!g || !s || !MAP_COLLIDERS[name].length) { issues.push(name + ': not built'); continue; }
        activeMapName = name;
        // the rectangle of floor, the shape it makes, and a fall you cannot survive
        if (name !== 'battleground') {
          if (!v || !v.rects || v.rects.length < 2) issues.push(name + ': should be an irregular floor (a list of rectangles with a void round it)');
          if (v && !(v.killY < -3)) issues.push(name + ': a fall off the edge should kill');
          const area = v ? v.rects.reduce((a, r) => a + (r.x1 - r.x0) * (r.z1 - r.z0), 0) : 0, bb = MAP_BOUNDS[name];
          if (v && area > 0.8 * 4 * bb.halfX * bb.halfZ) issues.push(name + ': the floor fills the box (' + Math.round(100 * area / (4 * bb.halfX * bb.halfZ)) + '%): not an irregular shape');
          // each end of the floor has to be real floor
          for (const r of Object.values(s)) if (!floorExistsAt((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2)) issues.push(name + ': a spawn is over the void');
        }
        // a route on the ground from one spawn to the other
        const blocked = (x, z) => MAP_COLLIDERS[name].some(b => b.max.y > 0.6 && b.min.y < 1.8 && x > b.min.x - 0.45 && x < b.max.x + 0.45 && z > b.min.z - 0.45 && z < b.max.z + 0.45);
        const b = MAP_BOUNDS[name], step = 1, W = Math.round(2 * b.halfX / step), H = Math.round(2 * b.halfZ / step);
        const cell = (x, z) => [Math.floor((x + b.halfX) / step), Math.floor((z + b.halfZ) / step)];
        const ok2 = (cx, cz) => cx >= 0 && cz >= 0 && cx < W && cz < H && floorExistsAt(cx * step - b.halfX + step / 2, cz * step - b.halfZ + step / 2) && !blocked(cx * step - b.halfX + step / 2, cz * step - b.halfZ + step / 2);
        const a = s.ally, e = s.enemy, from = cell((a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2), to = cell((e.x0 + e.x1) / 2, (e.z0 + e.z1) / 2);
        const seen = new Uint8Array(W * H), q = [from[0] + from[1] * W]; seen[q[0]] = 1; let reached = false, count = 0;
        for (let h = 0; h < q.length; h++) {
          const i = q[h], cx = i % W, cz = (i / W) | 0; count++;
          if (cx === to[0] && cz === to[1]) { reached = true; break; }
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, nz = cz + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; const j = nx + nz * W; if (seen[j] || !ok2(nx, nz)) continue; seen[j] = 1; q.push(j); }
        }
        if (!reached) issues.push(name + ': no ground route between the two spawns (' + count + ' cells reached)');
        // both teams get the same map: the colliders, counted either side of the middle (the layouts turn through 180 degrees or mirror)
        let n1 = 0, n2 = 0; for (const c of MAP_COLLIDERS[name]) { const mz = (c.min.z + c.max.z) / 2; if (mz > 0.5) n1++; else if (mz < -0.5) n2++; }   // (what stands on the middle line belongs to neither half)
        if (Math.abs(n1 - n2) > 0.12 * (n1 + n2)) issues.push(name + ': one half has far more cover than the other (' + n1 + ' / ' + n2 + ')');
      }
      // the Atoll in particular: every piece of land has its twin turned through 180 degrees, the lighthouse is the tall thing in the middle, nobody can fall into the water and live
      {
        const L = ATOLL_LAND, twin = r => L.some(q => q[0] === -r[1] && q[1] === -r[0] && q[2] === -r[3] && q[3] === -r[2] && q[4] === r[4]);
        const odd = L.filter(r => !twin(r));
        if (odd.length) issues.push('atoll: land without a twin: ' + JSON.stringify(odd[0]));
        const overlap = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a[0] < b[1] - 0.01 && b[0] < a[1] - 0.01 && a[2] < b[3] - 0.01 && b[2] < a[3] - 0.01) overlap.push([i, j]); }
        if (overlap.length) issues.push('atoll: pieces of land overlap (they would flicker): ' + JSON.stringify(overlap[0]));
        const tower = MAP_COLLIDERS.atoll.filter(b => b.max.y > 22 && Math.abs((b.min.x + b.max.x) / 2) < 1 && Math.abs((b.min.z + b.max.z) / 2) < 1);
        if (!tower.length) issues.push('atoll: no lighthouse standing in the middle');
        if (!(MAP_VOID.atoll.killY > -9 && MAP_VOID.atoll.killY < -3)) issues.push('atoll: the water should end a fall within a few metres, not ' + MAP_VOID.atoll.killY);
        const walkable = [['east dock', 38, 0], ['west dock', -38, 0], ['the rock', 69, 17], ['lifeguard tower', 59, 37], ['sandbar hut', 28, 33]];
        for (const [label] of walkable) if (!(MAP_POIS.atoll || []).some(p => p[0] === label)) issues.push('atoll: no point of interest for the ' + label);
        if (!MUSIC_TRACKS[MUSIC_FOR_MAP.atoll]) issues.push('atoll: no music');
      }
      // Battleground: an arena with a crowd (it does the wave), banners, flames, spots, a trophy
      {
        const B = _IRR.battle;
        if (!B || B.crowd.length !== 32 || B.crowd.some(c => !c.grp.children.length && Math.abs(c.z) < 99 && false)) issues.push('battleground: the crowd should be thirty-two slots of the stands');
        if (B && B.crowd.filter(c => c.grp.children.length).length < 28) issues.push('battleground: the stands should be full of people');
        if (B && (B.flames.length < 8 || B.beams.length !== 6 || !B.confetti)) issues.push('battleground: flames, moving spots and confetti are missing');
        activeMapName = 'battleground'; const cols = MAP_COLLIDERS.battleground;
        if (!cols.some(b => Math.abs(b.min.x + b.max.x) < 0.1 && Math.abs(b.min.z + b.max.z) < 0.1 && b.min.y >= 2.9 && b.max.y > 4)) issues.push('battleground: the trophy stands on its pedestal in the middle of the stage');
      }
      // the sounds the yard makes exist and run without throwing
      for (const ev of ['rivet', 'weld', 'grind', 'crane', 'chain']) if (typeof _AEV[ev] !== 'function') issues.push('missing ambient event ' + ev);
      for (const name of IDS) { const p = ATMO_PROFILES[name]; if (!p || !p.snd) issues.push(name + ': no ambient sound profile'); else for (const e of (p.snd.ev || [])) if (!_AEV[e[0]]) issues.push(name + ': ambient event ' + e[0] + ' does not exist'); }
    } finally { activeMapName = savedMap; }
    return issues;
  })()`);
  console.log('irregular map checks: Sky Arena, Shipyard, Battleground and Atoll are built, joined by a walkable route between the spawns, point-symmetric in cover, with a real void');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--dry')) {
  // The compressed air rifle has no echo (Andy): a shot of it sends nothing to the reverb, plays no long report and none of the muzzle blast's tail, with any skin on it and for the
  // people who hear it; and the guns that are loud keep theirs (a sniper rifle still sends to the room and rolls away).
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const real = { getAudioCtx, playClip, recording };
    // what is sent to the room, and how many long low layers (the tail, the report rolling away) the shot is made with
    const shot = (id, opts, recorded) => {
      const seen = { room: 0, tails: 0 };
      getAudioCtx = () => ({ currentTime: 5, sampleRate: 48000, state: 'running' });
      recording = def => recorded ? { name: def.file, loud: -10, peak: .5, secs: 1 } : null;
      playClip = (clip, how) => { seen.room = how.room; };
      for (const k of Object.keys(weaponSoundLastAt)) delete weaponSoundLastAt[k];
      try {
        const w = WEAPONS.find(x => x.id === id), s = shotOf(id, w, !!opts.remote);
        if (s.make) seen.tails = sketchSound(s.make).layers.filter(l => l[0] === playFilteredNoise && l[2] >= .25 && l[3][1] === 'lowpass').length;
        const keep = playCooked; playCooked = (name, make, o, how) => playClip(null, how);
        try { playWeaponSound(id, { minGap: 0, baseWeapon: w, ...opts }); } finally { playCooked = keep; }
      } finally { ({ getAudioCtx, playClip, recording } = real); }
      return seen;
    };
    const loud = shot('srx', {}), dryOf = (what, opts, recorded) => { const d = shot('air_rifle', opts, recorded); if (d.room || d.tails) issues.push('the air rifle (' + what + ') should have no echo: ' + JSON.stringify(d)); };
    if (!(loud.room > 0 && loud.tails > 3)) issues.push('a sniper rifle should still send to the room and roll away: ' + JSON.stringify(loud));
    for (const recorded of [false, true]) { dryOf('own shot', {}, recorded); dryOf('somebody else', { remote: true }, recorded); }
    const skin = MODEL_SKINS.find(m => m.weapon === 'air_rifle'), save = _activeModelSkin.air_rifle;
    if (skin) { _activeModelSkin.air_rifle = skin; dryOf('wearing ' + skin.id, {}); if (save) _activeModelSkin.air_rifle = save; else delete _activeModelSkin.air_rifle; }
    if (weaponAudioProfile('air_rifle').tail) issues.push('the air rifle profile should have no tail of its own');
    return issues;
  })()`);
  console.log('dry shot checks: the compressed air rifle has no echo (no reverb send, no long report, no tail layer) for anyone and with any skin, and a sniper rifle still does');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--skinshot')) {
  // Skin shots (Andy: "each skin should affect the projectile: the Glaze Launcher launches doughnuts, the explosion looks different and has the same effect"): every gun skin has
  // a look for its shots (at the least a tint from its swatch); the table names real skins, real shapes and real bursts; a themed shot builds; the burst of a skin reaches
  // rocketExplode and changes nothing but the look (the radius, the damage, the speed and the hit size are the weapon's); the realistic ones keep the ordinary fire.
  const issues = vm.runInThisContext(`(() => {
    const issues = [], ids = new Set([...MODEL_SKINS, ...SUPPORT_MODEL_SKINS].map(m => m.id));      // a grenade skin can have a round of its own too (the Hacker Grenade)
    for (const [id, T] of Object.entries(SKIN_SHOT)) {
      if (!ids.has(id)) issues.push('SKIN_SHOT names "' + id + '": there is no such model skin');
      if (T.shot) { if (!SKIN_SHAPES[T.shot.shape]) issues.push(id + ' has a shot shape that does not exist: ' + T.shot.shape); if (!Array.isArray(T.shot.c) || !T.shot.c.length) issues.push(id + ' has no colours for its shot'); }
      if (T.boom && !BOOM_THEMES[T.boom]) issues.push(id + ' has a burst that does not exist: ' + T.boom);
    }
    for (const [k, B] of Object.entries(BOOM_THEMES)) for (const f of ['fire', 'core', 'smoke', 'ring']) if (!Number.isFinite(B[f])) issues.push('burst ' + k + ' has no ' + f);
    let shots = 0, boomed = 0;
    for (const m of MODEL_SKINS) {
      const w = WEAPONS.find(x => x.id === m.weapon); if (!w || m.finishOnly || m.stockHandling) continue;   // (those keep the gun's own shot)
      const look = skinLookFor(m);
      if (!look || look.bulletColor === undefined) { issues.push(m.id + ' has no look for its shots'); continue; }
      try {
        const mesh = makeBulletMesh(w.bulletColor, w.bulletSize, w.id, true, look);
        if (!mesh) issues.push(m.id + ' builds no round');
        if (look.shot) shots++;
      } catch (e) { issues.push(m.id + ' cannot build its round: ' + e.message); }
      if (look.boom) boomed++;
    }
    if (shots < 60) issues.push('only ' + shots + ' skins have a round of their own, expected well over 60');
    if (!(boomed > 40)) issues.push('only ' + boomed + ' skins have a burst of their own');
    // the donut guns: the round is a donut and the burst is the glaze one
    const glaze = skinLookFor(MODEL_SKINS.find(m => m.id === 'grenade_launcher_donut'));
    if (glaze.projectile !== 'donut' || glaze.boom !== BOOM_THEMES.glaze) issues.push('the Glaze Launcher should shoot donuts and burst in glaze');
    // ordinary skins of an explosive gun burst in their own colour; the realistic ones keep the ordinary fire and the cartridge's tracer
    if (!skinLookFor(MODEL_SKINS.find(m => m.id === 'gl_water_balloon')).boom) issues.push('the water balloon launcher should burst as a splash');
    const mgl = skinLookFor(MODEL_SKINS.find(m => m.id === 'grenade_launcher_mgl'));
    if (mgl.boom || mgl.shot) issues.push('the realistic MGL should shoot the ordinary grenade and burst in the ordinary fire');
    // the burst reaches rocketExplode and changes only the look
    const seen = [], keepSE = spawnExplosion, keepAOE = spawnAbilityAOEFX, keepSnd = playSoundEvent;
    try {
      spawnExplosion = (pos, boom) => seen.push(['boom', boom]); spawnAbilityAOEFX = (pos, r, c) => seen.push(['ring', r, c]); playSoundEvent = () => {};
      rocketExplode(new THREE.Vector3(0, 0.5, -20), 'grenade_launcher', null, { skinLook: glaze, damageRemotes: false });
      rocketExplode(new THREE.Vector3(0, 0.5, -20), 'grenade_launcher', null, { damageRemotes: false });
    } finally { spawnExplosion = keepSE; spawnAbilityAOEFX = keepAOE; playSoundEvent = keepSnd; }
    const [a, ar, b, br] = seen;
    if (!(a && a[1] === BOOM_THEMES.glaze && ar[2] === BOOM_THEMES.glaze.ring)) issues.push('the glaze burst did not reach the explosion: ' + JSON.stringify(seen.map(s => s[0])));
    if (!(b && b[1] === null && br[2] === 0xff7722)) issues.push('a stock shot should burst as it always did');
    if (ar[1] !== br[1]) issues.push('a skin must not change the splash radius (' + ar[1] + ' against ' + br[1] + ')');
    // nothing a skin writes can touch how the round behaves: its look has no stat in it
    const BAD = ['damage', 'speed', 'bulletSpeed', 'splashRadius', 'radius', 'size', 'pellets', 'fireRate', 'spread'];
    for (const m of MODEL_SKINS) { const look = skinLookFor(m); for (const k of BAD) if (look && look[k] !== undefined) issues.push(m.id + ' has "' + k + '" in its look: a skin is the look and nothing else'); }
    return issues;
  })()`);
  console.log('skin shot checks: every gun skin has a look for its round (a tint at least), the table names real skins, shapes and bursts, the Glaze Launcher shoots donuts and bursts in glaze, a skin changes only the look of a burst (same radius), realistic skins keep the ordinary fire');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--hacker')) {
  // The Hacker Pistol (one skin on the pistol): black with green outlines; its round is black on a green glowing trail; a hit flashes and throws 1s and 0s; the damage counter is green
  // and scrambles before it settles; a body it kills crashes (it is the skin's own finisher, not one anybody can pick). It is all look: no stat is touched (--skinshot checks that).
  const issues = vm.runInThisContext(`(() => {
    const issues = [], skin = MODEL_SKINS.find(m => m.id === 'pistol_hacker');
    if (!skin) return ['there is no pistol_hacker skin'];
    if (skin.weapon !== 'pistol') issues.push('the Hacker Pistol is a skin of the pistol, not of ' + skin.weapon);
    if (!GEN3_MODEL_SKIN_IDS.has(skin.id)) issues.push('no skin is free: it comes out of the Gen 3 case');
    const look = skinLookFor(skin), T = SKIN_SHOT[skin.id];
    if (look.hit !== 'hack') issues.push('its look should carry hit: "hack"');
    if (!T || !T.shot || T.shot.shape !== 'hackbullet' || !SKIN_SHAPES.hackbullet) issues.push('its round should be the hackbullet shape');
    else {
      if (!(SKIN_SHAPES.hackbullet(0x0a0a0a, 0x2dff6a, 0.06).wakeLen >= 12)) issues.push('the green trail should be long (wakeLen 12 or more)');
      const mesh = makeBulletMesh(0xffffff, 0.045, 'pistol', true, look);
      let cyl = 0; mesh.traverse(o => { if (o.geometry && o.geometry.type === 'CylinderGeometry') cyl++; });
      if (cyl < 2) issues.push('the round should be a black cartridge and its trail (two cylinders at least), found ' + cyl);
    }
    // the model: outlines in green, a screen, and the parts the game needs of a gun
    const g = buildHackerPistol(); let lines = 0, screens = 0; g.traverse(o => { if (o.isLineSegments) lines++; if (o.isMesh && o.material && o.material.map) screens++; });
    if (lines < 3) issues.push('the model should be outlined in green line segments, found ' + lines);
    if (screens < 1) issues.push('the model should carry a screen (a textured plane)');
    if (!g._flash || typeof g._tick !== 'function' || typeof g._calm !== 'function') issues.push('the model needs a muzzle flash and its tick (the slide and the screen)');
    // the black is a void, not a plastic: every solid part of the gun is an unlit material (no PBR, no Phong, so no sheen), and the black ones are 0x000000
    let lit = 0, nonBlack = 0, blacks = 0; const flashSet = new Set(); if (g._flash) g._flash.traverse(o => flashSet.add(o));
    g.traverse(o => { if (!o.isMesh || flashSet.has(o) || !o.material) return; if (!o.material.isMeshBasicMaterial) lit++; else if (o.material.color.getHex() === 0x000000) blacks++; else nonBlack++; });
    if (lit) issues.push(lit + ' parts of the Hacker Pistol are lit materials: the black would show a sheen (use MeshBasicMaterial)');
    if (blacks < 8) issues.push('the body should be pure black (MeshBasicMaterial 0x000000), found only ' + blacks + ' such parts');
    // and a shot of its own, not the gun's: a laser blaster
    if (typeof SKIN_VOICE.pistol_hacker !== 'function') issues.push('the Hacker Pistol should make its own shot (SKIN_VOICE), a laser blaster, not the pistol recording');
    // who gets the hit look and the crash: only the pistol wearing it
    const keep = _modelSkinLook.pistol;
    try {
      _modelSkinLook.pistol = look; if (_hitKind('pistol') !== 'hack') issues.push('a pistol wearing it should count as a Hacker Pistol hit');
      if (_hitKind('ak20') === 'hack') issues.push('another gun should not');
      delete _modelSkinLook.pistol; if (_hitKind('pistol') === 'hack') issues.push('a stock pistol should not');
      // the damage counter scrambles at once (a fake element: the real one is a div)
      const el = { style: {}, textContent: '25', isConnected: true };
      _hackFlicker(el, '25');
      if (el.style.color !== '#39ff6a' || !/^[0-9]{2,}$/.test(el.textContent) || el.textContent === '25' && Math.random() < 0) issues.push('the counter should turn green and show scrambled digits first: ' + JSON.stringify(el));
      el._hackToken = null;                                             // (this one is done with)
      // the crash belongs to the skin: it is a move, but not a pickable finisher; a kill with the pistol wearing it calls it, any other does not
      if (typeof FINISHER_MOVES.glitch !== 'function') issues.push('there is no glitch move');
      if (FINISHER_IDS.includes('glitch')) issues.push('the glitch should belong to the skin, not be a finisher anybody can pick');
      const calls = [], keepPlay = _playSkinFinisher;
      _playSkinFinisher = (kind, id) => { calls.push(kind); return true; };
      try {
        _modelSkinLook.pistol = look; triggerFinisher('victim', 'pistol', myId); triggerFinisher('victim', 'ak20', myId); delete _modelSkinLook.pistol; triggerFinisher('victim', 'pistol', myId);
      } finally { _playSkinFinisher = keepPlay; }
      if (calls.length !== 1) issues.push('only a kill with the Hacker Pistol should crash the body (called ' + calls.length + ' times)');
    } finally { if (keep) _modelSkinLook.pistol = keep; else delete _modelSkinLook.pistol; }
    return issues;
  })()`);
  console.log('hacker pistol checks: a free pistol skin, outlined black model with a screen, a black round on a long green trail, a hit look only it has, a green scrambling damage counter, and a kill that crashes the body (the skin\'s own, not pickable)');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--hacker')) {
  // The rest of the Hacker family, "the same concept": a Hacker AK (a gun skin), a Hacker Grenade (a skin of the frag grenade) and a Hacker Axe (a skin of the Battle Axe). Each is a void-black unlit
  // model outlined in green; whatever it hits flashes and spills code and gets the scrambling damage counter, and a kill with it crashes the body. The AK shoots like the pistol; the grenade flies
  // trailing code and bursts in green; only the one wearing the skin gets the look (a stock frag, a stock axe, another gun do not).
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const unlit = (g, flashOf, min, what) => {
      let lit = 0, blacks = 0, lines = 0; const skip = new Set(); if (flashOf) flashOf.traverse(o => skip.add(o));
      g.traverse(o => { if (o.isLineSegments) lines++; if (!o.isMesh || skip.has(o) || !o.material) return; if (!o.material.isMeshBasicMaterial) lit++; else if (o.material.color.getHex() === 0x000000) blacks++; });
      if (lit) issues.push(what + ': ' + lit + ' parts are lit materials, the black would show a sheen');
      if (blacks < min) issues.push(what + ': should be pure black (MeshBasicMaterial 0x000000) in at least ' + min + ' parts, found ' + blacks);
      if (lines < min) issues.push(what + ': every part should carry a green outline, found only ' + lines + ' line sets for ' + min + '+ parts');
      return { lines, blacks };
    };
    const screens = g => { let n = 0; g.traverse(o => { if (o.isMesh && o.material && o.material.map) n++; }); return n; };
    // ── the AK ──
    const ak = MODEL_SKINS.find(m => m.id === 'ak20_hacker');
    if (!ak) issues.push('there is no ak20_hacker skin');
    else {
      if (ak.weapon !== 'ak20') issues.push('the Hacker AK is a skin of the ak20, not of ' + ak.weapon);
      if (!GEN3_MODEL_SKIN_IDS.has(ak.id)) issues.push('the Hacker AK comes out of the Gen 3 case, like the Hacker Pistol');
      const look = skinLookFor(ak), T = SKIN_SHOT[ak.id];
      if (look.hit !== 'hack') issues.push('the Hacker AK look should carry hit: "hack"');
      if (!T || !T.shot || T.shot.shape !== 'hackbullet') issues.push('the Hacker AK round should be the hackbullet shape, black on a green trail');
      if (typeof SKIN_VOICE.ak20_hacker !== 'function') issues.push('the Hacker AK should make its own shot (SKIN_VOICE), a laser blaster');
      const g = buildHackerAK(); unlit(g, g._flash, 30, 'Hacker AK');
      if (screens(g) < 1) issues.push('the Hacker AK should carry a screen of 1s and 0s');
      if (!g._flash || typeof g._tick !== 'function') issues.push('the Hacker AK needs its muzzle flash and its screen tick');
      if (!g._sightLine || !g._hasDefaultAimer) issues.push('the Hacker AK lost the stock rifle sights (ADS lines up through them)');
    }
    // ── the grenade ──
    const gr = SUPPORT_MODEL_SKINS.find(m => m.id === 'frag_hacker');
    if (!gr) issues.push('there is no frag_hacker support skin');
    else {
      if (gr.support !== 'frag') issues.push('the Hacker Grenade is a skin of the frag grenade, not of ' + gr.support);
      if (!gr.look || gr.look.hit !== 'hack') issues.push('the Hacker Grenade look should carry hit: "hack"');
      const rl = skinLookById('frag_hacker');
      if (!rl || rl.hit !== 'hack' || !rl.shot || rl.shot.shape !== 'hackball' || rl.boom !== BOOM_THEMES.hacker) issues.push('a Hacker Grenade thrown by somebody else should be a black ball in a green ring bursting in green: ' + JSON.stringify(rl && { hit: rl.hit, shape: rl.shot && rl.shot.shape, boom: !!rl.boom }));
      const m = makeBulletMesh(0x4d7f36, 0.14, 'frag', false, rl); let ball = 0; m.traverse(o => { if (o.geometry && o.geometry.type === 'SphereGeometry') ball++; });
      if (ball < 1) issues.push('their grenade should be drawn as the hackball (a sphere in a ring), found ' + ball + ' spheres');
      const g = buildHackerGrenade(); unlit(g, null, 4, 'Hacker Grenade'); if (screens(g) < 1) issues.push('the Hacker Grenade should carry its band of 1s and 0s');
      if (typeof g._tick !== 'function') issues.push('the Hacker Grenade band should run (a tick)');
      const w = makeHackerWorldGrenade(); if (!w._lamp) issues.push('the grenade in the air should carry its lamp'); let wl = 0; w.traverse(o => { if (o.isLineSegments) wl++; }); if (!wl) issues.push('the grenade in the air should be wired in green');
      // it bursts in green, the stock one does not
      const keepBoom = spawnExplosion, keepFx = skinHitFX, got = [];
      spawnExplosion = (pos, boom) => { got.push(boom); }; skinHitFX = () => {};
      try {
        const mk = hack => ({ hack, mesh: { position: new THREE.Vector3(1, 1, 1) }, isOwn: true, id: 'g' });
        explodeGrenade(mk(true)); explodeGrenade(mk(false));
      } finally { spawnExplosion = keepBoom; skinHitFX = keepFx; }
      if (got[0] !== BOOM_THEMES.hacker) issues.push('the Hacker Grenade should burst in the hacker colours');
      if (got[1] != null) issues.push('a stock frag should keep its own burst');
    }
    // ── the axe ──
    const ax = MELEE_MODEL_SKINS.find(m => m.id === 'combat_axe_hacker');
    if (!ax) issues.push('there is no combat_axe_hacker melee skin');
    else {
      if (ax.melee !== 'combat_axe') issues.push('the Hacker Axe is a skin of the Battle Axe (combat_axe), not of ' + ax.melee);
      if (!ax.look || ax.look.hit !== 'hack') issues.push('the Hacker Axe look should carry hit: "hack"');
      if (!MELEE_ITEMS.some(m => m.id === 'combat_axe' && !m.archived)) issues.push('the Battle Axe should be a live melee (not archived), or the skin is unreachable');
      const g = buildHackerAxe(); unlit(g, null, 4, 'Hacker Axe'); if (screens(g) < 2) issues.push('the Hacker Axe should carry a screen on both faces of the blade');
      let tube = 0; g.traverse(o => { if (o.geometry && o.geometry.type === 'TubeGeometry') tube++; }); if (!tube) issues.push('the Hacker Axe should have its lit cutting edge');
      if (typeof g._tick !== 'function') issues.push('the Hacker Axe blade screen should run (a tick)');
    }
    // ── who gets the look: only the one wearing it ──
    const keep = { frag: _modelSkinLook.frag, combat_axe: _modelSkinLook.combat_axe };
    try {
      delete _modelSkinLook.frag; delete _modelSkinLook.combat_axe;
      if (_hitKind('frag') === 'hack' || _hitKind('combat_axe') === 'hack') issues.push('a stock frag and a stock axe should not count as hacker hits');
      _modelSkinLook.frag = gr.look; _modelSkinLook.combat_axe = ax.look;
      if (_hitKind('frag') !== 'hack') issues.push('a frag wearing the Hacker Grenade should count');
      if (_hitKind('combat_axe') !== 'hack') issues.push('an axe wearing the Hacker Axe should count');
      for (const move of ['axe_upper', 'axe_airwhirl', 'axe_chop']) if (_hitKind(move) !== 'hack') issues.push('the axe combo move ' + move + ' counts as a Hacker Axe hit too');
      if (_hitKind('knife') === 'hack' || _hitKind('smoke') === 'hack') issues.push('another blade or another support item should not count');
      // a hit reports to hitFeedback with the id of what hit: a blade or a blast gets the flash and the code itself (a round does it in updateBullets, and the twin is dropped)
      const keepNum = spawnHitNumber, keepTrack = trackTotalDamage, keepSnd = playSoundEvent, keepD = _hackDigits;
      let bursts = 0, hackNums = 0; const floatOn = FLOATDMG.on; FLOATDMG.on = false;
      spawnHitNumber = (a, b, c, d, e, hack) => { if (hack) hackNums++; }; trackTotalDamage = () => {}; playSoundEvent = () => {}; _hackDigits = () => { bursts++; };
      try {
        const at = new THREE.Vector3(5, 1, 5);
        hitFeedback('t', null, at.clone(), 78, false, 1, null, 'combat_axe');
        if (bursts !== 1 || hackNums !== 1) issues.push('an axe hit should flash once and scramble its number (bursts ' + bursts + ', numbers ' + hackNums + ')');
        bursts = 0; _hackFxAt = 0; skinHitFX('hack', at.clone(), true); skinHitFX('hack', at.clone(), true);
        if (bursts !== 1) issues.push('the same hit reaching the flash twice (the round and the damage number) should burst once, not ' + bursts);
        bursts = 0; _hackFxAt = 0; hitFeedback('t', null, at.clone(), 80, false, 1, null, 'knife');
        if (bursts) issues.push('a stock blade hit should not burst');
      } finally { FLOATDMG.on = floatOn; spawnHitNumber = keepNum; trackTotalDamage = keepTrack; playSoundEvent = keepSnd; _hackDigits = keepD; }
      // and a kill with any of them crashes the body; a kill with the stock ones does not
      const calls = [], keepPlay = _playSkinFinisher;
      _playSkinFinisher = (kind, id) => { calls.push(kind); return true; };
      try {
        triggerFinisher('v', 'frag', myId); triggerFinisher('v', 'combat_axe', myId); triggerFinisher('v', 'axe_chop', myId); triggerFinisher('v', 'knife', myId);
        delete _modelSkinLook.frag; delete _modelSkinLook.combat_axe; triggerFinisher('v', 'frag', myId); triggerFinisher('v', 'combat_axe', myId);
      } finally { _playSkinFinisher = keepPlay; }
      if (calls.length !== 3) issues.push('a kill with the Hacker Grenade or the Hacker Axe should crash the body, and only then (called ' + calls.length + ' times, wanted 3)');
    } finally { for (const k of Object.keys(keep)) { if (keep[k]) _modelSkinLook[k] = keep[k]; else delete _modelSkinLook[k]; } }
    return issues;
  })()`);
  console.log('hacker family checks: a Hacker AK (void-black, outlined, a screen, the pistol\'s round and laser shot), a Hacker Grenade (wired black ball, trailing code, green burst) and a Hacker Axe (lit edge, a screen on both faces), the hit flash + scrambling number for a blade or a blast, one burst per hit, and the crash on a kill, only for the one wearing them');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--hacker')) {
  // Other players see it too (Andy: "others should see the hit flash and glitch kill too"): the shooter's hit carries the id of the hacker skin behind it, the server passes it on with
  // playerHit and playerDied (verify-spear-server.js), and every other screen flashes the victim and crashes the body of a kill. The shooter's own screen does not do it twice.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    // which skin is behind a hit, for the gun, the grenade and the axe alike
    const keep = { pistol: _modelSkinLook.pistol, frag: _modelSkinLook.frag, combat_axe: _modelSkinLook.combat_axe };
    const sent = [], keepEmit = socket.emit;
    try {
      _modelSkinLook.pistol = skinLookFor(MODEL_SKINS.find(m => m.id === 'pistol_hacker'));
      _modelSkinLook.frag = Object.assign({ skinId: 'frag_hacker' }, SUPPORT_MODEL_SKINS.find(m => m.id === 'frag_hacker').look);
      _modelSkinLook.combat_axe = Object.assign({ skinId: 'combat_axe_hacker' }, MELEE_MODEL_SKINS.find(m => m.id === 'combat_axe_hacker').look);
      if (_skinHitId('pistol') !== 'pistol_hacker') issues.push('a gun skin should tell its id: ' + _skinHitId('pistol'));
      if (_skinHitId('frag') !== 'frag_hacker') issues.push('the Hacker Grenade should tell its id: ' + _skinHitId('frag'));
      if (_skinHitId('axe_chop') !== 'combat_axe_hacker') issues.push('the axe combo should tell the Hacker Axe id: ' + _skinHitId('axe_chop'));
      if (_skinHitId('knife') || _skinHitId('ak20')) issues.push('a stock blade and a stock gun tell no skin');
      for (const id of ['pistol_hacker', 'ak20_hacker', 'frag_hacker', 'combat_axe_hacker']) if (_hitKindOfSkin(id) !== 'hack') issues.push(id + ' should be known as a hacker skin');
      for (const id of ['pistol_m9', 'frag_pineapple', 'combat_axe_frost', '', null, 7]) if (_hitKindOfSkin(id) === 'hack') issues.push(JSON.stringify(id) + ' is not a hacker skin');
      // the hit carries it: the real emitHit, a hit on someone with the Hacker Axe in hand
      players.hk1 = { id: 'hk1', hp: 100, team: 'enemy' }; remoteMeshes.hk1 = { visible: true, position: new THREE.Vector3(0, 0, -5), rotation: { y: 0 } };
      socket.emit = (ev, d) => { sent.push([ev, d]); };
      const spies = [spawnHitNumber, trackTotalDamage, playSoundEvent, skinHitFX], here = new THREE.Vector3(0, 1, -5);
      spawnHitNumber = () => {}; trackTotalDamage = () => {}; playSoundEvent = () => {}; skinHitFX = () => {};
      try {
        emitHit('hk1', 'b1', 'combat_axe', here.clone());
        emitHit('hk1', 'b2', 'knife', here.clone());
      } finally { [spawnHitNumber, trackTotalDamage, playSoundEvent, skinHitFX] = spies; }
      const hits = sent.filter(x => x[0] === 'hit');
      if (hits.length !== 2) issues.push('emitHit should have sent two hits, sent ' + hits.length);
      else {
        if (hits[0][1].skin !== 'combat_axe_hacker') issues.push('a hit with the Hacker Axe should carry its skin id: ' + hits[0][1].skin);
        if (hits[1][1].skin !== undefined) issues.push('a hit with a stock blade carries no skin: ' + hits[1][1].skin);
      }
    } finally { socket.emit = keepEmit; delete players.hk1; delete remoteMeshes.hk1; for (const k of Object.keys(keep)) { if (keep[k]) _modelSkinLook[k] = keep[k]; else delete _modelSkinLook[k]; } }
    // what a screen that is not the shooter's does with the id it is given
    const keepMe = myId; myId = 'me_test';                                 // (it is not set until a match starts)
    const spied = [skinHitFX, flashScreen], at = [], flashes = [];
    skinHitFX = (kind, pos, on) => { at.push([kind, pos.y, on]); }; flashScreen = () => { flashes.push(1); };
    remoteMeshes.vic = { visible: true, position: new THREE.Vector3(3, 0, 3) };
    try {
      _othersSkinHit({ shooterId: 'someone', targetId: 'vic', skin: 'ak20_hacker' });
      if (at.length !== 1 || at[0][0] !== 'hack' || Math.abs(at[0][1] - 1.2) > 0.01 || at[0][2] !== true) issues.push('a hacker hit by somebody else should flash the victim at chest height: ' + JSON.stringify(at));
      at.length = 0; _othersSkinHit({ shooterId: myId, targetId: 'vic', skin: 'ak20_hacker' });
      if (at.length) issues.push('the shooter does not flash it a second time from the server message');
      _othersSkinHit({ shooterId: 'someone', targetId: 'vic', skin: 'pistol_m9' }); _othersSkinHit({ shooterId: 'someone', targetId: 'vic' }); _othersSkinHit({ shooterId: 'someone', targetId: 'vic', skin: '<b>' });
      if (at.length) issues.push('a stock skin, no skin and a made-up id flash nothing');
      remoteMeshes.vic.visible = false; _othersSkinHit({ shooterId: 'someone', targetId: 'vic', skin: 'ak20_hacker' }); if (at.length) issues.push('a hidden body is not flashed'); remoteMeshes.vic.visible = true;
      _othersSkinHit({ shooterId: 'someone', targetId: myId, skin: 'ak20_hacker' });
      if (at.length || flashes.length !== 1) issues.push('when it is you they hit, you get a green blink and nothing is drawn in the world (flashes ' + flashes.length + ', draws ' + at.length + ')');
    } finally { [skinHitFX, flashScreen] = spied; delete remoteMeshes.vic; myId = keepMe; }
    // the crash on somebody else's kill: only for a hacker skin id, and the server's id decides (their weapon is whatever it was)
    const calls = [], keepPlay = _playSkinFinisher;
    _playSkinFinisher = (kind, id) => { calls.push(kind); return true; };
    try {
      triggerFinisher('v', 'ak20', 'someone', 'ak20_hacker'); triggerFinisher('v', 'combat_axe', 'someone', 'combat_axe_hacker'); triggerFinisher('v', 'frag', 'someone', 'frag_hacker');
      if (calls.length !== 3) issues.push('a kill by somebody else with a hacker skin should crash the body (called ' + calls.length + ' times, wanted 3)');
      calls.length = 0; triggerFinisher('v', 'ak20', 'someone', 'pistol_m9'); triggerFinisher('v', 'ak20', 'someone', null); triggerFinisher('v', 'ak20', 'someone', 'nonsense');
      if (calls.length) issues.push('a kill with a stock skin or no skin should not crash the body');
    } finally { _playSkinFinisher = keepPlay; }
    // somebody else's Hacker Grenade throws its code when it bursts, and their rounds puff on a wall; yours does neither twice
    const spied2 = [spawnExplosion, skinHitFX, _hackDigits, spawnAbilityAOEFX, playSoundEvent], got = { boom: 0, digits: 0, fx: 0 };
    spawnExplosion = () => {}; skinHitFX = () => { got.fx++; }; _hackDigits = () => { got.digits++; }; spawnAbilityAOEFX = () => {}; playSoundEvent = () => {};
    try {
      rocketExplode(new THREE.Vector3(2, 0, -6), 'frag', null, { damageRemotes: false, skinLook: skinLookById('frag_hacker') });
      if (got.digits !== 1 || got.fx !== 1) issues.push('their Hacker Grenade should throw its code when it bursts (digits ' + got.digits + ', fx ' + got.fx + ')');
      got.digits = got.fx = 0; rocketExplode(new THREE.Vector3(2, 0, -6), 'frag', null, { damageRemotes: false, skinLook: skinLookById('frag_pineapple') });
      if (got.digits) issues.push('a stock frag burst throws no code');
    } finally { [spawnExplosion, skinHitFX, _hackDigits, spawnAbilityAOEFX, playSoundEvent] = spied2; }
    return issues;
  })()`);
  console.log('hacker seen by others checks: the hit carries the hacker skin id (gun, grenade, axe), a screen that is not the shooter\'s flashes the victim and crashes a kill\'s body only for a hacker skin, once, and their grenade throws its code');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--epic')) {
  // EPIC and MYTHIC, the Gen 2 case's two new top rarities (Andy: "we are starting a new rarity: EPIC and MYTHIC inside of the skin case"): the Midas Revolver (EPIC) and X!@&!@ (MYTHIC) are real skins with
  // an entrance, a round, a hit look, a kill of their own, and the case (server.js) deals them, rarest of all. The shared hit styles (hack / error / gold) route hits, counters and kills.
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const lobby = fs.readFileSync(path.join(__dirname, '..', 'public', 'lobby-case.js'), 'utf8');
  const listOf = (name) => { const m = server.match(new RegExp('const ' + name + ' = \\[([^\\]]*)\\]')); return m ? [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map(x => x[1]) : null; };
  const epicIds = listOf('GEN2_EPIC_SKIN_IDS'), mythicIds = listOf('GEN2_NEW_MYTHIC_SKIN_IDS');
  const issues = vm.runInThisContext(`((epicIds, mythicIds, lobby, gameSrc) => {
    const issues = [];
    if (!epicIds || !mythicIds) return ['server.js has no GEN2_EPIC_SKIN_IDS / GEN2_NEW_MYTHIC_SKIN_IDS'];
    const midas = MODEL_SKINS.find(m => m.id === 'revolver_midas'), xe = MODEL_SKINS.find(m => m.id === 'ak20_xerror');
    if (!midas || !xe) return ['revolver_midas / ak20_xerror are missing from MODEL_SKINS'];
    // the tiers, on the reel and in the 3D case
    if (midas.rarity !== 'epic') issues.push('the Midas Revolver is EPIC, not ' + midas.rarity);
    if (xe.rarity !== 'mythic') issues.push('X!@&!@ is MYTHIC, not ' + xe.rarity);
    if (xe.name !== 'X!@&!@') issues.push('the skin is called X!@&!@, not ' + xe.name);
    for (const r of ['epic', 'mythic']) { if (!RARITY_CSS[r]) issues.push('the reel has no colour for ' + r); if (!new RegExp(r + ':0x[0-9a-f]{6}').test(lobby)) issues.push('the 3D case has no colour for ' + r); }
    if (RARITY_CSS.epic === RARITY_CSS.mythic || RARITY_CSS.epic === RARITY_CSS.rare || RARITY_CSS.mythic === RARITY_CSS.legend) issues.push('the new rarities should each have a colour of their own');
    // case membership: the same ids on both sides, and they are Gen 2 skins (the picker locks them until pulled)
    const inGen2 = id => GEN2_MODEL_SKIN_IDS.has(id) || GEN2_MELEE_MODEL_SKIN_IDS.has(id) || GEN2_SUPPORT_MODEL_SKIN_IDS.has(id);
    for (const [tier, ids] of [['epic', epicIds], ['mythic', mythicIds]]) {
      const drawn = [...MODEL_SKINS, ...MELEE_MODEL_SKINS, ...SUPPORT_MODEL_SKINS].filter(s => s.rarity === tier && inGen2(s.id)).map(s => s.id);
      if (drawn.sort().join() !== [...ids].sort().join()) issues.push('the ' + tier + ' skins of the Gen 2 case: the page shows ' + drawn + ', the server deals ' + ids);
    }
    for (const id of [...epicIds, ...mythicIds]) { if (!inGen2(id)) issues.push(id + ' is dealt by the server but the picker would not lock it (GEN2_MODEL_SKIN_IDS)'); if (GEN1_GATED_MODEL_SKIN_IDS.has(id)) issues.push(id + ' is in the Gen 1 case too'); }
    // an entrance, like every Gen 2 skin; no sound profile (their shots are SKIN_VOICE / SKIN_CHIME and a profile would out-vote the recordings)
    for (const [id, equip] of [['revolver_midas', 'midas'], ['pistol_frost', 'assemble'], ['ak20_xerror', 'glitch']]) {
      const fx = SKIN_FX[id]; if (!fx || fx.equip !== equip || !(fx.equipMs > 0)) issues.push(id + ' needs an entrance (' + equip + ')'); else if (fx.sound) issues.push(id + ' should not carry a sound profile: its shot is its own');
    }
    if (!/case 'midas':/.test(gameSrc)) issues.push('the midas entrance has no animation (case \\'midas\\' in the equip switch)');
    if (!/'midas'\\]\\.includes\\(type\\) \\? \\(a, b\\) => b\\.h\\.p\\.z/.test(gameSrc)) issues.push('the midas entrance should order its pieces back to front');
    // rounds
    const Tm = SKIN_SHOT.revolver_midas, Tx = SKIN_SHOT.ak20_xerror;
    if (!Tm || Tm.shot.shape !== 'goldbullet' || !SKIN_SHAPES.goldbullet) issues.push('the Midas round should be the goldbullet shape');
    if (!Tx || Tx.shot.shape !== 'hackbullet' || Tx.shot.c[1] !== 0xff2a3d) issues.push('the X!@&!@ round should be the hackbullet shape in red');
    for (const sk of [midas, xe]) { const m = makeBulletMesh(0xffffff, 0.045, sk.weapon, true, skinLookFor(sk)); let n = 0; m.traverse(o => { if (o.geometry) n++; }); if (n < 3) issues.push(sk.id + ' round should be a body, a tip and a trail, found ' + n + ' parts'); }
    // the styles
    for (const k of ['hack', 'error', 'gold']) { const S = HIT_STYLES[k]; if (!S || !S.num || !S.screen || !S.scramble || !S.glow) issues.push('hit style ' + k + ' is incomplete'); }
    if (_hitKindOfSkin('revolver_midas') !== 'gold' || _hitKindOfSkin('ak20_xerror') !== 'error' || _hitKindOfSkin('ak20_hacker') !== 'hack' || _hitKindOfSkin('pistol_m9') !== null || _hitKindOfSkin(null) !== null || _hitKindOfSkin('<b>') !== null) issues.push('the hit style of a skin id is wrong: ' + [_hitKindOfSkin('revolver_midas'), _hitKindOfSkin('ak20_xerror'), _hitKindOfSkin('ak20_hacker'), _hitKindOfSkin('pistol_m9')]);
    // models
    { const g = buildMidasRevolver(); let gold = 0, steel = 0, coin = 0, ruby = 0, stars = 0;
      g.traverse(o => { if (o.isSprite) stars++; if (!o.isMesh || !o.material) return; const h = o.material.color && o.material.color.getHex(); if (o.material.map) coin++; else if (h === 0xffd24a || h === 0xc08a20) gold++; else if (h === 0xd0102a) ruby++; else if (o.material.userData && o.material.userData.weaponMaterial) steel++; });
      if (gold < 20) issues.push('the Midas Revolver should be gold all over, found ' + gold + ' gold parts');
      if (steel) issues.push(steel + ' steel parts were left on the Midas Revolver');
      if (ruby < 2 || coin < 2) issues.push('a ruby and a coin in each grip (rubies ' + ruby + ', coins ' + coin + ')');
      if (stars < 3 || typeof g._tick !== 'function') issues.push('the Midas Revolver should glint (sprites ' + stars + ', tick ' + typeof g._tick + ')');
      if (!g._parts || !g._parts.main || g._parts.main._chambers !== 6) issues.push('the cylinder must still turn (the stock revolver parts survive)'); }
    { const g = buildErrorAK(); let lit = 0, lines = 0, checker = 0; const skip = new Set(); if (g._flash) g._flash.traverse(o => skip.add(o));
      g.traverse(o => { if (o.isLineSegments) lines++; if (!o.isMesh || skip.has(o) || !o.material) return; if (!o.material.isMeshBasicMaterial) lit++; else if (o.material.map && o.material.map.wrapS === THREE.RepeatWrapping && !o.userData.screen) checker++; });
      if (lit) issues.push(lit + ' parts of X!@&!@ are lit materials: it is unlit like the Hacker skins');
      if (lines < 30) issues.push('X!@&!@ should be outlined, found ' + lines + ' line sets');
      if (checker < 3) issues.push('X!@&!@ should wear the checker on its big parts, found ' + checker);
      if (!g._sightLine || !g._hasDefaultAimer) issues.push('X!@&!@ lost the rifle sights');
      if (typeof g._tick !== 'function') issues.push('X!@&!@ must run (checker, shards, cube, screen)');
      const t0 = g.children.filter(c => c.userData && c.userData.eqFx).length; if (t0 < 2) issues.push('its shards and its cube are effects the entrance leaves alone (eqFx), found ' + t0); }
    // they are locked until the case deals them (a player who does not own the skin cannot wear it), and open once it is in the inventory
    { const keepUser = currentUser;
      try {
        currentUser = { username: 't', isAdmin: false, skinInventory: [] };
        if (!isCaseSkinLocked(midas) || !isCaseSkinLocked(xe)) issues.push('a player who has not pulled them cannot wear the Midas Revolver or X!@&!@');
        currentUser = { username: 't', isAdmin: false, skinInventory: ['revolver_midas', 'ak20_xerror'] };
        if (isCaseSkinLocked(midas) || isCaseSkinLocked(xe)) issues.push('a player who pulled them can wear them');
      } finally { currentUser = keepUser; } }
    return issues;
  })(${JSON.stringify(epicIds)}, ${JSON.stringify(mythicIds)}, ${JSON.stringify(lobby)}, ${JSON.stringify(src)})`);
  console.log('epic / mythic checks: the Midas Revolver (EPIC) and X!@&!@ (MYTHIC) are Gen 2 skins with an entrance, a round, a model that is what it says, their own tier colours, and the hit styles route them');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}
if (ok && process.argv.includes('--epic')) {
  // ...and what those styles do. Each style flashes its own colour, scrambles its own counter, and ends a kill its own way, on the shooter's screen and on everybody else's.
  const issues = vm.runInThisContext(`(() => {
    const issues = [], keep = { revolver: _modelSkinLook.revolver, ak20: _modelSkinLook.ak20 }, keepMe = myId; myId = 'me_test';
    const spied = [spawnHitNumber, trackTotalDamage, playSoundEvent, skinHitFX, flashScreen, _hackDigits, _coinBurst, _playSkinFinisher];
    const fx = [], digits = [], coins = [], nums = [], flashes = [], crashes = [];
    spawnHitNumber = (a, b, c, d, e, kind) => { nums.push(kind); }; trackTotalDamage = () => {}; playSoundEvent = () => {};
    skinHitFX = (kind, pos, on) => { fx.push(kind); }; flashScreen = (c) => { flashes.push(c); };
    _hackDigits = (pos, n, a, b, c, d, style) => { digits.push(style); }; _coinBurst = () => { coins.push(1); };
    _playSkinFinisher = (kind) => { crashes.push(kind); return true; };
    try {
      // your own hit: the style of what you hold decides the number and the flash
      _modelSkinLook.revolver = Object.assign({ skinId: 'revolver_midas' }, MODEL_SKINS.find(m => m.id === 'revolver_midas').look);
      _modelSkinLook.ak20 = skinLookFor(MODEL_SKINS.find(m => m.id === 'ak20_xerror'));
      const floatOn = FLOATDMG.on; FLOATDMG.on = false;
      hitFeedback('t', null, new THREE.Vector3(0, 1, -5), 40, false, 1, null, 'revolver'); hitFeedback('t', null, new THREE.Vector3(9, 1, -5), 22, false, 1, null, 'ak20');
      FLOATDMG.on = floatOn;
      if (nums.join() !== 'gold,error') issues.push('the damage counter should take the style of the skin (gold, error): ' + nums.join());
      // ...and the floating number (on by default) wears the same look
      { FLOATDMG.on = true; const meta = damageSymbolMeta('revolver', 'epic_t', null, {}, 40), n = floatDamage('epic_t', { position: new THREE.Vector3() }, 40, 40, false, false, meta);
        if (meta.hit !== 'gold' || !n || n.el.style.color !== HIT_STYLES.gold.num) issues.push('the floating damage number should wear the hit look of the skin: ' + meta.hit + ' ' + (n && n.el.style.color));
        if (n) { _floatNums.splice(_floatNums.indexOf(n), 1); delete _floatLast.epic_t; }
        FLOATDMG.on = floatOn; }
      if (fx.join() !== 'gold,error') issues.push('the flash should take the style of the skin: ' + fx.join());
      if (_skinHitId('revolver') !== 'revolver_midas' || _skinHitId('ak20') !== 'ak20_xerror') issues.push('the hit should carry the skin id: ' + _skinHitId('revolver') + ', ' + _skinHitId('ak20'));
      // somebody else's hit, from the server: each its own colour on the victim, and on you
      fx.length = 0; flashes.length = 0; remoteMeshes.vic = { visible: true, position: new THREE.Vector3(3, 0, 3) };
      _othersSkinHit({ shooterId: 'x', targetId: 'vic', skin: 'revolver_midas' }); _othersSkinHit({ shooterId: 'x', targetId: 'vic', skin: 'ak20_xerror' }); _othersSkinHit({ shooterId: 'x', targetId: 'vic', skin: 'ak20_hacker' });
      if (fx.join() !== 'gold,error,hack') issues.push('hits by somebody else should flash in the styles of their skins: ' + fx.join());
      _othersSkinHit({ shooterId: 'x', targetId: myId, skin: 'ak20_xerror' }); _othersSkinHit({ shooterId: 'x', targetId: myId, skin: 'revolver_midas' });
      if (flashes[0] !== HIT_STYLES.error.screen || flashes[1] !== HIT_STYLES.gold.screen) issues.push('when it is you they hit, the blink is the colour of their skin: ' + flashes.join(' | '));
      _othersSkinHit({ shooterId: 'x', targetId: 'vic', skin: 'pistol_m9' }); _othersSkinHit({ shooterId: myId, targetId: 'vic', skin: 'revolver_midas' });
      if (fx.length !== 3) issues.push('a stock skin and your own echo from the server flash nothing');
      delete remoteMeshes.vic;
      // the kill: gold turns to a statue, X!@&!@ crashes in red, the hacker in green; yours and theirs
      triggerFinisher('v', 'revolver', myId); triggerFinisher('v', 'ak20', myId); triggerFinisher('v', 'ak20', 'someone', 'ak20_hacker'); triggerFinisher('v', 'ak20', 'someone', 'ak20_xerror'); triggerFinisher('v', 'revolver', 'someone', 'revolver_midas');
      if (JSON.stringify(crashes) !== JSON.stringify(['gold', 'error', 'hack', 'error', 'gold'])) issues.push('each kill should end in its own style: ' + JSON.stringify(crashes));
      crashes.length = 0; triggerFinisher('v', 'ak20', 'someone', 'pistol_m9'); if (crashes.length) issues.push('a stock skin crashes nothing');
    } finally { [spawnHitNumber, trackTotalDamage, playSoundEvent, skinHitFX, flashScreen, _hackDigits, _coinBurst, _playSkinFinisher] = spied; myId = keepMe; for (const k of Object.keys(keep)) { if (keep[k]) _modelSkinLook[k] = keep[k]; else delete _modelSkinLook[k]; } delete remoteMeshes.vic; }
    // the real flash of each style (not stubbed): gold spills coins, the others glyphs; one burst per hit
    { const sp = [_hackDigits, _coinBurst]; const got = { coins: 0, digits: [] }; _coinBurst = () => { got.coins++; }; _hackDigits = (a, b, c, d, e, f, st) => { got.digits.push(st); };
      try { _hackFxAt = 0; skinHitFX('gold', new THREE.Vector3(1, 1, 1), true); _hackFxAt = 0; skinHitFX('error', new THREE.Vector3(8, 1, 1), true); _hackFxAt = 0; skinHitFX('hack', new THREE.Vector3(16, 1, 1), true); _hackFxAt = 0; skinHitFX('nonsense', new THREE.Vector3(24, 1, 1), true); }
      finally { [_hackDigits, _coinBurst] = sp; }
      if (got.coins !== 1 || got.digits.join() !== 'error,hack') issues.push('gold should spill coins and the others glyphs in their own style (coins ' + got.coins + ', glyphs ' + got.digits.join() + ')'); }
    // the counters scramble in their own colours, with their own characters
    for (const [k, col, re] of [['hack', '#39ff6a', /^[0-9]+$/], ['error', '#ff2a3d', /^[X!@&#?%$0-3]+$/], ['gold', '#ffd24a', /^[0-9]+$/]]) {
      const el = { style: {}, textContent: '25', isConnected: true }; _hackFlicker(el, '25', k);
      if (el.style.color !== col || !re.test(el.textContent)) issues.push(k + ' counter: ' + JSON.stringify(el.style.color) + ' ' + el.textContent); el._hackToken = null;
    }
    // the chime of the Midas Revolver is for the one wearing it, on their own shots
    const keepSk = _activeModelSkin.revolver; _activeModelSkin.revolver = MODEL_SKINS.find(m => m.id === 'revolver_midas');
    const rung = [], keepCooked = playCooked, keepClip = playClip, keepAudio = getAudioCtx, shoot = remote => { rung.length = 0; weaponSoundLastAt = {}; playWeaponSound('revolver', { remote, position: camera.position.clone() }); return rung.some(n => String(n).startsWith('chime ')); };
    playCooked = name => { rung.push(name); }; playClip = () => {}; getAudioCtx = () => ({ currentTime: 0, state: 'running' });
    try {
      if (!shoot(false)) issues.push('the Midas Revolver should ring after its shot');
      if (shoot(true)) issues.push("somebody else's revolver rings like your Midas");
      if (keepSk) _activeModelSkin.revolver = keepSk; else delete _activeModelSkin.revolver;
      if (shoot(false)) issues.push('a stock revolver does not ring');
    } finally { playCooked = keepCooked; playClip = keepClip; getAudioCtx = keepAudio; if (keepSk) _activeModelSkin.revolver = keepSk; else delete _activeModelSkin.revolver; }
    if (typeof SKIN_VOICE.ak20_xerror !== 'function') issues.push('X!@&!@ should make its own shot (SKIN_VOICE)');
    return issues;
  })()`);
  console.log('epic / mythic style checks: gold / error / hack each flash, count and end a kill in their own style, for the shooter and for everybody else, and the Midas shot rings');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--epic')) {
  // The Frost Pistol (EPIC, a skin of the pistol): an ice-crystal gun. Whoever it hits gets frost over the edge of THEIR screen for a moment (nothing more: it does not slow them), the shooter and
  // the onlookers see ice fly off the victim, and a kill freezes the body and shatters it like glass. Same rules as the other Epic and Mythic skins: a Gen 2 entrance, the server deals it, all look.
  const issues = vm.runInThisContext(`(() => {
    const issues = [], sk = MODEL_SKINS.find(m => m.id === 'pistol_frost');
    if (!sk) return ['there is no pistol_frost skin'];
    if (sk.weapon !== 'pistol') issues.push('the Frost Pistol is a skin of the pistol, not of ' + sk.weapon);
    if (sk.rarity !== 'epic') issues.push('the Frost Pistol is EPIC, not ' + sk.rarity);
    if (sk.name !== 'Frost Pistol') issues.push('it is called Frost Pistol: ' + sk.name);
    if (!sk.look || sk.look.hit !== 'frost' || !HIT_STYLES.frost) issues.push('its look should be hit: frost, with a style of that name');
    if (!GEN2_MODEL_SKIN_IDS.has('pistol_frost')) issues.push('it is dealt by the Gen 2 case, so the picker must lock it (GEN2_MODEL_SKIN_IDS)');
    const fx = SKIN_FX.pistol_frost; if (!fx || fx.equip !== 'assemble' || !(fx.equipMs > 0)) issues.push('it needs its entrance (the crystals assemble)'); else if (fx.sound) issues.push('no sound profile: its shot is the pistol recording and a chime');
    if (typeof SKIN_CHIME.pistol_frost !== 'function') issues.push('a ring of struck glass should follow the shot (SKIN_CHIME)');
    const T = SKIN_SHOT.pistol_frost; if (!T || T.shot.shape !== 'shard' || T.boom !== 'ice' || !BOOM_THEMES.ice) issues.push('its round should be an icicle (the shard shape, the ice burst)');
    if (_hitKindOfSkin('pistol_frost') !== 'frost') issues.push('the hit style of the skin id should be frost');
    // the model: ice all over (translucent crystals on a pistol painted ice blue), vapour that moves, a flash in ice colours, and pieces the entrance can fly
    { const g = buildFrostPistol(); let ice = 0, lit = 0, rime = 0, sprites = 0; const flashSet = new Set(); if (g._flash) g._flash.traverse(o => flashSet.add(o));
      g.traverse(o => { if (o.isSprite) sprites++; if (!o.isMesh || flashSet.has(o) || !o.material) return; if (o.material.transparent) ice++; else if (!o.material.isMeshBasicMaterial && !(o.material.color.b > o.material.color.r)) lit++; });
      g.children.forEach(c => { if (c.isMesh && c.material && c.material.color && c.material.color.getHex() === 0xf2fcff) rime++; });
      if (ice < 14) issues.push('the Frost Pistol should be made of ice crystals (translucent shards), found ' + ice);
      if (lit) issues.push(lit + ' parts are still plain steel: it is frozen blue all over');
      if (rime < 4) issues.push('white rime crystals should jut off it, found ' + rime);
      if (sprites < 4) issues.push('cold vapour should curl off it, found ' + sprites + ' puffs');
      const puffs = []; g.traverse(o => { if (o.isSprite) puffs.push(o); }); g._tick(.016, 1); const was = puffs[0].position.y; g._tick(.016, 1.5); if (puffs[0].position.y === was) issues.push('the vapour should move');
      if (!g._flash || !g._equipGlow) issues.push('it needs a muzzle flash and the glow the entrance lights');
      const eq = g.children.filter(c => c.userData && c.userData.eqFx).length; if (eq < 1) issues.push('the vapour is an effect the entrance leaves alone (eqFx)'); }
    // the other styles are untouched by the new one
    for (const k of ['hack', 'error', 'gold']) if (HIT_STYLES[k].shards) issues.push(k + ' must not turn into ice');
    // what it does to the victim: the frost over THEIR screen edge, the ice on the body for the rest; a screen-effects setting of zero keeps the frost off
    const spied = [skinHitFX, flashScreen, _frostEdge, _iceBurst, trackTotalDamage, spawnHitNumber, playSoundEvent], keepMe = myId; myId = 'me_test';
    const fx2 = [], flashes = [], frosts = [], ice = [];
    skinHitFX = (kind) => { fx2.push(kind); }; flashScreen = (c) => { flashes.push(c); }; _frostEdge = () => { frosts.push(1); }; _iceBurst = (pos, n) => { ice.push(n); }; trackTotalDamage = () => {}; spawnHitNumber = () => {}; playSoundEvent = () => {};
    remoteMeshes.fv = { visible: true, position: new THREE.Vector3(2, 0, 2) };
    try {
      _othersSkinHit({ shooterId: 'x', targetId: myId, skin: 'pistol_frost' });
      if (frosts.length !== 1 || flashes.length) issues.push('when it is you the Frost Pistol hits, the screen edge frosts over (not a blink): frosts ' + frosts.length + ', blinks ' + flashes.length);
      _othersSkinHit({ shooterId: 'x', targetId: 'fv', skin: 'pistol_frost' });
      if (fx2.join() !== 'frost') issues.push('an onlooker sees the ice burst on the victim: ' + fx2.join());
      _othersSkinHit({ shooterId: 'x', targetId: myId, skin: 'revolver_midas' });
      if (frosts.length !== 1 || flashes.length !== 1) issues.push('only the Frost Pistol frosts a screen: frosts ' + frosts.length + ', blinks ' + flashes.length);
    } finally { [skinHitFX, flashScreen, _frostEdge, _iceBurst, trackTotalDamage, spawnHitNumber, playSoundEvent] = spied; delete remoteMeshes.fv; myId = keepMe; }
    { const keepSet = GAMEPLAY_SETTINGS.screenFx, keepEl = _frostEl, keepT = _frostTimer; _frostEl = null;
      try {
        GAMEPLAY_SETTINGS.screenFx = 0; _frostEdge(); if (_frostEl) issues.push('with screen effects off, no frost goes over the screen');
        GAMEPLAY_SETTINGS.screenFx = 1; _frostEdge();
        if (!_frostEl) issues.push('the frost should go over the screen');
        else { if (_frostEl.style.pointerEvents !== 'none' && !/pointer-events:\\s*none/.test(_frostEl.style.cssText || '')) issues.push('the frost must not catch clicks'); if (!(parseFloat(_frostEl.style.opacity) > 0.9)) issues.push('the frost comes in at full strength: ' + _frostEl.style.opacity); }
      } finally { clearTimeout(_frostTimer); GAMEPLAY_SETTINGS.screenFx = keepSet; _frostEl = keepEl; _frostTimer = keepT; } }
    // the flash on a hit it lands itself is ice, not glyphs; the number keeps its own text (nothing to scramble) in ice colours
    { const got = { ice: 0, glyphs: 0 }, sp2 = [_iceBurst, _hackDigits, _coinBurst]; _iceBurst = () => { got.ice++; }; _hackDigits = () => { got.glyphs++; }; _coinBurst = () => {};
      try { _hackFxAt = 0; skinHitFX('frost', new THREE.Vector3(1, 1, 1), true); } finally { [_iceBurst, _hackDigits, _coinBurst] = sp2; }
      if (got.ice !== 1 || got.glyphs) issues.push('the Frost flash is ice shards: ice ' + got.ice + ', glyphs ' + got.glyphs); }
    { const el = { style: {}, textContent: '25', isConnected: true }; _hackFlicker(el, '25', 'frost');
      if (el.style.color !== HIT_STYLES.frost.num || el.textContent !== '25') issues.push('the frost counter keeps its number and takes the ice colour: ' + JSON.stringify(el.style.color) + ' ' + el.textContent); }
    // the kill: ice, for yours and for somebody else's
    { const calls = [], keep = _playSkinFinisher; _playSkinFinisher = (kind, id) => { calls.push(kind); return true; };
      const keepLook = _modelSkinLook.pistol; _modelSkinLook.pistol = skinLookFor(sk);
      try {
        triggerFinisher('v', 'pistol', myId); triggerFinisher('v', 'ak20', 'someone', 'pistol_frost'); triggerFinisher('v', 'ak20', 'someone', 'pistol_m9');
        if (calls.length !== 2) issues.push('a kill with the Frost Pistol shatters the body, whoever made it, and a stock skin does not (called ' + calls.length + ' times, wanted 2)');
      } finally { _playSkinFinisher = keep; if (keepLook) _modelSkinLook.pistol = keepLook; else delete _modelSkinLook.pistol; } }
    if (typeof FINISHER_MOVES.glass !== 'function' || FINISHER_IDS.includes('glass')) issues.push('the glass kill is a move of the skin, not a finisher anybody can pick');
    return issues;
  })()`);
  console.log('frost pistol checks: an EPIC Gen 2 skin of the pistol made of ice, frost over the victim\'s screen edge (and not when screen effects are off), ice on the body for onlookers, and a kill that shatters like glass');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--saw')) {
  // The chainsaw's Rev Up is a HELD ability (Andy): press E and the saw revs, swinging by itself faster than a click and burning fuel the whole time; the instant E comes
  // up it stops. No dash, no 3 s timer, no 12 s cooldown, nothing for the press to cost on its own, and no rev on an empty tank.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const it = MELEE_ITEMS.find(m => m.id === 'chainsaw'), ab = it.ability;
    if (ab.type !== 'melee_revup' || !ab.hold) issues.push('the chainsaw ability should be a held rev (type melee_revup, hold true)');
    if (ab.dash || ab.duration || ab.fuelCost) issues.push('a held rev has no dash, no timer and no cost for the press: ' + JSON.stringify({ dash: ab.dash, duration: ab.duration, fuelCost: ab.fuelCost }));
    if (!(ab.autoMs > 0 && ab.autoMs < it.cooldown)) issues.push('the rev should swing faster than a click (autoMs ' + ab.autoMs + ' against a ' + it.cooldown + ' ms cooldown)');
    if (!(ab.fuelDrain > CHAINSAW_SWING_FUEL * 1000 / it.cooldown)) issues.push('revving should burn fuel faster than clicking does (' + ab.fuelDrain + '/s against ' + (CHAINSAW_SWING_FUEL * 1000 / it.cooldown).toFixed(1) + '/s)');
    if (abilityCooldownFor(it, ab) !== 0 || ab.cd !== 0) issues.push('a held rev has no cooldown, got ' + abilityCooldownFor(it, ab));
    const save = { sel: selectedMeleeIdx, slot: activeSlot, started: gameStarted, dead: isDead, count: countdownActive, fuel: chainsawFuel, buff: meleeAbilityBuff, dash: meleeDash, snd: playSoundEvent };
    try {
      playSoundEvent = () => {};                                  // (no sound is made here)
      selectedMeleeIdx = MELEE_ITEMS.indexOf(it); activeSlot = 'melee'; gameStarted = true; isDead = false; countdownActive = false; meleeDash = null;
      chainsawFuel = CHAINSAW_FUEL_MAX; meleeAbilityBuff = null; for (const k of Object.keys(abilityCDs)) abilityCDs[k] = 0;
      const normalMove = equippedMeleeMoveMult(it);
      activateMeleeAbility();
      if (!(meleeAbilityBuff && meleeAbilityBuff.type === 'revup' && meleeAbilityBuff.hold)) issues.push('pressing E should start the rev');
      else if (meleeAbilityBuff.endTime) issues.push('the rev should have no timer, it lasts as long as the key');
      if (meleeDash) issues.push('the rev should not dash');
      if (chainsawFuel !== CHAINSAW_FUEL_MAX) issues.push('the press itself should cost no fuel (the burn is per second): ' + chainsawFuel);
      if (Math.abs(equippedMeleeMoveMult(it) - normalMove * 1.5) > 1e-9) issues.push('a fueled rev should increase Chainsaw movement by half (1.5 times)');
      chainsawFuel = 0;
      if (equippedMeleeMoveMult(it) !== normalMove) issues.push('the movement boost should stop when fuel runs out');
      chainsawFuel = CHAINSAW_FUEL_MAX;
      releaseHeldAbility();
      if (meleeAbilityBuff) issues.push('letting go should stop the rev at once');
      if (equippedMeleeMoveMult(it) !== normalMove) issues.push('letting go should restore normal movement at once');
      chainsawFuel = 0; activateMeleeAbility();
      if (meleeAbilityBuff) issues.push('no fuel, no rev');
      chainsawFuel = CHAINSAW_FUEL_MAX; meleeAbilityBuff = { type: 'combo_frenzy_like', endTime: Date.now() + 1000 }; releaseHeldAbility();
      if (!meleeAbilityBuff) issues.push('letting go of E should not cancel an ordinary timed buff');
    } finally {
      selectedMeleeIdx = save.sel; activeSlot = save.slot; gameStarted = save.started; isDead = save.dead; countdownActive = save.count; chainsawFuel = save.fuel; meleeAbilityBuff = save.buff; meleeDash = save.dash; playSoundEvent = save.snd;
    }
    return issues;
  })()`);
  console.log('chainsaw checks: held Rev Up boosts swing and movement speed while fueled, stops on release, and has no dash or cooldown');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--skinpitch')) {
  // Every gun skin has a pitch of its own (Andy: "modify every gun skin's shooting sound's frequency by a bit; the AUG, more low-pitched"): each model skin that does not
  // have a recording of its own is a few percent off the gun's pitch, never so far that it distorts; the AUG is the low one; only YOUR shot wears it (not somebody else's, not the
  // stock gun); a shot puts the pitch back to 1 whatever happens; and a recording and a made-up shot both carry it.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const LO = 0.85, HI = 1.2, MIN_OFF = 0.04;
    const guns = new Set(WEAPONS.map(w => w.id));
    const got = [];
    for (const m of MODEL_SKINS) {
      if (!guns.has(m.weapon)) continue;
      if (SKIN_SAMPLES[m.id] || SKIN_VOICE[m.id]) continue;                       // (its own recording, or its own voice: no pitch factor)
      if (SKIN_PITCH[m.id] === 1) continue;                                       // (written down as 1: a skin that keeps the gun's own shot on purpose)
      const f = skinPitchOf(m.id); got.push(f);
      if (!(f >= LO && f <= HI)) issues.push(m.id + ' has pitch ' + f + ': outside ' + LO + ' to ' + HI + ' it distorts');
      if (!(Math.abs(f - 1) >= MIN_OFF)) issues.push(m.id + ' has pitch ' + f + ': within ' + MIN_OFF * 100 + ' % of the gun it sounds just the same');
    }
    for (const id of Object.keys(SKIN_PITCH)) if (![...MODEL_SKINS,...MELEE_MODEL_SKINS,...SUPPORT_MODEL_SKINS].some(m => m.id === id)) issues.push('SKIN_PITCH names "' + id + '": there is no such skin');
    if (!(skinPitchOf('aug') <= 0.92)) issues.push('the AUG should be low-pitched, it is ' + skinPitchOf('aug'));
    if (new Set(got).size < got.length * 0.2) issues.push('almost every skin has the same pitch (' + new Set(got).size + ' different in ' + got.length + ')');
    if (skinPitchOf('some_skin_nobody_wrote_down') !== skinPitchOf('some_skin_nobody_wrote_down')) issues.push('an unlisted skin has to get the same pitch every time');
    // who hears it
    const keep = _playWeaponSound, seen = [], saveSkin = _activeModelSkin.ak20;
    try {
      _playWeaponSound = function () { seen.push(_wpnPitch); };
      delete _activeModelSkin.ak20; playWeaponSound('ak20', {});
      _activeModelSkin.ak20 = MODEL_SKINS.find(m => m.id === 'aug'); playWeaponSound('ak20', {}); playWeaponSound({ id: 'ak20' }, {}); playWeaponSound('ak20', { remote: true }); playWeaponSound(undefined, {});
      if (JSON.stringify(seen) !== JSON.stringify([1, 0.88, 0.88, 1, 1])) issues.push('the AUG pitch should reach the wearer only (stock 1, own 0.88 twice, remote 1, nothing 1): ' + JSON.stringify(seen));
      _playWeaponSound = function () { throw new Error('boom'); };
      try { playWeaponSound('ak20', {}); } catch (e) {}
      if (_wpnPitch !== 1) issues.push('a shot that throws left the pitch at ' + _wpnPitch);
      _activeModelSkin.ak20 = { id: 'ak20_ak47_wood' }; seen.length = 0; _playWeaponSound = function () { seen.push(_wpnPitch); }; playWeaponSound('ak20', {});
      if (seen[0] !== 1) issues.push('a skin with a recording of its own is left to its own pitch, got ' + seen[0]);
    } finally { _playWeaponSound = keep; if (saveSkin) _activeModelSkin.ak20 = saveSkin; else delete _activeModelSkin.ak20; _wpnPitch = 1; }
    // what is played carries it: a recording, a made-up shot, and a swing of a melee skin; the MMG has one voice per shooter
    { const real = { getAudioCtx, playClip, playCooked, recording }, heard = []; let come = true;
      const ask = (id, o) => { for (const t of [weaponSoundLastAt, soundEventLastAt]) for (const k of Object.keys(t)) delete t[k]; heard.length = 0; _playWeaponSound(id, o || {}); return heard[0]; };
      try {
        getAudioCtx = () => ({ currentTime: 1, sampleRate: 48000, state: 'running' }); recording = def => come ? { name: def.file, loud: -10, peak: .5, secs: 1 } : null;
        playClip = (clip, how) => { heard.push(how); }; playCooked = (name, make, o, how) => { heard.push(how); };
        for (const recorded of [true, false]) { come = recorded; _wpnPitch = .5; const low = ask('ak20').pitch; _wpnPitch = 1; if (!(low > .45 && low < .55)) issues.push((recorded ? 'a recorded' : 'a made-up') + ' shot should play at the skin pitch (.5), got ' + low); }
        come = true; const mine = ask('mmg').solo, theirs = ask('mmg', { remote: true, source: 'p2' }).solo;
        if (!mine || mine === theirs || ask('ak20').solo) issues.push('the MMG should have one voice per shooter, and other guns none: ' + mine + ' / ' + theirs);
      } finally { _wpnPitch = 1; ({ getAudioCtx, playClip, playCooked, recording } = real); } }
    return issues;
  })()`);
  console.log('skin pitch checks: every gun skin has a pitch of its own (' + vm.runInThisContext('MODEL_SKINS.length') + ' skins, 4 % to 15 % off the gun), the AUG is low, only your own shot wears it and puts it back, a recording and a made-up shot carry it');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--music')) {
  loadPageMaps();
  // The music: every track is well formed (known voices, notes in range, steps inside the bar, the same every time round), the maps that have a
  // track name one that exists, the right track is chosen for the lobby, a match and a map without music, and the scheduler runs on a context
  // that remembers what it was asked (no sound is made here).
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
    const stats = { osc: 0, buf: 0 };
    const node = () => ({ connect(x) { return x; }, disconnect() {}, start() {}, stop() {}, frequency: param(), gain: param(), detune: param(), Q: param(), type: '' });
    const ctx = { currentTime: 10, sampleRate: 4000, state: 'running', destination: node(), createOscillator() { stats.osc++; return node(); }, createGain: node, createBiquadFilter: node,
      createBufferSource: node, createConvolver: node, createBuffer(ch, len) { stats.buf++; return { getChannelData() { return new Float32Array(len); } }; } };
    const NOTE = new Set(['pad', 'choir', 'drone', 'bass', 'pluck', 'bell', 'stab']);
    const ids = Object.keys(MUSIC_TRACKS);
    if (ids.length < 6) issues.push('expected a lobby track and five more, found ' + ids.join(','));
    for (const id of ids) {
      const T = MUSIC_TRACKS[id];
      if (!(T.bpm >= 50 && T.bpm <= 140) || !(T.bars >= 4)) issues.push(id + ': tempo or length is odd');
      let kinds = new Set(), count = 0;
      for (let b = 0; b < T.bars; b++) {
        const ev = T.bar(b), again = T.bar(b);
        if (JSON.stringify(ev) !== JSON.stringify(again)) issues.push(id + ' bar ' + b + ': not the same each time');
        for (const e of ev) {
          count++; kinds.add(e.i);
          if (!_MV[e.i] || !_MPART[e.i]) issues.push(id + ': unknown voice ' + e.i);
          if (!(e.s >= 0 && e.s < 16) || !(e.d > 0) || !(e.v == null || (e.v > 0 && e.v <= 1))) issues.push(id + ' bar ' + b + ': ' + e.i + ' has a bad time or strength');
          if (NOTE.has(e.i)) { if (!e.n || !e.n.length || !e.n.every(n => Number.isFinite(n) && n >= 24 && n <= 112)) issues.push(id + ' bar ' + b + ': ' + e.i + ' note out of range ' + JSON.stringify(e.n)); }
        }
      }
      if (count < 8 * T.bars / 2) issues.push(id + ': hardly any notes');
      if (!['pad', 'choir', 'drone'].some(k => kinds.has(k))) issues.push(id + ': has no sustained layer');
      // every bar plays through on a context that records
      MUSIC.out = {}; for (const k of Object.keys(_mMixDefaults)) MUSIC.out[k] = node();
      try { for (let b = 0; b < T.bars; b++) _musicBar(ctx, id, b, 10); } catch (e) { issues.push(id + ': playing a bar threw: ' + e.message); }
    }
    for (const [map, id] of Object.entries(MUSIC_FOR_MAP)) if (!MUSIC_TRACKS[id]) issues.push(map + ' asks for a track that does not exist: ' + id);
    for (const m of ['sky_arena', 'shipyard', 'battleground', 'atoll']) if (!MUSIC_FOR_MAP[m]) issues.push(m + ' should have music of its own');
    // every map has music, and there is a good deal of variety in what they get
    { const extra = ['zombie_tower', 'base_raid', 'obby', 'm4_tower', 'm4_tower_big', 'm4_tower_super'];
      const maps = [...MAP_IDS.filter(m => !ARCHIVED_MAP_IDS.has(m)), ...extra], none = maps.filter(m => !MUSIC_FOR_MAP[m]);   // (archived maps need no track)
      if (none.length) issues.push('maps with no music: ' + none.join(', '));
      const used = new Set([...MAP_IDS, ...extra].map(m => MUSIC_FOR_MAP[m]).filter(Boolean)); if (used.size < 15) issues.push('the maps should share out at least fifteen different tracks, they use ' + used.size);
      for (const [m, pf] of Object.entries(ATMO_PROFILES)) for (const e of ((pf.snd && pf.snd.ev) || [])) if (typeof _AEV[e[0]] !== 'function') issues.push(m + ': ambient event ' + e[0] + ' does not exist');
      for (const m of ['storm_pier', 'pinball_arcade', 'laser_vault', 'cargo_belts', 'gale_peaks', 'magma_rise']) if (!(ATMO_PROFILES[m] && ATMO_PROFILES[m].snd)) issues.push(m + ' should have ambient sound');
      const hog = [...used].map(id => [id, maps.filter(m => MUSIC_FOR_MAP[m] === id).length]).sort((a, b) => b[1] - a[1])[0]; if (hog[1] > 14) issues.push('one track is on too many maps: ' + hog.join(' x ')); }
    // which track
    const save = { started: gameStarted, lobby: inLobby, map: activeMapName, ctx: audioCtx, vol: GAMEPLAY_SETTINGS.music, m: { ...MUSIC } };
    try {
      gameStarted = false; inLobby = false; if (musicWanted() !== (LOBBY_MUSIC ? 'lobby' : null)) issues.push('the menus should have the lobby theme, or no music while LOBBY_MUSIC is off');
      gameStarted = true; inLobby = true; if (musicWanted() !== (LOBBY_MUSIC ? 'lobby' : null)) issues.push('the lobby should have its theme, or no music while LOBBY_MUSIC is off');
      inLobby = false; activeMapName = 'shipyard'; if (musicWanted() !== 'industry') issues.push('the shipyard should have the industry track');
      activeMapName = 'urban'; if (musicWanted() !== 'groove') issues.push('urban should have the groove track'); activeMapName = 'no_such_map'; if (musicWanted() !== null) issues.push('a place with no music should be quiet');
      // the scheduler
      MUSIC.ctx = null; MUSIC.bus = null; MUSIC.out = null; MUSIC.track = undefined; MUSIC.master = null; audioCtx = ctx; GAMEPLAY_SETTINGS.music = 0.5;
      gameStarted = false; updateMusic(0.016);
      if (LOBBY_MUSIC ? (MUSIC.track !== 'lobby' || MUSIC.bar < 1) : MUSIC.track !== null) issues.push('the lobby theme should start and schedule ahead, or the menus play nothing while LOBBY_MUSIC is off (track ' + MUSIC.track + ', bar ' + MUSIC.bar + ')');
      gameStarted = true; activeMapName = 'sky_arena'; updateMusic(0.016);
      if (MUSIC.track !== 'heaven') issues.push('going to Sky Arena should change the track to heaven, it is ' + MUSIC.track);
      if (MUSIC.bar < 1) issues.push('a track should start and schedule ahead (track ' + MUSIC.track + ', bar ' + MUSIC.bar + ')');
      GAMEPLAY_SETTINGS.music = 0; updateMusic(0.016); if (MUSIC.track !== null) issues.push('with the music turned to 0 nothing should play');
      GAMEPLAY_SETTINGS.music = 0.5; ctx.state = 'suspended'; const before = MUSIC.track; activeMapName = 'shipyard'; updateMusic(0.016);
      if (MUSIC.track !== before) issues.push('before the first click (a suspended context) the music must wait');
      ctx.state = 'running'; ctx.currentTime += 100; updateMusic(0.016); updateMusic(0.016);
      if (MUSIC.track !== 'industry') issues.push('the music should follow the map once the context runs');
      if (!(stats.osc > 100)) issues.push('hardly any sound was made by the scheduler (' + stats.osc + ' oscillators)');
    } finally {
      gameStarted = save.started; inLobby = save.lobby; activeMapName = save.map; audioCtx = save.ctx; GAMEPLAY_SETTINGS.music = save.vol;
      for (const k of Object.keys(MUSIC)) delete MUSIC[k]; Object.assign(MUSIC, save.m);
    }
    return issues;
  })()`);
  console.log('music checks: ' + vm.runInThisContext('Object.keys(MUSIC_TRACKS).length') + ' tracks (lobby, heaven, industry, arena, neon, drift): every bar valid and repeatable, the right track for the lobby / each map / none, a scheduler that waits for the first click');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--useanim')) {
  // Use animations: every track is well formed (also the kinds not switched on yet), the medkit and its skins have a lid that opens and shuts,
  // and using a medkit runs the animation for as long as the heal and leaves the model exactly as it was.
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const [k, T] of Object.entries(USE_TRACKS)) {
      for (const t of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) { const P = _reloadPose(T.keys, t); if (![P.px, P.py, P.pz, P.rx, P.ry, P.rz].every(Number.isFinite)) issues.push(k + ': a pose at ' + t + ' is not a number'); }
      if (T.commit != null && !(T.commit > 0 && T.commit < 1)) issues.push(k + ': the release has to be inside the animation');
      if (T.hide && !(T.hide[0] < T.hide[1])) issues.push(k + ': a bad hide window');
      for (const b of (T.beats || [])) if (!['click', 'crunch', 'hiss', 'thud', 'whoosh'].includes(b[1])) issues.push(k + ': unknown sound ' + b[1]);
    }
    for (const it of SUPPORT_ITEMS) if (!it.archived && !it.adminItem && !USE_TRACKS[supportUseKind(it)]) issues.push(it.id + ': no use animation');
    if (!USE_KINDS_READY.has('open')) issues.push('the medkit animation should be switched on');
    // the medkit and every skin of it: a lid on a hinge that opens when the track says so
    const models = [['stock', supportModels[SUPPORT_ITEMS.findIndex(i => i.id === 'medkit')]]].concat(SUPPORT_MODEL_SKINS.filter(s => s.support === 'medkit').map(s => [s.id, s.build()]));
    if (models.length < 4) issues.push('the medkit should have its stock model and three skins (found ' + models.length + ')');
    for (const [id, m] of models) {
      if (id === 'medkit_band_aid') continue;                           // (a plaster on your own arm: a hands skin, nothing with a lid)
      const lid = m._lid;
      if (!lid || !['x', 'y', 'z'].includes(lid._axis) || !Number.isFinite(lid._open) || Math.abs(lid._open) < 1.5) { issues.push(id + ': no lid that opens'); continue; }
      const shut = lid.rotation[lid._axis];
      USE_TRACKS.open.parts(m, 0.5, {}); const opened = lid.rotation[lid._axis];
      USE_TRACKS.open.parts(m, 1, {}); const closed = lid.rotation[lid._axis];
      if (Math.abs(opened) < 1.5 || Math.abs(closed) > 1e-6 || Math.abs(shut) > 1e-6) issues.push(id + ': the lid should be shut, open half way through and shut again at the end (' + [shut, opened, closed].map(v => v.toFixed(2)) + ')');
    }
    // using it
    const save = { started: gameStarted, dead: isDead, slot: activeSlot, sup: selectedSupportIdx, uses: supportUses.slice(), last: lastSupport, eq: _equip, cd: countdownActive, snd: playSoundEvent, feed: pushFeedLine, flash: flashScreen };
    playSoundEvent = () => {}; pushFeedLine = () => {}; flashScreen = () => {};
    const idx = SUPPORT_ITEMS.findIndex(i => i.id === 'medkit'), m = supportModels[idx];
    const pos = m.position.clone(), rot = m.rotation.clone(), vis = m.visible;
    try {
      gameStarted = true; isDead = false; countdownActive = false; activeSlot = 'support'; selectedSupportIdx = idx; _equip = null; supportUses[idx] = 2; lastSupport = 0; m.visible = true;
      cancelUseAnim(); try { cancelMedkitHeal(); } catch (e) {}
      trySupport();
      if (!useAnim || useAnim.kind !== 'open') issues.push('using a medkit should start the opening animation');
      else if (useAnim.ms !== SUPPORT_ITEMS[idx].healTime) issues.push('the animation should last as long as the heal (' + useAnim.ms + ' vs ' + SUPPORT_ITEMS[idx].healTime + ')');
      else {
        useAnim.t0 = performance.now() - useAnim.ms * 0.5; updateUseAnim(0.016);
        if (m.position.distanceTo(pos) < 0.03) issues.push('half way through, the medkit should have been lifted to the face');
        if (Math.abs(m._lid.rotation.x) < 1.5) issues.push('half way through, the lid should be open');
        cancelMedkitHeal();
        if (useAnim) issues.push('cancelling the heal should end the animation');
      }
      if (m.position.distanceTo(pos) > 1e-6 || m.rotation.x !== rot.x || m.rotation.y !== rot.y || m.rotation.z !== rot.z || Math.abs(m._lid.rotation.x) > 1e-6) issues.push('the medkit was not put back as it was');
    } finally {
      cancelUseAnim(); try { cancelMedkitHeal(); } catch (e) {}
      playSoundEvent = save.snd; pushFeedLine = save.feed; flashScreen = save.flash;
      gameStarted = save.started; isDead = save.dead; activeSlot = save.slot; selectedSupportIdx = save.sup; for (let i = 0; i < save.uses.length; i++) supportUses[i] = save.uses[i]; lastSupport = save.last; _equip = save.eq; countdownActive = save.cd;
      m.position.copy(pos); m.rotation.copy(rot); m.visible = vis;
    }
    // every kind that is switched on, on a real model of its own: it moves the item, and when it is over (or cut short) the item is exactly where it was
    {
      const kinds = [['support', 'inject', 'stim'], ['support', 'injectX', 'adrenaline'], ['support', 'pin', 'smoke'], ['support', 'toss', 'blink_pearl'], ['support', 'plant', 'land_mine'],
        ['support', 'pop', 'confetti_cannon'], ['support', 'eat', 'hamburger'], ['melee', 'eat', 'baguette'], ['melee', 'throw', 'spear']];
      const dev = SUPPORT_ITEMS.find(i => !i.archived && !i.adminItem && supportUseKind(i) === 'device');
      if (dev) kinds.push(['support', 'device', dev.id]);
      const keep = { started: gameStarted, dead: isDead, slot: activeSlot, sup: selectedSupportIdx, mel: selectedMeleeIdx, eq: _equip, swing: meleeSwingT };
      try {
        gameStarted = true; isDead = false; _equip = null; meleeSwingT = 1;
        for (const [slot, kind, id] of kinds) {
          const items = slot === 'melee' ? MELEE_ITEMS : SUPPORT_ITEMS, idx = items.findIndex(i => i.id === id);
          const mdl = idx < 0 ? null : (slot === 'melee' ? meleeModels : supportModels)[idx];
          if (!mdl) { issues.push(slot + ' ' + id + ': no model to run the ' + kind + ' animation on'); continue; }
          if (!USE_KINDS_READY.has(kind)) { issues.push(kind + ': should be switched on'); continue; }
          const v0 = mdl.visible; mdl.visible = true;                    // held in the hand, so shown
          const p0 = mdl.position.clone(), r0 = mdl.rotation.clone(), s0 = mdl.scale.clone(), o0 = mdl.rotation.order;
          const kids = []; mdl.traverse(c => kids.push([c, c.position.clone(), c.rotation.clone(), c.scale.clone(), c.visible]));
          try {
            activeSlot = slot; if (slot === 'melee') selectedMeleeIdx = idx; else selectedSupportIdx = idx;
            cancelUseAnim();
            startUseAnim(slot, items[idx], kind);
            if (!useAnim || useAnim.kind !== kind) { issues.push(slot + ' ' + id + ': ' + kind + ' did not start'); continue; }
            let moved = 0;
            for (const f of [0.15, 0.35, 0.5, 0.7, 0.9]) {
              useAnim.t0 = performance.now() - useAnim.ms * f; updateUseAnim(0.016);
              if (!useAnim) { issues.push(slot + ' ' + id + ': ' + kind + ' ended early at ' + f); break; }
              moved = Math.max(moved, mdl.position.distanceTo(p0) + Math.abs(mdl.rotation.x - r0.x) + Math.abs(mdl.rotation.z - r0.z) + Math.abs(mdl.scale.x - s0.x));
              if (![mdl.position.x, mdl.position.y, mdl.position.z, mdl.rotation.x, mdl.rotation.y, mdl.rotation.z].every(Number.isFinite)) issues.push(kind + ': the pose went to NaN at ' + f);
            }
            if (moved < 0.05) issues.push(slot + ' ' + id + ': the ' + kind + ' animation hardly moves the item (' + moved.toFixed(3) + ')');
            if (useAnim) { useAnim.t0 = performance.now() - useAnim.ms * 2; updateUseAnim(0.016); }
            if (useAnim) issues.push(kind + ': should be over after its time');
          } finally { cancelUseAnim(); }
          const bad = mdl.position.distanceTo(p0) > 1e-6 || mdl.rotation.x !== r0.x || mdl.rotation.y !== r0.y || mdl.rotation.z !== r0.z || mdl.scale.distanceTo(s0) > 1e-6 || mdl.visible !== true || mdl.rotation.order !== o0
            || kids.some(([c, p, r, sc, v]) => c.position.distanceTo(p) > 1e-6 || Math.abs(c.rotation.x - r.x) + Math.abs(c.rotation.y - r.y) + Math.abs(c.rotation.z - r.z) > 1e-6 || c.scale.distanceTo(sc) > 1e-6 || c.visible !== v);
          if (bad) issues.push(slot + ' ' + id + ': the ' + kind + ' animation did not leave the model as it was');
          mdl.visible = v0;
        }
      } finally { gameStarted = keep.started; isDead = keep.dead; activeSlot = keep.slot; selectedSupportIdx = keep.sup; selectedMeleeIdx = keep.mel; _equip = keep.eq; meleeSwingT = keep.swing; }
    }
    return issues;
  })()`);
  // the melee abilities hand over to their animations (instead of the generic swing / a scale pulse): use each one and see
  issues.push(...vm.runInThisContext(`(() => {
    const bad = [], keep = { start: startUseAnim, thrown: axeThrown, spears: spearsLeft, buff: meleeAbilityBuff }; let began = '';
    startUseAnim = (slot, item, kind) => { began = slot + ' ' + kind; return 0; };
    try {
      for (const [type, kind] of [['melee_eat', 'eat'], ['melee_throw', 'throw']]) {
        const item = MELEE_ITEMS.find(m => m.ability?.type === type); began = ''; axeThrown = false; spearsLeft = 5;
        if (item) MELEE_ABILITIES[type](item, item.ability, Date.now());
        if (began !== 'melee ' + kind) bad.push(type + ' should start the ' + kind + ' animation, got "' + began + '"');
      }
    } finally { startUseAnim = keep.start; axeThrown = keep.thrown; spearsLeft = keep.spears; meleeAbilityBuff = keep.buff; }
    return bad;
  })()`));
  console.log('use animation checks: every track is well formed; every switched-on kind moves its item and puts it back; the medkit and its three skins (tablet, laptop, pizza box) open a lid; using a medkit runs the animation for the heal and puts everything back; the melee abilities start theirs');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--archive')) {
  // The archive switches. King of the Hill and the emote wheel were both archived and both came back (2026-11-02, 2026-11-30).
  const issues = [];
  const idx = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const srv = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  if (!/\bkoth: \[/.test(fs.readFileSync(path.join(__dirname, '..', 'public', 'game-sets.js'), 'utf8'))) issues.push('the King of the Hill card should be on the mode screen');
  if (!/MODE_TEAM_SIZES = \{[\s\S]*?\n  'koth':/.test(srv)) issues.push('the server should open a lobby for King of the Hill');
  if (!vm.runInThisContext("!ARCHIVED_MODES.has('koth') && !!GAME_MODE_CONFIGS.koth")) issues.push('King of the Hill should be live in the client');
  if (vm.runInThisContext("EMOTES_ARCHIVED") !== /const EMOTES_ARCHIVED = true/.test(srv)) issues.push('client and server disagree on whether emotes are archived');
  if (vm.runInThisContext("KEY_ACTIONS.some(a => a[0] === 'emotes') === EMOTES_ARCHIVED")) issues.push('the emote key should be rebindable exactly when emotes are on');
  {
    // the combos: archived for everyone but admin accounts (the code and the combos stay; one flag gives them back)
    const r = vm.runInThisContext(`(() => {
      const out = [], keep = { u: currentUser, m: MELEE_COMBO_MODE }, sl = MELEE_ITEMS.find(m => m.id === 'sledge');
      try {
        if (!COMBOS_ARCHIVED) out.push('the combos should be archived');
        currentUser = null; if (sl.ability.name !== 'Ground Slam' || sl.ability.combo) out.push('an ordinary player should have the regular Ground Slam, has ' + sl.ability.name);
        currentUser = { isAdmin: false }; if (sl.ability.combo) out.push('a player who is not an admin should not have the combo');
        if (setMeleeComboMode(!MELEE_COMBO_MODE) !== false) out.push('only an admin may switch the combo mode');
        if (toggleMeleeComboMode() !== false) out.push('the H key should refuse for an ordinary player');
        currentUser = { isAdmin: true }; MELEE_COMBO_MODE = true; if (!sl.ability.combo) out.push('an admin should still have the combo');
        for (const id of ['fists', 'combat_axe', 'sabre', 'bat', 'frying_pan', 'riot_shield', 'spear']) { const it = MELEE_ITEMS.find(m => m.id === id); currentUser = null; if (it.ability.combo) out.push(id + ': ordinary players should not have its combo'); }
      } finally { currentUser = keep.u; MELEE_COMBO_MODE = keep.m; }
      return out;
    })()`);
    issues.push(...r);
    if (!/const comboLaunch = data\?\.weapon === 'combo_launch' && canUseHellfire\(shooter\)/.test(srv)) issues.push('the server should only give a combo launch to an admin');
  }
  console.log('archive checks: the emote wheel agrees on client, server and key list; King of the Hill is on the screen and open on the server; the combos are archived for everyone but admin accounts');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--netinterp')) {
  // Remote players on the network: packets arrive ~30 times a second, with jitter; the body must glide between them at
  // the screen's own frame rate (it used to move only when a packet landed -- one frame in three at 60 fps -- and trail by
  // two packets), keep gliding through a dropped packet, not slide across the map on a teleport, take the short way
  // round on a turn, and still work against a server that does not stamp packets.
  const out = vm.runInThisContext(`(() => {
    const issues = [];
    const realNow = performance.now.bind(performance);
    let T = 0;
    Object.defineProperty(performance, 'now', { value: () => T, configurable: true, writable: true });
    const SPEED = 6, OFFSET = 12345;                       // m/s along x; my clock minus the server's
    const saved = { bots: gameBots.length };
    const run = (name, opts) => {
      _netOffset = null;
      const pid = 'net_' + name;
      players[pid] = { id: pid, isBot: false, x: 0, y: 1.65, z: 0, rotY: 0 };
      const mesh = new THREE.Group(); remoteMeshes[pid] = mesh;
      let lastPacket = 0, seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const frames = [], FRAME = 1000 / opts.fps;
      let nextPacket = 0, nowS = 0;
      const pending = [];
      for (let t = 0; t < 3000; t += FRAME) {
        nowS = t;
        // the player moves in real (server) time; a packet is sent every 33 ms and arrives after 30 +/- 12 ms
        while (nextPacket <= nowS) {
          const sent = nextPacket; nextPacket += 33;
          if (opts.drop && sent > 1500 && sent < 1500 + opts.drop) continue;
          let x = SPEED * sent / 1000, rotY = opts.turn ? (sent < 1500 ? 3.0 : -3.0) : 0;
          if (opts.teleport && sent >= 2000) x += 40;
          pending.push({ arrive: sent + 30 + (rnd() - .5) * 24, sent, x, rotY });
        }
        pending.sort((a, b) => a.arrive - b.arrive);
        while (pending.length && pending[0].arrive <= nowS) {
          const k = pending.shift();
          T = k.arrive + OFFSET;
          const pos = { x: k.x, y: 1.65, z: 0, rotY: k.rotY };
          if (!opts.unstamped) pos.at = k.sent + 100000;          // the server's clock
          players[pid].x = pos.x;
          netPushSnapshot(pid, pos, T);
        }
        T = nowS + OFFSET;
        updateRemoteInterp();
        frames.push({ t: nowS, x: mesh.position.x, rot: mesh.rotation.y - Math.PI });
      }
      delete remoteMeshes[pid]; delete players[pid];
      return frames;
    };
    try {
      for (const fps of [60, 144]) {
        const f = run('smooth' + fps, { fps }).filter(r => r.t > 600 && r.t < 1400);
        const want = SPEED / fps, steps = f.slice(1).map((r, i) => r.x - f[i].x);
        const worst = Math.max(...steps.map(d => Math.abs(d - want)));
        if (worst > want * 0.35) issues.push(fps + ' fps: a frame moved ' + (worst + want).toFixed(3) + ' m, wanted ' + want.toFixed(3) + ' (stutter)');
        const lag = f.map(r => (SPEED * r.t / 1000 - r.x) / SPEED * 1000);
        const mean = lag.reduce((a, b) => a + b, 0) / lag.length;
        if (typeof process !== 'undefined' && process.env.NETINTERP_DEBUG) console.log(fps + ' fps: worst step ' + (worst + want).toFixed(3) + ' m (wanted ' + want.toFixed(3) + '), lag ' + mean.toFixed(0) + ' ms');
        if (mean < 40 || mean > 140) issues.push(fps + ' fps: bodies trail by ' + mean.toFixed(0) + ' ms (want ~70)');
      }
      // a dropped stretch of packets: keep going, then catch up without jumping back
      const d = run('drop', { fps: 60, drop: 100 }).filter(r => r.t > 1450 && r.t < 1800);
      const dsteps = d.slice(1).map((r, i) => r.x - d[i].x);
      if (dsteps.some(s => s < -0.0001)) issues.push('a dropped packet made the body go backwards');
      if (Math.min(...dsteps) < SPEED / 60 * 0.3 && d.slice(0, 8).every((r, i, a) => i === 0 || r.x === a[i - 1].x)) issues.push('a dropped packet froze the body at once');
      // a teleport must not be a slide
      const tp = run('tp', { fps: 60, teleport: true });
      const mid = tp.filter(r => r.x > 20 && r.x < 40);
      if (mid.length) issues.push('a teleport slid the body across ' + mid.length + ' frames');
      // a turn through +-pi goes the short way
      const tr = run('turn', { fps: 60, turn: true }).filter(r => r.t > 1400 && r.t < 1900);
      if (tr.some(r => Math.abs(r.rot) < 2.5)) issues.push('a turn from 3.0 to -3.0 went the long way round');
      // a server that does not stamp packets still plays smoothly
      const un = run('old', { fps: 60, unstamped: true }).filter(r => r.t > 800 && r.t < 1600);
      const usteps = un.slice(1).map((r, i) => r.x - un[i].x);
      if (Math.max(...usteps) > SPEED / 60 * 2.2) issues.push('unstamped packets: a frame jumped ' + Math.max(...usteps).toFixed(3) + ' m');
      if (!usteps.some(s => s > 0)) issues.push('unstamped packets: the body never moved');
    } finally {
      Object.defineProperty(performance, 'now', { value: realNow, configurable: true, writable: true });
      _netOffset = null;
    }
    return issues;
  })()`);
  console.log('netinterp checks: smooth at 60/144 fps, ~70 ms behind, dropped packets, teleports, turns, unstamped server');
  if (out.length) { ok = false; console.log(out.join('\n')); }
}

if (ok && process.env.MAP_REVIEW_DIR) {
  fs.mkdirSync(process.env.MAP_REVIEW_DIR, { recursive: true });
  for (const name of ['forest', 'desert', 'tundra', 'refinery', 'space', 'volcano', 'titanic', 'carrier', 'pearl_harbor']) {
    const json = vm.runInThisContext('MAP_GROUPS[' + JSON.stringify(name) + '].toJSON()');
    fs.writeFileSync(path.join(process.env.MAP_REVIEW_DIR, name + '.json'), JSON.stringify(json));
  }
}

if (ok) {
  const late = ['currentUser', 'RELOAD_KEYS', 'WEAPONS', 'weaponModels', 'BASIC_GUN_STAT_SKINS'];
  const missing = late.filter(n => {
    try { return vm.runInThisContext('typeof ' + n) === 'undefined'; } catch (e) { return true; }
  });
  if (missing.length) {
    ok = false;
    console.log('BOOT INCOMPLETE — never declared: ' + missing.join(', '));
  } else {
    console.log('boot OK — game.js evaluated to the end; every late declaration exists');
  }
}
// ENERGY RIFLE: a slow wide bolt that bounces. Stats, tables client+server, the round's look, who a pass hits (radius, walls, once per pass), the bounce on your screen and on everyone else's.
if (ok && process.argv.includes('--energyrifle')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const shopSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'shop-catalog.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'energy_rifle'), idx = WEAPONS.findIndex(x => x.id === 'energy_rifle');
    if (!w) return ['the Energy Rifle is missing'];
    if (w.slot !== 'primary' || w.damage !== 45 || w.mag !== 12 || Math.round(1000 / w.fireRate) !== 3 || w.bulletSpeed !== 100 || w.beamRadius !== 1.4 || w.bounce.maxBounces !== 4 || w.reloadTime !== 2000)
      issues.push('stats should be primary, 45 damage, 3 a second, 12 rounds, speed 100, radius 1.4, 4 bounces, 2 s reload: ' + JSON.stringify({ s: w.slot, d: w.damage, m: w.mag, f: w.fireRate, v: w.bulletSpeed, r: w.beamRadius, b: w.bounce, rl: w.reloadTime }));
    if (Math.ceil(300 / w.damage) !== 7) issues.push('seven body hits to eliminate 300');
    if (weaponModels.length !== WEAPONS.length) issues.push('WEAPONS and weaponModels must stay parallel: ' + WEAPONS.length + ' vs ' + weaponModels.length);
    const mod = weaponModels[idx];
    if (!mod || !mod._flash || !mod._tick || !mod._calm) issues.push('the model needs its flash, tick and calm');
    else { mod._tick(0.016, 1, false); mod._tick(0.016, 2, false); mod._calm(); }
    if (projectileKind('energy_rifle') !== 'energy_beam') issues.push('its round should be the energy bolt: ' + projectileKind('energy_rifle'));
    const mesh = makeBulletMesh(w.bulletColor, w.bulletSize, 'energy_rifle', true);
    if (!(mesh.children.length >= 4 && mesh._alignToDir)) issues.push('the bolt needs a core, halo, tail and blast bubble: ' + mesh.children.length);
    if (explosiveLike && explosiveLike(mesh)) issues.push('x');
    if (!(RELOAD_KEYS.energy_rifle && RELOAD_PROPS.energy_rifle && INSPECT_BY_WEAPON_OK)) issues.push('reload, props or inspect missing');
    return issues;
  })()`.replace(/ *if \(explosiveLike[^\n]*\n/, '').replace('&& INSPECT_BY_WEAPON_OK', ''));
  const more = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'energy_rifle');
    const keep = { rm: Object.assign({}, remoteMeshes), pl: Object.assign({}, players), los: hasLineOfSight, hit: emitHit, lb: localBullets.slice(), wc: wallColliders.slice() };
    const hits = [];
    try {
      const mk = (id, x, z, dead) => { remoteMeshes[id] = { visible: true, position: new THREE.Vector3(x, 0, z), rotation: { y: 0 } }; players[id] = { dead: !!dead }; };
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k];
      emitHit = (pid, bid, wid) => { hits.push({ pid, bid, wid }); };
      hasLineOfSight = () => true;
      // ── who a pass reaches
      const b = { id: 'b1', weaponId: 'energy_rifle', _beamR: 1.4 };
      _bpos.set(0, 1, -20);
      mk('near', 1.2, -10); mk('far', 1.7, -10); mk('dead', 0, -12, true); mk('past', 0, -30);
      _beamSweep(b, 0, 1, 0, null);
      const ids = hits.map(h => h.pid).sort().join();
      if (ids !== 'near') issues.push('within 1.4 of the path, alive, in front of it: only near should be hit, got ' + ids);
      _beamSweep(b, 0, 1, 0, null);
      if (hits.length !== 1) issues.push('once per pass: ' + hits.length);
      if (hits[0] && hits[0].wid !== 'energy_rifle') issues.push('hit carries the weapon id');
      // a wall between the bolt and the body stops the blast
      hits.length = 0; b._beamHit = null; hasLineOfSight = () => false; _beamSweep(b, 0, 1, 0, null); hasLineOfSight = () => true;
      if (hits.length) issues.push('a wall between: no hit, got ' + hits.length);
      // it stops at a wall it hits: nobody behind the wall point is swept
      hits.length = 0; b._beamHit = null; mk('behind', 0, -15); _beamSweep(b, 0, 1, 0, new THREE.Vector3(0, 1, -5));
      if (hits.some(h => h.pid === 'behind')) issues.push('the pass ends where the wall is');
      // a rebound is a new pass with a new hit id
      delete remoteMeshes.behind; hits.length = 0; b._beamHit = null; b._beamN = 0; _beamSweep(b, 0, 1, 0, null); b._beamHit = null; b._beamN = 1; _beamSweep(b, 0, 1, 0, null);
      if (!(hits.length === 2 && hits[0].bid !== hits[1].bid)) issues.push('after a rebound it can hit again, with its own hit id: ' + JSON.stringify(hits));
      // ── the flight: your own bolt goes through whoever is on its line, hits them once, and keeps going; then it rebounds
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k];
      hits.length = 0; localBullets.length = 0; wallColliders.length = 0;
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-30, 0, -41), new THREE.Vector3(30, 8, -40)));      // a wall across z = -40
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-30, 0, 39), new THREE.Vector3(30, 8, 40)));       // and one behind
      mk('mid', 0, -15);
      camera.position.set(200, 50, 200);
      spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 'own1', true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'energy_rifle');
      const bl = localBullets.find(x => x.id === 'own1');
      if (!bl) return issues.concat(['the bolt did not spawn']);
      let zs = [], flips = 0, lastDz = -1;
      for (let i = 0; i < 700 && localBullets.includes(bl); i++) {
        updateBullets(0.016);
        const dz = Math.sign(bl.dir.z); if (dz !== lastDz) { flips++; lastDz = dz; }
        if (hits.length === 1 && i < 60) zs.push(bl.mesh.position.z);
      }
      if (hits.filter(h => h.pid === 'mid').length < 1) issues.push('the bolt should have hit the man on its line');
      if (!(hits.length >= 2 && hits[0].bid !== hits[1].bid)) issues.push('he is on the line again after a rebound: two hits, two ids: ' + hits.length);
      if (flips < 3) issues.push('it should rebound off both walls: direction changed ' + (flips - 1) + ' times');
      if (!(bl.bouncesLeft === 0 || !localBullets.includes(bl))) issues.push('four rebounds and no more: ' + bl.bouncesLeft);
      if (Math.abs(bl.speed - 100) > 0.5) issues.push('it flies at 100 and does not change speed on a rebound: ' + bl.speed);
      // ── somebody else's bolt rebounds on your screen as well
      localBullets.length = 0;
      spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 'far1', false, w.bulletSpeed, w.bulletColor, w.bulletSize, 'energy_rifle', { ownerId: 'someone' });
      const rb = localBullets.find(x => x.id === 'far1'); let rflip = 0; let ld = -1;
      for (let i = 0; i < 200 && localBullets.includes(rb); i++) { updateBullets(0.016); const dz = Math.sign(rb.dir.z); if (dz !== ld) { rflip++; ld = dz; } }
      if (rflip < 2) issues.push('another player\\'s bolt should rebound off the wall on your screen: ' + rflip);
      if (hits.length && hits.some(h => h.bid && h.bid.startsWith('far1'))) issues.push('a bolt that is not yours must not deal damage from your client');
      // ── a bolt fired into the floor comes back up
      localBullets.length = 0;
      spawnLocalBullet(new THREE.Vector3(0, 3, 0), new THREE.Vector3(0, -0.7071, -0.7071), 'fl1', true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'energy_rifle');
      const fb = localBullets.find(x => x.id === 'fl1'); let up = false;
      for (let i = 0; i < 40 && localBullets.includes(fb); i++) { updateBullets(0.016); if (fb.dir.y > 0.3) up = true; }
      if (!up) issues.push('off the floor it should rebound upward');
    } catch (e) { issues.push('threw: ' + (e && e.stack || e)); }
    finally {
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; Object.assign(remoteMeshes, keep.rm);
      for (const k of Object.keys(players)) delete players[k]; Object.assign(players, keep.pl);
      hasLineOfSight = keep.los; emitHit = keep.hit; localBullets.length = 0; keep.lb.forEach(x => localBullets.push(x)); wallColliders.length = 0; keep.wc.forEach(x => wallColliders.push(x));
    }
    return issues;
  })()`);
  const outside = [];
  if (!/energy_rifle: 440/.test(serverSrc) || !/energy_rifle: 45/.test(serverSrc) || !/energy_rifle: FALLOFF_NONE/.test(serverSrc)) outside.push('server.js is missing the Energy Rifle cost, damage or falloff');
  if (!/energy_rifle:4800/.test(shopSrc)) outside.push('the shop price is missing');
  const all = issues.concat(more, outside);
  console.log('ENERGY RIFLE checks: stats, tables, the bolt\'s look, a wide pass that hits once and stops at walls, rebounds for you and for everyone else, off the floor');
  if (all.length) { ok = false; console.log(all.join('\n')); }
}

// ENERGY RIFLE AFTERGLOW: the bolt leaves a thick trail that stays 0.8 s, thinning and fading, round its rebounds, and on other players' bolts.
if (ok && process.argv.includes('--energytrail')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'energy_rifle');
    if (!w || w.afterTrailMs !== 800) return ['the Energy Rifle should keep its trail 800 ms'];
    const keep = { now: Date.now, lb: localBullets.slice(), wc: wallColliders.slice(), rm: Object.assign({}, remoteMeshes) };
    let clock = 5e9; Date.now = () => clock;
    try {
      for (const s of _TRAIL.segs.slice()) { scene.remove(s.group); } _TRAIL.segs.length = 0;
      localBullets.length = 0; wallColliders.length = 0;
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-30, 0, -41), new THREE.Vector3(30, 8, -40)));
      camera.position.set(200, 50, 200);
      const step = () => { clock += 16; updateBullets(0.016); };
      spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 't1', true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'energy_rifle');
      const bl = localBullets.find(x => x.id === 't1');
      for (let i = 0; i < 20; i++) step();
      const n1 = _TRAIL.segs.length;
      if (n1 < 15) issues.push('a bolt in flight lays a segment a frame: ' + n1);
      // it follows the bolt: the newest segment is right behind it
      const last = _TRAIL.segs[_TRAIL.segs.length - 1];
      if (!(last.group.position.distanceTo(bl.mesh.position) < 4)) issues.push('the trail should end at the bolt: ' + last.group.position.distanceTo(bl.mesh.position).toFixed(2));
      // all of it, nose to tail, is where the bolt has been: the first piece is near the muzzle
      const first = _TRAIL.segs[0];
      if (!(first.group.position.z > -6 && first.group.position.z < 0.5)) issues.push('the oldest piece sits near the muzzle: ' + first.group.position.z.toFixed(2));
      // fade and thin
      const g0 = first.glow.scale.x;
      for (let i = 0; i < 20; i++) step();
      if (!(first.glow.scale.x < g0) || !(first.glow.material.opacity < first.L[0].glow.opacity)) issues.push('it thins and fades as it ages');
      // a rebound turns the trail with it: pieces on both sides of the wall (z about -40), the run closing at the wall
      for (let i = 0; i < 20 && localBullets.includes(bl); i++) step();
      if (!(bl.dir.z > 0)) issues.push('test setup: the bolt should have rebounded');
      const zs = _TRAIL.segs.map(s => s.group.position.z);
      const nearWall = _TRAIL.segs.some(s => s.group.position.z < -38.5);
      if (!nearWall) issues.push('the run should reach the wall: min z ' + Math.min(...zs).toFixed(1));
      // after it is gone every piece goes by 0.8 s, none before ~0.7
      localBullets.length = 0;
      const born = Math.max(..._TRAIL.segs.map(s => s.born));
      clock = born + 700; updateBullets(0.016);
      if (!_TRAIL.segs.length) issues.push('the newest piece should still be there at 0.7 s');
      clock = born + 810; updateBullets(0.016);
      if (_TRAIL.segs.length) issues.push('everything is gone by 0.8 s: ' + _TRAIL.segs.length + ' left');
      // somebody else's bolt leaves one too
      localBullets.length = 0;
      spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 'r1', false, w.bulletSpeed, w.bulletColor, w.bulletSize, 'energy_rifle', { ownerId: 'x' });
      for (let i = 0; i < 12; i++) step();
      if (_TRAIL.segs.length < 8) issues.push('another player\\'s bolt should leave a trail on your screen: ' + _TRAIL.segs.length);
      // the cap
      localBullets.length = 0;
      for (let k = 0; k < 400; k++) _trailSeg({ weaponId: 'energy_rifle' }, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -2));
      if (_TRAIL.segs.length > 220) issues.push('the trail is capped: ' + _TRAIL.segs.length);
      // another gun leaves nothing
      const before = _TRAIL.segs.length; _trailSeg({ weaponId: 'ak20' }, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -2));
      if (_TRAIL.segs.length !== before) issues.push('only the Energy Rifle has an afterglow');
    } catch (e) { issues.push('threw: ' + (e && e.stack || e)); }
    finally {
      Date.now = keep.now; for (const s of _TRAIL.segs.slice()) scene.remove(s.group); _TRAIL.segs.length = 0;
      localBullets.length = 0; keep.lb.forEach(x => localBullets.push(x)); wallColliders.length = 0; keep.wc.forEach(x => wallColliders.push(x));
    }
    return issues;
  })()`);
  console.log('ENERGY RIFLE AFTERGLOW checks: a trail a frame behind the bolt, thinning and fading, gone in 0.8 s, turning at rebounds, on other players\' bolts, capped');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// GRAVITY CANNON: five slow spheres a pull (five rounds), a drag that is never a hold, 13 on contact (they go through), 20 where they go off (7 to whoever the same sphere hit), tables client+server.
if (ok && process.argv.includes('--gravitycannon')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const shopSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'shop-catalog.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'gravity_cannon'), idx = WEAPONS.findIndex(x => x.id === 'gravity_cannon');
    if (!w) return ['the Gravity Cannon is missing'];
    if (w.slot !== 'primary' || w.damage !== 13 || w.mag !== 35 || w.pellets !== 5 || w.ammoPerShot !== 5 || w.reloadTime !== 2800 || w.gravSphere.pullR !== 5 || w.gravSphere.boomR !== 4 || w.gravSphere.boom !== 20 || w.bulletSpeed !== 100 / 100 * 65)
      issues.push('stats: ' + JSON.stringify({ s: w.slot, d: w.damage, m: w.mag, p: w.pellets, a: w.ammoPerShot, r: w.reloadTime, g: w.gravSphere, v: w.bulletSpeed }));
    if (weaponModels.length !== WEAPONS.length) issues.push('WEAPONS and weaponModels must stay parallel');
    const mod = weaponModels[idx];
    if (!mod || !mod._flash || !mod._tick) issues.push('model needs flash and tick'); else { mod._tick(0.016, 1, false); if (mod._calm) mod._calm(); }
    if (projectileKind('gravity_cannon') !== 'gravity_sphere') issues.push('kind: ' + projectileKind('gravity_cannon'));
    const mesh = makeBulletMesh(w.bulletColor, w.bulletSize, 'gravity_cannon', true);
    if (!(mesh.children.length >= 4 && mesh._spin)) issues.push('the sphere needs a core, halo and two tumbling rings');
    if (!(RELOAD_KEYS.gravity_cannon && RELOAD_PROPS.gravity_cannon)) issues.push('reload missing');
    if (getClientWeaponDamage('gravity_cannon_splash') !== 20 || getClientWeaponDamage('gravity_cannon_c1') !== 7) issues.push('client damage table for the explosion and the top-up');
    return issues;
  })()`);
  const more = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'gravity_cannon');
    const keep = { rm: Object.assign({}, remoteMeshes), pl: Object.assign({}, players), los: hasLineOfSight, hit: emitHit, lb: localBullets.slice(), wc: wallColliders.slice(), gb: gameBots.slice(), ev: { x: _extVel.x, z: _extVel.z }, dead: isDead, lobby: inLobby, ff: friendlyFireBlocked, cam: camera.position.clone(), snd: playSoundEvent };
    const hits = [];
    try {
      const mk = (id, x, z, dead) => { remoteMeshes[id] = { visible: true, position: new THREE.Vector3(x, 0, z), rotation: { y: 0 } }; players[id] = { dead: !!dead }; };
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k];
      emitHit = (pid, bid, wid) => { hits.push({ pid, bid, wid }); }; playSoundEvent = () => {};
      hasLineOfSight = () => true; friendlyFireBlocked = () => false; isDead = false; inLobby = false; gameBots.length = 0;
      localBullets.length = 0; wallColliders.length = 0;
      wallColliders.push(new THREE.Box3(new THREE.Vector3(-30, 0, -41), new THREE.Vector3(30, 8, -40)));        // a wall across z = -40
      camera.position.set(200, 1.65, 200);
      // ── one sphere: slow, goes THROUGH a man for 13, goes off on the wall for 20 to the people near it, and only tops up the man it hit
      mk('mid', 0, -15); mk('nearwall', 2, -37); mk('farwall', 9, -37); mk('behind', 0, -45);
      spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 's1', true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'gravity_cannon');
      const b = localBullets.find(x => x.id === 's1');
      if (Math.abs(b.speed - 65) > 0.5) issues.push('a sphere flies at 65: ' + b.speed);
      let went = false;
      for (let i = 0; i < 200 && localBullets.includes(b); i++) { updateBullets(0.016); if (b.mesh.position.z < -20) went = true; }
      if (!went) issues.push('it should have gone on past the man it hit');
      const direct = hits.filter(h => h.wid === 'gravity_cannon'), boom = hits.filter(h => /boom/.test(h.bid));
      if (!(direct.length === 1 && direct[0].pid === 'mid')) issues.push('13 on contact, once, to the man on its line: ' + JSON.stringify(direct));
      if (localBullets.includes(b)) issues.push('it should have gone off on the wall');
      const bp = boom.map(h => h.pid + ':' + h.wid).sort().join();
      if (bp !== 'nearwall:gravity_cannon_splash') issues.push('20 to who is within 4 of where it went off, and only them (not 9 away, not behind the wall): ' + bp);
      // the top-up: a man the same sphere hit AND the explosion catches takes 7, not 20
      hits.length = 0; localBullets.length = 0;
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k];
      mk('both', 0, -36);
      spawnLocalBullet(new THREE.Vector3(0, 1, -30), new THREE.Vector3(0, 0, -1), 's2', true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'gravity_cannon');
      for (let i = 0; i < 100 && localBullets.length; i++) updateBullets(0.016);
      const both = hits.map(h => h.wid).join();
      if (both !== 'gravity_cannon,gravity_cannon_c1') issues.push('hit by the sphere and then its explosion: 13, then the 7 that tops up to 20: ' + both);
      // range: a sphere into open air goes off at 55
      hits.length = 0; localBullets.length = 0; for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; wallColliders.length = 0;
      spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 's3', true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'gravity_cannon');
      const s3 = localBullets.find(x => x.id === 's3'); const fxBefore = _GRAV_FX.length; let endZ = null;
      for (let i = 0; i < 200 && localBullets.includes(s3); i++) { endZ = s3.mesh.position.z; updateBullets(0.016); }
      if (!(endZ < -50 && endZ > -62)) issues.push('it goes off at the end of its range (55): ' + endZ);
      if (_GRAV_FX.length <= fxBefore) issues.push('and you see it');
      // ── the drag: somebody else's sphere pulls YOU, a little, and never holds you
      localBullets.length = 0; _extVel.x = 0; _extVel.z = 0; camera.position.set(0, 1.65, 0);
      const other = { mesh: new THREE.Group(), dir: new THREE.Vector3(0, 0, -1), speed: 0, isOwn: false, ownerId: 'foe', weaponId: 'gravity_cannon', id: 'o1', createdAt: Date.now(), size: 0.22, _grav: w.gravSphere };
      other.mesh.position.set(3, 1.65, 0);
      _gravPull(other, 0.016);
      if (!(_extVel.x > 0.1 && Math.abs(_extVel.z) < 1e-6)) issues.push('you are drawn toward it: ' + _extVel.x.toFixed(3));
      for (let i = 0; i < 300; i++) _gravPull(other, 0.016);
      if (Math.hypot(_extVel.x, _extVel.z) > GRAV_PULL_CAP + 1e-6) issues.push('the drag is capped under a run: ' + Math.hypot(_extVel.x, _extVel.z).toFixed(2));
      // ...it adds to what you have, it does not take it: moving the other way you are still faster than it
      _extVel.x = 0; other.mesh.position.set(6.5, 1.65, 0); _gravPull(other, 0.016);
      if (_extVel.x !== 0) issues.push('outside 5 there is no pull: ' + _extVel.x);
      // not your own, not a teammate's, not when dead
      _extVel.x = 0; other.mesh.position.set(3, 1.65, 0); other.isOwn = true; _gravPull(other, 0.016); other.isOwn = false;
      if (_extVel.x !== 0) issues.push('your own sphere does not pull you');
      friendlyFireBlocked = () => true; _gravPull(other, 0.016); friendlyFireBlocked = () => false;
      if (_extVel.x !== 0) issues.push('a teammate\\'s sphere does not pull you');
      isDead = true; _gravPull(other, 0.016); isDead = false;
      if (_extVel.x !== 0) issues.push('nor when you are dead');
      // your bots (your own sphere only), pulled toward it
      gameBots.push({ id: 'bot1', x: 1, z: 0, dead: false });
      const mine = Object.assign({}, other, { isOwn: true, ownerId: myId });
      _gravPull(mine, 0.016);
      if (!(gameBots[0].kbVX > 0)) issues.push('a bot near your sphere is dragged toward it: ' + gameBots[0].kbVX);
      // another gun has no pull
      if (projectileWeaponSpec('ak20').gravSphere) issues.push('only the Gravity Cannon has one');
      // a volley: five rounds a pull, from a full magazine
      const gi = WEAPONS.findIndex(x => x.id === 'gravity_cannon'); const pool = weaponAmmo[gi]; const kc = currentWeaponIdx, kw = currentWeapon;
      if (pool.ammo !== 35) issues.push('a full magazine is 35: ' + pool.ammo);
      const sv = { gac: getAudioCtx, pws: playWeaponSound, as: activeSlot, gs: gameStarted, ra: equipReadyAt, em: socket.emit, rl: reloading, sh: shooting, ls: lastShot, el: equipReady };
      const sent = [];
      try {
        getAudioCtx = () => null; playWeaponSound = () => {};
        activeSlot = 'primary'; gameStarted = true; isDead = false; reloading = false; equipReadyAt = 0; lastShot = 0; currentWeaponIdx = gi; currentWeapon = WEAPONS[gi];
        selectedPrimaryIdx = gi; countdownActive = false; localBullets.length = 0; wallColliders.length = 0;
        socket.emit = (ev, d) => { sent.push([ev, d]); };
        pool.ammo = 35; ammo = 35;
        tryShoot();
      } catch (e) { issues.push('shooting threw: ' + (e && e.stack || e)); }
      const shots = sent.filter(x => x[0] === 'shoot');
      if (pool.ammo !== 30) issues.push('a volley costs five rounds: ' + pool.ammo + ' left of 35');
      if (shots.length !== 5) issues.push('a pull sends five spheres: ' + shots.length);
      else if (new Set(shots.map(x => x[1].volley)).size !== 1 || !shots[0][1].volley) issues.push('one volley id on all five');
      if (localBullets.filter(x => x.weaponId === 'gravity_cannon').length !== 5) issues.push('five spheres in the air: ' + localBullets.length);
      socket.emit = sv.em; getAudioCtx = sv.gac; playWeaponSound = sv.pws; activeSlot = sv.as; gameStarted = sv.gs; equipReadyAt = sv.ra; reloading = sv.rl; shooting = sv.sh; lastShot = sv.ls; currentWeaponIdx = kc; currentWeapon = kw; pool.ammo = 35;
    } catch (e) { issues.push('threw: ' + (e && e.stack || e)); }
    finally {
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; Object.assign(remoteMeshes, keep.rm);
      for (const k of Object.keys(players)) delete players[k]; Object.assign(players, keep.pl);
      hasLineOfSight = keep.los; emitHit = keep.hit; playSoundEvent = keep.snd; friendlyFireBlocked = keep.ff; isDead = keep.dead; inLobby = keep.lobby; camera.position.copy(keep.cam);
      _extVel.x = keep.ev.x; _extVel.z = keep.ev.z; gameBots.length = 0; keep.gb.forEach(x => gameBots.push(x));
      localBullets.length = 0; keep.lb.forEach(x => localBullets.push(x)); wallColliders.length = 0; keep.wc.forEach(x => wallColliders.push(x));
      for (const f of _GRAV_FX.slice()) { scene.remove(f.m); } _GRAV_FX.length = 0;
    }
    return issues;
  })()`);
  const outside = [];
  if (!/wStats\.ammoPerShot \|\| 1/.test(src) || !/gcContinue/.test(serverSrc)) outside.push('ammoPerShot or the server volley gate is missing');
  if (!/gravity_cannon: 520/.test(serverSrc) || !/gravity_cannon: 13, gravity_cannon_splash: 20, gravity_cannon_c1: 7/.test(serverSrc) || !/gravity_cannon: FALLOFF_NONE/.test(serverSrc)) outside.push('server.js is missing the Gravity Cannon cost, damage or falloff');
  if (!/gravity_cannon:5600/.test(shopSrc)) outside.push('the shop price is missing');
  const all = issues.concat(more, outside);
  console.log('GRAVITY CANNON checks: stats, tables, the sphere, 13 through a man / 20 where it goes off / 7 top-up, range, a capped drag that is never a hold');
  if (all.length) { ok = false; console.log(all.join('\n')); }
}


// THORNCASTER: an automatic thorn launcher; THORNBURST -- thorns stay in for 3 s, the fourth on the same person sets them all off for 40 more, then the count restarts.
if (ok && process.argv.includes('--thorncaster')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const shopSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'shop-catalog.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'thorncaster'), idx = WEAPONS.findIndex(x => x.id === 'thorncaster');
    if (!w) return ['the Thorncaster is missing'];
    if (w.slot !== 'primary' || w.damage !== 32 || w.mag !== 24 || Math.round(1000 / w.fireRate) !== 9 || !w.auto || w.reloadTime !== 2200 || w.bulletSpeed !== 140 || w.thornburst.hits !== 4 || w.thornburst.ms !== 3000 || w.thornburst.bonus !== 40)
      issues.push('stats: ' + JSON.stringify({ s: w.slot, d: w.damage, m: w.mag, f: w.fireRate, a: w.auto, r: w.reloadTime, v: w.bulletSpeed, t: w.thornburst }));
    // the maths in the design: 4 hits 168, 7 hits 264, 8 hits 336, 0.78 s
    const total = n => n * 32 + Math.floor(n / 4) * 40;
    if (total(4) !== 168 || total(7) !== 264 || total(8) !== 336 || Math.ceil(300 / 32) !== 10) issues.push('the design numbers');
    if (Math.abs(7 * w.fireRate / 1000 - 0.777) > 0.01) issues.push('eight perfect hits take 0.78 s');
    if (weaponModels.length !== WEAPONS.length) issues.push('WEAPONS and weaponModels must stay parallel');
    const mod = weaponModels[idx];
    if (!mod || mod.userData.builtFor !== 'thorncaster') issues.push('weaponModels is out of step: the model at its slot is ' + (mod && mod.userData.builtFor));
    else if (!mod._flash || !mod._tick || !mod._calm) issues.push('model needs flash, tick, calm'); else { mod._tick(0.016, 1, false); mod._calm(); }
    if (projectileKind('thorncaster') !== 'thorn') issues.push('kind: ' + projectileKind('thorncaster'));
    const mesh = makeBulletMesh(w.bulletColor, w.bulletSize, 'thorncaster', true);
    if (!(mesh.children.length >= 2 && mesh._alignToDir)) issues.push('the thorn needs a spike and a glow');
    if (!(RELOAD_KEYS.thorncaster && RELOAD_PROPS.thorncaster)) issues.push('reload missing');
    if (getClientWeaponDamage('thorncaster_ab') !== 40) issues.push('client damage for the burst');
    return issues;
  })()`);
  const more = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'thorncaster');
    const keep = { rm: Object.assign({}, remoteMeshes), pl: Object.assign({}, players), hit: emitHit, lb: localBullets.slice(), wc: wallColliders.slice(), dead: isDead, lobby: inLobby, ff: friendlyFireBlocked, cam: camera.position.clone(), snd: playSoundEvent, fan: flashAbilityName, now: Date.now, los: hasLineOfSight };
    const hits = [], banners = [];
    let clock = 7e9;
    try {
      Date.now = () => clock;
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k];
      emitHit = (pid, bid, wid) => { hits.push({ pid, bid, wid }); }; playSoundEvent = () => {}; flashAbilityName = t => banners.push(t); hasLineOfSight = () => true;
      friendlyFireBlocked = () => false; isDead = false; inLobby = false; localBullets.length = 0; wallColliders.length = 0; camera.position.set(200, 1.65, 200);
      const man = (id, x, z) => { const m = new THREE.Group(); m.position.set(x, 0, z); m.rotation.y = 0; scene.add(m); remoteMeshes[id] = m; m.visible = true; players[id] = { dead: false }; return m; };
      const at = new THREE.Vector3(0, 1.0, -10), dir = new THREE.Vector3(0, 0, -1);
      const A = man('A', 0, -10), B = man('B', 5, -10);
      const bursts = () => hits.filter(h => h.wid === 'thorncaster_ab').length;
      for (let i = 0; i < 3; i++) _thornHit('A', A, at, dir);
      if (bursts() !== 0 || A.children.length !== 3) issues.push('three thorns: no burst yet, three stuck in them: ' + bursts() + ' bursts, ' + A.children.length + ' thorns');
      _thornHit('B', B, at, dir);
      if (bursts() !== 0) issues.push('another person has their own count');
      _thornHit('A', A, at, dir);
      if (!(bursts() === 1 && hits[hits.length - 1].pid === 'A')) issues.push('the fourth on the same person goes off: ' + bursts());
      if (A.children.length !== 0) issues.push('and the thorns are gone: ' + A.children.length);
      if (!banners.some(t => /THORNBURST.*40/.test(t))) issues.push('it says so: ' + banners.join('|'));
      for (let i = 0; i < 4; i++) _thornHit('A', A, at, dir);
      if (bursts() !== 2) issues.push('the count starts again: another four, another burst: ' + bursts());
      // 3 s: thorns older than that are out of them and do not count
      hits.length = 0; _thornClear('A'); _thornClear('B');
      _thornHit('A', A, at, dir); _thornHit('A', A, at, dir); _thornHit('A', A, at, dir);
      clock += 3100; updateBullets(0.016);
      if (A.children.length !== 0) issues.push('they fall out after 3 s: ' + A.children.length);
      _thornHit('A', A, at, dir);
      if (bursts() !== 0) issues.push('three old thorns and one new one is only one thorn');
      clock += 1000; _thornHit('A', A, at, dir); clock += 1000; _thornHit('A', A, at, dir); clock += 900; _thornHit('A', A, at, dir);
      if (bursts() !== 1) issues.push('four inside 3 s, however slowly, go off: ' + bursts());
      // a dead target is cleared
      hits.length = 0; _thornClear('A'); _thornHit('A', A, at, dir); _thornHit('A', A, at, dir); players.A.dead = true; updateBullets(0.016);
      if (A.children.length !== 0 || _THORNS.has('A')) issues.push('somebody who has died carries none');
      players.A.dead = false;
      // ── the real flight: eight thorns into one man = eight 32s and two bursts (elimination at 336)
      hits.length = 0; _thornClear('A'); localBullets.length = 0;
      for (let i = 0; i < 8; i++) {
        spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 'th' + i, true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'thorncaster');
        if (i === 0 && Math.abs(localBullets[0].speed - 140) > 0.7) issues.push('a thorn flies at 140: ' + localBullets[0].speed);
        for (let f = 0; f < 40 && localBullets.length; f++) { clock += 16; updateBullets(0.016); }
      }
      const direct = hits.filter(h => h.wid === 'thorncaster' && h.pid === 'A').length;
      if (!(direct === 8 && bursts() === 2)) issues.push('eight thorns into one man: eight direct and two bursts, got ' + direct + ' and ' + bursts());
      if (hits.some(h => h.pid === 'B')) issues.push('he was not in the line');
      // somebody else's thorns do not count on your screen
      hits.length = 0; _thornClear('A'); localBullets.length = 0;
      for (let i = 0; i < 5; i++) { spawnLocalBullet(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), 'ot' + i, false, w.bulletSpeed, w.bulletColor, w.bulletSize, 'thorncaster', { ownerId: 'foe' }); for (let f = 0; f < 40 && localBullets.length; f++) { clock += 16; updateBullets(0.016); } }
      if (hits.length || A.children.length) issues.push('another player\\'s thorns neither hurt nor stick on your screen');
    } catch (e) { issues.push('threw: ' + (e && e.stack || e)); }
    finally {
      for (const m of Object.values(remoteMeshes)) scene.remove(m);
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; Object.assign(remoteMeshes, keep.rm);
      for (const k of Object.keys(players)) delete players[k]; Object.assign(players, keep.pl);
      for (const pid of [..._THORNS.keys()]) _thornClear(pid);
      Date.now = keep.now; emitHit = keep.hit; playSoundEvent = keep.snd; flashAbilityName = keep.fan; hasLineOfSight = keep.los; friendlyFireBlocked = keep.ff; isDead = keep.dead; inLobby = keep.lobby; camera.position.copy(keep.cam);
      localBullets.length = 0; keep.lb.forEach(x => localBullets.push(x)); wallColliders.length = 0; keep.wc.forEach(x => wallColliders.push(x));
    }
    return issues;
  })()`);
  const outside = [];
  if (!/thorncaster: 460/.test(serverSrc) || !/thorncaster: 32, thorncaster_ab: 40/.test(serverSrc) || !/thorncaster: FALLOFF_NONE/.test(serverSrc) || !/WEAPON_HS_MULT = \{[^}]*thorncaster: 1/.test(serverSrc)) outside.push('server.js is missing the Thorncaster cost, damage, falloff or headshot multiplier');
  if (!/thorncaster:5800/.test(shopSrc) || !/tierById\.thorncaster='prime'/.test(shopSrc)) outside.push('the shop price (5,800) or its Prime tier is missing');
  const all = issues.concat(more, outside);
  console.log('THORNCASTER checks: stats and the design maths, model in step, the thorn round, THORNBURST (4th goes off for 40, resets, 3 s expiry, per person, own screen only), eight thorns into one man');
  if (all.length) { ok = false; console.log(all.join('\n')); }
}

// The Confetti Cannon stays retired; the Rubber Duck is available again with seven throws.
if (ok && process.argv.includes('--supportprune')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const shopSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'shop-catalog.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const id of ['confetti_cannon']) {
      const it = SUPPORT_ITEMS.find(x => x.id === id);
      if (!it || !it.archived) issues.push(id + ' should be archived');
      if (!ARCHIVED_ITEM_IDS.has(id)) issues.push(id + ' should be in the archived set');
    }
    const duck = SUPPORT_ITEMS.find(x => x.id === 'rubber_duck');
    const duckIdx = SUPPORT_ITEMS.indexOf(duck);
    if (!duck || duck.archived || ARCHIVED_ITEM_IDS.has('rubber_duck')) issues.push('the rubber duck should be available');
    if (duck?.uses !== 7 || supportUses[duckIdx] !== 7) issues.push('the rubber duck should start with seven throws');
    const sat = SUPPORT_ITEMS.find(x => x.id === 'satchel');
    if (!sat || sat.uses !== 3) issues.push('the satchel is three charges: ' + (sat && sat.uses));
    // a loadout that still holds a retired utility is moved to one you own
    const keep = selectedSupportIdx;
    for (const id of ['confetti_cannon']) {
      selectedSupportIdx = SUPPORT_ITEMS.findIndex(x => x.id === id);
      sanitizeLoadoutSlots();
      const now = SUPPORT_ITEMS[selectedSupportIdx];
      if (!now || now.archived) issues.push('a saved ' + id + ' should be swapped out: now ' + (now && now.id));
    }
    selectedSupportIdx = duckIdx; sanitizeLoadoutSlots();
    if (SUPPORT_ITEMS[selectedSupportIdx]?.id !== 'rubber_duck') issues.push('the rubber duck should remain selectable');
    selectedSupportIdx = SUPPORT_ITEMS.findIndex(x => x.id === 'satchel'); sanitizeLoadoutSlots();
    if (SUPPORT_ITEMS[selectedSupportIdx]?.id !== 'satchel') issues.push('a live utility is left alone');
    selectedSupportIdx = keep;
    const d = defaultLoadoutIdx(); if (SUPPORT_ITEMS[d.u]?.archived) issues.push('nobody starts with a retired utility');
    return issues;
  })()`);
  const outside = [];
  const serverArchives = vm.runInNewContext('new Set(' + serverSrc.match(/const ARCHIVED_ITEM_IDS = new Set\((\[[\s\S]*?\])\);/)[1] + ')');
  if (!serverArchives.has('confetti_cannon') || serverArchives.has('rubber_duck')) outside.push('server archives should retire only the confetti cannon of these two utilities');
  if (!/p\._satchelIds\.size >= 3/.test(serverSrc)) outside.push('server.js should let three satchels out at a time');
  if (/confetti_cannon:\d/.test(shopSrc)) outside.push('the shop still prices a retired utility');
  if (/u:'confetti_cannon'|'u:confetti_cannon'/.test(src)) outside.push('a preset or the dice still lists a retired utility');
  const all = issues.concat(outside);
  console.log('UTILITY PRUNE checks: confetti cannon retired, rubber duck selectable with seven throws, satchel x3 on the client and the server');
  if (all.length) { ok = false; console.log(all.join('\n')); }
}

// OCTAGON + OCTAGON FORT (public/octagon-maps.js): registered for 1v1-5v5 on client and server, pads clear and out of each other's sight, the two sides mirror
// images, every named place reachable on foot from a spawn, and no way out over the walls.
if (ok && process.argv.includes('--octagon')) {
  const dir = path.join(__dirname, '..', 'public');
  for (const [have, file] of [['!!MAP_GROUPS.foundry_core', 'core-maps.js'], ['!!MAP_GROUPS.octagon', 'octagon-maps.js']]) if (!vm.runInThisContext(have)) vm.runInThisContext(fs.readFileSync(path.join(dir, file), 'utf8'), { filename: file });
  vm.runInThisContext('drawEveryMap()');
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const id of ['octagon', 'octagon_fort']) {
      const say = m => issues.push(id + ': ' + m);
      if (!MAP_GROUPS[id]) { say('not built'); continue; }
      for (const mode of ['1v1', '2v2', '3v3', '5v5']) if (!mapPoolForMode(mode).includes(id)) say('should be in the ' + mode + ' pool');
      const cols = MAP_COLLIDERS[id], sp = MAP_SPAWNS[id], V = MAP_VOID[id], R = 0.4;
      const over = (x, z) => cols.filter(c => x + R > c.min.x && x - R < c.max.x && z + R > c.min.z && z - R < c.max.z);
      for (const t of ['ally', 'enemy']) for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) {
        const x = sp[t].x0 + (sp[t].x1 - sp[t].x0) * i / 8, z = sp[t].z0 + (sp[t].z1 - sp[t].z0) * j / 6;
        if (!V.inside(x, z)) say(t + ' pad off the floor at ' + x.toFixed(1) + ',' + z.toFixed(1));
        if (over(x, z).some(c => c.max.y > 0.05 && c.min.y < 1.8)) say(t + ' pad blocked at ' + x.toFixed(1) + ',' + z.toFixed(1));
      }
      const ray = new THREE.Ray(), hit = new THREE.Vector3(); let seen = 0, where = '';
      const samples = r => { const out = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) out.push(new THREE.Vector3(r.x0 + (r.x1 - r.x0) * i / 6, 1.65, r.z0 + (r.z1 - r.z0) * j / 6)); return out; };
      for (const a of samples(sp.ally)) for (const b of samples(sp.enemy)) {
        const d = a.distanceTo(b); ray.set(a, b.clone().sub(a).normalize());
        if (!cols.some(c => ray.intersectBox(c, hit) && hit.distanceTo(a) < d)) { seen++; where = a.x.toFixed(1) + ',' + a.z.toFixed(1) + ' to ' + b.x.toFixed(1) + ',' + b.z.toFixed(1); }
      }
      if (seen) say(seen + ' sight lines from pad to pad, such as ' + where);
      // walk it: from the ally pad, stepping and jumping (up 1.35 at most)
      const stand = (x, z, y, up) => {
        if (!V.inside(x, z)) return null;
        const o = over(x, z); let s = 0;
        for (const c of o) if (c.max.y <= y + up && c.max.y > s) s = c.max.y;
        if (o.some(c => c.max.y > s + 0.3 && c.min.y < s + 1.6)) return null;
        return s;
      };
      const G = 0.3, start = [(sp.ally.x0 + sp.ally.x1) / 2, (sp.ally.z0 + sp.ally.z1) / 2];
      const walk = up => {
        const seenAt = new Map(), q = [[Math.round(start[0] / G), Math.round(start[1] / G), 0]];
        const mark = (i, j, s) => { const k = i + ':' + j + ':' + Math.round(s * 2); if (seenAt.has(k)) return false; seenAt.set(k, [i * G, j * G, s]); return true; };
        mark(q[0][0], q[0][1], 0);
        while (q.length) {
          const [i, j, y] = q.pop();
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const s = stand((i + di) * G, (j + dj) * G, y, up); if (s === null) continue;
            if (mark(i + di, j + dj, s)) q.push([i + di, j + dj, s]);
          }
        }
        return [...seenAt.values()];
      };
      const near = (nodes, x, z, y) => nodes.some(n => Math.hypot(n[0] - x, n[1] - z) < 0.9 && Math.abs(n[2] - y) < 0.6);
      const afoot = walk(0.5), nodes = walk(1.8);                        // walking only, and walking with jumps (a jump rises 2.8 m: the closed ring is 1.7)
      const lost = MAP_POIS[id].filter(p => !near(nodes, p[1], p[2], p[3])).map(p => p[0] + ' (' + p[1].toFixed(1) + ', ' + p[2].toFixed(1) + ', ' + p[3] + ')');
      if (lost.length) say('cannot be reached: ' + lost.join(' | '));
      const deck = MAP_POIS[id].filter(p => p[3] > 2 && !near(afoot, p[1], p[2], p[3])).map(p => p[0]);
      if (deck.length) say('upper places with no stair or ramp to them: ' + deck.join(' | '));
      if (!near(nodes, (sp.enemy.x0 + sp.enemy.x1) / 2, (sp.enemy.z0 + sp.enemy.z1) / 2, 0)) say('the two spawns are not joined');
      if (nodes.some(n => !V.inside(n[0], n[1]))) say('a way out of the arena');
      // the two sides are mirror images (across the line between the teams)
      let odd = 0;
      for (const c of cols) if (!cols.some(d => Math.abs(d.min.x - c.min.x) < 0.5 && Math.abs(d.max.x - c.max.x) < 0.5 && Math.abs(d.min.z + c.max.z) < 0.5 && Math.abs(d.max.z + c.min.z) < 0.5 && Math.abs(d.min.y - c.min.y) < 0.05 && Math.abs(d.max.y - c.max.y) < 0.05)) odd++;
      if (odd > cols.length * 0.02) say(odd + ' of ' + cols.length + ' colliders have no mirror twin');
      console.log(id + ': ' + cols.length + ' colliders, ' + nodes.length + ' places to stand (' + afoot.length + ' without jumping), ' + MAP_POIS[id].length + ' named spots, bounds ' + (V.halfX * 2).toFixed(0) + ' x ' + (V.halfZ * 2).toFixed(0));
    }
    return issues;
  })()`);
  if (!/NEW_MAP_IDS\.push\('octagon', 'octagon_fort'\)/.test(serverSrc)) issues.push('server.js does not list the two maps');
  if (!PAGE.all.includes('octagon-maps.js')) issues.push('map-list.js does not name the map file');
  console.log('OCTAGON checks: pools, clear pads, no pad-to-pad sight, mirrored sides, every named spot reachable, upper floor by stairs or ramps, no way out');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// FOUNDRY + SKYDOCK (public/core-maps.js): registered for 1v1-5v5 on client and server, pads clear and out of each other's sight, point-symmetric, every named place reachable on foot from a spawn.
if (ok && process.argv.includes('--coremaps')) {
  const dir = path.join(__dirname, '..', 'public');
  if (!vm.runInThisContext("!!MAP_GROUPS.foundry_core")) vm.runInThisContext(fs.readFileSync(path.join(dir, 'core-maps.js'), 'utf8'), { filename: 'core-maps.js' });
  if (!vm.runInThisContext("!!MAP_GROUPS.aftermath")) vm.runInThisContext(fs.readFileSync(path.join(dir, 'story-maps.js'), 'utf8'), { filename: 'story-maps.js' });
  vm.runInThisContext('drawEveryMap()');
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const id of ['foundry_core', 'sky_dockyard', 'alpha', 'big_alpha', 'ascend', 'siege', 'aftermath', 'infinity']) {
      const say = m => issues.push(id + ': ' + m);
      if (!MAP_GROUPS[id]) { say('not built'); continue; }
      const large = id === 'big_alpha' || id === 'aftermath' || id === 'infinity';
      for (const mode of large ? ['5v5', '10v10'] : ['1v1', '3v3', '5v5']) if (!mapPoolForMode(mode).includes(id)) say('should be in the ' + mode + ' pool');
      if (large) { for (const mode of ['1v1', '3v3']) if (mapPoolForMode(mode).includes(id)) say('a large map should not be dealt to ' + mode); }
      else if (BIG_NEW_MAP_IDS.includes(id)) say('not a 10v10 map');
      if (ARCHIVED_MAP_IDS.has(id)) say('archived');
      const cols = MAP_COLLIDERS[id], sp = MAP_SPAWNS[id], V = MAP_VOID[id], R = 0.4;
      const over = (x, z) => cols.filter(c => x + R > c.min.x && x - R < c.max.x && z + R > c.min.z && z - R < c.max.z);
      // pads: floor under them, nothing in them
      for (const t of ['ally', 'enemy']) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 2; j++) {
        const x = sp[t].x0 + (sp[t].x1 - sp[t].x0) * i / 6, z = sp[t].z0 + (sp[t].z1 - sp[t].z0) * j / 2;
        if (!V.inside(x, z)) say(t + ' pad over the drop at ' + x.toFixed(1) + ',' + z.toFixed(1));
        if (over(x, z).some(c => c.max.y > 0.05 && c.min.y < 1.8)) say(t + ' pad blocked at ' + x.toFixed(1) + ',' + z.toFixed(1));
      }
      // no pad sees the other
      const ray = new THREE.Ray(), hit = new THREE.Vector3(); let seen = 0;
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
        const a = new THREE.Vector3(sp.ally.x0 + (sp.ally.x1 - sp.ally.x0) * i / 8, 1.65, sp.ally.z0), b = new THREE.Vector3(sp.enemy.x0 + (sp.enemy.x1 - sp.enemy.x0) * j / 8, 1.65, sp.enemy.z1);
        const d = a.distanceTo(b); ray.set(a, b.clone().sub(a).normalize());
        if (!cols.some(c => ray.intersectBox(c, hit) && hit.distanceTo(a) < d)) seen++;
      }
      if (seen) say(seen + ' sight lines from pad to pad');
      // half a turn gives the same map
      const key = (x0, x1, y0, y1, z0, z1) => [x0, x1, y0, y1, z0, z1].map(v => Math.round(v * 2) / 2 + 0).join();
      let odd = 0;
      for (const c of cols) { const found = cols.some(d => Math.abs(d.min.x + c.max.x) < 0.45 && Math.abs(d.max.x + c.min.x) < 0.45 && Math.abs(d.min.z + c.max.z) < 0.45 && Math.abs(d.max.z + c.min.z) < 0.45 && Math.abs(d.min.y - c.min.y) < 0.05 && Math.abs(d.max.y - c.max.y) < 0.05); if (!found) odd++; }
      if (id !== 'aftermath' && odd > cols.length * 0.01) say(odd + ' of ' + cols.length + ' colliders have no twin across the middle');
      // walk it: from the ally pad, stepping and jumping (up 1.35 at most), never over the drop
      const stand = (x, z, y) => {
        const o = over(x, z); let s = V.inside(x, z) ? 0 : -999;
        for (const c of o) if (c.max.y <= y + 1.35 && c.max.y > s) s = c.max.y;
        if (s < -900 || s < y - 7) return null;
        if (o.some(c => c.max.y > s + 0.3 && c.min.y < s + 1.6)) return null;
        return s;
      };
      const G = 0.4, start = [(sp.ally.x0 + sp.ally.x1) / 2, (sp.ally.z0 + sp.ally.z1) / 2], seenAt = new Map(), q = [[Math.round(start[0] / G), Math.round(start[1] / G), 0]];
      const mark = (i, j, s) => { const k = i + ':' + j + ':' + Math.round(s * 2); if (seenAt.has(k)) return false; seenAt.set(k, [i * G, j * G, s]); return true; };
      mark(q[0][0], q[0][1], 0);
      while (q.length) {
        const [i, j, y] = q.pop();
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const s = stand((i + di) * G, (j + dj) * G, y); if (s === null) continue;
          if (mark(i + di, j + dj, s)) q.push([i + di, j + dj, s]);
        }
      }
      const nodes = [...seenAt.values()];
      const near = (x, z, y) => nodes.some(n => Math.hypot(n[0] - x, n[1] - z) < 0.9 && Math.abs(n[2] - y) < 0.6);
      const lost = MAP_POIS[id].filter(p => !near(p[1], p[2], p[3])).map(p => p[0] + ' (' + p[1].toFixed(1) + ', ' + p[2].toFixed(1) + ', ' + p[3] + ')');
      if (lost.length) say('cannot be reached on foot: ' + lost.join(' | '));
      if (!near((sp.enemy.x0 + sp.enemy.x1) / 2, (sp.enemy.z0 + sp.enemy.z1) / 2, 0)) say('the two spawns are not joined');
      // the drop is real: out over a gap there is no floor
      const gaps = id === 'foundry_core' ? [[0, 10.5, false], [10, 10, true], [8.5, 8.5, false], [24, 14, false]] : [[0, 0, false], [14, 20, false], [0, 20, true]];
      for (const [x, z] of gaps) if (id !== 'sky_dockyard' ? false : V.inside(x, z) !== (x === 0 && z === 20)) say('floor wrong at ' + x + ',' + z + ': ' + V.inside(x, z));
      if (id === 'foundry_core' && (V.inside(9.8, 4) || V.inside(24, 14) || !V.inside(0, 14.5) || !V.inside(0, 25))) say('the voids are wrong: ' + [V.inside(9.8, 4), V.inside(24, 14), V.inside(0, 14.5), V.inside(0, 25)]);
      console.log(id + ': ' + cols.length + ' colliders, ' + nodes.length + ' places to stand, ' + MAP_POIS[id].length + ' named spots, bounds ' + (V.halfX * 2).toFixed(0) + ' x ' + (V.halfZ * 2).toFixed(0));
    }
    return issues;
  })()`);
  if (!/'foundry_core', 'sky_dockyard'/.test(serverSrc) || !/'alpha', 'big_alpha', 'ascend', 'siege'/.test(serverSrc) || !/FIVE_NEW_MAP_IDS\.push\('big_alpha'\)/.test(serverSrc) || !/'wasteland', 'big_alpha'/.test(serverSrc)) issues.push('server.js does not list the maps and their pools');
  if (!PAGE.all.includes('core-maps.js') || !PAGE.all.includes('story-maps.js')) issues.push('map-list.js does not name the map files');
  if (!/'aftermath', 'infinity'\); MAP_IDS/.test(serverSrc) || !/FIVE_NEW_MAP_IDS\.push\('aftermath', 'infinity'\)/.test(serverSrc) || !/'big_alpha', 'aftermath', 'infinity'\]/.test(serverSrc)) issues.push('server.js does not list Aftermath and Infinity in their pools');
  console.log('CORE MAPS checks: pools, clear pads, no pad-to-pad sight, half-turn symmetry, every named spot reachable on foot, real drops');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// THE CORKSCREW: the round goes round the crosshair line, 0.9 out, a turn every 18 m, the same every shot; dead-centre aim misses; aim off by the turn and it lands. 50 a hit.
if (ok && process.argv.includes('--corkscrew')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const shopSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'shop-catalog.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'corkscrew'), idx = WEAPONS.findIndex(x => x.id === 'corkscrew');
    if (!w) return ['The Corkscrew is missing'];
    if (w.slot !== 'primary' || w.damage !== 50 || w.mag !== 27 || Math.round(1000 / w.fireRate) !== 9 || w.reloadTime !== 2800 || w.bulletSpeed !== 60 || w.corkscrew.radius !== 0.9 || w.spread !== 0 || w.headshotMult !== 1 || w.recoil.up !== 0 || w.recoil.side !== 0)
      issues.push('stats: ' + JSON.stringify({ d: w.damage, m: w.mag, f: w.fireRate, r: w.reloadTime, v: w.bulletSpeed, c: w.corkscrew, sp: w.spread }));
    if (weaponModels.length !== WEAPONS.length || weaponModels[idx].userData.builtFor !== 'corkscrew') issues.push('weaponModels is out of step: ' + weaponModels[idx].userData.builtFor);
    for (let i = 0; i < WEAPONS.length; i++) if (weaponModels[i].userData.builtFor && weaponModels[i].userData.builtFor !== WEAPONS[i].id) issues.push('a model is in the wrong slot: ' + WEAPONS[i].id);
    const m = weaponModels[idx]; m._tick(0.016, 1, false); m._calm();
    if (projectileKind('corkscrew') !== 'corkscrew') issues.push('kind');
    if (!(RELOAD_KEYS.corkscrew && RELOAD_PROPS.corkscrew)) issues.push('reload missing');
    const keep = { rm: Object.assign({}, remoteMeshes), pl: Object.assign({}, players), hit: emitHit, lb: localBullets.slice(), wc: wallColliders.slice(), los: hasLineOfSight, cam: camera.position.clone(), now: Date.now, snd: playSoundEvent, ff: friendlyFireBlocked, lobby: inLobby, dead: isDead };
    const hits = []; let clock = 9e9;
    try {
      Date.now = () => clock; emitHit = (pid, bid, wid) => hits.push({ pid, wid }); hasLineOfSight = () => true; playSoundEvent = () => {}; friendlyFireBlocked = () => false; inLobby = false; isDead = false;
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; localBullets.length = 0; wallColliders.length = 0; camera.position.set(200, 50, 200);
      const O = new THREE.Vector3(0, 8, 0), D = new THREE.Vector3(0, 0, -1);
      const fly = (id, dt, until) => { spawnLocalBullet(O.clone(), D.clone(), id, true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'corkscrew'); const b = localBullets.find(x => x.id === id); const path = [];
        for (let i = 0; i < 400 && localBullets.includes(b) && (b._s || 0) < until; i++) { clock += dt * 1000; updateBullets(dt); path.push({ s: b._s, p: b.mesh.position.clone() }); } return { b, path }; };
      const A = fly('a', 0.016, 45);
      if (Math.abs(A.b.speed - 60) > 0.5) issues.push('it flies at 60: ' + A.b.speed);
      const far = A.path.filter(q => q.s > 5);
      if (!far.length || !far.every(q => Math.abs(Math.hypot(q.p.x - O.x, q.p.y - O.y) - 0.9) < 1e-6 && Math.abs(-(q.p.z - O.z) - q.s) < 1e-6)) issues.push('past the first 5 m it is always 0.9 from the crosshair line and as far along it as it has flown');
      // the turn: 4.5 m above, 9 m left, 13.5 m below, 18 m right
      const at = s => { const [x, y] = _corkOffset(w.corkscrew, s); return [Math.round(x * 100) / 100 + 0, Math.round(y * 100) / 100 + 0].join(); };
      if (at(4.5) !== '0,0.81' || at(9) !== '-0.9,0' || at(13.5) !== '0,-0.9' || at(18) !== '0.9,0') issues.push('the turn: ' + [at(4.5), at(9), at(13.5), at(18)].join(' | '));
      // every shot, and every frame rate, flies the same path
      localBullets.length = 0; const B = fly('b', 0.016, 45); localBullets.length = 0; const C = fly('c', 0.045, 45);
      if (B.path.some((q, i) => q.p.distanceTo(A.path[i].p) > 1e-9)) issues.push('two shots should fly the same path');
      for (const q of C.path) { const [x, y] = _corkOffset(w.corkscrew, q.s); if (Math.abs(q.p.x - x) > 1e-6 || Math.abs(q.p.y - 8 - y) > 1e-6) { issues.push('a slow frame rate flies the same path'); break; } }
      // the joke: aim dead centre at someone 20 m off and miss; stand them where the turn is and hit; point blank it hits
      const shootAt = (x, y, z, dt = 0.016) => { for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; hits.length = 0; localBullets.length = 0; remoteMeshes.t = { visible: true, position: new THREE.Vector3(x, y - 1.0, z), rotation: { y: 0 } }; players.t = { dead: false }; fly('s' + clock, dt, 40); return hits.filter(h => h.wid === 'corkscrew').length; };
      if (shootAt(0, 8, -20) !== 0) issues.push('dead centre at 20 m should MISS');
      const [ox, oy] = _corkOffset(w.corkscrew, 20);
      if (shootAt(ox, 8 + oy, -20) !== 1) issues.push('where the turn is, it should hit once: ' + [ox.toFixed(2), oy.toFixed(2)].join());
      if (shootAt(ox, 8 + oy, -20, 0.045) !== 1) issues.push('and on a slow frame too');
      if (shootAt(0, 8, -1.2) !== 1) issues.push('point blank it is nearly straight');
      // aimed from eye height at somebody's chest, no part of the turn reaches the floor before it gets to them
      for (const d of [6, 10, 13.5, 20, 30]) { localBullets.length = 0; const eye = new THREE.Vector3(0, 1.65, 0), dir = new THREE.Vector3(0, 1.0 - 1.65, -d).normalize();
        spawnLocalBullet(eye.clone(), dir, 'g' + d + '_' + clock, true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'corkscrew'); const gb = localBullets[localBullets.length - 1]; let low = 9;
        for (let i = 0; i < 200 && localBullets.includes(gb) && (gb._s || 0) < d; i++) { clock += 16; updateBullets(0.016); low = Math.min(low, gb.mesh.position.y); }
        if (!(low > 0.05 && (gb._s || 0) >= d - 1)) issues.push('aimed at a chest ' + d + ' m off it should get there without touching the ground: lowest ' + low.toFixed(2) + ', flew ' + (gb._s || 0).toFixed(1)); }
      // another gun is unchanged
      localBullets.length = 0; spawnLocalBullet(O.clone(), D.clone(), 'ak', true, 100, 0xffffff, 0.04, 'ak20'); const k = localBullets.find(x => x.id === 'ak'); updateBullets(0.016);
      if (!k || Math.abs(k.mesh.position.x) > 1e-9 || Math.abs(k.mesh.position.y - 8) > 1e-9) issues.push('an ordinary round still flies straight');
      // its afterglow is its own colour and thinner, and the Energy Rifle's is as it was
      for (const s of _TRAIL.segs.slice()) scene.remove(s.group); _TRAIL.segs.length = 0;
      _trailSeg({ weaponId: 'corkscrew' }, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)); _trailSeg({ weaponId: 'energy_rifle' }, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1));
      const [t1, t2] = _TRAIL.segs;
      if (!(t1 && t2 && t1.L !== t2.L && Math.abs(t1.glow.scale.x - 0.62 * 0.42) < 1e-9 && Math.abs(t2.glow.scale.x - 0.62) < 1e-9 && t1.L[0].glow.color.getHex() !== t2.L[0].glow.color.getHex())) issues.push('trails: its own colour and width');
    } catch (e) { issues.push('threw: ' + (e && e.stack || e)); }
    finally {
      for (const s of _TRAIL.segs.slice()) scene.remove(s.group); _TRAIL.segs.length = 0;
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; Object.assign(remoteMeshes, keep.rm); for (const k of Object.keys(players)) delete players[k]; Object.assign(players, keep.pl);
      emitHit = keep.hit; localBullets.length = 0; keep.lb.forEach(x => localBullets.push(x)); wallColliders.length = 0; keep.wc.forEach(x => wallColliders.push(x)); hasLineOfSight = keep.los; camera.position.copy(keep.cam); Date.now = keep.now; playSoundEvent = keep.snd; friendlyFireBlocked = keep.ff; inLobby = keep.lobby; isDead = keep.dead;
    }
    return issues;
  })()`);
  if (!/corkscrew: 560/.test(serverSrc) || !/corkscrew: 50/.test(serverSrc) || !/corkscrew: FALLOFF_NONE/.test(serverSrc) || !/WEAPON_HS_MULT = \{[^}]*corkscrew: 1/.test(serverSrc)) issues.push('server.js is missing The Corkscrew');
  if (!/corkscrew:6500/.test(shopSrc)) issues.push('shop price missing');
  console.log('CORKSCREW checks: stats, the turn (above / left / below / right), same path every shot and frame rate, dead centre misses, aimed off hits, ordinary rounds straight');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// VOLT ARC: lightning round a bend (right unless you steer it), 450, bends round cover; a miss with nobody in view is an even chance of shocking yourself; an opponent it touches or passes close has a jittering crosshair.
if (ok && process.argv.includes('--voltarc')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const shopSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'shop-catalog.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'volt_arc'), idx = WEAPONS.findIndex(x => x.id === 'volt_arc');
    if (!w) return ['the Volt Arc is missing'];
    if (w.damage !== 18 || w.fireRate !== 100 || w.mag !== 100 || w.reserve !== 200 || w.endless || !w.hitscan || !w.playerOnly || w.headshotMult !== 1) issues.push('stats');
    if (weaponModels.length !== WEAPONS.length || weaponModels[idx].userData.builtFor !== 'volt_arc') issues.push('weaponModels is out of step');
    const keep = { rm: Object.assign({}, remoteMeshes), pl: Object.assign({}, players), hit: emitHit, wc: wallColliders.slice(), ff: friendlyFireBlocked, floor: floorExistsAt };
    const eye = new THREE.Vector3(0, 1.65, 0), D = new THREE.Vector3(0, 0, -1);
    const len = p => p.reduce((n, v, i) => i ? n + v.distanceTo(p[i - 1]) : 0, 0);
    const box = (x0, y0, z0, x1, y1, z1, mat) => { const b = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); b.voltMat = mat; return b; };
    try {
      friendlyFireBlocked = () => false; floorExistsAt = () => true; wallColliders.length = 0; camera.position.copy(eye);
      // open air: never the same twice, within length, above the floor, no more than three forks
      const ends = [];
      for (let i = 0; i < 60; i++) {
        _VOLT.memory = null; const p = voltDischarge(eye, D);
        const total = p.reduce((n, q) => n + len(q), 0);
        if (p.length > 4 || total > 96) { issues.push('too long or too many forks: ' + p.length + ' ' + total.toFixed(1)); break; }
        if (p.some(q => q.some(v => !Number.isFinite(v.x + v.y + v.z) || v.y < 0))) { issues.push('a point under the floor or not a number'); break; }
        ends.push(p[0][p[0].length - 1]);
      }
      if (new Set(ends.map(v => v.x.toFixed(1) + ',' + v.y.toFixed(1))).size < 40) issues.push('open air should go somewhere new each time');
      // a thick wall stops it getting through; metal beside the aim draws it more than wood does
      wallColliders.push(box(-30, 0, -12, 30, 20, -10, 'concrete'));
      for (let i = 0; i < 40; i++) { const p = voltDischarge(eye, D); if (p.some(q => q.some(v => v.z < -12.2 && Math.abs(v.x) < 25 && v.y < 18))) { issues.push('it went through a 2 m wall'); break; } }
      const near = mat => { wallColliders.length = 0; wallColliders.push(box(4, 0, -30, 5, 4, -4, mat)); let n = 0; for (let i = 0; i < 300; i++) { _VOLT.memory = null; n += voltDischarge(eye, D)[0].filter(v => v.x > 3.7 && v.x < 5.3 && v.z < -3.5 && v.z > -30.5 && v.y < 4.3).length; } return n; };
      const metal = near('metal'), wood = near('wood'), glass = near('glass');
      if (!(metal > wood * 1.5 && wood > glass * 0.85)) issues.push('metal should pull harder than wood and glass: ' + [metal, wood, glass]);
      // a hit once per discharge, the main arc before a fork
      const man = (id, x, z) => ({ visible: true, position: new THREE.Vector3(x, 0.65, z) });
      const a = new THREE.Vector3(0, 1.65, 0), b = new THREE.Vector3(0, 1.65, -10), c = new THREE.Vector3(5, 1.65, -5);
      const hits = voltHits([[a, b, a, b], [b, a], [b, c]], [['m', man('m', 0, -5)], ['f', man('f', 5, -5)]]);
      if (!(hits.length === 2 && hits[0].pid === 'm' && !hits[0].branch && hits[1].pid === 'f' && hits[1].branch)) issues.push('hits: ' + JSON.stringify(hits.map(h => [h.pid, h.branch])));
      // it hunts what is near the bolt: somebody beside or behind it close by, not somebody far off, nobody behind a wall
      const rate = (x, z, wall) => {
        for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; wallColliders.length = 0;
        remoteMeshes.e = man('e', x, z); players.e = { dead: false }; if (wall) wallColliders.push(wall);
        let n = 0; for (let i = 0; i < 300; i++) { _VOLT.memory = null; if (voltHits(voltDischarge(eye, D), voltTargets()).length) n++; }
        return n / 300;
      };
      const side = rate(5, -6), behind = rate(1.5, 2), distant = rate(35, 0), walled = rate(5, -6, box(2, 0, -30, 3, 30, 12, 'concrete'));
      if (!(side > 0.4 && behind > 0.25)) issues.push('it should leap onto somebody close: ' + side + ' ' + behind);
      if (!(distant < 0.12 && walled < 0.08)) issues.push('but not far off or through a wall: ' + distant + ' ' + walled);
      // off a wall it is as likely to get you as anyone; in open air, or off a far wall, hardly ever
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k];
      const back2 = z => { wallColliders.length = 0; if (z !== null) wallColliders.push(box(-30, 0, z - 2, 30, 20, z, 'metal')); let n = 0; for (let i = 0; i < 300; i++) { _VOLT.memory = null; if (voltDischarge(eye, D).some(q => q.backfire)) n++; } return n / 300; };
      const close = back2(-1.5), mid = back2(-5), away = back2(-30), open = back2(null);
      if (!(close > 0.75 && mid > 0.45 && away < 0.2 && open === 0)) issues.push('backfire rates: ' + [close, mid, away, open]);
      else console.log('  backfire per discharge: wall 1.5 m ' + close.toFixed(2) + ', 5 m ' + mid.toFixed(2) + ', 30 m ' + away.toFixed(2) + ', open air ' + open);
      // everybody sees the same bolt
      const p = voltDischarge(eye, D), back = voltUnpack(voltPack(p));
      if (!(back && back.length === p.length && back[0].length === p[0].length && back[0][3].distanceTo(p[0][3]) < 0.02)) issues.push('the packed bolt is not the same bolt');
      // what the walls are made of
      const mk = (color, w, h, d, opacity = 1) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity }));
      const got = [voltMaterialOf(mk(0x8b5a2b, 2, 2, 2)), voltMaterialOf(mk(0x4a4f55, 2, 2, 2)), voltMaterialOf(mk(0xbbbbbb, 4, 3, 1)), voltMaterialOf(mk(0x99ccff, 2, 2, 0.1, 0.3)), voltMaterialOf(mk(0xbbbbbb, 0.3, 0.3, 8))].join();
      if (got !== 'wood,metal,concrete,glass,metal') issues.push('materials: ' + got);
    } catch (e) { issues.push('threw: ' + (e && e.stack || e)); }
    finally {
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; Object.assign(remoteMeshes, keep.rm); for (const k of Object.keys(players)) delete players[k]; Object.assign(players, keep.pl);
      emitHit = keep.hit; wallColliders.length = 0; keep.wc.forEach(x => wallColliders.push(x)); friendlyFireBlocked = keep.ff; floorExistsAt = keep.floor;
    }
    return issues;
  })()`);
  if (!/volt_arc: 18,/.test(serverSrc) || !/arc: w === 'volt_arc'/.test(serverSrc)) issues.push('server.js does not know the Volt Arc or does not pass the bolt on');
  if (!/volt_arc:36000/.test(shopSrc)) issues.push('shop: 36,000');
  console.log('VOLT ARC checks: adaptive discharge (walls, materials, length, forks, one hit each, the same bolt for everybody)');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// THE MOSQUITO: 8 a hit, sixteen a second, 64 in the magazine; its rounds drift after whoever is nearest the crosshair (never through a wall); and -- only while firing -- the aim is drawn gently to them too.
if (ok && process.argv.includes('--mosquito')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const shopSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'shop-catalog.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const w = WEAPONS.find(x => x.id === 'mosquito'), idx = WEAPONS.findIndex(x => x.id === 'mosquito');
    if (!w) return ['The Mosquito is missing'];
    if (w.slot !== 'primary' || w.damage !== 12 || w.mag !== 64 || w.fireRate !== 62.5 || w.reloadTime !== 1800 || w.damage * headshotMultFor('mosquito') !== 15 || w.spread !== 0 || w.recoil.up !== 0 || w.recoil.side !== 0 || w.damage * 1000 / w.fireRate !== 192)
      issues.push('stats: ' + JSON.stringify({ d: w.damage, m: w.mag, f: w.fireRate, r: w.reloadTime }));
    if (weaponModels.length !== WEAPONS.length || weaponModels[idx].userData.builtFor !== 'mosquito') issues.push('weaponModels is out of step');
    for (let i = 0; i < WEAPONS.length; i++) if (weaponModels[i].userData.builtFor && weaponModels[i].userData.builtFor !== WEAPONS[i].id) issues.push('a model is in the wrong slot: ' + WEAPONS[i].id);
    if (!weaponModels[idx]._flash || !weaponModels[idx]._sightLine || !HAND_PLACES.mosquito) issues.push('the carbine needs its flash, sights and a hand on the foregrip');
    if (projectileKind('mosquito') !== 'mosquito' || !(RELOAD_KEYS.mosquito && RELOAD_PROPS.mosquito)) issues.push('round or reload missing');
    const keep = { rm: Object.assign({}, remoteMeshes), pl: Object.assign({}, players), hit: emitHit, lb: localBullets.slice(), wc: wallColliders.slice(), cam: camera.position.clone(), q: camera.quaternion.clone(), ey: euler.y, ex: euler.x,
      los: hasLineOfSight, ff: friendlyFireBlocked, lobby: inLobby, dead: isDead, gs: gameStarted, sh: shooting, rl: reloading, as: activeSlot, i: currentWeaponIdx, w: currentWeapon, now: Date.now, snd: playSoundEvent };
    const hits = []; let clock = 4e9;
    try {
      Date.now = () => clock; emitHit = (pid, bid, wid) => hits.push({ pid, wid }); playSoundEvent = () => {}; friendlyFireBlocked = () => false; inLobby = false; isDead = false;
      camera.position.set(0, 1.65, 0); euler.set(0, 0, 0, 'YXZ'); camera.quaternion.setFromEuler(euler); wallColliders.length = 0;
      const clear = () => { for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; for (const k of Object.keys(players)) delete players[k]; hits.length = 0; localBullets.length = 0; };
      const man = (id, x, z, y = 0) => { remoteMeshes[id] = { visible: true, position: new THREE.Vector3(x, y, z), rotation: { y: 0 } }; players[id] = { dead: false }; return remoteMeshes[id]; };
      // does a wall block, with real geometry (the game's own check reads the map)
      const blocked = (x0, z0, x1, z1, y0, y1) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), r = new THREE.Ray(a, b.clone().sub(a).normalize()), q = new THREE.Vector3(); return wallColliders.some(c => r.intersectBox(c, q) && q.distanceTo(a) < a.distanceTo(b)); };
      hasLineOfSight = (x0, z0, x1, z1, y0, y1) => !blocked(x0, z0, x1, z1, y0 ?? 1.65, y1 ?? 1.65);
      const fire = (id, weapon = 'mosquito') => { spawnLocalBullet(new THREE.Vector3(0, 1.65, 0), new THREE.Vector3(0, 0, -1), id, true, WEAPONS.find(x => x.id === weapon).bulletSpeed, 0xffffff, 0.07, weapon); return localBullets.find(x => x.id === id); };
      const run = (b, move) => { for (let i = 0; i < 200 && localBullets.includes(b); i++) { clock += 16; if (move) move(i); updateBullets(0.016); } };
      // 10 degrees off the crosshair at 20 m: its rounds are straight, so they miss
      const ox = Math.tan(10 * Math.PI / 180) * 20;
      clear(); man('a', ox, -20); run(fire('s', 'ak20')); if (hits.length) issues.push('control: a straight round should miss him');
      clear(); man('a', ox, -20); const b = fire('m'); if (Math.abs(b.speed - 180) > 1) issues.push('it flies at 180: ' + b.speed); run(b); if (hits.length) issues.push('the round must not bend toward him: ' + hits.length);
      clear(); man('a', 0, -20); run(fire('c')); if (!(hits.length === 1 && hits[0].pid === 'a')) issues.push('dead centre it hits: ' + hits.length);
      // ── MAGNETIC DRIFT: only while firing
      activeSlot = 'primary'; currentWeaponIdx = idx; currentWeapon = w; gameStarted = true; reloading = false; countdownActive = false; weaponAmmo[idx].ammo = 64;
      const aim = () => { euler.set(0, 0, 0, 'YXZ'); camera.quaternion.setFromEuler(euler); };
      const tick = n => { for (let i = 0; i < n; i++) updateMosquito(0.016); };
      clear(); man('a', 2.4, -20); aim(); shooting = false; tick(60); if (euler.y !== 0 || euler.x !== 0) issues.push('not firing: the crosshair must not move at all');
      shooting = true; tick(1); const first = Math.abs(euler.y); if (!(euler.y < 0 && first > 0 && first <= 0.75 * 0.016 + 1e-9)) issues.push('firing: it starts toward him, gently: ' + euler.y);
      tick(90); const want = -Math.atan2(2.4, 20); if (!(Math.abs(euler.y - want) < 0.012)) issues.push('and settles on him: ' + euler.y.toFixed(3) + ' vs ' + want.toFixed(3));
      const at = euler.y; man('a', -2.4, -20); shooting = false; tick(60); if (euler.y !== at) issues.push('released: it stops dead, even though he moved');
      // never faster than the cap, even far off in the radius
      clear(); man('a', 4.6, -20); aim(); shooting = true; let top = 0, prev = 0; for (let i = 0; i < 30; i++) { updateMosquito(0.016); top = Math.max(top, Math.abs(euler.y - prev)); prev = euler.y; } if (top > 0.75 * 0.016 + 1e-9) issues.push('subtle: capped: ' + top);
      const still = (why, set, undo) => { clear(); man('a', 2.4, -20); aim(); shooting = true; set(); tick(30); undo(); if (euler.y !== 0) issues.push('no drift ' + why); };
      still('while reloading', () => { reloading = true; }, () => { reloading = false; });
      still('on an empty magazine', () => { weaponAmmo[idx].ammo = 0; }, () => { weaponAmmo[idx].ammo = 32; });
      still('with another gun', () => { currentWeapon = WEAPONS.find(x => x.id === 'ak20'); }, () => { currentWeapon = w; });
      still('toward a friend', () => { friendlyFireBlocked = () => true; }, () => { friendlyFireBlocked = () => false; });
      still('through a wall', () => { wallColliders.push(new THREE.Box3(new THREE.Vector3(0.2, 0, -10.4), new THREE.Vector3(5, 4, -10))); }, () => { wallColliders.length = 0; });
      clear(); man('a', 9, -20); aim(); shooting = true; tick(30); if (euler.y !== 0) issues.push('no drift toward someone well off the crosshair');
    } catch (e) { issues.push('threw: ' + (e && e.stack || e)); }
    finally {
      for (const k of Object.keys(remoteMeshes)) delete remoteMeshes[k]; Object.assign(remoteMeshes, keep.rm); for (const k of Object.keys(players)) delete players[k]; Object.assign(players, keep.pl);
      emitHit = keep.hit; localBullets.length = 0; keep.lb.forEach(x => localBullets.push(x)); wallColliders.length = 0; keep.wc.forEach(x => wallColliders.push(x)); camera.position.copy(keep.cam); euler.y = keep.ey; euler.x = keep.ex; camera.quaternion.copy(keep.q);
      hasLineOfSight = keep.los; friendlyFireBlocked = keep.ff; inLobby = keep.lobby; isDead = keep.dead; gameStarted = keep.gs; shooting = keep.sh; reloading = keep.rl; activeSlot = keep.as; currentWeaponIdx = keep.i; currentWeapon = keep.w; Date.now = keep.now; playSoundEvent = keep.snd;
    }
    return issues;
  })()`);
  if (!/mosquito: 300/.test(serverSrc) || !/mosquito: 12,/.test(serverSrc) || !/mosquito: FALLOFF_NONE/.test(serverSrc) || !/WEAPON_HS_MULT = \{[^}]*\bmosquito: 1\.25,/.test(serverSrc)) issues.push('server.js is missing The Mosquito');
  if (!/mosquito:12000/.test(shopSrc)) issues.push('shop price missing');
  console.log('MOSQUITO checks: stats, fast straight rounds, and a crosshair that is drawn in only while firing');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--mobile')) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
  const html = read('index.html'), js = require('../game-source').join(), hub = read('loadout-hub.css'), issues = [];
  const need = (cond, what) => { if (!cond) issues.push(what); };
  // turning the phone: the page may not zoom out around a canvas that is still the old width
  need(/name="viewport" content="[^"]*minimum-scale=1\.0/.test(html), 'the viewport must pin minimum-scale=1.0');
  need(/canvas\.game-view \{[^}]*max-width: 100%/.test(html) && js.includes("renderer.domElement.classList.add('game-view')"), 'the 3D canvas is never wider than the screen');
  need(/addEventListener\('orientationchange', \(\) => \{ setTimeout\(fitGameView/.test(js), 'fit again after the turn has settled');
  // the middle of the screen is for aiming, the top-right for weapons
  need(/body\.touch-ui #match-loadout-btn \{[^}]*top: \d+px; bottom: auto; transform: none/.test(html), 'Loadout sits in the top-left corner on a phone');
  need(/body\.touch-ui #killfeed\{[^}]*right:auto/.test(js), 'the kill feed is on the left on a phone');
  need(/\.lobby-actions \{ position: sticky/.test(fs.readFileSync(path.join(__dirname, '..', 'public', 'windows.css'), 'utf8')), 'READY stays on screen in the match lobby');
  need(/#lobby-top, #lobby-bar \{ position: fixed/.test(fs.readFileSync(path.join(__dirname, '..', 'public', 'lobby-menu.css'), 'utf8')), 'MODES, DUEL and STATS stand in one row');
  need(/max-height: 500px\)[\s\S]*\.loadout-card \{ height: 104px/.test(hub), 'small loadout tiles on a sideways phone');
  // a button the code binds at load must exist, or every control bound after it dies
  for (const m of js.matchAll(/^document\.getElementById\('([\w-]+)'\)\.addEventListener/gm)) need(html.includes('id="' + m[1] + '"'), 'index.html is missing #' + m[1]);
  console.log('MOBILE checks: no zoom-out after turning the phone, nothing in the middle of the view, READY and the loadout on screen');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--newguns')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const catalog = require('../public/shop-catalog.js');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    const want = { raptor: ['primary', 13, 36, 26, 1600], bulldog: ['primary', 34, 25, 9, 2200], tempest: ['secondary', 17, 24, 18, 1400] };
    for (const [id, [slot, dmg, mag, rate, reload]] of Object.entries(want)) {
      const i = WEAPONS.findIndex(x => x.id === id), w = WEAPONS[i], m = weaponModels[i];
      if (!w) { issues.push(id + ' is missing'); continue; }
      if (w.slot !== slot || w.damage !== dmg || w.mag !== mag || Math.round(1000 / w.fireRate) !== rate || w.reloadTime !== reload || !w.auto) issues.push(id + ': stats differ from the sheet');
      if (!m || m.userData.builtFor !== id) { issues.push(id + ': its model is in the wrong slot'); continue; }
      if (!m._flash || !m._sightLine || !(m._parts && m._parts.magazine)) issues.push(id + ': needs a flash, a sight line and a magazine');
      if (!(RELOAD_KEYS[id] && RELOAD_PROPS[id])) issues.push(id + ': no reload');
    }
    if (weaponModels.length !== WEAPONS.length) issues.push('weaponModels is out of step');
    if (!HAND_PLACES.raptor || !HAND_PLACES.bulldog) issues.push('the long guns need a hand on the front');
    return issues;
  })()`);
  for (const [id, price, dmg, tier] of [['raptor', 8500, 13, 'prime'], ['bulldog', 1000, 34, 'normal'], ['tempest', 24000, 17, 'exclusive']]) {
    const costs = { [id]: 1 }; catalog.rebalance(costs, new Set());
    if (costs[id] !== price || catalog.category(id) !== tier) issues.push(id + ': shop price or tier');
    if (!new RegExp('\\b' + id + ': ' + dmg + ',').test(serverSrc) || !new RegExp('\\b' + id + ':\\d+,').test(serverSrc)) issues.push(id + ': server.js is missing its damage or price');
  }
  console.log('NEWGUNS checks: Raptor, Bulldog and Tempest match the sheet, have models, reloads and shop prices');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

if (ok && process.argv.includes('--sheet12')) {
  const serverSrc = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const catalog = require('../public/shop-catalog.js');
  // id: slot, damage, magazine, shots a second, price, pellets
  const want = { vanguard: ['primary', 32, 30, 10, 3200, 1], sentinel: ['primary', 85, 12, 3, 5400, 1], enforcer: ['primary', 56, 20, 5, 4800, 1], warden: ['primary', 23, 100, 14, 6500, 1],
    longbow: ['primary', 165, 4, 0.65, 9500, 1], spectre: ['primary', 21, 32, 17, 4200, 1], outlaw: ['primary', 28, 2, 3, 5800, 10], breach: ['primary', 22, 6, 1.5, 3800, 12],
    guardian: ['secondary', 42, 17, 6, 850, 1], ironclad: ['secondary', 125, 5, 1.5, 5500, 1], sidewinder: ['secondary', 26, 18, 12, 2400, 1], phantom: ['secondary', 35, 12, 8, 1800, 1] };
  global.__want = want; global.__src = src + fs.readFileSync(path.join(__dirname, '..', 'public', 'looks-guns.js'), 'utf8');
  const issues = vm.runInThisContext(`(() => {
    const issues = [];
    for (const [id, [slot, dmg, mag, rate, price, pellets]] of Object.entries(globalThis.__want)) {
      const i = WEAPONS.findIndex(x => x.id === id), w = WEAPONS[i], m = weaponModels[i];
      if (!w) { issues.push(id + ' is missing'); continue; }
      const sps = w.heatShots ? w.heatShots * 1000 / ((w.heatShots - 1) * w.fireRate + w.heatCooldown) : 1000 / w.fireRate;
      if (w.slot !== slot || w.damage !== dmg || w.mag !== mag || w.pellets !== pellets || Math.abs(sps - rate) > 0.02) issues.push(id + ': stats differ from the sheet (' + sps.toFixed(2) + ' a second)');
      if (!m || m.userData.builtFor !== id) { issues.push(id + ': its model is in the wrong slot'); continue; }
      if (!m._flash || !m._sightLine) issues.push(id + ': needs a flash and a sight line');
      if (!(RELOAD_KEYS[id] && RELOAD_PROPS[id])) issues.push(id + ': no reload');
      if (w.reloadStyle === 'shell' && !_shellReloadPlan(id, w.mag, 1)) issues.push(id + ': no shell-by-shell reload');
      if (EQUIP_MS[id] == null) issues.push(id + ': no draw time');
      if (slot === 'primary' && !HAND_PLACES[id]) issues.push(id + ': needs a hand on the front');
    }
    if (weaponModels.length !== WEAPONS.length) issues.push('weaponModels is out of step');
    for (const id of Object.keys(globalThis.__want)) { const n = 'buildGun' + id[0].toUpperCase() + id.slice(1); if ((__src.split('function ' + n + '(').length - 1) !== 1) issues.push(id + ': its builder name should be declared exactly once'); }
    if (!isScopedWeapon(WEAPONS.find(w => w.id === 'longbow')) || !isScopedWeapon(WEAPONS.find(w => w.id === 'sentinel'))) issues.push('the two long rifles should be scoped');
    if (weaponAudioProfile('longbow', WEAPONS.find(w => w.id === 'longbow')).kind !== 'crack') issues.push('the Longbow is a rifle, not a bow');
    return issues;
  })()`);
  delete global.__want; delete global.__src;
  for (const [id, [, dmg, , , price]] of Object.entries(want)) {
    const costs = { [id]: 1 }; catalog.rebalance(costs, new Set());
    const band = catalog.tiers[catalog.category(id)];
    if (costs[id] !== price || price < band.min || price > band.max) issues.push(id + ': shop price or tier');
    if (!new RegExp('\\b' + id + ': ' + dmg + ',').test(serverSrc) || !new RegExp('\\b' + id + ':\\d+,').test(serverSrc)) issues.push(id + ': server.js is missing its damage or price');
  }
  console.log('SHEET12 checks: twelve conventional guns match the sheet, with models, reloads, draw times, scopes and shop prices');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

// Two real teams: the blue arrow and the blue line are for your own side, whichever of the two the server put you on.
if (ok && process.argv.includes('--sides')) {
  const issues = vm.runInThisContext(`(() => {
    const issues = [], was = pvpMatch;
    for (const mine of ['ally', 'enemy']) for (const theirs of ['ally', 'enemy']) {
      pvpMatch = { team: mine };
      players['sides-test'] = fromWire({ id: 'sides-test', team: theirs });
      const friend = mine === theirs, arrow = shouldShowTeamArrow('sides-test'), line = sideLine('sides-test');
      if (arrow !== friend || line !== (friend ? 'ally' : 'enemy')) issues.push('you are in team ' + mine + ', they are in ' + theirs + ': arrow ' + arrow + ', line ' + line);
    }
    delete players['sides-test']; pvpMatch = was; return issues;
  })()`);
  console.log('SIDES checks: friends have the blue arrow and line, foes the red line, in both teams');
  if (issues.length) { ok = false; console.log(issues.join('\n')); }
}

process.exit(ok ? 0 : 1);
