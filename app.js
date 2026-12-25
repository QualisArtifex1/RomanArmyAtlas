import {campAir,softenGround,trackShadow} from './air.js?v=load34b';
import * as T from 'three';
import {startCampModels} from './camp-assets.js';
import {mappedSurface,photoMap} from './materials.js?v=finish13';
import {exhibitBase} from './exhibit.js?v=studio15';
import {streetWalk} from './street-walk.js';
import {campSky,sunDirection} from './daylight.js?v=light33';
import {RGBELoader} from './vendor/RGBELoader.js';
import {campGround} from './ditch.js?v=soil32';
import {fieldSurface,winterCover,campMeadow} from './landscape.js?v=grove34';
import {OrbitControls} from './vendor/OrbitControls.js';
import {artifacts,loadArtifactScan} from './artifacts.js?v=grove34';
import {units,kit,camp} from './content.js?v=grove34';

let soldiers,gear,campModule,campPoints={},navigation=0;
const $=id=>document.getElementById(id);
const guide=$('guide'),stage=$('world'),markers=$('markers');
const glyphs={meadow:'♧',hearth:"♨",segmented:"▤",belt:"▱",baldric:"╱",tunic:"◇",scarf:"∿",sandals:"⋮",dagger:"†",pack:"▣",legion:'◈',cohort:'▦',maniple:'▥',century:'▤',tent:'⋮',soldier:'♙',helmet:'◠',mail:'◇',shield:'⬭',sword:'†',pilum:'↑',camp:'▣',quarters:'⌂',crossroads:'✛',gate:'⌂',tower:'♜',rampart:'▥',ditch:'∪',ditchwood:'⋀',stakes:'⋀',command:'△',tents:'⋀'};
let current='soldier', mode='army', armyLast='soldier', campLast='camp';
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let view,renderer,scene,camera,controls,light,fill,rim,skyLight,world,ground,displayStage, updater, markers3d=[];
const lightingMaps={};
let winter=false,wornArmor='mail';
let renderAir,sky,solarHour=15,skyView=false;
let scanId,scanMode=false,scanGroup,scanRequest=0,portrait=false;
let targetPose,defaultPose,walking=false,street;
const walkKeys=new Set();
const walkAim=new T.Vector3();
const cache=new Map();
let sceneTime=0,last=0,lastUnitsUpdate=-1;
const vec=(x,y,z)=>new T.Vector3(x,y,z);

