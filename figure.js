import * as T from 'three';

const bell=(v,r)=>Math.exp(-v*v/(r*r));
const smooth=T.MathUtils.smoothstep;

// All texture coordinates here are rest-space metres. They follow the skinned
// vertices, even where the scan has UV seams.
const noise=`
float hashSkin(vec2 p){
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hashSkin(i),hashSkin(i+vec2(1,0)),f.x),
             mix(hashSkin(i+vec2(0,1)),hashSkin(i+1.),f.x),f.y);
}
float blob(vec2 p){return exp(-dot(p,p));}
`;
function surface(material,color,vertex='',uniforms={}){
  material.customProgramCacheKey=()=>color+vertex;
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    const header='varying vec3 restPoint;\n'+Object.keys(uniforms).map(k=>'uniform float '+k+';').join('\n')+'\n';
    s.vertexShader=header+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPoint=position;\n'+vertex);
    s.fragmentShader=header+noise+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+color);
  };
}
const skin=`
  vec2 st=restPoint.xy+restPoint.z*vec2(.67,.38);
  float flush=grain(st*145.)-.5;
  float pore=grain(st*1150.);
  float fade=1.-smoothstep(.00045,.0022,length(fwidth(st)));
  float fleck=smoothstep(.82,.96,grain(st*460.));
  diffuseColor.rgb*=vec3(.97,.93,.89)*(1.+.13*flush+.09*(grain(st*47.)-.5)
       +fade*.24*(pore-.5)-.23*fleck);
`;
export function expression(head){
  const jaw={value:0},swallow={value:0};
  const motion=`
    float lower=(1.-smoothstep(.129,.141,position.y))*smoothstep(.056,.103,position.y)*smoothstep(.014,.085,position.z);
    transformed.y-=jaw*.0026*lower;
    transformed.z+=jaw*.0008*lower+swallow*.0035*exp(-pow(abs(position.x/.021),2.)-pow(abs((position.y-.071-.014*swallow)/.016),2.))*smoothstep(.0,.035,position.z);
  `;
  const face=`
    vec3 mm=restPoint*1000.;
    float x=mm.x+4., a=abs(x), y=mm.y;
    float front=smoothstep(62.,90.,mm.z);
    float eye=blob(vec2((a-31.)/19.,(y-200.)/9.));
    diffuseColor.rgb*=1.-.34*front*eye;
    diffuseColor.rgb*=1.-.29*smoothstep(194.,235.,y);
  `;
  surface(head.material,face,motion,{jaw,swallow});

  // The source oil map is too glossy under the exhibit lights.
  head.material.roughnessMap=null;
  head.material.roughness=.81;
  head.material.envMapIntensity=.22;
  for(const child of head.children)if(child.name==='stubble')surface(child.material,'',motion,{jaw,swallow});
  return (mouth,throat)=>{jaw.value=mouth;swallow.value=throat;};
}

export function livingEye(material){
  material.color.setHex(0xe6d3bd);
  material.roughness=.58;
  material.envMapIntensity=.16;
  surface(material,`
    vec2 iris=(vMapUv-vec2(.50,.523))*vec2(1.,1.04);
    float r=length(iris);
    float irisMask=1.-smoothstep(.128,.163,r);
    float pupil=1.-smoothstep(.048,.072,r);
    diffuseColor.rgb=mix(diffuseColor.rgb*.57,vec3(.042,.021,.009)+diffuseColor.rgb*.22,irisMask);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.004,.003),pupil);
    diffuseColor.rgb*=.54+.46*smoothstep(.418,.55,vMapUv.y);
    diffuseColor.rgb+=vec3(.32,.29,.24)*blob((iris+vec2(.047,.044))/.019);
  `);
}

export function anatomy(part,legs=false){
  const g=part.geometry=part.geometry.clone(),p=g.attributes.position;
  const mat=part.material=part.material.clone();
  mat.roughness=.87;mat.envMapIntensity=.37;
  surface(mat,skin+(legs?`
    float height=restPoint.y;
    diffuseColor.rgb*=.96-.25*smoothstep(.52,.68,height)-.13*(1.-smoothstep(.06,.22,height));
    diffuseColor.rgb*=1.-vec3(.06,.15,.12)*blob(vec2((height-.51)/.041,0.));
  `:`
    diffuseColor.rgb*=.96-.3*(1.-smoothstep(.0,.107,restPoint.z));
  `));
  const fingers=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=Math.sign(x);
    if(legs){
      if(y<.105||y>.70)continue;
      const dx=x-side*(.219-.147*y),shin=bell(y-.34,.091),knee=bell(y-.506,.034);
      const quad=bell(y-.612,.066);
      const center=.034*smooth(y,.34,.62);
      const outer=bell(dx*side-.019,.032);
      p.setXYZ(i,x+dx*(.15*shin+.09*knee+.135*quad),
        y,z+(z-center)*(.21*shin+.095*quad)+.008*knee*smooth(z,.04,.075)
        +.004*outer*quad-.006*bell(y-.39,.069)*(1-smooth(z,-.04,.005)));
    }else{
      const muscle=bell(z-.047,.052)*smooth(Math.abs(x),.30,.355)*(1-smooth(y,1.13,1.18));
      p.setXYZ(i,x+g.attributes.normal.getX(i)*muscle*.005,y+g.attributes.normal.getY(i)*muscle*.005,z);
      if(x<-.412&&z>.162&&y<1.058){
        const weight=smooth(z,.162,.209)*smooth(-x,.412,.438);
        fingers.push({i,x,y,z,weight,row:Math.round((y-.997)/.016)});
      }
    }
  }
  g.computeVertexNormals();g.computeBoundingSphere();
  if(!fingers.length)return;
  return (time,amount)=>{
    for(const {i,x,y,z,weight,row} of fingers){
      const curl=amount*weight*(.65+.35*Math.cos(6*time-.8*row));
      p.setXYZ(i,x-.0018*curl,y+.0008*curl,z+.0013*curl);
    }
    p.needsUpdate=true;
  };
}

