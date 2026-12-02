# Bebras 成績查詢系統（GitHub Pages + Supabase）

## 專案內容
- `index.html`：學生查詢介面，可部署到 GitHub Pages。
- `supabase/schema.sql`：資料表與 RLS 設定。
- `supabase/functions/lookup/index.ts`：伺服器端驗證學號／密碼，只回傳姓名、分數、PR。
- `tools/hash-passwords.mjs`：將匯入資料中的密碼轉成 PBKDF2 雜湊值。

## 安全提醒
1. 不要把原始 Excel、學生名單、明碼密碼、Supabase Service Role Key 上傳到 GitHub。
2. GitHub Pages 是公開靜態網站；不能把密碼或完整成績資料寫在 HTML/JavaScript。
3. 學生初始密碼若過於簡單，建議首次登入後更換；不要使用身分證字號、生日等容易猜測的資料。
4. 上線前請先取得校方授權，確認學生個資保存、使用及刪除規範。
5. Edge Function 可再加上速率限制、失敗次數鎖定及校內可用範圍限制；正式上線建議啟用。

## A. 建立 Supabase
1. 建立 Supabase 專案。
2. 開啟 SQL Editor，執行 `supabase/schema.sql`。
3. 在專案根目錄安裝 Supabase CLI，登入並連結專案。
4. 設定 Edge Function 的伺服器環境變數：
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   Service Role Key 只能設定在 Supabase 伺服器端，絕不可放進 `index.html`。
5. 部署函式 `lookup`。依 Supabase CLI 文件完成登入、link 與 deploy。

## B. 整理學生資料
原始 Excel 欄位可對應如下：
- 學號 -> `student_id`
- 姓名 -> `student_name`
- 分數 -> `score`
- 全國PR值 -> `national_pr`
- 密碼 -> 僅用於產生雜湊值，不可直接匯入

先將資料整理成 UTF-8 CSV，欄位標題必須是：
`student_id,student_name,score,national_pr,password`

在本機執行：
`node tools/hash-passwords.mjs students.csv students_secure.csv`

將產生的 `students_secure.csv` 透過 Supabase Table Editor 匯入 `bebras_students`。匯入後，安全刪除含明碼密碼的 CSV。不要將任何學生資料檔提交到 Git。

## C. 設定前端
開啟 `index.html`，將：
`https://YOUR_PROJECT_REF.supabase.co/functions/v1/lookup`
換成 Supabase 專案實際的 Edge Function URL。

## D. 部署 GitHub Pages
1. 建立新的 GitHub Repository。
2. 上傳 `index.html`（以及非機密說明文件）。
3. Repository Settings -> Pages。
4. Source 選擇 `Deploy from a branch`，選擇 `main` / `root`，儲存。
5. 等待 GitHub Pages 部署完成，使用顯示的網址測試。

## E. 上線前測試清單
- 正確學號與密碼只能查到該名學生資料。
- 錯誤密碼不會顯示姓名、分數或 PR。
- 不存在的學號與錯誤密碼顯示相同訊息。
- 手機與電腦版均可正常使用。
- 確認 GitHub Repository 沒有任何學生個資、密碼或金鑰。
- 設定資料保存期限及承辦教師聯絡方式。

> 注意：本專案提供可部署的前後端範本。Supabase 專案建立、資料匯入、Function 部署與 GitHub Pages 設定仍需依步驟完成，不能只上傳 HTML 就安全地提供真實成績查詢。
