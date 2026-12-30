(() => {
  'use strict';
  const jets=new Map(),burns=new Map(),contacts=new Map(),gusts=[];
  const ray=new THREE.Ray(),hit=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
  let gustGeometry=null;
  // The flamethrower: balls of fire on their way from the nozzle to the end of its reach, small and white-hot first, then big, orange and curling upwards. One draw.
  // `front` and `tail`: how much of the way is burning (it goes out from behind when the trigger is let go).
  const JET=120,JET_MOVES=`attribute vec4 leaf;uniform float time,front,tail,rate,range;varying vec2 here,then;varying float mixed,seen,cool;
    vec2 cell(float n,vec2 q){return (vec2(mod(n,8.),3.-floor(n/8.))+q)/vec2(8.,4.);}
    void main(){float n=leaf.w,own=fract(n*.618),k=fract(n/${JET}.+time*rate+.004*sin(n*12.9)),age=time*30.+n*5.3,now=floor(age);mixed=age-now;cool=k;
      vec2 q=vec2(own>.5?1.-uv.x:uv.x,uv.y);here=cell(mod(now,32.),q);then=cell(mod(now+1.,32.),q);
      float big=mix(.4,2.1,pow(k,.8))*(.7+.6*own),drawn=mix(2.1,1.15,smoothstep(0.,.45,k));
      vec4 at=modelMatrix*vec4(sin(n*7.1+time*9.)*.3*k,(k-.5)*range,cos(n*5.3+time*8.)*.3*k,1.);at.y+=k*k*.6;
      vec3 look=cameraPosition-at.xyz,ahead=normalize((modelMatrix*vec4(0.,1.,0.,0.)).xyz),up=normalize(mix(ahead,vec3(0.,1.,0.),.12+.5*k)),side=normalize(cross(up,look));up=normalize(cross(look,side));
      at.xyz+=side*(uv.x-.5)*big+up*(uv.y-mix(.06,.42,smoothstep(0.,.12,k)))*big*drawn;
      seen=smoothstep(tail-.03,tail+.05,k)*(1.-smoothstep(front-.08,front+.02,k))*(1.-smoothstep(.72,1.,k))*smoothstep(.2,.8,length(look));gl_Position=projectionMatrix*viewMatrix*at;}`;
  const JET_LOOK=`uniform sampler2D fire;uniform float opacity;varying vec2 here,then;varying float mixed,seen,cool;
    void main(){vec3 c=mix(texture2D(fire,here).rgb,texture2D(fire,then).rgb,mixed);float a=max(c.r,max(c.g,c.b));c=mix(c+vec3(.16,.24,.42)*a*pow(1.-cool,5.),c*vec3(1.,.74,.55),cool);
      c*=seen*opacity;a*=seen*opacity;if(a<.03)discard;gl_FragColor=vec4(c,a*.7);}`;
  const FIRE_OVER={transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor};      // light of its own, and it covers a little
  const jetMaterial=()=>new THREE.ShaderMaterial({...FIRE_OVER,uniforms:{time:{value:0},front:{value:1},tail:{value:0},opacity:{value:1},rate:{value:PVP_FLAME_RULES.speed/PVP_FLAME_RULES.range},range:{value:PVP_FLAME_RULES.range},fire:{value:fireFrames()}},vertexShader:JET_MOVES,fragmentShader:JET_LOOK});
  let jetGeometry=null;
  function spray(origin,dir,owner){
    if(window.PVP_BATTLE_SIM?.lowEffects)return;
    const now=performance.now(),key=owner||'unknown';let f=jets.get(key);
    if(!f){jetGeometry||=flamesAt(Array.from({length:JET},()=>[0,0,0,1,1]));
      const mesh=new THREE.Mesh(jetGeometry,jetMaterial());mesh.name='continuous-flame-stream';mesh.frustumCulled=false;scene.add(mesh);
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
  function contact(id,sourceId=myId){
    if(id===sourceId)return false;
    const now=Date.now(),state=PVP_FLAME_RULES.touch(contacts.get(id),now);
    if(!state)return false;state.sourceId=sourceId;contacts.set(id,state);show(id);return true;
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
    if(!window.PVP_BATTLE_SIM?.lowEffects)fx.add(tongues(Array.from({length:13},(_,i)=>[0,0,0,.5+(i%3)*.14,.55+(i%4)*.13]),true));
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
      u.opacity.value=window.PVP_BATTLE_SIM?.lowEffects?0:1;
    }
    for(const [id,s] of contacts){
      if(now>s.until||players[id]?.dead){contacts.delete(id);continue;}
      const dummy=TRAINING_DUMMIES.find(d=>d.id===id);
      if(socket.connected&&!window.PVP_BATTLE_SIM?.active&&!dummy)continue;
      const damage=PVP_FLAME_RULES.tick(s,now);if(!damage)continue;
      if(id===myId){damagePlayerDOT(damage,'flamethrower_burn',s.sourceId);continue;}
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
  // ── What fire looks like ──────────────────────────────────────────────────────────────────────
  // 32 pictures of a simulated one (tools/make-fire.py), eight in a row. All flames of a fire are one draw: the graphics card turns each of them to you and
  // plays the pictures, every one at a pace of its own, from a place of its own, every other one mirrored. `body`: they stand round a body; else on the ground
  // (which lies flat, so its z is up).
  const VERSION=(document.currentScript?.src||'').split('?')[1];
  let firePicture=null;
  const fireFrames=()=>firePicture||=new THREE.TextureLoader().load('fire-frames.webp'+(VERSION?'?'+VERSION:''),t=>{try{renderer.initTexture(t);}catch(e){}});
  if(typeof Image==='function'){fireFrames();setTimeout(()=>(window.requestIdleCallback||(go=>go()))(()=>burntGround()),1500);}      // (all of it here before the first bottle breaks)
  const FIRE_MOVES=`attribute vec4 leaf;uniform float time;varying vec2 here,then;varying float mixed,seen;
    vec2 cell(float n,vec2 q){return (vec2(mod(n,8.),3.-floor(n/8.))+q)/vec2(8.,4.);}
    void main(){float n=leaf.w,own=fract(n*.618),age=time*(16.+7.*fract(n*.37))+n*7.31,now=floor(age);mixed=age-now;
      vec2 q=vec2(own>.5?1.-uv.x:uv.x,uv.y);here=cell(mod(now,32.),q);then=cell(mod(now+1.,32.),q);
      vec3 root=position;
      #ifdef BODY
        float a=n*2.4;root=vec3(cos(a)*.3,.02+1.05*fract(n*.382),sin(a)*.22);
      #endif
      vec4 at=modelMatrix*vec4(root,1.);vec3 look=cameraPosition-at.xyz;vec3 side=normalize(vec3(look.z,0.,-look.x));
      at.xyz+=side*(uv.x-.5)*leaf.x+vec3(0.,1.,0.)*(uv.y*leaf.y*(1.+.13*sin(time*2.7+n*1.7))-.05);
      #ifdef BODY
        at.xyz+=normalize(look)*.16;
      #endif
      seen=smoothstep(.3,1.5,length(look));gl_Position=projectionMatrix*viewMatrix*at;}`;      // (one right before your eyes is not a wall of light)
  const FIRE_LOOK=`uniform sampler2D fire;uniform float fade;uniform vec4 tint;varying vec2 here,then;varying float mixed,seen;      // (tint: another colour for it, white where it is hottest)
    void main(){vec3 c=mix(texture2D(fire,here).rgb,texture2D(fire,then).rgb,mixed);c=min(c*1.22+c.rrr*vec3(.1,.05,.0),1.);if(tint.a>.5)c=mix(tint.rgb*c.r,vec3(c.r),smoothstep(.30,.85,c.g));c*=fade*seen;float a=max(c.r,max(c.g,c.b));if(a<.03)discard;gl_FragColor=vec4(c,a*.86);}`;
  function flamesAt(list){                           // [x, y, z, width, height] each; x, y, z is where it stands. Every corner knows that, how big its flame is and its number
    if(!list.length)list=[[0,0,0,1,1]];
    const one=new THREE.PlaneGeometry(1,1),g=PVP_DRAW.join(list.map(([x,y,z])=>({geometry:one,matrix:new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion(),new THREE.Vector3(0,0,0))})),{uv:true});
    const each=one.attributes.position.count,leaf=new Float32Array(list.length*each*4);one.dispose();
    list.forEach(([,,,w,h],n)=>{for(let k=0;k<each;k++)leaf.set([w,h,0,n],(n*each+k)*4);});
    g.setAttribute('leaf',new THREE.BufferAttribute(leaf,4));g.boundingSphere.radius+=1.6;return g;
  }
  function tongues(list,body,tint=null){
    const mat=new THREE.ShaderMaterial({...FIRE_OVER,
      defines:body?{BODY:1}:{},uniforms:{time:{value:0},fade:{value:1},fire:{value:fireFrames()},tint:{value:tint?new THREE.Vector4((tint>>16)/255,(tint>>8&255)/255,(tint&255)/255,1):new THREE.Vector4(0,0,0,0)}},vertexShader:FIRE_MOVES,fragmentShader:FIRE_LOOK});
    const m=new THREE.Mesh(flamesAt(list),mat);m.name='tongues';return m;
  }
  // Under it: burnt ground, and the cracks that still glow in it. Two pictures, made once.
  let burnt=null;
  function burntGround(){
    if(burnt)return burnt;
    const S=256,grid=Array.from({length:4},(_,o)=>{let s=7+o*97;const n=4<<o;return {n,v:Float32Array.from({length:n*n},()=>(s=(s*16807)%2147483647)/2147483647)};});
    const noise=(x,y,o)=>{const {n,v}=grid[o],X=x*n,Y=y*n,i=Math.floor(X),j=Math.floor(Y),f=X-i,g=Y-j,a=f*f*(3-2*f),b=g*g*(3-2*g),at=(p,q)=>v[(q%n)*n+p%n];return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b;};
    const make=pixel=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),d=g.createImageData(S,S);for(let i=0,k=0;i<S*S;i++){const x=i%S/S,y=(i/S|0)/S;for(const v of pixel(x,y,Math.hypot(x-.5,y-.5)*2))d.data[k++]=v;}g.putImageData(d,0,0);return new THREE.CanvasTexture(c);};
    const soft=(a,b,v)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k);};
    const char=make((x,y,r)=>{const n=noise(x,y,1)*.5+noise(x,y,2)*.3+noise(x,y,3)*.2,ash=6+n*22;return [ash,ash*.9,ash*.82,255*soft(0,.35,1.02-r+(n-.5)*.7)*(.8+.2*n)];});
    const embers=make((x,y,r)=>{const a=1-Math.abs(2*noise(x,y,2)-1),b=1-Math.abs(2*noise(x+.37,y+.11,3)-1),k=(a**22+b**20*.6)*soft(.42,.8,noise(x,y,1))*soft(.05,.5,1-r);return [255*Math.min(1,k*1.3),120*Math.min(1,k)**1.5,26*Math.min(1,k)**3,255];});
    return burnt={char,embers};
  }
  // lies(dx, dz): how much higher the floor is there than in the middle, null where it does not burn. Without it: a flat round fire. tint: a fire of another colour, white in its heart
  function ground(radius,color=0xff731b,lies=null,tint=null){
    const shape=new THREE.Shape(),wide=radius>4,edge=wide?.95:.9;
    for(let i=0;i<=24;i++){const a=i*Math.PI/12,x=Math.cos(a),y=Math.sin(a);let r=radius*(edge+.05*Math.sin(i*2.7));while(lies&&r>.6&&!(Math.abs(lies(x*r,-y*r)??9)<.3))r-=radius*.12;i?shape.lineTo(x*r,y*r):shape.moveTo(x*r,y*r);}
    const flat=new THREE.ShapeGeometry(shape),uv=flat.attributes.uv,{char,embers}=burntGround();for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/(2*radius)+.5,uv.getY(i)/(2*radius)+.5);
    const lay=(geometry,map,tint,up,more)=>{const m=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map,color:tint,transparent:true,depthWrite:false,side:THREE.DoubleSide,...more}));m.position.z=up;m.renderOrder=-3+up*90;return m;},glow={blending:THREE.AdditiveBlending,toneMapped:false};
    const root=lay(flat,char,0xffffff,0,{opacity:.85}),count=Math.max(26,Math.min(210,Math.round(4.8*radius*radius))),some=(i,k)=>(i*k+.31)%1;
    // Here and there it burns high: a place near the middle and a few round about, more of them the wider it is.
    const high=Array.from({length:Math.max(2,Math.round(radius*.75))},(_,i)=>{const a=i*2.2+radius,r=radius*edge*(i?.32+.5*some(i,.6127):.1);return [Math.cos(a)*r,Math.sin(a)*r,.85+.55*some(i,.371)];}),wideSpot=.8+radius*.1;
    root.userData.firePatch=true;root.userData.radius=radius*edge;
    const stands=(x,y,w,h)=>{const up=lies?lies(x,-y):0;return up===null?null:[x,y,up,w,h];};
    root.add(tongues([...Array.from({length:count},(_,i)=>{// (no pattern: each is moved a little from its place, a few are big and most are small)
      const a=i*2.39996+(some(i,.6823)-.5)*.5,far=Math.min(1,Math.sqrt((i+.5)/count)+(some(i,.4142)-.5)*.16),r=radius*far*edge,x=Math.cos(a)*r,y=Math.sin(a)*r,hot=Math.max(0,...high.map(([hx,hy,much])=>much*(1-Math.hypot(x-hx,y-hy)/wideSpot))),w=(.95+1.15*some(i,.7548)**2)*(wide?1.15:1)*(1.15-.4*far);
      return stands(x,y,w*(1+.4*hot),Math.min(1.45,w*(.85+.35*some(i,.5698)))*(1+1.1*hot));}),
      ...high.flatMap(([x,y,much],i)=>[0,1,2,3].map(k=>stands(x+Math.cos(k*1.7+i)*.4,y+Math.sin(k*1.7+i)*.4,(1.35+.3*k)*(.7+.4*much),Math.min(wide?3.7:2.9,(1.7+.45*k)*(.75+.45*much)*(wide?1.12:.95)))))].filter(Boolean),false,tint));
    // (the floor is drawn before the flames, or it lies over them)
    root.add(lay(flat,embers,0xffffff,.012,glow),lay(new THREE.PlaneGeometry(radius*2.3,radius*2.3),_getGlowPuffTex(),tint||0xff6a1e,.02,{...glow,opacity:.3}));
    if(tint){root.children[1].material.color.setRGB(1,1.1,6.5);root.userData.tint=tint;}
    return root;
  }
  function groundStep(root,now,fade){
    const [flames,cracks,light]=root.children,u=flames.material.uniforms,flicker=.5+.28*Math.sin(now*.011)+.22*Math.sin(now*.027+1.3);u.time.value=now*.001%1000;u.fade.value=fade;
    cracks.material.opacity=(.5+.5*flicker)*fade;light.material.opacity=(.17+.17*flicker)*fade;root.material.opacity=Math.min(1,fade*2);
    // sparks, and a little smoke, from those near enough to be seen
    const own=root.userData,at=root.position;if(fade<.6||at.distanceToSquared(camera.position)>2500)return;
    const from=()=>{const a=Math.random()*6.283,r=Math.sqrt(Math.random())*own.radius*.8;return new THREE.Vector3(at.x+Math.cos(a)*r,at.y+.25,at.z+Math.sin(a)*r);};
    if(now>(own.spark||0)){own.spark=now+150/Math.max(1,own.radius)+Math.random()*35;PVP_SPECKS.add('puff',{at:from(),v:new THREE.Vector3((Math.random()-.5)*1.1,1.8+Math.random()*2.6,(Math.random()-.5)*1.1),size:.013+Math.random()*.02,color:own.tint?Math.random()<.45?0xffffff:0xff7cc0:Math.random()<.4?0xffd27a:0xff8a2a,life:.9+Math.random()*.9,fall:.5,glow:true,hold:.4});}
    if(now>(own.smoke||0)){own.smoke=now+750/Math.max(1,own.radius);PVP_SPECKS.add('puff',{at:from().setY(at.y+1.7),v:new THREE.Vector3((Math.random()-.5)*.4,.9+Math.random()*.5,(Math.random()-.5)*.4),size:.3,color:own.tint?[0xffffff,0xff9ccf,0x1c181f][Math.random()*3|0]:0x2b2623,alpha:own.tint?.24:.16,life:2,grow:3.4});}
  }
  function douse(id){const had=contacts.has(id)||burns.has(id);contacts.delete(id);removeBurn(id);return had;}
  window.PVP_FLAMES={spray,show,contact,clear,update,ground,groundStep,douse,airBlast};
  eachFrame('flame effects',update,'donut-trails');
})();
