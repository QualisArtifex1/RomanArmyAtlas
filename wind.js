// Shared clock keeps the gust fronts in phase across species and shadow passes.
import * as T from 'three';
export const breeze={value:0};
export function sway(mesh,winter,amount,kind){
  const mat=mesh.material;
  const patch=shader=>{
    shader.uniforms.breeze=breeze;shader.uniforms.frost=winter;
    shader.vertexShader='uniform float breeze,frost; varying float heightT;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 field=(instanceMatrix*vec4(position,1.)).xyz;
      float lift=max(0.,field.y-instanceMatrix[3].y);
      heightT=lift;
      float gust=.65+.35*sin(field.x*.37+field.z*.27-breeze*1.65);
      float wave=sin(field.x*1.27+field.z*.58-breeze*2.24)+.35*sin(field.z*2.9-breeze*3.65);
      vec3 drift=vec3(1.,-.075,.37)*lift*${amount.toFixed(4)}*gust*(.65+.65*wave);
      ${kind==='grass'?'drift.y-=lift*.58*frost;':''}
      mat3 basis=mat3(instanceMatrix);
      transformed+=transpose(basis)*drift/max(vec3(.00001),vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2])));
    `);
  };
  const key=()=>kind+amount;
  mat.customProgramCacheKey=key;
  mat.onBeforeCompile=shader=>{
    patch(shader);
    if(kind==="grass"&&mat.map?.isCanvasTexture)shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_begin>","#include <normal_fragment_begin>\nnormal*=faceDirection;");
    shader.fragmentShader='uniform float frost; varying float heightT;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      ${kind==='grass'?`
        diffuseColor.rgb*=.64+.49*smoothstep(.0,.125,heightT);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.225,.113),frost*.68);
      `:`
        diffuseColor.rgb*=.72+.36*smoothstep(.0,4.,heightT);
        float deposits=smoothstep(.2,.83,abs((vec4(normalize(vNormal),0.)*viewMatrix).y));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.74,.81),frost*deposits*${kind==="needles"?"(.11+.66*smoothstep(.30,.94,vMapUv.y)*smoothstep(.16,.74,texture2D(map,vMapUv).g*3.7))":".77"});
      `}
    `);
  };
  if(mesh.castShadow){
    const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest,side:T.DoubleSide});
    depth.onBeforeCompile=patch;depth.customProgramCacheKey=key;mesh.customDepthMaterial=depth;
  }
}
