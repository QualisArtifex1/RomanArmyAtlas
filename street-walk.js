import * as T from 'three';

// Eye positions follow the clear aisle around the south-facing tent.
const stops=[
  {name:'North gate',latin:'Porta praetoria',eye:[.35,1.62,-27.2],look:[1.1,1.25,-21]},
  {name:'Tent street',latin:'Via',eye:[.45,1.6,-17.35],look:[7.2,1.04,-17.95]},
  {name:'Soldiers’ tent',latin:'Tabernaculum',eye:[8.85,1.54,-16.55],look:[9,.98,-19.55]},
  {name:'Inside the tent',latin:'Sub pellibus',eye:[9,1.14,-19.0],look:[8.58,.67,-21]}
];

export function streetWalk(camera,controls,notice){
  let index=0,transition=null,free=false;
  const position=new T.Vector3(),direction=new T.Vector3(),up=new T.Vector3(0,1,0);
  function visit(next,instant=false){
    const stop=stops[next],eye=new T.Vector3(...stop.eye);
    const target=new T.Vector3(...stop.look).sub(eye).normalize();
    const start=camera.position.clone(),facing=camera.getWorldDirection(new T.Vector3());
    const turn=new T.Quaternion().setFromUnitVectors(facing,target);
    index=next;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    transition={start,eye,facing,turn,elapsed:0,duration:instant||free||reduced?0:Math.min(4,start.distanceTo(eye)/2.5+.45)};
    free=false;notice(index,stop,stops.length);
    step(0);
  }
  function step(dt){
    if(!transition)return;
    const t=transition;t.elapsed+=dt;
    const u=t.duration?Math.min(1,t.elapsed/t.duration):1;
    const ease=u*u*(3-2*u);
    position.lerpVectors(t.start,t.eye,ease);
    direction.copy(t.facing).applyQuaternion(new T.Quaternion().slerp(t.turn,ease));
    camera.position.copy(position);controls.target.copy(position).addScaledVector(direction,.13);
    camera.up.copy(up);
    if(u===1)transition=null;
  }
  return {visit,step,previous:()=>visit(Math.max(0,index-1)),next:()=>visit((index+1)%stops.length,index===stops.length-1),
    interrupt(){transition=null;free=true;},get index(){return index;}};
}
