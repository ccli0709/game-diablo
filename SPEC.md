# 灰燼行者（game-diablo）專案規格書 SPEC

> 版本：v0.2.0（無限輪迴打寶循環＋完整系統）  
> 更新日期：2026-12-19

---

## 1. 核心設計理念：無限輪迴升級・打寶循環

本遊戲以 **「無限輪迴 × 高風險打寶 × 永久累積」** 為核心驅動力：

```text
[持續推進打怪掉寶] ──▶ [自動裝備/分解/鎖定核心裝]
         │                             │
         ▼                             ▼
[遇強敵/Boss 力竭死亡] ◀── [傳奇/套裝登記至裝備收藏簿]
         │
         ├──▶ 1. 結算本輪靈魂 ──▶ 升級永久營火天賦
         ├──▶ 2. 裝備大洗牌（未鎖定裝備全部消失，僅保留最多 5 項鎖定裝）
         └──▶ 3. 保留收藏簿 1/5 永久屬性與套裝/傳奇能力
                      │
                      ▼
            [以更強基礎展開下一輪迴 (#cycle+1)]
```

- **為什麼要死亡噴裝＋只留 5 項鎖定＋收藏簿？**
  - **製造打寶張力**：每次輪迴不是單調數值堆疊，玩家必須取捨「哪 5 件核心裝備要鎖定帶進下一輪」。
  - **解決重複廢裝痛點**：打到不缺的傳奇/套裝可登記進 **裝備收藏簿**，永久取得該裝備與套裝能力的 **1/5（20%）**，讓每一次掉落都有長期價值。
  - **配合放置便利性**：支援 **自動裝備（戰力優先 / 套裝優先）** 與 **同步五階的自動分解**，掛機不卡包。

---

## 2. 版面與美術風格

### 2.1 9:16 豎屏版面切分
- **頂欄（`8%`）**：環境徽章、前進距離（m）與層數、金幣、靈魂（含本輪待結算）、桌面後台切換入口。
- **主戰場（`70%`）**：2.5D 視差推進通道、里程碑地標、5 層可動像素敵人、頭頂血條與前搖警告、掉落光柱、漫畫飄字、玩家 HP/架勢條、分岔路事件與輪迴遮罩，**第一人稱雙手直接透明疊加在最下方前景**。
- **技能快捷欄（`12%`）**：由左至右為 **盾牌（鐵壁格擋）→ 血瓶 → 攻擊（裂魂斬）**。
- **底部頁籤（`10%`）**：`征途` / `裝備` / `天賦` / `營地`。

