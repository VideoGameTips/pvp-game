(function(){
  'use strict';
  let selected='pistol_stealth_cipher',yaw=.3,ticket=0;
  const previews=new Map();
  function preview(skin){
    if(!previews.has(skin.id))previews.set(skin.id,prepViewModel(_smoothModelSkin(skin.build()),skin.weapon));
    return previews.get(skin.id);
  }
  function equip(skin){
    setModelSkin(skin.weapon,skin.id);
    if(!inLiveMatch()){
      const idx=WEAPONS.findIndex(w=>w.id===skin.weapon);
      if(WEAPONS[idx].slot==='secondary')selectedSecondaryIdx=idx;else selectedPrimaryIdx=idx;
    }
  }
  function open(){
    const skins=MODEL_SKINS.filter(s=>s.series==='stealth');
    if(!skins.some(s=>s.id===selected))selected=skins[0].id;
    const skin=skins.find(s=>s.id===selected),base=WEAPONS.find(w=>w.id===skin.weapon);
    const panel=PVP_UI.open('stealth-panel','STEALTH COLLECTION',`<div class="seg" role="tablist" aria-label="Stealth weapons">${skins.map(s=>`<button type="button" role="tab" data-stealth-skin="${s.id}" aria-pressed="${s.id===selected}" aria-selected="${s.id===selected}">${WEAPONS.find(w=>w.id===s.weapon).name}</button>`).join('')}</div>
      <div class="st-stage"><img alt="${skin.name}" draggable="false"></div>
      <div class="st-meta"><div><h3>${skin.name}</h3><div class="st-base">${base.name} &middot; Rare</div></div><span class="st-state"></span>
      <label class="st-rotation">Rotation<input aria-label="Weapon rotation" type="range" min="-180" max="180" value="${Math.round(yaw*180/Math.PI)}"></label></div>
      <div class="win-foot"><button type="button" class="btn main st-equip"></button><button type="button" class="btn st-range">Try in Range</button></div>`,{wide:true});
    const image=panel.querySelector('img'),slider=panel.querySelector('input'),button=panel.querySelector('.st-equip');
    const locked=isCaseSkinLocked(skin);
    const paint=()=>{
      const model=preview(skin),src=_renderWeaponIcon(model,{large:true,yaw});if(src)image.src=src;
      const on=!locked&&equippedModelSkins[skin.weapon]===skin.id;
      panel.querySelector('.st-state').textContent=locked?_caseHint(skin.id):on?'Equipped':'Available';
      button.textContent=locked?'Locked':on?'Equipped':'Equip';button.disabled=locked||on;
      panel.querySelector('.st-range').disabled=locked;
    };
    let queued=false,drag=null;
    const queue=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;if(panel.style.display!=='none'&&selected===skin.id)paint();});};
    slider.oninput=()=>{yaw=Number(slider.value)*Math.PI/180;queue();};
    const stage=panel.querySelector('.st-stage');
    stage.onpointerdown=e=>{drag={x:e.clientX,yaw};stage.setPointerCapture(e.pointerId);};
    stage.onpointermove=e=>{if(!drag)return;yaw=THREE.MathUtils.clamp(drag.yaw+(e.clientX-drag.x)*.012,-Math.PI,Math.PI);slider.value=Math.round(yaw*180/Math.PI);queue();};
    stage.onpointerup=stage.onpointercancel=()=>drag=null;
    panel.querySelectorAll('[data-stealth-skin]').forEach(b=>b.onclick=()=>{selected=b.dataset.stealthSkin;yaw=.3;open();});
    button.onclick=()=>{equip(skin);paint();panel.querySelector('[aria-selected="true"]').focus();};
    panel.querySelector('.st-range').onclick=async()=>{
      if(document.getElementById('overlay').style.display!=='none'){
        document.getElementById('play-btn').click();
        const started=await new Promise(resolve=>{
          let tries=0;const wait=()=>{if(inLobby&&currentUser){resolve(true);return;}if(++tries>=80){resolve(false);return;}setTimeout(wait,100);};wait();
        });
        if(!started){panel.querySelector('.st-state').textContent='Local profile could not start.';return;}
      }
      if(inLiveMatch()&&!await uiConfirm('Leave this match and test '+skin.name+' in the shooting range?'))return;
      equip(skin);closeOtherDialogs();teardownMatchWorld();
      const idx=WEAPONS.findIndex(w=>w.id===skin.weapon);
      if(WEAPONS[idx].slot==='secondary')selectedSecondaryIdx=idx;else selectedPrimaryIdx=idx;
      selectMode('range');
      const run=++ticket;let tries=0,there=false;
      const ready=()=>{
        const range=selectedModeConfig===GAME_MODE_CONFIGS.range;
        if(run!==ticket||(there&&!range))return;
        there=range;                                                   // (its map may still be on its way)
        if(there&&match?.roundActive&&!countdownActive){activeSlot=WEAPONS[idx].slot||'primary';equipActiveSlot();return;}
        if(++tries<60)setTimeout(ready,200);
      };ready();
    };
    paint();panel.querySelector('[aria-selected="true"]').focus();
  }
  window.PVE_STEALTH_SHOWROOM={open};
  window.addEventListener('DOMContentLoaded',()=>{
    const live=MODEL_SKINS.some(s=>s.series==='stealth'&&PVP_SHOP_CATALOG.skinLive(s.id));   // nothing to show while the series is archived
    const b=document.getElementById('stealth-open-btn'); if(live)b.addEventListener('click',open);else b.style.display='none';
  });
})();
