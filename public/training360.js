(() => {
  'use strict';
  const $=id=>document.getElementById(id), P=window.Panorama360, scenes=window.TrainingScenes;
  const canvas=$('view'),ctx=canvas.getContext('2d'),rad=Math.PI/180;
  const interaction=window.SSTInteraction,deck=new interaction.Deck(),dwell=new interaction.Dwell();
  const requested=Number(new URLSearchParams(location.search).get('scene'));
  let sceneIndex=Number.isInteger(requested)&&scenes[requested]?requested:0;
  let renderer,running=false,starting=false,stereo=false,lost=false,attempt=0;
  let yaw=0,pitch=0,raw=null,calibration=null,useSensor=true,sensor=false,sensorYawOffset=0,sensorPitchOffset=0;
  let phase='hunt',current=0,done=new Set(),score=0,feedback='',anchor=null;
  let targets=[],hover=null,hoverAt=0,blockedUntil=0,drag=null,raf=0,dirty=true,sensorTimer;
  const scene=()=>scenes[sceneIndex],setNotice=message=>{$('notice').textContent=message;};
  const sound=window.EnvironmentAudio?new window.EnvironmentAudio.Soundscape():null;
  sound?.mount($('soundControls'),()=>scene().file,()=>running);
  scenes.forEach((s,i)=>{
    const card=document.createElement('button');card.className='scene-card';card.type='button';
    card.innerHTML=`<img src="assets/${s.file}.png" alt="${s.name}" loading="lazy"><span>${s.name}</span><small>360° × 180° · 3 situações de risco</small>`;
    card.onclick=()=>select(i);$('scenes').append(card);
  });
  function select(i){sceneIndex=i;[...$('scenes').children].forEach((c,index)=>{c.classList.toggle('selected',index===i);c.setAttribute('aria-pressed',String(index===i));});}
  select(sceneIndex);
  try{const saved=JSON.parse(localStorage.getItem('seguranca-vr-result'));if(saved&&Number.isInteger(saved.score)&&saved.score>=0&&saved.score<=3)$('saved').textContent=`Última prática: ${saved.score}/3 respostas corretas.`;}catch{}
  function pose(e){
    if(![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
    const a=e.alpha*rad,b=e.beta*rad,g=e.gamma*rad;
    const x=-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g),y=-Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g);
    const next={yaw:Math.atan2(x,y),pitch:Math.asin(P.clamp(-Math.cos(b)*Math.cos(g),-1,1))};raw=next;
    if(!running||!stereo||!useSensor||drag)return;
    if(!calibration)calibration=next;sensor=true;
    if(Math.hypot(x,y)>.12)yaw=P.wrap(next.yaw-calibration.yaw+sensorYawOffset);
    pitch=P.clamp(next.pitch-calibration.pitch+sensorPitchOffset,-85*rad,85*rad);dirty=true;
  }
  window.addEventListener('deviceorientation',pose);
  function center(){calibration=raw;pitch=0;sensorYawOffset=yaw;sensorPitchOffset=pitch;deck.reset(yaw,pitch);dwell.reset();anchor={yaw,pitch};hover=null;dirty=true;}
  async function start(vr){
    sound?.unlock();
    if(starting)return;const ticket=++attempt;starting=true;$('start').disabled=$('vrStart').disabled=true;$('status').textContent='';
    try{
      if(location.protocol==='file:')throw new Error('Para carregar o panorama com segurança, abra o site publicado ou execute node serve.cjs na pasta do projeto e acesse http://127.0.0.1:4173.');
      if(lost)throw new Error('A aceleração gráfica foi interrompida. Aguarde ou recarregue a página.');
      if(vr&&typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')useSensor=await DeviceOrientationEvent.requestPermission()==='granted';else useSensor=true;
      stereo=vr;phase='hunt';done=new Set();score=0;sensor=false;raw=null;calibration=null;yaw=0;center();
      $('home').hidden=true;$('stage').hidden=false;$('loading').hidden=false;
      try{await document.documentElement.requestFullscreen();}catch{}
      try{await screen.orientation.lock('landscape');}catch{}
      if(!renderer)renderer=new P.Viewer($('panorama'));
      await renderer.load(`assets/${scene().file}-360.png`);if(ticket!==attempt)return;
      $('loading').hidden=true;running=true;anchor={yaw,pitch};dirty=true;sound?.start(scene().file);
      setNotice(vr?'Mire por 1,5 segundo para selecionar • faça a prática sentado':'Arraste para olhar em 360° • clique nos marcadores • use também as setas');
      if(vr&&!window.isSecureContext)setNotice('Sensores exigem HTTPS no celular. Sem sensores, use toque fora dos óculos.');
      cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);clearTimeout(sensorTimer);
      if(vr)sensorTimer=setTimeout(()=>{if(running&&!sensor)setNotice('Sem dados dos sensores. Verifique as permissões ou use toque fora dos óculos.');},3500);
    }catch(error){if(ticket===attempt){stop();$('status').textContent=error.message;}}
    finally{if(ticket===attempt){starting=false;$('start').disabled=$('vrStart').disabled=false;}}
  }
  function stop(){sound?.stop();attempt++;running=false;starting=false;clearTimeout(sensorTimer);cancelAnimationFrame(raf);$('home').hidden=false;$('stage').hidden=true;$('loading').hidden=true;$('start').disabled=$('vrStart').disabled=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});try{screen.orientation.unlock();}catch{}}
  function lines(value,width,size){ctx.font=`${size}px system-ui`;const result=[];let line='';for(const word of value.split(' ')){const next=line?`${line} ${word}`:word;if(line&&ctx.measureText(next).width>width){result.push(line);line=word;}else line=next;}if(line)result.push(line);return result;}
  function text(value,x,y,width,size=16,color='#eef8fa'){ctx.fillStyle=color;ctx.textAlign='center';const rows=lines(value,width,size);rows.forEach((line,i)=>ctx.fillText(line,x,y+i*size*1.35));return y+(rows.length-1)*size*1.35;}
  function button(label,x,y,w,h,action,id,eye,font=14){ctx.fillStyle=hover===id?'#387866':'#173743';ctx.fillRect(x-w/2,y,w,h);ctx.strokeStyle='#65ddbd';ctx.strokeRect(x-w/2,y,w,h);const rows=lines(label,w-20,font),top=y+(h-rows.length*font*1.35)/2+font;text(label,x,top,w-20,font);targets.push({x:x-w/2,y,w,h,action,id,eye});}
  function gazePosition(x,w,h){if(phase==='hunt'||!stereo)return[x+w/2,h/2];const point=deck.pointer(yaw,pitch,w,h,performance.now());return[x+point[0],point[1]];}
  function transition(next){sound?.event(next==='feedback'?(feedback.startsWith('Resposta correta.')?'correct':'review'):next==='result'?'complete':'select');if(next==='question')deck.reset(yaw,pitch);phase=next;anchor={yaw,pitch};hover=null;blockedUntil=performance.now()+550;dirty=true;if(next==='result'){try{localStorage.setItem('seguranca-vr-result',JSON.stringify({score,scene:scene().name}));}catch{}$('saved').textContent=`Última prática: ${score}/3 respostas corretas.`;}}
  function eye(x,w,h,eyeIndex){
    ctx.save();ctx.beginPath();ctx.rect(x,0,w,h);ctx.clip();ctx.fillStyle='#10252dd9';ctx.fillRect(x,0,w,70);
    text(`${scene().name.toUpperCase()} · 360°`,x+w/2,25,w-20,Math.min(14,w/24),'#a9c8d0');text(`Riscos identificados: ${done.size}/3`,x+w/2,51,w-20,16);
    if(phase==='hunt'){
      const visible=scene().risks.map((risk,i)=>({i,point:P.project(risk.u,risk.v,w,h,yaw,pitch)})).filter(({point})=>point&&point.x>0&&point.x<w).sort((a,b)=>a.point.x-b.point.x);
      visible.forEach(({i,point},index)=>{
        const px=visible.length===1?P.clamp(point.x,w*.23,w*.77):visible.length===2?w*(.25+index*.5):w*(index+1)/(visible.length+1),py=h*.52;
        ctx.strokeStyle='#ffda85';ctx.beginPath();ctx.moveTo(x+px,py+23);ctx.lineTo(x+point.x,P.clamp(point.y,78,h-65));ctx.stroke();
        button(done.has(i)?`✓ ${i+1}`:`Inspecionar ${i+1}`,x+px,py-24,Math.min(140,w/(visible.length+1)-10),48,()=>{if(!done.has(i)){current=i;transition('question');}},`risk-${i}`,eyeIndex);
      });
    }else{
      const max=w-46,scale=Math.min(1,h/440,w/420),size=Math.max(11,16*scale),bottom=h-65;
      ctx.fillStyle='#10252df5';ctx.fillRect(x+10,78,w-20,bottom-78);
      if(phase==='question'){
        const risk=scene().risks[current],row=interaction.row(w,h);text(risk.question,x+w/2,99,max,size);
        risk.options.forEach((option,i)=>button(option,x+(i===0?row.left:row.right),row.top,row.width,row.height,()=>{const good=i===risk.correct;if(!done.has(current)){if(good)score++;done.add(current);}feedback=(good?'Resposta correta. ':'Vamos revisar. ')+risk.feedback;transition('feedback');},`answer-${i}`,eyeIndex,Math.max(11,size-1)));
      }
      if(phase==='feedback'){text(feedback,x+w/2,88,max,Math.max(11,size-2));button('Continuar',x+w*.75,h*.52-23,w*.42,46,()=>transition(done.size===3?'result':'hunt'),'next',eyeIndex,size);}
      if(phase==='result'){text(`Prática concluída! ${score}/3 respostas corretas.`,x+w/2,94,max,size+2);text('Revise as condutas com o responsável.',x+w/2,132,max,Math.max(11,size-2));button('Repetir prática',x+w*.75,h*.52-23,w*.42,46,()=>{done=new Set();score=0;transition('hunt');},'restart',eyeIndex,size);}
    }
    const[cx,cy]=gazePosition(x,w,h);if(stereo){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,6,0,Math.PI*2);ctx.stroke();if(hover){ctx.strokeStyle='#65ddbd';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,12,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,(performance.now()-hoverAt)/2000));ctx.stroke();}}ctx.lineWidth=1;ctx.restore();
  }
  function activate(target){dwell.latched=true;hover=null;target.action();dirty=true;}
  function frame(now){
    if(!running)return;const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,1.5),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;dirty=true;}
    if(dirty){renderer.draw(w,h,dpr,stereo,yaw,pitch);dirty=false;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);targets=[];
    if(stereo){eye(0,w/2,h,0);eye(w/2,w/2,h,1);ctx.fillStyle='#000';ctx.fillRect(w/2-1,0,2,h);}else eye(0,w,h,0);
    const[cx,cy]=gazePosition(0,stereo?w/2:w,h),portrait=stereo&&h>w;
    if(portrait){ctx.fillStyle='#10252df5';ctx.fillRect(0,h/2-50,w,100);text('Gire o celular para a horizontal.',w/2,h/2,w-20,18);}
    const target=interaction.pick(targets,cx,cy,dwell.id);
    if(dwell.update(target?.id,now,!stereo||portrait||now<=blockedUntil))activate(target);else{hover=dwell.latched?null:target?.id;hoverAt=now-dwell.progress*2000;}
    $('notice').hidden=phase!=='hunt';$('mode').textContent=stereo?'Tela única':'Tela dividida';$('tracking').textContent=useSensor?'Sensores: ligados':'Sensores: desligados';raf=requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown',e=>{if(!running)return;drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>7)drag.moved=true;if(phase==='hunt'&&drag.moved){useSensor=false;yaw=P.wrap(drag.yaw-dx*.004);pitch=P.clamp(drag.pitch+dy*.004,-85*rad,85*rad);dirty=true;}});
  canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved){const eyeIndex=stereo&&e.clientX>innerWidth/2?1:0;const target=targets.find(t=>t.eye===eyeIndex&&e.clientX>=t.x&&e.clientX<=t.x+t.w&&e.clientY>=t.y&&e.clientY<=t.y+t.h);if(target)activate(target);}drag=null;});
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  window.addEventListener('keydown',e=>{if(!running)return;if(e.key==='Escape'){stop();return;}const movements={ArrowLeft:[-.09,0],ArrowRight:[.09,0],ArrowUp:[0,.075],ArrowDown:[0,-.075]};if(!movements[e.key])return;e.preventDefault();const[dx,dy]=movements[e.key];yaw=P.wrap(yaw+dx);pitch=P.clamp(pitch+dy,-85*rad,85*rad);dirty=true;});
  window.addEventListener('resize',()=>{dirty=true;});
  $('panorama').addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;stop();$('status').textContent='A aceleração gráfica foi interrompida. Aguarde a recuperação ou recarregue a página.';});
  $('panorama').addEventListener('webglcontextrestored',()=>{lost=false;renderer=null;$('status').textContent='Visualizador recuperado. Você pode iniciar novamente.';});
  $('start').onclick=()=>start(false);$('vrStart').onclick=()=>start(true);$('exit').onclick=stop;$('center').onclick=center;
  $('mode').onclick=()=>{stereo=!stereo;calibration=raw;sensorYawOffset=yaw;sensorPitchOffset=pitch;anchor={yaw,pitch};hover=null;dirty=true;};$('tracking').onclick=()=>{useSensor=!useSensor;calibration=raw;sensorYawOffset=yaw;sensorPitchOffset=pitch;};
})();
