// ═══ 🎛 PRESETS & DISPLAY ═══════════════════════════════════════════════════════════════════════════════
// Settings change how the game is SHOWN to you, never how strong you are: field of view, resolution, frame rate, brightness, shadows, how much the screen
// shakes, how loud it is. Nothing here touches damage, accuracy, recoil, movement or what an enemy can do. Everything is clamped to a range that cannot
// remove cover or hide a player. Presets set the look-and-feel values together; "Custom" is whatever you last saved.
const DISPLAY_DEFAULTS = { fov: 75, resScale: 1, fpsCap: 0, brightness: 1, shadows: true, cameraShake: 1, screenFx: 1, weatherFx: true, hyperrealistic: false, perfOverlay: false };
const DISPLAY_PRESETS = {
  competitive: { ...DISPLAY_DEFAULTS, fov: 90, brightness: 1.1, shadows: false, cameraShake: 0.25, screenFx: 0.5, weatherFx: false, perfOverlay: true },
  highvis:     { ...DISPLAY_DEFAULTS, fov: 90, brightness: 1.2, cameraShake: 0, screenFx: 0.25, weatherFx: false },
  cinematic:   { ...DISPLAY_DEFAULTS, fov: 80, fpsCap: 60 },
};
const DISPLAY_KEYS = Object.keys(DISPLAY_DEFAULTS);
const DISPLAY_LIMITS = { fov: [60, 110], resScale: [0.5, 1], fpsCap: [0, 240], brightness: [0.8, 1.3], cameraShake: [0, 1.5], screenFx: [0, 1.5], masterVol: [0, 1], lookSens: [0.3, 2.5] };
const _dClamp = (k, v) => { const L = DISPLAY_LIMITS[k]; v = Number(v); if (!Number.isFinite(v)) return DISPLAY_DEFAULTS[k] ?? 1; return L ? Math.max(L[0], Math.min(L[1], v)) : v; };
function baseFOV() { return _dClamp('fov', GAMEPLAY_SETTINGS.fov); }                       // what the camera's field of view rests at (aiming and sliding move it from here)
let _fpsCapMs = 0, _lastCapFrame = 0;
function applyDisplaySettings() {
  const S = GAMEPLAY_SETTINGS;
  _fpsCapMs = _dClamp('fpsCap', S.fpsCap) > 0 ? 1000 / _dClamp('fpsCap', S.fpsCap) : 0;
  const ratio = Math.min(window.devicePixelRatio || 1, 2) * _dClamp('resScale', S.resScale);
  if (Math.abs(renderer.getPixelRatio() - ratio) > 0.001) { renderer.setPixelRatio(ratio); renderer.setSize(window.innerWidth, window.innerHeight); }
  const b = _dClamp('brightness', S.brightness);
  renderer.domElement.style.filter = Math.abs(b - 1) < 0.001 ? '' : 'brightness(' + b + ')';
  const sh = S.shadows !== false;
  if (renderer.shadowMap.enabled !== sh) {
    renderer.shadowMap.enabled = sh;
    scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
  }
  if (!isADS) targetFOV = baseFOV();
  applyMasterVolume();
  if (!S.perfOverlay && _perf.el) _perf.el.style.display = 'none';
}
// 📈 PERFORMANCE: frame time, FPS, and the round trip to the server, so a settings problem and a connection problem look different.
const _perf = { el: null, txt: null, cv: null, ft: new Float32Array(120), n: 0, last: 0, lastDraw: 0, lastPing: 0, ping: null, pings: [], hist: [], got: 0, sent: 0 };
function _perfEl() {
  if (_perf.el) return _perf.el;
  const el = document.createElement('div'); el.id = 'perf-overlay'; el.setAttribute('data-no-i18n', '');
  el.innerHTML = '<div class="pf-t"></div><canvas class="pf-g" width="120" height="30"></canvas>';
  document.body.appendChild(el);
  _perf.el = el; _perf.txt = el.querySelector('.pf-t'); _perf.cv = el.querySelector('.pf-g');
  return el;
}
function _pingServer() {
  if (typeof socket === 'undefined' || !socket.connected) { _perf.ping = null; return; }
  const t0 = performance.now(); let done = false; _perf.sent++;
  const to = setTimeout(() => { if (!done) { _perf.hist.push(1); if (_perf.hist.length > 20) _perf.hist.shift(); } }, 2500);
  socket.emit('pingCheck', () => {
    done = true; clearTimeout(to); _perf.got++;
    const rtt = performance.now() - t0; _perf.ping = rtt; _perf.pings.push(rtt); if (_perf.pings.length > 10) _perf.pings.shift();
    _perf.hist.push(0); if (_perf.hist.length > 20) _perf.hist.shift();
  });
}
function updatePerfOverlay(now) {
  if (!GAMEPLAY_SETTINGS.perfOverlay) { _perf.last = now; return; }
  const el = _perfEl(); el.style.display = 'block';
  const ms = _perf.last ? now - _perf.last : 16.7; _perf.last = now;
  _perf.ft[_perf.n++ % 120] = Math.min(ms, 200);
  if (now - _perf.lastPing > 2000) { _perf.lastPing = now; _pingServer(); }
  if (now - _perf.lastDraw < 250) return;
  _perf.lastDraw = now;
  const k = Math.min(_perf.n, 120), arr = Array.from(_perf.ft.subarray(0, k)).sort((a, b) => a - b);
  const avg = arr.reduce((a, b) => a + b, 0) / Math.max(1, k), p95 = arr[Math.min(k - 1, Math.floor(k * 0.95))] || 0;
  const pcOk = p95 < 34 && avg < 28;
  const supported = _perf.sent < 3 || _perf.got > 0;                                   // an older server that does not answer pings: say nothing about the network
  const loss = _perf.hist.length ? Math.round(100 * _perf.hist.reduce((a, b) => a + b, 0) / _perf.hist.length) : 0;
  const jit = _perf.pings.length > 2 ? Math.round(Math.max(..._perf.pings) - Math.min(..._perf.pings)) : 0;
  const netOk = !supported || ((_perf.ping == null || _perf.ping < 120) && loss < 5 && jit < 60);
  const pingTxt = !supported ? 'n/a' : _perf.ping == null ? '...' : Math.round(_perf.ping) + ' ms';
  const say = (label, ok, bad) => `<span style="color:${ok ? '#7dffb0' : '#ff8a7a'}">${I18N.t(label)} ${I18N.t(ok ? 'OK' : bad)}</span>`;
  _perf.txt.innerHTML = Math.round(1000 / Math.max(1, avg)) + ' FPS · ' + avg.toFixed(1) + ' ms · ' + I18N.t('PING') + ' ' + pingTxt + (supported ? ' · ' + I18N.t('PACKET LOSS') + ' ' + loss + '% · ' + I18N.t('JITTER') + ' ' + jit + ' ms' : '')
    + '<br>' + say('YOUR DEVICE:', pcOk, 'SLOW (lower the settings)') + ' · ' + say('NETWORK:', netOk, 'POOR (not your settings)')
    + '<br><small>' + frameCosts(4).map(s => s.name + ' ' + s.ms.toFixed(1)).join(' · ') + ' ms</small>';      // what the frame goes on (frame.js)
  const cv = _perf.cv, g = cv.getContext('2d'); g.clearRect(0, 0, 120, 30);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 30 - 30 * 16.7 / 50, 120, 1);   // the 60 fps line
  for (let i = 0; i < k; i++) { const v = _perf.ft[(_perf.n - k + i + 120) % 120]; g.fillStyle = v < 20 ? '#4fe3a0' : v < 34 ? '#ffd24a' : '#ff6a5a'; g.fillRect(i, 30 - Math.min(30, 30 * v / 50), 1, Math.min(30, 30 * v / 50)); }
}
// 🎛 the panel
function _displayMatches(p) { return DISPLAY_KEYS.every(k => typeof p[k] === 'boolean' ? !!GAMEPLAY_SETTINGS[k] === p[k] : Math.abs(Number(GAMEPLAY_SETTINGS[k]) - p[k]) < 0.005); }
function currentDisplayPreset() { for (const n of Object.keys(DISPLAY_PRESETS)) if (_displayMatches(DISPLAY_PRESETS[n])) return n; return 'custom'; }
let _dSession = null;
function applyDisplayPreset(vals) {
  for (const k of DISPLAY_KEYS) if (k in vals) GAMEPLAY_SETTINGS[k] = typeof DISPLAY_DEFAULTS[k] === 'boolean' ? !!vals[k] : _dClamp(k, vals[k]);
  GAMEPLAY_SETTINGS.settingsPreset = currentDisplayPreset(); saveGameplaySettings(); applyDisplaySettings();
}
function _customDisplay() { try { const v = JSON.parse(localStorage.getItem('pvp_settings_custom') || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } }
const DISPLAY_RESET_DEFAULTS = { ...DISPLAY_DEFAULTS, masterVol: 1, lookSens: 1 };
const _dUndo = [];                                                                     // snapshots of everything this panel changes, newest last
function _dSnap() { const o = {}; for (const k of [...DISPLAY_KEYS, 'masterVol', 'lookSens', 'adsMode']) o[k] = GAMEPLAY_SETTINGS[k]; o.crosshair = { ...CROSSHAIR }; return o; }
function _dPush() { _dUndo.push(_dSnap()); if (_dUndo.length > 30) _dUndo.shift(); }
const _XH_LIMITS = { opacity: [0.1, 1], size: [1, 60], thickness: [1, 12], gap: [0, 30], dot: [0, 12] };      // a crosshair from a code or a snapshot can never be 9000 px
function _saneCrosshair(c) {
  const out = {}; if (!c || typeof c !== 'object') return out;
  for (const k of Object.keys(CROSSHAIR_DEFAULT)) {
    if (!(k in c)) continue; const v = c[k];
    if (_XH_LIMITS[k]) { const n = Number(v); if (Number.isFinite(n)) out[k] = Math.max(_XH_LIMITS[k][0], Math.min(_XH_LIMITS[k][1], n)); }
    else if (k === 'color') { if (/^#[0-9a-f]{6}$/i.test(String(v))) out[k] = String(v); }
    else if (typeof CROSSHAIR_DEFAULT[k] === 'boolean') out[k] = !!v;
    else if (typeof v === 'string' && v.length < 20) out[k] = v;
  }
  return out;
}
CROSSHAIR = { ...CROSSHAIR_DEFAULT, ..._saneCrosshair(CROSSHAIR) }; applyCrosshair();
function applyConfigObject(o) {                                                         // one place that applies a settings object (a code, a preset, an undo), clamping everything
  applyDisplayPreset(o);
  if ('masterVol' in o) GAMEPLAY_SETTINGS.masterVol = _dClamp('masterVol', o.masterVol);
  if ('lookSens' in o) GAMEPLAY_SETTINGS.lookSens = _dClamp('lookSens', o.lookSens);
  if (o.adsMode === 'hold' || o.adsMode === 'toggle') GAMEPLAY_SETTINGS.adsMode = o.adsMode;
  if (o.crosshair) { try { Object.assign(CROSSHAIR, _saneCrosshair(o.crosshair)); localStorage.setItem('pvp_crosshair', JSON.stringify(CROSSHAIR)); } catch (e) {} }
  saveGameplaySettings(); applyDisplaySettings();
}
function exportSettingsCode() {
  const o = {}; for (const k of [...DISPLAY_KEYS, 'masterVol', 'lookSens', 'adsMode']) o[k] = GAMEPLAY_SETTINGS[k];
  o.crosshair = CROSSHAIR;
  return 'PVP1:' + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
}
function importSettingsCode(code) {
  const m = /^PVP1:(.+)$/.exec(String(code || '').trim()); if (!m) return false;
  let o; try { o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); } catch (e) { return false; }
  if (!o || typeof o !== 'object') return false;
  _dPush(); applyConfigObject(o); return true;
}
applyDisplaySettings();

function showFloatingSettingsButton(show) {
  let btn = document.getElementById('floating-settings-btn');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'floating-settings-btn';
    btn.className = 'hud-btn'; btn.innerHTML = PVP_ICON('settings') + '<span>SETTINGS</span>'; btn.setAttribute('aria-label', 'Settings');
    btn.addEventListener('click', openSettingsHub);
    btn.addEventListener('touchstart', e => { e.preventDefault(); openSettingsHub(); }, { passive: false });
    document.body.appendChild(btn);
  }
  btn.style.display = show ? 'flex' : 'none';
}

// ── 🛋️ Lobby interactions: duel-slot pads + proximity F-to-challenge ─────────
// Center-bottom prompt that tells you what F will do right now.
function showLobbyPrompt(txt) {
  let el = document.getElementById('lobby-prompt');
  if (!el) {
    el = document.createElement('div');
    el.id = 'lobby-prompt'; el.className = 'hud-say';
    document.body.appendChild(el);
  }
  if (txt) { el.textContent = txt; el.style.display = 'flex'; }
  else el.style.display = 'none';
}
// Clear every bot's duel-slot assignment so they go back to wandering.
function releaseDuelBots() {
  for (const b of gameBots) { b._duelGoto = null; b._duelTeam = null; b._lobbyPathKey = null; }
}
// Small spread so multiple bots on the same pad don't stack on one point.
function duelSlotPoint(pt, i) {
  if (i <= 0) return { x: pt.x, z: pt.z };
  const ang = i * 2.4;
  const radius=i<=6?1.4:2.7;
  return { x: pt.x + Math.cos(ang) * radius, z: pt.z + Math.sin(ang) * radius };
}
// Assign willing cast members to fill the open slots. `playerSide` is the pad the
// player chose ('blue' or 'red'); their side gets teammates ('mate'), the other
// pad gets opponents ('foe'). The player occupies one slot on their own side.
function stageDuelBots(area, playerSide) {
  const matePad = playerSide === 'red' ? area.red : area.blue;
  const foePad  = playerSide === 'red' ? area.blue : area.red;
  const mates = gameBots.filter(b => !b.dead && b._duelTeam === 'mate');
  const foes  = gameBots.filter(b => !b.dead && b._duelTeam === 'foe');
  const freeWilling = (pad) => gameBots
    .filter(b => !b.dead && b._wantsDuel && !b._duelTeam && (b.charId || b._lobbyVisitor))
    .sort((a, b) => (Math.hypot(a.x - pad.x, a.z - pad.z))
                  - (Math.hypot(b.x - pad.x, b.z - pad.z)));
  while (foes.length < area.perTeam) {
    const pool = freeWilling(foePad); if (!pool.length) break;
    const bot = pool[0]; bot._duelTeam = 'foe';
    bot._duelGoto = duelSlotPoint(foePad, foes.length);
    foes.push(bot);
  }
  while (mates.length < area.perTeam - 1) {  // player fills one slot on their side
    const pool = freeWilling(matePad); if (!pool.length) break;
    const bot = pool[0]; bot._duelTeam = 'mate';
    bot._duelGoto = duelSlotPoint(matePad, mates.length + 1);
    mates.push(bot);
  }
}
// How many assigned bots have arrived, as physical BLUE/RED pad counts.
function countSeated(area, playerSide) {
  const matePad = playerSide === 'red' ? area.red : area.blue;
  const foePad  = playerSide === 'red' ? area.blue : area.red;
  let mate = 0, foe = 0;
  for (const b of gameBots) {
    if (b.dead || !b._duelTeam) continue;
    const pad = b._duelTeam === 'mate' ? matePad : foePad;
    if (Math.hypot(b.x - pad.x, b.z - pad.z) <= area.radius + 0.8) {
      if (b._duelTeam === 'mate') mate++; else foe++;
    }
  }
  // Map mate/foe → blue/red for display (player counts on their own side).
  const blue = (playerSide === 'blue') ? mate + 1 : foe;
  const red  = (playerSide === 'red')  ? mate + 1 : foe;
  return { blue, red };
}
// Per-frame (only while inLobby): stage duels on the blue/red pads, or offer a
// proximity 1V1 challenge against the nearest cast member.
const LOBBY_SERVICES = [
  {id:'admin',x:-5,z:-24,label:'Talk to The Admin',action:()=>openLobbyAdmin()},
  {id:'shop',x:-21,z:21,label:'Browse the supply shop',action:()=>{noteLobbyStory('shop');openShop();releasePointer();}},
  {id:'style',x:15,z:-21,label:'Open the style studio',action:()=>{openSkinsPanel();releasePointer();}},
  {id:'arcade',x:21,z:26,label:'Choose an arcade activity',action:()=>openLobbyArcade()},
  {id:'range',x:1,z:34,label:'Enter the shooting range',action:()=>enterShootingRange()},
];
// 🗄️ Archived (Andy): the comic characters (the chat cast) who used to wander Lobby 13 beside the visitors. Only the twelve
// NPC visitors are left. Set true to bring the whole cast back.
function enterShootingRange() { teardownMatchWorld(); selectMode('range'); }
const LOBBY_CAST = false;
const LOBBY_VISITOR_NAMES = ['PRogame567','ToastOnWifi','xXPixelRushXx','NotAFryingPan','CloudyAim42','CtrlAltYeet',
  'MintyReload','LaggyLegend07','BeanWithAK','NeonNoodle','RamenRunner9','tinyBoss300'];
let lobbyServiceHere = null, lobbyNav = null;
function lobbyStoryKey(){return 'pvp_lobby_story_'+(currentUser?.username||'guest');}
function readLobbyStory(){
  try{
    const saved=JSON.parse(localStorage.getItem(lobbyStoryKey())||'{}');
    return Object.fromEntries(['met','shop','training','duel','finished'].map(k=>[k,saved?.[k]===true]));
  }catch(e){return {};}
}
function noteLobbyStory(key){
  if(!['met','shop','training','duel','finished'].includes(key))return;
  const state=readLobbyStory();if(state[key])return;
  state[key]=true;try{localStorage.setItem(lobbyStoryKey(),JSON.stringify(state));}catch(e){}
}
function lobbyClear(x,z,r=.65){
  const poly=MAP_GROUPS.lobby13.userData.lobbyFootprint;
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,az]=poly[i],[bx,bz]=poly[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside && !MAP_COLLIDERS.lobby13.some(b=>b.min.y<2.2 && b.max.y>.2 && b.min.x<x+r && b.max.x>x-r && b.min.z<z+r && b.max.z>z-r);
}
function lobbyNavigation(){
  if(lobbyNav)return lobbyNav;
  const nodes=[],byKey=new Map();
  for(let x=-34;x<=34;x+=2)for(let z=-36;z<=36;z+=2)if(lobbyClear(x,z)){
    const node={x,z,links:[]};nodes.push(node);byKey.set(x+','+z,node);
  }
  for(const node of nodes)for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
    const other=byKey.get((node.x+dx)+','+(node.z+dz));
    if(other && lobbyClear(node.x+dx/2,node.z+dz/2))node.links.push(other);
  }
  // Narrow decoration pockets are not valid visitor spawns or destinations.
  const remaining=new Set(nodes);let main=[];
  while(remaining.size){
    const component=[remaining.values().next().value];remaining.delete(component[0]);
    for(let i=0;i<component.length;i++)for(const next of component[i].links)if(remaining.delete(next))component.push(next);
    if(component.length>main.length)main=component;
  }
  return (lobbyNav={nodes:main});
}
function lobbySpawnPoint(i){
  const nodes=lobbyNavigation().nodes.filter(n=>Math.hypot(n.x,n.z-18)>4);
  const p=nodes[(i*17)%nodes.length];return p?{x:p.x,z:p.z}:{x:0,z:18};
}
function lobbyWalk(bot,goal,dt){
  const nodes=lobbyNavigation().nodes,key=goal.x+','+goal.z;
  const gap=Math.hypot(bot.x-goal.x,bot.z-goal.z);
  if(bot._lobbyPathKey===key && !bot._lobbyPath?.length && gap>.3){
    if(gap<2)bot._lobbyPath=[goal];
    else bot._lobbyPathKey=null;
  }
  if(bot._lobbyPathKey!==key){
    const nearest=p=>nodes.reduce((a,b)=>Math.hypot(b.x-p.x,b.z-p.z)<Math.hypot(a.x-p.x,a.z-p.z)?b:a,nodes[0]);
    const start=nearest(bot),end=nearest(goal),queue=[start],prev=new Map([[start,null]]);
    for(let i=0;i<queue.length && !prev.has(end);i++)for(const next of queue[i].links)if(!prev.has(next)){prev.set(next,queue[i]);queue.push(next);}
    const path=[];
    if(prev.has(end)){for(let p=end;p;p=prev.get(p))path.unshift(p);path.push(goal);}
    bot._lobbyPath=path;bot._lobbyPathKey=key;
  }
  const path=bot._lobbyPath||[];
  while(path.length && Math.hypot(path[0].x-bot.x,path[0].z-bot.z)<.3)path.shift();
  if(!path.length)return {x:0,z:0};
  const dx=path[0].x-bot.x,dz=path[0].z-bot.z,d=Math.hypot(dx,dz),speed=bot._duelGoto?5:2.5;
  const step=Math.min(d,speed*dt);return{x:dx/d*step,z:dz/d*step};
}
const ADMIN_CONVERSATION = {
  hello:{line:'Hey. Taking a break, or here to ask me something?',replies:[
    ['Anything interesting going on?','shift'],['Who built this place?','origin'],['How does this lobby work?','rules']]},
  shift:{line:'Mostly repairs. Someone keeps turning the workshop ventilation up at night. Apparently opening a window is no longer enough.',replies:[
    ['What are they working on?','workshop'],['Why only at night?','night'],['Sounds like your problem.','joke']]},
  night:{line:'Fewer people around to ask why the test-room lights are glowing orange. You, for example.',replies:[
    ['Orange? What are they testing?','workshop'],['Fair. What else is new?','hello']]},
  workshop:{line:'Something that is not ready for the weapon rack. The last delivery was all heat shielding. Not a single spare magazine.',replies:[
    ['So it is a weapon?','prototype'],['Heat shielding?','heat'],['I will leave it alone.','hello']]},
  heat:{line:'The technician left a wrench beside it. Came back wearing oven gloves. That is the part of the report I am allowed to repeat.',replies:[
    ['What happened during the test?','test'],['What kind of weapon needs that?','prototype'],['You are definitely hiding something.','guarded']]},
  prototype:{line:'An unfinished one. Before you ask: no, I cannot give you one. There is a difference between a prototype and something I would let you carry into a match.',replies:[
    ['What does it do?','test'],['Does it have a name?','name'],['Who is building it?','builder']]},
  test:{line:'I watched through the safety glass. There was a low roar, then the camera went white. The target was still standing afterward. Its shadow was on the wrong wall.',replies:[
    ['That sounds dangerously hot.','scorch'],['Can I see the test room?','sealed'],['Tell me the name, at least.','name']]},
  scorch:{line:'They repainted the scorch marks. Twice. You can still see them when the room gets warm. Anyway, that is quite enough shop talk.',replies:[
    ['One last hint?','hint'],['All right. Something else, then.','hello']]},
  sealed:{line:'Not yet. The door stays shut until the engineers stop arguing about how far back everyone should stand.',replies:[
    ['One last hint?','hint'],['Does it have a name?','name'],['I will keep my distance.','hello']]},
  name:{line:'Nice try. The name is the one thing they made me promise not to say. Even the crate label is facing the wall.',replies:[
    ['Give me a hint instead.','hint'],['What happened during testing?','test'],['Fine, keep your secrets.','hello']]},
  hint:{line:'Let us just say... if that workshop ever gets cold, it will not stay cold for long. That is all you are getting out of me.',replies:[
    ['I will be watching that weapon rack.','wait'],['All right. How is the lobby doing?','hello']]},
  wait:{line:'Watch all you like. Nothing is released until it is ready. And if anyone asks, we were discussing the ventilation.',replies:[
    ['Right. The ventilation.','hello'],['Who are the regulars around here?','visitors']]},
  guarded:{line:'I am an administrator. Hiding unfinished things behind locked doors is practically half the job.',replies:[
    ['Just one hint, then.','hint'],['Fair enough.','hello']]},
  builder:{line:'People who now put their coffee on the other side of the room. Sensible people, mostly.',replies:[
    ['How bad was the test?','test'],['I will let them work.','hello']]},
  joke:{line:'That is what I said. Then they sent me the electricity bill.',replies:[
    ['Okay, now I have to know what they are building.','workshop'],['Let me ask about something else.','hello']]},
  origin:{line:'I built the first arena out of spare walls. Everyone complained about the walls. They were right. We kept rebuilding.',replies:[
    ['Still building anything new?','shift'],['Who are the regulars?','visitors'],['Something else.','hello']]},
  visitors:{line:'The wandering regulars are NPC sparring partners. Real players can join too. The regulars just make sure you never have to warm up alone.',replies:[
    ['How do I start a match?','rules'],['Heard any interesting rumors?','shift'],['Something else.','hello']]},
  rules:{line:'No fighting in here. The blue and red pads on this floor organize teams. The shop and armory are here too, and the training complex is downstairs if you want to warm up.',replies:[
    ['Anything you are not telling me?','shift'],['Who built all this?','origin'],['Something else.','hello']]},
};
function openLobbyAdmin(){
  noteLobbyStory('met');
  const host=lobbyPanel('The Admin'),panel=document.getElementById('lobby-service-panel');
  panel.classList.add('admin-conversation');
  const log=document.createElement('div');log.className='admin-chat-log';log.tabIndex=0;
  log.setAttribute('role','log');log.setAttribute('aria-label','Conversation with The Admin');log.setAttribute('aria-live','polite');
  const replies=document.createElement('div');replies.className='admin-chat-replies';replies.setAttribute('role','group');replies.setAttribute('aria-label','Your replies');
  host.appendChild(log);host.appendChild(replies);
  const say=(speaker,line)=>{
    const entry=document.createElement('div');entry.className=speaker==='You'?'admin-chat-player':'admin-chat-npc';
    const label=document.createElement('small');label.textContent=speaker;
    const text=document.createElement('p');text.textContent=line;entry.appendChild(label);entry.appendChild(text);log.appendChild(entry);
    while(log.children.length>24)log.firstElementChild.remove();
  };
  const visit=(id,reply)=>{
    const node=ADMIN_CONVERSATION[id];if(!node)return;
    if(reply)say('You',reply);say('The Admin',node.line);
    replies.replaceChildren();
    for(const [label,next] of node.replies)lobbyPanelChoice(replies,label,()=>visit(next,label));
    log.scrollTop=log.scrollHeight;
    if(reply)replies.querySelector('button')?.focus({preventScroll:true});
  };
  visit('hello');
}
function openLobbyArcade(){
  const host=lobbyPanel('Arcade');
  for(const [label,mode] of [['Underworld Campaign','underworld'],['Backrooms Expedition','backrooms'],['Aim Trainer','aim_trainer'],['Obstacle Course','obby'],['Shooting Range','range']])lobbyPanelChoice(host,label,()=>{closeOtherDialogs();teardownMatchWorld();selectMode(mode);});
  lobbyPanelChoice(host,'All game modes',openModeMenu);
}
function updateLobbyServices(){
  const group=MAP_GROUPS.lobby13;
  if(!group._shopDisplay && Math.hypot(camera.position.x+21,camera.position.z-21)<16){
    group._shopDisplay=true;
    ['pizza_party','soda_rush','breakfast'].forEach((bundle,i)=>{
      const x=-24+i*3;
      const plinth=new THREE.Mesh(new THREE.BoxGeometry(1.8,.2,.7),new THREE.MeshPhongMaterial({color:0x32483b}));plinth.position.set(x,1.37,22.9);group.add(plinth);
      const cv=document.createElement('canvas');drawBundleArt(cv,BUNDLES.find(b=>b.id===bundle));
      const texture=new THREE.CanvasTexture(cv);texture.colorSpace=THREE.SRGBColorSpace;
      cv.addEventListener('bundle-art-updated',()=>{texture.needsUpdate=true;});
      const screen=new THREE.Mesh(new THREE.PlaneGeometry(1.55,.78),new THREE.MeshBasicMaterial({map:texture}));screen.position.set(x,2,23.36);screen.rotation.y=Math.PI;group.add(screen);
    });
  }
  if(!group._adminNPC){
    const npc=makePlayerMesh('',false,'ally','swat',{crown:true});npc.position.set(-5,0,-27.5);group.add(npc);group._adminNPC=npc;
  }
  const npc=group._adminNPC,dist=Math.hypot(camera.position.x+5,camera.position.z+27.5);
  npc.rotation.y=dist<7?Math.atan2(camera.position.x+5,camera.position.z+27.5):0;
  if(camera.position.x>-25 && camera.position.x<-19 && camera.position.z>4 && camera.position.z<9 && playerFeetY()>2.5)noteLobbyStory('training');
  lobbyServiceHere=nearTrashcan||anyDialogOpen()?null:LOBBY_SERVICES.find(s=>Math.hypot(camera.position.x-s.x,camera.position.z-s.z)<2.6)||null;
}
function updateLobbyInteractions() {
  if (!inLobby) { showLobbyPrompt(null); return; }
  updateLobbyServices();
  // Near a trashcan? Let its own "press F to change weapons" prompt take over and
  // don't offer a duel/challenge here — F swaps your loadout instead.
  if (nearTrashcan) { releaseDuelBots(); lobbyActiveArea = null; lobbyPlayerSide = null; lobbyPadHere = null; showLobbyPrompt(null); return; }
  const px = camera.position.x, pz = camera.position.z;
  // Which pad (blue OR red) of which area is the player standing on?
  let area = null, side = null;
  for (const a of (window.PVP_NEXUS && !window.PVP_NEXUS.onBinFloor() ? [] : LOBBY_DUEL_PADS)) {   // (the pads are on one floor)
    if (Math.hypot(px - a.blue.x, pz - a.blue.z) <= a.radius) { area = a; side = 'blue'; break; }
    if (Math.hypot(px - a.red.x,  pz - a.red.z)  <= a.radius) { area = a; side = 'red';  break; }
  }
  // Switched area/side (or stepped off) → release previously-assigned bots.
  if (area !== lobbyActiveArea || side !== lobbyPlayerSide) { releaseDuelBots(); lobbyActiveArea = area; lobbyPlayerSide = side; }
  lobbyPadHere = area;

  // Standing on a pad is something you chose to do, so it still prompts — as one short
  // line. Walking past a cast member no longer does: with 37 of them wandering the
  // lounge that prompt flickered on and off (9 times in 40 s standing still, most of
  // them under 1.5 s) and was near impossible to tap. The ⚔️ DUEL button picks who you
  // want instead (#31).
  if (area) {
    stageDuelBots(area, side);
    const s = countSeated(area, side);
    showLobbyPrompt(`${area.label} · BLUE ${s.blue}/${area.perTeam} · RED ${s.red}/${area.perTeam} · ${fKeyHint(false)} to start`);
  } else showLobbyPrompt(lobbyServiceHere?lobbyServiceHere.label+' / '+fKeyHint(false):null);
}
// F pressed in the lobby → start the staged duel, or challenge the nearest member.
function lobbyInteract() {
  if (!inLobby) return;
  updateLobbyServices();
  if(lobbyServiceHere){lobbyServiceHere.action();return;}
  if (lobbyPadHere) {   // the pads are the only proximity duel left (#31)
    // Your side's bots are teammates, the other side's are opponents — regardless
    // of whether you stood on blue or red.
    const mates = gameBots.filter(b => !b.dead && b._duelTeam === 'mate').map(b => b.charId).filter(Boolean);
    const foes  = gameBots.filter(b => !b.dead && b._duelTeam === 'foe').map(b => b.charId).filter(Boolean);
    const identity=b=>({charId:b.charId,name:players[b.id]?.name,isVisitor:!!b._lobbyVisitor});
    const lobbyRoster={ally:gameBots.filter(b=>b._duelTeam==='mate').map(identity),enemy:gameBots.filter(b=>b._duelTeam==='foe').map(identity)};
    noteLobbyStory('duel');
    startDuel(lobbyPadHere.modeId, { allies: mates, enemies: foes, lobbyRoster });
  }
}
// Leave the lobby and start a real match (the duel itself IS a normal match on a
// real arena — the lobby stays a separate, match-free hub). The staged BLUE bots
// become your teammates and RED bots your opponents; spawnGameBots fills any
// still-empty slots with generic bots.
// opts.map: the arena the server picked (a duel with a real player, #46); opts.vs: their names.
function startDuel(modeId, picks, opts = {}) {
  const cfg = GAME_MODE_CONFIGS[modeId];
  if (!cfg) return;
  const map = opts.map || randomMapForMode(modeId);
  if (!mapIsReady(map)) { withMap(map, () => startDuel(modeId, picks, { ...opts, map })); return; }      // (you stay where you are until it is here)
  inLobby = false;
  gameStarted = true;      // also reached from the end screen, where the world was just torn down (#31)
  closeOtherDialogs();
  showFloatingSettingsButton(true);
  releaseDuelBots();
  lobbyActiveArea = null; lobbyPlayerSide = null; lobbyPadHere = null;
  showLobbyPrompt(null);
  showLobbyModesButton(false);
  const hud = document.getElementById('match-hud'); if (hud) hud.style.display = 'flex';
  picks = picks || {};
  // These picks belong to this duel only. They used to stay in window.PVP_* afterwards,
  // so whoever you duelled kept turning up — with their playstyle — in every later match (#31).
  const _prevOpponents = window.PVP_OPPONENTS, _prevTeammates = window.PVP_TEAMMATES;
  if (picks.enemies && picks.enemies.length) window.PVP_OPPONENTS = picks.enemies.slice();
  if (picks.allies  && picks.allies.length)  window.PVP_TEAMMATES = picks.allies.slice();
  selectedModeConfig = cfg;
  selectedMap = map;       // (NOT the lobby map)
  resetCombatResources(); // normal mags/reserves (lobby gave infinite ammo)
  const oppNames = opts.vs && opts.vs.length ? opts.vs
    : (picks.enemies || []).map(id => window.CHAT_CAST?.[id]?.name).filter(Boolean);
  const sub = oppNames.length ? `vs ${oppNames.join(', ')}` : modeId.toUpperCase();
  showAnnouncement('⚔️ DUEL', sub, '#ffcc44', 2200);
  const oldLobbyDraft=window.PVP_LOBBY_DRAFT;
  window.PVP_LOBBY_DRAFT=picks.lobbyRoster || null;
  try{spawnGameBots();}finally{window.PVP_LOBBY_DRAFT=oldLobbyDraft;}
  window.PVP_OPPONENTS = _prevOpponents; window.PVP_TEAMMATES = _prevTeammates;   // one duel, not forever
  requestPointerLockSafe();
  startLoop();
}

