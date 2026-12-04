(function simulate(){
const fs=require('fs'),path=require('path');
const fine=process.argv.includes("--evolution"),substeps=fine?6:1;
const N=80,S=N*N,M=N*S,dx=.75,dt=.16/substeps,lambda=1,seed=20261204;let state=seed;
function rnd(){state^=state<<13;state^=state>>>17;state^=state<<5;return(state>>>0)/4294967296}
const a=new Float32Array(M),b=new Float32Array(M),pa=new Float32Array(M),pb=new Float32Array(M),aa=new Float32Array(M),bb=new Float32Array(M);
const xm=new Int32Array(N),xp=new Int32Array(N);for(let i=0;i<N;i++){xm[i]=(i+N-1)%N;xp[i]=(i+1)%N}
for(let i=0;i<M;i++){let t=rnd()*2*Math.PI;a[i]=Math.cos(t);b[i]=Math.sin(t)}
// Smooth the random initial field; retain its winding defects.
for(let k=0;k<5;k++){for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=x+y*N+z*S,j=[xm[x]+y*N+z*S,xp[x]+y*N+z*S,x+xm[y]*N+z*S,x+xp[y]*N+z*S,x+y*N+xm[z]*S,x+y*N+xp[z]*S];let u=2*a[i],v=2*b[i];for(let n of j){u+=a[n];v+=b[n]}aa[i]=u/8;bb[i]=v/8}a.set(aa);b.set(bb)}
for(let i=0;i<M;i++){let r=Math.hypot(a[i],b[i]);let f=Math.min(1,r*5)/Math.max(r,1e-9);a[i]*=f;b[i]*=f;}
const inv=1/(dx*dx);
function advance(step){const gamma=step<60*substeps?.30*(1-step/(60*substeps)):0;for(let z=0;z<N;z++){let zm=xm[z]*S,zp=xp[z]*S,zz=z*S;for(let y=0;y<N;y++){let ym=xm[y]*N,yp=xp[y]*N,yy=y*N,base=zz+yy;for(let x=0;x<N;x++){let i=base+x,l=base+xm[x],r=base+xp[x],u=zz+ym+x,d=zz+yp+x,p=zm+yy+x,q=zp+yy+x;let A=a[i],B=b[i],pot=lambda*(1-A*A-B*B);pa[i]=(pa[i]+dt*(inv*(a[l]+a[r]+a[u]+a[d]+a[p]+a[q]-6*A)+pot*A))/(1+dt*gamma);pb[i]=(pb[i]+dt*(inv*(b[l]+b[r]+b[u]+b[d]+b[p]+b[q]-6*B)+pot*B))/(1+dt*gamma);}}}for(let i=0;i<M;i++){a[i]+=dt*pa[i];b[i]+=dt*pb[i]}}
function extract(){
 const phase=new Float32Array(M);for(let i=0;i<M;i++)phase[i]=Math.atan2(b[i],a[i]);const wrap=d=>d>Math.PI?d-2*Math.PI:d< -Math.PI?d+2*Math.PI:d;
 function wind(i,j,k,l){return Math.round((wrap(phase[j]-phase[i])+wrap(phase[k]-phase[j])+wrap(phase[l]-phase[k])+wrap(phase[i]-phase[l]))/(2*Math.PI))}
 // Each nonzero plaquette connects the two adjacent cube centres.
 const edges=[],adj=new Map(),degree=new Int8Array(M),div=new Int8Array(M);const coord=i=>[i%N,Math.floor(i/N)%N,Math.floor(i/S)];
 function edge(i,j,w){if(!w)return;let id=edges.length;edges.push([i,j]);degree[i]++;degree[j]++;div[i]-=w;div[j]+=w;for(let v of [i,j]){if(!adj.has(v))adj.set(v,[]);adj.get(v).push(id)}}
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=x+y*N+z*S,j=xp[x]+y*N+z*S,k=x+xp[y]*N+z*S,l=x+y*N+xp[z]*S;edge(x+y*N+xm[z]*S,i,wind(i,j,xp[x]+xp[y]*N+z*S,k));edge(xm[x]+y*N+z*S,i,wind(i,k,x+xp[y]*N+xp[z]*S,l));edge(x+xm[y]*N+z*S,i,wind(i,l,xp[x]+y*N+xp[z]*S,j))}
 let maxDiv=0,amb=0;for(let v of adj.keys()){maxDiv=Math.max(maxDiv,Math.abs(div[v]));if(degree[v]!==2)amb++}
 const used=new Uint8Array(edges.length),chains=[];
 for(let e=0;e<edges.length;e++){if(used[e])continue;let [i,j]=edges[e],start=i,last=i,cur=j,pts=[coord(i)],closed=false;used[e]=1;while(true){let p=coord(cur),q=coord(last),prev=pts[pts.length-1];pts.push(p.map((v,k)=>{let d=v-q[k];if(d>N/2)d-=N;if(d<-N/2)d+=N;return prev[k]+d}));if(cur===start){closed=true;break}let next=(adj.get(cur)||[]).find(id=>!used[id]);if(next===undefined)break;used[next]=1;last=cur;cur=edges[next][0]===cur?edges[next][1]:edges[next][0]}let end=pts[pts.length-1],winding=end.map((v,k)=>Math.round((v-pts[0][k])/N));chains.push({pts,closed,winding})}
 return {edges:edges.length,chains,amb,maxDiv,loops:chains.filter(c=>c.closed&&c.winding.every(v=>!v)).length,winding:chains.filter(c=>c.closed&&c.winding.some(v=>v)).length}
}
function energy(){let sum=0;for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=x+y*N+z*S;const j=[xp[x]+y*N+z*S,x+xp[y]*N+z*S,x+y*N+xp[z]*S];let grad=0;for(const k of j)grad+=(a[k]-a[i])**2+(b[k]-b[i])**2;sum+=.5*(pa[i]**2+pb[i]**2)+.5*inv*grad+lambda/4*(a[i]**2+b[i]**2-1)**2;}return sum*dx**3;}
const evolution=process.argv.includes("--evolution")?require("./export-string-evolution.cjs"):null;
let frames=[];const lastStep=evolution?220*substeps:160;for(let step=0;step<=lastStep;step++){if(evolution&&step>=60*substeps){evolution.capture({N,a,b,step,energy:step%(20*substeps)===0?energy():null});}else if(!evolution&&[60,80,100,120,140,160].includes(step)){let f=extract();console.log(JSON.stringify({step,edges:f.edges,chains:f.chains.length,loops:f.loops,winding:f.winding,amb:f.amb,maxDiv:f.maxDiv}));frames.push({step,energy:energy(),...f})}if(step<lastStep)advance(step)}
if(evolution)evolution.finish({N,dx,dt,lambda,seed});else fs.writeFileSync(path.join(require('node:os').tmpdir(),'csrg-global-field-result.json'),JSON.stringify({N,dx,dt,lambda,seed,frames}));
})();
