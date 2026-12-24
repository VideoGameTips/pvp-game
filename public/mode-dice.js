// Fetched when somebody picks Dice Fight or Weapon Roulette, and with the Zombie Tower, which deals weapons the same way (packs.js).
// ══════════════════════════════════════════════════════════════════════════
// 🎲 DICE DUEL — you and a bot each carry a d20, and you roll it DURING the round for your weapon (it used to be
// a screen before each round). The die picks the TIER (1 is a junk-drawer F, 20 is an SS), then a weapon from it.
// Each round starts with empty hands and the dice. Rolling costs nothing, but you cannot shoot while the dice rattle
// (0.7 s) and they need 5 s before they can be rolled again, so when to gamble is the game. You can hold TWO things
// (any mix of guns, melees and utilities, and nothing from your loadout): a roll replaces the one you are not holding,
// so a bad one is thrown away by switching to the good one and rolling. The bot has the same dice, with a gun at a
// time: it weighs what it holds against a fresh roll, how far behind it is against what you hold, and whether
// anyone has just hit it.
// First to DICE_GOAL kills wins; every kill sends both of you back to a fresh round and a fresh dice.
//
// 🔄 WEAPON ROULETTE and 💥 ROCKET RUMBLE are the cheap relatives: the whole lobby is re-dealt
// a random gun every ROULETTE_MS, or everyone has a rocket launcher and the map does the rest.
// ══════════════════════════════════════════════════════════════════════════
// 🎲 THE RNG POOL. Dice Duel and Weapon Roulette deal from this, by tier, and it holds three kinds of thing: guns (a plain
// id), melees ('m:' + id) and utilities ('u:' + id). The retired GIMMICK weapons live here: items taken out of the shop and
// the loadout (archived) because they are too odd, too strong or too silly for a normal match are exactly what a dice
// roll is for, so a Portal Launcher, a Potato Cannon, a Lightsabre or an Orbital Strike can turn up in these modes and
// nowhere else. Tiers are how good the thing is in a duel against a gun, so melees and most utilities sit low: rolling
// a Frying Pan is a bad day, which is the point.
const DICE_POOL = {
  SS: ['gunslinger', 'ak20', 'event_horizon', 'omega_pistol', 'm:lightsabre', 'u:orbital_strike'],
  S:  ['vanguard', 'warden', 'raptor', 'air_rifle', 'vector', 'minigun', 'revolver', 'lever', 'p90', 'storm_core', 'quantum_repeater', 'abs_zero', 'prism_engine',
       'solar_lance', 'm:titan_hammer', 'u:specter_drone', 'u:hunter_drone'],
  A:  ['enforcer', 'spectre', 'sentinel', 'bulldog', 'burst', 'energy_rifle', 'gravity_cannon', 'thorncaster', 'corkscrew', 'rpd', 'slingshot', 'mauser', 'chain_gun', 'hand_cannon', 'nail_gun', 'grenade_launcher', 'mp40', 'akimbo',
       'flechette', 'magnetar', 'void_harvester', 'boomstick', 'pinball_launcher', 'seismic_hammer',
       'm:chainsaw', 'm:katana', 'm:gravity_hammer',
       'u:black_hole_seed', 'u:satchel', 'u:mini_turret', 'u:drone_strike', 'u:guardian_drone', 'u:tesla_coil'],
  B:  ['ironclad', 'longbow', 'breach', 'outlaw', 'sidewinder', 'tempest', 'amr', 'auto_revolver', 'continuum', 'freeze_gun', 'snub_revolver', 'paintball', 'throwing_knives', 'srx',
       'machine_pistol', 'pistol', 'dart_gun', 'cream_pie', 'crossbow',
       'rad_pulse', 'plasma_carbine', 'arc_rifle', 'switchblade_gun', 'burst_cannon', 'coilgun', 'smart_smg', 'storm_cannon', 'glassmaker', 'nebula_mortar',
       'm:scythe', 'm:sledge', 'm:combat_axe', 'm:vampire_blade', 'm:phase_blade', 'm:fire_axe', 'm:sabre', 'm:chain_hammer',
       'u:frag', 'u:dynamite', 'u:sticky_charge', 'u:bee_jar', 'u:land_mine', 'u:glitch_cube', 'u:moon_mine'],
  C:  ['cycler', 'boombow', 'traffic_cone', 'duelist_pistol', 'cyroclasm', 'rpg', 'mortar_rifle',
       'railgun', 'sg8', 'flare',
       'gravity_launcher', 'harpoon_gun', 'firework_launcher', 'shockwave_launcher', 'prism_launcher', 'airburst_projector',
       'throwing_axes', 'pulse_needle', 'lancer',
       'm:spear', 'm:knife', 'm:riot_shield', 'm:nunchucks', 'm:volt_whip', 'm:bat', 'm:shock_baton',
       'u:molotov', 'u:acid_grenade', 'u:emp_grenade', 'u:taser_grenade', 'u:magnet_mine', 'u:proximity_mine', 'u:stasis_mine',
       'u:tripwire', 'u:grapple_hook', 'u:blink_pearl'],
  D:  ['storm_bloom', 'flamethrower', 'javelin_launcher', 'sawed_off', 'gatecrasher',
       'potato_cannon', 'sticker_blaster', 'arc_torrent', 'foam_cannon', 'portal_launcher', 'signal_pistol', 'boomerang',
       'm:frying_pan', 'm:baguette', 'm:screwdriver', 'm:yoyo', 'm:crowbar',
       'u:caltrops', 'u:air_grenade', 'u:air_blaster', 'u:flashbang_basic', 'u:ink_bomb',
       'u:bounce_pad', 'u:medkit'],
  F:  ['mosquito', 'laser_pointer', 'taser', 'painter_beam', 'gravity_paint', 'traffic_controller',
       'm:fists', 'm:umbrella',
       'u:smoke', 'u:stim', 'u:ammo_fountain', 'u:adrenaline', 'u:cloak', 'u:berserker_serum', 'u:hologram', 'u:siren', 'u:hamburger',
       'u:freeze_ray', 'u:healing_pulse', 'u:nano_swarm', 'u:vampire_syringe', 'u:nano_shield', 'u:quantum_barrier', 'u:teleport_beacon', 'u:warp_beacon', 'u:heal_gun'],
};
// The admin one-shot is in the pool (a roll is the one way anybody but an admin gets to fire it: one bullet, any hit kills),
// but it is YOURS: a bot dealt a 9999-damage hitscan with a bot's endless reserve would not be a roll, it would be a loss.
const DICE_PLAYER_ONLY = new Set(['omega_pistol']);
// Retired (archived) items are the odd leftovers, so they turn up a quarter as often as everything else in their tier.
const DICE_ARCHIVED_WEIGHT = 0.25;
function diceWeight(id) { const i = diceInfo(id); return i && i.item.archived ? DICE_ARCHIVED_WEIGHT : 1; }
function dicePickWeighted(ids) {
  let total = 0; for (const id of ids) total += diceWeight(id);
  let r = Math.random() * total;
  for (const id of ids) { r -= diceWeight(id); if (r < 0) return id; }
  return ids[ids.length - 1];
}
const DICE_TIER_COLOR = { SS: '#f0566e', S: '#f29a52', A: '#e8c547', B: '#8bcf5a', C: '#4fbfa8', D: '#5b86e8', F: '#8a919c' };
const DICE_TIER_VALUE = { F: 0, D: 1, C: 2, B: 3, A: 4, S: 5, SS: 6 };
const DICE_COOLDOWN_MS = 5000;    // a roll costs nothing, but the dice need this long to be rolled again (or it would be rolled until SS)
const DICE_GOAL = 5;
const DICE_ROLL_MS = 700;
const DICE_BOT_FIRST_MS = [600, 1500];   // how long the bot takes to reach for the dice at GO
const DICE_AVG_TIER = 2.9;        // what a fresh d20 is worth on average, in tier steps (F 0 ... SS 6)
const ROULETTE_MS = 20000;
function diceTierOf(v) { return v >= 20 ? 'SS' : v >= 18 ? 'S' : v >= 15 ? 'A' : v >= 9 ? 'B' : v >= 4 ? 'C' : v >= 2 ? 'D' : 'F'; }
// What a pool id is: { kind: 'gun' | 'melee' | 'util', item } (null if the item is gone from the game).
function diceInfo(id) {
  if (typeof id !== 'string') return null;
  if (id.startsWith('m:')) { const m = MELEE_ITEMS.find(x => x.id === id.slice(2)); return m ? { kind: 'melee', item: m } : null; }
  if (id.startsWith('u:')) { const u = SUPPORT_ITEMS.find(x => x.id === id.slice(2)); return u ? { kind: 'util', item: u } : null; }
  const w = WEAPONS.find(x => x.id === id);
  return w ? { kind: 'gun', item: w } : null;
}
// `gunsOnly`: a bot can only fight with a gun, so for it the pool is the guns in it.
function dicePoolIds(tier, gunsOnly) { return (DICE_POOL[tier] || []).filter(id => { const i = diceInfo(id); return i && (!gunsOnly || i.kind === 'gun' && !DICE_PLAYER_ONLY.has(id)); }); }
function diceName(id) { const i = diceInfo(id); return i ? i.item.name : String(id); }
const DICE_KIND_TAG = { gun: '', melee: ' (melee)', util: ' (utility)' };
function diceRollOnce(avoidId, gunsOnly) {
  const v = 1 + Math.floor(Math.random() * 20);
  const tier = diceTierOf(v);
  let ids = dicePoolIds(tier, gunsOnly);
  if (ids.length > 1) ids = ids.filter(id => id !== avoidId);
  const weaponId = ids.length ? dicePickWeighted(ids) : 'pistol';
  return { v, tier, weaponId };
}
// Would the bot roll again? A re-roll costs nothing but a second of not shooting and a wait for the dice, so it
// rolls again whenever what it holds is worth less than a fresh roll (DICE_AVG_TIER on average), and a little less
// keenly each time. If you rolled far above it, it gambles harder (it is losing anyway); if it rolled far above
// you, it holds.
function diceBotWantsReroll(own, opp, used) {
  const v = DICE_TIER_VALUE[own.tier];
  const ov = opp && opp.tier ? DICE_TIER_VALUE[opp.tier] : DICE_AVG_TIER;
  const cost = 0.35 + 0.1 * used;
  const behind = Math.max(0, ov - v);                  // how much worse than yours it is holding
  const ahead  = Math.max(0, v - ov);
  const need = DICE_AVG_TIER - cost + behind * 0.5 - ahead * 0.5;   // keep it if it is worth at least this
  const wobble = (Math.random() - 0.5) * 0.7;          // a little personality
  return v + wobble < need;
}

