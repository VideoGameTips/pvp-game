// V5 blockouts use the reference's stud grid, scaled to the existing player rig.
(() => {
  'use strict';
  const ID='colosseum', S=.75, Y=.375, CELL=4, NX=36, NZ=52;
  registerMap(ID);setMapBounds(ID,144*S,208*S);
  const group=MAP_GROUPS[ID],cells=new Map(),key=(i,j)=>i+','+j;
  const inside=(x,z,a,b)=>(x/a)**2+(z/b)**2<=1;
  // Per-pixel lighting keeps large ground batches free of vertex-lit dark bands.
  const material=new THREE.MeshPhongMaterial({color:0xffffff,map:CONCEPT_WHITE.map.clone(),specular:0x000000,shininess:0});
  material.map.userData.mapSurface=true;
  const block=(x,z,w,d,top,base=0)=>addMapBox(ID,x,(top+base)/2,z,w,top-base,d,0xffffff);
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++) {
    const x=-72+(i+.5)*CELL,z=-104+(j+.5)*CELL;
    if(!inside(x,z,72,104))continue;
    const tier=inside(x,z,40,68)?0:inside(x,z,52,80)?8*Y:inside(x,z,60,88)?16*Y:24*Y;
    const channel=Math.abs(Math.abs(z)-12)<4&&Math.abs(x)>36&&Math.abs(x)<64;
    cells.set(key(i,j),{i,j,x,z,tier,deck:channel?0:tier});
  }
  // Row runs keep the visible oval, floor tests and collision footprint identical.
  const floor=[];
  for(let j=0;j<NZ;j++) {
    for(let i=0;i<NX;) {
      if(!cells.has(key(i,j))){i++;continue;}
      const start=i;while(i<NX&&cells.has(key(i,j)))i++;
      const x0=(-72+start*CELL)*S,x1=(-72+i*CELL)*S;
      const z0=(-104+j*CELL)*S,z1=z0+CELL*S;
      floor.push({x0,x1,z0,z1});block((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,0,-.25);
    }
    for(let i=0;i<NX;) {
      const h=cells.get(key(i,j))?.deck;
      if(!h){i++;continue;}
      const start=i;while(i<NX&&cells.get(key(i,j))?.deck===h)i++;
      const w=(i-start)*CELL*S,x=(-72+(start+i)*CELL/2)*S,z=(-104+(j+.5)*CELL)*S;
      block(x,z,w,CELL*S,h,h-Y);
    }
  }
  MAP_VOID[ID]={halfX:72*S,halfZ:104*S,rects:floor,killY:-9,far:12};
  for(const c of cells.values()) {
    if(c.deck&&c.i%3===0&&c.j%2===0&&Math.abs(c.x)>10&&Math.abs(c.z)>10)
      block(c.x*S,c.z*S,1,1,c.deck-Y);
    for(const [di,dj] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      if(cells.has(key(c.i+di,c.j+dj)))continue;
      const x=(c.x+di*CELL/2)*S,z=(c.z+dj*CELL/2)*S;
      const w=di ? .5 : CELL*S,d=dj ? .5 : CELL*S;
      block(x,z,w,d,26*Y);
      block(x,z,w,d,32*Y,32*Y-.5);
      for(const end of [-1,1]) {
        const off=end*(CELL*S/2-.3);
        block(x+(di?0:off),z+(dj?0:off),di ? .5 : .6,dj ? .5 : .6,32*Y-.5,26*Y);
      }
    }
  }
  for(const side of [-1,1])for(const end of [-1,1]) {
    const next=group.children.length;
    addRamp(ID,side*36*S,end*12*S,side,0,{run:24*S,rise:24*Y,width:6*S,landing:0,color:0xffffff});
    const mesh=group.children[next],{position,normal,uv}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(Math.abs(normal.getZ(i))>.5)uv.setXY(i,x/4,y/4);
      else if(Math.abs(normal.getX(i))>.95)uv.setXY(i,z/4,y/4);
      else uv.setXY(i,x*Math.hypot(1,normal.getY(i)>0?(24*Y)/(24*S):0)/4,z/4);
    }
    mesh.material.dispose();mesh.material=material;mesh.userData.mapStatic=true;
    // Side landings join the ramp to each intermediate terrace, without roofing over its climb.
    for(const h of [8*Y,16*Y])for(const edge of [-1,1]) {
      const x=side*(36+24*h/(24*Y))*S,z=(end*12+edge*3.5)*S;
      block(x,z,4*S,S,h,h-Y);
    }
    block(side*62*S,end*12*S,4*S,8*S,24*Y,24*Y-Y);
  }
  for(const x of [-24,-8,8,24])for(const z of [-40,-16,16,40]) {
    const h=(Math.abs(x)===24&&Math.abs(z)===40?8:4)*Y;
    block(x*S,z*S,4*S,4*S,h);
  }
  block(0,0,12*S,8*S,8*Y);
  // Rectangular gate mouths remain clear from the spawn yards into the arena.
  for(const end of [-1,1])for(const x of [-5.25,5.25])block(x,end*68*S,1.5,1,8*Y-Y);
  MAP_SPAWNS[ID]={ally:{x0:-4,x1:4,z0:92*S-3,z1:92*S+3},
    enemy:{x0:-4,x1:4,z0:-92*S-3,z1:-92*S+3}};
  MAP_POIS[ID]=[['Arena west',-18,0,0],['Arena east',18,0,0],
    ['Lower terrace',44*S,4*S,8*Y],['Middle terrace',52*S,4*S,16*Y],['Upper terrace',68*S,4*S,24*Y]];
  group.userData.colosseum={studs:{length:208,width:144,height:32},horizontalScale:S,verticalScale:Y,
    cell:CELL*S,tiers:[8*Y,16*Y,24*Y],floor,terraces:Array.from(cells.values()).filter(c=>c.deck).map(c=>({x:c.x*S,z:c.z*S,y:c.deck})),
    gates:[{x:0,z:-68*S,width:9,height:8*Y-Y},{x:0,z:68*S,width:9,height:8*Y-Y}]};
  _gridDress(ID,material);
  group.traverse(m=>{if(m.isMesh&&m.visible)m.castShadow=m.receiveShadow=true;});
  group._gridConcept=true;group._skyColor=0xc4d6e5;
  group._duelLook={floor:'#ffffff',fine:'#dedede',bold:'#9e9e9e',low:'#d6d6d6',tall:'#b4b4b4',accent:'#c2c2c2',wall:'#aaaaaa'};
  MAP_DESCS[ID]='Colosseum: 10v10 white-grid oval arena, three raised terraces and open routes beneath the stands.';
  NEW_MAP_IDS.push(ID);MAP_IDS.push(ID);GRID_MAP_IDS.push(ID);
  _ap(ID,{fog:[260,1400],zen:0x2a78dc,gusty:.04,snd:{}});
})();

