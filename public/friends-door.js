// The way to your friends, as far as every page needs it: the button on the first screen, on the mode screen and in the lobby, and what somebody sees who
// opened a friend's link (…/?room=ABCD). The room itself is friends.js, fetched when somebody goes in. Read right before sushi-login.js.
(() => {
  'use strict';
  I18N.add({ 'Play with friends': '和朋友玩', 'WITH FRIENDS': '和朋友玩', 'Send a link and play together': '发个链接，一起玩', 'JOIN': '加入', 'A friend': '朋友', 'invites you to play': '请你一起玩', 'Your room is still there': '你的房间还在',
    'ROOM {code}': '房间 {code}', '{n} inside': '里面有 {n} 个人', 'This room is gone. You can open one of your own.': '这个房间没有了。你可以自己开一个。', 'This room is full.': '房间满了。' });
  const $ = id => document.getElementById(id), icon = window.PVP_ICON, code = /^[A-Za-z]{4}$/.exec(new URLSearchParams(location.search).get('room') || '')?.[0].toUpperCase();
  const button = (id, cls, html, before) => { const el = document.createElement('button'); el.type = 'button'; el.id = id; el.className = cls; el.innerHTML = html; before.before(el); return el; };

  if (code) {      // invited: who it is takes a moment (the server knows), that there is an invitation is clear at once
    window.PVP_INVITED = code; window.PVP_GO = 'JOIN';
    const note = document.createElement('p'); note.id = 'start-invite';
    const say = (name, about, small) => { note.innerHTML = `${name ? '<b data-no-i18n></b> ' : ''}<span>${about}</span><small>${small}</small>`; if (name) note.querySelector('b').textContent = name; };
    say(I18N.t('A friend'), 'invites you to play', `ROOM ${code}`);
    $('start-card').prepend(note);
    $('play-btn').textContent = 'JOIN';
    const look = setInterval(() => {
      if (typeof socket === 'undefined' || !socket.connected) return;
      clearInterval(look);
      socket.emit('roomPeek', { code }, r => {
        if (r?.ok && !r.full) { say(r.host, r.host ? 'invites you to play' : 'Your room is still there', `ROOM ${code}` + (r.people ? ` · ${r.people} inside` : '')); return; }
        window.PVP_INVITED = null; window.PVP_GO = 'PLAY';
        say('', r?.full ? 'This room is full.' : 'This room is gone. You can open one of your own.', '');
        $('play-btn').textContent = 'PLAY';
        const mine = $('sushi-main'); if (mine.dataset.yes === 'JOIN') mine.textContent = mine.dataset.yes = 'PLAY';
      });
    }, 200);
  }
  document.addEventListener('DOMContentLoaded', () => {
    const go = () => { window.PVP_INVITED = null; withPack('friends', () => PVP_FRIENDS.enter()); };
    button('friends-btn', '', `${icon('team')}<span><b>WITH FRIENDS</b><small>Send a link and play together</small></span>`, $('kit-btn')).addEventListener('click', go);
    bindTap(button('lobby-friends-btn', 'hud-btn', `${icon('team')}<span>WITH FRIENDS</span>`, $('lobby-duel-btn')), go);
  });
})();
