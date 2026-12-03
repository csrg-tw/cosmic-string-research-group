(function generate(){
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const data=JSON.parse(fs.readFileSync(path.join(require('node:os').tmpdir(),'csrg-global-field-result.json'),'utf8')),N=data.N;
const out='science-media';
const frame=data.frames.find(f=>f.step===60);
assert.equal(frame.amb,0);assert.equal(frame.maxDiv,0);
assert.ok(frame.chains.every(c=>c.closed));
const energyLength=frame.chains.reduce((s,c)=>s+c.pts.length-1,0);assert.equal(energyLength,frame.edges);
// Smooth only the drawn dual-lattice polyline; no change to extracted graph.
function smooth(c){
 let p=c.pts.slice(0,-1).map(v=>v.map(x=>x+.5)),shift=c.winding.map(x=>x*N);
 for(let pass=0;pass<2;pass++){const old=p;p=old.map((v,i)=>{const pre=i?old[i-1]:old.at(-1).map((x,k)=>x-shift[k]),next=i<old.length-1?old[i+1]:old[0].map((x,k)=>x+shift[k]);return v.map((x,k)=>(pre[k]+2*x+next[k])/4)})}
 return [...p,p[0].map((x,k)=>x+shift[k])];
}
// Split every crossing at the physical periodic boundary; never connect across the display.
function split(a,b){let ts=[0,1];for(let k=0;k<3;k++){if(a[k]===b[k])continue;const lo=Math.min(a[k],b[k]),hi=Math.max(a[k],b[k]);for(let q=Math.floor(lo/N)+1;q*N<hi;q++){let t=(q*N-a[k])/(b[k]-a[k]);if(t>0&&t<1)ts.push(t)}}ts.sort((a,b)=>a-b);const pos=t=>a.map((v,k)=>v+t*(b[k]-v));return ts.slice(1).filter((t,i)=>t-ts[i]>1e-9).map((t,i)=>{let u=ts[i],mid=pos((u+t)/2),off=mid.map(x=>N*Math.floor(x/N));return [pos(u).map((x,k)=>x-off[k]),pos(t).map((x,k)=>x-off[k])]})}
function render(f,angle){
 const w=1200,h=1050,cy=Math.cos(angle),sy=Math.sin(angle),cp=Math.cos(.49),sp=Math.sin(.49);
 const proj=p=>{let [x,y,z]=p.map(v=>(v-N/2)/N),u=cy*x+sy*z,v=cy*z-sy*x,yy=cp*y-sp*v,depth=sp*y+cp*v;let scale=735/(1-.17*depth);return [w/2+u*scale,h/2-yy*scale,depth]};
 const segments=[];
 for(const c of f.chains){const p=smooth(c),loop=c.winding.every(x=>x===0),length=c.pts.length-1;
 for(let i=1;i<p.length;i++)for(let [a,b] of split(p[i-1],p[i])){const A=proj(a),B=proj(b);segments.push({A,B,z:(A[2]+B[2])/2,loop,length});}}
 segments.sort((a,b)=>a.z-b.z);
 const bins=Array.from({length:32},()=>["",""]);
 for(let s of segments){let k=Math.max(0,Math.min(31,Math.floor((s.z+.92)/1.84*32)));let group=s.length<N*.6?1:0;bins[k][group]+=`M${s.A[0].toFixed(2)} ${s.A[1].toFixed(2)}L${s.B[0].toFixed(2)} ${s.B[1].toFixed(2)}`;}
 let paths="";
 for(let i=0;i<bins.length;i++){const u=i/(bins.length-1),op=(.22+.72*u).toFixed(3),wd=(.95+1.95*u).toFixed(2);for(let j=0;j<2;j++)if(bins[i][j])paths+=`<path d="${bins[i][j]}" stroke="${j?'#dfac76':'#b5d7ce'}" stroke-width="${wd}" stroke-opacity="${op}" stroke-linecap="round" fill="none"/>\n`;}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img"><title>Global U(1) string network, numerical lattice snapshot</title><desc>Periodic field simulation, step ${f.step}; projected phase-winding graph. Gold: components with dual-lattice length below 0.6 box lengths. Teal: all other components. Apparent opacity and width encode viewing depth only.</desc>${paths}</svg>`;
}
fs.writeFileSync(path.join(out,'global-string-network.svg'),render(frame,-.63));
fs.writeFileSync(path.join(out,'global-string-network-later.svg'),render(data.frames.find(f=>f.step===80),-.63));
fs.writeFileSync(path.join(out,'global-string-network-data.json'),JSON.stringify({N,dx:data.dx,dt:data.dt,lambda:data.lambda,seed:data.seed,frames:data.frames.filter(f=>f.step===60||f.step===80)}));
// Single-size loop production in a flat radiation/matter/Lambda cosmology.
// R(t_i)=C/(alpha*t_i^4), shrink dL/dt=-Gamma Gmu.
// All lengths in light-seconds, c=1, so n has units s^-4.
const H0=67.4*1000/3.0856775814913673e22,Or=9.2e-5,Om=.315,Ol=1-Om-Or,alpha=.1,Gamma=50,C=1;
const samples=3000,amin=1e-22,lnmin=Math.log(amin),dl=-lnmin/samples,grid=[];
const H=a=>H0*Math.sqrt(Or/a**4+Om/a**3+Ol);
let t=amin**2/(2*H0*Math.sqrt(Or)),last=amin;
for(let i=0;i<=samples;i++){const a=Math.exp(lnmin+i*dl);if(i)t+=dl/H(Math.sqrt(last*a));grid.push({a,t});last=a;}
const logt=grid.map(q=>Math.log(q.t));
function ai(t){const x=Math.log(t);if(x<=logt[0])return 0;if(x>=logt.at(-1))return 1;let l=0,r=logt.length-1;while(r-l>1){let m=(l+r)>>1;if(logt[m]<x)l=m;else r=m;}return grid[l].a*Math.exp(dl*(x-logt[l])/(logt[r]-logt[l]));}
function spectrum(f,g,kmax=128){
 const decay=Gamma*g;let norm=0,tot=0;for(let k=1;k<=kmax;k++)norm+=k**(-4/3);
 const weights=Array.from({length:kmax},(_,i)=>Gamma*(i+1)**(-4/3)/norm);
 for(let i=1;i<grid.length;i++){let {a,t}=grid[i];let timeStep=t-grid[i-1].t;
 for(let k=1;k<=kmax;k++){const ell=2*k*a/f,ti=(ell+decay*t)/(alpha+decay);if(ti>t||ti<=grid[0].t)continue;const birthA=ai(ti);const density=C/(alpha*(alpha+decay)*ti**4)*(birthA/a)**3;tot+=timeStep*k*weights[k-1]*density*a**5;}}
 return 16*Math.PI/3*(g/H0)**2/f*tot;
}
const frequencies=Array.from({length:121},(_,i)=>10**(-9+i*8/120));
const tensions=[1e-11,1e-10],curves=tensions.map(g=>({g,points:frequencies.map(f=>[f,spectrum(f,g)])}));
assert.ok(curves.every(c=>c.points.every(([f,y])=>Number.isFinite(y)&&y>0)));
const comparison=[1e-8,1e-5,1e-2].map(f=>({f,ratio:spectrum(f,tensions[1],256)/spectrum(f,tensions[1],128)}));
console.log('harmonic sensitivity',comparison);
const all=curves.flatMap(c=>c.points.map(p=>Math.log10(p[1]))),lo=Math.floor(Math.min(...all)),hi=Math.ceil(Math.max(...all));
const W=900,HH=370,left=79,right=865,top=38,bottom=302;
const X=f=>left+(Math.log10(f)+9)/8*(right-left),Y=o=>bottom-(Math.log10(o)-lo)/(hi-lo)*(bottom-top);
const color=['#82c1b3','#d7ad78'];
let graph=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${HH}" role="img"><title>Stochastic gravitational-wave background from a single-size cosmic-string loop model</title><desc>Computed example curves in flat Lambda CDM, alpha 0.1, Gamma 50, 128 cusp harmonics. Independent of the global scalar-field network.</desc><g font-family="Arial,sans-serif" font-size="13" fill="#b3bbb7">`;
for(let e=-9;e<=-1;e++){let x=X(10**e);graph+=`<path d="M${x} ${top}V${bottom}" stroke="#a9b8ae" stroke-opacity=".13"/><text x="${x}" y="${bottom+23}" text-anchor="middle">10<tspan baseline-shift="super" font-size="9">${e}</tspan></text>`}
for(let e=lo;e<=hi;e++){let y=Y(10**e);graph+=`<path d="M${left} ${y}H${right}" stroke="#a9b8ae" stroke-opacity=".18"/><text x="${left-13}" y="${y+4}" text-anchor="end">10<tspan baseline-shift="super" font-size="9">${e}</tspan></text>`}
graph+=`<path d="M${left} ${top}V${bottom}H${right}" stroke="#98a7a1" stroke-width="1" fill="none"/><text x="${(left+right)/2}" y="357" text-anchor="middle" font-size="14">f (Hz)</text><text transform="translate(22 ${(top+bottom)/2}) rotate(-90)" text-anchor="middle" font-size="15">Ω<tspan baseline-shift="sub" font-size="10">GW</tspan>(f)</text>`;
curves.forEach((c,i)=>{graph+=`<path d="${c.points.map(([f,o],j)=>(j?'L':'M')+X(f).toFixed(2)+' '+Y(o).toFixed(2)).join(' ')}" stroke="${color[i]}" stroke-width="2.6" stroke-linejoin="round" fill="none"/><path d="M${left+i*170} 17h24" stroke="${color[i]}" stroke-width="3"/><text x="${left+32+i*170}" y="22" fill="${color[i]}">Gμ = 10<tspan baseline-shift="super" font-size="10">${Math.round(Math.log10(c.g))}</tspan></text>`;});
graph+='</g></svg>';
fs.writeFileSync(path.join(out,'loop-gw-spectrum.svg'),graph);
fs.writeFileSync(path.join(out,'loop-gw-spectrum-data.json'),JSON.stringify({model:"single-size birth R(t)=C/(alpha*t^4), constant C",H0,Or,Om,Ol,alpha,Gamma,C,harmonics:128,amin,samples,comparison,curves}));
console.log({network:{edges:frame.edges,loops:frame.loops,winding:frame.winding,longest:frame.chains.map(c=>c.pts.length-1).sort((a,b)=>b-a).slice(0,6)},spectrum:{lo,hi,comparison}});
})();
