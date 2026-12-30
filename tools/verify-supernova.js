'use strict';
const assert=require('node:assert/strict');
const R=require('../public/supernova-rules');
const create=require('../supernova-authority');
let time=10000;
const players={
  owner:{id:'owner',x:0,y:1.65,z:0,hp:300,team:'a',matchId:'room',weaponId:'supernova'},
  target:{id:'target',x:0,y:1.65,z:5,hp:600,team:'b',matchId:'room',weaponId:'ak20'},
  ally:{id:'ally',x:0,y:1.65,z:5,hp:300,team:'a',matchId:'room',weaponId:'ak20'},
  other:{id:'other',x:0,y:1.65,z:5,hp:300,team:'b',matchId:'elsewhere',weaponId:'ak20'},
};
const emitted=[],direct=[];
const authority=create({players,now:()=>time,hub:'hub',emit:(...a)=>emitted.push(a),reply:(...a)=>direct.push(a),
  blocked:(a,b)=>a.team===b.team,damage:(p,n)=>p.hp=Math.max(0,p.hp-n),credit:()=>{},weaponDamage:{ak20:25,railgun:200,supernova:480}});
const owner=players.owner,target=players.target,launch=(id='nova_owner_1',holdMs=0)=>{
  assert.ok(authority.event(owner,{action:'charge',id}));
  assert.equal(direct.at(-1)[2].readyIn,R.chargeMs);
  assert.equal(authority.event(owner,{action:'launch',id,x:0,y:1.65,z:1,dx:0,dy:0,dz:1}),false,'No early launch');
  time+=R.chargeMs;
  time+=holdMs;authority.update();assert.ok(authority.charges.has(owner.id),'Full charge stays held');
  assert.ok(authority.event(owner,{action:'launch',id,x:0,y:1.65,z:1,dx:0,dy:0,dz:1}));return authority.stars.get(id);
};
let s=launch('nova_owner_1',60000);
assert.equal(authority.event(owner,{action:'launch',id:s.id,x:0,y:1.65,z:1,dx:0,dy:0,dz:1}),false,'Cannot replay launch');
assert.equal(authority.event(players.other,{action:'intercept',id:s.id,x:0,y:1.65,z:1,weapon:'ak20'}),false,'Room isolation');
assert.equal(authority.event(target,{action:'intercept',id:s.id,x:0,y:1.65,z:1,weapon:'ak20'}),false,'A real shot is required');
const shoot=(p,weapon,id)=>{
  authority.recordShot(p,{projectileId:id,weapon,x:p.x,y:p.y,z:p.z,dx:0,dy:0,dz:-1});
  return authority.event(p,{action:'intercept',id:s.id,shotId:id,weapon,x:0,y:1.65,z:1});
};
assert.equal(shoot(players.ally,'railgun','friendly'),false,'Friendly fire blocked');
assert.ok(shoot(target,'ak20','shot1'));assert.equal(s.hp,95);
assert.equal(authority.event(target,{action:'intercept',id:s.id,shotId:'shot1',weapon:'ak20',x:0,y:1.65,z:1}),false,'One use per bullet');
assert.ok(shoot(target,'railgun','shot2'));assert.equal(authority.stars.size,0);
time+=R.flightMs+R.collapseMs+R.waveMs;authority.update();
assert.equal(emitted.some(e=>e[2].phase==='wave'),false,'Destroyed stars never blast');
assert.equal(target.hp,600);
s=launch('nova_owner_2');
const at=R.position(s,1000);assert.equal(at.z,7);assert.equal(at.y,1.65,'No projectile gravity');
assert.equal(authority.event(owner,{action:'impact',id:s.id,x:200,y:1.65,z:1}),false,'Cannot teleport impact');
assert.ok(authority.event(owner,{action:'impact',id:s.id,x:0,y:1.65,z:1}));
assert.equal(s.phase,'collapse');assert.equal(authority.event(target,{action:'waveHit',id:s.id,targetId:target.id}),false);
time+=R.collapseMs;authority.update();assert.equal(s.phase,'wave');
assert.equal(authority.event(target,{action:'waveHit',id:s.id,targetId:target.id}),false,'Wave must reach the target');
time+=600;authority.update();
assert.equal(authority.event(owner,{action:'waveHit',id:s.id,targetId:target.id}),false,'Shooter cannot forge another human hit');
assert.equal(authority.event(players.ally,{action:'waveHit',id:s.id,targetId:'ally'}),false);
target.shieldUntil=time+100;assert.equal(authority.event(target,{action:'waveHit',id:s.id,targetId:target.id}),false,'Spawn shields');
target.shieldUntil=0;assert.ok(authority.event(target,{action:'waveHit',id:s.id,targetId:target.id}));
assert.ok(target.hp<600&&target.hp>0);const remaining=target.hp;
assert.equal(authority.event(target,{action:'waveHit',id:s.id,targetId:target.id}),false);assert.equal(target.hp,remaining);
players.bot={id:'bot',ownerId:owner.id,isBot:true,x:1,y:0,z:3,hp:100,team:'b',matchId:'room'};
assert.ok(authority.event(owner,{action:'waveHit',id:s.id,targetId:'bot'}));assert.equal(players.bot.dead,true);
assert.equal(emitted.filter(e=>e[1]==='playerDied'&&e[2].targetId==='bot').length,1);
assert.ok(R.damageAt(0)>R.damageAt(6)&&R.damageAt(6)>R.damageAt(12));
assert.equal(R.radius(0),0);assert.equal(R.radius(R.waveMs),12);
time+=R.waveMs+600;authority.update();assert.equal(authority.stars.size,0);
time+=R.reloadMs;
assert.ok(authority.event(owner,{action:'charge',id:'nova_owner_3'}));owner.weaponId='ak20';authority.update();assert.equal(authority.charges.size,0,'Weapon swap cancels charge');
owner.weaponId='supernova';s=launch('nova_owner_4');owner.matchId='new-room';authority.update();assert.equal(authority.stars.size,0,'Leaving a room cleans the star');
assert.equal(R.contact({x:0,y:0,z:0},{x:10,y:0,z:0},{x:5,y:0,z:0},1),.4,'Swept contact catches fast bullets');
assert.equal(R.contact({x:0,y:3,z:0},{x:10,y:3,z:0},{x:5,y:0,z:0},1),null);
console.log('Supernova authority: charge gating, slow flight, shot validation/replay, shoot-down cancellation, expanding wave, teams/shields, bot deaths and room cleanup passed.');
