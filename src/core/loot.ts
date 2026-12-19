import { getRuntimeOverrides } from './runtimeOverrides.ts';
import type {
  Affix,
  AutoEquipPriority,
  BuildStyle,
  CodexEntry,
  EquipSlot,
  Item,
  LegendaryEffect,
  Rarity,
  SetId,
  WeaponSkeleton,
  WeaponVisual,
} from './types.ts';

export const MAX_LOCKED_ITEMS = 5;

export const RARITY_ORDER: Record<Rarity, number> = {
  normal: 0,
  magic: 1,
  rare: 2,
  legendary: 3,
  set: 3, // 與傳奇同屬頂級品質
};

/** Diablo 五階品質色碼：白普通 / 藍魔法 / 黃稀有 / 橘傳奇 / 綠套裝 */
export const RARITY_COLOR: Record<Rarity, string> = {
  normal: '#e8e2d6',
  magic: '#5c9eff',
  rare: '#f4c542',
  legendary: '#ff7a1a',
  set: '#3dd65b',
};

export const RARITY_LABEL: Record<Rarity, string> = {
  normal: '普通',
  magic: '魔法',
  rare: '稀有',
  legendary: '傳奇',
  set: '套裝',
};

const RARITY_MULT: Record<Rarity, number> = {
  normal: 1.0,
  magic: 1.25,
  rare: 1.55,
  legendary: 1.95,
  set: 1.85,
};

/** 傳奇專屬特效池 */
export const LEGENDARY_EFFECTS: LegendaryEffect[] = [
  {
    id: 'execute_blade',
    name: '處決之刃',
    desc: '對生命低於 35% 的敵人傷害 +40%',
  },
  {
    id: 'thorns_aegis',
    name: '荊棘聖壁',
    desc: '格擋時反彈自身攻擊力 90% 的傷害',
  },
  {
    id: 'ember_nova',
    name: '餘燼爆裂',
    desc: '暴擊時額外造成 35% 火焰爆炸傷害',
  },
  {
    id: 'blood_pact',
    name: '血誓',
    desc: '生命低於 50% 時吸血 +8%、攻速 +18%',
  },
];

export interface ItemSetBonus {
  pieces: 2 | 3;
  desc: string;
}

export interface ItemSetDef {
  id: SetId;
  name: string;
  bonuses: ItemSetBonus[];
}

/** 套裝定義（2 套可實際湊齊的 Diablo 套裝） */
export const ITEM_SETS: Record<SetId, ItemSetDef> = {
  iron_oath: {
    id: 'iron_oath',
    name: '鐵誓守衛',
    bonuses: [
      { pieces: 2, desc: '(2) 最大生命 +18%、格擋減傷 +12%' },
      { pieces: 3, desc: '(3) 暴傷 +35%、防禦 +15%' },
    ],
  },
  ash_slayer: {
    id: 'ash_slayer',
    name: '灰燼屠戮者',
    bonuses: [
      { pieces: 2, desc: '(2) 攻擊力 +20%、暴擊率 +8%' },
      { pieces: 3, desc: '(3) 流血 +25/s、對流血敵人傷害 +25%' },
    ],
  },
};

export interface ActiveSetStatus {
  def: ItemSetDef;
  count: number;
  twoPieceActive: boolean;
  threePieceActive: boolean;
}

export function getActiveSets(equipped: Record<EquipSlot, Item | null>): ActiveSetStatus[] {
  const counts: Record<SetId, number> = {
    iron_oath: 0,
    ash_slayer: 0,
  };
  for (const item of Object.values(equipped)) {
    if (item?.setId) {
      counts[item.setId] += 1;
    }
  }
  const result: ActiveSetStatus[] = [];
  for (const setId of Object.keys(ITEM_SETS) as SetId[]) {
    if (counts[setId] > 0) {
      result.push({
        def: ITEM_SETS[setId],
        count: counts[setId],
        twoPieceActive: counts[setId] >= 2,
        threePieceActive: counts[setId] >= 3,
      });
    }
  }
  return result;
}

export function getActiveLegendaryIds(
  equipped: Record<EquipSlot, Item | null>
): Set<LegendaryEffect['id']> {
  const set = new Set<LegendaryEffect['id']>();
  for (const item of Object.values(equipped)) {
    if (item?.legendaryEffect) {
      set.add(item.legendaryEffect.id);
    }
  }
  return set;
}

