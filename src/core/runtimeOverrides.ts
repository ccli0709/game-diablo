import type { EnemyTemplate, Rarity, WeaponSkeleton } from './types.ts';

export interface EditableEnemyTemplate extends EnemyTemplate {
  customSprite?: string | null;
}

export interface EditableWeaponSkeleton {
  skeleton: WeaponSkeleton;
  slot: 'mainHand' | 'offHand';
  twoHanded: boolean;
  label: string;
  baseNames: string[];
  atkRatio: number;
  defRatio: number;
  customTexture?: string | null;
}

export interface AdminConfig {
  enemies: EditableEnemyTemplate[];
  weapons: Record<WeaponSkeleton, EditableWeaponSkeleton>;
  dropRate: number;
  bossLootMinRarity: Rarity;
  showCodeOverlay?: boolean;
}

let overrides: AdminConfig | null = null;

export function getRuntimeOverrides(): AdminConfig | null {
  return overrides;
}

export function setRuntimeOverrides(config: AdminConfig | null): void {
  overrides = config;
}