// "Enter Code" button — opens prompt, redeems code on server (only shown after login)
async function promptUnlockCode() {
  if (!currentUser) {
    alert('Please log in first.');
    return;
  }
  const code = await uiPrompt('Enter unlock code:');
  if (!code) return;
  const result = await authRequest('/auth/redeem', {
    username: currentUser.username,
    password: currentUser.password,
    code: code.trim(),
  });
  if (result.error) {
    alert('❌ ' + result.error);
    return;
  }
  if (result.already) {
    alert(`⚠️ You already have "${result.item}" unlocked.`);
    return;
  }
  currentUser.unlocks = result.unlocks || [];
  alert(`✅ UNLOCKED: ${result.item}\n\nTotal admin items: ${currentUser.unlocks.length}`);
  updateUserInfoBar(); // refresh the count display
}

// ── 🛒 Shop actions: buy / trial / award ─────────────────────────────────

// 🗄️ A skin belongs to its weapon: when the gun, melee or item is archived (out of the shop, the loadouts and the chests),
// its skins are archived with it. They leave the cases (the server's SKIN_CASES drops them too: ARCHIVED_SKIN_IDS) and the
// picker; whoever already pulled one keeps it, and the admin still sees everything.
function skinIsArchived(s) {
  if (!s) return false;
  const it = s.weapon ? WEAPONS.find(w => w.id === s.weapon)
    : s.melee ? MELEE_ITEMS.find(m => m.id === s.melee)
    : s.support ? SUPPORT_ITEMS.find(m => m.id === s.support)
    : s.skinFor ? (MELEE_ITEMS.find(m => m.id === s.skinFor) || WEAPONS.find(w => w.id === s.skinFor)) : null;
  return !!(it && it.archived);
}
const skinShown = s => skinIsLive(s.id) && (!skinIsArchived(s) || !!currentUser?.isAdmin);
const CASE_CLOSED_TEXT = 'This case is closed: its skins are archived. Unopened cases are kept.';

