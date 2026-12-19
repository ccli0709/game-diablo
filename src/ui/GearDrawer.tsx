import React, { useState } from 'react';
import { Shield, Sword, Sparkles, Trash2, Lock, Unlock, BookMarked } from 'lucide-react';
import {
  ITEM_SETS,
  LEGENDARY_EFFECTS,
  MAX_LOCKED_ITEMS,
  RARITY_COLOR,
  RARITY_LABEL,
  RARITY_ORDER,
  computeCodexBonuses,
  getActiveSets,
  getCodexKey,
  salvageValue,
} from '../core/loot.ts';
import { computeDerivedStats } from '../core/math.ts';
import { countLockedItems } from '../engine/gameEngine.ts';
import type { EquipSlot, Item, Rarity } from '../core/types.ts';
import { useGameStore } from '../store/useGameStore.ts';

const SLOT_LABELS: Record<EquipSlot, string> = {
  mainHand: '主武器（單/雙手）',
  offHand: '副手 / 盾牌',
  helmet: '頭盔',
  circlet: '頭飾',
  armor: '盔甲',
  gloves: '手套',
  belt: '腰帶',
  boots: '鞋子',
  relic: '遺物',
};

const SLOT_ORDER: EquipSlot[] = [
  'mainHand',
  'offHand',
  'helmet',
  'circlet',
  'armor',
  'gloves',
  'belt',
  'boots',
  'relic',
];

const RARITY_LIST = (Object.keys(RARITY_ORDER) as Rarity[]).sort(
  (a, b) => RARITY_ORDER[a] - RARITY_ORDER[b]
);

