import * as T from 'three';
import {mappedSurface} from './materials.js?v=finish13';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const material=(color,roughness=1,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function place(parent,g,m,x,y,z){
  const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.receiveShadow=true;mesh.castShadow=true;parent.add(mesh);return mesh;
}
function pole(parent,m,a,b,r){
  const d=b.clone().sub(a),mid=a.clone().lerp(b,.5);
  const mesh=place(parent,new T.CylinderGeometry(r*.9,r,d.length(),10),m,...mid.toArray());
  mesh.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return mesh;
}
function turned(points){return new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),36);}
function loop(parent,m,points,r){
  return place(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),24,r,8,false),m,0,0,0);
}
function banners(parent,wood){
  const sheets=[],cloth=mappedSurface(material(0x963924),'linen',{strength:.32,albedo:false});
  cloth.side=T.DoubleSide;cloth.vertexColors=true;
  for(const [x,z,angle] of [[-3.6,-24,.08],[-4.8,-4,-.25],[4.4,22,.3]]){
    const rig=new T.Group();parent.add(rig);rig.position.set(x,0,z);rig.rotation.y=angle;
    pole(rig,wood,v(0,0,0),v(0,4.08,0),.047);pole(rig,wood,v(-.57,3.90,0),v(.57,3.90,0),.028);
    const g=new T.PlaneGeometry(1,1.32,40,48),colors=[],p=g.attributes.position;
    const gold=new T.Color(0xe4b46b),undyed=new T.Color(0xffffff);
    for(let i=0;i<p.count;i++){
      const u=Math.abs(p.getX(i)),y=p.getY(i);
      const stitch=(u>.420&&u<.45)||(y<-.51&&y>-.55);
      const wreath=Math.abs(Math.hypot(p.getX(i)*1.05,y-.035)-.226)<.015;
      const lozenge=Math.abs(u+.70*Math.abs(y-.035)-.13)<.013;
      colors.push(...(stitch||wreath||lozenge?gold:undyed).toArray());
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    // White vertices pick up the madder red base. Gold threads get their own tint.
    const tint=g.attributes.color,red=new T.Color(0x943320);
    for(let i=0;i<p.count;i++)if(tint.getX(i)===1&&tint.getY(i)===1)tint.setXYZ(i,red.r,red.g,red.b);
    cloth.color.setHex(0xffffff);
    const flag=place(rig,g,cloth,0,3.22,.05);sheets.push({p,g,rest:p.array.slice(),phase:x});
  }
  let previous=-Infinity;
  return time=>{
    if(time>=previous&&time-previous<1/24)return;previous=time;
    for(const {p,g,rest,phase} of sheets){
      for(let i=0;i<p.count;i++){
        const x=rest[i*3],y=rest[i*3+1],loose=(.66-y)/1.32;
        const billow=Math.sin(time*1.55+phase-loose*3.9+x*3.4);
        p.setXYZ(i,x+.14*loose*loose*(1+.38*billow),y+.055*loose*billow,.031*Math.sin(x*22)+loose*(.24+.14*billow+.058*Math.sin(7*x-5*loose+time*2.1)));
      }
      p.needsUpdate=true;g.computeVertexNormals();
    }
  };
}

function hearthSmoke(parent){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<23;i++){
    const a=i*2.40,r=18*Math.sqrt(i/23),x=48+r*Math.cos(a),y=48+r*Math.sin(a);
    const gradient=ctx.createRadialGradient(x,y,0,x,y,26);
    gradient.addColorStop(0,'rgba(255,255,255,.16)');gradient.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  }
  const map=new T.CanvasTexture(canvas),puffs=[];
  for(let i=0;i<15;i++){
    const m=new T.SpriteMaterial({map,transparent:true,depthWrite:false});
    const puff=new T.Sprite(m);puff.renderOrder=3;parent.add(puff);puffs.push(puff);
  }
  return (time,night)=>{
    puffs.forEach((p,i)=>{
      const life=(time*.18+i/puffs.length)%1,size=.17+life*.98;
      p.position.set(.065+life*life*1.6+.10*life*Math.sin(5*life+time*.8),.32+life*2.65,.02+.28*life);
      p.scale.set(size,size*1.22,1);p.material.rotation=i*2.4+life*.7;
      p.material.color.setScalar(.39-.32*night+.07*life);
      p.material.opacity=(.24-.105*night)*Math.sin(life*Math.PI)**.92;
    });
  };
}