function menuGroup(label,items){
  const section=document.createElement('section'),heading=document.createElement('p');
  heading.className='section-label';heading.textContent=label;section.append(heading);
  for(const [id,item] of Object.entries(items)){
    const button=document.createElement('button');
    button.className='guide-button';button.dataset.item=id;
    button.setAttribute('aria-pressed',String(id===current));
    button.innerHTML='<span class="glyph" aria-hidden="true">'+glyphs[id]+'</span><strong>'+item.name+'</strong><em lang="la">'+item.latin+'</em>';
    button.onclick=()=>go(id);
    section.append(button);
  }
  return section;
}
function updateGuide(){
  guide.replaceChildren(...(mode==='army'?[menuGroup('Formations',units),...Object.entries({Armor:['helmet','mail','segmented','shield'],Clothing:['tunic','belt','sandals','scarf'],Weapons:['sword','dagger','pilum','baldric'],'Marching kit':['pack']}).map(([label,ids])=>menuGroup(label,Object.fromEntries(ids.map(id=>[id,kit[id]]))))]:[menuGroup('Camp landmarks',camp)]));
}
function updateInterface(){
  const data=units[current]||kit[current]||camp[current];
  $('era').textContent=mode==='camp'?'Late Republic / Camp plan':kit[current]?'Late Republic / Equipment':'Late Republic / Army explorer';
  $('title').textContent=data.name;$('subtitle').textContent=data.latin;$('subtitle').lang='la';
  $('fact-type').textContent=data.tag;
  $('fact-title').textContent=data.latin;$('fact-title').lang='la';
  $('fact-copy').textContent=data.copy;
  const btn=$('next');
  btn.hidden=!data.next&&!kit[current];
  btn.textContent=kit[current]?'← Back to legionary':data.next?'Explore '+(units[data.next]||kit[data.next]||camp[data.next]).name+' →':'';
  btn.onclick=()=>go(kit[current]?'soldier':data.next);
  if(current==='quarters'&&renderer){
    btn.hidden=false;btn.textContent='Enter the tent →';
    btn.onclick=()=>{toggleWalk(true);street.visit(3,true);controls.update();};
  }
  $('fit-views').hidden=current!=='soldier'||!renderer;
  $('armor-choice').hidden=current!=='soldier';
  if(current==='segmented'||current==='soldier'&&wornArmor==='segmented'){
    $('era').textContent='Early Empire / Armor comparison';
    if(current==='soldier'){$('fact-type').textContent='Early imperial armor comparison';$('fact-copy').textContent='The same legionary wears segmented plates for comparison. Switch back to mail to see the Caesar-era reconstruction.';}
  }else if(kit[current]&&!artifacts[current])$('era').textContent='Roman army / Equipment';
  $('army-mode').setAttribute('aria-pressed',String(mode==='army'));
  $('camp-mode').setAttribute('aria-pressed',String(mode==='camp'));
  $('daylight').hidden=mode!=='camp'||!renderer;
  $('season').hidden=mode!=='camp'||!renderer;
  $('walk').hidden=mode!=='camp'||!renderer;
  $('object-switch').hidden=!artifacts[current]||!renderer;
  $('portrait').hidden=current!=='soldier'||!renderer;
  $('portrait').setAttribute('aria-pressed',String(portrait));
  $('scan-credit').hidden=!scanMode;
  for(const button of guide.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.item===current));
}
function creditLink(href,label){
  const link=document.createElement('a');link.href=href;link.target='_blank';link.rel='noopener';link.textContent=label;return link;
}
function setArtifactMode(active){
  scanMode=active;
  $('stage').toggleAttribute('data-scan',active);
  if(active)syncAddress(scanId);
  const item=artifacts[scanId];
  $('replica').setAttribute('aria-pressed',String(!active));
  $('artifact').setAttribute('aria-pressed',String(active));
  if(world)world.visible=!active;
  if(scanGroup)scanGroup.visible=active;
  updateInterface();
  controls.maxPolarAngle=active?Math.PI*.998:Math.PI*.496;
  if(active){
    renderer.toneMappingExposure=item.place==='Bibracte'?1.35:.88;
    scene.environmentIntensity=item.place==='Bibracte'?1.48:.93;
  }else applyLight();
  if(!active)return;
  $('object-switch').hidden=Boolean(item.standalone);
  const ids=Object.keys(artifacts),following=ids[(ids.indexOf(scanId)+1)%ids.length];
  $('next').textContent='Next scan · '+artifacts[following].title;
  $('next').onclick=()=>openScan(following);
  if(item.standalone)for(const button of guide.querySelectorAll('button'))button.setAttribute('aria-pressed','false');
  $('era').textContent='Field guide / Artifact scan';
  $('title').textContent=item.heading||kit[current].name;
  $('subtitle').textContent=item.place||kit[current].latin;
  $('subtitle').lang=item.place?'en':'la';
  $('fact-type').textContent=item.period;$('fact-title').textContent=item.title;
  $('fact-title').lang='en';$('fact-copy').textContent=item.copy;
  const credit=$('scan-credit');credit.replaceChildren();
  if(item.byline)credit.append(item.byline+" ");
  if(item.authors)credit.append(item.authors+' (2024). ');
  credit.append(creditLink(item.catalog,item.credit+' · catalog'));
  if(item.rights)credit.append(' · ',creditLink(item.rights,item.license));
  if(item.viewer){
    credit.append('. Mesh converted and simplified for the atlas. ',creditLink(item.viewer,'Original viewer ↗'));
  }
}
function artifactPose(){
  const eye=artifacts[scanId].eye||(scanId==='helmet'?[.24,.16,.56]:[.034,.028,.62]);
  return [0,0,0,...eye.map(v=>v*1.13)];
}
function openScan(id){
  go(equipmentFor(id),false,id);
}
function equipmentFor(id){
  const item=artifacts[id];
  return item.standalone?'pack':item.compare||id;
}
const scanLinks=$('scan-links');
for(const [id,item] of Object.entries(artifacts)){
  const group={haltern:'Arms and armor',eagle:'Everyday objects',shield:'Bibracte fragments and fittings'}[id];
  if(group){const h=document.createElement('h3');h.textContent=group;scanLinks.append(h);}
  const link=document.createElement('a');
  link.href='?scan='+id;link.textContent=item.title;
  link.onclick=event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();$('scan-list').close();openScan(id);
  };
  scanLinks.append(link);
}
$('scan-index').onclick=()=>$('scan-list').showModal();
function cancelScan(){
  scanRequest++;$('artifact').disabled=false;$('artifact').textContent='Artifact scan';
}
$('replica').onclick=()=>{
  go(current);
};
$('artifact').onclick=()=>showScan(current==='helmet'?'haltern':current);
async function showScan(id){
  if(scanMode)return;
  scanId=id;
  if(artifacts[id].standalone||view===cache.get('scan-holder')){
    $('title').textContent=artifacts[id].heading||kit[current].name;$('subtitle').textContent=artifacts[id].place||kit[current].latin;
    $('fact-title').textContent='Loading scan…';$('fact-copy').textContent='';
    $('object-switch').hidden=true;world.visible=false;
  }

  const request=++scanRequest,button=$('artifact');
  button.disabled=true;button.textContent='Loading scan…';
  try{
    const model=await loadArtifactScan(id);
    if(request!==scanRequest)return;
    scanGroup=model;scene.add(model);setArtifactMode(true);
    place(artifactPose(),true);
  }catch(error){
    if(request===scanRequest){
      const item=artifacts[id];
      $('fact-title').textContent=item.title;
      $('next').textContent='Retry scan';$('next').onclick=()=>showScan(id);
      $('fact-copy').replaceChildren('The scan could not load. Retry or ',creditLink(item.viewer||item.catalog,'view the source record ↗'),'.');
    }
  }finally{if(request===scanRequest){button.disabled=false;button.textContent='Artifact scan';}}
};
function setMotion(){
  $('motion').textContent=paused?'Resume motion':'Pause motion';
  $('motion').setAttribute('aria-pressed',String(paused));
}
function syncAddress(id){
  const address=new URL(location.href);
  address.searchParams.delete('view');
  if(id==='meadow')address.searchParams.set('view','meadow');
  if(id&&id!=='meadow')address.searchParams.set('scan',id);else address.searchParams.delete('scan');
  if(address.href!==location.href)history.replaceState(null,'',address);
}
// ?campTiming=original exercises the previous loading order for comparison.
const timingMode=new URLSearchParams(location.search).get('campTiming');
const originalCamp=timingMode==='original';
const meter=(originalCamp||timingMode==='1')?(await import('./camp-timing.js')).campTimer(T.DefaultLoadingManager):null;
let hinted=false;
function hintCamp(){
  if(hinted||originalCamp)return;
  hinted=true;
  startCampModels();
  for(const file of ['materials/camp-clouds.jpg',
      'materials/fir-sprays.webp','materials/cropped-hair.webp']){
    const link=document.createElement('link');
    link.rel='preload';link.crossOrigin='anonymous';
    link.as='image';
    link.href=new URL('./assets/'+file,import.meta.url).href;
    document.head.appendChild(link);
  }
  for(const name of ['path-albedo','path-normal','path-roughness','grass_ground-albedo',
    'grass_ground-normal','snow_02-albedo','snow_02-normal','upland-albedo','skirt-undyed']){
    photoMap(name,name.endsWith('albedo')||name.endsWith('undyed'));
  }
}
const lightsPending=new Map();
function environment(name){
  if(!lightsPending.has(name)){
    const task=new RGBELoader().loadAsync(new URL('./assets/materials/'+name+'.hdr',import.meta.url).href).then(texture=>{
      const generator=new T.PMREMGenerator(renderer);
      lightingMaps[name]=generator.fromEquirectangular(texture).texture;
      if(name==='field'){texture.mapping=T.EquirectangularReflectionMapping;lightingMaps.sky=texture;}else texture.dispose();
      generator.dispose();
    }).catch(async error=>{
      console.warn('Lighting map unavailable',error);
      const {RoomEnvironment}=await import('./vendor/RoomEnvironment.js');
      const generator=new T.PMREMGenerator(renderer),studio=new RoomEnvironment();
      lightingMaps.fallback=generator.fromScene(studio,.028).texture;
      studio.dispose();generator.dispose();lightsPending.delete(name);
    });
    lightsPending.set(name,task);
  }
  return lightsPending.get(name);
}
async function prepare(id,scan){
  const outdoor=camp[id]||(!kit[id]&&id!=='soldier');
  const tasks=[environment(outdoor?'field':'studio')];
  // Overlap Draco decode with the HDR download. showScan reuses this promise.
  if(scan)loadArtifactScan(scan).catch(()=>{});
  if(!scan){
    tasks.push(import('./models.js?v=camp31').then(m=>{gear=m;}));
    if(!kit[id]||id==='sword')tasks.push(import('./legionary.js?v=camp35').then(m=>{
      soldiers=m;return m.prepareFigures(camp[id]?'camp':id);
    }));
    if(camp[id])tasks.push(import('./camp.js?v=camp35').then(m=>{campModule=m;campPoints=m.campPoints;}));
  }
  if(camp[id])hintCamp();
  await Promise.all(tasks);
}
// A slow response from a previous selection must never replace the active view.
async function go(id,initial=false,scan=null,start=performance.now()){
  if(meter){
    if(camp[id]&&renderer)meter.begin(initial?0:start,renderer.getContext());
    else meter.clear();
  }
  const ticket=++navigation;
  cancelScan();
  if(renderer){
    $('loading').textContent=scan?'Loading scan…':'Loading '+(units[id]||kit[id]||camp[id]).name+'…';
    $('loading').hidden=false;
    try{await prepare(id,scan);}
    catch(error){
      if(ticket!==navigation)return;
      console.error(error);$('loading').textContent='Could not load the exhibit. Select it again to retry.';return;
    }
    if(ticket!==navigation)return;
    $('loading').hidden=true;
  }
  initial=initial||!world;
  if(!initial)syncAddress(scan||(id==='meadow'?id:null));
  const newMode=camp[id]?'camp':'army';
  const changedMode=newMode!==mode;
  if(walking)toggleWalk(false);
  if(scanMode)setArtifactMode(false);
  else if(world)world.visible=true;
  cancelScan();
  portrait=false;
  current=id;mode=newMode;
  if(mode==='camp')campLast=id;else armyLast=id;
  if(changedMode||initial)updateGuide();
  updateInterface();
  if(renderer){
    showWorld(id,initial,Boolean(scan));
    meter?.built();
    if(scan)showScan(scan);
  }
  if(!initial&&matchMedia('(max-width: 800px)').matches&&window.scrollY>72)window.scrollTo(0,0);
}
$('wear-armor').onchange=event=>{
  wornArmor=event.target.value;
  const eye=camera.position.clone(),focus=controls.target.clone();
  showWorld('soldier',false);targetPose=null;camera.position.copy(eye);controls.target.copy(focus);controls.update();
  updateInterface();
};
$('army-mode').onclick=()=>go(armyLast);
$('camp-mode').onclick=event=>go(campLast,false,null,event.timeStamp);
// Begin fetching outdoor resources on intent, without building a hidden camp.
for(const event of ['pointerenter','focus'])$('camp-mode').addEventListener(event,()=>{
  if(renderer&&world&&mode!=='camp'&&!navigator.connection?.saveData)prepare('camp').catch(()=>{});
});
document.querySelector('.brand').onclick=(event)=>{event.preventDefault();go('soldier');};
$('sources').onclick=()=>$('notes').showModal();
$('motion').onclick=()=>{paused=!paused;setMotion();};
setMotion();

