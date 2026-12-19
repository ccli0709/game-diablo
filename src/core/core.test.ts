import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialState,
  equipItem,
  stepGame,
  upgradeTalent,
  reincarnateRun,
  toggleLockItem,
  registerToCodex,
  countLockedItems,
  jumpToStageBoss,
  buyFlaskFromMerchant,
  leaveMerchant,
  autoEquipBestFromInventory,
} from '../engine/gameEngine.ts';
import {
  generateItem,
  detectBuildStyle,
  shouldAutoSalvage,
  shouldAutoEquip,
  getAffixBudgetRange,
  getActiveSets,
  computeCodexBonuses,
  RARITY_COLOR,
} from './loot.ts';
import { getBiomeForDistance } from './enemies.ts';
import { computeDerivedStats } from './math.ts';
import { getEvolvedSkillInfo, getTalentTier } from './talents.ts';

const fixedRng = () => 0.25;

test('初始狀態與衍生數值正常計算', () => {
  const s = createInitialState();
  const stats = computeDerivedStats(s);
  assert.equal(stats.buildStyle.id, 'sword_shield');
  assert.ok(stats.maxHp > 100);
  assert.ok(stats.atk > 10);
});

test('環境生物群系依距離循環漸變', () => {
  assert.equal(getBiomeForDistance(0), 'dusk_woods');
  assert.equal(getBiomeForDistance(160), 'night_graveyard');
  assert.equal(getBiomeForDistance(310), 'iron_dungeon');
  assert.equal(getBiomeForDistance(460), 'dusk_woods');
});

test('裝備生成具備 6 種基礎骨架與雙手武器卸下副手邏輯', () => {
  let s = createInitialState();
  const gs = generateItem(3, fixedRng, { slot: 'mainHand', skeleton: 'greatsword', minRarity: 'rare' });
  assert.equal(gs.twoHanded, true);
  assert.ok(gs.affixes.length >= 2);
  s = { ...s, inventory: [gs] };
  s = equipItem(s, gs.id);
  assert.equal(s.equipped.mainHand?.id, gs.id);
  assert.equal(s.equipped.offHand, null);
  assert.equal(detectBuildStyle(s.equipped.mainHand, s.equipped.offHand).id, 'greatsword');
});

test('自動分解只分解低於等於目標稀有度且戰力較低的裝備', () => {
  const equipped = generateItem(2, fixedRng, { slot: 'mainHand', skeleton: 'sword', minRarity: 'rare' });
  const weakNormal = { ...generateItem(1, fixedRng, { slot: 'mainHand', skeleton: 'sword' }), rarity: 'normal' as const, power: 1 };
  const strongNormal = { ...weakNormal, power: 99999 };
  assert.equal(shouldAutoSalvage(weakNormal, 'normal', equipped), true);
  assert.equal(shouldAutoSalvage(strongNormal, 'normal', equipped), false);
});

test('推進走路會觸發敵人遭遇並進入戰鬥', () => {
  let s = createInitialState();
  let enteredCombat = false;
  for (let i = 0; i < 60; i += 1) {
    s = stepGame(s, 0.05, fixedRng);
    if (s.phase === 'combat') enteredCombat = true;
  }
  assert.ok(s.distanceM > 0);
  assert.ok(s.enemy !== null);
  assert.equal(enteredCombat, true);
});

test('升級營火天賦與輪迴保留靈魂天賦', () => {
  let s = createInitialState();
  s = { ...s, souls: 100 };
  s = upgradeTalent(s, 'brutal_edge');
  assert.equal(s.talents.brutal_edge, 1);
  s = { ...s, distanceM: 250, kills: 10, phase: 'dead' };
  const reborn = reincarnateRun(s);
  assert.equal(reborn.phase, 'walking');
  assert.equal(reborn.distanceM, 0);
  assert.equal(reborn.cycle, 2);
  assert.equal(reborn.talents.brutal_edge, 1);
});

test('Diablo 五階品質、物品等級預算與套裝傳奇加成', () => {
  assert.equal(RARITY_COLOR.set, '#3dd65b');
  assert.equal(RARITY_COLOR.legendary, '#ff7a1a');

  const low = getAffixBudgetRange(1, 3, 6);
  const high = getAffixBudgetRange(10, 3, 6);
  assert.ok(high.min > low.min && high.max > low.max);

  const leg = generateItem(5, () => 0.05, { slot: 'mainHand', skeleton: 'sword', minRarity: 'legendary' });
  assert.ok(leg.legendaryEffect !== undefined || leg.setId !== undefined);
  assert.equal(shouldAutoSalvage(leg, 'rare', leg), false);

  const base = createInitialState();
  const s1 = { ...generateItem(3, fixedRng, { slot: 'mainHand' }), rarity: 'set' as const, setId: 'ash_slayer' as const };
  const s2 = { ...generateItem(3, fixedRng, { slot: 'armor' }), rarity: 'set' as const, setId: 'ash_slayer' as const };
  const equipped = { ...base.equipped, mainHand: s1, armor: s2 };
  const sets = getActiveSets(equipped);
  assert.equal(sets.length, 1);
  assert.equal(sets[0].twoPieceActive, true);
  assert.equal(sets[0].threePieceActive, false);
});

