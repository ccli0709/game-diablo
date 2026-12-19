import React, { useEffect, useState } from 'react';
import {
  Flame,
  Shield,
  Sword,
  Backpack,
  Tent,
  Skull,
  Coins,
  FlaskConical,
  Sparkles,
  Moon,
  Gift,
  Compass,
  Settings,
} from 'lucide-react';
import {
  createDefaultAdminConfig,
  isMobileBrowser,
  loadAdminConfig,
  setRuntimeConfig,
  type AdminConfig,
} from './core/adminConfig.ts';
import { AdminConsole } from './ui/AdminConsole.tsx';
import { CodeTag } from './ui/CodeTag.tsx';
import { BIOMES } from './core/enemies.ts';
import { RARITY_COLOR } from './core/loot.ts';
import { computeDerivedStats } from './core/math.ts';
import { EnvironmentCanvas } from './renderer/EnvironmentCanvas.tsx';
import { EnemyRig } from './renderer/EnemyRig.tsx';
import { FirstPersonHands } from './renderer/FirstPersonHands.tsx';
import { GearDrawer } from './ui/GearDrawer.tsx';
import { TalentDrawer } from './ui/TalentDrawer.tsx';
import { CampDrawer } from './ui/CampDrawer.tsx';
import { useGameStore } from './store/useGameStore.ts';

