(function(root){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const SURFACE=6,FLOOR=-2,EYE=1.65;
  const WALK_SPEED=2.1,STEP_SPEED=2.1,STEP_DISTANCE=1.8,COLLISION_STEP=.06;
  class Simulation{
    constructor(){this.reset();}
    reset(){
      this.position={x:0,y:SURFACE+EYE,z:4.5};this.phase='surface';this.elapsed=0;this.distance=0;
      this.descended=false;this.ascended=false;this.explored=false;this.incident=false;this.communicated=false;this.finished=false;
      this.maxDepth=0;this.motion=null;this.autoStep=null;this.paused=false;
    }
    get depth(){return clamp(SURFACE+EYE-this.position.y,0,8);}
    get light(){
      const depthFactor=1-.86*this.depth/8;
      const distanceFactor=Math.exp(-Math.max(0,-this.position.z-1)*.14);
      return{ambient:clamp(depthFactor*distanceFactor,.022,1),task:this.incident?.24:clamp(.95-this.depth*.035-Math.max(0,-this.position.z)*.018,.35,.95)};
    }
    get actions(){
      const p=this.position;
      return{descend:this.phase==='surface'&&!this.ascended&&Math.abs(p.x)<.7&&p.z>=1.9&&p.z<2.8,
        ascend:this.phase==='inside'&&Math.abs(p.x)<.65&&p.z>.05,
        leave:this.phase==='surface'&&this.ascended&&p.z>3.8};
    }
    get objective(){
      if(this.finished)return'Simulação concluída';
      if(this.phase==='descending')return'Descendo pela escada de acesso';
      if(this.phase==='ascending')return'Subindo para a área externa';
      if(this.ascended)return'Afaste-se da abertura e saia pela área demarcada';
      if(this.phase==='surface')return'Aproxime-se da escada e selecione Descer';
      if(this.incident)return this.communicated?'Retorne à escada, suba e saia':'Interrompa o avanço, comunique o vigia e retorne';
      return'Percorra o corredor até a câmara de inspeção';
    }
    allowed(x,z){
      if(this.phase==='surface')return Math.abs(x)<=5.2&&Math.abs(z)<=5.2&&Math.hypot(x,z)>=1.9;
      if(this.phase!=='inside')return false;
      const shaft=Math.hypot(x,z)<=1.34;
      const corridor=Math.abs(x)<=.8&&z<=-1&&z>=-12.2;
      const chamber=Math.abs(x)<=2.65&&z<=-11.7&&z>=-17.6;
      return shaft||corridor||chamber;
    }
    descend(){if(!this.actions.descend||this.paused)return false;this.phase='descending';this.motion={elapsed:0,duration:9,from:{...this.position}};this.autoStep=null;return true;}
    ascend(){if(!this.actions.ascend||this.paused)return false;this.phase='ascending';this.motion={elapsed:0,duration:9,from:{...this.position}};this.autoStep=null;return true;}
    leave(){if(!this.actions.leave||this.paused)return false;this.finished=true;this.phase='finished';return true;}
    communicate(){if(this.finished||this.paused)return false;if(this.incident)this.communicated=true;return true;}
    step(yaw){if(this.paused||this.finished||this.motion||this.autoStep)return false;this.autoStep={yaw,remaining:STEP_DISTANCE};return true;}
    move(strafe,forward,yaw,distance){
      const length=Math.hypot(strafe,forward);if(!length)return 0;
      strafe/=Math.max(1,length);forward/=Math.max(1,length);
      const dx=(Math.cos(yaw)*strafe-Math.sin(yaw)*forward)*distance;
      const dz=(-Math.sin(yaw)*strafe-Math.cos(yaw)*forward)*distance;
      const p=this.position,oldX=p.x,oldZ=p.z;
      // Check the whole path in small increments, including at the faster speed.
      const count=Math.max(1,Math.ceil(distance/COLLISION_STEP));
      for(let i=0;i<count;i++){
        if(this.allowed(p.x+dx/count,p.z))p.x+=dx/count;
        if((!this.incident||dz>=0)&&this.allowed(p.x,p.z+dz/count))p.z+=dz/count;
      }
      const moved=Math.hypot(p.x-oldX,p.z-oldZ);this.distance+=moved;return moved;
    }
    update(dt,input={}){
      if(this.paused||this.finished)return;dt=clamp(dt,0,.1);this.elapsed+=dt;
      if(this.motion){
        const m=this.motion;m.elapsed=Math.min(m.duration,m.elapsed+dt);const t=m.elapsed/m.duration;
        if(this.phase==='descending'){
          const enter=smooth(t/.14);this.position.x=m.from.x*(1-enter);this.position.z=m.from.z+(.7-m.from.z)*enter;
          this.position.y=SURFACE+EYE-8*smooth((t-.14)/.86);
        }else{
          const enter=smooth(t/.12),depart=smooth((t-.86)/.14);
          this.position.y=FLOOR+EYE+8*smooth((t-.12)/.74);
          this.position.x=m.from.x*(1-enter);this.position.z=m.from.z+(.7-m.from.z)*enter+1.5*depart;
        }
        if(t>=1){if(this.phase==='descending'){this.phase='inside';this.descended=true;this.position={x:0,y:FLOOR+EYE,z:.7};}else{this.phase='surface';this.ascended=true;this.position={x:0,y:SURFACE+EYE,z:2.2};}this.motion=null;}
      }else{
        const forward=input.forward||0,strafe=input.strafe||0;
        if(forward||strafe){this.autoStep=null;this.move(strafe,forward,input.yaw||0,dt*WALK_SPEED);}
        else if(this.autoStep){const s=this.autoStep,amount=Math.min(s.remaining,dt*STEP_SPEED),moved=this.move(0,1,s.yaw,amount);s.remaining-=amount;if(s.remaining<.001||moved<.0001)this.autoStep=null;}
        if(this.phase==='inside'&&this.position.z<=-14){this.explored=true;this.incident=true;this.autoStep=null;}
      }
      this.maxDepth=Math.max(this.maxDepth,this.depth);
    }
    get summary(){return{descended:this.descended,explored:this.explored,communicated:this.communicated,ascended:this.ascended,exited:this.finished,elapsed:Math.round(this.elapsed),distance:Math.round(this.distance*10)/10,maxDepth:this.maxDepth};}
  }
  const api={Simulation,SURFACE,FLOOR,EYE,WALK_SPEED,STEP_SPEED,STEP_DISTANCE,COLLISION_STEP};if(typeof module==='object'&&module.exports)module.exports=api;else root.ConfinedSpace=api;
})(typeof globalThis!=='undefined'?globalThis:this);