### 2.2 美術方向：暗黑中古世紀 Q 版像素 × 暗黑漫畫後期
- **角色與武器貼圖**：採用 Q 版方頭大盔、短身短腿、1px 純黑描邊、`crispEdges` 銳利像素風格（[pixelSprites.ts](file:///d:/Repositories/game-diablo/src/renderer/pixelSprites.ts)、[pixelWeapons.ts](file:///d:/Repositories/game-diablo/src/renderer/pixelWeapons.ts)）。
- **漫畫後期疊加**：Halftone 網點、墨水暗角（Vignette）、邊緣血跡、純黑白高反差閃幀（Impact Frame）、斜體粗描邊擬聲詞飄字、死亡斜切兩半演出（[comic.css](file:///d:/Repositories/game-diablo/src/styles/comic.css)）。

---

## 3. 核心系統進度總覽

### 3.1 2.5D 推進、里程碑地標與環境漸變
- 實作檔案：[EnvironmentCanvas.tsx](file:///d:/Repositories/game-diablo/src/renderer/EnvironmentCanvas.tsx)、[enemies.ts](file:///d:/Repositories/game-diablo/src/core/enemies.ts)
- **三大環境循環漸變（每 150m 切換）**：`黃昏林地` → `黑夜墓地` → `地下鐵牢`（越深越暗，提升火把/驅邪收益）。
- **里程碑地標（每 100m 出現）**：`吊刑絞架` → `黑鐵城門` → `斷裂石橋` 依序從遠方放大穿過鏡頭。

### 3.2 敵人系統（5 層獨立可動結構・類 Live2D 視差）
- 實作檔案：[EnemyRig.tsx](file:///d:/Repositories/game-diablo/src/renderer/EnemyRig.tsx)、[pixelSprites.ts](file:///d:/Repositories/game-diablo/src/renderer/pixelSprites.ts)
- **5 層獨立像素結構**：`1.披風/尾`（反向慢速擺動）、`2.身體/腿`（呼吸起伏）、`3.頭部/盔`（Boss 獨立微轉＋俯仰視差＋前搖紅眼）、`4.左盾/爪`（抵擋晃動）、`5.右武/攻`（前搖高舉蓄力）。
- **敵人分類**：人類（荒野劫匪/掘墓亡兵/鐵牢獄卒）、野獸（飢餓灰狼/食腐惡犬/地窖巨鼠）、Boss（每 8 殺遭遇：懺悔黑騎士、哭嚎典獄長）。

### 3.3 第一人稱雙手區與 9 欄裝備分類
- 實作檔案：[FirstPersonHands.tsx](file:///d:/Repositories/game-diablo/src/renderer/FirstPersonHands.tsx)
- **9 種裝備欄位**：
  - 武器類：`mainHand`（主武器：單手劍/斧/錘，或雙手大劍/巨斧/巨錘/長戟/法杖）
  - 副手類：`offHand`（盾牌/短刃/火把）
  - 頭部類：`helmet`（頭盔）、`circlet`（頭飾）
  - 防具類：`armor`（盔甲）、`gloves`（手套，品質顏色直接反映在第一人稱像素手套上）、`belt`（腰帶）、`boots`（鞋子）
  - 飾品類：`relic`（遺物）
- **雙手區狀態與互動**：8 字走路晃動、低架勢盾牌像素裂紋、暴擊就緒武器發紅、穿戴狀態列徽章；點擊雙手區可觸發完美格擋（85ms 頓幀＋反擊暴擊）或加速普攻。

### 3.4 Diablo 五階品質、物品等級預算與傳奇/套裝
- 實作檔案：[loot.ts](file:///d:/Repositories/game-diablo/src/core/loot.ts)、[math.ts](file:///d:/Repositories/game-diablo/src/core/math.ts)、[gameEngine.ts](file:///d:/Repositories/game-diablo/src/engine/gameEngine.ts)
- **五階品質**：白色普通（0 詞綴）→ 藍色魔法（1~2 詞綴）→ 黃色稀有（3~4 詞綴）→ 橘色傳奇（3~4 詞綴＋專屬特效）→ 綠色套裝（2~3 詞綴＋2/3 件套裝加成）。
- **物品等級（`ilvl`）詞綴預算**：`ilvl` 越高，基礎屬性與詞綴 Roll 區間越高（顯示 `[min-max]` 預算）。
- **4 種傳奇特效**：`處決之刃`（低血增傷 +40%）、`荊棘聖壁`（格擋反彈 90% 攻）、`餘燼爆裂`（暴擊 35% 火爆）、`血誓`（低血吸血 +8%/攻速 +18%）。
- **2 大套裝**：`鐵誓守衛`（防禦/生命/格擋/暴傷）、`灰燼屠戮者`（攻擊/暴率/流血/流血增傷）。

### 3.5 自動裝備、鎖定機制（上限 5 項）與裝備收藏簿
- 實作檔案：[GearDrawer.tsx](file:///d:/Repositories/game-diablo/src/ui/GearDrawer.tsx)、[gameEngine.ts](file:///d:/Repositories/game-diablo/src/engine/gameEngine.ts)
- **自動裝備**：支援開關與切換 **「戰力優先」** / **「套裝優先」**；掉落先判斷自動裝備，再對換下或未穿的裝備執行自動分解。
- **自動分解同步**：支援全五階（`關閉` / `≤普通` / `≤魔法` / `≤稀有` / `≤傳奇` / `≤套裝`），且**已鎖定裝備絕不自動分解**。
- **鎖定裝備（上限 5 項）**：
  - 涵蓋已裝備與背包共最多鎖定 5 項。
  - 手動販賣/分解已鎖定裝備時，系統跳出警告視窗確認。
  - **死亡重生（輪迴）後未鎖定裝備全部消失，只保留被鎖定的裝備**。
- **裝備收藏簿（永久 1/5 加成）**：
  - `傳奇` 與 `套裝` 可登記進收藏簿（不消耗原裝備，輪迴不消失）。
  - 永久獲得登記裝備基礎屬性的 **1/5（20%）**、傳奇特效強度的 **1/5**，以及套裝登記達 2/3 件時的 **全套加成 1/5**。

### 3.6 營火天賦、輪迴與離線掛機
- 實作檔案：[talents.ts](file:///d:/Repositories/game-diablo/src/core/talents.ts)、[TalentDrawer.tsx](file:///d:/Repositories/game-diablo/src/ui/TalentDrawer.tsx)、[CampDrawer.tsx](file:///d:/Repositories/game-diablo/src/ui/CampDrawer.tsx)
- 6 項永久靈魂天賦（鋼鐵意志、殘酷開鋒、堡壘架勢、聖火油脂、掠奪者、劊子手）。
- 支援**省電黑屏掛機模式**與最長 **8 小時離線收益**（IndexedDB 自動存檔）。

### 3.7 滿版桌面後台管理系統（`#/admin`）
- 實作檔案：[AdminConsole.tsx](file:///d:/Repositories/game-diablo/src/ui/AdminConsole.tsx)、[adminConfig.ts](file:///d:/Repositories/game-diablo/src/core/adminConfig.ts)
- **手機瀏覽器攔截**：行動裝置或視窗寬度 `< 768px` 跳出警告並阻止進入。
- **可編輯內容**：敵人屬性/新增刪除、武器骨架數值/名稱池、全域掉落率、Base64 自訂貼圖覆寫、JSON 匯入匯出、還原預設。
- **5 層拆件匯出**：可匯出「5 層獨立像素分開並排」的 `*_5layers.svg` / `*_5layers.png`，方便依原始尺寸重繪。
- **畫面程式名稱 Debug Overlay**：後台可切換開啟，在遊戲畫面各區塊浮現可點擊複製的檔案路徑標籤，方便開發對焦討論。

---

## 4. 部署與驗證狀態

- **GitHub Pages 自動部署**：已設定 [.github/workflows/deploy.yml](file:///d:/Repositories/game-diablo/.github/workflows/deploy.yml)（`upload-pages-artifact@v4` + `deploy-pages@v4`）與 [.gitignore](file:///d:/Repositories/game-diablo/.gitignore)，搭配 `vite.config.ts` 的 `base: './'` 與 Hash Routing。
- **單元測試（`npm test`）**：**8/8 通過**（涵蓋衍生數值、環境切換、雙手武器、自動分解、自動裝備戰力/套裝優先、鎖定 5 項上限與死亡噴裝保留、收藏簿 1/5 加成、天賦與輪迴）。
- **生產建置（`npm run build`）**：`tsc -b && vite build` 0 錯誤通過（主 bundle gzip `99.76 kB`）。
