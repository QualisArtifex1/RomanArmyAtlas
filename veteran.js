import * as T from 'three';

// Portrait geometry in model space. Leave the camp's shared actor meshes intact.
export function fitVeteran(face) {
  const blink={value:0}, gaze={value:0};
  face.scale.set(.168,.165,.164);
  face.position.set(.0004,1.515,.037);
  face.traverse(part=>{
    if(!part.isMesh)return;
    const g=part.geometry=part.geometry.clone(),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const neck=1-T.MathUtils.smoothstep(y,-.72,-.49);
      const crown=T.MathUtils.smoothstep(y,.36,.61);
      // Tuck the cut edge below the folded collar and compress hair under the bowl.
      x*=1-.25*neck-.12*crown;
      z=z*(1-.28*neck-.10*crown)+neck*.14;
      // Reduce the flare of the bust at the nape.
      const nape=1-T.MathUtils.smoothstep(y,-.51,-.385);
      z+=Math.max(0,-z-.29)*nape*.93;
      y-=neck*.26+crown*.14;
      const falloff=(a,b)=>Math.exp(-a*a-b*b);
      if(z>.39){
        y-=.028*falloff((Math.abs(x)-.167)/.071,(y+.211)/.063);
        y-=.017*falloff((Math.abs(x)-.104)/.082,(y-.25)/.05);
      }
      p.setXYZ(i,x,y,z);
    }
    g.computeBoundingSphere();
    part.castShadow=part.receiveShadow=true;
    const mat=part.material=new T.MeshStandardMaterial({map:part.material.map,
      color:0xeac3a8,roughness:.63,metalness:0,envMapIntensity:.40});
    mat.map.anisotropy=8;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.lid=blink;shader.uniforms.look=gaze;
      shader.vertexShader='varying vec3 vFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvFace=position;');
      shader.fragmentShader=`
        varying vec3 vFace;
        uniform float lid,look;
        float grain(vec3 p){
          p=fract(p*.1031);p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        float fb(vec3 p){
          vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(mix(grain(i),grain(i+vec3(1,0,0)),f.x),
            mix(grain(i+vec3(0,1,0)),grain(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(grain(i+vec3(0,0,1)),grain(i+vec3(1,0,1)),f.x),
            mix(grain(i+vec3(0,1,1)),grain(i+vec3(1,1,1)),f.x),f.y),f.z);
        }
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 pos=vFace;
        float side=sign(pos.x);
        float faceFront=smoothstep(.31,.47,pos.z);
        vec2 eye=vec2(abs(pos.x)-.205,pos.y-.164);
        float lidArc=1.-pow(clamp(abs(eye.x)/.075,0.,1.),2.);
        float aperture=smoothstep(.0,.007,.026*lidArc-abs(eye.y+.002))*faceFront;
        vec2 iris=vec2(eye.x*side-.006*look,eye.y-.004);
        float r=length(iris);
        float skinDetail=1.-aperture;
        float aa=1.-smoothstep(.004,.012,length(fwidth(pos)));
        float pores=fb(pos*285.)-.50;
        float marks=fb(pos*45.);
        float beard=(1.-smoothstep(-.30,-.055,pos.y+.29*abs(pos.x)))
          *smoothstep(.02,.3,pos.z)*(smoothstep(-.60,-.48,pos.y));
        float lip=length((pos.xy+vec2(.0,.214))*vec2(6.,18.));
        beard*=smoothstep(.78,1.15,lip);
        diffuseColor.rgb*=1.+skinDetail*(.23*(marks-.5)+aa*(.42*pores-.60*beard*smoothstep(.57,.93,fb(pos*186.))));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.61,.67,.72),beard);
        diffuseColor.rgb*=.72+.28*smoothstep(-.77,-.47,pos.y);
        diffuseColor.rgb*=1.-.44*smoothstep(.11,.39,pos.y);
        vec3 brown=mix(vec3(.062,.026,.011),vec3(.145,.064,.022),smoothstep(-.01,.024,-iris.y));
        brown*=.8+.4*fb(pos*320.);
        brown*=.08+.92*smoothstep(.012,.016,r);
        brown*=1.-.66*smoothstep(.024,.031,r);
        diffuseColor.rgb=mix(diffuseColor.rgb,brown,aperture*(1.-smoothstep(.029,.034,r)));
        float glint=(1.-smoothstep(.001,.005,length(iris-vec2(-.010,.007))))*aperture;
        diffuseColor.rgb+=glint*vec3(.86,.89,.97);
        float margin=.032-.061*lid;
        float top=margin*lidArc-.001;
        float closed=faceFront*smoothstep(.0,.012,lidArc)*smoothstep(.0,.24,lid)
          *smoothstep(top-.004,top+.002,eye.y)*(1.-smoothstep(.028,.048,eye.y));
        vec3 fold=vec3(.39,.17,.096)*(.88+.14*pores+.16*marks);
        fold*=.30+.70*smoothstep(.002,.013,eye.y-top);
        diffuseColor.rgb=mix(diffuseColor.rgb,fold,closed);
      `);
    };
  });
  return (closure,look)=>{blink.value=closure;gaze.value=look};
}
