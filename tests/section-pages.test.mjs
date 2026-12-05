import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {CANONICAL,SECTIONS,getSearchMetadata,sectionForPath} from "../functions/search-metadata.js";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8").replace(/\r\n/g,"\n");
const template=read("index.html");
const settings={groupName:"宇宙弦研究小組",groupNameEn:"Cosmic String Research Group",affiliation:"國立臺灣大學",intro:"小組介紹",searchTitle:"首頁標題",description:"首頁摘要",researchHeading:"研究方向",membersHeading:"成員",meetingsHeading:"例行 Meeting",publicationsHeading:"論文發表",notesHeading:"學習資源",newsHeading:"最新消息",joinHeading:"加入我們",contactHeading:"聯絡資訊",join:"招生資訊",address:"校園"};
const data={settings,research:[{title:"宇宙弦"}],members:[{group:"博士生",people:[{name:"測試成員"}]}],meetings:[{title:"研討會",schedule:"Friday"}],publications:[{title:"Test publication"}],categories:[{label:"學習筆記"}],notes:[{title:"宇宙學"}],news:[{text:"研討會消息"}]};
test("Single page retains every section and its navigation anchor",()=>{
 assert.equal((template.match(/<h1[ >]/g)||[]).length,1);
 assert.equal(getSearchMetadata(data).url,CANONICAL);
 assert.equal((template.match(/<section id="/g)||[]).length,SECTIONS.length);
 for(const section of SECTIONS){
   assert.ok(template.includes('href="#'+section+'"'));
   assert.ok(template.includes('id="'+section+'"'));
   assert.ok(template.includes('aria-labelledby="'+section+'Heading"'));
   assert.ok(template.includes('id="'+section+'Heading"'));
 }
});
test("Former section routes redirect to the same page anchors",async()=>{
 const {onRequest}=await import("../functions/_middleware.js");
 const routes=JSON.parse(read("_routes.json")).include;
 for(const section of SECTIONS){
   for(const path of ["/"+section,"/"+section+"/","/"+section+"/index.html"]){
     assert.ok(routes.includes(path));
     assert.equal(sectionForPath(path),section);
     const r=await onRequest({request:new Request(CANONICAL.slice(0,-1)+path),next(){throw Error("Must redirect before serving content")}});
     assert.equal(r.status,301);
     assert.equal(r.headers.get("location"),CANONICAL+"#"+section);
   }
 }
 assert.equal(sectionForPath("/notes/CS.pdf"),null);
});
test("Sitemap lists the canonical homepage only; HTML is indexable",()=>{
 const sitemap=read("sitemap.xml");
 assert.equal((sitemap.match(/<loc>/g)||[]).length,1);
 assert.ok(sitemap.includes("<loc>"+CANONICAL+"</loc>"));
 assert.ok(read("robots.txt").includes("Sitemap: "+CANONICAL+"sitemap.xml"));
 assert.ok(read("_headers").includes("X-Frame-Options: DENY"));
 assert.ok(read("_headers").includes("Content-Security-Policy:"));
 assert.ok(read("_headers").includes("/api/*\n  X-Robots-Tag: noindex"));
});

test("Homepage metadata describes existing sections without creating indexable duplicate pages",()=>{
 const graph=getSearchMetadata(data).structured["@graph"];
 const home=graph.find(n=>n["@type"]==="WebPage");
 const org=graph.find(n=>n["@type"]==="Organization");
 assert.equal(home.url,CANONICAL);
 assert.equal(home.mainEntity["@id"],org["@id"]);
 assert.deepEqual(home.hasPart.map(n=>n.url),SECTIONS.map(id=>CANONICAL+"#"+id));
 for (const part of home.hasPart) {
  const id=part.url.split("#")[1];
  assert.equal(part["@type"],"WebPageElement");
  assert.equal(part.name,settings[id+"Heading"]);
  assert.equal(part.isPartOf["@id"],home["@id"]);
 }
 assert.deepEqual(org.logo,{ "@type":"ImageObject",url:CANONICAL+"favicon.svg",width:128,height:128});
 assert.ok(read("favicon.svg").includes('width="128" height="128"'));
});
