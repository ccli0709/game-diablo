import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Upload,
  Download,
  Skull,
  Sword,
  Settings2,
  AlertTriangle,
  X,
  Code2,
  Copy,
  Check,
} from 'lucide-react';
import { exportEnemyTexture } from '../core/enemies.ts';
import {
  isMobileBrowser,
  resetAdminConfig,
  saveAdminConfig,
  setRuntimeConfig,
  type AdminConfig,
  type EditableEnemyTemplate,
  type EditableWeaponSkeleton,
} from '../core/adminConfig.ts';
import type { BiomeId, EnemyAnimMode, EnemyCategory, Rarity, WeaponSkeleton, WeaponTemplateKind } from './adminTypes.ts';

interface Props {
  initialConfig: AdminConfig;
  onConfigSaved: (config: AdminConfig) => void;
  onBackToGame: () => void;
}

type AdminSection = 'enemies' | 'weapons' | 'global';

export const AdminConsole: React.FC<Props> = ({
  initialConfig,
  onConfigSaved,
  onBackToGame,
}) => {
  const [config, setConfig] = useState<AdminConfig>(() =>
    structuredClone(initialConfig)
  );
  const [section, setSection] = useState<AdminSection>('enemies');
  const [selectedEnemyId, setSelectedEnemyId] = useState<string>(
    initialConfig.enemies[0]?.id ?? ''
  );
  const [selectedWeaponKey, setSelectedWeaponKey] = useState<WeaponSkeleton>('sword');
  const [toast, setToast] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const toggleCodeOverlay = async () => {
    const nextCfg: AdminConfig = {
      ...config,
      showCodeOverlay: !config.showCodeOverlay,
    };
    setConfig(nextCfg);
    setRuntimeConfig(nextCfg);
    onConfigSaved(nextCfg);
    await saveAdminConfig(nextCfg);
    showToast(
      nextCfg.showCodeOverlay
        ? '已開啟：遊戲畫面將顯示各區塊對應的程式名稱'
        : '已關閉：隱藏遊戲畫面程式名稱標籤'
    );
  };

  const copyText = async (text: string, idKey: string, label = '已複製') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedId(idKey);
    showToast(`${label}：${text}`);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === idKey ? null : cur));
    }, 1500);
  };

  const renderCodeChip = (filePath: string, keyId: string) => (
    <button
      type="button"
      className="code-chip-btn"
      title={`點擊複製路徑：${filePath}`}
      onClick={() => void copyText(filePath, keyId, '已複製程式碼路徑')}
    >
      {copiedId === keyId ? <Check size={12} /> : <Copy size={12} />}
      <span>{filePath}</span>
    </button>
  );

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  // 手機瀏覽器嚴格攔截
  if (isMobileBrowser()) {
    return (
      <div className="admin-mobile-block">
        <AlertTriangle size={48} className="block-icon" />
        <h1>無法在手機瀏覽器開啟後台管理</h1>
        <p>後台管理需要較大的桌面滿版畫面以編輯敵人、裝備屬性與貼圖。請使用電腦版瀏覽器開啟（視窗寬度 ≥ 768px）。</p>
        <button className="adm-btn primary" onClick={onBackToGame}>
          <ArrowLeft size={16} /> 返回遊戲
        </button>
      </div>
    );
  }

  const handleSave = async () => {
    await saveAdminConfig(config);
    setRuntimeConfig(config);
    onConfigSaved(config);
    showToast('已儲存並即時套用至遊戲');
  };

  const handleReset = async () => {
    if (!window.confirm('確定要還原所有敵人、裝備屬性與貼圖為預設值嗎？')) return;
    const def = await resetAdminConfig();
    setConfig(def);
    setRuntimeConfig(def);
    onConfigSaved(def);
    setSelectedEnemyId(def.enemies[0]?.id ?? '');
    showToast('已還原預設設定');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'game-diablo-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AdminConfig;
        if (!Array.isArray(parsed.enemies) || !parsed.weapons) {
          throw new Error('格式不符');
        }
        setConfig(parsed);
        setSelectedEnemyId(parsed.enemies[0]?.id ?? '');
        showToast('已匯入 JSON（記得按「儲存並套用」）');
      } catch {
        window.alert('JSON 檔案格式錯誤，請確認是否為後台匯出的設定檔。');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const readImageAsDataUrl = (file: File, onDone: (dataUrl: string) => void) => {
    if (file.size > 1.5 * 1024 * 1024) {
      window.alert('圖片建議小於 1.5MB，避免佔滿本地 IndexedDB 空間。');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onDone(String(reader.result));
    reader.readAsDataURL(file);
  };

  const selectedEnemy =
    config.enemies.find((e) => e.id === selectedEnemyId) ?? config.enemies[0] ?? null;

  const updateEnemy = (patch: Partial<EditableEnemyTemplate>) => {
    if (!selectedEnemy) return;
    setConfig((prev) => ({
      ...prev,
      enemies: prev.enemies.map((e) =>
        e.id === selectedEnemy.id ? { ...e, ...patch } : e
      ),
    }));
  };

  const addEnemy = () => {
    const id = `custom_enemy_${Date.now()}`;
    const newEnemy: EditableEnemyTemplate = {
      id,
      name: '新敵人',
      category: 'human',
      animMode: 'layered_rig',
      biome: 'dusk_woods',
      baseHp: 70,
      baseAtk: 14,
      attackInterval: 2.2,
      windupDuration: 0.85,
      scale: 1,
      primaryColor: '#4e3f35',
      secondaryColor: '#221b17',
      accentColor: '#e03131',
      weaponKind: 'sword',
      customSprite: null,
    };
    setConfig((prev) => ({ ...prev, enemies: [...prev.enemies, newEnemy] }));
    setSelectedEnemyId(id);
  };

  const deleteEnemy = (id: string) => {
    if (config.enemies.length <= 1) {
      window.alert('至少必須保留一名敵人。');
      return;
    }
    setConfig((prev) => {
      const next = prev.enemies.filter((e) => e.id !== id);
      if (selectedEnemyId === id) setSelectedEnemyId(next[0]?.id ?? '');
      return { ...prev, enemies: next };
    });
  };

  const selectedWeapon = config.weapons[selectedWeaponKey];
  const updateWeapon = (patch: Partial<EditableWeaponSkeleton>) => {
    setConfig((prev) => ({
      ...prev,
      weapons: {
        ...prev.weapons,
        [selectedWeaponKey]: { ...prev.weapons[selectedWeaponKey], ...patch },
      },
    }));
  };

  return (
    <div className="admin-shell">
      {/* 頂部滿版工具列 */}
      <header className="admin-topbar">
        <div className="admin-brand">
          <button className="adm-btn" onClick={onBackToGame}>
            <ArrowLeft size={16} /> 返回遊戲
          </button>
          <h1>灰燼行者 — 後台管理系統</h1>
        </div>
        <div className="admin-top-actions">
          <button
            className={`adm-btn ${config.showCodeOverlay ? 'overlay-on' : ''}`}
            onClick={() => void toggleCodeOverlay()}
            title="回到遊戲時在每個畫面區域顯示對應的程式檔案名稱，點擊即可複製"
          >
            <Code2 size={14} /> 畫面程式名稱：{config.showCodeOverlay ? '開' : '關'}
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            hidden
            onChange={handleImport}
          />
          <button className="adm-btn" onClick={() => importInputRef.current?.click()}>
            <Upload size={14} /> 匯入 JSON
          </button>
          <button className="adm-btn" onClick={handleExport}>
            <Download size={14} /> 匯出 JSON
          </button>
          <button className="adm-btn danger" onClick={() => void handleReset()}>
            <RotateCcw size={14} /> 還原預設
          </button>
          <button className="adm-btn primary" onClick={() => void handleSave()}>
            <Save size={14} /> 儲存並套用
          </button>
        </div>
      </header>

      {toast && <div className="admin-toast">{toast}</div>}

      <div className="admin-body">
        {/* 左側導覽欄 */}
        <aside className="admin-sidebar">
          <button
            className={`adm-nav ${section === 'enemies' ? 'active' : ''}`}
            onClick={() => setSection('enemies')}
          >
            <Skull size={16} /> 敵人管理 ({config.enemies.length})
          </button>
          <button
            className={`adm-nav ${section === 'weapons' ? 'active' : ''}`}
            onClick={() => setSection('weapons')}
          >
            <Sword size={16} /> 裝備與武器骨架
          </button>
          <button
            className={`adm-nav ${section === 'global' ? 'active' : ''}`}
            onClick={() => setSection('global')}
          >
            <Settings2 size={16} /> 全域掉落設定
          </button>
        </aside>

        {/* 主內容區 */}
        <main className="admin-main">
          {section === 'enemies' && (
            <div className="admin-split">
              <div className="admin-list-col">
                <div className="col-head">
                  <span>敵人列表</span>
                  <button className="adm-btn small primary" onClick={addEnemy}>
                    <Plus size={13} /> 新增
                  </button>
                </div>
                <div className="admin-item-list">
                  {config.enemies.map((en) => (
                    <div
                      key={en.id}
                      className={`adm-list-row ${selectedEnemy?.id === en.id ? 'active' : ''}`}
                      onClick={() => setSelectedEnemyId(en.id)}
                    >
                      <div>
                        <div className="row-title">{en.name}</div>
                        <div className="row-sub">
                          {en.category} · {en.biome} · HP {en.baseHp}
                        </div>
                      </div>
                      {en.customSprite && <span className="tex-badge">自訂圖</span>}
                    </div>
                  ))}
                </div>
              </div>

              {selectedEnemy && (
                <div className="admin-form-col">
                  <div className="col-head">
                    <span>編輯敵人：{selectedEnemy.name}</span>
                    <div className="col-head-right">
                      {renderCodeChip('src/renderer/EnemyRig.tsx', 'chip_enemy_rig')}
                      {renderCodeChip('src/core/enemies.ts', 'chip_enemy_core')}
                      <button
                        className="adm-btn small danger"
                        onClick={() => deleteEnemy(selectedEnemy.id)}
                      >
                        <Trash2 size={13} /> 刪除
                      </button>
                    </div>
                  </div>

                  <div className="adm-grid-2">
                    <label>
                      名稱
                      <input
                        value={selectedEnemy.name}
                        onChange={(e) => updateEnemy({ name: e.target.value })}
                      />
                    </label>
                    <label>
                      ID（唯讀識別）
                      <input value={selectedEnemy.id} disabled />
                    </label>
                    <label>
                      分類
                      <select
                        value={selectedEnemy.category}
                        onChange={(e) =>
                          updateEnemy({ category: e.target.value as EnemyCategory })
                        }
                      >
                        <option value="human">人類</option>
                        <option value="beast">野獸</option>
                        <option value="boss">Boss</option>
                      </select>
                    </label>
                    <label>
                      動畫模式
                      <select
                        value={selectedEnemy.animMode}
                        onChange={(e) =>
                          updateEnemy({ animMode: e.target.value as EnemyAnimMode })
                        }
                      >
                        <option value="layered_rig">layered_rig（2D 分層骨骼）</option>
                        <option value="live2d_boss">live2d_boss（類 Live2D 微轉）</option>
                      </select>
                    </label>
                    <label>
                      出現環境
                      <select
                        value={selectedEnemy.biome}
                        onChange={(e) => updateEnemy({ biome: e.target.value as BiomeId })}
                      >
                        <option value="dusk_woods">黃昏林地</option>
                        <option value="night_graveyard">黑夜墓地</option>
                        <option value="iron_dungeon">地下鐵牢</option>
                      </select>
                    </label>
                    <label>
                      武器類型
                      <select
                        value={selectedEnemy.weaponKind}
                        onChange={(e) =>
                          updateEnemy({
                            weaponKind: e.target.value as WeaponTemplateKind,
                          })
                        }
                      >
                        <option value="sword">sword</option>
                        <option value="axe">axe</option>
                        <option value="halberd">halberd</option>
                        <option value="scythe">scythe</option>
                        <option value="claws">claws</option>
                        <option value="fangs">fangs</option>
                        <option value="none">none</option>
                      </select>
                    </label>
                    <label>
                      基礎 HP
                      <input
                        type="number"
                        min={1}
                        value={selectedEnemy.baseHp}
                        onChange={(e) =>
                          updateEnemy({ baseHp: Math.max(1, Number(e.target.value)) })
                        }
                      />
                    </label>
                    <label>
                      基礎攻擊
                      <input
                        type="number"
                        min={1}
                        value={selectedEnemy.baseAtk}
                        onChange={(e) =>
                          updateEnemy({ baseAtk: Math.max(1, Number(e.target.value)) })
                        }
                      />
                    </label>
                    <label>
                      攻擊間隔（秒）
                      <input
                        type="number"
                        step="0.05"
                        min={0.5}
                        value={selectedEnemy.attackInterval}
                        onChange={(e) =>
                          updateEnemy({
                            attackInterval: Math.max(0.5, Number(e.target.value)),
                          })
                        }
                      />
                    </label>
                    <label>
                      前搖紅光（秒）
                      <input
                        type="number"
                        step="0.05"
                        min={0.2}
                        value={selectedEnemy.windupDuration}
                        onChange={(e) =>
                          updateEnemy({
                            windupDuration: Math.max(0.2, Number(e.target.value)),
                          })
                        }
                      />
                    </label>
                    <label>
                      體型縮放
                      <input
                        type="number"
                        step="0.05"
                        min={0.5}
                        max={2.2}
                        value={selectedEnemy.scale}
                        onChange={(e) =>
                          updateEnemy({ scale: Number(e.target.value) || 1 })
                        }
                      />
                    </label>
                    <div className="color-group">
                      <label>
                        主色
                        <input
                          type="color"
                          value={selectedEnemy.primaryColor}
                          onChange={(e) => updateEnemy({ primaryColor: e.target.value })}
                        />
                      </label>
                      <label>
                        副色
                        <input
                          type="color"
                          value={selectedEnemy.secondaryColor}
                          onChange={(e) => updateEnemy({ secondaryColor: e.target.value })}
                        />
                      </label>
                      <label>
                        強調色
                        <input
                          type="color"
                          value={selectedEnemy.accentColor}
                          onChange={(e) => updateEnemy({ accentColor: e.target.value })}
                        />
                      </label>
                    </div>
                  </div>

                  {/* 自訂貼圖上傳區 */}
                  <div className="sprite-editor-box">
                    <div className="sprite-info">
                      <strong>自訂敵人貼圖（PNG / WebP / GIF，建議去背）</strong>
                      <p>上傳後會覆寫該敵人原本的 SVG，並保留呼吸/前搖/死亡斜切效果。</p>
                      <div className="sprite-btns">
                        <label className="adm-btn primary">
                          <Upload size={14} /> 上傳貼圖
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                readImageAsDataUrl(file, (url) =>
                                  updateEnemy({ customSprite: url })
                                );
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          className="adm-btn"
                          onClick={() => {
                            void exportEnemyTexture(selectedEnemy, 'svg');
                            showToast(`已匯出 ${selectedEnemy.id}.svg`);
                          }}
                        >
                          <Download size={14} /> 匯出 SVG
                        </button>
                        <button
                          type="button"
                          className="adm-btn"
                          onClick={() => {
                            void exportEnemyTexture(selectedEnemy, 'png').then(() =>
                              showToast(`已匯出 ${selectedEnemy.id}.png`)
                            );
                          }}
                        >
                          <Download size={14} /> 匯出 PNG
                        </button>
                        {selectedEnemy.customSprite && (
                          <button
                            className="adm-btn danger"
                            onClick={() => updateEnemy({ customSprite: null })}
                          >
                            <X size={14} /> 清除貼圖
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="sprite-preview">
                      {selectedEnemy.customSprite ? (
                        <img src={selectedEnemy.customSprite} alt="preview" />
                      ) : (
                        <span>使用預設 SVG</span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {section === 'weapons' && selectedWeapon && (
            <div className="admin-split">
              <div className="admin-list-col">
                <div className="col-head">
                  <span>基礎武器骨架</span>
                </div>
                <div className="admin-item-list">
                  {(Object.keys(config.weapons) as WeaponSkeleton[]).map((key) => {
                    const w = config.weapons[key];
                    return (
                      <div
                        key={key}
                        className={`adm-list-row ${selectedWeaponKey === key ? 'active' : ''}`}
                        onClick={() => setSelectedWeaponKey(key)}
                      >
                        <div>
                          <div className="row-title">{w.label}</div>
                          <div className="row-sub">
                            {w.slot === 'mainHand' ? '主手' : '副手'} · 攻×{w.atkRatio} 防×{w.defRatio}
                          </div>
                        </div>
                        {w.customTexture && <span className="tex-badge">自訂圖</span>}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="admin-form-col">
                <div className="col-head">
                  <span>編輯骨架：{selectedWeapon.label}（{selectedWeapon.skeleton}）</span>
                  <div className="col-head-right">
                    {renderCodeChip('src/renderer/FirstPersonHands.tsx', 'chip_hands')}
                    {renderCodeChip('src/core/loot.ts', 'chip_loot')}
                  </div>
                </div>
                <div className="adm-grid-2">
                  <label>
                    顯示名稱
                    <input
                      value={selectedWeapon.label}
                      onChange={(e) => updateWeapon({ label: e.target.value })}
                    />
                  </label>
                  <label>
                    裝備欄位
                    <select
                      value={selectedWeapon.slot}
                      onChange={(e) =>
                        updateWeapon({
                          slot: e.target.value as 'mainHand' | 'offHand',
                        })
                      }
                    >
                      <option value="mainHand">mainHand（右手）</option>
                      <option value="offHand">offHand（左手）</option>
                    </select>
                  </label>
                  <label>
                    攻擊倍率
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      value={selectedWeapon.atkRatio}
                      onChange={(e) =>
                        updateWeapon({ atkRatio: Number(e.target.value) || 0 })
                      }
                    />
                  </label>
                  <label>
                    防禦倍率
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      value={selectedWeapon.defRatio}
                      onChange={(e) =>
                        updateWeapon({ defRatio: Number(e.target.value) || 0 })
                      }
                    />
                  </label>
                  <label className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={selectedWeapon.twoHanded}
                      onChange={(e) => updateWeapon({ twoHanded: e.target.checked })}
                    />
                    雙手武器（裝備時自動卸下副手）
                  </label>
                  <label className="span-2">
                    基礎名稱池（以逗號分隔）
                    <input
                      value={selectedWeapon.baseNames.join(', ')}
                      onChange={(e) =>
                        updateWeapon({
                          baseNames: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </label>
                </div>

                {/* 武器自訂貼圖上傳區 */}
                <div className="sprite-editor-box">
                  <div className="sprite-info">
                    <strong>自訂武器/盾牌貼圖（第一人稱視角去背 PNG）</strong>
                    <p>上傳後，所有屬於此骨架的裝備在雙手區都會優先顯示此貼圖。</p>
                    <div className="sprite-btns">
                      <label className="adm-btn primary">
                        <Upload size={14} /> 上傳貼圖
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              readImageAsDataUrl(file, (url) =>
                                updateWeapon({ customTexture: url })
                              );
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {selectedWeapon.customTexture && (
                        <button
                          className="adm-btn danger"
                          onClick={() => updateWeapon({ customTexture: null })}
                        >
                          <X size={14} /> 清除貼圖
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="sprite-preview">
                    {selectedWeapon.customTexture ? (
                      <img src={selectedWeapon.customTexture} alt="weapon preview" />
                    ) : (
                      <span>使用預設 SVG</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {section === 'global' && (
            <div className="admin-form-col standalone">
              <div className="col-head">
                <span>全域掉落與平衡參數</span>
                <div className="col-head-right">
                  {renderCodeChip('src/engine/gameEngine.ts', 'chip_engine')}
                </div>
              </div>
              <div className="adm-grid-2">
                <label>
                  一般敵人裝備掉落率（0 ~ 1）
                  <input
                    type="number"
                    step="0.02"
                    min={0}
                    max={1}
                    value={config.dropRate}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        dropRate: Math.min(1, Math.max(0, Number(e.target.value) || 0)),
                      }))
                    }
                  />
                </label>
                <label>
                  Boss 掉落最低稀有度
                  <select
                    value={config.bossLootMinRarity}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        bossLootMinRarity: e.target.value as Rarity,
                      }))
                    }
                  >
                    <option value="normal">普通（白 normal）</option>
                    <option value="magic">魔法（藍 magic）</option>
                    <option value="rare">稀有（黃 rare）</option>
                    <option value="legendary">傳奇（橘 legendary）</option>
                    <option value="set">套裝（綠 set）</option>
                  </select>
                </label>
              </div>
              <p className="adm-hint">
                調整完成後請點擊右上角「儲存並套用」，資料會寫入瀏覽器本地 IndexedDB，並立即在遊戲中生效（新生成的敵人與掉落物會套用新數值）。
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
