import React, { useEffect, useRef } from 'react';
import { BIOMES } from '../core/enemies.ts';
import type { BiomeId, LandmarkState } from '../core/types.ts';

interface Props {
  biome: BiomeId;
  walkScroll: number;
  isWalking: boolean;
  landmark: LandmarkState | null;
  torchActive: boolean;
  torchFuel: number;
  timeSec: number;
}

/**
 * 2.5D 視差捲動通道 + 里程碑地標（大城門/斷橋/吊刑架）+ 日夜/環境色調漸變
 * 以 HTML5 Canvas 2D 繪製，高對比暗黑漫畫粗墨線與透視收斂。
 */
export const EnvironmentCanvas: React.FC<Props> = ({
  biome,
  walkScroll,
  isWalking,
  landmark,
  torchActive,
  torchFuel,
  timeSec,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w * 0.5;
    const horizonY = h * 0.44;
    const cfg = BIOMES[biome];

    // 1. 天空 / 遠景漸層
    const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
    sky.addColorStop(0, cfg.skyTop);
    sky.addColorStop(1, cfg.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, horizonY + 8);

    // 漫畫月/血月天體
    ctx.save();
    const moonY = horizonY * 0.45;
    const moonR = biome === 'dusk_woods' ? 36 : biome === 'night_graveyard' ? 28 : 20;
    ctx.fillStyle = biome === 'dusk_woods' ? '#d97a4a' : biome === 'night_graveyard' ? '#b8c7d4' : '#7a2520';
    ctx.globalAlpha = biome === 'iron_dungeon' ? 0.25 : 0.65;
    ctx.beginPath();
    ctx.arc(cx, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. 地面透視梯形
    ctx.fillStyle = cfg.groundColor;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // 地面放射狀石板/小徑線條（做出向前推進透視感）
    const speedPhase = walkScroll % 1;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 2;
    for (let i = -4; i <= 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 18, horizonY);
      ctx.lineTo(cx + i * 120, h);
      ctx.stroke();
    }

    // 橫向地面刻度（隨步伐往鏡頭加速放大）
    for (let i = 0; i < 6; i += 1) {
      const tRaw = (i / 6 + speedPhase * (1 / 6)) % 1;
      const t = Math.pow(tRaw, 2.2);
      const y = horizonY + t * (h - horizonY);
      const halfW = 48 + t * (w * 0.65);
      ctx.strokeStyle = `rgba(0,0,0,${0.25 + t * 0.55})`;
      ctx.lineWidth = 1.5 + t * 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, y);
      ctx.lineTo(cx + halfW, y);
      ctx.stroke();

      // 中央破石高光
      ctx.fillStyle = `rgba(255,240,210,${0.03 + t * 0.05})`;
      ctx.fillRect(cx - halfW * 0.35, y - 1, halfW * 0.7, 2 + t * 2);
    }

    // 3. 兩側視差通道元素（枯樹 / 墓碑 / 鐵牢石柱）
    const layers = 6;
    for (let i = 0; i < layers; i += 1) {
      const tRaw = (i / layers + (walkScroll * 0.9) % 1) % 1;
      const t = Math.pow(tRaw, 2.0);
      const scale = 0.25 + t * 1.45;
      const offsetX = 72 + t * (w * 0.52);
      const baseY = horizonY + t * (h * 0.42);
      const alpha = Math.min(1, 0.25 + t * 0.95);

      ctx.save();
      ctx.globalAlpha = alpha;
      for (const side of [-1, 1]) {
        const x = cx + side * offsetX;
        drawSideProp(ctx, biome, x, baseY, scale, side, cfg.silhouetteColor, cfg.accentColor);
      }
      ctx.restore();
    }

    // 4. 遠方里程碑地標（大城門 / 斷橋 / 吊刑架）
    if (landmark) {
      const p = Math.max(0.05, Math.min(1.2, landmark.progress));
      const scale = 0.28 + Math.pow(p, 1.8) * 1.25;
      const ly = horizonY + Math.pow(p, 1.7) * (h * 0.28);
      ctx.save();
      ctx.translate(cx, ly);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.min(1, p * 2.2);
      drawLandmark(ctx, landmark.kind, cfg.silhouetteColor, cfg.accentColor);
      ctx.restore();
    }

    // 5. 通道霧氣與日夜暗角
    const fog = ctx.createLinearGradient(0, horizonY - 40, 0, horizonY + 80);
    fog.addColorStop(0, 'rgba(0,0,0,0)');
    fog.addColorStop(0.5, cfg.fogColor);
    fog.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, horizonY - 40, w, 120);

    // 6. 火把暖光 / 暗黑環境壓暗
    const torchStrength = torchActive ? 0.28 + (torchFuel / 100) * 0.22 : 0.08;
    const flicker = Math.sin(timeSec * 14) * 0.03 + Math.cos(timeSec * 23) * 0.02;
    const darkRadius = w * (0.42 + torchStrength + flicker);
    const vig = ctx.createRadialGradient(cx, h * 0.52, w * 0.12, cx, h * 0.5, darkRadius);
    vig.addColorStop(0, torchActive ? 'rgba(255, 140, 50, 0.08)' : 'rgba(0,0,0,0)');
    vig.addColorStop(0.65, `rgba(0, 0, 0, ${0.28 + cfg.ambientDarkness * 0.28})`);
    vig.addColorStop(1, `rgba(0, 0, 0, ${0.78 + cfg.ambientDarkness * 0.18})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 行走時的輕微速度線（暗黑漫畫感）
    if (isWalking) {
      ctx.strokeStyle = 'rgba(235, 220, 195, 0.11)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * Math.PI * 2 + (timeSec * 0.9);
        const r1 = 80 + ((walkScroll * 120 + i * 33) % 70);
        const r2 = r1 + 36;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * r1, horizonY + Math.sin(ang) * r1 * 0.7);
        ctx.lineTo(cx + Math.cos(ang) * r2, horizonY + Math.sin(ang) * r2 * 0.7);
        ctx.stroke();
      }
    }
  }, [biome, walkScroll, isWalking, landmark, torchActive, torchFuel, timeSec]);

  return (
    <canvas
      ref={canvasRef}
      width={390}
      height={440}
      className="env-canvas"
    />
  );
};

function drawSideProp(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  x: number,
  baseY: number,
  scale: number,
  side: number,
  color: string,
  accent: string
): void {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(scale * side, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#050404';
  ctx.lineWidth = 2;

  if (biome === 'dusk_woods') {
    // 扭曲枯樹幹 + 枝枒
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-7, -95);
    ctx.lineTo(8, -110);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -65);
    ctx.lineTo(-34, -92);
    ctx.lineTo(-28, -98);
    ctx.lineTo(-4, -76);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -75);
    ctx.lineTo(30, -106);
    ctx.lineTo(24, -112);
    ctx.lineTo(3, -84);
    ctx.fill();
  } else if (biome === 'night_graveyard') {
    // 歪斜十字架與墓碑
    ctx.fillRect(-10, -48, 20, 48);
    ctx.beginPath();
    ctx.arc(0, -48, 10, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(14, -72, 6, 72);
    ctx.fillRect(6, -58, 22, 6);
  } else {
    // 鐵牢石柱 + 鐵柵欄 + 壁燈火光
    ctx.fillRect(-16, -155, 32, 155);
    ctx.strokeRect(-16, -155, 32, 155);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(-18, -82, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLandmark(
  ctx: CanvasRenderingContext2D,
  kind: LandmarkState['kind'],
  color: string,
  accent: string
): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#050404';
  ctx.lineWidth = 3;

  if (kind === 'gate') {
    // 黑鐵城門拱門
    ctx.fillRect(-95, -135, 32, 145);
    ctx.fillRect(63, -135, 32, 145);
    ctx.fillRect(-105, -148, 210, 28);
    ctx.strokeRect(-105, -148, 210, 28);
    // 鐵柵門牙
    ctx.strokeStyle = '#2a2626';
    for (let x = -52; x <= 52; x += 17) {
      ctx.beginPath();
      ctx.moveTo(x, -120);
      ctx.lineTo(x, -25);
      ctx.stroke();
    }
    ctx.fillStyle = accent;
    ctx.fillRect(-6, -139, 12, 12);
  } else if (kind === 'bridge') {
    // 斷裂石橋護欄
    ctx.beginPath();
    ctx.moveTo(-110, 0);
    ctx.lineTo(-92, -55);
    ctx.lineTo(-22, -55);
    ctx.lineTo(-14, -18);
    ctx.lineTo(14, -18);
    ctx.lineTo(22, -55);
    ctx.lineTo(92, -55);
    ctx.lineTo(110, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // 吊刑絞架
    ctx.fillRect(-66, -140, 14, 150);
    ctx.fillRect(-72, -144, 108, 12);
    ctx.strokeRect(-72, -144, 108, 12);
    // 吊繩與剪影
    ctx.strokeStyle = '#8b7a62';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, -132);
    ctx.lineTo(12, -88);
    ctx.stroke();
    ctx.fillStyle = '#120e0e';
    ctx.beginPath();
    ctx.ellipse(12, -62, 14, 24, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