const CLIENT_SKIN_CASES = {
  gen1_basic: { name: 'Skin Case Gen 1', shortName: 'GEN 1', cost: SKIN_CASE_GEN1_COST, defs: () => GEN1_SKIN_DEFS.filter(skinShown), accent: '#88ccff' },
  gen2_entrances: { name: 'Skin Case Gen 2', shortName: 'GEN 2', cost: SKIN_CASE_GEN2_COST, defs: () => GEN2_SKIN_DEFS.filter(skinShown), accent: '#c9a6ff' },
  gen3_clockwork: { name: 'Skin Case Gen 3', shortName: 'GEN 3', cost: SKIN_CASE_GEN3_COST, defs: () => GEN3_SKIN_DEFS.filter(skinShown), accent: '#ffb347' },
};
function skinCaseDef(caseId) { return CLIENT_SKIN_CASES[caseId] || CLIENT_SKIN_CASES.gen1_basic; }
// The colour of a rarity on the reel and in the reveal (public/lobby-case.js has the same table as numbers for the 3D case). EPIC and MYTHIC are the Gen 2 case's two new top tiers.
const RARITY_CSS = { lame: '#a1aab4', basic: '#79b8ef', good: '#62e8a0', rare: '#a78bfa', epic: '#ff7a2e', mythic: '#ff2a3d', legend: '#ffca55', legendary: '#ffca55', donut: '#ff80b8' };
const rarityCss = r => RARITY_CSS[r] || RARITY_CSS.basic;
function skinDefById(skinId) {
  return GEN1_SKIN_BY_ID[skinId] || GEN2_SKIN_BY_ID[skinId] ||
    MODEL_SKINS.find(s => s.id === skinId) || MELEE_MODEL_SKINS.find(s => s.id === skinId) || SUPPORT_MODEL_SKINS.find(s => s.id === skinId) ||
    { name: skinId || 'Mystery Skin', rarity: 'basic', blurb: 'A thing happened.' };
}

