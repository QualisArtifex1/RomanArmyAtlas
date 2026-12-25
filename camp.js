import {pitchTent,setRoofWinter} from './hides.js';
import * as T from 'three';
import {scheduleCampWalks,tentBounds} from './camp-walks.js?v=natural25';
import {ditchWork} from './ditch-crew.js?v=camp31';
import {campLife} from './camp-life.js?v=light33';
import {buildTentStreet} from './tent-street.js?v=light33';
import {breeze} from './wind.js';
import {plantLandscape} from './vegetation.js?v=camp35';
import {groundDetails,winterCover} from './landscape.js?v=grove34';
import {mappedSurface,timberUV} from './materials.js?v=finish13';
import {texturedLegionary} from './legionary.js?v=camp35';
import {block as plainBlock,piece,legionary,animateSoldier} from './models.js?v=camp31';
const standard=(color)=>new T.MeshStandardMaterial({color,roughness:.9});
const dark=standard(0x342b21), wood=standard(0x614127), end=standard(0x8b6644);
export const setWinterCamp=setRoofWinter;
for(const material of [wood,end])mappedSurface(material,'hewn',{strength:.72});
wood.color.setHex(0xc7b7a3);end.color.setHex(0xdfccb2);
wood.roughness=.98;end.roughness=.94;
function block(parent,material,x,y,z,sx,sy,sz){
  const mesh=plainBlock(parent,material,x,y,z,sx,sy,sz);
  if(material===wood||material===end)mesh.geometry=timberUV(mesh.geometry,sx,sy,sz);
  return mesh;
}
const stakesGeo=new T.CylinderGeometry(.095,.13,2.65,13);
const bark=standard(0xd8c5a6);
mappedSurface(bark,'fir-bark',{repeat:[.72,1.9],strength:.88});
const tipGeo=new T.ConeGeometry(.107,.56,13);
const beamGeo=new T.CylinderGeometry(1,1,1,12);
const pegGeo=new T.SphereGeometry(1,6,4);

function beam(parent,m,a,b,radius){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),mid=from.clone().lerp(to,.5);
  const mesh=piece(parent,beamGeo,m,mid.x,mid.y,mid.z,radius,from.distanceTo(to),radius);
  if(m===wood||m===end)mesh.geometry=timberUV(beamGeo,radius,from.distanceTo(to),radius);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize());
}
const blanket=new T.CylinderGeometry(.145,.15,.76,20),tie=new T.TorusGeometry(.148,.010,8,24);
const garb=mappedSurface(standard(0x8e7164),'wool-cloth',{strength:.35,albedo:false});
const earthenware=standard(0x995c41),bowl=new T.LatheGeometry([[.06,0],[.12,.04],[.156,.115],[.159,.13],[.143,.13],[.115,.065],[.05,.022]].map(v=>new T.Vector2(...v)),28);
const dryingCloth=(()=>{const g=new T.PlaneGeometry(.78,.70,18,20),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setXYZ(i,x,y-.06*(1-(x/.39)**2),.029*Math.sin(x*28+2*y));}
  g.computeVertexNormals();return g;})();
