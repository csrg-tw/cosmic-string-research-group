
/* Cubic flat T^3. Coordinates use chi_LSS = 1. Euclidean translations,
   and the exact intersections of equal spheres, not an observed topology. */
(function(){
"use strict";
const $=id=>document.getElementById(id), canvas=$("topologyCanvas");
if(!canvas)return;
const ctx=canvas.getContext("2d"),cell=$("topologyCell"),copies=$("topologyCopies"),pause=$("topologyPause"),range=$("topologyRatio"),result=$("topologyResult"),ratioValue=$("topologyRatioValue");
if(!ctx)return;
const axes=[...document.querySelectorAll(".topology-options [data-axis]")],motion=matchMedia("(prefers-reduced-motion: reduce)");
const tau=2*Math.PI,unit=(axis,sign=1)=>Array.from({length:3},(_,i)=>i===axis?sign:0),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const vertices=Array.from({length:8},(_,i)=>[i&1?.5:-.5,i&2?.5:-.5,i&4?.5:-.5]);
const edges=[];for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit))edges.push([i,i|bit]);
let yaw=.68,pitch=-.39,axis=0,showCopies=true,paused=motion.matches,visible=false,w=0,h=0,raf=0,last=0,drag=null,L=1.4;
function view(p){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);const x=cy*p[0]+sy*p[2],z=-sy*p[0]+cy*p[2];return [x,cp*p[1]-sp*z,sp*p[1]+cp*z];}
function project(p,scale,origin){const v=view(p);return [origin[0]+v[0]*scale,origin[1]-v[1]*scale,v[2]];}
function path(points,closed=false){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));if(closed)ctx.closePath();}
function label(s,p,color="#bdcbd5",dx=0,dy=0,align="center"){ctx.font="11px system-ui";ctx.textAlign=align;ctx.textBaseline="middle";ctx.lineWidth=3;ctx.strokeStyle="#111d28";ctx.strokeText(s,p[0]+dx,p[1]+dy);ctx.fillStyle=color;ctx.fillText(s,p[0]+dx,p[1]+dy);}
function spherePoint(center,a,b){return add(center,[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)]);}
function ring(center,normalAxis,r,sign=1){let a=(normalAxis+1)%3,b=(normalAxis+2)%3;return Array.from({length:121},(_,i)=>{const t=i*tau/120,p=center.slice();p[a]+=r*Math.cos(t);p[b]+=r*Math.sin(t)*sign;return p;});}
function draw(){
 if(!w||!h)return;
 ctx.clearRect(0,0,w,h);ctx.fillStyle="#111d28";ctx.fillRect(0,0,w,h);
 const d=unit(axis,L),o=[0,0,0],neighbor=d,center=showCopies?mul(d,.5):o;
 const margin=26,extent=showCopies?Math.max(2+L,2.3*L):Math.max(1.65*L,1.2),scale=Math.min((w-2*margin)/extent,(h-2*margin)/extent*1.12);
 const vc=view(center),origin=[w*.5-vc[0]*scale,h*.49+vc[1]*scale],P=p=>project(p,scale,origin);
 const n=unit(axis),angle=L<2?Math.acos(L/2):0,r=L<2?Math.sqrt(1-L*L/4):0;
 // A cube in the covering space. The adjacent cell shares a paired face.
 const cubes=showCopies?[neighbor,o]:[o];
 for(const c of cubes){
   const p=vertices.map(v=>P(add(mul(v,L),c)));const main=c===o;
   ctx.strokeStyle=main?"#b4d1e0":"#627c90";ctx.lineWidth=main?1.35:1;ctx.setLineDash(main?[]:[4,4]);
   for(const [a,b] of edges){path([p[a],p[b]]);ctx.stroke();}
   ctx.setLineDash([]);
 }
 function segment(points,color,width=1,hidden=false){path(points);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(hidden?[3,3]:[]);ctx.stroke();ctx.setLineDash([]);}
 function sphere(c,main){
   const p=P(c),rad=scale;
   const grad=ctx.createRadialGradient(p[0]-rad*.25,p[1]-rad*.3,0,p[0],p[1],rad);
   grad.addColorStop(0,main?"#7099b42b":"#8f9bb016");grad.addColorStop(1,main?"#4f78951c":"#8495aa08");
   ctx.beginPath();ctx.arc(p[0],p[1],rad,0,tau);ctx.fillStyle=grad;ctx.fill();
   for(let k=0;k<8;k++){
     const a=k*tau/8;const pts=Array.from({length:61},(_,i)=>spherePoint(c,a,-Math.PI/2+i*Math.PI/60));
     for(let j=0;j<60;j++){const front=view(add(pts[j],mul(c,-1)))[2]>=0;segment([P(pts[j]),P(pts[j+1])],main?(front?"#81a8c161":"#81a8c121"):(front?"#91a8be3d":"#91a8be14"),.65);}
   }
   for(const b of [-Math.PI/3,-Math.PI/6,0,Math.PI/6,Math.PI/3]){
     const pts=Array.from({length:81},(_,i)=>spherePoint(c,i*tau/80,b));
     for(let j=0;j<80;j++){const front=view(add(pts[j],mul(c,-1)))[2]>=0;segment([P(pts[j]),P(pts[j+1])],main?(front?"#81a8c161":"#81a8c121"):(front?"#91a8be3d":"#91a8be14"),.65);}
   }
   ctx.beginPath();ctx.arc(p[0],p[1],rad,0,tau);ctx.strokeStyle=main?"#a9c8dc":"#7794ab";ctx.lineWidth=main?1.2:.9;ctx.stroke();
 }
 if(showCopies){
   const spheres=[{c:o,main:true},{c:neighbor,main:false}].sort((a,b)=>view(a.c)[2]-view(b.c)[2]);
   spheres.forEach(s=>sphere(s.c,s.main));
   segment([P(o),P(neighbor)],"#d7ad8399",1.1,true);
   if(r>0){
     // Intersection with the +L image and the corresponding circle with the -L image.
     const plus=ring(mul(n,L/2),axis,r),minus=ring(mul(n,-L/2),axis,r);
     const pp=plus.map(P),mp=minus.map(P);
     segment(mp,"#e7bc85c0",1.6,true);segment(pp,"#f3c894",2);
     // Matching sample positions are identified by a pure translation.
     for(const i of [9,39,69,99]){
       const color=["#9fd5e5","#efc28d","#cf8b83","#b2c7a0"][[9,39,69,99].indexOf(i)];
       for(const p of [pp[i],mp[i]]){ctx.beginPath();ctx.arc(p[0],p[1],2.5,0,tau);ctx.fillStyle=color;ctx.fill();}
     }
     const q=P(plus[30]),z=P(minus[30]);
     label("C₊",q,"#f1c48e",9,-10);label("C₋",z,"#e7bc85",-10,-10);
     const a=P(o),b=P(plus[30]),c=P(mul(n,L/2));
     segment([a,b],"#c9d7e1a0",.85,true);segment([a,c],"#c9d7e1a0",.85,true);
   }
   for(const [c,s] of [[o,"O"],[neighbor,"O′"]]){let p=P(c);ctx.beginPath();ctx.arc(p[0],p[1],3.4,0,tau);ctx.fillStyle="#e9bc8c";ctx.fill();label(s,p,"#f1c48e",0,12);}
 }else{
   const faces=[-1,1].map(sign=>{let a=(axis+1)%3,b=(axis+2)%3;return [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([u,v])=>{let p=mul(n,sign*L/2);p[a]=u*L;p[b]=v*L;return P(p);});});
   for(const f of faces){path(f,true);ctx.fillStyle="#d7aa7940";ctx.fill();ctx.strokeStyle="#e3b38c";ctx.lineWidth=1.1;ctx.stroke();}
   const a=P(mul(n,-L/2)),b=P(mul(n,L/2));segment([a,b],"#e3b38c",1,true);label(["x","y","z"][axis]+" + L",b,"#e8c49e",0,-13);
 }
 // A small coordinate triad for orientation.
 const tri=[27,h-25];const colors=["#d9ae8a","#a6c8dc","#a4bba4"];
 for(let i=0;i<3;i++){const v=view(unit(i)),b=[tri[0]+17*v[0],tri[1]-17*v[1]];segment([tri,b],colors[i],1.2);label(["x","y","z"][i],b,colors[i],5,-4);}
 canvas.dataset.ready="true";canvas.dataset.angle=yaw.toFixed(4);canvas.dataset.circleRadius=r.toFixed(6);canvas.dataset.alpha=(angle*180/Math.PI).toFixed(3);
}
function readRatio(){L=Number(range.value);ratioValue.textContent=L.toFixed(2);result.textContent=L<2?"交圓角半徑 α = "+(Math.acos(L/2)*180/Math.PI).toFixed(1)+"°":L===2?"兩球面相切":"無相交圓";draw();}
function resize(){w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;const d=Math.min(devicePixelRatio||1,1.75);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);draw();}
function active(){return visible&&!paused&&!motion.matches&&!document.hidden&&document.documentElement.dataset.motion!=="paused";}
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
function tick(t){raf=0;if(!active())return;if(last)yaw+=Math.min(t-last,80)*.00014;last=t;draw();raf=requestAnimationFrame(tick);}
function sync(){const off=paused||motion.matches||document.documentElement.dataset.motion==="paused";pause.textContent=off?"開始旋轉":"暫停旋轉";pause.setAttribute("aria-pressed",String(off));pause.disabled=motion.matches||document.documentElement.dataset.motion==="paused";if(active()){if(!raf){last=0;raf=requestAnimationFrame(tick);}}else stop();}
function setCopies(v){showCopies=v;cell.setAttribute("aria-pressed",String(!v));copies.setAttribute("aria-pressed",String(v));draw();}
cell.addEventListener("click",()=>setCopies(false));copies.addEventListener("click",()=>setCopies(true));range.addEventListener("input",readRatio);
axes.forEach(btn=>btn.addEventListener("click",()=>{axis=Number(btn.dataset.axis);axes.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));draw();}));
pause.addEventListener("click",()=>{paused=!paused;sync();});
canvas.addEventListener("pointerdown",e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);paused=true;sync();});
canvas.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;yaw+=(e.clientX-drag.x)*.008;pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-drag.y)*.008));drag.x=e.clientX;drag.y=e.clientY;draw();});
for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null;});
canvas.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();paused=true;sync();if(e.key==="ArrowLeft")yaw-=.12;if(e.key==="ArrowRight")yaw+=.12;if(e.key==="ArrowUp")pitch=Math.max(-1.45,pitch-.12);if(e.key==="ArrowDown")pitch=Math.min(1.45,pitch+.12);draw();});
new ResizeObserver(resize).observe(canvas);
if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.04}).observe(canvas);else visible=true;
document.addEventListener("visibilitychange",sync);document.addEventListener("csrg-motion",sync);motion.addEventListener("change",sync);
resize();readRatio();sync();
})();
