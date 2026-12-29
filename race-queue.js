// TWO WHO RUN ALONE. Whoever is on the parkour course by themselves says so, quietly. As soon as somebody else is there too, both are asked, and when both
// want to, they go into a race of their own. Nobody is taken out of a run without a yes, and nobody is asked twice about the same one within a while.
// Nothing of this is written down. The page's side of it: public/parkour-online.js.
//   in    raceHere { on }  I run alone here (on: false: no longer) · raceAnswer { id, yes }  about the one you were asked about
//   out   raceFound { id, name, ms }  somebody else is here: a race? · raceWaits { id }  they have said yes · raceGone { id }  nothing comes of it
//         and lobbyStart { race: true, … } for both when both have said yes
const ASK_MS = 20000, AGAIN_MS = 90000;

module.exports = function raceQueue({ io, players, start }) {
  const here = new Map();                                    // somebody's socket -> { other, yes, late, not: Map(another one -> until when they are left alone) }

  function apart(id) {                                       // nothing comes of it: both can be asked about somebody else
    const me = here.get(id), other = me?.other;
    if (!other) return;
    clearTimeout(me.late);
    for (const [one, two] of [[id, other], [other, id]]) {
      const s = here.get(one);
      if (s) { s.other = null; s.yes = false; s.not.set(two, Date.now() + AGAIN_MS); }
      io.to(one).emit('raceGone', { id: two });
    }
  }
  function off(id) { apart(id); if (here.delete(id)) meet(); }
  function meet() {
    const now = Date.now(), free = id => !here.get(id).other && players[id], alone = (a, b) => (here.get(a).not.get(b) || 0) > now || (here.get(b).not.get(a) || 0) > now;
    for (const a of here.keys()) for (const b of here.keys()) {
      if (a === b || !free(a) || !free(b) || alone(a, b)) continue;
      const late = setTimeout(() => { apart(a); meet(); }, ASK_MS);
      for (const [one, two] of [[a, b], [b, a]]) {
        Object.assign(here.get(one), { other: two, yes: false, late });
        io.to(one).emit('raceFound', { id: two, name: players[two].name || '?', ms: ASK_MS });
      }
    }
  }
  setInterval(() => { if (here.size > 1) meet(); }, 5000).unref();      // (those who said no a while ago)

  function attach(socket) {
    const id = socket.id;
    socket.on('raceHere', data => {
      if (data?.on !== true) { off(id); return; }
      if (!players[id] || here.has(id)) return;
      here.set(id, { other: null, yes: false, late: null, not: new Map() });
      meet();
    });
    socket.on('raceAnswer', data => {
      const me = here.get(id), other = me?.other, them = here.get(other);
      if (!them || data?.id !== other) return;
      if (data.yes !== true) { apart(id); meet(); return; }
      me.yes = true;
      if (!them.yes) { io.to(other).emit('raceWaits', { id }); return; }
      clearTimeout(me.late);
      here.delete(id); here.delete(other);
      start([other, id]);                                    // (whoever said yes first is the host: that page has been waiting)
    });
  }
  return { attach, gone: off };
};