interface SkeletonMeta {
  skeleton: WeaponSkeleton;
  slot: EquipSlot;
  twoHanded: boolean;
  label: string;
  baseNames: string[];
  atkRatio: number;
  defRatio: number;
}

export const WEAPON_SKELETONS: Record<WeaponSkeleton, SkeletonMeta> = {
  sword: {
    skeleton: 'sword',
    slot: 'mainHand',
    twoHanded: false,
    label: '單手劍',
    baseNames: ['長劍', '鐵刃', '誓約劍', '斷頭劍'],
    atkRatio: 1.0,
    defRatio: 0,
  },
  axe: {
    skeleton: 'axe',
    slot: 'mainHand',
    twoHanded: false,
    label: '戰斧',
    baseNames: ['樵斧', '血斧', '劊子斧', '裂骨斧'],
    atkRatio: 1.15,
    defRatio: 0,
  },
  mace: {
    skeleton: 'mace',
    slot: 'mainHand',
    twoHanded: false,
    label: '釘頭錘',
    baseNames: ['鐵錘', '釘頭錘', '審判錘', '碎顱錘'],
    atkRatio: 1.05,
    defRatio: 0.2,
  },
  staff: {
    skeleton: 'staff',
    slot: 'mainHand',
    twoHanded: true,
    label: '法杖',
    baseNames: ['枯木杖', '骸骨杖', '灰燼杖', '深淵杖'],
    atkRatio: 1.25,
    defRatio: 0,
  },
  greatsword: {
    skeleton: 'greatsword',
    slot: 'mainHand',
    twoHanded: true,
    label: '雙手大劍',
    baseNames: ['巨劍', '大劍', '屠龍巨刃', '葬魂大劍'],
    atkRatio: 1.55,
    defRatio: 0.1,
  },
  greataxe: {
    skeleton: 'greataxe',
    slot: 'mainHand',
    twoHanded: true,
    label: '雙手巨斧',
    baseNames: ['巨斧', '處刑大斧', '斷岳戰斧', '血嚎巨斧'],
    atkRatio: 1.65,
    defRatio: 0,
  },
  maul: {
    skeleton: 'maul',
    slot: 'mainHand',
    twoHanded: true,
    label: '雙手巨錘',
    baseNames: ['攻城錘', '碎骨巨錘', '審判重錘', '泰坦之錘'],
    atkRatio: 1.6,
    defRatio: 0.25,
  },
  halberd: {
    skeleton: 'halberd',
    slot: 'mainHand',
    twoHanded: true,
    label: '雙手長戟',
    baseNames: ['長戟', '重裝戰戟', '破陣鐵戟', '冥獄長戟'],
    atkRatio: 1.5,
    defRatio: 0.18,
  },
  shield: {
    skeleton: 'shield',
    slot: 'offHand',
    twoHanded: false,
    label: '盾牌',
    baseNames: ['木圓盾', '鐵塔盾', '黑鐵盾', '壁壘盾'],
    atkRatio: 0.1,
    defRatio: 1.2,
  },
  dagger: {
    skeleton: 'dagger',
    slot: 'offHand',
    twoHanded: false,
    label: '短刃',
    baseNames: ['匕首', '割喉刃', '鋸齒短劍', '影牙'],
    atkRatio: 0.55,
    defRatio: 0.1,
  },
  torch: {
    skeleton: 'torch',
    slot: 'offHand',
    twoHanded: false,
    label: '火把/聖徽',
    baseNames: ['松脂火把', '聖火提燈', '驅魔香爐', '永燃之焰'],
    atkRatio: 0.35,
    defRatio: 0.35,
  },
};

const METAL_BY_RARITY: Record<Rarity, string[]> = {
  normal: ['#8c867e', '#999288'],
  magic: ['#6f85a6', '#8398b8'],
  rare: ['#a8925c', '#c2a65f'],
  legendary: ['#3a302d', '#4c3a31'],
  set: ['#2c4230', '#35523b'],
};

const ACCENT_BY_RARITY: Record<Rarity, string[]> = {
  normal: ['#5a4f42', '#6a5844'],
  magic: ['#3b6ea5', '#4f86c6'],
  rare: ['#c49228', '#d9a734'],
  legendary: ['#d4421a', '#ff6b1a'],
  set: ['#2fa84a', '#3dd65b'],
};

