import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import vm from "node:vm";
import { test } from "node:test";
const apiSource = readFileSync(new URL("../functions/api/site-data.js", import.meta.url), "utf8");
const { mapValueRanges, onRequestGet } = await import("data:text/javascript;base64," + Buffer.from(apiSource).toString("base64"));
const snapshot = JSON.parse(JSON.stringify(vm.runInNewContext(
  readFileSync(new URL("../data.js", import.meta.url), "utf8") + "\nSITE;")));
const memberHeaders = ["姓名", "身分分組", "職稱", "研究主題", "指導教授", "研究室", "Email", "排序"];
function fixture() {
  return [
    { values: [["發布日期","消息內容"], ...snapshot.news.map(n => [n.date, n.text])] },
    { values: [memberHeaders, ...snapshot.members.flatMap(g => g.people.map((p, i) =>
      [p.name, g.group, p.role, p.topic, p.advisor, p.office, p.email, String(i + 1)]))] },
    { values: [["會議名稱","固定時間","課程名稱","地點","排序"], ...snapshot.meetings.map((m,i) =>
      [m.title, m.schedule, m.course, m.location, String(i + 1)])] },
    { values: [["論文標題","發表年份","作者群","期刊或會議","論文連結","狀態"], ...snapshot.publications.map(p =>
      [p.title, p.year, p.authors, p.venue, p.link, p.status])] },
  ];
}
test("The four imported data sections reproduce the published snapshot", () => {
  const data = mapValueRanges(fixture());
  assert.deepEqual(data.news, snapshot.news);
  assert.deepEqual(data.meetings, snapshot.meetings);
  assert.deepEqual(data.publications, snapshot.publications);
  assert.deepEqual(data.members, snapshot.members.map(g => ({ group: g.group,
    people: g.people.map(p => ({ name:p.name, role:p.role || "", topic:p.topic || "", advisor:p.advisor || "",
      office:p.office || "", email:p.email || "" })) })));
});
test("Sorts rows, retains empty member groups, and rejects malformed headers", () => {
  const rows = fixture();
  rows[0].values.splice(1, 0, ["2026/12/1", "Test news"]);
  rows[1].values = [memberHeaders, ...rows[1].values.slice(1).reverse()];
  rows[2].values = [rows[2].values[0], ...rows[2].values.slice(1).reverse()];
  rows[3].values.push(["Test paper","2026","Test author","","javascript:alert(1)",""]);
  const data = mapValueRanges(rows);
  assert.equal(data.news[0].date, "2026.12.01");
  assert.equal(data.members[0].people[0].name, snapshot.members[0].people[0].name);
  assert.deepEqual(data.members[2].people, []);
  assert.deepEqual(data.meetings, snapshot.meetings);
  assert.equal(data.publications.at(-1).link, "");
  rows[0].values[0][0] = "Invalid";
  assert.throws(() => mapValueRanges(rows), /header/);
});
test("Missing configuration fails safely", async () => {
  const response = await onRequestGet({ env: {} });
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { error: "暫時無法取得網站資料。" });
  assert.equal(response.headers.get("cache-control"), "no-store");
});
test("The API reads exactly the four configured ranges using read-only OAuth", async () => {
  if (!globalThis.crypto) Object.defineProperty(globalThis, "crypto", { value: webcrypto });
  const key = await webcrypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048,
    publicExponent: new Uint8Array([1,0,1]), hash: "SHA-256" }, true, ["sign","verify"]);
  const bytes = await webcrypto.subtle.exportKey("pkcs8",key.privateKey);
  const previousFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (input, options) => {
    calls++;
    const url = new URL(input);
    if (url.hostname === "oauth2.googleapis.com") {
      const assertion = options.body.get("assertion");
      const claims = JSON.parse(Buffer.from(assertion.split(".")[1],"base64url").toString());
      assert.equal(claims.scope, "https://www.googleapis.com/auth/spreadsheets.readonly");
      return Response.json({ access_token: "mock-token", expires_in: 3600 });
    }
    assert.equal(url.hostname, "sheets.googleapis.com");
    assert.deepEqual(url.searchParams.getAll("ranges"), ["'最新消息'!A1:B","'成員名單'!A1:H","'例行會議'!A1:E","'論文發表'!A1:F"]);
    assert.equal(options.headers.authorization, "Bearer mock-token");
    return Response.json({ valueRanges: fixture() });
  };
  try {
    const result = await onRequestGet({ env: {
      GOOGLE_SPREADSHEET_ID:"test-sheet",
      GOOGLE_SERVICE_ACCOUNT_EMAIL:"test@example.invalid",
      GOOGLE_PRIVATE_KEY:Buffer.from(bytes).toString("base64"),
    } });
    assert.equal(result.status, 200);
    assert.equal((await result.json()).source, "google-sheets");
    assert.equal(calls, 2);
  } finally { globalThis.fetch = previousFetch; }
});
