import * as T from 'three';
import {mappedSurface} from './materials.js?v=finish13';

const timber=mappedSurface(new T.MeshStandardMaterial({color:0xb59c78,roughness:.9}),'wood',{strength:.45});
const iron=mappedSurface(new T.MeshStandardMaterial({color:0x64605a,roughness:.64,metalness:.65}),'iron',{strength:.25,albedo:false});
const soil=mappedSurface(new T.MeshStandardMaterial({color:0x84654a,roughness:1}),'earth',{strength:.6});
const outline=new T.Shape();
outline.moveTo(-.094,.22);outline.lineTo(.094,.22);outline.quadraticCurveTo(.087,.05,.012,0);
outline.quadraticCurveTo(-.065,.014,-.094,.16);outline.closePath();
const blade=new T.ExtrudeGeometry(outline,{depth:.013,bevelEnabled:true,bevelSize:.004,bevelThickness:.003,bevelSegments:2});
const handle=new T.CylinderGeometry(.016,.020,1.18,14),clump=new T.IcosahedronGeometry(1,1);
function mesh(parent,g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
function socket(parent,x,y,z){
  const o=new T.Object3D();o.position.set(x,y,z);parent.add(o);return o;
}

// Use the animated wrist sockets so the fingers follow the same shaft through
// the press, lift, and sideward emptying of the blade.
function handTo(grip,fore,upper){
  const target=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),pivot=new T.Vector3();
  const rotation=new T.Quaternion(),parent=new T.Quaternion();
  return point=>{
    point.getWorldPosition(target);
    for(let i=0;i<16;i++)for(const joint of [fore,upper]){
      joint.getWorldPosition(pivot);grip.getWorldPosition(a).sub(pivot).normalize();
      b.copy(target).sub(pivot).normalize();joint.parent.getWorldQuaternion(parent).invert();
      rotation.setFromUnitVectors(a.applyQuaternion(parent),b.applyQuaternion(parent));joint.quaternion.premultiply(rotation);
    }
  };
}
export function ditchWork(soldier){
  const root=soldier.root,tool=new T.Group();root.add(tool);
  mesh(tool,blade,iron,0,0,0);mesh(tool,handle,timber,0,.78,.006);
  const load=mesh(tool,clump,soil,0,.13,.038);load.scale.set(.080,.065,.055);
  const falling=mesh(root,clump,soil,0,0,0);falling.scale.copy(load.scale);
  const mound=mesh(root,clump,soil,.16,.03,.89);mound.scale.set(.18,.095,.26);
  const top=socket(tool,0,1.22,0),low=socket(tool,0,.99,0);
  const bone=name=>soldier.campBones?.[name]??root.getObjectByName(name);
  const right=handTo(soldier.grip,bone('lowerarm_r'),bone('upperarm_r'));
  const left=handTo(bone('shield_socket'),bone('lowerarm_l'),bone('upperarm_l'));
  const spine=bone('spine_01'),head=bone('head');
  return (time,phase)=>{
    soldier.update(time,phase);
    const t=(time+phase)%6.6,ease=(a,b)=>T.MathUtils.smoothstep(t,a,b);
    const press=ease(.35,1.4)-ease(2.0,3.4),lift=ease(2.0,3.4)-ease(4.8,5.9);
    const cast=ease(3.15,4.4)-ease(4.9,6.0);
    spine.rotateX(.12+.34*press+.14*lift);spine.rotateY(.22*cast);head.rotateX(.17+.13*press);
    tool.position.set(.10+.23*cast,.073-.110*press+.225*lift,.666-.038*lift);
    tool.rotation.set(-.192+.074*press-.025*lift,.42*cast,.14+.14*cast,'YXZ');
    load.visible=t>1.42&&t<4.26;
    falling.visible=t>=4.26&&t<4.78;
    if(falling.visible){
      const f=(t-4.26)/.52;
      falling.position.set(.30-.14*f,.41+.20*f-.54*f*f,.65+.25*f);
      falling.rotation.x=f*2.4;
    }
    right(top);left(low);
  };
}
