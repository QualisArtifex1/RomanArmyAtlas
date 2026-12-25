import {dressMiles,drapeHem,campHands,workPortrait,walkingHem} from './miles.js?v=camp31';
import {fitVeteran} from './veteran.js';
import {anatomy,expression,livingEye,tailor,contact,idle} from './figure.js?v=camp31';
import {sculptPortrait,foldedCollar} from './portrait.js?v=capture28';
import * as T from 'three';
import {shortHair} from './hair.js?v=life21';
import {claimModel} from './camp-assets.js';
import {clone} from './vendor/SkeletonUtils.js';
import {photoMap} from './materials.js?v=finish13';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {equipment,armor,patrolArmor,helmet,shield,sword,pilum,tunic,sandal,modeledMail,swordSuspension,neckline} from './models.js?v=camp31';

function loadModel(file){
  return claimModel(file).then(gltf=>gltf.scene)
    .catch(error=>{console.warn('Model unavailable',file,error);return null;});
}
// Share in-flight loads across navigation. Load the fallback body only
// for the eight-man formation or if the main rig cannot be decoded.
let miles,veteran,body,portraitHead,fieldHead,foldedWool,displaySword,hilt,clip,walkClip,standing,workDrape;
function once(fn){
  let pending;
  return ()=>pending??=fn();
}
const motion=name=>fetch(new URL('./assets/'+name+'.json',import.meta.url))
  .then(res=>res.ok?res.json():null).catch(()=>null);