MODE_RULES.dice = {
  dealt: true,
  back: () => ({ text: 'A new round is about to start' }),
  init() { match.dice = { goal: DICE_GOAL, round: 0, score: { me: 0, bot: 0 }, phase: 'idle', kit: rngNewKit() }; },
  start() {
    for (const b of gameBots) b.team = 'enemy';
    diceStartRound();
  },
  kill: (id, killer) => diceOnKill(id, killer),
  clean: () => diceCleanup(),
  bar() { const s = match.dice?.score || { me: 0, bot: 0 }; return [`YOU ${s.me} – ${s.bot} BOT`, modeName(), `FIRST TO ${DICE_GOAL}`]; },
  score: () => `YOU ${match.dice.score.me} – ${match.dice.score.bot} BOT`,
};
function diceEnsureUi() {
  if (document.getElementById('dice-hud')) return;
  const st = document.createElement('style');
  st.id = 'dice-style';
  st.textContent = `
  #dice-hud{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:60;display:none;align-items:center;gap:10px;
    min-width:236px;box-sizing:border-box;padding:8px 14px 8px 10px;background:rgba(10,12,18,.84);border:2px solid #556;
    border-radius:12px;color:#fff;font-family:Arial Black,Arial,sans-serif;pointer-events:none;box-shadow:0 6px 24px rgba(0,0,0,.5)}
  #dice-hud .dh-die{width:52px;height:52px;flex:none;display:flex;align-items:center;justify-content:center;font-size:26px;
    background:#1d2230;border:3px solid #667;border-radius:12px;transition:border-color .15s,color .15s}
  #dice-hud .dh-die.rolling{animation:diceShake .12s infinite}
  @keyframes diceShake{0%{transform:rotate(-8deg)}50%{transform:rotate(8deg) translateY(-3px)}100%{transform:rotate(-8deg)}}
  #dice-hud .dh-weapon{font-size:14px;letter-spacing:.06em}
  #dice-hud .dh-sub{font:700 11px Arial,sans-serif;opacity:.8;margin-top:3px}
  #dice-hud .dh-sub.note{color:#ffcc44;opacity:1}
  #dice-hud .dh-kit{font:700 11px Arial,sans-serif;margin-top:3px}
  #dice-hud .dh-bot{font:700 11px Arial,sans-serif;opacity:.65;margin-top:2px}
  body.touch-ui #dice-hud{bottom:auto;top:56px;min-width:0}
  @media (orientation: portrait){ body.touch-ui #dice-hud{top:214px} }
  body.touch-ui #btn-dice{display:none}
  body.touch-ui.dice-on #btn-dice{display:flex}`;
  document.head.appendChild(st);
  const el = document.createElement('div');
  el.id = 'dice-hud';
  el.innerHTML = `<div class="dh-die">?</div><div><div class="dh-weapon"></div><div class="dh-sub"></div><div class="dh-kit"></div><div class="dh-bot"></div></div>`;
  document.body.appendChild(el);
}
// A short message in place of the hint line ("Too hurt to re-roll").
function diceNote(text) { const d = match && match.dice; if (d) { d.note = { text, until: Date.now() + 1600 }; diceRender(); } }
// Why this side cannot roll right now, or '' if it can. Pure on the match state, so the bot asks the same question.
function diceRollBlock(who) {
  const d = match && match.dice; if (!d || match.over) return 'over';
  if (d.phase !== 'fight' || !match.roundActive) return 'wait';
  const s = d[who]; if (!s) return 'over';
  if (s.rolling) return 'busy';
  if (who === 'me' && isDead) return 'dead';
  if (Date.now() < (s.readyAt || 0)) return 'cool';
  return '';
}
// ── 🎲 The RNG kit ─────────────────────────────────────────────────────────────────────────────────────────────────
// In Dice Duel and Weapon Roulette your WHOLE kit is what the dice dealt you: two items, any mix of guns, melees and
// utilities, and nothing from your loadout (it used to leave your own melee and utility in your hands on top of the roll).
// A roll goes in an empty slot first, otherwise it REPLACES THE ONE YOU ARE NOT HOLDING and goes straight into your
// hand, so to throw away a bad weapon, switch to the good one and roll. Keys 1 and 2 are the two slots; 3 and 4 do
// nothing. The kit lives on the mode's state (match.dice.kit / match.roulette.kit) and equipActiveSlot always equips
// what it says, so no other code path can put a loadout item back in your hands.
function rngNewKit(orig) { return { slots: [null, null], tiers: [null, null], hand: 0, orig: orig || null }; }
// Make the selection indices and the active slot say what is in the hand. false: the hands are empty.
function rngApplyKit(kit) {
  if (!kit.orig) kit.orig = { primary: selectedPrimaryIdx, secondary: selectedSecondaryIdx, melee: selectedMeleeIdx, support: selectedSupportIdx };
  const info = diceInfo(kit.slots[kit.hand]);
  if (!info) { activeSlot = 'melee'; return false; }
  if (info.kind === 'gun') {
    const idx = WEAPONS.indexOf(info.item);
    selectedPrimaryIdx = idx; selectedSecondaryIdx = idx;
    activeSlot = info.item.slot === 'secondary' ? 'secondary' : 'primary';
  } else if (info.kind === 'melee') {
    selectedMeleeIdx = MELEE_ITEMS.indexOf(info.item); activeSlot = 'melee';
  } else {
    selectedSupportIdx = SUPPORT_ITEMS.indexOf(info.item); activeSlot = 'support';
  }
  return true;
}
// A roll arrives: into an empty slot, else over the one you are not holding, and into your hand (no equip time: the
// roll was the wait). Returns the kind it was.
function rngRollIn(id, kit, tier, forceSlot) {
  const info = diceInfo(id);
  if (!info) return null;
  if (!kit.orig) kit.orig = { primary: selectedPrimaryIdx, secondary: selectedSecondaryIdx, melee: selectedMeleeIdx, support: selectedSupportIdx };
  let target = kit.slots.findIndex(x => !x);
  if (target < 0) target = 1 - kit.hand;
  if (forceSlot != null) target = forceSlot;   // Zombie Survival: your fists keep slot 1, whatever you find goes in slot 2
  kit.slots[target] = id; kit.tiers[target] = tier || null; kit.hand = target;
  if (info.kind === 'gun') weaponAmmo[WEAPONS.indexOf(info.item)] = { ammo: info.item.mag, reserve: info.item.reserve };
  else if (info.kind === 'util') supportUses[SUPPORT_ITEMS.indexOf(info.item)] = info.item.uses || 1;
  _equipInstant = true;
  try { equipActiveSlot(); } finally { _equipInstant = false; }
  return info.kind;
}
// Take the other slot out (keys 1 and 2, the slot icons, the prev/next buttons). It takes the usual equip time.
function rngSwitchHand(i) {
  const kit = rngKit();
  if (!kit || i === kit.hand || !kit.slots[i]) return;
  kit.hand = i;
  equipActiveSlot();
}
// Your own kit back when the mode is over. `holder` is match.dice or match.roulette.
function rngRestore(holder) {
  const kit = holder && holder.kit;
  if (!kit) return;
  const o = kit.orig;
  if (o) {
    selectedPrimaryIdx = o.primary; selectedSecondaryIdx = o.secondary;
    if (o.melee != null) selectedMeleeIdx = o.melee;
    if (o.support != null) selectedSupportIdx = o.support;
  }
  holder.kit = null;
}
function diceRender() {
  const hud = document.getElementById('dice-hud'); if (!hud) return;
  const d = match && match.dice;
  if (!d || match.over || d.phase === 'idle') { hud.style.display = 'none'; document.body.classList.remove('dice-on'); return; }
  hud.style.display = 'flex'; document.body.classList.add('dice-on');
  const me = d.me, bot = d.bot, kit = d.kit || rngNewKit();
  const heldId = kit.slots[kit.hand], heldTier = kit.tiers[kit.hand];
  const color = heldTier && !me.rolling ? DICE_TIER_COLOR[heldTier] : '#667';
  const die = hud.querySelector('.dh-die');
  die.classList.toggle('rolling', !!me.rolling);
  die.textContent = me.shown != null ? me.shown : '?';
  die.style.borderColor = color; die.style.color = me.rolling ? '#fff' : color;
  hud.style.borderColor = color;
  const info = diceInfo(heldId);
  hud.querySelector('.dh-weapon').textContent = me.rolling ? 'ROLLING…' : info ? `${info.item.name}${DICE_KIND_TAG[info.kind] || ''} · ${heldTier}` : 'EMPTY HANDS · ROLL THE DICE';
  const key = isTouchUI() ? 'TAP THE DIE' : 'G';
  const sub = hud.querySelector('.dh-sub');
  const note = d.note && d.note.until > Date.now() ? d.note.text : '';
  const why = diceRollBlock('me');
  sub.classList.toggle('note', !!note);
  const wait = Math.max(0, Math.ceil(((me.readyAt || 0) - Date.now()) / 1000));
  sub.textContent = note ? note
    : !match.roundActive ? 'Get ready…'
    : me.rolling ? ''
    : why === 'cool' ? `Dice recharging · ${wait}s`
    : !kit.slots[0] ? `${key} · roll for a weapon`
    : !kit.slots[1] ? `${key} · roll for a second one`
    : `${key} · roll: replaces the weapon you are NOT holding`;
  // Both of your weapons, the one in your hand lit.
  hud.querySelector('.dh-kit').innerHTML = [0, 1].map(i => {
    const it = diceInfo(kit.slots[i]);
    const c = kit.tiers[i] ? DICE_TIER_COLOR[kit.tiers[i]] : '#667';
    return `<span style="color:${c};${i === kit.hand ? 'font-weight:900;text-decoration:underline' : 'opacity:.7'}">${i + 1}: ${it ? it.item.name : '—'}</span>`;
  }).join('&nbsp;&nbsp;');
  hud.querySelector('.dh-bot').textContent = 'BOT: ' + (bot.rolling ? 'rolling…' : bot.weaponId ? `${diceName(bot.weaponId)} · ${bot.tier}` : 'no gun yet');
}
// Rattles for the dice, a ring for a good roll, a dull click for a bad one.
function diceSound(tier) {
  const v = DICE_TIER_VALUE[tier] ?? 2;
  playSoundEvent(v >= 4 ? 'headshot' : v <= 1 ? 'dry_fire' : 'hitmarker', { volume: 0.9, minGap: 0, tier: v >= 6 ? 'blue' : v >= 5 ? 'red' : 'orange' });
}
function diceEquipBot(id) {
  const bot = gameBots[0], w = WEAPONS.find(x => x.id === id);
  if (!bot) return;
  bot.weaponId = id; bot.primaryId = bot.secondaryId = id; bot.activeSlot = 'primary'; bot.team = 'enemy';
  if (w) { bot.botMag = w.mag; bot.botAmmo = w.mag; bot.botReserve = w.reserve || 90; }
  bot.reloadUntil = 0; bot.burstLeft = 0; bot.diceHold = false;
  if (players[bot.id]) players[bot.id].weaponId = id;
}
// Roll for one side. A roll costs nothing: the dice rattle for DICE_ROLL_MS (no shooting meanwhile), the thing arrives,
// and the dice need DICE_COOLDOWN_MS before they can be rolled again.
function diceRollFor(who, done) {
  const d = match && match.dice; if (!d) return;
  const s = d[who];
  s.rolls++;
  s.rolling = true;
  if (who === 'me') { cancelReload(); weaponModels.forEach(m => { m.visible = false; }); }   // what is in your hand is put away while the dice are
  const res = diceRollOnce(s.weaponId, who === 'bot');   // a bot can only fight with a gun
  const t0 = performance.now();
  clearInterval(s._tick);
  s._tick = setInterval(() => {
    if (!match || !match.dice || match.over || d.phase !== 'fight') { clearInterval(s._tick); s.rolling = false; return; }
    if (performance.now() - t0 < DICE_ROLL_MS) {
      s.shown = 1 + Math.floor(Math.random() * 20);
      playSoundEvent('hitmarker', { volume: who === 'me' ? 0.35 : 0.15, minGap: 0, tier: 'white' });
    } else {
      clearInterval(s._tick);
      s.rolling = false; s.shown = res.v; s.v = res.v; s.tier = res.tier; s.weaponId = res.weaponId;
      s.readyAt = Date.now() + DICE_COOLDOWN_MS;
      if (who === 'me') {
        s.kind = rngRollIn(res.weaponId, d.kit, res.tier);
        diceSound(res.tier);
        showAnnouncement(`${res.v} · ${res.tier} TIER`, diceName(res.weaponId) + (DICE_KIND_TAG[s.kind] || ''), DICE_TIER_COLOR[res.tier], 1100);
      } else diceEquipBot(res.weaponId);
      if (done) done();
    }
    diceRender();
  }, 75);
  diceRender();
}
// G (or the 🎲 button): roll your dice.
function diceRollMe() {
  const d = match && match.dice; if (!d) return;
  const why = diceRollBlock('me');
  if (why === 'wait') { diceNote('Wait for GO'); return; }
  if (why === 'cool') { diceNote(`Dice recharging · ${Math.max(1, Math.ceil((d.me.readyAt - Date.now()) / 1000))}s`); return; }
  if (why) return;
  diceRollFor('me');
}
function diceStartRound() {
  const d = match && match.dice; if (!d || match.over) return;
  d.round++;
  d.phase = 'fight'; d.note = null;
  clearTimeout(d._botT);
  for (const who of ['me', 'bot']) { clearInterval(d[who] && d[who]._tick); d[who] = { rolls: 0, rolling: false, shown: null, v: 0, tier: null, weaponId: null, kind: null, readyAt: 0 }; }
  d.kit = rngNewKit(d.kit && d.kit.orig);   // a fresh round: empty hands and a fresh dice
  match.roundActive = false; countdownActive = true;
  // Everyone starts the round on 300 and with nothing: you have empty hands and the dice, the bot holds fire until it rolls.
  const me = players[myId]; if (me) { me.hp = 300; me.dead = false; }
  updateHealthHUD(300);
  const bot = gameBots[0];
  if (bot) {
    bot.diceHold = true; bot.weaponId = 'pistol'; bot.primaryId = bot.secondaryId = 'pistol'; bot.activeSlot = 'primary';
    bot.hp = 300; bot.maxHp = 300; bot.prevHp = 300; bot.reloadUntil = 0; bot.burstLeft = 0;
    if (players[bot.id]) { players[bot.id].weaponId = 'pistol'; players[bot.id].hp = 300; }
  }
  equipActiveSlot();   // the kit is empty: nothing in your hands
  diceEnsureUi();
  clearInterval(d._ui);
  d._ui = setInterval(() => { if (!match || !match.dice || match.over) { clearInterval(d._ui); diceRender(); return; } diceRender(); }, 300);
  diceRender();
  showAnnouncement(`ROUND ${d.round}`, `First to ${DICE_GOAL} · roll the dice (${isTouchUI() ? 'the die' : 'G'}) for a weapon, and again for a second one`, '#ffffff', 1900);
  const go = () => {
    if (!match || match.over || d !== match.dice) return;
    match.roundActive = true; countdownActive = false;
    grantSpawnShield(1500);
    updateMatchHUD();
    diceBotSoon(DICE_BOT_FIRST_MS[0] + Math.random() * (DICE_BOT_FIRST_MS[1] - DICE_BOT_FIRST_MS[0]));
    diceRender();
  };
  // The first round comes straight out of the match's own countdown; later ones get a short one of their own.
  if (d.round === 1) go(); else runCountdown(3, go);
}
function diceBotSoon(ms) {
  const d = match && match.dice; if (!d) return;
  clearTimeout(d._botT);
  d._botT = setTimeout(diceBotThink, ms);
}
// The bot's turn at the dice. It rolls right away; after that it rolls again if what it holds is worth less than a
// fresh roll (diceBotWantsReroll, judged against what you are holding), when the dice are ready and nobody has hit it
// in the last two seconds (a roll is a second of not shooting). Once it keeps its gun it stops thinking.
function diceBotThink() {
  const d = match && match.dice; if (!d || match.over || d.phase !== 'fight' || !match.roundActive) return;
  const b = d.bot, bot = gameBots[0];
  if (!bot || bot.dead) return;
  if (b.rolling) { diceBotSoon(400); return; }
  if (bot.hp < (b._lastHp != null ? b._lastHp : bot.hp)) b._hitAt = Date.now();
  b._lastHp = bot.hp;
  if (!b.weaponId) { diceRollFor('bot', () => diceBotSoon(1000)); return; }
  const kit = d.kit, mine = kit ? { tier: kit.tiers[kit.hand] } : null;
  if (diceBotWantsReroll(b, mine, b.rolls - 1)) {
    const why = diceRollBlock('bot');
    if (why === 'cool') { diceBotSoon(Math.max(300, (b.readyAt || 0) - Date.now() + 100)); return; }
    if (why) return;
    if (Date.now() - (b._hitAt || 0) < 2000 && (b._waits = (b._waits || 0) + 1) < 6) { diceBotSoon(600); return; }
    b._waits = 0;
    diceRollFor('bot', () => diceBotSoon(1000));
  }
}
// A kill ends the round: score it, and if nobody is at the goal, back to a fresh round.
function diceOnKill(targetId, killerId) {
  const d = match && match.dice; if (!d || match.over) return;
  if (d.phase !== 'fight') return;
  d.phase = 'between';
  clearTimeout(d._botT);
  for (const who of ['me', 'bot']) { clearInterval(d[who] && d[who]._tick); if (d[who]) d[who].rolling = false; }
  const meWon = targetId !== myId;      // whoever is still standing took the round
  if (meWon) d.score.me++; else d.score.bot++;
  match.ffaKills[myId] = d.score.me;
  updateMatchHUD();
  if (d.score.me >= DICE_GOAL) { endMatch('ally', `DICE DUEL WON · ${d.score.me}–${d.score.bot}`); return; }
  if (d.score.bot >= DICE_GOAL) { endMatch('enemy', `THE DICE TURNED · ${d.score.me}–${d.score.bot}`); return; }
  showAnnouncement(meWon ? 'ROUND WON' : 'ROUND LOST', `${d.score.me} – ${d.score.bot} · first to ${DICE_GOAL}`, meWon ? '#4cff4c' : '#ff5555', 1800);
  d._nextT = setTimeout(diceNextRound, 2200);
}
function diceNextRound() {
  const d = match && match.dice; if (!d || match.over) return;
  // Everyone back on their feet, then a fresh round (diceStartRound resets health and takes the guns away).
  if (isDead) {
    isDead = false;
    hideDeathCard();
    const ws = document.getElementById('waiting-screen'); if (ws) ws.style.display = 'none';
  }
  placePlayerAtTeamSpawn(localPlayerTeam(), 24, 38);
  socket.emit('readyRespawn', { x: camera.position.x, z: camera.position.z, mode: currentModeId() });
  const bot = gameBots[0];
  if (bot) {
    const ang = Math.random() * Math.PI * 2, r = 30 + Math.random() * 15;
    bot.x = Math.cos(ang) * r; bot.z = Math.sin(ang) * r;
    bot.dead = false; bot.stuckTimer = 0;
    syncBotMesh(bot, { visible: true, resetPose: true });
    socket.emit('forceRespawnBot', { botId: bot.id, x: bot.x, z: bot.z });
  }
  diceStartRound();
}
function diceCleanup() {
  const d = match && match.dice; if (!d) return;
  clearInterval(d._ui); clearTimeout(d._botT); clearTimeout(d._nextT);
  for (const who of ['me', 'bot']) if (d[who]) clearInterval(d[who]._tick);
  const hud = document.getElementById('dice-hud'); if (hud) hud.style.display = 'none';
  document.body.classList.remove('dice-on');
  const bot = gameBots[0]; if (bot) bot.diceHold = false;
  countdownActive = false;
}
// G rolls (in this mode only; E is the ability key, and G stays its old alias everywhere else). Captured, so nothing
// else sees the key while the dice are in play.
window.addEventListener('keydown', e => {
  const d = match && match.dice;
  if (!d || e.repeat || e.code !== 'KeyG' || document.activeElement?.tagName === 'INPUT') return;
  e.preventDefault(); e.stopImmediatePropagation();
  diceRollMe();
}, true);