export const GearDrawer: React.FC = () => {
  const [subTab, setSubTab] = useState<'gear' | 'codex'>('gear');
  const game = useGameStore((s) => s.game);
  const equip = useGameStore((s) => s.equip);
  const unequip = useGameStore((s) => s.unequip);
  const salvage = useGameStore((s) => s.salvage);
  const toggleLock = useGameStore((s) => s.toggleLock);
  const registerCodex = useGameStore((s) => s.registerCodex);
  const setAutoSalvage = useGameStore((s) => s.setAutoSalvage);
  const toggleAutoEquip = useGameStore((s) => s.toggleAutoEquip);
  const setAutoEquipPriority = useGameStore((s) => s.setAutoEquipPriority);
  const oneClickEquip = useGameStore((s) => s.oneClickEquip);

  const stats = computeDerivedStats(game);
  const activeSets = getActiveSets(game.equipped);
  const lockedCount = countLockedItems(game);
  const codex = game.codex ?? {};
  const codexList = Object.values(codex);
  const codexBonus = computeCodexBonuses(codex);

  const handleToggleLock = (item: Item) => {
    if (!item.locked && lockedCount >= MAX_LOCKED_ITEMS) {
      window.alert(`最多只能鎖定 ${MAX_LOCKED_ITEMS} 項裝備！請先解鎖其他裝備。`);
      return;
    }
    toggleLock(item.id);
  };

  const handleSalvage = (item: Item) => {
    if (item.locked) {
      const ok = window.confirm(
        `「${item.name}」目前已鎖定！\n販賣/分解後將無法復原，確定要強制販賣換取 ${salvageValue(item)} 金幣嗎？`
      );
      if (!ok) return;
    }
    salvage(item.id);
  };

  const handleRegisterCodex = (item: Item) => {
    const key = getCodexKey(item);
    if (!key) return;
    const existing = codex[key];
    if (existing && existing.sourcePower >= item.power) {
      window.alert(`收藏簿已有戰力更高或相同的「${existing.name}」（戰力 ${existing.sourcePower}）。`);
      return;
    }
    registerCodex(item.id);
  };

  return (
    <div className="drawer-panel">
      {/* 頁籤切換：裝備背包 / 裝備收藏簿 */}
      <div className="sub-tab-bar">
        <button
          className={`sub-tab-btn ${subTab === 'gear' ? 'active' : ''}`}
          onClick={() => setSubTab('gear')}
        >
          <Sword size={13} /> 裝備與背包 (鎖定 {lockedCount}/{MAX_LOCKED_ITEMS})
        </button>
        <button
          className={`sub-tab-btn ${subTab === 'codex' ? 'active' : ''}`}
          onClick={() => setSubTab('codex')}
        >
          <BookMarked size={13} /> 裝備收藏簿 ({codexList.length})
        </button>
      </div>

      {subTab === 'codex' ? (
        <div className="codex-panel">
          <div className="build-banner">
            <div className="build-title">
              <BookMarked size={15} />
              <span>收藏簿永久加成（裝備與套裝能力之 1/5）</span>
            </div>
            <div className="build-desc">
              登記「傳奇」或「套裝」後，永久獲得該裝備 1/5 基礎屬性與特效；輪迴死亡不消失。
            </div>
            <div className="stats-grid">
              <span>攻擊 +{codexBonus.atkFlat}</span>
              <span>防禦 +{codexBonus.defFlat}</span>
              <span>生命 +{codexBonus.hpFlat}</span>
              {codexBonus.atkPct > 0 && <span>傷 +{codexBonus.atkPct}%</span>}
              {codexBonus.hpPct > 0 && <span>血 +{codexBonus.hpPct.toFixed(1)}%</span>}
              {codexBonus.blockPower > 0 && <span>格擋 +{codexBonus.blockPower.toFixed(1)}%</span>}
              {codexBonus.critChance > 0 && <span>暴率 +{codexBonus.critChance.toFixed(1)}%</span>}
              {codexBonus.bleedDps > 0 && <span>流血 +{codexBonus.bleedDps}/s</span>}
            </div>
            <div className="codex-powers">
              {codexBonus.executeMult > 0 && <span>★ 處決之刃 (1/5)：低血傷害 +8%</span>}
              {codexBonus.thornsRatio > 0 && <span>★ 荊棘聖壁 (1/5)：格擋反彈 18% 攻</span>}
              {codexBonus.emberNovaRatio > 0 && <span>★ 餘燼爆裂 (1/5)：暴擊額外 7% 火傷</span>}
              {codexBonus.bloodPactLifeSteal > 0 && <span>★ 血誓 (1/5)：低血吸血 +1.6% / 攻速 +3.6%</span>}
              {codexBonus.setCounts.iron_oath >= 2 && (
                <span className="set-on">
                  ❖ 鐵誓守衛 ({codexBonus.setCounts.iron_oath}/3 登記)：永久獲全套能力 1/5
                </span>
              )}
              {codexBonus.setCounts.ash_slayer >= 2 && (
                <span className="set-on">
                  ❖ 灰燼屠戮者 ({codexBonus.setCounts.ash_slayer}/3 登記)：永久獲全套能力 1/5
                </span>
              )}
            </div>
          </div>

          <div className="section-heading">套裝圖鑑進度</div>
          <div className="codex-list">
            {Object.values(ITEM_SETS).map((setDef) => {
              const cnt = codexBonus.setCounts[setDef.id] ?? 0;
              return (
                <div key={setDef.id} className="codex-row">
                  <div className="codex-title" style={{ color: RARITY_COLOR.set }}>
                    {setDef.name}（已登記 {cnt}/3 件）
                  </div>
                  {setDef.bonuses.map((b) => (
                    <div key={b.pieces} className={`set-bonus-line ${cnt >= b.pieces ? 'on' : ''}`}>
                      {b.desc} → 收藏簿永久 1/5
                    </div>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="section-heading">傳奇特效圖鑑 ({codexBonus.legendaryIds.size}/{LEGENDARY_EFFECTS.length})</div>
          <div className="codex-list">
            {LEGENDARY_EFFECTS.map((ef) => {
              const unlocked = codexBonus.legendaryIds.has(ef.id);
              const entry = codex[`leg:${ef.id}`];
              return (
                <div key={ef.id} className="codex-row">
                  <div
                    className="codex-title"
                    style={{ color: unlocked ? RARITY_COLOR.legendary : '#6b6359' }}
                  >
                    ★ {ef.name} {unlocked ? `（已登記：${entry?.name}）` : '（未登記）'}
                  </div>
                  <div className="item-sub">
                    {ef.desc} {unlocked ? `· 攻+${entry.bonusAtk} 防+${entry.bonusDef} 血+${entry.bonusHp}` : ''}
                  </div>
                </div>
              );
            })}
          </div>

          {codexList.length > 0 && (
            <>
              <div className="section-heading">已登記紀錄 ({codexList.length})</div>
              <div className="codex-list">
                {codexList.map((entry) => (
                  <div key={entry.key} className="codex-row">
                    <div className="codex-title" style={{ color: RARITY_COLOR[entry.rarity] }}>
                      {entry.name}（{SLOT_LABELS[entry.slot]}）
                    </div>
                    <div className="item-sub">
                      原戰力 {entry.sourcePower} → 永久 1/5：攻+{entry.bonusAtk} / 防+{entry.bonusDef} / 血+{entry.bonusHp}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* 流派構築提示 */}
          <div className="build-banner">
            <div className="build-title">
              <Sparkles size={15} />
              <span>當前流派：{stats.buildStyle.name}</span>
            </div>
            <div className="build-desc">{stats.buildStyle.bonusDesc}</div>
            <div className="stats-grid">
              <span>攻擊 {stats.atk}</span>
              <span>防禦 {stats.def}</span>
              <span>生命 {stats.maxHp}</span>
              <span>暴擊 {stats.critChance}%</span>
              <span>格擋 {stats.blockPower}%</span>
              <span>攻速 {stats.attackSpeed.toFixed(2)}</span>
            </div>
            {activeSets.length > 0 && (
              <div className="active-sets-box">
                {activeSets.map((s) => (
                  <div key={s.def.id} className="active-set-item">
                    <div className="set-title">
                      {s.def.name} ({s.count}/3)
                    </div>
                    {s.def.bonuses.map((b) => {
                      const on = s.count >= b.pieces;
                      return (
                        <div key={b.pieces} className={`set-bonus-line ${on ? 'on' : ''}`}>
                          {b.desc}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 自動裝備 & 自動分解控制列 */}
          <div className="auto-gear-box">
            <div className="salvage-bar">
              <label className="auto-check">
                <input
                  type="checkbox"
                  checked={game.autoEquipEnabled}
                  onChange={toggleAutoEquip}
                />
                <span>自動裝備</span>
              </label>
              <button
                className={`chip-btn ${game.autoEquipPriority === 'power' ? 'active' : ''}`}
                onClick={() => setAutoEquipPriority('power')}
              >
                戰力優先
              </button>
              <button
                className={`chip-btn ${game.autoEquipPriority === 'set' ? 'active' : ''}`}
                onClick={() => setAutoEquipPriority('set')}
              >
                套裝優先
              </button>
              <button
                type="button"
                className="mini-btn primary auto-equip-now-btn"
                onClick={oneClickEquip}
                title={`依「${game.autoEquipPriority === 'set' ? '套裝優先' : '戰力優先'}」一鍵裝備`}
              >
                一鍵裝備
              </button>
            </div>

            <div className="salvage-bar">
              <span>自動分解弱裝：</span>
              <button
                className={`chip-btn ${game.autoSalvageMaxRarity === 'none' ? 'active' : ''}`}
                onClick={() => setAutoSalvage('none')}
              >
                關閉
              </button>
              {RARITY_LIST.map((r) => (
                <button
                  key={r}
                  className={`chip-btn ${game.autoSalvageMaxRarity === r ? 'active' : ''}`}
                  style={
                    game.autoSalvageMaxRarity === r
                      ? { borderColor: RARITY_COLOR[r], color: RARITY_COLOR[r] }
                      : undefined
                  }
                  onClick={() => setAutoSalvage(r)}
                >
                  ≤{RARITY_LABEL[r]}
                </button>
              ))}
            </div>
            <div className="lock-hint-line">
              死亡輪迴後未鎖定裝備將全部消失；鎖定上限 {lockedCount}/{MAX_LOCKED_ITEMS} 項。
            </div>
          </div>

          {/* 已裝備 9 格 */}
          <div className="section-heading">已裝備 ({SLOT_ORDER.length} 欄)</div>
          <div className="equipped-grid">
            {SLOT_ORDER.map((slot) => {
              const item = game.equipped[slot];
              const codexKey = item ? getCodexKey(item) : null;
              const isCodexed = Boolean(
                codexKey && item && codex[codexKey] && codex[codexKey].sourcePower >= item.power
              );
              return (
                <div
                  key={slot}
                  className="equip-slot-card"
                  style={{ borderColor: item ? RARITY_COLOR[item.rarity] : '#3a322c' }}
                >
                  <div className="slot-head-row">
                    <span className="slot-label">{SLOT_LABELS[slot]}</span>
                    {item && (
                      <button
                        className={`lock-icon-btn ${item.locked ? 'locked' : ''}`}
                        onClick={() => handleToggleLock(item)}
                        title={item.locked ? '已鎖定（輪迴保留 / 販賣警告）' : '點擊鎖定'}
                      >
                        {item.locked ? <Lock size={12} /> : <Unlock size={12} />}
                      </button>
                    )}
                  </div>
                  {item ? (
                    <>
                      <div className="item-name" style={{ color: RARITY_COLOR[item.rarity] }}>
                        {item.name}
                      </div>
                      <div className="item-sub">
                        {RARITY_LABEL[item.rarity]} · iLv.{item.ilvl ?? item.tier} · 戰力 {item.power}
                        {item.twoHanded ? ' · 雙手' : ''}
                      </div>
                      {item.affixes.length > 0 && (
                        <div className="affix-list">
                          {item.affixes.map((af) => (
                            <span key={af.id}>{af.label}</span>
                          ))}
                        </div>
                      )}
                      {item.legendaryEffect && (
                        <div className="legendary-line">
                          ★ {item.legendaryEffect.name}：{item.legendaryEffect.desc}
                        </div>
                      )}
                      {item.setId && (
                        <div className="set-tag-line">
                          ❖ 套裝：{ITEM_SETS[item.setId].name}
                        </div>
                      )}
                      <div className="slot-btn-row">
                        <button className="mini-btn" onClick={() => unequip(slot)}>
                          卸下
                        </button>
                        {(item.rarity === 'legendary' || item.rarity === 'set') && (
                          <button
                            className={`mini-btn ${isCodexed ? '' : 'primary'}`}
                            onClick={() => handleRegisterCodex(item)}
                          >
                            <BookMarked size={11} /> {isCodexed ? '已登記' : '登記'}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="empty-slot">空</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 背包 */}
          <div className="section-heading">背包 ({game.inventory.length}/36)</div>
          <div className="inv-list">
            {game.inventory.length === 0 ? (
              <div className="empty-tip">擊殺敵人或開啟寶箱獲取裝備</div>
            ) : (
              game.inventory.map((item) => {
                const codexKey = getCodexKey(item);
                const isCodexed = Boolean(
                  codexKey && codex[codexKey] && codex[codexKey].sourcePower >= item.power
                );
                return (
                  <InventoryRow
                    key={item.id}
                    item={item}
                    equipped={game.equipped[item.slot]}
                    isCodexed={isCodexed}
                    onEquip={() => equip(item.id)}
                    onSalvage={() => handleSalvage(item)}
                    onToggleLock={() => handleToggleLock(item)}
                    onRegisterCodex={() => handleRegisterCodex(item)}
                  />
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
};

const InventoryRow: React.FC<{
  item: Item;
  equipped: Item | null;
  isCodexed: boolean;
  onEquip: () => void;
  onSalvage: () => void;
  onToggleLock: () => void;
  onRegisterCodex: () => void;
}> = ({
  item,
  equipped,
  isCodexed,
  onEquip,
  onSalvage,
  onToggleLock,
  onRegisterCodex,
}) => {
  const diff = item.power - (equipped?.power ?? 0);
  const canCodex = item.rarity === 'legendary' || item.rarity === 'set';

  return (
    <div className="inv-row" style={{ borderLeftColor: RARITY_COLOR[item.rarity] }}>
      <div className="inv-info">
        <div className="item-name" style={{ color: RARITY_COLOR[item.rarity] }}>
          {item.locked && <Lock size={12} className="inline-lock-icon" />}
          {item.slot === 'mainHand' ? <Sword size={12} /> : item.slot === 'offHand' ? <Shield size={12} /> : null}
          <span>{item.name}</span>
          {item.twoHanded && <span className="two-h-badge">雙手</span>}
        </div>
        <div className="item-sub">
          {SLOT_LABELS[item.slot]} · {RARITY_LABEL[item.rarity]} · iLv.{item.ilvl ?? item.tier} · 戰力 {item.power}{' '}
          <span className={diff > 0 ? 'diff-up' : diff < 0 ? 'diff-down' : ''}>
            ({diff > 0 ? `+${diff}` : diff})
          </span>
        </div>
        {item.affixes.length > 0 && (
          <div className="affix-inline">
            {item.affixes.map((af) => af.label).join(' · ')}
          </div>
        )}
        {item.legendaryEffect && (
          <div className="legendary-line">
            ★ {item.legendaryEffect.name}：{item.legendaryEffect.desc}
          </div>
        )}
        {item.setId && (
          <div className="set-tag-line">
            ❖ 套裝：{ITEM_SETS[item.setId].name}
          </div>
        )}
      </div>
      <div className="inv-actions">
        <div className="inv-action-pair">
          <button className="mini-btn primary" onClick={onEquip}>
            裝備
          </button>
          <button
            className={`mini-btn ${item.locked ? 'warn-lock' : ''}`}
            onClick={onToggleLock}
            title={item.locked ? '解除鎖定' : '鎖定（最多 5 項）'}
          >
            {item.locked ? <Lock size={12} /> : <Unlock size={12} />}
          </button>
        </div>
        {canCodex && (
          <button
            className={`mini-btn ${isCodexed ? '' : 'codex-btn'}`}
            onClick={onRegisterCodex}
          >
            <BookMarked size={11} /> {isCodexed ? '已登記' : '登記收藏'}
          </button>
        )}
        <button className="mini-btn danger" onClick={onSalvage} title="分解換金幣">
          <Trash2 size={12} /> {salvageValue(item)}G
        </button>
      </div>
    </div>
  );
};
