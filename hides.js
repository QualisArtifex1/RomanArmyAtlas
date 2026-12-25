import * as T from 'three';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {mappedSurface,photoMap} from './materials.js?v=finish13';

const pi=Math.PI, sin=Math.sin, cos=Math.cos;
const bell=x=>Math.exp(-x*x);
const snow={value:0};
export function setRoofWinter(cold){snow.value=cold?1:0}

// Coordinates on the hides are measured in panels. Use the same scale on
// the small shelters and on the furnished tent, including the reverse faces.
export function leatherFinish(material,panels=true){
  material.side=T.DoubleSide;
  material.customProgramCacheKey=()=>panels?'sewn-hide':'end-hide';
  material.onBeforeCompile=s=>{
    s.uniforms.roofSnow=snow;s.uniforms.laidSnow={value:photoMap('snow_02-albedo',true)};
    s.vertexShader='varying vec3 clothPoint;\n'+s.vertexShader.replace('#include <worldpos_vertex>',`
      #include <worldpos_vertex>
      vec4 shelter=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        shelter=instanceMatrix*shelter;
      #endif
      clothPoint=(modelMatrix*shelter).xyz;`);
    s.fragmentShader=`varying vec3 clothPoint;
      uniform float roofSnow;
      uniform sampler2D laidSnow;
      float hideHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      \n`+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 uvH=vMapUv;
      vec2 stainUV=clothPoint.xz+vec2(.23,.54)*clothPoint.y;
      float grainH=texture2D(map,stainUV*.27).r;
      float spots=texture2D(map,stainUV*1.79).g;
      float age=texture2D(map,uvH*vec2(2.4,.39)+.1*stainUV).g;
      float footH=clothPoint.y+.13*(grainH-.5)+.14*(spots-.5);
      float mudH=1.-smoothstep(.015,.31,footH);
      float bleach=smoothstep(.38,2.14,clothPoint.y);
      vec2 edgeH=abs(fract(uvH+.5)-.5);
      vec2 aaH=max(vec2(.0001),fwidth(uvH));
      vec2 joinH=1.-smoothstep(vec2(.004),vec2(.013)+aaH,edgeH);
      vec2 lineH=1.-smoothstep(vec2(.0008),vec2(.0026)+aaH,abs(edgeH-.015));
      vec2 threadH=1.-smoothstep(vec2(.16),vec2(.34)+aaH.yx*30.,abs(fract(uvH.yx*41.)-.5));
      float stitchH=max(lineH.x*threadH.x,lineH.y*threadH.y);
      float nearH=1.-smoothstep(.018,.13,max(aaH.x,aaH.y));
      float patchH=hideHash(floor(uvH)+.63);
      diffuseColor.rgb*=vec3(.73,.65,.56)+vec3(.38,.39,.42)*grainH+.23*spots+.16*age;
      diffuseColor.rgb*=mix(vec3(.46,.32,.21),vec3(1.),1.-mudH*.89);
      diffuseColor.rgb*=.83+.23*bleach;
      vec2 innerH=clothPoint.xz-vec2(9.,-20.);
      float rearH=1.-smoothstep(-1.93,-1.73,innerH.y);
      float wallH=1.-smoothstep(1.935,2.05,max(abs(innerH.x),abs(innerH.y)));
      float poleH=1.-smoothstep(.02,.13,abs(innerH.x));
      diffuseColor.rgb*=1.-wallH*rearH*(.34+.21*poleH+.25*(1.-smoothstep(.12,.91,clothPoint.y)));
      float rainH=texture2D(map,vec2(stainUV.x*4.8+stainUV.y*1.1,clothPoint.y*.47)).r;
      diffuseColor.rgb*=.92+.25*rainH;
      diffuseColor.rgb*=1.-.11*smoothstep(.50,.76,spots+age*.26);
      ${panels?`
        diffuseColor.rgb*=mix(vec3(.84,.76,.66),vec3(1.1,1.065,1.01),patchH);
        diffuseColor.rgb*=1.-.52*max(joinH.x,joinH.y)*nearH;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.211,.111),.64*stitchH*(1.-smoothstep(.002,.026,max(aaH.x,aaH.y))));
      `:''}
      vec3 faceH=normalize(cross(dFdx(clothPoint),dFdy(clothPoint)));
      float upH=smoothstep(.13,.75,faceH.y);
      float crustH=texture2D(laidSnow,stainUV*.43).r;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.79,.85)*(.64+.42*crustH),roofSnow*upH*smoothstep(.04,.75,crustH+grainH*.24));
      `);
  };
  return material;
}

// Shape the entire skin before splitting it at the sewn boundaries.
// Pleats fan out from the tie points. Both end walls share the roof edge.
export function roofPoint(side,u,v,w,h,d,eave,sag,seed){
  const a=sin(pi*u),b=sin(pi*v),y=h*(1-u)+eave*u;
  const tension=b*a;
  const seam=bell(sin(3*pi*u)*6)+bell(sin((d>1.5?5:3)*pi*v)*6);
  const ripple=sin(v*26+2.6*u+seed+sin(6*u))+.32*sin(v*53-u*5+seed);
  const creases=sin(39*(v-.5)*(u+.42)+seed*.54)*u*u;
  const folds=tension*(.035*ripple+.046*creases+.010*seam);
  const scallop=sin(2*pi*v)**2*u**4;
  return [side*(w*u-.038*a*b+folds-.035*scallop),y-sag*a*b-.034*b*(1-u)+folds+.045*scallop,d*(2*v-1)];
}
function surface(nx,ny,at,uv){
  const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position;
  for(let k=0;k<p.count;k++){
    const u=p.getX(k)+.5,v=p.getY(k)+.5;
    p.setXYZ(k,...at(u,v));g.attributes.uv.setXY(k,...uv(u,v));
  }
  g.computeVertexNormals();return g.toNonIndexed();
}
const skins=[0xc7a178,0xb88b60,0xd4af86,0xc09970].map(color=>
  leatherFinish(mappedSurface(new T.MeshStandardMaterial({color,roughness:.84}),'hide',{strength:.93})));
const welt=mappedSurface(new T.MeshStandardMaterial({color:0x835630,roughness:.81}),'leather',{strength:.48});
const hemp=mappedSurface(new T.MeshStandardMaterial({color:0xb59768,roughness:.96}),'linen',{strength:.6});
const shelters=new Map();
function shelter(k){
  const cloth=[],edges=[],lines=[],w=1.43,h=1.84,d=1.07;
  const opening=[.095,.68,.33,.98,.48,.16][k],sag=.085+.018*k;
  const tube=(list,point,r,n=22)=>{
    const points=Array.from({length:n+1},(_,j)=>new T.Vector3(...point(j/n)));
    list.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),n,r,5,false).toNonIndexed());
  };
  for(const side of [-1,1]){
    const top=(u,v)=>roofPoint(side,u,v,w,h,d,-.018,sag,k+side);
    cloth.push(surface(24,30,top,(u,v)=>[3*u,3*v]));
    for(const v of [0,1])tube(edges,u=>top(u,v),.012);
    tube(edges,v=>top(1,v),.014);
    for(const front of [-1,1]){
      const door=(u,v)=>{
        const rim=top(v,front===1?1:0),gap=front===1?opening*v*(.84+.16*side*sin(k)+.17*sin(v*pi)):0;
        const x=gap*(1-u)+Math.abs(rim[0])*u;
        const draw=sin(pi*v)*(.52+.48*cos(pi*u));
        const fold=.032*sin(24*u+v*5+k)+.014*cos(41*u-3*v);
        return [side*x,rim[1]+.023*(1-u)*v+.01*sin(u*18)*v*(1-u),
          front*(d+draw*(.064+fold)+.035*(1-u)*v*(front===1?1:0)+.024*fold*v*u*(1-u))];
      };
      cloth.push(surface(14,18,door,(u,v)=>[side*u*v*2,v*2.5]));
      if(front===1)tube(edges,v=>door(0,v),.013);
      tube(edges,u=>door(u,1),.012);
    }
    for(const v of [0,.5,1]){
      const [x,y,z]=top(1,v);
      tube(lines,t=>[x+side*.292*t,y+.053+.026*t-.013*sin(t*pi),z+.09*t],.009,5);
    }
    tube(lines,t=>[side*1.67*t,h-.018-1.737*t-.045*sin(pi*t),d+.61*t],.011,14);
  }
  tube(edges,v=>[0,h-.034*sin(pi*v),d*(2*v-1)],.025);
  // Coiled hemp at each end of the ridge pole.
  for(const sign of [-1,1])tube(lines,t=>[.044*cos(t*pi*8),h-.055+.044*sin(t*pi*8),sign*(1.075+.061*t)],.007,36);
  const combine=parts=>{const geo=mergeGeometries(parts);parts.forEach(p=>p.dispose());return geo;};
  return [combine(cloth),combine(edges),combine(lines)];
}
export function pitchTent(g,i){
  const k=i%6;
  if(!shelters.has(k))shelters.set(k,shelter(k));
  const mats=[skins[i%4],welt,hemp];
  shelters.get(k).forEach((geometry,j)=>g.add(new T.Mesh(geometry,mats[j])));
  g.rotation.y=.034*sin(i*3.71);
  g.scale.y*=1+.037*cos(3.17*i);
}
