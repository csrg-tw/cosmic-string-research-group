// Camera sweep of a fixed calculated field snapshot, not physical time evolution.
(async()=>{
 const canvas=document.getElementById("networkView"),button=document.getElementById("networkMotion"),figure=canvas?.closest("figure"),image=figure?.querySelector("img");
 if(!canvas||!button||!image)return;
 const ctx=canvas.getContext("2d"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
 if(!ctx)return;
 let segments;
 try{const r=await fetch("/science-media/global-string-view.json?v=20261204-motion");if(!r.ok)throw Error();const d=await r.json();if(d.frame!==60||!Array.isArray(d.segments)||!d.segments.length||d.segments.some(s=>s.length!==7||s.some(v=>!Number.isFinite(v))))throw Error();segments=d.segments;}catch{return;}
 const W=1080,H=900,p=new Float32Array(segments.length*6),bins=Array.from({length:32},()=>[[],[]]);
 function project(t){
  const yaw=.92+.42*Math.sin(t),pitch=.31+.105*Math.sin(2*t),roll=.13,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(let i=0;i<segments.length;i++){const s=segments[i];for(let k=0;k<2;k++){
   const j=k*3,x=s[j],y=s[j+1],z=s[j+2],u=cy*x+sy*z,v=cy*z-sy*x,b=cp*y-sp*v,d=sp*y+cp*v,px=cr*u-sr*b,py=-(sr*u+cr*b),o=i*6+j;
   p[o]=px;p[o+1]=py;p[o+2]=d;
   minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);minZ=Math.min(minZ,d);maxZ=Math.max(maxZ,d);
  }}
  return {minX,maxX,minY,maxY,minZ,maxZ};
 }
 let scale=Infinity;
 for(let i=0;i<=80;i++){const b=project(2*Math.PI*i/80);scale=Math.min(scale,(W-80)/(b.maxX-b.minX),(H-80)/(b.maxY-b.minY));}
 scale*=.985;
 let elapsed=0,prev=0,raf=0,visible=true,lastDraw=-Infinity;
 function draw(){
  const ratio=Math.min(2,Math.max(1,devicePixelRatio||1));
  if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);}
  const b=project(elapsed/68000*2*Math.PI),cx=W/2-scale*(b.minX+b.maxX)/2,cy=H/2-scale*(b.minY+b.maxY)/2;
  for(const pair of bins)for(const list of pair)list.length=0;
  for(let i=0;i<segments.length;i++){const j=i*6,d=((p[j+2]+p[j+5])/2-b.minZ)/(b.maxZ-b.minZ||1);bins[Math.min(31,Math.max(0,Math.floor(d*32)))][segments[i][6]?1:0].push(j);}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);ctx.lineCap="round";ctx.lineJoin="round";
  for(let i=0;i<bins.length;i++){const d=i/31;ctx.globalAlpha=.28+.7*d;for(let k=0;k<2;k++){if(!bins[i][k].length)continue;ctx.strokeStyle=k?"#e2b58c":"#b3cfdb";ctx.lineWidth=1.15+2*d+(k?.3:0);ctx.beginPath();for(const j of bins[i][k]){ctx.moveTo(cx+scale*p[j],cy+scale*p[j+1]);ctx.lineTo(cx+scale*p[j+3],cy+scale*p[j+4]);}ctx.stroke();}}ctx.globalAlpha=1;
 }
 const running=()=>visible&&!document.hidden&&!reduced.matches&&document.documentElement.dataset.motion==="running";
 function tick(now){raf=0;if(!running()){prev=0;return;}if(prev)elapsed+=Math.min(100,now-prev);prev=now;if(now-lastDraw>=1000/30){draw();lastDraw=now;}raf=requestAnimationFrame(tick);}
 function sync(){if(raf)cancelAnimationFrame(raf);raf=0;prev=0;if(reduced.matches){image.hidden=false;canvas.hidden=true;button.hidden=true;return;}draw();image.hidden=true;canvas.hidden=false;button.hidden=false;if(running())raf=requestAnimationFrame(tick);}
 if("IntersectionObserver" in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();},{threshold:0}).observe(figure);
 document.addEventListener("csrg-motion",sync);document.addEventListener("visibilitychange",sync);reduced.addEventListener("change",sync);window.addEventListener("resize",()=>{if(!canvas.hidden)draw();},{passive:true});sync();
})();