export function campLife(parent){
  const wood=mappedSurface(material(0xb09b7f),'hewn',{strength:.43});
  const wave=banners(parent,wood);
  const group=new T.Group();group.position.set(-5,0,-16.8);parent.add(group);
  const rock=mappedSurface(material(0x999384),'earth',{strength:.35}),char=material(0x29221b),iron=material(0x383b39,.62,.77),clay=material(0x96593d);
  const hearth=place(group,new T.CylinderGeometry(.47,.54,.045,36),char,0,.015,0);
  hearth.scale.z=.90;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,s=place(group,new T.IcosahedronGeometry(1,1),rock,.48*Math.cos(a),.066,.42*Math.sin(a));
    s.scale.set(.118,.081+.015*Math.sin(3*a),.113);s.rotation.y=a;
  }
  for(const [dx,dz] of [[.28,.13],[.25,-.17],[-.12,.27]])pole(group,char,v(-dx,.085,-dz),v(dx,.095,dz),.048);
  const ember=material(0x662312);ember.emissive.setHex(0xcc3207);
  for(let i=0;i<18;i++){
    const a=i*2.4,r=.27*Math.sqrt(i/18),coal=place(group,new T.IcosahedronGeometry(1,0),ember,r*Math.cos(a),.092+.02*Math.sin(i),r*Math.sin(a));
    coal.scale.set(.045,.022,.038);
  }
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3+.4;pole(group,wood,v(.62*Math.cos(a),.03,.62*Math.sin(a)),v(-.042*Math.cos(a),1.32,-.042*Math.sin(a)),.026);
  }
  pole(group,iron,v(0,1.26,0),v(0,.98,0),.008);
  loop(group,iron,[v(-.191,.67,0),v(-.135,.87,0),v(0,.99,0),v(.135,.87,0),v(.191,.67,0)],.011);
  place(group,turned([[.01,0],[.13,.021],[.19,.097],[.207,.21],[.179,.29],[.189,.305],[.172,.306],[.166,.277]]),iron,0,.375,0);
  const broth=material(0x68502d,.38);place(group,new T.CylinderGeometry(.17,.17,.005,32),broth,0,.653,0);
  for(const [x,z] of [[.81,.12],[.9,.41]])place(group,turned([[.05,0],[.103,.07],[.108,.081],[.095,.079],[.041,.024],[.006,.023]]),clay,x,.056,z);
  const jug=place(group,turned([[.06,0],[.13,.04],[.162,.21],[.113,.31],[.058,.35],[.047,.42],[.062,.43],[.047,.441],[.038,.423]]),clay,.94,.044,-.26);
  loop(jug,clay,[v(.052,.39,0),v(.15,.37,0),v(.18,.28,0),v(.142,.22,0)],.014);
  const tongues=[],canvas=document.createElement('canvas');canvas.width=96;canvas.height=160;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(96,160);
  for(let y=0;y<160;y++)for(let x=0;x<96;x++){
    const h=1-y/159,axis=.48+.16*Math.sin(6*h)*h+.17*h*h;
    const width=.34*(1-h)**.8*(.74+.26*Math.sin(h*7+.5));
    const density=Math.max(0,1-Math.abs(x/95-axis)/Math.max(.003,width));
    const core=density*density*(1-h),off=(96*y+x)*4;
    pixels.data.set([249,95+154*core,20+132*core*core,245*density**.67*Math.min(1,(1-h)*18,h*16)],off);
  }
  ctx.putImageData(pixels,0,0);
  const fireMap=new T.CanvasTexture(canvas);fireMap.colorSpace=T.SRGBColorSpace;
  for(let i=0;i<8;i++){
    const m=new T.SpriteMaterial({map:fireMap,color:0xffead6,depthWrite:false,toneMapped:false});
    m.color.multiplyScalar(3.7);
    const flame=new T.Sprite(m);group.add(flame);
    flame.position.set(.14*Math.cos(i*2.4),.222,.14*Math.sin(i*2.4));flame.renderOrder=2;
    tongues.push(flame);
  }
  const light=new T.PointLight(0xff9946,3,6);light.position.set(.03,.42,.02);group.add(light);
  const smoke=hearthSmoke(group);
  return(time,night)=>{
    wave(time);smoke(time,night);
    const flicker=.90+.07*Math.sin(time*6)+.05*Math.sin(time*9.2);
    light.intensity=(1.05+6.7*night)*flicker;ember.emissiveIntensity=2.7*flicker;
    tongues.forEach((mesh,i)=>{const h=.29+.066*Math.sin(i+time*5.1)+.035*Math.sin(time*7.7-i);mesh.scale.set(.17,h,1);mesh.position.y=.10+h*.5;mesh.material.rotation=.10*Math.sin(time*4.1+i)-.09;});
  };
}
