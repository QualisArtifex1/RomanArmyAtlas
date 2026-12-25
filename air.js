import * as T from 'three';

// Camp-only HDR pipeline. Opaque depth is shared by contact shading and
// atmospheric scattering. Leave the standalone equipment renderer untouched.
const screen=`
  varying vec2 coord;
  void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const common=`
  #include <packing>
  varying vec2 coord;
  uniform sampler2D frameColor,frameDepth;
  uniform mat4 eyeToWorld;
  uniform vec2 lens,clipRange,pixel;
  uniform vec3 lightDir;
  uniform float cold,day,amber;
  float depthAt(vec2 uv){
    return -perspectiveDepthToViewZ(texture2D(frameDepth,uv).x,clipRange.x,clipRange.y);
  }
  vec3 eyeRay(vec2 uv){return vec3((2.*uv-1.)*lens,-1.);}
  vec3 eyePos(vec2 uv){return eyeRay(uv)*depthAt(uv);}
  float rand(vec2 p){return fract(52.982*.1*10.*fract(dot(p,vec2(.06711056,.00583715))));}
`;
const gather=common+`
  uniform mat4 sunMatrix;
  uniform sampler2D shade;
  // Use the shorter depth difference to avoid pulling foreground silhouettes
  // onto the sky or the ground behind them.
  vec3 gradient(vec3 p,vec2 offset){
    vec3 l=p-eyePos(coord-offset),r=eyePos(coord+offset)-p;
    return abs(l.z)<abs(r.z)?l:r;
  }
  float occlusion(vec3 p,float j){
    if(-p.z>108.)return 0.;
    vec3 n=normalize(cross(gradient(p,vec2(pixel.x,0.)),gradient(p,vec2(0.,pixel.y))));
    float radius=clamp(.14-.025*p.z,.16,1.1);
    vec2 span=min(vec2(.115),radius/(-2.*p.z*lens));
    vec2 dir=vec2(cos(j*6.283),sin(j*6.283));
    float value=0.;
    for(int i=0;i<12;i++){
      float u=(float(i)+.4+j*.55)/12.;
      vec3 v=eyePos(clamp(coord+span*dir*u,vec2(0.),vec2(1.)))-p;
      float d2=max(dot(v,v),.000001);
      float weight=max(0.,1.-d2/(radius*radius));
      value+=max(dot(n,v)*inversesqrt(d2)-.107,0.)*weight;
      dir=mat2(-.737,.676,-.676,-.737)*dir;
    }
    return min(.65,value*.182)*(1.-smoothstep(65.,108.,-p.z));
  }
  float sunSample(vec3 q){
    vec2 border=abs(q.xy-.5);
    float inside=1.-smoothstep(.44,.5,max(border.x,border.y));
    float z=unpackRGBAToDepth(texture2D(shade,q.xy));
    return mix(1.,step(q.z-.00018,z),inside);
  }
  void main(){
    vec3 p=eyePos(coord);
    float j=rand(gl_FragCoord.xy);
    float ao=occlusion(p,j);
    vec3 start=eyeToWorld[3].xyz;
    vec3 ray=mat3(eyeToWorld)*normalize(p);
    float len=min(length(p),68.);
    vec3 q0=(sunMatrix*vec4(start,1.)).xyz;
    vec3 dq=mat3(sunMatrix)*ray*len;
    float lightAir=0.;
    if(lightDir.y>0. && day>.005){
      for(int i=0;i<10;i++){
        float t=(float(i)+j)*.1;
        float height=start.y+ray.y*t*len;
        float density=exp(-.145*max(height,0.));
        lightAir+=density*sunSample(q0+t*dq);
      }
    }
    // Highlight energy is kept separate until after the depth-aware filter.
    vec3 energy=texture2D(frameColor,coord).rgb;
    float bright=max(max(energy.r,energy.g),energy.b);
    gl_FragColor=vec4(ao,lightAir*.1,log2(1.-p.z),min(5.,max(bright-1.26,0.)));
  }
