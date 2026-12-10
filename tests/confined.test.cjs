const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {Simulation}=require('../public/confined-model.js');
const advance=(sim,seconds,input)=>{for(let i=0;i<Math.ceil(seconds/.05);i++)sim.update(.05,input);};
const approach=sim=>advance(sim,2,{forward:1,yaw:0});
const descend=sim=>{approach(sim);assert.equal(sim.descend(),true);advance(sim,10);assert.equal(sim.phase,'inside');};

test('entry is contextual and walking cannot fall through the surface opening',()=>{
  const s=new Simulation();assert.equal(s.descend(),false);approach(s);assert.equal(s.actions.descend,true);
  advance(s,8,{forward:1,yaw:0});assert.ok(s.position.z>=1.9);assert.equal(s.depth,0);assert.equal(s.position.y,7.65);
  assert.equal(s.ascend(),false);assert.equal(s.leave(),false);
});
test('descent and exploration progressively reduce light; pause freezes the exercise',()=>{
  const s=new Simulation();approach(s);s.descend();let before=1;
  for(let i=0;i<190;i++){s.update(.05);assert.ok(s.light.ambient<=before+1e-10);before=s.light.ambient;}
  assert.equal(s.depth,8);assert.equal(s.position.y,-.3500000000000001);
  const p={...s.position},elapsed=s.elapsed;s.paused=true;advance(s,2,{forward:1});assert.deepEqual(s.position,p);assert.equal(s.elapsed,elapsed);s.paused=false;
  for(let i=0;i<300;i++){s.update(.05,{forward:1,yaw:0});assert.ok(s.light.ambient<=before+1e-10);before=s.light.ambient;}
  assert.ok(s.light.ambient<.04);assert.equal(s.incident,true);
});
test('full course: descend, walk, identify light loss, notify, return, climb and exit',()=>{
  const s=new Simulation();descend(s);advance(s,14,{forward:1,yaw:0});
  assert.equal(s.incident,true);assert.equal(s.explored,true);const far=s.position.z;
  advance(s,2,{forward:1,yaw:0});assert.equal(s.position.z,far,'advance stops after work-light degradation');
  assert.equal(s.communicate(),true);assert.equal(s.communicated,true);
  advance(s,14,{forward:-1,yaw:0});assert.equal(s.actions.ascend,true);assert.equal(s.ascend(),true);
  advance(s,10);assert.equal(s.phase,'surface');assert.equal(s.ascended,true);assert.equal(s.light.ambient,1);
  advance(s,2,{forward:-1,yaw:0});assert.equal(s.leave(),true);assert.equal(s.phase,'finished');
  assert.deepEqual([s.summary.descended,s.summary.explored,s.summary.communicated,s.summary.ascended,s.summary.exited],[true,true,true,true,true]);
  const p={...s.position};advance(s,2,{forward:1});assert.deepEqual(s.position,p);
});
test('corridor walls block movement; retreat can happen before reaching the incident',()=>{
  const s=new Simulation();descend(s);advance(s,4,{forward:1,yaw:0});const z=s.position.z;
  advance(s,8,{strafe:1,yaw:0});assert.ok(s.position.x<=.8);assert.equal(s.position.z,z);
  advance(s,.6,{strafe:-1,yaw:0});advance(s,5,{forward:-1,yaw:0});
  assert.equal(s.ascend(),true,'early retreat must remain possible');advance(s,10);assert.equal(s.explored,false);
});
test('gaze steps are finite and stop at the shaft opening',()=>{
  const s=new Simulation();s.step(0);advance(s,2);assert.ok(Math.abs(s.distance-1.8)<1e-8);assert.equal(s.autoStep,null);
  for(let i=0;i<8;i++){s.step(0);advance(s,2);}assert.ok(s.position.z>=1.9);assert.equal(s.depth,0);
});
test('walking covers over a metre in half a second and a gaze step completes in under a second',()=>{
  const s=new Simulation();descend(s);const initial=s.position.z;
  advance(s,.5,{forward:1,yaw:0});assert.ok(initial-s.position.z>=1);
  const before=s.distance;assert.equal(s.step(0),true);advance(s,.95);
  assert.equal(s.autoStep,null);assert.ok(Math.abs(s.distance-before-1.8)<1e-8);
});
test('longer steps stop at a nearby boundary instead of requiring the whole distance to fit',()=>{
  const s=new Simulation();descend(s);s.position.z=1.1;s.step(Math.PI);advance(s,2);
  assert.ok(s.position.z>1.1&&s.position.z<=1.34);assert.equal(s.autoStep,null);assert.equal(s.actions.ascend,true);
});
test('rendered geometry has a clear entry shaft and a continuous corridor',async()=>{
  const THREE=await import(pathToFileURL(path.join(__dirname,'../public/vendor/three.module.js')).href);
  const {buildEnvironment}=await import(pathToFileURL(path.join(__dirname,'../public/confined-environment.js')).href);
  const {world,meshCount}=buildEnvironment(THREE,null);world.updateMatrixWorld(true);
  assert.ok(meshCount<400,'scene mesh count should remain bounded for mobile');
  world.traverse(o=>{if(o.geometry){const p=o.geometry.attributes.position;for(let i=0;i<p.array.length;i++)assert.ok(Number.isFinite(p.array[i]));}});
  const ray=new THREE.Raycaster(new THREE.Vector3(0,-.35,.5),new THREE.Vector3(0,0,-1),.1,30);
  const hits=ray.intersectObject(world,true);assert.ok(hits.length);assert.ok(hits[0].distance>17,'no wall may block the playable corridor');
  const up=new THREE.Raycaster(new THREE.Vector3(0,-.35,.7),new THREE.Vector3(0,1,0),.1,8.2);
  assert.equal(up.intersectObject(world,true).length,0,'ascent route must pass through the platform opening');
});
test('confined page dependencies and pinned rendering library are present',()=>{
  const root=path.join(__dirname,'../public'),html=fs.readFileSync(path.join(root,'confinado.html'),'utf8');
  for(const m of html.matchAll(/(?:src|href)="([^"#?]+)"/g))if(!m[1].includes(':'))assert.ok(fs.existsSync(path.join(root,m[1])),m[1]);
  const js=fs.readFileSync(path.join(root,'confined.js'),'utf8');
  for(const m of js.matchAll(/from '([^']+)'/g))assert.ok(fs.existsSync(path.join(root,m[1])),m[1]);
  assert.match(fs.readFileSync(path.join(root,'vendor/LICENSE'),'utf8'),/MIT License/);
  assert.ok(fs.statSync(path.join(root,'assets/concreto-confinado.png')).size>10000);
});
