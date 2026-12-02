/* Original procedural visual; not a solver for cosmic string dynamics.
   Each strand has continuous geometry. Loops are closed; crossings are projections.
   No temperatures, densities, or physical rates are inferred. */
(function(){
  "use strict";
  function randomGenerator(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
  const tau=2*Math.PI;
  const LENGTH_STOPS=[0,.48,.76,1],LENGTH_COLORS=[[112,182,229],[195,223,233],[237,193,141],[217,133,98]];
  function lengthColor(length,alpha){const f=Math.max(0,Math.min(1,Math.log(length/.15)/Math.log(8/.15)));let i=0;while(i<2&&f>LENGTH_STOPS[i+1])i++;const t=(f-LENGTH_STOPS[i])/(LENGTH_STOPS[i+1]-LENGTH_STOPS[i]);const rgb=LENGTH_COLORS[i].map((v,k)=>Math.round(v+(LENGTH_COLORS[i+1][k]-v)*t));return "rgba("+rgb.join(",")+","+alpha+")";}
  function createGeometry(){
    const rnd=randomGenerator(34907021), rand=(a,b)=>a+(b-a)*rnd();
    const curves=[];
    for(let i=0;i<43;i++){
      const angle=rand(0,Math.PI),depth=rand(-.9,1);
      curves.push({loop:false,angle,depth,offset:rand(-.97,.97),phase:rand(0,tau),
        amp:rand(.08,.24),freq:rand(1.15,2.45),fine:rand(.025,.085),
        speed:rand(.18,.53)*(rnd()<.5?-1:1),bend:rand(-.34,.34),hue:rnd()});
    }
    for(let i=0;i<29;i++){
      curves.push({loop:true,angle:rand(0,tau),depth:rand(-1,1),x:rand(-1.32,1.32),y:rand(-.98,.98),
        phase:rand(0,tau),radius:rand(.055,.25),aspect:rand(.36,.88),
        amp:rand(.12,.38),speed:rand(.19,.56)*(rnd()<.5?-1:1),hue:rnd()});
    }
    return curves.sort((a,b)=>a.depth-b.depth);
  }
  window.initStringNetwork=function(figure){
    const canvas=figure.querySelector("#stringNetwork"),button=figure.querySelector("#networkToggle");
    const fallback=figure.querySelector("#networkFallback");
    if(!canvas||!button)return;
    const ctx=canvas.getContext("2d");
    if(!ctx){canvas.hidden=true;fallback.hidden=false;button.hidden=true;return;}
    const motion=matchMedia("(prefers-reduced-motion: reduce)"),curves=createGeometry();
    let raf=0,last=0,elapsed=0,visible=false,paused=false,cssWidth=0,cssHeight=0;
    function isPaused(){return paused||motion.matches||document.documentElement.dataset.motion==="paused";}
    function updateButton(){button.textContent=isPaused()?"播放動畫":"暫停動畫";button.setAttribute("aria-pressed",String(isPaused()));button.disabled=motion.matches||document.documentElement.dataset.motion==="paused";}
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(w<1||h<1)return;
      const ratio=Math.min(devicePixelRatio||1,1.75);
      cssWidth=w;cssHeight=h;canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      draw();
    }
    function point(c,u,t){
      if(c.loop){
        const a=u*tau,p=c.phase+t*c.speed;
        const r=c.radius*(1+c.amp*Math.sin(3*a+p)+.10*Math.sin(5*a-p*.73)+.045*Math.sin(9*a+p*.4));
        const x=r*Math.cos(a),y=r*c.aspect*Math.sin(a);
        const rot=c.angle+.13*Math.sin(p*.57);
        return [c.x+.065*Math.sin(p*.62)+x*Math.cos(rot)-y*Math.sin(rot),
                c.y+.047*Math.cos(p*.73)+x*Math.sin(rot)+y*Math.cos(rot)];
      }
      const s=(u-.5)*(3.55+1.35*c.hue),p=c.phase+t*c.speed;
      const d=c.offset+c.amp*Math.sin(tau*c.freq*u+p)+c.fine*Math.sin(tau*5*u-p*.75)+.019*Math.sin(tau*11*u+p*.52)+.008*Math.sin(tau*22*u-p*.26)+c.bend*(Math.cos(Math.PI*u)-.25);
      const a=c.angle+.065*Math.sin(p*.31),dx=Math.cos(a),dy=Math.sin(a);
      return [dx*s-dy*d,dy*s+dx*d];
    }
    function draw(){
      if(!cssWidth||!cssHeight)return;
      const w=cssWidth,h=cssHeight,scale=Math.min(w/2.48,h/1.92),t=elapsed;
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle="#101a25";ctx.fillRect(0,0,w,h);
      ctx.lineCap="round";ctx.lineJoin="round";
      for(const c of curves){
        const depth=(c.depth+1)/2, count=c.loop?100:190;
        const perspective=.82+.28*depth;
        ctx.beginPath();
        let length=0,previous=null;
        for(let i=0;i<=count;i++){
          const p=point(c,i/count,t),x=w*.5+p[0]*scale*perspective,y=h*.5+p[1]*scale*perspective;
          if(previous)length+=Math.hypot(p[0]-previous[0],p[1]-previous[1]);
          previous=p;
          if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        if(c.loop)ctx.closePath();
        const alpha=.19+.46*depth;
        ctx.lineWidth=.34+.72*depth;
        ctx.strokeStyle=lengthColor(length,alpha);
        ctx.stroke();
      }
      canvas.dataset.frame=String(Math.round(elapsed*1000));
      canvas.dataset.colorMode="arc-length";
    }
    function active(){return visible&&!document.hidden&&!isPaused();}
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
    function frame(now){
      raf=0;if(!active())return;
      if(!last||now-last>=28){if(last)elapsed+=Math.min(now-last,80)/1000;last=now;draw();}
      raf=requestAnimationFrame(frame);
    }
    function sync(){updateButton();if(active()){if(!raf){last=0;raf=requestAnimationFrame(frame);}}else stop();}
    button.addEventListener("click",()=>{paused=!paused;sync();});
    new ResizeObserver(resize).observe(canvas);
    if("IntersectionObserver" in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.04}).observe(canvas);else visible=true;
    document.addEventListener("visibilitychange",sync);
    document.addEventListener("csrg-motion",sync);
    motion.addEventListener("change",sync);
    resize();sync();
    figure.dataset.network="procedural";
  };
})();