MODE_RULES.roulette = { ...PARTY,
  dealt: true,
  init() { match.roulette = { kit: rngNewKit(), id: null }; },
  start() {
    for (const b of gameBots) b.team = 'enemy';
    match.rouletteNext = Date.now() + ROULETTE_MS;
    showAnnouncement('WEAPON ROULETTE', `Something new for everyone every ${ROULETTE_MS / 1000} s · most kills wins`, '#66ddff', 3000);
    rouletteShuffle();
  },
  tick() { if (match.roundActive && !isDead && Date.now() >= match.rouletteNext) { match.rouletteNext = Date.now() + ROULETTE_MS; rouletteShuffle(); } },
  bar: () => [`KILLS: ${match.ffaKills[myId] || 0}`, `NEW GUNS IN ${Math.max(0, Math.ceil(((match.rouletteNext || Date.now() + ROULETTE_MS) - Date.now()) / 1000))}s`, matchClock()],
};
// 🔄 Roulette: everyone is dealt a random item, again every ROULETTE_MS. The bots get a gun from the pool (a bot can only
// fight with one); you get a gun 70% of the time, a melee 15% and a utility 15%, from the same pool as the dice, gimmicks
// included, into the same two-slot kit (it replaces the item you are not holding).
function rouletteShuffle() {
  const pool = (kind, forBot) => { const all = []; for (const t of Object.keys(DICE_POOL)) all.push(...dicePoolIds(t, forBot).filter(id => diceInfo(id).kind === kind)); return all; };
  const guns = pool('gun', true);   // what a bot may carry
  const pick = dicePickWeighted;
  for (const b of gameBots) {
    const id = pick(guns), w = WEAPONS.find(x => x.id === id);
    b.weaponId = id; b.primaryId = b.secondaryId = id; b.activeSlot = 'primary';
    if (w) { b.botMag = w.mag; b.botAmmo = w.mag; b.botReserve = w.reserve || 90; }
    b.reloadUntil = 0; b.burstLeft = 0;
    if (players[b.id]) players[b.id].weaponId = id;
  }
  const r = Math.random(), kind = r < 0.7 ? 'gun' : r < 0.85 ? 'melee' : 'util';
  let list = pool(kind);
  const R = match.roulette;
  if (list.length > 1) list = list.filter(id => id !== R.id);
  const mine = pick(list);
  R.id = mine;
  const k = rngRollIn(mine, R.kit, null);   // into your second slot, then over the one you are not holding
  showAnnouncement('NEW ITEMS', `You: ${diceName(mine)}${DICE_KIND_TAG[k] || ''}`, '#66ddff', 2000);
  playSoundEvent('hitmarker', { volume: 0.9, minGap: 0, tier: 'blue' });
}
