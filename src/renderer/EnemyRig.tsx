import React from 'react';
import { buildEnemyLayeredPixelData } from './pixelSprites.ts';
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

  const pixel = buildEnemyLayeredPixelData(
    {
      id: enemy.templateId,
      category: enemy.category,
      primaryColor: enemy.primaryColor,
      secondaryColor: enemy.secondaryColor,
      accentColor: enemy.accentColor,
      weaponKind: enemy.weaponKind,
    },
    isWindup
  );
  const isBoss = enemy.category === 'boss';
  const outW = isBoss ? 228 : 216;
  const outH = enemy.category === 'beast' ? 216 : 244;

  // 五層獨立動態參數（Boss 放大類 Live2D 立體微轉視差）
  const pScale = isBoss ? 1.0 : 0.65;
  const capeShiftX = capeSway * 0.14 * pScale;
  const capeRot = capeSway * 0.35 * pScale;
  const bodyY = breathY * 0.11;
  const headX = headTurnX * 0.16 * pScale;
  const headY = bodyY + headTurnY * 0.14 * pScale;
  const headRot = headTurnX * 0.45 * pScale;
  const shieldX = -headTurnX * 0.09 * pScale;
  const shieldY = bodyY * 0.9 - (isWindup ? 0.5 : 0);
  const shieldRot = -armSwing * 0.25;
  const weaponRot = isWindup ? -28 : armSwing * 0.55;
  const weaponY = isWindup ? -1.8 : bodyY * 0.8;

  const pivotX = pixel.width * 0.5;
  const pivotY = pixel.height * 0.5;
  const weaponPivotX = pixel.width * 0.78;
  const weaponPivotY = pixel.height * 0.56;
  const shieldPivotX = pixel.width * 0.22;
  const shieldPivotY = pixel.height * 0.58;

  return (
    <div
      className="enemy-pixel-wrap"
      style={{
        filter: isWindup
          ? 'drop-shadow(0 0 12px rgba(255,48,48,0.88))'
          : 'drop-shadow(0 6px 8px rgba(0,0,0,0.85))',
      }}
    >
      <svg
        viewBox={pixel.viewBox}
        width={outW}
        height={outH}
        shapeRendering="crispEdges"
        className="pixel-art-svg"
        style={{ overflow: 'visible' }}
      >
        {/* 1. 後層披風 / 獸尾（反向慢速視差） */}
        <g transform={`translate(${capeShiftX}, ${bodyY * 0.6}) rotate(${capeRot} ${pivotX} ${pixel.height * 0.45})`}>
          {pixel.layers.cape.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
          ))}
        </g>

        {/* 2. 身體 / 雙腿（呼吸起伏） */}
        <g transform={`translate(0, ${bodyY})`}>
          {pixel.layers.body.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
          ))}
        </g>

        {/* 3. 頭部 / 大頭盔（Boss 獨立微轉視差＋俯仰） */}
        <g transform={`translate(${headX}, ${headY}) rotate(${headRot} ${pivotX} ${pivotY * 0.72})`}>
          {pixel.layers.head.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
          ))}
        </g>

        {/* 4. 左手盾牌 / 野獸前爪 */}
        <g transform={`translate(${shieldX}, ${shieldY}) rotate(${shieldRot} ${shieldPivotX} ${shieldPivotY})`}>
          {pixel.layers.shield.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
          ))}
        </g>

        {/* 5. 右手武器 / 野獸獠牙（前搖獨立高舉蓄力） */}
        <g transform={`translate(0, ${weaponY}) rotate(${weaponRot} ${weaponPivotX} ${weaponPivotY})`}>
          {pixel.layers.weapon.map((r, i) => (
            <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.fill} />
          ))}
        </g>
      </svg>
    </div>
  );
};
