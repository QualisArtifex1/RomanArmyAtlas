// Bounds include the tent and its ropes, plus the clearance for a moving
// figure carrying a shield. Test each straight and curved part of a circuit.
const clearance=.78;
export function tentBounds(x,z,scale=1){
  return [x-1.76*scale-clearance,x+1.76*scale+clearance,z-1.20*scale-clearance,z+1.96*scale+clearance];
}
function crosses(a,b,box){
  let lo=0,hi=1;
  for(let axis=0;axis<2;axis++){
    const delta=b[axis]-a[axis],min=box[2*axis],max=box[2*axis+1];
    if(!delta){if(a[axis]<min||a[axis]>max)return false;continue;}
    const first=(min-a[axis])/delta,last=(max-a[axis])/delta;
    lo=Math.max(lo,Math.min(first,last));hi=Math.min(hi,Math.max(first,last));
    if(lo>hi)return false;
  }
  return true;
}
const lerp=(a,b,t)=>a+(b-a)*t;
function toward(a,b,d){
  const t=d/Math.hypot(b[0]-a[0],b[1]-a[1]);
  return [lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
}
function circuit(corners,reverse,radius,bounds){
  if(reverse)corners=corners.slice().reverse();
  const points=[];
  for(let k=0;k<corners.length;k++){
    const c=corners[k],a=toward(c,corners[(k+corners.length-1)%corners.length],radius),b=toward(c,corners[(k+1)%corners.length],radius);
    for(let n=0;n<=12;n++){
      const t=n/12,s=1-t;
      points.push([s*s*a[0]+2*s*t*c[0]+t*t*b[0],s*s*a[1]+2*s*t*c[1]+t*t*b[1]]);
    }
  }
  let length=0;
  const legs=[];
  for(let k=0;k<points.length;k++){
    const a=points[k],b=points[(k+1)%points.length];
    if(bounds.some(box=>crosses(a,b,box)))return null;
    const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
    legs.push({a,b,start:length,end:length+distance,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])});length+=distance;
  }
  // Average the two tangents at each join on the unit circle.
  legs.forEach((edge,i)=>{
    const prev=legs[(i+legs.length-1)%legs.length],next=legs[(i+1)%legs.length];
    const halfDelta=e=>Math.atan2(Math.sin(e.yaw-edge.yaw),Math.cos(e.yaw-edge.yaw))*.5;
    edge.enter=halfDelta(prev);edge.exit=halfDelta(next);
  });
  return {legs,length};
}

