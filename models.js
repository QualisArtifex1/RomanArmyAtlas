import * as T from 'three';
import {mappedSurface} from './materials.js?v=finish13';

const mat=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function surface(kind){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d'),img=ctx.createImageData(512,512);
  let seed=71871;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=(y*512+x)*4,u=x*Math.PI/256,v=y*Math.PI/256;
    const m=Math.sin(5*u+3*v)*Math.sin(4*v-6*u)*15+Math.cos(9*u-17*v)*5;
    const fiber=kind==='wood'?Math.sin(u*47+Math.cos(v)*.66+Math.sin(u*3+v*.2))*(6+5*Math.cos(3*u)):kind==='cloth'?((x%4)*4+(y%4)*4)-10:Math.cos(v*114+u*3)*3;
    const shade=191+m+fiber+(random()-.5)*(kind==='leather'?39:25);
    img.data.set([shade,shade*.95,shade*.87,255],i);
  }
  ctx.putImageData(img,0,0);
  if(kind==='metal'||kind==='leather'){
    ctx.lineWidth=.7;
    for(let i=0;i<480;i++){
      const x=random()*512,y=random()*512,l=random()*22+2;
      ctx.strokeStyle=i%2?'#f4e8d228':'#2b211c30';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l,y+l*(random()-.5)*.45);ctx.stroke();
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=8;
  return texture;
}
const grainMetal=surface('metal'),grainWood=surface('wood'),grainLeather=surface('leather'),grainFabric=surface('cloth');
function textured(color,roughness,metalness,map,bumpScale){
  const material=mat(color,roughness,metalness);
  Object.assign(material,{map,bumpMap:map,bumpScale,envMapIntensity:.86});
  return material;
}
const bronze=textured(0xb3935f,.40,.76,grainMetal,.009),iron=textured(0xa5a8a6,.36,.81,grainMetal,.004);
const dark=mat(0x201a15);
const leather=new T.MeshPhysicalMaterial({color:0x926e4e,roughness:.82,clearcoat:.16,clearcoatRoughness:.50});
const trim=textured(0xad8c59,.47,.65,grainMetal,.004),red=textured(0x8e412f,.94,0,grainFabric,.013);
const linen=textured(0xc1ac85,.92,0,grainFabric,.012),wood=textured(0x96704d,.79,0,grainWood,.01);
const edge=textured(0xc3b498,.62,.13,grainLeather,.006);
mappedSurface(bronze,'iron',{strength:.27,albedo:false});
mappedSurface(iron,'iron',{strength:.31,albedo:false});
mappedSurface(trim,'iron',{strength:.18,albedo:false});
mappedSurface(leather,'leather',{repeat:1.6,strength:.58});
mappedSurface(red,'wool-cloth',{repeat:2.8,strength:.48});
mappedSurface(linen,'linen',{repeat:2.8,strength:.72});
mappedSurface(wood,'wood',{strength:.62});
mappedSurface(edge,'leather',{albedo:false,strength:.82});
bronze.color.setHex(0xcfac79);bronze.roughness=.43;bronze.metalness=.94;
trim.color.setHex(0xd4b687);trim.roughness=.32;trim.metalness=.96;
iron.color.setHex(0xc5c5c0);iron.roughness=.38;iron.metalness=.95;
red.color.setHex(0xa34e38);leather.color.setHex(0xa6886d);wood.color.setHex(0xaa8c67);
const gripWrap=leather.clone();gripWrap.color.multiplyScalar(.62);gripWrap.roughness=.50;
const gripWood=wood.clone();gripWood.color.multiplyScalar(.68);gripWood.roughness=.60;
const skins=[0xa57355,0x875d42,0xb48263,0x694633].map(c=>mat(c,.76));
const box = new T.BoxGeometry(1,1,1);
const sphere = new T.SphereGeometry(1,26,18);
const tube = new T.CylinderGeometry(1,1,1,14);
const cone = new T.ConeGeometry(1,1,12);
const dome = new T.SphereGeometry(1,32,18,0,Math.PI*2,0,Math.PI*.53);
export function piece(parent,geometry,material,x,y,z,sx,sy,sz){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  mesh.scale.set(sx,sy,sz);
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
export const block=(p,m,x,y,z,a,b,c)=>piece(p,box,m,x,y,z,a,b,c);
const ell=(p,m,x,y,z,a,b,c)=>piece(p,sphere,m,x,y,z,a,b,c);
const rod=(p,m,x,y,z,a,b,c=a)=>piece(p,tube,m,x,y,z,a,b,c);
function group(parent,x=0,y=0,z=0){
  const node=new T.Group();node.position.set(x,y,z);parent?.add(node);return node;
}
function mailTexture(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#211f1c';ctx.fillRect(0,0,512,512);
  for(let r=-1;r<=41;r++)for(let c=-1;c<=32;c++){
    const x=c*16+(r%2)*8,y=r*12.8;
    ctx.beginPath();ctx.ellipse(x,y,7.7,5.1,r%2?.52:-.52,0,Math.PI*2);
    ctx.lineWidth=4;ctx.strokeStyle='#161511';ctx.stroke();
    ctx.beginPath();ctx.ellipse(x,y-1,7.4,5,r%2?.53:-.53,0,Math.PI*2);
    ctx.lineWidth=2.4;ctx.strokeStyle=(c+r)%4?'#92918a':'#6d6962';ctx.stroke();
    ctx.beginPath();ctx.ellipse(x,y-1,7.4,5,r%2?.53:-.53,3.55,5.3);
    ctx.lineWidth=.95;ctx.strokeStyle='#e0ded4';ctx.stroke();
  }
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=12;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
const mailMap=mailTexture();
const mail=textured(0xc2c0bc,.53,.64,mailMap,.004);
const mailProfile=[[.206,0],[.224,.035],[.215,.120],[.203,.235],[.216,.355],[.226,.445],[.225,.502],[.194,.54],[.12,.566],[.087,.578]];
const bodyShape=new T.LatheGeometry(mailProfile.map(p=>new T.Vector2(...p)),64);
const mailBacking=mat(0x2c2b27,.87,.12);
const ringMetal=mat(0xb8b4aa,.32,.93);
const ringGeo=new T.TorusGeometry(.0051,.00106,5,10);
const shoulderPanel={x:.121,y:.512,z:.020,a:.104,b:.104,c:.120};
let chainTemplate,torsoRings;
export function modeledMail(parent,fitted=false){
  if(!chainTemplate){
    const coordinates=[], color=new T.Color();
    const axis=new T.Vector3(0,0,1), normal=new T.Vector3(), object=new T.Object3D();
    for(let row=0,y=.005;y<.574;row++,y+=.0073){
      const i=mailProfile.findIndex(([,height])=>height>y);
      const [r1,y1]=mailProfile[i-1],[r2,y2]=mailProfile[i];
      const radius=T.MathUtils.lerp(r1,r2,(y-y1)/(y2-y1));
      const count=Math.max(14,Math.floor(radius*2*Math.PI*.80/.0082));
      for(let j=0;j<count;j++){
        const a=2*Math.PI*(j+(row%2)*.5)/count;
        const x=Math.sin(a),z=Math.cos(a);
        object.position.set((radius+.0012)*x,y,(radius*.62+.0014)*z);
        normal.set(x,(r1-r2)/(y2-y1)*.60,z/.62).normalize();
        object.quaternion.setFromUnitVectors(axis,normal);
        object.rotateY(row%2?.68:-.68);
        object.scale.set(1,.84,1);
        object.updateMatrix();
        coordinates.push(object.matrix.clone());
      }
    }
    torsoRings=coordinates.length;
    for(const side of [-1,1]){
      const {x,y,z,a,b,c}=shoulderPanel;
      const slant=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),side*.29);
      for(let row=1;row<39;row++){
        const polar=Math.PI*row/39,radius=Math.sin(polar);
        const count=Math.max(6,Math.round(radius*2*Math.PI*.109/.0085));
        for(let j=0;j<count;j++){
          const angle=2*Math.PI*(j+(row%2)*.5)/count, px=radius*Math.cos(angle),py=Math.cos(polar),pz=radius*Math.sin(angle);
          object.position.set(px*(a+.0014),py*(b+.0014),pz*(c+.0014)).applyQuaternion(slant);
          object.position.x+=side*x;object.position.y+=y;object.position.z+=z;
          normal.set(px/a,py/b,pz/c).normalize().applyQuaternion(slant);
          object.quaternion.setFromUnitVectors(axis,normal);
          object.rotateY(row%2?.68:-.68);
          object.scale.set(1,.86,1);object.updateMatrix();
          coordinates.push(object.matrix.clone());
        }
      }
    }
    chainTemplate=new T.InstancedMesh(ringGeo,ringMetal,coordinates.length);
    coordinates.forEach((matrix,index)=>{
      chainTemplate.setMatrixAt(index,matrix);
      const tint=.67+(index*149%101)/450;
      chainTemplate.setColorAt(index,color.setRGB(tint,tint*.98,tint*.94));
    });
    chainTemplate.receiveShadow=true;
  }
  const backing=piece(parent,bodyShape,mailBacking,0,0,0,1,1,.62);
  backing.scale.x=.998;backing.scale.z*=.998;
  const {x,y,z,a,b,c}=shoulderPanel;
  for(const side of [-1,1]){
    const panel=ell(parent,mailBacking,side*x,y,z,a,b,c);
    panel.rotation.z=side*.29;
  }
  const rings=chainTemplate.clone();
  if(fitted){
    // Shape the mail and its lining together, leaving the belt undisturbed.
    const chest=y=>Math.exp(-(((y-.424)/.105)**2));
    const waist=y=>Math.exp(-(((y-.235)/.065)**2));
    const shape=(x,y,z)=>[x*(1+.108*chest(y)-.045*waist(y)),y,z*(1+.075*chest(y)-.048*waist(y))+.005*chest(y)];
    const g=backing.geometry=backing.geometry.clone(),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const [x,y,z]=shape(p.getX(i),p.getY(i),.62*p.getZ(i));
      p.setXYZ(i,x,y,z/.62);
    }
    g.computeVertexNormals();
    const m=new T.Matrix4();
    for(let i=0;i<rings.count;i++){
      rings.getMatrixAt(i,m);
      const [x,y,z]=m.elements.slice(12,15);
      if(i<torsoRings)m.setPosition(...shape(x,y,z));
      rings.setMatrixAt(i,m);
    }
  }
  parent.add(rings);
}
function foldedCylinder(profile,folds,depth){
  const geometry=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),72);
  const vertices=geometry.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i),a=Math.atan2(x,z);
    const strength=depth*(.47+.53*Math.max(0,1-y/.65));
    const fac=1+strength*(.75*Math.sin(a*folds+y*5)+.25*Math.sin(a*(folds+4)-y*8));
    vertices.setXYZ(i,x*fac,y+.005*Math.cos(a*8+y*4),z*fac);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const clothShape=foldedCylinder([[.204,0],[.213,.033],[.184,.13],[.162,.24],[.164,.39],[.183,.54],[.185,.655],[.136,.700],[.073,.729]],12,.13);