async function buySkinCase(caseId = 'gen1_basic') {
  if (!currentUser) { alert('Log in first.'); return false; }
  const c = skinCaseDef(caseId);
  if (!c.defs().length) { alert(CASE_CLOSED_TEXT); return false; }
  if (!currentUser.isAdmin) {                              // a case never deals a skin you already have, so never sell one you cannot use
    const defs = c.defs(), owned = ownedSkinIds(), missing = defs.filter(s => !owned.has(s.id)).length;
    if (defs.length && !missing) { alert(`You already own every skin in this ${c.name}.`); return false; }
    if (defs.length && (currentUser.skinCasePacks?.[caseId] || 0) >= missing) { alert(`You already have ${missing} unopened ${c.name}${missing > 1 ? 's' : ''}, one for each skin you are still missing.`); return false; }
  }
  if ((currentUser.credits ?? 0) < c.cost) {
    alert(`Not enough donuts.\nNeed ${money(c.cost)} · You have ${currentUser.credits ?? 0}`);
    return false;
  }
  if (!await uiConfirm(`Buy one ${c.name} for ${money(c.cost)}?\n\nOpen it in The Nexus to reveal one cosmetic skin.`)) return false;
  const r = await authRequest('/shop/buy-skin-case', { username: currentUser.username, password: currentUser.password, caseId });
  if (!r || r.error) { alert('❌ ' + (r?.error || 'shop error')); return false; }
  currentUser.credits = r.credits ?? currentUser.credits;
  currentUser.skinCasePacks = r.skinCasePacks || currentUser.skinCasePacks || {};
  currentUser.skinInventory = r.skinInventory || currentUser.skinInventory || [];
  updateUserInfoBar();
  return true;
}