const GLOW_BY_RARITY: Record<Rarity, string | null> = {
  normal: null,
  magic: 'rgba(92, 158, 255, 0.55)',
  rare: 'rgba(244, 197, 66, 0.6)',
  legendary: 'rgba(255, 110, 26, 0.85)',
  set: 'rgba(61, 214, 91, 0.8)',
};

const TRINKETS: WeaponVisual['trinket'][] = ['none', 'skull', 'chain', 'feather', 'seal'];

const PREFIX_POOL = [
  '殘暴的', '染血的', '焦黑的', '受詛的', '聖潔的', '鐵血的', '深淵的', '疾風的',
];
const SUFFIX_POOL = [
  '之怒', '之盾', '之誓', '之影', '之火', '之骨', '之審判', '之灰燼',
];

let uidCounter = 1;
function makeUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.floor(Math.random() * 9999)}`;
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function rollRange(min: number, max: number, rng: () => number): number {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return Math.round(lo + rng() * (hi - lo));
}

/** 依物品等級（ilvl）計算屬性預算與詞綴 Roll 範圍 */
export function getAffixBudgetRange(ilvl: number, baseMin: number, baseMax: number): { min: number; max: number } {
  const scale = 1 + (Math.max(1, ilvl) - 1) * 0.24;
  return {
    min: Math.max(1, Math.round(baseMin * scale)),
    max: Math.max(1, Math.round(baseMax * scale)),
  };
}

function makeAffix(ilvl: number, rng: () => number): Affix {
  const templates: (() => Affix)[] = [
    () => {
      const r = getAffixBudgetRange(ilvl, 3, 6);
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `攻擊 +${val} [${r.min}-${r.max}]`, rollMin: r.min, rollMax: r.max, atkFlat: val };
    },
    () => {
      const r = { min: 4 + Math.floor(ilvl * 0.8), max: 8 + Math.floor(ilvl * 1.6) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `傷害 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, atkPct: val };
    },
    () => {
      const r = getAffixBudgetRange(ilvl, 20, 38);
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `生命 +${val} [${r.min}-${r.max}]`, rollMin: r.min, rollMax: r.max, hpFlat: val };
    },
    () => {
      const r = getAffixBudgetRange(ilvl, 2, 5);
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `防禦 +${val} [${r.min}-${r.max}]`, rollMin: r.min, rollMax: r.max, defFlat: val };
    },
    () => {
      const r = { min: Math.min(12, 2 + Math.floor(ilvl * 0.4)), max: Math.min(20, 5 + Math.floor(ilvl * 0.7)) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `暴擊 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, critChance: val };
    },
    () => {
      const r = { min: 10 + Math.floor(ilvl * 1.2), max: 20 + Math.floor(ilvl * 2.5) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `暴傷 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, critMult: val / 100 };
    },
    () => {
      const r = { min: 4 + Math.floor(ilvl * 0.8), max: 9 + Math.floor(ilvl * 1.5) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `格擋 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, blockPower: val };
    },
    () => {
      const r = { min: 4 + Math.floor(ilvl * 0.5), max: 9 + Math.floor(ilvl * 1.0) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `攻速 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, attackSpeed: val / 100 };
    },
    () => {
      const r = getAffixBudgetRange(ilvl, 4, 8);
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `流血 ${val}/s [${r.min}-${r.max}]`, rollMin: r.min, rollMax: r.max, bleedDps: val };
    },
    () => {
      const r = { min: 6 + Math.floor(ilvl * 1.2), max: 14 + Math.floor(ilvl * 2.2) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `驅邪火傷 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, fireBonus: val };
    },
    () => {
      const r = { min: 1 + Math.floor(ilvl * 0.25), max: 3 + Math.floor(ilvl * 0.5) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `吸血 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, lifeSteal: val };
    },
    () => {
      const r = { min: 5 + Math.floor(ilvl * 1.2), max: 12 + Math.floor(ilvl * 2.4) };
      const val = rollRange(r.min, r.max, rng);
      return { id: makeUid('af'), label: `靈魂 +${val}% [${r.min}-${r.max}%]`, rollMin: r.min, rollMax: r.max, soulBonus: val };
    },
  ];
  return pick(templates, rng)();
}

