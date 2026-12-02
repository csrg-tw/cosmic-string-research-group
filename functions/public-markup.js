// Public, crawlable content using the same validated data as the client.
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const empty='<p class="empty">尚待更新</p>';
const link=(href,label)=>href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':esc(label);
const p=(cls,v)=>v?'<p class="'+cls+'">'+esc(v)+'</p>':"";
export function publicMarkup(data){
 const s=data.settings;
 return {
 researchList:data.research.map(r=>'<article class="card"><span class="icon">'+esc(r.icon)+'</span><h3>'+esc(r.title)+'</h3>'+p("",r.text)+'</article>').join("")||empty,
 memberList:data.members.map(g=>'<h3 class="group-title">'+esc(g.group)+'</h3>'+(g.people.length?'<div class="grid members">'+g.people.map(m=>'<article class="member"><div class="avatar" aria-hidden="true">'+esc(m.name.slice(-2))+'</div><div><h4>'+esc(m.name)+'</h4>'+p("role",m.role)+(m.topic?p("topic",(m.topicLabel||"研究興趣")+"："+m.topic):"")+(m.advisor?p("advisor","指導教授："+m.advisor):"")+(m.office?p("office","研究室："+m.office):"")+(m.email?'<a href="mailto:'+esc(m.email)+'">'+esc(m.email)+'</a>':"")+(m.website?'<a class="member-website" href="'+esc(m.website)+'" target="_blank" rel="noopener noreferrer">個人網頁 <span aria-hidden="true">↗</span></a>':"")+'</div>'+(m.motto?'<div class="member-motto" aria-label="座右銘"><span class="motto-mark" aria-hidden="true">“</span><blockquote>'+esc(m.motto)+'</blockquote></div>':"")+'</article>').join("")+'</div>':empty)).join("")||empty,
 meetingList:data.meetings.map(m=>'<article class="card meeting"><h3>'+esc(m.title)+'</h3>'+p("meeting-time",m.schedule)+p("meeting-course",m.course)+p("meeting-note",m.note)+p("meeting-location",m.location)+'</article>').join("")||empty,
 pubList:data.publications.length?'<ol>'+data.publications.map(m=>'<li><span class="pub-title">'+link(m.link,m.title)+'</span><span class="pub-meta">'+[m.year,m.authors,m.venue,m.status].filter(Boolean).map(esc).join("．")+'</span></li>').join("")+'</ol>':empty,
 newsList:data.news.map(n=>'<li><time>'+esc(n.date)+'</time><span>'+esc(n.text)+'</span></li>').join("")||'<li class="empty">尚待更新</li>',
 resourcePanels:data.categories.map(c=>'<section class="resource-panel"><h3>'+esc(c.label)+'</h3>'+(c.id==="notes"?'<div class="grid notes">'+data.notes.map(n=>'<article class="card note-card"><h3><a href="'+esc(n.file)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(n.title)+'（開啟 PDF）"><span class="note-title">'+esc(n.title)+'</span></a></h3>'+((n.category||n.credit)?'<div class="note-meta">'+(n.category?'<span class="note-topic">'+esc(n.category)+'</span>':"")+(n.credit?'<span class="note-credit">'+esc(n.credit)+'</span>':"")+'</div>':"")+'</article>').join("")+'</div>':'<div class="resource-list">'+c.items.map(i=>'<article>'+link(i.url,i.title)+p("resource-period",i.period||i.version)+p("resource-description",i.description)+'</article>').join("")+'</div>')+'</section>').join("")||empty,
 contactList:[s.email?["Email",'<a href="mailto:'+esc(s.email)+'">'+esc(s.email)+'</a>']:null,s.address?["地址",esc(s.address)]:null,s.phone?["電話",esc(s.phone)]:null,s.github?["GitHub",link(s.github,s.github)]:null].filter(Boolean).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join("")
 };
}