// Nexus is built in nexus-map.js.

(() => {
  'use strict';
  const ID='downtown',S=.75,Y=.375,buildings=[],bridges=[],doors=[];
  registerMap(ID);setMapBounds(ID,128*S,240*S);
  const group=MAP_GROUPS[ID];
  const material=new THREE.MeshPhongMaterial({color:0xffffff,map:CONCEPT_WHITE.map.clone(),specular:0x000000,shininess:0});
  material.map.userData.mapSurface=true;
  const block=(x,z,w,d,top,base=0)=>addMapBox(ID,x,(top+base)/2,z,w,top-base,d,0xffffff);
  block(0,0,128*S,240*S,0,-.25);
  MAP_VOID[ID]={halfX:64*S,halfZ:120*S,rects:[{x0:-64*S,x1:64*S,z0:-120*S,z1:120*S}],killY:-9,far:12};
  const facade=(x,z,span,axis,base,top)=>{
    const gap=8*S,wing=(span-gap)/2;
    for(const side of [-1,1]) {
      const off=side*(gap+wing)/2;
      block(x+(axis==='x'?off:0),z+(axis==='z'?off:0),axis==='x'?wing:S,axis==='z'?wing:S,top,base);
    }
    block(x,z,axis==='x'?gap:S,axis==='z'?gap:S,top,base+6*Y);
    doors.push({x,z,axis,y:base,width:gap,height:6*Y});
  };
  for(const col of [-44,0,44])for(const row of [-84,-28,28,84]) {
    const x=col*S,z=row*S,end=Math.sign(row),inner=Math.abs(row)===28;
    const height=(col===0?(inner?16:8):(inner?24:16))*Y;
    const sx=col===0?end:Math.sign(col),rampX=x+sx*6*S,footZ=z+end*10,run=height*2;
    const first=group.children.length;
    addRamp(ID,rampX,footZ,0,-end,{run,rise:height,width:6*S,landing:0,color:0xffffff});
    const mesh=group.children[first],{position,normal,uv}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(Math.abs(normal.getZ(i))>.5)uv.setXY(i,x/4,y/4);
      else if(Math.abs(normal.getX(i))>.95)uv.setXY(i,z/4,y/4);
      else uv.setXY(i,x*Math.hypot(1,normal.getY(i)>0?height/run:0)/4,z/4);
    }
    mesh.material.dispose();mesh.material=material;mesh.userData.mapStatic=true;
    const floors=[];
    for(let h=8*Y;h<=height;h+=8*Y) {
      const base=h-8*Y,ceiling=h-Y,slotEnd=10-h*2;
      // Each floor stops at its own stair opening; there is no invisible ceiling over the climb.
      const a=rampX-3*S,b=rampX+3*S,left=x-12*S,right=x+12*S;
      block((left+a)/2,z,a-left,32*S,h,h-Y);
      block((b+right)/2,z,right-b,32*S,h,h-Y);
      for(const [lo,hi] of [[-16*S,slotEnd],[10,16*S]])
        if(hi>lo)block(rampX,z+end*(lo+hi)/2,6*S,hi-lo,h,h-Y);
      for(const side of [-1,1]) {
        facade(x+side*12*S,z,32*S,'z',base,ceiling);
        facade(x,z+side*16*S,24*S,'x',base,ceiling);
      }
      floors.push({x:x-sx*3,z,y:h});
    }
    for(const dx of [-10,10])for(const dz of [-14,14])
      block(x+dx*S,z+dz*S,2*S,2*S,height+(height===24*Y?8:3)*Y,height);
    buildings.push({x,z,width:24*S,depth:32*S,height,rampX,footZ,uz:-end,run,floors});
  }
  const bridge=(x,z,w,d,y,from,to)=>{
    block(x,z,w,d,y,y-Y);bridges.push({x,z,y,width:w,depth:d,from,to});
  };
  for(const row of [-84,-28,28,84])for(const side of [-1,1]) {
    const h=(Math.abs(row)===28?16:8)*Y;
    bridge(side*22*S,row*S,21*S,8*S,h,{x:side*34*S,z:row*S},{x:side*10*S,z:row*S});
  }
  for(const end of [-1,1])bridge(0,end*56*S,8*S,25*S,8*Y,
    {x:0,z:end*70*S},{x:0,z:end*42*S});
  for(const side of [-1,1])bridge(side*44*S,0,8*S,25*S,16*Y,
    {x:side*44*S,z:-14*S},{x:side*44*S,z:14*S});
  // The plaza interrupts direct spawn sightlines without closing either main street.
  block(0,0,20*S,16*S,8*Y);
  block(0,0,6*S,6*S,32*Y,8*Y);
  for(const side of [-1,1])for(const end of [-1,1])block(side*14*S,end*56*S,4*S,8*S,3*Y);
  MAP_SPAWNS[ID]={ally:{x0:-6,x1:6,z0:110*S,z1:114*S},enemy:{x0:-6,x1:6,z0:-114*S,z1:-110*S}};
  MAP_POIS[ID]=[['West alley',-45,0,0],['East alley',45,0,0],
    ['West street',-22*S,0,0],['East street',22*S,0,0],
    ...buildings.map((b,i)=>['Roof '+(i+1),b.floors.at(-1).x,b.z,b.height])];
  group.userData.downtown={studs:{length:240,width:128,height:32},horizontalScale:S,verticalScale:Y,
    levels:[0,8*Y,16*Y,24*Y],buildings,bridges,doors};
  _gridDress(ID,material);
  group.traverse(m=>{if(m.isMesh&&m.visible)m.castShadow=m.receiveShadow=true;});
  group._gridConcept=true;group._skyColor=0xc4d6e5;
  group._duelLook={floor:'#ffffff',fine:'#dedede',bold:'#9e9e9e',low:'#d6d6d6',tall:'#b4b4b4',accent:'#c2c2c2',wall:'#aaaaaa'};
  MAP_DESCS[ID]='Downtown: 10v10 white-grid city blocks with open streets, walk-through buildings, rooftop routes and bridge crossings.';
  NEW_MAP_IDS.push(ID);MAP_IDS.push(ID);GRID_MAP_IDS.push(ID);
  _ap(ID,{fog:[260,1400],zen:0x2a78dc,gusty:.04,snd:{}});
})();

