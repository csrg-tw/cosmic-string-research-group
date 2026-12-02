import { mkdir, copyFile, rm, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { SECTIONS } from "../functions/search-metadata.js";
import { sectionPage } from "./section-pages.mjs";
const root=fileURLToPath(new URL("../",import.meta.url)),dist=path.join(root,"dist");
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
for (const file of ["index.html","favicon.svg","main.js","style.css","_headers","_routes.json","sitemap.xml","robots.txt","_redirects","google335a17aad990ab9a.html"]) await copyFile(path.join(root,file),path.join(dist,file));

const template=await readFile(path.join(root,"index.html"),"utf8");
for (const section of SECTIONS) {
  const directory=path.join(dist,section);
  await mkdir(directory,{recursive:true});
  await writeFile(path.join(directory,"index.html"),sectionPage(template,section),"utf8");
}
