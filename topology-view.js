
/* Cubic T^3 = R^3 / L Z^3, rendered in its Euclidean covering space.
   All lengths are expressed in units of the side length L. */
(function(){
  "use strict";
  const canvas=document.getElementById("topologyCanvas");
  if(!canvas)return;
  const ctx=canvas.getContext("2d"),cell=document.getElementById("topologyCell"),copies=document.getElementById("topologyCopies"),pause=document.getElementById("topologyPause");
  const axes=[...document.querySelectorAll(".topology-options [data-axis]")];
  if(!ctx)return;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const vertices=Array.from({length:8},(_,i)=>[i&1?.5:-.5,i&2?.5:-.5,i&4?.5:-.5]);
  const edges=[];for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit))edges.push([i,i|bit]);
  const shifts=[[0,0,0],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
  let yaw=.64,pitch=-.38,axis=0,showCopies=true,paused=motion.matches,visible=false,w=0,h=0,raf=0,last=0,drag=null;
  function project(p,scale){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    const x=cy*p[0]+sy*p[2],z=-sy*p[0]+cy*p[2],y=cp*p[1]-sp*z;
    return [w/2+x*scale,h/2-y*scale,sp*p[1]+cp*z];
  }
  function faceCorners(a,sign){
    const out=[],b=(a+1)%3,c=(a+2)%3;
    for(const [u,v] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){
      const p=[0,0,0];p[a]=sign*.5;p[b]=u;p[c]=v;out.push(p);
    }return out;
  }
  function path(points,closed){
    ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));if(closed)ctx.closePath();
  }
  function draw(){
    if(!w||!h)return;
    ctx.clearRect(0,0,w,h);ctx.fillStyle="#111d28";ctx.fillRect(0,0,w,h);
    const scale=Math.min(w,h)*(showCopies?.29:.53);
    const shown=showCopies?shifts:shifts.slice(0,1);
    const cells=shown.map((s,i)=>({s,i,p:vertices.map(v=>project(v.map((x,j)=>x+s[j]),scale)),z:project(s,scale)[2]})).sort((a,b)=>a.z-b.z);
    // Neighbours are translated copies; the selected pair of opposite faces has the same colour.
    ctx.lineJoin="round";ctx.lineCap="round";
    for(const c of cells){
      if(c.i===0)continue;
      ctx.strokeStyle="#56718488";ctx.lineWidth=.85;
      for(const [a,b] of edges){path([c.p[a],c.p[b]],false);ctx.stroke();}
    }
    const origin=cells.find(c=>c.i===0);
    const faces=[-1,1].map(sign=>faceCorners(axis,sign).map(v=>project(v,scale))).sort((a,b)=>a.reduce((s,p)=>s+p[2],0)-b.reduce((s,p)=>s+p[2],0));
    for(const f of faces){path(f,true);ctx.fillStyle="#d7aa7950";ctx.fill();ctx.strokeStyle="#e3b38ccc";ctx.lineWidth=1.25;ctx.stroke();}
    ctx.strokeStyle="#a5cce3";ctx.lineWidth=1.35;
    for(const [a,b] of edges){path([origin.p[a],origin.p[b]],false);ctx.stroke();}
    // One representative point and its translated images.
    for(const c of cells){
      const p=project([.11+c.s[0],-.10+c.s[1],.08+c.s[2]],scale);
      ctx.beginPath();ctx.arc(p[0],p[1],c.i===0?4:2.7,0,Math.PI*2);
      ctx.fillStyle=c.i===0?"#f0c497":"#d6ab80b5";ctx.fill();
    }
    // Label the chosen identification direction without implying an extra spatial dimension.
    const p1=[0,0,0],p2=[0,0,0];p1[axis]=-.5;p2[axis]=.5;
    const a=project(p1,scale),b=project(p2,scale);
    ctx.setLineDash([4,4]);ctx.strokeStyle="#f0c497b0";ctx.lineWidth=1;path([a,b],false);ctx.stroke();ctx.setLineDash([]);
    ctx.font="12px system-ui";ctx.fillStyle="#e8c49e";ctx.textAlign="center";
    ctx.fillText(["x","y","z"][axis]+" + L",b[0],b[1]-9);
    canvas.dataset.ready="true";canvas.dataset.angle=yaw.toFixed(4);
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;if(!w||!h)return;
    const d=Math.min(devicePixelRatio||1,1.75);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);draw();
  }
  function active(){return visible&&!paused&&!motion.matches&&!document.hidden&&document.documentElement.dataset.motion!=="paused";}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
  function tick(t){raf=0;if(!active())return;if(last)yaw+=Math.min(t-last,80)*.00013;last=t;draw();raf=requestAnimationFrame(tick);}
  function sync(){
    const off=paused||motion.matches||document.documentElement.dataset.motion==="paused";
    pause.textContent=off?"開始旋轉":"暫停旋轉";pause.setAttribute("aria-pressed",String(off));pause.disabled=motion.matches||document.documentElement.dataset.motion==="paused";
    if(active()){if(!raf){last=0;raf=requestAnimationFrame(tick);}}else stop();
  }
  function setCopies(v){showCopies=v;cell.setAttribute("aria-pressed",String(!v));copies.setAttribute("aria-pressed",String(v));draw();}
  cell.addEventListener("click",()=>setCopies(false));copies.addEventListener("click",()=>setCopies(true));
  axes.forEach(btn=>btn.addEventListener("click",()=>{axis=Number(btn.dataset.axis);axes.forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));draw();}));
  pause.addEventListener("click",()=>{paused=!paused;sync();});
  canvas.addEventListener("pointerdown",e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);paused=true;sync();});
  canvas.addEventListener("pointermove",e=>{if(!drag||drag.id!==e.pointerId)return;yaw+=(e.clientX-drag.x)*.008;pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-drag.y)*.008));drag.x=e.clientX;drag.y=e.clientY;draw();});
  for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId)drag=null;});
  canvas.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();paused=true;sync();if(e.key==="ArrowLeft")yaw-=.12;if(e.key==="ArrowRight")yaw+=.12;if(e.key==="ArrowUp")pitch=Math.max(-1.45,pitch-.12);if(e.key==="ArrowDown")pitch=Math.min(1.45,pitch+.12);draw();});
  new ResizeObserver(resize).observe(canvas);
  if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.04}).observe(canvas);else visible=true;
  document.addEventListener("visibilitychange",sync);document.addEventListener("csrg-motion",sync);motion.addEventListener("change",sync);
  resize();sync();
})();
