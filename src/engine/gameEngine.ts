import {
  BIOMES,
  LANDMARK_META,
  LANDMARK_ORDER,
  generateNodeChoices,
  getBiomeForDistance,
  spawnEnemy,
} from '../core/enemies.ts';
import {
  MAX_LOCKED_ITEMS,
  RARITY_ORDER,
  buildCodexEntry,
  computeCodexBonuses,
  createStarterEquipment,
  generateItem,
  getActiveLegendaryIds,
  getActiveSets,
  salvageValue,
  shouldAutoEquip,
  shouldAutoSalvage,
} from '../core/loot.ts';
import { calcIncomingDamage, calcPlayerHit, computeDerivedStats } from '../core/math.ts';
import { getRuntimeOverrides } from '../core/runtimeOverrides.ts';
import { TALENTS, getEvolvedSkillInfo, getTalentCost } from '../core/talents.ts';
import type {
  EquipSlot,
  FloatingText,
  GameState,
  Item,
  Rarity,
} from '../core/types.ts';

let floatSeq = 1;
function makeFloat(
  text: string,
  color: string,
  x: number,
  y: number,
  size: FloatingText['size'] = 'md',
  maxLife = 0.85
): FloatingText {
  floatSeq += 1;
  return {
    id: `ft_${floatSeq}`,
    text,
    color,
    x,
    y,
    size,
    life: maxLife,
    maxLife,
  };
}

export function createInitialState(): GameState {
  const equipped = createStarterEquipment();
  const base: GameState = {
    phase: 'walking',
    distanceM: 0,
    bestDistanceM: 0,
    cycle: 1,
    biome: 'dusk_woods',
    stage: 1,
    kills: 0,
    totalKills: 0,
    encountersSinceEvent: 0,

    gold: 0,
    souls: 0,
    pendingSouls: 0,

    hp: 165,
    stamina: 100,
    torchFuel: 100,
    atkBuffPct: 0,
    atkBuffBattles: 0,

    playerAttackTimer: 0.4,
    playerSwingAnim: 0,
    playerBlockAnim: 0,
    playerCritReady: false,
    parryWindowActive: false,

    hitstopTimer: 0,
    impactFrameTimer: 0,
    screenShakeTimer: 0,
    bloodOverlay: 0,

    walkScroll: 0,
    enemy: null,
    landmark: null,
    nextLandmarkM: 100,
    eventOptions: null,

    skills: [
      { id: 'cleave', name: '裂魂斬', cooldown: 0, maxCooldown: 6 },
      { id: 'ward', name: '鐵壁格擋', cooldown: 0, maxCooldown: 8 },
      { id: 'flask', name: '血瓶', cooldown: 0, maxCooldown: 12, charges: 3, maxCharges: 3 },
    ],
    autoSkills: true,
    autoBlock: true,
    autoSalvageMaxRarity: 'normal',
    autoEquipEnabled: false,
    autoEquipPriority: 'power',
    autoEventChoice: 'manual',
    autoFlaskMode: 'below_50',
    lastKilledBoss: false,
    powerSaveMode: false,

    equipped,
    inventory: [],
    talents: {},
    codex: {},

    floatingTexts: [],
    lootBeams: [],
    lastOfflineGain: null,
    lastSavedAt: Date.now(),
  };
  const derived = computeDerivedStats(base);
  base.hp = derived.maxHp;
  return base;
}

function addFloating(state: GameState, ft: FloatingText): void {
  state.floatingTexts.push(ft);
  if (state.floatingTexts.length > 14) {
    state.floatingTexts.splice(0, state.floatingTexts.length - 14);
  }
}

function pushToInventoryOrSalvage(state: GameState, item: Item): void {
  const current = state.equipped[item.slot];
  if (shouldAutoSalvage(item, state.autoSalvageMaxRarity, current)) {
    const val = salvageValue(item);
    state.gold += val;
    addFloating(state, makeFloat(`自動分解 +${val}G`, '#a89f91', 50, 62, 'sm', 1.0));
    return;
  }

  state.inventory.unshift(item);
  if (state.inventory.length > 36) {
    // 優先淘汰末尾未鎖定的裝備，避免把鎖定裝擠掉
    const idxToDrop = [...state.inventory]
      .reverse()
      .findIndex((i) => !i.locked);
    if (idxToDrop !== -1) {
      const realIdx = state.inventory.length - 1 - idxToDrop;
      const [dropped] = state.inventory.splice(realIdx, 1);
      if (dropped) state.gold += salvageValue(dropped);
    }
  }
}

