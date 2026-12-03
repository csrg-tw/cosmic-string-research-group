import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const {SECURITY_HEADERS,rateLimited,secureResponse,protect}=await import("data:text/javascript;base64,"+Buffer.from(readFileSync(new URL("../functions/security.js",import.meta.url))).toString("base64"));
test("Security response baseline",()=>{
 const req=new Request("https://example.pages.dev/api/data");
 const res=secureResponse(new Response("ok",{headers:{"Cache-Control":"no-store"}}),req);
 for(const [k,v] of Object.entries(SECURITY_HEADERS))assert.equal(res.headers.get(k),v);
 assert.equal(res.headers.get("cache-control"),"no-store");
 assert.ok(res.headers.get("x-robots-tag").includes("noindex"));
 assert.ok(SECURITY_HEADERS["Content-Security-Policy"].includes("frame-ancestors 'none'"));
 assert.ok(!SECURITY_HEADERS["Content-Security-Policy"].match(/script-src[^;]*'unsafe-inline'/));
});
test("Bounded limiter rejects the 121st request, resets, and excludes assets",()=>{
 const req=new Request("https://example.pages.dev/api/data",{headers:{"CF-Connecting-IP":"192.0.2.1"}});
 for(let i=0;i<120;i++)assert.equal(rateLimited(req,1000),false);
 assert.equal(rateLimited(req,1000),true);
 assert.equal(rateLimited(req,61001),false);
 const asset=new Request("https://example.pages.dev/style.css",{headers:{"CF-Connecting-IP":"192.0.2.2"}});
 for(let i=0;i<130;i++)assert.equal(rateLimited(asset,1000),false);
});
test("Blocked requests never invoke upstream handler",async()=>{
 const req=new Request("https://example.pages.dev/api/data",{headers:{"CF-Connecting-IP":"192.0.2.3"}});
 for(let i=0;i<120;i++)rateLimited(req);
 const res=await protect({request:req},()=>{throw Error("unexpected upstream request")});
 assert.equal(res.status,429);assert.equal(res.headers.get("retry-after"),"60");
});
