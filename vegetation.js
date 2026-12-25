import {sway} from './wind.js';
import {photoMap} from './materials.js?v=finish13';
import * as T from 'three';
import {claimModel} from './camp-assets.js';
import {meadowHeight} from './ditch.js?v=soil32';

export function plantLandscape(parent,winter){
  firGroves(parent,winter);
  pasture(parent,winter);
  const specifications=[
    ['meadow-grass',3300,.19,.66,6.1,25],
    ['scrub',345,.42,2.16,7.6,34],
    ['boulders',79,.26,1.40,6.8,79],
    ['woodland',100,5.8,14.3,10,52]
  ];
  for(const [file,count,minHeight,maxHeight,minEdge,maxEdge] of specifications){
    claimModel(file+'.glb').then(({scene})=>{
      const variants=scene.children;
      let seed=321+count;
      const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
      const placements=variants.map(()=>[]);
      for(let i=0;i<count;){
        const x=(rand()-.5)*(62+maxEdge*2),z=(rand()-.5)*(50+maxEdge*2);
        const edge=Math.max(Math.abs(x)-31,Math.abs(z)-25);
        const patch=Math.sin(x*.12+z*.04)+Math.cos(z*.17-x*.08);
        if(edge<minEdge||edge>maxEdge||rand()>(.49+.32*patch))continue;
        if(Math.min(Math.abs(x),Math.abs(z))<2.8&&edge<19)continue;
        placements[i%variants.length].push([x,z,minHeight+(rand()*.79+.105*(patch+2))*(maxHeight-minHeight),rand()*Math.PI*2,.83+rand()*.25]);
        i++;
      }
      variants.forEach((variant,k)=>{
        variant.position.set(0,0,0);variant.updateMatrixWorld(true);
        const bounds=new T.Box3().setFromObject(variant),height=bounds.max.y-bounds.min.y;
        const obj=new T.Object3D(),tone=new T.Color();
        variant.traverse(source=>{
          if(!source.isMesh)return;
          const material=source.material.clone();
          if(file==='woodland'&&material.name.includes('leaves'))material.color.setHex(0x91a966);
          material.onBeforeCompile=shader=>{
            shader.uniforms.winter=winter;
            shader.vertexShader='varying float snowFace;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nsnowFace=(instanceMatrix*vec4(objectNormal,0.)).y / max(.001,length((instanceMatrix*vec4(objectNormal,0.)).xyz));');
            shader.fragmentShader='varying float snowFace;uniform float winter;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
              diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.80,.84),winter*smoothstep(.28,.92,snowFace)*.82);`);
          };
          const leaf=material.name.includes('leaves'),grass=file==='meadow-grass';
          if(leaf||grass||file==='scrub'){
            material.alphaTest=leaf?.23:.29;material.side=T.DoubleSide;
            material.roughness=.87;
            if(material.map)material.map.anisotropy=4;
          }
          const geometry=source.geometry.clone().applyMatrix4(source.matrixWorld);
          const mesh=new T.InstancedMesh(geometry,material,placements[k].length);
          placements[k].forEach(([x,z,h,yaw,tint],i)=>{
            const scale=h/height;
            const foot=file==='boulders'?.16*h:0;
            obj.position.set(x,meadowHeight(x,z)-.045-bounds.min.y*scale-foot-(file==="woodland"?.017*h:0),z);
            const width=file==='woodland'?1.24+.27*Math.sin(13*yaw):1;
            obj.scale.set(scale*width,scale,scale*width);obj.rotation.y=yaw;obj.updateMatrix();
            mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,tone.setRGB(tint*(1+.21*Math.sin(x)),tint*.99,tint*(.86+.13*Math.cos(z))));
          });
          mesh.castShadow=file!=='meadow-grass';mesh.receiveShadow=true;
          if(grass||leaf||file==='scrub')sway(mesh,winter,grass?.20:leaf?.009:.052,grass?'grass':'leaf');
          parent.add(mesh);
        });
      });
    }).catch(error=>console.warn('Landscape asset unavailable',file,error));
  }
}

// Each spray follows the curve from the trunk toward the branch tip.
function firGroves(parent,winter){
  const positions=[],uv=[],indices=[];
  function branchPoint(radius,y,width,angle){
    positions.push(Math.sin(angle)*radius+Math.cos(angle)*width,y,Math.cos(angle)*radius-Math.sin(angle)*width);
  }
  for(let tier=0;tier<19;tier++){
    const height=.15+tier*.046,span=.275*(1-height)**.75;
    const n=9+(tier%3);
    for(let j=0;j<n;j++){
      const angle=(j/n+tier*.381)*Math.PI*2;
      const length=span*(.91+.21*Math.sin(j*31+tier));
      const start=positions.length/3;
      for(let k=0;k<4;k++){
        const u=k/3;
        for(let side=-1;side<=1;side++){
          const bend=length*(-.24*Math.sin(u*Math.PI)+(.31*height-.10+.08*Math.cos(j*19+tier))*u-.13*Math.abs(side)*u);
          branchPoint(length*u,height+bend+.019*Math.cos(j*7+tier)+.012*side*u*Math.sin(j+tier),side*length*(.39+.105*Math.sin(j*5.1+tier)),angle);
          uv.push((side+1)*.5,u);
        }
      }
      for(let k=0;k<3;k++)for(let j=0;j<2;j++){
        const a=start+k*3+j;indices.push(a,a+3,a+1,a+1,a+3,a+4);
      }
    }
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeVertexNormals();
  // Treat each bough as a mass of needles, smoothing light over its silhouette.
  const normal=geom.attributes.normal;
  for(let i=0;i<normal.count;i++){
    const v=new T.Vector3().fromBufferAttribute(normal,i);
    if(v.y<0)v.negate();
    const radial=new T.Vector3(positions[i*3],0,positions[i*3+2]).normalize();
    v.multiplyScalar(.38).addScaledVector(radial,.57);v.y+=.54;v.normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
  }
  // Overlap small sprays along a central bough, including secondary offshoots.
  const atlas=document.createElement('canvas');atlas.width=atlas.height=512;
  const pen=atlas.getContext('2d'),texture=new T.CanvasTexture(atlas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  new T.TextureLoader().load(new URL('./assets/materials/fir-sprays.webp',import.meta.url).href,t=>{
    for(let row=0;row<9;row++)for(const side of [-1,1]){
      const length=274-row*13;
      pen.save();pen.translate(256,510-row*45);pen.rotate(side*(.99-row*.064));
      pen.drawImage(t.image,-length*.45,-length,length*.9,length);pen.restore();
    }
    for(let row=0;row<4;row++)pen.drawImage(t.image,141,305-row*101,230,222);
    texture.needsUpdate=true;t.dispose();
  });
  const needles=new T.MeshStandardMaterial({map:texture,alphaTest:.33,roughness:.91,side:T.DoubleSide,color:0xabc6ae});
  const firs=new T.InstancedMesh(geom,needles,188);
  const bark=new T.MeshStandardMaterial({map:photoMap('fir-bark-albedo',true,[1,7]),color:0xab9981,roughness:.94});
  const trunk=new T.CylinderGeometry(.002,.015,1.025,18,15,true).translate(0,.4675,0);
  const pos=trunk.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),a=Math.atan2(z,x),h=pos.getY(i);
    const foot=Math.exp(-Math.max(0,h)*28);
    const flare=1+.07*Math.sin(7*a)+foot*(.52+1.37*Math.pow(.5+.5*Math.cos(6*a),3));
    pos.setXYZ(i,x*flare+.004*Math.sin(h*13),h,z*flare+.002*Math.sin(h*22));
  }
  trunk.computeVertexNormals();
  const trunks=new T.InstancedMesh(trunk,bark,188);
  const obj=new T.Object3D();let seed=982365;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const groves=[[-41,26],[-25,-47],[40,-30],[5,56],[-58,-10],[51,20],[29,-64],[-15,72],[35,46],[-46,-31],[-64,17],[66,-21],[13,-71]];
  for(let i=0;i<firs.count;i++){
    const [cx,cz]=groves[i%groves.length];
    const x=cx+(rand()-.5)*17,z=cz+(rand()-.5)*17,height=3.8+rand()**.78*10.8;
    if(Math.max(Math.abs(x)-31,Math.abs(z)-25)<8){i--;continue;}
    obj.position.set(x,meadowHeight(x,z)-.07,z);const spread=height*(.78+rand()*.51);obj.scale.set(spread,height,spread);
    obj.rotation.set((rand()-.5)*.06,rand()*6.28,(rand()-.5)*.06);obj.updateMatrix();
    firs.setColorAt(i,new T.Color().setRGB(.58+rand()*.44,.69+rand()*.33,.58+rand()*.34));trunks.setMatrixAt(i,obj.matrix);
    const gap=.065+.076*Math.cos(i*31);
    obj.position.add(new T.Vector3(0,gap*height,0).applyQuaternion(obj.quaternion));
    obj.scale.y*=1-gap;obj.updateMatrix();firs.setMatrixAt(i,obj.matrix);
  }
  firs.castShadow=true;sway(firs,winter,.0045,"needles");
  for(const mesh of [firs,trunks]){mesh.receiveShadow=true;mesh.castShadow=true;parent.add(mesh);}
}

// A patch spans several tussocks. Overlapping, curved ribbons keep the
// grass legible at grazing angles, with separate blades in the foreground.
function pasture(parent,winter){
  let seed=1432;
  const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const atlas=document.createElement('canvas');atlas.width=512;atlas.height=256;
  const c=atlas.getContext('2d');
  for(let i=0;i<485;i++){
    const x=42+r()*428,y=261+r()*10,tip=x+(r()-.42)*119;
    const h=(55+151*r()**1.45)*(.64+.36*Math.sin(Math.PI*x/512));
    const gold=r()<.18,tone=.58+.5*r(),w=1.4+r()*3.3;
    const color=(a,b,d)=>'rgb('+[a,b,d].map(k=>Math.floor(k*tone)).join(',')+')';
    const ramp=c.createLinearGradient(0,255,0,y-h);
    ramp.addColorStop(0,color(48,53,23));ramp.addColorStop(.46,gold?color(166,144,73):color(117,137,55));
    ramp.addColorStop(1,gold?color(235,206,133):color(183,185,83));
    c.fillStyle=ramp;c.beginPath();c.moveTo(x-w,y);
    c.quadraticCurveTo(x-w,y-h*.77,tip,y-h);
    c.quadraticCurveTo(x+w,y-h*.77,x+w,y);c.fill();
    if(h>153&&i%5===0){
      c.fillStyle=color(225,196,126);
      for(let j=0;j<11;j++){
        c.beginPath();c.ellipse(tip+Math.sin(j*2.4)*2.4,y-h-j*1.77,1.15,3.6,j%2?.42:-.42,0,6.284);c.fill();
      }
    }
  }
  const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const coords=[],uv=[],normals=[],idx=[];
  for(let i=0;i<4;i++){
    const a=i*2.4,x=Math.cos(a),z=Math.sin(a),k=coords.length/3;
    for(let j=0;j<3;j++)for(let side of [-1,1]){
      const u=j*.5,w=side*.53;
      coords.push(w*x-z*(.21+.096*u*u),.52*u,w*z+x*(.21+.096*u*u));
      uv.push((side+1)*.5,u);normals.push(-z*.24,.97,x*.24);
    }
    idx.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(idx);
  const mat=new T.MeshStandardMaterial({map:tex,side:T.DoubleSide,alphaTest:.38,roughness:1});
  const mesh=new T.InstancedMesh(geometry,mat,13200),o=new T.Object3D(),tone=new T.Color();
  let n=0;
  for(let j=0;j<25000&&n<mesh.count;j++){
    const x=(r()-.5)*107,z=(r()-.5)*96;
    const edge=Math.max(Math.abs(x)-31,Math.abs(z)-25);
    if(edge<6.15||Math.min(Math.abs(x),Math.abs(z))<3.2+r()*.8)continue;
    const drift=Math.sin(.68*x+.21*z)*Math.cos(.53*z)+.57*Math.sin(x*.24-.19*z);
    if(r()>.87+.22*drift)continue;
    const h=(.85+.34*drift)*(.6+r()*.68);
    o.position.set(x,meadowHeight(x,z)-.115,z);o.rotation.y=r()*6.28;
    o.scale.set(1.1,h,1.1);o.updateMatrix();mesh.setMatrixAt(n,o.matrix);
    mesh.setColorAt(n++,tone.setRGB(.74+r()*.3+.12*drift,.82+r()*.18,.68+r()*.26));
  }
  mesh.count=n;mesh.receiveShadow=true;sway(mesh,winter,.21,'grass');parent.add(mesh);
}
