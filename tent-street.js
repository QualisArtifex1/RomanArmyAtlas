import {groundY} from './soil.js';
import {leatherFinish,roofPoint} from './hides.js';
import * as T from 'three';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';
import {mappedSurface,photoMap,timberUV} from './materials.js?v=finish13';

const V=(x,y,z)=>new T.Vector3(x,y,z);
function grid(cols,rows,point,uv=(u,v)=>[u,v]){
  const positions=[],uvs=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;
    positions.push(...point(u,v));uvs.push(...uv(u,v));
    if(i&&j){
      const d=j*(cols+1)+i,b=d-cols-1,c=d-1,a=b-1;
      indices.push(a,b,d,a,d,c);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}
function finish(color,texture,strength=.5){
  const base={color,side:T.DoubleSide,roughness:.91};
  let material;
  if(texture==='wool-cloth'||texture==='linen'){
    material=new T.MeshPhysicalMaterial({...base,sheen:texture==='linen'?.25:.50,sheenRoughness:.94,sheenColor:new T.Color(color).lerp(new T.Color(0xd9cdba),.28)});
  }else if(texture==='hide'||texture==='leather'){
    material=new T.MeshPhysicalMaterial({...base,clearcoat:.12,clearcoatRoughness:.52});
  }else{
    material=new T.MeshStandardMaterial(base);
  }
  return texture?mappedSurface(material,texture,{strength}):material;
}

export function buildTentStreet(parent){
  const scene=new T.Group();scene.position.set(9,0,-20);parent.add(scene);
  const parts=new Map();
  const winterMix={value:0};
  const hides=[0xd8b688,0xc2996d,0xc9a67d,0xd0a679].map(c=>leatherFinish(finish(c,'hide',.91)));
  const flap=leatherFinish(finish(0xb88c5e,'hide',.89),false),seam=finish(0x88623f,'leather'),rope=finish(0xb29a70,'linen'),wood=finish(0xcbb18b,'wood');
  const wool=finish(0xa99b85,'wool-cloth',.72),red=finish(0x984c3e,'wool-cloth',.73),ochre=finish(0xb79d6f,'wool-cloth',.65),blue=finish(0x51636b,'wool-cloth',.68);
  const bed=finish(0x9d8a5e,'linen'),clay=finish(0xb58567,'earth',.08),lip=finish(0x875538),bronze=finish(0x987c4f),dark=finish(0x423225);
  clay.roughnessMap=photoMap('earth-roughness');clay.roughness=.91;
  mappedSurface(bronze,'iron',{albedo:false,strength:.20});
  bronze.roughness=.58;bronze.metalness=.88;
  const box=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,12),ball=new T.SphereGeometry(1,18,10);
  function add(g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,q=new T.Quaternion()){
    if(m===wood&&(g.type==='BoxGeometry'||g.type==='CylinderGeometry'))g=timberUV(g,sx,sy,sz);
    const transformed=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(new T.Matrix4().compose(V(x,y,z),q,V(sx,sy,sz)));
    if(!parts.has(m))parts.set(m,[]);
    parts.get(m).push(transformed);
  }
  function beam(m,a,b,r){
    const v=V(...a),w=V(...b),dir=w.clone().sub(v),p=v.lerp(w,.5);
    add(cylinder,m,p.x,p.y,p.z,r,dir.length(),r,new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()));
  }
  function cord(points,r,m=rope){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    add(new T.TubeGeometry(curve,Math.max(8,points.length*3),r,5,false),m);
  }
  function vessel(x,y,z,shape,m,size=1){
    add(new T.LatheGeometry(shape.map(([r,h])=>new T.Vector2(r,h)),32),m,x,y,z,size,size,size);
  }
  function jug(x,y,z,size){
    vessel(x,y,z,[[.06,0],[.13,.027],[.215,.19],[.207,.32],[.154,.406],[.085,.43],[.075,.50],[.089,.515],[.088,.532],[.06,.532],[.059,.49]],clay,size);
    for(const [r,h] of [[.205,.266],[.195,.346],[.082,.473]]){
      vessel(x,y,z,[[r,h],[r+.003,h+.003],[r,h+.006]],clay,size);
    }
    vessel(x,y,z,[[.21,.292],[.211,.299],[.21,.303]],lip,size);
    for(const side of [-1,1])cord([[side*.073,.47],[side*.168,.455],[side*.195,.40],[side*.15,.365]].map(([dx,h])=>[x+dx*size,y+h*size,z]),.015*size,clay);
  }

  // Each hide panel shares its neighbours' seam positions, while the centres sag between supports.
  const width=1.88,depth=1.93,height=2.23,eave=.18;
  function roof(side,u,v){
    return roofPoint(side,u,v,width,height,depth,eave,.165,side*1.1);
  }
  for(const side of [-1,1]){
    for(let row=0;row<3;row++)for(let col=0;col<5;col++){
      const pos=(u,v)=>roof(side,(row+u)/3,(col+v)/5);
      // Winding faces outward so the snowy finish only appears outside the tent.
      add(grid(14,13,(u,v)=>pos(side===1?1-u:u,v),(u,v)=>[u+row,v+col]),hides[(row*3+col+(side===1?2:0))%4]);
    }
    for(let i=0;i<=5;i++){
      const v=i/5;
      cord(Array.from({length:34},(_,j)=>roof(side,j/33,v).map((c,k)=>k===1?c+.008:c)),.009,seam);
    }
    for(let row=1;row<=2;row++)cord(Array.from({length:55},(_,i)=>roof(side,row/3,i/54)),.006,seam);
    // Reinforced edging, mud skirt and lashings follow the same pegged hem.
    add(grid(50,6,(u,v)=>{
      const [x,y,z]=roof(side,1,u);
      return [x+side*.048*v,.002+(y-.002)*(1-v)+.012*Math.sin(41*u)*v,z];
    },(u,v)=>[u*4,v*.26]),flap);
    cord(Array.from({length:48},(_,i)=>roof(side,1,i/47)),.016,seam);
    for(const z of [-1.71,0,1.72]){
      const pin=roof(side,1,(z/depth+1)/2);
      cord([pin,[side*2.10,.128,z+.09],[side*2.36,.128,z+.186]],.012);
      cord(Array.from({length:27},(_,j)=>[side*2.356+.033*Math.cos(j*.57),.105+.002*j,z+.187+.033*Math.sin(j*.57)]),.007);
      add(grid(9,9,(u,v)=>{
        const xyz=roof(side,1-.096*u,(z+.125*(v-.5)*(2-u))/depth*.5+.5);
        return [xyz[0]+side*.008,xyz[1]+.008,xyz[2]];
      },(u,v)=>[u*.45,v*.45]),seam);
      beam(wood,[side*2.34,.022,z+.17],[side*2.37,.21,z+.20],.027);
    }
    // Two door skins are tied back around the jambs; the central opening remains clear.
    add(grid(36,30,(u,v)=>{
      const roofX=width*u,fold=(.055*Math.sin(u*Math.PI*10+v*2)+.011*Math.sin(u*61-v*4))*Math.sin(v*Math.PI);
      const tie=1.02+.76*u+.07*Math.sin(u*Math.PI*2);
      return [side*T.MathUtils.lerp(roofX,tie,v),T.MathUtils.lerp(height-(height-eave)*u,.11+.15*Math.sin(u*Math.PI),v),depth+.045*v+fold+.11*Math.sin(v*Math.PI)];
    }),flap);
    beam(wood,[side*.73,.067,1.83],[side*.73,1.41,1.83],.036);
    cord([[side*.73,1.38,1.83],[side*.40,1.76,1.87],[0,2.16,1.87]],.033,wood);
    beam(rope,[side*1.32,.70,2.04],[side*1.79,.62,1.80],.015);
  }
  cord(Array.from({length:24},(_,j)=>roof(1,0,j/23)),.028,seam);
  // Back panels meet the roof and are stitched on a shared stretched surface.
  const back=(u,v)=>{
    const span=width*(1-v),x=(u*2-1)*span;
    const crease=Math.sin(u*36+3*v)+.38*Math.sin(55*u-8*v);
    return [x,eave+v*(height-eave),-depth+Math.sin(u*Math.PI)*(.025*crease-.055*Math.sin(v*Math.PI))*(1-v)];
  };
  add(grid(56,28,back,(u,v)=>[back(u,v)[0]*1.23,3*v]),hides[1]);
  add(grid(40,3,(u,v)=>[width*(2*u-1),v*eave,-depth+.025*Math.sin(u*36)*Math.sin(u*Math.PI)]),flap);
  for(const row of [0,1,2]){
    cord(Array.from({length:44},(_,j)=>{const p=back(j/43,row/3);p[2]+=.006;return p;}),.007,seam);
  }
  for(const side of [-1,1]){
    cord(Array.from({length:25},(_,j)=>{const v=j/24*.565;const p=back(.5+side*.216/(1-v),v);p[2]+=.007;return p;}),.006,seam);
    // Return the doorway edges onto the outside of the leather.
    cord(Array.from({length:29},(_,j)=>{
      const v=j/28;
      return [side*1.02*v,T.MathUtils.lerp(height,.11,v),depth+.045*v+(.11+.055*Math.sin(2*v)-.011*Math.sin(4*v))*Math.sin(v*Math.PI)];
    }),.013,seam);
    cord(Array.from({length:60},(_,j)=>[side*.73+.043*Math.cos(j*.48),1.295+j*.0018,1.83+.043*Math.sin(j*.48)]),.006);
  }
  for(const sign of [-1,1])cord(Array.from({length:67},(_,j)=>[.053*Math.sin(j*.49),height-.052+.053*Math.cos(j*.49),sign*(1.938+.0012*j)]),.007);
  // A suspended leather pouch on the rear post.
  beam(wood,[0,1.389,-1.89],[0,1.394,-1.736],.019);
  cord(Array.from({length:24},(_,i)=>[.054*Math.sin(i*.92),1.372+.002*i,-1.87+.054*Math.cos(i*.92)]),.006);
  cord([[-.01,1.413,-1.773],[.14,1.16,-1.75],[.285,1.03,-1.79]],.009);
  cord([[.01,1.413,-1.773],[-.078,1.15,-1.73],[-.063,1.02,-1.79]],.009);
  const pouch=finish(0x72432c,'leather',.8);
  add(ball,pouch,.117,.911,-1.80,.20,.155,.083);
  add(grid(18,10,(u,v)=>[.11+.39*(u-.5),1.049-.16*v+.053*v*(2*u-1)**2,-1.785+.092*Math.sin(v*1.72)-.053*(2*u-1)**2]),seam);
  cord(Array.from({length:23},(_,i)=>{
    const f=i/22;return [.11+.39*(f-.5),.89+.053*(2*f-1)**2,-1.695-.053*(2*f-1)**2];
  }),.0045,rope);
  add(ball,bronze,.11,.925,-1.689,.015,.015,.008);
  beam(wood,[0,.04,-1.87],[0,height-.06,-1.87],.045);
  beam(wood,[0,height-.052,-2.02],[0,height-.052,2.07],.045);

  // Bake broad contact shadows into the earthen floor, independent of
  // the moving sunlight and lamp. No extra shadow pass on student laptops.
  const floor=finish(0xc6ab86,'path',.65);
  floor.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 localFloor;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalFloor=position;');
    shader.fragmentShader='varying vec3 localFloor;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 tile=localFloor.xz;
      float bedEdge=length(max(abs(vec2(abs(tile.x)-.99,tile.y+.21))-vec2(.42,1.42),vec2(0.)));
      float boxEdge=length(max(abs(tile-vec2(.42,-1.61))-vec2(.32,.2),vec2(0.)));
      float jarEdge=max(0.,length(tile-vec2(-.48,-1.62))-.103);
      float rim=min(min(bedEdge,boxEdge),jarEdge);
      diffuseColor.rgb*=.33+.67*smoothstep(0.,.157,rim);
      diffuseColor.rgb*=.64+.36*smoothstep(-1.9,-.27,tile.y);
    `);
  };
  add(grid(32,28,(u,v)=>[(u-.5)*3.71,.05+.009*Math.sin(u*49+v*12)*Math.cos(25*v),(.5-v)*3.84],(u,v)=>[u*2.8,v*3.0]),floor);

  // Worn matting and blanket stacks leave the middle aisle free for the camera.
  for(const side of [-1,1]){
    // Rounded straw ticking with an uneven, bound edge.
    add(grid(50,36,(u,v)=>{
      const a=u*2*Math.PI, x=Math.cos(a), y=Math.sin(a);
      return [side*.99+.427*Math.sign(x)*Math.pow(Math.abs(x),.37),.085+.061*Math.sign(y)*Math.pow(Math.abs(y),.51)+.004*Math.sin(v*45),-.21+(v-.5)*2.87];
    },(u,v)=>[u*2,v*3]),bed);
    for(const end of [-1,1])add(ball,bed,side*.99,.085,-.21+end*1.429,.427,.06,.043);
    for(const edge of [-1,1])cord(Array.from({length:25},(_,i)=>[side*.99+edge*.425,.092+.004*Math.sin(i*1.9),-1.64+i*2.86/24]),.006,rope);
    for(let i=0;i<2;i++){
      const center=-.95+i*1.24,m=side===1?ochre:wool;
      const blanket=(u,v,lift=0)=>[side*.99+(u-.5)*.81,.164+.026*Math.sin(Math.PI*u)*Math.sin(v*Math.PI)+.008*Math.cos(u*14+v*15)+.004*Math.sin(u*25-v*5)+lift,center+(v-.5)*1.13];
      add(grid(24,30,(u,v)=>blanket(u,v),(u,v)=>[u*1.5,v*1.9]),m);
      for(const end of [0,1]){
        add(grid(24,2,(u,v)=>{const xyz=blanket(u,end);xyz[1]=T.MathUtils.lerp(xyz[1],.129,v);return xyz;}),m);
        add(grid(24,2,(u,v)=>{const xyz=blanket(end,u);xyz[1]=T.MathUtils.lerp(xyz[1],.129,v);return xyz;}),m);
      }
      for(const v0 of [.09,.125,.835,.87])add(grid(24,1,(u,v)=>blanket(u,v0+v*.014,.0025)),side===1?red:blue);
    }
    const roll=side===1?red:blue,rollZ=-1.31;
    function rolledCloth(u,v,lift=0){
      const x=(u-.5)*.64,a=v*Math.PI*2;
      const bound=Math.exp(-((Math.abs(x)-.22)**2)/.00052);
      const r=.141-.011*bound+.0023*Math.sin(x*63+2*Math.cos(a))+.0018*Math.sin(a*3+x*16)+lift;
      return [side*.99+x,.292+r*Math.cos(a),rollZ+r*.94*Math.sin(a)];
    }
    add(grid(38,30,(u,v)=>rolledCloth(u,v),(u,v)=>[u*.83,v*1.18]),roll);
    for(const start of [.055,.084,.91,.939]){
      add(grid(3,30,(u,v)=>rolledCloth(start+u*.009,v,.0011)),ochre);
    }
    for(const sign of [-1,1]){
      const endFace=grid(7,32,(u,v)=>{
        const ring=rolledCloth(sign===1?1:0,v);
        return [ring[0]+sign*.0009, .292+u*(ring[1]-.292),rollZ+u*(ring[2]-rollZ)];
      });
      add(endFace,roll);
    }
    for(const d of [-.22,.22]){
      const ring=new T.TorusGeometry(.131,.007,7,32);
      add(ring,seam,side*.99+d,.292,rollZ,1,1,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI/2));
    }
    for(const end of [-1,1]){
      const p=[];
      for(let i=0;i<=36;i++){
        const a=i/36*Math.PI*4.6,r=.022+.10*i/36;
        p.push([side*.99+end*.322,.292+r*Math.cos(a),rollZ+r*Math.sin(a)]);
      }
      cord(p,.005,roll===red?ochre:wool);
    }
  }

  // A low travelling chest and oil lamp sit against the back panel.
  add(box,wood,.42,.22,-1.61,.65,.32,.39);
  add(box,wood,.42,.397,-1.61,.69,.047,.43);
  for(const x of [.18,.67])add(box,seam,x,.23,-1.403,.047,.34,.018);
  for(const x of [.18,.67]){
    for(const y of [.10,.34])add(ball,bronze,x,y,-1.391,.011,.011,.007);
    add(box,seam,x,.422,-1.61,.046,.007,.416);
  }
  add(box,bronze,.425,.342,-1.407,.065,.098,.018);
  add(ball,dark,.425,.323,-1.394,.009,.016,.005);
  add(box,seam,.425,.238,-1.41,.641,.006,.01);
  const lamp=[.37,.42,-1.58];
  vessel(...lamp,[[.046,0],[.087,.026],[.092,.05],[.073,.072],[.032,.083],[.026,.078]],bronze);
  add(ball,bronze,.439,.464,-1.58,.069,.028,.037);
  add(ball,dark,.488,.487,-1.58,.012,.016,.013);
  jug(-.48,.048,-1.62,.77);
  for(const [x,z,size] of [[1.55,2.34,1.08],[1.90,2.61,.86],[1.91,2.22,.66]])jug(x,groundY(x+9,z-20)-.004,z,size);
  vessel(-.89,.055,1.69,[[.12,0],[.14,.025],[.19,.10],[.20,.117],[.18,.125],[.14,.058],[.10,.034]],clay);

  // Blend the lane's photographic soil into the existing road with irregular, feathered edges.
  const lane=finish(0xb9a48a,'path',.64);
  function ribbon(a,b,halfWidth,shade){
    const path=finish(shade,'earth',.58);
    path.transparent=true;path.depthWrite=false;
    path.onBeforeCompile=s=>{
      s.uniforms.trailWinter=winterMix;
      s.vertexShader='attribute float coverage;varying float trailCoverage;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n trailCoverage=coverage;');
      s.fragmentShader='varying float trailCoverage;uniform float trailWinter;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.a*=trailCoverage*(.77+.2*trailWinter);diffuseColor.rgb*=1.+trailWinter*.3;');
    };
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),coverage=[];
    const g=grid(9,34,(u,v)=>{
      const wav=.14*Math.sin(v*16)+.067*Math.sin(v*41+u),off=(u-.5)*2*(halfWidth+wav);
      coverage.push(Math.sin(u*Math.PI)**.65*Math.min(1,v*14,(1-v)*14));
      const x=a[0]+dx*v+dz/len*off,z=a[1]+dz*v-dx/len*off;
      return [x,groundY(x+9,z-20)+.008,z];
    },(u,v)=>[u*halfWidth*1.7,v*len*.8]);
    g.setAttribute('coverage',new T.Float32BufferAttribute(coverage,1));
    const m=new T.Mesh(g,path);m.receiveShadow=true;m.renderOrder=1;scene.add(m);
  }
  ribbon([-6.95,2.42],[.18,2.65],.82,0xc7b294);
  ribbon([-.15,3.0],[0,.07],.61,0x9d8066);
  for(const side of [-1,1])ribbon([side*1.87,-2.05],[side*1.87,1.94],.35,0x776247);

  let seed=401;const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  // Broken impressions of the heel and forefoot remain in the damp approach.
  const printGeometry=new T.PlaneGeometry(.115,.25);
  const imprint=document.createElement('canvas');
  imprint.width=64;imprint.height=128;
  const ink=imprint.getContext('2d');
  for(const [cx,cy,rx,ry] of [[32,35,23,31],[34,92,16,23]]){
    for(let i=0;i<140;i++){
      const a=rnd()*Math.PI*2,r=Math.sqrt(rnd());
      ink.fillStyle='rgba(80,69,55,'+(.08+rnd()*.25)+')';
      ink.beginPath();ink.ellipse(cx+rx*r*Math.cos(a),cy+ry*r*Math.sin(a),1+rnd()*5,1+rnd()*6,0,0,Math.PI*2);ink.fill();
    }
  }
  const printMap=new T.CanvasTexture(imprint);
  printMap.colorSpace=T.SRGBColorSpace;
  const pressed=new T.MeshBasicMaterial({map:printMap,transparent:true,depthWrite:false,opacity:.38});
  for(let i=0;i<17;i++){
    const onLane=i<12,x=onLane?-6.8+i*.54:-.32+(.06*(i-12)),z=onLane?2.52:2.52-(i-12)*.47;
    if(i===3||i===8)continue;
    const mesh=new T.Mesh(printGeometry,pressed);
    mesh.rotation.order='YXZ';mesh.rotation.set(-Math.PI/2,(onLane?-1.57:0)+.28*(rnd()-.5),0,'YXZ');
    mesh.position.set(x+(onLane?0:(i%2-.5)*.20),0,z+(onLane?(i%2-.5)*.20:0));mesh.position.y=groundY(mesh.position.x+9,mesh.position.z-20)+.018;mesh.renderOrder=2;scene.add(mesh);
  }
  const rock=new T.IcosahedronGeometry(1,0),grass=finish(0x8b8450);
  for(let i=0;i<130;i++){
    const t=rnd(),x=-6.7+t*6.7,z=2.53+(rnd()-.5)*1.78,size=.008+.021*rnd();
    add(rock,lane,x,groundY(x+9,z-20)+.002,z,size*(1+rnd()),size*.41,size);
  }
  for(let i=0;i<100;i++){
    const along=rnd(),side=i%2===0?-1:1,x=-6.9+along*6.2,z=2.55+side*(.67+rnd()*.37);
    for(let k=0;k<3;k++){
      const leg=.035+rnd()*.074,s=.005+rnd()*.009;
      const foot=x+.17*(rnd()-.5),off=z+.23*(rnd()-.5),a=rnd()*Math.PI*2;
      add(grid(1,2,(u,v)=>[foot+s*u*(1-.95*v)+Math.sin(a)*leg*v*v,groundY(foot+9,off-20)-.011+leg*v,off+Math.cos(a)*leg*v*v]),grass);
    }
  }

  // Scatter short pieces of straw near the pallets and threshold.
  const straw=finish(0xb79b64);
  for(let i=0;i<114;i++){
    const x=(i%2?-1:1)*(.24+rnd()*.33),z=-1.25+rnd()*2.72;
    const y=.05+.009*Math.sin((x/3.71+.5)*49+(.5-z/3.84)*12)*Math.cos(25*(.5-z/3.84));
    add(box,straw,x,y+.003,z,.025+.089*rnd(),.0024,.0034,new T.Quaternion().setFromAxisAngle(V(0,1,0),rnd()*Math.PI));
  }
  for(const [m,geometries] of parts){
    const g=mergeGeometries(geometries),mesh=new T.Mesh(g,m);
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
    geometries.forEach(part=>part.dispose());
  }
  const glow=new T.Mesh(new T.SphereGeometry(1,9,7),new T.MeshBasicMaterial({color:0xffcb79,toneMapped:false}));
  glow.material.color.multiplyScalar(6);glow.position.set(.488,.514,-1.58);glow.scale.set(.009,.022,.009);scene.add(glow);
  const light=new T.PointLight(0xffb46e,4,4,2);light.position.set(.46,.58,-1.55);scene.add(light);
  return (time,winter=false,nightLevel=0)=>{
    winterMix.value=winter?1:0;pressed.opacity=winter?.71:.38;
    light.intensity=(.17+1.09*nightLevel)*(1+.027*Math.sin(time*6.17)+.020*Math.sin(time*10.31));
    glow.scale.y=.022*(1+.12*Math.sin(time*6.17));
  };
}
