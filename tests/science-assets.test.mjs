
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gunzipSync} from "node:zlib";
const read=f=>readFileSync(new URL("../"+f,import.meta.url),"utf8");
const network=JSON.parse(read("science-media/global-string-network-data.json"));
const spectrum=JSON.parse(read("science-media/loop-gw-spectrum-data.json"));
test("Displayed U(1) string snapshots conserve oriented winding and have unambiguous closed connectivity",()=>{
  assert.equal(network.N,80);
  assert.ok(network.dt/network.dx<1/Math.sqrt(3));
  assert.deepEqual(network.frames.map(x=>x.step),[60,80]);
  for(const frame of network.frames){
    assert.equal(frame.maxDiv,0);assert.equal(frame.amb,0);
    assert.ok(frame.chains.every(c=>c.closed));
    assert.equal(frame.chains.reduce((sum,c)=>sum+c.pts.length-1,0),frame.edges);
    for(const c of frame.chains){
      const first=c.pts[0],last=c.pts.at(-1);
      assert.deepEqual(last.map((v,k)=>v-first[k]),c.winding.map(v=>v*network.N));
      for(let i=1;i<c.pts.length;i++)assert.equal(c.pts[i].reduce((sum,v,k)=>sum+Math.abs(v-c.pts[i-1][k]),0),1);
    }
  }
  assert.ok(network.frames.every(f=>Number.isFinite(f.energy)&&f.energy>0));
  assert.ok(Math.abs(network.frames[1].energy/network.frames[0].energy-1)<.05);
});
test("Independent illustrative loop spectrum is positive, finite and frequency ordered",()=>{
  assert.equal(spectrum.harmonics,128);
  assert.equal(spectrum.curves.length,2);
  for(const c of spectrum.curves){
    assert.equal(c.points.length,121);
    for(let i=0;i<c.points.length;i++){
      const [f,y]=c.points[i];assert.ok(f>0&&y>0&&Number.isFinite(y));
      if(i)assert.ok(f>c.points[i-1][0]);
    }
  }
  assert.ok(spectrum.comparison.every(p=>Math.abs(p.ratio-1)<.05));
});
test("Preview uses calculated media and moves the unchanged Planck image controls to Join",()=>{
  const html=read("index.html");
  const hero=html.slice(html.indexOf('<section class="hero">'),html.indexOf('</section>',html.indexOf('<section class="hero">')));
  const join=html.slice(html.indexOf('<section id="join"'),html.indexOf('</section>',html.indexOf('<section id="join"')));
  assert.ok(hero.includes("global-string-network.svg"));
  assert.ok(!hero.includes("cmb-field"));
  assert.ok(join.includes("cmb-field")&&join.includes('id="openSky"')&&join.includes('id="motionToggle"'));
  assert.ok(!html.includes('id="topologyCanvas"')&&!html.includes("string-network.js")&&!html.includes("topology-view.js"));
  assert.equal((html.match(/global-string-network\.svg/g)||[]).length,1);
  assert.ok(!html.includes("loop-gw-spectrum.svg")&&!html.includes("loop-worldsheet.svg")&&!html.includes("research-assets")&&!html.includes("network-model"));
});

test("Evolution contains consecutive solver frames with conserved winding and bounded projected coordinates",()=>{
 const metadata=JSON.parse(read("science-media/global-string-evolution-metadata.json"));
 const bytes=gunzipSync(readFileSync(new URL("../science-media/global-string-evolution.bin",import.meta.url)));
 assert.equal(bytes.toString("ascii",0,4),"CSRE");
 assert.equal(bytes.readUInt32LE(4),961);
 assert.equal(metadata.frameCount,961);
 assert.equal(metadata.dt,network.dt/6);
 assert.ok(Math.abs(metadata.stats[0].edges/network.frames[0].edges-1)<.05);
 assert.ok(metadata.stats.at(-1).edges<metadata.stats[0].edges);
 let offset=8;
 for(const [i,stat] of metadata.stats.entries()){
   assert.equal(stat.step,360+i);
   assert.equal(stat.maxDiv,0);
   assert.equal(stat.fallback,0);
   assert.equal(bytes.readUInt32LE(offset),stat.step);
   const n=bytes.readUInt32LE(offset+4);offset+=8;
   assert.equal(n,stat.segments);
   for(let j=0;j<n;j++){
     for(let k=0;k<4;k++)assert.ok(bytes.readUInt16LE(offset+2*k)<=(k%2?900:1080)*16);
     const color=bytes[offset+8];assert.ok((color&63)<48&&color<128);
     offset+=9;
   }
   if(stat.energy!==null)assert.ok(Math.abs(stat.energy/metadata.stats[0].energy-1)<.05);
 }
 assert.equal(offset,bytes.length);
 assert.ok(read("scripts/build.mjs").includes("global-string-evolution.bin"));
});
