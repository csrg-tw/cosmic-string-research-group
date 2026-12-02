import {test} from "node:test";
import assert from "node:assert/strict";
import {serveNote} from "../functions/api/note.js";
import {drivePdfLink} from "../functions/api/site-data.js";
test("Recognize Drive file links without permitting other origins",()=>{
 assert.equal(drivePdfLink("https://drive.google.com/file/d/abc/view"),"/api/note?id=abc");
 assert.equal(drivePdfLink("https://drive.google.com.evil.test/file/d/abc/view"),"");
 assert.equal(drivePdfLink("https://drive.google.com/open?id=abc"),"/api/note?id=abc");
});
test("Only notes listed in Sheets can be served, with Drive read-only token",async()=>{
 let calls=0;
 const deps={getSiteData:async()=>({categories:[{id:"notes"}],notes:[{file:"/api/note?id=abc"}]}),googleToken:async(env,scope)=>{assert.equal(scope,"https://www.googleapis.com/auth/drive.readonly");return "mock-token"},fetch:async(url,opts)=>{calls++;assert.equal(opts.headers.authorization,"Bearer mock-token");assert.match(url,/^https:\/\/www.googleapis.com\/drive\/v3\/files\/abc\?/);return url.includes("fields=")?Response.json({name:"note.pdf",mimeType:"application/pdf",size:"4"}):new Response("%PDF")}};
 let res=await serveNote({request:new Request("https://example.com/api/note?id=unlisted"),env:{}},deps);
 assert.equal(res.status,404);assert.equal(calls,0);
 res=await serveNote({request:new Request("https://example.com/api/note?id=abc"),env:{}},deps);
 assert.equal(res.status,200);assert.equal(res.headers.get("content-type"),"application/pdf");assert.equal(await res.text(),"%PDF");assert.equal(calls,2);
});
test("Non-PDF Drive files cannot be exposed",async()=>{
 const deps={getSiteData:async()=>({categories:[{id:"notes"}],notes:[{file:"/api/note?id=abc"}]}),googleToken:async()=>"mock",fetch:async()=>Response.json({mimeType:"text/html"})};
 const res=await serveNote({request:new Request("https://example.com/api/note?id=abc"),env:{}},deps);assert.equal(res.status,404);
});

test("Retry one transient Drive failure without exposing unlisted notes",async()=>{
 let calls=0;
 const deps={getSiteData:async()=>({categories:[{id:"notes"}],notes:[{file:"/api/note?id=abc"}]}),googleToken:async()=>"mock",fetch:async()=>{calls++;if(calls===1)throw new TypeError("Transient failure");return Response.json({name:"note.pdf",mimeType:"application/pdf",size:"4"})}};
 const ctx={request:new Request("https://example.com/api/note?id=abc",{method:"HEAD"}),env:{}};
 const result=await serveNote(ctx,deps);
 assert.equal(result.status,200);assert.equal(calls,2);
 const bad=await serveNote({...ctx,request:new Request("https://example.com/api/note?id=unlisted",{method:"HEAD"})},deps);
 assert.equal(bad.status,404);assert.equal(calls,2);
});
