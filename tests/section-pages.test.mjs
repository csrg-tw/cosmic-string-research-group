import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {CANONICAL,SECTIONS,getSearchMetadata,sectionForPath} from "../functions/search-metadata.js";
import {sectionPage} from "../scripts/section-pages.mjs";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const template=read("index.html");
const settings={groupName:"宇宙弦研究小組",groupNameEn:"Cosmic String Research Group",affiliation:"國立臺灣大學",intro:"小組介紹",searchTitle:"首頁標題",description:"首頁摘要",researchHeading:"研究方向",membersHeading:"成員",meetingsHeading:"例行 Meeting",publicationsHeading:"論文發表",notesHeading:"學習資源",newsHeading:"最新消息",joinHeading:"加入我們",contactHeading:"聯絡資訊",join:"招生資訊",address:"校園"};
const data={settings,research:[{title:"宇宙弦"}],members:[{group:"博士生",people:[{name:"測試成員"}]}],meetings:[{title:"研討會",schedule:"Friday"}],publications:[{title:"Test publication"}],categories:[{label:"學習筆記"}],notes:[{title:"宇宙學"}],news:[{text:"研討會消息"}]};
test("Each section has its own canonical, title, description, and WebPage node",()=>{
 const expected=["宇宙弦","測試成員","Friday","Test publication","宇宙學","研討會消息","招生資訊","校園"];
 assert.equal(getSearchMetadata(data).title,"首頁標題");
 for(const [i,section] of SECTIONS.entries()){
  const seo=getSearchMetadata(data,section),url=CANONICAL+section+"/";
  assert.equal(seo.url,url);
  assert.equal(seo.title,settings[section+"Heading"]+"｜"+settings.groupName);
  assert.ok(seo.description.includes(expected[i]),section);
  assert.equal(seo.shareTitle,seo.title);
  const page=seo.structured["@graph"].find(x=>x["@type"]==="WebPage");
  assert.equal(page.url,url);
  assert.equal(page.isPartOf["@id"],CANONICAL+"#website");
 }
});
test("Each section contains one visible main heading and its own original content container",()=>{
 for(const section of SECTIONS){
  const html=sectionPage(template,section);
  assert.match(html,new RegExp('<h1 id="'+section+'Heading"></h1>'));
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  assert.equal((html.match(/<section id="/g)||[]).length,1);
  assert.ok(html.includes('data-section="'+section+'"'));
  assert.ok(html.includes('rel="canonical" href="'+CANONICAL+section+'/"'));
  assert.ok(html.includes('src="/main.js?'));
  assert.ok(html.includes('href="/style.css?'));
  for(const other of SECTIONS)assert.ok(html.includes('href="/'+other+'/"'));
 }
 assert.equal((template.match(/<section id="/g)||[]).length,SECTIONS.length);
 assert.throws(()=>sectionPage(template,"unknown"));
});
test("Sitemap, route configuration, internal links and robots.txt agree",()=>{
 const sitemap=read("sitemap.xml");
 const routes=JSON.parse(read("_routes.json")).include;
 assert.equal((sitemap.match(/<loc>/g)||[]).length,SECTIONS.length+1);
 for(const section of SECTIONS){
  assert.ok(sitemap.includes("<loc>"+CANONICAL+section+"/</loc>"));
  for(const path of ["/"+section,"/"+section+"/","/"+section+"/index.html"]){
   assert.ok(routes.includes(path));assert.equal(sectionForPath(path),section);
  }
  assert.ok(template.includes('href="/'+section+'/"'));
 }
 assert.equal(sectionForPath("/notes/CS.pdf"),null);
 assert.equal(sectionForPath("/api/site-data"),null);
 assert.equal(sectionForPath("/unknown/"),null);
 assert.ok(read("robots.txt").includes("Sitemap: "+CANONICAL+"sitemap.xml"));
 assert.match(read("_headers"),/X-Robots-Tag: noindex/);
});
