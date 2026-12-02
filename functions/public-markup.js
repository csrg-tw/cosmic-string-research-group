// Public, crawlable content using the same validated data as the client.
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const empty='<p class="empty">尚待更新</p>';
const link=(href,label)=>href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':esc(label);
const p=(cls,v)=>v?'<p class="'+cls+'">'+esc(v)+'</p>':"";
function publicationsMarkup(publications){
 const published=publications.filter(p=>p.status!=="in preparation"&&Number.isInteger(p.year));
 const preparing=publications.filter(p=>p.status==="in preparation"||!Number.isInteger(p.year));
 const item=p=>{const status=p.status==="in preparation"?'<span class="pub-status">In preparation</span>':"";const meta=[p.authors?esc(p.authors):"",p.venue?'<em>'+esc(p.venue)+'</em>':""].filter(Boolean).join("．");return '<li>'+status+'<span class="pub-title">'+link(p.link,p.title)+'</span>'+(meta?'<span class="pub-meta">'+meta+'</span>':"")+'</li>';};
 const groups=[...new Set(published.map(p=>p.year))].sort((a,b)=>b-a).map(y=>'<div class="pub-year"><h3>'+esc(y)+'</h3><ol>'+published.filter(p=>p.year===y).map(item).join("")+'</ol></div>');
 if(preparing.length)groups.push('<div class="pub-year pub-pending"><ol>'+preparing.map(item).join("")+'</ol></div>');
 return groups.join("")||empty;
}
function newsMarkup(news){const groups=new Map();for(const n of news){if(!groups.has(n.date))groups.set(n.date,[]);groups.get(n.date).push(n.text);}return [...groups].map(([date,entries])=>'<li><time>'+esc(date)+'</time><div class="news-content">'+entries.map(t=>'<p>'+esc(t)+'</p>').join("")+'</div></li>').join("")||'<li class="empty">尚待更新</li>';}
export function publicMarkup(data){
 const s=data.settings;
 return {
 researchList:data.research.map(r=>'<article class="card"><span class="icon">'+esc(r.icon)+'</span><h3>'+esc(r.title)+'</h3>'+p("",r.text)+'</article>').join("")||empty,
 memberList:data.members.map(g=>'<h3 class="group-title">'+esc(g.group)+'</h3>'+(g.people.length?'<div class="grid members">'+g.people.map(m=>'<article class="member"><div class="avatar" aria-hidden="true">'+esc(m.name.slice(-2))+'</div><div><div class="member-name-row"><h4>'+esc(m.name)+'</h4>'+(m.website?'<a class="member-website" href="'+esc(m.website)+'" target="_blank" rel="noopener noreferrer">個人網頁 <span aria-hidden="true">↗</span></a>':"")+'</div>'+p("role",m.role)+(m.topic?p("topic",(m.topicLabel||"研究興趣")+"："+m.topic):"")+(m.advisor?p("advisor","指導教授："+m.advisor):"")+(m.office?p("office","研究室："+m.office):"")+(m.email?'<p class="member-email">聯絡方式：<a href="mailto:'+esc(m.email)+'">'+esc(m.email)+'</a></p>':"")+'</div>'+(m.motto?'<div class="member-motto" aria-label="座右銘"><span class="motto-mark" aria-hidden="true">“</span><blockquote>'+esc(m.motto)+'</blockquote></div>':"")+'</article>').join("")+'</div>':empty)).join("")||empty,
 meetingList:data.meetings.map(m=>'<article class="card meeting"><h3>'+esc(m.title)+'</h3>'+p("meeting-time",m.schedule)+p("meeting-course",m.course)+p("meeting-note",m.note)+p("meeting-location",m.location)+'</article>').join("")||empty,
 pubList:publicationsMarkup(data.publications),
 newsList:newsMarkup(data.news),
 resourcePanels:data.categories.map(c=>'<section class="resource-panel"><h3>'+esc(c.label)+'</h3>'+(c.id==="notes"?'<div class="grid notes">'+data.notes.map(n=>'<article class="card note-card"><h3><svg class="note-pdf-icon" aria-hidden="true" focusable="false" viewBox="0 0 18 21" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"><path d="M10.5 1.5H3.5a1.5 1.5 0 0 0-1.5 1.5v15a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V7z"/><path d="M10.5 1.5V7H16"/><text x="9" y="13.5" fill="currentColor" stroke="none" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="5.8">PDF</text></svg><a href="'+esc(n.file)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(n.title)+'（開啟 PDF）"><span class="note-title">'+esc(n.title)+'</span></a></h3>'+((n.category||n.credit)?'<div class="note-meta">'+(n.category?'<div class="note-topics">'+[...new Set(String(n.category).split(/[&\uFF06]/).map(t=>t.trim()).filter(Boolean))].map(t=>'<span class="note-topic">'+esc(t)+'</span>').join("")+'</div>':"")+(n.credit?'<span class="note-credit">'+esc(n.credit)+'</span>':"")+'</div>':"")+'</article>').join("")+'</div>':'<div class="resource-list">'+c.items.map(i=>'<a class="resource-item" href="'+esc(i.url)+'" target="_blank" rel="noopener noreferrer"><span class="resource-item-head"><span class="resource-title">'+esc(i.title)+'</span>'+((i.period||i.version)?'<span class="resource-period">'+esc(i.period||i.version)+'</span>':"")+'</span><span class="resource-description">'+esc(i.description)+'</span></a>').join("")+'</div>')+'</section>').join("")||empty,
 contactList:[s.email?["Email",'<a href="mailto:'+esc(s.email)+'">'+esc(s.email)+'</a>']:null,s.address?["地址",esc(s.address)]:null,s.phone?["電話",esc(s.phone)]:null,s.github?["GitHub",link(s.github,s.github)]:null].filter(Boolean).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join("")
 };
}