export function rollRarity(minRarity: Rarity, stage: number, rng: () => number): Rarity {
  const minOrd = RARITY_ORDER[minRarity];
  const bonus = Math.min(0.24, stage * 0.018);
  const r = rng();
  let rolled: Rarity = 'normal';
  if (r < 0.03 + bonus * 0.25) rolled = 'set';
  else if (r < 0.08 + bonus * 0.45) rolled = 'legendary';
  else if (r < 0.24 + bonus * 0.65) rolled = 'rare';
  else if (r < 0.54 + bonus) rolled = 'magic';
  return RARITY_ORDER[rolled] >= minOrd ? rolled : minRarity;
}

export function generateWeaponVisual(
  skeleton: WeaponSkeleton,
  rarity: Rarity,
  rng: () => number
): WeaponVisual {
  const runeTier =
    rarity === 'normal' ? 0 : rarity === 'magic' ? 1 : rarity === 'rare' ? 2 : 3;
  const trinket =
    rarity === 'normal'
      ? 'none'
      : rarity === 'magic'
        ? rng() < 0.5
          ? 'none'
          : pick(TRINKETS.slice(1), rng)
        : pick(TRINKETS.slice(1), rng);
  return {
    skeleton,
    metalTint: pick(METAL_BY_RARITY[rarity], rng),
    accentTint: pick(ACCENT_BY_RARITY[rarity], rng),
    glowColor: GLOW_BY_RARITY[rarity],
    runeTier,
    trinket,
    customTexture: getRuntimeOverrides()?.weapons[skeleton]?.customTexture ?? null,
  };
}

