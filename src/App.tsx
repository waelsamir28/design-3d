import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  ImagePlus,
  Layers,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  CustomFontItem,
  FloorType,
  ReadyScenePreset,
  SceneSettings,
  StudioLighting,
  StudioPreset,
  StudioProject,
  TextLayer,
} from './types/studio';
import { BUILTIN_FONTS, loadCustomFontFile } from './data/fonts';
import { createNewLayer, INITIAL_PROJECT } from './data/presets';
import { STUDIO_THEMES } from './data/themes';
import { generateOfflineSmartStyle } from './engine/aiAssistant';
import { clearShapeCache } from './engine/textToShapes';
import {
  getOrCreateDeviceCode,
  loadStoredLicense,
  saveLicense,
} from './engine/licensing';
import {
  CameraPresetView,
  Viewport3D,
  Viewport3DHandle,
  ViewportStats,
} from './components/Viewport3D';
import { TopToolbar } from './components/TopToolbar';
import { RightPanel, RightPanelTab } from './components/RightPanel';
import { LeftInspector } from './components/LeftInspector';
import { ExportModal } from './components/ExportModal';
import { AboutModal } from './components/AboutModal';
import { ActivationModal } from './components/ActivationModal';
import { SplashScreen } from './components/SplashScreen';

const MAX_HISTORY = 25;
const THEME_STORAGE_KEY = 'd3ds_studio_theme_idx_v1';

