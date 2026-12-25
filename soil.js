import * as T from 'three';

const smooth=T.MathUtils.smoothstep;
const wave=Math.sin;
function rut(along,across){
  const y=across+.065*wave(along*.72)+.10*wave(along*.25)+.019*wave(2.8*along);
  const delta=Math.abs(y)-.755-.025*wave(1.35*along);
  return Math.exp(-delta*delta*63)*(.58+.25*wave(along*1.12+across*1.75)+.16*wave(3.52*along-across));
}
// Same surface under the stones, feet, roads and grass. Concentrate vertices
// around the two tracks; preserve the original bank and gate elevations.
export function relief(x,z){
  const edge=Math.max(Math.abs(x)-31,Math.abs(z)-25);
  const inner=1-smooth(edge,-2,1.2);
  if(!inner)return 0;
  const road=1-smooth(Math.min(Math.abs(x),Math.abs(z)),1.4,2.82);
  const ripples=.017*wave(x*2.03+z*.52)*wave(z*2.21-x*.84)+.008*wave(x*5.7+z*2.2)*wave(z*6.87);
  const hollows=.016*wave(.89*x+.6*z)*wave(.92*z-.7*x);
  const groove=Math.max(rut(x,z),rut(z,x));
  return inner*(.042+(.95-.55*road)*(ripples+hollows)+.009*road-groove*(.029+.009*wave(x+z)));
}
export function groundY(x,z){return relief(x,z)-.045}

// A single linear map records shelter occlusion, foot traffic and impressions.
// The same seed keeps these marks in place as lighting changes.
export function campWear(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
  const c=canvas.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,2048,2048);
  c.translate(1024,1024);c.scale(30,30);c.globalCompositeOperation='lighter';
  let seed=857123;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function patch(x,z,w,h,angle,channel,weight){
    c.save();c.translate(x,z);c.rotate(angle);c.scale(w,h);
    const gradient=c.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,channel);gradient.addColorStop(.53,channel);gradient.addColorStop(1,'#000');
    c.globalAlpha=weight;c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore();
  }
  function shelter(x,z,w,d){
    patch(x,z,w*1.41,d*1.5,0,'#f00',.85);
    for(const side of [-1,1]){
      patch(x+side*w,z,.245,d*1.33,0,'#f00',.52);
      patch(x+side*w,z,.38,d*1.4,0,'#0f0',.69);
    }
    patch(x,z+d,.95,1.32,0,'#0f0',.78);
    for(let i=0;i<7;i++)patch(x+(random()-.5)*w*2,z+d+random()*.8,.18+random()*.38,.4+random()*.3,random(), '#0f0',.3);
  }
  for(const x of [-25,-16,-9,9,16,25])for(const z of [-20,-15,-10,-5,6,11,16,21]){
    if(x===-9&&(z===-5||z===-10))continue;
    if(x===9&&z===-20)shelter(x,z,1.89,1.94);else shelter(x,z,1.43,1.07);
  }
  shelter(-8,-5,2.36,1.77);
  patch(-5.4,-17.7,2.2,2.05,0,'#0f0',.93);
  patch(6.35,-18.86,.94,.57,.5,'#f00',.63);
  for(const x of [-20,-12.45,-5.7,5.8,12.55,20]){
    for(let z=-22;z<24;z+=.53)patch(x+.24*wave(z*.77+x)+random()*.16,z,.65+random()*.46,1.12,0,'#0f0',.18+random()*.17);
  }
  for(const z of [-17.45,-12.5,-7.42,-2.95,3.83,8.6,13.6,18.65,23.35]){
    for(let x=-26;x<27;x+=.61)patch(x,z+.16*wave(x*1.1)+random()*.14,1,.61+random()*.38,0,'#0f0',.14+random()*.17);
  }
  for(let k=0;k<49;k++){
    const side=k%2,origin=(random()-.5)*3.28,start=(random()-.5)*43;
    for(let i=0;i<14;i++){
      const across=origin+(i%2?.095:-.095)+.13*wave(i*.45+k),along=start+i*.59;
      if(random()<.23||along>25)continue;
      c.save();c.translate(side?across:along,side?along:across);c.rotate((side?0:Math.PI/2)+(k%3?0:Math.PI)+(random()-.5)*.41);
      c.globalAlpha=.12+random()*.45;c.fillStyle='#00f';
      for(const [y,w,h] of [[-.068,.042,.051],[.046,.054,.077]]){
        c.beginPath();c.ellipse(0,y,w,h,0,0,Math.PI*2);c.fill();
      }c.restore();
    }
  }
  const t=new T.CanvasTexture(canvas);t.anisotropy=6;return t;
}
