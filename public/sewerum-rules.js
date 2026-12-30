(function(root, factory) {
  const rules = factory();
  if (typeof module === 'object' && module.exports) module.exports = rules;
  else root.PVP_SEWERUM = rules;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const capacity = 200, duration = 3000, regeneration = 100, cooldown = 8000, doses = 3;
  function state(player) {
    if (!player._sewerum || player._sewerum.match !== player.matchId) {
      player._sewerum = { match: player.matchId, shield: 0, until: 0, last: 0, readyAt: 0, left: doses };
    }
    return player._sewerum;
  }
  function tick(player, now = Date.now()) {
    const s = state(player);
    if (player.dead || now >= s.until || s.shield <= 0) { s.shield = 0; s.until = 0; s.last = now; }
    else {
      // Keep fractional time, not fractional HP, so overflow never adds noisy decimals to health.
      const gain = Math.floor(Math.max(0, now - s.last) * regeneration / 1000);
      s.shield = Math.min(capacity, s.shield + gain);
      s.last = s.shield === capacity ? now : s.last + gain * 1000 / regeneration;
    }
    return s;
  }
  function activate(player, now = Date.now(), unlimited = false) {
    const s = tick(player, now);
    if (player.dead || player.hp <= 0 || s.shield > 0 || now < s.readyAt || !unlimited && s.left <= 0) return false;
    if (!unlimited) s.left--;
    Object.assign(s, { shield: capacity, until: now + duration, last: now, readyAt: now + cooldown });
    return true;
  }
  function damage(player, amount, now = Date.now()) {
    if (!Number.isFinite(amount) || amount <= 0) return { absorbed: 0, lost: 0 };
    const s = tick(player, now), absorbed = Math.min(s.shield, amount);
    s.shield -= absorbed;
    if (s.shield <= 0) s.until = 0;
    const before = player.hp;
    player.hp = Math.max(0, before - (amount - absorbed));
    return { absorbed, lost: before - player.hp };
  }
  function snapshot(player, now = Date.now()) {
    const s = tick(player, now);
    return { shield: s.shield, remainingMs: Math.max(0, s.until - now), cooldownMs: Math.max(0, s.readyAt - now), left: s.left };
  }
  function restore(player, data, now = Date.now()) {
    player._sewerum = { match: player.matchId, shield: Math.max(0, Math.min(capacity, data.shield || 0)),
      until: now + Math.max(0, Math.min(duration, data.remainingMs || 0)), last: now,
      readyAt: now + Math.max(0, Math.min(cooldown, data.cooldownMs || 0)), left: Math.max(0, Math.min(doses, data.left ?? doses)) };
  }
  function reset(player) { if (player) delete player._sewerum; }
  return { capacity, duration, regeneration, cooldown, doses, tick, activate, damage, snapshot, restore, reset };
});
