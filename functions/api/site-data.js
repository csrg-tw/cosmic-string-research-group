// The private website spreadsheet is the single source of all public website content.
export const SCHEMA = [
  {
    "range": "'最新消息'!A1:B",
    "headers": [
      "發布日期",
      "消息內容"
    ]
  },
  {
    "range": "'成員名單'!A1:K",
    "headers": [
      "姓名",
      "身分分組",
      "職稱",
      "研究主題",
      "指導教授",
      "研究室",
      "Email",
      "排序",
      "研究顯示標籤"
    ],
    "optionalHeaders": ["座右銘", "個人網頁"]
  },
  {
    "range": "'例行會議'!A1:F",
    "headers": [
      "會議名稱",
      "固定時間",
      "課程名稱",
      "地點",
      "排序"
    ],
    "optionalHeaders": ["備註"]
  },
  {
    "range": "'論文發表'!A1:F",
    "headers": [
      "論文標題",
      "發表年份",
      "作者群",
      "期刊或會議",
      "論文連結",
      "狀態"
    ]
  },
  {
    "range": "'網站設定'!A1:B",
    "headers": [
      "項目",
      "內容"
    ]
  },
  {
    "range": "'研究方向'!A1:C",
    "headers": [
      "標題",
      "說明",
      "排序"
    ]
  },
  {
    "range": "'學習筆記'!A1:G",
    "headers": [
      "標題",
      "分類",
      "日期",
      "頁數",
      "檔案連結",
      "署名",
      "排序"
    ]
  },
  {
    "range": "'資源分類'!A1:C",
    "headers": [
      "分類代號",
      "顯示名稱",
      "排序"
    ]
  },
  {
    "range": "'外部資源'!A1:G",
    "headers": [
      "分類代號",
      "名稱",
      "說明",
      "連結",
      "期間",
      "排序"
    ],
    "optionalHeaders": ["版本／年份"]
  },
  {
    "range": "'成員分組'!A1:B",
    "headers": [
      "分組名稱",
      "排序"
    ]
  }
];
export const SETTING_KEYS = {
  "groupName": "網站中文名稱",
  "groupNameEn": "網站英文名稱",
  "affiliation": "所屬單位",
  "tagline": "標語",
  "intro": "網站介紹",
  "description": "搜尋摘要",
  "searchTitle": "搜尋標題",
  "searchName": "搜尋網站名稱",
  "searchAlternateName": "搜尋網站別名",
  "shareTitle": "社群分享標題",
  "shareDescription": "社群分享摘要",
  "shareImage": "社群分享圖片網址",
  "researchHeading": "研究方向標題",
  "membersHeading": "成員標題",
  "meetingsHeading": "例行會議標題",
  "publicationsHeading": "論文發表標題",
  "notesHeading": "學習資源標題",
  "newsHeading": "最新消息標題",
  "joinHeading": "招生標題",
  "contactHeading": "聯絡資訊標題",
  "researchButton": "首頁研究按鈕",
  "joinButton": "首頁招生按鈕",
  "join": "招生資訊",
  "mailButton": "來信按鈕",
  "email": "Email",
  "address": "地址",
  "phone": "電話",
  "github": "GitHub",
  "imageUrl": "研究圖片網址",
  "imageLink": "研究圖片連結",
  "imageAlt": "研究圖片替代文字",
  "imageTitle": "研究圖片標題",
  "imageDescription": "研究圖片說明",
  "imageAuthor": "圖片作者",
  "imageAuthorLink": "圖片作者連結",
  "imageSource": "圖片來源",
  "imageSourceLink": "圖片來源連結",
  "imageLicense": "圖片授權",
  "imageLicenseLink": "圖片授權連結"
};