function grantLoot(state: GameState, item: Item): void {
  const current = state.equipped[item.slot];

  // 1. 自動裝備判斷
  if (state.autoEquipEnabled && shouldAutoEquip(item, current, state.autoEquipPriority)) {
    const nextEquipped = { ...state.equipped };
    const displaced: Item[] = [];
    if (current) displaced.push(current);

    if (item.slot === 'mainHand' && item.twoHanded && nextEquipped.offHand) {
      displaced.push(nextEquipped.offHand);
      nextEquipped.offHand = null;
    }
    if (item.slot === 'offHand' && nextEquipped.mainHand?.twoHanded) {
      displaced.push(nextEquipped.mainHand);
      nextEquipped.mainHand = null;
    }

    nextEquipped[item.slot] = item;
    state.equipped = nextEquipped;
    addFloating(state, makeFloat(`自動裝備 ${item.name}`, '#74c0fc', 50, 56, 'sm', 1.1));

    for (const oldItem of displaced) {
      pushToInventoryOrSalvage(state, oldItem);
    }
  } else {
    pushToInventoryOrSalvage(state, item);
  }

  if (RARITY_ORDER[item.rarity] >= 1) {
    state.lootBeams.push({
      id: `beam_${item.id}`,
      rarity: item.rarity,
      itemName: item.name,
      life: 2.2,
      maxLife: 2.2,
    });
  }
}

function handleEnemyKilled(state: GameState, rng: () => number): void {
  const enemy = state.enemy;
  if (!enemy) return;
  enemy.state = 'dying';
  enemy.deathTimer = 0.65;
  enemy.windupTimer = 0;

  const stats = computeDerivedStats(state);
  const isBoss = enemy.category === 'boss';
  state.lastKilledBoss = isBoss;

  const baseGold = (isBoss ? 65 : 14) + enemy.level * (isBoss ? 22 : 6);
  const goldGain = Math.round(baseGold * (1 + stats.goldBonus / 100));
  const baseSouls = isBoss ? 24 + enemy.level * 8 : 3 + Math.floor(enemy.level * 0.9);
  const soulGain = Math.round(baseSouls * (1 + stats.soulBonus / 100));

  state.gold += goldGain;
  state.pendingSouls += soulGain;
  state.kills += 1;
  state.totalKills += 1;
  state.encountersSinceEvent += 1;
  if (state.atkBuffBattles > 0) state.atkBuffBattles -= 1;

  state.bloodOverlay = Math.min(1, state.bloodOverlay + (isBoss ? 0.65 : 0.35));
  state.screenShakeTimer = Math.max(state.screenShakeTimer, isBoss ? 0.32 : 0.16);
  state.impactFrameTimer = Math.max(state.impactFrameTimer, isBoss ? 0.09 : 0.05);

  addFloating(
    state,
    makeFloat(isBoss ? '斬首!' : '擊殺!', '#ff3b30', 50, 34, 'comic', 0.95)
  );
  addFloating(state, makeFloat(`+${goldGain}G  +${soulGain}魂`, '#f4c542', 50, 48, 'sm', 1.1));

  // 掉落裝備
  const ov = getRuntimeOverrides();
  const dropRate = ov?.dropRate ?? 0.48;
  const bossMinRarity = ov?.bossLootMinRarity ?? 'rare';
  if (isBoss || rng() < dropRate) {
    const minRarity: Rarity = isBoss ? bossMinRarity : 'normal';
    const item = generateItem(state.stage, rng, { minRarity });
    grantLoot(state, item);
  }
}

function triggerPlayerBlock(state: GameState, isManual: boolean): void {
  const enemy = state.enemy;
  const stats = computeDerivedStats(state);
  state.playerBlockAnim = 0.28;

  if (!enemy || enemy.state !== 'fighting' || enemy.windupTimer <= 0) {
    return;
  }

  // 傳奇特效：荊棘聖壁（格擋時反彈攻擊力 90%；收藏簿永久 1/5 => 18%）
  const legendaries = getActiveLegendaryIds(state.equipped);
  const codexBonus = computeCodexBonuses(state.codex ?? {});
  if (enemy && enemy.state === 'fighting') {
    const ratio = legendaries.has('thorns_aegis') ? 0.9 : codexBonus.thornsRatio;
    if (ratio > 0) {
      const thornsDmg = Math.max(1, Math.round(stats.atk * ratio));
      enemy.hp -= thornsDmg;
      addFloating(state, makeFloat(`荊棘 ${thornsDmg}`, '#ff922b', 62, 42, 'sm', 0.8));
    }
  }

  // 完美格擋（手動點擊紅光前搖）
  if (isManual) {
    enemy.windupTimer = 0;
    enemy.attackTimer = enemy.attackInterval;
    enemy.stunTimer = 0.85;
    state.playerCritReady = true; // 下次攻擊強制暴擊（武器發紅）
    state.stamina = Math.min(100, state.stamina + 22);
    state.hitstopTimer = 0.085; // 85ms 頓幀
    state.impactFrameTimer = 0.08;
    state.screenShakeTimer = 0.22;
    addFloating(state, makeFloat('CLANG! 完美格擋', '#fff1b8', 50, 30, 'comic', 1.0));
    addFloating(state, makeFloat('暴擊蓄勢!', '#ff5e3a', 50, 42, 'md', 0.9));
    return;
  }

  // 自動普通格擋（消耗架勢）
  if (state.stamina >= 18) {
    state.stamina -= 18;
    const dmg = calcIncomingDamage(enemy.atk, stats.def, true, stats.blockPower);
    state.hp = Math.max(0, state.hp - dmg);
    enemy.windupTimer = 0;
    enemy.attackTimer = enemy.attackInterval;
    addFloating(state, makeFloat(`格擋 -${dmg}`, '#9bd0ff', 42, 56, 'sm', 0.8));
    if (state.hp <= 0) triggerDeath(state);
  }
}

