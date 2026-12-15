import type { TalentDef } from './types.ts';

export const TALENTS: TalentDef[] = [
  {
    id: 'iron_will',
    name: '鋼鐵意志',
    desc: '每級最大生命 +15%',
    maxRank: 10,
    baseCost: 15,
    costStep: 12,
    icon: 'heart',
  },
  {
    id: 'brutal_edge',
    name: '殘酷開鋒',
    desc: '每級基礎傷害 +12%',
    maxRank: 10,
    baseCost: 15,
    costStep: 12,
    icon: 'sword',
  },
  {
    id: 'bastion_stance',
    name: '堡壘架勢',
    desc: '每級格擋減傷 +6%',
    maxRank: 8,
    baseCost: 18,
    costStep: 15,
    icon: 'shield',
  },
  {
    id: 'ember_oil',
    name: '聖火油脂',
    desc: '每級驅邪/火傷 +10%',
    maxRank: 8,
    baseCost: 20,
    costStep: 16,
    icon: 'flame',
  },
  {
    id: 'plunderer',
    name: '掠奪者',
    desc: '每級金幣與靈魂 +15%',
    maxRank: 8,
    baseCost: 20,
    costStep: 18,
    icon: 'coins',
  },
  {
    id: 'executioner',
    name: '劊子手',
    desc: '每級暴擊率 +3%、暴傷 +8%',
    maxRank: 6,
    baseCost: 25,
    costStep: 20,
    icon: 'skull',
  },
];

export function getTalentCost(def: TalentDef, currentRank: number): number {
  return def.baseCost + currentRank * def.costStep;
}
