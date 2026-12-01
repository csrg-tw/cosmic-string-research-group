import { getSiteData } from "./api/site-data.js";

// Deliver crawlable title and introduction, and embed the same data for client rendering.
export async function onRequest(context) {
  const path=new URL(context.request.url).pathname;
  if (path!=="/" && path!=="/index.html") return context.next();
  const original=await context.next();
  if (!original.ok || !original.headers.get("content-type")?.includes("text/html")) return original;
  const headers=new Headers(original.headers);
  headers.set("cache-control","no-store");
  try {
    const data=await getSiteData(context.env);
    const s=data.settings;
    const serialized=JSON.stringify(data).replace(/[<>&\u2028\u2029]/g,char=>"\\u"+char.charCodeAt(0).toString(16).padStart(4,"0"));
    const rewriter=new HTMLRewriter()
      .on("title",{element(el){el.setInnerContent(s.groupName+"｜"+s.affiliation);}})
      .on('meta[name="description"]',{element(el){el.setAttribute("content",s.description);}})
      .on("#site-data",{element(el){el.setInnerContent(serialized,{html:true});}});
    for (const id of ["groupName","groupNameEn","affiliation","tagline","intro"]) {
      rewriter.on("#"+id,{element(el){el.setInnerContent(s[id]);}});
    }
    return rewriter.transform(new Response(original.body,{status:original.status,headers}));
  } catch (_) {
    headers.set("retry-after","60");
    return new HTMLRewriter().on("#siteStatus",{element(el){el.setInnerContent("目前無法取得網站資料，請稍後重新整理。");}})
      .transform(new Response(original.body,{status:503,headers}));
  }
}
