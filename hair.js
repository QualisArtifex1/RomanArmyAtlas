import * as T from 'three';

const bottom=.112, top=.325, turn=Math.PI*2;
const hairline=[[0,.238],[.32,.241],[.60,.242],[.87,.235],[1.05,.228],[1.18,.215],[1.28,.208],[1.36,.191],[1.45,.184],[1.51,.201],[1.66,.208],[1.90,.209],[2.04,.199],[2.14,.165],[2.36,.151],[2.72,.135],[Math.PI,.134]];
const scalpGeometry=new WeakMap();
let sharedMaterial;

function edgeAt(angle){
  const a=Math.min(Math.PI,Math.abs(angle));
  const i=hairline.findIndex(k=>k[0]>=a);
  if(i<=0)return hairline[0][1];
  const [x,y]=hairline[i-1],[end,h]=hairline[i];
  return T.MathUtils.lerp(y,h,T.MathUtils.smoothstep(a,x,end));
}

function cropMaterial(){
  if(sharedMaterial)return sharedMaterial;
  const texture=new T.TextureLoader().load(new URL('./assets/materials/cropped-hair.webp',import.meta.url).href);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=T.RepeatWrapping;texture.anisotropy=8;
  sharedMaterial=new T.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.00020,roughness:.95,alphaTest:.016,transparent:true,depthWrite:false});
  sharedMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float strandLength;varying float fringe;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fringe=strandLength;');
    shader.fragmentShader='varying float fringe;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
      float u=vMapUv.x;
      float strandPhase=u*5300.0+vMapUv.y*152.0+1.8*sin(u*440.0);
      float wisp=sin(strandPhase)*.00085+sin(u*290.0)*.0013+sin(u*611.0+1.0)*.0006;
      float fade=smoothstep(-.0018,.0067,fringe+wisp);
      diffuseColor.a*=fade;
      #include <alphatest_fragment>`);

  };
  sharedMaterial.alphaToCoverage=true;
  return sharedMaterial;
}

// Project the crop onto the character's own scalp. Geometry stays in head-local space.
export function shortHair(skin,offset){
  let geometry=scalpGeometry.get(skin);
  if(!geometry){
    const p=skin.attributes.position,n=skin.attributes.normal,idx=skin.index;
    const verts=[],normals=[],uv=[],lengths=[];
    const count=idx?idx.count:p.count;
    for(let i=0;i<count;i+=3){
      const ids=[0,1,2].map(j=>idx?idx.getX(i+j):i+j);
      if(ids.every(j=>p.getY(j)-offset.y<bottom)||ids.some(j=>Math.abs(p.getX(j)-offset.x)>.112))continue;
      const angles=ids.map(j=>Math.atan2(p.getX(j)-offset.x,p.getZ(j)-offset.z-.013));
      const levels=ids.map(j=>p.getY(j)-offset.y);
      if(ids.every((_,k)=>levels[k]<edgeAt(angles[k])-.020))continue;
      const wraps=Math.max(...angles)-Math.min(...angles)>Math.PI;
      ids.forEach((j,k)=>{
        const angle=angles[k],h=levels[k],nx=n.getX(j),ny=n.getY(j),nz=n.getZ(j);
        const lift=.00043+.00165*T.MathUtils.smoothstep(h-edgeAt(angle),-.002,.024);
        verts.push(p.getX(j)-offset.x+nx*lift,h+ny*lift,p.getZ(j)-offset.z+nz*lift);
        const hairlineBreak=.0032*Math.sin(angle*15+.6)+.0018*Math.sin(angle*32-.4)+.0013*Math.cos(angle*53);
        lengths.push(h-edgeAt(angle)-hairlineBreak);
        normals.push(nx,ny,nz);
        uv.push((angle+(wraps&&angle<0?turn:0))/turn+.5,(.57+.37*(h-bottom)/(top-bottom)));
      });
    }
    geometry=new T.BufferGeometry();
    geometry.setAttribute('strandLength',new T.Float32BufferAttribute(lengths,1));
    geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));scalpGeometry.set(skin,geometry);
  }
  const hair=new T.Mesh(geometry,cropMaterial());
  hair.name='Close-cropped chestnut hair';hair.receiveShadow=true;return hair;
}
