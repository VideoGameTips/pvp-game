(()=>{
  'use strict';
  function build(){
    const root=new THREE.Group();root.name='field-artillery';
    const material=(color,metalness=.35,roughness=.55)=>new THREE.MeshStandardMaterial({color,metalness,roughness,flatShading:true});
    const olive=material(0x65704b),shade=material(0x3a4935),steel=material(0x899497,.6,.3),dark=material(0x222a2d),rubber=material(0x202222,.05,.95);
    olive.userData.paint=shade.userData.paint=true;
    const part=(p,geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
    const box=(p,m,w,h,d,x,y,z)=>part(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
    const cyl=(p,m,r1,r2,h,x,y,z,axis='y',n=12)=>{const o=part(p,new THREE.CylinderGeometry(r1,r2,h,n),m,x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;};
    const rod=(p,m,a,b,r)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start);const o=cyl(p,m,r,r,v.length(),...start.add(end).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o;};
    box(root,shade,1.8,.22,.8,0,.5,.1);cyl(root,steel,.08,.08,2.15,0,.5,.12,'x');
    for(const s of [-1,1]){
      const wheel=new THREE.Group();wheel.position.set(s*1.02,.52,.12);root.add(wheel);
      cyl(wheel,rubber,.51,.51,.25,0,0,0,'x',16);cyl(wheel,olive,.34,.34,.27,0,0,0,'x',12);cyl(wheel,steel,.12,.12,.34,0,0,0,'x');
      for(let i=0;i<16;i++){const a=i*Math.PI/8;const tread=box(wheel,rubber,.29,.055,.13,0,Math.cos(a)*.5,Math.sin(a)*.5);tread.rotation.x=-a;}
      for(let i=0;i<6;i++){const a=i*Math.PI/3;cyl(wheel,steel,.025,.025,.025,s*.15,Math.cos(a)*.23,Math.sin(a)*.23,'x',6);}
      const trail=box(root,olive,.2,.22,2.65,s*.62,.31,1.52);trail.rotation.y=s*.29;
      box(root,shade,.46,.13,.48,s*1.02,.085,2.8);box(root,steel,.48,.32,.06,s*1.02,.18,3.03);
      rod(root,steel,[s*.34,.5,.5],[s*.88,.32,2.5],.025);
      box(root,dark,.27,.045,.5,s*.82,.46,2.15);
      cyl(root,steel,.07,.07,.26,s*.47,.48,.5,'x',8);
    }
    cyl(root,steel,.4,.4,.1,0,.68,0,'y',16);
    const yaw=new THREE.Group();yaw.position.y=.73;root.add(yaw);
    for(const s of [-1,1]){box(yaw,olive,.13,.5,.5,s*.29,.22,0);cyl(yaw,steel,.11,.11,.18,s*.34,.49,0,'x');}
    // Split shield panels leave clearance for the elevating barrel.
    for(const s of [-1,1]){
      const panel=box(yaw,olive,.6,.73,.055,s*.65,.39,-.35);panel.rotation.y=s*.15;
      box(yaw,shade,.56,.18,.065,s*.64,-.05,-.35);
      for(const y of [.13,.67])for(const x of [.43,.83])cyl(yaw,steel,.022,.022,.035,s*x,y,-.39,'z',6);
      rod(yaw,steel,[s*.3,0,.25],[s*.75,.2,-.32],.025);
    }
    const pitch=new THREE.Group();pitch.position.y=.49;yaw.add(pitch);
    const slide=new THREE.Group();pitch.add(slide);
    box(pitch,shade,.53,.21,1.4,0,-.17,-.28);
    cyl(slide,olive,.2,.14,2.3,0,0,-1.16,'z');cyl(slide,steel,.15,.12,.65,0,0,-2.62,'z');
    cyl(slide,olive,.19,.19,.16,0,0,-2.99,'z');cyl(slide,dark,.125,.125,.012,0,0,-3.075,'z');
    box(slide,steel,.36,.34,.5,0,0,.22);box(slide,dark,.22,.23,.035,0,0,.49);
    rod(slide,steel,[.2,0,.3],[.38,-.16,.4],.026);cyl(slide,dark,.04,.04,.14,.38,-.2,.4);
    for(const s of [-1,1]){cyl(pitch,olive,.075,.075,1.2,s*.23,-.18,-.52,'z');cyl(slide,steel,.04,.04,.7,s*.23,-.18,-1.2,'z');}
    const handwheel=part(yaw,new THREE.TorusGeometry(.2,.023,5,12),dark,-.57,.35,.24);handwheel.rotation.y=Math.PI/2;
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3;rod(yaw,steel,[-.57,.35,.24],[-.57,.35+Math.cos(a)*.18,.24+Math.sin(a)*.18],.012);}
    cyl(yaw,dark,.025,.025,.13,-.65,.53,.24,'x');box(yaw,steel,.08,.31,.08,-.39,.64,.15);cyl(yaw,dark,.07,.07,.2,-.39,.8,.15,'z');
    const muzzle=new THREE.Object3D();muzzle.position.z=-3.1;slide.add(muzzle);
    const flash=part(muzzle,new THREE.ConeGeometry(.22,.65,7),new THREE.MeshBasicMaterial({color:0xffdf91,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}),0,0,-.25);flash.rotation.x=-Math.PI/2;flash.castShadow=flash.receiveShadow=false;flash.visible=false;
    let kick=0,flashTime=0;
    function aim(traverse,elevation){yaw.rotation.y=THREE.MathUtils.clamp(traverse,-.61,.61);pitch.rotation.x=THREE.MathUtils.clamp(elevation,.087,1.135);}
    function fire(){kick=.35;flashTime=.1;}
    function update(dt){kick*=Math.exp(-dt*7);slide.position.z=kick;flashTime=Math.max(0,flashTime-dt);flash.visible=flashTime>0;}
    aim(0,Math.PI/6);return {root,yaw,pitch,slide,muzzle,flash,aim,fire,update};
  }
  window.PVP_ARTILLERY={build};
})();
