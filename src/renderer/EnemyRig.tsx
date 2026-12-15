import React from 'react';
import type { ActiveEnemy } from '../core/types.ts';

interface Props {
  enemy: ActiveEnemy | null;
  timeSec: number;
}

/**
 * 折衷方案敵人動畫系統：
 * - 一般雜兵與野獸：layered_rig（2D 分層骨骼擺動，獨立頭/軀幹/手臂/武器）
 * - Boss：live2d_boss（類 Live2D 立體微轉、視差偏移、呼吸與披風流動，預留未來替換真 Cubism Live2D）
 * - 死亡演出：斜切兩半 + 墨跡噴濺
 */
export const EnemyRig: React.FC<Props> = ({ enemy, timeSec }) => {
  if (!enemy) return null;

  const isBoss = enemy.animMode === 'live2d_boss';
  const isWindup = enemy.windupTimer > 0;
  const isDying = enemy.state === 'dying';
  const isHit = enemy.hitFlashTimer > 0;
  const isStunned = enemy.stunTimer > 0;
  const isBeast = enemy.category === 'beast';

  // 2.5D 接近縮放
  const approachScale = 0.25 + Math.pow(enemy.approachProgress, 1.35) * 0.75;
  const finalScale = approachScale * enemy.scale * (isWindup ? 1.07 : 1);

  // 呼吸與微晃參數
  const breathY = Math.sin(timeSec * (isBeast ? 4.2 : 2.6)) * (isBoss ? 5 : 4);
  const headTurnX = isBoss ? Math.sin(timeSec * 1.1) * 7 : Math.sin(timeSec * 2.1) * 2.5;
  const headTurnY = isBoss ? Math.cos(timeSec * 0.85) * 3.5 : 0;
  const armSwing = isWindup
    ? -38
    : isStunned
      ? 18
      : Math.sin(timeSec * (isBeast ? 5.2 : 2.8)) * 9;
  const capeSway = Math.sin(timeSec * 1.9) * 10;

  const dieProgress = isDying ? Math.min(1, (0.65 - enemy.deathTimer) / 0.65) : 0;

  const bodyOpacity = enemy.state === 'approaching' ? 0.45 + enemy.approachProgress * 0.55 : 1;

  return (
    <div
      className="enemy-stage"
      style={{
        transform: `translate(-50%, ${isWindup ? -6 : 0}px) scale(${finalScale})`,
        opacity: isDying ? Math.max(0, 1 - dieProgress * 1.15) : bodyOpacity,
        filter: isHit
          ? 'brightness(2.6) contrast(1.8)'
          : enemy.state === 'approaching'
            ? `brightness(${0.35 + enemy.approachProgress * 0.65})`
            : isStunned
              ? 'saturate(0.4) contrast(1.3)'
              : 'none',
      }}
    >
      {/* 頭頂血條與動畫模式標籤 */}
      {!isDying && enemy.state === 'fighting' && (
        <div className="enemy-hud">
          <div className="enemy-name-row">
            <span className={`enemy-tag ${isBoss ? 'boss' : ''}`}>
              {isBoss ? 'BOSS · LIVE2D' : isBeast ? '野獸' : '人類'}
            </span>
            <span className="enemy-name">{enemy.name}</span>
            <span className="enemy-lvl">Lv.{enemy.level}</span>
          </div>
          <div className="enemy-hp-track">
            <div
              className={`enemy-hp-fill ${isBoss ? 'boss' : ''}`}
              style={{ width: `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%` }}
            />
          </div>
          {isWindup && (
            <div className="parry-badge">! 點擊格擋 !</div>
          )}
          {isStunned && (
            <div className="stun-badge">架勢崩解!</div>
          )}
          {enemy.bleedTimer > 0 && (
            <div className="bleed-dot">流血 {Math.round(enemy.bleedDps)}/s</div>
          )}
        </div>
      )}

      {/* 敵人 SVG（支援死亡斜切兩半） */}
      <div className="enemy-svg-wrap">
        <div
          className={isDying ? 'enemy-slice top' : 'enemy-slice'}
          style={
            isDying
              ? {
                  transform: `translate(${-dieProgress * 34}px, ${-dieProgress * 16}px) rotate(${-dieProgress * 14}deg)`,
                }
              : undefined
          }
        >
          <EnemyFigureSvg
            enemy={enemy}
            breathY={breathY}
            headTurnX={headTurnX}
            headTurnY={headTurnY}
            armSwing={armSwing}
            capeSway={capeSway}
            isWindup={isWindup}
          />
        </div>
        {isDying && (
          <div
            className="enemy-slice bottom"
            style={{
              transform: `translate(${dieProgress * 32}px, ${dieProgress * 22}px) rotate(${dieProgress * 10}deg)`,
            }}
          >
            <EnemyFigureSvg
              enemy={enemy}
              breathY={breathY}
              headTurnX={headTurnX}
              headTurnY={headTurnY}
              armSwing={armSwing}
              capeSway={capeSway}
              isWindup={false}
            />
          </div>
        )}

        {/* 死亡斜切刀光線 */}
        {isDying && (
          <div
            className="slash-cut-line"
            style={{ opacity: Math.max(0, 1 - dieProgress * 1.4) }}
          />
        )}
      </div>
    </div>
  );
};