function triggerDeath(state: GameState): void {
  state.phase = 'dead';
  state.hp = 0;
  state.bloodOverlay = 0.9;
  state.impactFrameTimer = 0.12;
  state.souls += state.pendingSouls;
  addFloating(state, makeFloat('力竭倒下...', '#ff2e2e', 50, 40, 'comic', 1.4));
}

export function stepGame(state: GameState, rawDtSec: number, rng: () => number): GameState {
  const dt = Math.min(0.1, Math.max(0, rawDtSec));
  if (dt <= 0) return state;

  // 複製頂層避免 React/Zustand 偵測不到變更
  const next: GameState = {
    ...state,
    skills: state.skills.map((s) => ({ ...s })),
    floatingTexts: state.floatingTexts.map((f) => ({ ...f })),
    lootBeams: state.lootBeams.map((b) => ({ ...b })),
    enemy: state.enemy ? { ...state.enemy } : null,
    landmark: state.landmark ? { ...state.landmark } : null,
  };

  // 特效倒數（頓幀期間暫停戰鬥邏輯，保留視覺震動/閃幀）
  next.impactFrameTimer = Math.max(0, next.impactFrameTimer - dt);
  next.screenShakeTimer = Math.max(0, next.screenShakeTimer - dt);
  next.bloodOverlay = Math.max(0, next.bloodOverlay - dt * 0.45);
  next.playerSwingAnim = Math.max(0, next.playerSwingAnim - dt);
  next.playerBlockAnim = Math.max(0, next.playerBlockAnim - dt);

  next.floatingTexts = next.floatingTexts
    .map((f) => ({ ...f, life: f.life - dt, y: f.y - dt * 16 }))
    .filter((f) => f.life > 0);
  next.lootBeams = next.lootBeams
    .map((b) => ({ ...b, life: b.life - dt }))
    .filter((b) => b.life > 0);

  if (next.hitstopTimer > 0) {
    next.hitstopTimer = Math.max(0, next.hitstopTimer - dt);
    return next;
  }

  // 技能冷卻
  for (const sk of next.skills) {
    if (sk.cooldown > 0) sk.cooldown = Math.max(0, sk.cooldown - dt);
  }

  // 死亡、事件抉擇或商人介面時停住世界
  if (next.phase === 'dead' || next.phase === 'event' || next.phase === 'merchant') {
    return next;
  }

  const stats = computeDerivedStats(next);
  const biomeCfg = BIOMES[next.biome];
  const hasTorch = next.equipped.offHand?.visual?.skeleton === 'torch';

  // 火把微幅消耗/自動回復
  if (hasTorch) {
    next.torchFuel = Math.min(100, next.torchFuel + dt * 4);
  } else {
    next.torchFuel = Math.max(15, next.torchFuel - dt * (0.4 + biomeCfg.ambientDarkness * 0.5));
  }

  // 架勢值自然回復
  next.stamina = Math.min(100, next.stamina + dt * 11);

  // 走路推進階段
  if (next.phase === 'walking') {
    const walkSpeedMps = 7.5;
    next.distanceM += walkSpeedMps * dt;
    next.walkScroll += dt * 1.65;
    next.bestDistanceM = Math.max(next.bestDistanceM, Math.floor(next.distanceM));

    const newStage = Math.floor(next.distanceM / 100) + 1;
    if (newStage !== next.stage) {
      next.stage = newStage;
    }
    next.biome = getBiomeForDistance(next.distanceM);

    // 里程碑地標（每 100m）
    if (!next.landmark && next.distanceM >= next.nextLandmarkM - 28) {
      const idx = Math.floor(next.nextLandmarkM / 100 - 1) % LANDMARK_ORDER.length;
      const kind = LANDMARK_ORDER[idx];
      next.landmark = {
        kind,
        name: LANDMARK_META[kind].name,
        distanceM: next.nextLandmarkM,
        progress: 0,
      };
    }
    if (next.landmark) {
      next.landmark.progress = Math.min(1.15, (next.distanceM - (next.landmark.distanceM - 28)) / 32);
      if (next.landmark.progress >= 1.15) {
        next.landmark = null;
        next.nextLandmarkM += 100;
      }
    }

    // 敵人從遠方走近
    if (!next.enemy) {
      const isBoss = next.kills > 0 && next.kills % 8 === 0;
      next.enemy = spawnEnemy(next.biome, next.stage, isBoss, rng);
    } else if (next.enemy.state === 'approaching') {
      next.enemy.approachProgress = Math.min(1, next.enemy.approachProgress + dt * 0.62);
      if (next.enemy.approachProgress >= 1) {
        next.enemy.state = 'fighting';
        next.phase = 'combat';
        next.playerAttackTimer = 0.25;
      }
    }
    return next;
  }

  // 戰鬥階段
  const enemy = next.enemy;
  if (!enemy) {
    next.phase = 'walking';
    return next;
  }

  enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
  enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);

  if (enemy.state === 'dying') {
    enemy.deathTimer -= dt;
    if (enemy.deathTimer <= 0) {
      next.enemy = null;
      // 打敗 Boss 後出現商人可購買血瓶
      if (next.lastKilledBoss && next.hp > 0) {
        next.lastKilledBoss = false;
        next.phase = 'merchant';
        return next;
      }
      // 每 3~4 戰觸發一次路線抉擇節點事件
      if (next.encountersSinceEvent >= 3 && next.hp > 0) {
        next.encountersSinceEvent = 0;
        const options = generateNodeChoices(next.stage, rng);
        if (next.autoEventChoice && next.autoEventChoice !== 'manual') {
          const picked =
            next.autoEventChoice === 'random'
              ? options[Math.floor(rng() * options.length) % options.length]
              : options.find((o) => o.effect.kind === next.autoEventChoice) ?? options[0];
          const resolved = chooseNodeEvent(
            { ...next, phase: 'event', eventOptions: options },
            picked.id,
            rng
          );
          return resolved;
        }
        next.phase = 'event';
        next.eventOptions = options;
      } else {
        next.phase = 'walking';
      }
    }
    return next;
  }

  // 流血 DoT
  if (enemy.bleedTimer > 0 && enemy.bleedDps > 0) {
    enemy.bleedTimer = Math.max(0, enemy.bleedTimer - dt);
    enemy.hp -= enemy.bleedDps * dt;
    if (enemy.hp <= 0) {
      enemy.hp = 0;
      handleEnemyKilled(next, rng);
      return next;
    }
  }

  // 獨立血瓶自動使用門檻（營地可設定）
  const flaskMode = next.autoFlaskMode ?? 'below_50';
  if (flaskMode !== 'off') {
    const threshold =
      flaskMode === 'below_30' ? 0.3 : flaskMode === 'below_70' ? 0.7 : 0.5;
    const flask = next.skills.find((s) => s.id === 'flask');
    if (flask && flask.cooldown <= 0 && (flask.charges ?? 0) > 0 && next.hp < stats.maxHp * threshold) {
      useSkill(next, 'flask', rng);
    }
  }

  // 自動技能施放（攻擊與格擋）
  if (next.autoSkills) {
    const cleave = next.skills.find((s) => s.id === 'cleave');
    if (cleave && cleave.cooldown <= 0) {
      useSkill(next, 'cleave', rng);
      if (enemy.hp <= 0) return next;
    }
    const ward = next.skills.find((s) => s.id === 'ward');
    if (ward && ward.cooldown <= 0 && enemy.windupTimer > 0 && enemy.windupTimer < 0.4) {
      useSkill(next, 'ward', rng);
    }
  }

  // 玩家自動普攻
  next.playerAttackTimer -= dt * stats.attackSpeed;
  if (next.playerAttackTimer <= 0) {
    next.playerAttackTimer = 1.05;
    next.playerSwingAnim = 0.24;

    const { damage: rawDamage, isCrit } = calcPlayerHit(
      stats.atk,
      stats.critChance,
      stats.critMult,
      stats.fireBonus,
      next.playerCritReady,
      biomeCfg.ambientDarkness,
      hasTorch,
      rng
    );
    const legendaries = getActiveLegendaryIds(next.equipped);
    const codexBonus = computeCodexBonuses(next.codex ?? {});
    const ashThreeActive = getActiveSets(next.equipped).some(
      (s) => s.def.id === 'ash_slayer' && s.threePieceActive
    );
    let damage = rawDamage;
    // 傳奇特效：處決之刃（低於 35% 血量傷害 +40%；收藏簿永久 1/5 => +8%）
    if (enemy.hp / Math.max(1, enemy.maxHp) < 0.35) {
      if (legendaries.has('execute_blade')) {
        damage = Math.round(damage * 1.4);
      } else if (codexBonus.executeMult > 0) {
        damage = Math.round(damage * (1 + codexBonus.executeMult));
      }
    }
    // 套裝特效：灰燼屠戮者 (3) 對流血敵人傷害 +25%（收藏簿永久 1/5 => +5%）
    if (enemy.bleedTimer > 0) {
      if (ashThreeActive) {
        damage = Math.round(damage * 1.25);
      } else if (codexBonus.bleedDmgMult > 0) {
        damage = Math.round(damage * (1 + codexBonus.bleedDmgMult));
      }
    }
    next.playerCritReady = false;
    enemy.hp -= damage;
    enemy.hitFlashTimer = 0.12;

    // 傳奇特效：餘燼爆裂（暴擊時額外造成 35% 火焰爆炸；收藏簿永久 1/5 => 7%）
    if (isCrit) {
      const novaRatio = legendaries.has('ember_nova') ? 0.35 : codexBonus.emberNovaRatio;
      if (novaRatio > 0) {
        const novaDmg = Math.max(1, Math.round(damage * novaRatio));
        enemy.hp -= novaDmg;
        addFloating(next, makeFloat(`爆裂 ${novaDmg}`, '#ff7a1a', 58, 28, 'sm', 0.75));
      }
    }

    if (stats.bleedDps > 0) {
      enemy.bleedDps = stats.bleedDps;
      enemy.bleedTimer = 3.0;
    }
    if (stats.lifeSteal > 0) {
      next.hp = Math.min(stats.maxHp, next.hp + Math.round((damage * stats.lifeSteal) / 100));
    }

    if (isCrit) {
      next.hitstopTimer = Math.max(next.hitstopTimer, 0.055);
      next.screenShakeTimer = Math.max(next.screenShakeTimer, 0.12);
      addFloating(
        next,
        makeFloat(`暴擊 ${damage}!`, '#ff6b1a', 38 + rng() * 24, 34, 'lg', 0.9)
      );
    } else {
      addFloating(
        next,
        makeFloat(`${damage}`, '#f0e6d2', 36 + rng() * 28, 38, 'md', 0.72)
      );
    }

    if (enemy.hp <= 0) {
      enemy.hp = 0;
      handleEnemyKilled(next, rng);
      return next;
    }
  }

  // 敵人 AI 與紅光前搖
  if (enemy.stunTimer <= 0) {
    if (enemy.windupTimer > 0) {
      enemy.windupTimer -= dt;
      next.parryWindowActive = true;
      if (enemy.windupTimer <= 0) {
        next.parryWindowActive = false;
        if (next.autoBlock && next.stamina >= 18 && rng() < 0.35) {
          triggerPlayerBlock(next, false);
        } else {
          const dmg = calcIncomingDamage(enemy.atk, stats.def, false, stats.blockPower);
          next.hp = Math.max(0, next.hp - dmg);
          next.bloodOverlay = Math.min(1, next.bloodOverlay + 0.38);
          next.screenShakeTimer = Math.max(next.screenShakeTimer, 0.18);
          addFloating(next, makeFloat(`-${dmg}`, '#ff4d4f', 50, 62, 'lg', 0.85));
          if (next.hp <= 0) {
            triggerDeath(next);
          }
        }
        enemy.attackTimer = enemy.attackInterval;
      }
    } else {
      next.parryWindowActive = false;
      enemy.attackTimer -= dt;
      if (enemy.attackTimer <= 0) {
        enemy.windupTimer = enemy.windupDuration;
      }
    }
  }

  return next;
}

