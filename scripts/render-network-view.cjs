(function render(){
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
 const root=path.join(__dirname,'..'),data=JSON.parse(fs.readFileSync(path.join(root,'science-media/global-string-network-data.json'),'utf8')),N=data.N,f=data.frames.find(x=>x.step===60);
 assert.equal(f.amb,0);assert.equal(f.maxDiv,0);
 function smooth(c){
  let p=c.pts.slice(0,-1).map(v=>v.map(x=>x+.5)),shift=c.winding.map(x=>x*N);
  for(let pass=0;pass<2;pass++){const old=p;p=old.map((v,i)=>{const pre=i?old[i-1]:old.at(-1).map((x,k)=>x-shift[k]),next=i<old.length-1?old[i+1]:old[0].map((x,k)=>x+shift[k]);return v.map((x,k)=>(pre[k]+2*x+next[k])/4)})}
  return [...p,p[0].map((x,k)=>x+shift[k])];
 }
 function split(a,b){
  const ts=[0,1],pos=t=>a.map((v,k)=>v+t*(b[k]-v));
  for(let k=0;k<3;k++){if(a[k]===b[k])continue;const lo=Math.min(a[k],b[k]),hi=Math.max(a[k],b[k]);for(let q=Math.floor(lo/N)+1;q*N<hi;q++){const t=(q*N-a[k])/(b[k]-a[k]);if(t>0&&t<1)ts.push(t)}}
  ts.sort((a,b)=>a-b);const unique=ts.filter((t,i)=>!i||t-ts[i-1]>1e-9);
  return unique.slice(1).map((t,i)=>{const u=unique[i],off=pos((u+t)/2).map(x=>N*Math.floor(x/N));return [pos(u).map((x,k)=>x-off[k]),pos(t).map((x,k)=>x-off[k])]});
 }
 const segments=f.chains.flatMap(c=>{const pts=smooth(c),small=c.winding.every(w=>w===0)&&c.pts.length-1<N*.6;return pts.slice(1).flatMap((b,i)=>split(pts[i],b).map(([A,B])=>({A,B,small})))});
 fs.writeFileSync(path.join(root,"science-media/global-string-view.json"),JSON.stringify({frame:60,segments:segments.map(s=>[...s.A.map(v=>(v-N/2)/N),...s.B.map(v=>(v-N/2)/N),s.small?1:0])}));
 function make(yaw,pitch,roll){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
 const project=p=>{let[x,y,z]=p.map(v=>(v-N/2)/N);let u=cy*x+sy*z,v=cy*z-sy*x,b=cp*y-sp*v,d=sp*y+cp*v;return [cr*u-sr*b,-(sr*u+cr*b),d]};
 const seg=segments.map(s=>({A:project(s.A),B:project(s.B),small:s.small}));const points=seg.flatMap(s=>[s.A,s.B]);
 const min=[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))),max=[0,1,2].map(k=>Math.max(...points.map(p=>p[k])));const W=1080,H=900,margin=40,scale=Math.min((W-2*margin)/(max[0]-min[0]),(H-2*margin)/(max[1]-min[1]));
 const xy=p=>[(W/2+(p[0]-(min[0]+max[0])/2)*scale).toFixed(2),(H/2+(p[1]-(min[1]+max[1])/2)*scale).toFixed(2)];
 const bins=Array.from({length:48},()=>['','']);
 for(const s of seg){let depth=((s.A[2]+s.B[2])/2-min[2])/(max[2]-min[2]),i=Math.min(47,Math.max(0,Math.floor(depth*48))),a=xy(s.A),b=xy(s.B);bins[i][s.small?1:0]+=`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;}
 let p='';for(let i=0;i<bins.length;i++){const d=i/47;for(let j=0;j<2;j++){if(!bins[i][j])continue;p+=`<path d="${bins[i][j]}" stroke="${j?'#e2b58c':'#b3cfdb'}" stroke-width="${(1.15+d*2.0+(j?.3:0)).toFixed(2)}" stroke-opacity="${(.28+.7*d).toFixed(3)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>\n`}}
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>Cosmic-string network — global U(1) field lattice snapshot</title><desc>Same simulated frame at t=9.6, orthographic projection of phase-winding graph in one periodic box, with boundary crossings split. Gold: contractible connected components shorter than 0.6 box lengths. Blue-grey: remaining components. Width and opacity represent visual depth, not tension. Camera yaw ${yaw}, pitch ${pitch}, roll ${roll} radians.</desc>${p}</svg>`;
 }
 const angles=[[-.63,.49,0],[.92,.31,.13],[-.28,.77,-.12],[1.43,.62,.24],[-1.23,.28,-.18],[.37,-.43,.1]];
 const folder=path.join(os.tmpdir(),'csrg-network-views');fs.mkdirSync(folder,{recursive:true});
 angles.forEach((a,i)=>fs.writeFileSync(path.join(folder,`view-${i}.svg`),make(...a)));
 fs.writeFileSync(path.join(folder,'compare.html'),`<!DOCTYPE html><html><meta charset="utf-8"><style>body{margin:0;padding:15px;background:#151c24;color:#dce5e8;font:16px Arial;display:grid;grid-template-columns:repeat(3,1fr);gap:12px}figure{margin:0;padding:4px;border:1px solid #36414a}img{width:100%;height:300px;object-fit:contain;display:block}figcaption{padding:7px;text-align:center}</style>${angles.map((a,i)=>`<figure><img src="view-${i}.svg"><figcaption>${i} / ${a.join(', ')}</figcaption></figure>`).join('')}</html>`);
 const selected=Number(process.argv[2]??'1');assert.ok(angles[selected]);fs.writeFileSync(path.join(root,'science-media/global-string-network.svg'),make(...angles[selected]));console.log(JSON.stringify({folder,selected,angles:angles[selected],segments:segments.length}));
})();