(() => {
  'use strict';
  const ID='warfield',S=.75,Y=.375,CELL=2,NX=72,NZ=125;
  registerMap(ID);setMapBounds(ID,144*S,250*S);
  const group=MAP_GROUPS[ID],trenches=[],rampPlans=[],banks=[],bridges=[],bunkers=[],towers=[],doors=[];
  const material=new THREE.MeshPhongMaterial({color:0xffffff,map:CONCEPT_WHITE.map.clone(),specular:0x000000,shininess:0});
  material.map.userData.mapSurface=true;
  const block=(x,z,w,d,top,base=0)=>addMapBox(ID,x,(top+base)/2,z,w,top-base,d,0xffffff);
  const cut=(x0,z0,x1,z1)=>trenches.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1)});
  const lane=(x0,z0,x1,z1,width=10)=>cut(Math.min(x0,x1)-width/2,Math.min(z0,z1)-width/2,
    Math.max(x0,x1)+width/2,Math.max(z0,z1)+width/2);
  const nodes=[[-125,0],[-92,0],[-52,8],[-12,8],[12,-8],[52,-8],[92,0],[125,0]];
  for(const col of [-48,0,48])for(let n=1;n<nodes.length;n++) {
    const [za,xa]=nodes[n-1],[zb,xb]=nodes[n],mid=(za+zb)/2;
    lane(col+xa,za,col+xa,mid);lane(col+xa,mid,col+xb,mid);lane(col+xb,mid,col+xb,zb);
  }
  for(const z of [-96,-56,0,56,96])lane(-72,z,72,z);
  const planRamp=(x,z,ux,uz,run,rise,width)=>{
    rampPlans.push({x,z,ux,uz,run,rise,width});
    // Remove the bank under the whole slope rather than burying its lower steps.
    if(ux)cut(Math.min(x,x+ux*run),z-width/2,Math.max(x,x+ux*run),z+width/2);
    else cut(x-width/2,Math.min(z,z+uz*run),x+width/2,Math.max(z,z+uz*run));
  };
  for(const end of [-1,1]) {
    for(const side of [-1,1]) {
      planRamp(side*2,end*110,side,0,8,8,8);
      planRamp(side*48,end*108,side,0,16,24,6);
    }
    planRamp(0,end*28,0,-end,16,16,8);
  }
  block(0,0,144*S,250*S,0,-.25);
  MAP_VOID[ID]={halfX:72*S,halfZ:125*S,rects:[{x0:-72*S,x1:72*S,z0:-125*S,z1:125*S}],killY:-9,far:12};
  // Solid row runs form the raised banks. The unfilled cells are the actual trench floor.
  for(let j=0;j<NZ;j++) {
    const z=-125+(j+.5)*CELL;
    const bank=i=>{const x=-72+(i+.5)*CELL;return !trenches.some(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1);};
    for(let i=0;i<NX;) {
      if(!bank(i)){i++;continue;}
      const start=i;while(i<NX&&bank(i))i++;
      block((-72+(start+i)*CELL/2)*S,z*S,(i-start)*CELL*S,CELL*S,8*Y);
      for(let k=start;k<i;k++)banks.push({x:(-72+(k+.5)*CELL)*S,z:z*S,y:8*Y});
    }
  }
  const bridge=(x,z,w,d)=>{
    block(x*S,z*S,w*S,d*S,8*Y,7*Y);bridges.push({x:x*S,z:z*S,width:w*S,depth:d*S,y:8*Y});
  };
  for(const x of [-64,-24,24,64])for(const z of [-96,-56,0,56,96])bridge(x,z,8,14);
  for(const x of [-48,0,48])for(const z of [-84,84])bridge(x,z,14,8);
  for(const r of rampPlans) {
    const first=group.children.length;
    addRamp(ID,r.x*S,r.z*S,r.ux,r.uz,{run:r.run*S,rise:r.rise*Y,width:r.width*S,landing:0,color:0xffffff});
    const mesh=group.children[first],{position,normal,uv}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      if(Math.abs(normal.getZ(i))>.5)uv.setXY(i,x/4,y/4);
      else if(Math.abs(normal.getX(i))>.95)uv.setXY(i,z/4,y/4);
      else uv.setXY(i,x*Math.hypot(1,normal.getY(i)>0?(r.rise*Y)/(r.run*S):0)/4,z/4);
    }
    mesh.material.dispose();mesh.material=material;mesh.userData.mapStatic=true;
    block((r.x+r.ux*(r.run+1))*S,(r.z+r.uz*(r.run+1))*S,r.ux?2*S:r.width*S,r.uz?2*S:r.width*S,r.rise*Y,(r.rise-1)*Y);
    if(r.rise===24)for(const edge of [-1,1])
      block((r.x+r.ux*r.run/3)*S,(r.z+edge*3.5)*S,4*S,S,8*Y,7*Y);
  }
  const wall=(x,z,span,axis)=>{
    const gap=6*S,wing=(span-gap)/2;
    for(const side of [-1,1]) {
      const off=side*(gap+wing)/2;
      block(x+(axis==='x'?off:0),z+(axis==='z'?off:0),axis==='x'?wing:S,axis==='z'?wing:S,15*Y,8*Y);
    }
    block(x,z,axis==='x'?gap:S,axis==='z'?gap:S,15*Y,14*Y);
    doors.push({x,z,axis,y:8*Y,width:gap,height:6*Y});
  };
  for(const side of [-1,1])for(const end of [-1,1]) {
    const x=side*24*S,z=end*32*S;
    for(const edge of [-1,1]){wall(x+edge*8*S,z,16*S,'z');wall(x,z+edge*8*S,16*S,'x');}
    block(x,z,16*S,16*S,16*Y,15*Y);
    const stair={x:x-side*6*S,z:z+end*16*S,ux:0,uz:-end,run:8*S,rise:8*Y,base:8*Y,width:6*S};
    // These elevated stairs use the same quarter-metre step size as addRamp.
    for(let i=0;i<12;i++) {
      const h=stair.base+(i+1)*.25,t=(i+.5)*stair.run/12;
      block(stair.x,stair.z+stair.uz*t,stair.width,stair.run/12,h,stair.base);
    }
    for(const dx of [-6,6])block(x+dx*S,z-end*6*S,2*S,2*S,19*Y,16*Y);
    bunkers.push({x,z,y:8*Y,roof:16*Y,width:16*S,depth:16*S,stair});
    const tx=side*68*S,tz=end*108*S;
    block(tx,tz,8*S,8*S,24*Y,23*Y);
    for(const dx of [-3,3])for(const dz of [-3,3]) {
      block(tx+dx*S,tz+dz*S,S,S,23*Y,8*Y);
      block(tx+dx*S,tz+dz*S,S,S,32*Y,24*Y);
    }
    towers.push({x:tx,z:tz,y:24*Y});
  }
  block(0,0,20*S,24*S,16*Y,15*Y);
  for(const x of [-12,12])for(const z of [-6,6])block(x*S,z*S,S,S,15*Y);
  block(0,0,4*S,4*S,32*Y,16*Y);
  MAP_SPAWNS[ID]={ally:{x0:-3,x1:3,z0:116*S,z1:120*S},enemy:{x0:-3,x1:3,z0:-120*S,z1:-116*S}};
  MAP_POIS[ID]=[['West trench',-48*S,84*S,0],['East trench',48*S,-84*S,0],
    ['Central ridge',5,0,16*Y],...bunkers.map((b,i)=>['Bunker '+(i+1),b.x,b.z,b.roof]),
    ...towers.map((p,i)=>['Watchtower '+(i+1),p.x,p.z,p.y])];
  group.userData.warfield={studs:{length:250,width:144,height:32},horizontalScale:S,verticalScale:Y,
    cell:CELL*S,banks,bridges,bunkers,towers,doors,trenchNodes:nodes,trenchColumns:[-48,0,48]};
  group._navCell=.75;
  _gridDress(ID,material);
  group.traverse(m=>{if(m.isMesh&&m.visible)m.castShadow=m.receiveShadow=true;});
  group._gridConcept=true;group._skyColor=0xc4d6e5;
  group._duelLook={floor:'#ffffff',fine:'#dedede',bold:'#9e9e9e',low:'#d6d6d6',tall:'#b4b4b4',accent:'#c2c2c2',wall:'#aaaaaa'};
  MAP_DESCS[ID]='Warfield: 10v10 white-grid trench network with open bunkers, raised ridges, watchtowers and cross-routes.';
  NEW_MAP_IDS.push(ID);MAP_IDS.push(ID);GRID_MAP_IDS.push(ID);
  _ap(ID,{fog:[260,1400],zen:0x2a78dc,gusty:.04,snd:{}});
})();

