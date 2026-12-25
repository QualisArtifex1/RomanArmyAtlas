import * as T from 'three';

// Work in the handle frame, where the bar runs along X (shield) or Y (pilum).
// Keep the original UVs, joint weights, nails and knuckle detail.
export function closeGrip(part,socket,left){
  socket.updateWorldMatrix(true,false);
  const forward=socket.matrixWorld,back=forward.clone().invert();
  const g=part.geometry,p=g.attributes.position,v=new T.Vector3();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(back);
    let a=left?v.x:v.y,b=left?v.y:v.x,c=v.z;
    const wrist=T.MathUtils.smoothstep(c,-.115,-.049);
    if(!wrist)continue;
    const r=Math.hypot(b,c),theta=Math.atan2(b,c);
    const tip=T.MathUtils.smoothstep(c,.001,.016)*T.MathUtils.smoothstep(b,-.005,.015);
    const angle=theta+(left?1.35:.85)*tip;
    const radius=Math.max(.014,r*(left?1.16:1.12));
    const across=a*(1+wrist*(left?.19:.09));
    const thumb=T.MathUtils.smoothstep(b,.005,.022)*T.MathUtils.smoothstep(c,-.034,-.009);
    const up=T.MathUtils.lerp(b,radius*Math.sin(angle)-thumb*.009,wrist);
    const out=T.MathUtils.lerp(c,radius*Math.cos(angle),wrist);
    v.set(left?across:up,left?up:across,out).applyMatrix4(forward);
    p.setXYZ(i,v.x,v.y,v.z);
  }
  g.computeVertexNormals();g.computeBoundingSphere();
}

// Pose the two legs independently in bind space. Match each sole to the
// plinth after bending the knee, including the attached sandal and straps.
export function plantFeet(root,bones){
  root.updateMatrixWorld(true);
  const yAxis=new T.Vector3(0,1,0);
  function setWorld(b,q){
    b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert()).multiply(q);
    b.updateMatrixWorld(true);
  }
  for(const [side,dx,dz,kx,kz,yaw] of [['l',.071,.121,.048,.103,.09],['r',-.048,-.078,-.037,.003,-.33]]){
    const hip=bones['thigh_'+side],knee=bones['calf_'+side],foot=bones['foot_'+side];
    const rotation=b=>b.getWorldQuaternion(new T.Quaternion());
    const start=foot.getWorldPosition(new T.Vector3()),footQ=rotation(foot);
    const shinQ=rotation(knee),thighQ=rotation(hip);
    const aim=(bone,q,x,z,length)=>{
      const dir=new T.Vector3(x,-Math.sqrt(length*length-x*x-z*z),z).normalize();
      setWorld(bone,new T.Quaternion().setFromUnitVectors(yAxis.clone().applyQuaternion(q),dir).multiply(q));
    };
    aim(hip,thighQ,kx,kz,knee.position.length());
    aim(knee,shinQ,dx-kx,dz-kz,foot.position.length());
    setWorld(foot,new T.Quaternion().setFromAxisAngle(yAxis,yaw).multiply(footQ));
    const end=foot.getWorldPosition(new T.Vector3());
    hip.position.add(hip.parent.worldToLocal(end.clone().setY(start.y)).sub(hip.parent.worldToLocal(end.clone())));
    const shadow=root.children.find(o=>o.isMesh&&o.position.x*start.x>0);
    if(shadow){shadow.position.x+=end.x-start.x+.04*Math.sin(yaw);shadow.position.z+=end.z-start.z;shadow.rotation.order='YXZ';shadow.rotation.y=yaw;}
  }
  root.updateMatrixWorld(true);
}

// Blend the forearm into the rotated hand in the loaded pose. Return the
// correction to bind space once, so normal skeletal animation still applies.
export function blendWrist(part,socket){
  const g=part.geometry,p=g.attributes.position,idx=g.index.array;
  const points=[],weights=[],neighbors=[],inverses=[];
  const j=g.attributes.skinIndex,w=g.attributes.skinWeight;
  const inv=socket.matrixWorld.clone().invert(),tmp=new T.Matrix4();
  const seams=new Map();
  for(let i=0;i<p.count;i++){
    const v=new T.Vector3().fromBufferAttribute(p,i);
    const key=v.toArray().map(n=>Math.round(n*100000)).join(',');
    if(!seams.has(key))seams.set(key,new Set());
    neighbors.push(seams.get(key));
    const m=new T.Matrix4();m.elements.fill(0);
    for(let k=0;k<4;k++){
      const n=j.getComponent(i,k),factor=w.getComponent(i,k);
      if(!factor)continue;
      tmp.multiplyMatrices(part.skeleton.bones[n].matrixWorld,part.skeleton.boneInverses[n]);
      for(let h=0;h<16;h++)m.elements[h]+=tmp.elements[h]*factor;
    }
    m.multiply(part.bindMatrix).premultiply(inv);
    points.push(v.applyMatrix4(m));inverses.push(m.invert());
    weights.push(T.MathUtils.smoothstep(-v.z,.033,.063)*T.MathUtils.smoothstep(v.z,-.16,-.105));
  }
  for(let i=0;i<idx.length;i+=3)for(let k=0;k<3;k++){
    neighbors[idx[i+k]].add(idx[i+(k+1)%3]).add(idx[i+(k+2)%3]);
  }
  const next=points.map(v=>v.clone());
  for(let step=0;step<24;step++){
    for(let i=0;i<p.count;i++)if(weights[i]&&neighbors[i].size){
      const mean=next[i].setScalar(0);
      for(const j of neighbors[i])mean.add(points[j]);
      mean.divideScalar(neighbors[i].size);
      mean.lerp(points[i],1-.51*weights[i]);
    }
    for(let i=0;i<p.count;i++)points[i].copy(next[i]);
  }
  points.forEach((v,i)=>{
    if(!weights[i])return;
    if(part.name==='Shield_arm'){
      const ease=Math.exp(-(((v.z+.078)/.046)**2))*weights[i];
      v.x+=.012*ease;
      v.y+=.009*ease;
    }
    v.applyMatrix4(inverses[i]);p.setXYZ(i,v.x,v.y,v.z);
  });
  g.computeVertexNormals();g.computeBoundingSphere();
}