export function generateItem(
  stage: number,
  rng: () => number,
  opts?: { slot?: EquipSlot; minRarity?: Rarity; skeleton?: WeaponSkeleton }
): Item {
  const tier = Math.max(1, stage);
  // 物品等級（ilvl）：依層數 ±1 浮動，決定基礎屬性與詞綴 Roll 範圍
  const ilvl = Math.max(1, tier + rollRange(-1, 1, rng));
  const rarity = rollRarity(opts?.minRarity ?? 'normal', tier, rng);
  const mult = RARITY_MULT[rarity];
  const slot: EquipSlot =
    opts?.slot ??
    pick<EquipSlot>(
      ['mainHand', 'offHand', 'helmet', 'circlet', 'armor', 'gloves', 'belt', 'boots', 'relic'],
      rng
    );

  // 基礎屬性隨 ilvl 成長並帶小幅浮動
  const baseRollMult = 0.88 + rng() * 0.24;
  const scale = (1 + (ilvl - 1) * 0.28) * baseRollMult;

  const affixCount =
    rarity === 'normal'
      ? 0
      : rarity === 'magic'
        ? rollRange(1, 2, rng)
        : rarity === 'rare'
          ? rollRange(3, 4, rng)
          : rarity === 'legendary'
            ? rollRange(3, 4, rng)
            : rollRange(2, 3, rng);

  const affixes: Affix[] = [];
  for (let i = 0; i < affixCount; i += 1) {
    affixes.push(makeAffix(ilvl, rng));
  }

  let baseAtk = 0;
  let baseDef = 0;
  let baseHp = 0;
  let twoHanded = false;
  let visual: WeaponVisual | undefined;
  let baseName = '遺物';

  if (slot === 'mainHand') {
    const skel: WeaponSkeleton =
      opts?.skeleton ??
      pick<WeaponSkeleton>(
        ['sword', 'axe', 'mace', 'staff', 'greatsword', 'greataxe', 'maul', 'halberd'],
        rng
      );
    const meta = getRuntimeOverrides()?.weapons[skel] ?? WEAPON_SKELETONS[skel];
    twoHanded = meta.twoHanded;
    baseAtk = Math.round(11 * scale * meta.atkRatio * mult);
    baseDef = Math.round(3 * scale * meta.defRatio * mult);
    baseName = pick(meta.baseNames.length > 0 ? meta.baseNames : WEAPON_SKELETONS[skel].baseNames, rng);
    visual = generateWeaponVisual(skel, rarity, rng);
  } else if (slot === 'offHand') {
    const skel: WeaponSkeleton =
      opts?.skeleton ?? pick<WeaponSkeleton>(['shield', 'dagger', 'torch'], rng);
    const meta = getRuntimeOverrides()?.weapons[skel] ?? WEAPON_SKELETONS[skel];
    baseAtk = Math.round(10 * scale * meta.atkRatio * mult);
    baseDef = Math.round(8 * scale * meta.defRatio * mult);
    baseHp = skel === 'shield' ? Math.round(18 * scale * mult) : 0;
    baseName = pick(meta.baseNames.length > 0 ? meta.baseNames : WEAPON_SKELETONS[skel].baseNames, rng);
    visual = generateWeaponVisual(skel, rarity, rng);
  } else if (slot === 'helmet') {
    baseDef = Math.round(5 * scale * mult);
    baseHp = Math.round(38 * scale * mult);
    baseName = pick(['鐵面盔', '十字軍頭盔', '骸骨重盔', '黑鐵面甲'], rng);
  } else if (slot === 'circlet') {
    baseAtk = Math.round(5 * scale * mult);
    baseHp = Math.round(24 * scale * mult);
    baseDef = Math.round(2 * scale * mult);
    baseName = pick(['銀絲頭飾', '灰燼權冠', '鴉羽冠冕', '血寶石頭環'], rng);
  } else if (slot === 'armor') {
    baseDef = Math.round(7 * scale * mult);
    baseHp = Math.round(55 * scale * mult);
    baseName = pick(['破皮甲', '鎖子甲', '黑鐵胸甲', '教堂板甲'], rng);
  } else if (slot === 'gloves') {
    baseAtk = Math.round(4 * scale * mult);
    baseDef = Math.round(4 * scale * mult);
    baseName = pick(['皮護手', '鐵鍊手套', '碎骨重手', '刺客護腕'], rng);
  } else if (slot === 'belt') {
    baseDef = Math.round(3 * scale * mult);
    baseHp = Math.round(42 * scale * mult);
    baseName = pick(['舊皮腰帶', '重鐵腰扣', '骸骨腰帶', '血誓束帶'], rng);
  } else if (slot === 'boots') {
    baseDef = Math.round(4 * scale * mult);
    baseHp = Math.round(30 * scale * mult);
    baseAtk = Math.round(2 * scale * mult);
    baseName = pick(['破皮靴', '鎖鐵長靴', '踏燼戰靴', '暗影皮鞋'], rng);
  } else {
    baseAtk = Math.round(4 * scale * mult);
    baseHp = Math.round(30 * scale * mult);
    baseName = pick(['灰燼護符', '鴉羽徽章', '血誓指環', '古鐘殘片'], rng);
  }

  let legendaryEffect: LegendaryEffect | undefined;
  let setId: SetId | undefined;
  let name = baseName;

  if (rarity === 'legendary') {
    legendaryEffect = pick(LEGENDARY_EFFECTS, rng);
    name = `${legendaryEffect.name}·${baseName}`;
  } else if (rarity === 'set') {
    setId = pick<SetId>(['iron_oath', 'ash_slayer'], rng);
    name = `${ITEM_SETS[setId].name}·${baseName}`;
  } else if (rarity === 'magic') {
    name = `${pick(PREFIX_POOL, rng)}${baseName}`;
  } else if (rarity === 'rare') {
    name = `${pick(PREFIX_POOL, rng)}${baseName}${pick(SUFFIX_POOL, rng)}`;
  }

  const power = Math.round(
    baseAtk * 2.2 +
      baseDef * 1.8 +
      baseHp * 0.45 +
      affixCount * 12 * scale +
      (legendaryEffect ? 35 * scale : 0) +
      (setId ? 28 * scale : 0)
  );

  return {
    id: makeUid('item'),
    name,
    slot,
    rarity,
    tier,
    ilvl,
    power,
    baseAtk,
    baseDef,
    baseHp,
    twoHanded,
    visual,
    affixes,
    legendaryEffect,
    setId,
  };
}

export function createStarterEquipment(): Record<EquipSlot, Item | null> {
  return {
    mainHand: {
      id: 'starter_sword',
      name: '鈍鐵長劍',
      slot: 'mainHand',
      rarity: 'normal',
      tier: 1,
      ilvl: 1,
      power: 24,
      baseAtk: 11,
      baseDef: 0,
      baseHp: 0,
      twoHanded: false,
      visual: {
        skeleton: 'sword',
        metalTint: '#8c867e',
        accentTint: '#594230',
        glowColor: null,
        runeTier: 0,
        trinket: 'none',
      },
      affixes: [],
    },
    offHand: {
      id: 'starter_shield',
      name: '裂痕木圓盾',
      slot: 'offHand',
      rarity: 'normal',
      tier: 1,
      ilvl: 1,
      power: 22,
      baseAtk: 1,
      baseDef: 8,
      baseHp: 18,
      twoHanded: false,
      visual: {
        skeleton: 'shield',
        metalTint: '#6c5844',
        accentTint: '#4d4a46',
        glowColor: null,
        runeTier: 0,
        trinket: 'none',
      },
      affixes: [],
    },
    helmet: null,
    circlet: null,
    armor: {
      id: 'starter_armor',
      name: '灰燼旅行斗篷',
      slot: 'armor',
      rarity: 'normal',
      tier: 1,
      ilvl: 1,
      power: 20,
      baseAtk: 0,
      baseDef: 5,
      baseHp: 45,
      twoHanded: false,
      affixes: [],
    },
    gloves: null,
    belt: null,
    boots: null,
    relic: null,
  };
}