export const App: React.FC = () => {
  const game = useGameStore((s) => s.game);
  const activeTab = useGameStore((s) => s.activeTab);
  const setActiveTab = useGameStore((s) => s.setActiveTab);
  const hydrate = useGameStore((s) => s.hydrate);
  const tick = useGameStore((s) => s.tick);
  const parryOrStrike = useGameStore((s) => s.parryOrStrike);
  const triggerSkill = useGameStore((s) => s.triggerSkill);
  const pickEvent = useGameStore((s) => s.pickEvent);
  const reincarnate = useGameStore((s) => s.reincarnate);
  const togglePowerSave = useGameStore((s) => s.togglePowerSave);
  const dismissOfflineBanner = useGameStore((s) => s.dismissOfflineBanner);

  const [timeSec, setTimeSec] = useState(0);
  const [adminConfig, setAdminConfig] = useState<AdminConfig>(() =>
    createDefaultAdminConfig()
  );
  const [viewMode, setViewMode] = useState<'game' | 'admin'>(() =>
    window.location.hash === '#/admin' ? 'admin' : 'game'
  );

  useEffect(() => {
    void hydrate();
    void loadAdminConfig().then((cfg) => {
      setRuntimeConfig(cfg);
      setAdminConfig(cfg);
    });
  }, [hydrate]);

  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === '#/admin') {
        if (isMobileBrowser()) {
          window.alert('手機瀏覽器無法開啟後台管理！請改用電腦版桌面瀏覽器（視窗寬度 ≥ 768px）。');
          window.location.hash = '';
          setViewMode('game');
        } else {
          setViewMode('admin');
        }
      } else {
        setViewMode('game');
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const openAdminConsole = () => {
    if (isMobileBrowser()) {
      window.alert('手機瀏覽器無法開啟後台管理！請改用電腦版桌面瀏覽器（視窗寬度 ≥ 768px）。');
      return;
    }
    window.location.hash = '#/admin';
    setViewMode('admin');
  };

  const closeAdminConsole = () => {
    window.location.hash = '';
    setViewMode('game');
  };

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      tick(dt);
      setTimeSec(now / 1000);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [tick]);

  const stats = computeDerivedStats(game);
  const biomeCfg = BIOMES[game.biome];
  const isWalking = game.phase === 'walking';
  const hasTorch = game.equipped.offHand?.visual?.skeleton === 'torch';
  const hpPct = Math.max(0, Math.min(100, (game.hp / Math.max(1, stats.maxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, game.stamina));

  const shakeStyle: React.CSSProperties =
    game.screenShakeTimer > 0
      ? {
          transform: `translate(${(Math.random() - 0.5) * 12}px, ${(Math.random() - 0.5) * 10}px)`,
        }
      : {};

  // 滿版後台管理畫面（脫離手機外殼）
  if (viewMode === 'admin') {
    return (
      <AdminConsole
        initialConfig={adminConfig}
        onConfigSaved={(cfg) => setAdminConfig(cfg)}
        onBackToGame={closeAdminConsole}
      />
    );
  }

  // 省電黑屏掛機模式
  if (game.powerSaveMode) {
    return (
      <div className="phone-shell power-save" onClick={togglePowerSave}>
        <Moon size={36} className="ps-icon" />
        <div className="ps-title">省電掛機中</div>
        <div className="ps-stat">
          {biomeCfg.name} · {Math.floor(game.distanceM)} m
        </div>
        <div className="ps-stat">
          金幣 {game.gold} · 待結靈魂 +{game.pendingSouls} · 擊殺 {game.kills}
        </div>
        <div className="ps-hp-track">
          <div className="ps-hp-fill" style={{ width: `${hpPct}%` }} />
        </div>
        <div className="ps-hint">點擊螢幕任意處喚醒畫面</div>
      </div>
    );
  }

  const showCode = Boolean(adminConfig.showCodeOverlay);

  return (
    <div
      className={`phone-shell ${game.impactFrameTimer > 0 ? 'impact-flash' : ''}`}
      style={shakeStyle}
    >
      {/* 暗黑漫畫紙張網點與墨水暗角層 */}
      <div className="comic-halftone-overlay" />
      <div className="comic-vignette" />
      {game.bloodOverlay > 0.02 && (
        <div
          className="blood-edge-overlay"
          style={{ opacity: Math.min(0.85, game.bloodOverlay) }}
        />
      )}

      {/* 頂欄 8% */}
      <header className="top-bar">
        <CodeTag enabled={showCode} label="頂欄" path="src/App.tsx#top-bar" position="bl" />
        <div className="top-left">
          <span className="biome-badge" style={{ borderColor: biomeCfg.accentColor }}>
            {biomeCfg.name}
          </span>
          <span className="dist-text">
            {Math.floor(game.distanceM)}m · 層{game.stage}
          </span>
        </div>
        <div className="top-right">
          <span className="res-chip gold">
            <Coins size={12} /> {game.gold}
          </span>
          <span className="res-chip soul">
            <Skull size={12} /> {game.souls}
            {game.pendingSouls > 0 ? `(+${game.pendingSouls})` : ''}
          </span>
          <button
            className="admin-entry-btn"
            title="切換至後台管理"
            onClick={openAdminConsole}
          >
            <Settings size={13} />
          </button>
        </div>
      </header>

      {/* 離線收益橫幅 */}
      {game.lastOfflineGain && (
        <div className="offline-banner" onClick={dismissOfflineBanner}>
          <Gift size={14} />
          <span>
            離線 {Math.round(game.lastOfflineGain.seconds / 60)} 分鐘：+{game.lastOfflineGain.distanceM}m / +{game.lastOfflineGain.gold}G / +{game.lastOfflineGain.souls}魂
          </span>
        </div>
      )}

      {/* 主戰場 52% */}
      <main className="battle-viewport">
        <CodeTag enabled={showCode} label="2.5D環境通道" path="src/renderer/EnvironmentCanvas.tsx" position="tl" />
        {game.enemy && (
          <CodeTag enabled={showCode} label="敵人層" path="src/renderer/EnemyRig.tsx" position="tr" />
        )}
        <EnvironmentCanvas
          biome={game.biome}
          walkScroll={game.walkScroll}
          isWalking={isWalking}
          landmark={game.landmark}
          torchActive={hasTorch}
          torchFuel={game.torchFuel}
          timeSec={timeSec}
        />

        {/* 地標出現橫幅 */}
        {game.landmark && (
          <div className="landmark-banner">
            <Compass size={13} /> {game.landmark.name} · {game.landmark.distanceM}m
          </div>
        )}

        {/* 可動敵人層（一般 2D 骨骼 / Boss 類 Live2D 微轉） */}
        <EnemyRig enemy={game.enemy} timeSec={timeSec} />

        {/* 掉落暗黑光柱 */}
        <div className="loot-beams-layer">
          {game.lootBeams.map((b) => (
            <div
              key={b.id}
              className="loot-beam"
              style={{
                '--beam-color': RARITY_COLOR[b.rarity],
                opacity: Math.min(1, b.life / 0.8),
              } as React.CSSProperties}
            >
              <div className="beam-pillar" />
              <div className="beam-label" style={{ color: RARITY_COLOR[b.rarity] }}>
                {b.itemName}
              </div>
            </div>
          ))}
        </div>

        {/* 漫畫飄字 / 擬聲詞 */}
        <div className="floating-layer">
          {game.floatingTexts.map((ft) => (
            <div
              key={ft.id}
              className={`float-text size-${ft.size}`}
              style={{
                left: `${ft.x}%`,
                top: `${ft.y}%`,
                color: ft.color,
                opacity: Math.min(1, (ft.life / ft.maxLife) * 1.4),
              }}
            >
              {ft.text}
            </div>
          ))}
        </div>

        {/* 路線抉擇節點事件（每 3~4 戰出現） */}
        {game.phase === 'event' && game.eventOptions && (
          <div className="event-overlay">
            <div className="event-heading">前方的分岔路</div>
            <div className="event-choices">
              {game.eventOptions.map((opt) => (
                <button
                  key={opt.id}
                  className="event-card"
                  onClick={() => pickEvent(opt.id)}
                >
                  <div className="event-title">{opt.title}</div>
                  <div className="event-sub">{opt.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 死後輪迴遮罩 */}
        {game.phase === 'dead' && (
          <div className="dead-overlay">
            <div className="dead-title">灰燼重燃</div>
            <div className="dead-sub">
              本輪前進 {Math.floor(game.distanceM)}m · 擊殺 {game.kills}
              <br />
              結算靈魂：+{game.pendingSouls}
              <br />
              <span style={{ color: '#ff9c70' }}>重生後未鎖定裝備將全部消失（僅保留鎖定裝與收藏簿）</span>
            </div>
            <div className="dead-actions">
              <button className="comic-btn" onClick={() => setActiveTab('talent')}>
                前往營火天賦
              </button>
              <button className="comic-btn warn" onClick={reincarnate}>
                展開輪迴 #{game.cycle + 1}
              </button>
            </div>
          </div>
        )}

        {/* 第一人稱雙手（疊在 2.5D 環境通道最下方） */}
        <div className="hands-region-wrap">
          <CodeTag enabled={showCode} label="第一人稱雙手" path="src/renderer/FirstPersonHands.tsx" position="tl" />
          <FirstPersonHands
            equipped={game.equipped}
            walkScroll={game.walkScroll}
            isWalking={isWalking}
            swingAnim={game.playerSwingAnim}
            blockAnim={game.playerBlockAnim}
            stamina={game.stamina}
            critReady={game.playerCritReady}
            parryWindow={game.parryWindowActive}
            timeSec={timeSec}
            onTap={parryOrStrike}
          />
        </div>

        {/* 玩家血條與架勢條 */}
        <div className="player-bars">
          <CodeTag enabled={showCode} label="玩家血條/架勢" path="src/App.tsx#player-bars" position="tr" />
          <div className="hp-bar-track">
            <div className="hp-bar-fill" style={{ width: `${hpPct}%` }} />
            <span className="bar-text">
              HP {Math.ceil(game.hp)} / {stats.maxHp}
            </span>
          </div>
          <div className="stam-bar-track">
            <div className="stam-bar-fill" style={{ width: `${stamPct}%` }} />
          </div>
        </div>

        {/* 抽屜覆蓋層（裝備/天賦/營地） */}
        {activeTab !== 'battle' && (
          <div className="drawer-overlay">
            <CodeTag
              enabled={showCode}
              label={activeTab === 'gear' ? '裝備抽屜' : activeTab === 'talent' ? '天賦抽屜' : '營地抽屜'}
              path={
                activeTab === 'gear'
                  ? 'src/ui/GearDrawer.tsx'
                  : activeTab === 'talent'
                    ? 'src/ui/TalentDrawer.tsx'
                    : 'src/ui/CampDrawer.tsx'
              }
              position="tr"
            />
            {activeTab === 'gear' && <GearDrawer />}
            {activeTab === 'talent' && <TalentDrawer />}
            {activeTab === 'camp' && <CampDrawer onOpenAdmin={openAdminConsole} />}
          </div>
        )}
      </main>

      {/* 技能快捷欄 12% */}
      <section className="skill-bar">
        <CodeTag enabled={showCode} label="技能欄" path="src/App.tsx#skill-bar" position="tl" />
        {(['ward', 'flask', 'cleave'] as const).map((id) => {
          const sk = game.skills.find((s) => s.id === id);
          if (!sk) return null;
          const onCd = sk.cooldown > 0;
          const emptyFlask = sk.id === 'flask' && (sk.charges ?? 0) <= 0;
          const disabled = onCd || emptyFlask || game.phase !== 'combat';
          return (
            <button
              key={sk.id}
              className={`skill-btn ${onCd ? 'cooling' : ''}`}
              disabled={disabled}
              onClick={() => triggerSkill(sk.id)}
            >
              {sk.id === 'cleave' && <Sword size={18} />}
              {sk.id === 'ward' && <Shield size={18} />}
              {sk.id === 'flask' && <FlaskConical size={18} />}
              <span className="skill-name">
                {sk.name}
                {sk.charges !== undefined ? ` (${sk.charges})` : ''}
              </span>
              {onCd && <span className="cd-mask">{sk.cooldown.toFixed(1)}s</span>}
            </button>
          );
        })}
      </section>

      {/* 底部頁籤 10% */}
      <nav className="bottom-nav">
        <CodeTag enabled={showCode} label="底部頁籤" path="src/App.tsx#bottom-nav" position="tr" />
        <button
          className={`nav-btn ${activeTab === 'battle' ? 'active' : ''}`}
          onClick={() => setActiveTab('battle')}
        >
          <Sparkles size={18} />
          <span>征途</span>
        </button>
        <button
          className={`nav-btn ${activeTab === 'gear' ? 'active' : ''}`}
          onClick={() => setActiveTab('gear')}
        >
          <Backpack size={18} />
          <span>裝備</span>
        </button>
        <button
          className={`nav-btn ${activeTab === 'talent' ? 'active' : ''}`}
          onClick={() => setActiveTab('talent')}
        >
          <Flame size={18} />
          <span>天賦</span>
        </button>
        <button
          className={`nav-btn ${activeTab === 'camp' ? 'active' : ''}`}
          onClick={() => setActiveTab('camp')}
        >
          <Tent size={18} />
          <span>營地</span>
        </button>
      </nav>
    </div>
  );
};

export default App;
