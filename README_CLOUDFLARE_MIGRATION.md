# 研究小組網站：Cloudflare Pages + Google Sheets

遷移分支尚未取代 GitHub Pages 正式網站。網站內容唯一正式來源為專用 Google Sheets，GitHub 保存程式、版面及既有 PDF；不再維護 data.js、Notion 同步或定期更新排程。

## 日常管理

試算表共有十張工作表：

- 最新消息：發布日期、消息內容。
- 成員名單：姓名、身分分組、職稱、研究主題、指導教授、研究室、Email、排序、研究顯示標籤。
- 例行會議：會議名稱、固定時間、課程名稱、地點、排序。
- 論文發表：論文標題、發表年份、作者群、期刊或會議、論文連結、狀態。
- 網站設定：項目、內容。
- 研究方向：標題、說明、排序。
- 學習筆記：標題、分類、日期、頁數、檔案連結、署名、排序。
- 資源分類：分類代號、顯示名稱、排序。
- 外部資源：分類代號、名稱、說明、連結、期間、排序。
- 成員分組：分組名稱、排序。

新增內容在對應工作表新增資料列，修改直接編輯儲存格，刪除資料列即可移除內容。排序欄填數字，小到大；空值最後。最新消息依日期倒序，論文依年份分組。網站設定的「項目」名稱與各表的第一列欄名為程式識別鍵，請保留；內容欄可修改。成員分組可自訂，新增成員分組時可在成員分組表設定順序。資源分類以分類代號關聯外部資源，代號使用英文、數字、底線或連字號；notes 為學習筆記分類。新增分類或調整顯示名稱、順序不需改程式。刪除分類會隱藏該分類及其資源。保留有效的網址，筆記日期可用 YYYY.MM.DD 或 YYYY/MM/DD；空白日期可留空。

四份既有 PDF 保留原網址 notes/*.pdf，新增 PDF 可上傳至 Google Drive，授予適合的公開檢視權限後將檔案網址填在學習筆記表。Drive 檔案存取權限必須單獨管理；網站不能替使用者開放文件權限。替換原有 PDF 的檔案連結不需更改 GitHub，既有舊網址仍保留以維持外部連結。

試算表專供公開網站內容使用，不應放入未公開個人或研究資料。試算表本身維持非公開，Cloudflare 只讀取指定欄位，服務帳戶只有 Viewer 權限。網站每次載入讀取最新試算表內容；首頁由 Pages Function 填入搜尋標題、摘要、研究方向、成員、會議、論文、新聞、學習資源及聯絡內容，並提供同一份即時資料給前端。當資料來源不可用，回傳 HTTP 503 並顯示明確錯誤，不顯示過期或已刪除的資料。沒有每日同步、每日重新部署或備用靜態內容檔。

## Cloudflare Pages 設定

使用已建立的 Direct Upload 專案 csrg-tw，部署固定網址不綁 GitHub 儲存庫擁有者。先在遷移分支建置及驗收，正式部署使用 wrangler pages deploy dist --project-name csrg-tw --branch main。正式分支及舊 GitHub Pages 切換順序在驗收後確認。

Framework preset: None。Build command: node scripts/build.mjs。Build output directory: dist。Pages Functions 位於根目錄 functions/。部署僅包含必要網頁資產、PDF、驗證檔及 sitemap，不會把測試、文件或其他原始碼目錄當成靜態網站發布。

環境變數：GOOGLE_SPREADSHEET_ID；Secrets：GOOGLE_SERVICE_ACCOUNT_EMAIL、GOOGLE_PRIVATE_KEY。Google API scope 使用 spreadsheets.readonly。不要將金鑰寫入 GitHub。授權及正式 API 驗證尚待完成。

測試：node --test tests/site-data.test.mjs；node --check main.js；node scripts/build.mjs；wrangler pages dev dist。正式驗收需確認實際 API 回傳 source=google-sheets，測試修改試算表、增刪資料、調整順序以及頁面與 PDF。沒有 credentials 時預期 HTTP 503。

## Google 搜尋銜接

保留現有 GitHub Pages main 及驗證檔。遷移分支的 canonical 及 sitemap 已指向 csrg-tw.pages.dev，仍保留 noindex，待正式資料授權及驗收成功才移除 noindex 並驗證 Search Console。舊站首頁保留立即 meta refresh 轉址，舊 PDF 連結保留；不得先關閉舊站。提交新 sitemap 並監控收錄。Google 搜尋正式切換尚未執行。

## 搜尋與分享設定

網站設定工作表可管理搜尋標題、搜尋網站名稱、搜尋網站別名、社群分享標題、社群分享摘要、社群分享圖片網址。未填寫的選填欄使用原網站名稱／介紹；分享圖片留空時不輸出圖片標記。網站名稱和 Organization 結構化資料、canonical、Open Graph 與 favicon 由 Pages 產生。預定正式網址為 https://csrg-tw.pages.dev/；目前遷移分支仍禁止搜尋收錄，須完成正式網站授權及驗收後才移除正式站 noindex。Google 實際搜尋結果由其系統決定。

各主要區塊使用獨立網址（research、members、meetings、publications、notes、news、join、contact），並保留首頁原有區塊及錨點。建置使用同一 HTML 模板；各子頁的標題、摘要及內容由既有試算表產生，含獨立 canonical 及 WebPage 結構化資料。robots.txt 指向完整 sitemap，驗收前仍統一 noindex。Google Sitelinks 由搜尋演算法選擇，非固定顯示。

## Single-page navigation restoration

The original single-page layout and hash navigation are restored. The homepage still renders the complete public Sheets content on the server, with canonical and structured metadata. Former section URLs redirect to their corresponding homepage anchors; the sitemap lists the homepage only. The temporary noindex remains until the old-site cutover is prepared.

## Search cutover

The canonical single-page site is now indexable; the former GitHub Pages home redirects to it and preserves the original PDF URLs. The original repository and complete commit history are in csrg-tw/cosmic-string-research-group, main. The legacy repository serves only URL continuity. Search Console sitemap submission and actual indexing still need verification.
