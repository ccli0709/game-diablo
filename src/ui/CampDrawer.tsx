import React from 'react';
import { Moon, Zap, ShieldCheck, Trash2, Settings } from 'lucide-react';
import { BIOMES } from '../core/enemies.ts';
import { useGameStore } from '../store/useGameStore.ts';

interface Props {
  onOpenAdmin: () => void;
}

export const CampDrawer: React.FC<Props> = ({ onOpenAdmin }) => {
  const game = useGameStore((s) => s.game);
  const toggleAutoSkills = useGameStore((s) => s.toggleAutoSkills);
  const toggleAutoBlock = useGameStore((s) => s.toggleAutoBlock);
  const togglePowerSave = useGameStore((s) => s.togglePowerSave);
  const resetAll = useGameStore((s) => s.resetAll);

  return (
    <div className="drawer-panel">
      <div className="section-heading">放置與省電設定</div>
      <div className="camp-toggles">
        <button
          className={`toggle-row ${game.autoSkills ? 'on' : ''}`}
          onClick={toggleAutoSkills}
        >
          <Zap size={16} />
          <span>自動施放技能與喝血瓶</span>
          <b>{game.autoSkills ? '開' : '關'}</b>
        </button>
        <button
          className={`toggle-row ${game.autoBlock ? 'on' : ''}`}
          onClick={toggleAutoBlock}
        >
          <ShieldCheck size={16} />
          <span>自動普通格擋（耗架勢）</span>
          <b>{game.autoBlock ? '開' : '關'}</b>
        </button>
        <button
          className={`toggle-row ${game.powerSaveMode ? 'on' : ''}`}
          onClick={togglePowerSave}
        >
          <Moon size={16} />
          <span>省電黑屏掛機模式</span>
          <b>{game.powerSaveMode ? '開' : '關'}</b>
        </button>
      </div>

      <div className="section-heading">探險紀錄</div>
      <div className="camp-stats">
        <div>
          <span>當前環境</span>
          <b>{BIOMES[game.biome].name}</b>
        </div>
        <div>
          <span>最遠距離</span>
          <b>{Math.floor(game.bestDistanceM)} m</b>
        </div>
        <div>
          <span>累積擊殺</span>
          <b>{game.totalKills}</b>
        </div>
        <div>
          <span>輪迴次數</span>
          <b>#{game.cycle}</b>
        </div>
      </div>

      <div className="camp-note">
        進度會自動寫入瀏覽器本地 IndexedDB，關閉網頁後最多可累積 8 小時離線收益。
      </div>

      <button className="mini-btn full primary" onClick={onOpenAdmin}>
        <Settings size={14} /> 切換到後台管理（僅桌面瀏覽器）
      </button>

      <button
        className="mini-btn danger full"
        onClick={() => {
          if (window.confirm('確定要清除所有存檔並重頭開始嗎？')) {
            void resetAll();
          }
        }}
      >
        <Trash2 size={14} /> 重置所有進度
      </button>
    </div>
  );
};
