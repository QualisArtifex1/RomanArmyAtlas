import * as T from 'three';

// A tileable, honed stone surface. The coarse mineral bands and fine grains
// share coordinates so the relief follows the stone visible in the colour map.
function limestone() {
  const size=512, canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(size,size);
  let seed=517;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x*2*Math.PI/size,v=y*2*Math.PI/size;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grit=seed/4294967296;
    const beds=Math.sin(2*u+3*v+.8*Math.sin(3*u-v)+.5*Math.cos(u+2*v));
    const fine=Math.cos(11*u+17*v+4*beds);
    const tone=109+8*beds+3*fine+19*(grit-.5)-(grit>.987?26:0);
    pixels.data.set([tone+9,tone+4,tone-3,255],(y*size+x)*4);
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.002,roughness:.72});
}

export function exhibitBase(){
  const root=new T.Group(),stone=limestone();
  const bronze=new T.MeshStandardMaterial({color:0x95714a,metalness:.85,roughness:.36});
  // Revolve the moulding; planar UVs on the top keep the grain undistorted.
  const profile=[[.84,-.172],[.89,-.168],[.913,-.154],[.913,-.143],[.897,-.136],
    [.897,-.047],[.916,-.039],[.916,-.022],[.909,-.012],[.891,-.004]];
  const edge=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),128);
  const uv=edge.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*6,(edge.attributes.position.getY(i)+.172)*1.5);
  const side=new T.Mesh(edge,stone),top=new T.Mesh(new T.CircleGeometry(.891,128),stone);
  top.rotation.x=-Math.PI/2;top.position.y=-.004;
  const fillet=new T.Mesh(new T.CylinderGeometry(.898,.898,.008,128,1,true),bronze);
  fillet.position.y=-.116;
  for(const mesh of [side,top,fillet]){mesh.receiveShadow=true;mesh.castShadow=true;root.add(mesh);}
  // Feather the receiving floor into the studio sweep at any orbit angle.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),falloff=ctx.createRadialGradient(128,128,8,128,128,128);
  falloff.addColorStop(0,'white');falloff.addColorStop(.34,'#ededed');falloff.addColorStop(.72,'#717171');falloff.addColorStop(1,'black');
  ctx.fillStyle=falloff;ctx.fillRect(0,0,256,256);
  const fade=new T.CanvasTexture(canvas);
  const floor=new T.Mesh(new T.PlaneGeometry(9,9),new T.MeshStandardMaterial({color:0x393a3c,roughness:.95,transparent:true,alphaMap:fade,depthWrite:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.173;floor.receiveShadow=true;floor.renderOrder=-2;root.add(floor);
  const contact=new T.Mesh(new T.PlaneGeometry(2.35,2.35),new T.MeshBasicMaterial({color:0x131315,alphaMap:fade,opacity:.64,transparent:true,depthWrite:false}));
  contact.position.y=-.172;contact.rotation.x=-Math.PI/2;contact.renderOrder=-1;root.add(contact);
  return root;
}