`;
const finish=common+`
  uniform sampler2D airBuffer;
  uniform vec2 tap;
  void main(){
    vec3 pos=eyePos(coord);
    float distanceM=length(pos);
    float logZ=log2(1.-pos.z);
    vec2 packedAir=vec2(0.);
    float weights=0.,flare=0.;
    for(int i=-1;i<=1;i++)for(int k=-1;k<=1;k++){
      vec2 offset=vec2(float(i),float(k));
      vec4 sampleV=texture2D(airBuffer,coord+offset*tap);
      float w=exp(-abs(sampleV.b-logZ)*34.-dot(offset,offset)*.52);
      packedAir+=sampleV.rg*w;weights+=w;
      flare+=sampleV.a;
    }
    packedAir/=max(.015,weights);
    vec3 ray=normalize(mat3(eyeToWorld)*pos);
    vec3 start=eyeToWorld[3].xyz;
    float face=max(0.,dot(ray,lightDir));
    float forward=pow(face,7.);
    float sky=step(clipRange.y*.98,-pos.z);
    vec3 color=texture2D(frameColor,coord).rgb;
    color*=1.-packedAir.x*.85;
    // Integrate exponential haze between eye and surface. Above the camp,
    // looking down, the thin air at the camera contributes very little.
    float y0=max(0.,start.y),y1=max(0.,start.y+ray.y*distanceM);
    float k=(y1-y0)*.051;
    float column=abs(k)<.001?1.:(1.-exp(-k))/k;
    float airDepth=max(distanceM-2.,0.)*exp(-y0*.051)*column;
    float extinction=.0032+.0018*cold+.0026*amber;
    float haze=(1.-exp(-airDepth*extinction))*(1.-sky);
    vec3 horizon=mix(vec3(.009,.017,.037),vec3(.39,.544,.71),day);
    horizon=mix(horizon,vec3(.84,.435,.22),amber*(.27+.7*forward));
    color=mix(color,horizon,haze);
    float beam=packedAir.y*(1.-exp(-min(distanceM,68.)*.033));
    vec3 scatter=mix(vec3(1.,.89,.69),vec3(1.,.435,.134),amber);
    color+=scatter*beam*day*(.021+.048*forward+amber*(.049+.139*forward));
    // Small, HDR-dependent halation at flame edges and solar highlights.
    vec3 spill=vec3(0.);
    if(flare>.001||day<.88){
      for(int i=0;i<8;i++){
        float a=float(i)*2.39996;
        vec2 stepUV=vec2(cos(a),sin(a))*pixel*(3.+float(i)*1.55);
        spill+=clamp(texture2D(frameColor,coord+stepUV).rgb-1.,0.,4.);
      }
    }
    color+=spill*.019+vec3(1.,.65,.30)*flare*.0028;
    color*=vec3(1.014,1.,.979);
    gl_FragColor=vec4(max(color,vec3(0.)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(rand(gl_FragCoord.xy)-.5)/255.;
  }
`;

export function campAir(renderer){
  const supported=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
  if(!supported)return null;
  const size=new T.Vector2();
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
  const frame=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:depth});
  const low=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const u={};
  for(const [key,value] of Object.entries({
    frameColor:frame.texture,frameDepth:depth,airBuffer:low.texture,shade:null,
    eyeToWorld:new T.Matrix4(),sunMatrix:new T.Matrix4(),lightDir:new T.Vector3(),
    lens:new T.Vector2(),clipRange:new T.Vector2(),pixel:new T.Vector2(),tap:new T.Vector2(),
    day:1,cold:0,amber:0
  }))u[key]={value};
  const plane=new T.PlaneGeometry(2,2),camera2D=new T.OrthographicCamera(-1,1,1,-1,0,1);
  function pass(fragmentShader,toneMapped){
    const mat=new T.ShaderMaterial({uniforms:u,vertexShader:screen,fragmentShader,toneMapped,depthWrite:false,depthTest:false});
    const mesh=new T.Mesh(plane,mat);mesh.frustumCulled=false;return mesh;
  }
  const prepare=pass(gather,false),composite=pass(finish,true);
  const limited=renderer.capabilities.maxTextures<16||matchMedia('(pointer: coarse)').matches;
  const render=(scene,camera,light,sky,winter)=>{
    renderer.getDrawingBufferSize(size);
    const scale=Math.min(1,Math.sqrt((limited?1250000:2600000)/(size.x*size.y)));
    const w=Math.max(1,Math.round(size.x*scale)),h=Math.max(1,Math.round(size.y*scale));
    const divisor=limited?3:2;
    frame.setSize(w,h);low.setSize(Math.ceil(w/divisor),Math.ceil(h/divisor));
    u.pixel.value.set(1/w,1/h);u.tap.value.set(1/low.width,1/low.height);
    const fog=scene.fog.density;scene.fog.density=0;
    renderer.setRenderTarget(frame);
    renderer.render(scene,camera);
    scene.fog.density=fog;
    u.eyeToWorld.value.copy(camera.matrixWorld);
    u.sunMatrix.value.copy(light.shadow.matrix);u.shade.value=light.shadow.map.texture;
    u.lightDir.value.copy(sky.sun.value);u.day.value=sky.day.value;u.amber.value=sky.glow.value;
    u.cold.value=winter?1:0;
    u.lens.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    u.clipRange.value.set(camera.near,camera.far);
    renderer.setRenderTarget(low);renderer.render(prepare,camera2D);
    renderer.setRenderTarget(null);renderer.render(composite,camera2D);
  };
  // Match the actual output formats so the first draw reuses these programs.
  render.warm=(scene,camera)=>{
    const previous=renderer.getRenderTarget();
    try{
      renderer.setRenderTarget(frame);
      // The stock compile traversal also visits hidden equipment and exhibits.
      // Use a temporary group of references so the real hierarchy is unchanged.
      const visible=new T.Group();
      scene.traverseVisible(o=>{
        if(o.isMesh||o.isPoints||o.isSprite||o.isLine)visible.children.push(o);
      });
      renderer.compile(visible,camera,scene);
      renderer.setRenderTarget(low);renderer.compile(prepare,camera2D);
      renderer.setRenderTarget(null);renderer.compile(composite,camera2D);
    }finally{renderer.setRenderTarget(previous);}
  };
  return render;
}

// On broad receivers, search the light's depth map for the closest obstruction.
// A post touching soil has a sharp base and a softer shadow at its far end.
export function softenGround(material){
  const compile=material.onBeforeCompile,base=T.ShaderChunk.shadowmap_pars_fragment;
  const start=base.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  const end=base.indexOf('#elif',start+8);
  if(start<0||end<0)return;
  const chunk=base.slice(0,start)+`
    #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
      vec2 px=1./shadowMapSize;
      vec2 uv=shadowCoord.xy;
      float gap=0.;
      for(int j=0;j<4;j++){
        vec2 stepUV=vec2(j%2==0?-1.:1.,j<2?-1.:1.)*px*1.35;
        float z=unpackRGBAToDepth(texture2D(shadowMap,uv+stepUV));
        gap=max(gap,shadowCoord.z-z);
      }
      float radius=clamp(1.17+gap*shadowRadius,1.17,5.3);
      float a=6.283*fract(52.982*fract(dot(floor(uv*shadowMapSize),vec2(.06711,.00584))));
      vec2 dir=vec2(cos(a),sin(a));
      shadow=0.;
      for(int j=0;j<16;j++){
        vec2 shift=px*dir*radius*sqrt((float(j)+.5)/16.);
        shadow+=texture2DCompare(shadowMap,uv+shift,shadowCoord.z);
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      shadow*=.0625;
      shadow=mix(shadow,1.,smoothstep(.445,.5,max(abs(uv.x-.5),abs(uv.y-.5))));
  `+base.slice(end);
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',chunk);
  };
}

// Quantize travel in light space so a stationary roof edge stays stable while
// orbiting or walking. The map covers the visible street ahead of the walker.
const direction=new T.Vector3(),across=new T.Vector3(),vertical=new T.Vector3(),focus=new T.Vector3();
const up=new T.Vector3(0,1,0);
export function trackShadow(light,camera,controls,walking,skyView){
  const cam=light.shadow.camera;
  if(walking||skyView){
    direction.subVectors(light.position,light.target.position).normalize();
    const extent=skyView?51:27;
    if(cam.right!==extent){
      Object.assign(cam,{left:-extent,right:extent,top:extent,bottom:-extent});
      cam.updateProjectionMatrix();
    }
    const pitch=2*extent/light.shadow.mapSize.x;
    across.crossVectors(up,direction).normalize();vertical.crossVectors(direction,across);
    focus.subVectors(controls.target,camera.position);focus.y=0;
    focus.normalize().multiplyScalar(skyView?28:10).add(camera.position);focus.y=1.25;
    for(const axis of [across,vertical,direction]){
      const d=focus.dot(axis);focus.addScaledVector(axis,Math.round(d/pitch)*pitch-d);
    }
    light.target.position.copy(focus);light.position.copy(focus).addScaledVector(direction,115);
  }
  light.shadow.radius=235*.009*light.shadow.mapSize.x/(2*cam.right);
  light.shadow.normalBias=Math.max(.004,cam.right*.00034);
  light.shadow.bias=-.000024-cam.right*.00000055;
}
