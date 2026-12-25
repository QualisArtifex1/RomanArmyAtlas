import * as T from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';

const finds={
  helmet:{
    title:'Playa Grande helmet', period:'Original artifact · 3rd century BC',
    copy:'This Montefortino-type helmet comes from Playa Grande, near Ragusa, Sicily. It predates Caesar. Rotate the scan to see how the bronze survives on the excavated object.',
    credit:'Global Digital Heritage',catalog:'https://zenodo.org/records/21492175',
    license:'CC BY-NC 1.0',rights:'https://creativecommons.org/licenses/by-nc/1.0/',
    file:'montefortino-ragusa.glb'
  },
  shield:{
    heading:'Shield boss',place:'Bibracte',
    authors:'Andrea Fochesato, Laurent Bavay, Daniele Vitali and Fanny Martin',
    title:'Shield boss from Bibracte',period:'Original iron fitting · 1st century BC',
    copy:'This is the part of the shield that covered the handgrip. It survives separately from the wooden board and its covering. Select Reconstruction to see where the boss sits on a complete shield. The scan spans approximately 35.1 cm. Inventory 2014.34.1009.6.',
    catalog:'https://3d.humanities.science/CND3D/9128725.o.2024',
    viewer:'https://3d.humanities.science/viewer3d,d19982505c279c082e267f14e94aacab,4229,conservatoire3d'
  },
  mail:{
    heading:'Mail fragment',place:'Bibracte',
    authors:'Pascal Brand and Thierry Luginbühl',
    title:'Mail fragment from Bibracte',period:'Bibracte · 1st century BC',
    copy:'Compare the surviving patch of linked rings with the rows of mail in the reconstructed shirt. The scan spans approximately 4.1 cm. Inventory 2014.40.2253.20.',
    catalog:'https://3d.humanities.science/CND3D/8219250.o.2024',
    viewer:'https://3d.humanities.science/viewer3d,95b2d095c4e9af18af40027504eccf58,4237,conservatoire3d'
  },
  sword:{
    heading:'Sword scabbard',place:'Bibracte',
    authors:'Martine Joly and Philippe Barral',
    title:'Sword scabbard from Bibracte',period:'Bibracte · 1st century BC',
    copy:'This iron scabbard comes from the Gallic settlement of Bibracte. Compare it with the case suspended from the legionary’s belt. The scan spans approximately 14.6 cm. Inventory 2012.34.1770.2.',
    catalog:'https://3d.humanities.science/CND3D/1304380.o.2024',
    viewer:'https://3d.humanities.science/viewer3d,48488b889738381ef67df2c4d7a53c33,4215,conservatoire3d'
  },
  pilum:{
    heading:'Pilum tip',place:'Bibracte',
    authors:'Daniele Vitali, Laurent Bavay, Andrea Fochesato and Fanny Martin',
    title:'Iron pilum tip from Bibracte',period:'Bibracte · 1st century BC',
    copy:'The surviving iron tip comes from excavations at Bibracte in Gaul. Compare its surface and outlines with the reconstructed javelin. The scan spans approximately 11.5 cm. Inventory 2015.34.1162.2.',
    catalog:'https://3d.humanities.science/CND3D/5001892.o.2024',
    viewer:'https://3d.humanities.science/viewer3d,a581a6599f3fc05383f8f62b64731f10,3886,conservatoire3d',
  }
};
for(const id of ['shield','pilum','mail','sword']){
  Object.assign(finds[id],{file:'bibracte-'+id+'.glb',credit:'Bibracte · CND3D',license:'CC BY-SA 4.0',rights:'https://creativecommons.org/licenses/by-sa/4.0/'});
}
const haltern={
  place:'Haltern am See',credit:'LWL-Römermuseum',license:'CC0',rights:'https://creativecommons.org/publicdomain/zero/1.0/',
  period:'Early Empire · after Caesar',byline:'Florian Westphal, LWL-Archäologie für Westfalen. Mesh and textures optimized for the Atlas.'
};
export const artifacts={
  haltern:{...haltern,compare:'helmet',file:'haltern-helmet.glb',heading:'Legionary helmet',title:'Legionary helmet from Haltern',
    catalog:'https://sketchfab.com/3d-models/046-legionarshelm-roman-legionnary-helmet-58b2ee67fbda4764a2c975ded8e46b96',eye:[-.33,.16,.49],
    copy:'Excavators found this helmet in a pit in the main camp in 1961. It stands 20 cm high. Tilt the helmet to look under the rim, then compare the neck protection with the earlier Playa Grande helmet.'},
  dagger:{...haltern,file:'haltern-dagger.glb',heading:'Roman dagger',title:'Dagger and decorated scabbard',
    catalog:'https://sketchfab.com/3d-models/048-dolch-mit-scheide-dagger-with-scabbard-a991ac44ee4048deb2c58cc7e797e4d9',eye:[0,.001,.64],
    copy:'Found in a Roman cemetery ditch in 2019, this dagger measures 35 cm in its sheath. Look for silver and enamel on the scabbard. The display separates the two pieces so you can inspect the blade.'},
  helmet:finds.helmet,
  eagle:{...haltern,file:'haltern-eagle.glb',standalone:true,heading:'Eagle lamp',title:'Bronze eagle lamp',
    catalog:'https://sketchfab.com/3d-models/050-adlerlampe-eagle-lamp-c924448579f5415dbfb1825b985fccb4',eye:[.33,.23,.44],
    copy:'Archaeologists uncovered this 14.3 cm bronze lamp in the main camp in 1954. Turn it to see how the maker worked the eagle into the shape of the lamp.'},
  goblet:{...haltern,file:'haltern-goblet.glb',standalone:true,heading:'Pottery goblet',title:'Italian goblet from Haltern',
    catalog:'https://sketchfab.com/3d-models/049-kelch-goblet-d95bf9b6f89e445ebf0625e26f79663b',eye:[.16,.2,.54],
    copy:'Made in Arezzo or Pisa, this vessel traveled from Italy to a Roman camp in Germany. It stands 14.5 cm tall. Rotate it to follow the decoration around the bowl.'},
  fibula:{standalone:true,file:'fibula.glb',heading:'Bronze brooch',title:'Roman bronze brooch',place:'Ciudad Real Museum',
    period:'Roman period · Spain',credit:'Global Digital Heritage',catalog:'https://zenodo.org/records/21529117',
    license:'CC BY 4.0',rights:'https://creativecommons.org/licenses/by/4.0/',byline:'Optimized model from 526 photographs.',
    copy:'A fibula fastened clothing. Turn this brooch sideways to study the curve of the bow and the space beneath it for fabric. Museum number DO001200.'},
  evora:{standalone:true,file:'evora.glb',eye:[.03,.15,-.6],heading:'Clay oil lamp',title:'Leaf-decorated clay lamp',place:'Évora, Portugal',
    period:'2nd century BC · before Caesar',credit:'Global Digital Heritage',catalog:'https://zenodo.org/records/21531279',
    license:'CC BY-NC 1.0',rights:'https://creativecommons.org/licenses/by-nc/1.0/',byline:'Optimized model from 390 photographs.',
    copy:'Look for the leaf design around the filling hole. This 10.1 cm lamp belongs to the Frei Manuel do Cenáculo National Museum, ME5038. Compare its nozzle with the bronze eagle lamp.'},
  shield:finds.shield,mail:finds.mail,sword:finds.sword,pilum:finds.pilum
};
// Limit resident GPU textures when a visitor works through the entire gallery.
const scans=new Map();
function release(holder){
  holder.removeFromParent();
  holder.traverse(m=>{
    if(!m.isMesh)return;
    m.geometry.dispose();
    for(const map of Object.values(m.material))if(map?.isTexture)map.dispose();
    m.material.dispose();
  });
}
export function loadArtifactScan(id){
  if(!scans.has(id)){
    const draco=new DRACOLoader();
    draco.setDecoderPath(new URL('./vendor/draco/',import.meta.url).href);
    const loader=new GLTFLoader().setDRACOLoader(draco);
    const load=loader.loadAsync(new URL('./assets/'+artifacts[id].file,import.meta.url).href)
      .then(({scene})=>{
        const bounds=new T.Box3().setFromObject(scene);
        const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
        const holder=new T.Group();scene.position.sub(center);
        scene.traverse(mesh=>{if(mesh.isMesh){mesh.castShadow=true;mesh.receiveShadow=true;}});
        holder.add(scene);holder.scale.setScalar(.342/Math.max(size.x,size.y,size.z));
        return holder;
      }).catch(error=>{if(scans.get(id)===load)scans.delete(id);throw error;}).finally(()=>draco.dispose());
    scans.set(id,load);
  }
  const model=scans.get(id);
  scans.delete(id);scans.set(id,model);
  if(scans.size>3){
    const oldest=scans.keys().next().value;
    scans.get(oldest).then(release,()=>{});
    scans.delete(oldest);
  }
  return model;
}
