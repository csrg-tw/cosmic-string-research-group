import { CANONICAL, SECTIONS } from "../functions/search-metadata.js";
export function sectionPage(template,section) {
  if (!SECTIONS.includes(section)) throw Error("Unknown section");
  const main=template.match(/<main id="top">[\s\S]*?<\/main>/);
  const content=template.match(new RegExp('<section id="'+section+'"[^>]*>[\\s\\S]*?<\\/section>'));
  if (!main || !content) throw Error("Section template missing: "+section);
  const heading='<h2 id="'+section+'Heading"></h2>';
  if (!content[0].includes(heading)) throw Error("Heading missing: "+section);
  return template
    .replace('<html lang="zh-Hant">','<html lang="zh-Hant" data-section="'+section+'">')
    .replace(main[0],'<main id="top">'+content[0].replace(heading,'<h1 id="'+section+'Heading"></h1>')+'</main>')
    .replace('href="'+CANONICAL+'"','href="'+CANONICAL+section+'/"');
}
