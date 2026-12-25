import * as T from 'three';
import {woolSleeve,campCloth,workShirt} from './models.js?v=camp31';
import {soldierSkin} from './figure.js?v=camp31';
import {photoMap} from './materials.js?v=finish13';

export function dressMiles(root,rig,bones,camp=false,tone=0xffffff,dye=null,offDuty=false){
  const mesh=rig.getObjectByName('Miles');
  // Only the exposed skin is drawn. The original continuous mesh and
  // weights remain in the GLB, including the torso beneath the tunic.
  mesh.geometry.setDrawRange(0,mesh.userData.visibleCount);
  const map=photoMap('skin-veteran',true);map.flipY=false;
  mesh.material=new T.MeshStandardMaterial({map,color:0xedc9b5,roughness:.81,envMapIntensity:.43});
  if(camp){
    mesh.material.color.multiply(new T.Color(tone));
    campSkeleton(bones);
    if(offDuty){
      const shirt=new T.Group();root.add(shirt);workShirt(shirt,dye);
      bones.spine01.attach(shirt);
    }
  }
  soldierSkin(mesh.material);
  mesh.receiveShadow=true;
  Object.assign(bones,{spine_01:bones.spine05,spine_02:bones.spine03,spine_03:bones.spine01,neck_01:bones.neck01});
  root.updateMatrixWorld(true);
  for(const side of ['L','R']){
    const shoulder=bones['upperarm01_'+side],elbow=bones['lowerarm01_'+side];
    const a=shoulder.getWorldPosition(new T.Vector3()),b=elbow.getWorldPosition(new T.Vector3());
    const sleeve=new T.Group();root.add(sleeve);
    sleeve.position.lerpVectors(a,b,.767);
    sleeve.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),a.sub(b).normalize());
    sleeve.scale.set(.923,camp?.91:.979,.913);woolSleeve(sleeve,camp);
    if(dye)sleeve.children[0].material=campCloth(dye);
    shoulder.attach(sleeve);
    const foot=bones['foot_'+side],p=foot.getWorldPosition(new T.Vector3());
    const shadow=root.children.find(o=>o.isMesh&&o.position.x*p.x>0);
    if(shadow){
      shadow.position.set(p.x,-.002,p.z+.061);
      shadow.rotation.order='YXZ';shadow.rotation.y=side==='L'?.089:-.265;
    }
  }
}

// Let the fabric extend over the forward knee, tapering to the fixed belt.
export function drapeHem(mesh){
  const g=mesh.geometry,p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const ease=1-T.MathUtils.smoothstep(y,.06,.155);
    const lead=T.MathUtils.smoothstep(x,-.09,.135);
    p.setXYZ(i,x*(1+.067*ease),y-.025*ease,z*(1+.08*ease)+ease*(.01+.024*lead));
  }
  g.computeVertexNormals();g.computeBoundingSphere();
}

// The exhibit has a planted forward foot. Camp movement starts with the
// neutral legs that the walk capture expects. Keep the original bind matrices.
export function campSkeleton(bones){
  bones.pelvis=bones.root;
  for(const side of ['L','R']){
    const id=side.toLowerCase();
    for(const [name,key] of [['thigh','upperleg01'],['calf','lowerleg01'],['foot','foot'],['upperarm','upperarm01'],['lowerarm','lowerarm01']]){
      bones[name+'_'+id]=bones[key+'_'+side];
    }
    for(const name of ['upperleg01','upperleg02','lowerleg01','lowerleg02','foot'])bones[name+'_'+side].quaternion.identity();
  }
}

