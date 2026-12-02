// Derive search and share metadata from the same public Sheets content.
export const CANONICAL = "https://csrg-tw.pages.dev/";
export const jsonScript = value => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g,char=>"\\u"+char.charCodeAt(0).toString(16).padStart(4,"0"));
export const SECTIONS = Object.freeze(["research","members","meetings","publications","notes","news","join","contact"]);
export function sectionForPath(path) {
  const match=path.match(/^\/([^/]+)(?:\/index\.html|\/)?$/);
  return match && SECTIONS.includes(match[1]) ? match[1] : null;
}
const brief=items=>items.filter(Boolean).join("、").replace(/\s+/g," ").trim();
function sectionSummary(data,section) {
  const s=data.settings;
  switch(section) {
    case "research": return brief(data.research.map(r=>r.title));
    case "members": return brief(data.members.map(g=>g.group+"："+brief(g.people.map(p=>p.name))));
    case "meetings": return brief(data.meetings.map(m=>[m.title,m.schedule].filter(Boolean).join(" ")));
    case "publications": return brief(data.publications.map(p=>p.title));
    case "notes": return brief(data.categories.map(c=>c.label).concat(data.notes.map(n=>n.title)));
    case "news": return brief(data.news.map(n=>n.text));
    case "join": return s.join;
    case "contact": return brief([s.affiliation,s.address]);
    default: return "";
  }
}
export function getSearchMetadata(data,section=null) {
  const s=data.settings;
  const title=s.searchTitle || s.groupName+"｜"+s.affiliation;
  const name=s.searchName || s.groupName;
  const description=s.description || s.intro;
  const alternateName=[s.searchAlternateName,s.groupNameEn].filter(Boolean);
  const graph=[
    {"@type":"WebSite","@id":CANONICAL+"#website",url:CANONICAL,name,description,inLanguage:"zh-Hant",
      ...(alternateName.length?{alternateName:[...new Set(alternateName)]}:{}),publisher:{"@id":CANONICAL+"#group"}},
    {"@type":"Organization","@id":CANONICAL+"#group",name:s.groupName,
      ...(alternateName.length?{alternateName:[...new Set(alternateName)]}:{}),description:s.intro,url:CANONICAL,
      logo:{"@type":"ImageObject",url:CANONICAL+"favicon.svg",width:128,height:128},
      parentOrganization:{"@type":"Organization",name:s.affiliation},
      ...(s.address?{address:s.address}:{}),...(s.email?{email:s.email}:{}),...(s.phone?{telephone:s.phone}:{}),
      ...(s.github?{sameAs:[s.github]}:{}),
      ...(data.members?.length?{member:data.members.flatMap(g=>g.people.map(p=>({"@type":"Person",name:p.name,...(p.role?{jobTitle:p.role}:{}),...(p.topic?{knowsAbout:p.topic}:{}),...(p.website?{url:p.website}:{})})))}:{}),
      ...(data.research?.length?{knowsAbout:data.research.map(r=>r.title)}:{})}
  ];
  const home={title,name,description,url:CANONICAL,shareTitle:s.shareTitle||title,shareDescription:s.shareDescription||description,shareImage:s.shareImage,structured:{"@context":"https://schema.org","@graph":graph}};
  if (!SECTIONS.includes(section)) {
    const pageId=CANONICAL+"#webpage";
    const parts=SECTIONS.filter(id=>s[id+"Heading"]).map(id=>({"@type":"WebPageElement","@id":CANONICAL+"#"+id,url:CANONICAL+"#"+id,name:s[id+"Heading"],isPartOf:{"@id":pageId}}));
    graph.push({"@type":"WebPage","@id":pageId,url:CANONICAL,name:title,description,inLanguage:"zh-Hant",isPartOf:{"@id":CANONICAL+"#website"},mainEntity:{"@id":CANONICAL+"#group"},...(parts.length?{hasPart:parts}:{})});
    return home;
  }
  const label=s[section+"Heading"];
  const pageUrl=CANONICAL+section+"/";
  const pageTitle=label+"｜"+s.groupName;
  const summary=sectionSummary(data,section);
  const detail=summary?s.groupName+"的"+label+"："+summary:s.groupName+"的"+label+"。";
  const pageDescription=Array.from(detail.replace(/\s+/g," ").trim()).slice(0,160).join("");
  graph.push({"@type":"WebPage","@id":pageUrl+"#webpage",url:pageUrl,name:pageTitle,description:pageDescription,inLanguage:"zh-Hant",isPartOf:{"@id":CANONICAL+"#website"},about:{"@id":CANONICAL+"#group"}});
  return {...home,url:pageUrl,title:pageTitle,description:pageDescription,shareTitle:pageTitle,shareDescription:pageDescription};
}
