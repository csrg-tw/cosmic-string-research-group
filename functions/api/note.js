import { getSiteData, googleToken } from "./site-data.js";

export async function serveNote(context, deps={getSiteData,googleToken,fetch:(...args)=>fetch(...args)}) {
  // Retry once on transient upstream failures. Never retry rejected or unlisted files.
  let response=await readNote(context,deps);
  if(response.status===503) {
    await new Promise(resolve=>setTimeout(resolve,150));
    response=await readNote(context,deps);
  }
  return response;
}
async function readNote({request,env}, deps) {
  const id=new URL(request.url).searchParams.get("id") || "";
  const error=status=>new Response(status===404?"找不到筆記":"暫時無法讀取筆記",{status,headers:{"cache-control":"no-store","content-type":"text/plain; charset=utf-8","x-content-type-options":"nosniff"}});
  if (!/^[A-Za-z0-9_-]{1,200}$/.test(id)) return error(404);
  try {
    const data=await deps.getSiteData(env);
    if (!data.categories.some(c=>c.id==="notes") || !data.notes.some(n=>n.file==="/api/note?id="+encodeURIComponent(id))) return error(404);
    const token=await deps.googleToken(env,"https://www.googleapis.com/auth/drive.readonly");
    const auth={authorization:"Bearer "+token};
    const base="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id);
    const meta=await deps.fetch(base+"?fields=id,name,mimeType,size,trashed",{headers:auth,signal:AbortSignal.timeout(5000)});
    if (!meta.ok) return error(meta.status===404?404:503);
    const file=await meta.json();
    if (file.trashed || file.mimeType!=="application/pdf") return error(404);
    const headers=new Headers({"content-type":"application/pdf","content-disposition":"inline; filename*=UTF-8''"+encodeURIComponent(file.name||"note.pdf"),"cache-control":"no-store","x-content-type-options":"nosniff"});
    if (request.method==="HEAD") { if (/^\d+$/.test(String(file.size))) headers.set("content-length",String(file.size)); return new Response(null,{headers}); }
    const res=await deps.fetch(base+"?alt=media",{headers:auth,signal:AbortSignal.timeout(15000)});
    if (!res.ok) return error(res.status===404?404:503);
    const length=res.headers.get("content-length");
    if(length)headers.set("content-length",length);
    return new Response(res.body,{headers});
  } catch (_) { return error(503); }
}
export function onRequestGet(context){return serveNote(context)}
export function onRequestHead(context){return serveNote(context)}
