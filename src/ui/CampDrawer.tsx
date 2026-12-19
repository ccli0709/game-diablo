import React from 'react';
import { Moon, Zap, ShieldCheck, Trash2, Settings, Compass, FlaskConical } from 'lucide-react';
import { BIOMES } from '../core/enemies.ts';
import type { AutoEventChoice, AutoFlaskMode } from '../core/types.ts';
import { useGameStore } from '../store/useGameStore.ts';

interface Props {
  onOpenAdmin: () => void;
}

const EVENT_OPTIONS: { value: AutoEventChoice; label: string }[] = [
  { value: 'manual', label: '手動選擇' },
  { value: 'heal', label: '優先營火回血' },
  { value: 'loot', label: '優先染血寶箱' },
  { value: 'buff_atk', label: '優先血怒攻擊' },
  { value: 'souls', label: '優先靈魂石碑' },
  { value: 'gold', label: '優先金幣行囊' },
  { value: 'random', label: '隨機自動選' },
];

const FLASK_OPTIONS: { value: AutoFlaskMode; label: string }[] = [
  { value: 'off', label: '關閉自動' },
  { value: 'below_30', label: 'HP < 30%' },
  { value: 'below_50', label: 'HP < 50%' },
  { value: 'below_70', label: 'HP < 70%' },
];

export const CampDrawer: React.FC<Props> = ({ onOpenAdmin }) => {
  const game = useGameStore((s) => s.game);
  const toggleAutoSkills = useGameStore((s) => s.toggleAutoSkills);
  const toggleAutoBlock = useGameStore((s) => s.toggleAutoBlock);
  const togglePowerSave = useGameStore((s) => s.togglePowerSave);
  const setAutoEventChoice = useGameStore((s) => s.setAutoEventChoice);
  const setAutoFlaskMode = useGameStore((s) => s.setAutoFlaskMode);
  const resetAll = useGameStore((s) => s.resetAll);

  const curEventChoice = game.autoEventChoice ?? 'manual';
  const curFlaskMode = game.autoFlaskMode ?? 'below_50';

  return (
    <div className="drawer-panel">
      <div className="section-heading">放置與省電設定</div>
      <div className="camp-toggles">
        <button
          className={`toggle-row ${game.autoSkills ? 'on' : ''}`}
          onClick={toggleAutoSkills}
        >
          <Zap size={16} />
          <span>自動施放攻擊與格擋技能</span>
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

      {/* 前方分岔路自動選擇方案 */}
      <div className="section-heading">
        <Compass size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
        前方分岔路自動選擇方案
      </div>
      <div className="camp-choice-grid">
        {EVENT_OPTIONS.map((opt) => {
          const active = curEventChoice === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              className={`camp-chip-btn ${active ? 'active' : ''}`}
              onClick={() => setAutoEventChoice(opt.value)}
            >
              <span className="camp-radio">{active ? '☑' : '☐'}</span>
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {/* 血瓶自動使用方案 */}
      <div className="section-heading">
        <FlaskConical size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
        血瓶自動使用方案
      </div>
      <div className="camp-choice-grid">
        {FLASK_OPTIONS.map((opt) => {
          const active = curFlaskMode === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              className={`camp-chip-btn ${active ? 'active' : ''}`}
              onClick={() => setAutoFlaskMode(opt.value)}
            >
              <span className="camp-radio">{active ? '☑' : '☐'}</span>
              <span>{opt.label}</span>
            </button>
          );
        })}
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
