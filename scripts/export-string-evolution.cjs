// Export a fixed-camera time series from the same U(1) field solver.
// Face positions are piecewise-linear zeros on triangulated plaquettes.
// Ambiguous cubes are displayed as neutral branches, not resolved into invented loops.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),zlib=require("node:zlib");
const W=1080,H=900,margin=35,yaw=.92,pitch=.31,roll=.13;
const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
function project(x,y,z){const u=cy*x+sy*z,v=cy*z-sy*x,b=cp*y-sp*v;return [cr*u-sr*b,-(sr*u+cr*b),sp*y+cp*v];}
const corners=[];for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])corners.push(project(x,y,z));
const bounds=[0,1,2].map(k=>Math.max(...corners.map(p=>Math.abs(p[k]))));
const scale=Math.min((W/2-margin)/bounds[0],(H/2-margin)/bounds[1]);
const parts=[],stats=[];
function capture({N,a,b,step,energy}){
 const S=N*N,M=N*S,phase=new Float32Array(M),parent=new Int32Array(M).fill(-1),degree=new Uint8Array(M),div=new Int16Array(M),faces=new Map();
 const xp=i=>(i+1)%N,xm=i=>(i+N-1)%N;
 for(let i=0;i<M;i++)phase[i]=Math.atan2(b[i],a[i]);
 const wrap=d=>d>Math.PI?d-2*Math.PI:d<-Math.PI?d+2*Math.PI:d;
 function root(i){if(parent[i]===-1)parent[i]=i;while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;}
 function merge(i,j){const u=root(i),v=root(j);if(u!==v)parent[v]=u;}
 function zero(i,j,k){
  const A=a[j]-a[i],B=a[k]-a[i],C=b[j]-b[i],D=b[k]-b[i],det=A*D-B*C;
  if(Math.abs(det)<1e-12)return null;
  const u=(-a[i]*D+B*b[i])/det,v=(-A*b[i]+a[i]*C)/det;
  return u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6?[u,v]:null;
 }
 let fallback=0,edges=0;
 function face(i,j,k,l,left,right,x,y,z,du,dv){
  const w=Math.round((wrap(phase[j]-phase[i])+wrap(phase[k]-phase[j])+wrap(phase[l]-phase[k])+wrap(phase[i]-phase[l]))/(2*Math.PI));
  if(!w)return;
  let uv=zero(i,j,k),u,v;
  if(uv){u=uv[0]+uv[1];v=uv[1];}
  else if((uv=zero(i,k,l))){u=uv[0];v=uv[0]+uv[1];}
  else{u=v=.5;fallback++;}
  const p=[x+du[0]*u+dv[0]*v,y+du[1]*u+dv[1]*v,z+du[2]*u+dv[2]*v];
  for(const id of [left,right]){if(!faces.has(id))faces.set(id,[]);faces.get(id).push(p);degree[id]++;}
  div[left]-=w;div[right]+=w;merge(left,right);edges++;
 }
 const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
 for(let z=0;z<N;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=x+y*N+z*S,j=xp(x)+y*N+z*S,k=x+xp(y)*N+z*S,l=x+y*N+xp(z)*S;
  face(i,j,xp(x)+xp(y)*N+z*S,k,x+y*N+xm(z)*S,i,x,y,z,X,Y);
  face(i,k,x+xp(y)*N+xp(z)*S,l,xm(x)+y*N+z*S,i,x,y,z,Y,Z);
  face(i,l,xp(x)+y*N+xp(z)*S,j,x+xm(y)*N+z*S,i,x,y,z,Z,X);
 }
 const comps=new Map();let ambiguous=0,maxDiv=0;
 for(const [id,points] of faces){const k=root(id),c=comps.get(k)||{edges:0,amb:false};c.edges+=points.length/2;c.amb||=points.length!==2;comps.set(k,c);if(points.length!==2)ambiguous++;maxDiv=Math.max(maxDiv,Math.abs(div[id]));}
 assert.equal(maxDiv,0,"Nonconserved winding");
 const lines=[];
 function line(p,q,small){
  const A=project(...p.map(v=>v/N-.5)),B=project(...q.map(v=>v/N-.5));
  const depth=Math.min(47,Math.max(0,Math.floor((((A[2]+B[2])/2)/bounds[2]+1)*24)));
  lines.push([A,B,depth,small]);
 }
 for(const [id,points] of faces){
  const center=[id%N+.5,Math.floor(id/N)%N+.5,Math.floor(id/S)+.5];
  const pts=points.map(p=>p.map((v,k)=>v-N*Math.round((v-center[k])/N)));
  const comp=comps.get(root(id)),small=!comp.amb&&comp.edges<N*.6;
  if(pts.length===2)line(pts[0],pts[1],small);
  else for(const p of pts)line(p,center,false);
 }
 lines.sort((a,b)=>a[2]-b[2]);
 const buf=Buffer.allocUnsafe(8+9*lines.length);buf.writeUInt32LE(step,0);buf.writeUInt32LE(lines.length,4);
 let o=8;for(const [A,B,d,small] of lines){for(const v of [W/2+A[0]*scale,H/2+A[1]*scale,W/2+B[0]*scale,H/2+B[1]*scale]){assert.ok(v>=0&&v<=W);buf.writeUInt16LE(Math.round(v*16),o);o+=2;}buf[o++]=d+(small?64:0);}
 parts.push(buf);stats.push({step,edges,segments:lines.length,ambiguous,maxDiv,fallback,smallComponents:[...comps.values()].filter(c=>!c.amb&&c.edges<N*.6).length,energy});
 if(step%180===0)console.log(JSON.stringify(stats.at(-1)));
}
function finish(params){
 assert.ok(parts.length>=100);
 const header=Buffer.alloc(8);header.write("CSRE");header.writeUInt32LE(parts.length,4);
 const output=path.join(__dirname,"../science-media");
 const raw=Buffer.concat([header,...parts]);
 const compressed=zlib.gzipSync(raw,{level:6});
 fs.writeFileSync(path.join(output,"global-string-evolution.bin"),compressed);
 fs.writeFileSync(path.join(output,"global-string-evolution-metadata.json"),JSON.stringify({...params,camera:{yaw,pitch,roll,scale,W,H},frameCount:parts.length,compression:"gzip",stats},null,2)+"\n");
 console.log(JSON.stringify({frames:parts.length,rawBytes:raw.length,compressedBytes:compressed.length,first:stats[0],last:stats.at(-1),maxAmbiguous:Math.max(...stats.map(s=>s.ambiguous)),maxFallback:Math.max(...stats.map(s=>s.fallback))}));
}
module.exports={capture,finish};
