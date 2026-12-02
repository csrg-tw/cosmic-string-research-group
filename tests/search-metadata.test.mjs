import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {getSearchMetadata,jsonScript,CANONICAL}=await import("data:text/javascript;base64,"+Buffer.from(readFileSync(new URL("../functions/search-metadata.js",import.meta.url))).toString("base64"));
test("Search and share fields derive from editable content",()=>{const result=getSearchMetadata({settings:{groupName:"研究小組",groupNameEn:"Research Group",affiliation:"University",intro:"Research description",description:"Search description",searchTitle:"Search title",searchName:"Site name",searchAlternateName:"CSRG",shareTitle:"Share title",shareDescription:"Share description",shareImage:"https://example.com/share.png"}});assert.equal(result.title,"Search title");assert.equal(result.shareTitle,"Share title");assert.equal(result.structured["@graph"][0].url,CANONICAL);assert.deepEqual(result.structured["@graph"][0].alternateName,["CSRG","Research Group"]);assert.equal(result.structured["@graph"][1].parentOrganization.name,"University");});
test("Missing optional search fields fall back to the site content",()=>{const s=getSearchMetadata({settings:{groupName:"Group",affiliation:"University",intro:"Description"}});assert.equal(s.title,"Group｜University");assert.equal(s.description,"Description");assert.equal(s.shareTitle,s.title);});
test("Structured metadata cannot terminate script",()=>{const text=jsonScript({v:"</script><script>&"});assert.ok(!text.includes("<"));assert.deepEqual(JSON.parse(text),{v:"</script><script>&"});});

test("Public member links and topics retain their source values",()=>{
 const result=getSearchMetadata({settings:{groupName:"Group",groupNameEn:"Research Group",searchAlternateName:"CSRG",affiliation:"University",intro:"Research"},members:[{group:"Members",people:[{name:"Member",role:"Researcher",topic:"Cosmology",website:"https://example.com/member"},{name:"Another"}]}]});
 const org=result.structured["@graph"].find(n=>n["@type"]==="Organization");
 assert.deepEqual(org.alternateName,["CSRG","Research Group"]);
 assert.deepEqual(org.member,[{"@type":"Person",name:"Member",jobTitle:"Researcher",knowsAbout:"Cosmology",url:"https://example.com/member"},{"@type":"Person",name:"Another"}]);
});
