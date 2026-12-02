
/* Procedural long strings and analytic harmonic loop shapes.
   Geometric arc lengths are evaluated before projection; wave fronts are illustrative. */
(function(){
"use strict";
function randomGenerator(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const tau=2*Math.PI,STOPS=[0,.48,.76,1],COLORS=[[112,182,229],[195,223,233],[237,193,141],[217,133,98]];
function lengthColor(length,alpha){const f=Math.max(0,Math.min(1,Math.log(Math.max(length,1e-9)/.15)/Math.log(8/.15)));let i=0;while(i<2&&f>STOPS[i+1])i++;const t=(f-STOPS[i])/(STOPS[i+1]-STOPS[i]);return "rgba("+COLORS[i].map((v,k)=>Math.round(v+(COLORS[i+1][k]-v)*t)).join(",")+","+alpha+")";}
function createGeometry(){
 const rnd=randomGenerator(34907021),rand=(a,b)=>a+(b-a)*rnd(),curves=[];
 for(let i=0;i<19;i++)curves.push({loop:false,angle:rand(0,Math.PI),depth:rand(-.9,1),offset:rand(-.97,.97),phase:rand(0,tau),amp:rand(.15,.39),freq:rand(.7,2.2),fine:rand(.035,.10),speed:rand(.27,.63)*(rnd()<.5?-1:1),bend:rand(-.40,.40),size:rand(3.6,4.8)});
 for(let i=0;i<34;i++)curves.push({loop:true,angle:rand(0,tau),depth:rand(-1,1),x:rand(-1.32,1.32),y:rand(-.98,.98),phase:rand(0,tau),radius:rand(.08,.35),tilt:rand(.38,1.5),speed:rand(.38,.75),spin:rand(-.5,.5),mode:1+Math.floor(rnd()*3)});
 return curves.sort((a,b)=>a.depth-b.depth);
}
const featured=[{loop:true,angle:.5,depth:.45,x:-.33,y:.13,phase:.4,radius:.38,tilt:.95,speed:1.5,spin:.22,featured:true},{loop:true,angle:2,depth:.68,x:.65,y:-.39,phase:2.2,radius:.22,tilt:1.2,speed:2.1,spin:-.21,featured:true}];
function point(c,u,t){
 if(c.loop){
  // A sum of two oppositely travelling unit-speed harmonics in different planes.
  const mode=c.mode||2,a=tau*u-c.phase-t*c.speed,b=mode*(tau*u+c.phase+t*c.speed),r=c.radius;
  const x=.5*r*(Math.cos(a)+Math.cos(b)/mode),y=.5*r*(Math.sin(a)+Math.sin(b)*Math.cos(c.tilt)/mode),z=.5*r*Math.sin(b)*Math.sin(c.tilt)/mode;
  const rot=c.angle+.12*Math.sin(t*.32+c.phase),cr=Math.cos(rot),sr=Math.sin(rot);
  return [c.x+.04*Math.sin(t*.31+c.phase)+x*cr-y*sr,c.y+.03*Math.cos(t*.35+c.phase)+x*sr+y*cr,z+c.depth*.35];
 }
 const s=(u-.5)*c.size,p=c.phase+t*c.speed,d=c.offset+c.amp*Math.sin(tau*c.freq*u+p)+c.fine*Math.sin(tau*5*u-p*.75)+.025*Math.sin(tau*11*u+p*.52)+.008*Math.sin(tau*22*u-p*.26)+c.bend*(Math.cos(Math.PI*u)-.25);
 const a=c.angle+.065*Math.sin(p*.31),dx=Math.cos(a),dy=Math.sin(a);
 return [dx*s-dy*d,dy*s+dx*d,c.depth*.42+.16*Math.sin(tau*1.4*u+p*.7)+.04*Math.sin(tau*7*u-p*.6)];
}
window.initStringNetwork=function(figure){
 const canvas=figure.querySelector("#stringNetwork"),button=figure.querySelector("#networkToggle"),fallback=figure.querySelector("#networkFallback"),wide=figure.querySelector("#networkWide"),detail=figure.querySelector("#networkDetail"),wavesButton=figure.querySelector("#networkWaves");
 if(!canvas||!button)return;
 const ctx=canvas.getContext("2d");if(!ctx){canvas.hidden=true;fallback.hidden=false;button.hidden=true;return;}
 const motion=matchMedia("(prefers-reduced-motion: reduce)"),curves=createGeometry();
 let raf=0,last=0,elapsed=0,visible=false,paused=false,cssWidth=0,cssHeight=0,zoom=false,waves=true;
 function isPaused(){return paused||motion.matches||document.documentElement.dataset.motion==="paused";}
 function updateButton(){button.textContent=isPaused()?"播放動畫":"暫停動畫";button.setAttribute("aria-pressed",String(isPaused()));button.disabled=motion.matches||document.documentElement.dataset.motion==="paused";}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w<1||h<1)return;const ratio=Math.min(devicePixelRatio||1,1.75);cssWidth=w;cssHeight=h;canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);draw();}
 function draw(){
  if(!cssWidth||!cssHeight)return;
  const w=cssWidth,h=cssHeight,t=elapsed,scale=Math.min(w/2.48,h/1.92)*(zoom?2.8:1);
  const center=zoom?featured[0]:{x:0,y:0};
  const tilt=.34,yaw=.22+.13*Math.sin(t*.18),cy=Math.cos(yaw),sy=Math.sin(yaw);
  const project=p=>{const x=p[0]-center.x,y=p[1]-center.y,z=p[2],vx=cy*x+sy*z,vz=z*cy-x*sy,vy=y*Math.cos(tilt)-vz*Math.sin(tilt),depth=y*Math.sin(tilt)+vz*Math.cos(tilt),perspective=3.9/(3.9-depth*.38);return [w*.5+vx*scale*perspective,h*.5+vy*scale*perspective];};
  ctx.clearRect(0,0,w,h);ctx.fillStyle="#101a25";ctx.fillRect(0,0,w,h);ctx.lineCap="round";ctx.lineJoin="round";
  const gridStep=zoom?22:32;
  // The expanding signal deforms a faint reference grid in the close-up only.
  if(zoom&&waves){
   const f=featured[0],origin=project([f.x,f.y,f.depth*.35]);const k=.073,omega=3.5;
   function deform(x,y){let dx=x-origin[0],dy=y-origin[1],r=Math.hypot(dx,dy);let envelope=Math.min(1,r/38)*Math.exp(-r/180),phase=k*r-omega*t,a=2.8*Math.sin(phase)*envelope;return [x+a*dx/(r+1),y-a*dy/(r+1)];}
   ctx.strokeStyle="#7892af31";ctx.lineWidth=.65;
   for(let x=0;x<w;x+=gridStep){ctx.beginPath();for(let y=0;y<=h+8;y+=8){let p=deform(x,y);y===0?ctx.moveTo(...p):ctx.lineTo(...p);}ctx.stroke();}
   for(let y=0;y<h;y+=gridStep){ctx.beginPath();for(let x=0;x<=w+8;x+=8){let p=deform(x,y);x===0?ctx.moveTo(...p):ctx.lineTo(...p);}ctx.stroke();}
  }
  function fronts(c){
   const p=project([c.x+.04*Math.sin(t*.31+c.phase),c.y+.03*Math.cos(t*.35+c.phase),c.depth*.35]),period=2.8,limit=zoom?Math.min(w,h)*.60:Math.min(w,h)*.32;
   // A retarded-time, fading wave-front visualization with angular modulation.
   for(let j=0;j<5;j++){
    const phase=((t+c.phase+j*period/5)%period+period)%period/period,r=12+phase*limit,opacity=(1-phase)*(.1+.58*Math.sin(Math.PI*phase))*(zoom?1:.69);
    for(let a=0;a<64;a++){
     let theta=a*tau/64,theta2=(a+1.08)*tau/64,mod=.25+.75*Math.pow(Math.cos(2*theta+c.angle),2);
     ctx.beginPath();ctx.moveTo(p[0]+r*Math.cos(theta),p[1]+r*.74*Math.sin(theta));ctx.lineTo(p[0]+r*Math.cos(theta2),p[1]+r*.74*Math.sin(theta2));
     ctx.strokeStyle="rgba(156,180,233,"+(opacity*mod)+")";ctx.lineWidth=zoom?1.2:.8;ctx.stroke();
    }
   }
  }
  const activeCurves=zoom?[featured[0]]:[...curves,...featured];
  if(waves)(zoom?[featured[0]]:[featured[0]]).forEach(fronts);
  for(const c of activeCurves){
    const depth=(c.depth+1)/2,count=c.loop?170:190;let len=0,prev=null;
    ctx.beginPath();
    for(let i=0;i<=count;i++){const p=point(c,i/count,t),q=project(p);if(prev)len+=Math.hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2]);prev=p;i===0?ctx.moveTo(...q):ctx.lineTo(...q);}
    if(c.loop)ctx.closePath();
    const alpha=c.featured?.96:(.33+.45*depth);
    if(c.featured){ctx.strokeStyle="#0d1622";ctx.lineWidth=zoom?5:3.3;ctx.stroke();}
    ctx.lineWidth=c.featured?(zoom?2.35:1.8):(.46+.55*depth);ctx.strokeStyle=lengthColor(len,alpha);ctx.stroke();
  }
  if(zoom){ctx.font="11px system-ui";ctx.fillStyle="#b9c8d7";ctx.textAlign="left";ctx.fillText("Cosmic string loop",12,20);}
  canvas.dataset.frame=String(Math.round(elapsed*1000));canvas.dataset.colorMode="arc-length";canvas.dataset.waves=String(waves);canvas.dataset.view=zoom?"loop":"network";
 }
 function active(){return visible&&!document.hidden&&!isPaused();}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
 function frame(now){raf=0;if(!active())return;if(!last||now-last>=28){if(last)elapsed+=Math.min(now-last,80)/1000;last=now;draw();}raf=requestAnimationFrame(frame);}
 function sync(){updateButton();if(active()){if(!raf){last=0;raf=requestAnimationFrame(frame);}}else stop();}
 function setZoom(v){zoom=v;wide.setAttribute("aria-pressed",String(!v));detail.setAttribute("aria-pressed",String(v));draw();}
 wide.addEventListener("click",()=>setZoom(false));detail.addEventListener("click",()=>setZoom(true));wavesButton.addEventListener("click",()=>{waves=!waves;wavesButton.setAttribute("aria-pressed",String(waves));draw();});
 button.addEventListener("click",()=>{paused=!paused;sync();});new ResizeObserver(resize).observe(canvas);
 if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.04}).observe(canvas);else visible=true;
 document.addEventListener("visibilitychange",sync);document.addEventListener("csrg-motion",sync);motion.addEventListener("change",sync);resize();sync();figure.dataset.network="procedural";
};
})();