let skinCaseRequestPending = false;
async function openSkinCase(caseId = 'gen1_basic') {
  if (skinCaseRequestPending || window.PVP_LOBBY_CASE?.active) return false;
  if (!currentUser) { alert('Log in first.'); return false; }
  if (!inLobby) { alert('Open skin cases in The Nexus. It is more dramatic there.'); return false; }
  const c = skinCaseDef(caseId);
  const defs = c.defs();
  if (!defs.length) { alert(CASE_CLOSED_TEXT); return false; }
  const count = currentUser.isAdmin ? 99 : (currentUser.skinCasePacks?.[caseId] || 0);
  if (count <= 0) { alert(`No unopened ${c.name}s. Buy one for ${money(c.cost)}.`); return false; }
  if (!currentUser.isAdmin && defs.length && defs.every(s => ownedSkinIds().has(s.id))) { alert(`You already own every skin in this ${c.name}, so it has nothing left to give you. Your case is kept.`); return false; }
  skinCaseRequestPending = true;
  try {
  if (!await fetchedOrSaid('skins')) return false;
  const r = currentUser.isAdmin
    ? (() => {
        const missing = defs.filter(s => !ownedSkinIds().has(s.id));
        const pool = missing.length ? missing : defs;
        const skin = pool[Math.floor(Math.random() * pool.length)];
        currentUser.skinInventory = [...new Set([...(currentUser.skinInventory || []), skin.id])];
        return { ok: true, caseId, skinId: skin.id, duplicate: false, skinCasePacks: currentUser.skinCasePacks || { gen1_basic: 99, gen2_entrances: 99 }, skinInventory: currentUser.skinInventory };
      })()
    : await authRequest('/shop/open-skin-case', { username: currentUser.username, password: currentUser.password, caseId });
  if (!r || r.error) { alert('❌ ' + (r?.error || 'case error')); return false; }
  currentUser.skinCasePacks = r.skinCasePacks || currentUser.skinCasePacks || {};
  currentUser.skinInventory = r.skinInventory || currentUser.skinInventory || [];
  showSkinCaseOpening(r.skinId, !!r.duplicate, caseId);
  updateUserInfoBar();
  return true;
  } finally { skinCaseRequestPending = false; }
}

