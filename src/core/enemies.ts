import type {
  ActiveEnemy,
  BiomeConfig,
  BiomeId,
  EnemyTemplate,
  LandmarkKind,
  NodeChoiceOption,
} from './types.ts';

export const BIOMES: Record<BiomeId, BiomeConfig> = {
  dusk_woods: {
    id: 'dusk_woods',
    name: '黃昏林地',
    skyTop: '#1c1317',
    skyBottom: '#4a2b28',
    groundColor: '#1f1814',
    fogColor: 'rgba(74, 43, 40, 0.45)',
    accentColor: '#d95b2b',
    wallColor: '#140f0d',
    silhouetteColor: '#0e0a09',
    ambientDarkness: 0.25,
  },
  night_graveyard: {
    id: 'night_graveyard',
    name: '黑夜墓地',
    skyTop: '#0b0e14',
    skyBottom: '#222b36',
    groundColor: '#14171c',
    fogColor: 'rgba(34, 43, 54, 0.5)',
    accentColor: '#6aa4c8',
    wallColor: '#0c0f13',
    silhouetteColor: '#07090b',
    ambientDarkness: 0.58,
  },
  iron_dungeon: {
    id: 'iron_dungeon',
    name: '地下鐵牢',
    skyTop: '#090707',
    skyBottom: '#261816',
    groundColor: '#151110',
    fogColor: 'rgba(38, 24, 22, 0.55)',
    accentColor: '#c72c2c',
    wallColor: '#120d0c',
    silhouetteColor: '#080606',
    ambientDarkness: 0.82,
  },
};

export function getBiomeForDistance(distanceM: number): BiomeId {
  const cyclePos = Math.floor(distanceM / 150) % 3;
  if (cyclePos === 0) return 'dusk_woods';
  if (cyclePos === 1) return 'night_graveyard';
  return 'iron_dungeon';
}

export const LANDMARK_META: Record<LandmarkKind, { name: string }> = {
  gate: { name: '黑鐵城門' },
  bridge: { name: '斷裂石橋' },
  gallows: { name: '吊刑絞架' },
};

export const LANDMARK_ORDER: LandmarkKind[] = ['gallows', 'gate', 'bridge'];