// Rotate the entire limb about the shoulder and then bend the elbow in
// the upper arm frame. Restore both before each job's inverse kinematics.
export function campHands(bones,role){
  const arms=['R','L'].map(side=>{
    const upper=bones['upperarm01_'+side],fore=bones['lowerarm01_'+side];
    const align=upper.quaternion.clone().multiply(bones['upperarm02_'+side].quaternion);
    return {upper,fore,base:upper.quaternion.clone(),bend:fore.quaternion.clone(),align,undo:align.clone().invert()};
  });
  const q=new T.Quaternion(),e=new T.Euler();
  return (step,weight,reach,sway)=>{
    for(let i=0;i<2;i++){
      const {upper,fore,base,bend,align,undo}=arms[i];
      const left=i===1,beat=(left?-step:step)*weight;
      let pitch=.045*beat+.012*sway,flex=.027*beat,yaw=0;
      if(role==='lookout'||role==='errand'){
        pitch+=(left?.20:-.24)+.35*beat;
        flex+=left?.99:1.56;yaw=left?.18:-.18;
      }else if(role==='meal'||role===true){
        if(left){pitch+=.20;flex+=.88;yaw=.18;}
        else if(role===true){pitch-=.27*reach;flex+=.13+.92*reach;}
        else {yaw=.36;flex-=.09;}
      }
      upper.quaternion.setFromEuler(e.set(pitch,yaw,0,'YXZ')).multiply(base);
      fore.quaternion.copy(undo).multiply(q.setFromEuler(e.set(flex,0,0))).multiply(align).multiply(bend);
    }
  };
}

// Share the two unhelmeted portraits across work parties. Their downloads
// begin on entry to the camp and don't hold up the equipment exhibit.
const portraits=new Map();
export function workPortrait(bone,oldFace,index,tone,load){
  const young=index%2===0;
  const file=young?'young-man-head.glb':'bearded-man-head.glb';
  if(!portraits.has(file))portraits.set(file,load(file).then(model=>{
    if(!model)return null;
    model.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry,p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),t=1-T.MathUtils.smoothstep(y,-.82,-.49);
        const rear=1-T.MathUtils.smoothstep(y,-.56,-.28);
        const z=p.getZ(i)*(1-.33*t)+.12*t;
        p.setXYZ(i,p.getX(i)*(1-.32*t),y-.36*t,z+Math.max(0,-z-.33)*rear*.92);
      }
      g.computeVertexNormals();g.computeBoundingSphere();
    });
    return model;
  }));
  portraits.get(file).then(model=>{
    if(!model)return;
    const head=model.clone(true);
    head.scale.set(young?.163:.158,.166,.164);
    head.position.set(0,young?1.53:1.511,.034);
    head.traverse(o=>{
      if(!o.isMesh)return;
      o.castShadow=o.receiveShadow=true;
      o.material=new T.MeshStandardMaterial({map:o.material.map,color:new T.Color(0xf3d9c6).multiply(new T.Color(tone)),roughness:.78,envMapIntensity:.35});
    });
    // The existing mouth target remains attached to the animated neck.
    oldFace.traverse(o=>{if(o.isMesh)o.visible=false;});
    const mount=new T.Group();
    mount.position.copy(oldFace.position);mount.quaternion.copy(oldFace.quaternion);
    bone.add(mount);head.position.y-=1.35;head.position.z-=.039;mount.add(head);
  });
}

// Separate morphs let the two sides of the tunic follow opposing thighs.
// Bake the displacement fields once, then send only two weights per frame.
export function walkingHem(mesh,bones){
  const g=mesh.geometry,p=g.attributes.position;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[1,-1].map(side=>{
    const delta=new T.BufferAttribute(new Float32Array(p.count*3),3);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i);
      const leg=T.MathUtils.smoothstep(x*side,-.07,.07);
      const loose=1-T.MathUtils.smoothstep(y,.04,.225);
      delta.setZ(i,-leg*loose*(.28-y*.80));
    }
    return delta;
  });
  mesh.updateMorphTargets();
  const weights=mesh.morphTargetInfluences;
  return ()=>{
    weights[0]=2*bones.thigh_l.quaternion.x;
    weights[1]=2*bones.thigh_r.quaternion.x;
  };
}
