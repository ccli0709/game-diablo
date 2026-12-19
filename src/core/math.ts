import { computeCodexBonuses, detectBuildStyle, getActiveLegendaryIds, getActiveSets } from './loot.ts';
import type { DerivedStats, GameState } from './types.ts';

export function computeDerivedStats(state: GameState): DerivedStats {
  const buildStyle = detectBuildStyle(state.equipped.mainHand, state.equipped.offHand);

  let atkFlat = 10;
  let atkPct = state.atkBuffBattles > 0 ? state.atkBuffPct : 0;
  let hpFlat = 120;
  let defFlat = 4;
  let critChance = 8 + buildStyle.critBonus;
  let critMult = 1.65;
  let blockPower = 35 + buildStyle.blockBonus;
  let attackSpeed = 1.0 * buildStyle.speedMult;
  let bleedDps = 0;
  let fireBonus = buildStyle.fireBonus;
  let lifeSteal = 0;
  let goldBonus = 0;
  let soulBonus = 0;

  const items = Object.values(state.equipped);
  for (const item of items) {
    if (!item) continue;
    atkFlat += item.baseAtk;
    defFlat += item.baseDef;
    hpFlat += item.baseHp;
    for (const af of item.affixes) {
      atkFlat += af.atkFlat ?? 0;
      atkPct += af.atkPct ?? 0;
      hpFlat += af.hpFlat ?? 0;
      defFlat += af.defFlat ?? 0;
      critChance += af.critChance ?? 0;
      critMult += af.critMult ?? 0;
      blockPower += af.blockPower ?? 0;
      attackSpeed += af.attackSpeed ?? 0;
      bleedDps += af.bleedDps ?? 0;
      fireBonus += af.fireBonus ?? 0;
      lifeSteal += af.lifeSteal ?? 0;
      goldBonus += af.goldBonus ?? 0;
      soulBonus += af.soulBonus ?? 0;
    }
  }

  // 套裝加成（鐵誓守衛 / 灰燼屠戮者）
  let hpPctBonus = 0;
  let defPctBonus = 0;
  const activeSets = getActiveSets(state.equipped);
  for (const s of activeSets) {
    if (s.def.id === 'iron_oath') {
      if (s.twoPieceActive) {
        hpPctBonus += 18;
        blockPower += 12;
      }
      if (s.threePieceActive) {
        critMult += 0.35;
        defPctBonus += 15;
      }
    } else if (s.def.id === 'ash_slayer') {
      if (s.twoPieceActive) {
        atkPct += 20;
        critChance += 8;
      }
      if (s.threePieceActive) {
        bleedDps += 25;
      }
    }
  }

  // 裝備收藏簿永久 1/5 屬性與能力加成
  const codexBonus = computeCodexBonuses(state.codex ?? {});
  atkFlat += codexBonus.atkFlat;
  defFlat += codexBonus.defFlat;
  hpFlat += codexBonus.hpFlat;
  hpPctBonus += codexBonus.hpPct;
  defPctBonus += codexBonus.defPct;
  atkPct += codexBonus.atkPct;
  blockPower += codexBonus.blockPower;
  critChance += codexBonus.critChance;
  critMult += codexBonus.critMult;
  bleedDps += codexBonus.bleedDps;

  // 傳奇特效：血誓（生命低於 50% 時吸血 +8%、攻速 +18%；收藏簿永久 1/5）
  const legendaries = getActiveLegendaryIds(state.equipped);
  const roughMaxHp = Math.round(
    hpFlat * (1 + (state.talents.iron_will ?? 0) * 0.15) * (1 + hpPctBonus / 100)
  );
  if (state.hp > 0 && state.hp < roughMaxHp * 0.5) {
    if (legendaries.has('blood_pact')) {
      lifeSteal += 8;
      attackSpeed += 0.18;
    } else if (codexBonus.bloodPactLifeSteal > 0) {
      lifeSteal += codexBonus.bloodPactLifeSteal;
      attackSpeed += codexBonus.bloodPactSpeed;
    }
  }

  // 天賦加成
  const ironWill = state.talents.iron_will ?? 0;
  const brutalEdge = state.talents.brutal_edge ?? 0;
  const bastion = state.talents.bastion_stance ?? 0;
  const ember = state.talents.ember_oil ?? 0;
  const plunder = state.talents.plunderer ?? 0;
  const exec = state.talents.executioner ?? 0;

  atkPct += brutalEdge * 12;
  blockPower += bastion * 4;
  fireBonus += ember * 10;
  goldBonus += plunder * 15;
  soulBonus += plunder * 15;
  critChance += exec * 2;
  critMult += exec * 0.08;

  const maxHp = Math.round(hpFlat * (1 + ironWill * 0.15) * (1 + hpPctBonus / 100));
  const atk = Math.round(atkFlat * (1 + atkPct / 100) * buildStyle.atkMult);

  return {
    maxHp,
    atk,
    def: Math.round(defFlat * (1 + defPctBonus / 100)),
    critChance: Math.min(80, Math.max(0, critChance)),
    critMult,
    blockPower: Math.min(88, Math.max(10, blockPower)),
    attackSpeed: Math.min(2.8, Math.max(0.55, attackSpeed)),
    bleedDps,
    fireBonus,
    lifeSteal: Math.min(35, lifeSteal),
    goldBonus,
    soulBonus,
    buildStyle,
  };
}

export function calcIncomingDamage(rawAtk: number, def: number, blocked: boolean, blockPower: number): number {
  const mitigation = def / (def + 35);
  let dmg = rawAtk * (1 - mitigation);
  if (blocked) {
    dmg *= 1 - blockPower / 100;
  }
  return Math.max(1, Math.round(dmg));
}

export function calcPlayerHit(
  atk: number,
  critChance: number,
  critMult: number,
  fireBonus: number,
  forceCrit: boolean,
  ambientDarkness: number,
  hasTorch: boolean,
  rng: () => number
): { damage: number; isCrit: boolean } {
  const variance = 0.9 + rng() * 0.2;
  const isCrit = forceCrit || rng() * 100 < critChance;
  const torchMult = hasTorch ? 1 + (fireBonus / 100) * (0.4 + ambientDarkness * 0.6) : 1;
  let dmg = atk * variance * torchMult;
  if (isCrit) dmg *= critMult;
  return { damage: Math.max(1, Math.round(dmg)), isCrit };
}
