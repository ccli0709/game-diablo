# 灰燼行者（game-diablo）專案規格書 SPEC

> 版本：v0.1.0（MVP 可玩垂直切片＋全系統骨架）  
> 更新日期：2026-12-15

---

## 1. 遊戲定位

- **平台與版面**：手機豎屏優先（9:16，最大寬度 `430px` 置中顯示），純網頁即開即玩。
- **視角與題材**：第一人稱視角、中古世紀暗黑奇幻。
- **美術風格**：偏暗黑漫畫風格（*Darkest Dungeon* / *Hellboy* / 粗墨線高反差方向），低飽和黑/灰/褐基底搭配高飽和血紅、聖火橘、稀有度強調色。
- **核心體驗**：**80% 自動放置推進 + 20% 高回報主動介入**。主角持續向前行走，每次遭遇一名敵人（人類、野獸、Boss），畫面底部常駐第一人稱雙手與所持裝備。

---

## 2. 9:16 豎屏版面切分

| 區塊 | 高度比例 | 主要內容 |
| :--- | :---: | :--- |
| **頂欄** | `8%` | 當前環境徽章、前進距離（m）與層數、金幣、靈魂（含本輪待結算） |
| **主戰場** | `52%` | 2.5D 透視推進通道、里程碑地標、可動敵人、頭頂血條與前搖警告、掉落光柱、漫畫飄字、玩家 HP/架勢條、分岔路事件與輪迴遮罩 |
| **第一人稱雙手區** | `18%` | 左手副裝備（盾/火把/短刃）＋右手主武器（或雙手大劍置中），點擊觸發完美格擋或加速揮擊 |
| **技能快捷欄** | `12%` | 裂魂斬、鐵壁格擋、血瓶（含次數與冷卻遮罩，預設可自動施放） |
| **底部頁籤** | `10%` | `征途` / `裝備` / `天賦` / `營地` |

---

## 3. 核心系統說明

