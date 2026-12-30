// A ROOM FOR FRIENDS. Somebody opens one and gets four letters and a link; whoever opens the link is in it too, without signing up. The host says what is
// played and starts. A match of a room is a lobby match like any other (startLobbyMatch in server.js), and afterwards everybody is still in the room.
// Nothing of this is written down: a restart of the server ends every room. The page's side of it: public/friends.js.
//
//   in    roomPeek { code } · roomMake { play } · roomJoin { code } · roomLeave · roomPlay { play } · roomOut { id } · roomStart · roomReady (the map is here)
//         each is answered through its callback: { ok: true, … } or { why }
//   out   roomState { code, host, play, people: [{ id, name, busy }], news: { what, name } } to everybody in it · roomOver { why } to somebody who no longer is
//         lobbyStart { room, … }: a match begins · roomGo { people } once the map is there on every computer: now · roomGo { off: true }: it does not, somebody is missing
//   why   gone: no such room · full · out: the host sent you away · often: too many tries · few / many: not the right number of people for this · host: only
//         the host may · soon: it is only just beginning
//   news  came · went · cut (the line) · out (sent away) · host (that person is the host now)
const LETTERS = 'BCDFGHJKMNPQRSTVWXYZ';                      // no O I L, which look like 0 and 1, and no other vowel: they would make words
const MOST_PEOPLE = 10, MOST_ROOMS = 3000, EMPTY_MS = 30 * 60000, START_AGAIN_MS = 4000, MAP_WAIT_MS = 15000;
const ROOMS_EACH = 60, WRONG_CODES = 60;                     // by one address, in ten minutes (a whole class may share one)

// What a room can play: the mode (and its map, when it has only one), for how many people, who is with whom, and how many bots fill it up ([with the first side, against it]).
const each = i => 'solo' + i, two = i => i % 2 ? 'enemy' : 'ally', upTo = most => n => [0, Math.max(0, most - n)];
const PLAYS = {
  duel: { mode: '1v1', from: 2, to: 2, team: two, bots: () => [0, 0] },
  team: { mode: '5v5', from: 2, to: 5, team: () => 'ally', bots: n => [5 - n, 5] },
  sides: { mode: '5v5', from: 2, to: 10, team: two, bots: n => [5 - Math.ceil(n / 2), 5 - Math.floor(n / 2)] },
  farm: { mode: 'laststand', map: 'battlefield', from: 2, to: 4, team: () => 'ally', bots: n => [4 - n, 0] },
  race: { mode: 'parkour', map: 'parkour', from: 2, to: 6, team: each, bots: () => [0, 0] },
  // everybody for themselves: each a side of their own, and bots until there are enough of them
  ffa: { mode: 'ffa5', from: 2, to: 10, team: each, bots: upTo(8) },
  pies: { mode: 'piefight', from: 2, to: 10, team: each, bots: upTo(8) },
  rockets: { mode: 'rocket_rumble', from: 2, to: 8, team: each, bots: upTo(6) },
  snipers: { mode: 'sniper_only', from: 2, to: 10, team: each, bots: upTo(6) },
};