export function manualParryOrStrike(state: GameState, rng: () => number): GameState {
  const next: GameState = {
    ...state,
    enemy: state.enemy ? { ...state.enemy } : null,
    floatingTexts: state.floatingTexts.map((f) => ({ ...f })),
    lootBeams: state.lootBeams.map((b) => ({ ...b })),
  };
  if (next.phase !== 'combat' || !next.enemy || next.enemy.state !== 'fighting') {
    return next;
  }

  // 敵人正在紅光前搖 -> 觸發完美格擋
  if (next.enemy.windupTimer > 0) {
    triggerPlayerBlock(next, true);
    return next;
  }

  // 否則點擊雙手區 = 輕微加速普攻（不破壞放置輕鬆感）
  next.playerAttackTimer -= 0.25;
  next.playerSwingAnim = 0.18;
  const stats = computeDerivedStats(next);
  const dmg = Math.max(1, Math.round(stats.atk * 0.28 * (0.9 + rng() * 0.2)));
  next.enemy.hp -= dmg;
  next.enemy.hitFlashTimer = 0.08;
  addFloating(next, makeFloat(`斬 ${dmg}`, '#d9d0c1', 42 + rng() * 16, 42, 'sm', 0.55));
  if (next.enemy.hp <= 0) {
    next.enemy.hp = 0;
    handleEnemyKilled(next, rng);
  }
  return next;
}