### 3.1 2.5D 推進、里程碑地標與環境漸變
- 實作檔案：[EnvironmentCanvas.tsx](file:///d:/Repositories/game-diablo/src/renderer/EnvironmentCanvas.tsx)、[enemies.ts](file:///d:/Repositories/game-diablo/src/core/enemies.ts)
- **透視推進**：以 HTML5 Canvas 2D 繪製放射狀石板、加速放大的橫向刻度與兩側視差物件。
- **三大環境循環漸變（每 150m 切換）**：
  1. `黃昏林地`（`dusk_woods`）：枯樹剪影、暖橘血月、低環境暗度 `0.25`
  2. `黑夜墓地`（`night_graveyard`）：墓碑/十字架剪影、冷灰月色、暗度 `0.58`
  3. `地下鐵牢`（`iron_dungeon`）：石柱與壁燈、暗紅氛圍、高暗度 `0.82`（提升火把/驅邪價值）
- **里程碑地標（每 100m 出現）**：`吊刑絞架` → `黑鐵城門` → `斷裂石橋` 依序從遠方放大穿過鏡頭，破除純循環背景的跑步機感。

### 3.2 敵人系統與動畫折衷方案
- 實作檔案：[EnemyRig.tsx](file:///d:/Repositories/game-diablo/src/renderer/EnemyRig.tsx)、[enemies.ts](file:///d:/Repositories/game-diablo/src/core/enemies.ts)
- **敵人分類**：
  - **人類**：荒野劫匪（林地）、掘墓亡兵（墓地）、鐵牢獄卒（鐵牢）
  - **野獸**：飢餓灰狼（林地）、食腐惡犬（墓地）、地窖巨鼠（鐵牢）
  - **Boss（每 8 殺遭遇）**：懺悔黑騎士、哭嚎典獄長
- **動畫折衷架構**：
  - `layered_rig`（一般人類/野獸）：2D 分層 SVG 骨架擺動（頭/軀幹/手臂/武器獨立活動、呼吸與前搖紅光）。
  - `live2d_boss`（Boss）：類 Live2D 立體微轉、視差偏移、披風流動與發光瞳孔，已隔離渲染分支方便未來直接替換為 Live2D Cubism Web SDK。
- **死亡演出**：斜切兩半位移動畫 + 發光刀光線 + 螢幕邊緣血跡 + 漫畫擬聲詞（`擊殺!` / `斬首!`）。

### 3.3 第一人稱雙手與 6 種基礎武器骨架
- 實作檔案：[FirstPersonHands.tsx](file:///d:/Repositories/game-diablo/src/renderer/FirstPersonHands.tsx)、[loot.ts](file:///d:/Repositories/game-diablo/src/core/loot.ts)
- **基礎骨架（共用第一人稱透視，不需每把重畫）**：
  - 主武器：`sword`（單手劍）、`axe`（戰斧）、`mace`（釘頭錘）、`staff`（雙手法杖）、`greatsword`（雙手大劍）
  - 副裝備：`shield`（盾牌）、`dagger`（短刃）、`torch`（火把/聖徽）
- **低成本階級差異化**：透過 `metalTint`、`accentTint`、`glowColor`、發光符文數（`runeTier` 0~3）與小掛件（`skull` / `chain` / `feather` / `seal`）表現稀有度成長。
- **雙手即 UI**：
  - 走路時套用 Lissajous 8 字形晃動。
  - 架勢值低於 `35` 時，盾牌出現明顯**裂紋**。
  - 完美格擋後，主武器**發紅發光**提示「暴擊就緒」。
  - 裝備火把時，火焰持續明滅並擴張戰場暖光半徑。

### 3.4 戰鬥節奏：放置 + 高回報完美格擋
- 實作檔案：[gameEngine.ts](file:///d:/Repositories/game-diablo/src/engine/gameEngine.ts)
- **自動放置**：自動往前走、遭遇敵人急煞交戰、自動普攻、可開關自動技能與自動普通格擋。
- **紅光前搖與完美格擋**：
  - 敵人每次攻擊前進入 `0.70s ~ 1.15s` 的紅光前搖（雙眼/武器泛紅 + `! 點擊格擋 !` 提示）。
  - 玩家手動點擊雙手區（或按下「鐵壁格擋」）：觸發 **85ms 頓幀（Hitstop）**、**純黑白高反差閃幀（Impact Frame）**、螢幕震動、`CLANG! 完美格擋` 漫畫擬聲詞、敵人架勢崩解暈眩 `0.85s`、回复架勢 `22` 並讓下次攻擊**強制暴擊**。
- **路線抉擇節點事件**：每完成 3 場戰鬥，出現 2 個分岔路選項卡片（`殘破血祭壇`、`染血寶箱`、`餘燼營火`、`哭泣石碑`、`遺骸行囊`），由玩家單手選擇。

### 3.5 Diablo 式裝備、詞綴、流派與掉落光柱
- 實作檔案：[loot.ts](file:///d:/Repositories/game-diablo/src/core/loot.ts)、[GearDrawer.tsx](file:///d:/Repositories/game-diablo/src/ui/GearDrawer.tsx)
- **4 階稀有度**：破舊（`normal`）→ 魔法（`magic`）→ 稀有（`rare`）→ 暗金（`legendary`），對應不同詞綴數量（0 / 1 / 2 / 3）。
- **詞綴池**：攻擊力、傷害%、生命、防禦、暴擊率、暴傷、格擋減傷、攻速、流血 DPS、驅邪火傷%、吸血%、靈魂加成%。
- **雙手流派偵測**：
  - `誓約盾反流`（主手 + 盾）：格擋 +18%、暴擊 +2%
  - `雙持流血流`（單手 + 短刃）：攻速 +28%、暴擊 +8%
  - `巨刃破甲流`（雙手大劍）：傷害 +22%、暴擊 +6%
  - `聖火驅邪流`（主手 + 火把）：火傷 +30%、格擋 +6%、傷害 +8%
  - `深淵秘法流`（法杖）：火傷 +25%、暴擊 +10%、傷害 +15%
- **暗黑掉落光柱**：魔法以上裝備掉落時顯示垂直色光光柱與裝備名稱。
- **自動分解**：可設定 `關閉` / `≤破舊` / `≤魔法` / `≤稀有`，低於等於門檻且戰力不超過已裝備欄位的掉落會自動轉成金幣。

### 3.6 死後輪迴、營火天賦與省電掛機
- 實作檔案：[talents.ts](file:///d:/Repositories/game-diablo/src/core/talents.ts)、[TalentDrawer.tsx](file:///d:/Repositories/game-diablo/src/ui/TalentDrawer.tsx)、[CampDrawer.tsx](file:///d:/Repositories/game-diablo/src/ui/CampDrawer.tsx)
- **死後輪迴**：死亡時將本輪 `pendingSouls` 結算入永久 `souls`，玩家可先點天賦再展開下一輪迴（`cycle + 1`），保留所有已購天賦與裝備。
- **6 項永久靈魂天賦**：鋼鐵意志（HP）、殘酷開鋒（傷害）、堡壘架勢（格擋）、聖火油脂（火傷）、掠奪者（金幣/靈魂）、劊子手（暴擊/暴傷）。
- **省電黑屏掛機模式**：營地內可切換，畫面僅留極簡進度與血條，點擊螢幕任意處喚醒。
- **離線收益**：依 `lastSavedAt` 自動計算離線推進距離、金幣與靈魂（門檻 30 秒，上限 8 小時）。

---

## 4. 檔案結構總覽

```text
game-diablo/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── TechStack.md
├── SPEC.md
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/
    │   └── comic.css
    ├── core/
    │   ├── types.ts
    │   ├── loot.ts
    │   ├── enemies.ts
    │   ├── talents.ts
    │   ├── math.ts
    │   └── core.test.ts
    ├── engine/
    │   ├── gameEngine.ts
    │   └── save.ts
    ├── store/
    │   └── useGameStore.ts
    ├── renderer/
    │   ├── EnvironmentCanvas.tsx
    │   ├── EnemyRig.tsx
    │   └── FirstPersonHands.tsx
    └── ui/
        ├── GearDrawer.tsx
        ├── TalentDrawer.tsx
        └── CampDrawer.tsx
```

---

## 5. 目前驗證狀態

- **單元測試（`npm test`）**：6/6 通過（涵蓋衍生數值計算、環境生物群系切換、雙手武器卸下副手、自動分解條件、走路遭遇進入戰鬥、天賦升級與輪迴保留）。
- **型別檢查與生產建置（`npm run build`）**：`tsc -b` 0 錯誤，Vite 打包完成（主 bundle gzip `85.78 kB`）。

---

## 6. 建議下一階段迭代

1. **Web Audio 程序化音效**：揮砍、格擋 `CLANG!` 金屬共鳴、暴擊重音、掉落光柱清脆叮聲。
2. **正式美術接入**：將 `EnemyRig.tsx` 的 `live2d_boss` 分支替換為 Cubism SDK，`layered_rig` 替換為 Spine Web Player。
3. **裝備強化 / 詞綴重鑄與鐵匠營地**：消耗金幣消耗品提升暗黑後期循環深度。
4. **Capacitor 打包**：實測手機真機觸控震動回饋（Haptics）與鎖屏背景掛機恢復。
