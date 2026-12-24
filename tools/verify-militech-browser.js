const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    for (const width of [1280,390]) {
      const page=await browser.newPage({viewport:{width,height:840}}), errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',e=>{if(/shader error|\[model skin\]/i.test(e.text()))errors.push(e.text());});
      await require('./open-game')(page);
      await page.waitForFunction(()=>typeof MILITECH_GUN_SKINS!=='undefined' && typeof SKIN_FX!=='undefined');
      await page.evaluate(()=>{
        const ok=(test,msg)=>{if(!test)throw Error(msg);};
        requestAnimationFrame=()=>0;
        currentUser={username:'Militech Test',purchased:[],skinInventory:[]};
        const contact=document.createElement('canvas');contact.width=960;contact.height=265;
        const pen=contact.getContext('2d');pen.fillStyle='#171e27';pen.fillRect(0,0,960,265);
        const renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:true});renderer.setSize(320,112);
        const stage=new THREE.Scene();stage.background=new THREE.Color(0x263744);
        stage.add(new THREE.HemisphereLight(0xffffff,0xb0bed6,2));
        const light=new THREE.DirectionalLight(0xffecd8,2.7);light.position.set(2,4,-1);stage.add(light);
        const eye=new THREE.PerspectiveCamera(36,320/112,.01,10);
        const savedClock=performance.now.bind(performance);let seconds=savedClock()/1000;
        performance.now=()=>seconds*1000;
        function capture(model,x,y,distance){
          stage.add(model);model.visible=true;model.position.set(0,0,0);model.rotation.set(0,0,0);
          eye.position.set(.73*distance,.34*distance,-.18*distance);eye.lookAt(0,.027,-.060);
          renderer.render(stage,eye);pen.drawImage(renderer.domElement,x,y);
          const rgba=pen.getImageData(x+14,y+9,292,95).data;
          const colors=new Set(), bg=rgba[0]*65536+rgba[1]*256+rgba[2];let n=0;
          for(let j=0;j<rgba.length;j+=4){const p=rgba[j]*65536+rgba[j+1]*256+rgba[j+2];if(p!==bg){n++;colors.add(p);}}
          ok(n>400&&colors.size>60,'Blank render: '+model.name);
          stage.remove(model);
        }
        MILITECH_GUN_SKINS.forEach((s,i)=>{
          const idx=WEAPONS.findIndex(w=>w.id===s.weapon), w=WEAPONS[idx], stock=weaponModels[idx], drawnFor=classicOf(w.id)||stock;
          ok(GEN3_SKIN_DEFS.includes(s)&&isCaseSkinLocked(s),s.id+': missing gate');
          setModelSkin(w.id,s.id);ok(weaponModels[idx]===stock,s.id+': locked model applied');
          currentUser.skinInventory.push(s.id);setModelSkin(w.id,s.id);
          finishEquip();
          const m=weaponModels[idx];m.name=s.id;
          ok(m!==stock&&effectiveGunStats(w)===w&&!_modelSkinLook[w.id]&&!SKIN_FX[s.id].reload,s.id+': stats changed');
          ok(m._stockShotOrigin.equals(drawnFor._flash.position)&&m._adsSightPose===weaponSightPose(drawnFor),s.id+': stock sight/origin mismatch');
          const get=n=>m.getObjectByName(n);
          const tick=(time=.016)=>{seconds+=time;m._tick(time,seconds,false);};
          const action=(progress,inspect)=>{m._inspectMode=inspect;m._reloadDur=1800;m._reloadStart=Date.now()-1800*progress;tick();};
          const gun=s.weapon, part=get({minigun:'tempest-barrel-0',revolver:'blackbox-cell-0',p90:'zero-recoil-counterweight'}[gun]);
          ok(part,s.id+': missing signature part');
          m._calm();m.traverse(n=>ok(n.position.toArray().every(Number.isFinite),s.id+': invalid transform'));
          const x=i%3*320,y=Math.floor(i/3)*265,distance={minigun:1.08,revolver:.76,p90:.87}[gun];
          capture(m,x,y+23,distance);
          const home=part.position.clone();
          m._onFire();
          if(gun==='minigun'){for(let j=0;j<9;j++){m._onFire();tick(.030);}}else tick(.014);
          ok(part.position.distanceTo(home)>.004,s.id+': fire did not move signature component');
          tick(.62);
          if(gun!=='minigun'){
            action(.45,false);
            if(gun==='revolver')ok(get('blackbox-cylinder').position.y>.066,'Blackbox cylinder did not lift');
            if(gun==='p90')ok(get('zero-recoil-top-mag').position.y>.085,'P90 top magazine did not clear');
          }
          action(.51,true);
          if(gun==='minigun')ok(get('tempest-stabilizer').visible,'Iron Tempest stabilizers did not deploy');
          if(gun!=='minigun')ok(get('militech-diagnostic').visible,'Missing diagnostic');
          capture(m,x,y+140,distance);
          pen.fillStyle='#f5f8fb';pen.font='bold 15px sans-serif';pen.fillText(s.name,x+12,y+17);
          pen.font='11px sans-serif';pen.fillText('INSPECT',x+12,y+153);
          m._inspectMode=false;m._reloadStart=0;m._calm();
          ok(part.position.distanceTo(home)<.00001,s.id+': animation failed to reset');
        });
        renderer.dispose();performance.now=savedClock;
        contact.style.cssText='position:fixed;inset:0;margin:auto;width:min(100vw,960px);height:auto;z-index:99999';document.body.append(contact);
      });
      assert.deepEqual(errors,[]);
      if(process.env.WRAP_PREVIEW_DIR)await page.screenshot({path:process.env.WRAP_PREVIEW_DIR+'/militech-'+width+'.png'});
      console.log(width+'px: three Militech skins gated, rendered, and animated with stock gameplay');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