const text = value => String(value ?? "").trim();
function table(valueRange, headers, optionalHeaders = []) {
  const [header, ...rows] = valueRange?.values || [];
  if (!header || headers.some((h, i) => text(header[i]) !== h)) throw new Error("Sheet header mismatch");
  const present = optionalHeaders.map((h,i) => { const actual=text(header[headers.length+i]); if(actual && actual!==h) throw new Error("Sheet header mismatch"); return actual===h; });
  return rows.map(row => [...headers.map((_, i) => text(row[i])), ...present.map((yes,i)=>yes?text(row[headers.length+i]):"")]).filter(row => row.some(Boolean));
}
function order(value) { return value !== "" && Number.isFinite(Number(value)) ? Number(value) : Number.MAX_SAFE_INTEGER; }
function ordered(rows, column) { return [...rows].sort((a,b) => order(a[column]) - order(b[column])); }
function required(value) { if (!value) throw new Error("Required field missing"); return value; }
function webLink(value) {
  if (!value) return "";
  try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? value : ""; }
  catch (_) { return ""; }
}
export function drivePdfLink(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "drive.google.com") return "";
    const m = url.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]{1,200})(?:\/view|\/preview)?\/?$/);
    const id = m?.[1] || (url.pathname === "/open" ? url.searchParams.get("id") : "");
    return /^[A-Za-z0-9_-]{1,200}$/.test(id || "") ? "/api/note?id=" + encodeURIComponent(id) : "";
  } catch (_) { return ""; }
}
function fileLink(value) {
  if (/^notes\/[A-Za-z0-9_.-]+\.pdf$/i.test(value) && !value.includes("..")) return "/"+value;
  return drivePdfLink(value) || webLink(value);
}
function newsDate(value) {
  const match = value.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (!match) throw new Error("News date must be YYYY.MM.DD");
  const [,y,m,d] = match;
  const date = new Date(Date.UTC(Number(y),Number(m)-1,Number(d)));
  if (date.getUTCFullYear() !== Number(y) || date.getUTCMonth() !== Number(m)-1 || date.getUTCDate() !== Number(d)) throw new Error("Invalid date");
  return [y,m.padStart(2,"0"),d.padStart(2,"0")].join(".");
}
function uniqueMap(rows, keyIndex) {
  const result = new Map();
  for (const row of rows) {
    const key = required(row[keyIndex]);
    if (result.has(key)) throw new Error("Duplicate key");
    result.set(key,row);
  }
  return result;
}
export function mapValueRanges(valueRanges) {
  if (!Array.isArray(valueRanges) || valueRanges.length !== SCHEMA.length) throw new Error("Missing spreadsheet ranges");
  const [newsRows, memberRows, meetingRows, publicationRows, settingRows, researchRows, noteRows, categoryRows, resourceRows, groupRows] =
    SCHEMA.map((schema,i) => table(valueRanges[i],schema.headers,schema.optionalHeaders));
  const rawSettings = uniqueMap(settingRows,0);
  const settings = Object.fromEntries(Object.entries(SETTING_KEYS).map(([key,label]) => [key, rawSettings.get(label)?.[1] || ""]));
  required(settings.groupName); required(settings.affiliation);
  for (const key of ["shareImage","github","imageUrl","imageLink","imageAuthorLink","imageSourceLink","imageLicenseLink"]) settings[key] = webLink(settings[key]);
  const news = newsRows.map(([date,message]) => ({ date:newsDate(date), text:required(message) })).sort((a,b)=>b.date.localeCompare(a.date));
  const groups = new Map([...uniqueMap(ordered(groupRows,1),0).keys()].map(name=>[name,[]]));
  for (const [name,group,role,topic,advisor,office,email,rank,topicLabel,motto,website] of ordered(memberRows,7)) {
    required(name); required(group);
    // A newly named group appears even before its optional ordering row is added.
    if (!groups.has(group)) groups.set(group,[]);
    groups.get(group).push({name,role,topic,advisor,office,email,topicLabel,motto,website:webLink(website)});
  }
  const members = [...groups].map(([group,people])=>({group,people}));
  const meetings = ordered(meetingRows,4).map(([title,schedule,course,location,rank,note])=>({title:required(title),schedule,course,location,note}));
  const publications = publicationRows.map(([title,yearText,authors,venue,link,status])=>{
    const year = yearText === "" ? null : Number(yearText);
    if (year !== null && (!Number.isInteger(year) || year<=0)) throw new Error("Invalid publication year");
    return {title:required(title),year,authors,venue,link:webLink(link),status:status==="準備中"?"in preparation":status};
  });
  const research = ordered(researchRows,2).map(([title,description],i)=>({icon:String(i+1).padStart(2,"0"),title:required(title),text:description}));
  const notes = ordered(noteRows,6).map(([title,category,date,pages,file,credit])=>{
    const link = fileLink(file);
    if (!link) throw new Error("Invalid note link");
    return {title:required(title),category,date:date?newsDate(date):"",pages, file:link,credit};
  });
  const categories = [...uniqueMap(ordered(categoryRows,2),0).values()].map(([id,label])=>{
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error("Invalid resource category ID");
    return {id,label:required(label),items:[]};
  });
  const byId = new Map(categories.map(category=>[category.id,category]));
  for (const [id,title,description,url,period,rank,version] of ordered(resourceRows,5)) {
    const category = byId.get(id);
    if (!category || id==="notes") continue; // Deleting a category hides its associated resources.
    const link=webLink(url);
    if (!link) throw new Error("Invalid resource link");
    category.items.push({title:required(title),description,url:link,period,version});
  }
  return {source:"google-sheets",settings,research,members,meetings,publications,news,notes,categories};
}
const encoder = new TextEncoder();
const b64url = data => btoa(String.fromCharCode(...data)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const tokenCache = new Map();
export async function googleToken(env, scope = "https://www.googleapis.com/auth/spreadsheets.readonly") {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const pem = String(env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n").replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s+/g, "");
  if (!email || !pem) throw new Error("Missing Google Sheets credentials");
  const now = Math.floor(Date.now() / 1000);
  const cacheKey = email + " " + scope;
  const cached = tokenCache.get(cacheKey);
  if (cached && cached.expires > now + 60) return cached.token;
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), c => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const body = b64url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))) + "." +
    b64url(encoder.encode(JSON.stringify({ iss: email, scope,
      aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3500 })));
  const signature = b64url(new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(body))));
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: body + "." + signature }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Google authorization failed");
  const result = await response.json();
  if (!result.access_token) throw new Error("Google authorization response missing token");
  tokenCache.set(cacheKey, { token: result.access_token, expires: now + Math.min(Number(result.expires_in) || 3500, 3500) });
  return result.access_token;
}

export async function getSiteData(env) {
  if (!/^[A-Za-z0-9_-]+$/.test(env.GOOGLE_SPREADSHEET_ID || "")) throw new Error("Missing spreadsheet ID");
  const token = await googleToken(env);
  const url = new URL("https://sheets.googleapis.com/v4/spreadsheets/" + env.GOOGLE_SPREADSHEET_ID + "/values:batchGet");
  for (const {range} of SCHEMA) url.searchParams.append("ranges",range);
  url.searchParams.set("valueRenderOption","FORMATTED_VALUE");
  const response = await fetch(url,{headers:{authorization:"Bearer "+token},signal:AbortSignal.timeout(5000)});
  if (!response.ok) throw new Error("Google Sheets read failed");
  return mapValueRanges((await response.json()).valueRanges);
}
function reply(data,status=200) {
  return new Response(JSON.stringify(data),{status,headers:{
    "content-type":"application/json; charset=utf-8","cache-control":"no-store",
    "x-content-type-options":"nosniff","x-robots-tag":"noindex",
  }});
}
export async function onRequestGet({env}) {
  try { return reply(await getSiteData(env)); }
  catch (_) { return reply({error:"暫時無法取得網站資料。"},503); }
}
