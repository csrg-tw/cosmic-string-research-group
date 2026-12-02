import { getSiteData } from "./api/site-data.js";
import { sectionForPath, getSearchMetadata, jsonScript } from "./search-metadata.js";
import { publicMarkup } from "./public-markup.js";

// Deliver crawlable title and introduction, and embed the same data for client rendering.
export async function onRequest(context) {
  const path=new URL(context.request.url).pathname;
  const section=sectionForPath(path);
  if (path!=="/" && path!=="/index.html" && !section) return context.next();
  if (section && path!=="/"+section+"/") return Response.redirect(new URL("/"+section+"/",context.request.url),301);
  const original=await context.next();
  if (!original.ok || !original.headers.get("content-type")?.includes("text/html")) return original;
  const headers=new Headers(original.headers);
  headers.set("cache-control","no-store");
  try {
    const data=await getSiteData(context.env);
    const s=data.settings;
    const seo=getSearchMetadata(data,section);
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
      rewriter.on('#nav a[href="/'+id+'/"]',{element(el){el.setInnerContent(s[id+"Heading"]);}});
    }
    for (const [id,html] of Object.entries(publicMarkup(data))) rewriter.on("#"+id,{element(el){el.setInnerContent(html,{html:true});}});
    for (const [id,value] of Object.entries({joinText:s.join,researchButton:s.researchButton,joinButton:s.joinButton,footer:s.groupName+"・"+s.affiliation})) rewriter.on("#"+id,{element(el){el.setInnerContent(value);}});
    if (s.email) rewriter.on("#joinMail",{element(el){el.removeAttribute("hidden");el.setAttribute("href","mailto:"+s.email);el.setInnerContent(s.mailButton);}});
    if (section) rewriter.on('#nav a[href="/'+section+'/"]',{element(el){el.setAttribute("aria-current","page");}});
    rewriter.on("#siteContent",{element(el){el.removeAttribute("hidden");}});
    rewriter.on("#siteStatus",{element(el){el.setAttribute("hidden","");}});
    rewriter.on("#nav",{element(el){el.removeAttribute("hidden");}});
    // Keep noindex during the migration verification; remove it only after a successful live cutover.
    return rewriter.transform(new Response(original.body,{status:original.status,headers}));
  } catch (_) {
    headers.set("retry-after","60");
    return new HTMLRewriter().on("#siteStatus",{element(el){el.setInnerContent("目前無法取得網站資料，請稍後重新整理。");}})
      .transform(new Response(original.body,{status:503,headers}));
  }
}
