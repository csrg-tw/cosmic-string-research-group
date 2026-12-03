import { protect } from "./security.js";
const PREVIEW_DATA_ORIGIN = "https://csrg-tw.pages.dev";
async function getPreviewData() {
  const response=await fetch(PREVIEW_DATA_ORIGIN+"/api/site-data",{cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error("Public site data unavailable");
  const data=await response.json();
  if(data.source!=="google-sheets")throw Error("Invalid public site data");
  return data;
}
import { sectionForPath, getSearchMetadata, jsonScript } from "./search-metadata.js";
import { publicMarkup } from "./public-markup.js";

// Deliver crawlable title and introduction, and embed the same data for client rendering.
async function handleRequest(context) {
  const path=new URL(context.request.url).pathname;
  if(path==="/api/site-data" && context.request.method==="GET") {
    try { return Response.json(await getPreviewData(),{headers:{"cache-control":"no-store","x-robots-tag":"noindex"}}); } catch (_) { return Response.json({error:"Public data unavailable"},{status:503}); }
  }
  if(path==="/api/note" && ["GET","HEAD"].includes(context.request.method)) {
    const id=new URL(context.request.url).searchParams.get("id")||"";
    if(!/^[A-Za-z0-9_-]{1,200}$/.test(id))return new Response(null,{status:404});
    return Response.redirect(PREVIEW_DATA_ORIGIN+"/api/note?id="+encodeURIComponent(id),302);
  }
  const section=sectionForPath(path);
  if (path!=="/" && path!=="/index.html" && !section) return context.next();
  if (section) return Response.redirect(new URL("/#"+section,context.request.url),301);
  const original=await context.next();
  if (!original.ok || !original.headers.get("content-type")?.includes("text/html")) return original;
  const headers=new Headers(original.headers);
  headers.set("cache-control","no-store");
  headers.set("x-robots-tag","noindex, nofollow");
  try {
    const data=await getPreviewData();
    const s=data.settings;
    const seo=getSearchMetadata(data);
    const rewriter=new HTMLRewriter()
      .on("title",{element(el){el.setInnerContent(seo.title);}})
      .on('meta[name="description"]',{element(el){el.setAttribute("content",seo.description);}})
      .on('link[rel="canonical"]',{element(el){el.setAttribute("href",seo.url);}})
      .on("#search-structured-data",{element(el){el.setInnerContent(jsonScript(seo.structured),{html:true});}})
      .on("#site-data",{element(el){el.setInnerContent(jsonScript(data),{html:true});}});
    const tags={"og:site_name":seo.name,"og:title":seo.shareTitle,"og:description":seo.shareDescription,"og:url":seo.url};
    for (const [name,content] of Object.entries(tags)) rewriter.on('meta[property="'+name+'"]',{element(el){el.setAttribute("content",content);}});
    for (const [name,content] of Object.entries({"twitter:title":seo.shareTitle,"twitter:description":seo.shareDescription,"twitter:card":seo.shareImage?"summary_large_image":"summary"})) rewriter.on('meta[name="'+name+'"]',{element(el){el.setAttribute("content",content);}});
    if (seo.shareImage) rewriter.on("head",{element(el){el.append('<meta property="og:image" content="'+seo.shareImage.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c])+'" />',{html:true});}});
    for (const id of ["groupName","groupNameEn","affiliation","tagline","intro"]) rewriter.on("#"+id,{element(el){el.setInnerContent(s[id]);}});
    rewriter.on("#brand",{element(el){el.setInnerContent(s.groupName);}});
    for (const id of ["research","members","meetings","publications","notes","news","join","contact"]) {
      rewriter.on("#"+id+"Heading",{element(el){el.setInnerContent(s[id+"Heading"]);}});
      rewriter.on('#nav a[href="#'+id+'"]',{element(el){el.setInnerContent(s[id+"Heading"]);}});
    }
    for (const [id,html] of Object.entries(publicMarkup(data))) rewriter.on("#"+id,{element(el){el.setInnerContent(html,{html:true});}});
    for (const [id,value] of Object.entries({joinText:s.join,researchButton:s.researchButton,joinButton:s.joinButton,footer:s.groupName+"・"+s.affiliation})) rewriter.on("#"+id,{element(el){el.setInnerContent(value);}});
    if (s.email) rewriter.on("#joinMail",{element(el){el.removeAttribute("hidden");el.setAttribute("href","mailto:"+s.email);el.setInnerContent(s.mailButton);}});

    rewriter.on("#siteContent",{element(el){el.removeAttribute("hidden");}});
    rewriter.on("#siteStatus",{element(el){el.setAttribute("hidden","");}});
    rewriter.on("#nav",{element(el){el.removeAttribute("hidden");}});
    // Canonical homepage is indexable after the verified legacy URL cutover.
    return rewriter.transform(new Response(original.body,{status:original.status,headers}));
  } catch (_) {
    headers.set("retry-after","60");
    return new HTMLRewriter().on("#siteStatus",{element(el){el.setInnerContent("目前無法取得網站資料，請稍後重新整理。");}})
      .transform(new Response(original.body,{status:503,headers}));
  }
}

export function onRequest(context) { return protect(context, handleRequest); }
