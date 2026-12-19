import { z } from 'zod';

/** 物品品質分類（Diablo 五階：白普通 / 藍魔法 / 黃稀有 / 橘傳奇 / 綠套裝） */
export const RaritySchema = z.enum(['normal', 'magic', 'rare', 'legendary', 'set']);
export type Rarity = z.infer<typeof RaritySchema>;

/** 基礎武器骨架（主手單手/雙手 + 副手盾/短刃/火把，靠顏色/發光/符文/掛件做階級變化） */
export const WeaponSkeletonSchema = z.enum([
  'sword',       // 單手劍
  'axe',         // 單手戰斧
  'mace',        // 單手釘頭錘
  'shield',      // 盾牌（副手）
  'staff',       // 雙手法杖
  'greatsword',  // 雙手大劍
  'greataxe',    // 雙手巨斧
  'maul',        // 雙手巨錘
  'halberd',     // 雙手長戟
  'dagger',      // 副手短刃（雙持流）
  'torch',       // 副手火把/聖徽（驅邪/燃燒）
]);
export type WeaponSkeleton = z.infer<typeof WeaponSkeletonSchema>;

/** 裝備欄位（Diablo 完整防具＋雙手武器擴充） */
export const EquipSlotSchema = z.enum([
  'mainHand', // 主武器（單手/雙手）
  'offHand',  // 副手 / 盾牌
  'helmet',   // 頭盔
  'circlet',  // 頭飾
  'armor',    // 盔甲
  'gloves',   // 手套
  'belt',     // 腰帶
  'boots',    // 鞋子
  'relic',    // 遺物
]);
export type EquipSlot = z.infer<typeof EquipSlotSchema>;

export const AffixSchema = z.object({
  id: z.string(),
  label: z.string(),
  rollMin: z.number().optional(),
  rollMax: z.number().optional(),
  atkFlat: z.number().optional(),
  atkPct: z.number().optional(),
  hpFlat: z.number().optional(),
  defFlat: z.number().optional(),
  critChance: z.number().optional(),
  critMult: z.number().optional(),
  blockPower: z.number().optional(),
  attackSpeed: z.number().optional(),
  bleedDps: z.number().optional(),
  fireBonus: z.number().optional(),
  lifeSteal: z.number().optional(),
  goldBonus: z.number().optional(),
  soulBonus: z.number().optional(),
});
export type Affix = z.infer<typeof AffixSchema>;

export const LegendaryEffectSchema = z.object({
  id: z.enum(['execute_blade', 'thorns_aegis', 'ember_nova', 'blood_pact']),
  name: z.string(),
  desc: z.string(),
});
export type LegendaryEffect = z.infer<typeof LegendaryEffectSchema>;

export const SetIdSchema = z.enum(['iron_oath', 'ash_slayer']);
export type SetId = z.infer<typeof SetIdSchema>;

/** 武器視覺變體（不用每把重畫透視，改色/發光/符文/掛件即可） */
export const WeaponVisualSchema = z.object({
  skeleton: WeaponSkeletonSchema,
  metalTint: z.string(),
  accentTint: z.string(),
  glowColor: z.string().nullable(),
  runeTier: z.number().int().min(0).max(3), // 0 無符文, 1~3 發光符文數
  trinket: z.enum(['none', 'skull', 'chain', 'feather', 'seal']),
  customTexture: z.string().nullable().optional(),
});
export type WeaponVisual = z.infer<typeof WeaponVisualSchema>;

export const ItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  slot: EquipSlotSchema,
  rarity: RaritySchema,
  tier: z.number().int().min(1),
  /** 物品等級（決定基礎屬性與詞綴 Roll 預算範圍） */
  ilvl: z.number().int().min(1).optional(),
  power: z.number(),
  baseAtk: z.number().default(0),
  baseDef: z.number().default(0),
  baseHp: z.number().default(0),
  twoHanded: z.boolean().default(false),
  visual: WeaponVisualSchema.optional(),
  affixes: z.array(AffixSchema).default([]),
  legendaryEffect: LegendaryEffectSchema.optional(),
  setId: SetIdSchema.optional(),
  locked: z.boolean().optional(),
});
export type Item = z.infer<typeof ItemSchema>;

export type AutoEquipPriority = 'power' | 'set';

export interface CodexEntry {
  /** 傳奇以 legendaryEffect.id 區分，套裝以 `${setId}:${slot}` 區分 */
  key: string;
  name: string;
  rarity: 'legendary' | 'set';
  slot: EquipSlot;
  sourcePower: number;
  /** 原裝備基礎屬性的 1/5（20%）永久加成 */
  bonusAtk: number;
  bonusDef: number;
  bonusHp: number;
  legendaryEffectId?: LegendaryEffect['id'];
  setId?: SetId;
  registeredAt: number;
}

/** 雙手流派偵測結果 */
export type BuildStyleId =
  | 'sword_shield'
  | 'dual_blade'
  | 'greatsword'
  | 'mace_torch'
  | 'arcane'
  | 'wanderer';

export interface BuildStyle {
  id: BuildStyleId;
  name: string;
  bonusDesc: string;
  atkMult: number;
  speedMult: number;
  blockBonus: number;
  critBonus: number;
  fireBonus: number;
}

/** 環境生物群系（日夜/色調漸變） */
export type BiomeId = 'dusk_woods' | 'night_graveyard' | 'iron_dungeon';

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  fogColor: string;
  accentColor: string;
  wallColor: string;
  silhouetteColor: string;
  ambientDarkness: number; // 0~1，影響火把價值
}

/** 里程碑地標（每 100m 出現，破除跑步機感） */
export type LandmarkKind = 'gate' | 'bridge' | 'gallows';

