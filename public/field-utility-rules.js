(function(root){
  const specs={
    // The jump pad is stuck to whatever you aim at (up to `reach` metres), never runs out (uses 0) and never wears out (no lifetime, no launch
    // count). Each player can have `active` of them down at once: placing another takes the oldest away.
    bounce_pad:{uses:0,radius:.95,height:18,forward:12,lifetime:0,launches:0,active:3,reach:12},
    bear_trap:{uses:2,radius:2,damage:35,rootMs:800,hp:30},
  };
  function launch(gravity){
    const up=Math.sqrt(2*gravity*18);
    return {up,forward:12/(2*up/gravity),duration:2*up/gravity};
  }
  function launchWall(gravity){const up=Math.sqrt(2*gravity*5);return {up,out:16/(2*up/gravity)};}      // off a wall: a short hop and a long way out
  function launchDown(gravity){return Math.sqrt(2*gravity*4);}                                          // off a ceiling: driven downward
  const api={specs,launch,launchWall,launchDown};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.PVP_FIELD_RULES=api;
})(typeof window!=='undefined'?window:globalThis);
