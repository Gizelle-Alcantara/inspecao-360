/* Original synthesized soundscapes. No recordings, downloads or microphones. */
(function(root){
  'use strict';
  const profiles={
    galpao:{hum:55,noise:520,level:.085,echo:.09},
    obra:{hum:83,noise:1700,level:.065,echo:.04},
    oficina:{hum:96,noise:2200,level:.075,echo:.12},
    confinado:{hum:62,noise:420,level:.055,echo:.26}
  };
  class Soundscape{
    constructor(){
      this.context=null;this.active=false;this.paused=false;this.enabled=true;this.volume=.35;this.nodes=[];this.shots=new Set();this.profile='galpao';this.controls=[];this.distance=0;
      try{const s=JSON.parse(root.localStorage?.getItem('sst-audio'));if(s){this.enabled=s.enabled!==false;if(Number.isFinite(s.volume))this.volume=Math.max(0,Math.min(1,s.volume));}}catch{}
      root.document?.addEventListener('visibilitychange',()=>this.applyVolume());
      root.addEventListener?.('pagehide',()=>this.stop());
    }
    unlock(){
      try{
        if(!this.context){
          const Audio=root.AudioContext||root.webkitAudioContext;if(!Audio)return false;
          const c=this.context=new Audio();this.master=c.createGain();this.master.gain.value=0;
          this.compressor=c.createDynamicsCompressor();this.compressor.threshold.value=-18;this.compressor.ratio.value=5;
          this.master.connect(this.compressor);this.compressor.connect(c.destination);
          this.bus=c.createGain();this.bus.connect(this.master);
          this.delay=c.createDelay(.8);this.delay.delayTime.value=.13;this.wet=c.createGain();this.wet.gain.value=.1;
          this.bus.connect(this.delay);this.delay.connect(this.wet);this.wet.connect(this.master);
          const n=c.sampleRate*6;this.noise=c.createBuffer(1,n,c.sampleRate);const data=this.noise.getChannelData(0);
          for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*.7;
          // A short crossfade removes a discontinuity at the noise loop boundary.
          const fade=Math.min(512,n/4);for(let i=0;i<fade;i++)data[n-fade+i]=data[n-fade+i]*(1-i/fade)+data[i]*(i/fade);
        }
        if(this.context.state==='suspended')this.context.resume().then(()=>this.refresh()).catch(()=>this.refresh());
        this.applyVolume();this.refresh();return true;
      }catch{this.refresh();return false;}
    }
    get audible(){return this.active&&!this.paused&&this.enabled&&!root.document?.hidden;}
    applyVolume(){
      if(!this.context)return;
      const p=this.master.gain,t=this.context.currentTime;p.cancelScheduledValues(t);p.setTargetAtTime(this.audible?this.volume:0,t,.035);
    }
    start(profile){
      this.stop();this.profile=profiles[profile]?profile:'galpao';this.active=true;this.paused=false;this.distance=0;
      if(this.context){try{this.build();}catch{this.stop();}}
      this.applyVolume();this.refresh();
    }
    build(){
      const c=this.context,p=profiles[this.profile];this.wet.gain.value=p.echo;
      const ambient=c.createGain();ambient.gain.value=1;ambient.connect(this.bus);this.ambient=ambient;
      const noise=c.createBufferSource();noise.buffer=this.noise;noise.loop=true;
      const filter=c.createBiquadFilter();filter.type=this.profile==='obra'?'bandpass':'lowpass';filter.frequency.value=p.noise;filter.Q.value=.5;
      const gain=c.createGain();gain.gain.value=p.level;noise.connect(filter);filter.connect(gain);gain.connect(ambient);noise.start();this.nodes.push(noise);
      this.ambientFilter=filter;
      for(const [frequency,level] of [[p.hum,.035],[p.hum*2,.012]]){
        const oscillator=c.createOscillator(),g=c.createGain();oscillator.type='sine';oscillator.frequency.value=frequency;g.gain.value=level;oscillator.connect(g);g.connect(ambient);oscillator.start();this.nodes.push(oscillator);
      }
      const lfo=c.createOscillator(),mod=c.createGain();lfo.frequency.value=this.profile==='obra'?3.2:.22;mod.gain.value=p.level*.28;lfo.connect(mod);mod.connect(gain.gain);lfo.start();this.nodes.push(lfo);
      this.connections=[ambient,filter,gain,mod];
    }
    pause(value){this.paused=!!value;this.applyVolume();}
    stop(){
      for(const node of [...this.nodes,...this.shots]){try{node.stop();node.disconnect();}catch{}}
      for(const node of this.connections||[]){try{node.disconnect();}catch{}}
      this.nodes=[];this.shots.clear();this.connections=[];this.active=false;this.ambient=null;
      // Flush pending echo so a previous scene cannot leak into the next one.
      if(this.delay){this.bus.disconnect(this.delay);this.delay.disconnect();this.delay=this.context.createDelay(.8);this.delay.delayTime.value=.13;this.bus.connect(this.delay);this.delay.connect(this.wet);}
      this.applyVolume();this.refresh();
    }
    tone(frequency,duration,level=.08,delay=0,endFrequency=frequency){
      if(!this.context||!this.audible)return;
      const c=this.context,t=c.currentTime+delay,source=c.createOscillator(),gain=c.createGain();
      source.type='sine';source.frequency.setValueAtTime(frequency,t);source.frequency.exponentialRampToValueAtTime(Math.max(20,endFrequency),t+duration);
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      source.connect(gain);gain.connect(this.bus);source.start(t);this.track(source,gain,t+duration+.02);
    }
    burst(duration,frequency,level=.1,delay=0){
      if(!this.context||!this.audible)return;
      const c=this.context,t=c.currentTime+delay,source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();
      source.buffer=this.noise;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.7;
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
      source.connect(filter);filter.connect(gain);gain.connect(this.bus);source.start(t,Math.random()*3);this.track(source,gain,t+duration+.02,filter);
    }
    track(source,gain,end,filter){this.shots.add(source);source.onended=()=>{source.disconnect();gain.disconnect();filter?.disconnect();this.shots.delete(source);};source.stop(end);}
    event(name){
      if(!this.audible)return;
      if(name==='step'){this.burst(.12,230,.13);this.tone(90,.1,.055,0,45);}
      if(name==='ladder'){this.burst(.075,1700,.07);this.tone(760,.17,.065,0,460);}
      if(name==='radio'){this.burst(.28,1900,.07);this.tone(1150,.065,.055);this.tone(900,.08,.04,.32);}
      if(name==='alarm'){for(let i=0;i<3;i++)this.tone(620,.22,.095,i*.38,480);}
      if(name==='select')this.tone(440,.08,.045,0,580);
      if(name==='correct'){this.tone(520,.14,.055);this.tone(780,.2,.05,.13);}
      if(name==='review')this.tone(310,.23,.055,0,220);
      if(name==='complete'){[440,550,660].forEach((f,i)=>this.tone(f,.25,.055,i*.15));}
      if(name==='lamp')this.burst(.045,2300,.045);
    }
    movement(metres,ladder=false){
      if(!this.audible)return;this.distance+=Math.max(0,metres);
      const stride=ladder?.42:.72;if(this.distance>=stride){this.distance%=stride;this.event(ladder?'ladder':'step');}
    }
    enclosure(depth){
      if(!this.context||!this.active||this.profile!=='confinado')return;
      const amount=Math.max(0,Math.min(1,depth/8)),t=this.context.currentTime;
      this.wet.gain.setTargetAtTime(.06+amount*.24,t,.15);
      this.ambient?.gain.setTargetAtTime(1-amount*.4,t,.15);
      this.ambientFilter?.frequency.setTargetAtTime(700-amount*350,t,.15);
    }
    toggle(){
      this.unlock();this.enabled=!this.enabled;
      if(this.active&&this.context&&!this.nodes.length)this.build();
      this.persist();this.applyVolume();this.refresh();
    }
    persist(){try{root.localStorage?.setItem('sst-audio',JSON.stringify({enabled:this.enabled,volume:this.volume}));}catch{}}
    mount(container,profile,active=()=>true){
      if(!container)return;
      const button=root.document.createElement('button');button.type='button';
      const label=root.document.createElement('label');label.textContent=' Volume ';
      const range=root.document.createElement('input');range.type='range';range.min='0';range.max='100';range.value=String(Math.round(this.volume*100));range.setAttribute('aria-label','Volume dos sons');range.style.cssText='width:85px;vertical-align:middle';label.append(range);container.append(button,label);this.controls.push(button);
      button.onclick=()=>{
        const first=!this.context;
        if(first){this.enabled=true;this.unlock();if(active())this.start(profile());}
        else{this.toggle();if(active()&&!this.active)this.start(profile());}
        this.persist();this.applyVolume();this.refresh();
      };
      range.oninput=()=>{this.volume=Number(range.value)/100;this.persist();this.applyVolume();};this.refresh();
    }
    refresh(){for(const button of this.controls){button.textContent=!this.context||this.context.state==='suspended'?'Ativar som':this.enabled?'Silenciar som':'Ativar som';button.setAttribute('aria-pressed',String(!!this.context&&this.enabled));}}
  }
  if(typeof module==='object'&&module.exports)module.exports={Soundscape,profiles};else root.EnvironmentAudio={Soundscape,profiles};
})(typeof globalThis!=='undefined'?globalThis:this);
