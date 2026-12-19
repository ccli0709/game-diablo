import React from 'react';
import { Flame, Heart, Shield, Skull, Sword, Coins, RotateCcw } from 'lucide-react';
import {
  TALENTS,
  TALENT_RANKS_PER_TIER,
  getEvolvedSkillInfo,
  getTalentCost,
  getTalentTierMeta,
} from '../core/talents.ts';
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
            本輪待結算：+{game.pendingSouls}（每 10 級自動升階，強化技能與雙手視覺）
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
          const tierMeta = getTalentTierMeta(rank);
          const inTier = rank % TALENT_RANKS_PER_TIER;
          const pct = maxed ? 100 : (inTier / TALENT_RANKS_PER_TIER) * 100;
          const Icon = ICONS[t.icon];

          const linkedSkill =
            t.id === 'brutal_edge'
              ? getEvolvedSkillInfo('cleave', game.talents).name
              : t.id === 'bastion_stance'
                ? getEvolvedSkillInfo('ward', game.talents).name
                : t.id === 'iron_will'
                  ? getEvolvedSkillInfo('flask', game.talents).name
                  : null;

          return (
            <div
              key={t.id}
              className="talent-card"
              style={tierMeta.tier > 0 ? { borderColor: tierMeta.color } : undefined}
            >
              <div className="talent-top">
                <Icon size={18} className="talent-icon" style={{ color: tierMeta.color }} />
                <div className="talent-meta">
                  <div className="talent-name">{t.name}</div>
                  <div className="talent-rank">
                    Lv.{rank}/{t.maxRank}
                  </div>
                </div>
                <span className="talent-tier-badge" style={{ color: tierMeta.color }}>
                  {tierMeta.tier}階·{tierMeta.name}
                </span>
              </div>
              <div className="talent-progress-track">
                <div
                  className="talent-progress-fill"
                  style={{ width: `${pct}%`, background: tierMeta.color }}
                />
              </div>
              <div className="talent-desc">
                {t.desc}
                {linkedSkill && (
                  <div style={{ color: tierMeta.color, marginTop: 2, fontWeight: 800 }}>
                    同步技能：{linkedSkill}
                  </div>
                )}
              </div>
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
