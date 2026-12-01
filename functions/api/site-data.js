// The dedicated website spreadsheet is the source of the four public data sections.
// Keep the spreadsheet private; only the named columns below are returned by this API.
const SCHEMA = [
  { range: "'最新消息'!A1:B", headers: ["發布日期", "消息內容"] },
  { range: "'成員名單'!A1:H", headers: ["姓名", "身分分組", "職稱", "研究主題", "指導教授", "研究室", "Email", "排序"] },
  { range: "'例行會議'!A1:E", headers: ["會議名稱", "固定時間", "課程名稱", "地點", "排序"] },
  { range: "'論文發表'!A1:F", headers: ["論文標題", "發表年份", "作者群", "期刊或會議", "論文連結", "狀態"] },
];
const DEFAULT_GROUPS = ["指導教授", "博士生", "碩士生", "大學部"];
const text = v => String(v ?? "").trim();
function table(valueRange, headers) {
  const [header, ...rows] = valueRange?.values || [];
  if (!header || headers.some((h, i) => text(header[i]) !== h)) throw new Error("Sheet header mismatch");
  return rows.map(row => headers.map((_, i) => text(row[i]))).filter(row => row.some(Boolean));
}
function sortOrder(value) {
  return value !== "" && Number.isFinite(Number(value)) ? Number(value) : Number.MAX_SAFE_INTEGER;
}
function requireText(value) {
  if (!value) throw new Error("Required field missing");
  return value;
}
function validLink(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? value : "";
  } catch (_) { return ""; }
}
function newsDate(value) {
  const match = value.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})$/);
  if (!match) throw new Error("News date must be YYYY.MM.DD");
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) {
    throw new Error("Invalid news date");
  }
  return [year, month.padStart(2, "0"), day.padStart(2, "0")].join(".");
}
export function mapValueRanges(valueRanges) {
  if (!Array.isArray(valueRanges) || valueRanges.length !== SCHEMA.length) throw new Error("Missing spreadsheet ranges");
  const [newsRows, memberRows, meetingRows, publicationRows] =
    SCHEMA.map((schema, i) => table(valueRanges[i], schema.headers));
  const news = newsRows.map(([date, message]) => ({ date: newsDate(date), text: requireText(message) }))
    .sort((a, b) => b.date.localeCompare(a.date));
  const groups = new Map(DEFAULT_GROUPS.map(group => [group, []]));
  for (const [name, group, role, topic, advisor, office, email, order] of memberRows) {
    requireText(name);
    requireText(group);
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push({ name, role, topic, advisor, office, email, order: sortOrder(order) });
  }
  const members = [...groups].map(([group, people]) => ({
    group, people: people.sort((a, b) => a.order - b.order).map(({ order, ...person }) => person),
  }));
  const meetings = meetingRows.map(([title, schedule, course, location, order]) => ({
    title: requireText(title), schedule, course, location, order: sortOrder(order),
  })).sort((a, b) => a.order - b.order).map(({ order, ...meeting }) => meeting);
  const publications = publicationRows.map(([title, yearText, authors, venue, link, status]) => {
    const year = yearText === "" ? null : Number(yearText);
    if (year !== null && (!Number.isInteger(year) || year <= 0)) throw new Error("Invalid publication year");
    return { title: requireText(title), year, authors, venue, link: validLink(link),
      status: status === "準備中" ? "in preparation" : status };
  });
  return { source: "google-sheets", news, members, meetings, publications };
}

const encoder = new TextEncoder();
const b64url = data => btoa(String.fromCharCode(...data)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
let tokenCache;
async function googleToken(env) {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const pem = String(env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n").replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s+/g, "");
  if (!email || !pem) throw new Error("Missing Google Sheets credentials");
  const now = Math.floor(Date.now() / 1000);
  if (tokenCache?.email === email && tokenCache.expires > now + 60) return tokenCache.token;
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), c => c.charCodeAt(0)),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const body = b64url(encoder.encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))) + "." +
    b64url(encoder.encode(JSON.stringify({ iss: email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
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
  tokenCache = { email, token: result.access_token, expires: now + Math.min(Number(result.expires_in) || 3500, 3500) };
  return tokenCache.token;
}
function reply(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: {
    "content-type": "application/json; charset=utf-8", "cache-control": "no-store",
    "x-content-type-options": "nosniff", "x-robots-tag": "noindex",
  } });
}
export async function onRequestGet({ env }) {
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(env.GOOGLE_SPREADSHEET_ID || "")) throw new Error("Missing spreadsheet ID");
    const token = await googleToken(env);
    const url = new URL("https://sheets.googleapis.com/v4/spreadsheets/" + env.GOOGLE_SPREADSHEET_ID + "/values:batchGet");
    for (const { range } of SCHEMA) url.searchParams.append("ranges", range);
    url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
    const response = await fetch(url, {
      headers: { authorization: "Bearer " + token },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Google Sheets read failed");
    return reply(mapValueRanges((await response.json()).valueRanges));
  } catch (_) {
    return reply({ error: "暫時無法取得網站資料。" }, 503);
  }
}
