# TPHC「SQS與安全」大挑戰 · 2026_30

## 更新 GitHub Pages

1. 解壓縮，將壓縮檔內的檔案放入現有 GitHub Pages 的發佈資料夾。當中的 `index.html` 應與 `.nojekyll` 同層，`audio` 則保留為子資料夾。
2. 提交修改至現有發佈分支。若尚未設定 GitHub Pages，可在 Settings → Pages 揀選 Deploy from a branch，再揀分支及相應的資料夾。
3. 待 GitHub 完成部署後，重新載入遊戲，頁尾應顯示 2026_30。

## 更新題庫

本版包含各題庫原題，以及匯出時網站已儲存的 213 筆題目修改。遊戲會讀取 `question-edits.json` 的 `edits` 欄位並套用到原題。可在 ChatGPT Sites 的「題庫管理」更新題目，按「匯出修改」，用新匯出的 JSON 物件替換該欄位，然後提交。

GitHub Pages 版以靜態網頁運作。題庫管理及密碼驗證繼續在原有 ChatGPT Sites 使用，修改後可用上述方式更新 GitHub Pages。這個壓縮檔只包含遊戲所需的資料，職員號碼及成績在遊戲期間由瀏覽器處理，分享成績圖片由玩家操作。GitHub Pages 發佈後，能瀏覽網站的人都可以讀取網頁的題目及答案資料。

在電腦預覽時，請用 HTTP 伺服器開啟網站，例如在解壓資料夾執行 `python -m http.server 8000`，再瀏覽 `http://localhost:8000/`。
