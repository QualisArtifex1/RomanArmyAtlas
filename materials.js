import * as T from 'three';

const loader=new T.TextureLoader();
const maps=new Map();

export function photoMap(name,color=false,repeat=1){
  const [u,v]=Array.isArray(repeat)?repeat:[repeat,repeat];
  const key=[name,color,u,v].join(':');
  if(!maps.has(key)){
    const url=new URL('./assets/materials/'+name+'.jpg',import.meta.url);
    if(/^(wood|linen)-/.test(name))url.search='v=material13';
    const texture=loader.load(url.href);
    texture.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.repeat.set(u,v);
    texture.anisotropy=8;
    maps.set(key,texture);
  }
  return maps.get(key);
}

export function mappedSurface(material,name,{repeat=1,strength=1,albedo=true}={}){
  if(albedo)material.map=photoMap(name+'-albedo',true,repeat);
  material.normalMap=photoMap(name+'-normal',false,repeat);
  material.normalScale.setScalar(strength);
  material.roughnessMap=photoMap(name+'-roughness',false,repeat);
  material.bumpMap=null;
  return material;
}

// Place the lengthwise grain along the longest edge of each cut board.
// Use dimensions in metres so long rails and short ladder rungs share the same grain scale.
const timberUVCache=new WeakMap();
export function timberUV(source,sx,sy,sz){
  let shapes=timberUVCache.get(source);
  if(!shapes){shapes=new Map();timberUVCache.set(source,shapes);}
  const key=[sx,sy,sz].map(n=>n.toFixed(3)).join(':');
  if(shapes.has(key))return shapes.get(key);
  const g=source.clone(),pos=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
  const longitudinal=source.type==='CylinderGeometry'?1:[sx,sy,sz].indexOf(Math.max(sx,sy,sz));
  for(let i=0;i<pos.count;i++){
    const coord=[pos.getX(i)*sx,pos.getY(i)*sy,pos.getZ(i)*sz];
    if(source.type==='CylinderGeometry'){
      uv.setXY(i,uv.getX(i)*Math.PI*2*sx/.72,coord[1]/1.45);
    }else{
      const normal=[Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i))];
      const face=normal.indexOf(Math.max(...normal));
      const along=face===longitudinal?(face+1)%3:longitudinal;
      const across=3-face-along;
      uv.setXY(i,coord[across]/.72+.37,coord[along]/1.45+.18);
    }
  }
  shapes.set(key,g);return g;
}
