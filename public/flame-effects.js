(() => {
  'use strict';
  const jets=new Map(),burns=new Map(),contacts=new Map(),gusts=[];
  const ray=new THREE.Ray(),hit=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
  let gustGeometry=null,geometry=null;
  function material(){
    return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
      uniforms:{time:{value:0},front:{value:1},tail:{value:0},opacity:{value:.75}},
      vertexShader:`varying vec2 uvF;uniform float time;void main(){uvF=uv;vec3 p=position;float k=uv.y;
        p.x*=.08+.92*k;p.x+=sin(k*19.-time*8.)*.06*k;p.z+=sin(k*27.-time*11.)*.045*k;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec2 uvF;uniform float time,front,tail,opacity;
        void main(){float k=uvF.y;float n=sin(uvF.x*13.+k*23.-time*13.)*.5+sin(uvF.x*17.-k*37.+time*17.)*.25;
        float edge=smoothstep(tail-.025,tail+.03,k)*(1.-smoothstep(front-.09+n*.025,front,k));
        float tongue=.5+.5*sin(uvF.x*16.+k*14.-time*7.);float hot=clamp(1.-k*.9+tongue*.25,0.,1.);
        vec3 c=mix(vec3(.8,.055,.008),vec3(1.,.56,.065),hot);c=mix(c,vec3(1.,.93,.57),pow(hot,7.)*.8);
        float feather=1.-smoothstep(.22,.5,abs(uvF.x-.5+sin(k*24.-time*12.)*.06));
        float a=edge*feather*(.18+.38*tongue)*opacity;if(a<.015)discard;gl_FragColor=vec4(c,a);}`});
  }
  function spray(origin,dir,owner){
    if(window.PVP_BATTLE_SIM?.lowEffects)return;
    const now=performance.now(),key=owner||'unknown';let f=jets.get(key);
    if(!f){geometry ||= new THREE.PlaneGeometry(1.1,PVP_FLAME_RULES.range,6,48);
      const mesh=new THREE.Group();mesh.material=material();mesh.name='continuous-flame-stream';
      for(let i=0;i<3;i++){const ribbon=new THREE.Mesh(geometry,mesh.material);ribbon.rotation.y=i*Math.PI/3;ribbon.frustumCulled=false;mesh.add(ribbon);}scene.add(mesh);
      f={mesh,start:now,epoch:matchEpoch};jets.set(key,f);}
    if(now-(f.last||0)>180)f.start=now;
    f.last=now;f.origin=origin.clone();f.dir=dir.clone().normalize();
  }
  function show(id,duration=8000){
    if(duration<=0){removeBurn(id);return;}
    const b=burns.get(id);if(b){b.until=Date.now()+duration;return;}
    burns.set(id,{until:Date.now()+duration,epoch:matchEpoch,fx:null});
  }
  function removeBurn(id){const b=burns.get(id);if(b?.fx){b.fx.removeFromParent();b.fx.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}burns.delete(id);}
  function contact(id){
    const now=Date.now(),state=PVP_FLAME_RULES.touch(contacts.get(id),now);
    if(!state)return false;contacts.set(id,state);show(id);return true;
  }
  function clear(){for(const f of jets.values()){f.mesh.removeFromParent();f.mesh.material.dispose();}jets.clear();
    for(const g of gusts){g.mesh.removeFromParent();g.mat.dispose();}gusts.length=0;
    for(const id of burns.keys())removeBurn(id);contacts.clear();}
  // Flat charred patches sit on the torso; the face, sights and silhouette stay readable.
  function scorch(mesh){
    const fx=new THREE.Group(),one=new THREE.PlaneGeometry(.16,.23),flat=new THREE.Vector3(1,1,1),dark=new THREE.Color(0x231512),red=new THREE.Color(0x7e1b10),marks=[];fx.name='burning-scorch';
    for(const side of [-1,1])for(let i=0;i<3;i++)marks.push({geometry:one,tint:i===1?red:dark,
      matrix:new THREE.Matrix4().compose(new THREE.Vector3((i-1)*.15,.8+(i%2)*.17,side*.183),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,(i-1)*.19)),flat)});
    fx.add(new THREE.Mesh(PVP_DRAW.join(marks,{color:true}),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false})));one.dispose();
    if(!window.PVP_BATTLE_SIM?.lowEffects)fx.add(tongues(Array.from({length:9},(_,i)=>[0,.95,0,.24,.46,i*2.4]),true));
    mesh.add(fx);return fx;
  }
  function step(){
    const now=Date.now(),clock=performance.now();
    for(let i=gusts.length-1;i>=0;i--){const g=gusts[i],t=(clock-g.born)/260;
      if(t>=1||g.epoch!==matchEpoch){g.mesh.removeFromParent();g.mat.dispose();gusts.splice(i,1);continue;}
      g.mesh.position.copy(g.origin).addScaledVector(g.dir,.5+t*8.5);g.mesh.scale.set(1+t*4,1,1+t*4);g.mat.opacity=.55*(1-t)*(1-t);
    }
    for(const bot of gameBots)if(!bot.dead&&bot._fireUntil>now)show(bot.id,bot._fireUntil-now);
    for(const [id,d] of Object.entries(_dotTargets))if(DOT_FIRES.has(d.weaponId)&&d.until>now)show(id,d.until-now);
    for(const [key,f] of jets){
      const range=PVP_FLAME_RULES.range,speed=PVP_FLAME_RULES.speed/1000;
      const tail=Math.max(0,(clock-f.last-100)*speed/range);
      if(tail>=1||f.epoch!==matchEpoch){f.mesh.removeFromParent();f.mesh.material.dispose();jets.delete(key);continue;}
      let reach=Math.min(range,(clock-f.start)*speed+.4);
      ray.set(f.origin,f.dir);
      for(const box of wallColliders)if(ray.intersectBox(box,hit))reach=Math.min(reach,f.origin.distanceTo(hit));
      f.mesh.position.copy(f.origin).addScaledVector(f.dir,range/2);f.mesh.quaternion.setFromUnitVectors(UP,f.dir);
      const u=f.mesh.material.uniforms;u.time.value=clock*.001;u.front.value=reach/range;u.tail.value=tail;
      u.opacity.value=window.PVP_BATTLE_SIM?.lowEffects?0:.75;
    }
    for(const [id,s] of contacts){
      if(now>s.until||players[id]?.dead){contacts.delete(id);continue;}
      const dummy=TRAINING_DUMMIES.find(d=>d.id===id);
      if(socket.connected&&!window.PVP_BATTLE_SIM?.active&&!dummy)continue;
      const damage=PVP_FLAME_RULES.tick(s,now);if(!damage)continue;
      if(id===myId){damagePlayerDOT(damage,'flamethrower_burn');continue;}
      const m=remoteMeshes[id];if(!m)continue;
      if(dummy)handleDummyHit(dummy,m,{damage,weaponId:'flamethrower_burn',periodic:true},m.position.clone());
      else emitHit(id,'flame_local_'+now+'_'+id,'flamethrower_burn',m.position.clone(),false,{damageOverride:damage,periodic:true});
    }
    for(const [id,b] of burns){
      const m=remoteMeshes[id];
      if(now>b.until||b.epoch!==matchEpoch||players[id]?.dead||id===myId&&isDead){removeBurn(id);continue;}
      if(!m||!m.visible||id===myId)continue;
      if(!b.fx)b.fx=scorch(m);
      const fade=Math.min(1,(b.until-now)/700);
      const [marks,flames]=b.fx.children;marks.material.opacity=.72*fade;
      if(flames){flames.material.uniforms.time.value=clock*.001%1000;flames.material.uniforms.fade.value=fade;}
    }
  }
  let connected=false;
  function update(){if(!connected){socket.on('flameExposure',d=>show(d.targetId,d.duration));
    socket.on('flameAirPuff',d=>{if([d.x,d.y,d.z,d.dx,d.dy,d.dz].every(Number.isFinite))airBlast(new THREE.Vector3(d.x,d.y,d.z),new THREE.Vector3(d.dx,d.dy,d.dz));});connected=true;}step();}
  function airBlast(origin,dir){
    if(window.PVP_BATTLE_SIM?.lowEffects)return;
    gustGeometry ||= new THREE.PlaneGeometry(.055,.9);
    const mesh=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:0xd0ecff,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide});
    for(let i=0;i<8;i++){const m=new THREE.Mesh(gustGeometry,mat),a=i*Math.PI/4;m.position.set(Math.cos(a)*.12,0,Math.sin(a)*.12);m.rotation.y=a;mesh.add(m);}
    mesh.name='air-blast-pressure';mesh.position.copy(origin);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());scene.add(mesh);
    gusts.push({mesh,mat,origin:origin.clone(),dir:dir.clone().normalize(),born:performance.now(),epoch:matchEpoch});
  }
  // Many small flames in one draw: each corner knows where its flame is rooted, how big it is and its number, and the graphics card moves
  // them. `body`: they climb round a body; else they stand on the ground (which lies flat, so its z is up) and lick.
  const TONGUE_MOVES=`attribute vec4 leaf;varying vec2 uvF;varying float seen,phaseF;uniform float time;
    void main(){uvF=uv;float n=leaf.w,turn;vec2 p=vec2((uv.x-.5)*leaf.x,(uv.y-.5)*leaf.y);vec3 at=position,side=vec3(cos(leaf.z),0.,-sin(leaf.z)),up;phaseF=n;
      p.x+=sin(time*8.+uv.y*5.+n)*uv.y*.045;
      #ifdef BODY
        float t=fract(time*1.4+n*.137),a=n*2.4;seen=.8*sin(t*3.14159);at=vec3(cos(a)*.36,.45+t*1.05,sin(a)*.3);up=vec3(0.,1.,0.);
        p*=vec2(.7+.25*sin(time*12.+n),.7+.6*t);turn=.18*sin(time*6.+n);
      #else
        seen=1.;up=vec3(0.,0.,1.);side=vec3(1.,0.,0.);p.y*=.65+.45*(1.+sin(time*11.+n*2.3));turn=.16*sin(time*7.+n);
      #endif
      p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p;gl_Position=projectionMatrix*modelViewMatrix*vec4(at+side*p.x+up*p.y,1.);}`;
  const TONGUE_LOOK=`varying vec2 uvF;varying float seen,phaseF;uniform float time,fade;void main(){float y=uvF.y;
    float center=.5+sin(y*8.-time*7.+phaseF)*.08*y;float w=.42*sqrt(1.-y)*(.55+.45*smoothstep(0.,.3,y))*(1.-.55*y)+.01;
    float off=abs(uvF.x-center)/w,a=(1.-smoothstep(.45,1.,off))*(1.-smoothstep(.6,1.,y))*smoothstep(0.,.12,y)*fade*seen;
    vec3 c=mix(vec3(1.,.16,.01),vec3(1.,.86,.36),clamp(1.25-y*1.3-off*.7,0.,1.));if(a<.015)discard;gl_FragColor=vec4(c,a*.8);}`;
  function tongues(list,body){                       // list: [x, y, z, width, height, turn] each
    if(!list.length)list=[[0,0,.3,.6,.7]];
    const one=new THREE.PlaneGeometry(1,1,1,6),g=PVP_DRAW.join(list.map(([x,y,z])=>({geometry:one,matrix:new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(0,0,0))})),{uv:true});
    const each=one.attributes.position.count,leaf=new Float32Array(list.length*each*4);one.dispose();
    list.forEach(([,,,w,h,turn=0],n)=>{for(let k=0;k<each;k++)leaf.set([w,h,turn,n],(n*each+k)*4);});
    g.setAttribute('leaf',new THREE.BufferAttribute(leaf,4));g.boundingSphere.radius+=body?1.6:1;
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,defines:body?{BODY:1}:{},uniforms:{time:{value:0},fade:{value:.8}},vertexShader:TONGUE_MOVES,fragmentShader:TONGUE_LOOK});
    const m=new THREE.Mesh(g,mat);m.name='tongues';return m;
  }
  // lies(dx, dz): how much higher the floor is there than in the middle, null where it does not burn. Without it: a flat round fire.
  function ground(radius,color=0xff731b,lies=null){
    const shape=new THREE.Shape();
    const wide=radius>4,n=wide?Math.min(150,Math.round(2.8*radius*radius)):34,edge=wide?.95:.88;      // a wide fire has more flames, and they reach as far as it burns
    for(let i=0;i<=16;i++){const a=i*Math.PI/8,turn=[Math.cos(a),Math.sin(a)];let r=radius*(edge-.12+.12*Math.sin(i*2.7));while(lies&&r>.6&&!(Math.abs(lies(turn[0]*r,-turn[1]*r)??9)<.3))r-=radius*.12;i?shape.lineTo(Math.cos(a)*r,Math.sin(a)*r):shape.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
    const root=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color:0x271c17,transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide}));
    root.userData.firePatch=true;
    root.add(tongues(Array.from({length:n},(_,i)=>{const a=i*2.39996,r=radius*Math.sqrt((i+.5)/n)*edge;const up=lies?lies(Math.cos(a)*r,-Math.sin(a)*r):0;return up===null?null:[Math.cos(a)*r,Math.sin(a)*r,.3+up,.34+Math.min(4,radius)*.06+(i%4)*.05,.5+(i%3)*.2];}).filter(Boolean)));
    return root;
  }
  function groundStep(root,now,fade){const u=root.children[0].material.uniforms;u.time.value=now*.001%1000;u.fade.value=fade;}
  function douse(id){const had=contacts.has(id)||burns.has(id);contacts.delete(id);removeBurn(id);return had;}
  window.PVP_FLAMES={spray,show,contact,clear,update,ground,groundStep,douse,airBlast};
  eachFrame('flame effects',update,'donut-trails');
})();