interface SvgProps {
  enemy: ActiveEnemy;
  breathY: number;
  headTurnX: number;
  headTurnY: number;
  armSwing: number;
  capeSway: number;
  isWindup: boolean;
}

const EnemyFigureSvg: React.FC<SvgProps> = ({
  enemy,
  breathY,
  headTurnX,
  headTurnY,
  armSwing,
  capeSway,
  isWindup,
}) => {
  // 若後台已上傳自訂貼圖，直接覆寫預設 SVG
  if (enemy.customSprite) {
    return (
      <div
        className="enemy-custom-sprite-wrap"
        style={{
          transform: `translate(${headTurnX * 0.6}px, ${breathY}px) rotate(${isWindup ? -6 : armSwing * 0.12}deg)`,
        }}
      >
        <img
          src={enemy.customSprite}
          alt={enemy.name}
          className="enemy-custom-sprite"
          draggable={false}
        />
      </div>
    );
  }

  const isBeast = enemy.category === 'beast';
  const isBoss = enemy.category === 'boss';

  if (isBeast) {
    // 野獸（灰狼/惡犬/巨鼠）分層骨骼 SVG
    return (
      <svg viewBox="0 0 220 220" width="210" height="210">
        {/* 陰影 */}
        <ellipse cx="110" cy="196" rx="68" ry="14" fill="rgba(0,0,0,0.55)" />
        {/* 尾巴 */}
        <path
          d={`M156 140 Q ${188 + capeSway} 120 ${192 + capeSway} 86`}
          stroke="#090707"
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
        />
        {/* 身體 */}
        <g transform={`translate(0, ${breathY})`}>
          <ellipse cx="112" cy="138" rx="54" ry="34" fill={enemy.secondaryColor} stroke="#070505" strokeWidth="5" />
          {/* 背毛刺 */}
          <path
            d="M72 112 L84 94 L98 108 L114 90 L128 108 L142 96 L152 116 Z"
            fill={enemy.primaryColor}
            stroke="#070505"
            strokeWidth="4"
          />
          {/* 前爪撲擊 */}
          <g transform={`translate(66, 148) rotate(${armSwing * 0.7})`}>
            <path d="M0 0 L-18 36 L-4 40 L12 8 Z" fill={enemy.primaryColor} stroke="#070505" strokeWidth="4" />
            <path d="M-20 38 L-28 48 M-12 40 L-16 50 M-4 40 L-4 50" stroke={isWindup ? '#ff3b30' : '#d8cfc0'} strokeWidth="3" />
          </g>
          <g transform={`translate(148, 150) rotate(${-armSwing * 0.4})`}>
            <path d="M0 0 L12 38 L24 34 L12 0 Z" fill={enemy.secondaryColor} stroke="#070505" strokeWidth="4" />
          </g>
          {/* 頭部（獨立分層） */}
          <g transform={`translate(${headTurnX}, ${breathY * 0.4})`}>
            {/* 耳朵 */}
            <polygon points="56,92 46,60 76,78" fill={enemy.primaryColor} stroke="#070505" strokeWidth="4" />
            <polygon points="86,84 96,54 108,82" fill={enemy.primaryColor} stroke="#070505" strokeWidth="4" />
            {/* 吻部與頭顱 */}
            <ellipse cx="78" cy="108" rx="34" ry="26" fill={enemy.primaryColor} stroke="#070505" strokeWidth="5" />
            <polygon points="54,110 26,124 62,132" fill={enemy.secondaryColor} stroke="#070505" strokeWidth="4" />
            {/* 獠牙 */}
            <polygon points="36,124 40,136 46,126" fill="#ebe3d5" />
            <polygon points="50,126 54,138 60,126" fill="#ebe3d5" />
            {/* 發光獸眼（前搖轉血紅） */}
            <circle cx="64" cy="104" r={isWindup ? 7 : 5} fill={isWindup ? '#ff2a2a' : enemy.accentColor} />
            <circle cx="84" cy="104" r={isWindup ? 6 : 4.5} fill={isWindup ? '#ff2a2a' : enemy.accentColor} />
            {isWindup && (
              <circle cx="64" cy="104" r="14" fill="rgba(255,42,42,0.45)" />
            )}
          </g>
        </g>
      </svg>
    );
  }

  // 人類 / Boss（Boss 具備多層披風、立體微轉頭與巨型武器）
  return (
    <svg viewBox="0 0 220 260" width="220" height="250">
      <ellipse cx="110" cy="240" rx={isBoss ? 78 : 54} ry="14" fill="rgba(0,0,0,0.6)" />

      {/* 後層披風（Live2D 視差擺動） */}
      <path
        d={`M64 90 Q ${36 + capeSway * 1.1} 170 ${44 + capeSway} 234 L176 234 Q ${184 - capeSway * 0.7} 170 156 90 Z`}
        fill={enemy.secondaryColor}
        stroke="#070505"
        strokeWidth="5"
      />

      {/* 軀幹 */}
      <g transform={`translate(0, ${breathY})`}>
        {/* 雙腿 */}
        <path d="M78 178 L70 236 L94 236 L102 182 Z" fill={enemy.secondaryColor} stroke="#070505" strokeWidth="4" />
        <path d="M120 182 L126 236 L150 236 L142 178 Z" fill={enemy.secondaryColor} stroke="#070505" strokeWidth="4" />

        {/* 胸甲 */}
        <path
          d="M66 96 L154 96 L144 186 L76 186 Z"
          fill={enemy.primaryColor}
          stroke="#070505"
          strokeWidth="5"
        />
        {/* 胸甲交叉綁帶/排線 */}
        <path d="M76 106 L142 174 M142 106 L76 174" stroke="#0b0808" strokeWidth="4" />
        {isBoss && (
          <path d="M98 118 L122 118 L110 152 Z" fill={enemy.accentColor} opacity="0.85" />
        )}

        {/* 護肩 */}
        <ellipse cx="64" cy="104" rx={isBoss ? 24 : 18} ry="16" fill={enemy.primaryColor} stroke="#070505" strokeWidth="5" />
        <ellipse cx="156" cy="104" rx={isBoss ? 24 : 18} ry="16" fill={enemy.primaryColor} stroke="#070505" strokeWidth="5" />

        {/* 右手持武器（前搖高舉） */}
        <g transform={`translate(158, 112) rotate(${armSwing})`}>
          <rect x="-8" y="-4" width="18" height="58" rx="6" fill={enemy.secondaryColor} stroke="#070505" strokeWidth="4" />
          {/* 武器形狀 */}
          {enemy.weaponKind === 'scythe' || enemy.weaponKind === 'halberd' ? (
            <g transform="translate(8, 36) rotate(-18)">
              <rect x="-4" y="-92" width="8" height="128" fill="#3a2f2a" stroke="#070505" strokeWidth="3" />
              <path
                d={
                  enemy.weaponKind === 'scythe'
                    ? 'M4 -88 Q 58 -92 66 -46 Q 42 -68 4 -62 Z'
                    : 'M4 -88 L36 -74 L24 -44 L4 -58 Z'
                }
                fill={isWindup ? '#ff4d4f' : '#8a8279'}
                stroke="#070505"
                strokeWidth="4"
              />
            </g>
          ) : (
            <g transform="translate(6, 34) rotate(-25)">
              <rect x="-5" y="-70" width="10" height="82" fill={isWindup ? '#ff5c5c' : '#8c847b'} stroke="#070505" strokeWidth="3" />
              {enemy.weaponKind === 'axe' && (
                <path d="M4 -66 L32 -54 L26 -24 L4 -36 Z" fill={isWindup ? '#ff3b30' : '#6e6a66'} stroke="#070505" strokeWidth="4" />
              )}
            </g>
          )}
        </g>

        {/* 左臂 */}
        <g transform={`translate(62, 112) rotate(${-armSwing * 0.45})`}>
          <rect x="-10" y="-4" width="18" height="54" rx="6" fill={enemy.secondaryColor} stroke="#070505" strokeWidth="4" />
        </g>

        {/* 頭部（Boss 獨立微轉視差） */}
        <g transform={`translate(${headTurnX}, ${headTurnY})`}>
          {/* 頭盔/頭罩 */}
          <path
            d={isBoss ? 'M78 96 L84 42 L110 26 L136 42 L142 96 Z' : 'M82 94 L88 48 L110 38 L132 48 L138 94 Z'}
            fill={enemy.secondaryColor}
            stroke="#070505"
            strokeWidth="5"
          />
          {isBoss && (
            <>
              {/* 王冠/角 */}
              <polygon points="84,48 64,14 96,42" fill="#2c2420" stroke="#070505" strokeWidth="4" />
              <polygon points="136,48 156,14 124,42" fill="#2c2420" stroke="#070505" strokeWidth="4" />
            </>
          )}
          {/* 面甲裂縫與發光雙眼 */}
          <rect x="88" y="64" width="44" height="10" rx="2" fill="#050404" />
          <circle
            cx={100 + headTurnX * 0.35}
            cy="69"
            r={isWindup ? 5.5 : 3.5}
            fill={isWindup ? '#ff2a2a' : enemy.accentColor}
          />
          <circle
            cx={120 + headTurnX * 0.35}
            cy="69"
            r={isWindup ? 5.5 : 3.5}
            fill={isWindup ? '#ff2a2a' : enemy.accentColor}
          />
          {isWindup && (
            <ellipse cx="110" cy="69" rx="28" ry="12" fill="rgba(255,42,42,0.38)" />
          )}
        </g>
      </g>
    </svg>
  );
};
