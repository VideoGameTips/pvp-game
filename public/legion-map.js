// Legion's Roman ruins stay on the same scaled stud grid as the V5 blockouts.
(() => {
  'use strict';
  const ID='legion',S=.75,Y=.375,rooms=[],stairs=[],doors=[],links=[],rotunda=[];
  registerMap(ID);setMapBounds(ID,160*S,240*S);
  const group=MAP_GROUPS[ID];
  const material=new THREE.MeshPhongMaterial({color:0xffffff,map:CONCEPT_WHITE.map.clone(),specular:0x000000,shininess:0});
  material.map.userData.mapSurface=true;
  const block=(x,z,w,d,top,base=0)=>addMapBox(ID,x,(top+base)/2,z,w,top-base,d,0xffffff);
  block(0,0,160*S,240*S,0,-.25);
  MAP_VOID[ID]={halfX:80*S,halfZ:120*S,rects:[{x0:-80*S,x1:80*S,z0:-120*S,z1:120*S}],killY:-9,far:12};
  // Row runs give the rotunda a stepped circular outline with matching collision.
  for(let z=-23;z<24;z+=2)for(let x=-23;x<24;) {
    const inside=u=>u*u+z*z<=24*24;
    if(!inside(x)){x+=2;continue;}
    const start=x;while(x<24&&inside(x)){rotunda.push({x:x*S,z:z*S,y:32*Y});x+=2;}
    block((start+x-2)/2*S,z*S,(x-start)*S,2*S,32*Y,31*Y);
  }
  const columns=[[20,0],[-20,0],[0,20],[0,-20],[14,14],[14,-14],[-14,14],[-14,-14]];
  for(const [x,z] of columns){block(x*S,z*S,2*S,2*S,31*Y);block(x*S,z*S,2*S,2*S,36*Y,32*Y);}
  const ramp=(x,z,ux,uz,run,rise,width)=>{
    const first=group.children.length;
    addRamp(ID,x,z,ux,uz,{run,rise,width,landing:0,color:0xffffff});
    const mesh=group.children[first],{position,normal,uv}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(Math.abs(normal.getZ(i))>.5)uv.setXY(i,x/4,y/4);
      else if(Math.abs(normal.getX(i))>.95)uv.setXY(i,z/4,y/4);
      else uv.setXY(i,x*Math.hypot(1,normal.getY(i)>0?rise/run:0)/4,z/4);
    }
    mesh.material.dispose();mesh.material=material;mesh.userData.mapStatic=true;
  };
  // The gallery's two side channels leave headroom over the lower half of each climb.
  for(let z=-87;z<88;z+=2)for(let x=-51;x<52;) {
    const gallery=u=>(Math.abs(u)>=36&&Math.abs(u)<=52&&Math.abs(z)<=72||
      Math.abs(z)>=72&&Math.abs(z)<=88&&Math.abs(u)<=52)&&
      !(Math.abs(z)<=3&&Math.abs(u)>=40);
    if(!gallery(x)){x+=2;continue;}
    const start=x;while(x<52&&gallery(x))x+=2;
    block((start+x-2)/2*S,z*S,(x-start)*S,2*S,16*Y,15*Y);
  }
  for(const side of [-1,1]) {
    ramp(side*56*S,0,-side,0,32*S,32*Y,6*S);
    ramp(0,side*56*S,0,-side,32*S,32*Y,6*S);
    for(const edge of [-1,1]) {
      block(side*40*S,edge*3.5*S,4*S,S,16*Y,15*Y);
      block(edge*3.5*S,side*40*S,S,4*S,16*Y,15*Y);
      block(edge*8*S,side*56*S,8*S,32*S,16*Y,15*Y);
      links.push({x:edge*8*S,z:side*56*S,y:16*Y,width:8*S,depth:32*S});
    }
    for(const x of [40,48])for(const z of [-64,-32,32,64])block(side*x*S,z*S,2*S,2*S,15*Y);
    for(const z of [76,84])for(const x of [-40,-20,20,40])block(x*S,side*z*S,2*S,2*S,15*Y);
  }
  const wall=(x,z,span,axis,base,top,headroom)=>{
    const gap=6*S,wing=(span-gap)/2;
    for(const side of [-1,1]) {
      const off=side*(gap+wing)/2;
      block(x+(axis==='x'?off:0),z+(axis==='z'?off:0),axis==='x'?wing:S,axis==='z'?wing:S,top,base);
    }
    block(x,z,axis==='x'?gap:S,axis==='z'?gap:S,top,base+headroom);
    doors.push({x,z,axis,y:base,width:gap,height:headroom});
  };
  for(const side of [-1,1])for(const end of [-1,1]) {
    const x=side*44*S,z=end*80*S,s={x:x+side*3,z:z+end*4,ux:0,uz:-end,run:6,rise:3,base:6,width:3};
    for(const [base,top,headroom] of [[0,15*Y,12*Y],[16*Y,23*Y,6*Y]])for(const edge of [-1,1]) {
      wall(x+edge*8*S,z,16*S,'z',base,top,headroom);
      if(base===0&&edge===end)block(x,z+edge*8*S,16*S,S,top,base);
      else wall(x,z+edge*8*S,16*S,'x',base,top,headroom);
    }
    const left=x-8*S,right=x+8*S,a=s.x-s.width/2,b=s.x+s.width/2,lo=Math.min(s.z,s.z+s.uz*s.run),hi=Math.max(s.z,s.z+s.uz*s.run);
    block((left+a)/2,z,a-left,16*S,24*Y,23*Y);block((b+right)/2,z,right-b,16*S,24*Y,23*Y);
    block(s.x,(z-8*S+lo)/2,s.width,lo-(z-8*S),24*Y,23*Y);
    block(s.x,(hi+z+8*S)/2,s.width,z+8*S-hi,24*Y,23*Y);
    for(let i=0;i<12;i++)block(s.x,s.z+s.uz*(i+.5)*s.run/12,s.width,s.run/12,s.base+(i+1)*.25,s.base);
    for(const dx of [-6,6])block(x+dx*S,z-end*6*S,S,S,27*Y,24*Y);
    ramp(x,end*112*S,0,-end,24*S,16*Y,6*S);
    stairs.push(s);rooms.push({x,z,y:16*Y,roof:24*Y,stair:s});
  }
  block(0,0,20*S,8*S,8*Y);
  for(const side of [-1,1])for(const end of [-1,1]) {
    // Partial walls are cover pieces, never a sealed perimeter or a spawn screen.
    block(side*24*S,end*64*S,8*S,4*S,4*Y);
    block(side*64*S,end*40*S,4*S,12*S,8*Y);
  }
  MAP_SPAWNS[ID]={ally:{x0:-6,x1:6,z0:110*S,z1:114*S},enemy:{x0:-6,x1:6,z0:-114*S,z1:-110*S}};
  MAP_POIS[ID]=[['West ground flank',-44,0,0],['East ground flank',44,0,0],
    ['West colonnade',-40*S,24*S,16*Y],['East colonnade',40*S,-24*S,16*Y],['Rotunda roof',0,0,32*Y],
    ...rooms.map((r,i)=>['Ruin roof '+(i+1),r.x,r.z,r.roof])];
  group.userData.legion={studs:{length:240,width:160,height:36},horizontalScale:S,verticalScale:Y,
    columns,rotunda,rooms,stairs,doors,links,levels:[0,16*Y,24*Y,32*Y]};
  _gridDress(ID,material);
  group.traverse(m=>{if(m.isMesh&&m.visible)m.castShadow=m.receiveShadow=true;});
  group._gridConcept=true;group._skyColor=0xc4d6e5;
  group._duelLook={floor:'#ffffff',fine:'#dedede',bold:'#9e9e9e',low:'#d6d6d6',tall:'#b4b4b4',accent:'#c2c2c2',wall:'#aaaaaa'};
  MAP_DESCS[ID]='Legion: 10v10 white-grid Roman ruins with a central rotunda, connected colonnades, rooftop flanks and open ground routes.';
  NEW_MAP_IDS.push(ID);MAP_IDS.push(ID);GRID_MAP_IDS.push(ID);
  _ap(ID,{fog:[260,1400],zen:0x2a78dc,gusty:.04,snd:{}});
})();
