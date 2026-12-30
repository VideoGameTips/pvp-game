'use strict';
const R=require('./public/supernova-rules');
module.exports=function({players,emit,reply,blocked,damage,credit,weaponDamage,hub,onDeath=()=>{},now=Date.now}){
  const charges=new Map(),stars=new Map(),shots=new Map();
  const point=d=>d&&[d.x,d.y,d.z].every(Number.isFinite)&&[d.x,d.y,d.z].every(n=>Math.abs(n)<10000);
  const live=p=>p&&!p.dead&&p.matchId&&p.matchId!=='lobby'&&p.matchId!==hub;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  function state(s,phase,extra={}){emit(s.match,'supernovaState',{id:s.id,requestId:s.requestId,ownerId:s.owner.id,phase,x:s.pos.x,y:s.pos.y,z:s.pos.z,dx:s.dx,dy:s.dy,dz:s.dz,hp:s.hp,...extra});}
  function remove(s,phase='clear'){state(s,phase);stars.delete(s.id);}
  function collapse(s,pos){if(s.phase!=='flight')return;s.pos={...pos};s.phase='collapse';s.phaseAt=now();state(s,'collapse');}
  function recordShot(p,d){
    if(!live(p)||!point(d)||![d.dx,d.dy,d.dz].every(Number.isFinite)||d.weapon==='supernova'||!(weaponDamage[d.weapon]>0))return;
    if(distance(d,p)>8)return;
    const len=Math.hypot(d.dx,d.dy,d.dz);if(len<.5||len>1.5)return;
    const id=typeof d.projectileId==='string'&&d.projectileId.length<180?d.projectileId:null;
    const list=shots.get(p.id)||[];const time=now();
    const recent=list.filter(s=>time-s.at<2000);
    if(id&&recent.some(s=>s.id===id))return;
    recent.push({id,weapon:d.weapon,at:time,match:p.matchId,x:d.x,y:d.y,z:d.z,dx:d.dx/len,dy:d.dy/len,dz:d.dz/len});
    shots.set(p.id,recent.slice(-160));
  }
  function event(client,d={}){
    if(!client||!d||typeof d.action!=='string')return false;
    const time=now();
    if(d.action==='cancel'){charges.delete(client.id);return true;}
    if(d.action==='reset'){charges.delete(client.id);shots.delete(client.id);for(const s of stars.values())if(s.owner===client)remove(s);return true;}
    if(d.action==='charge'){
      if(!live(client)||client.weaponId!=='supernova'||charges.has(client.id)||time-(client._supernovaAt??-Infinity)<R.reloadMs||stars.size>=128)return false;
      if(typeof d.id!=='string'||!d.id.startsWith('nova_'+client.id+'_')||d.id.length>160||stars.has(d.id))return false;
      charges.set(client.id,{id:d.id,at:time,match:client.matchId,owner:client});
      reply(client.id,'supernovaState',{phase:'charging',requestId:d.id,readyIn:R.chargeMs});return true;
    }
    if(d.action==='launch'){
      const c=charges.get(client.id),len=Math.hypot(d.dx,d.dy,d.dz);
      if(!c||c.owner!==client||c.match!==client.matchId||c.id!==d.id||!live(client)||client.weaponId!=='supernova'||time-c.at<R.chargeMs||!point(d)||![d.dx,d.dy,d.dz].every(Number.isFinite)||Math.abs(len-1)>.02||distance(d,client)>5)return false;
      charges.delete(client.id);client._supernovaAt=time;
      const s={id:c.id,requestId:c.id,owner:client,match:client.matchId,x:d.x,y:d.y,z:d.z,dx:d.dx/len,dy:d.dy/len,dz:d.dz/len,born:time,phase:'flight',pos:{x:d.x,y:d.y,z:d.z},hp:R.starHp,hits:new Set()};
      stars.set(s.id,s);state(s,'flight');return true;
    }
    const s=stars.get(d.id);if(!s||players[s.owner.id]!==s.owner||s.match!==client.matchId)return false;
    if(d.action==='impact'){
      if(client!==s.owner||s.phase!=='flight'||!point(d))return false;
      const at=R.position(s,time-s.born);if(distance(at,d)>2)return false;collapse(s,d);return true;
    }
    if(d.action==='intercept'){
      const shooter=players[d.sourceId||client.id];
      if(!live(shooter)||shooter.matchId!==s.match||(shooter!==client&&(!shooter.isBot||shooter.ownerId!==client.id))||s.phase!=='flight'||shooter===s.owner||blocked(s.owner,shooter)||!point(d))return false;
      const at=R.position(s,time-s.born);if(distance(at,d)>R.starRadius+2)return false;
      const list=shots.get(shooter.id)||[];
      const shot=list.findLast(q=>q.match===s.match&&time-q.at<=2000&&q.weapon===d.weapon&&(!d.shotId||q.id===d.shotId));
      if(!shot)return false;
      const dx=d.x-shot.x,dy=d.y-shot.y,dz=d.z-shot.z,t=dx*shot.dx+dy*shot.dy+dz*shot.dz;
      if(t<-.5||t>600||Math.hypot(dx-shot.dx*t,dy-shot.dy*t,dz-shot.dz*t)>R.starRadius+.35)return false;
      list.splice(list.indexOf(shot),1);
      s.hp-=Math.max(1,Math.min(480,weaponDamage[shot.weapon]));
      if(s.hp<=0)remove(s,'destroyed');else state(s,'damaged');return true;
    }
    if(d.action==='waveHit'){
      const target=players[d.targetId];
      if(s.phase!=='wave'||time-s.phaseAt>R.waveMs+500||!target||target.dead||target.matchId!==s.match||s.hits.has(target.id)||target===s.owner||blocked(s.owner,target)||time<(target.shieldUntil||0))return false;
      if(target!==client&&(!target.isBot||target.ownerId!==client.id))return false;
      const center={x:target.x,y:(target.y||0)+(target.isBot ? .9 : -.6),z:target.z},dist=distance(center,s.pos);
      if(dist>Math.min(R.blastRadius+1,R.radius(time-s.phaseAt)+1))return false;
      s.hits.add(target.id);const before=target.hp;damage(target,R.damageAt(Math.max(0,dist-.6)));credit(s.owner,before-target.hp);
      emit(s.match,'playerHit',{targetId:target.id,hp:target.hp,dealt:before-target.hp,shooterId:s.owner.id,weapon:'supernova',environmentSeq:target.environmentSeq||0});
      if(target.hp<=0){target.dead=true;target.deaths=(target.deaths||0)+1;s.owner.kills=(s.owner.kills||0)+1;s.owner.matchKills=(s.owner.matchKills||0)+1;
        emit(s.match,'playerDied',{targetId:target.id,killerId:s.owner.id,weapon:'supernova'});onDeath(target);}
      return true;
    }
    return false;
  }
  function update(){
    const time=now();
    for(const [id,c]of charges)if(players[id]!==c.owner||!live(c.owner)||c.owner.weaponId!=='supernova'||c.owner.matchId!==c.match)charges.delete(id);
    for(const [id,list]of shots){const p=players[id];if(!p||!live(p))shots.delete(id);else shots.set(id,list.filter(s=>time-s.at<2000&&s.match===p.matchId));}
    for(const s of stars.values()){
      if(players[s.owner.id]!==s.owner||s.owner.matchId!==s.match){remove(s);continue;}
      if(s.phase==='flight'){s.pos=R.position(s,time-s.born);if(time-s.born>=R.flightMs)collapse(s,s.pos);}
      else if(s.phase==='collapse'&&time-s.phaseAt>=R.collapseMs){s.phase='wave';s.phaseAt=time;state(s,'wave');}
      else if(s.phase==='wave'&&time-s.phaseAt>R.waveMs+500)remove(s);
    }
  }
  return {event,recordShot,update,stars,charges};
};
