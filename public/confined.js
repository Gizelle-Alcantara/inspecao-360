import * as THREE from './vendor/three.module.js';
import {buildEnvironment} from './confined-environment.js';

const $=id=>document.getElementById(id),sim=new window.ConfinedSpace.Simulation();
const sound=window.EnvironmentAudio?new window.EnvironmentAudio.Soundscape():null;
sound?.mount($('soundControls'),()=>'confinado',()=>active);
const overlay=$('overlay'),ctx=overlay.getContext('2d');
const keys=new Set(),touch=new Set(),rad=Math.PI/180;
let renderer,scene,camera,hemi,daylight,torch,torchTarget,ready=false,active=false,vr=false,frameId,last=0;
let yaw=0,pitch=-.25,drag=null,lampOn=true,dirty=true,uiAt=0,previousPhase='',announcedIncident=false;
let raw=null,calibration=null,sensorOffset={yaw:0,pitch:0},sensorReceived=false,sensorTimer;
let hits=[],hold=null,holdStart=0,cooldown=0,gamepadButtons=[],lastPose='';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const say=(message,warning=false)=>{$('message').textContent=message;$('message').classList.toggle('warning',warning);};
const setText=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value;};

function sign(label,x,y,z,w,h,rotation=0){
  const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
  g.fillStyle='#e4b94c';g.fillRect(0,0,512,256);g.strokeStyle='#1c2728';g.lineWidth=12;g.strokeRect(10,10,492,236);
  const rows=label.split('\n');g.fillStyle='#172222';g.font='bold 39px system-ui';g.textAlign='center';
  rows.forEach((row,i)=>g.fillText(row,256,rows.length===1?143:111+i*57));
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;return m;
}
async function initialize(){
  if(ready)return;
  const texture=await new THREE.TextureLoader().loadAsync('assets/concreto-confinado.png');
  texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  const r=new THREE.WebGLRenderer({antialias:!matchMedia('(pointer:coarse)').matches,powerPreference:'high-performance'});
  renderer=r;r.setPixelRatio(Math.min(devicePixelRatio||1,1.35));r.setSize(innerWidth,innerHeight,false);
  r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.3;
  r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
  r.domElement.setAttribute('aria-label','Ambiente 3D de espaço confinado. Arraste para olhar e use WASD ou os controles para andar.');
  $('scene').append(r.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color(0x9eafb6);scene.fog=new THREE.FogExp2(0x142129,.025);
  scene.add(buildEnvironment(THREE,texture,sign).world);
  camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.045,80);camera.rotation.order='YXZ';
  hemi=new THREE.HemisphereLight(0xc4dce7,0x293530,1.35);scene.add(hemi);
  daylight=new THREE.DirectionalLight(0xffefd3,2.1);daylight.position.set(3,16,4);daylight.target.position.set(0,3,0);
  daylight.castShadow=true;daylight.shadow.mapSize.set(1024,1024);Object.assign(daylight.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.5,far:32});daylight.shadow.bias=-.0015;
  daylight.shadow.camera.updateProjectionMatrix();
  scene.add(daylight,daylight.target);
  const entryLight=new THREE.PointLight(0xb1d2e5,65,15,2);entryLight.position.set(0,7.5,0);scene.add(entryLight);
  torch=new THREE.SpotLight(0xffeed1,65,13,Math.PI/5,.65,1.6);torchTarget=new THREE.Object3D();torch.target=torchTarget;scene.add(torch,torchTarget);
  const fill=new THREE.PointLight(0x8eaabe,.6,4,1.6);fill.position.set(0,-.2,0);scene.add(fill);
  r.domElement.addEventListener('pointerdown',e=>{if(!active||sim.paused||sim.finished)return;r.domElement.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};});
  r.domElement.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>7)drag.moved=true;if(drag.moved){yaw=wrap(drag.yaw-dx*.004);pitch=clamp(drag.pitch+dy*.004,-85*rad,85*rad);calibrate();dirty=true;}});
  r.domElement.addEventListener('pointerup',e=>{if(drag&&!drag.moved){const hit=hits.find(h=>e.clientX>=h.x&&e.clientX<=h.x+h.w&&e.clientY>=h.y&&e.clientY<=h.y+h.h);if(hit)perform(hit.action);}drag=null;});
  r.domElement.addEventListener('pointercancel',()=>{drag=null;});
  r.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();$('error').textContent='A aceleração gráfica foi interrompida. Recarregue a página para iniciar novamente.';$('begin').disabled=true;});
  ready=true;
}
async function begin(){
  sound?.unlock();
  $('begin').disabled=true;$('begin').textContent='Preparando ambiente…';$('error').textContent='';$('loading').hidden=false;
  try{
    if(location.protocol==='file:')throw Error('Abra pelo site publicado ou execute node serve.cjs e acesse http://127.0.0.1:4173.');
    await initialize();sim.reset();yaw=0;pitch=-.25;lampOn=true;active=true;last=performance.now();previousPhase='surface';announcedIncident=false;dirty=true;lastPose='';
    $('intro').hidden=true;$('play').hidden=false;$('report').hidden=true;$('pausePanel').hidden=true;$('loading').hidden=true;
    say('Siga a faixa amarela até a escada. Desça somente pelo comando de acesso.');
    sound?.start('confinado');resize();cancelAnimationFrame(frameId);frameId=requestAnimationFrame(frame);
  }catch(error){$('error').textContent='Não foi possível iniciar o cenário: '+error.message+' O navegador precisa oferecer WebGL 2.';$('loading').hidden=true;}
  finally{$('begin').disabled=false;$('begin').textContent='Iniciar exploração 3D';}
}
function stop(){
  sound?.stop();
  active=false;keys.clear();touch.clear();drag=null;cancelAnimationFrame(frameId);clearTimeout(sensorTimer);vr=false;document.body.classList.remove('vr');
  $('play').hidden=true;$('intro').hidden=false;$('report').hidden=true;$('pausePanel').hidden=true;
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});try{screen.orientation.unlock();}catch{}
}
function calibrate(){calibration=raw;sensorOffset={yaw,pitch};}
function center(){yaw=sim.ascended?Math.PI:0;pitch=-.25;calibrate();dirty=true;hold=null;}
async function toggleVR(){
  if(vr){vr=false;document.body.classList.remove('vr');resize();return;}
  try{
    if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted'){say('Sem permissão dos sensores. Use a tela comum ou um controle Bluetooth.');return;}
    vr=true;sensorReceived=false;calibrate();document.body.classList.add('vr');
    try{await document.documentElement.requestFullscreen();}catch{}
    try{await screen.orientation.lock('landscape');}catch{}
    resize();clearTimeout(sensorTimer);sensorTimer=setTimeout(()=>{if(vr&&!sensorReceived){vr=false;document.body.classList.remove('vr');resize();say('O navegador não enviou dados dos sensores. Verifique as permissões e use HTTPS no Xiaomi.');}},4000);
  }catch{say('O navegador não permitiu o acesso aos sensores de movimento.');}
}
window.addEventListener('deviceorientation',e=>{
  if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
  const a=e.alpha*rad,b=e.beta*rad,g=e.gamma*rad,x=-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g),y=-Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g);
  raw={yaw:Math.atan2(x,y),pitch:Math.asin(clamp(-Math.cos(b)*Math.cos(g),-1,1))};
  if(!active||!vr||drag)return;if(!calibration)calibrate();sensorReceived=true;
  if(Math.hypot(x,y)>.12)yaw=wrap(sensorOffset.yaw-wrap(raw.yaw-calibration.yaw));
  pitch=clamp(sensorOffset.pitch+raw.pitch-calibration.pitch,-85*rad,85*rad);dirty=true;
});
function contextAction(){if(sim.actions.descend)perform('descend');else if(sim.actions.ascend)perform('ascend');else if(sim.actions.leave)perform('leave');}
function toggleLamp(){lampOn=!lampOn;sound?.event('lamp');dirty=true;}
function perform(action){
  if(action==='report'){vr=false;document.body.classList.remove('vr');$('report').hidden=false;resize();return;}
  if(sim.paused||sim.finished)return;
  if(action==='advance'){sim.step(yaw);}
  if(action==='descend'&&sim.descend()){if(!vr){yaw=Math.PI;pitch=-.3;}say('Descida controlada pela escada. Você pode pausar a qualquer momento.');}
  if(action==='ascend'&&sim.ascend()){if(!vr){yaw=Math.PI;pitch=.35;}say('Retornando ao acesso externo pela escada.');}
  if(action==='talk'&&sim.communicate()){sound?.event('radio');say(sim.incident?'Vigia informado sobre a redução da iluminação. Retorne à escada e saia.':'Comunicação simulada estabelecida com o vigia.',sim.incident);}
  if(action==='leave'&&sim.leave())report();
  cooldown=performance.now()+950;hold=null;dirty=true;
}
function pause(){if(!active||sim.finished)return;sim.paused=!sim.paused;sound?.pause(sim.paused);keys.clear();touch.clear();sim.autoStep=null;hold=null;$('pausePanel').hidden=!sim.paused;setText('pause',sim.paused?'Continuar':'Pausar');}
function report(){
  sound?.event('complete');
  const s=sim.summary,items=[['Descida pela escada',s.descended],['Câmara alcançada e redução de luz identificada',s.explored],['Condição comunicada ao vigia',s.communicated],['Retorno e subida pela escada',s.ascended],['Saída para a área externa',s.exited]];
  $('reportBody').innerHTML='<ul>'+items.map(([name,ok])=>`<li>${ok?'✓':'○'} ${name}${ok?'':' — revisar na próxima prática'}</li>`).join('')+`</ul><p>${s.distance.toFixed(1)} m percorridos · profundidade máxima ${s.maxDepth.toFixed(1)} m · ${s.elapsed} s de prática.</p><p>Valores e condições inteiramente simulados. Revise a tomada de decisão e os procedimentos reais com o responsável pelo treinamento.</p>`;
  $('report').hidden=vr;
}
function resize(){if(!renderer)return;renderer.setSize(innerWidth,innerHeight,false);overlay.width=Math.round(innerWidth*Math.min(devicePixelRatio||1,1.35));overlay.height=Math.round(innerHeight*Math.min(devicePixelRatio||1,1.35));dirty=true;hold=null;}
function updateHud(){
  setText('objective',sim.objective);setText('depth',sim.depth.toFixed(1).replace('.',',')+' m');setText('light',Math.round(sim.light.ambient*100)+'%');$('lightBar').style.width=sim.light.ambient*100+'%';
  const a=sim.actions,label=a.descend?'Descer pela escada · E':a.ascend?'Subir pela escada · E':a.leave?'Sair para área externa · E':sim.motion?'Movimentação pela escada…':sim.ascended?'Siga para a saída demarcada':sim.phase==='surface'?'Aproxime-se da escada':'Retorne à escada para subir';
  setText('action',label);$('action').disabled=!(a.descend||a.ascend||a.leave);setText('lamp',lampOn?'Lanterna: ligada · L':'Lanterna: desligada · L');setText('vr',vr?'Tela comum':'Tela dividida');
}
function markers(){
  const p=sim.position,result=[],forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  if(sim.finished&&vr){const target=new THREE.Vector3(p.x,p.y,p.z).add(new THREE.Vector3(0,0,-2).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ')));return[{id:'report',text:'Prática concluída · Ver relatório',position:target,action:'report',color:'#c9efa0'}];}
  if(!sim.motion&&!sim.finished&&!sim.paused){
    const next={x:p.x+forward.x*.9,z:p.z+forward.z*.9};
    if(sim.allowed(next.x,next.z)&&(!sim.incident||next.z>=p.z)){
      const target=new THREE.Vector3(p.x,p.y-1.45,p.z).addScaledVector(forward,2.05);
      result.push({id:'advance',text:'Avançar 0,9 m',position:target,action:'advance',color:'#c9efa0'});
    }
    if(sim.actions.descend)result.push({id:'descend',text:'Descer 8 m',position:new THREE.Vector3(0,7.4,1.35),action:'descend',color:'#f1cf7a'});
    if(sim.actions.ascend)result.push({id:'ascend',text:'Subir pela escada',position:new THREE.Vector3(0,-.05,1.3),action:'ascend',color:'#f1cf7a'});
    if(sim.actions.leave)result.push({id:'leave',text:'Sair para área externa',position:new THREE.Vector3(0,7.6,5.6),action:'leave',color:'#c9efa0'});
    if(sim.incident&&!sim.communicated){const target=new THREE.Vector3(p.x,p.y+.5,p.z).addScaledVector(forward,2.4);result.push({id:'talk',text:'Comunicar ao vigia',position:target,action:'talk',color:'#ffd18a'});}
  }
  return result;
}
function drawEye(x,w,h,eyeIndex,marks){
  ctx.save();ctx.beginPath();ctx.rect(x,0,w,h);ctx.clip();
  if(vr){
    ctx.fillStyle='#10212ce8';ctx.fillRect(x+8,8,w-16,60);ctx.fillStyle='#d9f88a';ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.fillText('ESPAÇO CONFINADO · SIMULAÇÃO',x+w/2,27);
    ctx.fillStyle='#fff';ctx.font='12px system-ui';ctx.fillText(`Prof. ${sim.depth.toFixed(1)} m · Luz ambiente ${Math.round(sim.light.ambient*100)}%`,x+w/2,48);
    if(sim.incident){ctx.fillStyle='#452c1de8';ctx.fillRect(x+8,72,w-16,28);ctx.fillStyle='#ffda9c';ctx.font='11px system-ui';ctx.fillText(sim.communicated?'Retorne à escada e saia':'Comunique ao vigia e retorne',x+w/2,90);}
  }
  for(const marker of marks){
    const position=marker.position.clone().project(camera);if(position.z<0||position.z>1)continue;
    const px=x+(position.x+1)*w/2,py=(1-position.y)*h/2,mw=Math.min(w-28,marker.text.length*6.7+24),mh=38;
    if(px<x+mw/2+4||px>x+w-mw/2-4||py<110||py>h-48)continue;
    ctx.fillStyle=hold===marker.id?'#3c6655ef':'#102b36e8';ctx.strokeStyle=marker.color;ctx.lineWidth=1.5;ctx.fillRect(px-mw/2,py-mh/2,mw,mh);ctx.strokeRect(px-mw/2,py-mh/2,mw,mh);ctx.fillStyle=marker.color;ctx.font='600 12px system-ui';ctx.textAlign='center';ctx.fillText(marker.text,px,py+4);
    hits.push({id:marker.id,x:px-mw/2,y:py-mh/2,w:mw,h:mh,eye:eyeIndex,action:marker.action});
  }
  if(vr){const cx=x+w/2,cy=h/2;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.stroke();if(hold){ctx.strokeStyle='#d9f88a';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,12,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp((performance.now()-holdStart)/2000,0,1));ctx.stroke();}}
  ctx.restore();
}
function pollGamepad(dt){
  const pad=navigator.getGamepads?.()[0];if(!pad)return{forward:0,strafe:0};
  const dead=n=>Math.abs(n||0)>.18?n:0;
  yaw=wrap(yaw-dead(pad.axes[2])*dt*1.5);pitch=clamp(pitch-dead(pad.axes[3])*dt*1.2,-85*rad,85*rad);
  [0,1,3,9].forEach(i=>{if(pad.buttons[i]?.pressed&&!gamepadButtons[i]){if(i===0)contextAction();if(i===1)perform('talk');if(i===3)toggleLamp();if(i===9)pause();}gamepadButtons[i]=!!pad.buttons[i]?.pressed;});
  return{forward:-dead(pad.axes[1]),strafe:dead(pad.axes[0])};
}
function frame(now){
  if(!active)return;const dt=Math.min((now-last)/1000,.05);last=now;
  const pad=pollGamepad(dt),forward=(keys.has('w')||keys.has('arrowup')||touch.has('forward')?1:0)-(keys.has('s')||keys.has('arrowdown')||touch.has('back')?1:0)+pad.forward;
  const strafe=(keys.has('d')||touch.has('right')?1:0)-(keys.has('a')||touch.has('left')?1:0)+pad.strafe;
  if(!sim.paused){if(keys.has('arrowleft'))yaw+=dt*1.2;if(keys.has('arrowright'))yaw-=dt*1.2;}
  const before={...sim.position};sim.update(dt,{forward,strafe,yaw});
  if(!sim.paused){sound?.movement(Math.hypot(sim.position.x-before.x,sim.position.y-before.y,sim.position.z-before.z),!!sim.motion||['descending','ascending'].includes(previousPhase));sound?.enclosure(sim.depth);}
  if(previousPhase!==sim.phase){
    if(sim.phase==='inside'){if(!vr){yaw=0;pitch=-.08;}say('Percorra o corredor. A luz ambiente diminui à medida que você se afasta da entrada.');}
    if(sim.phase==='surface'&&sim.ascended){if(!vr){yaw=Math.PI;pitch=-.15;}say('Você alcançou o acesso externo. Afaste-se da abertura e selecione Sair.');}
    previousPhase=sim.phase;
  }
  if(sim.incident&&!announcedIncident){announcedIncident=true;sound?.event('alarm');say('Redução da iluminação de trabalho: interrompa o avanço, comunique ao vigia e retorne à saída.',true);}
  if(now-uiAt>100){updateHud();uiAt=now;}
  camera.position.set(sim.position.x,sim.position.y,sim.position.z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
  const pose=[sim.position.x,sim.position.y,sim.position.z,yaw,pitch,lampOn,vr].join(',');if(pose!==lastPose){dirty=true;lastPose=pose;}
  const light=sim.light;hemi.intensity=.035+1.35*light.ambient;daylight.intensity=2.1;
  torch.intensity=lampOn?70*light.task:0;torch.position.copy(camera.position);const direction=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);torchTarget.position.copy(camera.position).addScaledVector(direction,5);
  scene.background.set(0x9eafb6).lerp(new THREE.Color(0x08121b),1-light.ambient);scene.fog.color.copy(scene.background);
  const w=innerWidth,h=innerHeight,dpr=overlay.width/w;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);hits=[];
  const marks=markers(),basePosition=camera.position.clone(),right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
  renderer.setScissorTest(vr);
  for(let i=0;i<(vr?2:1);i++){
    const ew=vr?w/2:w,x=i*ew;camera.aspect=ew/h;camera.updateProjectionMatrix();camera.position.copy(basePosition).addScaledVector(right,vr?(i===0?-.031:.031):0);camera.updateMatrixWorld();
    if(dirty){renderer.setViewport(x,0,ew,h);if(vr)renderer.setScissor(x,0,ew,h);renderer.render(scene,camera);}
    drawEye(x,ew,h,i,marks);
  }
  camera.position.copy(basePosition);dirty=false;
  if(vr&&h>w){ctx.fillStyle='#10212cf5';ctx.fillRect(0,h/2-45,w,90);ctx.fillStyle='#fff';ctx.font='18px system-ui';ctx.textAlign='center';ctx.fillText('Gire o celular para a horizontal',w/2,h/2);}
  const cx=vr?w/4:w/2,cy=h/2,target=vr&&w>h&&!sim.paused&&now>cooldown?hits.find(hit=>hit.eye===0&&cx>=hit.x&&cx<=hit.x+hit.w&&cy>=hit.y&&cy<=hit.y+hit.h):null;
  if(target){if(hold!==target.id){hold=target.id;holdStart=now;}else if(now-holdStart>=2000)perform(target.action);}else hold=null;
  frameId=requestAnimationFrame(frame);
}

window.addEventListener('resize',resize);
window.addEventListener('blur',()=>{keys.clear();touch.clear();if(active&&!sim.paused&&!sim.finished)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active&&!sim.paused&&!sim.finished)pause();});
window.addEventListener('keydown',e=>{
  if(!active)return;const key=e.key.toLowerCase();
  if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(key)){e.preventDefault();keys.add(key);}
  if(e.repeat)return;if(key==='e')contextAction();if(key==='c')perform('talk');if(key==='l')toggleLamp();if(key==='p')pause();if(key==='escape')stop();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
document.querySelectorAll('[data-move]').forEach(button=>{
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);touch.add(button.dataset.move);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>touch.delete(button.dataset.move));
});
$('begin').onclick=begin;$('action').onclick=contextAction;$('talk').onclick=()=>perform('talk');$('lamp').onclick=toggleLamp;
$('vr').onclick=toggleVR;$('center').onclick=center;$('pause').onclick=pause;$('resume').onclick=pause;$('quit').onclick=stop;$('pauseQuit').onclick=stop;$('finish').onclick=stop;$('again').onclick=begin;
