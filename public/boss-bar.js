// The long red bar of somebody with a boss's health: a boss, the juggernaut.  bossBar(name, hp, max) shows it, bossBar() puts it away. (match.css)
let _bossBar = null;
function bossBar(name, hp, max) {
  if (!_bossBar) {
    if (!name) return;
    const box = document.createElement('div');
    box.id = 'boss-bar';
    box.innerHTML = '<p><span></span><b></b></p><div><i class="was"></i><i></i></div>';
    document.getElementById('hud').append(box);
    _bossBar = { box, name: box.querySelector('span'), left: box.querySelector('b') };
  }
  const B = _bossBar;
  B.box.hidden = !name;
  if (!name) return;
  if (B.said !== name) B.name.textContent = B.said = name;
  const left = Math.ceil(Math.max(0, Math.min(max, hp)));
  if (B.hp === left) return;
  B.hp = left;
  B.left.textContent = left.toLocaleString('en-US');
  B.box.style.setProperty('--left', left / max);
}