test('自動裝備（戰力/套裝優先）、鎖定上限5項、死亡只留鎖定裝與收藏簿1/5加成', () => {
  const highNormal = { ...generateItem(2, fixedRng, { slot: 'armor' }), rarity: 'normal' as const, power: 200 };
  const lowSet = { ...generateItem(1, fixedRng, { slot: 'armor' }), rarity: 'set' as const, setId: 'iron_oath' as const, power: 80 };
  assert.equal(shouldAutoEquip(lowSet, highNormal, 'power'), false);
  assert.equal(shouldAutoEquip(lowSet, highNormal, 'set'), true);

  let s = createInitialState();
  const extraItems = Array.from({ length: 6 }, (_, i) => ({
    ...generateItem(2, fixedRng, { slot: 'relic' }),
    id: `extra_${i}`,
    power: 50 + i,
  }));
  s = { ...s, inventory: extraItems };
  for (let i = 0; i < 6; i += 1) {
    s = toggleLockItem(s, `extra_${i}`);
  }
  // 最多只能鎖定 5 項
  assert.equal(countLockedItems(s), 5);
  assert.equal(shouldAutoSalvage(s.inventory[0], 'set', s.inventory[1]), false);

  // 登記傳奇與套裝進收藏簿，獲得 1/5 屬性與全套 1/5 加成
  const leg = {
    ...generateItem(4, fixedRng, { slot: 'mainHand' }),
    id: 'leg_exec',
    rarity: 'legendary' as const,
    baseAtk: 50,
    power: 300,
    legendaryEffect: { id: 'execute_blade' as const, name: '處決之刃', desc: '低血傷+40%' },
  };
  const setA = { ...generateItem(4, fixedRng, { slot: 'helmet' }), id: 'set_a', rarity: 'set' as const, setId: 'ash_slayer' as const, power: 220 };
  const setB = { ...generateItem(4, fixedRng, { slot: 'armor' }), id: 'set_b', rarity: 'set' as const, setId: 'ash_slayer' as const, power: 220 };
  const setC = { ...generateItem(4, fixedRng, { slot: 'gloves' }), id: 'set_c', rarity: 'set' as const, setId: 'ash_slayer' as const, power: 220 };
  s = { ...s, inventory: [...s.inventory, leg, setA, setB, setC] };
  s = registerToCodex(s, 'leg_exec');
  s = registerToCodex(s, 'set_a');
  s = registerToCodex(s, 'set_b');
  s = registerToCodex(s, 'set_c');

  const cb = computeCodexBonuses(s.codex);
  assert.equal(cb.executeMult, 0.08);
  assert.equal(cb.atkPct, 4);
  assert.equal(cb.bleedDps, 5);

  // 死亡重生：未鎖定裝備全部消失，只留鎖定的 5 項，收藏簿仍在
  const reborn = reincarnateRun(s);
  assert.equal(reborn.inventory.length, 5);
  assert.equal(reborn.inventory.every((i) => i.locked), true);
  assert.equal(Object.keys(reborn.codex).length, 4);
});

test('天賦高上限升階與技能欄名稱同步演化', () => {
  let s = createInitialState();
  s = { ...s, souls: 999999 };
  for (let i = 0; i < 20; i += 1) {
    s = upgradeTalent(s, 'brutal_edge');
    s = upgradeTalent(s, 'bastion_stance');
  }
  assert.equal(getTalentTier(s.talents.brutal_edge), 2);
  assert.equal(getEvolvedSkillInfo('cleave', s.talents).name, '聖焰焚魂斬');
  assert.equal(getEvolvedSkillInfo('ward', s.talents).name, '聖焰壁壘');
  const cleaveSkill = s.skills.find((sk) => sk.id === 'cleave');
  const wardSkill = s.skills.find((sk) => sk.id === 'ward');
  assert.equal(cleaveSkill?.name, '聖焰焚魂斬');
  assert.equal(wardSkill?.name, '聖焰壁壘');
});

test('直接跳層BOSS、打敗BOSS出現商人購買血瓶與營地自動血瓶門檻', () => {
  let s = createInitialState();
  s = { ...s, stage: 3, gold: 500 };
  s = jumpToStageBoss(s, fixedRng);
  assert.equal(s.phase, 'combat');
  assert.equal(s.enemy?.category, 'boss');

  // 模擬打敗 Boss 進入商人
  s = { ...s, phase: 'merchant', skills: s.skills.map((sk) => (sk.id === 'flask' ? { ...sk, charges: 1 } : sk)) };
  s = buyFlaskFromMerchant(s);
  assert.equal(s.skills.find((sk) => sk.id === 'flask')?.charges, 2);
  assert.ok(s.gold < 500);
  s = leaveMerchant(s);
  assert.equal(s.phase, 'walking');
});

test('一鍵裝備依戰力優先與套裝優先正確換裝', () => {
  let s = createInitialState();
  const strongNormalHelm = { ...generateItem(3, fixedRng, { slot: 'helmet' }), id: 'helm_norm', rarity: 'normal' as const, power: 300 };
  const midSetHelm = { ...generateItem(2, fixedRng, { slot: 'helmet' }), id: 'helm_set', rarity: 'set' as const, setId: 'iron_oath' as const, power: 150 };
  s = { ...s, autoEquipPriority: 'power', inventory: [midSetHelm, strongNormalHelm] };

  const byPower = autoEquipBestFromInventory(s);
  assert.equal(byPower.equipped.helmet?.id, 'helm_norm');

  const bySet = autoEquipBestFromInventory({ ...s, autoEquipPriority: 'set' });
  assert.equal(bySet.equipped.helmet?.id, 'helm_set');
});