function terrain(){
  const material=fieldSurface();softenGround(material);
  const plane=new T.Mesh(new T.PlaneGeometry(1000,1000),material);
  plane.userData.flat=plane.geometry;plane.userData.excavated=campGround();
  plane.rotation.x=-Math.PI/2;plane.position.y=-.045;plane.receiveShadow=true;scene.add(plane);
  const ridge=new T.PlaneGeometry(880,880,180,180);ridge.rotateX(-Math.PI/2);
  const points=ridge.attributes.position,tones=[];
  const forest=new T.Color(0x44594b),pasture=new T.Color(0x899064),tint=new T.Color();
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i),r=Math.hypot(x,z);
    const relief=16+9*Math.sin(x*.019+Math.sin(z*.016))+6*Math.cos(z*.027-x*.013)+3*Math.sin(z*.045+x*.029);
    const distance=T.MathUtils.smoothstep(r,108,220);
    points.setY(i,distance*(relief+T.MathUtils.smoothstep(r,225,385)*23)-2.5);
    const woods=Math.sin(x*.054+.8*Math.cos(z*.079))+Math.cos(z*.084+x*.034)+.5*Math.sin(x*.15-z*.07);
    tint.copy(forest).lerp(pasture,T.MathUtils.smoothstep(woods,-.7,1.5));
    tones.push(tint.r,tint.g,tint.b);
  }
  ridge.setAttribute('color',new T.Float32BufferAttribute(tones,3));ridge.computeVertexNormals();
  const hills=new T.Mesh(ridge,new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:photoMap("upland-albedo",true,11),color:new T.Color(2.45,2.62,2.3)}));
  hills.name='distant-hills';scene.add(hills);
  return plane;
}
function init(){
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  stage.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','3D model. Camera controls and exhibit navigation are available as buttons.');
  scene=new T.Scene();
  scene.background=new T.Color(0x8d806e);
  scene.fog=new T.FogExp2(0x8d806e,.012);
  camera=new T.PerspectiveCamera(37,1,.06,750);
  controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.12;
  controls.maxPolarAngle=Math.PI*.496;
  street=streetWalk(camera,controls,(index,stop,count)=>{
    $('street-stop').textContent=stop.name;$('street-latin').textContent=stop.latin;
    $('street-prev').disabled=index===0;
    $('street-next').textContent=['Follow the street →','Approach tent →','Enter tent →','Return to gate'][index];
  });
  controls.addEventListener('start',()=>{targetPose=null;if(walking)street.interrupt();});
  skyLight=new T.HemisphereLight(0xdde5fa,0x5a4131,1.2);scene.add(skyLight);
  light=new T.DirectionalLight(0xffdfad,3.0);
  light.position.set(-4,7,5);light.castShadow=true;
  light.shadow.mapSize.setScalar(Math.min(4096,renderer.capabilities.maxTextureSize));light.shadow.bias=-.00015;light.shadow.normalBias=.009;
  Object.assign(light.shadow.camera,{left:-3.6,right:3.6,bottom:-3.6,top:3.6,near:.1,far:20});
  light.shadow.camera.updateProjectionMatrix();
  scene.add(light,light.target);
  fill=new T.DirectionalLight(0xc7d9f4,.73);fill.position.set(4,1.8,3);scene.add(fill);
  rim=new T.DirectionalLight(0xd9e4ef,2.0);rim.position.set(2,4,-3.5);scene.add(rim);
  const resize=()=>{
    const {clientWidth:w,clientHeight:h}=stage;
    if(!w||!h)return;
    renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
    if(defaultPose&&w/h<.9 && !last)place(defaultPose,true);
  };
  new ResizeObserver(resize).observe(stage);resize();
}