export function App() {
  // Professional Splash Screen on startup
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashComplete = useCallback(() => setShowSplash(false), []);

  // Device Code & PRO License State
  const deviceCode = useMemo(() => getOrCreateDeviceCode(), []);
  const [isPro, setIsPro] = useState<boolean>(() => Boolean(loadStoredLicense(deviceCode)));
  const [activationOpen, setActivationOpen] = useState(false);
  const [lockedReason, setLockedReason] = useState<string | null>(null);

  // 6 Studio UI Themes + Magic Theme Switcher
  const [themeIndex, setThemeIndex] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem(THEME_STORAGE_KEY) || '0', 10);
      return Number.isFinite(saved) && saved >= 0 && saved < STUDIO_THEMES.length ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [themeToast, setThemeToast] = useState<string | null>(null);
  const currentTheme = STUDIO_THEMES[themeIndex];

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme.id);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, String(themeIndex));
    } catch {
      // ignore
    }
  }, [currentTheme.id, themeIndex]);

  const handleCycleTheme = useCallback(() => {
    setThemeIndex((prev) => {
      const next = (prev + 1) % STUDIO_THEMES.length;
      const t = STUDIO_THEMES[next];
      setThemeToast(`${t.emoji} تم التبديل إلى ثيم: ${t.name} (${next + 1}/${STUDIO_THEMES.length})`);
      return next;
    });
  }, []);

  useEffect(() => {
    if (!themeToast) return;
    const timer = setTimeout(() => setThemeToast(null), 2400);
    return () => clearTimeout(timer);
  }, [themeToast]);

  // Studio Project State & History
  const [project, setProject] = useState<StudioProject>(() => {
    try {
      const saved = localStorage.getItem('algammal_autosave_project_v1');
      if (saved) { const parsed = JSON.parse(saved) as StudioProject; if (parsed?.layers?.length && parsed.scene && parsed.lighting) return parsed; }
    } catch { /* ignore corrupt autosave */ }
    return INITIAL_PROJECT;
  });
  const [history, setHistory] = useState<StudioProject[]>([]);
  const [future, setFuture] = useState<StudioProject[]>([]);
  useEffect(() => {
    const timer = window.setTimeout(() => { try { localStorage.setItem('algammal_autosave_project_v1', JSON.stringify(project)); } catch { /* storage may be full */ } }, 500);
    return () => window.clearTimeout(timer);
  }, [project]);

  const [fonts, setFonts] = useState<CustomFontItem[]>(BUILTIN_FONTS);
  const [fontVersion, setFontVersion] = useState(0);
  const [rightTab, setRightTab] = useState<RightPanelTab>('layers');
  const [stats, setStats] = useState<ViewportStats>({ fps: 60, triangles: 0, vertices: 0 });

  const [exportOpen, setExportOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'viewport' | 'right' | 'left'>('viewport');
  const [showOrbitHud, setShowOrbitHud] = useState(true);
  const [logoDataUrl, setLogoDataUrl] = useState<string>(() => {
    try { return localStorage.getItem('algammal_logo_overlay_v1') || ''; } catch { return ''; }
  });
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const handleLogoUpload = useCallback((file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result || '');
      setLogoDataUrl(data);
      try { localStorage.setItem('algammal_logo_overlay_v1', data); } catch { /* large images may exceed storage */ }
    };
    reader.readAsDataURL(file);
  }, []);

  const viewportRef = useRef<Viewport3DHandle | null>(null);

  const handleRequirePro = useCallback((reason: string) => {
    setLockedReason(reason);
    setActivationOpen(true);
  }, []);

  const handleActivated = useCallback(
    (activationKey: string) => {
      saveLicense(deviceCode, activationKey);
      setIsPro(true);
      setLockedReason(null);
    },
    [deviceCode]
  );

  const commitChange = useCallback(
    (updater: (prev: StudioProject) => StudioProject, recordHistory = true) => {
      setProject((prev) => {
        const next = updater(prev);
        if (recordHistory) {
          setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), prev]);
          setFuture([]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [project, ...f.slice(0, MAX_HISTORY - 1)]);
      setProject(previous);
      return h.slice(0, -1);
    });
  }, [project]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), project]);
      setProject(next);
      return f.slice(1);
    });
  }, [project]);

  const activeLayer: TextLayer =
    project.layers.find((l) => l.id === project.activeLayerId) || project.layers[0];

  const handleSelectLayer = useCallback((id: string) => {
    setProject((prev) => ({ ...prev, activeLayerId: id }));
  }, []);

  const handleUpdateLayer = useCallback((id: string, patch: Partial<TextLayer>) => {
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  }, []);

  const handleAddLayer = useCallback(() => {
    commitChange((prev) => {
      const newLayer = createNewLayer(prev.layers.length, 'كلمة جديدة');
      return {
        ...prev,
        layers: [...prev.layers, newLayer],
        activeLayerId: newLayer.id,
      };
    });
  }, [commitChange]);

  const handleDuplicateLayer = useCallback(
    (id: string) => {
      commitChange((prev) => {
        const src = prev.layers.find((l) => l.id === id);
        if (!src) return prev;
        const copy: TextLayer = {
          ...structuredClone(src),
          id: `layer-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          position: [src.position[0], src.position[1] - 1.15, src.position[2]],
        };
        return {
          ...prev,
          layers: [...prev.layers, copy],
          activeLayerId: copy.id,
        };
      });
    },
    [commitChange]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      commitChange((prev) => {
        if (prev.layers.length <= 1) return prev;
        const remaining = prev.layers.filter((l) => l.id !== id);
        return {
          ...prev,
          layers: remaining,
          activeLayerId: prev.activeLayerId === id ? remaining[0].id : prev.activeLayerId,
        };
      });
    },
    [commitChange]
  );

  const handleUpdateLighting = useCallback((patch: Partial<StudioLighting>) => {
    setProject((prev) => ({
      ...prev,
      lighting: { ...prev.lighting, ...patch },
    }));
  }, []);

  const handleUpdateScene = useCallback((patch: Partial<SceneSettings>) => {
    setProject((prev) => ({
      ...prev,
      scene: { ...prev.scene, ...patch },
    }));
  }, []);

  const handleApplyReadyScene = useCallback(
    (preset: ReadyScenePreset) => {
      commitChange((prev) => ({
        ...prev,
        scene: {
          ...prev.scene,
          ...preset.scene,
        },
        lighting: preset.lightingPatch
          ? { ...prev.lighting, ...preset.lightingPatch }
          : prev.lighting,
      }));
    },
    [commitChange]
  );

  const handleUploadCustomFont = useCallback(async (file: File) => {
    const newFont = await loadCustomFontFile(file);
    clearShapeCache();
    setFonts((prev) => [newFont, ...prev]);
    setFontVersion((v) => v + 1);
    setProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) =>
        l.id === prev.activeLayerId
          ? { ...l, fontFamily: newFont.family, fontWeight: newFont.weight }
          : l
      ),
    }));
  }, []);

  const handleApplyPreset = useCallback(
    (preset: StudioPreset, keepCurrentText: boolean) => {
      commitChange((prev) => {
        const nextLayers: TextLayer[] = preset.sampleLayers.map((sl, i) => ({
          id: `preset-layer-${Date.now()}-${i}`,
          text:
            keepCurrentText && prev.layers[i]?.text ? prev.layers[i].text : sl.text,
          fontFamily: sl.fontFamily,
          fontWeight: sl.fontWeight,
          visible: true,
          position: [...sl.position] as [number, number, number],
          rotation: sl.rotation
            ? ([...sl.rotation] as [number, number, number])
            : [0, 0, 0],
          scale: sl.scale,
          letterSpacing: 0,
          geometry: structuredClone(sl.geometry),
          faceMaterial: structuredClone(sl.faceMaterial),
          sideMaterial: structuredClone(sl.sideMaterial),
          rimMaterial: structuredClone(sl.rimMaterial),
          warp: structuredClone(sl.warp),
        }));

        return {
          ...prev,
          layers: nextLayers,
          activeLayerId: nextLayers[0].id,
          lighting: structuredClone(preset.lighting),
          scene: {
            ...prev.scene,
            ...preset.scene,
          },
        };
      });
    },
    [commitChange]
  );

  const handleRunAiPrompt = useCallback(
    (prompt: string, applySuggestedText: boolean) => {
      const result = generateOfflineSmartStyle(prompt, activeLayer.text);
      commitChange((prev) => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === prev.activeLayerId
            ? {
                ...l,
                ...result.layerPatch,
                text:
                  applySuggestedText && result.suggestedText
                    ? result.suggestedText
                    : l.text,
              }
            : l
        ),
        lighting: result.lighting,
        scene: {
          ...prev.scene,
          ...result.scenePatch,
        },
      }));
      return result;
    },
    [activeLayer.text, commitChange]
  );

  const handleLoadProject = useCallback(
    (loaded: StudioProject) => {
      commitChange(() => loaded);
      setExportOpen(false);
    },
    [commitChange]
  );

  const setCameraView = (view: CameraPresetView) => {
    viewportRef.current?.setCameraView(view);
  };

  // Fast editing shortcuts; form fields retain native typing and deletion behavior.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName || '')) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); event.shiftKey ? handleRedo() : handleUndo(); }
      else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); handleRedo(); }
      else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'j') { event.preventDefault(); handleDuplicateLayer(project.activeLayerId); }
      else if (event.key === 'Delete' || event.key === 'Backspace') { if (project.layers.length > 1) handleDeleteLayer(project.activeLayerId); }
      else if (event.key === 'Escape') setMobilePanel('viewport');
      else if (event.key.toLowerCase() === 'f') viewportRef.current?.setCameraView('reset');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDuplicateLayer, handleDeleteLayer, project.activeLayerId, project.layers.length]);

  return (
    <div className="studio-shell h-screen w-screen flex flex-col overflow-hidden">
      {/* Startup Splash Screen with Animated Counter */}
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {/* Top Studio Header */}
      <TopToolbar
        scene={project.scene}
        stats={stats}
        isPro={isPro}
        currentTheme={currentTheme}
        canUndo={history.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onUpdateScene={handleUpdateScene}
        onResetCamera={() => setCameraView('reset')}
        onCycleTheme={handleCycleTheme}
        onOpenAiTab={() => {
          setRightTab('ai');
          setMobilePanel('right');
        }}
        onOpenExport={() => setExportOpen(true)}
        onOpenActivation={() => {
          setLockedReason(null);
          setActivationOpen(true);
        }}
        onOpenAbout={() => setAboutOpen(true)}
      />

      {/* Main 3-Column Studio Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Right Docked Panel (RTL first column): Layers, Fonts, Presets, AI */}
        <div
          className={`${
            mobilePanel === 'right' ? 'flex absolute inset-0 z-20' : 'hidden'
          } lg:flex lg:static lg:z-auto h-full`}
        >
          <RightPanel
            activeTab={rightTab}
            onChangeTab={setRightTab}
            layers={project.layers}
            activeLayer={activeLayer}
            fonts={fonts}
            lighting={project.lighting}
            scene={project.scene}
            onSelectLayer={handleSelectLayer}
            onAddLayer={handleAddLayer}
            onDuplicateLayer={handleDuplicateLayer}
            onDeleteLayer={handleDeleteLayer}
            onUpdateLayer={handleUpdateLayer}
            onUploadCustomFont={handleUploadCustomFont}
            onApplyPreset={handleApplyPreset}
            onRunAiPrompt={handleRunAiPrompt}
          />
        </div>

        {/* Center Interactive WebGL 3D Viewport */}
        <main className="flex-1 relative min-w-0 h-full flex flex-col">
          <div className="flex-1 relative min-h-0">
            <Viewport3D
              ref={viewportRef}
              layers={project.layers}
              activeLayerId={project.activeLayerId}
              lighting={project.lighting}
              sceneSettings={project.scene}
              fontVersion={fontVersion}
              logoDataUrl={logoDataUrl || undefined}
              onSelectLayer={handleSelectLayer}
              onStatsUpdate={setStats}
            />

            {/* Transparent logo artwork: uploaded PNGs retain alpha and are stored locally. */}
            <input ref={logoInputRef} type="file" accept="image/png,image/webp,image/svg+xml" className="hidden" onChange={(event) => { handleLogoUpload(event.target.files?.[0]); event.currentTarget.value = ''; }} />
            <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
              <button type="button" onClick={() => logoInputRef.current?.click()} title="إضافة شعار بخلفية شفافة" className="flex items-center gap-2 rounded-full border border-white/15 bg-[#12141C]/85 px-3 py-2 text-[11px] font-bold text-white shadow-xl backdrop-blur hover:border-cyan-300/60">
                <ImagePlus className="h-4 w-4 text-cyan-300" /> {logoDataUrl ? 'تغيير الشعار' : 'إضافة لوجو'}
              </button>
              {logoDataUrl && <button type="button" onClick={() => { setLogoDataUrl(''); try { localStorage.removeItem('algammal_logo_overlay_v1'); } catch {} }} className="rounded-full border border-white/15 bg-[#12141C]/85 px-2.5 py-2 text-[10px] text-slate-300 hover:text-white">إزالة</button>}
            </div>


            {/* Floating Magic Theme Switcher Pill inside Main Workspace (Top-Left) */}
            <button
              type="button"
              onClick={handleCycleTheme}
              title={`الزر السحري: تغيير ثيم البرنامج (${currentTheme.name})`}
              className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-full bg-[#12141C]/85 hover:bg-[#191d2b] backdrop-blur-md border border-white/15 hover:border-amber-400/60 px-3 py-1.5 text-[11px] font-extrabold text-white force-white shadow-xl transition-all hover:scale-105 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
              <span
                className="h-3 w-3 rounded-full border border-white/40"
                style={{ background: currentTheme.swatch }}
              />
              <span className="hidden sm:inline">ثيم سحري ({themeIndex + 1}/6)</span>
            </button>

            {/* Theme Changed Toast */}
            {themeToast && (
              <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-20 rounded-full bg-[#12141C]/92 backdrop-blur-md border border-amber-400/45 px-4 py-1.5 text-xs font-extrabold text-amber-200 shadow-2xl whitespace-nowrap">
                {themeToast}
              </div>
            )}

            {/* Floating Viewport Bottom HUD: Camera Angles & Quick Floor Switcher */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-1.5 max-w-[96%] z-10">
              {showOrbitHud ? (
                <>
                  {/* Camera Preset Bar (Orbit Tool) */}
                  <div className="flex items-center gap-1 rounded-full bg-[#12141C]/85 backdrop-blur-md border border-white/10 px-2 py-1 shadow-xl">
                    <Camera className="h-3.5 w-3.5 text-amber-400 mx-1 hidden sm:block" />
                    {(
                      [
                        { id: 'hero', label: 'سينمائي' },
                        { id: 'front', label: 'أمامي' },
                        { id: 'side', label: 'جانبي' },
                        { id: 'top', label: 'علوي' },
                      ] as const
                    ).map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => {
                          setCameraView(cam.id);
                          setShowOrbitHud(false);
                        }}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold text-slate-300 hover:text-amber-300 hover:bg-white/[0.08] transition-colors cursor-pointer"
                      >
                        {cam.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowOrbitHud(false)}
                      className="mr-1 px-2 py-1 rounded-full text-[10px] font-bold text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                      title="إخفاء القائمة"
                    >
                      إخفاء
                    </button>
                  </div>

                  {/* Quick Floor Selector */}
                  <div className="hidden md:flex items-center gap-1 rounded-full bg-[#12141C]/85 backdrop-blur-md border border-white/10 px-2 py-1 shadow-xl">
                    {(
                      [
                        { id: 'marble', label: 'رخام' },
                        { id: 'podium', label: 'بوديوم' },
                        { id: 'shadowCatcher', label: 'ظل مفرغ' },
                        { id: 'none', label: 'بدون أرضية' },
                      ] as Array<{ id: FloorType; label: string }>
                    ).map((fl) => (
                      <button
                        key={fl.id}
                        type="button"
                        onClick={() => handleUpdateScene({ floor: fl.id })}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          project.scene.floor === fl.id
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {fl.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowOrbitHud(true)}
                  className="flex items-center gap-2 rounded-full bg-[#12141C]/85 hover:bg-[#191d2b] backdrop-blur-md border border-white/10 hover:border-amber-400/50 px-3 py-1.5 text-[11px] font-extrabold text-slate-200 shadow-xl transition-all cursor-pointer"
                  title="إظهار قائمة الكاميرا (Orbit Tool)"
                >
                  <Camera className="h-3.5 w-3.5 text-amber-400" />
                  <span>إظهار أدوات الكاميرا</span>
                </button>
              )}
            </div>
          </div>

          {/* Slim Studio Status & Exact Requested Copyright Footer Bar */}
          <footer className="studio-footer h-8 shrink-0 border-t px-3 flex items-center justify-between gap-2 text-[11px] transition-colors">
            <a
              href="https://wa.me/201222355769"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 font-bold text-slate-200 hover:text-amber-300 transition-colors truncate"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>تطوير وبرمجة م / وائل الجمال | 01222355769</span>
            </a>
            <div className="truncate font-semibold text-slate-400">
              جميع الحقوق محفوظة | 2026 - 2027
            </div>
          </footer>
        </main>

        {/* Left Docked Inspector (RTL third column): Geometry, PBR Materials, Ready Scenes/Lighting, Warp */}
        <div
          className={`${
            mobilePanel === 'left' ? 'flex absolute inset-0 z-20' : 'hidden'
          } lg:flex lg:static lg:z-auto h-full`}
        >
          <LeftInspector
            activeLayer={activeLayer}
            lighting={project.lighting}
            scene={project.scene}
            onUpdateLayer={handleUpdateLayer}
            onUpdateLighting={handleUpdateLighting}
            onUpdateScene={handleUpdateScene}
            onApplyReadyScene={handleApplyReadyScene}
          />
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (< lg screens) */}
      <nav className="studio-header lg:hidden h-12 shrink-0 border-t grid grid-cols-3 z-30">
        <button
          type="button"
          onClick={() => setMobilePanel('right')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
            mobilePanel === 'right' ? 'text-amber-300 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>النص والقوالب</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel('viewport')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
            mobilePanel === 'viewport' ? 'text-amber-300 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>المعاينة 3D</span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel('left')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer ${
            mobilePanel === 'left' ? 'text-amber-300 bg-amber-500/10' : 'text-slate-400'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>المجسم والخامات</span>
        </button>
      </nav>

      {/* Modals */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        viewportRef={viewportRef}
        project={project}
        isPro={isPro}
        onRequirePro={handleRequirePro}
        onLoadProject={handleLoadProject}
      />

      <ActivationModal
        open={activationOpen}
        onClose={() => setActivationOpen(false)}
        deviceCode={deviceCode}
        isPro={isPro}
        lockedFeatureReason={lockedReason}
        onActivated={handleActivated}
      />

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}

export default App;
