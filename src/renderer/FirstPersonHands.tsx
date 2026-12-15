import React from 'react';
import { getRuntimeOverrides } from '../core/runtimeOverrides.ts';
import type { Item, WeaponVisual } from '../core/types.ts';

interface Props {
  mainHand: Item | null;
  offHand: Item | null;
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
 * 第一人稱雙手區：
 * - 6 種基礎武器骨架（單手劍/斧/錘/法杖/雙手大劍/盾）+ 副手短刃/火把
 * - 靠顏色、發光、符文貼圖、掛件做階級變化（不用每把重畫透視）
 * - 狀態做在手上：盾裂紋（架勢低）、武器發紅（下次暴擊）、火把明滅
 */
export const FirstPersonHands: React.FC<Props> = ({
  mainHand,
  offHand,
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

  return (
    <div
      className={`fp-hands-zone ${parryWindow ? 'parry-alert' : ''}`}
      onClick={onTap}
      role="button"
      tabIndex={0}
      aria-label="點擊格擋或揮擊"
    >
      {/* 左手（盾牌 / 火把 / 短刃） */}
      {!isTwoHanded && (
        <div className="fp-hand left" style={{ transform: leftTransform }}>
          {offHand?.visual ? (
            <OffHandSvg
              visual={offHand.visual}
              cracked={shieldCracked}
              timeSec={timeSec}
              parryWindow={parryWindow}
            />
          ) : (
            <EmptyFistSvg />
          )}
          {offHand && (
            <span className="hand-caption">{offHand.name.slice(0, 6)}</span>
          )}
        </div>
      )}

      {/* 右手（單手武器 / 雙手武器 / 法杖） */}
      <div
        className={`fp-hand right ${isTwoHanded ? 'two-handed' : ''}`}
        style={{ transform: rightTransform }}
      >
        {mainHand?.visual ? (
          <MainHandSvg visual={mainHand.visual} critReady={critReady} />
        ) : (
          <EmptyFistSvg flip />
        )}
        {mainHand && (
          <span className="hand-caption">
            {critReady ? '暴擊就緒!' : mainHand.name.slice(0, 6)}
          </span>
        )}
      </div>

      {/* 觸控提示（紅光前搖時強調） */}
      {parryWindow && (
        <div className="hands-parry-hint">點擊雙手完美格擋!</div>
      )}
    </div>
  );
};

const MainHandSvg: React.FC<{ visual: WeaponVisual; critReady: boolean }> = ({
  visual,
  critReady,
}) => {
  const glow = critReady ? 'drop-shadow(0 0 14px #ff2e2e)' : visual.glowColor ? `drop-shadow(0 0 10px ${visual.glowColor})` : 'none';
  const bladeColor = critReady ? '#ff4a36' : visual.metalTint;
  const customTex = visual.customTexture ?? getRuntimeOverrides()?.weapons[visual.skeleton]?.customTexture ?? null;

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

  return (
    <svg
      viewBox="0 0 160 150"
      width={
        visual.skeleton === 'greatsword' ||
        visual.skeleton === 'greataxe' ||
        visual.skeleton === 'maul' ||
        visual.skeleton === 'halberd'
          ? 210
          : 148
      }
      height={
        visual.skeleton === 'greatsword' ||
        visual.skeleton === 'greataxe' ||
        visual.skeleton === 'maul' ||
        visual.skeleton === 'halberd'
          ? 140
          : 132
      }
      style={{ filter: glow }}
    >
      {/* 武器本體（6 骨架共用透視） */}
      {visual.skeleton === 'sword' && (
        <g transform="translate(86, 10) rotate(22)">
          <polygon points="0,0 12,18 9,88 -9,88 -12,18" fill={bladeColor} stroke="#050404" strokeWidth="4" />
          <line x1="0" y1="10" x2="0" y2="82" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
          <rect x="-24" y="84" width="48" height="10" rx="3" fill={visual.accentTint} stroke="#050404" strokeWidth="3.5" />
          <rect x="-7" y="94" width="14" height="32" fill="#2b211a" stroke="#050404" strokeWidth="3.5" />
          <RuneMarks tier={visual.runeTier} yStart={26} />
        </g>
      )}
      {visual.skeleton === 'axe' && (
        <g transform="translate(86, 10) rotate(20)">
          <rect x="-6" y="14" width="12" height="114" fill="#3a2a1e" stroke="#050404" strokeWidth="4" />
          <path d="M-2 16 Q -48 2 -44 58 Q -24 52 -2 46 Z" fill={bladeColor} stroke="#050404" strokeWidth="4" />
          <path d="M6 18 L24 28 L18 46 L6 42 Z" fill={visual.accentTint} stroke="#050404" strokeWidth="3.5" />
          <RuneMarks tier={visual.runeTier} yStart={26} x={-22} />
        </g>
      )}
      {visual.skeleton === 'mace' && (
        <g transform="translate(84, 12) rotate(18)">
          <rect x="-6" y="34" width="12" height="94" fill="#3d2f24" stroke="#050404" strokeWidth="4" />
          <polygon points="0,0 16,12 24,28 12,42 -12,42 -24,28 -16,12" fill={bladeColor} stroke="#050404" strokeWidth="4" />
          <circle cx="0" cy="24" r="7" fill={visual.accentTint} />
          <RuneMarks tier={visual.runeTier} yStart={52} />
        </g>
      )}
      {visual.skeleton === 'staff' && (
        <g transform="translate(82, 8) rotate(16)">
          <rect x="-6" y="28" width="12" height="106" fill="#3c2d21" stroke="#050404" strokeWidth="4" />
          <path d="M-18 32 Q -22 4 0 0 Q 22 4 18 32" fill="none" stroke={visual.accentTint} strokeWidth="5" />
          <circle cx="0" cy="20" r="11" fill={critReady ? '#ff4a36' : visual.glowColor ?? '#ff8c42'} stroke="#050404" strokeWidth="3" />
          <RuneMarks tier={visual.runeTier} yStart={50} />
        </g>
      )}
      {visual.skeleton === 'greatsword' && (
        <g transform="translate(84, 4) rotate(12)">
          <polygon points="0,0 22,20 18,98 -18,98 -22,20" fill={bladeColor} stroke="#050404" strokeWidth="4.5" />
          <line x1="0" y1="12" x2="0" y2="90" stroke="rgba(255,255,255,0.25)" strokeWidth="3" />
          <rect x="-34" y="94" width="68" height="12" rx="3" fill={visual.accentTint} stroke="#050404" strokeWidth="4" />
          <rect x="-10" y="106" width="20" height="36" fill="#2b211a" stroke="#050404" strokeWidth="4" />
          <RuneMarks tier={visual.runeTier} yStart={26} />
        </g>
      )}
      {visual.skeleton === 'greataxe' && (
        <g transform="translate(82, 4) rotate(10)">
          <rect x="-7" y="14" width="14" height="128" fill="#3a291d" stroke="#050404" strokeWidth="4.5" />
          <path d="M-4 14 Q -58 2 -54 72 Q -26 60 -4 56 Z" fill={bladeColor} stroke="#050404" strokeWidth="4.5" />
          <path d="M4 14 Q 58 2 54 72 Q 26 60 4 56 Z" fill={bladeColor} stroke="#050404" strokeWidth="4.5" />
          <circle cx="0" cy="36" r="10" fill={visual.accentTint} stroke="#050404" strokeWidth="3" />
          <RuneMarks tier={visual.runeTier} yStart={62} />
        </g>
      )}
      {visual.skeleton === 'maul' && (
        <g transform="translate(82, 4) rotate(10)">
          <rect x="-7" y="42" width="14" height="100" fill="#3b2c22" stroke="#050404" strokeWidth="4.5" />
          <rect x="-44" y="6" width="88" height="44" rx="6" fill={bladeColor} stroke="#050404" strokeWidth="4.5" />
          <rect x="-26" y="10" width="52" height="36" fill={visual.accentTint} opacity="0.5" />
          <RuneMarks tier={visual.runeTier} yStart={58} />
        </g>
      )}
      {visual.skeleton === 'halberd' && (
        <g transform="translate(82, 2) rotate(10)">
          <rect x="-5" y="18" width="10" height="126" fill="#3a2c22" stroke="#050404" strokeWidth="4" />
          <polygon points="0,0 12,30 0,44 -12,30" fill={bladeColor} stroke="#050404" strokeWidth="4" />
          <path d="M4 28 L46 42 L34 78 L4 66 Z" fill={bladeColor} stroke="#050404" strokeWidth="4" />
          <path d="M-4 34 L-26 42 L-20 56 L-4 50 Z" fill={visual.accentTint} stroke="#050404" strokeWidth="3.5" />
          <RuneMarks tier={visual.runeTier} yStart={74} />
        </g>
      )}

      {/* 小掛件（不用重畫武器即可拉開高階感） */}
      {visual.trinket !== 'none' && (
        <g transform="translate(52, 96)">
          {visual.trinket === 'skull' && (
            <circle cx="0" cy="0" r="7" fill="#dfd5c3" stroke="#050404" strokeWidth="2.5" />
          )}
          {visual.trinket === 'seal' && (
            <rect x="-5" y="-5" width="10" height="16" fill="#b02a22" stroke="#050404" strokeWidth="2" />
          )}
          {visual.trinket === 'chain' && (
            <path d="M0 -8 L0 12" stroke="#a69b8d" strokeWidth="3" strokeDasharray="3 2" />
          )}
          {visual.trinket === 'feather' && (
            <path d="M0 0 Q -12 8 -6 20 Q 2 10 0 0" fill="#6b5c52" stroke="#050404" strokeWidth="2" />
          )}
        </g>
      )}

      {/* 右手手套拳頭 */}
      <g transform="translate(56, 108)">
        <rect x="0" y="0" width="44" height="38" rx="12" fill="#3a2f29" stroke="#050404" strokeWidth="4" />
        <line x1="12" y1="6" x2="12" y2="28" stroke="#181310" strokeWidth="3" />
        <line x1="24" y1="6" x2="24" y2="28" stroke="#181310" strokeWidth="3" />
      </g>
    </svg>
  );
};

const OffHandSvg: React.FC<{
  visual: WeaponVisual;
  cracked: boolean;
  timeSec: number;
  parryWindow: boolean;
}> = ({ visual, cracked, timeSec, parryWindow }) => {
  const glow = parryWindow
    ? 'drop-shadow(0 0 12px #ffdf7e)'
    : visual.glowColor
      ? `drop-shadow(0 0 10px ${visual.glowColor})`
      : 'none';
  const customTex = visual.customTexture ?? getRuntimeOverrides()?.weapons[visual.skeleton]?.customTexture ?? null;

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

  return (
    <svg viewBox="0 0 150 140" width="138" height="128" style={{ filter: glow }}>
      {visual.skeleton === 'shield' && (
        <g transform="translate(74, 68)">
          <path
            d="M-46 -46 L46 -46 L42 12 Q 0 58 0 58 Q 0 58 -42 12 Z"
            fill={visual.metalTint}
            stroke="#050404"
            strokeWidth="5"
          />
          <path
            d="M-32 -32 L32 -32 L28 6 Q 0 40 0 40 Q 0 40 -28 6 Z"
            fill={visual.accentTint}
            stroke="#050404"
            strokeWidth="3"
          />
          <circle cx="0" cy="-4" r="10" fill={visual.metalTint} stroke="#050404" strokeWidth="3" />
          {/* 盾牌裂紋（架勢快破視覺化） */}
          {cracked && (
            <path
              d="M-24 -36 L-6 -12 L10 -18 L24 12 M-6 -12 L-16 14"
              fill="none"
              stroke="#050404"
              strokeWidth="4"
            />
          )}
          <RuneMarks tier={visual.runeTier} yStart={-22} />
        </g>
      )}
      {visual.skeleton === 'torch' 