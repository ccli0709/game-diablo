import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState, equipItem, stepGame, upgradeTalent, reincarnateRun } from '../engine/gameEngine.ts';
import { generateItem, detectBuildStyle, shouldAutoSalvage, getAffixBudgetRange, getActiveSets, RARITY_COLOR } from './loot.ts';
import { getBiomeForDistance } from './enemies.ts';
import { computeDerivedStats } from './math.ts';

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