export function campWalks(bounds){
  // Lane centre-lines, including narrow transverse gaps between tent rows.
  const lanes=[-28.15,-20.55,-12.55,-1.25,1.25,12.55,20.55,28.15];
  const streets=[-22.9,-12.18,-.55,1.12,13.80,23.90];
  const circuits=[];
  for(let i=0;i<lanes.length-1;i++)for(let j=i+1;j<lanes.length;j++){
    if(lanes[j]-lanes[i]<4)continue;
    for(let k=0;k<streets.length-1;k++)for(let l=k+1;l<streets.length;l++){
      if(streets[l]-streets[k]<5)continue;
      const shift=.16*Math.sin(i*13+j*7+k*3+l);
      const a=lanes[i]+shift,b=lanes[j]+shift,c=streets[k]+shift,d=streets[l]+shift;
      const path=circuit([[a,c],[b,c],[b,d],[a,d]],(i+j+k+l)%2,.70+.30*Math.cos(i+j+l),bounds);
      if(path)circuits.push(path);
      if(j-i>=2&&l-k>=2){
        const midX=lanes[Math.floor((i+j)/2)],midZ=streets[Math.floor((k+l)/2)];
        if(b-midX>3&&d-midZ>3){
          const detour=circuit([[a,c],[b,c],[b,midZ],[midX,midZ],[midX,d],[a,d]],(k+j)%2,.66,bounds);
          if(detour)circuits.push(detour);
        }
      }
    }
  }
  if(!circuits.length)throw Error('No unobstructed walking circuit');
  // Distribute shorter errands and longer circuits among the walking actors.
  circuits.sort((a,b)=>a.length-b.length);
  return index=>{
    const path=circuits[Math.floor(((index*.61803398875+.13)%1)*circuits.length)];
    const pace=.64+((index*7)%16)*.074;
    const stops=2+index%4,leg=path.length/stops;
    const ramp=.70+.13*(index%4);
    const stages=Array.from({length:stops},(_,i)=>{
      const speed=pace*(.91+.13*Math.sin(index+i*2.1));
      const travel=leg/speed+ramp,rest=.65+((i*7+index*3)%11)*.49;
      return {speed,travel,duration:travel+rest};
    });
    const period=stages.reduce((sum,stage)=>sum+stage.duration,0);
    const offset=period*((index*.381966+.17)%1),phase=path.length*((index*.217+.23)%1);
    return {path,period,maxSpeed:Math.max(...stages.map(s=>s.speed)),sample(time){
      let t=(time+offset)%period,k=0;
      while(k<stops-1&&t>=stages[k].duration){t-=stages[k].duration;k++;}
      const {speed:cruise,travel}=stages[k];
      let d,speed;
      if(t<ramp){speed=cruise*t/ramp;d=.5*speed*t;}
      else if(t<travel-ramp){speed=cruise;d=cruise*(t-.5*ramp);}
      else if(t<travel){const left=travel-t;speed=cruise*left/ramp;d=leg-.5*speed*left;}
      else{speed=0;d=leg;}
      const walked=k*leg+d+Math.floor((time+offset)/period)*path.length;
      const s=(walked+phase)%path.length;
      const edge=path.legs.find(e=>s<e.end)||path.legs[path.legs.length-1];
      const u=(s-edge.start)/(edge.end-edge.start);
      return {x:lerp(edge.a[0],edge.b[0],u),z:lerp(edge.a[1],edge.b[1],u),yaw:edge.yaw+lerp(edge.enter,edge.exit,u),speed,walked};
    }};
  };
}

// Walkers share a repeating timetable. A departure may use a crossing only
// when its entire circuit clears every previously scheduled pedestrian.
export function scheduleCampWalks(bounds,indices){
  const routeFor=campWalks(bounds),period=180,step=.20,count=Math.round(period/step);
  // Verified starting slots keep camp entry fast. Test them against the
  // current layout, and search other slots if the tent plan changes.
  const slots=[[0,0],[0,2],[1,1],[0,2],[0,14],[0,7],[2,10],[1,14],[9,41],[1,17],[0,74],[53,16],[112,2],[10,14],[41,45]];
  slots[20]=[47,7];
  const walkers=new Map(),reserved=[],used=new Set();
  for(const index of indices){
    for(let attempt=0;attempt<256&&!walkers.has(index);attempt++){
      const [preferredCircuit,preferredStart]=slots[index]||[0,0];
      const route=routeFor(index+((attempt+preferredCircuit)%256)*17);
      if(used.has(route.path))continue;
      const laps=Math.max(1,Math.round(period/route.period)),rate=route.period*laps/period;
      const maxSpeed=rate*route.maxSpeed;
      if(maxSpeed>1.95||maxSpeed<.55)continue;
      const xs=new Float64Array(count),zs=new Float64Array(count);
      for(let j=0;j<count;j++){
        const p=route.sample(j*step*rate);xs[j]=p.x;zs[j]=p.z;
      }
      for(let start=0;start<count;start++){
        // Coprime with count: try well-spaced departures first.
        const shift=((start+preferredStart)*317)%count;
        const safe=reserved.every(prev=>{
          // Between samples either actor can move at most half a time step
          // from the nearest checked position. Include that distance as margin.
          const limit=(1.72+(maxSpeed+prev.maxSpeed)*step*.5)**2;
          for(let t=0;t<count;t++){
            const j=(t+shift)%count,k=(t+prev.shift)%count;
            const dx=xs[j]-prev.xs[k],dz=zs[j]-prev.zs[k];
            if(dx*dx+dz*dz<limit)return false;
          }
          return true;
        });
        if(!safe)continue;
        reserved.push({xs,zs,shift,maxSpeed});used.add(route.path);
        walkers.set(index,{period,path:route.path,sample(time){
          const p=route.sample((time+shift*step)*rate);
          p.speed*=rate;return p;
        }});
        break;
      }
    }
    if(!walkers.has(index))throw Error('No safe camp departure for walker '+index);
  }
  return walkers;
}
