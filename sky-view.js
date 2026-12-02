/* Planck 2013 source map: https://planck.ipac.caltech.edu/image/planck13-002a
 * The source is an equirectangular sky map. Display only: orthographic hemisphere projection,
 * horizontal viewing-direction rotation, no simulated or reconstructed temperature values.
 */
(function () {
  const canvas = document.getElementById("skyCanvas");
  const map = document.getElementById("skyMap");
  const controls = document.getElementById("skyControls");
  const rotate = document.getElementById("skyRotateMode");
  const flat = document.getElementById("skyFlatMode");
  const pause = document.getElementById("skyPause");
  const caption = document.getElementById("skyDescription");
  if (!canvas || !map || !controls) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const source = new Image();
  source.onload = () => {
    try {
      const w = source.naturalWidth, h = source.naturalHeight;
      if (w !== 2 * h) throw new Error("Unexpected projection aspect ratio");
      const buffer = document.createElement("canvas");
      buffer.width = w; buffer.height = h;
      const input = buffer.getContext("2d", { willReadFrequently: true });
      input.drawImage(source, 0, 0);
      const pixels = new Uint32Array(input.getImageData(0, 0, w, h).data.buffer);
      const n = canvas.width, radius = (n - 4) / 2, center = n / 2;
      const columns = new Int16Array(n*n), rows = new Int32Array(n*n);
      rows.fill(-1);
      for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
        const x=(i+.5-center)/radius, y=(center-j-.5)/radius, r2=x*x+y*y;
        if (r2>1) continue;
        const z=Math.sqrt(Math.max(0,1-r2));
        const lon=Math.atan2(x,z), lat=Math.asin(Math.max(-1,Math.min(1,y)));
        const k=j*n+i;
        columns[k]=Math.round((.5+lon/(2*Math.PI))*w)%w;
        rows[k]=Math.max(0,Math.min(h-1,Math.round((.5-lat/Math.PI)*(h-1))))*w;
      }
      const frame=ctx.createImageData(n,n), output=new Uint32Array(frame.data.buffer);
      let offset=0, raf=0, last=0, lastPaint=0, inView=true, spinning=!motion.matches, mode="rotate", pointer=null;
      const draw=()=>{
        const shift=((Math.round(offset)%w)+w)%w;
        for(let k=0;k<rows.length;k++) if(rows[k]>=0) output[k]=pixels[rows[k]+((columns[k]+shift)%w)];
        ctx.putImageData(frame,0,0);
      };
      const run=()=>spinning&&mode==="rotate"&&inView&&!document.hidden&&!motion.matches;
      const updateButton=()=>{pause.textContent=spinning&&!motion.matches?"暫停旋轉":"開始旋轉";pause.disabled=motion.matches;};
      const schedule=()=>{if(run()&&!raf){last=0;lastPaint=0;raf=requestAnimationFrame(tick);}};
      const tick=t=>{
        raf=0;
        if(!run())return;
        if(last)offset+=Math.min(t-last,80)*w/90000;
        last=t;
        if(t-lastPaint>=32){draw();lastPaint=t;}
        raf=requestAnimationFrame(tick);
      };
      const stop=()=>{if(raf){cancelAnimationFrame(raf);raf=0;}};
      const setMode=next=>{
        mode=next;canvas.hidden=next!=="rotate";map.hidden=next!=="flat";
        rotate.setAttribute("aria-pressed",String(next==="rotate"));
        flat.setAttribute("aria-pressed",String(next==="flat"));pause.hidden=next==="flat";
        caption.textContent=next==="rotate"?"由 Planck 實際 CMB 圖像投影的天球視向；旋轉的是觀察方向，而非宇宙本身。":"Planck 觀測的 CMB 溫度異向性全天圖。";
        if(next==="rotate"){draw();schedule();}else stop();
      };
      rotate.addEventListener("click",()=>setMode("rotate"));
      flat.addEventListener("click",()=>setMode("flat"));
      pause.addEventListener("click",()=>{spinning=!spinning;updateButton();if(spinning)schedule();else stop();});
      canvas.addEventListener("pointerdown",e=>{if(e.button!==0)return;pointer={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);spinning=false;updateButton();stop();});
      canvas.addEventListener("pointermove",e=>{if(!pointer||pointer.id!==e.pointerId)return;offset-=(e.clientX-pointer.x)/Math.max(1,canvas.clientWidth)*w*.55;pointer.x=e.clientX;draw();});
      const end=e=>{if(pointer&&pointer.id===e.pointerId)pointer=null;};
      canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);canvas.addEventListener("lostpointercapture",end);
      canvas.addEventListener("keydown",e=>{if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;e.preventDefault();spinning=false;stop();updateButton();offset+=(e.key==="ArrowLeft"?-1:1)*w/36;draw();});
      if("IntersectionObserver" in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;if(inView)schedule();else stop();},{threshold:.05}).observe(document.getElementById("skyShowcase"));
      document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();else schedule();});
      motion.addEventListener("change",()=>{if(motion.matches){spinning=false;stop();}updateButton();});
      controls.hidden=false;updateButton();setMode("rotate");
      document.getElementById("skyShowcase").dataset.projection="planck";
    }catch(err){console.warn("Sky projection unavailable",err);map.hidden=false;canvas.hidden=true;controls.hidden=true;}
  };
  source.src="/science-media/planck-sky-equirectangular.jpg";
})();
