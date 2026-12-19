import React from 'react';
import { getRuntimeOverrides } from '../core/runtimeOverrides.ts';
import { RARITY_COLOR } from '../core/loot.ts';
import { TALENT_TIERS, getTalentTierMeta } from '../core/talents.ts';
import { buildWeaponPixelRects } from './pixelWeapons.ts';
import type { EquipSlot, Item, WeaponVisual } from '../core/types.ts';

/**
 * 現有 9 種裝備欄位完整分類表
 * - weapon_hand：直接渲染於第一人稱雙手區（右手 / 左手 / 雙手置中）
 * - worn_gear  ：穿戴於身上的防具與飾品（以極簡狀態徽章顯示於雙手區邊緣，含裝備類型欄位）
 */
export interface EquipSlotCategoryMeta {
  slot: EquipSlot;
  label: string;
  category: '武器' | '副手' | '頭部' | '防具' | '飾品';
  renderZone: 'right_hand' | 'left_hand' | 'worn_gear';
}

export const EQUIP_SLOT_CATEGORIES: EquipSlotCategoryMeta[] = [
  // 武器類
  { slot: 'mainHand', label: '主武器', category: '武器', renderZone: 'right_hand' },
  // 副手類
  { slot: 'offHand', label: '副手/盾牌', category: '副手', renderZone: 'left_hand' },
  // 頭部類
  { slot: 'helmet', label: '頭盔', category: '頭部', renderZone: 'worn_gear' },
  { slot: 'circlet', label: '頭飾', category: '頭部', renderZone: 'worn_gear' },
  // 防具類
  { slot: 'armor', label: '盔甲', category: '防具', renderZone: 'worn_gear' },
  { slot: 'gloves', label: '手套', category: '防具', renderZone: 'worn_gear' },
  { slot: 'belt', label: '腰帶', category: '防具', renderZone: 'worn_gear' },
  { slot: 'boots', label: '鞋子', category: '防具', renderZone: 'worn_gear' },
  // 飾品類
  { slot: 'relic', label: '遺物', category: '飾品', renderZone: 'worn_gear' },
];

export const EQUIP_SLOT_META_MAP: Record<EquipSlot, EquipSlotCategoryMeta> = {
  mainHand: EQUIP_SLOT_CATEGORIES[0],
  offHand: EQUIP_SLOT_CATEGORIES[1],
  helmet: EQUIP_SLOT_CATEGORIES[2],
  circlet: EQUIP_SLOT_CATEGORIES[3],
  armor: EQUIP_SLOT_CATEGORIES[4],
  gloves: EQUIP_SLOT_CATEGORIES[5],
  belt: EQUIP_SLOT_CATEGORIES[6],
  boots: EQUIP_SLOT_CATEGORIES[7],
  relic: EQUIP_SLOT_CATEGORIES[8],
};

interface Props {
  equipped: Record<EquipSlot, Item | null>;
  talents: Record<string, number>;
  walkScroll: number;
  isWalking: boolean;
  swingAnim: number;
  blockAnim: number;
  stamina: number;
  critReady: boolean;
  parryWindow: boolean;
  timeSec: number;
  onTap: () => void;
}

/**
 * 第一人稱雙手區（依 9 種裝備分類整理）
 * - 左手區：offHand（盾牌 / 火把 / 短刃）
 * - 右手/雙手區：mainHand（單手劍/斧/錘 或 雙手大劍/巨斧/巨錘/長戟/法杖）
 * - 穿戴狀態列：helmet / circlet / armor / gloves / belt / boots / relic（顯示裝備類型與品質色碼）
 */