function showSkinCaseOpening(skinId, duplicate, caseId = 'gen1_basic') {        // the case in The Nexus opens (lobby-case.js); anywhere else a line says what was in it
  if (inLobby) PVP_LOBBY_CASE.show(skinId, duplicate, caseId);
  else pushFeedLine('Skin unlocked: ' + skinDefById(skinId).name, '', '#88ccff', false);
}

// Level, XP and win streak as the server reports them (login and every match award).
function applyProgress(u, r) {
  if (!u || !r || typeof r.level !== 'number') return;
  u.xp = r.xp || 0; u.level = r.level; u.levelXp = r.levelXp || 0; u.nextLevelXp = r.nextLevelXp || 0;
  u.winStreak = r.winStreak || 0; u.bestStreak = r.bestStreak || 0;
}
async function awardMatchCredits(kills, won, draw) {
  window.PVP_PLAYER_RECORD?.result(match, won, draw);
  window.PVP_SUSHI?.matchOver(match, kills);
  window.PVP_EASY?.over(match, won, draw);
  if (!match?.cfg.cup) window.PVP_DAILY?.over(match, won);
  if (!currentUser || currentUser.isAdmin) return;
  try {
    const r = await authRequest('/shop/award', { username: currentUser.username, password: currentUser.password, kills, won: !!won, draw: !!draw });
    if (r && r.ok) {
      currentUser.credits = r.credits ?? currentUser.credits;
      if (r.chests) currentUser.chests = r.chests;
      const lvBefore = currentUser.level || 0;
      applyProgress(currentUser, r);
      updateUserInfoBar();
      const got = [r.awarded > 0 && ['donut', `+${r.awarded} donuts`], r.chestDrops?.common && ['gift', '+1 common case'], r.chestDrops?.rare && ['gift', '+1 rare case'],
        r.winStreak >= 2 && ['spark', `${r.winStreak} wins in a row`], lvBefore && r.level > lvBefore && ['star', `Level ${r.level}`]].filter(Boolean);
      if (!got.length) return;
      if (match?.over) {                                        // on the results, or else a line in the feed
        let row = document.getElementById(match.cfg.cup ? 'cup-reward' : 'match-over-reward');
        if (!row) { row = document.createElement('div'); row.id = 'match-over-reward'; document.getElementById('match-over-stats').after(row); }
        row.innerHTML = got.map(([icon, text]) => `<span>${PVP_UI.icon(icon)}<b>${text}</b></span>`).join('');
        row.style.display = '';
      } else pushFeedLine(got.map(g => g[1]).join(' · '), '', '#ffdd55', false);
    }
  } catch (e) {}
}

// ── 📦 Chest, 🧩 fragment, ✨ upgrade, 🎡 wheel actions ────────────────
const CHEST_PRICES_CLIENT = { common: 12000, rare: 40000 };
const FRAGMENT_UNLOCK_MIN = 100;
function fragmentUnlockCost(weaponId) {
  const price = WEAPON_COSTS[weaponId];
  if (price == null) return null;
  return Math.max(FRAGMENT_UNLOCK_MIN, Math.floor(price / 4));
}
const UPGRADE_COSTS_CLIENT = [30, 60, 120, 240, 480, 800, 1200, 1800, 2500, 3500];
const MAX_LEVELS_PER_STAT = 10;

const ADMIN_PASS_COST = 30000;

function getWeaponUpgrades(weaponId) {
  return currentUser?.upgrades?.[weaponId] || { damage: 0, mag: 0, reload: 0 };
}
// Apply weapon upgrades to a base weapon definition for the current user.
// Returns a shallow-cloned object with scaled damage/mag/reloadTime.
function applyUpgrades(w) {
  if (!w || w.id==='harpoon_gun' || !currentUser || !currentUser.upgrades) return w;
  const up = currentUser.upgrades[w.id];
  if (!up) return w;
  const clone = { ...w };
  if (up.damage) clone.damage = Math.round((w.damage || 0) * (1 + 0.12 * up.damage));
  if (up.mag)    clone.mag    = Math.round((w.mag    || 0) * (1 + 0.25 * up.mag));
  if (up.reload) clone.reloadTime = Math.round((w.reloadTime || 0) * Math.pow(0.85, up.reload));
  clone._upgraded = true;
  return clone;
}

// The modes that begin without the loadout screen, and what puts their kit in your hands.
const START_AT_ONCE = {
  dday() {                                                     // an MG42 and an AK20 that never run out
    selectedPrimaryIdx = findWeaponIdx('mg42'); selectedSecondaryIdx = findWeaponIdx('ak20');
    selectedMeleeIdx = 0; selectedSupportIdx = 0;
    weaponAmmo[selectedPrimaryIdx] = { ammo: 5000, reserve: 0 };
    weaponAmmo[selectedSecondaryIdx] = { ammo: 30, reserve: 999999 };
    holdPrimary();
  },
  range() { keepOrDefaultKit(); resetRangeAmmo(); holdPrimary(); },      // each weapon's normal ammo
  aim_trainer() { START_AT_ONCE.range(); },
  domain() { START_AT_ONCE.range(); },
  obby() { applyObbyKit(); },
  parkour() { keepOrDefaultKit(); holdPrimary(false); },      // (nothing but your hands: MODE_RULES.parkour)
  wave_dash() { keepOrDefaultKit(); holdPrimary(false); },
  lobby13() {                                                  // no enemies, no scoring: ammo that never runs out, and the kit you picked
    keepOrDefaultKit();
    weaponAmmo.forEach((_, idx) => { weaponAmmo[idx] = { ammo: 999999, reserve: 999999 }; });
    holdPrimary();
  },
  m4_tower: () => applyM4TowerKit(), m4_tower_big: () => applyM4TowerKit(), m4_tower_super: () => applyM4TowerKit(),
};
function keepOrDefaultKit() {                                  // a kit that was picked stays; never invent one with two primaries (indices 0 and 1)
  if (!loadoutReady()) ({ p: selectedPrimaryIdx, s: selectedSecondaryIdx, m: selectedMeleeIdx, u: selectedSupportIdx } = defaultLoadoutIdx());
}
function holdPrimary(show = true) {
  activeSlot = 'primary';
  hideHeldModels();
  currentWeaponIdx = selectedPrimaryIdx;
  currentWeapon = WEAPONS[selectedPrimaryIdx];
  if (show && weaponModels[selectedPrimaryIdx]) weaponModels[selectedPrimaryIdx].visible = true;
  updateAmmoHUD(); updateWeaponHUD(); updateWeaponSelector();
}
function selectMode(modeId) {
  if (modeId === 'domain' && !currentUser?.isAdmin) return;      // (an admin's sandbox)
  const cfg = GAME_MODE_CONFIGS[modeId], itsMap = modeId === 'dday' ? 'battlefield' : cfg?.type === 'range' ? 'range' : modeId === 'obby' || modeId === 'parkour' || cfg?.fixedKit === 'm4_tower' ? cfg.forcedMap : null;
  if (itsMap && !mapIsReady(itsMap)) { withMap(itsMap, () => selectMode(modeId)); return; }      // (these begin at once, without a loadout)
  applyJumpTuning(modeId === 'obby');   // the obstacle course keeps its original, longer jump
  if (ARCHIVED_MODES.has(modeId)) { try { showAnnouncement('ARCHIVED', 'That mode has been retired · here is FFA instead', '#ffcc66', 2600); } catch (e) {} modeId = 'ffa5'; }
  if (modeId !== 'lobby13' && !EXTRA_MODES[modeId] && !gunsReady()) { withGuns(() => selectMode(modeId)); return; }
  if (EXTRA_MODES[modeId]) { openExtraMode(modeId); return; }      // (public/map-loader.js)
  if (!modeIsHere(modeId)) { withMode(modeId, () => selectMode(modeId)); return; }
  selectedModeConfig = GAME_MODE_CONFIGS[modeId] || GAME_MODE_CONFIGS['ffa5'];
  sanitizeLoadoutSlots();       // (D-Day sets its own forced kit below)
  document.getElementById('mode-screen').style.display = 'none';
  const kit = START_AT_ONCE[modeId];
  if (kit) {
    kit();
    warmKit();
    const begin = () => {
      gameStarted = true;
      spawnGameBots();
      if (modeId === 'wave_dash') releasePointer(); else requestPointerLockSafe();
      startLoop();
      if (modeId === 'lobby13') showLobbyModesButton(true);
    };
    if (modeId === 'lobby13') begin(); else startOnMap(begin);      // (the lobby is part of the page, and does not wait for the weapons either)
  }
  showFloatingSettingsButton(true);
  if (!kit) showLoadoutScreen('death');
}
document.getElementById('play-btn').addEventListener('click', startGame);
document.getElementById('play-btn').addEventListener('touchstart', e => { e.preventDefault(); startGame(); }, { passive: false });
// Enter / the keyboard's Go key plays too. On a phone the open keyboard covers PLAY, so without
// this the only way in was closing the keyboard first. Enter that commits an IME composition
// (pinyin → 你好) only finishes the text; keyCode 229 covers browsers that clear isComposing early.
for (const id of ['name-input', 'pass-input']) {
  document.getElementById(id).addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    document.getElementById('play-btn').click();
  });
}
// click + touchstart. Mid-match the document touchstart handler preventDefault()s every
// touch, which swallows the synthesized click — an onclick-only button is dead on phones.
// stopPropagation keeps this touch from also starting a joystick / look drag.
function bindTap(el, fn) {
  if (!el) return;
  el.addEventListener('click', fn);
  el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false });
}
bindTap(document.getElementById('play-again-btn'), rematchSameMode);
bindTap(document.getElementById('change-mode-btn'), openModeMenu);
bindTap(document.getElementById('down-change'), changeGearFirst);
bindTap(document.getElementById('back-lobby-btn'), () => { teardownMatchWorld(); selectMode('lobby13'); });
const _ecBtn = document.getElementById('enter-code-btn');
if (_ecBtn) {
  _ecBtn.addEventListener('click', promptUnlockCode); // click-only: a swipe that starts on it must scroll, not open
}
// Tick the user-info bar each 15s so the Admin Pass timer counts down live
setInterval(() => { if (adminPassActive() && !currentUser?.isAdmin) updateUserInfoBar(); }, 15000);