export function useSkill(
  state: GameState,
  skillId: 'cleave' | 'ward' | 'flask',
  rng: () => number
): GameState {
  const next = state;
  const sk = next.skills.find((s) => s.id === skillId);
  if (!sk || sk.cooldown > 0) return next;
  const stats = computeDerivedStats(next);

  if (skillId === 'flask') {
    if ((sk.charges ?? 0) <= 0) return next;
    sk.charges = (sk.charges ?? 1) - 1;
    sk.cooldown = sk.maxCooldown;
    const evolved = getEvolvedSkillInfo('flask', next.talents);
    const heal = Math.round(stats.maxHp * evolved.healPct);
    next.hp = Math.min(stats.maxHp, next.hp + heal);
    addFloating(next, makeFloat(`${evolved.name} +${heal}`, '#69db7c', 50, 60, 'md', 0.9));
    return next;
  }

  if (skillId === 'ward') {
    sk.cooldown = sk.maxCooldown;
    next.stamina = 100;
    next.playerBlockAnim = 0.35;
    const evolved = getEvolvedSkillInfo('ward', next.talents);
    if (evolved.healPct > 0) {
      const heal = Math.round(stats.maxHp * evolved.healPct);
      next.hp = Math.min(stats.maxHp, next.hp + heal);
    }
    if (next.enemy && next.enemy.windupTimer > 0) {
      triggerPlayerBlock(next, true);
    } else {
      addFloating(next, makeFloat(`${evolved.name}!`, '#9bd0ff', 50, 56, 'sm', 0.85));
    }
    return next;
  }

  if (skillId === 'cleave' && next.enemy && next.enemy.state === 'fighting') {
    sk.cooldown = sk.maxCooldown;
    next.playerSwingAnim = 0.32;
    const evolved = getEvolvedSkillInfo('cleave', next.talents);
    const dmg = Math.round(stats.atk * evolved.powerMult * (0.95 + rng() * 0.1));
    next.enemy.hp -= dmg;
    next.enemy.hitFlashTimer = 0.16;
    next.hitstopTimer = Math.max(next.hitstopTimer, 0.06);
    next.screenShakeTimer = Math.max(next.screenShakeTimer, 0.18);
    addFloating(next, makeFloat(`${evolved.name}! ${dmg}`, '#ff922b', 50, 32, 'comic', 0.95));
    if (next.enemy.hp <= 0) {
      next.enemy.hp = 0;
      handleEnemyKilled(next, rng);
    }
  }
  return next;
}