export const FirstPersonHands: React.FC<Props> = ({
  equipped,
  talents,
  walkScroll,
  isWalking,
  swingAnim,
  blockAnim,
  stamina,
  critReady,
  parryWindow,
  timeSec,
  onTap,
}) => {
  const mainHand = equipped.mainHand;
  const offHand = equipped.offHand;
  const atkTierMeta = getTalentTierMeta(talents.brutal_edge ?? 0);
  const blkTierMeta = getTalentTierMeta(talents.bastion_stance ?? 0);

  // Lissajous 8 字走路晃動
  const bobX = isWalking ? Math.sin(walkScroll * Math.PI * 2) * 8 : Math.sin(timeSec * 1.6) * 2;
  const bobY = isWalking
    ? Math.abs(Math.sin(walkScroll * Math.PI * 2)) * 9
    : Math.sin(timeSec * 2.2) * 3;

  const isTwoHanded =
    mainHand?.twoHanded === true ||
    mainHand?.visual?.skeleton === 'greatsword' ||
    mainHand?.visual?.skeleton === 'greataxe' ||
    mainHand?.visual?.skeleton === 'maul' ||
    mainHand?.visual?.skeleton === 'halberd';
  const shieldCracked = offHand?.visual?.skeleton === 'shield' && stamina < 35;

  const leftTransform = `translate(${bobX * -0.7}px, ${bobY - (blockAnim > 0 ? 22 : 0)}px) rotate(${blockAnim > 0 ? 14 : parryWindow ? 8 : 0}deg) scale(${blockAnim > 0 ? 1.12 : 1})`;
  const rightTransform = `translate(${bobX}px, ${bobY - (swingAnim > 0 ? 18 : 0)}px) rotate(${swingAnim > 0 ? -36 : 0}deg) scale(${swingAnim > 0 ? 1.12 : 1})`;

  const wornSlots = EQUIP_SLOT_CATEGORIES.filter((m) => m.renderZone === 'worn_gear');

  return (
    <div
      className={`fp-hands-zone ${parryWindow ? 'parry-alert' : ''}`}
      onClick={onTap}
      role="button"
      tabIndex={0}
      aria-label="點擊格擋或揮擊"
    >
      {/* 穿戴裝備類型狀態列（頭部 / 防具 / 飾品共 7 欄） */}
      <div className="fp-worn-strip" aria-label="穿戴裝備類型狀態">
        {wornSlots.map((meta) => {
          const item = equipped[meta.slot];
          const color = item ? RARITY_COLOR[item.rarity] : '#4d433a';
          return (
            <span
              key={meta.slot}
              className={`fp-worn-pill ${item ? 'equipped' : ''}`}
              style={{ borderColor: color, color: item ? color : '#7a6f63' }}
              title={`${meta.category} · ${meta.label}：${item ? item.name : '未裝備'}`}
            >
              {meta.label}
            </span>
          );
        })}
      </div>

      {/* 左手（副手/盾牌類：offHand） */}
      {!isTwoHanded && (
        <div className="fp-hand left" style={{ transform: leftTransform }}>
          {/* 格擋天賦升階結界（階 1+ 舉盾時展開） */}
          {blockAnim > 0 && blkTierMeta.tier >= 1 && (
            <div
              className={`fp-guard-aura tier-${Math.min(4, blkTierMeta.tier)}`}
              style={{ borderColor: blkTierMeta.color, boxShadow: `0 0 18px ${blkTierMeta.glow}` }}
            />
          )}
          {offHand?.visual ? (
            <OffHandSvg
              visual={offHand.visual}
              cracked={shieldCracked}
              timeSec={timeSec}
              parryWindow={parryWindow}
              tierGlow={blkTierMeta.tier >= 1 ? blkTierMeta.glow : null}
            />
          ) : (
            <EmptyFistSvg glovesItem={equipped.gloves} />
          )}
          <span
            className="hand-caption"
            style={offHand ? { borderColor: RARITY_COLOR[offHand.rarity] } : undefined}
          >
            <em>{EQUIP_SLOT_META_MAP.offHand.label}</em>
            {blkTierMeta.tier > 0 ? `[${blkTierMeta.name}]` : ''}
            {offHand ? ` · ${offHand.name.slice(0, 6)}` : ' · 空手'}
          </span>
        </div>
      )}

      {/* 右手（武器類：mainHand，雙手武器置中握持） */}
      <div
        className={`fp-hand right ${isTwoHanded ? 'two-handed' : ''}`}
        style={{ transform: rightTransform }}
      >
        {/* 攻擊天賦升階斬擊弧光（階 1+ 揮擊時出現） */}
        {swingAnim > 0 && atkTierMeta.tier >= 1 && (
          <svg
            viewBox="0 0 120 80"
            width="160"
            height="100"
            shapeRendering="crispEdges"
            className={`fp-slash-arc tier-${Math.min(4, atkTierMeta.tier)}`}
          >
            <path
              d="M12 68 Q 52 8 108 18 Q 64 26 24 74 Z"
              fill={atkTierMeta.color}
              stroke="#0b0a0d"
              strokeWidth="3"
            />
            {atkTierMeta.tier >= 2 && (
              <path
                d="M28 72 Q 66 24 114 30 Q 74 38 40 76 Z"
                fill="#fff3bf"
                opacity="0.88"
              />
            )}
          </svg>
        )}
        {mainHand?.visual ? (
          <MainHandSvg
            visual={mainHand.visual}
            critReady={critReady}
            glovesItem={equipped.gloves}
            tierGlow={atkTierMeta.tier >= 1 ? atkTierMeta.glow : null}
            tierColor={atkTierMeta.color}
            atkTier={atkTierMeta.tier}
          />
        ) : (
          <EmptyFistSvg flip glovesItem={equipped.gloves} />
        )}
        <span
          className="hand-caption"
          style={mainHand ? { borderColor: RARITY_COLOR[mainHand.rarity] } : undefined}
        >
          <em>{isTwoHanded ? '雙手武器' : EQUIP_SLOT_META_MAP.mainHand.label}</em>
          {atkTierMeta.tier > 0 ? `[${atkTierMeta.name}]` : ''}
          {critReady ? ' · 暴擊就緒!' : mainHand ? ` · ${mainHand.name.slice(0, 6)}` : ' · 空手'}
        </span>
      </div>

      {/* 觸控提示（紅光前搖時強調） */}
      {parryWindow && (
        <div className="hands-parry-hint">點擊雙手完美格擋!</div>
      )}
    </div>
  );
};

function getGloveColors(glovesItem: Item | null): { body: string; highlight: string } {
  if (!glovesItem) return { body: '#6b513e', highlight: '#8f6f57' };
  const color = RARITY_COLOR[glovesItem.rarity];
  return { body: color, highlight: '#f0e6d2' };
}