export function detectBuildStyle(
  mainHand: Item | null,
  offHand: Item | null
): BuildStyle {
  const m = mainHand?.visual?.skeleton;
  const o = offHand?.visual?.skeleton;

  if (m === 'greatsword' || m === 'greataxe' || m === 'maul' || m === 'halberd') {
    return {
      id: 'greatsword',
      name: '巨刃破甲流',
      bonusDesc: '傷害 +22%，暴傷強化',
      atkMult: 1.22,
      speedMult: 0.88,
      blockBonus: 4,
      critBonus: 6,
      fireBonus: 0,
    };
  }
  if (m === 'staff') {
    return {
      id: 'arcane',
      name: '深淵秘法流',
      bonusDesc: '火傷 +25%，暴擊 +10%',
      atkMult: 1.15,
      speedMult: 1.0,
      blockBonus: 0,
      critBonus: 10,
      fireBonus: 25,
    };
  }
  if (o === 'dagger' && (m === 'sword' || m === 'axe' || m === 'mace')) {
    return {
      id: 'dual_blade',
      name: '雙持流血流',
      bonusDesc: '攻速 +28%，暴擊 +8%',
      atkMult: 0.96,
      speedMult: 1.28,
      blockBonus: -4,
      critBonus: 8,
      fireBonus: 0,
    };
  }
  if (o === 'torch' && m) {
    return {
      id: 'mace_torch',
      name: '聖火驅邪流',
      bonusDesc: '火傷 +30%，暗黑環境減傷',
      atkMult: 1.08,
      speedMult: 1.02,
      blockBonus: 6,
      critBonus: 4,
      fireBonus: 30,
    };
  }
  if (o === 'shield' && m) {
    return {
      id: 'sword_shield',
      name: '誓約盾反流',
      bonusDesc: '格擋 +18%，完美反擊極強',
      atkMult: 1.0,
      speedMult: 1.0,
      blockBonus: 18,
      critBonus: 2,
      fireBonus: 0,
    };
  }
  return {
    id: 'wanderer',
    name: '流浪者',
    bonusDesc: '均衡成長',
    atkMult: 1.0,
    speedMult: 1.0,
    blockBonus: 0,
    critBonus: 0,
    fireBonus: 0,
  };
}

export function salvageValue(item: Item): number {
  const base = (item.ilvl ?? item.tier) * 6;
  const rMult =
    item.rarity === 'normal'
      ? 1
      : item.rarity === 'magic'
        ? 2.5
        : item.rarity === 'rare'
          ? 6
          : 16;
  return Math.round(base * rMult);
}

export function shouldAutoSalvage(
  item: Item,
  maxRarity: Rarity | 'none',
  currentEquipped: Item | null
): boolean {
  if (maxRarity === 'none') return false;
  if (item.locked) return false;
  if (RARITY_ORDER[item.rarity] > RARITY_ORDER[maxRarity]) return false;
  if (!currentEquipped) return false;
  return item.power <= currentEquipped.power;
}

export function shouldAutoEquip(
  item: Item,
  currentEquipped: Item | null,
  priority: AutoEquipPriority
): boolean {
  if (!currentEquipped) return true;
  if (priority === 'set') {
    const newIsSet = item.rarity === 'set';
    const curIsSet = currentEquipped.rarity === 'set';
    if (newIsSet && !curIsSet) return true;
    if (!newIsSet && curIsSet) return false;
  }
  return item.power > currentEquipped.power;
}

export function getCodexKey(item: Item): string | null {
  if (item.rarity === 'legendary' && item.legendaryEffect) {
    return `leg:${item.legendaryEffect.id}`;
  }
  if (item.rarity === 'set' && item.setId) {
    return `set:${item.setId}:${item.slot}`;
  }
  return null;
}