export function chooseNodeEvent(
  state: GameState,
  optionId: string,
  rng: () => number
): GameState {
  if (state.phase !== 'event' || !state.eventOptions) return state;
  const opt = state.eventOptions.find((o) => o.id === optionId);
  if (!opt) return state;

  const next: GameState = {
    ...state,
    inventory: [...state.inventory],
    floatingTexts: [...state.floatingTexts],
    lootBeams: [...state.lootBeams],
    eventOptions: null,
    phase: 'walking',
  };
  const stats = computeDerivedStats(next);

  if (opt.effect.kind === 'heal') {
    const heal = Math.round((stats.maxHp * opt.effect.pct) / 100);
    next.hp = Math.min(stats.maxHp, next.hp + heal);
    next.stamina = 100;
    addFloating(next, makeFloat(`營火回復 +${heal}`, '#69db7c', 50, 48, 'md', 1.2));
  } else if (opt.effect.kind === 'loot') {
    const item = generateItem(next.stage, rng, { minRarity: opt.effect.minRarity });
    grantLoot(next, item);
    addFloating(next, makeFloat(`獲得 ${item.name}`, '#f4c542', 50, 44, 'md', 1.3));
  } else if (opt.effect.kind === 'buff_atk') {
    next.atkBuffPct = opt.effect.pct;
    next.atkBuffBattles = opt.effect.battles;
    addFloating(next, makeFloat(`血怒! 攻擊+${opt.effect.pct}%`, '#ff5e3a', 50, 44, 'md', 1.2));
  } else if (opt.effect.kind === 'souls') {
    next.pendingSouls += opt.effect.amount;
    addFloating(next, makeFloat(`+${opt.effect.amount} 靈魂`, '#9775fa', 50, 44, 'md', 1.2));
  } else if (opt.effect.kind === 'gold') {
    next.gold += opt.effect.amount;
    addFloating(next, makeFloat(`+${opt.effect.amount} 金幣`, '#f4c542', 50, 44, 'md', 1.2));
  }

  return next;
}

