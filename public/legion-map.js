// Legion's Roman ruins stay on the same scaled stud grid as the V5 blockouts.
studMap('legion',160,240,{desc:'Legion: 10v10 white-grid Roman ruins with a central rotunda, connected colonnades, rooftop flanks and open ground routes.'},({block,ramp,wall,flatGround})=>{
  const ID='legion',S=STUD,Y=STUD_UP,rooms=[];
  flatGround();
  // Row runs give the rotunda a stepped circular outline with matching collision.
  for(let z=-23;z<24;z+=2)for(let x=-23;x<24;) {
    const inside=u=>u*u+z*z<=24*24;
    if(!inside(x)){x+=2;continue;}
    const start=x;while(x<24&&inside(x))x+=2;
    block((start+x-2)/2*S,z*S,(x-start)*S,2*S,32*Y,31*Y);
  }
  const columns=[[20,0],[-20,0],[0,20],[0,-20],[14,14],[14,-14],[-14,14],[-14,-14]];
  for(const [x,z] of columns){block(x*S,z*S,2*S,2*S,31*Y);block(x*S,z*S,2*S,2*S,36*Y,32*Y);}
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
    }
    for(const x of [40,48])for(const z of [-64,-32,32,64])block(side*x*S,z*S,2*S,2*S,15*Y);
    for(const z of [76,84])for(const x of [-40,-20,20,40])block(x*S,side*z*S,2*S,2*S,15*Y);
  }
  for(const side of [-1,1])for(const end of [-1,1]) {
    const x=side*44*S,z=end*80*S,s={x:x+side*3,z:z+end*4,ux:0,uz:-end,run:6,rise:3,base:6,width:3};
    for(const [base,top,headroom] of [[0,15*Y,12*Y],[16*Y,23*Y,6*Y]])for(const edge of [-1,1]) {
      wall(x+edge*8*S,z,16*S,'z',base,top,headroom,6*S);
      if(base===0&&edge===end)block(x,z+edge*8*S,16*S,S,top,base);
      else wall(x,z+edge*8*S,16*S,'x',base,top,headroom,6*S);
    }
    const left=x-8*S,right=x+8*S,a=s.x-s.width/2,b=s.x+s.width/2,lo=Math.min(s.z,s.z+s.uz*s.run),hi=Math.max(s.z,s.z+s.uz*s.run);
    block((left+a)/2,z,a-left,16*S,24*Y,23*Y);block((b+right)/2,z,right-b,16*S,24*Y,23*Y);
    block(s.x,(z-8*S+lo)/2,s.width,lo-(z-8*S),24*Y,23*Y);
    block(s.x,(hi+z+8*S)/2,s.width,z+8*S-hi,24*Y,23*Y);
    for(let i=0;i<12;i++)block(s.x,s.z+s.uz*(i+.5)*s.run/12,s.width,s.run/12,s.base+(i+1)*.25,s.base);
    for(const dx of [-6,6])block(x+dx*S,z-end*6*S,S,S,27*Y,24*Y);
    ramp(x,end*112*S,0,-end,24*S,16*Y,6*S);
    rooms.push({x,z,roof:24*Y});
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
});