export function tailor(mesh,skirt){
  const g=mesh.geometry=mesh.geometry.clone(),p=g.attributes.position;
  const m=mesh.material=mesh.material.clone();
  m.roughness=.95;m.envMapIntensity=.34;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const a=Math.atan2(x,z),edge=1-smooth(y,.015,.21);
    if(skirt){
      const fold=.009*Math.sin(13*a+4*y)+.004*Math.sin(22*a-9*y);
      p.setXYZ(i,x+edge*fold*Math.sin(a),y+edge*(.006*Math.sin(6*a)+.003*Math.sin(13*a)),z+edge*fold*Math.cos(a));
    }else{
      const fold=.0036*Math.sin(114*y+17*x+3*Math.sin(32*z))*smooth(Math.abs(x),.19,.27);
      p.setXYZ(i,x+fold*g.attributes.normal.getX(i),y,z+fold*g.attributes.normal.getZ(i));
    }
  }
  g.computeVertexNormals();
  surface(m,`
    vec3 v=restPoint;
    vec2 weave=vec2(v.x+.56*v.z,v.y);
    float wear=grain(weave*70.);
    float edge=`+(skirt?'v.y': 'v.y-1.011')+`;
    float dust=(1.-smoothstep(.0,.063,edge+.022*(wear-.5)))*(.25+.49*wear);
    float thread=1.-smoothstep(.00045,.0016,abs(edge-.009));
    float seam=thread*smoothstep(.15,.35,fract((v.x+.76*v.z)*210.));
    diffuseColor.rgb*=vec3(.76,.64,.58)*(.91+.17*wear+.16*(grain(weave*880.)-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.083,.041),dust);
    diffuseColor.rgb+=seam*vec3(.116,.066,.035);
  `);
}

export function contact(root){
  for(const x of [-.2,.2]){
    const shadow=new T.Mesh(new T.PlaneGeometry(.30,.52),new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:'varying vec2 q; void main(){ q=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:'varying vec2 q; void main(){ vec2 d=vec2(q.x,max(abs(q.y)-.12,0.)); gl_FragColor=vec4(.055,.031,.02,.55*exp(-dot(d,d)*29.)); }'
    }));
    shadow.rotation.x=-Math.PI/2;shadow.position.set(x,-.002,.057);root.add(shadow);
  }
}

// Each interval has its own seeded timings. Sampling by time keeps pause and
// slow frames from restarting the animation or accumulating pose offsets.
export function idle(t){
  const n=Math.floor(t/16),u=t-16*n;
  const random=k=>T.MathUtils.euclideanModulo(Math.sin(n*31.83+k*123.13)*23794,1);
  const hold=(start,rise,duration,fall)=>smooth(u,start,start+rise)-smooth(u,start+rise+duration,start+rise+duration+fall);
  const shift=(n%2?-1:1)*hold(1+random(1)*3,1.68,4+random(2)*3,2.16);
  const glance=delay=>(n%2?-1:1)*(hold(1+random(3)*2+delay,.58,1+random(4),.77)
      -.83*hold(7+random(5)*3+delay,.77,1.68,.96));
  const throat=hold(4+random(6)*8,.24,.06,.39);
  const inhale=hold(3+random(7)*5,1.75,.23,2.74);
  const fingers=hold(2+random(8)*10,.37,.38,.68);
  return {shift,glance,throat,inhale,fingers};
}

export function soldierSkin(material){
  surface(material,skin+`
    float ankle=1.-smoothstep(.04,.21,restPoint.y);
    float hem=smoothstep(.53,.68,restPoint.y)*(1.-smoothstep(.74,.90,restPoint.y));
    diffuseColor.rgb*=.97-.24*hem-.11*ankle;
  `);
}