export function buildCodexEntry(item: Item): CodexEntry | null {
  const key = getCodexKey(item);
  if (!key) return null;
  if (item.rarity !== 'legendary' && item.rarity !== 'set') return null;

  let atkSum = item.baseAtk;
  let defSum = item.baseDef;
  let hpSum = item.baseHp;
  for (const af of item.affixes) {
    atkSum += af.atkFlat ?? 0;
    defSum += af.defFlat ?? 0;
    hpSum += af.hpFlat ?? 0;
  }

  return {
    key,
    name: item.name,
    rarity: item.rarity,
    slot: item.slot,
    sourcePower: item.power,
    bonusAtk: Math.max(1, Math.round(atkSum * 0.2)),
    bonusDef: Math.round(defSum * 0.2),
    bonusHp: Math.round(hpSum * 0.2),
    legendaryEffectId: item.legendaryEffect?.id,
    setId: item.setId,
    registeredAt: Date.now(),
  };
}

export interface CodexComputedBonus {
  atkFlat: number;
  defFlat: number;
  hpFlat: number;
  hpPct: number;
  defPct: number;
  atkPct: number;
  blockPower: number;
  critChance: number;
  critMult: number;
  bleedDps: number;
  bleedDmgMult: number; // 灰燼屠戮者 3 件 1/5 => +5%
  executeMult: number;  // 處決之刃 1/5 => +8%
  thornsRatio: number;  // 荊棘聖壁 1/5 => 18%
  emberNovaRatio: number; // 餘燼爆裂 1/5 => 7%
  bloodPactLifeSteal: number; // 血誓 1/5 => +1.6%
  bloodPactSpeed: number;     // 血誓 1/5 => +3.6%
  setCounts: Record<SetId, number>;
  legendaryIds: Set<LegendaryEffect['id']>;
}

/**
 * 計算裝備收藏簿永久提供的 1/5（20%）屬性與能力（包含傳奇特效 1/5 與套裝加成 1/5）
 */
export function computeCodexBonuses(codex: Record<string, CodexEntry>): CodexComputedBonus {
  let atkFlat = 0;
  let defFlat = 0;
  let hpFlat = 0;
  const setCounts: Record<SetId, number> = { iron_oath: 0, ash_slayer: 0 };
  const legendaryIds = new Set<LegendaryEffect['id']>();

  for (const entry of Object.values(codex)) {
    atkFlat += entry.bonusAtk;
    defFlat += entry.bonusDef;
    hpFlat += entry.bonusHp;
    if (entry.setId) setCounts[entry.setId] += 1;
    if (entry.legendaryEffectId) legendaryIds.add(entry.legendaryEffectId);
  }

  let hpPct = 0;
  let defPct = 0;
  let atkPct = 0;
  let blockPower = 0;
  let critChance = 0;
  let critMult = 0;
  let bleedDps = 0;
  let bleedDmgMult = 0;

  // 套裝加成的 1/5
  if (setCounts.iron_oath >= 2) {
    hpPct += 3.6;       // 18% * 1/5
    blockPower += 2.4;  // 12% * 1/5
  }
  if (setCounts.iron_oath >= 3) {
    critMult += 0.07;   // 35% * 1/5
    defPct += 3;        // 15% * 1/5
  }
  if (setCounts.ash_slayer >= 2) {
    atkPct += 4;        // 20% * 1/5
    critChance += 1.6;  // 8% * 1/5
  }
  if (setCounts.ash_slayer >= 3) {
    bleedDps += 5;      // 25 * 1/5
    bleedDmgMult += 0.05; // 25% * 1/5
  }

  return {
    atkFlat,
    defFlat,
    hpFlat,
    hpPct,
    defPct,
    atkPct,
    blockPower,
    critChance,
    critMult,
    bleedDps,
    bleedDmgMult,
    executeMult: legendaryIds.has('execute_blade') ? 0.08 : 0,
    thornsRatio: legendaryIds.has('thorns_aegis') ? 0.18 : 0,
    emberNovaRatio: legendaryIds.has('ember_nova') ? 0.07 : 0,
    bloodPactLifeSteal: legendaryIds.has('blood_pact') ? 1.6 : 0,
    bloodPactSpeed: legendaryIds.has('blood_pact') ? 0.036 : 0,
    setCounts,
    legendaryIds,
  };
}
