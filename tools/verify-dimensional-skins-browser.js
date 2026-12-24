const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async()=>{
  const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const width of [1280,390]){
      const page=await browser.newPage({viewport:{width,height:820},hasTouch:width<500});
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(/shader error|\[model skin\]/i.test(m.text()))errors.push(m.text());});
      await require('./open-game')(page);
      await page.waitForFunction(()=>typeof SKIN_FX!=='undefined' && !!SKIN_FX.revolver_sixth_dimension);
      const png=await page.evaluate(()=>{
        const check=(ok,msg)=>{if(!ok)throw Error(msg);};
        requestAnimationFrame=()=>0;
        currentUser={username:'Dimensional preview',purchased:[],skinInventory:[]};
        const display=document.createElement('canvas');display.width=500;display.height=756;
        const pen=display.getContext('2d');
        pen.fillStyle='#161d28';pen.fillRect(0,0,500,756);
        const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
        r.setSize(250,224);
        const stage=new THREE.Scene();stage.background=new THREE.Color(0x222d39);
        stage.add(new THREE.HemisphereLight(0xfffafa,0x95abc9,2.65));
        const light=new THREE.DirectionalLight(0xffffff,2.35);light.position.set(2,2,1);stage.add(light);
        const view=new THREE.PerspectiveCamera(37,250/224,.01,10);
        const now=()=>performance.now()/1000;
        const ids=['revolver_sixth_dimension'];
        for(const [i,id] of ids.entries()){
          const s=GEN3_SKIN_DEFS.find(k=>k.id===id);
          check(s?.rarity==='legendary' && isCaseSkinLocked(s),id+': award or rarity');
          const idx=WEAPONS.findIndex(w=>w.id===s.weapon), w=WEAPONS[idx], stock=weaponModels[idx], drawnFor=classicOf(w.id)||stock;      // (the classic gun, where a newer model has taken its place)
          setModelSkin(w.id,id);
          check(weaponModels[idx]===stock,id+': ownership bypass');
          currentUser.skinInventory.push(id);setModelSkin(w.id,id);
          const m=weaponModels[idx];
          check(m!==stock && effectiveGunStats(w)===w && m._kickZ===drawnFor._kickZ &&
            m._flash.position.equals(drawnFor._flash.position) && m._hipPosition.equals(drawnFor._hipPosition) &&
            weaponSightPose(m).position.equals(weaponSightPose(drawnFor).position),id+': changed handling');
          const part=name=>m.getObjectByName(name);
          const step=(inspect,p,t=now())=>{
            m._inspectMode=inspect;m._reloadDur=4000;m._reloadStart=p<0?0:Date.now()-p*4000;m._tick(.016,t,false);
          };
          const capture=(x,y)=>{
            const prize=m.clone();prize.position.set(0,0,0);prize.scale.setScalar(1);prize.visible=true;
            const remove=[];prize.traverse(o=>{if(o.userData.vmHand||o.name==='view-arms')remove.push(o);});
            remove.forEach(o=>o.removeFromParent());stage.add(prize);
            const d=.62;
            view.position.set(d*.9,d*.33,d*.42);view.lookAt(0,-.005,-.045);
            r.render(stage,view);pen.drawImage(r.domElement,x,y);
            stage.remove(prize);
            const pixels=pen.getImageData(x,y,250,224).data, colors=new Set();
            for(let j=0;j<pixels.length;j+=4) colors.add(pixels[j]*65536+pixels[j+1]*256+pixels[j+2]);
            check(colors.size>100,id+': blank render');
          };
          const row=i*252;
          step(false,-1);capture(0,row+22);
          {
            const chamber=part('sixth-chamber-0'), original=chamber.position.length();
            const layers=m.children.filter(o=>o.name.startsWith('sixth-layer-'));
            check(layers.length===6,'Missing any of six inspect layers');
            step(false,.43);
            check(chamber.position.length()>original+.028 && part('sixth-round-0').visible &&
              part('sixth-round-0').position.z>part('sixth-round-0').scale.z*.001,'Chambers did not scatter and load');
            step(false,.73);
            check(Array.from({length:6},(_,j)=>part('sixth-round-'+j)).every(o=>o.visible),'Not all chambers receive a round');
            step(true,.51);
            check(layers.every(o=>o.rotation.toArray().slice(0,3).some(a=>Math.abs(a)>.1)),'Not all six layers rotate');
          }
          capture(250,row+22);
          pen.fillStyle='#ffffff';pen.font='bold 14px sans-serif';
          pen.fillText(s.name,12,row+16);pen.fillText('Inspect',262,row+16);
          m._inspectMode=false;m._reloadStart=0;m._calm();
        }
        r.dispose();return display.toDataURL().split(',')[1];
      });
      assert.deepEqual(errors,[]);
      if(process.env.DIMENSIONAL_PREVIEW_DIR)fs.writeFileSync(process.env.DIMENSIONAL_PREVIEW_DIR+'/dimensional-'+width+'.png',Buffer.from(png,'base64'));
      console.log(width+': skin rendered, ownership and handling held, reload/fire/inspect checked');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
