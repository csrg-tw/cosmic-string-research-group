# Cloudflare Pages / Google Sheets 遷移

目前分支是遷移測試版本，尚未取代 GitHub Pages 正式網站。
原本的網站外觀、研究方向、招生、聯絡、學習資源及四份 PDF 不變。

## 資料來源

四張 Google Sheets 工作表的欄位：

- 最新消息：發布日期、消息內容。
- 成員名單：姓名、身分分組、職稱、研究主題、指導教授、研究室、Email、排序。
- 例行會議：會議名稱、固定時間、課程名稱、地點、排序。
- 論文發表：論文標題、發表年份、作者群、期刊或會議、論文連結、狀態。

此試算表專供網站公開內容使用。上述工作表的資料會透過網站 API 顯示，不應放入未公開的個人或研究資料。試算表本身維持非公開，Cloudflare 使用僅供讀取的 Google Sheets 服務帳戶。不要在 GitHub 儲存私密金鑰、Google 憑證或正式試算表 ID。

建立資料時以現行 GitHub Pages 的資料為準：7 則消息、5 位成員、2 項會議、1 筆準備中的論文。Notion 有較舊的消息及部分不同的成員研究描述、會議排序；不自動覆蓋現在的公開內容。Notion 原始資料未刪除。

網站先以 data.js 渲染原有資料，再於每次載入呼叫 api/site-data 取得即時資料。若 API 或 Google Sheets 暫時不可用，保留現有快照並在頁尾標明資料暫用既有版本。沒有每日排程、沒有背景部署工作。

## Cloudflare Pages 設定

建議使用 Git integration，連接本 GitHub 組織的儲存庫。遷移分支先做預覽，正式分支及發布順序在驗收後確認。不先建立無法改成 Git integration 的 Direct Upload 專案。

Framework preset: None；不需 build command；輸出目錄需包含 index.html、main.js、data.js、style.css、notes/ 和 _headers。Pages Functions 位於儲存庫根目錄 functions/。

部署環境需要 GOOGLE_SPREADSHEET_ID（專用試算表 ID）及 GOOGLE_SERVICE_ACCOUNT_EMAIL、GOOGLE_PRIVATE_KEY（Secret）。服務帳戶只需對該試算表有 Viewer 權限，API scope 為 spreadsheets.readonly。不得重新使用或改動其他網站憑證，除非經確認。

本地測試：node --test tests/site-data.test.mjs；node --check main.js。
驗收時需確認實際 API 回傳 source=google-sheets，不能將 data.js 的備援畫面誤當成串接成功。

## Google 搜尋遷移順序

1. 保持原 GitHub Pages main 與既有驗證檔、sitemap、canonical 不變。
2. 新 Cloudflare 預覽保留舊 canonical，_headers 加上 X-Robots-Tag: noindex，防止提前建立新索引。
3. 在正式網址確定、Google Sheets 實際串接成功、網頁與 PDF 驗收後，才更新新站 canonical 及 sitemap；移除靜態網站的 noindex。資料 API 保持 noindex。
4. 確認 Google Search Console 的新舊網址驗證。保留舊網址作為遷移入口；GitHub Pages 無法自由設定伺服器端永久轉址，首頁可使用立即 meta refresh。保留舊 PDF 供既有連結正常使用，並核對新 PDF 網址。
5. 提交新 sitemap、監控索引及舊網址的存取。不要先關閉 GitHub Pages 或移除原本的搜尋驗證。

正式切換前須確認 GitHub Pages 與 Cloudflare Pages 的正式分支安排，以免合併遷移分支時意外使舊站停用。
