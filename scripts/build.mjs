import { mkdir, copyFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url)),dist=path.join(root,"dist");
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
for (const file of ["index.html","favicon.svg","main.js","sky-view.js","wordmark.svg","style.css","_headers","_routes.json","sitemap.xml","robots.txt","_redirects","google335a17aad990ab9a.html"]) await copyFile(path.join(root,file),path.join(dist,file));

await mkdir(path.join(dist,"science-media"),{recursive:true});
for(const f of ["planck-all-sky.jpg","planck-sky-equirectangular.jpg","global-string-network.svg","global-string-network-later.svg","global-string-network-data.json","loop-gw-spectrum.svg","loop-gw-spectrum-data.json","loop-worldsheet.svg","SOURCES.txt"]) await copyFile(path.join(root,"science-media",f),path.join(dist,"science-media",f));