const dryingLinen=mappedSurface(standard(0xbdab8b),'linen',{strength:.55});dryingLinen.side=T.DoubleSide;
function tent(parent,x,z,i,large=false){
  const g=new T.Group();parent.add(g);g.position.set(x,0,z);
  if(large)g.scale.setScalar(1.65);
  pitchTent(g,i);
  if(!large&&i%6===1){
    const roll=piece(g,blanket,garb,-.87,.20,1.44,1,1,1);roll.rotation.z=Math.PI/2;
    for(const x of [-1.08,-.67])piece(g,tie,dark,x,.20,1.44,1,1,1).rotation.y=Math.PI/2;
  }else if(!large&&i%7===2){
    for(let j=0;j<3;j++)piece(g,bowl,earthenware,.9,.05+j*.06,1.43,1,1,1);
  }else if(!large&&i%9===3){
    for(const dx of [-.52,.52])beam(g,wood,[dx,.05,1.84],[dx,1.08,1.84],.020);
    beam(g,dark,[-.53,1.02,1.84],[.53,1.02,1.84],.009);
    piece(g,dryingCloth,dryingLinen,0,.685,1.84,1,1,1);
  }
  for(const z of [-.993,.993])beam(g,wood,[0,-.04,z],[0,1.83,z],.036);
  beam(g,wood,[0,1.781,-1.145],[0,1.781,1.145],.028);
  for(const side of [-1,1]){
    beam(g,wood,[side*1.655,-.05,1.665],[side*1.691,.162,1.706],.025);
    for(const z of [-1.07,0,1.07])beam(g,wood,[side*1.69,-.045,z+.09],[side*1.74,.132,z+.09],.021);
  }
}
const watchRoof=new T.ConeGeometry(2.25,.95,4);
function tower(parent,x,z,obstacles){
  const stairEnd=z+(z>0?-2.9:2.9);
  obstacles.push([x-2.13,x+2.13,z-2.13,z+2.13],
    [x-1.15,x+1.15,Math.min(z,stairEnd)-.78,Math.max(z,stairEnd)+.78]);
  const h=3.85;
  for(const dx of [-1.1,1.1])for(const dz of [-1.1,1.1]){
    block(parent,wood,x+dx,h/2,z+dz,.27,h,.27);
    beam(parent,end,[x+dx,.35,z+dz],[x-dx,3.2,z+dz],.084);
  }
  block(parent,end,x,h,z,2.68,.25,2.68);
  for(const s of [-1,1]){
    block(parent,wood,x+s*1.27,h+.42,z,.11,.66,2.60);
    block(parent,wood,x,h+.42,z+s*1.27,2.60,.66,.11);
  }
  for(const side of [-1,1]){
    beam(parent,end,[x-1.1,.45,z+side*1.1],[x+1.1,h-.3,z+side*1.1],.092);
    beam(parent,end,[x+side*1.1,.45,z-1.1],[x+side*1.1,h-.3,z+1.1],.092);
    for(const across of [-1.05,-.7,-.35,0,.35,.7,1.05]){
      block(parent,end,x+across,h+.44,z+side*1.29,.28,.82,.075);
      block(parent,end,x+side*1.29,h+.44,z+across,.075,.82,.28);
    }
    for(const dz of [-1.1,1.1])block(parent,wood,x+side*1.1,h+1,z+dz,.16,2,.16);
  }
  const roof=piece(parent,watchRoof,wood,x,h+2.42,z,1,1,1);
  roof.rotation.y=Math.PI/4;
  block(parent,end,x,h+1.96,z,3.14,.12,3.14);
  const inward=z>0?-1:1;
  for(const dx of [-.34,.34])beam(parent,end,[x+dx,.1,z+inward*2.9],[x+dx,h+.12,z+inward*1.18],.061);
  for(let i=1;i<11;i++){
    const t=i/11;
    beam(parent,wood,[x-.34,.1+t*h,z+inward*(2.9-1.72*t)],[x+.34,.1+t*h,z+inward*(2.9-1.72*t)],.055);
  }
}
export const campPoints={
  hearth:[-4.86,.90,-16.88,2.85,1.48,3.9],
  quarters:[9,.93,-20,-3.4,2.2,5.8],
  camp:[0,0,0,61,68,77],
  crossroads:[0,0,0,17,16,20],
  meadow:[10,2.45,41,-4,-.69,-9.6],
  tower:[30,4.98,24,1.3,.63,5.7],
  gate:[0,1,-24,.65,2.1,-8],
  rampart:[-31,.7,-13,-12,9,13],
  ditch:[12.8,-.93,28.8,2.1,4.7,4.0],
  ditchwood:[-14,-.6,28.8,3.6,2.4,4.8],
  stakes:[31,2.6,7,5,3,6],
  command:[-7,1,-3,8,6,11],
  tents:[14,.6,13,13,9,15]
};
const nightLamps=[];
let updateLife,updateStreet,streetTime=0,streetNight=0;
export function setCampLamps(level){
  streetNight=level;updateLife?.(streetTime,level);updateStreet?.(streetTime,Boolean(winterCover.value),streetNight);
  for(const {light,flame} of nightLamps){
    light.intensity=9.5*level;
    flame.visible=level>.01;
  }
}
// Repeated timbers and tent panels are static. Submit their transforms in batches.
function batchBuildings(parent,buildings){
  buildings.updateMatrixWorld(true);
  const groups=new Map();
  buildings.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const key=mesh.geometry.uuid+mesh.material.uuid;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(mesh);
  });
  for(const parts of groups.values()){
    const first=parts[0],batch=new T.InstancedMesh(first.geometry,first.material,parts.length);
    parts.forEach((piece,i)=>batch.setMatrixAt(i,piece.matrixWorld));
    batch.castShadow=true;batch.receiveShadow=true;batch.computeBoundingSphere();parent.add(batch);
  }
}
function packBench(parent){
  const porter=texturedLegionary(27,false,true,true);
  if(!porter)return ()=>{};
  const station=new T.Group();parent.add(station);station.add(porter.root);
  const pack=new T.Group();station.add(pack);
  const wool=standard(0xa99976),straps=standard(0x624a36);
  mappedSurface(wool,'linen',{repeat:2,strength:.65});
  mappedSurface(straps,'leather',{strength:.45});
  const sack=piece(pack,new T.SphereGeometry(1,24,18),wool,0,-.17,0,.169,.112,.109);
  const positions=sack.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
    const y=positions.getY(i),x=positions.getX(i),z=positions.getZ(i);
    positions.setXYZ(i,x*(1+.042*Math.cos(y*11+z*3)),y,z*(1+.047*Math.sin(x*8+y*3)));
  }
  sack.geometry.computeVertexNormals();
  for(const x of [-.085,.085]){
    const band=piece(pack,new T.TorusGeometry(1,.072,7,36),straps,x,-.17,0,.112,.110,.112);
    band.rotation.y=Math.PI/2;
  }
  const handleCurve=new T.CatmullRomCurve3([[-.092,-.096,0],[-.059,-.011,0],[.054,-.011,0],[.094,-.096,0]].map(v=>new T.Vector3(...v)));
  piece(pack,new T.TubeGeometry(handleCurve,20,.011,8,false),straps,0,0,0,1,1,1);
  const rest=new T.Vector3(),held=new T.Vector3();
  porter.update(3.8,27);porter.grip.getWorldPosition(rest);
  const height=rest.y-.284;
  block(station,wood,rest.x,height-.028,rest.z,.67,.056,.35);
  for(const x of [-.26,.26])for(const z of [-.12,.12])block(station,wood,rest.x+x,height*.5,rest.z+z,.052,height,.052);
  station.position.set(6.35,0,-18.86);station.rotation.y=.49;
  porter.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return time=>{
    porter.update(time,27);
    porter.grip.getWorldPosition(held);station.worldToLocal(held);
    const t=time%14,contact=T.MathUtils.smoothstep(t,3.3,3.8)*(1-T.MathUtils.smoothstep(t,9.6,10.0));
    pack.position.copy(held).lerp(rest,contact);
  };
}
// Aim the rim at the animated mouth. Solving from the rest pose each frame
// keeps the hand with the cup through the reach, sip, and return.
function drinkGesture(soldier,cup){
  const {mouth,shoulder,elbow}=soldier.mealRig,grip=soldier.grip;
  const rim=new T.Object3D();rim.position.set(0,.085,-.055);cup.add(rim);
  const target=new T.Vector3(),end=new T.Vector3(),pivot=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3();
  const turn=new T.Quaternion(),parentRotation=new T.Quaternion(),upright=new T.Quaternion();
  const tilt=new T.Quaternion(),across=new T.Vector3(1,0,0);
  return (amount,tip)=>{
    soldier.root.getWorldQuaternion(upright);upright.multiply(tilt.setFromAxisAngle(across,-.55*tip));
    const orient=()=>{grip.getWorldQuaternion(parentRotation);cup.quaternion.copy(parentRotation.invert()).multiply(upright);};
    orient();rim.getWorldPosition(end);mouth.getWorldPosition(target);target.lerp(end,1-amount);
    if(amount<=0)return;
    for(let k=0;k<9;k++)for(const joint of [elbow,shoulder]){
      rim.getWorldPosition(end);joint.getWorldPosition(pivot);
      from.copy(end).sub(pivot).normalize();to.copy(target).sub(pivot).normalize();
      joint.parent.getWorldQuaternion(parentRotation).invert();
      turn.setFromUnitVectors(from.applyQuaternion(parentRotation),to.applyQuaternion(parentRotation));
      joint.quaternion.premultiply(turn);joint.updateWorldMatrix(true,true);orient();
    }
  };
}
export function buildCamp(parent){
  const buildings=new T.Group();
  // Larger furnished tent, adjacent workbench, hearth, and command supplies.
  const obstacles=[[6.35-1.16,11.9,-23.05,-16.20],[-7.35,-3.22,-19.1,-15.16],[-12,-7.1,-3.1,-.95]];
  const clay=mappedSurface(standard(0xb58b6d),'earth',{repeat:1.4,strength:.12});
  for(const [x,z] of [[-2.7,-21],[-4.6,-1.8],[2.9,17]]){
    obstacles.push([x-.91,x+.91,z-.91,z+.91]);
    block(parent,wood,x,.68,z,.15,1.36,.15);
    piece(parent,pegGeo,clay,x,1.39,z,.15,.063,.12);
    const flame=piece(parent,pegGeo,new T.MeshBasicMaterial({color:0xffc780}),x+.09,1.47,z,.017,.048,.017);
    const light=new T.PointLight(0xffa352,0,9,2);light.position.set(x+.1,1.68,z);
    parent.add(light);nightLamps.push({light,flame});
  }
  updateStreet=buildTentStreet(parent);
  groundDetails(parent);
  plantLandscape(parent,winterCover);
  const stakes=[];
  for(const side of [-1,1]){
    for(const half of [-1,1]){
      const x=half*17.45,z=half*14.35;
      for(const height of [1.52,2.61]){
        block(parent,end,x,height,side*25.13,27.1,.115,.13);
        block(parent,end,side*31.13,height,z,.13,.115,20.9);
      }
    }
    for(let x=-31;x<=31;x+=.236)if(Math.abs(x)>3.35)stakes.push([x,side*25]);
    for(let z=-24.8;z<=24.8;z+=.236)if(Math.abs(z)>3.35)stakes.push([side*31,z]);
    for(const s of [-1,1]){
      tower(buildings,side*30,side*s*24,obstacles);
      tower(buildings,s*3.54,side*25,obstacles);
      tower(buildings,side*31,s*3.54,obstacles);
    }
  }
  const posts=new T.InstancedMesh(stakesGeo,bark,stakes.length),heads=new T.InstancedMesh(tipGeo,end,stakes.length),object=new T.Object3D();
  const grainTone=new T.Color();
  stakes.forEach(([x,z],i)=>{
    const light=.80+.20*(.5+.5*Math.sin(i*47.63));
    posts.setColorAt(i,grainTone.setRGB(light,light*.98,light*.93));
    heads.setColorAt(i,grainTone.setRGB(.92+.08*light,.84+.13*light,.73+.13*light));
    object.position.set(x,2.05,z);object.rotation.y=i*.49;object.scale.y=.995+.037*Math.sin(i*49.74)+.018*Math.cos(i*2.8);object.updateMatrix();posts.setMatrixAt(i,object.matrix);
    object.position.y=2.05+1.59*object.scale.y;object.updateMatrix();heads.setMatrixAt(i,object.matrix);
  });
  const pools=new T.BufferGeometry(),poolVertices=[],poolIndices=[];
  for(const side of [-1,1])for(const axis of ['x','z']){
    for(const start of [-21,8]){
      if(axis==='x'&&side===1&&start===8)continue;
      const first=poolVertices.length/3;
      for(let i=0;i<=20;i++){
        const u=i/20,along=start+u*11;
        const halfWidth=.40*Math.sin(Math.PI*u)**.58*(.87+.13*Math.sin(i*2.1));
        for(const edge of [-1,1]){
          const cross=side*((axis==='x'?25:31)+3.76+edge*halfWidth);
          poolVertices.push(axis==='x'?along:cross,-1.60,axis==='x'?cross:along);
        }
        if(i){const k=first+i*2;poolIndices.push(k-2,k-1,k,k,k-1,k+1);}
      }
    }
  }
  pools.setAttribute('position',new T.Float32BufferAttribute(poolVertices,3));pools.setIndex(poolIndices);
  const poolNormals=new Float32Array(poolVertices.length);
  for(let i=1;i<poolNormals.length;i+=3)poolNormals[i]=1;
  pools.setAttribute('normal',new T.BufferAttribute(poolNormals,3));
  const water=new T.Mesh(pools,new T.MeshPhysicalMaterial({color:0x584e38,side:T.DoubleSide,roughness:.18,clearcoat:.9}));
  water.receiveShadow=true;parent.add(water);
  const ditchWood=[];
  for(const side of [-1,1]){
    for(let i=-32;i<=32;i++)if(Math.abs(i)>4&&(side!==1||i<9||i>16))ditchWood.push([i,-1.68,side*28.8]);
    for(let i=-27;i<=27;i++)if(Math.abs(i)>4)ditchWood.push([side*34.8,-1.68,i]);
  }
  const pointedTimber=new T.LatheGeometry([[0,0],[.112,.02],[.096,1.17],[.073,1.31],[0,1.59]].map(v=>new T.Vector2(...v)),7);
  const timberMaterial=end.clone();
  timberMaterial.vertexColors=true;
  const grain=[];
  const timberVertices=pointedTimber.attributes.position;
  for(let i=0;i<timberVertices.count;i++){
    const exposed=T.MathUtils.smoothstep(timberVertices.getY(i),1.13,1.31);
    grain.push(.72+.95*exposed,.68+.75*exposed,.62+.52*exposed);
  }
  pointedTimber.setAttribute('color',new T.Float32BufferAttribute(grain,3));
  const ditchPosts=new T.InstancedMesh(pointedTimber,timberMaterial,ditchWood.length);
  ditchWood.forEach(([x,y,z],i)=>{
    object.position.set(x,y,z);object.rotation.set(.12*Math.sin(i*3),i*.79,.19*Math.cos(i*2));
    object.scale.setScalar(.92+.12*Math.sin(i*5));object.updateMatrix();ditchPosts.setMatrixAt(i,object.matrix);
  });
  ditchPosts.castShadow=true;ditchPosts.receiveShadow=true;parent.add(ditchPosts);
  posts.castShadow=true;heads.castShadow=true;parent.add(posts,heads);
  let n=0;
  for(const x of [-25,-16,-9,9,16,25])for(const z of [-20,-15,-10,-5,6,11,16,21]){
    if(x===9&&z===-20)continue;
    if(x===-9&&(z===-5||z===-10))continue;
    tent(buildings,x,z,n++);obstacles.push(tentBounds(x,z));
  }
  tent(buildings,-8,-5,2,true);obstacles.push(tentBounds(-8,-5,1.65));
  batchBuildings(parent,buildings);
  for(let i=0;i<5;i++)block(parent,wood,-11+i*.7,.36,-2,.53,.71,.59);
  const handlePack=packBench(parent);updateLife=campLife(parent);
  // Four corner towers and one platform at each of the four gates.
  const lookoutPosts=new Map([
    [15,[30,24,.76]],[16,[-30,-24,-2.4]],[17,[3.54,-25,2.85]],
    [27,[-30,24,-.76]],[28,[30,-24,2.4]],[29,[-3.54,25,.12]],
    [30,[-31,3.54,-1.58]],[31,[31,-3.54,1.58]]
  ]);
  for(const x of [-1.82,1.82])for(const z of [-25.9,25.9])obstacles.push([x-1.72,x+1.72,z-1.72,z+1.72]);
  const routes=scheduleCampWalks(obstacles,[...Array(15).keys(),20]);
  const people=Array.from({length:32},(_,i)=>{
    const atMeal=i===21||i===22;
    const role=atMeal?'meal':lookoutPosts.has(i)?'lookout':i===18||i===19?'excavation':[2,6,11,14].includes(i)?'errand':false;
    const soldier=texturedLegionary(i,false,role,true)||legionary(i);
    soldier.route=routes.get(i);
    if(role==='excavation'&&soldier.grip)soldier.dig=ditchWork(soldier);
    if(atMeal&&soldier.grip){
      const cup=new T.Group();soldier.grip.add(cup);cup.position.set(.043,-.042,0);
      if(i===21&&soldier.mealRig)soldier.sip=drinkGesture(soldier,cup);
      const clay=standard(i===21?0x9e6249:0x78533b);
      const profile=[[.029,0],[.049,.022],[.059,.079],[.061,.085],[.054,.085],[.049,.065],[.027,.012]];
      piece(cup,new T.LatheGeometry(profile.map(pair=>new T.Vector2(...pair)),24),clay,0,0,0,1,1,1);
    }
    soldier.root.traverse(o=>{if(o.isMesh){o.castShadow=o.visible&&(o.isSkinnedMesh||o.geometry.attributes.position.count>400);o.receiveShadow=true;}});parent.add(soldier.root);
    return soldier;
  });
  return (time)=>{
    breeze.value=time;handlePack(time);updateLife(time,streetNight);
    nightLamps.forEach(({light,flame},i)=>{
      const burn=1+.087*Math.sin(7.3*time+3*i)+.055*Math.sin(11.7*time+2*i);
      light.intensity=9.5*streetNight*burn;
      flame.scale.y=.054*burn;
      flame.material.color.setRGB(7.8,3.1,.54).multiplyScalar(burn);
    });
    streetTime=time;updateStreet?.(time,Boolean(winterCover.value),streetNight);
    people.forEach((soldier,i)=>{
      if(lookoutPosts.has(i)){
        const post=lookoutPosts.get(i);
        const scan=Math.sin(time*.19+i);
        soldier.root.position.set(post[0]+.37*Math.sin(post[2]),3.975,post[1]+.37*Math.cos(post[2]));
        soldier.root.rotation.y=post[2]+.32*scan;
        soldier.update?.(time,i);soldier.root.getObjectByName('head')?.rotateY(.29*Math.sin(time*.31+i));
        return;
      }
      if(i===18||i===19){
        soldier.root.position.set(i===18?11.3:14.3,-1.695,28.75);
        soldier.root.rotation.y=i===18?1.52:-1.49;
        soldier.dig?.(time,i===18?0:2.9);return;
      }
      if(i===21||i===22){
        const serving=i===21;
        soldier.root.position.set(serving?-6.06:-4.66,0,serving?-17.11:-18.03);
        soldier.root.rotation.y=(serving?1.84:-.72)+.045*Math.sin(time*.55+i);
        const clock=time%11,ease=(a,b)=>T.MathUtils.smoothstep(clock,a,b);
        const glance=ease(.3,1.2)-ease(2.3,3.4),lift=ease(1.5,3.3)-ease(5.4,7.4);
        soldier.update?.(time,i);
        const head=soldier.root.getObjectByName('head');
        if(head){head.rotateX(serving?.13*glance:-.045*lift);head.rotateY(serving?.042*glance:.20*lift);}
        soldier.sip?.(lift,ease(3.2,4.15)-ease(4.9,5.8));return;
      }
      if(i>=23){
        soldier.root.position.set(i%2?1.82:-1.82,0,i<25?-25.9:25.9);
        const attention=Math.sin((time+i*3)*.29);
        soldier.root.rotation.y=(i<25?Math.PI:0)+(i%2?1:-1)*(.16+.12*attention);
        if(soldier.update)soldier.update(time,i);else animateSoldier(soldier,time,i);
        soldier.root.getObjectByName('head')?.rotateY(.23*attention);
        return;
      }
      const route=soldier.route.sample(time);
      soldier.root.position.set(route.x,0,route.z);soldier.root.rotation.y=route.yaw;
      const strideScale=.90+.035*(i%7);
      if(soldier.update)soldier.update(time,i,route.speed>0,route.speed,route.walked,strideScale);
      else animateSoldier(soldier,time,i,route.speed>0);

    });
  };
}
