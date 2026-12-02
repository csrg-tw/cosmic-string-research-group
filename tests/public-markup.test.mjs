import {test} from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";const {publicMarkup}=await import("data:text/javascript;base64,"+Buffer.from(readFileSync(new URL("../functions/public-markup.js",import.meta.url))).toString("base64"));
test("Core scholarly content is visible in HTML without JS and untrusted text is escaped",()=>{const result=publicMarkup({settings:{address:"Campus",email:"a@example.com"},research:[{icon:"01",title:"宇宙弦",text:"CMB <script>"}],members:[{group:"博士生",people:[{name:"Member A",topic:"Cosmology",advisor:"Advisor A"}]}],meetings:[],publications:[{title:"Paper",year:2026}],news:[{date:"2026.01.01",text:"News"}],notes:[],categories:[]});assert.match(result.memberList,/Member A/);assert.match(result.memberList,/Advisor A/);assert.match(result.researchList,/宇宙弦/);assert.match(result.researchList,/&lt;script&gt;/);assert.doesNotMatch(result.researchList,/<script>/);assert.match(result.pubList,/Paper/);assert.match(result.newsList,/News/);assert.match(result.contactList,/Campus/)});

test("Optional member profiles render a quote and safe external link only when present",()=>{
 const data={settings:{},research:[],members:[{group:"Group",people:[{name:"A",motto:"A < B",website:"https://example.com/?a=1&b=2"},{name:"B"}]}],meetings:[],publications:[],news:[],notes:[],categories:[]};
 const html=publicMarkup(data).memberList;
 assert.ok(html.includes('<blockquote>A &lt; B</blockquote>'));
 assert.ok(html.includes('href="https://example.com/?a=1&amp;b=2"'));
 assert.ok(html.includes('target="_blank" rel="noopener noreferrer"'));
 assert.equal(html.split('class="member-motto"').length-1,1);
 assert.equal(html.split('class="member-website"').length-1,1);
});

test("Attendance note and compact resource metadata render in crawlable content",()=>{const data={settings:{},research:[],members:[],meetings:[{title:"Meeting",course:"Course",note:"Attendance note"}],publications:[],news:[],notes:[],categories:[{id:"software",label:"Software",items:[{title:"Tool",url:"https://example.com",description:"Test",version:"v1.2 · 2026"}]}]};const html=publicMarkup(data);assert.match(html.meetingList,/meeting-note.*Attendance note/);assert.match(html.resourcePanels,/v1\.2 · 2026/);});

test("Note title precedes secondary category and credit; optional date and page count are not rendered",()=>{const data={settings:{},research:[],members:[],meetings:[],publications:[],news:[],notes:[{title:"Primary title",category:"Secondary category",date:"2026.09.04",pages:"22",file:"/api/note?id=test",credit:"Editor"}],categories:[{id:"notes",label:"Notes",items:[]}]};const html=publicMarkup(data).resourcePanels;assert.ok(html.indexOf("Primary title")<html.indexOf("Secondary category"));assert.match(html,/<span class="note-topic">Secondary category<\/span>/);assert.match(html,/<span class="note-credit">Editor<\/span>/);assert.ok(!html.includes(" ? "));assert.equal((html.match(/<a /g)||[]).length,1);assert.doesNotMatch(html,/note-open|note-details|note-category/);assert.doesNotMatch(html,/2026\.09\.04|22 \u9801/);});