(() => {
  'use strict';
  const ID='fortress',S=.75,Y=.375,floor=[],islands=[],bridges=[],bastions=[],stairs=[],doors=[];
  registerMap(ID);setMapBounds(ID,176*S,256*S);
  const group=MAP_GROUPS[ID];
  const material=new THREE.MeshPhongMaterial({color:0xffffff,map:CONCEPT_WHITE.map.clone(),specular:0x000000,shininess:0});
  material.map.userData.mapSurface=true;
  const block=(x,z,w,d,top,base=0,walkable=false)=>{
    const first=MAP_COLLIDERS[ID].length,m=addMapBox(ID,x,(top+base)/2,z,w,top-base,d,0xffffff);
    if(walkable)for(const c of MAP_COLLIDERS[ID].slice(first))c.tall=true;
    return m;
  };
  const ground=(x,z,w,d,depth)=>{
    const p={x:x*S,z:z*S,width:w*S,depth:d*S,y:0};islands.push(p);
    block(p.x,p.z,p.width,p.depth,0,-depth);
    floor.push({x0:p.x-p.width/2,x1:p.x+p.width/2,z0:p.z-p.depth/2,z1:p.z+p.depth/2});
  };
  ground(0,0,64,96,12);
  for(const end of [-1,1]) {
    ground(0,end*104,144,48,8);
    for(const side of [-1,1])ground(side*64,end*48,48,48,10);
  }
  const bridge=(x,z,w,d,y,axis)=>{
    x*=S;z*=S;w*=S;d*=S;
    block(x,z,w,d,y,y-Y,true);
    if(y===0)floor.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});
    bridges.push({x,z,width:w,depth:d,y,axis});
  };
  for(const end of [-1,1]) {
    bridge(0,end*64,12,36,0,'z');
    for(const side of [-1,1]) {
      bridge(side*64,end*76,12,12,0,'z');
      bridge(side*36,end*32,12,12,0,'x');
      bridge(side*45,end*40,30,8,16*Y,'x');
    }
  }
  for(const side of [-1,1])bridge(side*64,0,12,52,0,'z');
  MAP_VOID[ID]={halfX:88*S,halfZ:128*S,rects:floor,killY:-18,far:16};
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
  const facade=(x,z,span,axis,base,top,headroom)=>{
    const gap=8*S,wing=(span-gap)/2;
    for(const side of [-1,1]) {
      const off=side*(gap+wing)/2;
      block(x+(axis==='x'?off:0),z+(axis==='z'?off:0),axis==='x'?wing:S,axis==='z'?wing:S,top,base);
    }
    block(x,z,axis==='x'?gap:S,axis==='z'?gap:S,top,base+headroom);
    doors.push({x,z,axis,y:base,width:gap,height:headroom});
  };
  // The terrace has four open stair channels, not a slab over the ramps.
  for(let z=-47;z<48;z+=2)for(let x=-31;x<32;) {
    const open=u=>Math.abs(u)<16&&Math.abs(z)<20||Math.abs(Math.abs(u)-20)<4&&Math.abs(z)>28&&Math.abs(z)<44;
    if(open(x)){x+=2;continue;}
    const start=x;while(x<32&&!open(x))x+=2;
    block((start+x-2)/2*S,z*S,(x-start)*S,2*S,16*Y,15*Y,true);
  }
  for(const side of [-1,1])for(const end of [-1,1])
    ramp(side*20*S,end*44*S,0,-end,16*S,16*Y,8*S);
  // A notched floor leaves exactly the opening used by the flight below it.
  const slab=(x,z,w,d,y,notch=null)=>{
    if(!notch){block(x,z,w,d,y,y-Y,true);return;}
    const a=notch.x-notch.width/2,b=notch.x+notch.width/2,lo=Math.min(notch.z,notch.z+notch.uz*notch.run),hi=Math.max(notch.z,notch.z+notch.uz*notch.run);
    const left=x-w/2,right=x+w/2;
    block((left+a)/2,z,a-left,d,y,y-Y,true);block((b+right)/2,z,right-b,d,y,y-Y,true);
    if(lo>z-d/2)block(notch.x,(z-d/2+lo)/2,notch.width,lo-(z-d/2),y,y-Y,true);
    if(hi<z+d/2)block(notch.x,(hi+z+d/2)/2,notch.width,z+d/2-hi,y,y-Y,true);
  };
  const keepFlights=[{x:-6,z:9,base:6},{x:6,z:3,base:9},{x:-6,z:-3,base:12}]
    .map(s=>({...s,ux:0,uz:-1,run:6,rise:3,width:4.5}));
  const keepFloors=[6,9,12,15];
  for(let n=0;n<keepFloors.length;n++) {
    const y=keepFloors[n],base=n?keepFloors[n-1]:0;
    slab(0,0,32*S,40*S,y,n?keepFlights[n-1]:null);
    for(const side of [-1,1]) {
      facade(side*16*S,0,40*S,'z',base,y-Y,n?6*Y:12*Y);
      facade(0,side*20*S,32*S,'x',base,y-Y,n?6*Y:12*Y);
    }
  }
  for(const s of keepFlights) {
    for(let i=0;i<12;i++)block(s.x,s.z+s.uz*(i+.5)*s.run/12,s.width,s.run/12,s.base+(i+1)*.25,s.base,true);
    stairs.push(s);
  }
  for(const x of [-10,10])for(const z of [-13,13])block(x,z,1.5,1.5,48*Y,40*Y);
  block(0,0,20*S,8*S,8*Y);
  for(const side of [-1,1])for(const end of [-1,1]) {
    const x=side*64*S,z=end*40*S,r={x:x+side*3,z:z+end*7.5,uz:-end,run:12,width:4.5};
    slab(x,z,24*S,24*S,16*Y,r);
    for(const edge of [-1,1]) {
      facade(x+edge*12*S,z,24*S,'z',0,15*Y,12*Y);
      facade(x,z+edge*12*S,24*S,'x',0,15*Y,12*Y);
    }
    ramp(r.x,r.z,0,r.uz,r.run,16*Y,r.width);
    for(const dx of [-9,9])for(const dz of [-9,9])block(x+dx*S,z+dz*S,S,S,19*Y,16*Y);
    bastions.push({x,z,y:16*Y,ramp:r,roofPoint:{x:x-side*4.5,z}});
  }
  for(const side of [-1,1]) {
    block(side*20*S,0,4*S,8*S,19*Y,16*Y);
    for(const end of [-1,1])block(side*24*S,end*104*S,8*S,4*S,3*Y);
  }
  MAP_SPAWNS[ID]={ally:{x0:-6,x1:6,z0:114*S,z1:118*S},enemy:{x0:-6,x1:6,z0:-118*S,z1:-114*S}};
  MAP_POIS[ID]=[['West lower bridge',-64*S,0,0],['East lower bridge',64*S,0,0],
    ['Keep terrace west',-26*S,0,16*Y],['Keep terrace east',26*S,0,16*Y],['Keep roof',0,0,40*Y],
    ...bastions.map((b,i)=>['Bastion '+(i+1),b.roofPoint.x,b.z,b.y])];
  group.userData.fortress={studs:{length:256,width:176,height:48},horizontalScale:S,verticalScale:Y,
    islands,bridges,bastions,stairs,doors,floor,keepFloors};
  _gridDress(ID,material);
  group.traverse(m=>{if(m.isMesh&&m.visible)m.castShadow=m.receiveShadow=true;});
  group._gridConcept=true;group._skyColor=0xc4d6e5;
  group._duelLook={floor:'#ffffff',fine:'#dedede',bold:'#9e9e9e',low:'#d6d6d6',tall:'#b4b4b4',accent:'#c2c2c2',wall:'#aaaaaa'};
  MAP_DESCS[ID]='Fortress: 10v10 white-grid stronghold with a high central keep, open ravines, lower bridges and elevated bastion routes.';
  NEW_MAP_IDS.push(ID);MAP_IDS.push(ID);GRID_MAP_IDS.push(ID);
  _ap(ID,{fog:[260,1400],zen:0x2a78dc,gusty:.04,snd:{}});
})();