module.exports = function friendRooms({ io, players, start, isIdle, addressOf, triesOf, countTry }) {
  const rooms = new Map(), roomOf = new Map();               // code -> room · somebody's socket -> the room they are in

  function newCode() {
    for (;;) {
      const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
      if (!rooms.has(code) && new Set(code).size > 2) return code;
    }
  }
  function tell(room, news = null) {
    const people = room.people.map(id => ({ id, name: players[id]?.name || '?', busy: !isIdle(players[id]) }));
    for (const id of room.people) io.to(id).emit('roomState', { code: room.code, host: room.host, play: room.play, people, news });
  }
  function leave(id, what) {
    const room = roomOf.get(id);
    if (!room) return;
    const name = players[id]?.name || '?';
    roomOf.delete(id);
    room.people = room.people.filter(other => other !== id);
    ready(room, id);
    room.emptyAt = room.people.length ? 0 : Date.now();
    if (room.host === id) {                                  // the next one in the row is the host from now on
      room.host = room.people[0] || null;
      if (room.host) tell(room, { what: 'host', name: players[room.host]?.name || '?', gone: name, how: what });
    } else tell(room, { what, name });
  }
  // Everybody begins at the same moment: when the map is there on all computers, or the slowest has had its time. (Somebody who left is not waited for.)
  function ready(room, id) {
    if (room.begins?.waiting.delete(id) && !room.begins.waiting.size) room.begins.go();
  }
  function begin(room, ids) {
    const from = PLAYS[room.play].from, begins = room.begins = { waiting: new Set(ids) };
    begins.go = () => {
      clearTimeout(begins.late);
      if (room.begins !== begins) return;
      room.begins = null;
      const people = ids.filter(id => room.people.includes(id)), said = people.length < from || people[0] !== ids[0] ? { off: true } : { people };      // (the first one is the match's host)
      for (const id of people) io.to(id).emit('roomGo', said);
    };
    begins.late = setTimeout(begins.go, MAP_WAIT_MS);
  }
  function enter(id, room) {
    if (roomOf.get(id) === room) { tell(room); return; }
    leave(id, 'went');
    room.people.push(id);
    room.host ||= id;
    room.emptyAt = 0;
    roomOf.set(id, room);
    tell(room, { what: 'came', name: players[id]?.name || '?' });
  }
  // The room somebody asks for by its letters, or why not. (Letters tried at random are counted.)
  function find(data, who) {
    if (who !== 'here' && triesOf('room code', who).n >= WRONG_CODES) return { why: 'often' };
    const code = typeof data.code === 'string' ? data.code.trim().toUpperCase() : '', room = code.length === 4 ? rooms.get(code) : null;
    if (!room) { countTry('room code', who, 10); return { why: 'gone' }; }
    return { room };
  }
  setInterval(() => { for (const room of rooms.values()) if (room.emptyAt && Date.now() - room.emptyAt > EMPTY_MS) rooms.delete(room.code); }, 60000).unref();

  function attach(socket) {
    const id = socket.id, who = addressOf(socket.handshake.headers, socket.handshake.address), me = () => players[id];
    const known = () => me()?.account || id;                 // (sent away: the account, so that a new page is no way back in)
    const on = (name, answer) => socket.on(name, (data, say) => {
      const said = answer(data && typeof data === 'object' ? data : {}) || { ok: true };
      if (typeof say === 'function') say(said);
    });
    const asHost = act => data => {
      const room = roomOf.get(id);
      return !room ? { why: 'gone' } : room.host !== id ? { why: 'host' } : act(room, data);
    };
    on('roomPeek', data => {
      const { room, why } = find(data, who);
      return why ? { why } : { ok: true, code: room.code, host: players[room.host]?.name || null, people: room.people.length, full: room.people.length >= MOST_PEOPLE };
    });
    on('roomMake', data => {
      let room = roomOf.get(id);
      if (!me()) return { why: 'gone' };
      if (!room) {
        if (rooms.size >= MOST_ROOMS || who !== 'here' && triesOf('room', who).n >= ROOMS_EACH) return { why: 'often' };
        countTry('room', who, 10);
        const code = newCode();
        rooms.set(code, room = { code, host: null, play: Object.hasOwn(PLAYS, data.play) ? data.play : 'duel', people: [], out: new Set(), emptyAt: 0, startedAt: 0, begins: null });
        enter(id, room);
      }
      return { ok: true, code: room.code };
    });
    on('roomJoin', data => {
      const { room, why } = find(data, who);
      if (why || !me()) return { why: why || 'gone' };
      if (room.out.has(known())) return { why: 'out' };
      if (roomOf.get(id) !== room && room.people.length >= MOST_PEOPLE) return { why: 'full' };
      enter(id, room);
      return { ok: true, code: room.code };
    });
    on('roomLeave', () => leave(id, 'went'));
    on('roomPlay', asHost((room, { play }) => {
      if (!Object.hasOwn(PLAYS, play) || play === room.play) return;
      room.play = play;
      tell(room);
    }));
    on('roomOut', asHost((room, data) => {
      const other = data.id;
      if (other === id || !room.people.includes(other)) return;
      room.out.add(players[other]?.account || other);
      io.to(other).emit('roomOver', { why: 'out' });
      leave(other, 'out');
    }));
    on('roomStart', asHost(room => {
      const play = PLAYS[room.play], n = room.people.length;
      if (n < play.from) return { why: 'few' };
      if (n > play.to) return { why: 'many' };
      if (Date.now() - room.startedAt < START_AGAIN_MS) return { why: 'soon' };
      room.startedAt = Date.now();
      // The host first (the match runs on that computer), the others in a new order every time, so that nobody is always on the same side.
      const rest = room.people.filter(other => other !== id);
      for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
      const [allyBots, enemyBots] = play.bots(n);
      begin(room, [id, ...rest]);
      start(play, [id, ...rest].map((sid, i) => ({ socketId: sid, team: play.team(i) })), { room: room.code, play: room.play, allyBots, enemyBots });
    }));
    on('roomReady', () => { if (roomOf.has(id)) ready(roomOf.get(id), id); });
  }
  // Somebody went into a match or came out of one: the others see that.
  function moved(id) { const room = roomOf.get(id); if (room) tell(room); }

  return { attach, moved, gone: id => leave(id, 'cut') };
};
module.exports.PLAYS = PLAYS;