const bindingGeo=new T.TorusGeometry(.072,.0045,8,48);bindingGeo.rotateX(Math.PI/2);
const sleeveShape=foldedCylinder([[.071,0],[.076,.038],[.091,.116],[.083,.141],[.035,.174]],8,.12);
export function tunic(p,natural=false,fitted=false,separateSkirt=false){
  const material=natural?linen:red;
  if(fitted&&separateSkirt)return;
  if(!separateSkirt)piece(p,clothShape,material,0,0,0,1,1,.64);
  piece(p,bindingGeo,material,0,.726,.010,1.14,1,.91);
  piece(p,bindingGeo,material,0,.736,.011,1.04,1,.87);
  const hem=foldedCylinder([[.204,0],[.206,.012],[.208,.022]],12,.13);
  if(!separateSkirt)piece(p,hem,material,0,-.001,0,1.007,1,.645);
  if(fitted){
    const collar=foldedCylinder([[.096,0],[.095,.021],[.095,.043],[.084,.055],[.079,.060],[.073,.055]],16,.06);
    piece(p,collar,material,0,.705,.019,1,1,.78);
    return;
  }
  for(const side of [-1,1]){
    const sleeve=piece(p,sleeveShape,material,side*.173,.507,.024,.92,1.27,1.07);
    sleeve.rotation.z=side*.48;
    ell(p,material,side*.153,.646,.012,.075,.059,.106);
  }
}
const fittedSleeve=foldedCylinder([[.092,0],[.101,.036],[.096,.081],[.085,.134],[.086,.145],[.080,.156],[.075,.154]],10,.10);
export function armSleeve(arm,natural){
  piece(arm,fittedSleeve,natural?linen:red,0,-.046,0,1,1.23,1.12);
}
function shieldGeometry(){
  const points=[],uv=[],indices=[];
  for(let r=0;r<=8;r++)for(let i=0;i<=48;i++){
    const theta=i/48*Math.PI*2,t=r/8,x=.34*t*Math.cos(theta),y=.59*t*Math.sin(theta);
    points.push(x,y,-x*x*.64);uv.push(x/.68+.5,y/1.18+.5);
    if(r&&i){const n=r*49+i;indices.push(n-50,n-49,n,n-50,n,n-1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
const shieldSurface=shieldGeometry();
const rimGeo=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:48},(_,i)=>{
  const a=i/48*Math.PI*2,x=.34*Math.cos(a);return new T.Vector3(x,.59*Math.sin(a),.009-x*x*.64);
}),true),64,.012,7,true);
const shieldPaint=textured(0xae5544,.84,0,grainLeather,.018);
mappedSurface(shieldPaint,'leather',{strength:.48,albedo:false});shieldPaint.side=T.DoubleSide;
function shieldFinish(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=1536;
  const ctx=canvas.getContext('2d');
  const lacquer=ctx.createRadialGradient(405,600,60,512,768,820);
  lacquer.addColorStop(0,'#944335');lacquer.addColorStop(.64,'#83382d');lacquer.addColorStop(1,'#572c24');
  ctx.fillStyle=lacquer;ctx.fillRect(0,0,1024,1536);
  ctx.save();ctx.translate(512,768);ctx.scale(495,744);
  for(const radius of [.925,.946]){
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.strokeStyle='#b28b58';ctx.lineWidth=.007;ctx.stroke();
  }
  for(const horizontal of [-1,1])for(const vertical of [-1,1]){
    ctx.save();ctx.scale(horizontal,vertical);
    // Individually tapered feathers share a sweeping root beside the boss.
    for(let j=0;j<9;j++){
      const t=j/8,rootX=.12+.23*t,rootY=.06+.22*t;
      const tipX=.84-.32*t*t,tipY=.13+.56*t;
      const path=new Path2D();
      path.moveTo(rootX,rootY);
      path.bezierCurveTo(rootX+.13,rootY+.085,tipX-.12,tipY+.024,tipX,tipY);
      path.bezierCurveTo(tipX-.13,tipY-.058,rootX+.15,rootY-.037,rootX,rootY);
      ctx.fillStyle=j%2?'#c4a069':'#cfad77';ctx.fill(path);
      ctx.strokeStyle='#804b32';ctx.lineWidth=.0033;ctx.stroke(path);
      ctx.beginPath();ctx.moveTo(rootX+.06,rootY+.012);
      ctx.quadraticCurveTo(tipX-.18,tipY-.025,tipX-.036,tipY-.011);
      ctx.strokeStyle='#ead1a1';ctx.lineWidth=.0028;ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(.073,.093);ctx.lineTo(.202,.356);
    ctx.lineTo(.135,.337);ctx.lineTo(.282,.695);ctx.lineTo(.081,.411);
    ctx.lineTo(.143,.425);ctx.closePath();ctx.fillStyle='#d7b276';ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  let seed=62934;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let i=0;i<1250;i++){
    const a=random()*Math.PI*2,r=.94+random()*.075;
    const x=512+496*r*Math.cos(a),y=768+745*r*Math.sin(a);
    ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI*.5);
    ctx.fillStyle=i%3?'#ba91706b':'#54382782';
    ctx.beginPath();ctx.ellipse(0,0,1+random()*4,.4+random()*1.8,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  for(let i=0;i<39000;i++){
    const x=random()*1024,y=random()*1536;
    ctx.fillStyle=i%3?'rgba(60,35,26,.23)':'rgba(205,169,115,.33)';
    ctx.fillRect(x,y,.6+random()*2,1+random()*4);
  }
  for(let i=0;i<220;i++){
    const x=random()*1024,y=random()*1536;
    ctx.strokeStyle='rgba(220,183,130,.3)';ctx.lineWidth=.5+random();
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*14-7,y+random()*40);ctx.stroke();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=12;
  return tex;
}
shieldPaint.map=shieldFinish();shieldPaint.color.setHex(0xf6e9d8);
const shieldBack=textured(0xb39269,.85,0,grainWood,.009);
mappedSurface(shieldBack,'wood',{strength:1});shieldBack.side=T.DoubleSide;
const plankSeam=mat(0x392a1c,.8);
const boss=new T.LatheGeometry([[.021,0],[.049,0],[.061,.007],[.058,.013],[.042,.027],[.034,.055],[.022,.069],[0,.075]].map(p=>new T.Vector2(...p)),40);
export function shield(p,carried=false){
  piece(p,shieldSurface,shieldPaint,0,0,0,1,1,1);
  piece(p,shieldSurface,shieldBack,0,0,-.016,1,1,1);
  piece(p,rimGeo,edge,0,0,0,1,1,1);
  ell(p,wood,0,0,.017,.027,.552,.016);
  const umbo=piece(p,boss,iron,0,0,.023,1,1,1);umbo.rotation.x=Math.PI/2;
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3;
    ell(p,iron,Math.cos(angle)*.054,Math.sin(angle)*.054,.034,.0048,.0048,.0028);
  }
  for(const x of [-.233,-.12,0,.12,.233]){
    const extent=.59*Math.sqrt(1-(x/.34)**2)-.012;
    block(p,plankSeam,x,0,-.018-x*x*.64,.0018,2*extent,.0015);
  }
  const radius=carried?.012:.018;
  const grip=rod(p,gripWood,0,0,-.123,radius,.214,radius);grip.rotation.z=Math.PI/2;
  const thong=new T.CatmullRomCurve3(Array.from({length:80},(_,i)=>{
    const u=i/79,angle=u*Math.PI*2*11;
    return new T.Vector3((u-.5)*.157,Math.sin(angle)*(radius+.001),-.123+Math.cos(angle)*(radius+.001));
  }));
  piece(p,new T.TubeGeometry(thong,180,carried?.002:.0035,5,false),gripWrap,0,0,0,1,1,1);
  for(const side of [-1,1]){
    if(carried){
      block(p,gripWood,side*.097,0,-.074,.025,.036,.118);
      block(p,iron,side*.097,0,-.027,.044,.089,.012);
      for(const y of [-.031,.031])ell(p,trim,side*.097,y,-.035,.005,.005,.003);
      const cap=rod(p,iron,side*.099,0,-.123,.017,.028,.017);cap.rotation.z=Math.PI/2;
      ell(p,iron,side*.113,0,-.123,.004,.017,.017);
    }else ell(p,leather,side*.105,0,-.074,.042,.028,.055);
    for(let i=0;i<48;i++){
      const a=(i+.5)/48*Math.PI,x=side*.319*Math.sin(a),y=.565*Math.cos(a);
      ell(p,trim,x,y,.012-x*x*.64,.0019,.0033,.0017);
    }

  }
}
function solidOutline(points,depth,bevel){
  const path=new T.Shape(points.map(p=>new T.Vector2(...p)));
  const geo=new T.ExtrudeGeometry(path,{depth,steps:1,bevelEnabled:true,bevelSegments:3,bevelThickness:bevel,bevelSize:bevel,curveSegments:16});
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)*4+.5,pos.getY(i)*4+.5);
  return geo;
}
const cheek=solidOutline([[-.027,.051],[.022,.048],[.035,.025],[.032,.001],[.028,-.026],[.013,-.071],[-.005,-.083],[-.026,-.066],[-.036,-.031],[-.039,.008]],.007,.004);
const cheekPositions=cheek.attributes.position;
for(let i=0;i<cheekPositions.count;i++){
  const x=cheekPositions.getX(i),y=cheekPositions.getY(i);
  cheekPositions.setZ(i,cheekPositions.getZ(i)+Math.max(0,1-Math.abs(x)*26)*(.011+.017*Math.max(0,-y/.09)));
}
cheek.computeVertexNormals();
const liner=new T.TorusGeometry(.116,.0056,9,64);liner.rotateX(Math.PI/2);
const cheekBronze=bronze.clone();cheekBronze.roughness=.48;cheekBronze.color.setHex(0xc6a475);
// Trace the inside from the crown down to the rim, then return up the exterior.
// LatheGeometry uses this winding for outward-facing triangles on the dome.
const shellProfile=[[0,.146],[.015,.144],[.033,.139],[.052,.131],[.070,.117],[.086,.100],[.101,.079],[.112,.055],[.119,.030],[.123,.004],[.125,-.019],[.124,-.025],[.122,-.027],[.119,-.025],[.119,-.018],[.117,.003],[.113,.028],[.107,.052],[.096,.076],[.081,.097],[.066,.113],[.049,.126],[.031,.135],[.014,.141],[0,.142]];
const bowl=new T.LatheGeometry(shellProfile.reverse().map(([r,h])=>new T.Vector2(r,h)),112);
// The brim opens onto an opaque liner, visible when the helmet is viewed from below.
const paddedInterior=new T.LatheGeometry([[0,.138],[.026,.133],[.058,.116],[.083,.091],[.100,.061],[.111,.025],[.115,-.008],[.115,-.021]].map(([r,h])=>new T.Vector2(r,h)),96);
const lining=leather.clone();lining.color.setHex(0x63503b);lining.side=T.DoubleSide;
const shellBronze=bronze.clone();
shellBronze.transparent=false;shellBronze.opacity=1;shellBronze.depthWrite=true;
shellBronze.roughness=.45;shellBronze.roughnessMap=null;
const filedRim=new T.TorusGeometry(.122,.0038,9,84);filedRim.rotateX(Math.PI/2);
const finial=new T.LatheGeometry([[.016,0],[.018,.005],[.014,.012],[.011,.017],[.016,.023],[.014,.028],[.006,.033],[0,.033]].map(p=>new T.Vector2(...p)),32);
export function helmet(p,fitted=false){
  piece(p,bowl,shellBronze,0,.007,0,1,1,1.08);
  piece(p,paddedInterior,lining,0,.007,0,1,1,1.08);
  piece(p,filedRim,trim,0,-.013,0,1,1,1.08);
  for(const h of [-.004,.003]){
    const bead=piece(p,filedRim,bronze,0,h,0,1,1,1.08);
    bead.scale.set(.986,.49,1.063);
  }
  piece(p,liner,leather,0,-.020,0,1,1,1.08);
  piece(p,finial,bronze,0,.151,0,1,1.13,1);
  if(fitted){
    const metal=bronze.clone();metal.side=T.DoubleSide;
    const verts=[],ids=[];
    for(let i=0;i<=40;i++){
      const a=(i/40-.5)*2.68;
      for(let j=0;j<=4;j++){
        const k=j/4*Math.cos(a);
        verts.push((.114+.044*k)*Math.sin(a),-.021-.029*k,-(.126+.062*k)*Math.cos(a));
        const v=i*5+j;if(i&&j)ids.push(v-6,v-1,v,v-6,v,v-5);
      }
    }
    const neckPlate=new T.BufferGeometry();
    neckPlate.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    neckPlate.setIndex(ids);neckPlate.computeVertexNormals();
    piece(p,neckPlate,metal,0,0,0,1,1,1);
  }else ell(p,bronze,0,-.044,-.086,.127,.009,.095).rotation.x=-.2;
  for(const s of [-1,1]){
    if(fitted){
      const guard=group(p,s*.098,-.074,.057);
      guard.rotation.set(.04,s*2.05,-s*.216,"ZXY");
      const plate=piece(guard,cheek,cheekBronze,0,0,0,s*1.04,1.16,.59);
      for(const [x,y] of [[-.021,.034],[.016,.034],[-.001,-.069]]){
        ell(guard,trim,s*x,y,.011,.0044,.0044,.0034);
      }
      rod(p,bronze,s*.112,-.030,.055,.0055,.060,.0055).rotation.x=Math.PI/2;
      const rivet=piece(guard,new T.TorusGeometry(.009,.0016,7,30),trim,0,-.066,.017,1,1,1);
      rivet.rotation.x=.22;
      continue;
    }
    const flap=piece(p,cheek,cheekBronze,s*.101,-.053,.029,s,1,1);
    flap.rotation.set(.08,s*1.30,s*.08);
    rod(p,bronze,s*.114,-.023,.029,.006,.046,.006).rotation.x=Math.PI/2;
    for(const z of [.013,.046])ell(p,trim,s*.120,-.032,z,.005,.005,.005);
  }
}
const shaftGeo=new T.LatheGeometry([[.008,-.96],[.011,-.91],[.013,-.63],[.016,.16],[.016,.415],[.012,.46]].map(p=>new T.Vector2(...p)),20);
// Preserve the timber grain scale along the unequal profile segments.
for(let i=0;i<shaftGeo.attributes.uv.count;i++){
  const uv=shaftGeo.attributes.uv;
  uv.setXY(i,uv.getX(i)*.38,(shaftGeo.attributes.position.getY(i)+.96)*1.22);
}
const shankGeo=new T.LatheGeometry([[.008,.43],[.008,.53],[.0045,.72],[.004,.98],[.011,.99],[0,1.045]].map(p=>new T.Vector2(...p)),8);
function bladeGeometry(){
  const profile=[[0,.035],[-.132,.031],[-.28,.029],[-.396,.034],[-.443,.026],[-.533,.00015]];
  const positions=[],uv=[],index=[];
  for(const [y,w] of profile){
    const thickness=.008*(1+y*.66);
    for(const [x,z] of [[-w,0],[-w*.65,thickness*.70],[0,thickness],[w*.65,thickness*.70],[w,0],[w*.65,-thickness*.70],[0,-thickness],[-w*.65,-thickness*.70]]){
      positions.push(x,y,z);
      uv.push((x/.075)+.5,-y/.55);
    }
  }
  const bevel=[];
  for(let row=0;row<profile.length-1;row++)for(let j=0;j<8;j++){
    const a=row*8+j,b=row*8+(j+1)%8,c=b+8,d=a+8;
    const faces=[0,3,4,7].includes(j)?bevel:index;
    faces.push(a,d,b,b,d,c);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(index.concat(bevel));
  g.addGroup(0,index.length,0);
  g.addGroup(index.length,bevel.length,1);
  g.computeVertexNormals();return g;
}
const blade=bladeGeometry().toNonIndexed();
blade.deleteAttribute('normal');blade.computeVertexNormals();
const bladeEdge=iron.clone();
bladeEdge.roughness=.23;bladeEdge.color.setHex(0xd4d2ca);

export function pilum(p){
  piece(p,shaftGeo,wood,0,0,0,1,1,1);
  piece(p,shankGeo,iron,0,0,0,1,1,1);
  rod(p,iron,0,.424,0,.018,.053,.018);
  for(const y of [.414,.435])ell(p,trim,.016,y,0,.005,.005,.005);
  rod(p,iron,0,-.936,0,.010,.056,.010);
}
export function neckline(parent){
  const loops=[[.095,.081,0],[.091,.080,.012],[.079,.069,.029],[.072,.065,.032]];
  const g=new T.LatheGeometry(loops.map(([radius,,y])=>new T.Vector2(radius,y)),64);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const [,depth]=loops[i%loops.length],r=loops[i%loops.length][0];
    const a=Math.atan2(p.getX(i),p.getZ(i));
    p.setZ(i,p.getZ(i)*depth/r);
    p.setY(i,p.getY(i)-.018*Math.cos(a)+.0025*Math.sin(a*5));
  }
  g.computeVertexNormals();
  piece(parent,g,red,0,0,0,1,1,1);
}
export function swordSuspension(mount,scabbard){
  const ends=[-1,1].map(side=>{
    const anchor=new T.Vector3(.012,.002,-side*.065);
    block(mount,leather,anchor.x,anchor.y,anchor.z,.009,.058,.019);
    ell(mount,bronze,anchor.x-.007,.013,anchor.z,.003,.004,.004);
    const strap=block(mount,leather,0,0,0,.007,1,.017);
    return {anchor,strap,ring:new T.Vector3(side*.048,-.111,0)};
  });
  const up=new T.Vector3(0,1,0),end=new T.Vector3(),dir=new T.Vector3();
  return ()=>{
    scabbard.updateMatrix();
    for(const {anchor,strap,ring} of ends){
      end.copy(ring).applyMatrix4(scabbard.matrix);dir.subVectors(end,anchor);
      strap.position.copy(anchor).lerp(end,.5);strap.scale.y=dir.length();
      strap.quaternion.setFromUnitVectors(up,dir.normalize());
    }
  };
}
export function sword(p,sheathed=false,caseOnly=false){
  if(sheathed){
    const cover=solidOutline([[-.040,0],[.04,0],[.041,-.36],[.024,-.506],[0,-.54],[-.026,-.50],[-.041,-.36]],.023,.008);
    piece(p,cover,leather,0,0,-.012,1,1,1);
    // Waxed thread catches the light on the folded seam at the back of the case.
    const thread=linen.clone();thread.color.setHex(0x9e8262);
    const stitch=new T.CapsuleGeometry(.00115,.005,2,5);
    for(let i=0;i<43;i++){
      const y=-.032-i*.0105;
      const mesh=piece(p,stitch,thread,.031+.080*Math.min(0,y+.36),y,-.0200,1,1,1);
      mesh.rotation.z=-.30;
    }
    for(const y of [-.018,-.127,-.421])ell(p,trim,0,y,0,.046,.014,.022);
    ell(p,bronze,0,-.514,0,.025,.024,.019);
    for(const side of [-1,1]){
      const ring=new T.TorusGeometry(.012,.003,7,20);
      piece(p,ring,trim,side*.048,-.122,0,1,1,1);
    }
  }else piece(p,blade,[iron,bladeEdge],0,0,-.002,1,1,1);
  if(caseOnly)return;
  ell(p,wood,0,.011,0,.053,.022,.026);
  for(let i=0;i<5;i++)ell(p,leather,0,.045+i*.020,0,.022,.021,.018);
  ell(p,wood,0,.163,0,.035,.032,.027);
  for(const y of [.034,.135])rod(p,trim,0,y,0,.023,.008,.018);
  ell(p,trim,0,.19,0,.017,.009,.013);
}
export function armor(p,worn=false,geometric=!worn,withTorso=true){
  if(geometric)modeledMail(p);else if(withTorso)piece(p,bodyShape,mail,0,0,0,1,1,.62);
  // Follow the flare of the shirt and clear the outer edges of the modeled rings.
  const beltProfile=[[.222,.095],[.229,.098],[.229,.103],[.224,.145],[.222,.150],[.216,.151]];
  const belt=piece(p,new T.LatheGeometry(beltProfile.map(v=>new T.Vector2(...v)),80),leather,0,0,0,1,1,.662);
  belt.visible=worn;
  if(worn){
    ell(p,bronze,0,.121,.152,.028,.019,.012);
    for(let i=-3;i<=3;i++)ell(p,trim,i*.045,.123,.153-.0032*i*i,.005,.005,.004);
  }
  for(const s of [-1,1]){
    const sleeve=piece(p,sleeveShape,mail,s*.177,.419,.012,.98,1.1,1.17);
    sleeve.rotation.z=s*.49;
    if(withTorso&&!geometric){
      const {x,y,z,a,b,c}=shoulderPanel;
      const panel=ell(p,mail,s*x,y,z,a,b,c);
      panel.rotation.z=s*.29;
    }
    ell(p,leather,s*.109,.387,.139,.031,.042,.012);
    ell(p,bronze,s*.109,.389,.150,.018,.023,.008);
  }
}
// Sections follow the digitized foot from heel to toes in the rig's rest pose.
const footSections=[[-.052,-.007,.007],[-.039,-.023,.023],[-.012,-.032,.031],[.035,-.036,.039],[.075,-.037,.049],[.117,-.046,.054],[.160,-.051,.051],[.191,-.046,.034],[.216,-.034,.013],[.226,-.018,-.004]];
function sandalBand(parent,points,width){
  const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  const coords=[],texture=[],tri=[];
  for(let i=0;i<=20;i++){
    const p=curve.getPoint(i/20);
    coords.push(p.x,p.y,p.z-width/2,p.x,p.y,p.z+width/2);
    texture.push(i/20,0,i/20,1);
    if(i){const n=2*i;tri.push(n-2,n-1,n,n-1,n+1,n);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('uv',new T.Float32BufferAttribute(texture,2));g.setIndex(tri);g.computeVertexNormals();
  const strap=leather.clone();strap.side=T.DoubleSide;piece(parent,g,strap,0,0,0,1,1,1);
}
export function sandal(p){
  const outline=new T.Shape();
  footSections.forEach(([z,x],i)=>i?outline.lineTo(x,-z):outline.moveTo(x,-z));
  for(const [z,,x] of [...footSections].reverse())outline.lineTo(x,-z);
  outline.closePath();
  const sole=new T.ExtrudeGeometry(outline,{depth:.01,bevelEnabled:true,bevelSegments:2,bevelSize:.002,bevelThickness:.0015});
  sole.rotateX(-Math.PI/2);
  piece(p,sole,leather,0,-.006,0,1,1,1);
  for(const [z,left,right,top] of [[.157,-.050,.050,.043],[.115,-.045,.053,.062],[.076,-.037,.047,.086],[.038,-.034,.039,.099]]){
    sandalBand(p,[[left,.007,z],[left,.027,z-.004],[left*.65,top*.90,z-.009],[0,top,z-.011],[right*.66,top*.87,z-.006],[right,.026,z],[right,.006,z+.006]],.011);
  }
  for(const s of [-1,1]){
    sandalBand(p,[[s*.032,.008,.040],[s*.035,.046,.017],[s*.031,.081,-.004],[s*.026,.067,-.020],[s*.023,.010,-.032]],.016);
    for(let i=0;i<9;i++)ell(p,iron,s*.019,-.006,-.021+i*.025,.0029,.0018,.0029);
  }
}
const legShape=new T.LatheGeometry([[.043,0],[.049,.073],[.054,.143],[.067,.235],[.064,.307],[.064,.365],[.071,.438],[.082,.535],[.075,.63],[.041,.67]].map(p=>new T.Vector2(...p)),24);
export function legionary(index=0){
  const root=group(), upper=group(root,0,.83), skin=skins[index%skins.length];
  ell(upper,index%4===3?linen:red,0,-.025,0,.21,.176,.147);
  piece(upper,bodyShape,index%4===3?linen:red,0,-.16,0,1.02,1,.69);
  armor(upper);
  rod(upper,leather,0,.139,0,.221,.052,.151);
  ell(upper,bronze,0,.144,.154,.038,.026,.013);
  for(let i=-3;i<=3;i++)ell(upper,trim,i*.048,.145,.154-.006*Math.abs(i),.008,.008,.008);
  const head=group(upper,0,.746,0);
  rod(upper,skin,0,.669,0,.064,.13,.058);
  ell(head,skin,0,0,.009,.102,.126,.097);
  ell(head,dark,0,-.03,-.037,.104,.099,.071);
  ell(head,skin,0,-.06,.036,.078,.058,.077);
  ell(head,skin,0,-.027,.104,.023,.035,.036);
  ell(head,leather,0,-.073,.102,.032,.004,.012);
  for(const s of [-1,1]){
    ell(head,skin,s*.098,-.018,.012,.021,.034,.021);
    ell(head,skin,s*.039,.009,.09,.035,.012,.019);
    ell(head,linen,s*.04,-.004,.101,.022,.008,.006);
    ell(head,dark,s*.041,-.004,.107,.007,.007,.002);
    ell(head,dark,s*.043,.01,.103,.026,.006,.008).rotation.z=s*.14;
  }
  helmet(head);
  const arms=[],legs=[];
  for(const s of [-1,1]){
    const arm=group(upper,s*.226,.482,0);arms.push(arm);arm.rotation.z=s*.14;
    ell(arm,skin,s*.015,-.137,0,.055,.153,.057);
    const fore=group(arm,s*.02,-.216,.012);fore.rotation.x=-.72;
    ell(fore,skin,0,-.09,0,.049,.111,.047);
    ell(fore,skin,0,-.185,.012,.041,.062,.038);
    if(s<0){const sc=group(fore,-.096,-.212,.091);sc.rotation.set(.86,-.23,-.13);shield(sc);}
    else {const shaft=group(fore,.015,-.168,.062);shaft.rotation.set(.65,0,.02);pilum(shaft);}
    const leg=group(root,s*.102,.76,s*.031);legs.push(leg);
    piece(leg,legShape,skin,0,-.695,.004,1,1,.91);
    ell(leg,skin,0,-.696,.038,.052,.05,.111);
    ell(leg,leather,0,-.735,.039,.057,.022,.119);
    for(const y of [-.69,-.664,-.618])rod(leg,leather,0,y,.007,.056,.013,.055);
    block(leg,leather,0,-.681,.068,.091,.011,.032).rotation.y=.44;
  }
  const scabbard=group(upper,.213,.128,-.064);scabbard.rotation.z=.21;sword(scabbard,true);
  return {root,upper,head,arms,legs};
}
export function animateSoldier(s,t,phase,walk=false){
  const sway=Math.sin(t*1.22+phase);
  s.upper.position.x=sway*.022;
  s.upper.rotation.z=sway*.038;
  s.upper.position.y=.83+Math.sin(t*2.7+phase)*.007;
  s.head.rotation.y=.14*Math.sin(t*.58+phase)+.08*Math.sin(t*.92+phase*2);
  s.arms.forEach((arm,i)=>{arm.rotation.x=walk?Math.sin(t*6+phase+i*Math.PI)*.19:Math.sin(t*1.37+phase+i)*.034;});
  s.legs.forEach((leg,i)=>{leg.rotation.x=walk?Math.sin(t*6+phase+i*Math.PI)*.35:0;});
  s.root.position.y=walk?.028*(1+Math.sin(t*12+phase)):0;
}
// Separate half-bands expose the leather closures at the front and back.
function segmented(p){
  for(let row=0;row<8;row++){
    const y=.10+row*.053,r=.212+.017*Math.sin(row*Math.PI/7);
    for(const side of [-1,1]){
      const section=[[r-.005,y],[r+.005,y],[r+.006,y+.006],[r+.002,y+.058],[r-.004,y+.059],[r-.005,y]];
      const g=new T.LatheGeometry(section.map(v=>new T.Vector2(...v)),48,side>0?.045:Math.PI+.045,Math.PI-.09);
      const tone=[],v=g.attributes.position;
      for(let k=0;k<v.count;k++){
        const h=v.getY(k)-y,occlusion=1-.43*T.MathUtils.smoothstep(h,.043,.055);
        tone.push(occlusion,occlusion,occlusion);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(tone,3));
      piece(p,g,hoopIron,0,0,0,1,1,.70);
      const edge=new T.LatheGeometry([new T.Vector2(r+.0056,y+.002),new T.Vector2(r+.0063,y+.006)],48,side>0?.045:Math.PI+.045,Math.PI-.09);
      piece(p,edge,polishedIron,0,0,0,1,1,.70);
      for(const z of [-1,1])ell(p,trim,side*.025,y+.033,z*r*.697,.0045,.0045,.003);
    }
    for(const z of [-1,1])block(p,leather,0,y+.033,z*(r*.70+.001),.046,.010,.006);
  }
  // The broad upper breast and back plates bridge the girth hoops to the collar.
  for(const face of [-1,1])for(const side of [-1,1]){
    const v=[],uv=[],ix=[];
    for(let j=0;j<=12;j++){
      const f=j/12,x=.007+.180*f;
      const top=.548+.035*Math.sin(f*Math.PI*.83);
      for(const t of [0,1]){
        const y=.421+t*(top-.421),depth=.165*Math.sqrt(1-(x/.231)**2)-t*.031;
        v.push(side*x,y,face*depth);uv.push(f,t);
      }
      if(j){let k=j*2;ix.push(k-2,k-1,k,k-1,k+1,k);}
    }
    const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(v,3));shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shell.setIndex(ix);shell.computeVertexNormals();
    piece(p,shell,plateSurface,0,0,0,1,1,1);
    for(const y of [.455,.511]){block(p,leather,0,y,face*(.165-(y-.421)*.22),.052,.013,.006);ell(p,trim,side*.022,y,face*(.170-(y-.421)*.22),.005,.005,.003);}
  }
  // Each shoulder hoop follows the sleeve from the collar over the deltoid.
  // The radii are measured in the worn cuirass's local space.
  const edges=[.064,.119,.173,.220,.264,.302];
  const radii=[.216,.219,.219,.214,.190,.139];
  for(const side of [-1,1])for(let i=0;i<edges.length-1;i++){
    const pts=[],uv=[],idx=[];
    const surface=(u,a,lip=0)=>{
      const x=T.MathUtils.lerp(edges[i],edges[i+1]+.004,u);
      const radius=T.MathUtils.lerp(radii[i],radii[i+1],u)+.005*u+lip;
      return [side*x,.410+radius*Math.cos(a),.010+radius/1.48*Math.sin(a)];
    };
    // Return the outer edge under the plate so its overlap has thickness.
    for(let j=0;j<=40;j++){
      const along=j/20-1;
      for(const [u,lip] of [[0,0],[.55,.001],[.98,.001],[1,0],[1,-.004]]){
        const a=along*(1.60-.36*(i+u)/5);
        pts.push(...surface(u,a,lip));uv.push(u,j/40);
      }
      if(j)for(let col=0;col<4;col++){
        const k=j*5+col;idx.push(k-5,k-4,k,k-4,k+1,k);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    piece(p,g,plateSurface,0,0,0,1,1,1);
    for(const a of [-1.14,1.14])ell(p,trim,...surface(.57,a,.003),.0045,.004,.004);
  }
}
const bandIron=iron.clone();bandIron.color.setHex(0xa9aaa7);bandIron.roughness=.49;bandIron.roughnessMap=null;bandIron.normalScale.setScalar(.16);bandIron.bumpScale=.00022;
const hoopIron=bandIron.clone();hoopIron.vertexColors=true;
const polishedIron=bandIron.clone();polishedIron.roughness=.26;
const plateSurface=bandIron.clone();plateSurface.side=T.DoubleSide;
function band(p,material,radius,height,depth,y){
  const pts=[[radius-.006,y],[radius,y],[radius+.002,y+.003],[radius,y+height],[radius-.006,y+height],[radius-.006,y]];
  piece(p,new T.LatheGeometry(pts.map(v=>new T.Vector2(...v)),80),material,0,0,0,1,1,depth);
}
function waistBelt(p){
  band(p,leather,.223,.043,.70,0);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,x=.225*Math.sin(a),z=.158*Math.cos(a);
    if(i>0&&i<4){
      const rim=ell(p,gripWrap,x,.022,z,.0058,.0049,.0024);rim.rotation.y=a;
      const recess=ell(p,dark,x+.002*Math.sin(a),.022,z+.002*Math.cos(a),.0031,.0028,.0015);recess.rotation.y=a;
    }else{const plate=block(p,bronze,x,.021,z,.030,.031,.004);plate.rotation.y=a;}
  }
  const buckle=piece(p,new T.TorusGeometry(.019,.004,8,28),trim,0,.023,.164,1.34,1,1);
  block(p,trim,buckle.position.x,.023,.167,.028,.004,.004);
}
function scarf(p){
  for(let i=0;i<4;i++){const fold=piece(p,new T.TorusGeometry(.080-i*.002,.015,12,60),red,0,.006+i*.007,0,1,.88,1);fold.rotation.set(Math.PI/2,.035*i,.045*i);}
  const tail=ell(p,red,.035,-.032,.065,.026,.050,.010);tail.rotation.z=.29;
}
function baldric(p){
  const curve=new T.CatmullRomCurve3([[.14,.54,0],[.12,.50,.12],[.035,.39,.17],[-.093,.23,.163],[-.195,.07,.106],[-.212,.038,.012],[-.187,.10,-.095],[-.07,.28,-.15],[.08,.44,-.143],[.14,.53,-.07]].map(v=>new T.Vector3(...v)),true);
  const coords=[],uv=[],ix=[];
  for(let i=0;i<=96;i++){
    const c=curve.getPointAt(i/96),t=curve.getTangentAt(i/96);
    const normal=new T.Vector3(c.x,0,c.z).normalize(),breadth=new T.Vector3().crossVectors(t,normal).normalize();
    for(const s of [-1,1]){coords.push(...c.clone().addScaledVector(breadth,s*.016).toArray());uv.push((s+1)/2,i/12);}
    if(i){let k=i*2;ix.push(k-2,k-1,k,k-1,k+1,k);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();piece(p,g,strapSurface,0,0,0,1,1,1);
  const clasp=piece(p,new T.TorusGeometry(.016,.003,8,24),bronze,.033,.389,.174,1,1.3,1);clasp.rotation.z=-.55;
}
const strapSurface=leather.clone();strapSurface.side=T.DoubleSide;
function dagger(p){
  const outline=new T.Shape();outline.moveTo(-.032,0);outline.lineTo(.032,0);outline.quadraticCurveTo(.037,-.116,.024,-.188);outline.lineTo(0,-.25);outline.quadraticCurveTo(-.038,-.18,-.032,0);
  const g=new T.ExtrudeGeometry(outline,{depth:.013,bevelSize:.004,bevelThickness:.004,bevelSegments:3,steps:1});
  piece(p,g,leather,0,0,0,1,1,1);ell(p,bronze,0,-.230,.006,.014,.022,.012);
  block(p,bronze,0,.004,.006,.079,.014,.025);ell(p,wood,0,.043,.007,.017,.043,.014);
  ell(p,bronze,0,.084,.007,.027,.019,.015);
  for(const y of [-.033,-.13]){block(p,bronze,0,y,.008,.069,.009,.029);for(const s of [-1,1])piece(p,new T.TorusGeometry(.011,.003,8,20),trim,s*.041,y,.007,1,1,1);}
}
function pack(p){
  rod(p,wood,0,.04,-.11,.014,.88,.014);const cross=rod(p,wood,0,.42,-.11,.014,.47,.014);cross.rotation.z=Math.PI/2;
  const sack=foldedCylinder([[.085,-.16],[.13,-.13],[.144,-.05],[.13,.095],[.11,.13],[.052,.16]],13,.12);
  piece(p,sack,linen,0,.15,.006,1,1,.76);
  const roll=rod(p,red,0,.36,0,.063,.39,.063);roll.rotation.z=Math.PI/2;
  for(const s of [-1,1]){
    const tie=piece(p,new T.TorusGeometry(.063,.007,9,32),leather,s*.12,.36,0,1,1,1);tie.rotation.y=Math.PI/2;
    const points=[[s*.07,.345,.039],[s*.075,.28,.079],[s*.078,.20,.105],[s*.076,.09,.100],[s*.070,.007,.075],[s*.06,-.009,.008]];
    const strap=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    piece(p,new T.TubeGeometry(strap,28,.005,8,false),leather,0,0,0,1,1,1);
    const spiral=[];
    for(let i=0;i<=75;i++){const a=i*.20,r=.006+.053*i/75;spiral.push(new T.Vector3(s*.196,.36+r*Math.sin(a),r*Math.cos(a)));}
    piece(p,new T.TubeGeometry(new T.CatmullRomCurve3(spiral),75,.002,6,false),leather,0,0,0,1,1,1);
  }
}

export const equipment={helmet,mail:armor,shield,sword,pilum,segmented,tunic,sandals:sandal,belt:waistBelt,scarf,dagger,baldric,pack};

// Lower-detail articulated figures share draw calls across an entire formation.
export function ranks(parent,positions,face){
  // Anatomical cross sections retain a small instanced mesh for distant ranks.
  const profile=points=>new T.LatheGeometry(points.map(([y,r])=>new T.Vector2(r,y)),positions.length>500?6:12);
  const chest=profile([[-.5,.92],[-.29,.84],[.09,1.05],[.31,1.16],[.45,.98],[.54,.48],[.55,0]]);
  const leg=profile([[-.5,.55],[-.4,.53],[-.23,.91],[-.1,.84],[.02,.75],[.12,.94],[.41,1.26],[.5,1.1]]);
  const arm=profile([[-.5,.69],[-.32,.91],[-.13,.78],[.18,1.05],[.36,1.11],[.49,.67],[.5,0]]);
  const hem=profile([[-.5,1.1],[-.33,1.04],[.35,.77],[.5,.81]]);
  const parts=[
    [hem,red,0,.85,0,.194,.38,.12],
    [chest,iron,0,1.16,0,.175,.49,.12],
    [sphere,skins[0],0,1.53,0,.091,.111,.089],
    [dome,bronze,0,1.58,0,.115,.117,.118],
    [arm,skins[0],-.207,1.09,.032,.052,.52,.053],
    [arm,skins[0],.207,1.09,.032,.052,.52,.053],
    [leg,skins[0],-.084,.39,0,.058,.67,.058],
    [leg,skins[0],.084,.39,0,.058,.67,.058],
    [sphere,leather,-.084,.048,.033,.061,.048,.123],
    [sphere,leather,.084,.048,.033,.061,.048,.123],
    [shieldSurface,shieldPaint,-.142,.923,.208,.77,.78,.8],
    [sphere,bronze,-.142,.923,.224,.054,.047,.024],
    [tube,wood,.26,1.05,.03,.011,1.93,.011],
    [cone,iron,.26,2.049,.03,.017,.133,.017]
  ];
  const close=positions.length<=160;
  const heads=new Set([2,3]);
  if(close&&face){
    // Keep the eyes and head in their original common model coordinates.
    const features=[];
    face.traverse(o=>{
      if(!o.isMesh)return;
      const geometry=o.geometry.clone();
      geometry.morphAttributes={};
      geometry.translate(0,-.19,0);
      features.push([geometry,o.material,0,1.535,.006,1,1,1]);
    });
    if(features.length){
      parts[2]=features.pop();
      for(const feature of features){heads.add(parts.length);parts.push(feature);}
    }
  }
  const extras=parts.length;
  if(positions.length<=480){
    for(const side of [-1,1]){
      parts.push([arm,red,side*.193,1.27,0,.075,.215,.09]);
      parts.push([sphere,skins[0],side*.211,.917,.16,.049,.063,.057]);
      parts.push([sphere,skins[0],side*.21,1.002,.083,.05,.051,.14]);
      parts.push([tube,leather,side*.084,.132,0,.047,.041,.048]);
    }
    parts.push([tube,leather,0,.987,0,.164,.065,.108]);
    parts[4][3]=parts[5][3]=1.165;
    parts[4][6]=parts[5][6]=.36;
  }
  const meshes=parts.map(([g,m])=>{
    if(g===sphere)g=new T.SphereGeometry(1,9,6);
    if(g===dome)g=new T.SphereGeometry(1,9,5,0,Math.PI*2,0,Math.PI*.5);
    if(g===shieldSurface)g=new T.CircleGeometry(1,12).scale(.34,.59,1);
    if(g===tube)g=new T.CylinderGeometry(1,1,1,6);
    const mesh=new T.InstancedMesh(g,m,positions.length);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.castShadow=close;mesh.receiveShadow=close;
    parent.add(mesh);return mesh;
  });
  const dummy=new T.Object3D();
  const color=new T.Color();
  for(let i=0;i<positions.length;i++){
    const tone=.76+((i*149)%101)/310;
    meshes.forEach(mesh=>mesh.setColorAt(i,color.setRGB(tone,tone*.97,tone*.91)));
  }
  function update(time){
    positions.forEach(({x,z,angle=0,y=0},i)=>{
      const phase=time*(.68+.05*(i%7))+i*2.293;
      const sway=.013*Math.sin(phase)+.006*Math.sin(phase*.43);
      const lift=.005*Math.sin(phase*1.72);
      const stature=.96+.08*((i*73)%97)/96;
      const turn=angle+Math.sin(time*.68+i)*.06;
      const cos=Math.cos(turn),sin=Math.sin(turn);
      parts.forEach(([, ,px,py,pz,sx,sy,sz],j)=>{
        const planted=j>=6&&j<=9||j===extras+3||j===extras+7;
        const head=heads.has(j);
        const footOffset=planted?Math.sign(px)*(.04+.022*Math.sin(i*3.2)):0;
        const depth=pz+footOffset;
        const a=px+(planted?0:sway*Math.min(1,py));
        dummy.position.set(x+a*cos+depth*sin,py*stature+y+(planted?0:lift),z-a*sin+depth*cos);
        dummy.rotation.set(j===extras+2||j===extras+6?.47:0,planted?angle:turn+(head?.16*Math.sin(phase*.73):0),planted?0:-sway*.5,'YXZ');
        dummy.scale.set(sx,sy*stature,sz);dummy.updateMatrix();meshes[j].setMatrixAt(i,dummy.matrix);
      });
    });
    meshes.forEach(mesh=>mesh.instanceMatrix.needsUpdate=true);
  }
  update(0);
  return update;
}

// A tunic sleeve cut along the shoulder-to-elbow axis of the full armature.
export function woolSleeve(parent,camp=false){
  const g=foldedCylinder([[.069,0],[.079,.002],[.081,.013],[.075,.021],[.078,.047],[.085,.087],[.081,.109],[.088,.128],[.092,.181],[.088,.21],[.073,.245],[.043,.266],[.003,.274]],camp?7:10,camp?.032:.066);
  const m=red.clone();m.side=T.DoubleSide;
  piece(parent,g,m,0,0,0,1,1,1.07);
}

// Off-duty men wear a shirt between the independently animated sleeves and hem.
const campTorso=foldedCylinder([[.144,0],[.163,.048],[.164,.119],[.178,.158],[.171,.191],[.192,.315],[.202,.401],[.201,.467],[.170,.496],[.095,.512],[.058,.519]],11,.021);
const campDyes=new Map();
export function campCloth(color){
  if(!campDyes.has(color)){
    const cloth=linen.clone();cloth.color.setHex(color);cloth.side=T.DoubleSide;
    campDyes.set(color,cloth);
  }
  return campDyes.get(color);
}
export function workShirt(parent,color){
  piece(parent,campTorso,campCloth(color),0,.853,.016,1,1,.687);
}

// Match the pitch of the exhibit's rings without instancing thousands of
// individual links for every guard. The shoulder panels use smaller UV shells.
const fineMail=mailMap.clone();
fineMail.repeat.set(4,2);fineMail.needsUpdate=true;
const wovenMail=textured(0xd5d1ca,.51,.53,fineMail,.0013);
export function patrolArmor(parent){
  armor(parent,true,false,true);
  for(const part of parent.children){
    if(part.geometry===bodyShape)part.material=wovenMail;
  }
}
