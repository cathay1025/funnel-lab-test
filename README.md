# 個人品牌漏斗實驗室｜公開測試版

**[直接開啟測試網站](https://cathay1025.github.io/funnel-lab-test/)** · [操作說明](https://cathay1025.github.io/funnel-lab-test/testing.html) · [回報問題](https://github.com/cathay1025/funnel-lab-test/issues/new)

給朋友與同事測試核心畫布功能。免登入，各瀏覽器使用獨立 localStorage，沒有正式會員資料、雲端帳號或服務端密鑰。

可測：七個模板、專案與情境、拖拉／連線／縮放、三種活動、四種通知、通知改綁、流程表、時間表、試算、匯出與備份。

不包含：LINE 登入、會員審核與期限、跨裝置雲端同步、後台輔導、實際訊息或付款。測試者需要把畫布交回時，請下載 JSON 備份後私下提供。不要清除瀏覽器網站資料，清除後無法從伺服器恢復。

## 本機開發

使用 Node.js 24。

```sh
npm ci
npm run dev
npm test
npm run build
```

產物在 `docs/`；GitHub Pages 使用 main 分支的 `/docs`。更新原始碼後重新 build，將原始碼與 docs 一起提交。此分支只包含前端與模擬引擎，不連接正式網站 API。

## 保存與隱私

- 資料只保存在目前瀏覽器的此網站來源下。同一台裝置共用同一個瀏覽器設定檔，也會共用測試資料；若多人共用電腦，請分別使用瀏覽器設定檔。
- 多分頁保存使用 Web Locks 與版本檢查，偵測過期編輯時先提示備份。
- 所有通知只做規劃與成本試算。
