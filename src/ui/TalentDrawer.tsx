import React from 'react';
import { Flame, Heart, Shield, Skull, Sword, Coins, RotateCcw } from 'lucide-react';
import { TALENTS, getTalentCost } from '../core/talents.ts';
import { useGameStore } from '../store/useGameStore.ts';

const ICONS = {
  sword: Sword,
  shield: Shield,
  heart: Heart,
  flame: Flame,
  coins: Coins,
  skull: Skull,
};

export const TalentDrawer: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const buyTalent = useGameStore((s) => s.buyTalent);
  const reincarnate = useGameStore((s) => s.reincarnate);

  return (
    <div className="drawer-panel">
      <div className="soul-header">
        <div>
          <div className="soul-big">靈魂：{game.souls}</div>
          <div className="soul-sub">
            本輪待結算：+{game.pendingSouls}（死後或輪迴保留）
          </div>
        </div>
        <button className="comic-btn warn" onClick={reincarnate}>
          <RotateCcw size={14} /> 輪迴 #{game.cycle + 1}
        </button>
      </div>

      <div className="talent-grid">
        {TALENTS.map((t) => {
          const rank = game.talents[t.id] ?? 0;
          const maxed = rank >= t.maxRank;
          const cost = getTalentCost(t, rank);
          const canBuy = !maxed && game.souls >= cost;
          const Icon = ICONS[t.icon];
          return (
            <div key={t.id} className="talent-card">
              <div className="talent-top">
                <Icon size={18} className="talent-icon" />
                <div className="talent-meta">
                  <div className="talent-name">{t.name}</div>
                  <div className="talent-rank">
                    Lv.{rank}/{t.maxRank}
                  </div>
                </div>
              </div>
              <div className="talent-desc">{t.desc}</div>
              <button
                className={`mini-btn full ${canBuy ? 'primary' : ''}`}
                disabled={!canBuy}
                onClick={() => buyTalent(t.id)}
              >
                {maxed ? '已滿級' : `升級 (${cost} 魂)`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
