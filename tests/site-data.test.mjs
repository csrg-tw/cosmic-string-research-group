import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { test } from "node:test";
const source=readFileSync(new URL("../functions/api/site-data.js",import.meta.url),"utf8");
const {SCHEMA,SETTING_KEYS,mapValueRanges,onRequestGet}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
function fixture() {
  const rows=[
    [["2026.10.01","News A"],["2026/11/1","News B"]],
    [["Alice","指導教授","","研究","", "", "",2,"近期研究課題"],["Bob","指導教授","","","","","",1,""]],
    [["Meeting B","Friday","","",2],["Meeting A","Tuesday","","",1]],
    [["Paper","","Author","","","準備中"]],
    Object.entries(SETTING_KEYS).map(([key,label])=>[label,({groupName:"Test group",affiliation:"Test university",imageUrl:"https://example.com/image.jpg",description:"Description",join:"Join us",email:"test@example.com"})[key]||""]),
    [["Direction B","Text B",2],["Direction A","Text A",1]],
    [["Notes A","Cosmology","2026.10.01",5,"notes/CS.pdf","Editor",2],["Notes B","GW","",8,"https://drive.google.com/file/d/test/view","",1]],
    [["notes","學習筆記",1],["tools","線上工具",2],["extra","新增分類",3]],
    [["tools","Tool B","Description B","https://example.com/b","",2],["tools","Tool A","Description A","https://example.com/a","",1],["extra","Resource","Text","https://example.com","2026",1]],
    [["指導教授",1],["博士生",2]],
  ];
  return SCHEMA.map((s,i)=>({values:[s.headers,...rows[i]]}));
}
test("All ten sheets are read and mapped; original sort controls are preserved",()=>{
  const data=mapValueRanges(fixture());
  assert.equal(data.source,"google-sheets");
  assert.equal(data.settings.groupName,"Test group");
  assert.equal(data.settings.join,"Join us");
  assert.equal(data.settings.email,"test@example.com");
  assert.equal(data.research[0].title,"Direction A");
  assert.equal(data.news[0].date,"2026.11.01");
  assert.equal(data.members[0].people[0].name,"Bob");
  assert.equal(data.members[0].people[1].topicLabel,"近期研究課題");
  assert.deepEqual(data.members[1].people,[]);
  assert.equal(data.meetings[0].title,"Meeting A");
  assert.equal(data.publications[0].status,"in preparation");
  assert.equal(data.notes[0].title,"Notes B");
  assert.equal(data.categories[1].items[0].title,"Tool A");
  assert.equal(data.categories[2].label,"新增分類");
});
test("Sheet-only additions, changes, deletion, reordering and category changes",()=>{
  const rows=fixture();
  rows[4].values.find(row=>row[0]===SETTING_KEYS.groupName)[1]="Updated group";
  rows[5].values.splice(1,1); rows[5].values.push(["New direction","Added",0]);
  rows[6].values.splice(1,1);
  rows[7].values.find(row=>row[0]==="tools")[1]="Renamed tools";
  rows[7].values=rows[7].values.filter(row=>row[0]!=="extra");
  rows[8].values.push(["tools","New tool","Description","https://example.com/new","",0]);
  rows[9].values.push(["研究人員",0]);
  rows[1].values.push(["Charlie","研究人員","","","","","",1,""]);
  const data=mapValueRanges(rows);
  assert.equal(data.settings.groupName,"Updated group");
  assert.equal(data.research[0].title,"New direction");
  assert.equal(data.research.length,2);
  assert.equal(data.notes.length,1);
  assert.equal(data.categories.length,2);
  assert.equal(data.categories[1].label,"Renamed tools");
  assert.equal(data.categories[1].items[0].title,"New tool");
  assert.equal(data.members[0].people[0].name,"Charlie");
});
test("Empty sections stay empty rather than restoring old content",()=>{
  const rows=fixture();
  for(const i of [0,1,2,3,5,6,7,8,9])rows[i].values=rows[i].values.slice(0,1);
  const data=mapValueRanges(rows);
  for(const k of ["news","members","meetings","publications","research","notes","categories"])assert.deepEqual(data[k],[]);
});
test("Untrusted URL schemes and bad schemas fail safely",()=>{
  const rows=fixture(); rows[4].values.find(row=>row[0]===SETTING_KEYS.github)[1]="javascript:alert(1)";
  assert.equal(mapValueRanges(rows).settings.github,"");
  rows[6].values[1][4]="javascript:alert(1)";
  assert.throws(()=>mapValueRanges(rows),/Invalid note link/);
  rows[0].values[0]=["wrong"];
  assert.throws(()=>mapValueRanges(rows),/header/);
});
test("Missing credentials return 503, without fabricated or stale data",async()=>{
  const response=await onRequestGet({env:{}});
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{error:"暫時無法取得網站資料。"});
});
test("Live API calls exactly the ten Sheet ranges with read-only authorization",async()=>{
  if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:webcrypto});
  const key=await webcrypto.subtle.generateKey({name:"RSASSA-PKCS1-v1_5",modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:"SHA-256"},true,["sign","verify"]);
  const bytes=await webcrypto.subtle.exportKey("pkcs8",key.privateKey);
  const before=globalThis.fetch; let calls=0;
  globalThis.fetch=async(input,options)=>{
    calls++;
    const url=new URL(input);
    if(url.hostname==="oauth2.googleapis.com"){
      const claims=JSON.parse(Buffer.from(options.body.get("assertion").split(".")[1],"base64url").toString());
      assert.equal(claims.scope,"https://www.googleapis.com/auth/spreadsheets.readonly");
      return Response.json({access_token:"mock-token",expires_in:3600});
    }
    assert.equal(url.hostname,"sheets.googleapis.com");
    assert.deepEqual(url.searchParams.getAll("ranges"),SCHEMA.map(s=>s.range));
    assert.equal(options.headers.authorization,"Bearer mock-token");
    return Response.json({valueRanges:fixture()});
  };
  try {
    const response=await onRequestGet({env:{GOOGLE_SPREADSHEET_ID:"test-sheet",GOOGLE_SERVICE_ACCOUNT_EMAIL:"test@example.invalid",GOOGLE_PRIVATE_KEY:Buffer.from(bytes).toString("base64")}});
    assert.equal(response.status,200);
    assert.equal((await response.json()).source,"google-sheets");
    assert.equal(calls,2);
  }finally{globalThis.fetch=before;}
});

test("Member profile fields are optional during migration, and only web URLs are accepted",()=>{
  const old=fixture();
  assert.equal(mapValueRanges(old).members[0].people[0].motto,"");
  const rows=fixture();
  rows[1].values[0]=[...SCHEMA[1].headers,...SCHEMA[1].optionalHeaders];
  rows[1].values[1].push("Quote <test>","https://example.com/profile");
  rows[1].values[2].push("","javascript:alert(1)");
  const [bob,alice]=mapValueRanges(rows).members[0].people;
  assert.equal(alice.motto,"Quote <test>");
  assert.equal(alice.website,"https://example.com/profile");
  assert.equal(bob.website,"");
});

test("Meeting notes and resource versions are optional sheet fields",()=>{const rows=fixture();rows[2].values[0]=[...SCHEMA[2].headers,...SCHEMA[2].optionalHeaders];rows[2].values[1].push("Attendance note");rows[8].values[0]=[...SCHEMA[8].headers,...SCHEMA[8].optionalHeaders];rows[8].values[1].push("v1.2 · 2026");const data=mapValueRanges(rows);assert.equal(data.meetings[1].note,"Attendance note");assert.equal(data.categories[1].items[1].version,"v1.2 · 2026");});
