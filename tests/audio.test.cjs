const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');

function harness(){
  const contexts=[],handlers={},storage=new Map();
  const param=(value=0)=>({value,cancelScheduledValues(){},setTargetAtTime(v){this.value=v;},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;},exponentialRampToValueAtTime(v){this.value=v;}});
  class Context{
    constructor(){this.currentTime=0;this.sampleRate=8000;this.state='suspended';this.sources=[];this.destination={};contexts.push(this);}
    node(source=false){const n={gain:param(),frequency:param(),Q:param(),delayTime:param(),threshold:param(),ratio:param(),connections:[],connect(target){this.connections.push(target);},disconnect(){this.connections=[];}};
      if(source){n.start=()=>{n.started=true;};n.stop=time=>{if(!n.started)throw Error('stop before start');n.stopped=true;n.stopTime=time;};this.sources.push(n);}return n;}
    createGain(){return this.node();}createBiquadFilter(){return this.node();}createDelay(){return this.node();}createDynamicsCompressor(){return this.node();}
    createOscillator(){return this.node(true);}createBufferSource(){return this.node(true);}
    createBuffer(channels,length){const data=new Float32Array(length);return{getChannelData:()=>data};}
    resume(){this.state='running';return Promise.resolve();}
  }
  const root={AudioContext:Context,document:{hidden:false,addEventListener:(name,fn)=>{handlers[name]=fn;}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},addEventListener(){},Math,Set,Number,JSON};
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/environment-audio.js'),'utf8'),root);
  return{sound:new root.EnvironmentAudio.Soundscape(),contexts,handlers,root,storage,profiles:root.EnvironmentAudio.profiles};
}
test('audio is only initialized by unlock, uses one context and builds distinct scene profiles',()=>{
  const h=harness(),s=h.sound;assert.equal(h.contexts.length,0);s.start('galpao');assert.equal(h.contexts.length,0);
  assert.equal(s.unlock(),true);s.start('galpao');assert.equal(s.audible,true);assert.ok(s.noise.getChannelData(0).some(x=>x!==0));
  const old=[...s.nodes];s.start('obra');assert.ok(old.every(n=>n.stopped));assert.equal(s.ambientFilter.frequency.value,1700);
  s.start('oficina');assert.equal(s.ambientFilter.frequency.value,2200);s.unlock();assert.equal(h.contexts.length,1);
  assert.equal(new Set(Object.values(h.profiles).map(p=>p.hum)).size,4);
});
test('all action effects schedule started sources and clean up after playback',()=>{
  const h=harness(),s=h.sound;s.unlock();s.start('confinado');
  for(const action of ['step','ladder','radio','alarm','select','correct','review','complete','lamp'])s.event(action);
  assert.ok(s.shots.size>15);for(const shot of [...s.shots]){assert.ok(shot.started);assert.ok(shot.stopTime>0);shot.onended();}
  assert.equal(s.shots.size,0);s.stop();assert.equal(s.nodes.length,0);assert.equal(s.master.gain.value,0);
});
test('mute, pause and hidden tabs silence output and prevent new effects',()=>{
  const h=harness(),s=h.sound;s.unlock();s.start('confinado');assert.equal(s.master.gain.value,.35);
  s.pause(true);const count=s.context.sources.length;s.event('alarm');s.movement(2);assert.equal(s.context.sources.length,count);assert.equal(s.master.gain.value,0);
  s.pause(false);assert.equal(s.master.gain.value,.35);s.toggle();assert.equal(s.master.gain.value,0);s.event('step');assert.equal(s.context.sources.length,count);
  s.toggle();h.root.document.hidden=true;h.handlers.visibilitychange();assert.equal(s.master.gain.value,0);
  h.root.document.hidden=false;h.handlers.visibilitychange();assert.equal(s.master.gain.value,.35);
});
test('walking and ladder cadence depend on displacement, echo changes with depth',()=>{
  const s=harness().sound;s.unlock();s.start('confinado');const count=s.shots.size;
  s.movement(0);s.movement(.3);assert.equal(s.shots.size,count);s.movement(.45);assert.ok(s.shots.size>count);
  s.enclosure(0);const shallow=s.wet.gain.value;s.enclosure(8);assert.ok(s.wet.gain.value>shallow);assert.equal(s.ambientFilter.frequency.value,350);
  s.stop();const after=s.context.sources.length;s.event('ladder');assert.equal(s.context.sources.length,after);
});
test('missing Web Audio support leaves the application usable',()=>{
  const h=harness();delete h.root.AudioContext;assert.equal(h.sound.unlock(),false);h.sound.start('confinado');h.sound.event('alarm');h.sound.pause(true);h.sound.stop();assert.equal(h.contexts.length,0);
});
