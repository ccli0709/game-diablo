import type { TalentDef } from './types.ts';

export const TALENT_RANKS_PER_TIER = 10;

export interface TalentTierMeta {
  tier: number;
  name: string;
  color: string;
  glow: string;
}

export const TALENT_TIERS: TalentTierMeta[] = [
  { tier: 0, name: '凡鐵', color: '#b5aa99', glow: 'none' },
  { tier: 1, name: '血鋼', color: '#ff5c5c', glow: 'rgba(255, 68, 68, 0.7)' },
  { tier: 2, name: '聖焰', color: '#ff922b', glow: 'rgba(255, 146, 43, 0.85)' },
  { tier: 3, name: '深淵', color: '#b175ff', glow: 'rgba(177, 117, 255, 0.88)' },
  { tier: 4, name: '永恆', color: '#ffe066', glow: 'rgba(255, 224, 102, 0.95)' },
];

export function getTalentTier(rank: number): number {
  return Math.floor(Math.max(0, rank) / TALENT_RANKS_PER_TIER);
}

export function getTalentTierMeta(rank: number): TalentTierMeta {
  const tier = getTalentTier(rank);
  return TALENT_TIERS[Math.min(tier, TALENT_TIERS.length - 1)];
}

export const TALENTS: TalentDef[] = [
  {
    id: 'iron_will',
    name: '鋼鐵意志',
    desc: '每級最大生命 +15%（每 10 級升階，強化血瓶名稱與回復量）',
    maxRank: 999,
    baseCost: 15,
    costStep: 10,
    icon: 'heart',
  },
  {
    id: 'brutal_edge',
    name: '殘酷開鋒',
    desc: '每級基礎傷害 +12%（每 10 級升階，進化裂魂斬與武器斬擊光效）',
    maxRank: 999,
    baseCost: 15,
    costStep: 10,
    icon: 'sword',
  },
  {
    id: 'bastion_stance',
    name: '堡壘架勢',
    desc: '每級格擋減傷 +4% / 架勢回復加速（每 10 級升階，進化盾技能與護盾結界）',
    maxRank: 999,
    baseCost: 18,
    costStep: 12,
    icon: 'shield',
  },
  {
    id: 'ember_oil',
    name: '聖火油脂',
    desc: '每級驅邪/火傷 +10%（每 10 級升階，額外放大雙手火焰亮度）',
    maxRank: 999,
    baseCost: 20,
    costStep: 14,
    icon: 'flame',
  },
  {
    id: 'plunderer',
    name: '掠奪者',
    desc: '每級金幣與靈魂 +15%（無限成長）',
    maxRank: 999,
    baseCost: 20,
    costStep: 15,
    icon: 'coins',
  },
  {
    id: 'executioner',
    name: '劊子手',
    desc: '每級暴擊率 +2%、暴傷 +8%（無限成長）',
    maxRank: 999,
    baseCost: 25,
    costStep: 16,
    icon: 'skull',
  },
];

export function getTalentCost(def: TalentDef, currentRank: number): number {
  const tier = getTalentTier(currentRank);
  // 高天花板成長曲線：前期好點，跨階後隨階級與等級穩定提升
  return Math.round(def.baseCost + currentRank * def.costStep * (1 + tier * 0.45));
}

export interface EvolvedSkillInfo {
  name: string;
  tier: number;
  powerMult: number;
  healPct: number;
}

/** 依天賦等級取得對應技能的動態名稱與升階強度 */
export function getEvolvedSkillInfo(
  skillId: 'cleave' | 'ward' | 'flask',
  talents: Record<string, number>
): EvolvedSkillInfo {
  if (skillId === 'cleave') {
    const rank = talents.brutal_edge ?? 0;
    const tier = getTalentTier(rank);
    const names = ['裂魂斬', '血鋼斷獄斬', '聖焰焚魂斬', '深淵滅世斬', '永恆灰燼一擊'];
    const mults = [1.85, 2.2, 2.6, 3.05, 3.6];
    const extraTier = Math.max(0, tier - 4);
    return {
      name: names[Math.min(tier, names.length - 1)],
      tier,
      powerMult: mults[Math.min(tier, mults.length - 1)] + extraTier * 0.45,
      healPct: 0,
    };
  }
  if (skillId === 'ward') {
    const rank = talents.bastion_stance ?? 0;
    const tier = getTalentTier(rank);
    const names = ['鐵壁格擋', '血鋼聖盾', '聖焰壁壘', '深淵絕對防禦', '永恆不滅之壁'];
    const heals = [0, 0.06, 0.1, 0.14, 0.18];
    return {
      name: names[Math.min(tier, names.length - 1)],
      tier,
      powerMult: 1 + tier * 0.25,
      healPct: heals[Math.min(tier, heals.length - 1)],
    };
  }
  // flask
  const rank = talents.iron_will ?? 0;
  const tier = getTalentTier(rank);
  const names = ['血瓶', '鮮血聖水', '餘燼靈藥', '深淵不死泉', '永恆聖杯'];
  const heals = [0.45, 0.52, 0.6, 0.68, 0.78];
  return {
    name: names[Math.min(tier, names.length - 1)],
    tier,
    powerMult: 1,
    healPct: heals[Math.min(tier, heals.length - 1)],
  };
}
