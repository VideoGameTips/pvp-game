'use strict';
module.exports=function({players,emit,blocked,damage,credit,hub,onDeath=()=>{},now=Date.now}){
  const flights=new Map(),burns=new Map();
  const validPoint=d=>d&&[d.x,d.y,d.z].every(Number.isFinite)&&[d.x,d.y,d.z].every(n=>Math.abs(n)<10000);
  const key=(source,id)=>source.id+':'+id;
  function allowed(source,target){return source&&target&&source.id!==target.id&&!target.dead&&source.matchId===target.matchId&&source.matchId!=='lobby'&&source.matchId!==hub&&!blocked(source,target);}
  function touch(source,target,time){
    if(!allowed(source,target)||time<(target.shieldUntil||0))return;
    let b=burns.get(target.id);
    if(!b||b.target!==target||b.match!==target.matchId||b.left<=0||time>b.until){b={target,source,match:target.matchId,nextTail:time+1000,nextZone:time+100,left:5};burns.set(target.id,b);}
    b.source=source;b.left=5;b.until=time+5000;
    if(!b.shownAt||time-b.shownAt>=1000){b.shownAt=time;emit(target.matchId,'flareBurn',{targetId:target.id,duration:5000});}return b;
  }
  function event(client,d){
    if(!client||!d||typeof d.id!=='string'||d.id.length>180)return false;
    const source=players[d.sourceId||client.id];
    if(!source||(source!==client&&(!source.isBot||source.ownerId!==client.id)))return false;
    const id=key(source,d.id),time=now();
    if(d.action==='start'){
      if(source.dead||!validPoint(d)||source.matchId==='lobby'||source.matchId===hub||source.weaponId!=='flare'||flights.has(id))return false;
      if(Math.hypot(d.x-source.x,d.y-(source.y||1),d.z-source.z)>8||time-(source._flareAt||0)<60)return false;
      if([...flights.values()].filter(f=>f.source===source).length>=12)return false;
      source._flareAt=time;flights.set(id,{id:d.id,source,match:source.matchId,origin:{x:d.x,y:d.y,z:d.z},at:time,hits:new Set()});return true;
    }
    const f=flights.get(id);
    if(!f||f.match!==source.matchId||f.until||time-f.at>5500||!validPoint(d))return false;
    if(Math.hypot(d.x-f.origin.x,d.y-f.origin.y,d.z-f.origin.z)>Math.max(8,(time-f.at)*.13+8))return false;
    if(d.action==='land'){
      Object.assign(f,{x:d.x,y:d.y,z:d.z,until:time+8000});
      emit(f.match,'flareGround',{id:f.id,sourceId:source.id,x:f.x,y:f.y,z:f.z,duration:8000});return true;
    }
    if(d.action==='contact'){
      const target=players[d.targetId];
      if(!allowed(source,target)||f.hits.has(target.id)||Math.hypot(d.x-target.x,d.y-(target.y||1),d.z-target.z)>3)return false;
      f.hits.add(target.id);return !!touch(source,target,time);
    }
    return false;
  }
  function hurt(b,amount){
    const {target,source}=b,before=target.hp;
    damage(target,amount);credit(source,before-target.hp);
    emit(b.match,'playerHit',{targetId:target.id,hp:target.hp,dealt:before-target.hp,shooterId:source.id,weapon:'flare_burn',periodic:true,environmentSeq:target.environmentSeq||0});
    if(target.hp<=0){target.dead=true;target.deaths=(target.deaths||0)+1;source.kills=(source.kills||0)+1;source.matchKills=(source.matchKills||0)+1;
      emit(b.match,'playerDied',{targetId:target.id,killerId:source.id,weapon:'flare_burn'});onDeath(target);}
  }
  function update(){
    const time=now(),inside=new Set();
    for(const [id,f] of flights){
      if(players[f.source.id]!==f.source||f.source.matchId!==f.match||time>=(f.until||f.at+5500)){flights.delete(id);continue;}
      if(!f.until)continue;
      for(const target of Object.values(players)){
        if(!allowed(f.source,target)||time<(target.shieldUntil||0)||Math.hypot(target.x-f.x,target.z-f.z)>3.75||Math.abs((target.y||1)-f.y)>2.5)continue;
        inside.add(target.id);
        const b=touch(f.source,target,time);if(!b)continue;b.nextTail=time+1000;
        if(time-(b.lastInside??-Infinity)>100)b.nextZone=time+100;b.lastInside=time;
        if(time>=b.nextZone){const ticks=Math.min(5,Math.floor((time-b.nextZone)/100)+1);b.nextZone+=ticks*100;hurt(b,ticks*10);}
      }
    }
    for(const [id,b] of burns){
      if(players[id]!==b.target||b.target.dead||b.target.matchId!==b.match||b.source.matchId!==b.match||time>b.until+1000||b.left<=0){burns.delete(id);continue;}
      if(inside.has(id))continue;
      b.nextZone=time+100;
      if(time>=b.nextTail){b.nextTail+=1000;b.left--;if(allowed(b.source,b.target)&&time>=(b.target.shieldUntil||0))hurt(b,10);}
    }
  }
  function clear(target){burns.delete(target.id);}
  return {event,update,clear,flights,burns};
};