// 🎨 GUN SKINS picker — pick one skin that applies to every weapon.
// ── 🎨 SKINS FOR ONE WEAPON ─────────────────────────────────────────────────────────────────────────────────────────────
// Pick a weapon in the loadout and press SKINS: everything that can dress THAT weapon is on one screen -- its skins, its
// model skins and its wrap -- instead of hunting for it through every weapon's section of the big wraps screen. The wrap
// is the weapon's own (equippedWraps), so each gun, melee and utility can wear a different one at once.
function setItemWrap(kind, id, wrapId) {
  if(WEAPON_SKINS_BY_ID[wrapId]?.targetItem && WEAPON_SKINS_BY_ID[wrapId].targetItem!==id)return false;
  if (wrapId && !wrapUnlocked(wrapId, id)) return false;
  if (wrapId) equippedWraps[id] = wrapId; else delete equippedWraps[id];
  saveItemWraps();
  if (kind === 'gun') applyGunSkinLook(id);
  else {
    const list = kind === 'melee' ? MELEE_ITEMS : SUPPORT_ITEMS, models = kind === 'melee' ? meleeModels : supportModels;
    const m = models[list.findIndex(x => x.id === id)];
    if (m) ensureHeldWrap(m);
  }
}

// 🎭 Skin picker — choose how other players see your character
const SKIN_SWATCH = {
  default:     ['#1971c2', '#ffcc99'],
  swat:        ['#23272e', '#2f7dff'],
  swat_shades: ['#2a2e35', '#080808'],
  riot_chad:   ['#33271f', '#c62828'],
  soldier:     ['#4b5320', '#3d4a24'],
  spiky:       ['#5a2a2a', '#2b1a10'],
  green_cap:   ['#6b5d3a', '#3f6b2f'],
  shadow:      ['#141414', '#f4f4f4'],
};
let _hairPreview=null;
function drawHairPreview(host,yaw=.2){
  if(!_hairPreview){
    const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setSize(160,190);
    renderer.domElement.style.cssText='display:block;width:160px;max-width:100%;height:auto;aspect-ratio:160 / 190;margin:auto;';
    const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xe6f0ff,0x61574b,1.1));
    const key=new THREE.DirectionalLight(0xfff1dd,1.4);key.position.set(2,4,3);scene.add(key);
    const camera=new THREE.PerspectiveCamera(31,160/190,.05,20);camera.position.set(.85,1.85,2.5);camera.lookAt(0,1.43,0);
    _hairPreview={renderer,scene,camera,body:null,key:null};
  }
  const P=_hairPreview,key=mySkin+JSON.stringify(myHair)+(currentUser?.username||'You');
  if(P.key!==key){
    if(P.body){P.scene.remove(P.body);disposeBody(P.body);}
    P.body=makePlayerMesh(currentUser?.username||'You',false,'ally',mySkin,{hair:myHair});P.scene.add(P.body);P.key=key;
  }
  const sheet=PIXEL_SKINS[mySkin]?.sheetDimensions;
  if(sheet){
    const height=sheet.torsoTop+sheet.head, scale=height/1.74;
    P.camera.position.set(.55*scale,1.18*scale,3.85*scale);P.camera.lookAt(0,height/2,0);
  }
  else{P.camera.position.set(.85,1.85,2.5);P.camera.lookAt(0,1.43,0);}
  P.body.rotation.y=yaw;host.appendChild(P.renderer.domElement);P.renderer.render(P.scene,P.camera);
  if(PIXEL_SKINS[mySkin]?.fetch)PVP_PEOPLE.ready(PIXEL_SKINS[mySkin]).then(()=>{if(P.key===key)P.renderer.render(P.scene,P.camera);},()=>{});
}

// Accounts made before the rules existed keep working. They are told once per
// session, and can change it from the menu whenever they like -- never forced,
// because locking a ten-year-old out of their own skins is not security.
let _weakPassTold = false;
function nudgeWeakPassword() {
  if (_weakPassTold) return;
  _weakPassTold = true;
  setTimeout(async () => {
    const why = passwordProblem(currentUser?.password, currentUser?.username) || 'It is an easy one to guess.';
    if (await uiConfirm('Your password is weak.\n\n' + why + '\n\nChange it now?')) changePassword();
  }, 1500);
}
async function changePassword() {
  if (!currentUser) { uiAlert('Log in first.'); return; }
  if (currentUser.guest) { uiAlert('Guest profiles have a random password this device keeps for you — there is nothing to change. Sign in with a nickname and a password to get a real account.'); return; }
  if (currentUser.sushi) { uiAlert('You are signed in with your Sushi ID. Change its password on sushigamelab.com.'); return; }
  const next = await uiPassPrompt('New password (8+ characters, not your name):');
  if (typeof next !== 'string') return;
  const why = passwordProblem(next, currentUser.username);
  if (why) { await uiAlert(why); return changePassword(); }
  const again = await uiPassPrompt('Type it once more:');
  if (typeof again !== 'string') return;
  if (again !== next) { await uiAlert('Those two did not match.'); return changePassword(); }
  const r = await authRequest('/auth/change-password', { username: currentUser.username, password: currentUser.password, newPassword: next });
  if (!r || r.error) { uiAlert('❌ ' + (r?.error || 'could not change it')); return; }
  currentUser.password = next;
  try { localStorage.setItem('pvp_user', JSON.stringify({ username: currentUser.username, password: next })); } catch (e) {}
  uiAlert('✅ Password changed. This device is signed in with the new one.');
}

async function logOut() {
  const msg = currentUser?.guest
    ? 'Log out? This guest profile only lives on this device — you won\'t be able to get it back.'
    : 'Log out? You\'ll have to sign in again.';
  if (!await uiConfirm(msg)) return;
  window.PVP_PLAYER_RECORD?.flush();
  if (!currentUser?.sushi) localStorage.removeItem('pvp_user');
  currentUser = null;
  refreshLegendSkins();              // logged out: an equipped Legend goes back to stock
  location.reload();
}
const _changePassBtn = document.getElementById('change-pass-btn');
if (_changePassBtn) _changePassBtn.addEventListener('click', changePassword);
const _logoutBtn = document.getElementById('logout-btn');
if (_logoutBtn) _logoutBtn.addEventListener('click', logOut);

