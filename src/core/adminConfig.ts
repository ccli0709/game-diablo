import { get, set, del } from 'idb-keyval';
import { ENEMY_TEMPLATES } from './enemies.ts';
import { WEAPON_SKELETONS } from './loot.ts';
import {
  setRuntimeOverrides,
  type AdminConfig,
  type EditableEnemyTemplate,
  type EditableWeaponSkeleton,
} from './runtimeOverrides.ts';
import type { WeaponSkeleton } from './types.ts';

export type { AdminConfig, EditableEnemyTemplate, EditableWeaponSkeleton };

const CONFIG_KEY = 'game_diablo_admin_config_v1';

export function createDefaultAdminConfig(): AdminConfig {
  const enemies: EditableEnemyTemplate[] = ENEMY_TEMPLATES.map((e) => ({
    ...e,
    customSprite: null,
  }));

  const weapons = {} as Record<WeaponSkeleton, EditableWeaponSkeleton>;
  for (const key of Object.keys(WEAPON_SKELETONS) as WeaponSkeleton[]) {
    const meta = WEAPON_SKELETONS[key];
    weapons[key] = {
      skeleton: meta.skeleton,
      slot: meta.slot === 'offHand' ? 'offHand' : 'mainHand',
      twoHanded: meta.twoHanded,
      label: meta.label,
      baseNames: [...meta.baseNames],
      atkRatio: meta.atkRatio,
      defRatio: meta.defRatio,
      customTexture: null,
    };
  }

  return {
    enemies,
    weapons,
    dropRate: 0.48,
    bossLootMinRarity: 'rare',
    showCodeOverlay: false,
  };
}

export async function loadAdminConfig(): Promise<AdminConfig> {
  try {
    const saved = await get<Partial<AdminConfig>>(CONFIG_KEY);
    const def = createDefaultAdminConfig();
    if (!saved) return def;
    return {
      enemies: Array.isArray(saved.enemies) && saved.enemies.length > 0 ? saved.enemies : def.enemies,
      weapons: saved.weapons ? { ...def.weapons, ...saved.weapons } : def.weapons,
      dropRate: typeof saved.dropRate === 'number' ? saved.dropRate : def.dropRate,
      bossLootMinRarity: saved.bossLootMinRarity ?? def.bossLootMinRarity,
      showCodeOverlay: Boolean(saved.showCodeOverlay),
    };
  } catch {
    return createDefaultAdminConfig();
  }
}

export async function saveAdminConfig(config: AdminConfig): Promise<void> {
  try {
    await set(CONFIG_KEY, config);
  } catch {
    // 靜默忽略
  }
}

export async function resetAdminConfig(): Promise<AdminConfig> {
  const def = createDefaultAdminConfig();
  try {
    await del(CONFIG_KEY);
  } catch {
    // 靜默忽略
  }
  return def;
}

export function setRuntimeConfig(config: AdminConfig): void {
  setRuntimeOverrides(config);
}

export function isMobileBrowser(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const uaMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const narrow = window.innerWidth < 768;
  return uaMobile || narrow;
}
