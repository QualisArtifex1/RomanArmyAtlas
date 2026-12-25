import {GLTFLoader} from './vendor/GLTFLoader.js';

// Start these independent decodes while the main camp module and rig load.
// Hand the original scene to its one consumer, then release our reference.
const pending=new Map();
const loader=new GLTFLoader();
const fetchModel=file=>loader.loadAsync(new URL('./assets/'+file,import.meta.url).href);
export function startCampModels(){
  for(const file of ['woodland.glb','meadow-grass.glb','scrub.glb','boulders.glb',
                     'bearded-man-head.glb','young-man-head.glb']){
    const request=fetchModel(file);
    pending.set(file,request);
    request.catch(()=>pending.delete(file));
  }
}
export function claimModel(file){
  const request=pending.get(file);
  pending.delete(file);
  return request||fetchModel(file);
}
