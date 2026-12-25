import {sway} from './wind.js';
import {meadowHeight} from './ditch.js?v=soil32';
import {campWear,groundY} from './soil.js';
import * as T from 'three';
import {photoMap,mappedSurface} from './materials.js?v=finish13';

export const winterCover={value:0},campMeadow={value:0};

export function fieldSurface(){
  const m=mappedSurface(new T.MeshStandardMaterial({color:0xdbcfba,roughness:.97}),'earth',{repeat:280,strength:.74});
  const stone=photoMap('path-albedo',true);
  const wear=campWear();
  m.onBeforeCompile=shader=>{
    shader.uniforms.wearMap={value:wear};
    shader.uniforms.winter=winterCover;
    shader.uniforms.meadow=campMeadow;
    shader.uniforms.upland={value:photoMap('upland-albedo',true)};
    shader.uniforms.turf={value:photoMap('grass_ground-albedo',true)};
    shader.uniforms.drift={value:photoMap('snow_02-albedo',true)};
    shader.uniforms.turfNormal={value:photoMap('grass_ground-normal')};
    shader.uniforms.driftNormal={value:photoMap('snow_02-normal')};
    shader.uniforms.pathTex={value:stone};
    shader.uniforms.pathNormal={value:photoMap('path-normal')};
    shader.uniforms.pathRoughness={value:photoMap('path-roughness')};
    shader.fragmentShader='uniform sampler2D wearMap,pathTex, pathNormal, pathRoughness, turf, upland, drift, turfNormal, driftNormal;uniform float winter,meadow;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 fieldUV=vMapUv;
      // Break up the close gravel tiling with larger, irregular patches of loam.
      vec3 soil=texture2D(map,mat2(.18,-.11,.11,.18)*fieldUV).rgb;
      float broad=clamp((soil.g-.28)*4.5+.38*sin(fieldUV.x*.59)*cos(fieldUV.y*.47),-1.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,soil,.26);
      vec2 rotated=mat2(.81,-.586,.586,.81)*fieldUV;
      vec3 gravel=texture2D(pathTex,rotated*1.46).rgb;
      float gravelMix=smoothstep(-.54,.73,broad)*.78;
      diffuseColor.rgb=mix(diffuseColor.rgb,gravel,gravelMix);
      vec2 metres=(fieldUV/280.-.5)*1000.;
      float edge=max(abs(metres.x)-31.,abs(metres.y)-25.);
      float verge=meadow*smoothstep(4.,9.,edge);
      float gatePath=(1.-smoothstep(1.8,3.3,min(abs(metres.x),abs(metres.y))+.47*sin(edge*.55)))*(1.-smoothstep(12.,27.,edge));
      float bankGrass=meadow*smoothstep(-2.4,-1.1,edge)*(1.-smoothstep(.9,2.,edge));
      float grassWeight=max(verge*(.96+.035*broad),bankGrass*.82)*(1.-gatePath);
      float meadowPatch=texture2D(upland,metres*.025).g;
      float inner=meadow*(1.-smoothstep(-4.,-1.,edge))*smoothstep(2.6,5.,min(abs(metres.x),abs(metres.y)));
      grassWeight=max(grassWeight,inner*.78*smoothstep(.17,.39,meadowPatch+.055*broad));
      vec2 footprintUV=metres*(30./2048.)+.5;
      float inside=meadow*(1.-smoothstep(1.,3.,edge));
      vec3 useMap=texture2D(wearMap,footprintUV).rgb*inside;
      float nearRoad=min(abs(metres.x),abs(metres.y));
      vec2 along=metres.yx;
      vec2 crossing=metres+.065*sin(along*.72)+.10*sin(along*.25)+.019*sin(2.8*along);
      vec2 rutDist=abs(abs(crossing)-.755-.025*sin(along*1.35));
      float track=min(rutDist.x,rutDist.y);
      float worn=inside*(1.-smoothstep(1.45,2.62,nearRoad+.5*(gravel.r-.28)+.30*broad));
      float run=metres.x+metres.y;
      float breaks=clamp(.49+.22*sin(run*1.7)+.17*sin(run*3.411)+.62*(gravel.g-.18),.07,.98);
      float depression=worn*breaks*(1.-smoothstep(.018,.176,track+.058*(soil.g-.23)));
      float lip=worn*breaks*exp(-pow(abs(track-.16)*16.,2.));
      float traffic=max(worn,useMap.g);
      grassWeight*=1.-max(traffic,useMap.r);
      vec2 detailUV=fieldUV*.82;
      vec3 grassColor=texture2D(turf,detailUV).rgb;
      grassColor=mix(grassColor,texture2D(upland,metres*.041).rgb,.70)*vec3(.73,1.16,.73);
      grassColor*=.81+.66*meadowPatch;
      diffuseColor.rgb=mix(diffuseColor.rgb,grassColor,grassWeight);
      vec3 fine=texture2D(pathTex,fieldUV*1.06+soil.rg*.055).rgb;
      float damp=smoothstep(.60,1.03,.16-.26*broad+.31*meadowPatch+.55*depression+.16*sin(run*1.13)+.24*soil.r)*traffic;
      vec3 dirt=mix(fine*vec3(.93,.81,.67),soil*vec3(.92,.77,.56),.31+.19*broad);
      dirt=mix(dirt,vec3(.27,.184,.106),.32+.20*gravel.r);
      diffuseColor.rgb=mix(diffuseColor.rgb,dirt,traffic*.84);
      diffuseColor.rgb*=1.+.12*lip-.32*depression-.29*damp-.63*useMap.b;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.95,1.02,.85),inside*.46);
      float driftBreak=texture2D(drift,metres*.046+vec2(.19,.31)).r;
      float snowWeight=winter*smoothstep(-.82,.22,broad+.55*verge+.25*sin(metres.y*.35)+.65*(driftBreak-.4)-.48*gatePath);
      snowWeight=max(snowWeight,winter*inside*smoothstep(.28,.82,driftBreak+.28*(1.-traffic)));
      snowWeight*=1.-.78*traffic-.14*depression;
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(drift,detailUV*.86).rgb*vec3(.89,.95,1.),snowWeight*.96);
      diffuseColor.rgb*=1.-.72*useMap.r;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
      T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',`
        vec3 pebbleNormal=texture2D(pathNormal,rotated*1.46).xyz*2.0-1.0;
        pebbleNormal.xy=mat2(.81,.586,-.586,.81)*pebbleNormal.xy;
        mapN=normalize(mix(mapN,pebbleNormal,gravelMix));
        mapN=normalize(mix(mapN,texture2D(turfNormal,detailUV).xyz*2.-1.,grassWeight));
        mapN=normalize(mix(mapN,texture2D(driftNormal,detailUV*.86).xyz*2.-1.,snowWeight));
        mapN=normalize(mix(mapN,texture2D(pathNormal,fieldUV*1.06).xyz*2.-1.,traffic*.74));
        mapN.xy *= normalScale*(1.-.41*damp);`));
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      T.ShaderChunk.roughnessmap_fragment.replace('texelRoughness.g;', 'mix(texelRoughness.g,texture2D(pathRoughness,rotated*1.46).g,gravelMix); roughnessFactor=mix(roughnessFactor,clamp(roughnessFactor+.12,.86,.99)-.23*damp,inside);'));
  };
  return m;
}

export function groundDetails(parent){
  let state=382715;
  function rand(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;}
  const obj=new T.Object3D(),color=new T.Color();
  const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x766854,roughness:.98}),5300);
  const blade=new T.BufferGeometry();
  const blades=[],tones=[];
  for(let i=0;i<8;i++){
    const a=i*2.4,h=.17+.092*Math.sin(1+i*2.1),x=Math.cos(a),z=Math.sin(a);
    const point=(u,w)=>[x*(.021+.093*u*u)-z*w,h*u,z*(.021+.093*u*u)+x*w];
    for(const [u,w] of [[0,-.008],[0,.008],[.58,-.005],[.58,-.005],[0,.008],[.58,.005],[.58,-.005],[.58,.005],[1,0]]){
      blades.push(...point(u,w));tones.push(.31+u,.29+u,.2+.6*u);
    }
  }
  blade.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  blade.setAttribute('color',new T.Float32BufferAttribute(tones,3));blade.computeVertexNormals();
  const grass=new T.InstancedMesh(blade,new T.MeshStandardMaterial({vertexColors:true,color:0xabb757,roughness:.93,side:T.DoubleSide}),21000);
  let grassCount=0;
  for(let i=0;i<stones.count;i++){
    const x=(rand()-.5)*91,z=(rand()-.5)*78, size=.013+rand()**3*.078;
    const edge=Math.max(Math.abs(x)-31,Math.abs(z)-25);
    if(edge>1.45&&edge<6&&Math.min(Math.abs(x),Math.abs(z))>3.15){obj.scale.setScalar(0);obj.updateMatrix();stones.setMatrixAt(i,obj.matrix);continue;}
    const under=Math.abs(x-9)<1.92&&Math.abs(z+20)<1.98;
    const height=groundY(x,z);
    const lane=Math.min(Math.abs(x),Math.abs(z));
    obj.position.set(x,under?-1:height-.09*size,z);obj.rotation.set(rand()*.41,rand()*6,.14);
    obj.scale.set(size*(1+rand()),size*.51,size).multiplyScalar(lane<2.1?.46:1);obj.updateMatrix();stones.setMatrixAt(i,obj.matrix);
    stones.setColorAt(i,color.setScalar(.42+rand()*.52));
    if(edge> -2.25||lane<2.27+rand()*.52||grassCount+8>grass.count)continue;
    if(edge<0&&[-9,-16,-25,9,16,25].some(v=>Math.abs(x-v)<1.53)&&[-20,-15,-10,-5,6,11,16,21].some(v=>Math.abs(z-v)<1.18))continue;
    if(Math.abs(x-9)<2.1&&Math.abs(z+20)<2.1)continue;
    for(let j=0;j<8;j++){
      const px=x+(rand()-.5)*.51,pz=z+(rand()-.5)*.46;
      obj.position.set(px,groundY(px,pz)-.009,pz);
      obj.rotation.set(rand()*.3,rand()*6.28,rand()*.25);obj.scale.setScalar((.39+rand()*.68)*(.96+.32*Math.sin(x*1.9+z))*(lane<3.5?.55:1));
      obj.updateMatrix();grass.setMatrixAt(grassCount,obj.matrix);
      grass.setColorAt(grassCount++,color.setRGB(.52+rand()*.45+.19*Math.sin(x*1.78),.59+rand()*.27,.42+rand()*.23));
    }
  }
  grass.count=grassCount;sway(grass,winterCover,.19,"grass");verge(parent,rand);stones.receiveShadow=true;grass.receiveShadow=true;parent.add(stones,grass);
}

// Ribbed basal leaves, slender flowering spikes and small meadow daisies.
function verge(parent,random){
  for(const flowers of [false,true]){
    const points=[],colors=[],hue=new T.Color();
    function face(a,b,c,tint){
      points.push(...a,...b,...c);
      hue.setHex(tint);
      for(const f of [.57,.88,1])colors.push(hue.r*f,hue.g*f,hue.b*f);
    }
    for(let i=0;i<9;i++){
      const a=i*2.4,x=Math.cos(a),z=Math.sin(a),l=.065+.065*Math.sin(i*48)**2;
      const at=(u,w,y)=>[x*l*u-z*w,y,x*w+z*l*u];
      const root=at(0,0,0),mid=at(.52,0,.07),tip=at(1,0,.024+.065*Math.cos(i)**2);
      for(const d of [-1,1]){
        const side=at(.55,d*.016,.059);
        face(root,side,mid,0x708137);face(mid,side,tip,d===1?0x859849:0x718134);
      }
    }
    for(let i=0;i<3;i++){
      const x=Math.sin(i*7.8)*.065,z=Math.cos(i*7.8)*.07,h=.21+.054*i;
      const base=[0,0,0],top=[x,h,z];
      face(base,[x+.004,h,z],top,0x938338);face(base,[.004,0,0],[x+.004,h,z],0x919245);
      for(let j=0;j<(flowers?10:5);j++){
        const a=j*2.4,r=flowers?.021:.010,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
        const y=h+(flowers?.004*Math.sin(j):-.045+j*.008);
        face([x,y,z],[x+dx-dz*.3,y+(flowers?.006:.032),z+dz+dx*.3],[x+dx+dz*.3,y+(flowers?.005:.031),z+dz-dx*.3],flowers?0xfff5d9:0xd4b76c);
        if(flowers)face([x,h+.007,z],[x+dx*.32,h+.002,z+dz*.32],[x-dz*.32,h+.002,z+dx*.32],0xffbb24);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const patch=new T.InstancedMesh(geo,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.91,vertexColors:true}),flowers?520:1550);
    const o=new T.Object3D();let n=0;
    for(let i=0;i<1900&&n<patch.count;i++){
      const cx=(random()-.5)*81,cz=(random()-.5)*69;
      for(let j=0;j<6&&n<patch.count;j++){
        const x=cx+random()*1.4,z=cz+random()*1.4;
        const edge=Math.max(Math.abs(x)-31,Math.abs(z)-25),lane=Math.min(Math.abs(x),Math.abs(z));
        if(lane<2.82||edge>-.7&&edge<6.27||edge< -3.2&&lane>4.2)continue;
        if(Math.abs(z+17.6)<2.2&&Math.abs(x+5)<2.3)continue;
        const bank=T.MathUtils.smoothstep(edge,-2.25,-.7)*(1-T.MathUtils.smoothstep(edge,.7,2.12))*T.MathUtils.smoothstep(lane,3.15,4.1);
        o.position.set(x,groundY(x,z)+meadowHeight(x,z)+1.02*bank-.012,z);
        o.rotation.y=random()*6.28;o.scale.setScalar((.47+random()*.68)*(lane<4.2?.64:1));o.updateMatrix();
        patch.setMatrixAt(n++,o.matrix);
      }
    }
    patch.count=n;patch.receiveShadow=true;sway(patch,winterCover,.145,'grass');parent.add(patch);
    if(flowers)Object.defineProperty(patch,'visible',{get:()=>!winterCover.value});
  }
}