export interface LandmarkState {
  kind: LandmarkKind;
  name: string;
  distanceM: number; // 目標距離
  progress: number;  // 0（遠方）~ 1（穿過鏡頭）
}

/** 敵人類型與動畫模式（折衷方案） */
export type EnemyAnimMode = 'layered_rig' | 'live2d_boss';
export type EnemyCategory = 'human' | 'beast' | 'boss';

export interface EnemyTemplate {
  id: string;
  name: string;
  category: EnemyCategory;
  animMode: EnemyAnimMode;
  biome: BiomeId;
  baseHp: number;
  baseAtk: number;
  attackInterval: number; // 秒
  windupDuration: number; // 前搖紅光秒數（完美格擋視窗）
  scale: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  weaponKind: 'sword' | 'axe' | 'claws' | 'fangs' | 'halberd' | 'scythe' | 'none';
}

export interface ActiveEnemy {
  uid: string;
  templateId: string;
  name: string;
  category: EnemyCategory;
  animMode: EnemyAnimMode;
  level: number;
  hp: number;
  maxHp: number;
  atk: number;
  attackInterval: number;
  windupDuration: number;
  /** approaching: 遠方走近 / fighting: 交戰 / dying: 斜切死亡 */
  state: 'approaching' | 'fighting' | 'dying';
  approachProgress: number; // 0.2 -> 1.0
  attackTimer: number;
  windupTimer: number;      // >0 表示紅光前搖中
  hitFlashTimer: number;
  deathTimer: number;
  bleedDps: number;
  bleedTimer: number;
  stunTimer: number;
  scale: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  weaponKind: EnemyTemplate['weaponKind'];
  customSprite?: string | null;
}

export interface NodeChoiceOption {
  id: string;
  title: string;
  subtitle: string;
  icon: 'altar' | 'chest' | 'campfire' | 'shrine' | 'ambush';
  effect:
    | { kind: 'heal'; pct: number }
    | { kind: 'loot'; minRarity: Rarity }
    | { kind: 'buff_atk'; pct: number; battles: number }
    | { kind: 'souls'; amount: number }
    | { kind: 'gold'; amount: number };
}

export interface FloatingText {
  id: string;
  text: string;
  color: string;
  x: number; // 百分比 0~100
  y: number; // 百分比 0~100
  size: 'sm' | 'md' | 'lg' | 'comic';
  life: number;
  maxLife: number;
}

export interface LootBeam {
  id: string;
  rarity: Rarity;
  itemName: string;
  life: number;
  maxLife: number;
}

export interface SkillSlotState {
  id: 'cleave' | 'ward' | 'flask';
  name: string;
  cooldown: number;
  maxCooldown: number;
  charges?: number;
  maxCharges?: number;
}

export interface TalentDef {
  id: string;
  name: string;
  desc: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  icon: 'sword' | 'shield' | 'heart' | 'flame' | 'coins' | 'skull';
}

export type GamePhase = 'walking' | 'combat' | 'event' | 'merchant' | 'dead';

export type AutoEventChoice = 'manual' | 'heal' | 'loot' | 'buff_atk' | 'souls' | 'gold' | 'random';
export type AutoFlaskMode = 'off' | 'below_30' | 'below_50' | 'below_70';

export interface DerivedStats {
  maxHp: number;
  atk: number;
  def: number;
  critChance: number;
  critMult: number;
  blockPower: number;
  attackSpeed: number;
  bleedDps: number;
  fireBonus: number;
  lifeSteal: number;
  goldBonus: number;
  soulBonus: number;
  buildStyle: BuildStyle;
}

export interface GameState {
  phase: GamePhase;
  distanceM: number;
  bestDistanceM: number;
  cycle: number; // 輪迴次數
  biome: BiomeId;
  stage: number; // 每 100m +1
  kills: number;
  totalKills: number;
  encountersSinceEvent: number;

  gold: number;
  souls: number;
  pendingSouls: number; // 本輪累積靈魂（死後結算可保留）

  hp: number;
  stamina: number; // 盾/架勢值 0~100（低於 30 盾牌裂紋顯示）
  torchFuel: number; // 火把燃料 0~100（影響暗黑環境）
  atkBuffPct: number;
  atkBuffBattles: number;

  playerAttackTimer: number;
  playerSwingAnim: number; // >0 右手揮擊
  playerBlockAnim: number; // >0 左手格擋
  playerCritReady: boolean; // 下一次攻擊暴擊（武器發紅）
  parryWindowActive: boolean;

  hitstopTimer: number;     // 頓幀 80ms
  impactFrameTimer: number; // 純黑白高反差閃幀
  screenShakeTimer: number;
  bloodOverlay: number;     // 0~1 螢幕邊緣血跡

  walkScroll: number; // 2.5D 通道捲動進度
  enemy: ActiveEnemy | null;
  landmark: LandmarkState | null;
  nextLandmarkM: number;
  eventOptions: NodeChoiceOption[] | null;

  skills: SkillSlotState[];
  autoSkills: boolean;
  autoBlock: boolean;
  autoSalvageMaxRarity: Rarity | 'none';
  autoEquipEnabled: boolean;
  autoEquipPriority: AutoEquipPriority;
  autoEventChoice: AutoEventChoice;
  autoFlaskMode: AutoFlaskMode;
  lastKilledBoss: boolean;
  powerSaveMode: boolean;

  equipped: Record<EquipSlot, Item | null>;
  inventory: Item[];
  talents: Record<string, number>;
  codex: Record<string, CodexEntry>;

  floatingTexts: FloatingText[];
  lootBeams: LootBeam[];
  lastOfflineGain: { seconds: number; gold: number; souls: number; distanceM: number } | null;
  lastSavedAt: number;
}