export const ENEMY_TEMPLATES: EnemyTemplate[] = [
  // 黃昏林地
  {
    id: 'bandit_cutthroat',
    name: '荒野劫匪',
    category: 'human',
    animMode: 'layered_rig',
    biome: 'dusk_woods',
    baseHp: 58,
    baseAtk: 11,
    attackInterval: 2.35,
    windupDuration: 0.85,
    scale: 1,
    primaryColor: '#4e3f35',
    secondaryColor: '#261f1b',
    accentColor: '#c93b2b',
    weaponKind: 'axe',
  },
  {
    id: 'dire_wolf',
    name: '飢餓灰狼',
    category: 'beast',
    animMode: 'layered_rig',
    biome: 'dusk_woods',
    baseHp: 46,
    baseAtk: 13,
    attackInterval: 1.9,
    windupDuration: 0.72,
    scale: 0.95,
    primaryColor: '#4d4d52',
    secondaryColor: '#242428',
    accentColor: '#e85d2a',
    weaponKind: 'fangs',
  },
  // 黑夜墓地
  {
    id: 'grave_robber',
    name: '掘墓亡兵',
    category: 'human',
    animMode: 'layered_rig',
    biome: 'night_graveyard',
    baseHp: 78,
    baseAtk: 14,
    attackInterval: 2.45,
    windupDuration: 0.9,
    scale: 1.04,
    primaryColor: '#3f4b54',
    secondaryColor: '#1c2228',
    accentColor: '#72b6d9',
    weaponKind: 'halberd',
  },
  {
    id: 'carrion_hound',
    name: '食腐惡犬',
    category: 'beast',
    animMode: 'layered_rig',
    biome: 'night_graveyard',
    baseHp: 64,
    baseAtk: 15,
    attackInterval: 1.85,
    windupDuration: 0.7,
    scale: 0.98,
    primaryColor: '#3c3430',
    secondaryColor: '#1a1513',
    accentColor: '#a4d94f',
    weaponKind: 'claws',
  },
  // 地下鐵牢
  {
    id: 'iron_jailer',
    name: '鐵牢獄卒',
    category: 'human',
    animMode: 'layered_rig',
    biome: 'iron_dungeon',
    baseHp: 98,
    baseAtk: 18,
    attackInterval: 2.55,
    windupDuration: 0.95,
    scale: 1.08,
    primaryColor: '#4c3e3c',
    secondaryColor: '#1e1615',
    accentColor: '#e03131',
    weaponKind: 'sword',
  },
  {
    id: 'cellar_ratking',
    name: '地窖巨鼠',
    category: 'beast',
    animMode: 'layered_rig',
    biome: 'iron_dungeon',
    baseHp: 82,
    baseAtk: 17,
    attackInterval: 1.95,
    windupDuration: 0.75,
    scale: 1.02,
    primaryColor: '#4a3d39',
    secondaryColor: '#211917',
    accentColor: '#d9480f',
    weaponKind: 'claws',
  },
  // Boss（折衷方案：類 Live2D 立體微轉/呼吸/視差）
  {
    id: 'boss_penitent_knight',
    name: '懺悔黑騎士',
    category: 'boss',
    animMode: 'live2d_boss',
    biome: 'dusk_woods',
    baseHp: 210,
    baseAtk: 24,
    attackInterval: 2.8,
    windupDuration: 1.15,
    scale: 1.22,
    primaryColor: '#2f2927',
    secondaryColor: '#141110',
    accentColor: '#e03131',
    weaponKind: 'scythe',
  },
  {
    id: 'boss_wailing_warden',
    name: '哭嚎典獄長',
    category: 'boss',
    animMode: 'live2d_boss',
    biome: 'iron_dungeon',
    baseHp: 280,
    baseAtk: 29,
    attackInterval: 2.65,
    windupDuration: 1.1,
    scale: 1.26,
    primaryColor: '#2b242a',
    secondaryColor: '#100c0f',
    accentColor: '#ff6b1a',
    weaponKind: 'halberd',
  },
];

let enemySeq = 1;

import { buildEnemyPixelSheetSvgString } from '../renderer/pixelSprites.ts';
import { getRuntimeOverrides } from './runtimeOverrides.ts';

export function spawnEnemy(
  biome: BiomeId,
  stage: number,
  isBoss: boolean,
  rng: () => number
): ActiveEnemy {
  const sourceList = getRuntimeOverrides()?.enemies ?? ENEMY_TEMPLATES;
  const pool = sourceList.filter((e) =>
    isBoss ? e.category === 'boss' : e.category !== 'boss' && e.biome === biome
  );
  const fallbackPool = sourceList.filter((e) =>
    isBoss ? e.category === 'boss' : e.category !== 'boss'
  );
  const list = pool.length > 0 ? pool : fallbackPool.length > 0 ? fallbackPool : ENEMY_TEMPLATES;
  const tpl = list[Math.floor(rng() * list.length) % list.length];

  const level = Math.max(1, stage);
  const hpScale = Math.pow(1.24, level - 1) * (isBoss ? 1.15 : 1);
  const atkScale = Math.pow(1.16, level - 1);

  const maxHp = Math.round(tpl.baseHp * hpScale);
  const atk = Math.round(tpl.baseAtk * atkScale);
  enemySeq += 1;

  return {
    uid: `en_${enemySeq}`,
    templateId: tpl.id,
    name: tpl.name,
    category: tpl.category,
    animMode: tpl.animMode,
    level,
    hp: maxHp,
    maxHp,
    atk,
    attackInterval: tpl.attackInterval,
    windupDuration: tpl.windupDuration,
    state: 'approaching',
    approachProgress: 0.2,
    attackTimer: tpl.attackInterval * 0.75,
    windupTimer: 0,
    hitFlashTimer: 0,
    deathTimer: 0,
    bleedDps: 0,
    bleedTimer: 0,
    stunTimer: 0,
    scale: tpl.scale,
    primaryColor: tpl.primaryColor,
    secondaryColor: tpl.secondaryColor,
    accentColor: tpl.accentColor,
    weaponKind: tpl.weaponKind,
    customSprite: 'customSprite' in tpl ? (tpl as { customSprite?: string | null }).customSprite ?? null : null,
  };
}