export function equipItem(state: GameState, itemId: string): GameState {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return state;
  const item = state.inventory[idx];
  const inv = [...state.inventory];
  inv.splice(idx, 1);

  const equipped = { ...state.equipped };
  const prev = equipped[item.slot];
  if (prev) inv.unshift(prev);

  // 雙手武器佔掉副手
  if (item.slot === 'mainHand' && item.twoHanded && equipped.offHand) {
    inv.unshift(equipped.offHand);
    equipped.offHand = null;
  }
  // 裝備副手時若主手是雙手武器，卸下主手
  if (item.slot === 'offHand' && equipped.mainHand?.twoHanded) {
    inv.unshift(equipped.mainHand);
    equipped.mainHand = null;
  }

  equipped[item.slot] = item;
  const next: GameState = { ...state, equipped, inventory: inv };
  const stats = computeDerivedStats(next);
  next.hp = Math.min(next.hp, stats.maxHp);
  return next;
}

/** 依目前 autoEquipPriority（戰力優先 / 套裝優先）一鍵換上背包內最佳裝備 */
export function autoEquipBestFromInventory(state: GameState): GameState {
  let next = state;
  const sortedCandidates = [...state.inventory].sort((a, b) => {
    if (state.autoEquipPriority === 'set') {
      const aSet = a.rarity === 'set' ? 1 : 0;
      const bSet = b.rarity === 'set' ? 1 : 0;
      if (aSet !== bSet) return bSet - aSet;
    }
    return b.power - a.power;
  });

  for (const candidate of sortedCandidates) {
    const stillInInv = next.inventory.some((i) => i.id === candidate.id);
    if (!stillInInv) continue;
    const current = next.equipped[candidate.slot];
    if (shouldAutoEquip(candidate, current, next.autoEquipPriority)) {
      next = equipItem(next, candidate.id);
    }
  }
  return next;
}

export function salvageItem(state: GameState, itemId: string): GameState {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return state;
  const inv = [...state.inventory];
  const [item] = inv.splice(idx, 1);
  return { ...state, inventory: inv, gold: state.gold + salvageValue(item) };
}

export function upgradeTalent(state: GameState, talentId: string): GameState {
  const def = TALENTS.find((t) => t.id === talentId);
  if (!def) return state;
  const rank = state.talents[talentId] ?? 0;
  if (rank >= def.maxRank) return state;
  const cost = getTalentCost(def, rank);
  if (state.souls < cost) return state;

  const nextTalents = { ...state.talents, [talentId]: rank + 1 };
  const next: GameState = {
    ...state,
    souls: state.souls - cost,
    talents: nextTalents,
    skills: state.skills.map((sk) => ({
      ...sk,
      name: getEvolvedSkillInfo(sk.id, nextTalents).name,
    })),
  };
  const stats = computeDerivedStats(next);
  if (talentId === 'iron_will') {
    next.hp = Math.min(stats.maxHp, next.hp + Math.round(stats.maxHp * 0.12));
  }
  return next;
}

export function countLockedItems(state: GameState): number {
  let count = 0;
  for (const item of Object.values(state.equipped)) {
    if (item?.locked) count += 1;
  }
  for (const item of state.inventory) {
    if (item.locked) count += 1;
  }
  return count;
}

export function toggleLockItem(state: GameState, itemId: string): GameState {
  const lockedCount = countLockedItems(state);
  const nextEquipped = { ...state.equipped };
  for (const slot of Object.keys(nextEquipped) as EquipSlot[]) {
    const item = nextEquipped[slot];
    if (item && item.id === itemId) {
      if (!item.locked && lockedCount >= MAX_LOCKED_ITEMS) return state;
      nextEquipped[slot] = { ...item, locked: !item.locked };
      return { ...state, equipped: nextEquipped };
    }
  }
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return state;
  const target = state.inventory[idx];
  if (!target.locked && lockedCount >= MAX_LOCKED_ITEMS) return state;
  const nextInv = [...state.inventory];
  nextInv[idx] = { ...target, locked: !target.locked };
  return { ...state, inventory: nextInv };
}

export function registerToCodex(state: GameState, itemId: string): GameState {
  let target: Item | null = null;
  for (const item of Object.values(state.equipped)) {
    if (item && item.id === itemId) {
      target = item;
      break;
    }
  }
  if (!target) {
    target = state.inventory.find((i) => i.id === itemId) ?? null;
  }
  if (!target) return state;

  const entry = buildCodexEntry(target);
  if (!entry) return state;

  const existing = state.codex?.[entry.key];
  if (existing && existing.sourcePower >= entry.sourcePower) {
    return state;
  }

  return {
    ...state,
    codex: {
      ...(state.codex ?? {}),
      [entry.key]: entry,
    },
  };
}

