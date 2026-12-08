export function buildEnvironment(THREE, texture, makeSign) {
  const world=new THREE.Group();
  const concrete=new THREE.MeshStandardMaterial({color:0x8f9996,map:texture,roughness:.96,side:THREE.DoubleSide});
  const floor=new THREE.MeshStandardMaterial({color:0x707d79,map:texture,roughness:.95,side:THREE.DoubleSide});
  const steel=new THREE.MeshStandardMaterial({color:0x626d70,metalness:.78,roughness:.52});
  const yellow=new THREE.MeshStandardMaterial({color:0xd6ad3e,metalness:.3,roughness:.55});
  const dark=new THREE.MeshStandardMaterial({color:0x273737,roughness:.7,metalness:.5});
  const pipeMaterial=new THREE.MeshStandardMaterial({color:0x52766d,metalness:.45,roughness:.6});
  function mesh(geometry,material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;world.add(m);return m;}
  function box(x,y,z,w,h,d,material=concrete){
    const geometry=new THREE.BoxGeometry(w,h,d),p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;
    for(let i=0;i<p.count;i++){
      if(Math.abs(n.getX(i))>.5)uv.setXY(i,p.getZ(i)/2,p.getY(i)/2);
      else if(Math.abs(n.getY(i))>.5)uv.setXY(i,p.getX(i)/2,p.getZ(i)/2);
      else uv.setXY(i,p.getX(i)/2,p.getY(i)/2);
    }
    return mesh(geometry,material,x,y,z);
  }
  function rod(a,b,r=.035,material=steel){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);const m=mesh(new THREE.CylinderGeometry(r,r,delta.length(),10),material);m.position.copy(start.add(end).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return m;}
  function ring(radius,y,material=steel){const m=mesh(new THREE.TorusGeometry(radius,.035,8,64),material,0,y,0);m.rotation.x=Math.PI/2;return m;}

  // Surface platform with a real opening; the player cannot walk over the void.
  const platform=new THREE.Shape();platform.moveTo(-6,-6);platform.lineTo(6,-6);platform.lineTo(6,6);platform.lineTo(-6,6);platform.closePath();
  const hole=new THREE.Path();hole.absarc(0,0,1.65,0,Math.PI*2,true);platform.holes.push(hole);
  const deck=mesh(new THREE.ShapeGeometry(platform,64),concrete,0,6,0);deck.rotation.x=-Math.PI/2;
  ring(1.67,6.02,yellow);

  // Cylindrical shaft, eight metres deep, with an open portal at its base.
  const positions=[],uvs=[];
  const add=(a,b,c,ua,ub,uc)=>{positions.push(...a,...b,...c);uvs.push(...ua,...ub,...uc);};
  for(let j=0;j<20;j++)for(let i=0;i<80;i++){
    const t0=i/80*Math.PI*2,t1=(i+1)/80*Math.PI*2,mid=(t0+t1)/2;
    const y0=-2+j*.4,y1=y0+.4;
    if(y0<.8&&Math.abs(mid-Math.PI)<.64)continue;
    const a=[Math.sin(t0)*1.65,y0,Math.cos(t0)*1.65],b=[Math.sin(t1)*1.65,y0,Math.cos(t1)*1.65],c=[b[0],y1,b[2]],d=[a[0],y1,a[2]];
    const u0=i/80*5,u1=(i+1)/80*5,v0=j*.2,v1=(j+1)*.2;
    add(a,b,c,[u0,v0],[u1,v0],[u1,v1]);add(a,c,d,[u0,v0],[u1,v1],[u0,v1]);
  }
  const wall=new THREE.BufferGeometry();wall.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));wall.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));wall.computeVertexNormals();mesh(wall,concrete);
  const bottom=mesh(new THREE.CircleGeometry(1.65,64),floor,0,-2,0);bottom.rotation.x=-Math.PI/2;
  for(let y=-1.5;y<6;y+=1.5)ring(1.64,y);
  // Rigid ladder, brackets and visible rungs throughout ascent/descent.
  for(const x of [-.34,.34])rod([x,-2,1.3],[x,6.85,1.3],.045,steel);
  for(let y=-1.8;y<6.8;y+=.3)rod([-.36,y,1.3],[.36,y,1.3],.028,steel);
  for(let y=-1.4;y<6;y+=1.5)for(const x of [-.34,.34])rod([x,y,1.3],[x,y,1.6],.025);
  // Guardrail leaves the marked south access clear.
  for(let i=0;i<19;i++){
    const t=.75+i/18*(Math.PI*2-1.5),x=Math.sin(t)*1.95,z=Math.cos(t)*1.95;
    rod([x,6,z],[x,7.05,z],.035,yellow);
    if(i){const p=.75+(i-1)/18*(Math.PI*2-1.5);for(const y of [6.5,7.05])rod([Math.sin(p)*1.95,y,Math.cos(p)*1.95],[x,y,z],.03,yellow);}
  }
  // Entry retrieval gantry represented for scene context, not an equipment specification.
  for(const foot of [[-1.8,6,1.25],[1.8,6,1.25],[0,6,-1.9]])rod(foot,[0,9.15,0],.055,yellow);
  box(0,8.95,0,.24,.3,.24,dark);rod([.65,8.85,.6],[.65,-.9,.6],.009,steel);
  // Narrow horizontal access corridor and enlarged inspection chamber.
  box(0,-2.08,-6.65,2.2,.16,10.7,floor);
  box(-1.18,-.6,-6.65,.16,2.8,10.7);box(1.18,-.6,-6.65,.16,2.8,10.7);
  box(0,.88,-6.65,2.5,.16,10.7);
  for(let z=-2.1;z>-11.8;z-=1.5){box(-1.08,-.62,z,.06,2.74,.08,dark);box(1.08,-.62,z,.06,2.74,.08,dark);box(0,.74,z,2.2,.08,.08,dark);}
  box(0,-2.08,-14.9,6,.16,6.2,floor);box(-3.08,-.1,-14.9,.16,3.8,6.2);box(3.08,-.1,-14.9,.16,3.8,6.2);
  box(0,-.1,-18.08,6.3,3.8,.16);box(0,1.88,-14.9,6.3,.16,6.3);
  box(-2.1,-.1,-11.8,1.8,3.8,.16);box(2.1,-.1,-11.8,1.8,3.8,.16);
  box(0,1.34,-11.8,2.4,.94,.16);
  // Pipework is placed beyond the walking envelope.
  rod([.99,.26,-1.6],[.99,.26,-11.7],.09,pipeMaterial);
  rod([-.99,.39,-1.6],[-.99,.39,-11.7],.055,steel);
  rod([2.78,-1.4,-12.2],[2.78,-1.4,-17.7],.14,pipeMaterial);
  rod([2.78,-1.4,-16.3],[2.78,.8,-16.3],.14,pipeMaterial);
  const valve=mesh(new THREE.TorusGeometry(.25,.035,8,24),yellow,2.5,-.25,-16.3);valve.rotation.y=Math.PI/2;
  for(let i=0;i<4;i++){const t=i*Math.PI/2;rod([2.5,-.25,-16.3],[2.5,-.25+Math.sin(t)*.24,-16.3+Math.cos(t)*.24],.014,yellow);}
  // Emergency wayfinding remains visible when the work lighting degrades.
  const markerMaterial=new THREE.MeshStandardMaterial({color:0x79b8a3,emissive:0x315b4e,emissiveIntensity:.75,roughness:.8});
  for(let z=-2;z>-17;z-=1.7)box(-.99,-1.75,z,.055,.025,.27,markerMaterial);
  for(let z=2.4;z<5.4;z+=.4)box(0,6.012,z,.7,.018,.055,yellow);
  for(const x of [-5.8,5.8]){box(x,6.6,0,.16,1.2,12,dark);for(let z=-5.5;z<=5.5;z+=1.5)rod([x,6,z],[x,8,z],.04);rod([x,8,-5.5],[x,8,5.5],.04);}
  box(0,6.6,-5.8,12,1.2,.15,dark);
  // Surface silhouettes provide scale without obstructing the player route.
  box(-4.3,7.1,-3.4,1.4,2.2,1.4,pipeMaterial);box(4.2,6.6,-3.6,1.6,1.2,1.5,steel);
  if(makeSign){
    world.add(makeSign('ESPAÇO CONFINADO\nACESSO RESTRITO',1.9,7.48,2.25,1.1,.55));
    world.add(makeSign('SAÍDA ↑',0,-.15,1.6,.55,.24,Math.PI));
  }
  return{world,materials:{concrete,floor,steel,yellow},meshCount:world.children.length};
}
