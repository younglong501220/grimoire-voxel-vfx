import { useCallback, useMemo, useState } from "react";
import {
  Bug,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Copy,
  Download,
  FastForward,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap
} from "lucide-react";
import {
  VfxArena,
  type HudTelemetry,
  type SpellId,
  type StageActionCommand
} from "./components/VfxArena";
import { STAGES } from "./vfx/models";
import { SINGLE_FILE_HTML } from "./vfx/singleFileTemplate";
import { SoundFX } from "./vfx/sound";

export default function App() {
  const soundFx = useMemo(() => new SoundFX(), []);
  const [currentSpell, setCurrentSpell] = useState<SpellId>(1);
  const [spawnMode, setSpawnMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [monsterSpeedScale, setMonsterSpeedScale] = useState(1.0);
  const [muted, setMuted] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [impactFlash, setImpactFlash] = useState(0);
  const [spawnNowTrigger, setSpawnNowTrigger] = useState(0);
  const [stageCommand, setStageCommand] = useState<StageActionCommand>({
    type: "restart",
    nonce: 0
  });
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copied, setCopied] = useState(false);

  const [telemetry, setTelemetry] = useState<HudTelemetry>({
    fps: 60,
    particles: 0,
    monsters: 5,
    loot: 0,
    charge: 0,
    overload: false,
    kills: 0,
    modelsReady: false,
    stageIndex: 0,
    totalStages: STAGES.length,
    stageTitle: STAGES[0].title,
    stageSubtitle: STAGES[0].subtitle,
    isBossStage: false,
    stageCleared: false,
    campaignComplete: false,
    wizardHp: 100,
    wizardMaxHp: 100,
    gameOver: false,
    comboSpell: null,
    comboProgress: 0,
    fusionBannerTitle: "",
    fusionBannerSubtitle: "",
    fusionBannerColor: "#e5b869",
    timeScale: 1
  });

  const issueStageCommand = useCallback(
    (type: StageActionCommand["type"], stageIndex?: number) => {
      setPaused(false);
      setStageCommand((prev) => ({
        type,
        stageIndex,
        nonce: prev.nonce + 1
      }));
    },
    []
  );

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => !prev);
  }, []);

  const handleSelectSpell = useCallback((spell: SpellId) => {
    setCurrentSpell(spell);
    setSpawnMode(false);
  }, []);

  const handleToggleSpawnMode = useCallback(() => {
    setSpawnMode((prev) => !prev);
  }, []);

  const handleImpactFlash = useCallback((alpha: number) => {
    setImpactFlash(alpha);
    window.setTimeout(() => setImpactFlash(0), 90);
  }, []);

  const handleToggleAudio = () => {
    const next = !muted;
    soundFx.muted = next;
    setMuted(next);
    if (!next) soundFx.ensureContext();
  };

  const handleCopySingleFile = async () => {
    try {
      await navigator.clipboard.writeText(SINGLE_FILE_HTML);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingleFile = () => {
    const blob = new Blob([SINGLE_FILE_HTML], {
      type: "text/html;charset=utf-8"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "grimoire-voxel-vfx.html";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const wardPct = Math.max(
    0,
    Math.min(100, Math.round((telemetry.wizardHp / telemetry.wizardMaxHp) * 100))
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#06070b] text-[#eae4d7]">
      <VfxArena
        currentSpell={currentSpell}
        spawnMode={spawnMode}
        paused={paused}
        monsterSpeedScale={monsterSpeedScale}
        soundFx={soundFx}
        onSelectSpell={handleSelectSpell}
        onToggleSpawnMode={handleToggleSpawnMode}
        onTogglePause={handleTogglePause}
        onTelemetry={setTelemetry}
        onImpactFlash={handleImpactFlash}
        spawnNowTrigger={spawnNowTrigger}
        stageCommand={stageCommand}
      />

      <div className="vignette-overlay fixed inset-0 pointer-events-none z-[2]" />
      <div
        className="impact-flash-overlay fixed inset-0 pointer-events-none z-[3] transition-opacity duration-75"
        style={{ opacity: impactFlash }}
      />

      {/* Minimal HUD — no backdrop-filter over WebGL, no pulsating dots, unobstructed combat center */}
      <div className="fixed inset-0 pointer-events-none z-10 flex flex-col justify-between p-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex flex-col gap-2">
            <div className="bg-[#0d0f16]/90 border border-[#a8906c]/30 rounded-md px-4 py-2.5 shadow-xl">
              <h1 className="font-display text-xs sm:text-sm font-bold tracking-[0.14em] text-[#e5b869] uppercase">
                Grimoire Voxel VFX
              </h1>
              <div className="mt-1 flex items-center gap-2 text-[11px] font-mono-tabular text-[#928c80]">
                <span>
                  FPS <strong className="text-[#eae4d7]">{telemetry.fps}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Particles{" "}
                  <strong className="text-[#eae4d7]">
                    {telemetry.particles}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Monsters{" "}
                  <strong className="text-[#42e88a]">
                    {telemetry.monsters}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Loot{" "}
                  <strong className="text-[#e5b869]">{telemetry.loot}</strong>
                </span>
                {!telemetry.modelsReady && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#e5b869]">載入 3D 模型中...</span>
                  </>
                )}
              </div>
            </div>

            {/* Stage Indicator & Quick Stage Selector */}
            <div
              className={`pointer-events-auto bg-[#0d0f16]/90 border rounded-md px-3.5 py-2 shadow-xl flex items-center justify-between gap-3 ${
                telemetry.isBossStage
                  ? "border-[#ff2e4c]/55"
                  : "border-[#a8906c]/30"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                      telemetry.isBossStage
                        ? "bg-[#2a0912] border-[#ff2e4c]/60 text-[#ff6f84]"
                        : "bg-[#141722] border-[#a8906c]/35 text-[#e5b869]"
                    }`}
                  >
                    STAGE {telemetry.stageIndex + 1} / {telemetry.totalStages}
                  </span>
                  <span className="text-xs font-semibold text-[#eae4d7] truncate">
                    {telemetry.stageTitle}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-[#928c80] truncate">
                  {telemetry.stageSubtitle}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    issueStageCommand(
                      "goto",
                      (telemetry.stageIndex - 1 + telemetry.totalStages) %
                        telemetry.totalStages
                    )
                  }
                  className="h-7 w-7 rounded bg-[#161924] border border-white/10 hover:border-[#e5b869] text-[#eae4d7] grid place-items-center cursor-pointer transition-colors"
                  title="上一關"
                  aria-label="Previous stage"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    issueStageCommand(
                      "goto",
                      (telemetry.stageIndex + 1) % telemetry.totalStages
                    )
                  }
                  className="h-7 w-7 rounded bg-[#161924] border border-white/10 hover:border-[#e5b869] text-[#eae4d7] grid place-items-center cursor-pointer transition-colors"
                  title="下一關"
                  aria-label="Next stage"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => issueStageCommand("purge_next")}
                  className="h-7 px-2 rounded bg-[#23192d] border border-[#e5b869]/45 hover:border-[#e5b869] hover:bg-[#312240] text-[#e5b869] flex items-center gap-1 text-[10px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                  title="清除場上所有已死亡魔物殘留三角光錐、殘餘魔物與彈幕，並立即開始下一關攻擊"
                >
                  <FastForward className="w-3 h-3" />
                  <span>清場下一關</span>
                </button>
              </div>
            </div>

            {/* Adjustable Monster Approach Speed */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-auto bg-[#0d0f16]/90 border border-[#a8906c]/30 rounded-md px-3.5 py-2 shadow-xl flex items-center gap-2.5"
            >
              <Gauge className="w-3.5 h-3.5 text-[#e5b869] shrink-0" />
              <label
                htmlFor="monster-speed-slider"
                className="text-[11px] font-medium text-[#eae4d7] whitespace-nowrap"
              >
                魔物移速
              </label>
              <input
                id="monster-speed-slider"
                type="range"
                min={0.3}
                max={2.5}
                step={0.1}
                value={monsterSpeedScale}
                onChange={(e) => setMonsterSpeedScale(parseFloat(e.target.value))}
                className="w-24 sm:w-28 accent-[#e5b869] cursor-pointer"
                aria-label="Monster approach speed multiplier"
              />
              <button
                type="button"
                onClick={() => setMonsterSpeedScale(1.0)}
                className="font-mono-tabular text-[11px] font-semibold text-[#e5b869] hover:text-[#f5d38d] min-w-[36px] text-right cursor-pointer"
                title="點擊重設為 1.0× 預設速度"
              >
                {monsterSpeedScale.toFixed(1)}×
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 ml-auto flex-wrap justify-end">
            {/* Wizard Arcane Ward HP */}
            <div className="bg-[#0d0f16]/90 border border-[#a8906c]/30 rounded-md px-3.5 py-2.5 min-w-[175px] shadow-xl">
              <div className="flex items-center justify-between text-[11px] mb-1.5 gap-2">
                <span className="font-medium tracking-wide text-[#eae4d7] flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#47d7ff]" />
                  <span>Arcane Ward</span>
                </span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    wardPct <= 30 ? "text-[#ff596e]" : "text-[#47d7ff]"
                  }`}
                >
                  {telemetry.wizardHp} / {telemetry.wizardMaxHp}
                </span>
              </div>
              <div className="h-2 rounded bg-white/10 overflow-hidden border border-white/10">
                <div
                  className={`h-full transition-all duration-150 ${
                    wardPct <= 30
                      ? "bg-gradient-to-r from-[#8f1224] to-[#ff425b]"
                      : "bg-gradient-to-r from-[#17689e] via-[#34b3ff] to-[#90ebff]"
                  }`}
                  style={{ width: `${wardPct}%` }}
                />
              </div>
              <div className="mt-1.5 text-[10px] text-[#928c80]">
                {wardPct <= 30 ? "護盾瀕危，白色裂片崩解中！" : "法師秘法護盾（脫戰緩慢回充）"}
              </div>
            </div>

            {/* Arcane Charge */}
            <div
              className={`bg-[#0d0f16]/90 border rounded-md px-3.5 py-2.5 min-w-[205px] shadow-xl transition-colors ${
                telemetry.overload
                  ? "border-[#b967ff] shadow-[0_0_20px_rgba(185,103,255,0.4)]"
                  : "border-[#a8906c]/30"
              }`}
            >
              <div className="flex items-center justify-between text-[11px] mb-1.5">
                <span className="font-medium tracking-wide text-[#eae4d7]">
                  Arcane Charge
                </span>
                <span
                  className={`font-mono-tabular font-semibold ${
                    telemetry.overload ? "text-[#e3b8ff]" : "text-[#e5b869]"
                  }`}
                >
                  {telemetry.overload
                    ? "OVERLOAD"
                    : `${Math.floor(telemetry.charge)}%`}
                </span>
              </div>
              <div className="h-2 rounded bg-white/10 overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[#6b35ff] via-[#c958ff] to-[#ffd584] transition-all duration-150"
                  style={{
                    width: `${telemetry.overload ? 100 : telemetry.charge}%`
                  }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#928c80] gap-2">
                <span>
                  {telemetry.overload
                    ? "極速施法強化中"
                    : "擊殺魔物掉落 3D 像素裝備"}
                </span>
                <span className="font-mono-tabular text-[#eae4d7]">
                  Kills: {telemetry.kills}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTogglePause}
              className={`pointer-events-auto h-10 px-3 rounded-md border flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                paused
                  ? "bg-[#e5b869] border-[#e5b869] text-[#090a0f]"
                  : "bg-[#0d0f16]/90 border-[#a8906c]/30 text-[#eae4d7] hover:border-[#e5b869] hover:text-[#e5b869]"
              }`}
              title={paused ? "繼續戰鬥 [Space / P]" : "暫停遊戲 [Space / P]"}
              aria-label={paused ? "Resume game" : "Pause game"}
            >
              {paused ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>繼續</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>暫停</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleAudio}
              className="pointer-events-auto h-10 w-10 rounded-md bg-[#0d0f16]/90 border border-[#a8906c]/30 text-[#e5b869] hover:border-[#e5b869] grid place-items-center cursor-pointer transition-colors"
              title={muted ? "開啟音效" : "靜音"}
              aria-label={muted ? "Unmute audio" : "Mute audio"}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowCodeModal(true)}
              className="pointer-events-auto h-10 px-3 rounded-md bg-[#0d0f16]/90 border border-[#a8906c]/30 text-[#eae4d7] hover:border-[#e5b869] hover:text-[#e5b869] flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              title="查看或下載單一 HTML 檔案原始碼"
            >
              <Code2 className="w-4 h-4" />
              <span className="hidden sm:inline">單一檔案 HTML</span>
            </button>
          </div>
        </div>

        {/* Top-center transient stage clear / victory / defeat / paused banner */}
        {(telemetry.stageCleared || telemetry.gameOver || paused) && (
          <div className="self-center my-auto flex flex-col items-center">
            {telemetry.gameOver ? (
              <div className="pointer-events-auto bg-[#0d0f16]/95 border border-[#ff2e4c]/60 rounded-lg px-7 py-5 text-center shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-[#ff596e]">
                  <Skull className="w-5 h-5" />
                  <h2 className="font-display text-lg font-bold tracking-[0.14em] uppercase">
                    秘法護盾破碎
                  </h2>
                </div>
                <p className="mt-1.5 text-xs text-[#928c80]">
                  倒在 {telemetry.stageTitle}（總擊殺 {telemetry.kills}）
                </p>
                <div className="mt-4 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => issueStageCommand("retry")}
                    className="px-4 py-2 rounded-md bg-[#ff2e4c] hover:bg-[#ff4762] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>重試本關</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => issueStageCommand("restart")}
                    className="px-4 py-2 rounded-md bg-[#181b26] border border-[#a8906c]/35 hover:border-[#e5b869] text-[#eae4d7] text-xs font-medium cursor-pointer transition-colors"
                  >
                    從第 1 關重來
                  </button>
                </div>
              </div>
            ) : paused ? (
              <div className="pointer-events-auto bg-[#0d0f16]/95 border border-[#e5b869]/65 rounded-lg px-7 py-5 text-center shadow-2xl">
                <div className="flex items-center justify-center gap-2 text-[#e5b869]">
                  <Pause className="w-5 h-5" />
                  <h2 className="font-display text-lg font-bold tracking-[0.16em] uppercase">
                    遊戲已暫停
                  </h2>
                </div>
                <p className="mt-1.5 text-xs text-[#928c80]">
                  按 [Space] / [P] 或點擊下方按鈕繼續戰鬥
                </p>
                <div className="mt-4 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="px-4 py-2 rounded-md bg-[#e5b869] hover:bg-[#f0c87d] text-[#090a0f] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>繼續戰鬥</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => issueStageCommand("retry")}
                    className="px-4 py-2 rounded-md bg-[#181b26] border border-[#a8906c]/35 hover:border-[#e5b869] text-[#eae4d7] text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>重試本關</span>
                  </button>
                </div>
              </div>
            ) : telemetry.campaignComplete ? (
              <div className="pointer-events-auto bg-[#0d0f16]/95 border border-[#e5b869]/70 rounded-lg px-7 py-5 text-center shadow-2xl">
                <h2 className="font-display text-lg font-bold tracking-[0.16em] text-[#e5b869] uppercase">
                  全 8 關深淵征討制霸！
                </h2>
                <p className="mt-1.5 text-xs text-[#eae4d7]/85">
                  終焉深淵魔王已殞落 · 累積擊殺 {telemetry.kills} 隻魔物
                </p>
                <div className="mt-4 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => issueStageCommand("restart")}
                    className="px-4 py-2 rounded-md bg-[#e5b869] hover:bg-[#f0c87d] text-[#090a0f] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>再次挑戰第 1 關</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="pointer-events-auto bg-[#0d0f16]/95 border border-[#e5b869]/65 rounded-lg px-7 py-5 text-center shadow-2xl">
                <p className="font-display text-base font-bold tracking-[0.14em] text-[#e5b869]">
                  {telemetry.stageTitle} 全魔物已殲滅！
                </p>
                <p className="mt-1 text-xs text-[#eae4d7]/80">
                  已自動停止下一關攻擊，準備好後請清空死亡光錐並開啟下一波攻勢
                </p>
                <div className="mt-4 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => issueStageCommand("purge_next")}
                    className="px-4 py-2 rounded-md bg-[#e5b869] hover:bg-[#f0c87d] text-[#090a0f] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>清空光錐與場地 · 開始下一關攻擊</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Collapsible Bottom Control Dock + Fusion Combo Feedback */}
        <div className="flex flex-col items-center gap-2">
          {telemetry.fusionBannerTitle && (
            <div
              className="bg-[#0d0f16]/95 rounded-md px-4 py-1.5 text-center shadow-xl border"
              style={{ borderColor: telemetry.fusionBannerColor }}
            >
              <div
                className="font-display text-xs font-bold tracking-[0.12em]"
                style={{ color: telemetry.fusionBannerColor }}
              >
                {telemetry.fusionBannerTitle}
              </div>
              <div className="text-[10px] text-[#eae4d7]/85">
                {telemetry.fusionBannerSubtitle} · 全螢幕粒子場爆發
                {telemetry.timeScale < 0.98
                  ? ` · 時針頓挫 ${telemetry.timeScale.toFixed(2)}×`
                  : ""}
              </div>
            </div>
          )}

          {telemetry.comboSpell !== null && !telemetry.stageCleared && !telemetry.gameOver && (
            <div className="bg-[#0d0f16]/90 border border-[#a8906c]/35 rounded-md px-3.5 py-1.5 shadow-lg min-w-[230px]">
              <div className="flex items-center justify-between gap-3 text-[10px]">
                <span className="text-[#e5b869] font-semibold">
                  連招融合蓄勢：
                  {telemetry.comboSpell === 1
                    ? "火球術"
                    : telemetry.comboSpell === 2
                      ? "連鎖閃電"
                      : "隕石雨"}
                </span>
                <span className="text-[#928c80]">切換不同法術施放觸發融合</span>
              </div>
              <div className="mt-1 h-1 rounded bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#ff6a1a] via-[#47d7ff] to-[#ff2e4c]"
                  style={{ width: `${Math.round(telemetry.comboProgress * 100)}%` }}
                />
              </div>
            </div>
          )}

          {!dockCollapsed && (
            <p className="text-[11px] text-[#eae4d7]/75 tracking-wide text-center drop-shadow">
              左鍵施放法術 · 右鍵拖曳 / Shift+左鍵 360° 旋轉鏡頭 · 滾輪縮放視野 · [E] 召怪 · [1][2][3] 切換法術 · [Space/P] 暫停
            </p>
          )}

          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="pointer-events-auto mb-1.5 px-3 py-1 rounded-t-md bg-[#0d0f16]/90 border border-b-0 border-[#a8906c]/30 text-[11px] text-[#928c80] hover:text-[#eae4d7] flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>展開控制列</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>收合控制列</span>
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 p-2 bg-[#0d0f16]/92 border border-[#a8906c]/30 rounded-lg shadow-2xl max-w-[96vw]">
                <button
                  type="button"
                  onClick={() => handleSelectSpell(1)}
                  className={`relative flex items-center gap-2.5 px-3.5 py-2 rounded-md border text-left cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    !spawnMode && currentSpell === 1
                      ? "border-[#ff6a1a] bg-[#ff6a1a]/20 text-[#fff3ec]"
                      : "border-white/10 bg-[#161822]/85 text-[#eae4d7] hover:bg-[#1e2130]"
                  }`}
                >
                  <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0c0d14] border border-[#a8906c]/30 text-[#e5b869]">
                    1
                  </span>
                  <Flame className="w-4 h-4 text-[#ff6a1a] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold">火球術</span>
                    <span className="hidden sm:block text-[10px] text-[#928c80]">
                      命中冰藍緩速結界扣血
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSpell(2)}
                  className={`relative flex items-center gap-2.5 px-3.5 py-2 rounded-md border text-left cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    !spawnMode && currentSpell === 2
                      ? "border-[#47d7ff] bg-[#47d7ff]/20 text-[#eefbff]"
                      : "border-white/10 bg-[#161822]/85 text-[#eae4d7] hover:bg-[#1e2130]"
                  }`}
                >
                  <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0c0d14] border border-[#a8906c]/30 text-[#e5b869]">
                    2
                  </span>
                  <Zap className="w-4 h-4 text-[#47d7ff] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold">連鎖閃電</span>
                    <span className="hidden sm:block text-[10px] text-[#928c80]">
                      折線電弧彈跳連鎖
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSpell(3)}
                  className={`relative flex items-center gap-2.5 px-3.5 py-2 rounded-md border text-left cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    !spawnMode && currentSpell === 3
                      ? "border-[#ff2e4c] bg-[#ff2e4c]/20 text-[#ffeff2]"
                      : "border-white/10 bg-[#161822]/85 text-[#eae4d7] hover:bg-[#1e2130]"
                  }`}
                >
                  <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0c0d14] border border-[#a8906c]/30 text-[#e5b869]">
                    3
                  </span>
                  <Sparkles className="w-4 h-4 text-[#ff2e4c] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold">隕石雨</span>
                    <span className="hidden sm:block text-[10px] text-[#928c80]">
                      高空墜落震動灼燒
                    </span>
                  </div>
                </button>

                <div className="h-7 w-px bg-white/10 hidden sm:block" />

                <button
                  type="button"
                  onClick={handleToggleSpawnMode}
                  className={`relative flex items-center gap-2.5 px-3.5 py-2 rounded-md border text-left cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    spawnMode
                      ? "border-[#42e88a] bg-[#42e88a]/20 text-[#ecfff4]"
                      : "border-white/10 bg-[#161822]/85 text-[#eae4d7] hover:bg-[#1e2130]"
                  }`}
                  title="切換左鍵於點擊處召喚 5 隻魔物（或按 E 鍵於準星處召怪）"
                >
                  <span className="font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0c0d14] border border-[#a8906c]/30 text-[#42e88a]">
                    E / M
                  </span>
                  <Bug className="w-4 h-4 text-[#42e88a] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold">
                      {spawnMode ? "召怪模式 (開啟)" : "召喚魔物 ×5"}
                    </span>
                    <span className="hidden sm:block text-[10px] text-[#928c80]">
                      {spawnMode ? "左鍵點擊處生成 5 隻" : "按 E 或點此切換"}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSpawnNowTrigger((n) => n + 1)}
                  className="px-3 py-2 rounded-md border border-[#42e88a]/40 bg-[#42e88a]/10 text-[#42e88a] hover:bg-[#42e88a]/20 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  title="立即在準星位置召喚 5 隻 3D 魔物"
                >
                  立即召怪 +5
                </button>

                <button
                  type="button"
                  onClick={() => issueStageCommand("purge_next")}
                  className="px-3 py-2 rounded-md border border-[#e5b869]/45 bg-[#e5b869]/15 text-[#e5b869] hover:bg-[#e5b869]/25 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  title="清除已死亡魔物殘留三角光錐、場上魔物與敵方彈幕，並開始下一關攻擊"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  <span>清空並開下一關</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Single-File HTML Export Modal */}
      {showCodeModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[85vh] bg-[#0d0f16] border border-[#a8906c]/40 rounded-lg shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <h2 className="font-display text-sm font-bold text-[#e5b869] tracking-wide">
                  Single-File HTML Source (Three.js r128)
                </h2>
                <p className="text-xs text-[#928c80] mt-0.5">
                  完整不省略單一檔案原始碼，複製或下載存為 .html 即可直接在電腦或 iPhone 瀏覽器開啟。
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopySingleFile}
                  className="px-3 py-1.5 rounded bg-[#181b26] border border-[#a8906c]/35 text-xs font-medium text-[#eae4d7] hover:border-[#e5b869] flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#42e88a]" />
                      <span>已複製</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>複製程式碼</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSingleFile}
                  className="px-3 py-1.5 rounded bg-[#e5b869] text-[#090a0f] text-xs font-semibold hover:bg-[#f0c87d] flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下載 .html</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowCodeModal(false)}
                  className="p-1.5 rounded text-[#928c80] hover:text-white cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto p-4 text-[11px] leading-relaxed font-mono-tabular text-[#d4cfc3] bg-[#07080d] select-text">
              {SINGLE_FILE_HTML}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
