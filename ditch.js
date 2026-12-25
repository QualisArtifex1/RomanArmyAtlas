import {relief} from './soil.js';
import * as T from 'three';

export function meadowHeight(x,z){
  const edge=Math.max(Math.abs(x)-31,Math.abs(z)-25);
  const rise=T.MathUtils.smoothstep(edge,7,48);
  return rise*(4.3+3.25*Math.sin(x*.053+z*.031)+2.23*Math.sin(z*.083-x*.022)+.81*Math.cos(x*.138+z*.071));
}

// A continuous earth surface includes the sloping ditch faces and the four gate crossings.
export function campGround(){
  const axes=half=>[...new Set([...[-1,1].flatMap(sign=>[-2.25,-.7,0,.7,1.45,3.45,4.05].map(d=>sign*(half+d))),...Array.from({length:half*6+1},(_,i)=>(i-half*3)/3),
    ...Array.from({length:81},(_,i)=>(i-40)*.05),
    ...Array.from({length:101},(_,i)=>(i-50)*10),-500,-half-6,-half-3.8,-half-2.25,-half-1.45,-4.1,-3.15,0,3.15,4.1,half+1.45,half+2.25,half+3.8,half+6,500])].sort((a,b)=>a-b);
  const xs=axes(31),zs=axes(25),verts=[],uv=[],indices=[];
  for(let j=0;j<zs.length;j++)for(let i=0;i<xs.length;i++){
    const x=xs[i],z=zs[j],r=Math.max(Math.abs(x)-31,Math.abs(z)-25);
    const bridge=T.MathUtils.smoothstep(Math.min(Math.abs(x),Math.abs(z)),3.15,4.1);
    const depth=Math.min(T.MathUtils.clamp((r-1.45)/2,0,1),T.MathUtils.clamp((6-r)/1.95,0,1));
    const bank=Math.min(T.MathUtils.smoothstep(r,-2.25,-.7),1-T.MathUtils.smoothstep(r,.7,2.12));
    verts.push(x,-z,meadowHeight(x,z)+relief(x,z)+(1.02*bank-1.65*depth)*bridge);
    uv.push(.5+x/1000,.5-z/1000);
    if(i&&j){const k=j*xs.length+i;indices.push(k-xs.length-1,k-1,k-xs.length,k-xs.length,k-1,k);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
