import React from 'react';
import { Shield, Sword, Sparkles, Trash2 } from 'lucide-react';
import {
  ITEM_SETS,
  RARITY_COLOR,
  RARITY_LABEL,
  getActiveSets,
  salvageValue,
} from '../core/loot.ts';
import { computeDerivedStats } from '../core/math.ts';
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

export const GearDrawer: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const equip = useGameStore((s) => s.equip);
  const unequip = useGameStore((s) => s.unequip);
  const salvage = useGameStore((s) => s.salvage);
  const setAutoSalvage = useGameStore((s) => s.setAutoSalvage);
  const stats = computeDerivedStats(game);
  const activeSets = getActiveSets(game.equipped);

  return (
    <div className="drawer-panel">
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

      {/* 已裝備 9 格 */}
      <div className="section-heading">已裝備 ({SLOT_ORDER.length} 欄)</div>
      <div className="equipped-grid">
        {SLOT_ORDER.map((slot) => {
          const item = game.equipped[slot];
          return (
            <div
              key={slot}
              className="equip-slot-card"
              style={{ borderColor: item ? RARITY_COLOR[item.rarity] : '#3a322c' }}
            >
              <div className="slot-label">{SLOT_LABELS[slot]}</div>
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
                  <button className="mini-btn" onClick={() => unequip(slot)}>
                    卸下
                  </button>
                </>
              ) : (
                <div className="empty-slot">空</div>
              )}
            </div>
          );
        })}
      </div>

      {/* 自動分解設定 */}
      <div className="salvage-bar">
        <span>自動分解弱裝：</span>
        {(['none', 'normal', 'magic', 'rare'] as (Rarity | 'none')[]).map((r) => (
          <button
            key={r}
            className={`chip-btn ${game.autoSalvageMaxRarity === r ? 'active' : ''}`}
            onClick={() => setAutoSalvage(r)}
          >
            {r === 'none' ? '關閉' : `≤${RARITY_LABEL[r]}`}
          </button>
        ))}
      </div>

      {/* 背包 */}
      <div className="section-heading">背包 ({game.inventory.length}/36)</div>
      <div className="inv-list">
        {game.inventory.length === 0 ? (
          <div className="empty-tip">擊殺敵人或開啟寶箱獲取裝備</div>
        ) : (
          game.inventory.map((item) => (
            <InventoryRow
              key={item.id}
              item={item}
              equipped={game.equipped[item.slot]}
              onEquip={() => equip(item.id)}
              onSalvage={() => salvage(item.id)}
            />
          ))
        )}
      </div>
    </div>
  );
};

const InventoryRow: React.FC<{
  item: Item;
  equipped: Item | null;
  onEquip: () => void;
  onSalvage: () => void;
}> = ({ item, equipped, onEquip, onSalvage }) => {
  const diff = item.power - (equipped?.power ?? 0);
  return (
    <div className="inv-row" style={{ borderLeftColor: RARITY_COLOR[item.rarity] }}>
      <div className="inv-info">
        <div className="item-name" style={{ color: RARITY_COLOR[item.rarity] }}>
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
        <button className="mini-btn primary" onClick={onEquip}>
          裝備
        </button>
        <button className="mini-btn danger" onClick={onSalvage} title="分解換金幣">
          <Trash2 size={12} /> {salvageValue(item)}G
        </button>
      </div>
    </div>
  );
};
