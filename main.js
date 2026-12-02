// Render the current Google Sheets data; no second editable content store.
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const empty = '<p class="empty">尚待更新</p>';
  // 成員（依組別）
  function renderMembers(members) {
    $("memberList").innerHTML = members
    .map(
      (g) => `<h3 class="group-title">${esc(g.group)}</h3>${
        g.people.length
          ? `<div class="grid members">${g.people
              .map(
                (m) => `<article class="member">
            <div class="avatar" aria-hidden="true">${esc(m.name.slice(-2))}</div>
            <div><div class="member-name-row"><h4>${esc(m.name)}</h4>${m.website ? `<a class="member-website" href="${esc(m.website)}" target="_blank" rel="noopener noreferrer">個人網頁 <span aria-hidden="true">↗</span></a>` : ""}</div>
            ${m.role ? `<p class="role">${esc(m.role)}</p>` : ""}
            ${m.topic ? `<p class="topic">${esc(m.topicLabel || "研究興趣")}：${m.topicLabel === "近期研究課題" ? `<em class="research-topic-title">${esc(m.topic)}</em>` : esc(m.topic)}</p>` : ""}
            ${m.advisor ? `<p class="advisor">指導教授：${esc(m.advisor)}</p>` : ""}
            ${m.office ? `<p class="office">研究室：${esc(m.office)}</p>` : ""}
            ${m.email ? `<p class="member-email">聯絡方式：<a href="mailto:${esc(m.email)}">${esc(m.email)}</a></p>` : ""}
            </div>
            ${m.motto ? `<div class="member-motto" aria-label="座右銘"><span class="motto-mark" aria-hidden="true">“</span><blockquote>${esc(m.motto)}</blockquote></div>` : ""}
          </article>`
              )
              .join("")}</div>`
          : empty
      }`
    )
    .join("");
  }
  // 例行 Meeting
  const meetingSchedule = (schedule) =>
    String(schedule ?? "")
      .split(/\n|；/)
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const match = item.match(/^(上學期|下學期|每學期)[：:]\s*(.+)$/);
        return match
          ? `<div class="meeting-schedule-item"><span class="meeting-semester">${esc(match[1])}</span><span class="meeting-time">${esc(match[2]).replace(/\d{1,2}:\d{2}/g,t=>'<span class="meeting-clock">'+t+'</span>')}</span></div>`
          : `<div class="meeting-schedule-item"><span class="meeting-time">${esc(item)}</span></div>`;
      })
      .join("");

  function renderMeetings(meetings) {
    $("meetingList").innerHTML = meetings.length
    ? meetings
        .map((m) => `<article class="card meeting">
          <h3>${esc(m.title)}</h3>
          <div class="meeting-schedule">${meetingSchedule(m.schedule)}</div>
          ${m.course || m.location || m.note ? `<div class="meeting-details">
            ${m.course ? `<p class="meeting-course">${esc(m.course)}</p>` : ""}
            ${m.note ? `<p class="meeting-note">${esc(m.note)}</p>` : ""}
            ${m.location ? `<p class="meeting-location">${esc(m.location)}</p>` : ""}
          </div>` : ""}
        </article>`)
        .join("")
    : empty;
  }
  // 論文：已發表按年份排列，準備中的研究獨立列出。
  function renderPublications(publications) {
  const published = publications.filter((p) => p.status !== "in preparation" && Number.isInteger(p.year));
  const preparing = publications.filter((p) => p.status === "in preparation" || !Number.isInteger(p.year));
  const renderPublication = (p) => {
    const title = p.link
      ? `<a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>`
      : esc(p.title);
    const status = p.status === "in preparation" ? '<span class="pub-status">In preparation</span>' : "";
    const meta = [
      p.authors ? esc(p.authors) : "",
      p.venue ? `<em>${esc(p.venue)}</em>` : "",
    ].filter(Boolean).join("．");
    return `<li>${status}<span class="pub-title">${title}</span>${meta ? `<span class="pub-meta">${meta}</span>` : ""}</li>`;
  };
  const years = [...new Set(published.map((p) => p.year))].sort((a, b) => b - a);
  const pubGroups = years.map(
    (y) => `<div class="pub-year"><h3>${y}</h3><ol>${published
      .filter((p) => p.year === y)
      .map(renderPublication)
      .join("")}</ol></div>`
  );
  if (preparing.length) {
    pubGroups.push(`<div class="pub-year pub-pending"><ol>${preparing.map(renderPublication).join("")}</ol></div>`);
  }
  $("pubList").innerHTML = pubGroups.length ? pubGroups.join("") : empty;
  }
  // 最新消息
  function renderNews(news) {
    const groups = new Map();
    for (const n of news) {
      if (!groups.has(n.date)) groups.set(n.date, []);
      groups.get(n.date).push(n.text);
    }
    $("newsList").innerHTML = groups.size
    ? [...groups].map(([date,entries]) => `<li><time>${esc(date)}</time><div class="news-content">${entries.map(t=>`<p>${esc(t)}</p>`).join("")}</div></li>`).join("")
    : `<li class="empty">尚待更新</li>`;
  }

  const anchor = (url,label) => url ? '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>' : esc(label);
  function renderSettings(s) {
    const section=document.documentElement.dataset.section;
    document.title = section ? s[section+"Heading"]+"｜"+s.groupName : s.searchTitle || s.groupName+"｜"+s.affiliation;
    if (!section) document.querySelector('meta[name="description"]').setAttribute("content",s.description||s.intro);
    for (const id of ["affiliation","groupName","groupNameEn","tagline","intro"]) if ($(id)) $(id).textContent=s[id];
    $("brand").textContent=s.groupName;
    if ($("joinText")) $("joinText").textContent=s.join;
    if ($("researchButton")) $("researchButton").textContent=s.researchButton;
    if ($("joinButton")) $("joinButton").textContent=s.joinButton;
    for (const id of ["research","members","meetings","publications","notes","news","join","contact"]) {
      const label=s[id+"Heading"];
      if ($(id+"Heading")) $(id+"Heading").textContent=label;
      const link=document.querySelector('#nav a[href="#'+id+'"]');
      if (link) link.textContent=label;
    }
    if ($("joinMail")) {
    $("joinMail").textContent=s.mailButton;
    $("joinMail").hidden=!s.email;
    if (s.email) $("joinMail").href="mailto:"+s.email;
    else $("joinMail").removeAttribute("href");
    }
    if ($("contactList")) $("contactList").innerHTML=[
      s.email?["Email",'<a href="mailto:'+esc(s.email)+'">'+esc(s.email)+'</a>']:null,
      s.address?["地址",esc(s.address)+'<br><a class="map-link" href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(s.address)+'" target="_blank" rel="noopener noreferrer">查看地圖 ↗</a>']:null,
      s.phone?["電話",esc(s.phone)]:null,
      s.github?["GitHub",anchor(s.github,s.github)]:null,
    ].filter(Boolean).map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join("");
    const figure=$("researchVisual");
    if (figure) {
    figure.hidden=!s.imageUrl;
    if (s.imageUrl) {
      const img='<img src="'+esc(s.imageUrl)+'" alt="'+esc(s.imageAlt)+'" loading="lazy" />';
      const image=s.imageLink?'<a href="'+esc(s.imageLink)+'" target="_blank" rel="noopener noreferrer">'+img+'</a>':img;
      const credit=[s.imageAuthor?"Image: "+anchor(s.imageAuthorLink,s.imageAuthor):"",
        s.imageSource?"via "+anchor(s.imageSourceLink,s.imageSource):"",
        s.imageLicense?"licensed under "+anchor(s.imageLicenseLink,s.imageLicense):""].filter(Boolean).join(", ");
      const sourceSimulation = s.imageLink && s.imageLink.includes('Cosmic_strings_evolution_during_the_expansion_of_the_Universe.webm');
      if (sourceSimulation) { figure.innerHTML="<div class=\"network-stage\"><canvas id=\"stringNetwork\" role=\"img\" aria-label=\"程序生成的宇宙弦網路動態示意，含連續長弦與閉合迴圈\"></canvas><div class=\"network-fallback\" id=\"networkFallback\" hidden>瀏覽器不支援動態繪圖。</div></div><div class=\"network-meta\"><strong>宇宙弦網路動態示意</strong><button type=\"button\" id=\"networkToggle\" class=\"network-toggle\" aria-pressed=\"false\">暫停動畫</button></div><div class=\"network-toolbar\" role=\"group\" aria-label=\"宇宙弦視圖\"><button type=\"button\" class=\"network-toggle\" id=\"networkWide\" aria-pressed=\"true\">弦網路</button><button type=\"button\" class=\"network-toggle\" id=\"networkDetail\" aria-pressed=\"false\">迴圈特寫</button><button type=\"button\" class=\"network-toggle\" id=\"networkWaves\" aria-pressed=\"true\">重力波</button><span class=\"network-wave-key\">波前</span></div><div class=\"network-legend\"><span class=\"network-legend-label\">幾何弧長（無因次）</span><div class=\"network-legend-scale\"><div class=\"network-legend-bar\" aria-hidden=\"true\"></div><div class=\"network-legend-ticks\"><span>0.15</span><span>1.10</span><span>8</span></div></div></div><figcaption class=\"network-caption\">弦網路、迴圈振盪與重力波傳播示意。</figcaption>"; if(window.initStringNetwork)window.initStringNetwork(figure); }
      else figure.innerHTML=image+'<figcaption><strong>'+esc(s.imageTitle)+'</strong> '+esc(s.imageDescription)+(credit?'<span class="image-credit">'+credit+'.</span>':'')+'</figcaption>';
    } else figure.replaceChildren();
    }
    $("footer").textContent="© "+new Date().getFullYear()+" "+s.groupName+"・"+s.affiliation;
  }
  function renderResearch(research) {
    $("researchList").innerHTML=research.map(r=>'<article class="card"><span class="icon">'+esc(r.icon)+'</span><h3>'+esc(r.title)+'</h3><p>'+esc(r.text)+'</p></article>').join("")||empty;
  }
  async function renderNotes(list,notes) {
    list.innerHTML=empty;
    const available=await Promise.all(notes.map(async note=>{
      // Cross-origin Drive links are managed by the owner and may not support HEAD/CORS.
      if (/^https?:\/\//i.test(note.file) || note.file.startsWith("/api/note?")) return note;
      try { const response=await fetch(note.file,{method:"HEAD"}); return response.ok?note:null; }
      catch (_) { return null; }
    }));
    list.innerHTML=available.filter(Boolean).map(n=>'<article class="card note-card"><h3><svg class="note-pdf-icon" aria-hidden="true" focusable="false" viewBox="0 0 18 21" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"><path d="M10.5 1.5H3.5a1.5 1.5 0 0 0-1.5 1.5v15a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V7z"/><path d="M10.5 1.5V7H16"/><text x="9" y="13.5" fill="currentColor" stroke="none" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="5.8">PDF</text></svg><a href="'+esc(n.file)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(n.title)+'（開啟 PDF）"><span class="note-title">'+esc(n.title)+'</span></a></h3>'+((n.category||n.credit)?'<div class="note-meta">'+(n.category?'<div class="note-topics">'+[...new Set(String(n.category).split(/[&\uFF06]/).map(t=>t.trim()).filter(Boolean))].map(t=>'<span class="note-topic">'+esc(t)+'</span>').join("")+'</div>':"")+(n.credit?'<span class="note-credit">'+esc(n.credit)+'</span>':"")+'</div>':"")+'</article>').join("")||empty;
  }
  function renderResources(categories,notes) {
    const tabs=$("resourceTabs"), panels=$("resourcePanels");
    tabs.replaceChildren(); panels.replaceChildren();
    const buttons=[], elements=[];
    const activate=(index,focus=false)=>{
      buttons.forEach((button,i)=>{
        button.setAttribute("aria-selected",String(i===index));
        button.tabIndex=i===index?0:-1;
        elements[i].hidden=i!==index;
      });
      if (focus) buttons[index]?.focus();
    };
    categories.forEach((category,index)=>{
      const button=document.createElement("button");
      button.type="button"; button.className="resource-tab"; button.id="resource-tab-"+category.id;
      button.setAttribute("role","tab"); button.setAttribute("aria-controls","resource-panel-"+category.id);
      button.textContent=category.label;
      const panel=document.createElement("div");
      panel.className="resource-panel"; panel.id="resource-panel-"+category.id;
      panel.setAttribute("role","tabpanel"); panel.setAttribute("aria-labelledby",button.id);
      tabs.append(button); panels.append(panel); buttons.push(button); elements.push(panel);
      button.addEventListener("click",()=>activate(index));
      button.addEventListener("keydown",event=>{
        const size=categories.length;
        const next=event.key==="ArrowRight"?(index+1)%size:event.key==="ArrowLeft"?(index+size-1)%size:event.key==="Home"?0:event.key==="End"?size-1:null;
        if (next!==null) { event.preventDefault(); activate(next,true); }
      });
      const list=document.createElement("div");
      panel.append(list);
      if (category.id==="notes") { list.id="noteList"; list.className="grid notes"; void renderNotes(list,notes); return; }
      list.id="resourceList-"+category.id; list.className="resource-list";
      const more=document.createElement("button"); more.type="button"; more.className="resource-more"; more.id="resourceMore-"+category.id;
      panel.append(more);
      let expanded=false; const limit=6,items=category.items;
      const render=()=>{
        list.innerHTML=items.slice(0,expanded?items.length:limit).map(item=>'<a class="resource-item" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer"><span class="resource-item-head"><span class="resource-title">'+esc(item.title)+'</span>'+((item.period||item.version)?'<span class="resource-period">'+esc(item.period||item.version)+'</span>':"")+'</span><span class="resource-description">'+esc(item.description)+'</span></a>').join("")||empty;
        more.hidden=items.length<=limit; more.textContent=expanded?"收起":"顯示更多（"+Math.max(0,items.length-limit)+"）"; more.setAttribute("aria-expanded",String(expanded));
      };
      more.addEventListener("click",()=>{expanded=!expanded;render();}); render();
    });
    if (categories.length) activate(0);
    else panels.innerHTML=empty;
  }
  function renderSite(data) {
    if (data.source!=="google-sheets" || !data.settings || !["research","members","meetings","publications","news","notes","categories"].every(k=>Array.isArray(data[k]))) throw new Error("Invalid site data");
    renderSettings(data.settings);
    if ($("researchList")) renderResearch(data.research);
    if ($("memberList")) renderMembers(data.members);
    if ($("meetingList")) renderMeetings(data.meetings);
    if ($("pubList")) renderPublications(data.publications);
    if ($("newsList")) renderNews(data.news);
    if ($("resourcePanels")) renderResources(data.categories,data.notes);
    $("siteStatus").hidden=true;
    $("siteContent").hidden=false;
    $("nav").hidden=false;
    $("menuBtn").hidden=false;
    document.documentElement.dataset.siteData="live";
    initVisualMotion();
    initFieldControls();
    initLabTabs();
  }
  function initLabTabs() {
    const tabs=[...document.querySelectorAll(".visual-lab-tabs [role=tab]")];
    if(!tabs.length)return;
    const activate=(index,focus=false)=>{
      tabs.forEach((tab,i)=>{
        const selected=i===index;
        tab.setAttribute("aria-selected",String(selected));
        tab.tabIndex=selected?0:-1;
        const panel=$(tab.getAttribute("aria-controls"));
        if(panel)panel.hidden=!selected;
      });
      if(focus)tabs[index].focus();
    };
    tabs.forEach((tab,index)=>{
      tab.addEventListener("click",()=>activate(index));
      tab.addEventListener("keydown",event=>{
        let next;
        if(event.key==="ArrowRight")next=(index+1)%tabs.length;
        else if(event.key==="ArrowLeft")next=(index+tabs.length-1)%tabs.length;
        else if(event.key==="Home")next=0;
        else if(event.key==="End")next=tabs.length-1;
        else return;
        event.preventDefault();activate(next,true);
      });
    });
  }
  function initFieldControls() {
    const hero=document.querySelector(".hero"), dialog=$("skyDialog"), open=$("openSky"), close=$("closeSky"), button=$("motionToggle");
    if(dialog&&open&&close){open.addEventListener("click",()=>{if(!dialog.open)dialog.showModal();});close.addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});}
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let paused=reduced.matches;
    const sync=()=>{document.documentElement.dataset.motion=paused||reduced.matches?"paused":"running";if(button){button.setAttribute("aria-pressed",String(paused||reduced.matches));button.textContent=paused||reduced.matches?"播放動態":"暫停動態";button.disabled=reduced.matches;}document.dispatchEvent(new Event("csrg-motion"));};
    if(button)button.addEventListener("click",()=>{paused=!paused;sync();});
    reduced.addEventListener("change",()=>{paused=reduced.matches;sync();});
    if(hero&&"ResizeObserver" in window)new ResizeObserver(()=>{const factor=innerWidth<=760?1.08:1.45;hero.style.setProperty("--cmb-period",String(hero.clientHeight*factor*2)+"px");}).observe(hero);
    sync();
  }
  function initVisualMotion() {
    const links=[...document.querySelectorAll("#nav a[href^='#']")];
    const sections=links.map(a=>document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const update=()=>{
      let current="";
      for (const section of sections) if (section.getBoundingClientRect().top<=Math.min(innerHeight*.35,180)) current="#"+section.id;
      const maxScroll=Math.max(0,document.documentElement.scrollHeight-innerHeight);
      if(maxScroll>0 && scrollY>=maxScroll-4 && sections.length) current="#"+sections[sections.length-1].id;
      document.documentElement.style.setProperty("--reading-progress",String(maxScroll?Math.max(0,Math.min(1,scrollY/maxScroll)):0));
      for (const a of links) if(a.getAttribute("href")===current) a.setAttribute("aria-current","location"); else a.removeAttribute("aria-current");
    };
    let ticking=false;
    const queue=()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{update();ticking=false;});}};
    addEventListener("scroll",queue,{passive:true}); addEventListener("resize",queue); update();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
      const observer=new IntersectionObserver(entries=>{
        for(const entry of entries) if(entry.isIntersecting){entry.target.classList.add("reveal-in");observer.unobserve(entry.target);}
      },{threshold:.1});
      document.querySelectorAll(".hero-copy, .section h2, .topology-demo, #research .card, .research-visual, .member, .meeting, .pub-year li, #news .news li, #join .wrap, #contact .wrap").forEach((el,i)=>{
        el.style.setProperty("--reveal-delay",(i%4*35)+"ms");observer.observe(el);
      });
    }
  }
  async function load() {
    try {
      const embedded=$("site-data").textContent.trim();
      if (embedded) { renderSite(JSON.parse(embedded)); return; }
      const response=await fetch(new URL("/api/site-data",document.baseURI),{cache:"no-store",signal:AbortSignal.timeout(12000)});
      if (!response.ok) throw new Error("Site data unavailable");
      renderSite(await response.json());
    } catch (_) {
      document.documentElement.dataset.siteData="unavailable";
      $("siteStatus").textContent="目前無法取得網站資料，請稍後重新整理。";
      $("siteStatus").hidden=false;
    }
  }
  const btn=$("menuBtn"),nav=$("nav");
  btn.addEventListener("click",()=>{ const open=nav.classList.toggle("open"); btn.setAttribute("aria-expanded",open); });
  nav.addEventListener("click",event=>{ if(event.target.tagName==="A"){nav.classList.remove("open");btn.setAttribute("aria-expanded",false);} });
  void load();
})();