/**
 * 依敵人設定產生「5 層獨立像素分開並排」的單一參考 Sprite Sheet SVG。
 * 方便美術人員按照原始像素尺寸獨立重繪每個零件（披風/身體/頭部/左盾/右武）。
 */
export function buildEnemyReferenceSvg(
  tpl: EnemyTemplate & { customSprite?: string | null }
): string {
  return buildEnemyPixelSheetSvgString(tpl).svg;
}

/**
 * 在瀏覽器端匯出敵人當前貼圖：
 * - 若有 customSprite，直接下載原圖
 * - 否則下載 1:1 參考貼圖 SVG 或 2x 高解析透明背景 PNG
 */
export async function exportEnemyTexture(
  tpl: EnemyTemplate & { customSprite?: string | null },
  format: 'svg' | 'png' = 'png'
): Promise<void> {
  if (typeof document === 'undefined') return;

  const triggerDownload = (href: string, filename: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (tpl.customSprite) {
    const extMatch = tpl.customSprite.match(/^data:image\/([a-zA-Z0-9+]+);/);
    const ext = extMatch ? extMatch[1].replace('svg+xml', 'svg') : 'png';
    triggerDownload(tpl.customSprite, `${tpl.id}_custom.${ext}`);
    return;
  }

  const { svg: svgStr, pixelWidth, pixelHeight } = buildEnemyPixelSheetSvgString(tpl);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);

  if (format === 'svg') {
    triggerDownload(svgUrl, `${tpl.id}_5layers.svg`);
    window.setTimeout(() => URL.revokeObjectURL(svgUrl), 1000);
    return;
  }

  const w = pixelWidth;
  const h = pixelHeight;
  await new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(svgUrl);
        reject(new Error('無法建立 Canvas 2D 環境'));
        return;
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(svgUrl);
      const pngUrl = canvas.toDataURL('image/png');
      triggerDownload(pngUrl, `${tpl.id}_5layers.png`);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      reject(new Error('SVG 轉 PNG 失敗'));
    };
    img.src = svgUrl;
  });
}

export function generateNodeChoices(stage: number, rng: () => number): NodeChoiceOption[] {
  const pool: NodeChoiceOption[] = [
    {
      id: 'altar_blood',
      title: '殘破血祭壇',
      subtitle: '接下來 3 戰攻擊 +28%',
      icon: 'altar',
      effect: { kind: 'buff_atk', pct: 28, battles: 3 },
    },
    {
      id: 'chest_blood',
      title: '染血寶箱',
      subtitle: '必定掉落魔法以上裝備',
      icon: 'chest',
      effect: { kind: 'loot', minRarity: stage >= 4 ? 'rare' : 'magic' },
    },
    {
      id: 'campfire_rest',
      title: '餘燼營火',
      subtitle: '回復 45% 生命與架勢',
      icon: 'campfire',
      effect: { kind: 'heal', pct: 45 },
    },
    {
      id: 'shrine_soul',
      title: '哭泣石碑',
      subtitle: `獲得 ${14 + stage * 5} 靈魂`,
      icon: 'shrine',
      effect: { kind: 'souls', amount: 14 + stage * 5 },
    },
    {
      id: 'ambush_gold',
      title: '遺骸行囊',
      subtitle: `獲得 ${35 + stage * 18} 金幣`,
      icon: 'ambush',
      effect: { kind: 'gold', amount: 35 + stage * 18 },
    },
  ];
  const shuffled = [...pool].sort(() => rng() - 0.5);
  return shuffled.slice(0, 2);
}
