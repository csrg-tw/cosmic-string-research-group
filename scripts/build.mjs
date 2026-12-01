import { mkdir, copyFile, cp, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url)),dist=path.join(root,"dist");
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
for (const file of ["index.html","favicon.svg","main.js","style.css","_headers","_routes.json","sitemap.xml","google335a17aad990ab9a.html"]) await copyFile(path.join(root,file),path.join(dist,file));
await cp(path.join(root,"notes"),path.join(dist,"notes"),{recursive:true,filter:source=>source===path.join(root,"notes")||/\.pdf$/i.test(source)});
