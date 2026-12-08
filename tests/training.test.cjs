const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const scenes=require('../public/scenes.js');
const P=require('../public/panorama.js');

// Exercise the UI controller with DOM/canvas adapters, without a browser or sensor.
function harness(sceneIndex){
  let callback,now=0;const words=[],rects=[],events={};
  const ctx={font:'14px system-ui',measureText:s=>({width:s.length*parseFloat(ctx.font)*.52}),fillText:s=>words.push(s),strokeRect:(x,y,w,h)=>rects.push({x,y,w,h})};
  for(const method of ['save','restore','beginPath','rect','clip','fillRect','arc','stroke','setTransform','clearRect','moveTo','lineTo'])ctx[method]=()=>{};
  function element(){return{children:[],hidden:false,disabled:false,classList:{toggle(){}},setAttribute(){},append(child){this.children.push(child);},addEventListener(name,fn){this[name]=fn;},setPointerCapture(){},getContext(){return ctx;}};}
  const ids=Object.fromEntries(['home','stage','scenes','view','panorama','start','vrStart','notice','loading','status','saved','mode','tracking','center','exit'].map(id=>[id,element()]));
  const storage=new Map();
  const context={console,Math,Map,Set,Number,URLSearchParams,Promise,performance:{now:()=>now},location:{search:`?scene=${sceneIndex}`},innerWidth:850,innerHeight:400,devicePixelRatio:1,
    document:{getElementById:id=>ids[id],createElement:element,documentElement:{requestFullscreen:async()=>{}},fullscreenElement:null},
    screen:{orientation:{lock:async()=>{},unlock(){}}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
    requestAnimationFrame:fn=>{callback=fn;return 1;},cancelAnimationFrame:()=>{callback=null;},setTimeout:()=>1,clearTimeout(){},
    addEventListener:(name,fn)=>{events[name]=fn;},isSecureContext:true};
  context.window=context;context.SSTInteraction=require('../public/interaction.js');context.Panorama360={...P,Viewer:class{async load(){}draw(){}}};context.TrainingScenes=scenes;
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/training360.js'),'utf8'),context);
  const tick=(time=now+16)=>{now=time;words.length=0;rects.length=0;const frame=callback;callback=null;assert.ok(frame);frame(now);};
  const click=(x,y)=>{ids.view.pointerdown({clientX:x,clientY:y,pointerId:1});ids.view.pointerup({clientX:x,clientY:y});};
  const clickButton=index=>{const r=rects[index];assert.ok(r,`button ${index}`);click(r.x+r.w/2,r.y+r.h/2);};
  return{ids,storage,words,rects,context,events,tick,click,clickButton,get now(){return now;}};
}

for(let sceneIndex=0;sceneIndex<3;sceneIndex++)for(const stereo of [false,true]){
  test(`${scenes[sceneIndex].name}: complete all questions in ${stereo?'split':'single'} view`,async()=>{
    const app=harness(sceneIndex);await app.ids[stereo?'vrStart':'start'].onclick();app.tick();
    let yaw=0,pitch=0;
    const aim=(nextYaw,nextPitch)=>{app.ids.view.pointerdown({clientX:400,clientY:200,pointerId:1});app.ids.view.pointermove({clientX:400-(nextYaw-yaw)/.004,clientY:200+(nextPitch-pitch)/.004});app.ids.view.pointerup({clientX:400,clientY:200});yaw=nextYaw;pitch=nextPitch;};
    for(const risk of scenes[sceneIndex].risks){
      const nextYaw=(risk.u-.5)*2*Math.PI,nextPitch=0;
      if(stereo){aim(nextYaw+.55,0);app.tick(app.now+600);app.tick(app.now+300);}
      app.ids.view.pointerdown({clientX:400,clientY:200,pointerId:1});
      app.ids.view.pointermove({clientX:400-(nextYaw-yaw)/.004,clientY:200+(nextPitch-pitch)/.004});
      app.ids.view.pointerup({clientX:400,clientY:200});yaw=nextYaw;pitch=nextPitch;
      app.tick();
      // Selection by dwell in split view, by pointer in single view.
      if(stereo){app.tick(app.now+600);app.tick(app.now+2100);app.tick();}
      else{app.click(425,200);app.tick();}
      assert.ok(app.words.join(' ').includes(risk.question.split(' ')[0]));
      app.clickButton(risk.correct);app.tick();
      assert.ok(app.words.join(' ').includes('Resposta correta.'));
      app.clickButton(0);app.tick();
    }
    assert.match(app.words.join(' '),/3\/3 respostas corretas/);
    assert.equal(JSON.parse(app.storage.get('seguranca-vr-result')).score,3);
    app.ids.exit.onclick();assert.equal(app.ids.home.hidden,false);assert.equal(app.ids.stage.hidden,true);
  });
}

test('failed panorama load returns home with an actionable error',async()=>{
  const app=harness(0);app.context.Panorama360.Viewer=class{async load(){throw Error('Falha no panorama');}};
  await app.ids.start.onclick();assert.equal(app.ids.home.hidden,false);assert.equal(app.ids.start.disabled,false);assert.equal(app.ids.status.textContent,'Falha no panorama');
});
