const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const vm=require('node:vm');

test('page controller completes the full course using its real UI handlers',async()=>{
  const THREE=await import(pathToFileURL(path.join(__dirname,'../public/vendor/three.module.js')).href);
  const {buildEnvironment}=await import(pathToFileURL(path.join(__dirname,'../public/confined-environment.js')).href);
  let now=0,frame=null,draws=0;const events={};
  const ctx={fillRect(){},strokeRect(){},fillText(){},beginPath(){},rect(){},clip(){},save(){},restore(){},setTransform(){},clearRect(){},arc(){},stroke(){}};
  const element=()=>({hidden:false,disabled:false,width:1000,height:700,style:{},children:[],classList:{toggle(){},remove(){},add(){}},setAttribute(){},append(c){this.children.push(c);},getContext(){return ctx;},addEventListener(type,fn){this[type]=fn;},setPointerCapture(){}});
  const ids=Object.fromEntries(['intro','begin','play','scene','overlay','objective','depth','light','lightBar','message','action','talk','lamp','vr','center','pause','quit','pausePanel','resume','pauseQuit','report','reportBody','finish','again','error','loading'].map(id=>[id,element()]));
  class Renderer{constructor(){this.domElement=element();this.shadowMap={};}setPixelRatio(){}setSize(){}setScissorTest(){}setViewport(){}setScissor(){}render(){draws++;}}
  class Loader{async loadAsync(){return new THREE.Texture();}}
  const context={console,Math,Map,Set,Number,Promise,performance:{now:()=>now},location:{protocol:'http:'},innerWidth:1000,innerHeight:700,devicePixelRatio:1,
    document:{getElementById:id=>ids[id],createElement:element,querySelectorAll:()=>[],body:{classList:{add(){},remove(){}}},addEventListener(type,fn){events[type]=fn;},fullscreenElement:null},
    screen:{orientation:{unlock(){}}},navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:false}),
    requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame:()=>{frame=null;},setTimeout:()=>1,clearTimeout(){},addEventListener:(type,fn)=>{events[type]=fn;},
    THREE:{...THREE,WebGLRenderer:Renderer,TextureLoader:Loader},buildEnvironment,ConfinedSpace:require('../public/confined-model.js')};
  context.window=context;context.SSTInteraction=require('../public/interaction.js');
  const code=fs.readFileSync(path.join(__dirname,'../public/confined.js'),'utf8').replace(/^import .*;\r?\n/gm,'');
  vm.runInNewContext(code+'\nglobalThis.comfortTest={sim,deck,markers,setView:(y,p)=>{yaw=y;pitch=p;dirty=true;}};',context);await ids.begin.onclick();
  const tick=()=>{now+=50;const fn=frame;frame=null;assert.ok(fn);fn(now);};
  const run=seconds=>{for(let i=0;i<Math.ceil(seconds/.05);i++)tick();};
  const key=(name,seconds)=>{events.keydown({key:name,repeat:false,preventDefault(){}});run(seconds);events.keyup({key:name});};
  run(.2);assert.equal(ids.intro.hidden,true);
  key('w',2);assert.equal(ids.action.disabled,false);assert.match(ids.action.textContent,/Descer/);ids.action.onclick();run(10);
  assert.match(ids.depth.textContent,/8,0/);key('w',14);assert.match(ids.message.textContent,/Redução da iluminação/);
  ids.talk.onclick();assert.match(ids.message.textContent,/Vigia informado/);
  key('s',14);assert.match(ids.action.textContent,/Subir/);ids.action.onclick();run(10);
  key('w',2);assert.match(ids.action.textContent,/Sair/);ids.action.onclick();
  assert.equal(ids.report.hidden,false);assert.match(ids.reportBody.innerHTML,/✓ Condição comunicada/);assert.match(ids.reportBody.innerHTML,/✓ Saída para a área externa/);
  assert.ok(draws>20);ids.finish.onclick();assert.equal(ids.intro.hidden,false);
  // One longer gaze step reaches the ladder; holding gaze must not repeat it.
  await ids.begin.onclick();await ids.vr.onclick();run(.2);
  const api=context.comfortTest;assert.equal(api.markers().find(m=>m.id==='advance').slot,'left');
  api.setView(.15625,0);run(4);assert.ok(Math.abs(api.sim.distance-1.8)<.01);
  run(4);assert.ok(Math.abs(api.sim.distance-1.8)<.01,'held gaze must not repeat walking');
  assert.equal(api.markers().find(m=>m.id==='descend').slot,'right');
  api.setView(0,0);run(.4);api.setView(-.15625,0);run(12);assert.equal(api.sim.phase,'inside');
  assert.equal(api.sim.autoStep,null,'held descent gaze must not trigger another action after climbing');
  api.sim.position.z=1.1;api.setView(Math.PI,0);api.deck.reset(Math.PI,0);
  assert.ok(api.markers().some(m=>m.id==='advance'),'near a boundary, offer the available partial step');
});
