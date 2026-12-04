// Fixed-camera playback of numerically evolved U(1) lattice field snapshots.
(async()=>{
 const canvas=document.getElementById("networkView"),button=document.getElementById("networkMotion"),figure=canvas?.closest("figure"),image=figure?.querySelector("img"),caption=document.getElementById("networkCaption");
 if(!canvas||!button||!image||!caption)return;
 const ctx=canvas.getContext("2d"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
 if(!ctx)return;
 const W=1080,H=900,interval=1000/24,hold=2200,fade=650;
 let frames=[],loaded=false,loading=false,elapsed=0,previous=0,raf=0,visible=true,last=-1;
 const bins=Array.from({length:48},()=>[[],[]]);
 async function load(){
  if(loaded||loading||reduced.matches)return;
  loading=true;
  try{
   const r=await fetch("/science-media/global-string-evolution.bin?v=20261204-evolution-smooth");if(!r.ok)throw Error("Frame data unavailable");
   let buffer=await r.arrayBuffer();
   const header=new Uint8Array(buffer,0,Math.min(2,buffer.byteLength));
   if(header[0]===31&&header[1]===139){
    if(typeof DecompressionStream!=="function")throw Error("Compressed frames unsupported");
    buffer=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
   }
   const v=new DataView(buffer);
   if(v.getUint32(0,false)!==0x43535245)throw Error("Invalid frame header");
   const count=v.getUint32(4,true);
   if(count!==961)throw Error("Invalid frame count");
   let off=8;const result=[];
   for(let i=0;i<count;i++){
    const step=v.getUint32(off,true),n=v.getUint32(off+4,true);off+=8;
    if(step!==360+i||n<1||n>100000||off+n*9>buffer.byteLength)throw Error("Invalid frame");
    result.push({step,n,offset:off});off+=n*9;
   }
   if(off!==buffer.byteLength)throw Error("Trailing frame data");
   frames=result;view=v;loaded=true;sync();
  }catch{frames=[];loaded=false;}finally{loading=false;}
 }
 let view;
 function draw(i){
  const ratio=Math.min(2,Math.max(1,devicePixelRatio||1));
  if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);}
  const f=frames[i];if(!f)return;
  for(const pair of bins)for(const list of pair)list.length=0;
  for(let j=0;j<f.n;j++){const off=f.offset+j*9,d=view.getUint8(off+8);bins[d&63][d>>6].push(off);}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,W,H);ctx.lineCap="round";ctx.lineJoin="round";
  for(let d=0;d<48;d++){const z=d/47;ctx.globalAlpha=.28+.7*z;for(let k=0;k<2;k++){
   if(!bins[d][k].length)continue;
   ctx.strokeStyle=k?"#e2b58c":"#b3cfdb";ctx.lineWidth=1.15+2*z+(k?.3:0);ctx.beginPath();
   for(const o of bins[d][k]){ctx.moveTo(view.getUint16(o,true)/16,view.getUint16(o+2,true)/16);ctx.lineTo(view.getUint16(o+4,true)/16,view.getUint16(o+6,true)/16);}
   ctx.stroke();
  }}ctx.globalAlpha=1;last=i;canvas.dataset.step=String(f.step);
 }
 function index(){return Math.min(frames.length-1,Math.floor(elapsed/interval));}
 function updateOpacity(){
  const duration=frames.length*interval;
  const end=Math.max(0,Math.min(1,(duration+hold+fade-elapsed)/fade));
  const start=elapsed<fade?elapsed/fade:1;
  canvas.style.opacity=String(Math.min(end,start));
 }
 const running=()=>loaded&&visible&&!document.hidden&&!reduced.matches&&document.documentElement.dataset.motion==="running";
 function tick(now){
  raf=0;if(!running()){previous=0;return;}
  if(previous)elapsed=(elapsed+Math.min(100,now-previous))%(frames.length*interval+hold+fade);previous=now;
  const i=index();if(i!==last)draw(i);updateOpacity();raf=requestAnimationFrame(tick);
 }
 function sync(){
  if(raf)cancelAnimationFrame(raf);raf=0;previous=0;
  if(reduced.matches||!loaded){image.hidden=false;canvas.hidden=true;button.hidden=true;caption.textContent="\u5b87\u5b99\u5f26\u7db2\u8def \u00b7 \u5168\u57df\u5f26\u5834\u683c\u9ede\u5feb\u7167";return;}
  draw(index());updateOpacity();image.hidden=true;canvas.hidden=false;button.hidden=false;caption.textContent="\u5b87\u5b99\u5f26\u7db2\u8def \u00b7 \u5168\u57df\u5f26\u5834\u683c\u9ede\u6f14\u5316";
  if(running())raf=requestAnimationFrame(tick);
 }
 if("IntersectionObserver" in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();if(visible)void load();},{threshold:0}).observe(figure);
 document.addEventListener("csrg-motion",sync);document.addEventListener("visibilitychange",sync);
 reduced.addEventListener("change",()=>{sync();void load();});
 window.addEventListener("resize",()=>{if(loaded&&!canvas.hidden)draw(index());},{passive:true});void load();
})();
