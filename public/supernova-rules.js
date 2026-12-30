(function(root){
  const rules={chargeMs:2600,reloadMs:3200,flightMs:4000,collapseMs:400,waveMs:1200,speed:6,
    starHp:120,starRadius:.65,blastRadius:12,damage:480,minDamage:120};
  rules.position=(s,age)=>{const t=Math.max(0,Math.min(rules.flightMs,age))/1000;return {x:s.x+s.dx*rules.speed*t,y:s.y+s.dy*rules.speed*t,z:s.z+s.dz*rules.speed*t};};
  rules.radius=age=>rules.blastRadius*Math.max(0,Math.min(1,age/rules.waveMs));
  rules.damageAt=distance=>Math.round(rules.damage+(rules.minDamage-rules.damage)*Math.min(1,Math.max(0,distance)/rules.blastRadius));
  rules.contact=(a,b,c,r)=>{
    const x=a.x-c.x,y=a.y-c.y,z=a.z-c.z,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    const q=x*x+y*y+z*z-r*r;if(q<=0)return 0;
    const den=dx*dx+dy*dy+dz*dz;if(den<1e-10)return null;
    const h=x*dx+y*dy+z*dz,d=h*h-den*q;if(d<0)return null;
    const t=(-h-Math.sqrt(d))/den;return t>=0&&t<=1?t:null;
  };
  if(typeof module!=='undefined'&&module.exports)module.exports=rules;else root.PVP_SUPERNOVA_RULES=rules;
})(typeof globalThis!=='undefined'?globalThis:this);
