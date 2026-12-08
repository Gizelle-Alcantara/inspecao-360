const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Dwell,Deck,row,pick}=require('../public/interaction.js');
test('holding gaze fires once; a deliberate neutral interval rearms selection',()=>{
  const d=new Dwell();assert.equal(d.update('forward',0),false);assert.equal(d.update('forward',1500),true);
  for(let t=1600;t<9000;t+=100)assert.equal(d.update('forward',t),false);
  assert.equal(d.update('other',9100),false);d.update(null,9200);d.update(null,9500);
  d.update('forward',9600);assert.equal(d.update('forward',11100),true);
});
test('climbing and movement do not count as deliberate release',()=>{
  const d=new Dwell();d.update('descend',0);assert.equal(d.update('descend',1500),true);
  for(let t=1600;t<12000;t+=100)d.update(null,t,true);
  assert.equal(d.update('back',12100),false);assert.equal(d.update('back',15000),false);
  d.update(null,15100);d.update(null,15400);d.update('back',15500);assert.equal(d.update('back',17000),true);
});
test('all primary commands are reachable without downward head tilt',()=>{
  for(const [w,h] of [[320,320],[425,393],[540,400]]){
    const r=row(w,h),d=new Deck();
    for(const x of [r.left,r.right]){
      const yaw=(x-w/2)/(w*1.6),p=d.pointer(yaw,0,w,h,0);
      assert.ok(Math.abs(yaw)*180/Math.PI<10);assert.equal(p[1],h/2);
      assert.ok(p[1]>=r.top&&p[1]<=r.top+r.height);
      assert.ok(Math.abs(p[0]-x)<1e-8);
    }
  }
});
test('menu recenters after a sustained look elsewhere without snapping the camera',()=>{
  const d=new Deck();d.pointer(1.6,.1,425,400,0);const p=d.pointer(1.6,.1,425,400,800);
  assert.deepEqual(p,[212.5,200]);assert.equal(d.yaw,1.6);assert.equal(d.pitch,.1);
  const threeDeck=new Deck(-1);assert.ok(threeDeck.pointer(.15,0,425,400,0)[0]<212.5);
});
test('small edge jitter preserves the current target but cannot activate its neighbor',()=>{
  const targets=[{id:'a',x:30,y:100,w:100,h:50,eye:0},{id:'b',x:200,y:100,w:100,h:50,eye:0}];
  assert.equal(pick(targets,134,120,'a').id,'a');assert.equal(pick(targets,134,120,null),null);
  assert.equal(pick(targets,160,120,'a'),null);
});
