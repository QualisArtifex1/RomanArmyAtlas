import * as T from 'three';

// Local solar time at an illustrative latitude in central Gaul.
export function sunDirection(hour,winter){
  const latitude=47*Math.PI/180,declination=(winter?-21:21)*Math.PI/180;
  const h=(hour-12)*Math.PI/12,cd=Math.cos(declination),sd=Math.sin(declination);
  return new T.Vector3(-cd*Math.sin(h),Math.sin(latitude)*sd+Math.cos(latitude)*cd*Math.cos(h),
    Math.sin(latitude)*cd*Math.cos(h)-Math.cos(latitude)*sd);
}

export function campSky(){
  const root=new T.Group(),sun={value:new T.Vector3()},day={value:1},glow={value:0};
  const cloudsMap=new T.TextureLoader().load(new URL('./assets/materials/camp-clouds.jpg',import.meta.url).href);
  cloudsMap.wrapS=T.RepeatWrapping;
  const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sun,day,glow,cloudsMap:{value:cloudsMap}},
    vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;uniform vec3 sun;uniform float day,glow;uniform sampler2D cloudsMap;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      float cloud(vec2 p){return .53*noise(p)+.26*noise(p*2.07+7.)+.14*noise(p*4.19)+.07*noise(p*8.33);}
      void main(){
        vec3 dir=normalize(direction);float el=max(dir.y,0.);
        float facing=clamp(dot(dir,sun),-1.,1.);
        vec3 zenith=mix(vec3(.0018,.003,.011),vec3(.055,.204,.49),day);
        vec3 horizon=mix(vec3(.010,.017,.035),vec3(.60,.766,.95),day);
        horizon=mix(horizon,vec3(1.62,.54,.16),glow*(.35+.65*pow(max(facing,0.),2.)));
        vec3 sky=mix(horizon,zenith,smoothstep(0.,.85,pow(el,.65)));
        sky+=vec3(2.3,.86,.23)*glow*pow(max(facing,0.),13.)*exp(-3.*el);
        vec2 uv=dir.xz/(el+.12)*1.35;
        vec2 sphereUV=vec2(atan(dir.z,dir.x)/6.283185+.5,asin(clamp(dir.y,-1.,1.))/3.14159+.5);
        vec3 photo=texture2D(cloudsMap,sphereUV).rgb;
        float saturation=(photo.b-photo.r)/max(.18,photo.b);
        float clouds=mix(smoothstep(.49,.72,cloud(uv*vec2(.83,1.3))),
          (1.-smoothstep(.07,.36,saturation))*smoothstep(.17,.67,photo.r),smoothstep(.025,.13,el));
        vec3 cloudCol=mix(vec3(.007,.011,.025),vec3(.68,.77,.88),day);
        cloudCol=mix(cloudCol,vec3(1.25,.54,.29),glow*(.46+.54*max(facing,0.)));
        float towards=max(facing,0.);
        float silver=pow(towards,9.)*4.*clouds*(1.-clouds);
        cloudCol*=.46+.86*photo.r;
        cloudCol+=mix(vec3(.92,.96,1.),vec3(1.8,.63,.13),glow)*silver*day;
        cloudCol=mix(cloudCol,vec3(.123,.083,.157),glow*.48*(1.-towards)*smoothstep(.03,.45,el));
        sky=mix(sky,cloudCol,clouds*smoothstep(-.045,.10,dir.y)*.85);
        sky=mix(sky,sky*vec3(.73,.66,.95),glow*smoothstep(.08,.50,el)*.75);
        float disk=smoothstep(cos(.007),cos(.0044),facing)*smoothstep(-.017,.008,sun.y);
        sky+=vec3(8.,mix(2.2,7.,day),mix(.55,5.,day))*disk*(1.-.7*clouds);
        float scatter=pow(towards,46.)*.38+pow(towards,580.)*.87+pow(towards,3800.)*1.4;
        sky+=mix(vec3(1.,.91,.70),vec3(1.9,.53,.086),glow)*scatter*smoothstep(-.085,.06,sun.y)*(1.-.78*clouds);
        vec3 moonDir=normalize(vec3(.43,.73,-.53));
        float m=max(dot(dir,moonDir),0.);
        float moonVis=(1.-smoothstep(-.23,-.08,sun.y))*(1.-.95*clouds);
        float maria=.7+.3*cloud(dir.xz*490.);
        sky+=vec3(.65,.79,1.)*moonVis*(.035*pow(m,105.)+.145*pow(m,1800.)+2.5*maria*smoothstep(.999972,.999985,m));
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`});
  const dome=new T.Mesh(new T.SphereGeometry(610,48,28),material);dome.renderOrder=-99;dome.frustumCulled=false;root.add(dome);
  let seed=1197;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const positions=[],colors=[],radii=[];
  for(let i=0;i<5300;i++){
    const y=rand()*2-1,phi=rand()*2*Math.PI,r=Math.sqrt(1-y*y);
    positions.push(595*r*Math.cos(phi),595*y,595*r*Math.sin(phi));
    const t=rand();colors.push(.78+.22*t,.82+.15*t,1.-.34*t);radii.push(.9+2.6*rand()**6);
  }
  const g=new T.BufferGeometry();for(const [key,data,n] of [['position',positions,3],['color',colors,3],['radius',radii,1]])g.setAttribute(key,new T.Float32BufferAttribute(data,n));
  const night={value:0},starMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,uniforms:{night},
    vertexShader:`attribute float radius;varying vec3 tint;varying float elevation;void main(){vec3 p=mat3(modelMatrix)*position;elevation=normalize(p).y;tint=color;gl_PointSize=radius;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float night;varying vec3 tint;varying float elevation;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint,night*smoothstep(.015,.20,elevation)*(1.-smoothstep(.18,1.,r)));}`});
  const stars=new T.Points(g,starMat);stars.frustumCulled=false;root.add(stars);
  return {root,sun,day,glow,update(hour,winter,lights){
    const dir=sunDirection(hour,winter),height=dir.y,smooth=T.MathUtils.smoothstep;
    const daylight=smooth(height,-.158,.235),sunset=Math.exp(-((height-.027)**2)/.024);
    sun.value.copy(dir);day.value=daylight;glow.value=sunset;night.value=1-smooth(height,-.24,-.06);
    stars.visible=night.value>.001;stars.rotation.set(.82,(hour-12)*Math.PI/12,0,'ZXY');
    const {key,fill,rim,hemi,scene,renderer}=lights;
    // A dim, high moon provides readable silhouettes after the sun has set.
    const solar=height>-.025,moon=new T.Vector3(.43,.73,-.53).normalize();
    key.position.copy(solar?dir:moon).multiplyScalar(115).add(key.target.position);
    key.color.set(solar?0xff9447:0xb2cdff).lerp(new T.Color(0xfff2d8),solar?smooth(height,.015,.49):0);
    key.intensity=solar?(1.94*smooth(height,-.012,.098)+1.76*smooth(height,.062,.53)):.445*night.value;
    hemi.color.setHex(0x7997d0).lerp(new T.Color(0xc2dcff),daylight);
    hemi.groundColor.setHex(winter?0xbac6d6:0x967957);
    hemi.intensity=.235+.72*daylight+.13*sunset;
    fill.intensity=0;rim.intensity=0;
    scene.environmentIntensity=.048+.344*daylight+.045*sunset;
    scene.environmentRotation.y=Math.atan2(dir.x,dir.z)-.63;
    scene.fog.color.setHex(0x1c273a).lerp(new T.Color(0xb9cdcf),daylight).lerp(new T.Color(0xcc9475),sunset*.7);
    scene.fog.density=winter?.0056:.0043;renderer.toneMappingExposure=1.22-.17*daylight-.095*Number(winter)*daylight;
  }};
}
