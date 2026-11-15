export const SINGLE_FILE_HTML = `<!DOCTYPE html>
<html lang="zh-TW">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>Grimoire 3D VFX — 暗黑 3D 魔法師八關魔物征討原型</title>
  <style>
    :root {
      --bg-dark: #06070b;
      --panel-bg: rgba(13, 15, 22, 0.92);
      --border-dim: rgba(168, 144, 108, 0.28);
      --gold: #e5b869;
      --fire: #ff6a1a;
      --lightning: #47d7ff;
      --meteor: #ff2e4c;
      --arcane: #b967ff;
      --spider: #42e88a;
      --text-main: #eae4d7;
      --text-muted: #928c80;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
      -webkit-user-select: none;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: var(--bg-dark);
      font-family: "Cinzel", "Noto Serif TC", "PingFang TC", "Microsoft JhengHei", Georgia, serif;
      color: var(--text-main);
    }

    #vfx-canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
      cursor: crosshair;
    }

    .vignette {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(circle at 50% 50%, transparent 52%, rgba(3, 4, 8, 0.74) 100%);
      z-index: 2;
    }

    #impact-flash {
      position: fixed;
      inset: 0;
      pointer-events: none;
      background: radial-gradient(circle at 50% 50%, rgba(255, 90, 40, 0.38), rgba(255, 30, 10, 0) 70%);
      opacity: 0;
      transition: opacity 0.08s ease-out;
      z-index: 3;
      mix-blend-mode: screen;
    }

    #hud {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 10;
      padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .hud-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      flex-wrap: wrap;
    }

    .top-left-stack {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .brand-panel, .stage-panel, .ward-panel, .charge-panel {
      background: var(--panel-bg);
      border: 1px solid var(--border-dim);
      padding: 10px 14px;
      border-radius: 6px;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.65);
    }

    .brand-title {
      font-size: 13px;
      letter-spacing: 0.14em;
      color: var(--gold);
      font-weight: 700;
      text-transform: uppercase;
    }

    .brand-sub {
      margin-top: 4px;
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-variant-numeric: tabular-nums;
      color: var(--text-muted);
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .stat-val {
      color: #dfd9cd;
      font-weight: 600;
    }

    .stage-panel {
      pointer-events: auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 12px;
    }

    .stage-panel.boss {
      border-color: rgba(255, 46, 76, 0.6);
    }

    .stage-badge-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .stage-badge {
      font-family: ui-monospace, monospace;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      background: #141722;
      border: 1px solid rgba(168, 144, 108, 0.35);
      color: var(--gold);
    }

    .stage-panel.boss .stage-badge {
      background: #2a0912;
      border-color: rgba(255, 46, 76, 0.6);
      color: #ff6f84;
    }

    .stage-title {
      font-size: 12px;
      font-weight: 700;
      color: var(--text-main);
    }

    .stage-subtitle {
      margin-top: 2px;
      font-size: 10px;
      color: var(--text-muted);
    }

    .stage-nav {
      display: flex;
      gap: 4px;
    }

    .stage-nav-btn {
      width: 26px;
      height: 26px;
      border-radius: 4px;
      background: #161924;
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: var(--text-main);
      cursor: pointer;
      display: grid;
      place-items: center;
      font-size: 12px;
    }

    .stage-nav-btn:hover {
      border-color: var(--gold);
    }

    .top-right-group {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      margin-left: auto;
      flex-wrap: wrap;
      justify-content: flex-end;
    }

    .ward-panel {
      min-width: 175px;
    }

    .charge-panel {
      min-width: 205px;
    }

    .charge-panel.overload {
      border-color: rgba(185, 103, 255, 0.85);
      box-shadow: 0 0 24px rgba(185, 103, 255, 0.45);
    }

    .charge-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      letter-spacing: 0.06em;
      margin-bottom: 6px;
      gap: 8px;
    }

    .charge-status {
      font-family: ui-monospace, monospace;
      font-variant-numeric: tabular-nums;
      color: var(--gold);
    }

    .ward-status {
      font-family: ui-monospace, monospace;
      font-variant-numeric: tabular-nums;
      color: var(--lightning);
      font-weight: 600;
    }

    .ward-status.low {
      color: #ff596e;
    }

    .charge-panel.overload .charge-status {
      color: #e3b8ff;
    }

    .charge-track {
      height: 8px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 4px;
      overflow: hidden;
    }

    .charge-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #6b35ff, #c958ff, #ffd584);
      transition: width 0.15s ease-out;
    }

    .ward-fill {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, #17689e, #34b3ff, #90ebff);
      transition: width 0.15s ease-out;
    }

    .ward-fill.low {
      background: linear-gradient(90deg, #8f1224, #ff425b);
    }

    .charge-sub {
      margin-top: 5px;
      font-size: 10px;
      color: var(--text-muted);
      display: flex;
      justify-content: space-between;
      gap: 8px;
    }

    .audio-btn, .pause-btn {
      pointer-events: auto;
      background: var(--panel-bg);
      border: 1px solid var(--border-dim);
      color: var(--gold);
      height: 40px;
      border-radius: 6px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .audio-btn {
      width: 40px;
    }

    .pause-btn {
      padding: 0 12px;
      gap: 6px;
      font-size: 12px;
      font-weight: 700;
      color: var(--text-main);
    }

    .pause-btn:hover, .audio-btn:hover {
      border-color: var(--gold);
    }

    .pause-btn.active {
      background: var(--gold);
      border-color: var(--gold);
      color: #090a0f;
    }

    .speed-panel {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 12px;
    }

    .speed-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-main);
      white-space: nowrap;
    }

    .speed-slider {
      width: 108px;
      accent-color: var(--gold);
      cursor: pointer;
    }

    .speed-val {
      font-family: ui-monospace, monospace;
      font-variant-numeric: tabular-nums;
      font-size: 11px;
      font-weight: 700;
      color: var(--gold);
      background: transparent;
      border: none;
      cursor: pointer;
      min-width: 34px;
      text-align: right;
    }

    #stage-banner {
      align-self: center;
      margin: auto 0;
      display: none;
      text-align: center;
      background: rgba(13, 15, 22, 0.94);
      border: 1px solid rgba(229, 184, 105, 0.6);
      border-radius: 8px;
      padding: 16px 26px;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.85);
      pointer-events: auto;
    }

    #stage-banner.defeat {
      border-color: rgba(255, 46, 76, 0.65);
    }

    .banner-title {
      font-size: 16px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: var(--gold);
    }

    #stage-banner.defeat .banner-title {
      color: #ff596e;
    }

    .banner-sub {
      margin-top: 6px;
      font-size: 12px;
      color: var(--text-muted);
    }

    .banner-actions {
      margin-top: 14px;
      display: none;
      justify-content: center;
      gap: 10px;
    }

    .banner-btn {
      padding: 8px 16px;
      border-radius: 6px;
      border: 1px solid rgba(168, 144, 108, 0.4);
      background: #181b26;
      color: var(--text-main);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }

    .banner-btn.primary {
      background: #e5b869;
      border-color: #e5b869;
      color: #090a0f;
    }

    .banner-btn.danger {
      background: #ff2e4c;
      border-color: #ff2e4c;
      color: #ffffff;
    }

    .purge-nav-btn {
      height: 26px;
      padding: 0 8px;
      border-radius: 4px;
      background: #23192d;
      border: 1px solid rgba(229, 184, 105, 0.45);
      color: var(--gold);
      cursor: pointer;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
    }

    .purge-nav-btn:hover {
      border-color: var(--gold);
      background: #312240;
    }

    .fusion-banner {
      display: none;
      background: rgba(13, 15, 22, 0.94);
      border: 1px solid var(--gold);
      border-radius: 6px;
      padding: 6px 14px;
      text-align: center;
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.75);
    }

    .fusion-title {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: var(--gold);
    }

    .fusion-sub {
      font-size: 10px;
      color: rgba(234, 228, 215, 0.85);
    }

    .combo-primer {
      display: none;
      min-width: 230px;
      background: var(--panel-bg);
      border: 1px solid rgba(168, 144, 108, 0.35);
      border-radius: 6px;
      padding: 6px 12px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.6);
    }

    .combo-primer-top {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      font-size: 10px;
    }

    .combo-primer-label {
      color: var(--gold);
      font-weight: 700;
    }

    .combo-primer-hint {
      color: var(--text-muted);
    }

    .combo-primer-track {
      margin-top: 4px;
      height: 4px;
      border-radius: 2px;
      background: rgba(255, 255, 255, 0.1);
      overflow: hidden;
    }

    .combo-primer-fill {
      height: 100%;
      width: 100%;
      background: linear-gradient(90deg, #ff6a1a, #47d7ff, #ff2e4c);
    }

    .hud-bottom {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    .controls-hint {
      font-size: 11px;
      letter-spacing: 0.05em;
      color: rgba(234, 228, 215, 0.72);
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.9);
      text-align: center;
    }

    .spell-bar {
      pointer-events: auto;
      display: flex;
      gap: 8px;
      padding: 8px;
      background: var(--panel-bg);
      border: 1px solid var(--border-dim);
      border-radius: 10px;
      box-shadow: 0 12px 38px rgba(0, 0, 0, 0.8);
      flex-wrap: wrap;
      justify-content: center;
    }

    .spell-slot {
      position: relative;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 14px;
      min-width: 132px;
      border-radius: 6px;
      background: rgba(24, 26, 36, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.08);
      cursor: pointer;
      color: var(--text-main);
    }

    .spell-key {
      position: absolute;
      top: -7px;
      left: 8px;
      font-family: ui-monospace, monospace;
      font-size: 10px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 3px;
      background: #14151e;
      border: 1px solid var(--border-dim);
      color: var(--gold);
    }

    .spell-icon {
      width: 28px;
      height: 28px;
      border-radius: 5px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .spell-info {
      display: flex;
      flex-direction: column;
      text-align: left;
    }

    .spell-name {
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
    }

    .spell-tag {
      font-size: 10px;
      color: var(--text-muted);
      white-space: nowrap;
    }

    .spell-slot[data-spell="1"].active {
      border-color: var(--fire);
      background: rgba(255, 106, 26, 0.18);
    }
    .spell-slot[data-spell="1"].active .spell-icon { color: var(--fire); border-color: rgba(255, 106, 26, 0.5); }

    .spell-slot[data-spell="2"].active {
      border-color: var(--lightning);
      background: rgba(71, 215, 255, 0.18);
    }
    .spell-slot[data-spell="2"].active .spell-icon { color: var(--lightning); border-color: rgba(71, 215, 255, 0.5); }

    .spell-slot[data-spell="3"].active {
      border-color: var(--meteor);
      background: rgba(255, 46, 76, 0.18);
    }
    .spell-slot[data-spell="3"].active .spell-icon { color: var(--meteor); border-color: rgba(255, 46, 76, 0.5); }

    .spell-slot.spawn-btn.active {
      border-color: var(--spider);
      background: rgba(66, 232, 138, 0.18);
    }
    .spell-slot.spawn-btn .spell-icon { color: var(--spider); border-color: rgba(66, 232, 138, 0.35); }

    @media (max-width: 720px) {
      .brand-panel { padding: 8px 11px; }
      .brand-title { font-size: 11px; }
      .brand-sub { font-size: 10px; gap: 6px; }
      .ward-panel, .charge-panel { min-width: 150px; padding: 8px 10px; }
      .spell-bar { gap: 6px; padding: 6px; width: 100%; }
      .spell-slot { min-width: 0; flex: 1 1 22%; padding: 8px 6px; gap: 5px; justify-content: center; }
      .spell-icon { width: 22px; height: 22px; }
      .spell-name { font-size: 11px; }
      .spell-tag { display: none; }
      .controls-hint { font-size: 10px; }
    }
  </style>
</head>
<body>
  <canvas id="vfx-canvas"></canvas>
  <div class="vignette"></div>
  <div id="impact-flash"></div>

  <div id="hud">
    <div class="hud-top">
      <div class="top-left-stack">
        <div class="brand-panel">
          <div class="brand-title">Grimoire Voxel VFX</div>
          <div class="brand-sub">
            <span>FPS <strong id="stat-fps" class="stat-val">60</strong></span>
            <span>·</span>
            <span>Particles <strong id="stat-particles" class="stat-val">0</strong></span>
            <span>·</span>
            <span>Monsters <strong id="stat-spiders" class="stat-val">0</strong></span>
            <span>·</span>
            <span>Loot <strong id="stat-loot" class="stat-val">0</strong></span>
          </div>
        </div>

        <div class="stage-panel" id="stage-panel">
          <div>
            <div class="stage-badge-row">
              <span class="stage-badge" id="stage-badge">STAGE 1 / 8</span>
              <span class="stage-title" id="stage-title">第 1 關 · 墓園初醒</span>
            </div>
            <div class="stage-subtitle" id="stage-subtitle">鐵甲魔像試煉</div>
          </div>
          <div class="stage-nav">
            <button class="stage-nav-btn" id="stage-prev" title="上一關">&lsaquo;</button>
            <button class="stage-nav-btn" id="stage-next" title="下一關">&rsaquo;</button>
            <button class="purge-nav-btn" id="purge-next-btn" title="清空所有魔物並開始下一關攻擊">清場下一關</button>
          </div>
        </div>

        <div class="stage-panel speed-panel">
          <span class="speed-label">魔物移速</span>
          <input class="speed-slider" id="monster-speed-slider" type="range" min="0.3" max="2.5" step="0.1" value="1.0" />
          <button class="speed-val" id="monster-speed-val" title="點擊重設為 1.0×">1.0×</button>
        </div>
      </div>

      <div class="top-right-group">
        <div class="ward-panel">
          <div class="charge-header">
            <span>Arcane Ward</span>
            <span class="ward-status" id="ward-hp-text">100 / 100</span>
          </div>
          <div class="charge-track">
            <div class="ward-fill" id="ward-hp-fill"></div>
          </div>
          <div class="charge-sub">
            <span id="ward-hint">法師秘法護盾（脫戰緩慢回充）</span>
          </div>
        </div>

        <div class="charge-panel" id="charge-panel">
          <div class="charge-header">
            <span>Arcane Charge</span>
            <span class="charge-status" id="charge-pct">0%</span>
          </div>
          <div class="charge-track">
            <div class="charge-fill" id="charge-fill"></div>
          </div>
          <div class="charge-sub">
            <span id="charge-hint">擊殺魔物掉落 3D 像素裝備</span>
            <span id="hit-count">Kills: 0</span>
          </div>
        </div>

        <button class="pause-btn" id="pause-toggle" title="暫停 / 繼續 [Space / P]">
          <svg id="icon-pause" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <rect x="6" y="4" width="4" height="16"></rect>
            <rect x="14" y="4" width="4" height="16"></rect>
          </svg>
          <svg id="icon-play" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" style="display:none;">
            <polygon points="6 4 20 12 6 20 6 4"></polygon>
          </svg>
          <span id="pause-label">暫停</span>
        </button>

        <button class="audio-btn" id="audio-toggle" title="Toggle Audio">
          <svg id="icon-sound-on" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
          </svg>
          <svg id="icon-sound-off" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="display:none;">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <line x1="23" y1="9" x2="17" y2="15"></line>
            <line x1="17" y1="9" x2="23" y2="15"></line>
          </svg>
        </button>
      </div>
    </div>

    <div id="stage-banner">
      <div class="banner-title" id="banner-title">關卡突破</div>
      <div class="banner-sub" id="banner-sub">已自動停止下一關攻擊</div>
      <div class="banner-actions" id="banner-actions">
        <button class="banner-btn primary" id="btn-next-stage-attack" style="display:none;">清空光錐與場地 · 開始下一關攻擊</button>
        <button class="banner-btn primary" id="btn-resume-pause" style="display:none;">繼續戰鬥</button>
        <button class="banner-btn danger" id="btn-retry-stage">重試本關</button>
        <button class="banner-btn primary" id="btn-restart-all">從第 1 關重來</button>
      </div>
    </div>

    <div class="hud-bottom">
      <div class="fusion-banner" id="fusion-banner">
        <div class="fusion-title" id="fusion-title"></div>
        <div class="fusion-sub" id="fusion-sub"></div>
      </div>

      <div class="combo-primer" id="combo-primer">
        <div class="combo-primer-top">
          <span class="combo-primer-label" id="combo-primer-label">連招融合蓄勢</span>
          <span class="combo-primer-hint">切換不同法術施放觸發融合</span>
        </div>
        <div class="combo-primer-track">
          <div class="combo-primer-fill" id="combo-primer-fill"></div>
        </div>
      </div>

      <div class="controls-hint">左鍵施放法術 · 右鍵拖曳 / Shift+左鍵 360° 旋轉鏡頭 · 滾輪縮放視野 · [E] 召怪 · [1][2][3] 切換法術 · [Space/P] 暫停</div>
      <div class="spell-bar">
        <button class="spell-slot active" data-spell="1">
          <span class="spell-key">1</span>
          <div class="spell-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 2c.5 3.5-2 5.5-2 8.5a4 4 0 0 0 8 0c0-3.5-3-6.5-6-8.5z"></path>
              <path d="M8.5 14.5A5.5 5.5 0 0 0 14 21a5.5 5.5 0 0 0 5.5-5.5c0-3-2-5-3.5-6.5"></path>
            </svg>
          </div>
          <div class="spell-info">
            <span class="spell-name">火球術</span>
            <span class="spell-tag">Fireball · 冰藍緩速結界</span>
          </div>
        </button>

        <button class="spell-slot" data-spell="2">
          <span class="spell-key">2</span>
          <div class="spell-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
            </svg>
          </div>
          <div class="spell-info">
            <span class="spell-name">連鎖閃電</span>
            <span class="spell-tag">Lightning · 折線電弧</span>
          </div>
        </button>

        <button class="spell-slot" data-spell="3">
          <span class="spell-key">3</span>
          <div class="spell-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 3l-6 6"></path>
              <path d="M21 7l-5 5"></path>
              <circle cx="9" cy="15" r="5"></circle>
            </svg>
          </div>
          <div class="spell-info">
            <span class="spell-name">隕石雨</span>
            <span class="spell-tag">Meteor · 震動灼燒</span>
          </div>
        </button>

        <button class="spell-slot spawn-btn" id="spawn-mode-btn">
          <span class="spell-key">E / M</span>
          <div class="spell-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="4"></circle>
              <path d="M8 10L3 7M8 12H2M8 14l-5 3M16 10l5-3M16 12h6M16 14l5 3"></path>
            </svg>
          </div>
          <div class="spell-info">
            <span class="spell-name">召喚魔物 ×5</span>
            <span class="spell-tag" id="spawn-mode-tag">按 E 或點此切換</span>
          </div>
        </button>

        <button class="spell-slot" id="dock-purge-next-btn" style="border-color: rgba(229,184,105,0.45); background: rgba(229,184,105,0.14);">
          <span class="spell-key">清場</span>
          <div class="spell-info">
            <span class="spell-name" style="color: var(--gold);">清空並開下一關</span>
            <span class="spell-tag">清除光錐與殘敵開下關</span>
          </div>
        </button>
      </div>
    </div>
  </div>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js"></script>
  <script>
  (() => {
    "use strict";

    class SoundFX {
      constructor() {
        this.ctx = null;
        this.muted = false;
      }
      ensureContext() {
        if (this.muted) return null;
        try {
          if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
          }
          if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
          return this.ctx;
        } catch (e) {
          return null;
        }
      }
      playFireCast() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(280, t);
        osc.frequency.exponentialRampToValueAtTime(75, t + 0.18);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      }
      playExplosion(heavy = false) {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const dur = heavy ? 0.55 : 0.3;
        const bufferSize = Math.floor(ctx.sampleRate * dur);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, heavy ? 1.4 : 2.1);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(heavy ? 520 : 900, t);
        filter.frequency.exponentialRampToValueAtTime(90, t + dur);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(heavy ? 0.24 : 0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(t);
      }
      playLightning() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(1400, t);
        osc.frequency.exponentialRampToValueAtTime(180, t + 0.16);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      }
      playSpiderHit() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, t);
        osc.frequency.exponentialRampToValueAtTime(140, t + 0.09);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
      }
      playLootDrop() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        [587.33, 880, 1174.66].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, t + idx * 0.045);
          gain.gain.setValueAtTime(0.07, t + idx * 0.045);
          gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.045 + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t + idx * 0.045);
          osc.stop(t + idx * 0.045 + 0.24);
        });
      }
      playSpawn() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(110, t);
        osc.frequency.exponentialRampToValueAtTime(240, t + 0.2);
        gain.gain.setValueAtTime(0.07, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.22);
      }
      playOverload() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        [330, 440, 660].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t + idx * 0.05);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.45);
          gain.gain.setValueAtTime(0.07, t + idx * 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t + idx * 0.05);
          osc.stop(t + 0.5);
        });
      }
      playKillReward() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        subOsc.type = "sine";
        subOsc.frequency.setValueAtTime(145, t);
        subOsc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
        subGain.gain.setValueAtTime(0.18, t);
        subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        subOsc.connect(subGain);
        subGain.connect(ctx.destination);
        subOsc.start(t);
        subOsc.stop(t + 0.25);

        [440, 659.25, 880, 1318.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx % 2 === 0 ? "triangle" : "sine";
          const start = t + idx * 0.038;
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.085, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.3);
        });
      }
      playWizardHurt() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(190, t);
        osc.frequency.exponentialRampToValueAtTime(62, t + 0.16);
        gain.gain.setValueAtTime(0.13, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.19);
      }
      playEnemyCast() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(360, t);
        osc.frequency.exponentialRampToValueAtTime(680, t + 0.11);
        gain.gain.setValueAtTime(0.055, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      }
      playStageClear() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          const start = t + idx * 0.08;
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.095, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.45);
        });
      }
      playFusion(variant) {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const t = ctx.currentTime;
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        subOsc.type = "sine";
        subOsc.frequency.setValueAtTime(160, t);
        subOsc.frequency.exponentialRampToValueAtTime(42, t + 0.38);
        subGain.gain.setValueAtTime(0.22, t);
        subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        subOsc.connect(subGain);
        subGain.connect(ctx.destination);
        subOsc.start(t);
        subOsc.stop(t + 0.44);

        const chord = variant === "1+2" ? [523.25, 659.25, 987.77, 1318.5] : variant === "2+3" ? [392.0, 587.33, 880.0, 1174.66] : [329.63, 493.88, 783.99, 1046.5];
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = idx % 2 === 0 ? "sawtooth" : "triangle";
          const start = t + idx * 0.025;
          osc.frequency.setValueAtTime(freq * 0.85, start);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.15, start + 0.32);
          gain.gain.setValueAtTime(0.065, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.4);
        });
      }
    }

    const sfx = new SoundFX();

    const canvas = document.getElementById("vfx-canvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x06070b);
    scene.fog = new THREE.FogExp2(0x07080e, 0.022);

    const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 140);
    const CAM_LOOK_HEIGHT = 0.9;
    const camTarget = new THREE.Vector3(0, CAM_LOOK_HEIGHT, 0);
    let camAzimuth = 0;
    let targetAzimuth = 0;
    let camPolar = Math.atan2(16.5, 19.5 - CAM_LOOK_HEIGHT);
    let targetPolar = camPolar;
    let camDistance = Math.hypot(16.5, 19.5 - CAM_LOOK_HEIGHT);
    let targetDistance = camDistance;

    function updateCameraPosition(rawDt, shakeX = 0, shakeY = 0, shakeZ = 0) {
      const k = 1 - Math.exp(-16 * rawDt);
      camAzimuth += (targetAzimuth - camAzimuth) * k;
      camPolar += (targetPolar - camPolar) * k;
      camDistance += (targetDistance - camDistance) * k;

      camTarget.set(wizardGroup.position.x, CAM_LOOK_HEIGHT, wizardGroup.position.z);

      const sinPhi = Math.sin(camPolar);
      const ox = camDistance * sinPhi * Math.sin(camAzimuth);
      const oy = camDistance * Math.cos(camPolar);
      const oz = camDistance * sinPhi * Math.cos(camAzimuth);

      camera.position.set(camTarget.x + ox + shakeX, camTarget.y + oy + shakeY, camTarget.z + oz + shakeZ);
      camera.lookAt(camTarget);
    }
    camera.position.set(0, 19.5, 16.5);
    camera.lookAt(camTarget);

    const hemiLight = new THREE.HemisphereLight(0x313b66, 0x0c0b10, 0.95);
    scene.add(hemiLight);

    const moonDirLight = new THREE.DirectionalLight(0x96b0ff, 1.5);
    moonDirLight.position.set(-14, 24, 12);
    moonDirLight.castShadow = true;
    moonDirLight.shadow.mapSize.width = 2048;
    moonDirLight.shadow.mapSize.height = 2048;
    moonDirLight.shadow.camera.near = 2;
    moonDirLight.shadow.camera.far = 65;
    const dShadow = 22;
    moonDirLight.shadow.camera.left = -dShadow;
    moonDirLight.shadow.camera.right = dShadow;
    moonDirLight.shadow.camera.top = dShadow;
    moonDirLight.shadow.camera.bottom = -dShadow;
    moonDirLight.shadow.bias = -0.0005;
    scene.add(moonDirLight);

    class DynamicLightPool {
      constructor(count) {
        this.lights = [];
        for (let i = 0; i < count; i++) {
          const light = new THREE.PointLight(0xffffff, 0, 15, 1.7);
          light.position.set(0, -50, 0);
          scene.add(light);
          this.lights.push({ light, active: false, life: 0, maxLife: 0, baseIntensity: 0 });
        }
      }
      resetFrame() {
        for (const item of this.lights) {
          if (!item.active && item.life <= 0) item.light.intensity = 0;
        }
      }
      acquirePersistent() {
        for (const item of this.lights) {
          if (!item.active && item.life <= 0) {
            item.active = true;
            return item;
          }
        }
        const fallback = this.lights[0];
        fallback.active = true;
        fallback.life = 0;
        return fallback;
      }
      releasePersistent(item) {
        if (!item) return;
        item.active = false;
        item.light.intensity = 0;
      }
      spawnFlash(pos, colorHex, intensity, distance, duration) {
        let slot = this.lights.find(l => !l.active && l.life <= 0);
        if (!slot) slot = this.lights.find(l => !l.active) || this.lights[this.lights.length - 1];
        slot.light.color.setHex(colorHex);
        slot.light.position.copy(pos);
        slot.light.distance = distance;
        slot.light.intensity = intensity;
        slot.baseIntensity = intensity;
        slot.life = duration;
        slot.maxLife = duration;
      }
      update(dt) {
        for (const item of this.lights) {
          if (!item.active && item.life > 0) {
            item.life -= dt;
            if (item.life <= 0) {
              item.life = 0;
              item.light.intensity = 0;
            } else {
              const t = item.life / item.maxLife;
              item.light.intensity = item.baseIntensity * t * t;
            }
          }
        }
      }
    }

    const lightPool = new DynamicLightPool(8);

    function createProceduralStoneTexture() {
      const size = 512;
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const g = c.getContext("2d");

      g.fillStyle = "#1c1e26";
      g.fillRect(0, 0, size, size);

      const tileCount = 8;
      const tileSize = size / tileCount;
      for (let y = 0; y < tileCount; y++) {
        for (let x = 0; x < tileCount; x++) {
          const offset = (y % 2) * (tileSize * 0.5);
          const tx = (x * tileSize + offset) % size;
          const ty = y * tileSize;
          const shade = 26 + ((x * 37 + y * 53) % 16);
          g.fillStyle = "rgb(" + shade + ", " + (shade + 2) + ", " + (shade + 7) + ")";
          g.fillRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);
          if (tx + tileSize > size) g.fillRect(tx - size + 2, ty + 2, tileSize - 4, tileSize - 4);

          g.strokeStyle = "rgba(8, 9, 13, 0.55)";
          g.lineWidth = 1.5;
          g.beginPath();
          const cx = tx + tileSize * 0.3;
          const cy = ty + tileSize * 0.3;
          g.moveTo(cx, cy);
          g.lineTo(cx + ((x * 13) % 18) - 6, cy + ((y * 19) % 20) + 4);
          g.stroke();
        }
      }

      const imgData = g.getImageData(0, 0, size, size);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 14 - 7;
        d[i] = Math.max(0, Math.min(255, d[i] + n));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
      }
      g.putImageData(imgData, 0, 0);

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(14, 14);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(96, 96),
      new THREE.MeshStandardMaterial({
        map: createProceduralStoneTexture(),
        roughness: 0.84,
        metalness: 0.14,
        color: 0x9aa0b0
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const daisBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.7, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0x222531, roughness: 0.75, metalness: 0.25 })
    );
    daisBase.position.y = 0.12;
    daisBase.receiveShadow = true;
    daisBase.castShadow = true;
    scene.add(daisBase);

    const daisRuneRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 1.9, 32),
      new THREE.MeshBasicMaterial({ color: 0x6b58a3, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    daisRuneRing.rotation.x = -Math.PI / 2;
    daisRuneRing.position.y = 0.26;
    scene.add(daisRuneRing);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x262936, roughness: 0.88, metalness: 0.1 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x454a5c, roughness: 0.5, metalness: 0.45 });
    const propPositions = [
      { x: -13, z: -10, h: 4.6, type: "pillar" },
      { x: 13, z: -10, h: 5.2, type: "pillar" },
      { x: -14, z: 7, h: 3.4, type: "pillar" },
      { x: 14, z: 7, h: 4.1, type: "pillar" },
      { x: -6, z: -14, h: 2.2, type: "tomb" },
      { x: 6, z: -14, h: 2.4, type: "tomb" },
      { x: -10, z: 11, h: 2.0, type: "tomb" },
      { x: 10, z: 11, h: 2.1, type: "tomb" }
    ];

    propPositions.forEach((p, idx) => {
      if (p.type === "pillar") {
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.55, 1.8), stoneMat);
        base.position.y = 0.275;
        base.castShadow = true;
        base.receiveShadow = true;
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.15, p.h, 1.15), stoneMat);
        shaft.position.y = 0.55 + p.h * 0.5;
        shaft.rotation.y = idx * 0.35;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.35, 1.45), trimMat);
        cap.position.y = 0.55 + p.h + 0.15;
        cap.castShadow = true;
        g.add(base, shaft, cap);
        g.position.set(p.x, 0, p.z);
        scene.add(g);
      } else {
        const g = new THREE.Group();
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.9), trimMat);
        plinth.position.y = 0.125;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        const tomb = new THREE.Mesh(new THREE.BoxGeometry(1.35, p.h, 0.52), stoneMat);
        tomb.position.y = 0.25 + p.h * 0.5;
        tomb.rotation.z = ((idx % 3) - 1) * 0.06;
        tomb.castShadow = true;
        tomb.receiveShadow = true;
        g.add(plinth, tomb);
        g.position.set(p.x, 0, p.z);
        g.rotation.y = (idx % 2 === 0 ? 1 : -1) * 0.3;
        scene.add(g);
      }
    });

    const monolithTargets = [];
    [
      { x: -10.5, z: -8.5 },
      { x: 10.5, z: -8.5 },
      { x: -11.5, z: 4.5 },
      { x: 11.5, z: 4.5 }
    ].forEach((tc, i) => {
      const group = new THREE.Group();
      group.position.set(tc.x, 0, tc.z);
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.35, 6), stoneMat);
      pedestal.position.y = 0.175;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.08, 6), trimMat);
      ring.position.y = 0.36;
      group.add(pedestal, ring);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x3b2266, emissive: 0x5c24b8, emissiveIntensity: 0.9,
        roughness: 0.2, metalness: 0.65, flatShading: true
      });
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), crystalMat);
      crystal.scale.set(0.85, 1.85, 0.85);
      crystal.position.y = 1.9;
      crystal.castShadow = true;
      group.add(crystal);
      scene.add(group);
      monolithTargets.push({
        group, crystal, crystalMat,
        pos: new THREE.Vector3(tc.x, 1.8, tc.z),
        baseY: 1.9, phase: i * 1.3, hitFlash: 0, shake: 0
      });
    });

    const PARTICLE_VERT = \`
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aAlpha;
      attribute float aShape;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vShape;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vShape = aShape;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.0, -mvPosition.z);
        gl_PointSize = clamp(aSize * (340.0 / dist) * uPixelRatio, 1.0, 220.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    \`;

    const ADDITIVE_PARTICLE_FRAG = \`
      varying vec3 vColor;
      varying float vAlpha;
      varying float vShape;
      void main() {
        if (vAlpha <= 0.004) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;
        float strength = 0.0;
        if (vShape < 0.5) {
          strength = smoothstep(0.5, 0.0, d);
          strength = pow(strength, 1.85);
        } else {
          float core = smoothstep(0.32, 0.0, d);
          float crossX = exp(-abs(uv.y) * 18.0) * smoothstep(0.5, 0.0, abs(uv.x));
          float crossY = exp(-abs(uv.x) * 18.0) * smoothstep(0.5, 0.0, abs(uv.y));
          strength = clamp(core + (crossX + crossY) * 0.75, 0.0, 1.0);
        }
        vec3 finalCol = mix(vColor, vec3(1.0, 0.96, 0.88), strength * 0.35);
        gl_FragColor = vec4(finalCol, vAlpha * strength);
      }
    \`;

    const SMOKE_PARTICLE_FRAG = \`
      varying vec3 vColor;
      varying float vAlpha;
      varying float vShape;
      void main() {
        if (vAlpha <= 0.004) discard;
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        float angle = atan(uv.y, uv.x);
        float wobble = 0.06 * sin(angle * 5.0 + vShape * 6.28) + 0.04 * cos(angle * 3.0 - vShape * 10.0);
        float alphaEdge = smoothstep(0.48 + wobble, 0.08, d);
        alphaEdge = pow(alphaEdge, 1.4);
        gl_FragColor = vec4(vColor, vAlpha * alphaEdge);
      }
    \`;

    class ShaderParticlePool {
      constructor(maxCount, isSmoke = false) {
        this.maxCount = maxCount;
        this.activeCount = 0;
        this.positions = new Float32Array(maxCount * 3);
        this.colors = new Float32Array(maxCount * 3);
        this.sizes = new Float32Array(maxCount);
        this.alphas = new Float32Array(maxCount);
        this.shapes = new Float32Array(maxCount);
        this.vx = new Float32Array(maxCount);
        this.vy = new Float32Array(maxCount);
        this.vz = new Float32Array(maxCount);
        this.gravity = new Float32Array(maxCount);
        this.drag = new Float32Array(maxCount);
        this.life = new Float32Array(maxCount);
        this.maxLife = new Float32Array(maxCount);
        this.startSize = new Float32Array(maxCount);
        this.endSize = new Float32Array(maxCount);
        this.startAlpha = new Float32Array(maxCount);
        this.r1 = new Float32Array(maxCount);
        this.g1 = new Float32Array(maxCount);
        this.b1 = new Float32Array(maxCount);
        this.r2 = new Float32Array(maxCount);
        this.g2 = new Float32Array(maxCount);
        this.b2 = new Float32Array(maxCount);
        this.cursor = 0;

        this.geometry = new THREE.BufferGeometry();
        this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3));
        this.geometry.setAttribute("aColor", new THREE.BufferAttribute(this.colors, 3));
        this.geometry.setAttribute("aSize", new THREE.BufferAttribute(this.sizes, 1));
        this.geometry.setAttribute("aAlpha", new THREE.BufferAttribute(this.alphas, 1));
        this.geometry.setAttribute("aShape", new THREE.BufferAttribute(this.shapes, 1));

        this.material = new THREE.ShaderMaterial({
          uniforms: { uPixelRatio: { value: renderer.getPixelRatio() } },
          vertexShader: PARTICLE_VERT,
          fragmentShader: isSmoke ? SMOKE_PARTICLE_FRAG : ADDITIVE_PARTICLE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending
        });

        this.points = new THREE.Points(this.geometry, this.material);
        this.points.frustumCulled = false;
        this.points.renderOrder = isSmoke ? 4 : 5;
        scene.add(this.points);
      }

      emit(opts) {
        const i = this.cursor;
        this.cursor = (this.cursor + 1) % this.maxCount;
        const i3 = i * 3;
        this.positions[i3] = opts.x;
        this.positions[i3 + 1] = opts.y;
        this.positions[i3 + 2] = opts.z;
        this.vx[i] = opts.vx || 0;
        this.vy[i] = opts.vy || 0;
        this.vz[i] = opts.vz || 0;
        this.gravity[i] = opts.gravity || 0;
        this.drag[i] = opts.drag !== undefined ? opts.drag : 0.98;
        this.life[i] = opts.life;
        this.maxLife[i] = opts.life;
        this.startSize[i] = opts.startSize;
        this.endSize[i] = opts.endSize !== undefined ? opts.endSize : 0.05;
        this.startAlpha[i] = opts.alpha !== undefined ? opts.alpha : 1.0;
        this.r1[i] = opts.c1[0]; this.g1[i] = opts.c1[1]; this.b1[i] = opts.c1[2];
        const c2 = opts.c2 || opts.c1;
        this.r2[i] = c2[0]; this.g2[i] = c2[1]; this.b2[i] = c2[2];
        this.sizes[i] = opts.startSize;
        this.alphas[i] = this.startAlpha[i];
        this.shapes[i] = opts.shape || 0;
        this.colors[i3] = this.r1[i];
        this.colors[i3 + 1] = this.g1[i];
        this.colors[i3 + 2] = this.b1[i];
      }

      update(dt) {
        let alive = 0;
        const pos = this.positions;
        const col = this.colors;
        for (let i = 0; i < this.maxCount; i++) {
          if (this.life[i] <= 0) { this.alphas[i] = 0; continue; }
          this.life[i] -= dt;
          if (this.life[i] <= 0) { this.life[i] = 0; this.alphas[i] = 0; continue; }
          alive++;
          const t = 1.0 - (this.life[i] / this.maxLife[i]);
          this.vy[i] += this.gravity[i] * dt;
          const damp = Math.pow(this.drag[i], dt * 60);
          this.vx[i] *= damp; this.vy[i] *= damp; this.vz[i] *= damp;
          const i3 = i * 3;
          pos[i3] += this.vx[i] * dt;
          pos[i3 + 1] += this.vy[i] * dt;
          pos[i3 + 2] += this.vz[i] * dt;
          if (pos[i3 + 1] < 0.04) {
            pos[i3 + 1] = 0.04;
            this.vy[i] = Math.abs(this.vy[i]) * 0.35;
          }
          this.sizes[i] = this.startSize[i] + (this.endSize[i] - this.startSize[i]) * t;
          this.alphas[i] = this.startAlpha[i] * (1.0 - t * t);
          col[i3] = this.r1[i] + (this.r2[i] - this.r1[i]) * t;
          col[i3 + 1] = this.g1[i] + (this.g2[i] - this.g1[i]) * t;
          col[i3 + 2] = this.b1[i] + (this.b2[i] - this.b1[i]) * t;
        }
        this.activeCount = alive;
        this.geometry.attributes.position.needsUpdate = true;
        this.geometry.attributes.aColor.needsUpdate = true;
        this.geometry.attributes.aSize.needsUpdate = true;
        this.geometry.attributes.aAlpha.needsUpdate = true;
        this.geometry.attributes.aShape.needsUpdate = true;
      }
    }

    const glowParticles = new ShaderParticlePool(3500, false);
    const smokeParticles = new ShaderParticlePool(1200, true);

    class Physical3DSparkPool {
      constructor(maxCount) {
        this.maxCount = maxCount;
        this.activeCount = 0;
        this.cursor = 0;
        const geo = new THREE.BoxGeometry(0.15, 0.15, 0.15);
        const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        this.mesh = new THREE.InstancedMesh(geo, mat, maxCount);
        this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.mesh.frustumCulled = false;
        this.dummy = new THREE.Object3D();
        this.px = new Float32Array(maxCount);
        this.py = new Float32Array(maxCount);
        this.pz = new Float32Array(maxCount);
        this.vx = new Float32Array(maxCount);
        this.vy = new Float32Array(maxCount);
        this.vz = new Float32Array(maxCount);
        this.rx = new Float32Array(maxCount);
        this.ry = new Float32Array(maxCount);
        this.life = new Float32Array(maxCount);
        this.maxLife = new Float32Array(maxCount);
        this.baseScale = new Float32Array(maxCount);

        const initColor = new THREE.Color(0xff8822);
        this.dummy.scale.set(0, 0, 0);
        this.dummy.updateMatrix();
        for (let i = 0; i < maxCount; i++) {
          this.mesh.setMatrixAt(i, this.dummy.matrix);
          this.mesh.setColorAt(i, initColor);
        }
        this.mesh.instanceMatrix.needsUpdate = true;
        if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
        scene.add(this.mesh);
      }

      spawn(x, y, z, vx, vy, vz, life, scale, colorHex) {
        const i = this.cursor;
        this.cursor = (this.cursor + 1) % this.maxCount;
        this.px[i] = x; this.py[i] = y; this.pz[i] = z;
        this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
        this.rx[i] = Math.random() * Math.PI;
        this.ry[i] = Math.random() * Math.PI;
        this.life[i] = life;
        this.maxLife[i] = life;
        this.baseScale[i] = scale;
        this.mesh.setColorAt(i, new THREE.Color(colorHex));
        if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
      }

      update(dt) {
        let alive = 0;
        const g = -26.0;
        for (let i = 0; i < this.maxCount; i++) {
          if (this.life[i] <= 0) {
            this.dummy.scale.set(0, 0, 0);
            this.dummy.position.set(0, -20, 0);
            this.dummy.updateMatrix();
            this.mesh.setMatrixAt(i, this.dummy.matrix);
            continue;
          }
          this.life[i] -= dt;
          if (this.life[i] <= 0) {
            this.life[i] = 0;
            this.dummy.scale.set(0, 0, 0);
            this.dummy.updateMatrix();
            this.mesh.setMatrixAt(i, this.dummy.matrix);
            continue;
          }
          alive++;
          this.vy[i] += g * dt;
          this.px[i] += this.vx[i] * dt;
          this.py[i] += this.vy[i] * dt;
          this.pz[i] += this.vz[i] * dt;
          if (this.py[i] < 0.08) {
            this.py[i] = 0.08;
            this.vy[i] = Math.abs(this.vy[i]) * 0.48;
            this.vx[i] *= 0.78;
            this.vz[i] *= 0.78;
          }
          this.rx[i] += dt * 11.0;
          this.ry[i] += dt * 8.5;
          const t = this.life[i] / this.maxLife[i];
          const s = this.baseScale[i] * (0.2 + 0.8 * t);
          this.dummy.position.set(this.px[i], this.py[i], this.pz[i]);
          this.dummy.rotation.set(this.rx[i], this.ry[i], 0);
          this.dummy.scale.set(s * 1.4, s * 0.8, s * 0.8);
          this.dummy.updateMatrix();
          this.mesh.setMatrixAt(i, this.dummy.matrix);
        }
        this.activeCount = alive;
        this.mesh.instanceMatrix.needsUpdate = true;
      }
    }

    const physicalSparks = new Physical3DSparkPool(450);

    class FusionScreenParticleField {
      constructor(count, aspect, pixelRatio) {
        this.count = count;
        this.elapsed = 0;
        this.duration = 0.95;
        this.active = false;

        this.quadGeo = new THREE.PlaneGeometry(2, 2);
        this.quadMat = new THREE.ShaderMaterial({
          uniforms: {
            uProgress: { value: 0 },
            uTime: { value: 0 },
            uAspect: { value: aspect },
            uActive: { value: 0 },
            uEpicenter: { value: new THREE.Vector2(0, 0) },
            uColorA: { value: new THREE.Color(0xff7722) },
            uColorB: { value: new THREE.Color(0x47e4ff) }
          },
          vertexShader: \`
            varying vec2 vNdc;
            void main() {
              vNdc = position.xy;
              gl_Position = vec4(position.xy, 0.0, 1.0);
            }
          \`,
          fragmentShader: \`
            uniform float uProgress;
            uniform float uTime;
            uniform float uAspect;
            uniform float uActive;
            uniform vec2 uEpicenter;
            uniform vec3 uColorA;
            uniform vec3 uColorB;
            varying vec2 vNdc;
            void main() {
              if (uActive < 0.5 || uProgress >= 1.0) discard;
              vec2 delta = (vNdc - uEpicenter) * vec2(uAspect, 1.0);
              float dist = length(delta);
              float angle = atan(delta.y, delta.x);
              float env = sin(clamp(uProgress, 0.0, 1.0) * 3.14159265) * (1.0 - uProgress * 0.72);
              float earlyFlash = exp(-uProgress * 7.5);
              float ringRadiusA = 0.04 + uProgress * 2.35;
              float ringRadiusB = 0.02 + max(0.0, uProgress - 0.04) * 2.05;
              float ringA = exp(-abs(dist - ringRadiusA) * 14.0) * (1.0 - uProgress);
              float ringB = exp(-abs(dist - ringRadiusB) * 11.0) * (1.0 - uProgress * 0.85);
              float rays1 = pow(max(0.0, sin(angle * 26.0 + uTime * 7.0)), 6.0);
              float rays2 = pow(max(0.0, cos(angle * 15.0 - uTime * 5.0)), 5.0);
              float rayMask = smoothstep(0.04, 0.42, dist) * (rays1 * 0.7 + rays2 * 0.5) * (1.0 - uProgress);
              float edgeMask = smoothstep(0.42, 1.38, length(vNdc));
              float swirlNoise = 0.5 + 0.5 * sin(angle * 9.0 + dist * 6.0 - uTime * 11.0);
              float edgeSurge = edgeMask * (0.35 + 0.65 * swirlNoise) * env;
              float core = exp(-dist * 4.5) * earlyFlash;
              vec3 col = mix(uColorA, vec3(1.0), 0.55) * core * 0.85
                + uColorA * ringA * 0.78
                + uColorB * ringB * 0.72
                + mix(uColorA, uColorB, swirlNoise) * rayMask * 0.52
                + mix(uColorB, uColorA, swirlNoise) * edgeSurge * 0.42;
              float alpha = clamp(core * 0.65 + (ringA + ringB) * 0.62 + rayMask * 0.45 + edgeSurge * 0.45, 0.0, 0.88);
              if (alpha <= 0.004) discard;
              gl_FragColor = vec4(col, alpha);
            }
          \`,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        this.quadMesh = new THREE.Mesh(this.quadGeo, this.quadMat);
        this.quadMesh.frustumCulled = false;
        this.quadMesh.renderOrder = 998;
        scene.add(this.quadMesh);

        const dummyPos = new Float32Array(count * 3);
        this.startNdc = new Float32Array(count * 2);
        this.velNdc = new Float32Array(count * 2);
        const swirl = new Float32Array(count);
        const size = new Float32Array(count);
        const mixArr = new Float32Array(count);
        const kind = new Float32Array(count);
        const phase = new Float32Array(count);
        for (let i = 0; i < count; i++) {
          swirl[i] = (Math.random() - 0.5) * 1.6;
          size[i] = 12 + Math.random() * 44;
          mixArr[i] = Math.random();
          kind[i] = i % 5 === 0 ? 1.0 : i % 3 === 0 ? 2.0 : 0.0;
          phase[i] = Math.random();
        }
        this.pointsGeo = new THREE.BufferGeometry();
        this.pointsGeo.setAttribute("position", new THREE.BufferAttribute(dummyPos, 3));
        this.pointsGeo.setAttribute("aStartNdc", new THREE.BufferAttribute(this.startNdc, 2));
        this.pointsGeo.setAttribute("aVelNdc", new THREE.BufferAttribute(this.velNdc, 2));
        this.pointsGeo.setAttribute("aSwirl", new THREE.BufferAttribute(swirl, 1));
        this.pointsGeo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
        this.pointsGeo.setAttribute("aMix", new THREE.BufferAttribute(mixArr, 1));
        this.pointsGeo.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
        this.pointsGeo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
        this.pointsMat = new THREE.ShaderMaterial({
          uniforms: {
            uProgress: { value: 0 },
            uTime: { value: 0 },
            uAspect: { value: aspect },
            uPixelRatio: { value: pixelRatio },
            uActive: { value: 0 },
            uEpicenter: { value: new THREE.Vector2(0, 0) },
            uColorA: { value: new THREE.Color(0xff7722) },
            uColorB: { value: new THREE.Color(0x47e4ff) }
          },
          vertexShader: \`
            attribute vec2 aStartNdc;
            attribute vec2 aVelNdc;
            attribute float aSwirl;
            attribute float aSize;
            attribute float aMix;
            attribute float aKind;
            attribute float aPhase;
            uniform float uProgress;
            uniform float uTime;
            uniform float uAspect;
            uniform float uPixelRatio;
            uniform float uActive;
            uniform vec2 uEpicenter;
            uniform vec3 uColorA;
            uniform vec3 uColorB;
            varying vec3 vColor;
            varying float vAlpha;
            varying float vKind;
            varying float vAngle;
            void main() {
              if (uActive < 0.5 || uProgress >= 1.0) {
                vAlpha = 0.0;
                gl_PointSize = 1.0;
                gl_Position = vec4(2.5, 2.5, 0.0, 1.0);
                return;
              }
              float localP = clamp((uProgress - aPhase * 0.14) / (1.0 - aPhase * 0.14), 0.0, 1.0);
              float burstEase = 1.0 - pow(1.0 - localP, 2.4);
              vec2 rel = aStartNdc - uEpicenter;
              float ang = aSwirl * burstEase * 1.45;
              float c = cos(ang);
              float s = sin(ang);
              vec2 rotRel = vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
              vec2 pos = uEpicenter + rotRel + aVelNdc * burstEase;
              float aspFix = max(0.5, mix(1.0, uAspect, 0.25));
              pos.x = pos.x / aspFix + uEpicenter.x * (1.0 - 1.0 / aspFix);
              float fadeIn = smoothstep(0.0, 0.08, localP);
              float fadeOut = 1.0 - pow(localP, 1.65);
              float twinkle = 0.78 + 0.22 * sin(uTime * 22.0 + aPhase * 31.4);
              vColor = mix(uColorA, uColorB, aMix);
              vAlpha = fadeIn * fadeOut * twinkle;
              vKind = aKind;
              vAngle = atan(aVelNdc.y, aVelNdc.x);
              float sizeScale = 0.65 + 0.75 * sin(localP * 3.14159265);
              gl_PointSize = clamp(aSize * sizeScale * uPixelRatio, 2.0, 140.0);
              gl_Position = vec4(pos, 0.0, 1.0);
            }
          \`,
          fragmentShader: \`
            varying vec3 vColor;
            varying float vAlpha;
            varying float vKind;
            varying float vAngle;
            void main() {
              if (vAlpha <= 0.005) discard;
              vec2 uv = gl_PointCoord - vec2(0.5);
              float d = length(uv);
              if (d > 0.5) discard;
              float strength = 0.0;
              if (vKind < 0.5) {
                strength = pow(smoothstep(0.5, 0.0, d), 1.9);
              } else if (vKind < 1.5) {
                float core = smoothstep(0.28, 0.0, d);
                float cx = exp(-abs(uv.y) * 20.0) * smoothstep(0.5, 0.0, abs(uv.x));
                float cy = exp(-abs(uv.x) * 20.0) * smoothstep(0.5, 0.0, abs(uv.y));
                strength = clamp(core + (cx + cy) * 0.85, 0.0, 1.0);
              } else {
                float cs = cos(vAngle);
                float sn = sin(vAngle);
                vec2 ruv = vec2(uv.x * cs + uv.y * sn, -uv.x * sn + uv.y * cs);
                float streak = exp(-abs(ruv.y) * 22.0) * smoothstep(0.5, 0.0, abs(ruv.x));
                float tip = smoothstep(0.22, 0.0, d);
                strength = clamp(streak * 0.95 + tip * 0.65, 0.0, 1.0);
              }
              vec3 col = mix(vColor, vec3(1.0, 0.98, 0.92), strength * 0.45);
              gl_FragColor = vec4(col, vAlpha * strength);
            }
          \`,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        this.pointsMesh = new THREE.Points(this.pointsGeo, this.pointsMat);
        this.pointsMesh.frustumCulled = false;
        this.pointsMesh.renderOrder = 999;
        scene.add(this.pointsMesh);
      }
      trigger(epicX, epicY, colorAHex, colorBHex, duration = 0.95) {
        this.active = true;
        this.elapsed = 0;
        this.duration = duration;
        for (let i = 0; i < this.count; i++) {
          const i2 = i * 2;
          const angle = Math.random() * Math.PI * 2;
          const isEdge = i % 4 === 0;
          const initR = isEdge ? 0.25 + Math.random() * 0.95 : Math.random() * 0.18;
          this.startNdc[i2] = epicX + Math.cos(angle) * initR;
          this.startNdc[i2 + 1] = epicY + Math.sin(angle) * initR;
          const spd = isEdge ? 0.45 + Math.random() * 0.95 : 0.75 + Math.random() * 1.45;
          this.velNdc[i2] = Math.cos(angle) * spd;
          this.velNdc[i2 + 1] = Math.sin(angle) * spd;
        }
        this.pointsGeo.attributes.aStartNdc.needsUpdate = true;
        this.pointsGeo.attributes.aVelNdc.needsUpdate = true;
        this.quadMat.uniforms.uEpicenter.value.set(epicX, epicY);
        this.pointsMat.uniforms.uEpicenter.value.set(epicX, epicY);
        this.quadMat.uniforms.uColorA.value.setHex(colorAHex);
        this.quadMat.uniforms.uColorB.value.setHex(colorBHex);
        this.pointsMat.uniforms.uColorA.value.setHex(colorAHex);
        this.pointsMat.uniforms.uColorB.value.setHex(colorBHex);
        this.quadMat.uniforms.uActive.value = 1;
        this.pointsMat.uniforms.uActive.value = 1;
        this.quadMat.uniforms.uProgress.value = 0;
        this.pointsMat.uniforms.uProgress.value = 0;
      }
      setViewport(aspect, pixelRatio) {
        this.quadMat.uniforms.uAspect.value = aspect;
        this.pointsMat.uniforms.uAspect.value = aspect;
        this.pointsMat.uniforms.uPixelRatio.value = pixelRatio;
      }
      update(rawDt) {
        if (!this.active) return;
        this.elapsed += rawDt;
        const p = Math.min(1, this.elapsed / this.duration);
        this.quadMat.uniforms.uProgress.value = p;
        this.pointsMat.uniforms.uProgress.value = p;
        this.quadMat.uniforms.uTime.value += rawDt;
        this.pointsMat.uniforms.uTime.value += rawDt;
        if (p >= 1) {
          this.active = false;
          this.quadMat.uniforms.uActive.value = 0;
          this.pointsMat.uniforms.uActive.value = 0;
        }
      }
    }

    const fusionField = new FusionScreenParticleField(280, camera.aspect, renderer.getPixelRatio());

    const WIZARD_GLB_URL = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/Soldier.glb";
    const MONSTER_GOLEM_GLB_URL = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/RobotExpressive/RobotExpressive.glb";
    const MONSTER_HOUND_GLB_URL = "https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/Fox/glTF-Binary/Fox.glb";
    const MONSTER_RAVEN_GLB_URL = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/Stork.glb";
    const MONSTER_CHARGER_GLB_URL = "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/models/gltf/Horse.glb";

    const STAGES = [
      { id: 1, title: "第 1 關 · 墓園初醒", subtitle: "鐵甲魔像試煉", isBoss: false, waves: [{ kind: "golem", count: 5 }] },
      { id: 2, title: "第 2 關 · 暗影獵群", subtitle: "高速暗影魔狼突襲", isBoss: false, waves: [{ kind: "hound", count: 4 }, { kind: "golem", count: 3 }] },
      { id: 3, title: "第 3 關 · 虛空夜梟", subtitle: "空中冥鴉遠程彈幕", isBoss: false, waves: [{ kind: "raven", count: 4 }, { kind: "golem", count: 4 }] },
      { id: 4, title: "第 4 關 · 深淵獄卒長", subtitle: "首領登場 · 近戰重擊與暗影彈", isBoss: true, waves: [{ kind: "boss", count: 1 }, { kind: "hound", count: 3 }, { kind: "raven", count: 2 }] },
      { id: 5, title: "第 5 關 · 夢魘騎兵", subtitle: "亡靈夢魘高速衝鋒", isBoss: false, waves: [{ kind: "charger", count: 4 }, { kind: "hound", count: 4 }] },
      { id: 6, title: "第 6 關 · 幽冥法陣", subtitle: "空陸混合圍攻", isBoss: false, waves: [{ kind: "raven", count: 5 }, { kind: "golem", count: 4 }, { kind: "charger", count: 2 }] },
      { id: 7, title: "第 7 關 · 煉獄狂潮", subtitle: "全魔物軍團總攻", isBoss: false, waves: [{ kind: "golem", count: 4 }, { kind: "hound", count: 4 }, { kind: "raven", count: 4 }, { kind: "charger", count: 2 }] },
      { id: 8, title: "第 8 關 · 終焉深淵魔王", subtitle: "最終首領 · 暗黑領主降臨", isBoss: true, waves: [{ kind: "boss", count: 1 }, { kind: "charger", count: 3 }, { kind: "raven", count: 4 }, { kind: "hound", count: 3 }] }
    ];

    const MONSTER_CONFIGS = {
      golem: { targetHeight: 2.25, maxHp: 110, baseSpeed: 2.35, attackRange: 2.75, attackDamage: 10, isRanged: false, hoverHeight: 0, hpBarHeight: 2.65, hpBarScale: 1.0, overlayScale: [0.95, 1.32, 0.95], overlayCenterY: 1.15 },
      hound: { targetHeight: 1.45, maxHp: 75, baseSpeed: 4.35, attackRange: 2.65, attackDamage: 8, isRanged: false, hoverHeight: 0, hpBarHeight: 1.85, hpBarScale: 0.92, overlayScale: [0.78, 0.85, 1.15], overlayCenterY: 0.78 },
      raven: { targetHeight: 1.15, maxHp: 90, baseSpeed: 2.9, attackRange: 8.6, attackDamage: 9, isRanged: true, hoverHeight: 2.15, hpBarHeight: 3.35, hpBarScale: 0.95, overlayScale: [1.1, 0.72, 0.95], overlayCenterY: 2.2 },
      charger: { targetHeight: 2.15, maxHp: 165, baseSpeed: 3.7, attackRange: 2.95, attackDamage: 14, isRanged: false, hoverHeight: 0, hpBarHeight: 2.55, hpBarScale: 1.12, overlayScale: [0.85, 1.2, 1.35], overlayCenterY: 1.1 },
      boss: { targetHeight: 3.35, maxHp: 520, baseSpeed: 1.9, attackRange: 3.6, attackDamage: 18, isRanged: true, hoverHeight: 0, hpBarHeight: 3.9, hpBarScale: 1.55, overlayScale: [1.38, 1.9, 1.38], overlayCenterY: 1.72 }
    };

    const SLOW_OVERLAY_VERT = \`
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    \`;

    const SLOW_OVERLAY_FRAG = \`
      uniform float uTime;
      uniform float uSlowAlpha;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        if (uSlowAlpha <= 0.005) discard;
        vec3 viewDir = normalize(-vViewPos);
        float rim = 1.0 - max(0.0, dot(viewDir, normalize(vNormalView)));
        float fresnel = pow(rim, 1.65);
        float wave = 0.5 + 0.5 * sin(vUv.y * 26.0 - uTime * 7.5 + sin(vUv.x * 12.0));
        float iceGrid = smoothstep(0.65, 1.0, wave) * 0.35;
        vec3 iceCore = vec3(0.35, 0.78, 1.0);
        vec3 frostEdge = vec3(0.75, 0.95, 1.0);
        vec3 col = mix(iceCore, frostEdge, clamp(fresnel + iceGrid, 0.0, 1.0));
        float alpha = (0.18 + fresnel * 0.58 + iceGrid * 0.28) * uSlowAlpha;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
      }
    \`;

    const HP_FRAME_VERT = \`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    \`;

    const HP_FRAME_FRAG = \`
      uniform float uIsBoss;
      varying vec2 vUv;
      void main() {
        vec2 centered = vUv - 0.5;
        float absX = abs(centered.x);
        float absY = abs(centered.y);
        float taper = max(0.0, absX - 0.43) * 1.95;
        float outerBoundY = 0.5 - taper;
        if (absY > outerBoundY) discard;

        float edgeAlpha = smoothstep(outerBoundY, outerBoundY - 0.045, absY) *
                          smoothstep(0.5, 0.482, absX);
        float innerMask = step(absX, 0.435) * step(absY, 0.31);
        float innerRim = smoothstep(0.28, 0.36, absY) + smoothstep(0.415, 0.45, absX);
        float outerRim = smoothstep(outerBoundY - 0.11, outerBoundY - 0.02, absY) +
                         smoothstep(0.445, 0.492, absX);
        float border = clamp(max(innerRim, outerRim), 0.0, 1.0);

        float studDist = length(vec2((absX - 0.455) * 6.5, centered.y * 2.2));
        float endStud = smoothstep(0.28, 0.07, studDist);
        float centerCrest = smoothstep(0.028, 0.005, absX) * step(0.26, absY);
        float filigree = clamp(endStud + centerCrest * 0.85, 0.0, 1.0);

        vec3 forgedIron = vec3(0.065, 0.058, 0.095);
        vec3 trimCol = uIsBoss > 0.5 ? vec3(0.88, 0.63, 0.20) : vec3(0.52, 0.41, 0.25);
        vec3 highlightCol = uIsBoss > 0.5 ? vec3(1.0, 0.86, 0.46) : vec3(0.78, 0.64, 0.40);

        vec3 col = mix(forgedIron, trimCol, border * 0.88);
        col = mix(col, highlightCol, filigree * 0.9);
        float topBevel = smoothstep(0.55, 0.92, vUv.y) * 0.16;
        float botShade = smoothstep(0.45, 0.08, vUv.y) * 0.08;
        col += topBevel * border - botShade;
        col *= mix(1.0, 0.35, innerMask * 0.65);

        gl_FragColor = vec4(col, 0.96 * edgeAlpha);
      }
    \`;

    const HP_BG_FRAG = \`
      uniform float uIsBoss;
      varying vec2 vUv;
      void main() {
        float topEdge = smoothstep(0.0, 0.18, vUv.y);
        float botEdge = smoothstep(1.0, 0.82, vUv.y);
        float sideEdge = smoothstep(0.0, 0.028, vUv.x) * smoothstep(1.0, 0.972, vUv.x);
        float innerBorder = 1.0 - (topEdge * botEdge * sideEdge);

        float hatchA = sin((vUv.x * 165.0 + vUv.y * 18.0)) * 0.5 + 0.5;
        float hatchB = sin((vUv.x * 120.0 - vUv.y * 14.0)) * 0.5 + 0.5;
        float etchPattern = smoothstep(0.86, 0.99, hatchA) * 0.55 + smoothstep(0.90, 1.0, hatchB) * 0.45;
        float grain = fract(sin(dot(floor(vUv * vec2(128.0, 22.0)), vec2(12.9898, 78.233))) * 43758.5453) * 0.028;

        float segments = uIsBoss > 0.5 ? 10.0 : 5.0;
        float endMask = step(0.025, vUv.x) * step(vUv.x, 0.975);
        float majorPos = abs(fract(vUv.x * segments) - 0.5);
        float majorNotch = (1.0 - smoothstep(0.0, 0.055, abs(fract(vUv.x * segments + 0.5) - 0.5))) * endMask;
        float minorNotch = (1.0 - smoothstep(0.0, 0.038, majorPos)) * (step(0.62, vUv.y) + step(vUv.y, 0.34));

        vec3 base = vec3(0.042, 0.038, 0.062) + grain;
        base *= (0.58 + 0.42 * topEdge * botEdge * sideEdge);
        base -= vec3(0.018, 0.015, 0.024) * etchPattern;

        vec3 darkEtch = vec3(0.010, 0.008, 0.016);
        vec3 rimEtch = uIsBoss > 0.5 ? vec3(0.36, 0.24, 0.12) : vec3(0.22, 0.18, 0.15);
        base = mix(base, darkEtch, clamp(majorNotch * 0.9 + minorNotch * 0.65, 0.0, 1.0));
        base = mix(base, rimEtch, innerBorder * 0.62);

        gl_FragColor = vec4(base, 0.95);
      }
    \`;

    const HP_FILL_FRAG = \`
      uniform float uRatio;
      uniform float uTime;
      uniform float uIsBoss;
      uniform float uHitFlash;
      varying vec2 vUv;
      void main() {
        if (vUv.x > uRatio) discard;
        float segments = uIsBoss > 0.5 ? 10.0 : 5.0;
        float endMask = step(0.025, vUv.x) * step(vUv.x, 0.975);
        float notch = (1.0 - smoothstep(0.0, 0.055, abs(fract(vUv.x * segments + 0.5) - 0.5))) * endMask;
        float topGloss = smoothstep(0.58, 0.95, vUv.y) * 0.24;
        float botShade = smoothstep(0.0, 0.32, vUv.y);
        float pulse = 0.90 + 0.10 * sin(uTime * 5.0 - vUv.x * 8.0);
        vec3 darkBlood = uIsBoss > 0.5 ? vec3(0.56, 0.04, 0.30) : vec3(0.60, 0.04, 0.07);
        vec3 brightEmber = uIsBoss > 0.5 ? vec3(1.0, 0.36, 0.16) : vec3(0.98, 0.24, 0.16);
        vec3 col = mix(darkBlood, brightEmber, vUv.x * 0.65 + vUv.y * 0.35) * pulse;
        col *= (0.66 + 0.34 * botShade);
        col += topGloss;
        float tipGlow = smoothstep(0.026, 0.0, abs(vUv.x - uRatio)) * step(0.02, uRatio);
        col = mix(col, vec3(1.0, 0.86, 0.64), tipGlow * 0.78);
        col = mix(col, vec3(0.11, 0.02, 0.03), notch * 0.58);
        col = mix(col, vec3(1.0, 0.92, 0.85), clamp(uHitFlash, 0.0, 1.0) * 0.68);
        gl_FragColor = vec4(col, 0.97);
      }
    \`;

    const wizardGroup = new THREE.Group();
    wizardGroup.position.set(0, 0.24, 0);
    scene.add(wizardGroup);

    const wizardFallback = new THREE.Group();
    wizardGroup.add(wizardFallback);

    const tunicMat = new THREE.MeshStandardMaterial({ color: 0x168b96, roughness: 0.65 });
    const capeMat = new THREE.MeshStandardMaterial({ color: 0x1f1630, roughness: 0.72 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd49b76, roughness: 0.72 });
    const wizBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.25, 0.42), tunicMat);
    wizBody.position.set(0, 0.82, 0);
    wizBody.castShadow = true;
    const wizHead = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), skinMat);
    wizHead.position.set(0, 1.72, 0);
    wizHead.castShadow = true;
    const hatBrim = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.09, 0.88), capeMat);
    hatBrim.position.set(0, 2.02, 0);
    const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 6), capeMat);
    hatCone.position.set(0, 2.32, 0);
    wizardFallback.add(wizBody, wizHead, hatBrim, hatCone);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
    leftEye.position.set(-0.13, 1.75, 0.27);
    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.05), eyeMat);
    rightEye.position.set(0.13, 1.75, 0.27);
    wizardFallback.add(leftEye, rightEye);

    const staffPivot = new THREE.Group();
    staffPivot.position.set(0.48, 1.28, 0.08);
    wizardFallback.add(staffPivot);
    const staffPole = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.9, 0.10), new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.75 }));
    staffPole.position.set(0, 0.22, 0.46);
    staffPole.rotation.x = 0.22;
    staffPivot.add(staffPole);

    const staffCrystalMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
    let staffCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), staffCrystalMat);
    staffCrystal.position.set(0, 1.32, 0.72);
    staffPivot.add(staffCrystal);

    const wizardGltfContainer = new THREE.Group();
    wizardGroup.add(wizardGltfContainer);

    const wizardState = {
      mixer: null, idleAction: null, castAction: null,
      rightArmBone: null, rightForeArmBone: null, spineBone: null, visorMat: null,
      activeAnim: "idle", castAnimTimer: 0, usingGltf: false
    };

    const staffTipWorld = new THREE.Vector3();

    const overloadRingMat = new THREE.MeshBasicMaterial({
      color: 0xc958ff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
    });
    const overloadRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 32), overloadRingMat);
    overloadRing.rotation.x = -Math.PI / 2;
    overloadRing.position.y = 0.08;
    wizardGroup.add(overloadRing);

    const wardShieldMat = new THREE.MeshBasicMaterial({
      color: 0x47d7ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const wardShield = new THREE.Mesh(new THREE.SphereGeometry(1.42, 18, 14), wardShieldMat);
    wardShield.position.y = 1.15;
    wizardGroup.add(wardShield);

    const reticleMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0xff6a1a) } },
      vertexShader: \`
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      \`,
      fragmentShader: \`
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv - 0.5;
          float r = length(p);
          float a = atan(p.y, p.x);
          float outerRing = smoothstep(0.018, 0.0, abs(r - 0.44));
          float ticks = step(0.3, sin(a * 12.0 + uTime * 2.5)) * smoothstep(0.025, 0.0, abs(r - 0.39));
          float innerRing = smoothstep(0.014, 0.0, abs(r - 0.22)) * (0.6 + 0.4 * sin(a * 4.0 - uTime * 4.0));
          float centerDot = smoothstep(0.05, 0.01, r);
          float alpha = clamp(outerRing + ticks * 0.75 + innerRing * 0.8 + centerDot, 0.0, 1.0);
          gl_FragColor = vec4(uColor, alpha * 0.9);
        }
      \`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const reticleMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), reticleMat);
    reticleMesh.rotation.x = -Math.PI / 2;
    reticleMesh.position.set(0, 0.04, -6);
    scene.add(reticleMesh);

    const CAST_CIRCLE_VERT = \`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    \`;
    const CAST_CIRCLE_FRAG = \`
      uniform float uTime;
      uniform float uCharge;
      uniform float uIntensity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      float sdEquilateralTri(vec2 p, float r) {
        float k = 1.7320508;
        p.x = abs(p.x) - r;
        p.y = p.y + r / k;
        if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
        p.x -= clamp(p.x, -2.0 * r, 0.0);
        return -length(p) * sign(p.y);
      }

      void main() {
        if (uIntensity <= 0.004) discard;
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float charge = clamp(uCharge, 0.0, 1.0);

        float normAngle = fract((angle + 3.14159265) / 6.2831853 + uTime * 0.14);
        float arcFill = smoothstep(charge + 0.03, charge - 0.02, normAngle);
        float outerGauge = smoothstep(0.024, 0.004, abs(r - 0.90)) * (0.18 + 0.82 * arcFill);
        float leadingTip = exp(-abs(r - 0.90) * 32.0) * exp(-abs(normAngle - charge) * 26.0) * step(0.02, charge);

        float spinA = angle + uTime * (0.95 + charge * 1.9);
        float runeSegs = step(0.32, fract(spinA * 3.8197)) * step(0.28, sin(spinA * 24.0 + r * 20.0));
        float runeBand = smoothstep(0.06, 0.03, abs(r - 0.78)) * (0.28 + 0.72 * runeSegs);

        float rot1 = uTime * (0.55 + charge * 1.15);
        float rot2 = -uTime * (0.75 + charge * 1.35);
        mat2 m1 = mat2(cos(rot1), -sin(rot1), sin(rot1), cos(rot1));
        mat2 m2 = mat2(cos(rot2), -sin(rot2), sin(rot2), cos(rot2));
        float tri1 = smoothstep(0.022, 0.003, abs(sdEquilateralTri(m1 * p, 0.44)));
        float tri2 = smoothstep(0.022, 0.003, abs(sdEquilateralTri(m2 * p, 0.44)));
        float hexSeal = (tri1 + tri2) * smoothstep(0.15, 0.72, charge);

        float innerRing = smoothstep(0.018, 0.003, abs(r - 0.48)) + smoothstep(0.015, 0.003, abs(r - 0.68));
        float nodeWave = pow(max(0.0, cos((angle - uTime * 1.6) * 2.0)), 14.0);
        float nodes = exp(-abs(r - 0.68) * 28.0) * nodeWave * (0.35 + 0.65 * charge);

        float rays = pow(max(0.0, sin(angle * 12.0 + r * 9.0 + uTime * 7.5)), 5.0);
        float filaments = rays * smoothstep(0.95, 0.25, r) * smoothstep(0.12, 0.42, r) * (0.2 + 0.8 * charge);
        float groundGlow = exp(-r * 2.2) * 0.26 * (0.35 + 0.65 * charge);

        vec3 col = vec3(0.0);
        col += uColorA * (outerGauge + runeBand * 0.85 + innerRing * 0.65 + groundGlow);
        col += uColorB * (hexSeal * 0.95 + filaments * 0.85 + nodes * 1.1);
        col += vec3(1.0, 0.96, 0.88) * (leadingTip * 1.2 + hexSeal * charge * 0.35 + nodes * 0.45);

        float alpha = clamp((outerGauge + runeBand * 0.8 + hexSeal * 0.9 + innerRing * 0.65 + nodes + filaments * 0.65 + leadingTip + groundGlow) * uIntensity, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    \`;
    const castCircleColorA = new THREE.Color(0xff2e4c);
    const castCircleColorB = new THREE.Color(0xffbb44);
    const whiteColor = new THREE.Color(0xffffff);
    const slowBlueColor = new THREE.Color(0x47d7ff);
    const magicCircleMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCharge: { value: 0 },
        uIntensity: { value: 0 },
        uColorA: { value: castCircleColorA.clone() },
        uColorB: { value: castCircleColorB.clone() }
      },
      vertexShader: CAST_CIRCLE_VERT,
      fragmentShader: CAST_CIRCLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1
    });
    const magicCircleMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), magicCircleMat);
    magicCircleMesh.rotation.x = -Math.PI / 2;
    magicCircleMesh.position.set(0, 0.048, 0);
    magicCircleMesh.renderOrder = 3;
    scene.add(magicCircleMesh);

    let castCircleBurstTimer = 0;
    let castCircleBurstDur = 0.85;
    let castCircleCharge = 0;
    let castCircleIntensity = 0;

    function triggerCastMagicCircle(colorAHex, colorBHex, duration) {
      castCircleColorA.setHex(colorAHex);
      castCircleColorB.setHex(colorBHex);
      castCircleBurstDur = duration;
      castCircleBurstTimer = duration;
      castCircleCharge = 1.0;
      castCircleIntensity = Math.max(castCircleIntensity, 1.2);
    }

    function dampVal(cur, target, lambda, delta) {
      return cur + (target - cur) * (1 - Math.exp(-lambda * delta));
    }

    const monsters = [];
    const lootDrops = [];
    const activeEnemyBolts = [];
    let totalKills = 0;
    const monsterTemplates = { golem: null, hound: null, raven: null, charger: null, boss: null };

    const sharedMonsterGeos = {
      body: new THREE.BoxGeometry(0.75, 0.85, 0.75),
      head: new THREE.BoxGeometry(0.55, 0.48, 0.55),
      leg: new THREE.BoxGeometry(0.22, 0.55, 0.22),
      hpFrame: new THREE.PlaneGeometry(1.92, 0.24),
      hpBg: new THREE.PlaneGeometry(1.68, 0.125),
      hpFill: new THREE.PlaneGeometry(1.62, 0.088),
      slowOverlay: new THREE.SphereGeometry(1.0, 20, 14)
    };
    const enemyBoltGeo = new THREE.SphereGeometry(0.24, 10, 10);

    function tintMonsterMaterial(clonedMat, kind) {
      const matName = (clonedMat.name || "").toLowerCase();
      if (kind === "golem") {
        if (matName.includes("main")) { clonedMat.color.setHex(0x8e1f2c); clonedMat.roughness = 0.45; clonedMat.metalness = 0.55; }
        else if (matName.includes("grey")) { clonedMat.color.setHex(0x313442); }
        else if (matName.includes("black")) { clonedMat.color.setHex(0x14151c); clonedMat.emissive.setHex(0x28050a); clonedMat.emissiveIntensity = 0.45; }
      } else if (kind === "boss") {
        if (matName.includes("main")) { clonedMat.color.setHex(0x3a0f32); clonedMat.emissive.setHex(0x45051d); clonedMat.emissiveIntensity = 0.55; clonedMat.roughness = 0.35; clonedMat.metalness = 0.7; }
        else if (matName.includes("grey")) { clonedMat.color.setHex(0x9a7432); clonedMat.metalness = 0.8; }
        else if (matName.includes("black")) { clonedMat.color.setHex(0x100b14); clonedMat.emissive.setHex(0x7c1230); clonedMat.emissiveIntensity = 0.9; }
      } else if (kind === "hound") {
        clonedMat.color.multiply(new THREE.Color(0x523060));
        clonedMat.emissive.setHex(0x24061d);
        clonedMat.emissiveIntensity = 0.35;
        clonedMat.roughness = 0.65;
      } else if (kind === "raven") {
        clonedMat.color.setHex(0x482c78);
        clonedMat.emissive.setHex(0x321258);
        clonedMat.emissiveIntensity = 0.6;
        clonedMat.roughness = 0.48;
      } else if (kind === "charger") {
        clonedMat.color.setHex(0x3b1f1c);
        clonedMat.emissive.setHex(0x3b0c05);
        clonedMat.emissiveIntensity = 0.45;
        clonedMat.roughness = 0.55;
      }
    }

    function populateMonsterGltfVisual(m, template) {
      while (m.bodyPivot.children.length > 0) m.bodyPivot.remove(m.bodyPivot.children[0]);
      m.materials.forEach(rec => rec.mat.dispose());
      m.materials = [];
      m.legs = [];

      const cfg = MONSTER_CONFIGS[m.kind];
      const cloned = template.hasSkinnedMesh ? THREE.SkeletonUtils.clone(template.scene) : template.scene.clone(true);
      const box = new THREE.Box3().setFromObject(cloned);
      const size = new THREE.Vector3();
      box.getSize(size);
      const scaleFactor = size.y > 0.01 ? (cfg.targetHeight * m.stageScale) / size.y : 0.52;
      cloned.scale.setScalar(scaleFactor);
      cloned.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(cloned);
      cloned.position.y -= scaledBox.min.y;

      const matRecords = [];
      cloned.traverse(obj => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material && obj.material.isMeshStandardMaterial) {
            const clonedMat = obj.material.clone();
            tintMonsterMaterial(clonedMat, m.kind);
            obj.material = clonedMat;
            matRecords.push({
              mat: clonedMat,
              origColor: clonedMat.color.clone(),
              origEmissive: clonedMat.emissive.clone(),
              origEmissiveIntensity: clonedMat.emissiveIntensity,
              origTransparent: clonedMat.transparent,
              origOpacity: clonedMat.opacity
            });
          }
        }
      });

      m.bodyPivot.position.y = cfg.hoverHeight;
      m.bodyPivot.add(cloned);
      m.hpBarGroup.position.set(0, cfg.hpBarHeight * m.stageScale, 0);

      const mixer = new THREE.AnimationMixer(cloned);
      let walkClip, attackClip;
      if (m.kind === "hound") {
        walkClip = THREE.AnimationClip.findByName(template.animations, "Run") || THREE.AnimationClip.findByName(template.animations, "Walk") || template.animations[0];
        attackClip = THREE.AnimationClip.findByName(template.animations, "Survey") || walkClip;
      } else if (m.kind === "raven" || m.kind === "charger") {
        walkClip = template.animations[0];
        attackClip = template.animations[0];
      } else {
        walkClip = THREE.AnimationClip.findByName(template.animations, "Walking") || THREE.AnimationClip.findByName(template.animations, "Running") || template.animations[0];
        attackClip = THREE.AnimationClip.findByName(template.animations, "Punch") || THREE.AnimationClip.findByName(template.animations, "Jump") || walkClip;
      }
      const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
      const attackAction = attackClip ? mixer.clipAction(attackClip) : null;
      if (walkAction) {
        walkAction.timeScale = m.kind === "hound" ? 1.55 : m.kind === "charger" ? 1.35 : m.kind === "raven" ? 1.4 : 1.25;
        walkAction.reset().play();
      }
      if (attackAction) { attackAction.timeScale = m.kind === "boss" ? 1.15 : 1.4; }

      m.materials = matRecords;
      m.mixer = mixer;
      m.walkAction = walkAction;
      m.attackAction = attackAction;
      m.currentAnim = "walk";
      m.usingGltf = true;
    }

    function createMonster(x, z, kind = "golem", stageNumber = 1) {
      const cfg = MONSTER_CONFIGS[kind];
      const stageScale = kind === "boss" ? (stageNumber >= 8 ? 1.12 : 1.0) : 1.0;
      const hpMult = 1 + (stageNumber - 1) * 0.1;

      const group = new THREE.Group();
      group.position.set(x, 0, z);
      const bodyPivot = new THREE.Group();
      bodyPivot.position.y = cfg.hoverHeight;
      group.add(bodyPivot);

      const slowOverlayMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uSlowAlpha: { value: 0 } },
        vertexShader: SLOW_OVERLAY_VERT,
        fragmentShader: SLOW_OVERLAY_FRAG,
        transparent: true,
        depthWrite: false
      });
      const slowOverlayMesh = new THREE.Mesh(sharedMonsterGeos.slowOverlay, slowOverlayMat);
      slowOverlayMesh.scale.set(cfg.overlayScale[0] * stageScale, cfg.overlayScale[1] * stageScale, cfg.overlayScale[2] * stageScale);
      slowOverlayMesh.position.y = cfg.overlayCenterY * stageScale;
      slowOverlayMesh.visible = false;
      slowOverlayMesh.renderOrder = 8;
      group.add(slowOverlayMesh);

      const isBossVal = kind === "boss" ? 1.0 : 0.0;
      const hpBarGroup = new THREE.Group();
      hpBarGroup.position.set(0, cfg.hpBarHeight * stageScale, 0);
      hpBarGroup.scale.setScalar(cfg.hpBarScale);

      const hpFrameMat = new THREE.ShaderMaterial({
        uniforms: { uIsBoss: { value: isBossVal } },
        vertexShader: HP_FRAME_VERT,
        fragmentShader: HP_FRAME_FRAG,
        transparent: true,
        depthTest: false
      });
      const hpFrameMesh = new THREE.Mesh(sharedMonsterGeos.hpFrame, hpFrameMat);

      const hpBgMat = new THREE.ShaderMaterial({
        uniforms: { uIsBoss: { value: isBossVal } },
        vertexShader: HP_FRAME_VERT,
        fragmentShader: HP_BG_FRAG,
        transparent: true,
        depthTest: false
      });
      const hpBg = new THREE.Mesh(sharedMonsterGeos.hpBg, hpBgMat);
      hpBg.position.z = 0.005;

      const hpFillMat = new THREE.ShaderMaterial({
        uniforms: { uRatio: { value: 1.0 }, uTime: { value: 0 }, uIsBoss: { value: isBossVal }, uHitFlash: { value: 0 } },
        vertexShader: HP_FRAME_VERT,
        fragmentShader: HP_FILL_FRAG,
        transparent: true,
        depthTest: false
      });
      const hpFill = new THREE.Mesh(sharedMonsterGeos.hpFill, hpFillMat);
      hpFill.position.z = 0.012;
      hpBarGroup.add(hpFrameMesh, hpBg, hpFill);
      hpBarGroup.renderOrder = 10;
      group.add(hpBarGroup);

      const baseSpeed = cfg.baseSpeed * (0.92 + Math.random() * 0.16);
      const maxHp = Math.round(cfg.maxHp * hpMult);
      const m = {
        kind, stageScale, group, bodyPivot, materials: [], legs: [],
        slowOverlayMesh, slowOverlayMat,
        mixer: null, walkAction: null, attackAction: null, currentAnim: "walk",
        attackCooldown: 0.4 + Math.random() * 0.6,
        attackRange: cfg.attackRange, attackDamage: cfg.attackDamage, isRanged: cfg.isRanged, hoverHeight: cfg.hoverHeight,
        hpBarGroup, hpFrameMat, hpBgMat, hpFill, hpFillMat, hp: maxHp, maxHp, hitFlash: 0,
        shake: 0, shakeOffsetX: 0, shakeOffsetZ: 0,
        vx: 0, vz: 0, baseSpeed, speed: baseSpeed, slowTimer: 0, phase: Math.random() * 10, usingGltf: false
      };

      const tpl = monsterTemplates[kind];
      if (tpl) {
        populateMonsterGltfVisual(m, tpl);
      } else {
        const fbCol = kind === "boss" ? 0x4f0f3b : kind === "raven" ? 0x452b78 : kind === "hound" ? 0x3b2248 : kind === "charger" ? 0x4a221c : 0x3b1824;
        const fallbackMat = new THREE.MeshStandardMaterial({
          color: fbCol, roughness: 0.72, metalness: 0.25, emissive: 0x000000, emissiveIntensity: 0
        });
        const scaleM = kind === "boss" ? 1.45 : kind === "hound" ? 0.78 : 1.0;
        const torso = new THREE.Mesh(sharedMonsterGeos.body, fallbackMat);
        torso.scale.setScalar(scaleM);
        torso.position.y = 0.85 * scaleM; torso.castShadow = true;
        const head = new THREE.Mesh(sharedMonsterGeos.head, fallbackMat);
        head.scale.setScalar(scaleM);
        head.position.set(0, 1.48 * scaleM, 0.12 * scaleM); head.castShadow = true;
        bodyPivot.add(torso, head);
        [-1, 1].forEach(side => {
          const hip = new THREE.Group();
          hip.position.set(side * 0.22 * scaleM, 0.5 * scaleM, 0);
          const legMesh = new THREE.Mesh(sharedMonsterGeos.leg, fallbackMat);
          legMesh.position.y = -0.25 * scaleM;
          hip.add(legMesh);
          bodyPivot.add(hip);
          m.legs.push({ hip, side, phase: side > 0 ? 0 : Math.PI });
        });
        m.materials.push({
          mat: fallbackMat, origColor: fallbackMat.color.clone(),
          origEmissive: new THREE.Color(0x000000), origEmissiveIntensity: 0,
          origTransparent: fallbackMat.transparent, origOpacity: fallbackMat.opacity
        });
      }

      scene.add(group);
      monsters.push(m);
      return m;
    }

    function disposeMonster(m) {
      if (m.mixer) m.mixer.stopAllAction();
      scene.remove(m.group);
      m.materials.forEach(rec => rec.mat.dispose());
      m.slowOverlayMat.dispose();
      m.hpFrameMat.dispose();
      m.hpBgMat.dispose();
      m.hpFillMat.dispose();
    }

    let stageIndex = 0;
    let stageCleared = false;
    let campaignComplete = false;
    let wizardHp = 100;
    const wizardMaxHp = 100;
    let wizardLastHurtTime = -10;
    let wardShieldFlash = 0;
    let wardCrackAcc = 0;
    let simTimeSec = 0;
    let paused = false;
    let monsterSpeedScale = 1.0;
    let gameOver = false;

    const COMBO_WINDOW = 2.0;
    const HIT_STOP_RECOVERY_DUR = 0.18;
    let lastCastSpell = null;
    let lastCastTime = -10;
    let fusionBannerTimer = 0;
    let fusionBaseSubText = "";
    let timeScale = 1.0;
    let hitStopHoldTimer = 0;
    let hitStopRecoverTimer = 0;
    const projVec = new THREE.Vector3();

    const stagePanelEl = document.getElementById("stage-panel");
    const stageBadgeEl = document.getElementById("stage-badge");
    const stageTitleEl = document.getElementById("stage-title");
    const stageSubtitleEl = document.getElementById("stage-subtitle");
    const wardHpTextEl = document.getElementById("ward-hp-text");
    const wardHpFillEl = document.getElementById("ward-hp-fill");
    const wardHintEl = document.getElementById("ward-hint");
    const stageBannerEl = document.getElementById("stage-banner");
    const bannerTitleEl = document.getElementById("banner-title");
    const bannerSubEl = document.getElementById("banner-sub");
    const bannerActionsEl = document.getElementById("banner-actions");
    const btnNextStageAttackEl = document.getElementById("btn-next-stage-attack");
    const btnResumePauseEl = document.getElementById("btn-resume-pause");
    const btnRetryStageEl = document.getElementById("btn-retry-stage");
    const btnRestartAllEl = document.getElementById("btn-restart-all");
    const pauseToggleBtn = document.getElementById("pause-toggle");
    const iconPauseEl = document.getElementById("icon-pause");
    const iconPlayEl = document.getElementById("icon-play");
    const pauseLabelEl = document.getElementById("pause-label");
    const speedSliderEl = document.getElementById("monster-speed-slider");
    const speedValEl = document.getElementById("monster-speed-val");
    const fusionBannerEl = document.getElementById("fusion-banner");
    const fusionTitleEl = document.getElementById("fusion-title");
    const fusionSubEl = document.getElementById("fusion-sub");
    const comboPrimerEl = document.getElementById("combo-primer");
    const comboPrimerLabelEl = document.getElementById("combo-primer-label");
    const comboPrimerFillEl = document.getElementById("combo-primer-fill");

    function updateStageAndWardHud() {
      const st = STAGES[stageIndex];
      stageBadgeEl.textContent = "STAGE " + (stageIndex + 1) + " / " + STAGES.length;
      stageTitleEl.textContent = st.title;
      stageSubtitleEl.textContent = st.subtitle;
      stagePanelEl.classList.toggle("boss", Boolean(st.isBoss));

      const hpInt = Math.max(0, Math.ceil(wizardHp));
      const pct = Math.max(0, Math.min(100, Math.round((hpInt / wizardMaxHp) * 100)));
      wardHpTextEl.textContent = hpInt + " / " + wizardMaxHp;
      wardHpFillEl.style.width = pct + "%";
      wardHpTextEl.classList.toggle("low", pct <= 30);
      wardHpFillEl.classList.toggle("low", pct <= 30);
      wardHintEl.textContent = pct <= 30 ? "護盾瀕危，白色裂片崩解中！" : "法師秘法護盾（脫戰緩慢回充）";
    }

    function updateComboAndFusionHud() {
      if (fusionBannerTimer > 0) {
        fusionBannerEl.style.display = "block";
        fusionSubEl.textContent = fusionBaseSubText + " · 全螢幕粒子場爆發" + (timeScale < 0.98 ? " · 時針頓挫 " + timeScale.toFixed(2) + "×" : "");
      } else {
        fusionBannerEl.style.display = "none";
      }
      if (lastCastSpell !== null && !stageCleared && !gameOver) {
        const rem = Math.max(0, Math.min(1, 1 - (simTimeSec - lastCastTime) / COMBO_WINDOW));
        if (rem > 0) {
          comboPrimerEl.style.display = "block";
          comboPrimerLabelEl.textContent = "連招融合蓄勢：" + (lastCastSpell === 1 ? "火球術" : lastCastSpell === 2 ? "連鎖閃電" : "隕石雨");
          comboPrimerFillEl.style.width = Math.round(rem * 100) + "%";
          return;
        }
      }
      comboPrimerEl.style.display = "none";
    }

    function updateBannerDisplay() {
      const st = STAGES[stageIndex];
      if (gameOver) {
        stageBannerEl.style.display = "block";
        stageBannerEl.classList.add("defeat");
        bannerTitleEl.textContent = "秘法護盾破碎";
        bannerSubEl.textContent = "倒在 " + st.title + "（總擊殺 " + totalKills + "）";
        bannerActionsEl.style.display = "flex";
        btnNextStageAttackEl.style.display = "none";
        btnResumePauseEl.style.display = "none";
        btnRetryStageEl.style.display = "inline-block";
        btnRestartAllEl.style.display = "inline-block";
      } else if (paused) {
        stageBannerEl.style.display = "block";
        stageBannerEl.classList.remove("defeat");
        bannerTitleEl.textContent = "遊戲已暫停";
        bannerSubEl.textContent = "按 [Space] / [P] 或點擊下方按鈕繼續戰鬥";
        bannerActionsEl.style.display = "flex";
        btnNextStageAttackEl.style.display = "none";
        btnResumePauseEl.style.display = "inline-block";
        btnRetryStageEl.style.display = "inline-block";
        btnRestartAllEl.style.display = "none";
      } else if (campaignComplete) {
        stageBannerEl.style.display = "block";
        stageBannerEl.classList.remove("defeat");
        bannerTitleEl.textContent = "全 8 關深淵征討制霸！";
        bannerSubEl.textContent = "終焉深淵魔王已殞落 · 累積擊殺 " + totalKills + " 隻魔物";
        bannerActionsEl.style.display = "flex";
        btnNextStageAttackEl.style.display = "none";
        btnResumePauseEl.style.display = "none";
        btnRetryStageEl.style.display = "none";
        btnRestartAllEl.style.display = "inline-block";
      } else if (stageCleared) {
        stageBannerEl.style.display = "block";
        stageBannerEl.classList.remove("defeat");
        bannerTitleEl.textContent = st.title + " 全魔物已殲滅！";
        bannerSubEl.textContent = "已自動停止下一關攻擊，準備好後請清空死亡光錐並開啟下一波攻勢";
        bannerActionsEl.style.display = "flex";
        btnNextStageAttackEl.style.display = "inline-block";
        btnResumePauseEl.style.display = "none";
        btnRetryStageEl.style.display = "none";
        btnRestartAllEl.style.display = "none";
      } else {
        stageBannerEl.style.display = "none";
      }
    }

    function setPaused(nextPaused) {
      paused = Boolean(nextPaused);
      if (paused) isPointerDown = false;
      pauseToggleBtn.classList.toggle("active", paused);
      iconPauseEl.style.display = paused ? "none" : "block";
      iconPlayEl.style.display = paused ? "block" : "none";
      pauseLabelEl.textContent = paused ? "繼續" : "暫停";
      updateBannerDisplay();
    }

    function spawnSingleMonsterWithEffect(sx, sz, kind, stageNum) {
      createMonster(sx, sz, kind, stageNum);
      const isBoss = kind === "boss";
      for (let p = 0; p < (isBoss ? 24 : 12); p++) {
        glowParticles.emit({
          x: sx + (Math.random() - 0.5) * (isBoss ? 1.5 : 0.7),
          y: 0.25 + Math.random() * (isBoss ? 2.0 : 0.8),
          z: sz + (Math.random() - 0.5) * (isBoss ? 1.5 : 0.7),
          vx: (Math.random() - 0.5) * 2.5,
          vy: 1.8 + Math.random() * 3.0,
          vz: (Math.random() - 0.5) * 2.5,
          life: 0.5, startSize: isBoss ? 1.3 : 0.9, endSize: 0.05,
          c1: isBoss ? [1.0, 0.3, 0.45] : [0.25, 0.95, 0.55],
          c2: isBoss ? [0.7, 0.1, 0.95] : [0.65, 0.25, 0.95], shape: 1
        });
      }
    }

    function clearAllLootDrops(withBurst) {
      for (let i = lootDrops.length - 1; i >= 0; i--) {
        const drop = lootDrops[i];
        if (withBurst) {
          const p = drop.root.position;
          for (let k = 0; k < 8; k++) {
            const a = Math.random() * Math.PI * 2;
            const s = 1.2 + Math.random() * 2.8;
            glowParticles.emit({
              x: p.x + (Math.random() - 0.5) * 0.35,
              y: 0.4 + Math.random() * 1.4,
              z: p.z + (Math.random() - 0.5) * 0.35,
              vx: Math.cos(a) * s, vy: 2.8 + Math.random() * 4.2, vz: Math.sin(a) * s,
              life: 0.42, startSize: 0.72, endSize: 0.04,
              c1: [1.0, 0.9, 0.45], c2: [0.45, 0.85, 1.0], shape: 1
            });
          }
        }
        scene.remove(drop.root);
        drop.beam.geometry.dispose();
        drop.ring.geometry.dispose();
        drop.mats.forEach(mat => mat.dispose());
      }
      lootDrops.length = 0;
    }

    function clearScorchZones() {
      for (let i = scorchZones.length - 1; i >= 0; i--) {
        const z = scorchZones[i];
        scene.remove(z.mesh);
        z.mesh.geometry.dispose();
        z.mat.dispose();
        lightPool.releasePersistent(z.craterLight);
      }
      scorchZones.length = 0;
    }

    function startStage(nextIdx, restoreFullHp) {
      setPaused(false);
      stageIndex = Math.max(0, Math.min(STAGES.length - 1, nextIdx));
      stageCleared = false;
      campaignComplete = false;
      gameOver = false;
      hitStopHoldTimer = 0;
      hitStopRecoverTimer = 0;
      timeScale = 1.0;

      if (restoreFullHp) {
        wizardHp = wizardMaxHp;
        clearAllLootDrops(false);
        clearScorchZones();
      } else {
        wizardHp = Math.min(wizardMaxHp, wizardHp + 35);
      }

      for (let i = monsters.length - 1; i >= 0; i--) disposeMonster(monsters[i]);
      monsters.length = 0;

      for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
        scene.remove(activeEnemyBolts[i].mesh);
        activeEnemyBolts[i].mat.dispose();
      }
      activeEnemyBolts.length = 0;

      const stage = STAGES[stageIndex];
      const spawnList = [];
      for (const wave of stage.waves) {
        for (let c = 0; c < wave.count; c++) spawnList.push(wave.kind);
      }

      sfx.playSpawn();
      const total = spawnList.length;
      spawnList.forEach((kind, idx) => {
        if (kind === "boss") {
          const bp = new THREE.Vector3(0, 0, -10.5);
          spawnShockwave(bp, 0xff2e4c, 6.2, 0.55);
          spawnSingleMonsterWithEffect(bp.x, bp.z, "boss", stage.id);
        } else {
          const arcSpan = Math.PI * 1.35;
          const angle = -Math.PI / 2 + (idx / Math.max(1, total - 1) - 0.5) * arcSpan + (Math.random() - 0.5) * 0.2;
          const radius = 8.5 + (idx % 3) * 2.1 + Math.random() * 1.4;
          const sx = THREE.MathUtils.clamp(Math.cos(angle) * radius, -18.5, 18.5);
          const sz = THREE.MathUtils.clamp(Math.sin(angle) * radius, -17.5, 10.5);
          spawnSingleMonsterWithEffect(sx, sz, kind, stage.id);
        }
      });

      updateStageAndWardHud();
      updateBannerDisplay();
    }

    function purgeAllMonstersAndStartNextStage() {
      clearAllLootDrops(true);
      clearScorchZones();

      for (let i = monsters.length - 1; i >= 0; i--) {
        const m = monsters[i];
        const p = m.group.position;
        for (let k = 0; k < 14; k++) {
          const a = Math.random() * Math.PI * 2;
          const s = 2.0 + Math.random() * 4.5;
          glowParticles.emit({
            x: p.x, y: 0.7 + m.hoverHeight + Math.random() * 0.8, z: p.z,
            vx: Math.cos(a) * s, vy: 2.2 + Math.random() * 3.8, vz: Math.sin(a) * s,
            life: 0.45, startSize: 0.85, endSize: 0.04,
            c1: [0.95, 0.78, 0.35], c2: [0.65, 0.32, 1.0], shape: 1
          });
        }
        disposeMonster(m);
      }
      monsters.length = 0;

      for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
        scene.remove(activeEnemyBolts[i].mesh);
        activeEnemyBolts[i].mat.dispose();
      }
      activeEnemyBolts.length = 0;

      spawnShockwave(wizardGroup.position, 0xe5b869, 13.5, 0.48);
      startStage((stageIndex + 1) % STAGES.length, false);
      statLootEl.textContent = lootDrops.length;
    }

    function spawnMonsterPackAt(pos) {
      sfx.playSpawn();
      spawnShockwave(pos, 0x42e88a, 3.4, 0.38);
      stageCleared = false;
      campaignComplete = false;
      updateBannerDisplay();

      const stage = STAGES[stageIndex];
      const pool = stage.waves.map(w => w.kind).filter(k => k !== "boss");
      const allowed = pool.length > 0 ? pool : ["golem", "hound", "raven"];

      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 + Math.random() * 0.4;
        const radius = i === 0 ? 0.35 : 1.15 + Math.random() * 0.85;
        const sx = THREE.MathUtils.clamp(pos.x + Math.cos(angle) * radius, -19, 19);
        const sz = THREE.MathUtils.clamp(pos.z + Math.sin(angle) * radius, -19, 16);
        spawnSingleMonsterWithEffect(sx, sz, allowed[i % allowed.length], stage.id);
      }
    }

    function damageWizard(amount, hitPos) {
      if (gameOver) return;
      wizardHp = Math.max(0, wizardHp - amount);
      wizardLastHurtTime = simTimeSec;
      wardShieldFlash = 0.85;
      wardShieldMat.color.setHex(wizardHp <= 30 ? 0xff3b58 : 0x47d7ff);
      wardShieldMat.opacity = 0.68;
      cameraTrauma = Math.min(1, cameraTrauma + 0.18);
      sfx.playWizardHurt();

      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 2.0 + Math.random() * 4.5;
        glowParticles.emit({
          x: hitPos.x, y: 1.05 + Math.random() * 0.4, z: hitPos.z,
          vx: Math.cos(a) * s, vy: 1.5 + Math.random() * 3.0, vz: Math.sin(a) * s,
          life: 0.28, startSize: 0.65, endSize: 0.04,
          c1: [0.35, 0.85, 1.0], c2: [1.0, 0.25, 0.45], shape: 1
        });
      }

      if (wizardHp <= 0) {
        gameOver = true;
        stageCleared = false;
        triggerScreenFlash(0.65);
        updateBannerDisplay();
      }
      updateStageAndWardHud();
    }

    function spawnEnemyVoidBolt(sx, sy, sz, angleOffset, damage, colorHex, speed = 11.5) {
      sfx.playEnemyCast();
      const dir = new THREE.Vector3(wizardGroup.position.x - sx, 0, wizardGroup.position.z - sz).normalize();
      if (angleOffset !== 0) {
        const cos = Math.cos(angleOffset);
        const sin = Math.sin(angleOffset);
        const rx = dir.x * cos - dir.z * sin;
        const rz = dir.x * sin + dir.z * cos;
        dir.x = rx; dir.z = rz;
      }
      const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
      const mesh = new THREE.Mesh(enemyBoltGeo, mat);
      mesh.position.set(sx, sy, sz);
      scene.add(mesh);
      activeEnemyBolts.push({
        mesh, mat, pos: new THREE.Vector3(sx, sy, sz),
        vel: new THREE.Vector3(dir.x * speed, 0, dir.z * speed),
        damage, life: 3.0, colorHex, trailAcc: 0
      });
    }

    const gltfLoader = new THREE.GLTFLoader();
    gltfLoader.setCrossOrigin("anonymous");
    gltfLoader.load(WIZARD_GLB_URL, (gltf) => {
      const modelRoot = gltf.scene;
      modelRoot.rotation.y = Math.PI;
      const box = new THREE.Box3().setFromObject(modelRoot);
      const size = new THREE.Vector3();
      box.getSize(size);
      modelRoot.scale.setScalar(size.y > 0.01 ? 2.25 / size.y : 1);
      modelRoot.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(modelRoot);
      modelRoot.position.y -= scaledBox.min.y;

      let rightHandBone = null, rightArmBone = null, rightForeArmBone = null, spineBone = null;
      modelRoot.traverse(obj => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.material && obj.material.isMeshStandardMaterial) {
            const n = (obj.material.name || "").toLowerCase();
            if (n.includes("visor")) {
              obj.material.emissive.setHex(SPELLS[currentSpell].color);
              obj.material.emissiveIntensity = 2.2;
              wizardState.visorMat = obj.material;
            } else {
              obj.material.color.multiply(new THREE.Color(0x8fa0d8));
            }
          }
        }
        const bn = (obj.name || "").toLowerCase();
        if (bn.includes("righthand") && !bn.includes("thumb") && !bn.includes("index") && !bn.includes("middle") && !bn.includes("ring") && !bn.includes("pinky")) rightHandBone = obj;
        else if (bn.endsWith("rightarm")) rightArmBone = obj;
        else if (bn.endsWith("rightforearm")) rightForeArmBone = obj;
        else if (bn.endsWith("spine2") || bn.endsWith("spine1")) spineBone = obj;
      });

      wizardGltfContainer.add(modelRoot);
      wizardGltfContainer.updateMatrixWorld(true);
      if (rightHandBone) {
        const boneScale = new THREE.Vector3();
        rightHandBone.getWorldScale(boneScale);
        const invScale = 1 / Math.max(0.001, boneScale.x);
        const staffHolder = new THREE.Group();
        staffHolder.scale.setScalar(invScale);
        staffHolder.position.set(0, 0.02 * invScale, 0.02 * invScale);
        staffHolder.rotation.set(Math.PI * 0.42, 0, -0.15);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 1.85, 8), new THREE.MeshStandardMaterial({ color: 0x3f2616, roughness: 0.72, metalness: 0.25 }));
        pole.position.y = 0.45; pole.castShadow = true;
        const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.042, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.28, metalness: 0.85 }));
        ferrule.position.y = 1.38;
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), staffCrystalMat);
        crystal.position.y = 1.6;
        staffHolder.add(pole, ferrule, crystal);
        rightHandBone.add(staffHolder);
        staffCrystal = crystal;
      }

      const mixer = new THREE.AnimationMixer(modelRoot);
      const idleClip = THREE.AnimationClip.findByName(gltf.animations, "Idle") || gltf.animations[0];
      const castClip = THREE.AnimationClip.findByName(gltf.animations, "Run") || THREE.AnimationClip.findByName(gltf.animations, "Walk") || idleClip;
      const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
      const castAction = castClip ? mixer.clipAction(castClip) : null;
      if (idleAction) idleAction.reset().setEffectiveWeight(1).play();
      if (castAction && castAction !== idleAction) castAction.timeScale = 1.45;

      wizardFallback.visible = false;
      wizardState.mixer = mixer;
      wizardState.idleAction = idleAction;
      wizardState.castAction = castAction;
      wizardState.rightArmBone = rightArmBone;
      wizardState.rightForeArmBone = rightForeArmBone;
      wizardState.spineBone = spineBone;
      wizardState.usingGltf = true;
    });

    function buildTemplate(gltf) {
      let hasSkinnedMesh = false;
      gltf.scene.traverse(o => { if (o.isSkinnedMesh) hasSkinnedMesh = true; });
      return { scene: gltf.scene, animations: gltf.animations, hasSkinnedMesh };
    }

    gltfLoader.load(MONSTER_GOLEM_GLB_URL, (gltf) => {
      const tpl = buildTemplate(gltf);
      monsterTemplates.golem = tpl;
      monsterTemplates.boss = tpl;
      for (const m of monsters) if ((m.kind === "golem" || m.kind === "boss") && !m.usingGltf) populateMonsterGltfVisual(m, tpl);
    });
    gltfLoader.load(MONSTER_HOUND_GLB_URL, (gltf) => {
      const tpl = buildTemplate(gltf);
      monsterTemplates.hound = tpl;
      for (const m of monsters) if (m.kind === "hound" && !m.usingGltf) populateMonsterGltfVisual(m, tpl);
    });
    gltfLoader.load(MONSTER_RAVEN_GLB_URL, (gltf) => {
      const tpl = buildTemplate(gltf);
      monsterTemplates.raven = tpl;
      for (const m of monsters) if (m.kind === "raven" && !m.usingGltf) populateMonsterGltfVisual(m, tpl);
    });
    gltfLoader.load(MONSTER_CHARGER_GLB_URL, (gltf) => {
      const tpl = buildTemplate(gltf);
      monsterTemplates.charger = tpl;
      for (const m of monsters) if (m.kind === "charger" && !m.usingGltf) populateMonsterGltfVisual(m, tpl);
    });

    const pixelCubeGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const LOOT_TYPES = [
      {
        beamColor: 0xffaa22,
        palette: { A: 0xffd24d, B: 0xff5a1a, C: 0x5c3622, D: 0xfff4b8 },
        grid: ["........DD",".......DDA","......DDAB",".....DDAB.","....DDAB..",".AA.DAB...","..AADB....","..CCAA....",".CC..A....","CC........"]
      },
      {
        beamColor: 0x47d7ff,
        palette: { A: 0x47d7ff, B: 0xd9f8ff, C: 0x6e472b, D: 0xb967ff },
        grid: [".......BBB","......BADA","......BAAB",".....CCBB.","....CC....","...CC.....","..CC......",".CC.......","CC........"]
      },
      {
        beamColor: 0xff2e4c,
        palette: { A: 0xff3b58, B: 0xd6d8e0, C: 0x543828, D: 0xffb3be },
        grid: [".....AAA..","....ADDBA.","...ADDBBBA","....CCBBBA","...CC..AA.","..CC......",".CC.......","CC........"]
      },
      {
        beamColor: 0xc958ff,
        palette: { A: 0xf0c14b, B: 0x7d3cff, C: 0xd8b4ff, D: 0x2d1b4e },
        grid: [".AAAAAAAA.","ABBBBBBBBA","ABCCCCCCBA","ABCBBBBCCA","ABCBDDDBCA","ABBBBBBBBA",".ABBBBBBA.","..ABBBBA..","...AAAA..."]
      }
    ];

    function spawnPixelWeaponDrop(pos) {
      sfx.playLootDrop();
      const spec = LOOT_TYPES[Math.floor(Math.random() * LOOT_TYPES.length)];
      const root = new THREE.Group();
      root.position.set(pos.x, 0.7, pos.z);
      const weaponMesh = new THREE.Group();
      const rows = spec.grid.length;
      const cols = spec.grid[0].length;
      const matCache = {};
      for (const key of Object.keys(spec.palette)) {
        matCache[key] = new THREE.MeshStandardMaterial({
          color: spec.palette[key], emissive: spec.palette[key], emissiveIntensity: 0.75, roughness: 0.25, metalness: 0.45
        });
      }
      const step = 0.11;
      for (let r = 0; r < rows; r++) {
        const line = spec.grid[r];
        for (let c = 0; c < line.length; c++) {
          const ch = line[c];
          if (ch === "." || !matCache[ch]) continue;
          const cube = new THREE.Mesh(pixelCubeGeo, matCache[ch]);
          cube.position.set((c - cols * 0.5) * step, (rows * 0.5 - r) * step, 0);
          cube.castShadow = true;
          weaponMesh.add(cube);
        }
      }
      weaponMesh.rotation.z = 0.18;
      root.add(weaponMesh);

      const beamMat = new THREE.MeshBasicMaterial({
        color: spec.beamColor, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.42, 3.4, 12, 1, true), beamMat);
      beam.position.y = 1.15;
      root.add(beam);

      const ringMat = new THREE.MeshBasicMaterial({
        color: spec.beamColor, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.52, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.58;
      root.add(ring);

      scene.add(root);
      const angle = Math.random() * Math.PI * 2;
      const popSpd = 1.6 + Math.random() * 2.2;
      lootDrops.push({
        root, weaponMesh, beam, ring, beamColor: spec.beamColor,
        vx: Math.cos(angle) * popSpd, vy: 6.5 + Math.random() * 2.5, vz: Math.sin(angle) * popSpd,
        landed: false, age: 0, mats: [...Object.values(matCache), beamMat, ringMat]
      });

      if (lootDrops.length > 30) {
        const old = lootDrops.shift();
        scene.remove(old.root);
        old.beam.geometry.dispose();
        old.ring.geometry.dispose();
        old.mats.forEach(m => m.dispose());
      }
    }

    function damageMonstersInRadius(pos, radius, damage, knockbackForce) {
      let hitCount = 0;
      for (let i = monsters.length - 1; i >= 0; i--) {
        const m = monsters[i];
        const dx = m.group.position.x - pos.x;
        const dz = m.group.position.z - pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= radius) {
          hitCount++;
          m.hp -= damage;
          m.hitFlash = 1.0;
          for (const rec of m.materials) {
            rec.mat.transparent = true;
            rec.mat.opacity = 0.62;
            rec.mat.color.copy(whiteColor);
            rec.mat.emissive.copy(whiteColor);
            rec.mat.emissiveIntensity = 4.2;
          }

          // 受擊瞬間短暫震動 (shake)，微調 group.position x 與 z 軸座標強化打擊感
          m.shake = 1.0;
          m.group.position.x -= m.shakeOffsetX;
          m.group.position.z -= m.shakeOffsetZ;
          m.shakeOffsetX = (Math.random() - 0.5) * 0.34;
          m.shakeOffsetZ = (Math.random() - 0.5) * 0.34;
          m.group.position.x += m.shakeOffsetX;
          m.group.position.z += m.shakeOffsetZ;

          // 暫時降低移動速度 0.5 秒並開啟半透明淺藍色緩速 Shader 覆蓋層
          m.slowTimer = 0.5;
          m.speed = m.baseSpeed * 0.25;
          m.slowOverlayMesh.visible = true;
          m.slowOverlayMat.uniforms.uSlowAlpha.value = 1.0;

          sfx.playSpiderHit();
          const kbScale = m.kind === "boss" ? 0.35 : 1.0;
          const nx = dist > 0.01 ? dx / dist : (Math.random() - 0.5);
          const nz = dist > 0.01 ? dz / dist : (Math.random() - 0.5);
          m.vx += nx * knockbackForce * kbScale;
          m.vz += nz * knockbackForce * kbScale;

          const ratio = Math.max(0.001, m.hp / m.maxHp);
          m.hpFillMat.uniforms.uRatio.value = ratio;

          for (let k = 0; k < 10; k++) {
            const a = Math.random() * Math.PI * 2;
            const s = 2 + Math.random() * 4.5;
            glowParticles.emit({
              x: m.group.position.x, y: 1.0 + m.hoverHeight + Math.random() * 0.6, z: m.group.position.z,
              vx: Math.cos(a) * s, vy: 2 + Math.random() * 4, vz: Math.sin(a) * s,
              gravity: -12, life: 0.35, startSize: 0.75, endSize: 0.05,
              c1: [0.45, 0.85, 1.0], c2: [1.0, 0.45, 0.25], shape: 1
            });
          }

          if (m.hp <= 0) {
            const deadPos = m.group.position.clone();
            totalKills++;
            hitCountEl.textContent = "Kills: " + totalKills;
            addHitCharge(20, deadPos, true);
            sfx.playKillReward();
            const burst = m.kind === "boss" ? 40 : 22;
            for (let b = 0; b < burst; b++) {
              const a = Math.random() * Math.PI * 2;
              const s = 2.5 + Math.random() * (m.kind === "boss" ? 9.5 : 6.5);
              physicalSparks.spawn(
                deadPos.x, 0.8 + m.hoverHeight, deadPos.z,
                Math.cos(a) * s, 4 + Math.random() * 8, Math.sin(a) * s,
                0.55 + Math.random() * 0.35, (m.kind === "boss" ? 1.4 : 1.0) + Math.random() * 0.8,
                b % 3 === 0 ? 0xff2233 : 0x2a2438
              );
            }
            spawnPixelWeaponDrop(deadPos);
            disposeMonster(m);
            monsters.splice(i, 1);
          } else {
            addHitCharge(8, m.group.position, false);
          }
        }
      }
      return hitCount > 0;
    }

    const SPELLS = {
      1: { color: 0xff6a1a, cooldown: 0.16 },
      2: { color: 0x47d7ff, cooldown: 0.22 },
      3: { color: 0xff2e4c, cooldown: 0.34 }
    };

    let currentSpell = 1;
    let spawnMode = false;
    let castCooldown = 0;
    let wizardYaw = Math.PI;
    let wizardRecoil = 0;
    let cameraTrauma = 0;
    let hitCharge = 0;
    let overloadTimer = 0;

    const shockwaves = [];
    const activeFireballs = [];
    const activeBolts = [];
    const activeMeteors = [];
    const scorchZones = [];

    const impactFlashEl = document.getElementById("impact-flash");
    const chargePanelEl = document.getElementById("charge-panel");
    const chargeFillEl = document.getElementById("charge-fill");
    const chargePctEl = document.getElementById("charge-pct");
    const chargeHintEl = document.getElementById("charge-hint");
    const hitCountEl = document.getElementById("hit-count");

    function triggerScreenFlash(alpha = 0.7) {
      impactFlashEl.style.opacity = alpha;
      setTimeout(() => { impactFlashEl.style.opacity = "0"; }, 90);
    }

    function addHitCharge(amount, hitPos, bigOrb = false) {
      if (overloadTimer > 0) return;
      hitCharge = Math.min(100, hitCharge + amount);
      chargeFillEl.style.width = hitCharge.toFixed(0) + "%";
      chargePctEl.textContent = Math.floor(hitCharge) + "%";
      const orbCount = bigOrb ? 10 : 3;
      const toWiz = new THREE.Vector3().subVectors(wizardGroup.position, hitPos);
      for (let i = 0; i < orbCount; i++) {
        glowParticles.emit({
          x: hitPos.x + (Math.random() - 0.5) * 0.6,
          y: 0.5 + Math.random() * 0.8,
          z: hitPos.z + (Math.random() - 0.5) * 0.6,
          vx: toWiz.x * (1.2 + Math.random() * 0.5),
          vy: 2.0 + Math.random() * 2.0,
          vz: toWiz.z * (1.2 + Math.random() * 0.5),
          life: 0.55, startSize: 0.7, endSize: 0.1,
          c1: [0.85, 0.45, 1.0], c2: [1.0, 0.85, 0.5], shape: 1
        });
      }
      if (hitCharge >= 100) {
        overloadTimer = 6.5;
        chargePanelEl.classList.add("overload");
        chargePctEl.textContent = "OVERLOAD!";
        chargeHintEl.textContent = "秘法過載：施法極速強化中";
        sfx.playOverload();
        spawnShockwave(wizardGroup.position.clone().setY(0.25), 0xc958ff, 7.5, 0.45);
      }
    }

    function checkMonolithHits(pos, radius, colorHex) {
      let hitAny = false;
      for (const m of monolithTargets) {
        if (Math.hypot(m.pos.x - pos.x, m.pos.z - pos.z) <= radius) {
          hitAny = true;
          m.hitFlash = 1.0;
          m.shake = 1.0;
          m.crystalMat.emissive.setHex(colorHex);
          for (let i = 0; i < 12; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 2 + Math.random() * 5;
            glowParticles.emit({
              x: m.pos.x, y: m.pos.y, z: m.pos.z,
              vx: Math.cos(a) * spd, vy: 2 + Math.random() * 5, vz: Math.sin(a) * spd,
              gravity: -10, life: 0.4, startSize: 0.8, endSize: 0.05,
              c1: [1.0, 0.9, 0.6], c2: [0.7, 0.3, 1.0], shape: 1
            });
          }
          addHitCharge(16, m.pos, true);
        }
      }
      return hitAny;
    }

    function spawnShockwave(pos, colorHex, maxRadius, duration) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.0, 32), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, 0.09, pos.z);
      scene.add(mesh);
      shockwaves.push({ mesh, mat, life: duration, maxLife: duration, maxRadius });
    }

    const fireballCoreGeo = new THREE.SphereGeometry(0.32, 12, 12);
    const fireballShellGeo = new THREE.IcosahedronGeometry(0.48, 1);

    function castFireball(startPos, targetPos) {
      sfx.playFireCast();
      const group = new THREE.Group();
      group.position.copy(startPos);
      const core = new THREE.Mesh(fireballCoreGeo, new THREE.MeshBasicMaterial({ color: 0xfff5c0 }));
      const shell = new THREE.Mesh(fireballShellGeo, new THREE.MeshBasicMaterial({
        color: 0xff5a12, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending
      }));
      group.add(core, shell);
      scene.add(group);

      const dir = new THREE.Vector3().subVectors(targetPos, startPos);
      dir.y = 0;
      const dist = Math.max(0.5, dir.length());
      const speed = overloadTimer > 0 ? 28 : 22;
      const travelTime = dist / speed;

      const lightSlot = lightPool.acquirePersistent();
      lightSlot.light.color.setHex(0xff6a1a);
      lightSlot.light.distance = 12;
      lightSlot.light.intensity = 4.5;
      lightSlot.light.position.copy(startPos);

      activeFireballs.push({
        group, shell, startPos: startPos.clone(), targetPos: new THREE.Vector3(targetPos.x, 0.55, targetPos.z),
        elapsed: 0, travelTime, trailAccumulator: 0, lightSlot
      });
    }

    function detonateFireball(pos) {
      sfx.playExplosion(false);
      lightPool.spawnFlash(new THREE.Vector3(pos.x, 1.2, pos.z), 0xff6a1a, 7.5, 16, 0.36);
      spawnShockwave(pos, 0xff7722, 4.4, 0.32);
      cameraTrauma = Math.min(1, cameraTrauma + 0.28);

      const sparkColors = [0xffdd55, 0xff7711, 0xff3300, 0xffaa22];
      for (let i = 0; i < 60; i++) {
        const theta = Math.random() * Math.PI * 2;
        const spd = 4.5 + Math.random() * 11.5;
        physicalSparks.spawn(
          pos.x, 0.4, pos.z, Math.cos(theta) * spd, 4.5 + Math.random() * 10.5, Math.sin(theta) * spd,
          0.55 + Math.random() * 0.45, 0.75 + Math.random() * 0.85, sparkColors[i % sparkColors.length]
        );
      }

      for (let i = 0; i < 48; i++) {
        const theta = Math.random() * Math.PI * 2;
        const spd = 1.5 + Math.random() * 8.5;
        glowParticles.emit({
          x: pos.x + (Math.random() - 0.5) * 0.4, y: 0.35 + Math.random() * 0.5, z: pos.z + (Math.random() - 0.5) * 0.4,
          vx: Math.cos(theta) * spd, vy: 1.5 + Math.random() * 6.0, vz: Math.sin(theta) * spd,
          gravity: -6.0, drag: 0.93, life: 0.32 + Math.random() * 0.25,
          startSize: 1.8 + Math.random() * 1.2, endSize: 0.1,
          c1: [1.0, 0.72, 0.22], c2: [0.88, 0.12, 0.02], shape: 0
        });
      }

      const hitMonsters = damageMonstersInRadius(pos, 3.2, 45, 7.5);
      const hitMono = checkMonolithHits(pos, 3.2, 0xff6a1a);
      if (!hitMonsters && !hitMono) addHitCharge(5, pos, false);
    }

    function createLightningGeometry(segments) {
      const positions = new Float32Array((segments + 1) * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      return geo;
    }

    function updateJaggedBolt(geo, start, end, segments, jitterScale) {
      const arr = geo.attributes.position.array;
      const dir = new THREE.Vector3().subVectors(end, start);
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const envelope = Math.sin(t * Math.PI);
        const j1 = (Math.random() - 0.5) * 2 * jitterScale * envelope;
        const j2 = (Math.random() - 0.5) * 1.2 * jitterScale * envelope;
        arr[i * 3] = start.x + dir.x * t + perp.x * j1;
        arr[i * 3 + 1] = start.y + dir.y * t + j2;
        arr[i * 3 + 2] = start.z + dir.z * t + perp.z * j1;
      }
      geo.attributes.position.needsUpdate = true;
    }

    function spawnLightningBolt(start, end, segments = 22, jitter = 1.05, isBranch = false) {
      const coreGeo = createLightningGeometry(segments);
      const outerGeo = createLightningGeometry(segments);
      const coreMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: isBranch ? 0.8 : 1.0, blending: THREE.AdditiveBlending });
      const outerMat = new THREE.LineBasicMaterial({ color: 0x35b8ff, transparent: true, opacity: isBranch ? 0.65 : 0.9, blending: THREE.AdditiveBlending });
      const coreLine = new THREE.Line(coreGeo, coreMat);
      const outerLine = new THREE.Line(outerGeo, outerMat);
      updateJaggedBolt(coreGeo, start, end, segments, jitter * 0.65);
      updateJaggedBolt(outerGeo, start, end, segments, jitter * 1.25);
      scene.add(coreLine, outerLine);
      activeBolts.push({
        coreLine, outerLine, coreGeo, outerGeo, coreMat, outerMat,
        start: start.clone(), end: end.clone(), segments, jitter,
        life: isBranch ? 0.22 : 0.30, maxLife: isBranch ? 0.22 : 0.30
      });
    }

    function spawnElectricImpact(pos) {
      lightPool.spawnFlash(new THREE.Vector3(pos.x, 1.5, pos.z), 0x47d7ff, 7.0, 15, 0.24);
      spawnShockwave(pos, 0x47d7ff, 3.6, 0.26);
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2 + Math.random() * 0.2;
        const spd = 2.5 + Math.random() * 7.5;
        glowParticles.emit({
          x: pos.x, y: 0.22, z: pos.z,
          vx: Math.cos(a) * spd, vy: i % 3 === 0 ? 5.5 + Math.random() * 5 : 0.5, vz: Math.sin(a) * spd,
          gravity: i % 3 === 0 ? -16 : 0, drag: 0.92, life: 0.26 + Math.random() * 0.16,
          startSize: 0.95, endSize: 0.05, c1: [0.85, 0.98, 1.0], c2: [0.15, 0.65, 1.0], shape: 1
        });
      }
    }

    function castChainLightning(startPos, targetPos) {
      sfx.playLightning();
      cameraTrauma = Math.min(1, cameraTrauma + 0.18);
      const impactPos = new THREE.Vector3(targetPos.x, 0.35, targetPos.z);
      spawnLightningBolt(startPos, impactPos, 24, 1.15, false);

      const midPoint = new THREE.Vector3().lerpVectors(startPos, impactPos, 0.55);
      midPoint.x += (Math.random() - 0.5) * 1.4;
      const forkTarget = new THREE.Vector3(impactPos.x + (Math.random() - 0.5) * 3.5, 0.15, impactPos.z + (Math.random() - 0.5) * 3.5);
      spawnLightningBolt(midPoint, forkTarget, 12, 0.75, true);
      spawnElectricImpact(impactPos);
      damageMonstersInRadius(impactPos, 2.9, 40, 4.0);
      checkMonolithHits(impactPos, 3.0, 0x47d7ff);

      let chained = 0;
      for (let i = monsters.length - 1; i >= 0 && chained < 3; i--) {
        const m = monsters[i];
        const sPos = m.group.position.clone().setY(1.0 + m.hoverHeight);
        const d = Math.hypot(sPos.x - impactPos.x, sPos.z - impactPos.z);
        if (d > 1.0 && d < 8.5) {
          chained++;
          spawnLightningBolt(impactPos, sPos, 15, 0.8, true);
          spawnElectricImpact(sPos);
          damageMonstersInRadius(sPos, 1.35, 34, 3.0);
        }
      }
      for (const m of monolithTargets) {
        if (chained >= 3) break;
        const d = Math.hypot(m.pos.x - impactPos.x, m.pos.z - impactPos.z);
        if (d > 1.2 && d < 8.5) {
          chained++;
          spawnLightningBolt(impactPos, m.pos, 16, 0.85, true);
          spawnElectricImpact(m.pos);
          checkMonolithHits(m.pos, 1.5, 0x47d7ff);
        }
      }
    }

    const scorchShaderVert = \`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    \`;
    const scorchShaderFrag = \`
      uniform float uTime;
      uniform float uFade;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - 0.5;
        float r = length(p);
        if (r > 0.5) discard;
        float angle = atan(p.y, p.x);
        float crack1 = abs(sin(angle * 7.0 + r * 18.0 + sin(r * 12.0)));
        float crack2 = abs(cos(angle * 5.0 - r * 14.0));
        float veins = smoothstep(0.18, 0.0, crack1 * crack2);
        float heatPulse = 0.7 + 0.3 * sin(uTime * 5.0 + r * 8.0);
        float charEdge = smoothstep(0.5, 0.22, r);
        vec3 charred = vec3(0.05, 0.03, 0.03);
        vec3 lava = vec3(1.0, 0.34, 0.05) * heatPulse * 1.6;
        vec3 col = mix(charred, lava, veins * smoothstep(0.45, 0.05, r));
        float alpha = charEdge * uFade * (0.85 + veins * 0.15);
        gl_FragColor = vec4(col, alpha);
      }
    \`;

    function castMeteor(targetPos) {
      sfx.playFireCast();
      const spawnPos = new THREE.Vector3(targetPos.x + (Math.random() - 0.5) * 4.5, 24.0, targetPos.z - 5.5);
      const meteorGroup = new THREE.Group();
      meteorGroup.position.copy(spawnPos);
      const rockMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 2.35, 2.35),
        new THREE.MeshStandardMaterial({ color: 0x3b0b0e, emissive: 0xff2211, emissiveIntensity: 1.5, roughness: 0.7 })
      );
      rockMesh.castShadow = true;
      const glowShell = new THREE.Mesh(
        new THREE.BoxGeometry(2.55, 2.55, 2.55),
        new THREE.MeshBasicMaterial({ color: 0xff3b1f, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending })
      );
      meteorGroup.add(rockMesh, glowShell);
      scene.add(meteorGroup);

      const warnMat = new THREE.MeshBasicMaterial({
        color: 0xff2e4c, transparent: true, opacity: 0.75, side: THREE.DoubleSide, blending: THREE.AdditiveBlending
      });
      const warnRing = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.85, 32), warnMat);
      warnRing.rotation.x = -Math.PI / 2;
      warnRing.position.set(targetPos.x, 0.06, targetPos.z);
      scene.add(warnRing);

      const lightSlot = lightPool.acquirePersistent();
      lightSlot.light.color.setHex(0xff3311);
      lightSlot.light.distance = 18;
      lightSlot.light.intensity = 6.0;
      lightSlot.light.position.copy(spawnPos);

      activeMeteors.push({
        group: meteorGroup, warnRing, warnMat,
        startPos: spawnPos, targetPos: new THREE.Vector3(targetPos.x, 1.0, targetPos.z),
        elapsed: 0, duration: overloadTimer > 0 ? 0.38 : 0.48, lightSlot
      });
    }

    function detonateMeteor(pos) {
      sfx.playExplosion(true);
      cameraTrauma = 1.0;
      triggerScreenFlash(0.85);
      lightPool.spawnFlash(new THREE.Vector3(pos.x, 2.2, pos.z), 0xff3311, 10.0, 22, 0.55);
      spawnShockwave(pos, 0xff3322, 7.6, 0.45);

      for (let i = 0; i < 65; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 14;
        physicalSparks.spawn(
          pos.x, 0.6, pos.z, Math.cos(a) * spd, 6 + Math.random() * 13, Math.sin(a) * spd,
          0.7 + Math.random() * 0.5, 1.1 + Math.random() * 1.1, i % 2 === 0 ? 0xff3b1f : 0xffaa33
        );
      }

      for (let i = 0; i < 55; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 10;
        glowParticles.emit({
          x: pos.x + (Math.random() - 0.5) * 1.2, y: 0.6, z: pos.z + (Math.random() - 0.5) * 1.2,
          vx: Math.cos(a) * spd, vy: 3 + Math.random() * 8, vz: Math.sin(a) * spd,
          gravity: -5, drag: 0.94, life: 0.45 + Math.random() * 0.3,
          startSize: 2.6, endSize: 0.2, c1: [1.0, 0.5, 0.15], c2: [0.65, 0.05, 0.02], shape: 0
        });
      }

      damageMonstersInRadius(pos, 5.2, 110, 12.0);
      checkMonolithHits(pos, 5.2, 0xff2e4c);

      const scorchMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uFade: { value: 1.0 } },
        vertexShader: scorchShaderVert,
        fragmentShader: scorchShaderFrag,
        transparent: true,
        depthWrite: false
      });
      const scorchMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.8), scorchMat);
      scorchMesh.rotation.x = -Math.PI / 2;
      scorchMesh.position.set(pos.x, 0.035, pos.z);
      scene.add(scorchMesh);

      const craterLight = lightPool.acquirePersistent();
      craterLight.light.color.setHex(0xff3d14);
      craterLight.light.distance = 10;
      craterLight.light.intensity = 3.2;
      craterLight.light.position.set(pos.x, 1.0, pos.z);

      scorchZones.push({
        mesh: scorchMesh, mat: scorchMat, pos: new THREE.Vector3(pos.x, 0.1, pos.z),
        life: 7.0, maxLife: 7.0, smokeAcc: 0, craterLight
      });
    }

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(0, 0);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const cursorWorldPos = new THREE.Vector3(0, 0, -6);
    let isPointerDown = false;
    let isOrbiting = false;
    let orbitPointerId = null;
    let lastOrbitX = 0;
    let lastOrbitY = 0;
    let hasPointerMoved = false;
    let lastClientX = 0;
    let lastClientY = 0;

    function updateAimFromClientXY(clientX, clientY) {
      hasPointerMoved = true;
      lastClientX = clientX;
      lastClientY = clientY;
      pointerNDC.x = (clientX / window.innerWidth) * 2 - 1;
      pointerNDC.y = -(clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        hit.x = THREE.MathUtils.clamp(hit.x, -21, 21);
        hit.z = THREE.MathUtils.clamp(hit.z, -21, 21);
        hit.y = 0;
        cursorWorldPos.copy(hit);
        reticleMesh.position.set(hit.x, 0.05, hit.z);
      }
    }

    function triggerSpellFusion(firstSpell, secondSpell, targetPos) {
      const pairKey = [firstSpell, secondSpell].sort((a, b) => a - b).join("+");
      sfx.playFusion(pairKey);
      const impact = new THREE.Vector3(targetPos.x, 0.4, targetPos.z);

      projVec.copy(impact).project(camera);
      const epicX = THREE.MathUtils.clamp(projVec.x, -0.82, 0.82);
      const epicY = THREE.MathUtils.clamp(projVec.y, -0.82, 0.82);

      if (pairKey === "1+2") {
        triggerCastMagicCircle(0xff7722, 0x47e4ff, 1.2);
        fusionField.trigger(epicX, epicY, 0xff7722, 0x47e4ff, 0.92);
        hitStopHoldTimer = 0.15;
        hitStopRecoverTimer = HIT_STOP_RECOVERY_DUR;
        timeScale = 0.0;

        fusionBannerEl.style.borderColor = "#ffb84d";
        fusionTitleEl.style.color = "#ffb84d";
        fusionTitleEl.textContent = "融合連招 · 烈焰雷暴";
        fusionBaseSubText = "火雷等離子爆震 (+90 疊加傷害)";
        fusionBannerTimer = 2.1;

        lightPool.spawnFlash(new THREE.Vector3(impact.x, 1.8, impact.z), 0xffaa33, 9.5, 20, 0.45);
        spawnShockwave(impact, 0xff7722, 6.8, 0.38);
        spawnShockwave(impact, 0x55eeff, 8.2, 0.44);
        cameraTrauma = Math.min(1, cameraTrauma + 0.45);
        triggerScreenFlash(0.32);

        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.random() * 0.35;
          const r = 3.2 + Math.random() * 2.2;
          spawnLightningBolt(impact, new THREE.Vector3(impact.x + Math.cos(a) * r, 0.25, impact.z + Math.sin(a) * r), 14, 0.9, true);
        }
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 4 + Math.random() * 0.4;
          const spd = 3.0 + Math.random() * 10.5;
          const isCyan = i % 2 === 0;
          glowParticles.emit({
            x: impact.x + Math.cos(a) * 0.35, y: 0.45 + Math.random() * 0.6, z: impact.z + Math.sin(a) * 0.35,
            vx: Math.cos(a) * spd - Math.sin(a) * 2.4, vy: 2.2 + Math.random() * 6.5, vz: Math.sin(a) * spd + Math.cos(a) * 2.4,
            gravity: -6.5, drag: 0.93, life: 0.42 + Math.random() * 0.28, startSize: 1.65 + Math.random() * 0.95, endSize: 0.08,
            c1: isCyan ? [0.45, 0.95, 1.0] : [1.0, 0.82, 0.25], c2: isCyan ? [0.15, 0.55, 1.0] : [1.0, 0.2, 0.05], shape: isCyan ? 1 : 0
          });
        }
        for (let i = 0; i < 36; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 4.0 + Math.random() * 12.0;
          physicalSparks.spawn(impact.x, 0.55, impact.z, Math.cos(a) * spd, 5.0 + Math.random() * 9.0, Math.sin(a) * spd, 0.55 + Math.random() * 0.35, 0.9 + Math.random() * 0.7, i % 2 === 0 ? 0xff9922 : 0x66ebff);
        }
        damageMonstersInRadius(impact, 5.2, 90, 11.0);
        checkMonolithHits(impact, 5.2, 0xffaa33);
        addHitCharge(12, impact, true);
      } else if (pairKey === "2+3") {
        triggerCastMagicCircle(0x47d7ff, 0xc958ff, 1.25);
        fusionField.trigger(epicX, epicY, 0x47d7ff, 0xb86bff, 0.98);
        hitStopHoldTimer = 0.18;
        hitStopRecoverTimer = HIT_STOP_RECOVERY_DUR;
        timeScale = 0.0;

        fusionBannerEl.style.borderColor = "#8ee6ff";
        fusionTitleEl.style.color = "#8ee6ff";
        fusionTitleEl.textContent = "融合連招 · 天雷隕滅";
        fusionBaseSubText = "天穹雷柱審判轟擊 (+110 疊加傷害)";
        fusionBannerTimer = 2.1;

        lightPool.spawnFlash(new THREE.Vector3(impact.x, 2.5, impact.z), 0x88ccff, 11.0, 24, 0.52);
        spawnShockwave(impact, 0x8d52ff, 8.5, 0.46);
        spawnShockwave(impact, 0x47d7ff, 6.2, 0.36);
        cameraTrauma = Math.min(1, cameraTrauma + 0.65);
        triggerScreenFlash(0.45);

        for (let p = 0; p < 4; p++) {
          const a = (p / 4) * Math.PI * 2 + Math.random() * 0.5;
          const offR = p === 0 ? 0 : 1.7;
          const gnd = new THREE.Vector3(impact.x + Math.cos(a) * offR, 0.2, impact.z + Math.sin(a) * offR);
          const sky = new THREE.Vector3(gnd.x + (Math.random() - 0.5) * 1.4, 24.0, gnd.z + (Math.random() - 0.5) * 1.4);
          spawnLightningBolt(sky, gnd, 26, 1.35, false);
        }
        for (let i = 0; i < 85; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 2.5 + Math.random() * 12.5;
          const isViolet = i % 3 === 0;
          glowParticles.emit({
            x: impact.x + (Math.random() - 0.5) * 0.9, y: 0.4 + Math.random() * 3.2, z: impact.z + (Math.random() - 0.5) * 0.9,
            vx: Math.cos(a) * spd, vy: 3.5 + Math.random() * 9.5, vz: Math.sin(a) * spd,
            gravity: -9.5, drag: 0.93, life: 0.38 + Math.random() * 0.28, startSize: 1.55 + Math.random() * 0.85, endSize: 0.06,
            c1: isViolet ? [0.78, 0.42, 1.0] : [0.75, 0.98, 1.0], c2: isViolet ? [0.35, 0.08, 0.95] : [0.15, 0.65, 1.0], shape: 1
          });
        }
        for (let i = 0; i < 40; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 4.5 + Math.random() * 13.0;
          physicalSparks.spawn(impact.x, 0.6, impact.z, Math.cos(a) * spd, 6.0 + Math.random() * 11.0, Math.sin(a) * spd, 0.6 + Math.random() * 0.4, 0.95 + Math.random() * 0.8, i % 2 === 0 ? 0x6be4ff : 0xc958ff);
        }
        damageMonstersInRadius(impact, 5.8, 110, 12.5);
        checkMonolithHits(impact, 5.8, 0x8d52ff);
        addHitCharge(14, impact, true);
      } else {
        triggerCastMagicCircle(0xff2e4c, 0xffd866, 1.3);
        fusionField.trigger(epicX, epicY, 0xffd866, 0xff2e4c, 1.02);
        hitStopHoldTimer = 0.18;
        hitStopRecoverTimer = HIT_STOP_RECOVERY_DUR;
        timeScale = 0.0;

        fusionBannerEl.style.borderColor = "#ff5a36";
        fusionTitleEl.style.color = "#ff5a36";
        fusionTitleEl.textContent = "融合連招 · 煉獄星爆";
        fusionBaseSubText = "熔岩星環二次連鎖大爆發 (+125 疊加傷害)";
        fusionBannerTimer = 2.1;

        lightPool.spawnFlash(new THREE.Vector3(impact.x, 2.4, impact.z), 0xff4411, 12.0, 26, 0.58);
        spawnShockwave(impact, 0xff2e4c, 9.0, 0.48);
        spawnShockwave(impact, 0xffbb33, 6.5, 0.36);
        cameraTrauma = Math.min(1, cameraTrauma + 0.75);
        triggerScreenFlash(0.55);

        for (let i = 0; i < 95; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 3.0 + Math.random() * 13.5;
          glowParticles.emit({
            x: impact.x + (Math.random() - 0.5) * 1.1, y: 0.4 + Math.random() * 1.2, z: impact.z + (Math.random() - 0.5) * 1.1,
            vx: Math.cos(a) * spd, vy: 4.5 + Math.random() * 10.5, vz: Math.sin(a) * spd,
            gravity: -8.0, drag: 0.94, life: 0.48 + Math.random() * 0.35, startSize: 2.35 + Math.random() * 1.1, endSize: 0.14,
            c1: [1.0, 0.94, 0.62], c2: [0.95, 0.12, 0.03], shape: 0
          });
        }
        for (let s = 0; s < 18; s++) {
          const a = (s / 18) * Math.PI * 2;
          smokeParticles.emit({
            x: impact.x + Math.cos(a) * 1.6, y: 0.4, z: impact.z + Math.sin(a) * 1.6,
            vx: Math.cos(a) * 3.5, vy: 2.5 + Math.random() * 3.0, vz: Math.sin(a) * 3.5,
            drag: 0.97, life: 1.0 + Math.random() * 0.5, startSize: 2.0, endSize: 5.0, alpha: 0.58,
            c1: [0.16, 0.08, 0.06], c2: [0.03, 0.02, 0.03], shape: Math.random()
          });
        }
        for (let i = 0; i < 45; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 5.0 + Math.random() * 14.0;
          physicalSparks.spawn(impact.x, 0.65, impact.z, Math.cos(a) * spd, 6.5 + Math.random() * 12.0, Math.sin(a) * spd, 0.65 + Math.random() * 0.45, 1.15 + Math.random() * 0.9, i % 2 === 0 ? 0xffdd55 : 0xff3311);
        }
        damageMonstersInRadius(impact, 6.2, 125, 13.5);
        checkMonolithHits(impact, 6.2, 0xff5a36);
        addHitCharge(16, impact, true);
      }
    }

    function executeCast() {
      if (paused || gameOver || castCooldown > 0) return;
      const dx = cursorWorldPos.x - wizardGroup.position.x;
      const dz = cursorWorldPos.z - wizardGroup.position.z;
      wizardYaw = Math.atan2(dx, dz);
      wizardGroup.rotation.y = wizardYaw;
      wizardGroup.updateMatrixWorld();
      staffCrystal.getWorldPosition(staffTipWorld);
      wizardRecoil = 1.0;
      wizardState.castAnimTimer = 0.36;
      if (wizardState.usingGltf && wizardState.castAction && wizardState.idleAction && wizardState.activeAnim !== "cast" && wizardState.castAction !== wizardState.idleAction) {
        wizardState.idleAction.fadeOut(0.08);
        wizardState.castAction.reset().fadeIn(0.08).play();
        wizardState.activeAnim = "cast";
      }

      const spellData = SPELLS[currentSpell];
      castCooldown = overloadTimer > 0 ? spellData.cooldown * 0.55 : spellData.cooldown;
      if (currentSpell === 1) castFireball(staffTipWorld, cursorWorldPos);
      else if (currentSpell === 2) castChainLightning(staffTipWorld, cursorWorldPos);
      else if (currentSpell === 3) {
        triggerCastMagicCircle(0xff2e4c, 0xffbb44, 0.9);
        castMeteor(cursorWorldPos);
      }

      if (overloadTimer > 0 && currentSpell !== 3) {
        triggerCastMagicCircle(spellData.color, 0xc958ff, 0.55);
      }

      if (lastCastSpell !== null && lastCastSpell !== currentSpell && simTimeSec - lastCastTime <= COMBO_WINDOW) {
        triggerSpellFusion(lastCastSpell, currentSpell, cursorWorldPos);
        lastCastSpell = null;
        lastCastTime = -10;
      } else {
        lastCastSpell = currentSpell;
        lastCastTime = simTimeSec;
      }
      updateComboAndFusionHud();
    }

    const spawnModeBtn = document.getElementById("spawn-mode-btn");
    const spawnModeTag = document.getElementById("spawn-mode-tag");

    function updateReticleAppearance() {
      if (spawnMode) {
        reticleMat.uniforms.uColor.value.setHex(0x42e88a);
        reticleMesh.scale.setScalar(1.35);
      } else {
        const col = SPELLS[currentSpell].color;
        reticleMat.uniforms.uColor.value.setHex(col);
        reticleMesh.scale.setScalar(currentSpell === 3 ? 1.55 : currentSpell === 2 ? 0.95 : 1.05);
      }
    }

    function selectSpell(num) {
      if (!SPELLS[num]) return;
      currentSpell = num;
      spawnMode = false;
      spawnModeBtn.classList.remove("active");
      spawnModeTag.textContent = "按 E 或點此切換";
      document.querySelectorAll(".spell-slot[data-spell]").forEach(el => {
        el.classList.toggle("active", Number(el.dataset.spell) === num);
      });
      const col = SPELLS[num].color;
      staffCrystalMat.color.setHex(col);
      eyeMat.color.setHex(col);
      if (wizardState.visorMat) wizardState.visorMat.emissive.setHex(col);
      updateReticleAppearance();
    }

    document.getElementById("stage-prev").addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      startStage((stageIndex - 1 + STAGES.length) % STAGES.length, true);
    });
    document.getElementById("stage-next").addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      startStage((stageIndex + 1) % STAGES.length, true);
    });
    document.getElementById("purge-next-btn").addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      purgeAllMonstersAndStartNextStage();
    });
    document.getElementById("dock-purge-next-btn").addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      purgeAllMonstersAndStartNextStage();
    });
    btnNextStageAttackEl.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      purgeAllMonstersAndStartNextStage();
    });
    btnResumePauseEl.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      setPaused(false);
    });
    btnRetryStageEl.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      startStage(stageIndex, true);
    });
    btnRestartAllEl.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      startStage(0, true);
    });

    pauseToggleBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      setPaused(!paused);
    });

    speedSliderEl.addEventListener("pointerdown", (e) => e.stopPropagation());
    speedSliderEl.addEventListener("input", () => {
      monsterSpeedScale = parseFloat(speedSliderEl.value) || 1.0;
      speedValEl.textContent = monsterSpeedScale.toFixed(1) + "×";
    });
    speedValEl.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      monsterSpeedScale = 1.0;
      speedSliderEl.value = "1.0";
      speedValEl.textContent = "1.0×";
    });

    spawnModeBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.ensureContext();
      spawnMode = !spawnMode;
      spawnModeBtn.classList.toggle("active", spawnMode);
      spawnModeTag.textContent = spawnMode ? "左鍵點擊處生成 5 隻" : "按 E 或點此切換";
      updateReticleAppearance();
    });

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space" || e.key === "p" || e.key === "P") {
        e.preventDefault();
        setPaused(!paused);
        return;
      }
      if (e.key === "1") selectSpell(1);
      if (e.key === "2") selectSpell(2);
      if (e.key === "3") selectSpell(3);
      if ((e.key === "e" || e.key === "E") && !paused) {
        sfx.ensureContext();
        spawnMonsterPackAt(cursorWorldPos);
      }
      if (e.key === "m" || e.key === "M") {
        spawnModeBtn.dispatchEvent(new Event("pointerdown"));
      }
    });

    document.querySelectorAll(".spell-slot[data-spell]").forEach(btn => {
      btn.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        sfx.ensureContext();
        selectSpell(Number(btn.dataset.spell));
      });
    });

    const audioBtn = document.getElementById("audio-toggle");
    const iconOn = document.getElementById("icon-sound-on");
    const iconOff = document.getElementById("icon-sound-off");
    audioBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      sfx.muted = !sfx.muted;
      iconOn.style.display = sfx.muted ? "none" : "block";
      iconOff.style.display = sfx.muted ? "block" : "none";
    });

    canvas.addEventListener("pointermove", (e) => {
      if (isOrbiting && (orbitPointerId === null || e.pointerId === orbitPointerId)) {
        const dx = e.clientX - lastOrbitX;
        const dy = e.clientY - lastOrbitY;
        lastOrbitX = e.clientX;
        lastOrbitY = e.clientY;
        targetAzimuth -= dx * 0.0075;
        targetPolar = THREE.MathUtils.clamp(targetPolar - dy * 0.0055, 0.22, 1.18);
        return;
      }
      updateAimFromClientXY(e.clientX, e.clientY);
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointerdown", (e) => {
      sfx.ensureContext();
      const wantsOrbit = e.button === 2 || (e.button === 0 && e.shiftKey);
      if (wantsOrbit) {
        e.preventDefault();
        isOrbiting = true;
        isPointerDown = false;
        orbitPointerId = e.pointerId;
        lastOrbitX = e.clientX;
        lastOrbitY = e.clientY;
        canvas.style.cursor = "grabbing";
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        return;
      }
      updateAimFromClientXY(e.clientX, e.clientY);
      if (paused) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      if (spawnMode) {
        spawnMonsterPackAt(cursorWorldPos);
        return;
      }
      isPointerDown = true;
      executeCast();
    });

    function releasePointerAndOrbit(e) {
      if (isOrbiting && (!e || orbitPointerId === null || e.pointerId === orbitPointerId)) {
        isOrbiting = false;
        if (e) { try { canvas.releasePointerCapture(e.pointerId); } catch (err) {} }
        orbitPointerId = null;
        canvas.style.cursor = "crosshair";
      }
      isPointerDown = false;
    }
    canvas.addEventListener("pointercancel", releasePointerAndOrbit);
    window.addEventListener("pointerup", releasePointerAndOrbit);
    window.addEventListener("blur", () => releasePointerAndOrbit(null));
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      targetDistance = THREE.MathUtils.clamp(targetDistance + e.deltaY * 0.018, 10.5, 42.0);
    }, { passive: false });

    window.addEventListener("resize", () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      glowParticles.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      smokeParticles.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      fusionField.setViewport(camera.aspect, renderer.getPixelRatio());
    });

    startStage(0, true);

    let lastTime = performance.now();
    let fpsCounter = 0;
    let fpsTimer = 0;
    let ambientDustTimer = 0;

    const statFpsEl = document.getElementById("stat-fps");
    const statParticlesEl = document.getElementById("stat-particles");
    const statSpidersEl = document.getElementById("stat-spiders");
    const statLootEl = document.getElementById("stat-loot");

    function animate(now) {
      requestAnimationFrame(animate);
      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      fpsCounter++;
      fpsTimer += rawDt;
      if (fpsTimer >= 0.35) {
        statFpsEl.textContent = Math.round(fpsCounter / fpsTimer);
        statParticlesEl.textContent = glowParticles.activeCount + smokeParticles.activeCount;
        statSpidersEl.textContent = monsters.length;
        statLootEl.textContent = lootDrops.length;
        updateStageAndWardHud();
        fpsCounter = 0;
        fpsTimer = 0;
      }

      if (paused) {
        updateCameraPosition(rawDt);
        if (hasPointerMoved && !isOrbiting) updateAimFromClientXY(lastClientX, lastClientY);
        renderer.render(scene, camera);
        return;
      }

      if (hitStopHoldTimer > 0) {
        hitStopHoldTimer = Math.max(0, hitStopHoldTimer - rawDt);
        timeScale = 0.0;
      } else if (hitStopRecoverTimer > 0) {
        hitStopRecoverTimer = Math.max(0, hitStopRecoverTimer - rawDt);
        const rec = 1.0 - hitStopRecoverTimer / HIT_STOP_RECOVERY_DUR;
        timeScale = 0.08 + 0.92 * (rec * rec);
      } else {
        timeScale = 1.0;
      }

      fusionField.update(rawDt);
      if (fusionBannerTimer > 0) fusionBannerTimer = Math.max(0, fusionBannerTimer - rawDt);

      const dt = rawDt * timeScale;
      simTimeSec += dt;
      const elapsedSec = simTimeSec;

      if (lastCastSpell !== null && simTimeSec - lastCastTime > COMBO_WINDOW) lastCastSpell = null;
      updateComboAndFusionHud();

      lightPool.resetFrame();
      reticleMat.uniforms.uTime.value = elapsedSec;

      if (!gameOver) {
        if (castCooldown > 0) castCooldown -= dt;
        if (isPointerDown && !spawnMode && castCooldown <= 0) executeCast();
        if (wizardHp < wizardMaxHp && elapsedSec - wizardLastHurtTime > 2.6) {
          wizardHp = Math.min(wizardMaxHp, wizardHp + dt * 3.5);
        }
      }

      if (!gameOver && wizardHp > 0 && wizardHp < wizardMaxHp * 0.3) {
        const danger = 1.0 - wizardHp / (wizardMaxHp * 0.3);
        const rate = 28 + danger * 64;
        wardCrackAcc += dt * rate;
        while (wardCrackAcc >= 1) {
          wardCrackAcc -= 1;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.random() * Math.PI * 0.85;
          const radius = 0.72 + Math.random() * 0.48;
          const sx = wizardGroup.position.x + Math.cos(theta) * Math.sin(phi) * radius;
          const sy = 0.45 + Math.cos(phi) * 0.65 + Math.random() * 0.75;
          const sz = wizardGroup.position.z + Math.sin(theta) * Math.sin(phi) * radius;
          const outSpd = 0.9 + danger * 2.2 + Math.random() * 1.6;
          glowParticles.emit({
            x: sx, y: sy, z: sz,
            vx: Math.cos(theta) * outSpd + (Math.random() - 0.5) * 0.6,
            vy: 0.7 + Math.random() * 1.9,
            vz: Math.sin(theta) * outSpd + (Math.random() - 0.5) * 0.6,
            gravity: -7.5,
            drag: 0.94,
            life: 0.24 + Math.random() * 0.22,
            startSize: 0.42 + Math.random() * 0.24,
            endSize: 0.02,
            alpha: 0.95,
            c1: [1.0, 1.0, 1.0],
            c2: [0.82, 0.94, 1.0],
            shape: 1
          });
        }
      } else {
        wardCrackAcc = 0;
      }

      if (wardShieldFlash > 0) {
        wardShieldFlash = Math.max(0, wardShieldFlash - dt * 2.8);
        wardShieldMat.opacity = wardShieldFlash * 0.65;
        wardShield.rotation.y += dt * 4.5;
      } else {
        wardShieldMat.opacity = 0;
      }

      if (!gameOver && !stageCleared && !campaignComplete && monsters.length === 0) {
        stageCleared = true;
        for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
          scene.remove(activeEnemyBolts[i].mesh);
          activeEnemyBolts[i].mat.dispose();
        }
        activeEnemyBolts.length = 0;
        sfx.playStageClear();
        if (stageIndex >= STAGES.length - 1) campaignComplete = true;
        updateBannerDisplay();
      }

      if (overloadTimer > 0) {
        overloadTimer -= dt;
        overloadRingMat.opacity = 0.55 + 0.3 * Math.sin(elapsedSec * 12);
        overloadRing.rotation.z += dt * 3.5;
        if (Math.random() < 0.45) {
          const a = Math.random() * Math.PI * 2;
          glowParticles.emit({
            x: wizardGroup.position.x + Math.cos(a) * 1.4, y: 0.3, z: wizardGroup.position.z + Math.sin(a) * 1.4,
            vx: 0, vy: 2.5 + Math.random() * 2, vz: 0,
            life: 0.5, startSize: 0.6, endSize: 0.05, c1: [0.85, 0.45, 1.0], c2: [1.0, 0.8, 0.4], shape: 1
          });
        }
        if (overloadTimer <= 0) {
          overloadTimer = 0;
          hitCharge = 0;
          overloadRingMat.opacity = 0;
          chargePanelEl.classList.remove("overload");
          chargeFillEl.style.width = "0%";
          chargePctEl.textContent = "0%";
          chargeHintEl.textContent = "擊殺魔物掉落 3D 像素裝備";
        }
      }

      if (castCircleBurstTimer > 0) {
        castCircleBurstTimer = Math.max(0, castCircleBurstTimer - rawDt);
        const burstRatio = castCircleBurstTimer / Math.max(0.01, castCircleBurstDur);
        castCircleCharge = Math.max(castCircleCharge, 0.72 + 0.28 * burstRatio);
        castCircleIntensity = dampVal(castCircleIntensity, 0.65 + 0.75 * burstRatio, 12, rawDt);
        if (Math.random() < 0.55) {
          const ra = Math.random() * Math.PI * 2;
          const rr = 2.0 + Math.random() * 0.75;
          glowParticles.emit({
            x: wizardGroup.position.x + Math.cos(ra) * rr,
            y: 0.14,
            z: wizardGroup.position.z + Math.sin(ra) * rr,
            vx: -Math.cos(ra) * 0.55,
            vy: 1.8 + Math.random() * 2.2,
            vz: -Math.sin(ra) * 0.55,
            life: 0.45,
            startSize: 0.52,
            endSize: 0.04,
            c1: [castCircleColorA.r, castCircleColorA.g, castCircleColorA.b],
            c2: [castCircleColorB.r, castCircleColorB.g, castCircleColorB.b],
            shape: 1
          });
        }
      } else {
        const isHighTierSelected = !spawnMode && currentSpell === 3;
        const isComboPrimed = lastCastSpell !== null && !stageCleared && !gameOver;
        const isOverloaded = overloadTimer > 0;
        if (isOverloaded) {
          castCircleColorA.setHex(0xc958ff);
          castCircleColorB.setHex(0xffd584);
          castCircleCharge = dampVal(castCircleCharge, 0.82, 5, rawDt);
          castCircleIntensity = dampVal(castCircleIntensity, 0.85, 6, rawDt);
        } else if (isComboPrimed) {
          castCircleColorA.setHex(SPELLS[lastCastSpell].color);
          castCircleColorB.setHex(0xffe194);
          const comboElapsed = Math.min(1, (simTimeSec - lastCastTime) / COMBO_WINDOW);
          castCircleCharge = dampVal(castCircleCharge, 0.42 + (1 - comboElapsed) * 0.38, 7, rawDt);
          castCircleIntensity = dampVal(castCircleIntensity, 0.72, 7, rawDt);
        } else if (isHighTierSelected && !gameOver) {
          castCircleColorA.setHex(0xff2e4c);
          castCircleColorB.setHex(0xffaa33);
          const holdCharge = isPointerDown ? 0.86 : 0.48;
          castCircleCharge = dampVal(castCircleCharge, holdCharge, 5, rawDt);
          castCircleIntensity = dampVal(castCircleIntensity, isPointerDown ? 0.92 : 0.52, 6, rawDt);
        } else {
          castCircleCharge = dampVal(castCircleCharge, 0, 6, rawDt);
          castCircleIntensity = dampVal(castCircleIntensity, 0, 7, rawDt);
        }
      }

      magicCircleMesh.position.set(wizardGroup.position.x, 0.048, wizardGroup.position.z);
      magicCircleMat.uniforms.uTime.value += rawDt;
      magicCircleMat.uniforms.uCharge.value = castCircleCharge;
      magicCircleMat.uniforms.uIntensity.value = castCircleIntensity;
      magicCircleMat.uniforms.uColorA.value.copy(castCircleColorA);
      magicCircleMat.uniforms.uColorB.value.copy(castCircleColorB);
      magicCircleMesh.scale.setScalar(0.88 + castCircleCharge * 0.24);

      ambientDustTimer += dt * 16;
      while (ambientDustTimer >= 1) {
        ambientDustTimer -= 1;
        glowParticles.emit({
          x: (Math.random() - 0.5) * 32, y: 0.2 + Math.random() * 4.5, z: (Math.random() - 0.5) * 28,
          vx: (Math.random() - 0.5) * 0.6, vy: 0.25 + Math.random() * 0.45, vz: (Math.random() - 0.5) * 0.6,
          life: 2.2 + Math.random() * 1.5, startSize: 0.38, endSize: 0.05, alpha: 0.45,
          c1: [0.45, 0.55, 0.85], c2: [0.25, 0.3, 0.55], shape: 0
        });
      }

      const targetYaw = Math.atan2(cursorWorldPos.x - wizardGroup.position.x, cursorWorldPos.z - wizardGroup.position.z);
      let diff = targetYaw - wizardYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      wizardYaw += diff * Math.min(1, dt * 16);
      wizardGroup.rotation.y = wizardYaw;

      if (wizardRecoil > 0) wizardRecoil = Math.max(0, wizardRecoil - dt * 5.5);
      if (wizardState.castAnimTimer > 0) {
        wizardState.castAnimTimer = Math.max(0, wizardState.castAnimTimer - dt);
        if (wizardState.castAnimTimer === 0 && wizardState.usingGltf && wizardState.activeAnim === "cast" && wizardState.castAction && wizardState.idleAction && wizardState.castAction !== wizardState.idleAction) {
          wizardState.castAction.fadeOut(0.18);
          wizardState.idleAction.reset().fadeIn(0.18).play();
          wizardState.activeAnim = "idle";
        }
      }
      if (wizardState.usingGltf && wizardState.mixer) {
        wizardState.mixer.update(dt);
        const thrust = Math.sin(Math.min(1, wizardRecoil) * Math.PI);
        if (wizardState.rightArmBone) wizardState.rightArmBone.rotation.x -= thrust * 0.75;
        if (wizardState.rightForeArmBone) wizardState.rightForeArmBone.rotation.x -= thrust * 0.55;
        if (wizardState.spineBone) wizardState.spineBone.rotation.x += thrust * 0.16;
        staffCrystal.rotation.y += dt * 3.6;
        staffCrystal.rotation.x += dt * 1.4;
      } else {
        staffPivot.rotation.x = wizardRecoil * 0.42;
        staffCrystal.rotation.y += dt * 3.2;
        staffCrystal.position.y = 1.32 + Math.sin(elapsedSec * 4.0) * 0.07;
      }

      for (const m of monolithTargets) {
        m.crystal.rotation.y += dt * 1.1;
        m.crystal.position.y = m.baseY + Math.sin(elapsedSec * 2.5 + m.phase) * 0.16;
        if (m.hitFlash > 0) {
          m.hitFlash = Math.max(0, m.hitFlash - dt * 4.0);
          m.crystalMat.emissiveIntensity = 0.85 + m.hitFlash * 3.0;
          if (m.hitFlash === 0) m.crystalMat.emissive.setHex(0x5c24b8);
        }
        if (m.shake > 0) {
          m.shake = Math.max(0, m.shake - dt * 5.0);
          m.crystal.position.x = (Math.random() - 0.5) * 0.25 * m.shake;
          m.crystal.position.z = (Math.random() - 0.5) * 0.25 * m.shake;
        } else {
          m.crystal.position.x = 0;
          m.crystal.position.z = 0;
        }
      }

      for (let i = 0; i < monsters.length; i++) {
        const m = monsters[i];
        m.group.position.x -= m.shakeOffsetX;
        m.group.position.z -= m.shakeOffsetZ;

        if (m.slowTimer > 0) {
          m.slowTimer -= dt;
          m.speed = m.baseSpeed * 0.25;
          m.slowOverlayMat.uniforms.uTime.value = elapsedSec;
          m.slowOverlayMat.uniforms.uSlowAlpha.value = Math.min(1, m.slowTimer / 0.5);
          if (m.slowTimer <= 0) {
            m.slowTimer = 0;
            m.speed = m.baseSpeed;
            m.slowOverlayMesh.visible = false;
            m.slowOverlayMat.uniforms.uSlowAlpha.value = 0;
            if (m.hitFlash === 0) {
              for (const rec of m.materials) {
                rec.mat.emissive.copy(rec.origEmissive);
                rec.mat.emissiveIntensity = rec.origEmissiveIntensity;
                rec.mat.color.copy(rec.origColor);
                rec.mat.transparent = rec.origTransparent;
                rec.mat.opacity = rec.origOpacity;
              }
            }
          }
        }

        const effectiveSpeed = m.speed * monsterSpeedScale;
        const dx = wizardGroup.position.x - m.group.position.x;
        const dz = wizardGroup.position.z - m.group.position.z;
        const dist = Math.hypot(dx, dz);
        const isInMeleeRange = dist <= m.attackRange;
        const isRangedOrbit = m.kind === "raven" && dist <= m.attackRange && dist >= 4.2;

        if (!gameOver) {
          if (m.kind === "raven") {
            if (dist > m.attackRange) {
              const inv = 1 / Math.max(0.01, dist);
              m.group.position.x += dx * inv * effectiveSpeed * dt;
              m.group.position.z += dz * inv * effectiveSpeed * dt;
            } else {
              const inv = 1 / Math.max(0.01, dist);
              const tx = -dz * inv;
              const tz = dx * inv;
              const radial = dist < 5.5 ? -0.45 : 0;
              m.group.position.x += (tx * 0.8 + dx * inv * radial) * effectiveSpeed * dt;
              m.group.position.z += (tz * 0.8 + dz * inv * radial) * effectiveSpeed * dt;
            }
            m.attackCooldown -= dt;
            if (m.attackCooldown <= 0 && dist <= 13.5) {
              m.attackCooldown = m.slowTimer > 0 ? 2.8 : 1.95;
              spawnEnemyVoidBolt(m.group.position.x, m.hoverHeight + 0.35, m.group.position.z, 0, m.attackDamage, 0xa54dff, 10.5);
            }
          } else if (m.kind === "boss") {
            if (!isInMeleeRange) {
              const inv = 1 / Math.max(0.01, dist);
              m.group.position.x += dx * inv * effectiveSpeed * dt;
              m.group.position.z += dz * inv * effectiveSpeed * dt;
              m.attackCooldown -= dt;
              if (m.attackCooldown <= 0 && dist <= 16.0) {
                m.attackCooldown = m.slowTimer > 0 ? 3.2 : 2.35;
                [-0.24, 0, 0.24].forEach(off => {
                  spawnEnemyVoidBolt(m.group.position.x, 1.85, m.group.position.z, off, 9, 0xff2e63, 12.0);
                });
              }
            } else {
              const tx = -dz / Math.max(0.01, dist);
              const tz = dx / Math.max(0.01, dist);
              m.group.position.x += tx * effectiveSpeed * 0.3 * dt;
              m.group.position.z += tz * effectiveSpeed * 0.3 * dt;
              m.attackCooldown -= dt;
              if (m.attackCooldown <= 0) {
                m.attackCooldown = 1.25;
                damageWizard(m.attackDamage, new THREE.Vector3(m.group.position.x + (dx / Math.max(0.1, dist)) * 1.1, 1.1, m.group.position.z + (dz / Math.max(0.1, dist)) * 1.1));
              }
            }
          } else {
            if (!isInMeleeRange) {
              const inv = 1 / Math.max(0.01, dist);
              m.group.position.x += dx * inv * effectiveSpeed * dt;
              m.group.position.z += dz * inv * effectiveSpeed * dt;
            } else {
              const tx = -dz / Math.max(0.01, dist);
              const tz = dx / Math.max(0.01, dist);
              m.group.position.x += tx * effectiveSpeed * 0.35 * dt;
              m.group.position.z += tz * effectiveSpeed * 0.35 * dt;
              m.attackCooldown -= dt;
              if (m.attackCooldown <= 0) {
                m.attackCooldown = m.kind === "hound" ? 0.85 : m.kind === "charger" ? 1.1 : 1.05;
                damageWizard(m.attackDamage, new THREE.Vector3(m.group.position.x + (dx / Math.max(0.1, dist)) * 0.9, 1.05, m.group.position.z + (dz / Math.max(0.1, dist)) * 0.9));
              }
            }
          }
        }

        m.group.position.x = THREE.MathUtils.clamp(m.group.position.x + m.vx * dt, -20, 20);
        m.group.position.z = THREE.MathUtils.clamp(m.group.position.z + m.vz * dt, -20, 17);
        const damp = Math.pow(0.86, dt * 60);
        m.vx *= damp;
        m.vz *= damp;

        if (m.shake > 0) {
          m.shake = Math.max(0, m.shake - dt * 6.5);
          const amp = 0.34 * m.shake;
          m.shakeOffsetX = (Math.random() - 0.5) * amp;
          m.shakeOffsetZ = (Math.random() - 0.5) * amp;
          m.group.position.x += m.shakeOffsetX;
          m.group.position.z += m.shakeOffsetZ;
        } else {
          m.shakeOffsetX = 0;
          m.shakeOffsetZ = 0;
        }

        m.bodyPivot.rotation.y = Math.atan2(dx, dz);
        if (m.usingGltf && m.mixer) {
          const desired = (isInMeleeRange || isRangedOrbit) && m.attackAction !== m.walkAction ? "attack" : "walk";
          if (desired !== m.currentAnim) {
            const prevAction = m.currentAnim === "attack" ? m.attackAction : m.walkAction;
            const nextAction = desired === "attack" ? m.attackAction : m.walkAction;
            if (prevAction && nextAction && prevAction !== nextAction) {
              prevAction.fadeOut(0.18);
              nextAction.reset().fadeIn(0.18).play();
            }
            m.currentAnim = desired;
          }
          if (m.walkAction && m.currentAnim === "walk") {
            const baseRate = m.kind === "hound" ? 1.55 : m.kind === "charger" ? 1.35 : 1.25;
            m.walkAction.timeScale = baseRate * (effectiveSpeed / Math.max(0.1, m.baseSpeed));
          }
          if (m.kind === "raven") {
            m.bodyPivot.position.y = m.hoverHeight + Math.sin(elapsedSec * 4.2 + m.phase) * 0.25;
          }
          m.mixer.update(dt);
        } else {
          const sf = effectiveSpeed / Math.max(0.1, m.baseSpeed);
          m.bodyPivot.position.y = m.hoverHeight + Math.abs(Math.sin(elapsedSec * 10 * sf + m.phase)) * 0.08;
          for (const leg of m.legs) {
            leg.hip.rotation.x = Math.sin(elapsedSec * 11 * sf + leg.phase + m.phase) * 0.55;
          }
        }

        if (m.hitFlash > 0) {
          m.hitFlash = Math.max(0, m.hitFlash - dt * 8.5);
          const isSlowed = m.slowTimer > 0;
          for (const rec of m.materials) {
            if (isSlowed) {
              rec.mat.transparent = true;
              rec.mat.opacity = 0.62;
              rec.mat.color.copy(slowBlueColor).lerp(whiteColor, m.hitFlash);
              rec.mat.emissive.copy(slowBlueColor).lerp(whiteColor, m.hitFlash);
              rec.mat.emissiveIntensity = 0.72 + m.hitFlash * 3.4;
            } else {
              rec.mat.transparent = rec.origTransparent;
              rec.mat.opacity = rec.origOpacity;
              rec.mat.color.copy(rec.origColor).lerp(whiteColor, m.hitFlash);
              rec.mat.emissive.copy(whiteColor);
              rec.mat.emissiveIntensity = m.hitFlash * 4.2;
            }
          }
          if (m.hitFlash === 0) {
            for (const rec of m.materials) {
              if (isSlowed) {
                rec.mat.transparent = true;
                rec.mat.opacity = 0.62;
                rec.mat.color.copy(slowBlueColor);
                rec.mat.emissive.copy(slowBlueColor);
                rec.mat.emissiveIntensity = 0.72;
              } else {
                rec.mat.emissive.copy(rec.origEmissive);
                rec.mat.emissiveIntensity = rec.origEmissiveIntensity;
                rec.mat.color.copy(rec.origColor);
                rec.mat.transparent = rec.origTransparent;
                rec.mat.opacity = rec.origOpacity;
              }
            }
          }
        } else if (m.slowTimer > 0) {
          const slowRatio = Math.min(1, m.slowTimer / 0.5);
          for (const rec of m.materials) {
            rec.mat.transparent = true;
            rec.mat.opacity = 0.62 + (rec.origOpacity - 0.62) * (1 - slowRatio) * 0.25;
            rec.mat.color.copy(slowBlueColor);
            rec.mat.emissive.copy(slowBlueColor);
            rec.mat.emissiveIntensity = 0.72 * slowRatio;
          }
        }

        m.hpFillMat.uniforms.uTime.value = elapsedSec;
        m.hpFillMat.uniforms.uHitFlash.value = m.hitFlash;
        m.hpBarGroup.quaternion.copy(camera.quaternion);
      }

      for (let i = activeEnemyBolts.length - 1; i >= 0; i--) {
        const eb = activeEnemyBolts[i];
        eb.life -= dt;
        eb.pos.addScaledVector(eb.vel, dt);
        eb.mesh.position.copy(eb.pos);
        eb.trailAcc += dt * 45;
        while (eb.trailAcc >= 1) {
          eb.trailAcc -= 1;
          const isCrim = eb.colorHex === 0xff2e63;
          glowParticles.emit({
            x: eb.pos.x + (Math.random() - 0.5) * 0.16, y: eb.pos.y + (Math.random() - 0.5) * 0.16, z: eb.pos.z + (Math.random() - 0.5) * 0.16,
            vx: 0, vy: 0.4, vz: 0, life: 0.24, startSize: 0.72, endSize: 0.04,
            c1: isCrim ? [1.0, 0.22, 0.42] : [0.75, 0.35, 1.0], c2: [0.3, 0.05, 0.55], shape: 0
          });
        }
        const dx = eb.pos.x - wizardGroup.position.x;
        const dz = eb.pos.z - wizardGroup.position.z;
        const hitWizard = dx * dx + dz * dz <= 1.25 * 1.25;
        if (hitWizard) damageWizard(eb.damage, eb.pos);
        if (hitWizard || eb.life <= 0) {
          scene.remove(eb.mesh);
          eb.mat.dispose();
          activeEnemyBolts.splice(i, 1);
        }
      }

      for (const drop of lootDrops) {
        drop.age += dt;
        if (!drop.landed) {
          drop.vy -= 22.0 * dt;
          drop.root.position.x += drop.vx * dt;
          drop.root.position.y += drop.vy * dt;
          drop.root.position.z += drop.vz * dt;
          if (drop.root.position.y <= 0.65) {
            drop.root.position.y = 0.65;
            if (Math.abs(drop.vy) > 1.8) {
              drop.vy = Math.abs(drop.vy) * 0.42;
              drop.vx *= 0.6;
              drop.vz *= 0.6;
            } else {
              drop.landed = true;
            }
          }
        } else {
          drop.weaponMesh.position.y = Math.sin(drop.age * 3.2) * 0.14;
          drop.weaponMesh.rotation.y += dt * 1.9;
          drop.ring.scale.setScalar(1 + Math.sin(drop.age * 4) * 0.08);
          if (Math.random() < 0.12) {
            glowParticles.emit({
              x: drop.root.position.x + (Math.random() - 0.5) * 0.5, y: 0.3, z: drop.root.position.z + (Math.random() - 0.5) * 0.5,
              vx: 0, vy: 1.4 + Math.random() * 1.2, vz: 0,
              life: 0.55, startSize: 0.45, endSize: 0.02, c1: [1.0, 0.9, 0.5], c2: [0.5, 0.8, 1.0], shape: 1
            });
          }
        }
      }

      for (let i = activeFireballs.length - 1; i >= 0; i--) {
        const fb = activeFireballs[i];
        fb.elapsed += dt;
        const t = Math.min(1, fb.elapsed / fb.travelTime);
        fb.group.position.lerpVectors(fb.startPos, fb.targetPos, t);
        fb.shell.rotation.x += dt * 12;
        fb.shell.rotation.y += dt * 15;
        fb.lightSlot.light.position.copy(fb.group.position);

        fb.trailAccumulator += dt * 220;
        while (fb.trailAccumulator >= 1) {
          fb.trailAccumulator -= 1;
          const jitterR = 0.26;
          glowParticles.emit({
            x: fb.group.position.x + (Math.random() - 0.5) * jitterR,
            y: fb.group.position.y + (Math.random() - 0.5) * jitterR,
            z: fb.group.position.z + (Math.random() - 0.5) * jitterR,
            vx: (Math.random() - 0.5) * 1.4, vy: 0.6 + Math.random() * 1.6, vz: (Math.random() - 0.5) * 1.4,
            drag: 0.92, life: 0.28 + Math.random() * 0.16,
            startSize: 1.45 + Math.random() * 0.6, endSize: 0.02,
            c1: [1.0, 0.72, 0.18], c2: [0.85, 0.08, 0.02], shape: 0
          });
        }

        let hitMonsterMidFlight = false;
        for (let s = 0; s < monsters.length; s++) {
          const m = monsters[s];
          const dx = fb.group.position.x - m.group.position.x;
          const dz = fb.group.position.z - m.group.position.z;
          const hitRadius = m.kind === "boss" ? 1.85 : 1.3;
          if (dx * dx + dz * dz < hitRadius * hitRadius) {
            hitMonsterMidFlight = true;
            break;
          }
        }

        if (t >= 1 || hitMonsterMidFlight) {
          detonateFireball(fb.group.position);
          scene.remove(fb.group);
          lightPool.releasePersistent(fb.lightSlot);
          activeFireballs.splice(i, 1);
        }
      }

      for (let i = activeBolts.length - 1; i >= 0; i--) {
        const b = activeBolts[i];
        b.life -= dt;
        if (b.life <= 0) {
          scene.remove(b.coreLine, b.outerLine);
          b.coreGeo.dispose(); b.outerGeo.dispose(); b.coreMat.dispose(); b.outerMat.dispose();
          activeBolts.splice(i, 1);
          continue;
        }
        const ratio = b.life / b.maxLife;
        b.coreMat.opacity = ratio;
        b.outerMat.opacity = ratio * 0.85;
        updateJaggedBolt(b.coreGeo, b.start, b.end, b.segments, b.jitter * 0.65);
        updateJaggedBolt(b.outerGeo, b.start, b.end, b.segments, b.jitter * 1.25);
      }

      for (let i = activeMeteors.length - 1; i >= 0; i--) {
        const m = activeMeteors[i];
        m.elapsed += dt;
        const t = Math.min(1, m.elapsed / m.duration);
        const easeIn = t * t * 0.6 + t * 0.4;
        m.group.position.lerpVectors(m.startPos, m.targetPos, easeIn);
        m.group.rotation.x += dt * 7.5;
        m.group.rotation.y += dt * 6.0;
        m.lightSlot.light.position.copy(m.group.position);
        m.warnRing.scale.setScalar(1.15 - t * 0.35);
        m.warnMat.opacity = 0.35 + 0.5 * t;

        for (let k = 0; k < 3; k++) {
          glowParticles.emit({
            x: m.group.position.x + (Math.random() - 0.5) * 1.2,
            y: m.group.position.y + (Math.random() - 0.5) * 1.2,
            z: m.group.position.z + (Math.random() - 0.5) * 1.2,
            vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 2,
            life: 0.36, startSize: 2.5, endSize: 0.2, c1: [1.0, 0.35, 0.1], c2: [0.55, 0.05, 0.02], shape: 0
          });
        }
        smokeParticles.emit({
          x: m.group.position.x + (Math.random() - 0.5) * 1.0,
          y: m.group.position.y + 0.5,
          z: m.group.position.z + (Math.random() - 0.5) * 1.0,
          vx: (Math.random() - 0.5) * 1.5, vy: 1.5 + Math.random() * 2, vz: (Math.random() - 0.5) * 1.5,
          life: 0.75, startSize: 2.2, endSize: 4.5, alpha: 0.55,
          c1: [0.12, 0.1, 0.1], c2: [0.04, 0.04, 0.05], shape: Math.random()
        });

        if (t >= 1) {
          detonateMeteor(m.targetPos);
          scene.remove(m.group, m.warnRing);
          m.warnMat.dispose();
          lightPool.releasePersistent(m.lightSlot);
          activeMeteors.splice(i, 1);
        }
      }

      for (let i = scorchZones.length - 1; i >= 0; i--) {
        const z = scorchZones[i];
        z.life -= dt;
        if (z.life <= 0) {
          scene.remove(z.mesh);
          z.mesh.geometry.dispose(); z.mat.dispose();
          lightPool.releasePersistent(z.craterLight);
          scorchZones.splice(i, 1);
          continue;
        }
        const fade = Math.min(1, z.life / 1.8);
        z.mat.uniforms.uTime.value = elapsedSec;
        z.mat.uniforms.uFade.value = fade;
        z.craterLight.light.intensity = (2.6 + Math.sin(elapsedSec * 14 + i) * 0.8) * fade;
        z.smokeAcc += dt * 28 * fade;
        while (z.smokeAcc >= 1) {
          z.smokeAcc -= 1;
          const r = Math.random() * 2.1;
          const a = Math.random() * Math.PI * 2;
          const sx = z.pos.x + Math.cos(a) * r;
          const sz = z.pos.z + Math.sin(a) * r;
          smokeParticles.emit({
            x: sx, y: 0.25, z: sz,
            vx: (Math.random() - 0.5) * 0.9, vy: 2.0 + Math.random() * 2.2, vz: (Math.random() - 0.5) * 0.9,
            drag: 0.985, life: 1.4 + Math.random() * 0.9,
            startSize: 1.6 + Math.random() * 0.9, endSize: 4.8 + Math.random() * 1.5,
            alpha: 0.62 * fade, c1: [0.09, 0.08, 0.08], c2: [0.02, 0.02, 0.03], shape: Math.random()
          });
          if (Math.random() < 0.45) {
            glowParticles.emit({
              x: sx, y: 0.15, z: sz,
              vx: (Math.random() - 0.5) * 1.4, vy: 2.2 + Math.random() * 3.0, vz: (Math.random() - 0.5) * 1.4,
              life: 0.55 + Math.random() * 0.35, startSize: 0.85, endSize: 0.05,
              c1: [1.0, 0.45, 0.08], c2: [0.8, 0.08, 0.02], shape: 0
            });
          }
        }
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        if (sw.life <= 0) {
          scene.remove(sw.mesh);
          sw.mesh.geometry.dispose(); sw.mat.dispose();
          shockwaves.splice(i, 1);
          continue;
        }
        const p = 1.0 - sw.life / sw.maxLife;
        sw.mesh.scale.setScalar(0.4 + p * sw.maxRadius);
        sw.mat.opacity = (1.0 - p) * 0.85;
      }

      lightPool.update(dt);
      glowParticles.update(dt);
      smokeParticles.update(dt);
      physicalSparks.update(dt);

      if (cameraTrauma > 0) {
        cameraTrauma = Math.max(0, cameraTrauma - rawDt * 2.2);
        const shake = cameraTrauma * cameraTrauma * 0.72;
        updateCameraPosition(
          rawDt,
          (Math.random() * 2 - 1) * shake,
          (Math.random() * 2 - 1) * shake * 0.7,
          (Math.random() * 2 - 1) * shake
        );
      } else {
        updateCameraPosition(rawDt);
      }
      if (hasPointerMoved && !isOrbiting) updateAimFromClientXY(lastClientX, lastClientY);
      renderer.render(scene, camera);
    }

    selectSpell(1);
    requestAnimationFrame(animate);
  })();
  </script>
</body>
</html>`;
