# 專案技術棧（TechStack）

> 本專案：**灰燼行者（game-diablo）** — 豎屏第一人稱、中古世紀暗黑漫畫風放置地牢（純網頁版）。  
> 更新日期：2026-12-15

---

## 1. 核心執行環境與建置工具

| 項目 | 技術 / 套件 | 版本 | 用途說明 |
| :--- | :--- | :--- | :--- |
| **建置工具** | Vite | `^6.3.5`（實測 `6.4.6`） | 開發伺服器（HMR）、生產環境打包（`manualChunks` 拆包，`base: './'` 相容靜態子路徑部署） |
| **前端框架** | React / React DOM | `^19.1.0` | 宣告式 UI、條件渲染抽屜與 9:16 豎屏介面 |
| **程式語言** | TypeScript | `~5.8.3` | 嚴格型別檢查（`tsc -b && vite build`，`strict: true`） |
| **Vite React 插件** | `@vitejs/plugin-react` | `^4.4.1` | JSX 轉換與 Fast Refresh |
| **執行環境** | Node.js | `v24.21.0` | 建置與原生 TS 測試執行 |
| **單元測試** | Node.js Native Test Runner (`node:test`) | 內建 | 零額外測試框架依賴，以 `--experimental-strip-types` 直接執行 `src/**/*.test.ts` 純邏輯單元測試 |

---

## 2. 狀態管理、資料驗證與持久化

| 項目 | 技術 / 套件 | 版本 | 用途說明 |
| :--- | :--- | :--- | :--- |
| **狀態管理** | Zustand | `^5.0.5` | 單一全域 Store 管理遊戲進度、戰鬥狀態、頁籤與 `requestAnimationFrame` 主迴圈派發 |
| **Schema 與型別推導** | Zod | `^3.25.0` | 單一真實來源：定義裝備、詞綴、武器視覺變體等 Schema 並推導 TypeScript 型別 |
| **本地持久化** | `idb-keyval` | `^6.2.1` | 瀏覽器端 IndexedDB 自動暫存（每 5 秒）與還原，支援零後端離線運作與最多 8 小時離線收益計算 |

---

## 3. 2.5D 渲染、動畫與暗黑漫畫視覺

| 項目 | 技術 | 用途說明 |
| :--- | :--- | :--- |
| **2.5D 視差推進場景** | HTML5 Canvas 2D API | 繪製透視道路、兩側視差環境物件（枯樹/墓碑/鐵牢石柱）、里程碑地標（吊刑絞架/黑鐵城門/斷裂石橋）、日夜與火把暗角漸層 |
| **敵人可動動畫（折衷方案）** | 模組化 SVG 分層骨架 + CSS Transform | 一般人類/野獸：`layered_rig`（獨立頭/軀幹/手臂/武器擺動、前搖紅光）；Boss：`live2d_boss`（類 Live2D 立體微轉/呼吸/披風視差，預留未來替換 Cubism Web SDK / Spine Web Player） |
| **第一人稱雙手系統** | 模組化 SVG + 狀態驅動 CSS | 6 種基礎武器骨架（單手劍/斧/錘/盾/法杖/雙手大劍）+ 副手短刃/火把，透過顏色、發光、符文層級與掛件變化做階級差異；8 字形走路晃動、盾裂紋與武器發紅 |
| **暗黑漫畫後期效果** | 純 CSS（`comic.css`） | 網點疊加（Halftone radial-gradient）、墨水暗角（Vignette）、邊緣血跡、純黑白高反差閃幀（Impact Frame）、斜體粗描邊擬聲詞飄字、斜切兩半死亡效果 |
| **UI 圖示庫** | `lucide-react` | `^0.511.0` — 輕量向量介面圖示（裝備、天賦、技能、資源、頁籤） |

---

## 4. 專案架構設計模式（三層單向依賴）

1. **`src/core/`（純資料與公式層）**
   - 零 React / DOM / 儲存層依賴，可直接由 `node:test` 高速驗證。
   - 包含 `types.ts`、`loot.ts`、`enemies.ts`、`talents.ts`、`math.ts`、`core.test.ts`。
2. **`src/engine/`（純邏輯與持久化層）**
   - `gameEngine.ts`：純邏輯引擎（`stepGame`、`manualParryOrStrike`、`useSkill`、`chooseNodeEvent`、`equipItem`、`salvageItem`、`upgradeTalent`、`reincarnateRun`、`applyOfflineProgress`）。
   - `save.ts`：`idb-keyval` 本地讀寫封裝。
3. **`src/store/`、`src/renderer/`、`src/ui/`（串接與表現層）**
   - `useGameStore.ts`：Zustand Store 串接引擎與 UI。
   - `renderer/`：`EnvironmentCanvas.tsx`、`EnemyRig.tsx`、`FirstPersonHands.tsx`。
   - `ui/`：`GearDrawer.tsx`、`TalentDrawer.tsx`、`CampDrawer.tsx`。

---

## 5. 建置拆包策略與常用指令

- **拆包（`vite.config.ts`）**：`manualChunks` 獨立拆分 `vendor`（`react`、`react-dom`、`zustand`、`zod`）與 `icons`（`lucide-react`）。
- **實測建置產物（`dist/`）**：
  - `dist/index.html` `0.71 kB`（gzip `0.43 kB`）
  - `dist/assets/index-Bnm9Nize.css` `12.84 kB`（gzip `3.45 kB`）
  - `dist/assets/vendor-gKtywxMe.js` `4.80 kB`（gzip `1.87 kB`）
  - `dist/assets/icons-OoJ8wHCa.js` `17.40 kB`（gzip `5.70 kB`）
  - `dist/assets/index-ZXflFfCK.js` `270.11 kB`（gzip `85.78 kB`）
- **常用指令**：
  - `npm run dev`：啟動本地開發伺服器
  - `npm test`：執行 `node --experimental-strip-types --test "src/**/*.test.ts"` 單元測試（目前 6/6 通過）
  - `npm run build`：`tsc -b && vite build` 型別檢查與生產建置
  - `npm run preview`：預覽打包後靜態檔案

---

## 6. 預留擴充方向（尚未安裝）

- **進階動畫 SDK**：`EnemyRig.tsx` 已隔離 `animMode`（`layered_rig` / `live2d_boss`），未來可直接接入 **Live2D Cubism Web SDK**（Boss）與 **Spine Web Player**（雜兵/野獸）。
- **手機封裝**：純靜態網頁產物可直接透過 **Capacitor** 打包為 iOS / Android App。
- **音效系統**：可新增零依賴 Web Audio API 程序化音效模組（揮砍、格擋 `CLANG!`、掉落光柱叮聲）。
- **雲端與排行榜**：若未來需要雲端存檔與防作弊排行榜，可沿用 `@supabase/supabase-js` + Anonymous Auth + RLS + `SECURITY DEFINER` RPC 模式，未設定環境變數時維持本地 `idb-keyval` 優雅降級。
