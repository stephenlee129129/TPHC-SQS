# 「TPHC SQS」百萬富翁大挑戰

本套件以網站版本 `2026_20` 為基礎。包含六個職系共 96 條現行題目、音樂、圖片、錦囊及成績表。職員號碼由玩家在遊戲輸入並顯示在成績表，可自行截圖保留紀錄。

## 本機試玩

使用 Node.js 24。解壓後，在專案資料夾執行 `npm run dev`，再打開 <http://localhost:4173/>。本機測試版含管理介面，使用測試 PIN `1357`。本機管理頁嘅修改只保留到預覽程式結束，請先匯出所需修改。

## 放上 GitHub

1. 將解壓後嘅檔案提交到 GitHub repository 根目錄，連同 `.github/workflows/pages.yml`。
2. 如需發佈同事遊玩版，前往 **Settings → Pages → Build and deployment → Source**，選 **GitHub Actions**。
3. 前往 **Actions → Publish game to GitHub Pages → Run workflow**，選擇要發佈嘅分支。部署後可到 **Settings → Pages** 查看網址。

你亦可以執行 `npm run build:pages`，在 `dist/pages` 找到可部署嘅檔案。發佈前請確認題庫、圖片及音樂嘅可分享範圍。瀏覽器會下載遊戲題庫及答案資料。

## 更新題庫和管理遊玩資料

`question-edits.json` 已包括匯出時原網站嘅共用題庫修改。日後可從原網站管理介面「匯出修改」，以匯出檔取代 `question-edits.json`，再執行 Pages 發佈流程。

GitHub Pages 提供同事遊玩版。線上題庫管理功能仍由原網站提供。套件保留原本管理介面及 Worker 原始碼供本機開發，外部主機如需部署線上管理功能，須另行接駁登入驗證及持久儲存。此版本沒有遊玩紀錄資料庫，職員號碼只在瀏覽器用於遊戲及成績表。

參考 [GitHub Pages 自訂發佈流程](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。
