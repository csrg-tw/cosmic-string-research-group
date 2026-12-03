const fs=require('node:fs');
const pi=Math.PI,beta=1.12;
const X=(s,t)=>[(Math.cos(s-t)+Math.cos(s+t))/2,(Math.sin(s-t)+Math.cos(beta)*Math.sin(s+t))/2,t];
const P=(s,t)=>{let [x,y,z]=X(s,t),u=x*.86+y*.5,v=-x*.5+y*.86;return [440+190*u+36*z,310-90*v-145*z]};
const curve=(points)=>points.map(([x,y],i)=>(i?"L":"M")+x.toFixed(1)+" "+y.toFixed(1)).join("");
let mesh="";
for(let i=0;i<=32;i++){let t=pi*i/32;let pts=Array.from({length:129},(_,j)=>P(2*pi*j/128,t));mesh+=`<path d="${curve(pts)}" stroke="#b8bda8" stroke-width="${i%8===0?1.4:.65}" opacity="${i%8===0?.63:.26}"/>`}
for(let i=0;i<24;i++){let s=2*pi*i/24;let pts=Array.from({length:121},(_,j)=>P(s,pi*j/120));mesh+=`<path d="${curve(pts)}" stroke="#a1c5b5" stroke-width="${i%6===0?1.25:.65}" opacity="${i%6===0?.70:.28}"/>`}
fs.writeFileSync("science-media/loop-worldsheet.svg",`<svg xmlns="http://www.w3.org/2000/svg" viewBox="200 -240 590 680" role="img"><title>Analytic Nambu-Goto loop worldsheet, x-y-time projection</title><desc>Projection of X=(a(sigma-t)+b(sigma+t))/2 with a and b unit-radius circles in planes tilted by 1.12 radians; 0 to pi in dimensionless time. z is omitted.</desc><g fill="none" stroke-linejoin="round">${mesh}</g></svg>`);
