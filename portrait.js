import * as T from 'three';
import {mappedSurface} from './materials.js?v=finish13';

const smooth=T.MathUtils.smoothstep;
const bell=(a,r)=>Math.exp(-(a*a)/(r*r));

// Work in millimetres in the scan's local frame. Leave the eye openings
// and temples unchanged so the separate lids and hair keep their registration.
export function sculptPortrait(head){
  const g=head.geometry,p=g.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000;
    const a=Math.abs(x+4),front=smooth(z,25,80);
    const jaw=bell(y-128,23)*smooth(z,-20,47);
    const chin=bell(y-113,13)*bell(a,25)*front;
    const cheek=bell(y-176,13)*bell(a-43,18)*front;
    const brow=bell(y-215,7)*bell(a-31,26)*front;
    const throat=1-smooth(y,42,110);
    const bridge=bell(a,9)*bell(y-181,18)*front;
    const hollow=bell(y-152,15)*bell(a-39,13)*front;
    p.setXYZ(i,(x+(x+4)*(.038*jaw+.25*throat+.012*cheek))/1000,
      (y-.65*chin-.53*brow)/1000,
      (z+chin+.85*brow+cheek-.6*hollow+.5*bridge+9*throat)/1000);
    const socket=bell(y-199,10)*bell(a-32,20)*front;
    const shadow=smooth(z,19,57)*smooth(y,78,103)*(1-smooth(y,115+.012*a*a,133+.012*a*a))*(1-smooth(y,160,185));
    const shade=(1-.21*shadow)*(1-.52*smooth(y,205,250))*(1-.27*socket-.2*brow)
      *(1-.42*throat-.25*bell(y-99,12)*front);
    colors.push(shade,shade*(1-.07*cheek),shade*(1-.09*cheek));
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const skin=head.material=head.material.clone();
  skin.vertexColors=true;
  skin.color.multiply(new T.Color(0xe9dacf));
  skin.roughness=.97;skin.envMapIntensity=.38;
  if(skin.normalMap)skin.normalScale.setScalar(.93);
  addWhiskers(head);
}

// Distribute tiny tapered hairs by surface area, following the jaw and brow.
// A single opaque mesh avoids alpha sorting when the viewer orbits the head.
function addWhiskers(head){
  let seed=1359;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const {index,attributes:{position:p}}=head.geometry;
  const triangle=new T.Triangle(),v=new T.Vector3(),n=new T.Vector3(),across=new T.Vector3();
  const vertices=[],colors=[];
  for(let i=0;i<(index?.count??p.count);i+=3){
    triangle.setFromAttributeAndIndices(p,index?index.getX(i):i,index?index.getX(i+1):i+1,index?index.getX(i+2):i+2);
    triangle.getNormal(n);
    const count=Math.floor(triangle.getArea()*2100000+rand());
    for(let k=0;k<count;k++){
      let u=rand(),w=rand();if(u+w>1){u=1-u;w=1-w;}
      v.copy(triangle.a).multiplyScalar(1-u-w).addScaledVector(triangle.b,u).addScaledVector(triangle.c,w);
      const x=v.x*1000+4,a=Math.abs(x),y=v.y*1000,z=v.z*1000;
      if(z<12||y<78||y>219)continue;
      const brow=bell(y-211-4*bell(a-39,16),3.4)*smooth(a,9,17)*(1-smooth(a,44,56))*smooth(z,65,87);
      const upper=bell(y-149+6*(a/23)**2,4.3)*(1-smooth(a,18,25))*smooth(z,89,98);
      const beard=(1-smooth(y,117+.012*a*a,126+.013*a*a))*smooth(z,17,45)
        *smooth(y,79,100)*(1-smooth(y,168,187))*(1-bell(y-135,8)*bell(a,24));
      if(rand()>Math.max(brow*.84,upper*.23,beard*.36))continue;
      const length=(.0006+.0015*rand())*(brow>.01?1.65:1);
      const width=.00008+rand()*.00014;
      across.set(n.z,0,-n.x).normalize().multiplyScalar(width);
      const tip=v.clone().addScaledVector(n,length*.53);
      tip.x+=length*((brow>.01?.95:.23)*Math.sign(x)+rand()*.45-.22);
      tip.y+=length*(brow>.01?.15:-.88);
      vertices.push(v.x-across.x,v.y,v.z-across.z,v.x+across.x,v.y,v.z+across.z,tip.x,tip.y,tip.z);
      const c=.024+rand()**4*.105;
      for(let j=0;j<3;j++)colors.push(c,c*.62,c*.39);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  const hairs=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.93}));
  hairs.name='stubble';head.add(hairs);
}

export function foldedCollar(parent){
  const cloth=mappedSurface(new T.MeshStandardMaterial({color:0x87352a,roughness:.95,side:T.DoubleSide}),'wool-cloth',{repeat:[4,1],strength:.34});
  const profile=[[.086,-.025],[.101,.001],[.103,.018],[.094,.026],[.098,.036],[.094,.045],[.081,.052],[.084,.059],[.079,.065],[.067,.068],[.057,.061],[.053,.038],[.051,-.014]];
  const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z);
    const fold=.004*Math.sin(3*a+36*y)+.002*Math.sin(7*a-18*y);
    p.setXYZ(i,x+fold*Math.sin(a),y-.018*Math.cos(a)+.008*Math.sin(a+37*y)+fold,z*.94+fold*Math.cos(a));
  }
  g.computeVertexNormals();
  const fabric=new T.Mesh(g,cloth);
  fabric.castShadow=fabric.receiveShadow=true;parent.add(fabric);
}
