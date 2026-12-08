(() => {
  'use strict';
  const canvas=document.querySelector('#view'), ctx=canvas.getContext('2d');
  const $=s=>document.querySelector(s);
  let lessons=[
    {name:'Passagem obstruída',x:-32,kind:'boxes',question:'Há caixas bloqueando a passagem. Qual conduta é adequada?',options:['Manter a passagem livre conforme o procedimento local.','Passar por cima das caixas.'],correct:0,feedback:'Rotas de circulação precisam permanecer desobstruídas. Comunique e siga o procedimento local para remover o obstáculo.'},
    {name:'Derramamento no piso',x:0,kind:'spill',question:'Você vê um líquido desconhecido no piso. O que fazer?',options:['Limpar imediatamente com as mãos.','Afastar-se, sinalizar e comunicar ao responsável.'],correct:1,feedback:'Evite contato com substâncias desconhecidas. A resposta deve seguir o procedimento local e ser feita por pessoas capacitadas.'},
    {name:'Cabo danificado',x:32,kind:'wire',question:'Um cabo apresenta dano aparente. O que fazer?',options:['Evitar contato e comunicar para avaliação autorizada.','Cobrir o dano com fita e continuar usando.'],correct:0,feedback:'Não toque nem improvise reparos. Siga o procedimento da empresa para impedir o uso e acionar pessoal autorizado.'}
  ];
  const make=(name,u,v,question,options,correct,feedback)=>({name,u,v,question,options,correct,feedback});
  lessons.forEach((l,i)=>{l.u=[.19,.49,.76][i];l.v=[.55,.73,.81][i];});
  const scenes=[{name:'Galpão logístico',file:'galpao',lessons},
    {name:'Canteiro de obras',file:'obra',lessons:[
      make('Abertura desprotegida',.17,.69,'Há uma abertura desprotegida no piso. Qual a sua decisão?',['Afastar-se e comunicar para proteção da área.','Saltar sobre a abertura.'],0,'A abertura representa risco de queda. Mantenha distância e comunique para que a área receba proteção adequada.'),
      make('Entulho na passagem',.49,.64,'O entulho está obstruindo a circulação. O que fazer?',['Correr para atravessar rapidamente.','Comunicar e solicitar a liberação segura da passagem.'],1,'Entulho na circulação aumenta o risco de tropeço e queda. A organização da área deve seguir o procedimento do local.'),
      make('Escada instável',.85,.48,'A escada está apoiada sobre entulho. Como agir?',['Não utilizar e comunicar a condição insegura.','Subir enquanto alguém segura a base.'],0,'Não utilize uma escada com apoio instável. Solicite avaliação e preparação adequada do acesso antes da atividade.')
    ]},
    {name:'Oficina de manutenção',file:'oficina',lessons:[
      make('Máquina sem proteção',.17,.49,'O esmeril aparenta estar sem proteção. Como proceder?',['Usar apenas por alguns segundos.','Não operar e comunicar para avaliação autorizada.'],1,'Não opere equipamento com proteção ausente ou danificada. A avaliação e a liberação devem ser feitas por pessoal autorizado.'),
      make('Óleo no piso',.54,.75,'Há uma poça de óleo na área de trabalho. Qual a conduta?',['Evitar a área, sinalizar e comunicar.','Continuar trabalhando normalmente.'],0,'A poça representa risco de escorregamento. Siga o procedimento local para sinalização e limpeza por pessoal preparado.'),
      make('Extintor obstruído',.88,.37,'As caixas bloqueiam o acesso ao extintor. O que fazer?',['Deixar as caixas até uma emergência.','Comunicar e providenciar acesso livre com segurança.'],1,'O acesso aos equipamentos de emergência precisa permanecer livre. Comunique e siga o procedimento para desobstrução segura.')
    ]}];
  let scene=scenes[0];
  scenes.forEach(s=>{s.image=new Image();s.image.src=`assets/${s.file}.png`;});
  const picker=document.createElement('div');picker.className='scenes';
  picker.innerHTML='<h2>Escolha o ambiente</h2><p>Três cenas sintéticas com aparência fotográfica. Arraste para explorar; não são panoramas de 360°.</p><div class="scene-grid">'+scenes.map((s,i)=>`<button class="scene-card ${i===0?'selected':''}" data-scene="${i}" aria-pressed="${i===0}"><img src="assets/${s.file}.png" alt="${s.name}"><span>${s.name}</span><small>3 situações de risco</small></button>`).join('')+'</div>';
  $('#home').insertBefore(picker,$('#start'));
  picker.addEventListener('click',e=>{const card=e.target.closest('[data-scene]');if(!card)return;scene=scenes[Number(card.dataset.scene)];lessons=scene.lessons;picker.querySelectorAll('[data-scene]').forEach(c=>{const selected=c===card;c.classList.toggle('selected',selected);c.setAttribute('aria-pressed',String(selected));});});
  const requested=Number(new URLSearchParams(location.search).get('scene'));
  if(Number.isInteger(requested)&&requested>=0&&requested<scenes.length)picker.querySelector(`[data-scene="${requested}"]`).click();
  const back=document.createElement('a');back.href='index.html';back.textContent='← Voltar à Inspeção 360°';back.style.cssText='display:block;color:#65ddbd;margin-bottom:24px';$('#home').prepend(back);
  $('#home > p').textContent='Explore ambientes de trabalho realistas: localize situações de risco e escolha como agir em cada uma.';
  let running=false,stereo=false,yaw=0,pitch=0,base=null,raw=null,sensor=false,phase='hunt',current=0,done=new Set(),score=0,feedback='',targets=[],hover=null,hoverAt=0,raf=0,drag=null;
  try{const r=JSON.parse(localStorage.getItem('seguranca-vr-result'));if(r)$('#saved').textContent=`Última prática: ${r.score}/3 respostas corretas na primeira tentativa.`;}catch{}
  const wrap=a=>((a+540)%360)-180;
  function orientation(e){if(e.alpha===null||e.beta===null)return;raw=e.alpha;if(base===null)base=raw;yaw=wrap(raw-base);pitch=Math.max(-20,Math.min(20,(e.beta-90)*.4));sensor=true;}
  window.addEventListener('deviceorientation',orientation);
  async function start(vr){
    if(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'){try{await DeviceOrientationEvent.requestPermission();}catch{}}
    stereo=vr;phase='hunt';done=new Set();score=0;base=raw;yaw=0;pitch=0;hover=null;running=true;
    $('#home').style.display='none';$('#stage').style.display='block';
    try{await document.documentElement.requestFullscreen();}catch{}
    try{await screen.orientation.lock('landscape');}catch{}
    $('#notice').textContent='Olhe para os marcadores • arraste a cena se necessário';
    cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
  }
  function text(t,x,y,width,size=16,color='#eef8fa') {ctx.fillStyle=color;ctx.font=`${size}px system-ui`;ctx.textAlign='center';let line='',dy=0;for(const word of t.split(' ')){let next=line+word+' ';if(ctx.measureText(next).width>width&&line){ctx.fillText(line,x,y+dy);line=word+' ';dy+=size*1.45;}else line=next;}ctx.fillText(line,x,y+dy);return y+dy;}
  function button(label,x,y,w,h,action,id){ctx.fillStyle=hover===id?'#387866':'#203f4a';ctx.fillRect(x-w/2,y,w,h);ctx.strokeStyle='#65ddbd';ctx.strokeRect(x-w/2,y,w,h);text(label,x,y+23,w-18,Math.max(12,Math.min(16,w/18)));targets.push({x:x-w/2,y,w,h,action,id});}
  function eye(x,w,h){ctx.save();ctx.beginPath();ctx.rect(x,0,w,h);ctx.clip();ctx.fillStyle='#25414c';ctx.fillRect(x,0,w,h);const horizon=h*.55+pitch*3;
    ctx.fillStyle='#52616a';ctx.fillRect(x,horizon,w,h);ctx.strokeStyle='#71818a';for(let i=-4;i<=4;i++){ctx.beginPath();ctx.moveTo(x+w/2+i*30-yaw*2,horizon);ctx.lineTo(x+w/2+i*w*.4-yaw*4,h);ctx.stroke();}for(let i=1;i<6;i++){let yy=horizon+(h-horizon)*(i/6)**2;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke();}
    const scale=Math.max(w/1672,h/941)*1.45,iw=1672*scale,ih=941*scale;
    const bx=x+(w-iw)/2-Math.max(-60,Math.min(60,yaw))/60*(iw-w)/2,by=(h-ih)/2+pitch*4;
    if(scene.image.complete&&scene.image.naturalWidth)ctx.drawImage(scene.image,bx,by,iw,ih);
    ctx.fillStyle='#10252dd9';ctx.fillRect(x,0,w,100);
    text(`${scene.name.toUpperCase()} • CENA SINTÉTICA`,x+w/2,55,w-30,14,'#a9c8d0');
    if(phase==='hunt'){
      text(`Identifique os riscos • ${done.size}/3`,x+w/2,85,w-30,19);
      lessons.forEach((l,i)=>{let px=bx+l.u*iw,py=by+l.v*ih;if(px<x-100||px>x+w+100)return;
        ctx.strokeStyle=done.has(i)?'#65ddbd':'#ffcf69';ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,py,22,0,Math.PI*2);ctx.stroke();ctx.lineWidth=1;
        button(done.has(i)?'✓ Identificado':`Inspecionar ${i+1}`,px,py-80,Math.min(155,w*.4),50,()=>{if(!done.has(i)){current=i;phase='question';}},`risk-${i}-${x}`);
      });
    }else{
      ctx.fillStyle='#10252df5';ctx.fillRect(x+12,100,w-24,h-165);const max=w-60;
      if(phase==='question'){let yy=text(lessons[current].question,x+w/2,125,max,16);lessons[current].options.forEach((opt,i)=>button(opt,x+w/2,yy+18+i*72,max,64,()=>{const good=i===lessons[current].correct;if(good)score++;done.add(current);feedback=(good?'Resposta correta. ':'Vamos revisar. ')+lessons[current].feedback;phase='feedback';},`answer-${i}-${x}`));}
      if(phase==='feedback'){text(feedback,x+w/2,125,max,15);button('Continuar',x+w/2,h-120,max,50,()=>{phase=done.size===3?'result':'hunt';if(phase==='result')try{localStorage.setItem('seguranca-vr-result',JSON.stringify({score}));}catch{}},`next-${x}`);}
      if(phase==='result'){text(`Prática concluída! ${score}/3 respostas corretas.`,x+w/2,125,max,20);text('Revise os procedimentos e os EPIs exigidos para cada tarefa com o responsável pelo treinamento.',x+w/2,195,max,15);button('Repetir prática',x+w/2,h-120,max,50,()=>{done=new Set();score=0;phase='hunt';},`restart-${x}`);}
    }
    const cx=x+w/2,cy=h/2;ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,6,0,Math.PI*2);ctx.stroke();if(hover){ctx.strokeStyle='#65ddbd';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,12,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,(performance.now()-hoverAt)/2000));ctx.stroke();ctx.lineWidth=1;}ctx.restore();
  }
  function activate(t){hover=null;hoverAt=performance.now();t.action();}
  function frame(now){if(!running)return;const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);targets=[];if(stereo){eye(0,w/2,h);eye(w/2,w/2,h);ctx.fillStyle='#000';ctx.fillRect(w/2-2,0,4,h);}else eye(0,w,h);
    const cx=stereo?w/4:w/2,cy=h/2;const t=targets.find(t=>cx>=t.x&&cx<=t.x+t.w&&cy>=t.y&&cy<=t.y+t.h);if(t){if(hover!==t.id){hover=t.id;hoverAt=now;}else if(now-hoverAt>=2000)activate(t);}else hover=null;
    $('#mode').textContent=stereo?'Tela única':'Tela dividida';raf=requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>8)drag.moved=true;yaw=drag.yaw-dx*.15;pitch=Math.max(-20,Math.min(20,drag.pitch+dy*.1));});
  canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved){const t=targets.find(t=>e.clientX>=t.x&&e.clientX<=t.x+t.w&&e.clientY>=t.y&&e.clientY<=t.y+t.h);if(t)activate(t);}drag=null;});canvas.addEventListener('pointercancel',()=>drag=null);
  $('#start').onclick=()=>start(false);$('#vrStart').onclick=()=>start(true);$('#mode').onclick=()=>{stereo=!stereo;hover=null;};$('#center').onclick=()=>{base=raw;yaw=0;pitch=0;$('#notice').textContent=sensor?'Visão centralizada':'Sensor indisponível: arraste para olhar e toque para selecionar.';};
  $('#exit').onclick=()=>{running=false;cancelAnimationFrame(raf);$('#stage').style.display='none';$('#home').style.display='block';if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});};
})();
