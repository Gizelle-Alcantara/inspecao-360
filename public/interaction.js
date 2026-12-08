(function(root){
  'use strict';
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  class Dwell{
    constructor(duration=1500){this.duration=duration;this.reset();}
    reset(){this.id=null;this.since=0;this.latched=false;this.away=null;this.progress=0;}
    update(id,now,blocked=false){
      if(blocked){this.id=null;this.progress=0;this.away=null;return false;}
      if(!id){this.id=null;this.progress=0;if(this.away===null)this.away=now;if(now-this.away>=250)this.latched=false;return false;}
      this.away=null;if(this.latched){this.progress=0;return false;}
      if(this.id!==id){this.id=id;this.since=now;}
      this.progress=clamp((now-this.since)/this.duration,0,1);
      if(this.progress===1){this.latched=true;this.progress=0;return true;}return false;
    }
  }
  // A stable menu reference, independent of the camera: small head movements
  // select a button. Looking elsewhere freely recenters only the menu.
  class Deck{
    constructor(horizontalSign=1){this.horizontalSign=horizontalSign;this.reset(0,0);}
    reset(yaw,pitch){this.yaw=yaw;this.pitch=pitch;this.outside=null;this.last=null;}
    pointer(yaw,pitch,w,h,now){
      const dx=wrap(yaw-this.yaw),dy=pitch-this.pitch;
      const outside=Math.abs(dx)>.48||Math.abs(dy)>.34;
      const moving=this.last&&(Math.abs(wrap(yaw-this.last.yaw))>.012||Math.abs(pitch-this.last.pitch)>.012);
      if(outside){if(this.outside===null||moving)this.outside=now;if(now-this.outside>700)this.reset(yaw,pitch);}else this.outside=null;
      this.last={yaw,pitch};
      return[w/2+wrap(yaw-this.yaw)*w*1.6*this.horizontalSign,h/2-(pitch-this.pitch)*h*1.8];
    }
  }
  function pick(targets,x,y,current,eye=0){
    return targets.find(t=>{const margin=t.id===current?7:0;return t.eye===eye&&x>=t.x-margin&&x<=t.x+t.w+margin&&y>=t.y-margin&&y<=t.y+t.h+margin;})||null;
  }
  function row(w,h){const height=clamp(h*.21,64,96);return{left:w*.25,right:w*.75,cy:h*.52,width:w*.42,height,top:h*.52-height/2};}
  const api={Dwell,Deck,pick,row};if(typeof module==='object'&&module.exports)module.exports=api;else root.SSTInteraction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
