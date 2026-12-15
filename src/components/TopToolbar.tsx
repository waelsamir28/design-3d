import React, { useEffect, useState } from 'react';
import {
  Box,
  Download,
  Grid3x3,
  Info,
  KeyRound,
  Maximize2,
  Minimize2,
  Palette,
  Redo2,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { SceneSettings } from '../types/studio';
import { StudioThemeDef } from '../data/themes';
import { ViewportStats } from './Viewport3D';
import { ProBadge } from './StudioControls';

interface TopToolbarProps {
  scene: SceneSettings;
  stats: ViewportStats;
  isPro: boolean;
  currentTheme: StudioThemeDef;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateScene: (patch: Partial<SceneSettings>) => void;
  onResetCamera: () => void;
  onCycleTheme: () => void;
  onOpenAiTab: () => void;
  onOpenExport: () => void;
  onOpenActivation: () => void;
  onOpenAbout: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  scene,
  stats,
  isPro,
  currentTheme,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUpdateScene,
  onResetCamera,
  onCycleTheme,
  onOpenAiTab,
  onOpenExport,
  onOpenActivation,
  onOpenAbout,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if browser blocks fullscreen
    }
  };

  return (
    <header className="studio-header h-13 shrink-0 border-b px-2.5 sm:px-3 flex items-center justify-between gap-2 z-30 transition-colors">
      {/* Brand Identity */}
      <div className="flex items-center gap-2 min-w-0">
        <div className="relative h-8 w-8 rounded-lg bg-gradient-to-br from-amber-300 via-amber-500 to-amber-700 p-[1px] shadow-[0_0_16px_rgba(245,185,66,0.3)] shrink-0">
          <div className="h-full w-full rounded-[7px] bg-[#12141C] flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path
                d="M12 2L21 7.2V16.8L12 22L3 16.8V7.2L12 2Z"
                stroke="#F5B942"
                strokeWidth="1.8"
                fill="url(#gemGrad)"
                fillOpacity="0.28"
              />
              <path
                d="M12 2V12M12 12L21 7.2M12 12L3 7.2M12 12V22"
                stroke="#FDE08D"
                strokeWidth="1.4"
              />
              <defs>
                <linearGradient id="gemGrad" x1="3" y1="2" x2="21" y2="22">
                  <stop stopColor="#FDE08D" />
                  <stop offset="1" stopColor="#D97706" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
        <div className="leading-tight truncate">
          <div className="flex items-center gap-1.5">
            <span className="font-black text-sm tracking-wide text-white">
              <span className="text-amber-400">ALGAMMAL</span> 3D
            </span>
            <span className="hidden sm:inline-flex text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
              TEXT STUDIO
            </span>
          </div>
          <p className="hidden xl:block text-[10px] text-slate-400">
            استوديو تجسيم النصوص ثلاثية الأبعاد والخامات الاحترافية
          </p>
        </div>
      </div>

      {/* Center Quick Viewport Tools */}
      <div className="hidden lg:flex items-center gap-1 studio-card border rounded-lg p-1">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="تراجع (Undo)"
          className="p-1.5 rounded-md text-slate-300 hover:bg-white/[0.07] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="إعادة (Redo)"
          className="p-1.5 rounded-md text-slate-300 hover:bg-white/[0.07] hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-white/10 mx-0.5" />

        <button
          type="button"
          onClick={() => onUpdateScene({ autoRotate: !scene.autoRotate })}
          title="دوران 360 درجة تلقائي"
          className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
            scene.autoRotate
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-300 hover:bg-white/[0.07]'
          }`}
        >
          <RotateCw className={`h-3.5 w-3.5 ${scene.autoRotate ? 'animate-spin' : ''}`} />
          <span>360°</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdateScene({ wireframe: !scene.wireframe })}
          title="عرض الشبكة الهندسية (Wireframe)"
          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
            scene.wireframe
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-300 hover:bg-white/[0.07]'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onUpdateScene({ showGrid: !scene.showGrid })}
          title="إظهار شبكة الأرضية"
          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
            scene.showGrid
              ? 'bg-amber-500/20 text-amber-300'
              : 'text-slate-300 hover:bg-white/[0.07]'
          }`}
        >
          <Grid3x3 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onResetCamera}
          title="إعادة ضبط الكاميرا"
          className="p-1.5 rounded-md text-slate-300 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <div className="h-4 w-px bg-white/10 mx-0.5" />

        {/* Live FPS tiny badge */}
        <div className="hidden 2xl:flex items-center gap-1.5 px-2 text-[10px] font-mono-num text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span className="text-emerald-300 font-semibold">{stats.fps || 60} FPS</span>
          <span className="text-white/15">|</span>
          <span>{(stats.triangles / 1000).toFixed(1)}k</span>
        </div>
      </div>

      {/* Right Actions: Magic Theme Switcher + Activate PRO + AI + Export + Fullscreen + Info */}
      <div className="flex items-center gap-1.5">
        {/* Magic Theme Switcher Button (6 Themes) */}
        <button
          type="button"
          onClick={onCycleTheme}
          title={`تغيير ثيم البرنامج تلقائياً (الحالي: ${currentTheme.name})`}
          className="group flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-fuchsia-500/20 via-amber-500/15 to-cyan-500/20 hover:brightness-125 border border-white/15 px-2.5 py-1.5 text-[11px] font-extrabold text-white transition-all cursor-pointer shadow-sm"
        >
          <span
            className="h-3.5 w-3.5 rounded-full border border-white/40 shadow-inner shrink-0 group-hover:rotate-180 transition-transform duration-300"
            style={{ background: currentTheme.swatch }}
          />
          <Palette className="h-3.5 w-3.5 text-amber-300 hidden sm:block" />
          <span className="hidden md:inline max-w-[105px] truncate">{currentTheme.emoji} ثيم سحري</span>
        </button>

        {/* Activate Program Button */}
        <button
          type="button"
          onClick={onOpenActivation}
          title={isPro ? 'البرنامج مُفعّل بالكامل' : 'تفعيل البرنامج لفتح التصدير'}
          className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ${
            isPro
              ? 'bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/45 text-emerald-300'
              : 'bg-white/[0.06] hover:bg-amber-500/15 border border-amber-400/40 text-amber-200'
          }`}
        >
          {isPro ? (
            <>
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">مُفعّل ✓</span>
            </>
          ) : (
            <>
              <KeyRound className="h-3.5 w-3.5 text-amber-400" />
              <span>تفعيل البرنامج</span>
            </>
          )}
        </button>

        {/* AI Assistant Shortcut */}
        <button
          type="button"
          onClick={onOpenAiTab}
          className="hidden sm:flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600/25 to-cyan-500/20 hover:from-violet-600/35 hover:to-cyan-500/30 border border-violet-400/35 px-2.5 py-1.5 text-[11px] font-bold text-violet-200 transition-all cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
          <span className="hidden xl:inline">ذكاء AI</span>
        </button>

        {/* Export Suite Button — ONLY place with red PRO badge */}
        <button
          type="button"
          onClick={onOpenExport}
          className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-[#12141C] font-extrabold px-3 py-1.5 text-[11px] shadow-[0_0_16px_rgba(245,185,66,0.3)] transition-all cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">تصدير</span>
          <ProBadge unlocked={isPro} />
        </button>

        {/* Small Fullscreen Toggle Button in Top Bar */}
        <button
          type="button"
          onClick={toggleFullscreen}
          title={isFullscreen ? 'الخروج من وضع ملء الشاشة' : 'وضع ملء الشاشة (Fullscreen)'}
          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
            isFullscreen
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
              : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/[0.08] text-slate-300 hover:text-amber-300'
          }`}
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Info / About */}
        <button
          type="button"
          onClick={onOpenAbout}
          title="حول البرنامج والمطور"
          className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-slate-300 hover:text-amber-300 transition-colors cursor-pointer"
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
};