// Update the mode-screen user-info bar (called after login + after redeeming codes)
function updateUserInfoBar() {
  if (!currentUser) return;
  window.PVP_DAILY?.paint();
  const nameEl = document.getElementById('user-info-name');
  const unlocksEl = document.getElementById('user-info-unlocks');
  if (nameEl) nameEl.textContent = currentUser.username;
  document.getElementById('user-info-level').textContent = currentUser.isAdmin ? 'ADMIN' : currentUser.level > 0 ? `Level ${currentUser.level}` : '';
  if (unlocksEl) {
    const pass = adminPassActive() && !currentUser.isAdmin ? ` · ${I18N.t('Admin Pass: {n} min', { n: Math.ceil(adminPassMsLeft() / 60000) })}` : '';
    unlocksEl.innerHTML = PVP_ICON('donut') + (currentUser.isAdmin ? '∞' : currentUser.credits ?? 0) + pass;        // (fragments, chests and cases are in the shop and the backpack)
  }
  // Show admin panel button if admin
  let adminBtn = document.getElementById('admin-panel-btn');
  if (currentUser.isAdmin && !adminBtn) {
    adminBtn = document.createElement('button');
    adminBtn.id = 'admin-panel-btn';
    adminBtn.innerHTML = PVP_ICON('shield') + 'ADMIN PANEL';
    adminBtn.addEventListener('click', () => withPack('admin', () => toggleAdminPanel()));
    needPack('admin').catch(() => {});      // (soon: the button asks again)
    const menu = document.getElementById('more-menu');
    if (menu) menu.appendChild(adminBtn);
  }
}

// ── 🔓 ADMIN CHEAT PANEL ──────────────────────────────────────────────────
let adminPanelOpen = false;
let adminMapBuilderDoc = null;
let adminMapBuilderOpen = false;
// 💥 Explosive bullets: every round I fire bursts like a rocket where it lands
function adminExplosiveShot(b) { return !!(b && b.isOwn && adminCheats.explosive && currentUser?.isAdmin); }
function adminBoomId(b) { return EXPLOSIVE_KINDS.has(projectileKind(b.weaponId, WEAPONS.find(w => w.id === b.weaponId))) ? b.weaponId : 'rpg'; }
// Mode / difficulty / map cards are click-only on purpose. The mode screen only shows with
// gameStarted === false, when a tap still produces a click; a touchstart handler here fired
// on touch-DOWN and cancelled scrolling, so on a phone a swipe that began on a card launched
// that mode instead of scrolling the list.
document.querySelectorAll('.mode-card').forEach(card => {
  card.addEventListener('click', () => selectMode(card.dataset.mode));
});
// The menu (#24, game-sets.js): one group of modes on screen at a time, PLAY is that group's, and the screen reopens on the one you were in.
let modeGroup = PVP_SETS.groups[0].id;
function showModeGroup(group) {
  modeGroup = group;
  document.querySelectorAll('.mode-tab').forEach(t => {
    const on = t.dataset.group === group;
    t.classList.toggle('on', on);
    t.setAttribute('aria-selected', String(on));
  });
  document.querySelectorAll('.mode-group').forEach(g => { g.hidden = g.dataset.group !== group; });
  window.PVP_EASY?.turnTo(group);
}
document.querySelectorAll('.mode-tab').forEach(t => t.addEventListener('click', () => showModeGroup(t.dataset.group)));
// ⋯ MORE (#24): the less-used buttons, same ids and handlers as before. Picking one, a click
// anywhere else or Esc closes it.
const moreBtn = document.getElementById('more-btn'), moreMenu = document.getElementById('more-menu');
function setMoreMenu(open) { moreMenu.hidden = !open; moreBtn.setAttribute('aria-expanded', String(open)); }
moreBtn.addEventListener('click', () => setMoreMenu(moreMenu.hidden));
moreMenu.addEventListener('click', () => setMoreMenu(false)); // an item was picked; its own handler runs too
document.addEventListener('click', e => { if (!moreMenu.hidden && !e.target.closest('#more-menu, #more-btn')) setMoreMenu(false); });
// 🤖 BOT DIFFICULTY (#24): its cards are in a dialog behind a row that shows the current pick. Picking closes it.
// (The map is not picked here: it is voted for once the match is found, see showMapPick.)
function openPickDialog(id) {
  closeOtherDialogs(id);
  document.getElementById(id).style.display = 'block';
}
function closePickDialogs() { document.getElementById('diff-dialog').style.display = 'none'; }
document.getElementById('diff-pick-btn').addEventListener('click', () => openPickDialog('diff-dialog'));
document.querySelectorAll('.ms-dialog-close').forEach(b => b.addEventListener('click', closePickDialogs));
// ← LOBBY / Esc: the mode screen had no way back except picking a mode.
document.getElementById('mode-back-btn').addEventListener('click', () => selectMode('lobby13'));
document.addEventListener('keydown', e => {
  if (e.code !== 'Escape' || document.getElementById('mode-screen').style.display !== 'flex') return;
  // Esc closes what is open on the mode screen first: the difficulty dialog, then MORE.
  if (document.getElementById('diff-dialog').style.display === 'block') { closePickDialogs(); return; }
  if (!moreMenu.hidden) { setMoreMenu(false); return; }
  const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  if (top && top.closest('#mode-screen')) selectMode('lobby13'); // not while a panel (shop, settings…) is open on top
});
function selectDifficulty(diff) {
  selectedDifficulty = diff;
  if (diff === 'nightmare') needPack('nightmare').catch(() => {});      // (asked for again when the match begins; without it they fight like Expert ones)
  document.querySelectorAll('.diff-card').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.diff === diff)));
  document.getElementById('diff-pick-value').textContent = diff.toUpperCase();
}
document.querySelectorAll('.diff-card').forEach(card => {
  card.addEventListener('click', () => { selectDifficulty(card.dataset.diff); closePickDialogs(); });
});

// Map selector
const MAP_DESCS = {
  auto:       'Random — game picks one for you each match',
  m4_tower:   'M4 Tower — tight two-story arena with climbable corners and upper catwalks',
  base_raid:  'Base Raid — storm a guarded compound with allied bots',
};
document.getElementById('loadout-exit-btn').addEventListener('click', () => {
  if(liveLoadoutOpen()){
    discardLiveLoadout();syncLiveLoadoutButton();
    if(!isDead)requestPointerLockSafe();
    return;
  }
  if (inLiveMatch() && loadoutMode === 'death') { leaveMatch('menu'); return; }
  cancelAutoRespawn();
  if (loadoutBefore) ({ p: selectedPrimaryIdx, s: selectedSecondaryIdx, m: selectedMeleeIdx, u: selectedSupportIdx } = loadoutBefore);
  document.getElementById('loadout-screen').style.display = 'none';
  if (!gameStarted) { openModeMenu(); return; }                       // before a match: back to the modes
  if (loadoutMode === 'waiting' && isDead) { watchEliminationRound(); return; }
  if(!isDead){
    exitSpectator();
    for(const id of ['death-screen','waiting-screen'])document.getElementById(id).style.display='none';
  }
  requestPointerLockSafe();                                           // SWAP: back to the fight, kit unchanged
});
document.getElementById('match-loadout-btn')?.addEventListener('click',openLiveLoadout);   // (a missing element must never stop the rest of this file from running: the READY button and every touch control below it)
document.getElementById('loadout-ready-btn').addEventListener('click', confirmLoadout);
document.getElementById('loadout-ready-btn').addEventListener('touchstart', e => { e.preventDefault(); confirmLoadout(); }, { passive: false });
// Change loadout while waiting between rounds in elim mode
const _changeBtn = document.getElementById('change-loadout-btn');
document.getElementById('spectator-prev')?.addEventListener('click',()=>spectatorCycle(-1));
document.getElementById('spectator-next')?.addEventListener('click',()=>spectatorCycle(1));
bindTap(document.getElementById('spectator-again'), () => { if (match && !match.over) socket.emit('leaveMatch'); rematchSameMode(); });
bindTap(document.getElementById('spectator-leave'), () => leaveMatch('menu'));
if (_changeBtn) {
  const openLoadoutFromWaiting = () => {
    document.getElementById('waiting-screen').style.display = 'none';
    showLoadoutScreen('waiting'); // new mode so confirmLoadout knows where to return
  };
  _changeBtn.addEventListener('click', openLoadoutFromWaiting);
  _changeBtn.addEventListener('touchstart', e => { e.preventDefault(); openLoadoutFromWaiting(); }, { passive: false });
}
renderer.domElement.addEventListener('click', ()=>{
  if (gameStarted && !(adminMapBuilderOpen && selectedModeConfig?.type === 'builder')) requestPointerLockSafe();
});
function fitGameView() {
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', fitGameView);
// Turning a phone: some report the old size in the resize event, so fit again once the turn has settled.
window.addEventListener('orientationchange', () => { setTimeout(fitGameView, 150); setTimeout(fitGameView, 600); });

