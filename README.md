# 你知不知道，台灣人有多會吃藥？

111–114 年臺灣健保藥品申報量互動儀表板。

[開啟網站](https://yulingliuheyheyhey.github.io/how-much-medicine-does-taiwan-take/)

## 內容

- 各年度 ATC 1、3、5 碼分類與點選篩選
- 全部、男性、女性申報量及男女比較
- ATC 3 碼與藥商、藥商與 ATC 5 碼
- 四年 ATC、藥商與性別堆疊區域趨勢圖
- ATC 3 碼 × 性別 × 藥商沖積圖
- 互動式入口及瀏覽器記憶「不再顯示」
- 依分類開啟健保署最新版給付規定

## 資料來源與統計方式

[政府資料開放平臺－健保藥品申報量](https://data.gov.tw/dataset/22131)，提供機關為衛生福利部中央健康保險署。

資料以藥品代碼合併健保藥品品項的藥商與 ATC 資料，使用「含包裹支付的醫令量」合計、男性及女性欄位。ATC 五碼圖依英文分類名稱合併，同名分類可能涵蓋不同 ATC 碼。申報量包含不同劑型與單位，不能直接視為每人吞服藥錠數。

年度合計為 111 年 18,968,335,946.6、112 年 20,303,807,880.6、113 年 21,116,737,960.2、114 年 21,596,975,537.5。

## 本機查看

需要 Python 3。在專案目錄執行：

```sh
python3 -m http.server 8000
```

用瀏覽器開啟 http://localhost:8000 。本機靜態伺服器可操作圖表。給付規定下載的 /rules-download/ 路由需下述 Worker。

## 完整部署

使用 Cloudflare Workers，先建置，再依 Cloudflare CLI 的帳號登入流程部署：

```sh
python3 build-worker.py
npx wrangler deploy
```

worker.js 在點選給付規定下載時，即時解析健保署官方章節頁並重新導向當下檔案；若官方頁無法讀取，導向官方目錄。外部網站變更結構時可能需要調整解析規則。

## 檔案

index.html、style.css、dashboard.js 為主要介面。intro.js 為入口，alluvial.js 為沖積圖。各 *data.js 包含供圖表使用的彙整資料。worker.js 提供即時下載路由，build-worker.py 打包靜態資源與 Worker。
