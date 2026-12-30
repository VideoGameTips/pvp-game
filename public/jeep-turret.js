/* Standalone prop: local -Z is forward; only the pintle and trunnion rotate. */
(()=>{
  'use strict';
  function build({mount='pedestal'}={}){
    if(!['pedestal','tripod','ring','shielded'].includes(mount))throw new Error('Unknown turret mount: '+mount);
    const root=new THREE.Group();root.name='jeep-machine-gun';
    const mat=(color,roughness=.4,metalness=.45)=>new THREE.MeshStandardMaterial({color,roughness,metalness,flatShading:true});
    const steel=mat(0x48525c),edge=mat(0x89969e),dark=mat(0x171d23),olive=mat(0x505c32,.65,.35),brass=mat(0xb29245,.3),copper=mat(0x855a3a),grip=mat(0x292c23,.8,.1);
    const part=(parent,geometry,material,x,y,z)=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
    const box=(p,m,w,h,d,x,y,z)=>part(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
    const cyl=(p,m,r,h,x,y,z,axis='y',segments=10)=>{const o=part(p,new THREE.CylinderGeometry(r,r,h,segments),m,x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o;};
    const rod=(p,m,a,b,r)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start);const o=cyl(p,m,r,v.length(),...start.add(end).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return o;};
    if(mount==='tripod'){
      cyl(root,steel,.095,.32,0,.95,0);
      for(let i=0;i<3;i++){
        const a=i*Math.PI*2/3,x=Math.cos(a)*.56,z=Math.sin(a)*.56;
        rod(root,olive,[0,.94,0],[x,.07,z],.043);rod(root,edge,[0,.5,0],[x*.72,.3,z*.72],.016);
        box(root,steel,.17,.04,.15,x,.035,z);cyl(root,edge,.045,.2,Math.cos(a)*.065,.94,Math.sin(a)*.065,'x',6);
      }
      cyl(root,edge,.11,.045,0,.8,0);
    }else if(mount==='ring'){
      for(const radius of [.54,.62]){const ring=part(root,new THREE.TorusGeometry(radius,.028,6,24),olive,0,.98,0);ring.rotation.x=Math.PI/2;}
      for(const sx of [-1,1])for(const sz of [-1,1]){
        rod(root,olive,[sx*.4,.05,sz*.35],[sx*.4,.98,sz*.35],.026);
        box(root,steel,.16,.035,.13,sx*.4,.025,sz*.35);
        cyl(root,edge,.02,.015,sx*.4,.052,sz*.35,'y',6);
      }
      for(const s of [-1,1])rod(root,steel,[s*.58,.98,0],[0,1.06,0],.035);
      cyl(root,edge,.11,.07,0,1.05,0);
    }else{
    cyl(root,olive,.24,.045,0,.024,0);
    for(let i=0;i<6;i++){const a=i*Math.PI/3;cyl(root,edge,.024,.018,Math.cos(a)*.18,.056,Math.sin(a)*.18,'y',6);}
    cyl(root,olive,.068,1.06,0,.56,0);cyl(root,edge,.086,.12,0,1.02,0);
    for(const s of [-1,1])rod(root,olive,[s*.19,.06,.13],[0,.55,0],.023);
    }
    const yaw=new THREE.Group();yaw.name='turret-traverse';yaw.position.y=1.09;root.add(yaw);
    cyl(yaw,steel,.13,.08,0,0,0);
    if(mount==='shielded'){
      // Split armor leaves a genuine open gun slot; the shield traverses, not elevates.
      for(const s of [-1,1]){
        const panel=box(yaw,olive,.34,.54,.035,s*.27,.2,-.26);panel.rotation.y=s*.22;
        box(yaw,edge,.025,.5,.045,s*.43,.2,-.22);
        for(const y of [-.02,.41])cyl(yaw,edge,.018,.025,s*.29,y,-.29,'z',6);
        rod(yaw,steel,[s*.17,.02,.07],[s*.32,.04,-.25],.018);
      }
      box(yaw,olive,.2,.15,.04,0,-.07,-.26);
    }
    for(const s of [-1,1]){box(yaw,olive,.055,.25,.16,s*.145,.14,0);cyl(yaw,edge,.048,.045,s*.185,.25,0,'x');}
    const pitch=new THREE.Group();pitch.name='turret-elevation';pitch.position.y=.25;yaw.add(pitch);
    box(pitch,steel,.22,.22,.65,0,.03,.08);box(pitch,edge,.235,.035,.55,0,.155,.065);
    box(pitch,dark,.145,.09,.13,.115,.025,-.06);box(pitch,steel,.11,.035,.035,.22,.04,.05);
    cyl(pitch,dark,.025,.09,.285,.04,.05,'x');
    // Open-sided cooling jacket: black ribs over a visible inner barrel.
    cyl(pitch,dark,.036,.94,0,.045,-.75,'z');
    for(let i=0;i<5;i++){
      const z=-.3-i*.16;cyl(pitch,steel,.068,.04,0,.045,z,'z');
    }
    for(let i=0;i<8;i++){const a=i*Math.PI/4;box(pitch,steel,.018,.018,.67,Math.cos(a)*.06,.045+Math.sin(a)*.06,-.62);}
    cyl(pitch,edge,.048,.25,0,.045,-1.16,'z');cyl(pitch,dark,.037,.013,0,.045,-1.292,'z');
    box(pitch,steel,.035,.13,.035,0,.145,-1.04);box(pitch,dark,.055,.022,.065,0,.208,-1.04);
    box(pitch,steel,.11,.05,.05,0,.21,.3);
    for(const s of [-1,1]){rod(pitch,edge,[s*.08,0,.39],[s*.15,-.04,.53],.023);cyl(pitch,grip,.035,.19,s*.15,-.11,.53);cyl(pitch,edge,.038,.018,s*.15,-.21,.53);}
    box(pitch,steel,.26,.035,.1,0,-.035,.48);
    // Separate ammo can, bracket, hinged lid, handle and a short linked belt.
    box(pitch,olive,.28,.29,.35,-.35,-.075,.04);box(pitch,edge,.3,.025,.37,-.35,.08,.04);
    for(const z of [-.1,.18])box(pitch,olive,.23,.02,.025,-.35,.115,z);
    box(pitch,edge,.02,.045,.15,-.35,.12,.04);box(pitch,steel,.32,.035,.27,-.25,-.24,.04);
    for(let i=0;i<8;i++){const x=-.37+i*.037,y=.16+Math.sin(i/7*Math.PI)*.1;
      cyl(pitch,brass,.017,.13,x,y,.03,'z',8);const tip=part(pitch,new THREE.ConeGeometry(.017,.045,8),copper,x,y,-.057);tip.rotation.x=-Math.PI/2;
      box(pitch,dark,.027,.015,.038,x,y+.01,.055);
    }
    for(const s of [-1,1])for(const z of [-.19,.15,.32])cyl(pitch,edge,.014,.012,s*.115,.025,z,'x',6);
    const muzzle=new THREE.Object3D();muzzle.position.set(0,.045,-1.31);pitch.add(muzzle);
    const flash=new THREE.Mesh(new THREE.ConeGeometry(.075,.25,6),new THREE.MeshBasicMaterial({color:0xffe6a1,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));
    flash.rotation.x=-Math.PI/2;flash.position.z=-.1;flash.visible=false;muzzle.add(flash);
    const eject=new THREE.Object3D();eject.position.set(.14,.03,.02);pitch.add(eject);
    function aim(traverse,elevation){yaw.rotation.y=traverse;pitch.rotation.x=THREE.MathUtils.clamp(elevation,-Math.PI/9,Math.PI/3);}
    function attach(parent,position=new THREE.Vector3(0,.45,1.02)){parent.add(root);root.position.copy(position);root.rotation.set(0,0,0);}
    function detach(parent){root.updateWorldMatrix(true,false);parent.attach(root);}
    function dispose(){root.removeFromParent();const materials=new Set();root.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material);});materials.forEach(m=>m.dispose());}
    root.userData.mount=mount;
    return {root,yaw,pitch,muzzle,flash,eject,aim,attach,detach,dispose};
  }
  window.PVP_JEEP_TURRET={build};
})();
