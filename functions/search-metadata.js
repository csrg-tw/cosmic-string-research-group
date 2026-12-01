// Derive search and share metadata from the same public Sheets content.
export const CANONICAL = "https://csrg-tw.pages.dev/";
export const jsonScript = value => JSON.stringify(value).replace(/[<>&\u2028\u2029]/g,char=>"\\u"+char.charCodeAt(0).toString(16).padStart(4,"0"));
export function getSearchMetadata(data) {
  const s=data.settings;
  const title=s.searchTitle || s.groupName+"｜"+s.affiliation;
  const name=s.searchName || s.groupName;
  const description=s.description || s.intro;
  const alternateName=[s.searchAlternateName,s.groupNameEn].filter(Boolean);
  const graph=[
    {"@type":"WebSite","@id":CANONICAL+"#website",url:CANONICAL,name,description,inLanguage:"zh-Hant",
      ...(alternateName.length?{alternateName:[...new Set(alternateName)]}:{}),publisher:{"@id":CANONICAL+"#group"}},
    {"@type":"Organization","@id":CANONICAL+"#group",name:s.groupName,
      ...(s.groupNameEn?{alternateName:s.groupNameEn}:{}),description:s.intro,url:CANONICAL,
      parentOrganization:{"@type":"Organization",name:s.affiliation},
      ...(s.address?{address:s.address}:{}),...(s.email?{email:s.email}:{}),
      ...(s.github?{sameAs:[s.github]}:{}),
      ...(data.members?.length?{member:data.members.flatMap(g=>g.people.map(p=>({"@type":"Person",name:p.name,...(p.role?{jobTitle:p.role}:{})})))}:{}),
      ...(data.research?.length?{knowsAbout:data.research.map(r=>r.title)}:{})}
  ];
  return {title,name,description,shareTitle:s.shareTitle||title,shareDescription:s.shareDescription||description,shareImage:s.shareImage,structured:{"@context":"https://schema.org","@graph":graph}};
}
