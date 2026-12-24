// The long red bar of somebody with a boss's health: a boss, the juggernaut.
let _bossBar = null;
function bossBar() {
  if (_bossBar) return _bossBar;
  const root = document.createElement('div');
  root.id = 'jugg-boss';
  root.style.cssText = 'position:fixed;left:50%;top:58px;transform:translateX(-50%);width:min(560px,86vw);z-index:60;pointer-events:none;display:none;font-family:"Courier New",monospace;text-align:center';
  const name = document.createElement('div');
  name.style.cssText = 'font:700 13px "Courier New",monospace;letter-spacing:4px;color:#ff6a5a;text-shadow:0 0 10px rgba(255,40,20,.7),0 1px 2px #000;margin-bottom:3px';
  const track = document.createElement('div');
  track.style.cssText = 'position:relative;height:16px;background:rgba(10,4,4,.82);border:2px solid #7a1f18;border-radius:3px;box-shadow:0 0 14px rgba(255,40,20,.35),inset 0 0 8px #000;overflow:hidden';
  const fill = document.createElement('div');
  fill.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(#ff5a46,#a81a12);transition:width .12s linear';
  const ghost = document.createElement('div');
  ghost.style.cssText = 'position:absolute;left:0;top:0;bottom:0;width:100%;background:rgba(255,220,200,.55);transition:width .9s ease-out .25s';
  const num = document.createElement('div');
  num.style.cssText = 'position:absolute;inset:0;font:700 11px/16px "Courier New",monospace;color:#fff;letter-spacing:1px;text-shadow:0 1px 2px #000';
  track.appendChild(ghost); track.appendChild(fill); track.appendChild(num);
  root.appendChild(name); root.appendChild(track);
  document.body.appendChild(root);
  return (_bossBar = { root, name, fill, ghost, num });
}