function addMarker(buttonText,x,y,z,id,label=buttonText,offset=[0,0],anchor=null){
  const button=document.createElement('button');
  button.className='marker';button.textContent=buttonText;button.setAttribute('aria-label',label);
  if(buttonText.includes(' · ')){
    const [english,latin]=buttonText.split(' · ');
    const name=document.createElement('strong'),term=document.createElement('em');
    name.textContent=english;term.textContent=latin;term.lang='la';button.replaceChildren(name,term);
  }
  if(id===current)button.classList.add('selected');
  button.onclick=()=>go(id);
  markers.append(button);
  let leader;
  if(offset.some(Boolean)||mode==='camp'){
    leader=document.createElement('span');leader.className='leader';leader.setAttribute('aria-hidden','true');
    markers.prepend(leader);
  }
  markers3d.push({point:vec(x,y,z),button,offset,leader,anchor});
}
function putCompass(x,y,z){
  const point=document.createElement('span');point.className='marker';point.textContent='↑ N';
  markers.append(point);markers3d.push({point:vec(x,y,z),button:point,offset:[0,0]});
}
const cohortGroups=Array.from({length:10},(_,i)=>{
  const row=i<4?0:i<7?1:2, col=row===0?i:i-(row===1?4:7);
  return {x:(col-(row===0?1.5:1))*46,z:(1-row)*42};
});
const centuryOffsets=Array.from({length:6},(_,i)=>({x:(i%3-1)*13.2,z:i<3?5.7:-5.7}));
const tentOffsets=Array.from({length:10},(_,i)=>({x:(i%5-2)*2.27,z:i<5?2.95:-2.95}));
const romans=['I','II','III','IV','V','VI','VII','VIII','IX','X'];
function tentPositions(x,z){
  return Array.from({length:8},(_,i)=>({x:x+(i%2-.5)*.93,z:z+(1.5-Math.floor(i/2))*1.10}));
}
function drawFormation(id,host){
  const {block,ranks,legionary,animateSoldier}=gear;
  const {texturedLegionary,fieldHead}=soldiers;
  const groups=id==='legion'?cohortGroups:id==='cohort'?centuryOffsets:id==='maniple'?[{x:0,z:5.7},{x:0,z:-5.7}]:id==='century'?tentOffsets:[{x:0,z:0}];
  function positionsAt(kind,x,z){
    if(kind==='tent')return tentPositions(x,z);
    const offsets=kind==='legion'?cohortGroups:kind==='cohort'?centuryOffsets:kind==='maniple'?groups:tentOffsets;
    return offsets.flatMap(p=>positionsAt(kind==='legion'?'cohort':kind==='cohort'||kind==='maniple'?'century':'tent',x+p.x,z+p.z));
  }
  const positions=positionsAt(id,0,0);
  const size={legion:[42,26],cohort:[11.9,10.2],maniple:[11.9,10.2],century:[1.97,4.52],tent:[3.15,5.5]}[id];
  const paradePad=mappedSurface(new T.MeshStandardMaterial({color:0xcbbc9e,roughness:.94}),'earth',{repeat:size.map(n=>n/3.4),strength:.87});
  for(const {x,z} of groups)block(host,paradePad,x,-.024,z,size[0],.037,size[1]).castShadow=false;
  if(id==='tent'){
    const soldiers=positions.map(({x,z},i)=>{
      const s=texturedLegionary(i,false)||legionary(i);s.root.position.set(x,0,z);host.add(s.root);
      s.root.traverse(o=>{o.castShadow=!!o.isSkinnedMesh;o.receiveShadow=true;});return s;
    });
    return (time)=>soldiers.forEach((s,i)=>s.update?s.update(time,i*2.2):animateSoldier(s,time,i*2.2));
  }
  return ranks(host,positions,fieldHead);
}
const poses={
  soldier:[0,1.055,0,-1.95,.23,3.48],
  segmented:[0,.33,0,.43,.17,1.2],tunic:[0,.35,0,.55,.2,1.52],belt:[0,.02,0,.36,.18,.82],
  scarf:[0,0,0,.16,.098,.39],sandals:[0,.03,.08,.25,.20,.42],dagger:[0,-.077,0,.13,.08,.67],
  baldric:[0,.28,0,.38,.12,1.13],pack:[0,.07,0,.47,.22,1.58],
  helmet:[0,.014,0,.32,.19,.62],
  mail:[0,.29,0,.45,.22,1.27],
  shield:[0,0,0,1.02,.49,2.38],
  sword:[0,-.15,0,.27,.22,1.40],
  pilum:[0,0,0,.76,.32,3.85],
  tent:[0,.6,0,5.9,6.9,9.3],
  century:[0,.4,0,7.4,15.4,17.4],
  maniple:[0,0,0,11,26,21],
  cohort:[0,0,0,22,52,47],
  legion:[0,0,0,46,249,234],
};
const highlightPositions={
  helmet:[0,1.66,.10,119,-12],mail:[-.115,1.21,.14,-155,-21],
  shield:[.43,.89,.47,120,0],sword:[-.18,.64,.12,-119,17],pilum:[-.27,1.75,.2,-124,-9]
};
function place(pose,immediate=false){
  const [x,y,z,dx,dy,dz]=pose;
  const factor=Math.max(1,1.05/camera.aspect);
  const focus=vec(x,y,z),position=vec(x+dx*factor,y+dy*factor,z+dz*factor);
  if(immediate){camera.position.copy(position);controls.target.copy(focus);controls.update();targetPose=null;}
  else targetPose={focus,position};
}
function applyLight(){
  if(!scene||!rim)return;
  const exhibit=Boolean(kit[current])||current==='soldier';
  scene.environment=lightingMaps[exhibit?'studio':'field']||lightingMaps.fallback;
  scene.environmentIntensity=kit[current]?1.15:exhibit?.42:.54;
  scene.environmentRotation.y=exhibit?.46:-.70;
  if(!exhibit&&lightingMaps.sky){const hills=scene.getObjectByName('distant-hills');if(hills)hills.visible=false;scene.background=lightingMaps.sky;scene.backgroundRotation.y=-.70;scene.backgroundIntensity=.63;scene.backgroundBlurriness=.06;}
  const cold=mode==='camp'&&winter;
  skyLight.color.setHex(cold?0xc6dfff:0xdde5fa);
  skyLight.groundColor.setHex(cold?0xadaeb3:0x625944);
  skyLight.intensity=exhibit?.29:cold?1.22:.96;
  light.intensity=current==="soldier"?2.08:exhibit?2.55:3.1;
  light.color.setHex(exhibit?0xffe6ce:cold?0xfff4df:0xffe6bd);
  fill.intensity=current==="soldier"?.34:exhibit?.48:.30;
  rim.intensity=current==="soldier"?2.05:exhibit?1.68:.67;
  renderer.toneMappingExposure=exhibit?1.06:cold?.99:1.10;
  if(sky)sky.root.visible=mode==='camp';
  if(sky?.root.visible){
    scene.background=null;scene.getObjectByName('distant-hills').visible=true;
    sky.update(solarHour,winter,{key:light,fill,rim,hemi:skyLight,scene,renderer});
    campModule.setCampLamps(1-T.MathUtils.smoothstep(sunDirection(solarHour,winter).y,-.10,.12));
  }
}
function showWorld(id,initial,scanOnly=false){
  const {texturedLegionary,displaySword}=soldiers||{};
  const {equipment,legionary,animateSoldier}=gear||{};
  if(!ground&&!kit[id]&&id!=='soldier')ground=terrain();
  if(!sky&&mode==='camp'){
    sky=campSky();sky.root.visible=false;scene.add(sky.root);
    renderAir=campAir(renderer);
  }
  if(!displayStage&&id==='soldier'){
    displayStage=exhibitBase();scene.add(displayStage);
  }
  const type=camp[id]?'camp':scanOnly?'scan-holder':id;
  const previous=world;
  const firstVisit=!cache.has(type);
  if(firstVisit){
    const host=new T.Group();
    let step;
    if(type==='camp')step=campModule.buildCamp(host);
    else if(scanOnly)host.visible=false;
    else if(type==='soldier'){
      const s=texturedLegionary(0)||legionary(1);s.root.rotation.y=-.16;host.add(s.root);host.userData.anchors=s.anchors;host.userData.wearArmor=s.wearArmor;host.userData.refinePortrait=s.refinePortrait;
      step=(time)=>s.update?s.update(time,.7):animateSoldier(s,time,.7);
    }else if(type==='sword'&&displaySword){
      const blade=displaySword.clone(true);blade.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});host.add(blade);
    }else if(equipment[type])equipment[type](host);
    else step=drawFormation(type,host);
    cache.set(type,{host,step});
  }
  view=cache.get(type);
  if(previous!==view.host){if(previous)scene.remove(previous);world=view.host;scene.add(world);}
  if(id==='soldier')world.userData.wearArmor?.(wornArmor);
  updater=view.step;updater?.(sceneTime);
  campMeadow.value=mode==='camp'?1:0;winterCover.value=mode==='camp'&&winter?1:0;
  if(ground)ground.geometry=mode==='camp'?ground.userData.excavated:ground.userData.flat;
  if(ground)ground.visible=!kit[id]&&id!=='soldier';
  if(displayStage)displayStage.visible=id==='soldier';
  light.castShadow=Boolean(kit[id])||id==='soldier'||mode==='camp'||id==='tent'||id==='century'||id==='maniple';
  skyView=false;$('sky-view').setAttribute('aria-pressed','false');
  controls.maxPolarAngle=Math.PI*(id==='meadow'?.56:.496);
  const focusPoint=campPoints[id];
  light.target.position.set(...(mode==='camp'&&id!=='camp'?focusPoint.slice(0,3):[0,0,0]));
  light.shadow.radius=1;light.shadow.bias=mode==='camp'?-.00010:-.00011;
  light.shadow.normalBias=mode==='camp'?.016:.0018;
  const shadowSize=mode==='camp'?(id==='camp'?51:31):id==='maniple'?16:id==='century'?10:id==='tent'?7:kit[id]?1.25:1.8;
  const sunPosition=mode==='camp'?[-41,49,24]:['maniple','century'].includes(id)?[-11,15,9]:id==='soldier'?[-3.8,4.8,3.55]:[-3.2,4.7,3.1];
  light.position.set(...sunPosition);
  Object.assign(light.shadow.camera,{left:-shadowSize,right:shadowSize,bottom:-shadowSize,top:shadowSize,far:mode==='camp'?235:45});
  light.shadow.camera.updateProjectionMatrix();
  const atmosphere=kit[id]?0x25251f:id==='soldier'?0x252823:0x9a8971;
  const showcase=Boolean(kit[id])||id==='soldier';
  $('stage').toggleAttribute('data-showcase',showcase);
  scene.background=showcase?null:(lightingMaps.sky||new T.Color(atmosphere));scene.fog.color.setHex(atmosphere);
  scene.fog.density=id==='legion'?.0017:mode==='camp'?.003:kit[id]?0:.009;
  if(ground)scene.getObjectByName('distant-hills').visible=!showcase&&!lightingMaps.sky;
  applyLight();
  if(firstVisit&&mode==='camp'&&renderAir&&renderer.extensions.has('KHR_parallel_shader_compile')){
    renderAir.warm(scene,camera);
  }
  defaultPose=campPoints[id]||poses[id];
  controls.minDistance=kit[id]?.21:id==='soldier'?1.2:2.6;
  controls.maxDistance=id==='legion'?610:mode==='camp'?250:kit[id]?15:id==='soldier'?24:210;
  controls.enablePan=true;
  camera.near=id==='legion'?4:mode==='camp'?.075:kit[id]?.025:.075;
  camera.updateProjectionMatrix();
  place(defaultPose,initial||(previous!==world&&(kit[id]||id==='soldier')));
  if(!originalCamp&&previous!==world&&mode==='camp'&&targetPose){
    // Keep the original 60 Hz easing curve even when drawing the camp is slow.
    targetPose.campStart=performance.now();
    targetPose.origin=camera.position.clone();targetPose.look=controls.target.clone();
  }
  markers.replaceChildren();markers3d=[];
  $('labels').hidden=Boolean(kit[id]);
  if(kit[id])return;
  if(id==='soldier'){
    const points={...highlightPositions,tunic:[-.10,.70,.10,-109,24],sandals:[-.17,.055,.12,-124,0],belt:[.02,.91,.15,112,12]};
    if(wornArmor==='segmented')Object.assign(points,{scarf:[0,1.40,.095,110,-19],dagger:[.22,.83,.045,112,26],baldric:[.06,1.23,.16,120,-30]});
    for(const [part,[x,y,z,dx,dy]] of Object.entries(points)){
      const key=part==='mail'?wornArmor:part;
      const item=kit[key];
      addMarker(item.name+' · '+item.latin,x,y,z,key,item.name+', '+item.latin,[dx,dy],world.userData.anchors?.[key]);
    }
  }else if(mode==='camp'){
    for(const [key,pose] of Object.entries(campPoints))if(key!=='camp')addMarker(camp[key].name+' · '+camp[key].latin,...pose.slice(0,3),key);
    markers3d.sort((a,b)=>Number(b.button.classList.contains('selected'))-Number(a.button.classList.contains('selected')));
    putCompass(0,.15,-33);
  }else{
    const next=units[id].next;
    const clusters=id==='legion'?cohortGroups:id==='cohort'?[{x:-13.2,z:2},{x:0,z:2},{x:13.2,z:2}]:id==='maniple'?[{x:0,z:6},{x:0,z:-6}]:id==='century'?tentOffsets:id==='tent'?tentPositions(0,0):[];
    clusters.forEach(({x,z},i)=>{
      const name=units[next].name;
      addMarker(id==='legion'?'Cohort '+romans[i]:romans[i],x,2.62,z,next,'Explore '+name+' '+romans[i]);
    });
  }
}
let labelsVisible=true;
$('labels').onclick=()=>{
  labelsVisible=!labelsVisible;markers.hidden=!labelsVisible;
  $('labels').setAttribute('aria-pressed',String(labelsVisible));
};
function resetLabelSizes(){
  for(const tag of markers3d)tag.width=0;
}
document.fonts?.ready.then(resetLabelSizes);
window.addEventListener('resize',resetLabelSizes);
const projected=new T.Vector3();
function markerFrame(){
  if(walking||!labelsVisible||!markers3d.length)return;
  const w=stage.clientWidth,h=stage.clientHeight,occupied=[];
  const origin=stage.getBoundingClientRect();
  for(const el of [$('title'),$('subtitle'),$('era'),$('labels'),document.querySelector('.view-tools'),$('daylight')]){
    if(el.hidden)continue;
    const range=document.createRange();range.selectNodeContents(el);
    const r=el.matches('h1,p')?range.getBoundingClientRect():el.getBoundingClientRect();
    occupied.push([r.left-origin.left-6,r.top-origin.top-4,r.right-origin.left+6,r.bottom-origin.top+4]);
  }
  for(const tag of markers3d){
    const {point,button,offset,leader,anchor}=tag;
    if(anchor)anchor.getWorldPosition(projected);else projected.copy(point);
    projected.project(camera);
    const ax=(projected.x+1)*w/2,ay=(1-projected.y)*h/2;
    button.hidden=true;if(leader)leader.hidden=true;
    if(Math.abs(projected.z)>1||ax<0||ax>w||ay<0||ay>h-38)continue;
    if(!tag.width){button.hidden=false;tag.width=button.offsetWidth;tag.height=button.offsetHeight;}
    const hw=tag.width/2,hh=tag.height/2,dx=offset[0],dy=offset[1];
    let placed=false;
    for(const shift of [0,-34,34,-68,68]){
      const x=T.MathUtils.clamp(ax+dx,hw+10,w-hw-10),y=T.MathUtils.clamp(ay+dy+shift,hh+8,h-hh-50);
      const box=[x-hw-4,y-hh-3,x+hw+4,y+hh+3];
      if(occupied.some(r=>box[0]<r[2]&&box[2]>r[0]&&box[1]<r[3]&&box[3]>r[1]))continue;
      occupied.push(box);button.hidden=false;button.style.left=x+'px';button.style.top=y+'px';
      if(leader){
        const endX=T.MathUtils.clamp(ax,x-hw,x+hw),endY=T.MathUtils.clamp(ay,y-hh,y+hh);
        const length=Math.hypot(endX-ax,endY-ay);leader.hidden=length<3;
        leader.style.left=ax+'px';leader.style.top=ay+'px';leader.style.width=length+'px';
        leader.style.transform='rotate('+Math.atan2(endY-ay,endX-ax)+'rad)';
      }
      placed=true;break;
    }
    if(!placed)button.hidden=true;
  }
}
function toggleWalk(active){
  walking=active;
  $('stage').toggleAttribute('data-walking',active);$('street-nav').hidden=!active;
  markers.hidden=active||!labelsVisible;skyView=false;$('sky-view').setAttribute('aria-pressed','false');
  walkKeys.clear();
  $('walk').setAttribute('aria-pressed',String(active));
  $('walk').textContent=active?'Exit walk':'Walk tent street';
  $('camera-hint').textContent=active?'W A S D to walk · Drag to look':'Drag to orbit · Right-drag to pan · Scroll to zoom';
  if(!controls)return;
  camera.fov=active?62:37;camera.updateProjectionMatrix();
  controls.maxPolarAngle=active?Math.PI*.94:Math.PI*.496;
  controls.enablePan=!active;
  controls.enableZoom=!active;
  controls.minDistance=active?.11:2.6;
  if(active){
    targetPose=null;
    light.target.position.set(4,0,-19);
    Object.assign(light.shadow.camera,{left:-21,right:21,top:21,bottom:-21});
    light.shadow.camera.updateProjectionMatrix();applyLight();
    street.visit(0,true);
    controls.update();
  }else if(defaultPose){
    const extent=current==='camp'?51:31;
    light.target.position.set(...(campPoints[current]||[0,0,0]).slice(0,3));
    Object.assign(light.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});
    light.shadow.camera.updateProjectionMatrix();applyLight();place(defaultPose);
  }
}
function setSolarHour(hour){
  solarHour=Math.round(hour*12)/12;
  const minutes=Math.round(solarHour*60),h=Math.floor(minutes/60);
  const time=(h%12||12)+':'+String(minutes%60).padStart(2,'0')+(h<12?' AM':' PM');
  $('sun-time').value=minutes;$('sun-time').setAttribute('aria-valuetext',time);
  $('solar-clock').value=time;applyLight();if(skyView)frameHorizon();
}
function frameHorizon(){
  const sun=sunDirection(solarHour,winter);
  const lunar=sun.y<-.1;
  if(lunar)sun.set(.43,.73,-.53).normalize();
  const bearing=Math.hypot(sun.x,sun.z);
  const x=sun.x/bearing,z=sun.z/bearing;
  const eye=vec(-x*28,lunar?5.6:12,-z*24);
  controls.maxPolarAngle=Math.PI*.88;
  controls.minDistance=.3;
  camera.position.copy(eye);
  controls.target.copy(eye).add(vec(x*18,lunar?15:2.2,z*18));targetPose=null;controls.update();
}
$('sun-time').oninput=e=>setSolarHour(Number(e.target.value)/60);
for(const btn of document.querySelectorAll('[data-hour]'))btn.onclick=()=>{
  const sunset=12+Math.acos(-Math.tan(47*Math.PI/180)*Math.tan((winter?-21:21)*Math.PI/180))*12/Math.PI;
  setSolarHour(btn.dataset.hour==='sunset'?sunset-.52:Number(btn.dataset.hour));
};
$('sky-view').onclick=()=>{
  if(walking)toggleWalk(false);skyView=!skyView;$('sky-view').setAttribute('aria-pressed',String(skyView));
  if(skyView)frameHorizon();else{toggleWalk(false);}
};
$('season').onchange=event=>{
  winter=event.target.value==='winter';
  winterCover.value=winter?1:0;
  campModule.setWinterCamp(winter);
  setSolarHour(solarHour);
};
$('street-prev').onclick=()=>street.previous();
$('street-next').onclick=()=>street.next();
$('walk').onclick=()=>toggleWalk(!walking);
for(const eventName of ['keydown','keyup'])window.addEventListener(eventName,event=>{
  const key=event.key.toLowerCase();
  if(!walking||event.target.matches('input,select,textarea')||!['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','escape'].includes(key))return;
  if(key==='escape'){toggleWalk(false);return;}
  event.preventDefault();
  if(eventName==='keydown')walkKeys.add(key);else walkKeys.delete(key);
});
window.addEventListener('blur',()=>walkKeys.clear());
function moveWalker(dt){
  if(!walkKeys.size)return;
  const forward=Number(walkKeys.has('w')||walkKeys.has('arrowup'))-Number(walkKeys.has('s')||walkKeys.has('arrowdown'));
  const across=Number(walkKeys.has('d')||walkKeys.has('arrowright'))-Number(walkKeys.has('a')||walkKeys.has('arrowleft'));
  street.interrupt();
  camera.getWorldDirection(walkAim);walkAim.y=0;walkAim.normalize();
  const dx=dt*2.65*(walkAim.x*forward-walkAim.z*across),dz=dt*2.65*(walkAim.z*forward+walkAim.x*across);
  let x=T.MathUtils.clamp(camera.position.x+dx,-29.3,29.3),z=T.MathUtils.clamp(camera.position.z+dz,Math.abs(x)<2.55?-28:-23.6,23.6);
  // The open flap and centre aisle allow a visitor to duck inside this tent.
  const inside=(x,z)=>Math.abs(x-9)<1.87&&z < -18.07 && z > -21.93;
  if(inside(x,z)||inside(camera.position.x,camera.position.z)){
    if(z<-21.13 || Math.abs(x-9)>.47){x=camera.position.x;z=camera.position.z;}
  }
  const duck=Math.abs(x-9)<.9?T.MathUtils.smoothstep(-z,17.5,18.65):0;
  const dy=T.MathUtils.lerp(camera.position.y,T.MathUtils.lerp(1.62,1.14,duck),Math.min(1,dt*9))-camera.position.y;
  camera.position.y+=dy;controls.target.y+=dy;
  controls.target.x+=x-camera.position.x;controls.target.z+=z-camera.position.z;
  camera.position.x=x;camera.position.z=z;
}
function frame(ms){
  if(!renderer||!world)return;
  const dt=last?Math.min(.05,(ms-last)/1000):0;
  if(!paused)sceneTime+=dt;
  if(walking){street.step(dt);moveWalker(dt);}
  last=ms;
  if(updater&&!paused&&(current!=='legion'||ms-lastUnitsUpdate>45)){
    updater(sceneTime);lastUnitsUpdate=ms;
  }
  if(targetPose){
    if(targetPose.campStart!==undefined){
      const blend=1-Math.pow(1-.092,Math.max(1,(performance.now()-targetPose.campStart)*.06));
      camera.position.lerpVectors(targetPose.origin,targetPose.position,blend);
      controls.target.lerpVectors(targetPose.look,targetPose.focus,blend);
    }else{
      camera.position.lerp(targetPose.position,.092);
      controls.target.lerp(targetPose.focus,.092);
    }
    if(camera.position.distanceTo(targetPose.position)<.025){
      camera.position.copy(targetPose.position);controls.target.copy(targetPose.focus);targetPose=null;
    }
  }
  controls.update();
  if(sky?.root.visible)sky.root.position.copy(camera.position);
  if(sky?.root.visible){
    trackShadow(light,camera,controls,walking,skyView);
    if(renderAir)renderAir(scene,camera,light,sky,winter);
    else renderer.render(scene,camera);
  }else renderer.render(scene,camera);
  markerFrame();
  if(mode==='camp')meter?.frame(!targetPose);
}
function dolly(scale){
  if(!controls||walking)return;
  const delta=camera.position.clone().sub(controls.target);
  const dist=T.MathUtils.clamp(delta.length()*scale,controls.minDistance,controls.maxDistance);
  targetPose={focus:controls.target.clone(),position:controls.target.clone().add(delta.setLength(dist))};
}
$('zoom-in').onclick=()=>dolly(.73);
$('zoom-out').onclick=()=>dolly(1.37);
for(const btn of document.querySelectorAll('[data-fit]'))btn.onclick=()=>{
  const views={shield:[.225,1.015,.374,.48,-.225,-.39],belt:[-.20,.82,.015,-.80,.06,.36],rear:[0,1.02,0,.96,.16,-2.70]};
  controls.minDistance=.48;portrait=false;$('portrait').setAttribute('aria-pressed','false');
  controls.maxPolarAngle=btn.dataset.fit==='shield'?Math.PI*.62:Math.PI*.496;
  place(views[btn.dataset.fit]);
};
$('portrait').onclick=()=>{
  portrait=!portrait;
  if(portrait&&renderer.capabilities.maxTextureSize>=4096)cache.get('soldier')?.host.userData.refinePortrait?.();
  $('portrait').setAttribute('aria-pressed',String(portrait));
  place(portrait?[0,1.499,.028,-.545,.050,1.01]:defaultPose);
};
function exitSkyView(){
  if(!skyView)return;
  toggleWalk(false);
}
$('reset').onclick=()=>{
  exitSkyView();
  if(walking)toggleWalk(false);
  else if(defaultPose){
    portrait=false;
    $('portrait').setAttribute('aria-pressed','false');
    place(scanMode?artifactPose():defaultPose);
  }
};
$('overhead').onclick=()=>{
  exitSkyView();
  if(!controls)return;
  if(walking)toggleWalk(false);
  const [x,y,z,dx,dy,dz]=scanMode?artifactPose():defaultPose;
  place([x,y,z,0,Math.hypot(dx,dy,dz),.035]);
};
try{
  init();
  const requestedScan=new URLSearchParams(location.search).get('scan');
  const meadow=new URLSearchParams(location.search).get('view')==='meadow';
  const start=Object.hasOwn(artifacts,requestedScan)?requestedScan:meadow?'meadow':'soldier';
  if(start==='meadow'&&labelsVisible)$('labels').click();
  renderer.setAnimationLoop(frame);
  await go(artifacts[start]?equipmentFor(start):start,true,artifacts[start]?start:null);
}catch(error){
  console.error(error);renderer=null;$('error').hidden=false;$('status').textContent='EXHIBIT NOTES';go('soldier',true);
  $('loading').hidden=true;
}
