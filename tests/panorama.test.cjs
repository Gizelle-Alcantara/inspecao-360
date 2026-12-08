const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const P=require('../public/panorama.js');
const scenes=require('../public/scenes.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('one full revolution returns to the same view, including the panorama seam',()=>{
  for(const yaw of [-Math.PI,-1.4,0,2.8,Math.PI])for(const pitch of [-1.4,0,1.4]){
    const a=P.cameraRay(80,120,420,400,yaw,pitch);
    const b=P.cameraRay(80,120,420,400,yaw+2*Math.PI,pitch);
    a.forEach((v,i)=>close(v,b[i]));
  }
  P.direction(0,.6).forEach((v,i)=>close(v,P.direction(1,.6)[i]));
  close(P.coordinates(P.cameraRay(210,200,420,400,Math.PI-.001,0))[0],1-.001/(2*Math.PI));
  close(P.coordinates(P.cameraRay(210,200,420,400,-Math.PI+.001,0))[0],.001/(2*Math.PI));
});

test('image samples and hotspot projection agree across viewports and camera directions',()=>{
  for(const [w,h] of [[850,400],[425,400],[390,844],[1440,900]]){
    for(const yaw of [-3,-1,0,1,3])for(const pitch of [-1.3,-.4,0,1.3]){
      for(const [x,y] of [[w/2,h/2],[w*.2,h*.3],[w*.8,h*.75]]){
        const [u,v]=P.coordinates(P.cameraRay(x,y,w,h,yaw,pitch));
        const screen=P.project(u,v,w,h,yaw,pitch);assert.ok(screen);
        close(screen.x,x);close(screen.y,y);
      }
    }
  }
  assert.equal(P.project(0,.5,850,400,0,0),null,'markers behind the camera must be hidden');
});

test('all nine risks are in a valid panorama and can be centered for inspection',()=>{
  assert.equal(scenes.length,3);
  for(const scene of scenes){
    assert.equal(scene.risks.length,3);
    const image=fs.readFileSync(path.join(__dirname,'../public/assets',scene.file+'-360.png'));
    assert.equal(image.readUInt32BE(0),0x89504e47);
    assert.equal(image.readUInt32BE(16),image.readUInt32BE(20)*2,'panorama must be 2:1');
    for(const risk of scene.risks){
      assert.ok(risk.u>=0&&risk.u<1&&risk.v>0&&risk.v<1);
      assert.ok(risk.options[risk.correct]);
      const yaw=(risk.u-.5)*2*Math.PI,pitch=(.5-risk.v)*Math.PI;
      const screen=P.project(risk.u,risk.v,425,400,yaw,pitch);
      close(screen.x,212.5);close(screen.y,200);
    }
  }
});

test('both pages reference existing local scripts, assets and destinations',()=>{
  for(const name of ['index.html','treinamento.html']){
    const html=fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
    for(const match of html.matchAll(/(?:src|href)="([^"#?]+)(?:\?[^" ]*)?"/g)){
      if(!match[1].includes(':'))assert.ok(fs.existsSync(path.join(__dirname,'../public',match[1])),match[1]);
    }
  }
});
