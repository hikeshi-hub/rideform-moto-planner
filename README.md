# RIDEFORM 馭風車庫 — 摩托車買賣改裝規劃網站

純靜態網站（vanilla HTML/CSS/JS，無建置步驟），適合部署到 GitHub Pages。
品牌「RIDEFORM 馭風車庫」為範例佔位名稱，可自行更換。

## 功能

- **購車需求規劃器**：預算、駕照級距（普通／大型重機）、用途、經驗、風格、油／電偏好，
  即時推薦車款並試算月付與首年持有成本。
- **車款探索**：依類型與預算篩選 11 類車款（速克達、街車、跑車、多功能、復古、電動），
  含真實照片、規格與指示價格，可加入預算規劃。
- **改裝風格擬定**：Café Racer、Scrambler、Streetfighter、Touring、日系街車、Minimal 六種風格，
  勾選 8 類改裝項目即時估價，自動排成安全→性能→風格三階段，並附台灣合法性提醒。
- **預算分配總覽**：車款＋改裝＋裝備＋首年稅費保險的比例圖與總額，
  可複製摘要、列印／存 PDF，計畫自動存於 localStorage。
- **賣車估價（示範表單）**：依年份、里程、車況粗估收購區間，資料僅存瀏覽器、不外傳。
- 買車流程、驗車／保固／分期／舊換新賣點、FAQ、SEO meta、響應式版面。

## 檔案結構

```
index.html
assets/
  css/styles.css
  js/app.js          # 車款/改裝資料與全部互動邏輯
  images/            # 已下載驗證的照片副本（部署版以遠端 URL 載入，見 SOURCES.md）
SOURCES.md           # 照片來源與授權提醒
README.md
```

> 圖片說明：部署版本引用遠端圖片 URL（因部署管線僅支援文字檔）。
> 若改以一般 git push 部署，可把 `index.html` / `app.js` 中的遠端 URL
> 換成本地相對路徑 `assets/images/<檔名>`，本地副本已備妥。

## 本地執行

```bash
cd motorcycle-site
python3 -m http.server 8000
# 開啟 http://localhost:8000
```

或直接用瀏覽器開啟 `index.html`（localStorage 功能在 file:// 下可能受限，建議用上方伺服器方式）。

## 部署到 GitHub Pages

1. 建立公開 repo，將本目錄所有檔案推上 `main` 分支。
2. Repo → Settings → Pages → Source 選 `Deploy from a branch`，分支 `main`、目錄 `/ (root)`。
3. 等待約 1 分鐘，網站會出現在 `https://<你的帳號>.github.io/<repo 名稱>/`。

## 上線前請替換的佔位內容

- [ ] 品牌名稱「RIDEFORM 馭風車庫」與 Logo 字標
- [ ] 頁尾聯絡資訊：地址、電話、LINE、營業時間
- [ ] 信任指標（檢測項數、鑑賞期、保固）改為店家真實方案
- [ ] 車款價格／規格改為實際庫存與售價（`assets/js/data.js` 的 `DEFAULT_BIKES` 陣列，或用示範後台修改）
- [ ] 改裝項目價格改為店家實際報價（`DEFAULT_PARTS` 陣列，或用示範後台修改）
- [ ] 賣車估價表單接上正式後端或 LINE 官方帳號（目前為前端示範）
- [ ] 照片授權確認（見 `SOURCES.md`），或換成自有照片
- [ ] 加入 Google Analytics / Meta Pixel 等行銷追蹤（如需要）

## 示範後台（admin.html）

頁尾「後台登入」或直接開啟 `admin.html`，以管理者帳號密碼登入（密碼以 SHA-256 雜湊比對，程式碼不存明文）。
可管理車款、改裝項目（新增／編輯／刪除／上下架）、查看賣車詢問、匯出／匯入 JSON 備份、重設預設資料。
修改存於瀏覽器 localStorage（`rideform_admin_data_v1`），前台在同一瀏覽器讀取覆寫；
**這不是真正的安全後台**，換裝置或清除瀏覽器資料後修改會消失，正式營運請改用伺服器＋資料庫的真後台。

## 注意

本站價格、月付、持有成本與估價皆為指示試算，不構成要約或投資／法律建議；
改裝法規以交通部公路局與監理機關最新公告為準。