const formationBody=once(async()=>{body=await loadModel('fitted-legionary.glb?v=anatomy16');});
const fieldFace=once(async()=>{fieldHead=await loadModel('field-actor.glb?v=street12');});
const portrait=once(async()=>{portraitHead=await loadModel('scanned-portrait.glb?v=life21');});
const mainRig=once(async()=>{
  [miles,veteran]=await Promise.all([loadModel('miles.glb'),loadModel('legionary-portrait.glb')]);
  if(!miles)await Promise.all([formationBody(),fieldFace()]);
  if(!veteran)await portrait();
});
const standingMotion=once(async()=>{standing=await motion('standing');});
const walk=once(async()=>{walkClip=await motion('walk-motion');});
const swordModel=once(async()=>{
  displaySword=await loadModel('gladius.glb');
  finishMetal(displaySword);
});
function finishMetal(swordPart){
  swordPart?.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const material=mesh.material;
    if(material.metalness>.8){material.metalness=.97;material.roughness=.29;}
  });
}
const clothes=once(async()=>{
  [foldedWool,hilt,clip]=await Promise.all([loadModel('wool.glb'),loadModel('hilt.glb'),motion('idle-motion')]);
  finishMetal(hilt);
  // The skirt extends under the shirt. Taper this hidden overlap inside the mail
  // so the separately animated hip and chest layers have clearance when bending.
  workDrape=foldedWool?.clone(true);
  workDrape?.traverse(part=>{
    if(!part.isMesh)return;
    const g=part.geometry=part.geometry.clone(),p=g.attributes.position;
    // The original hem tapers to a narrow insert beneath the mail. Restore the
    // hips and belted waist for tunic-only wear, keeping the scanned folds.
    const levels=[[0,1,1],[.07,1,1],[.14,1.37,1.42],[.20,1.58,1.54],[.235,1.50,1.42],[.26,1.60,1.57],[.38,1.74,1.73],[.43,1.62,1.65]];
    for(let i=0;i<p.count;i++){
      const y=p.getY(i),j=Math.max(1,levels.findIndex(r=>r[0]>=y)),lo=levels[j-1],hi=levels[j],t=T.MathUtils.smoothstep(y,lo[0],hi[0]);
      p.setXYZ(i,p.getX(i)*T.MathUtils.lerp(lo[1],hi[1],t),y*1.32-.052,p.getZ(i)*T.MathUtils.lerp(lo[2],hi[2],t));
    }
    p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  });
  foldedWool?.traverse(part=>{
    if(!part.isMesh)return;
    const g=part.geometry,p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const coverage=T.MathUtils.smoothstep(p.getY(i),.115,.205);
      p.setXYZ(i,p.getX(i)*(1-.25*coverage),p.getY(i),p.getZ(i)*(1-.32*coverage));
    }
    p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
  });
});
export function prepareFigures(id){
  switch(id){
    case 'soldier':return Promise.all([mainRig(),clothes(),standingMotion()]);
    case 'camp':return Promise.all([mainRig(),clothes(),portrait(),walk()]);
    case 'tent':return Promise.all([formationBody(),fieldFace(),portrait(),clothes(),walk()]);
    case 'sword':return swordModel();
    default:return fieldFace();
  }
}
export {displaySword};
const apparelCuts=new Map();
function fittedSkin(mesh,replaceHead){
  const key=Boolean(replaceHead);
  if(apparelCuts.has(key))return apparelCuts.get(key);
  const g=mesh.geometry,p=g.attributes.position,indices=g.index.array,kept=[];
  const handBones=new Set(mesh.skeleton.bones.flatMap((b,i)=>/upperarm|lowerarm|hand|thumb|index|middle|ring|pinky/.test(b.name)?[i]:[]));
  const joint=g.attributes.skinIndex,weight=g.attributes.skinWeight;
  const arm=new Uint8Array(p.count);
  for(let i=0;i<p.count;i++){
    let influence=0;
    for(let j=0;j<4;j++)if(handBones.has(joint.getComponent(i,j)))influence+=weight.getComponent(i,j);
    arm[i]=influence>.36;
  }
  for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=[indices[i],indices[i+1],indices[i+2]];
    if(arm[a]||arm[b]||arm[c])continue;
    // The opaque tunic covers the thighs above its hem, hips, chest and shoulders.
    // Keep an overlap below the neckline and above the hem through the walk cycle.
    if(Math.min(p.getY(a),p.getY(b),p.getY(c))>.71 &&
       Math.max(p.getY(a),p.getY(b),p.getY(c))<(replaceHead?1.36:1.345))continue;
    if(replaceHead&&Math.max(p.getY(a),p.getY(b),p.getY(c))>=1.35)continue;
    if(!replaceHead&&Math.min(p.getY(a),p.getY(b),p.getY(c))>1.63)continue;
    kept.push(a,b,c);
  }
  const cut=g.clone();cut.setIndex(kept);apparelCuts.set(key,cut);return cut;
}
const seatedNecks=new WeakMap();
function seatNeck(geometry){
  if(seatedNecks.has(geometry))return seatedNecks.get(geometry);
  const g=geometry.clone(),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),t=1-T.MathUtils.smoothstep(y,.022,.093);
    p.setXYZ(i,p.getX(i)*(1-.40*t),y-.035*t,p.getZ(i)*(1-.25*t));
  }
  p.needsUpdate=true;g.computeBoundingSphere();
  seatedNecks.set(geometry,g);return g;
}
const underHelmet=new WeakMap();
function concealCrown(geometry,cutoff){
  if(underHelmet.has(geometry))return underHelmet.get(geometry);
  const p=geometry.attributes.position,index=geometry.index,kept=[];
  for(let i=0;i<(index?.count??p.count);i+=3){
    const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
    if(Math.min(p.getY(a),p.getY(b),p.getY(c))<cutoff)kept.push(a,b,c);
  }
  const result=geometry.clone();result.setIndex(kept);
  underHelmet.set(geometry,result);return result;
}
const variantSkin=['veteran','dark','olive','young'];
const skinTints=[0xe9d1b7,0xf2e4da,0xe8cfb6,0xe0c0ad];
const Y=new T.Vector3(0,1,0);
const vector=new T.Vector3(), rotation=new T.Quaternion(), rest=new T.Quaternion();
const skinMaterials=new Map();
const sideNames=['r','l'];
// Use the same dye on the independently skinned shirt and skirt. The maps
// preserve the original garment's seams and worn edges.
const garmentMaterials=new Map(),complexions=new Map();
function dyedWool(source,part,tint){
  const key=part+tint;
  if(!garmentMaterials.has(key)){
    const m=source.clone();m.map=photoMap(part+'-undyed',true);m.map.flipY=false;
    m.color.setHex(tint);m.roughness=.94;m.envMapIntensity=.55;
    garmentMaterials.set(key,m);
  }
  return garmentMaterials.get(key);
}
function complexion(source,tint){
  const key=source.uuid+tint;
  if(!complexions.has(key)){
    const m=source.clone();m.color.multiply(new T.Color(tint));complexions.set(key,m);
  }
  return complexions.get(key);
}
function group(root,x,y,z){
  const g=new T.Group();g.position.set(x,y,z);root.add(g);return g;
}
const equipmentCache=new Map();
function fitGear(host,key,builder){
  if(!equipmentCache.has(key)){
    const source=new T.Group();builder(source);source.updateMatrixWorld(true);
    const buckets=new Map();
    source.traverse(o=>{
      if(!o.isMesh||!o.visible)return;
      const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld);
      const list=buckets.get(o.material)||[];list.push(g);buckets.set(o.material,list);
    });
    const meshes=[];
    for(const [material,parts] of buckets){
      const geometry=mergeGeometries(parts);
      parts.forEach(part=>part.dispose());
      meshes.push(new T.Mesh(geometry,material));
    }
    equipmentCache.set(key,meshes);
  }
  for(const template of equipmentCache.get(key)){
    const mesh=template.clone();mesh.castShadow=true;mesh.receiveShadow=true;host.add(mesh);
  }
}
function workPhase(time){
  const t=((time%14)+14)%14, ease=(a,b)=>T.MathUtils.smoothstep(t,a,b);
  return ease(1,3.5)-ease(4.2,5.9)+ease(7.6,9.4)-ease(10.1,12.8);
}
export {fieldHead};
export function texturedLegionary(index=0,detail=true,working=false,inCamp=false){
  const unified=(inCamp||detail&&!working)&&miles;
  const campBody=Boolean(inCamp&&unified);
  if(!body&&!unified)return null;
  const root=new T.Group(), rig=clone(unified||body);
  root.add(rig);
  const bones={}, eyelids=[];
  const offDuty=Boolean(working)&&working!=='lookout';
  const bareHead=offDuty&&Boolean(portraitHead);
  const dye=[0xbfae8d,0x905846,0x9b7d5b,0xb7a489][index%4];
  const tone=[0xfff5eb,0xc99f83,0xe4ba99,0xf4dbbf][index%4];
  const showcase=(detail&&!working||campBody&&!offDuty&&index%3!==2)&&veteran;
  let moveEyes;
  const customHead=showcase||(detail||offDuty||campBody||index%4===2?portraitHead:(index%4===0?fieldHead:null));
  if(!detail&&!campBody){
    const stature=[.98,1.035,1.015,.955,1.055][index%5];
    root.scale.set(stature*(.97+.018*(index%5)),stature,stature);
  }
  let nativeSkin,mouth,animateFace,flex,portraitSkin;
  let highResolution=false;
  function refinePortrait(){
    if(!portraitSkin||highResolution)return;
    highResolution=true;
    new T.TextureLoader().load(new URL('./assets/portrait-4k.jpg',import.meta.url).href,map=>{
      map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4;
      portraitSkin.map=map;
    },undefined,()=>{highResolution=false;});
  }
  if(detail)contact(root);
  const scannedLids=[],eyeMaps=[];
  rig.traverse(object=>{
    if(object.isBone)bones[object.name]=object;
    if(!object.isMesh)return;
    object.castShadow=detail;
    object.frustumCulled=false;
    if(unified)return;
    if(object.morphTargetDictionary?.blink_left!==undefined)eyelids.push(object);
    if(object.userData.fittedLayer){
      object.receiveShadow=true;
      if(object.name==='Fitted_tunic'&&(offDuty||index%4===3))object.material=dyedWool(object.material,'shirt',dye);
      if(object.name==='Shield_arm'||object.name==='Carrying_arm'){
        object.material=complexion(object.material,tone);
        if(detail)flex=anatomy(object)||flex;
      }
      if(detail&&object.name==='Fitted_tunic')tailor(object,false);
      return;
    }
    if(customHead&&object.material.name!=='Skin'){
      object.visible=false;
      return;
    }
    if(object.material.name==='Skin'){
      nativeSkin=object.geometry;
      object.geometry=fittedSkin(object,customHead);
      const tint=index%variantSkin.length;
      const skinKey=(customHead?'scan':'base')+tint;
      if(!skinMaterials.has(skinKey)){
        const skin=object.material.clone();
        skin.map=photoMap('skin-'+(customHead?'veteran':variantSkin[tint]),true);
        skin.map.flipY=false;
        skin.color.setHex(customHead?0xf0d7c1:skinTints[tint]);if(customHead)skin.color.multiply(new T.Color(tone));skin.roughness=.83;skin.envMapIntensity=.52;
        skin.normalScale.setScalar(.59);
        skinMaterials.set(skinKey,skin);
      }
      object.material=skinMaterials.get(skinKey);
      if(detail)anatomy(object,true);
    }
  });
  root.updateMatrixWorld(true);
  if(unified)dressMiles(root,rig,bones,campBody,campBody?tone:0xffffff,campBody&&(offDuty||index%4===3)?dye:null,offDuty);
  const animateArms=campBody?campHands(bones,working):null;
  if(customHead){
    const face=customHead.clone(true);
    if(showcase){
      moveEyes=fitVeteran(face);
      if(campBody){
        face.traverse(o=>{if(o.isMesh)o.material.color.multiply(new T.Color(tone));});
        face.scale.x*=.967+.021*(index%4);
      }
    }
    else {
    face.position.set(0,1.35,.039);
    if(!detail)face.scale.set(.94+.035*(index%4),.985+.012*(index%3),.98+.016*(index%3));
    face.traverse(object=>{
      if(object.isMesh){object.castShadow=detail;object.receiveShadow=true;}
      if(object.morphTargetInfluences?.length===1){
        scannedLids.push(object);
        if(detail&&object.name.startsWith("Lid")){
          const lid=object.material=object.material.clone();
          lid.color.multiply(new T.Color(0xc8b9af));
          lid.roughnessMap=null;lid.envMapIntensity=.22;lid.roughness=.92;
        }
      }
      if((detail||offDuty)&&object.isMesh&&object.material.name==='Moist cornea'){
        object.material=object.material.clone();
        object.material.roughness=.38;object.material.envMapIntensity=.35;object.material.map=object.material.map.clone();eyeMaps.push(object.material.map);
        if(detail)livingEye(object.material);
      }
    });
    const headSkin=face.getObjectByName('LeePerrySmith')||face.getObjectByName('New_head_New_head0_0');
    if(headSkin){
      const hair=shortHair(headSkin.geometry,new T.Vector3());
      const headShape=seatNeck(headSkin.geometry);
      if(!bareHead)hair.geometry=concealCrown(hair.geometry,.262);
      headSkin.geometry=bareHead?headShape:concealCrown(headShape,.262);
      if(!detail)face.traverse(part=>{
        if(part.isMesh&&part.material===headSkin.material)part.userData.tintSkin=true;
      });
      face.traverse(part=>{if(part.userData.tintSkin)part.material=complexion(part.material,tone);});
      headSkin.add(hair);
      if(detail){
        headSkin.geometry=headSkin.geometry.clone();
        sculptPortrait(headSkin);
        animateFace=expression(headSkin);
        portraitSkin=headSkin.material;
        face.scale.set(1.055,1.028,1.025);
        face.position.set(.004,1.331,.031);
      }
    }
    }
    if(working==='meal')mouth=group(face,-.003,.139,.105);
    root.add(face);
    bones.head.attach(face);
    if(campBody&&offDuty)workPortrait(bones.head,face,index,tone,loadModel);
  }else if(nativeSkin){
    const offset=new T.Vector3(0,1.413,.051);
    const hair=shortHair(nativeSkin,offset);
    hair.geometry=concealCrown(hair.geometry,1.63-offset.y);
    hair.position.copy(offset);root.add(hair);bones.head.attach(hair);
  }

  let followLegs;
  const clothes=group(root,0,.66,.014);
  fitGear(clothes,index%4===3?'linen':'red',g=>tunic(g,index%4===3,true,!!foldedWool));
  if(foldedWool){
    const drape=(offDuty?workDrape:foldedWool).clone(true);
    if(offDuty)drape.traverse(o=>{
      if(!o.isMesh)return;
      // The top of the hip drape sits inside the shirt while the chest and
      // raised sleeve move. Preserve the separate fit worn under plate armor.
      const g=o.geometry=o.geometry.clone(),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const tuck=campBody?T.MathUtils.smoothstep(p.getY(i),.19,.325):T.MathUtils.smoothstep(p.getY(i),.30,.46);
        p.setXYZ(i,p.getX(i)*(1-.58*tuck),p.getY(i),p.getZ(i)*(1-.55*tuck));
      }
      p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();
    });
    if(offDuty||index%4===3)drape.traverse(o=>{if(o.isMesh)o.material=dyedWool(o.material,'skirt',dye);});
    if(campBody&&offDuty)drape.scale.set(1,1,1.02);
    if(campBody)drape.traverse(o=>{
      if(!o.isMesh)return;
      if(!offDuty)o.geometry=o.geometry.clone();
      drapeHem(o);
      followLegs=walkingHem(o,bones);
    });
    if(detail)drape.traverse(o=>{if(o.isMesh){tailor(o,true);if(unified)drapeHem(o);}});
    clothes.add(drape);
  }
  if(campBody)clothes.scale.set(1.035,1,1.08);
  (campBody?bones.pelvis:bones.spine_01).attach(clothes);
  const mesh=group(root,0,.784,.012);
  mesh.scale.set(.90,1.04,1.03);
  if(offDuty){
    const waist=group(mesh,0,.135,0);waist.scale.set(.85,.65,.795);if(campBody)waist.scale.set(.864,.85,.80);
    fitGear(waist,'work-belt',equipment.belt);
  }else if(campBody)fitGear(mesh,'patrol-mail',patrolArmor);
  else fitGear(mesh,detail?'armor-detail':'armor',g=>armor(g,true,false,!detail));
  if(detail)modeledMail(mesh,Boolean(showcase));
  bones.spine_03.attach(mesh);

  {
    const collar=group(root,0,1.368,.036);
    if(campBody&&offDuty){collar.position.set(0,1.364,.028);collar.scale.set(1.25,1.25,1.25);}
    if(detail)foldedCollar(collar);else fitGear(collar,'neckline',neckline);bones.spine_03.attach(collar);
  }
  const casque=group(root,0,detail?1.588:customHead?1.603:1.616,customHead?.046:.05);
  casque.scale.set(customHead?.82:.84,.79,customHead?.89:.93);
  casque.rotation.x=-.05;
  if(showcase){
    casque.position.set(0,1.587,.033);
    casque.scale.set(.78,.76,.91);
    casque.rotation.x=.032;
    if(campBody)fitGear(casque,'camp-helmet',p=>helmet(p,true));else helmet(casque,true);
  }else if(!bareHead)fitGear(casque,'helmet',helmet);
  bones.head.attach(casque);

  let comparison,plateDrape;
  function wearArmor(id){
    if(!detail)return;
    if(id==='segmented'&&!comparison){
      if(workDrape){
        plateDrape=workDrape.clone(true);
        plateDrape.traverse(o=>{
          if(!o.isMesh)return;
          tailor(o,true);if(unified)drapeHem(o);
          const g=o.geometry,p=g.attributes.position;
          for(let i=0;i<p.count;i++){
            const taper=1-.24*T.MathUtils.smoothstep(p.getY(i),.125,.218);
            p.setXYZ(i,taper*p.getX(i),p.getY(i),taper*p.getZ(i));
          }
          g.computeVertexNormals();
        });
        // Fill the hips below the shorter armor and carry the cloth inside the belt.
        plateDrape.scale.set(1.01,1,1.04);clothes.add(plateDrape);
      }
      comparison=new T.Group();mesh.parent.add(comparison);
      comparison.position.copy(mesh.position);comparison.quaternion.copy(mesh.quaternion);comparison.scale.copy(mesh.scale);
      fitGear(comparison,'segmented',equipment.segmented);
      const belt=group(comparison,0,.10,0);fitGear(belt,'imperial-belt',equipment.belt);
      const sling=group(comparison,0,.08,0);fitGear(sling,'baldric',equipment.baldric);
      const scarf=group(comparison,0,.574,.023);
      const sheath=group(comparison,.229,.112,.025);sheath.rotation.z=.12;sheath.rotation.y=.85;
      fitGear(sheath,'pugio',equipment.dagger);
      anchors.segmented=group(comparison,-.08,.38,.146);anchors.dagger=group(sheath,0,-.075,.015);
      anchors.baldric=group(sling,.032,.39,.17);anchors.scarf=group(scarf,0,.012,.07);
    }
    mesh.visible=id==='mail';
    if(comparison)comparison.visible=!mesh.visible;
    if(plateDrape){
      for(const layer of clothes.children)layer.visible=layer===plateDrape?!mesh.visible:mesh.visible;
    }
  }
  const swordBelt=group(root,-.199,.912,.006);
  const scabbard=group(swordBelt,-.022,-.025,.017);
  scabbard.rotation.set(.19,Math.PI*.5,-.05,'ZXY');
  fitGear(scabbard,'scabbard',g=>sword(g,true,!!hilt));
  if(hilt)scabbard.add(hilt.clone(true));
  const fitStraps=swordSuspension(swordBelt,scabbard);
  bones.spine_03.attach(swordBelt);swordBelt.visible=!offDuty;

  let sandalAnchor;
  for(const name of sideNames){
    const foot=bones['foot_'+(unified?name.toUpperCase():name)];
    const side=name==='l'?1:-1;
    const shoe=group(root,side*.200,0,0);
    shoe.scale.x=side;
    if(unified){
      const p=foot.getWorldPosition(new T.Vector3());
      shoe.rotation.y=campBody?0:side>0?.089:-.265;
      shoe.position.set(p.x+side*.004,0,p.z-.009);
      shoe.scale.set(1.03*side,1,.955);
    }
    fitGear(shoe,'sandal',sandal);
    foot.attach(shoe);if(name==='r')sandalAnchor=group(shoe,0,.04,.14);

  }

  const shieldSocket=rig.getObjectByName('shield_socket'), pilumSocket=rig.getObjectByName('pilum_socket');
  const scutum=group(shieldSocket,0,0,.123),javelin=group(pilumSocket,0,0,0);
  const anchors={tunic:group(clothes,-.105,.07,.095),sandals:sandalAnchor,belt:group(mesh,.02,.121,.152),helmet:group(casque,0,.085,.10),mail:group(mesh,-.09,.32,.117),shield:group(scutum,0,0,.087),sword:group(scabbard,0,-.26,.025),pilum:group(javelin,0,.50,0)};
  if(!working){
    if(showcase||campBody)fitGear(scutum,'carried-shield',p=>shield(p,true));else fitGear(scutum,'shield',shield);
    fitGear(javelin,'pilum',pilum);
  }
  if(!detail){
    root.traverse(o=>{o.castShadow=false;o.receiveShadow=false;});
  }
  const gaze=new T.Euler(),gazeOffset=new T.Quaternion();
  const shoulders=unified?[]:sideNames.map(name=>[bones['upperarm_'+name],bones['lowerarm_'+name]]);
  const shoulderRest=shoulders.map(pair=>pair.map(b=>b.quaternion.clone()));
  const tracked=unified?new Set(["spine_01","spine_02","spine_03","neck_01","head"]):new Set([...Object.keys(clip?.tracks??{}),...Object.keys(walkClip?.tracks??{})]);
  if(campBody)for(const name of ['pelvis','thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r'])tracked.add(name);
  const posture=Array.from(tracked,name=>{
    const bone=bones[name],axes=bone.getWorldQuaternion(new T.Quaternion());
    return {name,bone,base:bone.quaternion.clone(),axes,inverse:axes.clone().invert()};
  });
  if(campBody){
    const height=[.98,1.035,1.015,.955,1.055][index%5];
    root.scale.set(height*(.97+.018*(index%5)),height,height);
  }
  const q1=new T.Quaternion(),q2=new T.Quaternion(),idlePose=new T.Quaternion(),neutral=new T.Quaternion();
  const drift=new T.Vector3(),driftNext=new T.Vector3();
  const chestBind=bones.spine_03.getWorldQuaternion(new T.Quaternion()).invert();
  const rootRotation=new T.Quaternion(), axis=new T.Vector3();

  function aim(bone,baseline,x,y,z){
    bone.parent.getWorldQuaternion(rotation).invert();
    vector.set(x,y,z).normalize().applyQuaternion(rootRotation).applyQuaternion(rotation);
    rest.copy(baseline);
    rotation.setFromUnitVectors(axis.copy(Y).applyQuaternion(rest),vector);
    bone.quaternion.copy(rotation).multiply(rest);
    bone.updateMatrixWorld(true);
  }
  function update(t,phase,walk=false,speed=1,travelled=t*speed,strideScale=1){
    const moving=walk&&walkClip;
    // The capture has no lower-body tracks. Absorb hip rotation in the
    // lumbar joint so the feet remain planted throughout the recorded sway.
    const restClip=detail&&standing?standing:clip;
    const captured=!moving&&detail&&!!standing;
    const cycle=moving?travelled/(strideScale*walkClip.stride)+phase*.193:(t+phase*1.63)/(restClip?.duration||9);
    const fraction=cycle-Math.floor(cycle);
    const sway=Math.sin(t*.74+phase),step=Math.sin(fraction*Math.PI*2);
    const walkWeight=moving?T.MathUtils.smoothstep(speed,0,.48):0;
    // Eyes settle first. Head and upper chest follow the same point of interest.
    const clock=t*(.93+.027*(index%6))+phase*1.7;
    const gesture=detail&&!moving?idle(t):null;
    const balance=(gesture?.shift||0)*(captured?.38:1);
    animateFace?.((gesture?.throat||0)*.86+.08*(1+sway),gesture?.throat||0);
    flex?.(t,gesture?.fingers||0);
    const attention=delay=>{
      if(gesture)return gesture.glance(delay)*(captured?.36:1);
      const u=clock-delay;
      return T.MathUtils.smoothstep(u%13,1.2,1.91)-T.MathUtils.smoothstep(u%13,4,4.85)
        -.72*(T.MathUtils.smoothstep(u%13,7.4,8.32)-T.MathUtils.smoothstep(u%13,9.8,10.55));
    };
    const breath=Math.sin(clock*1.52+.24*Math.sin(clock*.58))+1.6*(gesture?.inhale||0);
    const freedom=working===true||working==='meal'||working==='excavation'?0:1;
    const focus=freedom*attention(.22);
    const tracks=moving?walkClip.tracks:restClip?.tracks;
    for(const {name,bone,base,axes,inverse} of posture){
      bone.quaternion.copy(base);
      const track=tracks?.[name];
      if(!track)continue;
      const frame=fraction*track.length,first=Math.floor(frame),next=(first+1)%track.length;
      q1.fromArray(track[first]).slerp(q2.fromArray(track[next]),frame-first);
      if(moving){
        q1.slerp(neutral,1-Math.min(1,strideScale));
        if(walkWeight<1){
          const idle=clip?.tracks[name];
          idlePose.identity();
          if(idle){
            const f=((t+phase*1.63)/clip.duration%1)*idle.length,j=Math.floor(f);
            idlePose.fromArray(idle[j]).slerp(q2.fromArray(idle[(j+1)%idle.length]),f-j);
            if(name==='neck_01'||name==='head')idlePose.slerp(neutral,.78);
          }
          q1.slerp(idlePose,1-walkWeight);
        }
      }
      if(captured)q1.slerp(neutral,.12);
      else if(!moving&&(name==='neck_01'||name==='head'))q1.slerp(neutral,.78);
      // Add motion in the clip's reference frame, before converting to bone axes.
      if(name==='spine_03'||name==='spine_02'){
        gaze.set(-.006*breath+(detail?.009:0),.018*focus+.016*step*walkWeight,.006*sway+.021*balance+(detail?.009:0),'YXZ');
        if(showcase&&detail){gaze.y-=.047;gaze.z-=.029;gaze.x+=.024;}
        q1.multiply(gazeOffset.setFromEuler(gaze));
      }
      if(name==='neck_01'||name==='head'){
        gaze.set(.015*focus+.006*breath-(detail?.015:0),(name==='head'?.122:.065)*focus,-.019*focus-.018*balance,'YXZ');
        q1.multiply(gazeOffset.setFromEuler(gaze));
      }
      bone.quaternion.multiply(inverse).multiply(q1).multiply(axes);
      if(name==='head'){
        const glance=(1+Math.sin(t*.51+phase))*.5;
        gaze.set((offDuty?.075:.012)*Math.sin(t*.7+phase),(.035+(offDuty?.095:.025))*glance*Math.sin(t*.41+phase),.012*Math.sin(t*.63+phase),'YXZ');
        bone.quaternion.multiply(gazeOffset.setFromEuler(gaze));
      }
    }
    followLegs?.();
    rig.position.set(0,0,0);
    if(moving){
      const frame=fraction*walkClip.root.length,first=Math.floor(frame);
      drift.fromArray(walkClip.root[first]).lerp(driftNext.fromArray(walkClip.root[(first+1)%walkClip.root.length]),frame-first);
      rig.position.copy(drift).multiplyScalar(walkWeight*strideScale);
    }
    const eyeTime=(clock+2.4+(detail?.53*Math.sin(t*.62)+.29*Math.sin(t*.39):0))%13;
    const blinkPhase=eyeTime<3.9?eyeTime:eyeTime<9.7?eyeTime-3.9:eyeTime-9.7;
    const blink=blinkPhase<.19?Math.sin(blinkPhase/.19*Math.PI)**1.65:0;
    const look=Math.sin(t*.49+phase)+.44*Math.sin(t*.83+phase);
    moveEyes?.(blink,.42*look+.60*focus);
    for(const map of eyeMaps){
      map.offset.x=.012*Math.tanh(4*look)+.033*freedom*(attention(0)-.55*focus);
      map.offset.y=.007*Math.sin(t*.59+phase);
    }
    for(const lid of scannedLids)lid.morphTargetInfluences[0]=detail?.24+.76*blink:.26+.74*blink;
    for(const mesh of eyelids){
      mesh.morphTargetInfluences[mesh.morphTargetDictionary.blink_left]=blink;
      mesh.morphTargetInfluences[mesh.morphTargetDictionary.blink_right]=blink;
    }
    root.updateMatrixWorld(true);
    bones.spine_03.getWorldQuaternion(rootRotation).multiply(chestBind);
    // Elbow and hand settle together under the suspended kit. These directions are
    // the reference pose in which the shirt, arms and hand sockets were fitted.
    const reach=working===true?workPhase(t):0;
    animateArms?.(step,walkWeight,reach,sway);
    shoulders.forEach(([arm,fore],i)=>{
      const left=i===1;
      // The loaded shield travels less than the carrying arm. Keep the two
      // elbows out of phase as weight passes from one foot to the other.
      const rhythm=left?-step:step;
      const relaxed=sway*(left?.005:.008)+.004*breath+.008*balance;
      const shift=T.MathUtils.lerp(relaxed,rhythm*strideScale*(left?.024:.043),walkWeight);
      const stance=detail?0:Math.sin(index*2.4+(left?1:0));
      const upper=left?[.078,-.239,.015]:[-.048,-.240,-.031];
      const lower=left?[.07015,-.11018,.20131]:[-.01793,.06872,.22409];
      if(working==='errand'){
        const swing=rhythm*walkWeight*strideScale;
        const follow=Math.sin(fraction*2*Math.PI-.44)*(left?-1:1)*walkWeight;
        upper[2]=.012+.092*swing;
        lower[0]=left?-.014:.014;lower[1]=-.193+.024*follow;lower[2]=.092+.074*follow;
      }
      if(working==='lookout'){
        lower[0]=left?-.035:.018;lower[1]=-.165;lower[2]=.12;
      }
      if(working==='meal'){
        if(left){upper[0]=.045;lower[0]=-.10;lower[1]=-.165;lower[2]=.13;}
        else{lower[1]+=.072+.027*Math.sin(t*.63+phase);lower[2]-=.026;}
      }
      if(working===true&&!left){
        upper[2]+=.13*reach;lower[1]-=.27*reach;
      }
      aim(arm,shoulderRest[i][0],upper[0]+stance*.009,upper[1],upper[2]+shift*.65);
      aim(fore,shoulderRest[i][1],lower[0]+stance*.005,lower[1]+shift*.38,lower[2]);
    });
    scabbard.rotation.x=.19+(T.MathUtils.lerp(.009*sway,.060*Math.sin(fraction*Math.PI*2-.38),walkWeight));
    scabbard.rotation.z=-.05+(T.MathUtils.lerp(.004*sway,.021*step,walkWeight));
    fitStraps();
  }
  update(0,index);
  return {root,update,campBones:campBody?bones:null,anchors,wearArmor,refinePortrait,grip:pilumSocket,mealRig:mouth?{mouth,elbow:bones.lowerarm_r,shoulder:bones.upperarm_r}:null};
}