export function reincarnateRun(state: GameState): GameState {
  // 死亡重生後裝備全部噴掉（消失），只留下被鎖定的裝備
  const nextEquipped = { ...state.equipped };
  for (const slot of Object.keys(nextEquipped) as EquipSlot[]) {
    const item = nextEquipped[slot];
    if (item && !item.locked) {
      nextEquipped[slot] = null;
    }
  }
  const nextInventory = state.inventory.filter((i) => Boolean(i.locked));

  // 若身上沒有鎖定主武器，補回基礎長劍避免無法戰鬥
  if (!nextEquipped.mainHand) {
    nextEquipped.mainHand = createStarterEquipment().mainHand;
  }

  const next: GameState = {
    ...state,
    phase: 'walking',
    cycle: state.cycle + 1,
    distanceM: 0,
    stage: 1,
    biome: 'dusk_woods',
    kills: 0,
    encountersSinceEvent: 0,
    pendingSouls: 0,
    stamina: 100,
    torchFuel: 100,
    atkBuffPct: 0,
    atkBuffBattles: 0,
    equipped: nextEquipped,
    inventory: nextInventory,
    enemy: null,
    landmark: null,
    nextLandmarkM: 100,
    eventOptions: null,
    bloodOverlay: 0,
    hitstopTimer: 0,
    impactFrameTimer: 0,
    floatingTexts: [],
    lootBeams: [],
    skills: state.skills.map((s) => ({
      ...s,
      cooldown: 0,
      charges: s.maxCharges,
    })),
  };
  const stats = computeDerivedStats(next);
  next.hp = stats.maxHp;
  return next;
}

export function applyOfflineProgress(state: GameState, nowMs: number): GameState {
  const elapsedSec = Math.floor((nowMs - state.lastSavedAt) / 1000);
  if (elapsedSec < 30) return state;

  const capped = Math.min(elapsedSec, 8 * 3600);
  const stats = computeDerivedStats(state);
  const distGain = Math.round(capped * 0.45);
  const goldGain = Math.round(capped * (0.6 + state.stage * 0.25) * (1 + stats.goldBonus / 100));
  const soulGain = Math.round((capped / 45) * (1 + state.stage * 0.3) * (1 + stats.soulBonus / 100));

  return {
    ...state,
    distanceM: state.distanceM + distGain,
    bestDistanceM: Math.max(state.bestDistanceM, Math.floor(state.distanceM + distGain)),
    gold: state.gold + goldGain,
    pendingSouls: state.pendingSouls + soulGain,
    lastOfflineGain: {
      seconds: capped,
      gold: goldGain,
      souls: soulGain,
      distanceM: distGain,
    },
    lastSavedAt: nowMs,
  };
}

export function getFlaskPrice(stage: number): number {
  return 25 + Math.max(1, stage) * 10;
}

export function jumpToStageBoss(state: GameState, rng: () => number): GameState {
  if (state.phase === 'dead' || state.phase === 'event' || state.phase === 'merchant') {
    return state;
  }
  if (state.enemy?.category === 'boss') {
    return state;
  }
  const boss = spawnEnemy(state.biome, state.stage, true, rng);
  boss.approachProgress = 1;
  boss.state = 'fighting';

  const next: GameState = {
    ...state,
    phase: 'combat',
    enemy: boss,
    playerAttackTimer: 0.35,
    floatingTexts: [...state.floatingTexts],
  };
  addFloating(next, makeFloat(`直面第 ${next.stage} 層 BOSS!`, '#ff6b1a', 50, 30, 'comic', 1.1));
  return next;
}

export function buyFlaskFromMerchant(state: GameState): GameState {
  if (state.phase !== 'merchant') return state;
  const flask = state.skills.find((s) => s.id === 'flask');
  if (!flask) return state;
  const maxC = flask.maxCharges ?? 3;
  const curC = flask.charges ?? 0;
  if (curC >= maxC) return state;

  const price = getFlaskPrice(state.stage);
  if (state.gold < price) return state;

  return {
    ...state,
    gold: state.gold - price,
    skills: state.skills.map((s) =>
      s.id === 'flask' ? { ...s, charges: Math.min(maxC, curC + 1) } : s
    ),
  };
}

export function leaveMerchant(state: GameState): GameState {
  if (state.phase !== 'merchant') return state;
  return {
    ...state,
    phase: 'walking',
  };
}

export function unequipSlot(state: GameState, slot: EquipSlot): GameState {
  const item = state.equipped[slot];
  if (!item) return state;
  return {
    ...state,
    equipped: { ...state.equipped, [slot]: null },
    inventory: [item, ...state.inventory],
  };
}