const MainHandSvg: React.FC<{
  visual: WeaponVisual;
  critReady: boolean;
  glovesItem: Item | null;
  tierGlow: string | null;
  tierColor: string;
  atkTier: number;
}> = ({ visual, critReady, glovesItem, tierGlow, tierColor, atkTier }) => {
  const glow = critReady
    ? 'drop-shadow(0 0 14px #ff2e2e)'
    : tierGlow
      ? `drop-shadow(0 0 11px ${tierGlow})`
      : visual.glowColor
        ? `drop-shadow(0 0 8px ${visual.glowColor})`
        : 'drop-shadow(0 4px 4px rgba(0,0,0,0.85))';
  const customTex =
    visual.customTexture ?? getRuntimeOverrides()?.weapons[visual.skeleton]?.customTexture ?? null;

  if (customTex) {
    return (
      <img
        src={customTex}
        alt={visual.skeleton}
        className="fp-custom-tex"
        style={{ filter: glow }}
        draggable={false}
      />
    );
  }

  const isTwo =
    visual.skeleton === 'greatsword' ||
    visual.skeleton === 'greataxe' ||
    visual.skeleton === 'maul' ||
    visual.skeleton === 'halberd';

  const rects = buildWeaponPixelRects(
    visual.skeleton,
    visual.metalTint,
    visual.accentTint,
    visual.glowColor,
    critReady,
    visual.runeTier,
    false
  );
  const glove = getGloveColors(glovesItem);

  return (
    <svg
      viewBox="0 0 16 16"
      width={isTwo ? 172 : 132}
      height={isTwo ? 152 : 128}
      shapeRendering="crispEdges"
      className="pixel-art-svg"
      style={{ filter: glow }}
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
      {/* 像素方塊右手手套（隨 gloves 欄位品質變色） */}
      <rect x="5" y="12" width="6" height="4" fill="#0b0a0d" />
      <rect x="6" y="13" width="4" height="2" fill={glove.body} />
      <rect x="6" y="13" width="2" height="1" fill={glove.highlight} />
      {/* 天賦升階武器符文光點 */}
      {atkTier >= 1 && (
        <rect x="7" y="4" width="2" height="2" fill={tierColor} opacity="0.9" />
      )}
      {atkTier >= 3 && (
        <rect x="7" y="7" width="2" height="2" fill={TALENT_TIERS[Math.min(atkTier, 4)].color} />
      )}
    </svg>
  );
};

const OffHandSvg: React.FC<{
  visual: WeaponVisual;
  cracked: boolean;
  timeSec: number;
  parryWindow: boolean;
  tierGlow: string | null;
}> = ({ visual, cracked, timeSec, parryWindow, tierGlow }) => {
  const glow = parryWindow
    ? 'drop-shadow(0 0 12px #ffdf7e)'
    : tierGlow
      ? `drop-shadow(0 0 10px ${tierGlow})`
      : visual.glowColor
        ? `drop-shadow(0 0 8px ${visual.glowColor})`
        : 'drop-shadow(0 4px 4px rgba(0,0,0,0.85))';
  const customTex =
    visual.customTexture ?? getRuntimeOverrides()?.weapons[visual.skeleton]?.customTexture ?? null;

  if (customTex) {
    return (
      <img
        src={customTex}
        alt={visual.skeleton}
        className="fp-custom-tex off"
        style={{ filter: glow }}
        draggable={false}
      />
    );
  }

  const flickerShift = visual.skeleton === 'torch' ? Math.round(Math.sin(timeSec * 14) * 0.5) : 0;
  const rects = buildWeaponPixelRects(
    visual.skeleton,
    visual.metalTint,
    visual.accentTint,
    visual.glowColor,
    false,
    visual.runeTier,
    cracked
  );

  return (
    <svg
      viewBox="0 0 16 16"
      width="126"
      height="124"
      shapeRendering="crispEdges"
      className="pixel-art-svg"
      style={{ filter: glow, transform: flickerShift ? `translateY(${flickerShift}px)` : undefined }}
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
      ))}
      {visual.skeleton !== 'shield' && (
        <>
          <rect x="5" y="12" width="6" height="4" fill="#0b0a0d" />
          <rect x="6" y="13" width="4" height="2" fill="#6b513e" />
        </>
      )}
    </svg>
  );
};

const EmptyFistSvg: React.FC<{ flip?: boolean; glovesItem: Item | null }> = ({
  flip,
  glovesItem,
}) => {
  const glove = getGloveColors(glovesItem);
  return (
    <svg
      viewBox="0 0 12 12"
      width="86"
      height="86"
      shapeRendering="crispEdges"
      className="pixel-art-svg"
      style={{ transform: flip ? 'scaleX(-1)' : undefined }}
    >
      <rect x="3" y="5" width="6" height="5" fill="#0b0a0d" />
      <rect x="4" y="6" width="4" height="3" fill={glove.body} />
      <rect x="4" y="6" width="2" height="1" fill={glove.highlight} />
    </svg>
  );
};
